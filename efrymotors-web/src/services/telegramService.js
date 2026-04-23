
const WORKER_URL = import.meta.env.VITE_WORKER_PEDIDOS_URL;

export const sendPaymentNotification = async (orderId, fullOrderData) => {
    // If worker URL is not set, we can't send.
    if (!WORKER_URL || WORKER_URL.includes("YOUR_WORKER")) {
        console.warn("Worker URL not configured. Notification not sent.");
        return { success: false, error: "Worker not configured" };
    }

    try {
        // 1. Prepare Payload matching CLOUDFLARE_PEDIDOS.js structure
        // Worker expects: { orderId, orderData } at /createOrder
        // orderData must contain: { total, date, receipt_url, userId, ... }

        const payload = {
            orderId: orderId,
            orderData: fullOrderData
        };

        // 2. Construct URL correctly
        // Worker handles creation at /createOrder
        const baseUrl = WORKER_URL.endsWith('/') ? WORKER_URL.slice(0, -1) : WORKER_URL;
        const endpoint = `${baseUrl}/createOrder`;

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("Worker Error:", data);
            return { success: false, error: data.error };
        }

        return { success: true, data };
    } catch (error) {
        console.error("Error sending Telegram notification:", error);
        return { success: false, error: error.message };
    }
};
