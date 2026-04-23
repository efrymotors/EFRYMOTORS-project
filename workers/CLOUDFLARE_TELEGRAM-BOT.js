export default {
    async fetch(request, env, ctx) {
        // CONFIGURATION (Set these in Cloudflare Dashboard > Settings > Variables)
        // env.TELEGRAM_TOKEN
        // env.FB_URL
        // env.FB_SECRET

        if (request.method === "POST") {
            try {
                const payload = await request.json();

                if (payload.callback_query) {
                    // Run logic without awaiting to return response instantly (Fire & Forget)
                    ctx.waitUntil(handlePaymentAction(payload.callback_query, env));
                }

                return new Response("OK", { status: 200 });
            } catch (e) {
                return new Response("Error", { status: 500 });
            }
        }

        return new Response("Bot is Running on Cloudflare!", { status: 200 });
    }
};

async function handlePaymentAction(callback, env) {
    const chatId = callback.message.chat.id;
    const messageId = callback.message.message_id;
    const user = callback.from;
    const data = callback.data;
    const callbackQueryId = callback.id;
    const messageText = callback.message.caption || callback.message.text || "";

    // 1. URLS
    const answerUrl = `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/answerCallbackQuery`;
    const editUrl = `https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/editMessageCaption`;

    // 2. PARSE ACTION
    let status = "";
    let orderId = "";

    if (data.startsWith("approve_payment:")) {
        orderId = data.split(":")[1];
        status = "verified";
    } else if (data.startsWith("reject_payment:")) {
        orderId = data.split(":")[1];
        status = "rejected";
    } else {
        return; // Unknown action
    }

    // 3. PRE-CHECK (Zero-RTT)
    // If message already updated, just Ack and exit.
    if (messageText.includes("✅ AUTORIZADO") || messageText.includes("❌ RECHAZADO") || messageText.includes("📦 ENTREGADO")) {
        await fetch(answerUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ callback_query_id: callbackQueryId, text: "⚠️ YA PROCESADO" })
        });
        // Try verify/fix buttons
        await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/editMessageReplyMarkup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } })
        });
        return;
    }

    // 4. OPTIMISTIC ACK (Stop Spinner Immediately)
    // We await this minimal call to ensure user feedback, but it's < 50ms from Cloudflare.
    await fetch(answerUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: callbackQueryId, text: "🔄 Procesando..." })
    });

    // 5. BLIND PARALLEL EXECUTION (UI First, DB Second)
    const statusText = status === "verified" ? "✅ AUTORIZADO" : "❌ RECHAZADO";
    const updateData = {
        status: status,
        authorizedBy: {
            id: user.id,
            username: user.username || user.first_name,
            timestamp: new Date().toISOString()
        }
    };

    // Request A: Update Telegram Message (Visual)
    const telegramRequest = fetch(editUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            message_id: messageId,
            caption: `💰 *Nuevo Pago Recibido*\n\n(Estado: ${statusText})\n👤 Por: ${user.first_name}\n\n🆔 Pedido: ${orderId}`,
            parse_mode: "Markdown",
            reply_markup: { inline_keyboard: [] }
        })
    });

    // Request B: Update Firebase (Data)
    const fbUpdateUrl = `${env.FB_URL}orders/${orderId}.json?auth=${env.FB_SECRET}`;
    const firebaseRequest = fetch(fbUpdateUrl, {
        method: "PATCH", // Use PATCH to update fields
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
    });

    // Request C: Inventory Management (Return if Rejected, Google Sheet if Verified)
    let extraRequest = Promise.resolve();

    if (status === "verified" && env.GAS_INVENTORY_URL) {
        // --- LOGIC FOR VERIFIED: UPDATE GOOGLE SHEET ---

        let clientName = "Cliente Telegram";
        let clientPhone = "";
        let clientRole = "client"; // Default

        try {
            // Fetch Order Details to get userId
            const orderRes = await fetch(`${env.FB_URL}orders/${orderId}.json?auth=${env.FB_SECRET}`);
            const orderData = await orderRes.json();

            if (orderData && orderData.userId) {
                // Fetch User Details to get Phone/Role
                const userRes = await fetch(`${env.FB_URL}users/${orderData.userId}.json?auth=${env.FB_SECRET}`);
                const userDetails = await userRes.json();

                if (userDetails) {
                    clientName = userDetails.name || userDetails.fullName || userDetails.username || "Cliente Registrado";
                    clientPhone = userDetails.phone || userDetails.phoneNumber || "";
                    const rawRole = userDetails.role || "client";
                    clientRole = (rawRole === 'admin' || rawRole === 'vip') ? 'vip' : 'client';
                }
            } else if (orderData) {
                clientName = orderData.name || orderData.userName || "Cliente Telegram";
                clientPhone = orderData.phoneNumber || orderData.phone || "";
                clientRole = "client";
            }
        } catch (e) {
            console.log("Error fetching user/order for GAS payload: " + e);
        }

        const inventoryPayload = {
            action: "registrar_venta",
            orderId: orderId,
            vendedor: user.username || user.first_name,
            clientName: clientName,
            clientPhone: clientPhone,
            clientRole: clientRole
        };

        extraRequest = fetch(env.GAS_INVENTORY_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(inventoryPayload)
        }).then(() => { }).catch(e => console.log("Inventory Webhook Error: " + e));

    } else if (status === "rejected") {
        // --- LOGIC FOR REJECTED: RETURN INVENTORY TO RTDB ---
        extraRequest = (async () => {
            try {
                // 1. Fetch Order Details to know what to return and where
                const orderRes = await fetch(`${env.FB_URL}orders/${orderId}.json?auth=${env.FB_SECRET}`);
                const order = await orderRes.json();

                if (order && order.cart && order.deliveryDetails && order.deliveryDetails.storeId) {
                    const storeId = order.deliveryDetails.storeId;

                    // 2. Fetch Current Inventory for that store
                    const invRes = await fetch(`${env.FB_URL}inventory/${storeId}.json?auth=${env.FB_SECRET}`);
                    const storeInventory = await invRes.json() || {};
                    const updates = {};

                    // 3. Calculate Restock
                    order.cart.forEach(item => {
                        const currentStock = parseInt(storeInventory[item.id] || 0);
                        const qty = parseInt(item.quantity);
                        updates[item.id] = currentStock + qty;
                    });

                    // 4. Update Inventory
                    await fetch(`${env.FB_URL}inventory/${storeId}.json?auth=${env.FB_SECRET}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updates)
                    });
                }
            } catch (e) {
                console.error("Error returning inventory: " + e);
            }
        })();
    }

    // Run all in parallel
    await Promise.all([telegramRequest, firebaseRequest, extraRequest]);
}
