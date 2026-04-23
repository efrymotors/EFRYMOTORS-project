const FB_URL = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
const WORKER_URL = import.meta.env.VITE_WORKER_PEDIDOS_URL;
// REMOVED FB_SECRET for security. Writes are now proxied via Worker.
import { auth } from './firebaseConfig';

export const fetchModels = async () => {
    try {
        const response = await fetch(`${FB_URL}models.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();

        // Convert object to array
        // data is { "mod001": { id:..., name:..., ... }, ... }
        if (!data) return [];

        return Object.values(data);
    } catch (error) {
        console.error("Error fetching models:", error);
        return [];
    }
};

export const fetchCategories = async () => {
    try {
        const response = await fetch(`${FB_URL}categories.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is { "CATEGORY": ["sub1", "sub2"], ... }
        if (!data) return {};
        return data; // Return object as is
    } catch (error) {
        console.error("Error fetching categories:", error);
        return {};
    }
};

export const fetchGroups = async () => {
    try {
        const response = await fetch(`${FB_URL}groups.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is array of group objects
        if (!data) return [];
        return Object.values(data);
    } catch (error) {
        console.error("Error fetching groups:", error);
        return [];
    }
};

export const fetchCatalog = async () => {
    try {
        const response = await fetch(`${FB_URL}catalog.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is map ID -> Item
        if (!data) return {};
        return data;
    } catch (error) {
        console.error("Error fetching catalog:", error);
        return {};
    }
};

export const fetchInventory = async () => {
    try {
        const response = await fetch(`${FB_URL}inventory.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is { "STORE_NAME": { "PRODUCT_ID": STOCK_INT, ... }, ... }
        if (!data) return {};
        return data;
    } catch (error) {
        console.error("Error fetching inventory:", error);
        return {};
    }
};

export const fetchConfig = async () => {
    try {
        const response = await fetch(`${FB_URL}config.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is { url_qr: "...", ... }
        if (!data) return {};
        return data;
    } catch (error) {
        console.error("Error fetching config:", error);
        return {};
    }
};

export const fetchAppConfig = async () => {
    try {
        const response = await fetch(`${FB_URL}app_config.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is { download_url: "...", latest_version: "..." }
        if (!data) return {};
        return data;
    } catch (error) {
        console.error("Error fetching app config:", error);
        return {};
    }
};

export const saveOrder = async (orderId, orderData) => {
    try {
        const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;

        // Use PUT to create/overwrite at specific location
        const url = `${FB_URL}orders/${orderId}.json${token ? '?auth=' + token : ''}`;

        const response = await fetch(url, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(orderData),
        });

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        return await response.json();
    } catch (error) {
        console.error("Error saving order:", error);
        throw error;
    }
};

export const fetchOrder = async (orderId) => {
    try {
        const response = await fetch(`${FB_URL}orders/${orderId}.json`);

        if (response.status === 404 || !response.ok) {
            return null;
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching order:", error);
        return null;
    }
};

// REMOVED import from middle

export const fetchOrdersByUser = async (userId) => {
    try {
        // Optimization: Query by userId using server-side filtering
        // Requires Index in Firebase Rules: "orders": { ".indexOn": ["userId"] }

        const params = {
            orderBy: '"userId"',
            equalTo: `"${userId}"`
        };

        // Add Auth Token to satisfy security rules: ".read": "auth != null ..."
        if (auth.currentUser) {
            const token = await auth.currentUser.getIdToken();
            params.auth = token;
        }

        const queryParams = new URLSearchParams(params);

        const response = await fetch(`${FB_URL}orders.json?${queryParams}`, { cache: 'no-store' });

        if (!response.ok) {
            // Log verbose error for debugging
            const errText = await response.text();
            console.error(`Fetch Orders Error: ${response.status} ${errText}`);
            throw new Error('Network response was not ok');
        }

        const data = await response.json();
        if (!data) return [];

        // Convert and Sort
        return Object.values(data)
            .sort((a, b) => {
                return new Date(b.timestamp) - new Date(a.timestamp);
            });
    } catch (error) {
        console.error("Error fetching user orders:", error);
        return [];
    }
};

export const fetchUserProfile = async (userId) => {
    try {
        const response = await fetch(`${FB_URL}users/${userId}.json`);

        if (!response.ok) {
            // If 404 or other error, return null (not found)
            return null;
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
};

export const fetchStores = async () => {
    try {
        const response = await fetch(`${FB_URL}stores.json`);
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();
        // data is { "STORE_ID": { ... }, ... }
        if (!data) return [];
        return Object.values(data);
    } catch (error) {
        console.error("Error fetching stores:", error);
        return [];
    }
};

export const updateOrderStatus = async (orderId, newStatus) => {
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
        try {
            const cleanId = orderId.trim();
            console.log(`[dataService] Updating order ${cleanId} status to ${newStatus} (Attempt ${attempts + 1})`);

            // Target the specific field URL
            // Use Worker to update status
            const url = `${WORKER_URL}/updateStatus`;

            const response = await fetch(url, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: cleanId, status: newStatus }),
            });

            if (!response.ok) {
                const errText = await response.text();
                console.error(`[dataService] Update failed: ${response.status} ${errText}`);
                throw new Error(`Network response was not ok: ${response.status}`);
            }

            const data = await response.json();
            console.log(`[dataService] Update success:`, data);
            return data;

        } catch (error) {
            attempts++;
            console.error(`[dataService] Attempt ${attempts} failed:`, error);

            if (attempts >= maxAttempts) {
                throw error;
            }

            // Exponential backoff: 500ms, 1000ms, 2000ms...
            const delay = 500 * Math.pow(2, attempts - 1);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
};

export const subscribeToOrder = (orderId, onUpdate) => {
    // Firebase REST Streaming
    const url = `${FB_URL}orders/${orderId}.json?ns=motorepuestosapp-52409-default-rtdb`;

    // Check if EventSource is supported
    if (!window.EventSource) {
        console.warn("EventSource not supported in this browser.");
        return () => { };
    }

    const source = new EventSource(url);

    source.addEventListener("put", (e) => {
        try {
            const data = JSON.parse(e.data);
            if (data.path === "/") {
                onUpdate(data.data);
            } else {
                if (data.path === "/status") {
                    onUpdate({ status: data.data });
                } else {
                    onUpdate(data.data);
                }
            }
        } catch (err) {
            console.error("Error parsing SSE data:", err);
        }
    });

    source.addEventListener("patch", (e) => {
        try {
            const data = JSON.parse(e.data);
            if (data.path === "/status") {
                onUpdate({ status: data.data });
            } else {
                onUpdate(data.data);
            }
        } catch (err) {
            console.error("Error parsing SSE patch:", err);
        }
    });

    source.onerror = (err) => {
        // Silent error or reconnect logic
    };

    return () => {
        source.close();
    };
};

export const updateInventory = async (storeId, cart, action = 'deduct') => {
    try {
        // 1. Fetch current store inventory to ensure we have latest data
        const response = await fetch(`${FB_URL}inventory/${storeId}.json`);
        if (!response.ok) throw new Error('Failed to fetch inventory');

        const storeInventory = await response.json() || {};
        const updates = {};

        cart.forEach(item => {
            const currentStock = parseInt(storeInventory[item.id] || 0);
            const qty = parseInt(item.quantity);

            let newStock = currentStock;
            if (action === 'deduct') {
                newStock = currentStock - qty;
            } else if (action === 'return') {
                newStock = currentStock + qty;
            }

            updates[item.id] = newStock;
        });

        // 2. Patch updates
        // 2. Patch updates via Worker
        if (!WORKER_URL) throw new Error("Worker URL not configured");

        const updateResponse = await fetch(`${WORKER_URL}/updateInventory`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                storeId,
                cart,
                action
            })
        });

        if (!updateResponse.ok) throw new Error('Failed to update inventory');

        return true;
    } catch (error) {
        console.error("Error updating inventory:", error);
        throw error;
    }
};
