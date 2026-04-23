/**
 * SISTEMA INTEGRAL V23.2 - FIX DUPLICADOS COMPATIBILIDAD
 * Novedades:
 * 1. FIX: Corrección en el selector de compatibilidad para evitar duplicar motos.
 * 2. LISTA_CILINDRADA: Soporta modelo base sin cilindrada.
 */

var BASE_URL = "https://res.cloudinary.com/drkfyuqqv/image/upload/f_auto,q_auto,w_auto,dpr_auto/";

// =========================================================
// ⚡ ACTIVADOR AUTOMÁTICO (ON EDIT)
// =========================================================
function onEdit(e) {
    if (!e) return;

    var range = e.range;
    var sheet = range.getSheet();
    var sheetName = sheet.getName();
    var col = range.getColumn();
    var row = range.getRow();
    var val = e.value;

    // -------------------------------------------------------
    // -2. PREVENCIÓN DE DUPLICADOS EN LISTA_CILINDRADA
    // -------------------------------------------------------
    if (sheetName == "LISTA_CILINDRADA" && row > 1 && (col == 2 || col == 3 || col == 4)) {
        var currentRow = sheet.getRange(row, 2, 1, 3).getValues()[0];
        var modelo = currentRow[0];
        var cilindrada = currentRow[1];
        var nota = currentRow[2];

        if (modelo) {
            var parteCilindrada = cilindrada ? " (" + cilindrada + "cc)" : "";
            var parteNota = nota ? " [" + nota + "]" : "";
            var nombreGenerado = modelo + parteCilindrada + parteNota;

            var lastRow = sheet.getLastRow();

            if (lastRow > 1) {
                var allData = sheet.getRange(2, 2, lastRow - 1, 3).getValues();
                var count = 0;

                for (var i = 0; i < allData.length; i++) {
                    var rModelo = allData[i][0];
                    var rCilindrada = allData[i][1];
                    var rNota = allData[i][2];

                    if (!rModelo) continue;

                    if (rModelo == modelo && rCilindrada == cilindrada && rNota == nota) {
                        count++;
                    }
                }

                if (count > 1) {
                    SpreadsheetApp.getUi().alert("⛔ DUPLICADO EN CILINDRADA\n\nYa existe la variante:\n" + nombreGenerado + "\n\nPor favor verifica tus datos.");
                    range.setValue("");
                    return;
                }
            }
        }
    }

    // -------------------------------------------------------
    // -1. VALIDACIÓN DE DESCUENTOS
    // -------------------------------------------------------
    if (sheetName == "CATALOGO_PRODUCTOS" && row > 1 && (col == 15 || col == 16)) {
        var margenCell = sheet.getRange(row, 13);
        var margen = margenCell.getValue();
        var nuevoDescuento = range.getValue();

        if (nuevoDescuento > margen) {
            SpreadsheetApp.getUi().alert("⛔ ERROR: REGLA DE NEGOCIO\n\nEl descuento (" + (nuevoDescuento * 100).toFixed(2) + "%) no puede ser mayor al Margen de Ganancia (" + (margen * 100).toFixed(2) + "%).");
            range.setValue(0);
            return;
        }
    }

    // -------------------------------------------------------
    // 0. PREVENCIÓN DE DUPLICADOS (Nombre + Motos)
    // -------------------------------------------------------
    if (sheetName == "CATALOGO_PRODUCTOS" && (col == 2 || col == 4)) {
        checkDuplicateProduct(sheet, row);
    }

    // -------------------------------------------------------
    // A. LISTAS DEPENDIENTES (Catálogo)
    // -------------------------------------------------------
    if (sheetName == "CATALOGO_PRODUCTOS" && row > 1 && col == 6) {
        var celdaSubcategoria = sheet.getRange(row, 7);
        if (val == "" || val == null) {
            celdaSubcategoria.clearContent();
            celdaSubcategoria.clearDataValidations();
            return;
        }
        var ss = e.source;
        var hojaConfig = ss.getSheetByName("CONFIG_CATEGORIAS");
        var datosConfig = hojaConfig.getRange("A2:B" + hojaConfig.getLastRow()).getValues();
        var listaFiltrada = datosConfig.filter(function (r) { return r[0] == val; }).map(function (r) { return r[1]; });

        celdaSubcategoria.clearContent();
        if (listaFiltrada.length > 0) {
            var regla = SpreadsheetApp.newDataValidation().requireValueInList(listaFiltrada, true).setAllowInvalid(false).build();
            celdaSubcategoria.setDataValidation(regla);
        } else {
            celdaSubcategoria.clearDataValidations();
            celdaSubcategoria.setValue("- Sin Subcategorías -");
        }
    }

    // -------------------------------------------------------
    // B. BOTONES DE ACCIÓN
    // -------------------------------------------------------

    // VISOR CATÁLOGO
    if (sheetName == "CATALOGO_PRODUCTOS" && col == 11 && val == "TRUE") {
        range.setValue(false);
        var nombreProd = sheet.getRange(row, 2).getValue();
        var idsImagenes = sheet.getRange(row, 8, 1, 3).getValues()[0];
        var urlsParaMostrar = [];
        for (var i = 0; i < idsImagenes.length; i++) {
            if (idsImagenes[i]) { urlsParaMostrar.push(BASE_URL + idsImagenes[i]); }
        }
        if (urlsParaMostrar.length > 0) { mostrarVisorEscalado(urlsParaMostrar, nombreProd); }
        else { SpreadsheetApp.getUi().alert("⚠️ Fila sin IDs de imagen."); }
    }

    // VISOR LISTA MODELOS
    if (sheetName == "LISTA_MODELOS" && col == 5 && val == "TRUE") {
        range.setValue(false);
        var marca = sheet.getRange(row, 2).getValue();
        var modelo = sheet.getRange(row, 3).getValue();
        var titulo = "MOTO BASE: " + marca + " " + modelo;
        var idImagenMoto = sheet.getRange(row, 4).getValue();
        if (idImagenMoto != "" && idImagenMoto != null) {
            mostrarVisorEscalado([BASE_URL + idImagenMoto], titulo);
        } else {
            SpreadsheetApp.getUi().alert("⚠️ No hay ID de imagen en la Columna D.");
        }
    }

    // 4. CATALOGO -> ASIGNACION COMPATIBILIDAD (Columna C / 3 -> Selector)
    // --- SECCION CORREGIDA PARA EVITAR DUPLICADOS ---
    if (sheetName == "CATALOGO_PRODUCTOS" && col == 3 && val != "" && val != null) {
        var lock = LockService.getScriptLock();
        // Intentar obtener bloqueo por 3 segs
        if (lock.tryLock(3000)) {
            try {
                var motoSeleccionada = val.trim(); // Limpiamos el valor de entrada
                var celdaCompatibles = sheet.getRange(row, 4);

                SpreadsheetApp.flush();
                var valorActual = celdaCompatibles.getValue().toString();

                // Convertimos a lista separando por comas y limpiando espacios de cada elemento
                var lista = valorActual
                    ? valorActual.split(",").map(function (s) { return s.trim(); }).filter(function (s) { return s !== ""; })
                    : [];

                // Verificamos existencia exacta en el array limpio
                if (lista.indexOf(motoSeleccionada) === -1) {
                    lista.push(motoSeleccionada);
                    celdaCompatibles.setValue(lista.join(", "));
                }

                range.setValue(""); // Limpiar selector
                SpreadsheetApp.flush();
                checkDuplicateProduct(sheet, row);
            } finally {
                lock.releaseLock();
            }
        }
    }
}

// =========================================================
// 👁️ VISOR ESCALADO
// =========================================================
function mostrarVisorEscalado(urls, titulo) {
    var imgPrincipal = urls[0];
    var html = `
    <!DOCTYPE html>
    <html>
      <head>
        <base target="_blank">
        <style>
          body { margin:0; padding:0; background:#1a1a1a; font-family: sans-serif; overflow: hidden; display: flex; flex-direction: column; height: 100vh; }
          .header { padding: 8px; background: #333; color: #f1f1f1; text-align: center; font-weight: bold; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex-shrink: 0; border-bottom: 1px solid #444; }
          .main-stage { flex-grow: 1; display: flex; justify-content: center; align-items: center; background: #000; position: relative; overflow: hidden; padding: 10px; }
          #img-display { max-height: 100%; max-width: 100%; object-fit: contain; box-shadow: 0 0 20px rgba(0,0,0,0.5); }
          .thumbs-strip { height: 90px; background: #222; display: flex; justify-content: center; align-items: center; gap: 15px; padding: 5px 10px; flex-shrink: 0; border-top: 1px solid #444; }
          .thumb { height: 75px; width: auto; object-fit: contain; border-radius: 4px; border: 2px solid #555; cursor: pointer; opacity: 0.6; transition: all 0.2s ease; background-color: #000; }
          .thumb:hover { opacity: 1; border-color: #999; }
          .thumb.active { border-color: #00bcd4; opacity: 1; transform: scale(1.05); box-shadow: 0 0 10px rgba(0, 188, 212, 0.3); }
        </style>
      </head>
      <body>
        <div class="header">${titulo}</div>
        <div class="main-stage"><img id="img-display" src="${imgPrincipal}"></div>
        <div class="thumbs-strip">
          ${urls.map((url, index) => `<img src="${url}" class="thumb ${index === 0 ? 'active' : ''}" onclick="cambiarFoto('${url}', this)">`).join('')}
        </div>
        <script>
          var allUrls = ${JSON.stringify(urls)};
          allUrls.forEach(url => { new Image().src = url; });
          function cambiarFoto(url, element) {
            document.getElementById('img-display').src = url;
            var thumbs = document.getElementsByClassName('thumb');
            for(var i=0; i<thumbs.length; i++) { thumbs[i].classList.remove('active'); }
            element.classList.add('active');
          }
        </script>
      </body>
    </html>
  `;
    var htmlOutput = HtmlService.createHtmlOutput(html).setWidth(800).setHeight(650);
    SpreadsheetApp.getUi().showModalDialog(htmlOutput, "👁️ VISOR V23");
}

// =========================================================
// CONFIGURACIÓN (INSTALADOR DE ESTRUCTURA)
// =========================================================

function INSTALAR_SISTEMA_V23() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    configurarCategorias(ss);
    configurarListaModelosV23(ss);
    configurarListaCilindradaV23(ss);
    configurarCatalogoV23(ss);
    reordenarHojas(ss);
    SpreadsheetApp.getUi().alert('✅ SISTEMA ACTUALIZADO V23.2\n\n- Fix: Selector compatibilidad no duplica.\n- Lista Cilindrada mejorada.');
}

function configurarListaModelosV23(ss) {
    var headers = ["ID_MODELO", "MARCA", "MODELO", "ID_IMAGEN_MOTO", "VER FOTO (Click)", "AUX_CONCAT (Oculto)"];
    var sheet = setupSheet(ss, "LISTA_MODELOS", headers);
    sheet.getRange("A2:D1000").setBackground("#fff2cc");
    sheet.getRange("F2:F1000").setBackground("#e0e0e0").setFontColor("#666");
    var checkbox = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("E2:E1000").setDataValidation(checkbox);
    sheet.getRange("F2").setFormula('=ARRAYFORMULA(IF(A2:A="";""; B2:B & " " & C2:C))');
    sheet.hideColumns(6);
}

function configurarListaCilindradaV23(ss) {
    var headers = ["ID_VARIANTE", "MODELO_BASE (Seleccionar)", "CILINDRADA (cc)", "NOTA", "NOMBRE_COMPLETO (Auto)"];
    var sheet = setupSheet(ss, "LISTA_CILINDRADA", headers);
    sheet.getRange("A2:D1000").setBackground("#fff2cc");
    sheet.getRange("E2:E1000").setBackground("#f3f3f3").setFontColor("#555");

    var rangoModelos = ss.getSheetByName("LISTA_MODELOS").getRange("F2:F");
    var regla = SpreadsheetApp.newDataValidation().requireValueInRange(rangoModelos, true).setAllowInvalid(true).build();
    sheet.getRange("B2:B").setDataValidation(regla);

    sheet.getRange("E2").setFormula('=ARRAYFORMULA(IF(B2:B="";""; B2:B & IF(C2:C="";""; " (" & C2:C & "cc)") & IF(D2:D="";""; " [" & D2:D & "]")))');
}

function configurarCatalogoV23(ss) {
    var headers = ["ID_REPUESTO", "NOMBRE_COMERCIAL", "SELECTOR_COMPATIBILIDAD (Agregar)", "MOTOS_COMPATIBLES", "DESCRIPCION_TECNICA", "CATEGORIA", "SUBCATEGORIA", "ID_IMG_1", "ID_IMG_2", "ID_IMG_3", "VER FOTO (Click)", "COSTO_UNITARIO", "MARGEN_GANANCIA_%", "PRECIO_VENTA_SUGERIDO", "PROMOCION_%", "DESCUENTO_VIP_%", "PRECIO_OFERTA", "PRECIO_VIP"];
    var sheet = setupSheet(ss, "CATALOGO_PRODUCTOS", headers);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#4c4c4c").setFontColor("white").setHorizontalAlignment("center");
    sheet.getRange("A2:B1000").setBackground("#fff2cc");
    sheet.getRange("C2:C1000").setBackground("#e6f7ff").setFontColor("#000");
    sheet.getRange("D2:D1000").setBackground("#f3f3f3").setFontColor("#555");
    sheet.getRange("E2:K1000").setBackground("#fff2cc");
    sheet.getRange("L2:M1000").setBackground("#e6f7ff");
    sheet.getRange("N2:N1000").setBackground("#f3f3f3").setFontColor("#333").setFontWeight("bold");
    sheet.getRange("O2:P1000").setBackground("#e6f7ff");
    sheet.getRange("Q2:R1000").setBackground("#f3f3f3").setFontColor("#006400").setFontWeight("bold");

    var rangoMotos = ss.getSheetByName("LISTA_CILINDRADA").getRange("E2:E");
    var reglaMoto = SpreadsheetApp.newDataValidation().requireValueInRange(rangoMotos, false).setAllowInvalid(false).setHelpText("⚠️ Escribe el nombre exacto de la moto.").build();
    sheet.getRange("C2:C").setDataValidation(reglaMoto);

    var rangoCat = ss.getSheetByName("CONFIG_CATEGORIAS").getRange("A2:A");
    var reglaCat = SpreadsheetApp.newDataValidation().requireValueInRange(rangoCat, true).setAllowInvalid(true).build();
    sheet.getRange("F2:F").setDataValidation(reglaCat);
    sheet.getRange("G2:G").clearDataValidations();

    var checkbox = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sheet.getRange("K2:K1000").setDataValidation(checkbox);

    sheet.getRange("L2:L1000").setNumberFormat("[$Bs-4000] #,##0.00");
    sheet.getRange("M2:M1000").setNumberFormat("0%");
    sheet.getRange("N2:N1000").setNumberFormat("[$Bs-4000] #,##0.00");
    sheet.getRange("O2:P1000").setNumberFormat("0%");
    sheet.getRange("Q2:R1000").setNumberFormat("[$Bs-4000] #,##0.00");

    sheet.getRange("N2").setFormula('=ARRAYFORMULA(IF(L2:L="";""; L2:L * (1 + IF(M2:M=""; 0; M2:M))))');
    sheet.getRange("Q2").setFormula('=ARRAYFORMULA(IF(N2:N="";""; N2:N * (1 - IF(O2:O=""; 0; O2:O))))');
    sheet.getRange("R2").setFormula('=ARRAYFORMULA(IF(N2:N="";""; N2:N * (1 - IF(P2:P=""; 0; P2:P))))');
}

function configurarCategorias(ss) {
    var headers = ["CATEGORIA_PRINCIPAL", "SUBCATEGORIA_DETALLE"];
    var sheet = setupSheet(ss, "CONFIG_CATEGORIAS", headers);
    sheet.getRange("A2:B100").setBackground("#fff2cc");
    if (sheet.getLastRow() < 2) { var data = [["DIRECCION", "Manubrio"], ["MOTOR", "Cilindro"]]; sheet.getRange(2, 1, data.length, 2).setValues(data); }
}

function reordenarHojas(ss) {
    var orden = ["LISTA_MODELOS", "LISTA_CILINDRADA", "CONFIG_CATEGORIAS", "CATALOGO_PRODUCTOS"];
    for (var i = 0; i < orden.length; i++) { var sheet = ss.getSheetByName(orden[i]); if (sheet) { ss.setActiveSheet(sheet); ss.moveActiveSheet(i + 1); } }
}

function setupSheet(ss, name, headers) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) { sheet = ss.insertSheet(name); }
    if (sheet.getLastRow() == 0 || sheet.getLastColumn() < headers.length) {
        sheet.clear();
        var range = sheet.getRange(1, 1, 1, headers.length);
        range.setValues([headers]);
        range.setFontWeight("bold").setBackground("#4c4c4c").setFontColor("white").setHorizontalAlignment("center").setBorder(true, true, true, true, true, true);
        sheet.setFrozenRows(1); sheet.autoResizeColumns(1, headers.length);
    }
    return sheet;
}

function checkDuplicateProduct(sheet, row) {
    var lastRow = sheet.getLastRow();
    var data = sheet.getRange(2, 2, lastRow - 1, 3).getValues();

    var currentName = sheet.getRange(row, 2).getValue();
    var currentMotos = sheet.getRange(row, 4).getValue();

    if (currentName == "") return;

    var count = 0;
    for (var i = 0; i < data.length; i++) {
        var rowName = data[i][0];
        var rowMotos = data[i][2];
        if (rowName == currentName && rowMotos == currentMotos) {
            count++;
        }
    }

    var rangeName = sheet.getRange(row, 2);
    if (count > 1) {
        SpreadsheetApp.getUi().alert("⚠️ DUPLICADO DETECTADO\n\nYa existe un producto con:\nNombre: '" + currentName + "'\nMotos: '" + currentMotos + "'\n\nPor favor diferencia el nombre o las motos.");
        rangeName.setBackground("#ffcccc");
    } else {
        rangeName.setBackground("#fff2cc");
    }
}