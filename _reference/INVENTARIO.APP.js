/**
 * SISTEMA DE INVENTARIO V1
 * Gestiona Almacenes y Stock Global sincronizado con Catálogo Maestro.
 */

var ID_CATALOGO = "1Ki8_9wIKK6io60CGNg4jUIAbdYDAe5M30T5dMSl7KdQ";
var HOJA_CATALOGO = "CATALOGO_PRODUCTOS";
var ID_USUARIOS = "1nieaV8q0U2F5zDN5X7S1bmLQODhY77pdSdlpLl5pnDk";

// FIREBASE CONFIG
var FB_URL = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
var FB_SECRET = "a0Yw5Rm9lqZrr2HVUXV1Q9KyJdU0cGl4q1YK3BhB";

// =========================================================
// 🌐 WEBHOOK HANDLER (DO POST)
// =========================================================
function doPost(e) {
    try {
        var data = JSON.parse(e.postData.contents);

        if (data.action === "registrar_venta") {
            var result = registrarVentaDesdeTelegram(data.orderId, data.vendedor, data.clientName, data.clientPhone, data.clientRole);
            return ContentService.createTextOutput(JSON.stringify({ status: "ok", result: result })).setMimeType(ContentService.MimeType.JSON);
        }

        return ContentService.createTextOutput(JSON.stringify({ status: "ignored" })).setMimeType(ContentService.MimeType.JSON);
    } catch (error) {
        return ContentService.createTextOutput(JSON.stringify({ status: "error", message: error.toString() })).setMimeType(ContentService.MimeType.JSON);
    }
}

function registrarVentaDesdeTelegram(orderId, vendedorTelegram, clientName, clientPhone, clientRole) {
    if (!orderId) throw "No Order ID provided";

    var lock = LockService.getScriptLock();
    try {
        lock.waitLock(30000); // Esperar hasta 30s por el turno

        // 1. Fetch Order from Firebase
        var url = FB_URL + "orders/" + orderId + ".json?auth=" + FB_SECRET;
        var response = UrlFetchApp.fetch(url);
        var order = JSON.parse(response.getContentText());

        if (!order) throw "Order " + orderId + " not found in Firebase";

        // 1.1 Parsing - Cliente & Role
        // Priority: Payload > Order > Default
        // CLIENTE (Name)
        var clienteName = clientName || order.name || order.userName || "Cliente Telegram";
        // PHONE (New Column)
        var clientePhone = clientPhone || order.phoneNumber || order.phone || "";

        var roleRaw = clientRole || order.userRole || "client";

        // Normalize Role: client or vip
        var tipoCliente = "client";
        if (roleRaw.toLowerCase() === "vip" || roleRaw.toLowerCase() === "admin") {
            tipoCliente = "vip";
        } else {
            tipoCliente = "client";
        }

        // 1.2 Parsing - Almacen
        // Logic: Try deliveryDetails.storeId. If empty, leave blank (requires manual check in sheet).
        var almacen = "";
        if (order.deliveryDetails && order.deliveryDetails.storeId) {
            almacen = order.deliveryDetails.storeId;
        }

        var cart = order.cart || [];
        var date = new Date(); // Ahora

        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var sheetVentas = ss.getSheetByName("HISTORIAL_VENTAS");
        if (!sheetVentas) throw "Hoja HISTORIAL_VENTAS no existe";

        // 2. Insert Rows
        // Headers: FECHA, HORA, ALMACEN, VENDEDOR, CLIENTE, TIPO_CLIENTE, ID_PROD, PRODUCTO, CANTIDAD, PRECIO_UNIT, SUBTOTAL, CONFIRMAR_VENTA
        var rows = [];

        for (var i = 0; i < cart.length; i++) {
            var item = cart[i];

            var idProd = item.id || item.productId || "";
            var producto = item.name || item.productName || "Desconocido";
            var cantidad = item.quantity || 1;

            // PRICE LOGIC: Use finalPrice (discounted) if available, otherwise raw price
            var precio = item.finalPrice !== undefined ? item.finalPrice : (item.price || 0);
            var subtotal = cantidad * precio;

            rows.push([
                date,                   // A: Fecha
                date,                   // B: Hora
                orderId,                // C: ID_PEDIDO
                almacen,                // D: Almacen
                vendedorTelegram,       // E: Vendedor
                clienteName,            // F: CLIENTE (Name)
                clientePhone,           // G: PHONE (New)
                tipoCliente,            // H: TIPO_CLIENTE
                idProd,                 // I: ID_PROD
                producto,               // J: PRODUCTO
                cantidad,               // K: CANTIDAD
                precio,                 // L: PRECIO_UNIT
                subtotal,               // M: SUBTOTAL
                true                    // N: CONFIRMAR_VENTA
            ]);
        }

        if (rows.length > 0) {
            // FIX: getLastRow() might return 1000 if checkboxes/formulas are present.
            // We scan Column A to find the real last row with data.
            var lastRowWithData = 1; // Default to header
            var lastRow = sheetVentas.getLastRow();

            if (lastRow > 1) {
                // Get all values in Col A up to the sheet's physical last row
                var data = sheetVentas.getRange(1, 1, lastRow, 1).getValues();
                // Loop backwards
                for (var i = data.length - 1; i >= 0; i--) {
                    if (data[i][0] !== "" && data[i][0] != null) {
                        lastRowWithData = i + 1;
                        break;
                    }
                }
            }

            var nextRow = lastRowWithData + 1;

            // Ensure we check if nextRow implies we need more rows in the sheet
            var maxRows = sheetVentas.getMaxRows();
            if (nextRow + rows.length > maxRows) {
                sheetVentas.insertRowsAfter(maxRows, rows.length);
            }

            var range = sheetVentas.getRange(nextRow, 1, rows.length, 14);
            range.setValues(rows);
            return "Inserted " + rows.length + " rows for Order " + orderId + " at row " + nextRow;
        }

        return "No items in cart";

    } catch (e) {
        throw e;
    } finally {
        lock.releaseLock();
    }
}

// =========================================================
// ⚡ ACTIVADOR AUTOMÁTICO (INSTALABLE)
// =========================================================
// IMPORTANTE: Esta función debe configurarse como un ACTIVADOR INSTALABLE.
// No la llames "onEdit" simple, porque "onEdit" no tiene permisos para conectar a Firebase.
// Ve a Reloj (Triggers) -> Añadir Activador -> manejarEdicion -> De la hoja -> Al editar.
function manejarEdicion(e) {
    if (!e) return;
    var range = e.range;
    var sheet = range.getSheet();
    var sheetName = sheet.getName();
    var col = range.getColumn();
    var row = range.getRow();
    var val = e.value;

    // CREAR NUEVO ALMACEN (GESTION_ALMACENES Col 6 / F)
    if (sheetName == "GESTION_ALMACENES" && col == 6 && val == "TRUE") {
        range.setValue(false); // Uncheck inmediatamente
        var idAlmacen = sheet.getRange(row, 1).getValue();
        if (idAlmacen && idAlmacen != "") {
            abrirHojaDeAlmacen(idAlmacen);
        } else {
            SpreadsheetApp.getUi().alert("⚠️ Debes ingresar un ID de Almacén primero (Columna A).");
        }
    }

    // CHECK HISTORIAL STOCK (Col J / 10) -> CONFIRMAR ENTRADA
    if (sheetName == "HISTORIAL_STOCK" && col == 10 && val == "TRUE") {
        // Prevent re-triggering if logic changes safely, but "TRUE" string check is good.

        // 1. GET DATA BEFORE CHANGE
        var idAlmacen = sheet.getRange(row, 3).getValue();
        if (!idAlmacen || idAlmacen === "") {
            SpreadsheetApp.getUi().alert("⚠️ Debes seleccionar un ALMACEN (Columna C) antes de confirmar la entrada.");
            range.setValue(false); // Uncheck
            return;
        }

        var idProducto = sheet.getRange(row, 5).getValue();

        // 2. MARK AS DONE FIRST ("✅") AND STAMP DATE/TIME
        // This is CRITICAL because the Warehouse Formula (CANTIDAD_ENTRADAS) depends on this column being "✅".
        // Use current timestamp if Date/Time columns are empty (which they should be now).
        var now = new Date();
        // Check if Date (Col 1) is empty before overwriting? Or always overwrite on confirm?
        // User request: "solo se llene cuando haga check". Implies overwrite or fill.
        sheet.getRange(row, 1).setValue(now); // FECHA
        sheet.getRange(row, 2).setValue(now); // HORA

        range.setValue("✅").setHorizontalAlignment("center"); // Lock;
        SpreadsheetApp.flush(); // Force formula recalculation

        try {
            // 3. SYNC (Now reading updated values)
            if (typeof SYNC_SINGLE_PRODUCT === 'function') {
                SYNC_SINGLE_PRODUCT(idAlmacen, idProducto);
            } else {
                console.warn("SYNC_SINGLE_PRODUCT not found? Using Full Sync.");
                if (typeof SYNC_INVENTARIO === 'function') SYNC_INVENTARIO();
            }

        } catch (err) {
            range.setValue("❌");
            SpreadsheetApp.getUi().alert("Error al sincronizar: " + err.toString());
        }
    }

    // LISTENER PARA BALANCE -> CERRAR PERIODO
    if (sheetName == "BALANCE" && col == 6 && val == "TRUE") {
        // 1. VALIDACION
        var idAlmacen = sheet.getRange(row, 1).getValue();
        if (!idAlmacen || idAlmacen == "") {
            range.setValue(false); // Uncheck
            SpreadsheetApp.getUi().alert("⚠️ Selecciona un almacén primero.");
            return;
        }

        // 2. CONFIRMACION
        var ui = SpreadsheetApp.getUi();
        var response = ui.alert('⚠️ CERRAR PERIODO', '¿Confirmar cierre de periodo para: ' + idAlmacen + '?\n\nLos datos actuales (Ventas, Stocks) se guardarán en esta fila como HISTORIAL y se reiniciará el ciclo.', ui.ButtonSet.YES_NO);

        if (response != ui.Button.YES) {
            range.setValue(false);
            return;
        }

        // 3. CONGELAR DATOS (HISTORIAL)
        // Convertimos las fórmulas de esta fila en valores estáticos
        var dataRange = sheet.getRange(row, 2, 1, 4); // B, C, D, E
        var currentValues = dataRange.getValues();
        dataRange.setValues(currentValues); // Overwrite formulas

        // 4. EJECUTAR CIERRE (LOGICA DE NEGOCIO)
        try {
            cerrarPeriodoAlmacen(idAlmacen);
        } catch (err) {
            SpreadsheetApp.getUi().alert("❌ Error: " + err);
            return;
        }

        // 5. MARCAR COMO CERRADO
        var now = new Date();
        sheet.getRange(row, 6).setValue("CERRADO").setBackground("#d9d9d9"); // Text instead of Checkbox
        sheet.getRange(row, 6).clearDataValidations(); // Remove checkbox
        sheet.getRange(row, 7).setValue(now); // New Col G: FIN_PERIODO

        // 6. OPCIONAL: MENSAJE
        // SpreadsheetApp.getUi().alert("✅ Periodo cerrado y guardado en historial.");
    }
}

// =========================================================
// 📦 GESTIÓN DE ALMACENES
// =========================================================
function abrirHojaDeAlmacen(idAlmacen) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var nombreHoja = "📦 " + idAlmacen;
    var sheet = ss.getSheetByName(nombreHoja);

    if (!sheet) {
        // 1. CREAR HOJA
        sheet = ss.insertSheet(nombreHoja);

        // 2. HEADERS
        // A: ID, B: Nombre, C: Motos, D: Ubicacion, E: Cantidad, F: Ventas, G: Entradas, H: Final, I: Estado, J: Sugerido, K: Oferta, L: VIP
        var headers = ["ID_REPUESTO", "NOMBRE_PRODUCTO", "MOTOS_COMPATIBLES", "UBICACION_EXACTA", "CANTIDAD", "CANTIDAD_VENTAS", "CANTIDAD_ENTRADAS", "CANTIDAD_FINAL", "ESTADO", "PRECIO_SUGERIDO", "PRECIO_OFERTA", "PRECIO_VIP"];
        sheet.getRange("A1:L1").setValues([headers])
            .setFontWeight("bold")
            .setBackground("#4c4c4c")
            .setFontColor("white")
            .setHorizontalAlignment("center");

        // CONFIG: FECHA DE CORTE (Hidden in P1)
        // Default: Muy al pasado para incluir todo
        sheet.getRange("P1").setValue(new Date("2020-01-01"));
        sheet.hideColumns(16); // Hide P

        // 3. DATOS DEL CATALOGO (IMPORTRANGE SPLIT)
        // Part 1: ID, Name, Motos -> Cols A, B, C
        var formulaLeft = '=QUERY(IMPORTRANGE("' + ID_CATALOGO + '"; "' + HOJA_CATALOGO + '!A2:R"); "SELECT Col1, Col2, Col4 WHERE Col1 IS NOT NULL"; 0)';
        sheet.getRange("A2").setFormula(formulaLeft);

        // Part 2: Prices -> Cols J, K, L (Sugerido, Oferta, VIP)
        // Catalog: N(14)=Sugerido, Q(17)=Oferta, R(18)=VIP
        // now in J (10)
        var formulaRight = '=QUERY(IMPORTRANGE("' + ID_CATALOGO + '"; "' + HOJA_CATALOGO + '!A2:R"); "SELECT Col14, Col17, Col18 WHERE Col1 IS NOT NULL"; 0)';
        sheet.getRange("J2").setFormula(formulaRight);

        // 4. FORMULAS STOCK DINAMICO CON FECHA DE CORTE (P1)

        // F: CANTIDAD_VENTAS (SUMIFS from HISTORIAL_VENTAS)
        // Check Date (Col A) >= P1
        // NEW COLUMNS: K=Cantidad (was J), I=ID_PROD (was H), N=Confirm (was M)
        var formulaVentas = '=MAP(A2:A; LAMBDA(id; IF(id="";""; IFNA(SUMIFS(HISTORIAL_VENTAS!K:K; HISTORIAL_VENTAS!I:I; id; HISTORIAL_VENTAS!D:D; "' + idAlmacen + '"; HISTORIAL_VENTAS!N:N; TRUE; HISTORIAL_VENTAS!A:A; ">=" & $P$1); 0))))';
        sheet.getRange("F2").setFormula(formulaVentas);

        // G: CANTIDAD_ENTRADAS (SUMIFS from HISTORIAL_STOCK)
        // Condition: ID match, Almacen Match, CONFIRMAR_ENTRADA (Col 10 / J) is "✅"
        // Check Date (Col A) >= P1
        var formulaEntradas = '=MAP(A2:A; LAMBDA(id; IF(id="";""; IFNA(SUMIFS(HISTORIAL_STOCK!G:G; HISTORIAL_STOCK!E:E; id; HISTORIAL_STOCK!C:C; "' + idAlmacen + '"; HISTORIAL_STOCK!J:J; "✅"; HISTORIAL_STOCK!A:A; ">=" & $P$1); 0))))';
        sheet.getRange("G2").setFormula(formulaEntradas);

        // H: CANTIDAD_FINAL (Inicial + Entradas - Ventas)
        // E: Inicial, F: Ventas, G: Entradas
        var formulaFinal = '=ARRAYFORMULA(IF(A2:A="";""; N(E2:E) + N(G2:G) - N(F2:F)))';
        sheet.getRange("H2").setFormula(formulaFinal);

        // I: ESTADO (Check Final H)
        sheet.getRange("I2").setFormula('=ARRAYFORMULA(IF(H2:H="";""; IF(H2:H<=0; "🔴 AGOTADO"; IF(H2:H<5; "🟡 BAJO"; "🟢 OK"))))');

        // 5. FORMATTING
        sheet.setFrozenRows(1);
        sheet.autoResizeColumns(1, 12);
        sheet.getRange("D2:D").setBackground("#fff2cc"); // Input User (Ubicacion)
        sheet.getRange("E2:E").setBackground("#fff2cc"); // Input User (Cantidad Inicial)
        sheet.getRange("F2:H2").setBackground("#f3f3f3").setFontColor("#555"); // Calculated
        sheet.getRange("F2:F").setFontWeight("bold").setFontColor("#cc0000"); // Ventas Red
        sheet.getRange("G2:G").setFontWeight("bold").setFontColor("#006600"); // Entradas Green
        sheet.getRange("H2:H").setFontWeight("bold").setFontColor("black"); // Final

        // 6. ACTUALIZAR RESUMEN
        actualizarResumenStock(idAlmacen, nombreHoja);

        SpreadsheetApp.getUi().alert("✅ Almacén Creado: " + nombreHoja + "\n\nRecuerda dar permisos de 'Allow Access' en la celda A2 si ves #REF!");
    } else {
        sheet.activate();
        SpreadsheetApp.getUi().alert("ℹ️ El almacén ya existe.");
    }
}

function actualizarResumenStock(idAlmacen, nombreHojaAlmacen) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetResumen = ss.getSheetByName("RESUMEN_STOCK");

    if (!sheetResumen) {
        setupResumenStock(ss);
        sheetResumen = ss.getSheetByName("RESUMEN_STOCK");
    }

    var lastCol = sheetResumen.getLastColumn();
    var headerRange = sheetResumen.getRange(1, 1, 1, lastCol);
    var headers = headerRange.getValues()[0];

    var colIndex = -1;
    for (var i = 0; i < headers.length; i++) {
        if (headers[i] == nombreHojaAlmacen) {
            colIndex = i + 1;
            break;
        }
    }

    if (colIndex == -1) {
        colIndex = lastCol + 1;
        sheetResumen.getRange(1, colIndex).setValue(nombreHojaAlmacen).setFontWeight("bold").setBackground("#e6f7ff");
        // FIX: Update VLOOKUP to target Column 8 (H) for Final Stock
        var formulaStock = '=ARRAYFORMULA(IF($A2:$A="";""; IFNA(VLOOKUP($A2:$A; \'' + nombreHojaAlmacen + '\'!$A:$H; 8; FALSE); 0)))';
        sheetResumen.getRange(2, colIndex).setFormula(formulaStock);

        // Sum total logic
        var letter = columnToLetter(colIndex);
        var formulaTotal = '=ARRAYFORMULA(IF(A2:A="";""; MMULT(N(IFERROR(E2:' + letter + ';0)); SEQUENCE(COLUMNS(E2:' + letter + ');1;1;0))))';
        sheetResumen.getRange("D2").setFormula(formulaTotal);
    }
}

function columnToLetter(column) {
    var temp, letter = '';
    while (column > 0) {
        temp = (column - 1) % 26;
        letter = String.fromCharCode(temp + 65) + letter;
        column = (column - temp - 1) / 26;
    }
    return letter;
}

// =========================================================
// ⚖️ BALANCE Y CIERRE DE PERIODO
// =========================================================

function setupBalance(ss) {
    var name = "BALANCE";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }
    // NO sheet.clear() -> Preserve History

    // UPDATED HEADERS: Added "FIN_PERIODO"
    var headers = ["ALMACEN_SELECCIONADO", "INICIO_PERIODO", "TOTAL_PRODUCTOS", "VALORIZADO", "VENTAS_PERIODO", "CERRAR_PERIODO", "FIN_PERIODO"];
    sheet.getRange("A1:G1").setValues([headers]).setFontWeight("bold").setBackground("#8e44ad").setFontColor("white");

    var maxRows = 50; // Prepare 50 rows for history/usage

    // A: Validation (Almacenes)
    var rangeAlmacenes = ss.getSheetByName("GESTION_ALMACENES").getRange("A2:A");
    var ruleAlm = SpreadsheetApp.newDataValidation().requireValueInRange(rangeAlmacenes, true).setAllowInvalid(true).build();
    sheet.getRange(2, 1, maxRows, 1).setDataValidation(ruleAlm).setBackground("#fff2cc");

    // F: Validation (Checkbox)
    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange(2, 6, maxRows, 1).setDataValidation(chk);

    // FORMULAS: Only apply to rows that are NOT closed (Col G is empty)
    var valsG = sheet.getRange(2, 7, maxRows, 1).getValues();
    var firstOpenIndex = -1;

    for (var i = 0; i < maxRows; i++) {
        if (!valsG[i][0] || valsG[i][0] === "") {
            firstOpenIndex = i;
            break;
        }
    }

    if (firstOpenIndex !== -1) {
        var startRow = firstOpenIndex + 2;
        var numRows = maxRows - firstOpenIndex;
        var formulaMatrix = [];

        for (var r = 0; r < numRows; r++) {
            var rowNum = startRow + r;
            var f_start = '=IF(A' + rowNum + '="";"-"; IFNA(TEXT(INDIRECT("\'📦 "&A' + rowNum + '&"\'!P1"); "dd/mm/yyyy hh:mm:ss"); "N/A"))';
            var f_count = '=IF(A' + rowNum + '="";0; COUNTIF(INDIRECT("\'📦 "&A' + rowNum + '&"\'!H2:H"); ">0"))';
            var f_valor = '-';
            // NEW COLUMNS: M=Subtotal (was L), N=Confirm (was M)
            var f_ventas = '=IF(A' + rowNum + '=""; 0; IFNA(SUMIFS(HISTORIAL_VENTAS!M:M; HISTORIAL_VENTAS!D:D; A' + rowNum + '; HISTORIAL_VENTAS!N:N; TRUE; HISTORIAL_VENTAS!A:A; ">=" & INDIRECT("\'📦 "&A' + rowNum + '&"\'!P1")); 0))';

            // Col B, C, D, E
            formulaMatrix.push([f_start, f_count, f_valor, f_ventas]);
        }

        // Apply formulas in batch
        // Note: D is set as value "-", setFormula might treat it as string formula. 
        // Mix of formulas and values? setFormulas accepts strings. "-" is just a string. 
        // Ideally setValues for constant, setFormulas for formulas. 
        // But setFormulas works for constants if they are strings? No, it might error if not check.
        // Actually, let's use setValues for D separately or just formula '="-"'

        var formulaMatrixFinal = formulaMatrix.map(row => [row[0], row[1], '="-"', row[3]]);
        sheet.getRange(startRow, 2, numRows, 4).setFormulas(formulaMatrixFinal);

        // Fix Number Format for E (Ventas)
        sheet.getRange(startRow, 5, numRows, 1).setNumberFormat("[$Bs-4000] #,##0.00");
    }

    sheet.autoResizeColumns(1, 7);
}

function cerrarPeriodoAlmacen(idAlmacen) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = "📦 " + idAlmacen;
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
        SpreadsheetApp.getUi().alert("❌ No se encontró la hoja del almacén: " + sheetName);
        return;
    }

    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    // 1. FREEZE VALUES: Copiar CANTIDAD_FINAL (H) a CANTIDAD (E)
    // Esto establece el nuevo punto de partida.
    var rangeFinal = sheet.getRange(2, 8, lastRow - 1, 1); // Col H (8)
    var valuesFinal = rangeFinal.getValues();

    var rangeInicial = sheet.getRange(2, 5, lastRow - 1, 1); // Col E (5)
    rangeInicial.setValues(valuesFinal); // Overwrite Initial with Final

    // 2. UPDATE CUTOFF DATE (P1)
    // Al actualizar esta fecha, las fórmulas de VENTAS y ENTRADAS (Col F y G)
    // devolverán 0 automáticamente porque buscarán fechas >= AHORA.
    var now = new Date();
    sheet.getRange("P1").setValue(now);

    SpreadsheetApp.flush(); // Force recalc

    // 3. ACTUALIZAR RESUMEN (Por si acaso)
    actualizarResumenStock(idAlmacen, sheetName);

    SpreadsheetApp.getUi().alert("✅ CIERRE COMPLETADO para " + idAlmacen + "\n\n- Stocks Iniciales actualizados.\n- Ventas y Entradas reiniciadas a 0.\n- Nueva fecha de corte: " + now.toLocaleString());
}


// =========================================================
// ⚙️ INSTALADOR
// =========================================================
function INSTALAR_SISTEMA_INVENTARIO() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. HOJA GESTION ALMACENES
    setupGestionAlmacenes(ss);

    // 2. HOJA RESUMEN STOCK
    setupResumenStock(ss);

    // 3. HOJA HISTORIAL VENTAS
    setupHistorialVentas(ss);

    // 4. HOJA HISTORIAL STOCK
    setupHistorialStock(ss);

    // 5. HOJA BALANCE
    setupBalance(ss);

    SpreadsheetApp.getUi().alert("✅ SISTEMA INSTALADO\n\n1. Ve a 'GESTION_ALMACENES' para crear tus depósitos.\n2. Autoriza el IMPORTRANGE la primera vez.\n3. Historial de Ventas y Stock listos.\n4. Hoja BALANCE creada.");
}

function setupHistorialStock(ss) {
    var name = "HISTORIAL_STOCK";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    // Headers
    // A:FECHA, B:HORA, C:ALMACEN, D:RESPONSABLE, E:ID_PROD, F:PRODUCTO, G:CANTIDAD, H:NOTA, I:ID_PEDIDO, J:CONFIRMAR_ENTRADA
    var headers = ["FECHA", "HORA", "ALMACEN", "RESPONSABLE", "ID_PROD", "PRODUCTO", "CANTIDAD", "NOTA", "ID_PEDIDO", "CONFIRMAR_ENTRADA"];

    // Check if headers exist or force update
    sheet.getRange("A1:J1").setValues([headers])
        .setFontWeight("bold")
        .setBackground("#2c3e50") // Dark Blue/Grey
        .setFontColor("white");

    // Formatos
    sheet.getRange("A2:A").setNumberFormat("dd/mm/yyyy");
    sheet.getRange("B2:B").setNumberFormat("hh:mm am/pm");

    // Validation for Almacen (C)
    var rangeAlmacenes = ss.getSheetByName("GESTION_ALMACENES").getRange("A2:A");
    var ruleAlm = SpreadsheetApp.newDataValidation().requireValueInRange(rangeAlmacenes, true).setAllowInvalid(true).build();
    sheet.getRange("C2:C").setDataValidation(ruleAlm);

    // Auto-Populate Product Name (F) from ID (E) using RESUMEN_STOCK
    sheet.getRange("F2").setFormula('=ARRAYFORMULA(IF(E2:E="";""; IFNA(VLOOKUP(E2:E; RESUMEN_STOCK!A:B; 2; FALSE); "??")))');

    // Validation for CONFIRMAR_ENTRADA (J)
    // We start with Checkbox. onEdit will change it to '✅' text.
    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("J2:J").setDataValidation(chk);

    // Freeze
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 10);
}

function setupHistorialVentas(ss) {
    var name = "HISTORIAL_VENTAS";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    // A: FECHA, B: HORA, C: ID_PEDIDO, D: ALMACEN, E: VENDEDOR, F: CLIENTE, G: PHONE, H: TIPO_CLIENTE, I: ID_PROD, J: PRODUCTO, K: CANTIDAD, L: PRECIO_UNIT, M: SUBTOTAL, N: CONFIRMAR_VENTA
    var headers = ["FECHA", "HORA", "ID_PEDIDO", "ALMACEN", "VENDEDOR", "CLIENTE", "PHONE", "TIPO_CLIENTE", "ID_PROD", "PRODUCTO", "CANTIDAD", "PRECIO_UNIT", "SUBTOTAL", "CONFIRMAR_VENTA"];

    // Check if headers exist or force update
    sheet.getRange("A1:N1").setValues([headers])
        .setFontWeight("bold")
        .setBackground("#333")
        .setFontColor("white");

    // Formatos
    sheet.getRange("A2:A").setNumberFormat("dd/mm/yyyy");
    sheet.getRange("B2:B").setNumberFormat("hh:mm am/pm");
    sheet.getRange("L2:M").setNumberFormat("[$Bs-4000] #,##0.00"); // PrecioUnit, Subtotal

    // Validation for Almacen (D) - UNCHANGED
    var rangeAlmacenes = ss.getSheetByName("GESTION_ALMACENES").getRange("A2:A");
    var ruleAlm = SpreadsheetApp.newDataValidation().requireValueInRange(rangeAlmacenes, true).setAllowInvalid(true).build();
    sheet.getRange("D2:D").setDataValidation(ruleAlm);

    // Validation for TIPO_CLIENTE (H) - WAS G
    var tipos = ["client", "vip"];
    var ruleTipo = SpreadsheetApp.newDataValidation().requireValueInList(tipos, true).setAllowInvalid(true).build();
    sheet.getRange("H2:H").setDataValidation(ruleTipo);

    // Auto-Populate Fields
    // J (Producto): VLOOKUP from Catalog using ID (I) - WAS I/H
    sheet.getRange("J2").setFormula('=ARRAYFORMULA(IF(I2:I="";""; IFNA(VLOOKUP(I2:I; RESUMEN_STOCK!A:B; 2; FALSE); "??")))');

    // L (Precio Unit): INDIRECT Lookup based on TIPO_CLIENTE (H) - WAS K/G
    var formulaPrecio = '=MAP(D2:D; I2:I; H2:H; LAMBDA(alm; id; tipo; IF(OR(alm=""; id=""); ""; IFNA(VLOOKUP(id; INDIRECT("\'📦 " & alm & "\'!A:K"); IFS(tipo="vip"; 11; TRUE; 9); 0); 0))))';
    sheet.getRange("L2").setFormula(formulaPrecio);

    // M (Subtotal): Cantidad (K) * Precio (L) - WAS L/J/K
    sheet.getRange("M2").setFormula('=ARRAYFORMULA(IF(K2:K="";""; K2:K * L2:L))');

    // Checkbox Col N - WAS M
    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("N2:N").setDataValidation(chk);

    // Freeze
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 14);
}

function setupGestionAlmacenes(ss) {
    var name = "GESTION_ALMACENES";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    var headers = ["ID_ALMACEN", "NOMBRE_ALMACEN", "DIRECCION_ALMACEN", "RESPONSABLE", "ESTADO", "CREAR_HOJA (Check)"];

    sheet.clear();
    sheet.getRange("A1:F1").setValues([headers]).setFontWeight("bold").setBackground("#4c4c4c").setFontColor("white");

    // Background color for input columns (A, B, C, D, E)
    sheet.getRange("A2:E20").setBackground("#fff2cc");

    // Validation for ESTADO (Col 5 / E)
    var estados = ["ACTIVO", "INACTIVO"];
    var ruleEstado = SpreadsheetApp.newDataValidation().requireValueInList(estados, true).setAllowInvalid(true).build();
    sheet.getRange("E2:E20").setDataValidation(ruleEstado);
    sheet.getRange("E2:E20").setValue("ACTIVO"); // Default value

    // Checkbox in Column F (6)
    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("F2:F20").setDataValidation(chk);

    sheet.autoResizeColumns(1, 6);
}

function setupResumenStock(ss) {
    var name = "RESUMEN_STOCK";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    sheet.clear(); // Careful! If existing data... user said "install script", implies setup.

    // Base Headers
    var headers = ["ID_REPUESTO", "NOMBRE_COMERCIAL", "MOTOS_COMPATIBLES", "CANTIDAD_TOTAL"];
    sheet.getRange("A1:D1").setValues([headers]).setFontWeight("bold").setBackground("#333").setFontColor("white"); // Gray/Black

    // Import basic data cols
    // A2 Formula
    var formula = '=QUERY(IMPORTRANGE("' + ID_CATALOGO + '"; "' + HOJA_CATALOGO + '!A2:D"); "SELECT Col1, Col2, Col4 WHERE Col1 IS NOT NULL"; 0)';
    sheet.getRange("A2").setFormula(formula);

    // Total default 0
    sheet.getRange("D2").setValue(0); // Placeholder until first columns added.

    sheet.setFrozenRows(1);
}

// =========================================================
// 🛠️ MIGRATION TOOLS
// =========================================================

function MIGRATE_WAREHOUSE_FORMULAS() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheets = ss.getSheets();
    var count = 0;

    sheets.forEach(function (sheet) {
        var name = sheet.getName();
        if (name.startsWith("📦 ")) {
            var idAlmacen = name.replace("📦 ", "").trim();

            // 1. Initialize P1 (Cutoff Date) if empty
            var p1 = sheet.getRange("P1").getValue();
            if (!p1) {
                sheet.getRange("P1").setValue(new Date("2020-01-01"));
                sheet.hideColumns(16);
            }

            // 2. Update Formulas (F and G) to use Cutoff Date
            // 2. Update Formulas (F and G) to use Cutoff Date
            // Formula Ventas (F)
            // NEW COLUMNS: K=Cant, I=ID, N=Confirm
            var formulaVentas = '=MAP(A2:A; LAMBDA(id; IF(id="";""; IFNA(SUMIFS(HISTORIAL_VENTAS!K:K; HISTORIAL_VENTAS!I:I; id; HISTORIAL_VENTAS!D:D; "' + idAlmacen + '"; HISTORIAL_VENTAS!N:N; TRUE; HISTORIAL_VENTAS!A:A; ">=" & $P$1); 0))))';
            sheet.getRange("F2").setFormula(formulaVentas);

            // Formula Entradas (G)
            var formulaEntradas = '=MAP(A2:A; LAMBDA(id; IF(id="";""; IFNA(SUMIFS(HISTORIAL_STOCK!G:G; HISTORIAL_STOCK!E:E; id; HISTORIAL_STOCK!C:C; "' + idAlmacen + '"; HISTORIAL_STOCK!J:J; "✅"; HISTORIAL_STOCK!A:A; ">=" & $P$1); 0))))';
            sheet.getRange("G2").setFormula(formulaEntradas);

            count++;
        }
    });

    SpreadsheetApp.getUi().alert("✅ MIGRACIÓN FORMULAS COMPLETADA\nSe actualizaron " + count + " almacenes con la lógica de fecha de corte.");
}
