
/**
 * Cloudflare Worker for Orders, Inventory & Notifications
 * 
 * Environment Variables Required:
 * - TELEGRAM_BOT_TOKEN
 * - TELEGRAM_CHAT_ID
 * - IMGBB_API_KEY
 * - FIREBASE_URL (e.g. https://your-project.firebaseio.com/)
 * - FIREBASE_SECRET (Database Secret)
 */

export default {
    async fetch(request, env, ctx) {
        // 1. CORS
        if (request.method === "OPTIONS") {
            return new Response(null, {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "POST, GET, PUT, PATCH, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type",
                },
            });
        }

        const url = new URL(request.url);

        try {
            // --- ROUTER ---

            // 1. Upload Image (ImgBB)
            if (url.pathname === '/upload' && request.method === 'POST') {
                return await handleUpload(request, env);
            }

            // 2. Create Order (Firebase + Telegram)
            if (url.pathname === '/createOrder' && request.method === 'POST') {
                return await handleCreateOrder(request, env);
            }

            // 3. Update Order Status
            if (url.pathname === '/updateStatus' && request.method === 'PUT') {
                return await handleUpdateStatus(request, env);
            }

            // 4. Update Inventory
            if (url.pathname === '/updateInventory' && request.method === 'PATCH') {
                return await handleUpdateInventory(request, env);
            }

            // Legacy support logic (if any specific legacy path needed, add here)

            return new Response("Not Found", { status: 404, headers: { "Access-Control-Allow-Origin": "*" } });

        } catch (e) {
            return new Response(JSON.stringify({ error: e.message }), {
                status: 500,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*"
                }
            });
        }
    },
};

// --- HANDLERS ---

async function handleUpload(request, env) {
    if (!env.IMGBB_API_KEY) throw new Error("Missing IMGBB_API_KEY");

    const imgbbUrl = `https://api.imgbb.com/1/upload?key=${env.IMGBB_API_KEY}`;
    const response = await fetch(imgbbUrl, {
        method: "POST",
        body: request.body,
        headers: request.headers
    });
    return corsResponse(await response.json());
}

async function handleCreateOrder(request, env) {
    if (!env.FIREBASE_URL || !env.FIREBASE_SECRET) throw new Error("Missing Firebase Config");

    const data = await request.json();
    const { orderId, orderData } = data;

    if (!orderId || !orderData) throw new Error("Missing orderId or orderData");

    // 1. Save to Firebase
    const fbUrl = `${env.FIREBASE_URL}orders/${orderId}.json?auth=${env.FIREBASE_SECRET}`;
    const fbRes = await fetch(fbUrl, {
        method: 'PUT',
        body: JSON.stringify(orderData)
    });

    if (!fbRes.ok) throw new Error("Failed to save to Firebase");

    // 2. Fetch User Details if userId exists
    let userDetails = null;
    if (orderData.userId) {
        try {
            const userUrl = `${env.FIREBASE_URL}users/${orderData.userId}.json?auth=${env.FIREBASE_SECRET}`;
            const userRes = await fetch(userUrl);
            if (userRes.ok) {
                userDetails = await userRes.json();
            }
        } catch (err) {
            console.error("Error fetching user details:", err);
        }
    }



    // 3. Send Telegram Notification (Async, don't block response)
    await sendTelegramNotification(env, orderData, orderId, userDetails);

    return corsResponse({ success: true, message: "Order created" });
}

async function handleUpdateStatus(request, env) {
    if (!env.FIREBASE_URL || !env.FIREBASE_SECRET) throw new Error("Missing Firebase Config");

    const data = await request.json();
    const { orderId, status } = data; // status is string

    if (!orderId || !status) throw new Error("Missing parameters");

    const fbUrl = `${env.FIREBASE_URL}orders/${orderId}/status.json?auth=${env.FIREBASE_SECRET}`;
    const fbRes = await fetch(fbUrl, {
        method: 'PUT',
        body: JSON.stringify(status)
    });

    if (!fbRes.ok) throw new Error("Failed to update status");

    return corsResponse({ success: true });
}

async function handleUpdateInventory(request, env) {
    if (!env.FIREBASE_URL || !env.FIREBASE_SECRET) throw new Error("Missing Firebase Config");

    const data = await request.json();
    const { storeId, cart, action } = data; // action: 'deduct' or 'return'

    if (!storeId || !cart) throw new Error("Missing parameters");

    // 1. Fetch current inventory
    const invUrl = `${env.FIREBASE_URL}inventory/${storeId}.json?auth=${env.FIREBASE_SECRET}`;
    const invRes = await fetch(invUrl);
    const storeInventory = await invRes.json() || {};

    const updates = {};
    cart.forEach(item => {
        const currentStock = parseInt(storeInventory[item.id] || 0);
        const qty = parseInt(item.quantity);
        let newStock = currentStock;

        if (action === 'return') {
            newStock = currentStock + qty;
        } else {
            // Default deduct
            newStock = currentStock - qty;
        }
        updates[item.id] = newStock;
    });

    // 2. Patch updates
    const patchRes = await fetch(invUrl, {
        method: 'PATCH',
        body: JSON.stringify(updates)
    });

    if (!patchRes.ok) throw new Error("Failed to update inventory");

    return corsResponse({ success: true });
}

// --- HELPERS ---

async function sendTelegramNotification(env, orderData, orderId, userDetails) {
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;

    const { amount, total, date, receipt_url } = orderData;

    // User logic: Priority to fetched userDetails, then orderData (if any left), then Guest
    const userName = userDetails?.name || 'Invitado';
    // Use receipt_url as priority
    const photo = receipt_url || "https://cdn-icons-png.flaticon.com/512/2534/2534204.png";

    const displayAmount = amount || total || 0;

    const caption = `💰 *Nuevo Pago Recibido*\n\n` +
        `💵 *Monto:* Bs${Number(displayAmount).toFixed(2)}\n` +
        `📅 *Fecha:* ${date}\n` +
        `👤 *Cliente:* ${userName}\n` +
        `🆔 *ID:* \`${orderId}\`\n\n` +
        `🔗 [Ver Comprobante](${photo})`;

    const replyMarkup = {
        inline_keyboard: [[
            { text: "✅ Autorizar", callback_data: `approve_payment:${orderId}` },
            { text: "❌ Rechazar", callback_data: `reject_payment:${orderId}` }
        ]]
    };

    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            photo: photo,
            caption: caption,
            parse_mode: "Markdown",
            reply_markup: replyMarkup
        })
    });
}

function corsResponse(data) {
    return new Response(JSON.stringify(data), {
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*"
        }
    });
}