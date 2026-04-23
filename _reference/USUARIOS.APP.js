// ==========================================
// CONFIGURACIÓN (Rellena esto antes de usar)
// ==========================================
var FIREBASE_API_KEY = "AIzaSyDN35gome0n17ViTgJu_2rzT9g0FLm7dew"; // Busca esto en Project Settings > General > Web API Key

// COPIAR DE sheet-to-firebase.js
var FB_URL = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
var FB_SECRET = "a0Yw5Rm9lqZrr2HVUXV1Q9KyJdU0cGl4q1YK3BhB";

// ==========================================
// CREDENCIALES SERVICE ACCOUNT (Para permisos Admin)
// ==========================================
var SERVICE_ACCOUNT = {
    "project_id": "motorepuestosapp-52409",
    "client_email": "firebase-adminsdk-fbsvc@motorepuestosapp-52409.iam.gserviceaccount.com",
    "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC3JFD5mDK9+V36\n1Kcu9p9pUExcYCD57SgVxY61kd+2jLOAs5AW8KA37YRfsTg6OsCCIRMK/lu7eTnR\nsLbFgkWrMntTCvqhGDYQ34Q1/1LW9tz2lDkwuIi+0KvFQKBZ1utAcItXmfD5bojj\nr4SiwFh14hSLYGubWMVX7/HZ0ciQxSmlCj50GIdydEjM8KNWVTF+MmkQbbaY0tkg\nEEHF2SOUmQariqh89WDb9KH5eDrc5Rw3cuEGootTPX8jZWadFejnUfBSSi7WFV33\nHVW0hbLZ+MEmNke3MpeTvMB/KiJ045Bqc2CT5mU8Y9zcIBMZ9ktdRUqEvI7Gkk2E\n3NsP1s8/AgMBAAECggEAUNk35A+z6tjAi8A/88QM+J1psGgBdsOirAXUK8SzeW+g\nuKLMa8wbNsVkaCggldgk7u1x7ir+zQLFqxOzg/qwDdURy0WwAdjh2U4LHBlUdTBy\nuGoT2zXDrFULV19hyndN0Fs+sFP1pO+Of9EWoRB/nL7K6gKNTn2AVQNIhauOOpYH\nmsfMHGgknXMfwqN5tTHaojO0WegrqzDdRD4vDrS2lnh9caQzIYE2LnjOAYCY7KT6\nqU+rX+Xp/O3PiNzCmWo0koj7PSGnIfLO6QNDshrqkbFS/ZPjCqD+Nw6N0d3P2w5+\nDVYu6FL7Uyz+Rzcq30OinwiTgE/8kkF1fuZuZuT05QKBgQDsBJP5YnBq3cQ+R61s\nLyqN2s6pV/tt8gLU68gQ0A93X97i0X0Xk7CL63VRUv4CjvoR3CzC/o5rrQdjey26\nqN3OAZMD6Dw/JxbH+NQVf9xPTNiy2wVRTNz8ZHHDZ7Ux2vxRlMrxlfuVUeqYkhhT\nS8OAdySK1YGbQEPCnnimSc3LbQKBgQDGpbXDWS1ADbcUBYGKhr9Thyj0ZQFHcw62\ndwNnpi802x9JsO/uGOSQIuupGNj+B8/6pLsp1/wJ/5d6I8QrFmXudm+PGf+rkAZ5\nwCIAYfpr+Vxg90ugXRsI9opwFBNUiYNIeyCCgdO4gX8yFgPR2kEgzZASPwyc3ofG\n28qllsJN2wKBgQCZQpvIXHj9nEZ73tWpo7MxbH24j65wha/7DaTb7g+tB+9XQIvH\njJsfMOX8yjSx+qA+isfyU5SuLSzYF7vpMxDdXj5WUi8VH0/2yQkHcQDh6dfpxLne\nQlhZ+Ou65RRPbJFedI2YdTlqjEgXjP8Iz/EC8dsj4GMKKqAVuAxGhzSAvQKBgQC/\nDGSRqlSgxBANy3XY+ttLxDQZSINAamH+DtxRdTz1gsDGqMs4nOxFy7AGg4U+W9kk\n4AW5qqYWH6FZsMhcAECsZW/Jm2GPaQcxVR3ebFziN4MnJu+vHZyAtExUmpo0tcRz\nkyejHKW5T6I7U3z8+QGmQM2NHuJMhKDlGkH9m87n/QKBgCPSrJXT3zYkwhVQn5Fv\nT9X662C3n/8RfrnVW0tU3/fJlkRVDcbXjxXBx+Hq4DDQl7VEHX374Ep0Ogr91bju\n1fQzmmJ49Zo1fI5K5t1aw+E/6WiGnmBWN0hfjPX1OicMwQPhIjsRYdpqIkABq+ex\nfMciOFpgpZkhXHZf2ekeFInm\n-----END PRIVATE KEY-----\n"
};


// ==========================================
// 1. INSTALADOR DEL SISTEMA (Ejecutar una vez)
// ==========================================

function INSTALAR_SISTEMA_CLIENTES() {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var nombreHoja = "CLIENTES_DB";

    // 1. Crear o Seleccionar la hoja
    var hoja = ss.getSheetByName(nombreHoja);
    if (!hoja) {
        hoja = ss.insertSheet(nombreHoja);
    } else {
        hoja.clear(); // Limpiamos si ya existía para reiniciar estructura
    }

    // 2. Definir Cabeceras
    // NEW: "CODIGO_SEGURIDAD" en Col 2
    var cabeceras = [
        ["UID (Firebase)", "TOKEN", "CELULAR", "NOMBRE", "TIPO USUARIO", "ESTADO", "✅ VERIFICAR", "⭐ HACER VIP", "SOLICITUD_PWD", "CAMBIAR_PASSWORD", "FECHA CAMBIO PWD", "FECHA REGISTRO", "FECHA ACTIVACIÓN", "PWD_TEMP"]
    ];

    // 3. Escribir Cabeceras y dar formato
    var rangoCabecera = hoja.getRange("A1:N1"); // Actualizado a N1
    rangoCabecera.setValues(cabeceras);
    rangoCabecera.setFontWeight("bold");
    rangoCabecera.setBackground("#4c1130"); // Un color vino elegante
    rangoCabecera.setFontColor("white");

    // COLOR DIFERENCIADO PARA MODULO PASSWORD (I1:K1 -> Cols 9,10,11)
    hoja.getRange("I1:K1").setBackground("#2c3e50"); // Azul oscuro para sección Password (Indices +1)

    // 4. Configurar Validaciones (Checkboxes)
    // NO pre-llenamos 1000 filas para evitar que escriba al final.
    // Se pondrán dinámicamente al llegar datos.

    // 5. Ajustes Visuales
    hoja.setColumnWidth(1, 150); // UID
    hoja.setColumnWidth(2, 100); // CODIGO_SEGURIDAD (New)
    hoja.setColumnWidth(3, 120); // Celular
    hoja.setColumnWidth(4, 200); // Nombre
    hoja.setColumnWidth(5, 120); // Tipo
    hoja.setColumnWidth(6, 100); // Estado
    hoja.setColumnWidth(7, 100); // Check Verificar
    hoja.setColumnWidth(8, 100); // Check VIP
    hoja.setColumnWidth(9, 150); // Solicitud Pwd
    hoja.setColumnWidth(10, 150); // Cambiar Pwd
    hoja.setColumnWidth(11, 150); // Fecha Cambio Pwd
    hoja.setColumnWidth(12, 150); // Fecha Reg
    hoja.setColumnWidth(13, 150); // Fecha Act
    hoja.setColumnWidth(14, 100); // PWD Temp

    hoja.setFrozenRows(1); // Congelar primera fila

    SpreadsheetApp.getUi().alert("✅ SISTEMA INSTALADO\n\nRecuerda poner tu FIREBASE_API_KEY en la primera línea del script.");
}

// ==========================================
// 2. RECEPCIÓN DE DATOS (DOPOST y DOGET)
// ==========================================
// Permitimos doGet para facilitar pruebas desde el navegador
function doGet(e) {
    return doPost(e);
}

// Esta función recibe los datos desde la Web/App
function doPost(e) {
    var lock = LockService.getScriptLock();
    lock.tryLock(10000); // Evitar colisiones de escritura

    try {
        var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("CLIENTES_DB");
        var datos = {};

        // 1. Intentar leer JSON
        if (e.postData && e.postData.contents) {
            try {
                datos = JSON.parse(e.postData.contents);
            } catch (err) {
                // Si falla JSON, tal vez sea texto plano o form data en el body
            }
        }

        // 2. Si no hay JSON, intentar leer Parámetros de Formulario Regular (x-www-form-urlencoded)
        // El script de Python envía form-data, así que 'datos' prob está vacío si buscamos JSON.
        // Forzamos la mezcla si no encontramos datos clave.
        if (!datos.action && e.parameter) {
            datos = e.parameter;
        }

        // --- MANEJADORES DE ACCIONES ESPECIALES ---

        // A) CHECK PHONE
        if (datos.action === "check_phone") {
            if (!datos.phone) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Falta phone" })).setMimeType(ContentService.MimeType.JSON);
            }
            var data = hoja.getDataRange().getValues();
            var exists = false;
            var isVerified = false;
            for (var i = 1; i < data.length; i++) {
                if (data[i][2] == datos.phone) { // Col 3 (Index 2) is Celular (Moved from 1)
                    exists = true;
                    // Col 7 (Index 6) is VERIFICAR. Check for bool true or string "TRUE" or "✅"
                    var val = data[i][6];
                    if (val === true || val === "TRUE" || val === "✅") {
                        isVerified = true;
                    }
                    break;
                }
            }
            return ContentService.createTextOutput(JSON.stringify({
                "status": "success",
                "exists": exists,
                "isVerified": isVerified,
                "phone": datos.phone
            })).setMimeType(ContentService.MimeType.JSON);
        }

        // B) RESET PASSWORD REQUEST (Antes de validación de usuario nuevo)
        if (datos.action === "reset_password_request") {
            if (!datos.phone || !datos.new_password) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Falta phone o new_password" })).setMimeType(ContentService.MimeType.JSON);
            }
            var data = hoja.getDataRange().getValues();
            var userRow = -1;

            // Buscar fila del usuario
            for (var i = 1; i < data.length; i++) {
                if (data[i][2] == datos.phone) { // Col 3 (Index 2) is Celular
                    userRow = i + 1; // 1-based index for SpreadsheetApp
                    break;
                }
            }

            if (userRow === -1) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Número no registrado." })).setMimeType(ContentService.MimeType.JSON);
            }

            // Verificar Estado (Col 6 / Index 5 - Moved from 4)
            var estado = hoja.getRange(userRow, 6).getValue();
            if (estado !== "ACTIVO") {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "El usuario no está ACTIVO. Contacte a soporte." })).setMimeType(ContentService.MimeType.JSON);
            }

            // Actualizar PWD_TEMP (Col 14), SOLICITUD_PWD (Col 9) y CODIGO_SEGURIDAD (Col 2)
            hoja.getRange(userRow, 14).setValue(datos.new_password); // Was 13
            hoja.getRange(userRow, 9).setValue(true); // Check SOLICITUD_PWD (Was 8)
            hoja.getRange(userRow, 2).setValue(datos.security_code || ""); // CODIGO_SEGURIDAD

            return ContentService.createTextOutput(JSON.stringify({
                "status": "success",
                "message": "Solicitud registrada correctamente."
            })).setMimeType(ContentService.MimeType.JSON);
        }

        // --- ACCIÓN: VERIFICAR TOKEN (DESDE TERMUX) ---
        if (datos.action === "verify_token") {
            var token = datos.token;
            // Clean phone context (remove non-digits)
            var senderPhone = datos.phone_context ? datos.phone_context.replace(/\D/g, '') : "";

            if (!token || !senderPhone) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Falta token o celular (phone_context)" })).setMimeType(ContentService.MimeType.JSON);
            }

            var data = hoja.getDataRange().getValues();
            var foundRow = -1;

            // 1. BUSCAR POR CELULAR (Columna 3 -> índice 2)
            // Recorremos buscando match
            for (var i = 1; i < data.length; i++) {
                var dbPhone = String(data[i][2]).replace(/\D/g, ''); // Limpiar celular de DB

                // Lógica de coincidencia laxa (si uno contiene al otro)
                if (dbPhone && senderPhone) {
                    if (dbPhone.indexOf(senderPhone) !== -1 || senderPhone.indexOf(dbPhone) !== -1) {
                        foundRow = i + 1; // 1-based index
                        break;
                    }
                }
            }

            if (foundRow === -1) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Celular no registrado: " + senderPhone })).setMimeType(ContentService.MimeType.JSON);
            }

            // 2. VERIFICAR SI EL TOKEN COINCIDE (Columna 2 -> índice 1)
            var dbToken = String(data[foundRow - 1][1]).trim();

            // Verificamos igualdad
            if (dbToken === String(token).trim()) {
                // MATCH CONFIRMADO
                var type = datos.type; // 'REGISTRO' o 'RECUPERAR'

                // AUTODETECCIÓN DE TIPO: Si tiene activado SOLICITUD_PWD, es recuperación
                var solicitudPwd = hoja.getRange(foundRow, 9).getValue();
                if (solicitudPwd === true) {
                    type = 'RECUPERAR';
                } else if (type === 'AUTO') {
                    type = 'REGISTRO';
                }

                // CONSUMIR TOKEN (Borrarlo para que no se use de nuevo)
                hoja.getRange(foundRow, 2).setValue("");

                if (type === 'REGISTRO') {
                    // Set Checkbox TRUE
                    hoja.getRange(foundRow, 7).setValue(true);

                    // IMPORTANTE: EJECUTAR LA LÓGICA DE ACTIVACIÓN MANUALMENTE
                    // Porque onEdit NO se ejecuta con cambios por script
                    var resultadoActivacion = intentarActivarUsuario(hoja, foundRow);

                    return ContentService.createTextOutput(JSON.stringify({
                        "status": "success",
                        "message": "Verificado y Activado (Firebase): " + resultadoActivacion
                    })).setMimeType(ContentService.MimeType.JSON);

                } else if (type === 'RECUPERAR') {
                    hoja.getRange(foundRow, 10).setValue(true); // Col 10: CAMBIAR_PASSWORD

                    // IMPORTANTE: EJECUTAR LA LÓGICA DE PASSWORD MANUALMENTE
                    var resultadoPwd = intentarCambiarPassword(hoja, foundRow);

                    return ContentService.createTextOutput(JSON.stringify({
                        "status": "success",
                        "message": "Password Actualizado Correctamente: " + resultadoPwd
                    })).setMimeType(ContentService.MimeType.JSON);
                }

                return ContentService.createTextOutput(JSON.stringify({
                    "status": "success",
                    "message": "Verificado exitosamente para: " + senderPhone
                })).setMimeType(ContentService.MimeType.JSON);

            } else {
                return ContentService.createTextOutput(JSON.stringify({
                    "status": "error",
                    "message": "Token incorrecto para el usuario.",
                    "debug_phone": senderPhone
                })).setMimeType(ContentService.MimeType.JSON);
            }
        }

        // 3. Validación Mínima (para registro normal)
        if (!datos.phone || !datos.name) {
            return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Datos incompletos (phone o name faltante)." })).setMimeType(ContentService.MimeType.JSON);
        }

        // Validar duplicados (por celular) para REGISTRO
        var data = hoja.getDataRange().getValues();
        for (var i = 1; i < data.length; i++) {
            if (data[i][2] == datos.phone) { // Columna C es Index 2
                // EL USUARIO EXISTE. VERIFICAMOS SI ESTÁ VERIFICADO (Col 7 / Index 6)
                var isVerified = data[i][6];

                if (isVerified === true || isVerified === "TRUE" || isVerified === "✅") {
                    return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Este número ya está registrado." })).setMimeType(ContentService.MimeType.JSON);
                } else {
                    // NO ESTÁ VERIFICADO: ACTUALIZAR DATOS PARA REINTENTO
                    var rowToUpdate = i + 1;
                    hoja.getRange(rowToUpdate, 2).setValue(datos.security_code || ""); // Update Token
                    hoja.getRange(rowToUpdate, 4).setValue(datos.name);   // Update Name
                    hoja.getRange(rowToUpdate, 14).setValue(datos.password); // Update Pwd
                    hoja.getRange(rowToUpdate, 12).setValue(new Date());  // Reset Date

                    return ContentService.createTextOutput(JSON.stringify({
                        "status": "success",
                        "message": "Registro actualizado (Reintento de verificación)."
                    })).setMimeType(ContentService.MimeType.JSON);
                }
            }
        }

        // ENCONTRAR LA PRIMERA FILA VACÍA REAL si getLastRow miente por formato previo.
        var lastRow = hoja.getLastRow();
        while (lastRow > 1 && hoja.getRange(lastRow, 3).getValue() === "") { // Check Celular (Col 3)
            lastRow--;
        }
        var newRow = lastRow + 1;

        // Escribir datos
        hoja.getRange(newRow, 1).setValue(""); // UID
        hoja.getRange(newRow, 2).setValue(datos.security_code || ""); // CODIGO_SEGURIDAD (New)
        hoja.getRange(newRow, 3).setValue("'" + datos.phone); // Celular
        hoja.getRange(newRow, 4).setValue(datos.name); // Nombre
        hoja.getRange(newRow, 5).setValue("Registrado"); // Tipo
        hoja.getRange(newRow, 6).setValue("PENDIENTE"); // Estado
        hoja.getRange(newRow, 7).setValue(false); // Verificar
        hoja.getRange(newRow, 8).setValue(false); // VIP
        hoja.getRange(newRow, 9).setValue(false); // Solicitud PWD
        hoja.getRange(newRow, 10).setValue(false); // Cambiar Password
        hoja.getRange(newRow, 11).setValue(""); // Fecha Cambio Pwd
        hoja.getRange(newRow, 12).setValue(new Date()); // Fecha Reg
        hoja.getRange(newRow, 13).setValue(""); // Fecha Acta
        hoja.getRange(newRow, 14).setValue(datos.password); // PWD

        // APLICAR CHECKBOXES DINÁMICAMENTE A LA NUEVA FILA
        var reglaCheckbox = SpreadsheetApp.newDataValidation().requireCheckbox().build();
        hoja.getRange(newRow, 7).setDataValidation(reglaCheckbox).setHorizontalAlignment("center");
        hoja.getRange(newRow, 8).setDataValidation(reglaCheckbox).setHorizontalAlignment("center");
        hoja.getRange(newRow, 9).setDataValidation(reglaCheckbox).setHorizontalAlignment("center");
        hoja.getRange(newRow, 10).setDataValidation(reglaCheckbox).setHorizontalAlignment("center");

        return ContentService.createTextOutput(JSON.stringify({
            "status": "success",
            "message": "Registro recibido. Escrito en fila: " + newRow,
            "data": datos
        })).setMimeType(ContentService.MimeType.JSON);

    } catch (error) {
        return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": error.toString() })).setMimeType(ContentService.MimeType.JSON);
    } finally {
        lock.releaseLock();
    }
}

// ==========================================
// 3. AUTOMATIZACIÓN (VERIFICACIÓN -> FIREBASE)
// ==========================================

// --- HELPER FUNCION PARA ACTIVAR USUARIO (Se llama desde Trigger y desde doPost) ---
function intentarActivarUsuario(hoja, fila) {
    var range = hoja.getRange(fila, 7); // Col 7 is VERIFICAR
    var verificado = range.getValue();

    // Solo actuamos si se marca TRUE y NO tiene UID todavía (es nuevo)
    var celdaUID = hoja.getRange(fila, 1);
    var uidActual = celdaUID.getValue();

    if ((verificado === true || verificado === "TRUE" || verificado == 1) && uidActual === "") {

        // ACTIVAR USARIO EN FIREBASE
        var celular = hoja.getRange(fila, 3).getValue().toString(); // Was Col 2
        var nombre = hoja.getRange(fila, 4).getValue(); // Was Col 3
        var password = hoja.getRange(fila, 14).getValue(); // Password Temp (Col 14 - Was 13)

        if (!password) {
            // Si se llama desde doPost, no tenemos interfaz de UI para alertar, pero logueamos
            console.error("Error: No hay contraseña temporal guarda para este usuario.");
            return "ERROR: Falta password temporal";
        }

        var nuevoUID = crearUsuarioFirebase(celular, password, nombre);

        if (nuevoUID) {
            celdaUID.setValue(nuevoUID);
            hoja.getRange(fila, 6).setValue("ACTIVO"); // Estado (Col 6 - Was 5)
            hoja.getRange(fila, 13).setValue(new Date()); // Fecha Activación (Col 13 - Was 12)
            hoja.getRange(fila, 14).clearContent(); // BORRAR PASSWORD TEMP POR SEGURIDAD (Col 14 - Was 13)

            // Inicializar en DB como cliente normal
            actualizarUsuarioDb(nuevoUID, {
                role: 'client',
                phone: celular,
                name: nombre,
                createdAt: new Date().toISOString()
            });

            // BLOQUEAR EL CHECKBOX (Quitar validación y dejar marca fija)
            range.clearDataValidations();
            range.setValue("✅");
            range.setHorizontalAlignment("center");

            return "OK: Usuario Creado UID " + nuevoUID;

        } else {
            range.setValue(false); // Desmarcar si falló
            return "ERROR: Falló creación en Firebase";
        }
    }
    else if (verificado === false) {
        hoja.getRange(fila, 6).setValue("PENDIENTE"); // Estado (Col 6)
        return "RESET: Pendiente";
    }
    return "NO ACTION";
}


// --- HELPER PARA CAMBIAR PASSWORD (Se llama desde Trigger y desde doPost) ---
function intentarCambiarPassword(hoja, fila) {
    var range = hoja.getRange(fila, 10); // Col 10: CAMBIAR_PASSWORD
    var solicitarCambio = range.getValue();

    if (solicitarCambio === true) {
        var estado = hoja.getRange(fila, 6).getValue(); // Estado (Col 6)
        var solicitud = hoja.getRange(fila, 9).getValue(); // Solicitud (Col 9)
        var uid = hoja.getRange(fila, 1).getValue();

        // Verificar Estado, UID y Permisos (Solicitud)
        if (estado !== "ACTIVO" || !uid) {
            range.setValue(false);
            return "ERROR: Usuario no activo o sin UID";
        }

        if (solicitud !== true) {
            range.setValue(false);
            return "ERROR: Falta marcar SOLICITUD_PWD";
        }

        // 1. Leer Password Manual (Columna 14)
        var passwordManual = hoja.getRange(fila, 14).getValue().toString();

        if (passwordManual.length < 4) {
            range.setValue(false);
            return "ERROR: Password muy corto (mínimo 4 chars)";
        }

        // 2. Intentar cambiar en Firebase
        var resultado = cambiarPasswordFirebase(uid, passwordManual);

        if (resultado.success) {
            // 3. Registrar Fecha Cambio (Columna 11)
            hoja.getRange(fila, 11).setValue(new Date());

            // 4. Resetear TODO
            range.setValue(false);
            hoja.getRange(fila, 9).setValue(false); // Reset Solicitud
            hoja.getRange(fila, 14).clearContent(); // BORRAR PWD_TEMP

            return "OK: Password cambiado exitosamente";
        } else {
            range.setValue(false);
            return "ERROR Firebase: " + resultado.error;
        }
    }
    return "NO ACTION";
}


// Debes configurar un "Activador" (Trigger) manual para que funcione.
function procesarEdicion(e) {
    if (!e) return; // Protección si se corre manual sin evento

    var range = e.range;
    var hoja = range.getSheet();

    if (hoja.getName() !== "CLIENTES_DB") return;

    var fila = range.getRow();
    var columna = range.getColumn();

    if (fila === 1) return;

    // --- LÓGICA 1: CHECK DE VERIFICACIÓN (Columna 7 / G) ---
    if (columna === 7) {
        var res = intentarActivarUsuario(hoja, fila);
        if (res.startsWith("OK")) {
            SpreadsheetApp.getUi().alert("✅ Usuario activado: " + res);
        } else if (res.startsWith("ERROR")) {
            SpreadsheetApp.getUi().alert("❌ Error: " + res);
        }
    }

    // --- LÓGICA 2: CHECK DE VIP (Columna 8 / H) ---
    if (columna === 8) {
        var esVip = range.getValue();
        var celdaVerificad = hoja.getRange(fila, 7);
        var estadoVerificado = celdaVerificad.getValue();
        var usuarioVerificado = (estadoVerificado === "✅" || estadoVerificado === true);
        var celdaUID = hoja.getRange(fila, 1);
        var uid = celdaUID.getValue();

        if (esVip) {
            if (!usuarioVerificado) {
                SpreadsheetApp.getUi().alert("⚠️ ACCIÓN DENEGADA\n\nEl usuario debe estar VERIFICADO (✅ en columna G) antes de ser VIP.");
                range.setValue(false);
                return;
            }
            hoja.getRange(fila, 5).setValue("VIP");
            if (uid) actualizarUsuarioDb(uid, { role: 'vip' });
            SpreadsheetApp.getUi().alert("⭐ Usuario actualizado a VIP.");

        } else {
            if (usuarioVerificado) {
                hoja.getRange(fila, 5).setValue("ACTIVO");
                if (uid) actualizarUsuarioDb(uid, { role: 'client' });
            } else {
                hoja.getRange(fila, 5).setValue("Registrado");
            }
        }
    }

    // --- LÓGICA 3: CAMBIAR PASSWORD (Columna 10 / J) ---
    if (columna === 10) {
        var res = intentarCambiarPassword(hoja, fila);
        if (res.startsWith("OK")) {
            SpreadsheetApp.getUi().alert("✅ " + res);
        } else if (res.startsWith("ERROR")) {
            SpreadsheetApp.getUi().alert("❌ " + res);
        }
    }
}


// ==========================================
// 3. HELPER: FIREBASE REST API
// ==========================================
function crearUsuarioFirebase(celular, password, nombre) {
    if (FIREBASE_API_KEY === "TU_API_KEY_DE_FIREBASE_AQUI") {
        SpreadsheetApp.getUi().alert("⚠️ ERROR: No has configurado la FIREBASE_API_KEY en el script.");
        return null;
    }

    var emailFalso = celular + "@efrymotors.com";
    var urlSignUp = "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + FIREBASE_API_KEY;

    try {
        // 1. Crear Cuenta
        var payload = {
            "email": emailFalso,
            "password": password,
            "returnSecureToken": true
        };
        var opciones = {
            "method": "post",
            "contentType": "application/json",
            "payload": JSON.stringify(payload)
        };
        var respuesta = UrlFetchApp.fetch(urlSignUp, opciones);
        var datos = JSON.parse(respuesta.getContentText());
        var idToken = datos.idToken;
        var localId = datos.localId;

        // 2. Actualizar Perfil (Nombre)
        var urlUpdate = "https://identitytoolkit.googleapis.com/v1/accounts:update?key=" + FIREBASE_API_KEY;
        var payloadUpdate = {
            "idToken": idToken,
            "displayName": nombre,
            "returnSecureToken": false
        };
        UrlFetchApp.fetch(urlUpdate, {
            "method": "post",
            "contentType": "application/json",
            "payload": JSON.stringify(payloadUpdate)
        });

        return localId; // Retornamos el UID

    } catch (e) {
        // Use console.error instead of alert internally if running headless
        console.error("❌ Error al crear en Firebase:\n" + e.toString());
        return null;
    }
}

function actualizarUsuarioDb(uid, data) {
    if (!uid) return;

    // Escribimos en /users/{uid}
    // Usamos PATCH para no sobreescribir otros datos si existieran (aunque en estructura simple PUT a veces es mejor, PATCH es más seguro para parciales)
    var url = FB_URL + "users/" + uid + ".json?auth=" + FB_SECRET;

    var options = {
        method: "patch",
        contentType: "application/json",
        payload: JSON.stringify(data)
    };

    try {
        UrlFetchApp.fetch(url, options);
    } catch (e) {
        console.error("⚠️ Error sincronizando DB: " + e.message);
    }
}

// ==========================================
// 4. NUEVAS FUNCIONES: CAMBIO DE CONTRASEÑA CON ADMIN SDK
// ==========================================

function generarPassword() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var pass = "";
    for (var i = 0; i < 5; i++) {
        pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pass;
}

function cambiarPasswordFirebase(uid, newPassword) {
    try {
        var accessToken = getOAuthToken();
        if (!accessToken) {
            return { success: false, error: "No se pudo generar Access Token." };
        }

        // Endpoint correcto de Identity Toolkit para Admin
        var url = "https://identitytoolkit.googleapis.com/v1/accounts/" + uid + "?updateMask=password";

        // Identity Toolkit no sigue estructura REST estándar para updateMask en query param a veces.
        // Pero el método accounts:update es el oficial para REST con token admin.
        // Usaremos: accounts:update

        var urlUpdate = "https://identitytoolkit.googleapis.com/v1/accounts:update";

        var payload = {
            "localId": uid,
            "password": newPassword,
            "returnSecureToken": false
        };

        var opciones = {
            "method": "post",
            "contentType": "application/json",
            "payload": JSON.stringify(payload),
            "headers": {
                "Authorization": "Bearer " + accessToken
            },
            "muteHttpExceptions": true
        };

        var respuesta = UrlFetchApp.fetch(urlUpdate, opciones);
        var codigo = respuesta.getResponseCode();
        var contenido = JSON.parse(respuesta.getContentText());

        if (codigo === 200) {
            return { success: true };
        } else {
            return { success: false, error: contenido.error ? contenido.error.message : "Error desconocido" };
        }

    } catch (e) {
        return { success: false, error: e.toString() };
    }
}

// --- GENERACIÓN DE TOKEN OAUTH 2.0 (SIN LIBRERÍA EXTERNA) ---
function getOAuthToken() {
    var privateKey = SERVICE_ACCOUNT.private_key;
    var clientEmail = SERVICE_ACCOUNT.client_email;
    var scopes = ["https://www.googleapis.com/auth/identitytoolkit", "https://www.googleapis.com/auth/userinfo.email"];

    var header = {
        "alg": "RS256",
        "typ": "JWT"
    };

    var now = Math.floor(new Date().getTime() / 1000);
    var claimSet = {
        "iss": clientEmail,
        "scope": scopes.join(" "),
        "aud": "https://oauth2.googleapis.com/token",
        "exp": now + 3600,
        "iat": now
    };

    var toSign = Utilities.base64EncodeWebSafe(JSON.stringify(header)) + "." + Utilities.base64EncodeWebSafe(JSON.stringify(claimSet));
    var signatureBytes = Utilities.computeRsaSha256Signature(toSign, privateKey);
    var signature = Utilities.base64EncodeWebSafe(signatureBytes);
    var jwt = toSign + "." + signature;

    var options = {
        "method": "post",
        "payload": {
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": jwt
        },
        "muteHttpExceptions": true
    };

    var response = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", options);
    var json = JSON.parse(response.getContentText());

    if (json.access_token) {
        return json.access_token;
    } else {
        Logger.log("Error obteniendo token: " + response.getContentText());
        return null;
    }
}