export default {
    async fetch(request, env, ctx) {
        // VARIABLES CLOUDFLARE
        // 1. GS_USUARIOS_URL: URL del Google Script
        // 2. BUSINESS_PHONE: Número de teléfono (ej: 59164633253)
        const TARGET_URL = env.GS_USUARIOS_URL;
        const PHONE = env.BUSINESS_PHONE;

        const url = new URL(request.url);

        // --- RUTA 1: REDIRECCIÓN WHATSAPP ---
        if (url.pathname === "/whatsapp") {
            if (!PHONE) {
                return new Response("BUSINESS_PHONE no configurado", { status: 500 });
            }
            // Obtener el texto del query param ?text=...
            const text = url.searchParams.get("text") || "";
            const waUrl = `https://wa.me/${PHONE}?text=${encodeURIComponent(text)}`;

            return Response.redirect(waUrl, 302);
        }

        // --- RUTA 2: PROXY A GOOGLE SCRIPT (Todo lo demás) ---

        // Cabeceras CORS para permitir peticiones desde tu Web App y Flutter
        const corsHeaders = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        };

        // Manejar preflight request (OPTIONS)
        if (request.method === "OPTIONS") {
            return new Response(null, { headers: corsHeaders });
        }

        if (!TARGET_URL) {
            return new Response(JSON.stringify({
                status: "error",
                message: "GS_USUARIOS_URL no configurado en Cloudflare"
            }), {
                status: 500,
                headers: { "Content-Type": "application/json", ...corsHeaders }
            });
        }

        try {
            // Preparar la petición para Google Script
            const method = request.method;
            const headers = new Headers(request.headers);

            // Limpiar cabeceras que pueden causar conflictos
            headers.delete("Host");
            headers.delete("Referer");

            const init = {
                method: method,
                headers: headers,
                redirect: "follow" // Seguir redirecciones de Google
            };

            if (method !== "GET" && method !== "HEAD") {
                init.body = await request.blob();
            }

            // Enviar solicitud al Google Script
            const response = await fetch(TARGET_URL, init);

            // Crear respuesta proxy
            const newResponse = new Response(response.body, {
                status: response.status,
                statusText: response.statusText,
                headers: new Headers(response.headers)
            });

            // Añadir CORS a la respuesta
            Object.keys(corsHeaders).forEach(key => {
                newResponse.headers.set(key, corsHeaders[key]);
            });

            // Asegurar tipo JSON si es posible
            if (!newResponse.headers.get("content-type")) {
                newResponse.headers.set("content-type", "application/json");
            }

            return newResponse;

        } catch (e) {
            return new Response(JSON.stringify({
                status: "error",
                message: `Proxy Error: ${e.message}`
            }), {
                status: 500,
                headers: { "Content-Type": "application/json", ...corsHeaders }
            });
        }
    },
};
