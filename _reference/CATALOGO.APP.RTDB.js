
// =========================================================
// 🔥 SINCRONIZACIÓN FIREBASE (GENERADO POR ANTIGRAVITY)
// =========================================================

var FB_URL = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
var FB_SECRET = "a0Yw5Rm9lqZrr2HVUXV1Q9KyJdU0cGl4q1YK3BhB";
var BASE_URL = "https://res.cloudinary.com/drkfyuqqv/image/upload/f_auto,q_auto,w_auto,dpr_auto/";

function SYNC_FIREBASE() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var db = {};

    // 0. CARGAR MODELOS (MARCAS/MOTOS)
    var sheetModels = ss.getSheetByName("LISTA_MODELOS");
    var lastRowModels = sheetModels.getLastRow();
    var models = {};
    var modelNameMap = {};
    if (lastRowModels > 1) {
        // Cols: 0:ID, 1:MARCA, 2:MODELO, 3:IMG
        var dataModels = sheetModels.getRange(2, 1, lastRowModels - 1, 4).getValues();
        dataModels.forEach(function (row) {
            if (!row[0]) return;
            var fullName = (row[1] + " " + row[2]).trim();
            var modelOnly = String(row[2]).trim();

            models[row[0]] = {
                id: row[0],
                name: fullName,
                brand: row[1],
                model: row[2],
                image: row[3] ? BASE_URL + row[3] : "https://placehold.co/400x300/e0e0e0/333333?text=No+Image"
            };

            if (fullName) modelNameMap[fullName.toLowerCase()] = row[0];
            if (modelOnly) modelNameMap[modelOnly.toLowerCase()] = row[0];
        });
        db.models = models;
    }

    // 1. CARGAR CATEGORIAS
    var sheetCat = ss.getSheetByName("CONFIG_CATEGORIAS");
    var dataCat = sheetCat.getRange(2, 1, sheetCat.getLastRow() - 1, 2).getValues();
    var categories = [];

    // Agrupar subcategorías
    var catMap = {};
    dataCat.forEach(function (row) {
        var main = row[0] ? String(row[0]).trim() : ""; // CATEGORIA_PRINCIPAL
        var sub = row[1] ? String(row[1]).trim() : "";  // SUBCATEGORIA_DETALLE

        if (!main) return; // Skip empty categories

        if (!catMap[main]) catMap[main] = [];

        if (sub && catMap[main].indexOf(sub) === -1) {
            catMap[main].push(sub);
        }
    });
    db.categories = catMap;

    // 2. CARGAR PRODUCTOS
    var sheetProd = ss.getSheetByName("CATALOGO_PRODUCTOS");
    var lastRowProd = sheetProd.getLastRow();
    if (lastRowProd > 1) {
        // Columnas (Index 0-based):
        // 0: ID_REPUESTO (A)
        // 1: NOMBRE_COMERCIAL (B)
        // 3: MOTOS_COMPATIBLES (D)
        // 4: DESCRIPCION_TECNICA (E)
        // 5: CATEGORIA (F)
        // 6: SUBCATEGORIA (G)
        // 7: ID_IMG_1 (H)
        // 13: PRECIO_VENTA_SUGERIDO (N)
        // 14: PROMOCION_% (O)

        var headers = sheetProd.getRange(1, 1, 1, sheetProd.getLastColumn()).getValues()[0];

        // Dynamic Column Lookup
        var priceIdx = headers.indexOf("PRECIO_VENTA_SUGERIDO");
        var promoIdx = headers.indexOf("PROMOCION_%");
        var discountVipIdx = headers.indexOf("DESCUENTO_VIP_%");
        var priceVipIdx = headers.indexOf("PRECIO_VIP");
        
        var img1Idx = headers.indexOf("ID_IMG_1");
        var img2Idx = headers.indexOf("ID_IMG_2");
        var img3Idx = headers.indexOf("ID_IMG_3");

        // Fallback or Log if missing (optional but good practice to default to old knowns if logic allows, but 0 is safer here)
        // If not found, these are -1. Number(row[-1]) is NaN -> || 0 catches it.

        var dataProd = sheetProd.getRange(2, 1, lastRowProd - 1, sheetProd.getLastColumn()).getValues();

        var catalog = {}; // Raw Inventory: ID -> Data
        var groupsMap = {}; // UI Groups

        dataProd.forEach(function (row) {
            if (!row[0]) return; // Skip empty IDs

            var id = String(row[0]).trim();
            var commercialName = row[1];
            var category = row[5] ? String(row[5]).trim() : "";
            var subcategory = row[6] ? String(row[6]).trim() : "";
            var motosCompatibles = row[3] ? String(row[3]) : "";

            // Dynamic Price & Discount
            // If index is -1, row[-1] is undefined. Number(undefined) is NaN. || 0 handles it.
            var price = (priceIdx > -1) ? (Number(row[priceIdx]) || 0) : 0;
            var discountPct = (promoIdx > -1) ? (Number(row[promoIdx]) || 0) : 0;
            var discountVipPct = (discountVipIdx > -1) ? (Number(row[discountVipIdx]) || 0) : 0;
            var priceVip = (priceVipIdx > -1) ? (Number(row[priceVipIdx]) || 0) : 0;

            var description = row[4];
            var images = [];
            
            // Extract Images safely and dynamically
            if (img1Idx > -1 && row[img1Idx]) {
                var img1 = String(row[img1Idx]).trim();
                if (img1 !== "") images.push(BASE_URL + img1);
            } else if (img1Idx === -1 && row[7]) {
                // Fallback to hardcoded index 7 for backwards compatibility if header is renamed
                var img1 = String(row[7]).trim();
                if (img1 !== "") images.push(BASE_URL + img1);
            }

            if (img2Idx > -1 && row[img2Idx]) {
                var img2 = String(row[img2Idx]).trim();
                if (img2 !== "") images.push(BASE_URL + img2);
            }
            
            if (img3Idx > -1 && row[img3Idx]) {
                var img3 = String(row[img3Idx]).trim();
                if (img3 !== "") images.push(BASE_URL + img3);
            }

            var brandId = detectBrand(motosCompatibles);

            // 1. ADD TO CATALOG (Source of Truth)
            // We store the raw item data here.
            catalog[id] = {
                id: id,
                sku: id,
                name: commercialName,
                desc: description,
                price: price,
                images: images,
                // We can add more generic specs here if needed
                discount: discountPct * 100,
                discountVip: discountVipPct * 100,
                priceVip: priceVip
            };

            // 2. PROCESS GROUPS (UI Logic)
            var compatibilityList = motosCompatibles.split(/,|\\n/);

            compatibilityList.forEach(function (compStr) {
                compStr = compStr.trim();
                if (!compStr) return;

                var groupBrandId = detectBrand(compStr); // Brand for this specific context

                // Parsing Base Model vs Variant
                var baseModel = compStr;
                var variantName = "Estándar"; // Default variant name

                var regex = /(.+)\s+\((.+)\)/;
                var match = compStr.match(regex);

                if (match) {
                    baseModel = match[1].trim();
                    variantName = match[2].trim();
                }

                // Key for grouping
                var key = commercialName + "|" + category + "|" + subcategory + "|" + baseModel;

                var modelId = modelNameMap[baseModel.toLowerCase()] || baseModel;

                if (!groupsMap[key]) {
                    groupsMap[key] = {
                        // group_id matches the pattern used by UI
                        // But strictly, UI just needs the list
                        name: commercialName,
                        category: category,
                        subcategory: subcategory,
                        model: modelId,
                        brandId: groupBrandId,
                        discount: catalog[id].discount, // Assuming group shares discount logic or taken from first item
                        discountVip: catalog[id].discountVip,
                        variants: {}, // Variant Name -> Catalog ID
                        defaultVariant: null
                    };
                }

                // Map the variant name to the specific Catalog ID
                groupsMap[key].variants[variantName] = id;
            });

            // AUTO-DISCOVERY of Categories
            if (category && subcategory) {
                if (!db.categories[category]) db.categories[category] = [];
                if (db.categories[category].indexOf(subcategory) === -1) {
                    db.categories[category].push(subcategory);
                }
            }
        });

        // Finalize Groups List
        var groups = [];
        for (var k in groupsMap) {
            var g = groupsMap[k];
            var variantNames = Object.keys(g.variants);

            if (variantNames.length > 0) {
                // Determine default
                g.defaultVariant = variantNames[0];

                // For UI convenience, pre-fill "display" price/image from default
                // This allows the card to render something before lookup if needed, 
                // but ideally Flutter looks it up.
                // Let's NOT duplicate data to force Flutter to use the Catalog.
            }
            groups.push(g);
        }

        db.catalog = catalog;
        db.groups = groups; // Renamed from 'products' to 'groups'
    }


    // 2.5. CONFIGURACIÓN APP
    // Utilizamos notación de ruta para no sobreescribir otros posibles valores en el nodo 'config'
    db["config/url_qr"] = "https://res.cloudinary.com/..."; // REEMPLAZAR CON TU LINK DE CLOUDINARY

    // 3. ENVIAR A FIREBASE
    var options = {
        method: "patch",  // <-- Cambiado de "put" a "patch" para NO borrar toda la RTDB
        contentType: "application/json",
        payload: JSON.stringify(db)
    };

    var response = UrlFetchApp.fetch(FB_URL + ".json?auth=" + FB_SECRET, options);
    SpreadsheetApp.getUi().alert("✅ SINCRONIZACIÓN COMPLETADA\nDatos del catálogo enviados a Firebase sin afectar otros registros.");
}

// HEURÍSTICA DE MARCA (Primer palabra de compatibilidad o Universal)
function detectBrand(motosStr) {
    if (!motosStr) return "universal";
    var lower = motosStr.toLowerCase();

    if (lower.includes("universal")) return "universal";
    if (lower.includes("yamaha")) return "yamaha";
    if (lower.includes("honda")) return "honda";
    if (lower.includes("suzuki")) return "suzuki";
    if (lower.includes("kawasaki")) return "kawasaki";
    if (lower.includes("ktm")) return "ktm";
    if (lower.includes("bajaj")) return "bajaj";
    if (lower.includes("bmw")) return "bmw";

    // Fallback: Return first word
    var firstWord = motosStr.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    return firstWord || "universal";
}

// PARSEO DE CILINDRADAS
// Busca patrones como "(125cc)" en la cadena de motos
function parseCylinders(motosStr, price) {
    var prices = {};
    var found = false;

    // Regex para encontrar (NNNcc)
    var regex = /\((\d+cc)\)/g;
    var match;

    while ((match = regex.exec(motosStr)) !== null) {
        var cyl = match[1]; // "125cc"
        prices[cyl] = Number(price) || 0; // Asignamos el mismo precio base
        found = true;
    }

    if (found) {
        // Si encontramos cilindradas, devolvemos el mapa
        // Ordenar keys? No necesario para JSON object pero bueno para UI
        return { prices: prices, defaultCyl: null };
    }

    return { prices: null, defaultCyl: null };
}
