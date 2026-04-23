// =========================================================
// 📡 SINCRONIZACIÓN ALMACENES -> FIREBASE
// =========================================================

var FB_URL = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
var FB_SECRET = "a0Yw5Rm9lqZrr2HVUXV1Q9KyJdU0cGl4q1YK3BhB";

function SYNC_FIREBASE() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("GESTION_ALMACENES");

    if (!sheet) {
        SpreadsheetApp.getUi().alert("❌ No se encontró la hoja 'GESTION_ALMACENES'.");
        return;
    }

    var lastRow = sheet.getLastRow();
    if (lastRow < 2) {
        SpreadsheetApp.getUi().alert("⚠️ No hay almacenes para sincronizar.");
        return;
    }

    // Leer datos: A:ID, B:Nombre, C:Direccion, D:Responsable, E:Estado
    var data = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    var stores = {};

    data.forEach(function (row) {
        var id = String(row[0]).trim();
        var nombre = row[1];
        var direccion = row[2];
        var responsable = row[3];
        var estado = row[4];

        if (!id) return; // Saltar filas sin ID

        stores[id] = {
            id: id,
            name: nombre,
            address: direccion,
            responsible: responsable,
            status: estado || 'ACTIVO', // Default to ACTIVO if empty
            // Opcional: Agregar timestamp de actualización
            updatedAt: new Date().toISOString()
        };
    });

    // Enviar a Firebase (Nodo 'stores')
    var options = {
        method: "put",
        contentType: "application/json",
        payload: JSON.stringify(stores)
    };

    try {
        var url = FB_URL + "stores.json?auth=" + FB_SECRET;
        var response = UrlFetchApp.fetch(url, options);

        if (response.getResponseCode() == 200) {
            SpreadsheetApp.getUi().alert("✅ ALMACENES SINCRONIZADOS\nSe actualizaron " + Object.keys(stores).length + " almacenes en Firebase.");
        } else {
            SpreadsheetApp.getUi().alert("⚠️ Error al sincronizar: " + response.getContentText());
        }
    } catch (e) {
        SpreadsheetApp.getUi().alert("❌ Error de comunicación con Firebase:\n" + e.toString());
    }
}

// =========================================================
// 🔄 SINCRONIZACIÓN INVENTARIO (RESUMEN_STOCK) -> FIREBASE
// =========================================================
function SYNC_INVENTARIO() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("RESUMEN_STOCK");

    if (!sheet) {
        SpreadsheetApp.getUi().alert("❌ No se encontró la hoja 'RESUMEN_STOCK'.");
        return;
    }

    var lastRow = sheet.getLastRow();
    var lastCol = sheet.getLastColumn();

    if (lastRow < 2) {
        SpreadsheetApp.getUi().alert("⚠️ No hay datos de inventario para sincronizar.");
        return;
    }

    // Headers are in Row 1. Warehouse columns start from Col 5 (E) onwards per setupResumenStock
    // A: ID, B: Name, C: Motos, D: Total, E... : Warehouses
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var warehouseIndices = []; // Stores indices of warehouse columns

    // Identify Warehouse Columns (Indices 4 to end, i.e., 5th column 0-indexed is 4)
    for (var i = 4; i < headers.length; i++) {
        var headerName = headers[i];
        if (headerName && headerName !== "") {
            warehouseIndices.push({ index: i, name: headerName });
        }
    }

    if (warehouseIndices.length === 0) {
        SpreadsheetApp.getUi().alert("⚠️ No se detectaron columnas de almacenes en RESUMEN_STOCK.");
        return;
    }

    // Read Data (Row 2 to Last)
    var data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
    var inventoryUpdate = {};

    /*
      Structure to build:
      inventory: {
        "ALM001": {
          "REP-001": 10,
          "REP-002": 5
        },
        "ALM002": { ... }
      }
    */

    // Initialize objects for found warehouses
    warehouseIndices.forEach(function (wh) {
        // Remove emoji if present in header for cleaner ID, though header usually matches sheet name
        // The header in RESUMEN_STOCK is "📦 ALM001" or just "ALM001"? 
        // In actualizResumenStock: sheetResumen.getRange(1, colIndex).setValue(nombreHojaAlmacen)
        // nombreHojaAlmacen is "📦 ALM001".
        // Let's clean it to just use "ALM001" as key if it has the box.
        var cleanName = wh.name.replace("📦 ", "").trim();
        inventoryUpdate[cleanName] = {};
    });

    data.forEach(function (row) {
        var productId = String(row[0]).trim(); // Col A
        if (!productId) return;

        warehouseIndices.forEach(function (wh) {
            var rawValue = row[wh.index];
            var stock = parseInt(rawValue);
            if (isNaN(stock)) stock = 0;

            var cleanName = wh.name.replace("📦 ", "").trim();
            inventoryUpdate[cleanName][productId] = stock;
        });
    });


    // Send to Firebase (Node 'inventory')
    // We use PATCH to update specific keys if we wanted partial, but here we likely want full sync per store?
    // Data size might be large. If massive, might need batching. For now, assuming manageable.
    // Use PUT to replace entire inventory structure or PATCH to update.
    // To avoid deleting other stores not in this sheet (unlikely?), PUT to /inventory is safest to ensure exact match with Sheet.

    var options = {
        method: "put",
        contentType: "application/json",
        payload: JSON.stringify(inventoryUpdate)
    };

    try {
        var url = FB_URL + "inventory.json?auth=" + FB_SECRET;
        var response = UrlFetchApp.fetch(url, options);

        if (response.getResponseCode() == 200) {
            // Optional: Toast instead of Alert for non-intrusive auto-sync
            SpreadsheetApp.getActiveSpreadsheet().toast("Inventario sincronizado con Firebase", "🔥 Sync");
        } else {
            console.error("Error Sync Inventario: " + response.getContentText());
        }
    } catch (e) {
        console.error("Exception Sync Inventario: " + e.toString());
    }
}
// =========================================================
// 🔄 ACTUALIZACIÓN UNICA (HISTORIAL STOCK) -> FIREBASE
// =========================================================
function SYNC_SINGLE_PRODUCT(idAlmacen, idProducto) {
    if (!idAlmacen || !idProducto) return;

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = "📦 " + idAlmacen;
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
        // Fallback: Try without box emoji just in case implementation varies, 
        // but standard is with emoji.
        console.error("Sheet not found for: " + sheetName);
        return;
    }

    // Find Product in Warehouse Sheet
    // A: ID ... H: Final Stock
    // We need to search Col A for idProducto and get Col H.

    // Optimization: Use TextFinder or get data. Data is safer.
    // Assuming size isn't massive logic-blocking. TextFinder is fast.
    var finder = sheet.getRange("A:A").createTextFinder(idProducto).matchEntireCell(true);
    var cell = finder.findNext();

    if (!cell) {
        console.warn("Product " + idProducto + " not found in " + sheetName);
        return;
    }

    var row = cell.getRow();
    // Col H is index 8.
    var stockFinal = sheet.getRange(row, 8).getValue();

    // Validate number
    if (stockFinal === "" || isNaN(stockFinal)) stockFinal = 0;

    // UPDATE FIREBASE
    // inventory/ALMID/PRODID = stock
    var url = FB_URL + "inventory/" + idAlmacen + "/" + idProducto + ".json?auth=" + FB_SECRET;

    var options = {
        method: "put",
        contentType: "application/json",
        payload: JSON.stringify(stockFinal)
    };

    try {
        var response = UrlFetchApp.fetch(url, options);
        if (response.getResponseCode() != 200) {
            throw "Firebase Error: " + response.getContentText();
        }
    } catch (e) {
        throw e;
    }
}
