/**
 * SISTEMA DE GESTIÓN DE PROVEEDORES V1.0
 * Gestiona Proveedores, Comparativa de Precios y Generación de Pedidos.
 */

var ID_CATALOGO = "1Ki8_9wIKK6io60CGNg4jUIAbdYDAe5M30T5dMSl7KdQ";
var HOJA_CATALOGO = "CATALOGO_PRODUCTOS";

// ⚠️ IMPORTANTE: REEMPLAZAR ESTE ID CON EL ID REAL DE TU HOJA DE INVENTARIO
var ID_INVENTARIO = "1hvoKvEOFwiJ7GnvG7Mfe3JvEZrhFaJ6aZdK7qTrs54M";

// =========================================================
// ⚡ ACTIVADOR AUTOMÁTICO (INSTALABLE)
// =========================================================
// ⚠️ ATENCIÓN: Esta función NO funcionará si se llama "onEdit".
// Debes cambiarle el nombre a "manejarEdicion" (como está aquí) y configurarla manualmente.
// Si la llamas "onEdit", Google bloquea la conexión a la hoja de Inventario por seguridad.
//
// PASOS PARA QUE FUNCIONE:
// 1. Guarda este código.
// 2. Ve al icono del RELOJ (Activadores/Triggers) en la izquierda.
// 3. Botón "Añadir Activador".
// 4. Función: manejarEdicion | Evento: Al editar.
// 5. Guarda y acepta los permisos.
function manejarEdicion(e) {
    if (!e) return;
    var range = e.range;
    var sheet = range.getSheet();
    var sheetName = sheet.getName();
    var col = range.getColumn();
    var row = range.getRow();
    var val = e.value;

    // 1. GESTION_PROVEEDORES -> CREAR HOJA (Col 8 / H)
    if (sheetName == "GESTION_PROVEEDORES" && col == 8 && val == "TRUE") {
        range.setValue(false); // Uncheck inmediatamente
        var idProveedor = sheet.getRange(row, 1).getValue();
        var nombreProveedor = sheet.getRange(row, 2).getValue();

        if (idProveedor && idProveedor != "") {
            crearHojaProveedor(idProveedor, nombreProveedor);
        } else {
            SpreadsheetApp.getUi().alert("⚠️ Debes ingresar un ID de Proveedor primero (Columna A).");
        }
    }

    // 2. GENERADOR_PEDIDOS
    // A. Generar ID_PEDIDO si se edita ID_PROD (Ahora Col 2 / B)
    if (sheetName == "GENERADOR_PEDIDOS" && col == 2 && val != "") {
        var cellId = sheet.getRange(row, 1);
        if (cellId.getValue() == "") {
            var newId = "ORD-" + Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
            cellId.setValue(newId);
        }
    }

    // B. CONFIRMAR ADQUISICION (Ahora Col 11 / K)
    if (sheetName == "GENERADOR_PEDIDOS" && col == 11 && val == "TRUE") {
        confirmarAdquisicion(sheet, row, range);
    }
}

// =========================================================
// 🏢 GESTIÓN DE PROVEEDORES
// =========================================================

function crearHojaProveedor(idProveedor, nombreProveedor) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    // Nombre de la hoja: "PROV [ID]" para mantenerlo corto y ordenado
    var nombreHoja = idProveedor;
    var sheet = ss.getSheetByName(nombreHoja);

    if (!sheet) {
        // 1. CREAR HOJA
        sheet = ss.insertSheet(nombreHoja);

        // 2. HEADERS
        // Grupo 1: Datos del Proveedor
        // A:CODIGO, B:ESTADO, C:MARCA, D:DESCRIPCION, E:NOTA, F:PRECIO_UNIT, G:FECHA_COTIZACION
        // Grupo 2: Datos de Mi Catalogo
        // H:ID_REPUESTO, I:NOMBRE_COMERCIAL, J:MOTOS_COMPATIBLES

        var headers = [
            "CODIGO_PROV", "ESTADO_DISP", "MARCA", "DESCRIPCION_PROV", "NOTA", "PRECIO_UNIT", "FECHA_COTIZACION",
            "ID_REPUESTO", "NOMBRE_COMERCIAL", "MOTOS_COMPATIBLES"
        ];

        sheet.getRange("A1:J1").setValues([headers])
            .setFontWeight("bold")
            .setBackground("#4c4c4c")
            .setFontColor("white")
            .setHorizontalAlignment("center");

        // Color differentiate groups
        sheet.getRange("A1:G1").setBackground("#2c3e50"); // Proveedor Info (Dark Blue)
        sheet.getRange("H1:J1").setBackground("#e67e22"); // Mi Catalogo (Orange)

        // 3. FORMULAS PARA DATOS DEL CATALOGO (Cols I y J)
        // Usamos ARRAYFORMULA + VLOOKUP hacia RESUMEN_PROVEEDORES (donde importamos el catálogo)
        // O Importamos directamente desde CATALOGO_PRODUCTO si es más rápido. 
        // Para eficiencia, mejor VLOOKUP a la hoja RESUMEN_PROVEEDORES que ya tendrá los datos.

        // Aseguramos que RESUMEN_PROVEEDORES existe y tiene datos
        var resumenSheet = ss.getSheetByName("RESUMEN_PROVEEDORES");
        if (!resumenSheet) setupResumenProveedores(ss);

        // I: NOMBRE_COMERCIAL -> VLOOKUP ID_REPUESTO (H) in RESUMEN_PROVEEDORES (A:C) return 2
        sheet.getRange("I2").setFormula('=ARRAYFORMULA(IF(H2:H="";""; IFNA(VLOOKUP(H2:H; RESUMEN_PROVEEDORES!A:C; 2; FALSE); "??")))');

        // J: MOTOS_COMPATIBLES -> VLOOKUP ID_REPUESTO (H) in RESUMEN_PROVEEDORES (A:C) return 3
        sheet.getRange("J2").setFormula('=ARRAYFORMULA(IF(H2:H="";""; IFNA(VLOOKUP(H2:H; RESUMEN_PROVEEDORES!A:C; 3; FALSE); "??")))');

        // Validation for ESTADO_DISP (B)
        var estados = ["DISPONIBLE", "AGOTADO"];
        var ruleEstado = SpreadsheetApp.newDataValidation().requireValueInList(estados, true).setAllowInvalid(true).build();
        sheet.getRange("B2:B").setDataValidation(ruleEstado);

        // Format
        sheet.setFrozenRows(1);
        sheet.getRange("F2:F").setNumberFormat("[$Bs-4000] #,##0.00"); // Precio
        sheet.getRange("G2:G").setNumberFormat("dd/mm/yyyy"); // Fecha

        // Visual: Manual Input Columns (A-H)
        sheet.getRange("A2:H").setBackground("#fff2cc");

        sheet.autoResizeColumns(1, 10);

        // 4. ACTUALIZAR RESUMEN DE PRECIOS
        actualizarResumenProveedores(idProveedor, nombreHoja);

        SpreadsheetApp.getUi().alert("✅ Hoja Proveedor Creada: " + nombreHoja);
    } else {
        sheet.activate();
        SpreadsheetApp.getUi().alert("ℹ️ La hoja del proveedor ya existe.");
    }
}

function actualizarResumenProveedores(idProveedor, nombreHojaProveedor) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetResumen = ss.getSheetByName("RESUMEN_PROVEEDORES");
    if (!sheetResumen) { setupResumenProveedores(ss); sheetResumen = ss.getSheetByName("RESUMEN_PROVEEDORES"); }

    // Buscar si ya existe la columna del proveedor
    var lastCol = sheetResumen.getLastColumn();
    var headerRange = sheetResumen.getRange(1, 1, 1, lastCol);
    var headers = headerRange.getValues()[0];

    var colIndex = -1;
    for (var i = 0; i < headers.length; i++) {
        if (headers[i] == nombreHojaProveedor) {
            colIndex = i + 1;
            break;
        }
    }

    if (colIndex == -1) {
        // Nueva Columna
        colIndex = lastCol + 1;
        // Header
        sheetResumen.getRange(1, colIndex).setValue(nombreHojaProveedor)
            .setFontWeight("bold")
            .setBackground("#e67e22") // Orange like provider section
            .setFontColor("white");

        // Formula: VLOOKUP Prices based on ID_REPUESTO (Col A)
        // En hoja PROVEEDOR, ID_REPUESTO está en Col H (8), y PRECIO_UNIT en Col F (6).
        // VLOOKUP necesita el indice de busqueda a la izquierda del resultado... normalmente. 
        // PERO VLOOKUP standard busca en la primera columna del rango.
        // En hoja PROVEEDOR, H es la clave. Necesitamos retornar F. H está después de F.
        // VLOOKUP NO PUEDE hacer esto (search right, return left) sin trucos ({H,F}).
        // MEJOR: USAR INDEX/MATCH O LOOKUP o QUERY o XLOOKUP (si disponible).
        // En Sheets clasico: INDEX(F:F, MATCH(A2, H:H, 0))

        // Formula cell E2 (Assuming A is ID_REPUESTO)
        // =ARRAYFORMULA(IF(A2:A="";""; IFERROR(INDEX('PROV X'!F:F; MATCH(A2:A; 'PROV X'!H:H; 0)); "")))
        // MAP is cleaner for independent row calc or ARRAYFORMULA with VLOOKUP trick.

        // Vamos a usar MAP para ser robustos con referencias cruzadas.
        var formulaPrecio = '=MAP(A2:A; LAMBDA(id; IF(id="";""; IFERROR(INDEX(\'' + nombreHojaProveedor + '\'!F:F; MATCH(id; \'' + nombreHojaProveedor + '\'!H:H; 0)); ""))))';

        sheetResumen.getRange(2, colIndex).setFormula(formulaPrecio);
        sheetResumen.getRange(2, colIndex, 1000).setNumberFormat("[$Bs-4000] #,##0.00");
    }

    // ACTUALIZAR FORMULA "PROVEEDOR_SELECCIONADO" (Col D)
    // Busca el precio mínimo en las columnas de proveedores (E en adelante)
    // Y devuelve el nombre del header.
    // Esto es complejo con formulas simples.
    // Logic: min_val = MIN(E2:Z2). Match min_val in E2:Z2. Get Header.

    // Rango de proveedores empieza en col 5 (E) hasta colIndex.
    // D2 Formula:
    // =MAP(E2:E; LAMBDA(r; LET(rng; OFFSET(r;0;0;1;COLUMNS(E:AZ)); minVal; MIN(rng); IF(minVal=0; "Sin Oferta"; INDEX(E$1:AZ$1; MATCH(minVal; rng; 0))))))
    // Simplificado para Sheets:

    var colLetterFirstProv = "E";
    var rangeProvContent = "E2:AZ"; // Asumimos max AZ columnas de proveedores.
    var headersRange = "E$1:AZ$1";

    var formulaMejorOpcion =
        '=MAP(A2:A; LAMBDA(x; IF(x="";""; ' +
        'LET(prices; INDIRECT("E" & ROW(x) & ":" & ADDRESS(ROW(x); COLUMNS(1:1))); ' + // Dynamic range row
        'minP; MIN(prices); ' +
        'IF(minP=0; "-"; INDEX($1:$1; MATCH(minP; prices; 0) + 4))' + // +4 offset because prices starts at E (5) but MATCH returns relative index from 1. wait.
        '))))';

    // Corrigiendo logica de formula mejor opcion (Mas simple para depurar):
    // Usamos BYROW
    // =BYROW(E2:ZZ; LAMBDA(row; IF(COUNT(row)=0;""; INDEX($1:$1; MATCH(MIN(row); row; 0) + 4))))
    // Nota: MATCH devuelve indice relativo (1-based). Si row es E..Z. Match 1 es E. Index Global $1:$1. E es 5. Match 1 + 4 = 5. Correcto.

    var formulaSelector = '=BYROW(E2:ZZ; LAMBDA(row; IF(COUNT(row)=0;"-"; INDEX($1:$1; MATCH(MIN(row); row; 0) + 4))))';
    sheetResumen.getRange("D2").setFormula(formulaSelector);
}

function setupResumenProveedores(ss) {
    var name = "RESUMEN_PROVEEDORES";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    var headers = ["ID_REPUESTO", "NOMBRE_COMERCIAL", "MOTOS_COMPATIBLES", "PROVEEDOR_SELECCIONADO"];
    sheet.getRange("A1:D1").setValues([headers])
        .setFontWeight("bold")
        .setBackground("#333")
        .setFontColor("white");

    // IMPORT DATA FROM CATALOG
    var formula = '=QUERY(IMPORTRANGE("' + ID_CATALOGO + '"; "' + HOJA_CATALOGO + '!A2:D"); "SELECT Col1, Col2, Col4 WHERE Col1 IS NOT NULL"; 0)';
    sheet.getRange("A2").setFormula(formula);

    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 4);

    // Placeholder D2 if no suppliers yet
    sheet.getRange("D2").setValue("-");
}

function setupGestionProveedores(ss) {
    var name = "GESTION_PROVEEDORES";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    var headers = ["ID_PROVEEDOR", "NOMBRE_PROVEEDOR", "DIRECCION", "CONTACTO", "CELULAR", "CORREO", "ESTADO", "CREAR_HOJA (Check)"];
    sheet.clear();
    sheet.getRange("A1:H1").setValues([headers])
        .setFontWeight("bold")
        .setBackground("#4c4c4c")
        .setFontColor("white");

    // Format
    sheet.getRange("A2:F100").setBackground("#fff2cc");
    sheet.getRange("G2:G100").setBackground("#fff2cc"); // Estado is also manual selection
    var estados = ["ACTIVO", "INACTIVO"];
    var ruleEstado = SpreadsheetApp.newDataValidation().requireValueInList(estados, true).setAllowInvalid(true).build();
    sheet.getRange("G2:G").setDataValidation(ruleEstado);
    sheet.getRange("G2:G").setValue("ACTIVO");

    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("H2:H").setDataValidation(chk);

    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 8);
}

// =========================================================
// 🛒 GENERADOR DE PEDIDOS
// =========================================================

function setupGeneradorPedidos(ss) {
    var name = "GENERADOR_PEDIDOS";
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }

    // ID_PEDIDO, ID_PROD, PRODUCTO, PROVEEDOR_GANADOR, CODIGO_PROVEEDOR, PRECIO_GANADOR, CANTIDAD_A_PEDIR, PRECIO_TOTAL_ADQUISICION, NOTA, FECHA, CONFIRMAR_ADQUISICION
    var headers = [
        "ID_PEDIDO", "ID_PROD", "PRODUCTO", "PROVEEDOR_GANADOR", "CODIGO_PROVEEDOR",
        "PRECIO_GANADOR", "CANTIDAD_A_PEDIR", "PRECIO_TOTAL_ADQUISICION",
        "NOTA", "FECHA", "CONFIRMAR_ADQUISICION"
    ];

    sheet.getRange("A1:K1").setValues([headers])
        .setFontWeight("bold")
        .setBackground("#27ae60") // Green
        .setFontColor("white");

    // FORMULAS AUTOCOMPLETE (Reference Column B now for ID_PROD)
    // C (PRODUCTO) from RESUMEN_PROVEEDORES
    sheet.getRange("C2").setFormula('=ARRAYFORMULA(IF(B2:B="";""; IFNA(VLOOKUP(B2:B; RESUMEN_PROVEEDORES!A:B; 2; FALSE); "??")))');

    // D (PROVEEDOR_GANADOR)
    sheet.getRange("D2").setFormula('=ARRAYFORMULA(IF(B2:B="";""; IFNA(VLOOKUP(B2:B; RESUMEN_PROVEEDORES!A:D; 4; FALSE); "-")))');

    // E (CODIGO_PROVEEDOR)
    // Buscamos el CODIGO (Col A en Prov) usando el ID_REPUESTO (Col H en Prov)
    var formulaCodigo =
        '=MAP(B2:B; D2:D; LAMBDA(id; prov; IF(OR(id=""; prov="-"); ""; ' +
        'IFNA(INDEX(INDIRECT("\'"&prov&"\'!A:A"); MATCH(id; INDIRECT("\'"&prov&"\'!H:H"); 0)); "-"))))';
    sheet.getRange("E2").setFormula(formulaCodigo);

    // F (PRECIO_GANADOR)
    var formulaPrecio =
        '=MAP(B2:B; D2:D; LAMBDA(id; prov; IF(OR(id=""; prov="-"); 0; ' +
        'IFERROR(VLOOKUP(id; RESUMEN_PROVEEDORES!A:ZZ; MATCH(prov; RESUMEN_PROVEEDORES!1:1; 0); FALSE); 0))))';
    sheet.getRange("F2").setFormula(formulaPrecio);

    // H (TOTAL) = Cantidad(G) * Precio(F)
    sheet.getRange("H2").setFormula('=ARRAYFORMULA(IF(G2:G="";""; G2:G * F2:F))');

    // Formats
    sheet.getRange("F2:F").setNumberFormat("[$Bs-4000] #,##0.00");
    sheet.getRange("H2:H").setNumberFormat("[$Bs-4000] #,##0.00");

    // Visual
    sheet.getRange("A2:A").setBackground("#e0e0e0").setFontColor("#333"); // ID Pedido (Auto)
    sheet.getRange("B2:B").setBackground("#fff2cc"); // ID Prod (Input)
    sheet.getRange("G2:G").setBackground("#fff2cc"); // Cantidad (Input)
    sheet.getRange("I2:I").setBackground("#fff2cc"); // Nota (Input)

    // K (CHECKBOX)
    var chk = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("K2:K").setDataValidation(chk);

    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 11);
}

function confirmarAdquisicion(sheet, row, range) {
    if (ID_INVENTARIO === "REEMPLAZAR_CON_ID_INVENTARIO") {
        SpreadsheetApp.getUi().alert("⚠️ ERROR DE CONFIGURACIÓN\n\nDebes abrir el script 'PROVEEDORES.APP.js' y poner el ID real de tu hoja de INVENTARIO en la variable ID_INVENTARIO (Línea 8).");
        range.setValue(false);
        return;
    }

    // 1. LEER DATOS (Ahora desplazados por +1 debido a Col A: ID_PEDIDO)
    // A:ID_PEDIDO, B:ID_PROD, C:PROD, D:PROV, E:COD, F:PRECIO, G:CANT, H:TOTAL, I:NOTA, J:FECHA, K:CONFIRM
    var data = sheet.getRange(row, 1, 1, 10).getValues()[0];

    var idPedido = data[0];
    var idProd = data[1];
    var producto = data[2];
    var proveedor = data[3];
    var codigoProv = data[4];
    var precioGanador = data[5];
    var cantidad = data[6];
    var totalAdquisicion = data[7];
    var nota = data[8];
    var fecha = data[9] || new Date();

    if (!idProd || !cantidad) {
        SpreadsheetApp.getUi().alert("⚠️ Faltan datos (ID Producto o Cantidad).");
        range.setValue(false);
        return;
    }

    if (!proveedor || proveedor === "-" || proveedor === "") {
        SpreadsheetApp.getUi().alert("⚠️ Debes seleccionar un PROVEEDOR_GANADOR (o no hay ofertas disponibles).");
        range.setValue(false);
        return;
    }

    // 2. CONECTAR A INVENTARIO
    try {
        var ssInv = SpreadsheetApp.openById(ID_INVENTARIO);
        var sheetHistorial = ssInv.getSheetByName("HISTORIAL_STOCK");

        if (!sheetHistorial) {
            SpreadsheetApp.getUi().alert("❌ No se encontró la hoja 'HISTORIAL_STOCK' en el inventario.\n Asegúrate de que INVENTARIO.APP.js esté instalado y actualizado.");
            range.setValue(false);
            return;
        }

        // 3. INSERTAR EN HISTORIAL STOCK
        // Esquema A:FECHA, B:HORA, C:ALMACEN, D:RESPONSABLE, E:ID_PROD, F:PRODUCTO(Auto), G:CANTIDAD, H:NOTA, I:CONFIRM
        // Usamos setValue individuales para no romper la ArrayFormula de la Columna F (Producto).

        // FIX: Find real last row by scanning Column E (ID_PROD) as requested
        // Date/Time (Cols A/B) are now empty until confirmation.
        var lastRowWithData = 1;
        var dataInv = sheetHistorial.getRange("E1:E").getValues(); // Column E is ID_PROD
        for (var i = dataInv.length - 1; i >= 0; i--) {
            if (dataInv[i][0] !== "" && dataInv[i][0] != null) {
                lastRowWithData = i + 1;
                break;
            }
        }
        var lastRow = lastRowWithData + 1;

        // Col E: ID_PROD
        sheetHistorial.getRange(lastRow, 5).setValue(idProd);

        // Col G: CANTIDAD
        sheetHistorial.getRange(lastRow, 7).setValue(cantidad);

        // Col H: NOTA (Incluimos Proveedor para trazabilidad)
        var notaFinal = (nota ? nota + " " : "") + "[Prov: " + proveedor + "]";
        sheetHistorial.getRange(lastRow, 8).setValue(notaFinal);

        // Col I: ID_PEDIDO (Nuevo)
        sheetHistorial.getRange(lastRow, 9).setValue(idPedido);

        // Col J: CONFIRMAR_ENTRADA (Checkbox sin marcar)
        sheetHistorial.getRange(lastRow, 10).insertCheckboxes().uncheck();

        // 4. ACTUALIZAR COSTO EN CATALOGO (NUEVO)
        if (precioGanador > 0) {
            try {
                var ssCat = SpreadsheetApp.openById(ID_CATALOGO);
                var sheetCat = ssCat.getSheetByName(HOJA_CATALOGO);
                if (sheetCat) {
                    // Buscar ID_PROD en Columna A (1)
                    var finder = sheetCat.getRange("A:A").createTextFinder(idProd).matchEntireCell(true);
                    var found = finder.findNext();
                    if (found) {
                        // Actualizar Costo Unitario (Columna L / 12)
                        sheetCat.getRange(found.getRow(), 12).setValue(precioGanador);
                    }
                }
            } catch (eCat) {
                console.error("Error actualizando catalogo: " + eCat);
                // No detenemos el flujo si falla el catalogo, pero logueamos
            }
        }

        // 5. CONFIRMAR EN ORIGEN (Ahora Col 11 / K)
        sheet.getRange(row, 10).setValue(new Date()); // TIMESTAMP FECHA (Col 10 / J)
        range.setValue("✅").setHorizontalAlignment("center"); // Lock Checkbox (Col 11 / K)
        range.clearDataValidations(); // Remove checkbox

        SpreadsheetApp.getUi().alert("✅ Pedido enviado a Inventario y Costo actualizado.");

    } catch (e) {
        SpreadsheetApp.getUi().alert("❌ Error contactando Inventario: " + e.toString());
        range.setValue(false);
    }
}

// =========================================================
// ⚙️ INSTALADOR
// =========================================================
function INSTALAR_SISTEMA_PROVEEDORES() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    setupGestionProveedores(ss);
    setupResumenProveedores(ss);
    setupGeneradorPedidos(ss);
    try {
        SpreadsheetApp.getUi().alert("✅ Sistema de Proveedores Instalado");
    } catch (e) {
        Logger.log("✅ Sistema de Proveedores Instalado (UI no disponible)");
    }
}
