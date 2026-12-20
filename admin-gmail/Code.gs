const SHEETS = {
  clientes: ['id', 'nombre', 'telefono', 'email', 'creadoEl', 'carpetaId', 'ultimaAtencion', 'proximaCitaAprox'],
  atenciones: ['id', 'clienteId', 'fecha', 'servicio', 'detalle', 'proximaCitaAprox', 'nota', 'registradoPor', 'registradoEl'],
  fotos: ['id', 'clienteId', 'fecha', 'nombre', 'tipo', 'descripcion', 'archivoId', 'url', 'subidoPor'],
  registro: ['fecha', 'usuario', 'accion', 'clienteId', 'detalle']
};

const ROOT_FOLDER_NAME = 'Luis Barber - Fotos de clientes';
const SPREADSHEET_ID_PROPERTY = 'SPREADSHEET_ID';
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const CLIENT_FIELDS = ['nombre', 'telefono', 'email', 'proximaCitaAprox'];
const ATTENTION_FIELDS = ['fecha', 'servicio', 'detalle', 'proximaCitaAprox', 'nota'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Ejecuta setup desde la hoja de cálculo de Luis.');
  Object.keys(SHEETS).forEach(function (name) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    const headers = SHEETS[name];
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(2, 1, Math.max(sh.getMaxRows() - 1, 1), headers.length).setNumberFormat('@');
  });

  const email = Session.getEffectiveUser().getEmail();
  if (!email) throw new Error('No se pudo identificar la cuenta de Google. Ejecuta setup desde la cuenta de Luis.');
  const props = PropertiesService.getScriptProperties();
  props.setProperty(SPREADSHEET_ID_PROPERTY, ss.getId());
  if (!props.getProperty('ADMIN_EMAILS')) props.setProperty('ADMIN_EMAILS', email.toLowerCase());
  if (!props.getProperty('ROOT_FOLDER_ID')) {
    props.setProperty('ROOT_FOLDER_ID', DriveApp.createFolder(ROOT_FOLDER_NAME).getId());
  }
  Logger.log('Panel inicializado. Conserva la hoja y la carpeta de fotos con acceso privado.');
}

function doGet() {
  try {
    assertAdmin_();
  } catch (e) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif">Acceso no autorizado.</p>');
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Luis Barber · Administración')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function listClients() {
  assertAdmin_();
  return readAll_('clientes').map(function (client) {
    return {
      id: client.id,
      nombre: client.nombre,
      telefono: client.telefono,
      ultimaAtencion: client.ultimaAtencion,
      proximaCitaAprox: client.proximaCitaAprox
    };
  }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre); });
}

function getClient(id) {
  assertAdmin_();
  const client = findClient_(id);
  delete client._row;
  delete client.carpetaId;
  const atenciones = readAll_('atenciones').filter(function (row) { return row.clienteId === id; })
    .map(stripRow_).sort(function (a, b) {
      return (b.fecha + b.registradoEl).localeCompare(a.fecha + a.registradoEl);
    });
  const fotos = readAll_('fotos').filter(function (row) { return row.clienteId === id; })
    .map(function (row) {
      const photo = stripRow_(row);
      photo.vistaUrl = 'https://drive.google.com/uc?export=view&id=' + encodeURIComponent(photo.archivoId);
      return photo;
    }).sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
  return { cliente: client, atenciones: atenciones, fotos: fotos };
}

function saveClient(data) {
  const email = assertAdmin_();
  const clean = clean_(data, CLIENT_FIELDS);
  if (!clean.nombre) throw new Error('Escribe el nombre del cliente.');
  if (!clean.telefono) throw new Error('Escribe el teléfono o WhatsApp del cliente.');
  if (clean.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
    throw new Error('El correo del cliente no es válido.');
  }
  validateOptionalDate_(clean.proximaCitaAprox, 'La próxima cita aproximada');

  return withLock_(function () {
    const id = data && data.id ? String(data.id) : '';
    const sh = sheet_('clientes');
    if (id) {
      const current = findClient_(id);
      const updated = Object.assign({}, current, clean);
      sh.getRange(current._row, 1, 1, SHEETS.clientes.length).setValues([toRow_('clientes', updated)]);
      log_(email, 'editar cliente', id, clean.nombre);
      return id;
    }

    const client = Object.assign({
      id: Utilities.getUuid(),
      creadoEl: new Date().toISOString(),
      carpetaId: rootFolder_().createFolder(folderName_(clean.nombre)).getId(),
      ultimaAtencion: ''
    }, clean);
    sh.appendRow(toRow_('clientes', client));
    log_(email, 'crear cliente', client.id, client.nombre);
    return client.id;
  });
}

function addAttention(clientId, data) {
  const email = assertAdmin_();
  const clean = clean_(data, ATTENTION_FIELDS);
  if (!clean.fecha) throw new Error('Indica la fecha de atención.');
  if (!clean.servicio) throw new Error('Selecciona el servicio.');
  if (!clean.detalle) throw new Error('Escribe el detalle de la atención.');
  validateDate_(clean.fecha, 'La fecha de atención');
  validateOptionalDate_(clean.proximaCitaAprox, 'La próxima cita aproximada');

  return withLock_(function () {
    const client = findClient_(clientId);
    const record = Object.assign({
      id: Utilities.getUuid(),
      clienteId: clientId,
      registradoPor: email,
      registradoEl: new Date().toISOString()
    }, clean);
    sheet_('atenciones').appendRow(toRow_('atenciones', record));

    client.ultimaAtencion = clean.fecha;
    if (clean.proximaCitaAprox) client.proximaCitaAprox = clean.proximaCitaAprox;
    sheet_('clientes').getRange(client._row, 1, 1, SHEETS.clientes.length)
      .setValues([toRow_('clientes', client)]);
    log_(email, 'registrar atención', clientId, clean.fecha + ' · ' + clean.servicio);
    return record.id;
  });
}

function uploadClientPhoto(clientId, file) {
  const email = assertAdmin_();
  const client = findClient_(clientId);
  if (!file || !file.base64 || !file.name) throw new Error('No se recibió la foto.');
  if (ALLOWED_IMAGE_TYPES.indexOf(String(file.mimeType || '').toLowerCase()) === -1) {
    throw new Error('Solo se aceptan fotos JPG, PNG o WEBP.');
  }
  const base64 = String(file.base64);
  if (base64.length > Math.ceil(MAX_PHOTO_BYTES * 4 / 3) + 8) throw new Error('La foto supera los 8 MB.');
  const bytes = Utilities.base64Decode(base64);
  if (bytes.length > MAX_PHOTO_BYTES) throw new Error('La foto supera los 8 MB.');

  const description = String(file.descripcion || '').trim().slice(0, 300);
  const originalName = String(file.name).replace(/[\\/:*?"<>|]/g, '-').slice(0, 140);
  return withLock_(function () {
    const saved = clientFolder_(client).createFile(
      Utilities.newBlob(bytes, file.mimeType, originalName)
    );
    saved.setDescription(description);
    const record = {
      id: Utilities.getUuid(),
      clienteId: clientId,
      fecha: new Date().toISOString(),
      nombre: saved.getName(),
      tipo: file.mimeType,
      descripcion: description,
      archivoId: saved.getId(),
      url: saved.getUrl(),
      subidoPor: email
    };
    sheet_('fotos').appendRow(toRow_('fotos', record));
    log_(email, 'subir foto', clientId, record.nombre);
    return record.id;
  });
}

function assertAdmin_() {
  const email = (Session.getActiveUser().getEmail() || '').toLowerCase();
  const allowed = (PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '')
    .toLowerCase().split(',').map(function (value) { return value.trim(); }).filter(String);
  if (!email || allowed.indexOf(email) === -1) throw new Error('Acceso no autorizado.');
  return email;
}

function sheet_(name) {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROPERTY);
  if (!spreadsheetId) throw new Error('Falta el identificador de la hoja. Ejecuta setup desde Apps Script.');
  const sh = SpreadsheetApp.openById(spreadsheetId).getSheetByName(name);
  if (!sh) throw new Error('Falta la hoja "' + name + '". Ejecuta setup desde Apps Script.');
  return sh;
}

function readAll_(name) {
  const sh = sheet_(name);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return [];
  const headers = SHEETS[name];
  return sh.getRange(2, 1, lastRow - 1, headers.length).getDisplayValues().map(function (values, index) {
    const row = { _row: index + 2 };
    headers.forEach(function (key, column) { row[key] = values[column]; });
    return row;
  });
}

function findClient_(id) {
  const client = readAll_('clientes').filter(function (row) { return row.id === String(id); })[0];
  if (!client) throw new Error('No se encontró el cliente.');
  return client;
}

function clean_(data, fields) {
  const limits = { nombre: 120, telefono: 40, email: 160, servicio: 100, detalle: 2000, nota: 1000, proximaCitaAprox: 10 };
  const result = {};
  fields.forEach(function (field) {
    const value = data && data[field] != null ? String(data[field]) : '';
    result[field] = value.replace(/\u0000/g, '').trim().slice(0, limits[field] || 500);
  });
  return result;
}

function validateDate_(value, label) {
  const parsed = new Date(value + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new Error(label + ' no es válida.');
  }
}

function validateOptionalDate_(value, label) {
  if (value) validateDate_(value, label);
}

function toRow_(name, record) {
  return SHEETS[name].map(function (key) {
    const value = record[key] == null ? '' : String(record[key]);
    return /^[=+@]/.test(value) ? "'" + value : value;
  });
}

function stripRow_(record) {
  const result = Object.assign({}, record);
  delete result._row;
  return result;
}

function rootFolder_() {
  const id = PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID');
  if (!id) throw new Error('Falta la carpeta de fotos. Ejecuta setup desde Apps Script.');
  return DriveApp.getFolderById(id);
}

function clientFolder_(client) {
  return DriveApp.getFolderById(client.carpetaId);
}

function folderName_(name) {
  return String(name).replace(/[\\/:*?"<>|]/g, '-').slice(0, 80) || 'Cliente';
}

function withLock_(callback) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return callback();
  } finally {
    lock.releaseLock();
  }
}

function log_(email, action, clientId, detail) {
  sheet_('registro').appendRow(toRow_('registro', {
    fecha: new Date().toISOString(),
    usuario: email,
    accion: action,
    clienteId: clientId,
    detalle: detail
  }));
}
