
const WORKER_BASE = import.meta.env.VITE_WORKER_PEDIDOS_URL;
const cleanBase = WORKER_BASE && WORKER_BASE.endsWith('/') ? WORKER_BASE.slice(0, -1) : WORKER_BASE;
const WORKER_UPLOAD_URL = `${cleanBase}/upload`;

// Renamed to lowercase 'bb' to match CheckoutModal import usage
export const uploadImageToImgbb = async (file) => {
    try {
        const formData = new FormData();
        formData.append("image", file);

        // We post to the worker /upload endpoint
        // The worker appends the API Key securely
        const response = await fetch(WORKER_UPLOAD_URL, {
            method: "POST",
            body: formData,
        });

        const data = await response.json();

        if (data.success) {
            return data.data.url;
        } else {
            console.error("ImgBB Error:", data.error);
            return null;
        }
    } catch (error) {
        console.error("ImgBB Upload Exception:", error);
        return null;
    }
};
