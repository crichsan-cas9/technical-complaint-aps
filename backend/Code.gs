/**
 * Technical Complaint Management System (TCMS)
 * Milestone 1: Google Sheets database + Apps Script API
 * Access model: simple shared access; no individual authentication.
 *
 * Deploy as Web App: Execute as Me; access: Anyone (or your organization's
 * approved audience). Protect the spreadsheet itself and do not publish its ID.
 */

const TCMS = {
  VERSION: '1.0.0',
  SPREADSHEET_ID: '', // Leave blank when this script is bound to the target spreadsheet.
  SHEETS: {
    Complaints: [
      'id','complaintNo','date','customerId','customerInstitution','customerName',
      'brand','productType','instrumentId','serialNumberId','serialNumber','vld2',
      'categoryCode','categoryName','complaintDetail','actionTaken','receivedBy',
      'handoverTo','finalResolution','fsrDate','status','createdAt','updatedAt',
      'isDeleted'
    ],
    Instruments: ['id','brand','productType','model','status','notes','createdAt','updatedAt','isDeleted'],
    Serial_Numbers: ['id','instrumentId','serialNumber','siteId','status','notes','createdAt','updatedAt','isDeleted'],
    Customers: ['id','institutionName','city','address','picName','picContact','status','notes','createdAt','updatedAt','isDeleted'],
    Categories: ['id','categoryName','categoryCode','description','status','createdAt','updatedAt'],
    Users: ['id','displayName','initials','role','status','createdAt','updatedAt'],
    Activity_Logs: ['id','entity','recordId','action','changedFields','performedBy','timestamp'],
    Settings: ['key','value','description']
  },
  CATEGORIES: [
    ['CAT-HE','Hardware Error','HE','Hardware or instrument component failure','Active'],
    ['CAT-EI','Electricity Issue','EI','Electrical or power-related issue','Active'],
    ['CAT-QUI','Quality Issue','QUI','Quality-related issue','Active'],
    ['CAT-SE','Software Error','SE','Software or system error','Active'],
    ['CAT-UE','User Error','UE','Issue caused by user operation','Active'],
    ['CAT-API','Application Issue','API','Application or assay-related issue','Active'],
    ['CAT-ACI','Accessories Issue','ACI','Accessories-related issue','Active'],
    ['CAT-COI','Consumable Issue','COI','Consumables-related issue','Active']
  ]
};

function doGet(e) {
  const query = (e && e.parameter) || {};
  let p = query;
  // JSONP-compatible write transport: the frontend sends a JSON payload in a GET
  // query parameter so browsers can read the response without CORS configuration.
  if (query.payload) {
    try {
      p = Object.assign({}, JSON.parse(query.payload), { callback: query.callback || '' });
    } catch (err) {
      return output_({ ok:false, error:'Invalid payload JSON: ' + err.message }, query.callback);
    }
  }
  const result = route_(p.action || 'ping', p);
  return output_(result, query.callback || p.callback);
}

function doPost(e) {
  let body = {};
  try {
    const raw = e && e.postData && e.postData.contents;
    if (raw) body = JSON.parse(raw);
    else if (e && e.parameter && e.parameter.payload) body = JSON.parse(e.parameter.payload);
  } catch (err) {
    return output_({ ok:false, error:'Invalid JSON payload: ' + err.message });
  }
  const result = route_(body.action || (e.parameter && e.parameter.action) || '', body);
  return output_(result);
}

function setupDatabase() {
  const ss = getSpreadsheet_();
  Object.keys(TCMS.SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = TCMS.SHEETS[name];
    if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    else {
      const existing = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), headers.length)).getValues()[0];
      headers.forEach((h, i) => { if (!existing[i]) sh.getRange(1, i + 1).setValue(h); });
    }
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#17365D').setFontColor('#FFFFFF').setWrap(true);
    sh.autoResizeColumns(1, headers.length);
  });

  const categorySheet = ss.getSheetByName('Categories');
  if (categorySheet.getLastRow() < 2) {
    const now = new Date().toISOString();
    const rows = TCMS.CATEGORIES.map(r => [r[0],r[1],r[2],r[3],r[4],now,now]);
    categorySheet.getRange(2,1,rows.length,rows[0].length).setValues(rows);
  }

  const settings = ss.getSheetByName('Settings');
  if (settings.getLastRow() < 2) {
    settings.getRange(2,1,4,3).setValues([
      ['appName','Technical Complaint Management System','Application name'],
      ['schemaVersion',TCMS.VERSION,'Database schema version'],
      ['timezone','Asia/Jakarta','Reporting timezone'],
      ['complaintNumberFormat','NNN/TCH/TSS/MM/YYYY','Auto-generated complaint number format']
    ]);
  }
  return { ok:true, message:'TCMS database initialized', spreadsheetId:ss.getId(), sheets:Object.keys(TCMS.SHEETS), categories:TCMS.CATEGORIES.length };
}

function route_(action, p) {
  try {
    switch (action) {
      case 'ping': return { ok:true, app:'TCMS', version:TCMS.VERSION, serverTime:new Date().toISOString() };
      case 'init': return setupDatabase();
      case 'list': return listRecords_(p.entity, p);
      case 'get': return getRecord_(p.entity, p.id);
      case 'create': return createRecord_(p.entity, p.data || p.record || {});
      case 'update': return updateRecord_(p.entity, p.id, p.data || p.record || {});
      case 'delete': return deleteRecord_(p.entity, p.id, p.performedBy || 'Shared User');
      case 'dashboard': return dashboard_();
      default: return { ok:false, error:'Unknown action: ' + action };
    }
  } catch (err) {
    return { ok:false, error:err.message, stack:err.stack || '' };
  }
}

function listRecords_(entity, params) {
  const sh = getEntitySheet_(entity);
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok:true, data:[], total:0 };
  const headers = values[0];
  let rows = values.slice(1).map(row => rowToObject_(row, headers)).filter(r => String(r.isDeleted).toLowerCase() !== 'true');
  if (params.status) rows = rows.filter(r => String(r.status).toLowerCase() === String(params.status).toLowerCase());
  if (params.search) {
    const q = String(params.search).toLowerCase();
    rows = rows.filter(r => Object.keys(r).some(k => String(r[k] == null ? '' : r[k]).toLowerCase().includes(q)));
  }
  if (params.limit) rows = rows.slice(0, Math.max(1, Number(params.limit)));
  return { ok:true, data:rows, total:rows.length, entity:entity };
}

function getRecord_(entity, id) {
  const found = findRow_(getEntitySheet_(entity), id);
  if (!found || String(found.record.isDeleted).toLowerCase() === 'true') return { ok:false, error:'Record not found' };
  return { ok:true, data:found.record };
}

function createRecord_(entity, data) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = getEntitySheet_(entity);
    const headers = TCMS.SHEETS[sh.getName()];
    const now = new Date().toISOString();
    const record = Object.assign({}, data);
    record.id = record.id || Utilities.getUuid();
    if (sh.getName() === 'Complaints') {
      record.complaintNo = record.complaintNo || nextComplaintNo_(sh, record.date || now);
      record.status = record.status || (record.finalResolution === 'Done' ? 'Done' : 'Pending');
      if (record.categoryCode && !record.categoryName) record.categoryName = categoryName_(record.categoryCode);
    }
    if (headers.includes('createdAt')) record.createdAt = now;
    if (headers.includes('updatedAt')) record.updatedAt = now;
    if (headers.includes('isDeleted')) record.isDeleted = false;
    sh.appendRow(headers.map(h => record[h] === undefined ? '' : record[h]));
    logActivity_(sh.getName(), record.id, 'CREATE', Object.keys(record).join(','), data.performedBy || 'Shared User');
    return { ok:true, data:record, message:'Record created' };
  } finally { lock.releaseLock(); }
}

function updateRecord_(entity, id, data) {
  if (!id) throw new Error('Record id is required');
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = getEntitySheet_(entity); const found = findRow_(sh, id);
    if (!found || String(found.record.isDeleted).toLowerCase() === 'true') return { ok:false, error:'Record not found' };
    const headers = TCMS.SHEETS[sh.getName()];
    const updated = Object.assign({}, found.record, data, { id:id });
    if (headers.includes('updatedAt')) updated.updatedAt = new Date().toISOString();
    if (sh.getName() === 'Complaints' && updated.categoryCode) updated.categoryName = categoryName_(updated.categoryCode);
    sh.getRange(found.row,1,1,headers.length).setValues([headers.map(h => updated[h] === undefined ? '' : updated[h])]);
    logActivity_(sh.getName(), id, 'UPDATE', Object.keys(data).join(','), data.performedBy || 'Shared User');
    return { ok:true, data:updated, message:'Record updated' };
  } finally { lock.releaseLock(); }
}

function deleteRecord_(entity, id, performedBy) {
  if (!id) throw new Error('Record id is required');
  const sh = getEntitySheet_(entity); const found = findRow_(sh, id);
  if (!found) return { ok:false, error:'Record not found' };
  if (TCMS.SHEETS[sh.getName()].includes('isDeleted')) {
    const col = TCMS.SHEETS[sh.getName()].indexOf('isDeleted') + 1;
    sh.getRange(found.row,col).setValue(true);
    const updatedCol = TCMS.SHEETS[sh.getName()].indexOf('updatedAt') + 1;
    if (updatedCol > 0) sh.getRange(found.row,updatedCol).setValue(new Date().toISOString());
  } else {
    sh.deleteRow(found.row);
  }
  logActivity_(sh.getName(), id, 'DELETE', 'isDeleted=true', performedBy);
  return { ok:true, message:'Record deleted (soft delete where supported)' };
}

function dashboard_() {
  const rows = listRecords_('Complaints', {}).data;
  const byCategory = {}; const byCustomer = {}; const byStatus = {};
  rows.forEach(r => {
    const c = r.categoryCode || 'Uncategorized'; byCategory[c] = (byCategory[c] || 0) + 1;
    const s = r.customerInstitution || 'Unknown'; byCustomer[s] = (byCustomer[s] || 0) + 1;
    const st = r.status || 'Pending'; byStatus[st] = (byStatus[st] || 0) + 1;
  });
  return { ok:true, data:{ totalComplaints:rows.length, byCategory:byCategory, byCustomer:byCustomer, byStatus:byStatus } };
}

function getEntitySheet_(entity) {
  const key = String(entity || '').toLowerCase();
  const aliases = { complaint:'Complaints', complaints:'Complaints', instrument:'Instruments', instruments:'Instruments', serial_number:'Serial_Numbers', serial_numbers:'Serial_Numbers', serialnumbers:'Serial_Numbers', customer:'Customers', customers:'Customers', category:'Categories', categories:'Categories', user:'Users', users:'Users', activity_log:'Activity_Logs', activity_logs:'Activity_Logs', settings:'Settings' };
  const name = aliases[key];
  if (!name || !TCMS.SHEETS[name]) throw new Error('Unsupported entity: ' + entity);
  const sh = getSpreadsheet_().getSheetByName(name);
  if (!sh) throw new Error('Sheet not found. Run setupDatabase() first: ' + name);
  return sh;
}

function getSpreadsheet_() {
  if (TCMS.SPREADSHEET_ID) return SpreadsheetApp.openById(TCMS.SPREADSHEET_ID);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No active spreadsheet. Bind this script to the target Google Sheet or set SPREADSHEET_ID.');
  return ss;
}

function findRow_(sh, id) {
  const values = sh.getDataRange().getValues(); if (values.length < 2) return null;
  const headers = values[0]; const idCol = headers.indexOf('id'); if (idCol < 0) throw new Error('Entity has no id column');
  for (let i=1; i<values.length; i++) if (String(values[i][idCol]) === String(id)) return { row:i+1, record:rowToObject_(values[i], headers) };
  return null;
}

function rowToObject_(row, headers) {
  headers = headers || arguments.callee.headers;
  // Called with a row array from listRecords_; retrieve headers from the active sheet context instead.
  if (!headers) throw new Error('Internal row conversion requires headers');
  const obj = {}; headers.forEach((h,i) => obj[h] = row[i]); return obj;
}

function nextComplaintNo_(sh, dateValue) {
  const d = new Date(dateValue); const month = Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Jakarta', 'MM');
  const year = Utilities.formatDate(d, Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy');
  const values = sh.getDataRange().getValues(); const idx = values[0].indexOf('complaintNo');
  const prefix = '/TCH/TSS/' + month + '/' + year;
  let max = 0;
  for (let i=1;i<values.length;i++) { const v = String(values[i][idx] || ''); if (v.endsWith(prefix)) { const n = parseInt(v.split('/')[0],10); if (!isNaN(n)) max = Math.max(max,n); } }
  return String(max+1).padStart(3,'0') + prefix;
}

function categoryName_(code) {
  const sh = getSpreadsheet_().getSheetByName('Categories'); if (!sh) return '';
  const values = sh.getDataRange().getValues();
  for (let i=1;i<values.length;i++) if (String(values[i][2]) === String(code)) return values[i][1];
  return '';
}

function logActivity_(entity, recordId, action, fields, performedBy) {
  const sh = getSpreadsheet_().getSheetByName('Activity_Logs'); if (!sh) return;
  sh.appendRow([Utilities.getUuid(),entity,recordId,action,fields,performedBy || 'Shared User',new Date().toISOString()]);
}

function output_(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback && /^[a-zA-Z_$][0-9a-zA-Z_$\.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/** Utility for manual verification from the Apps Script editor. */
function testPing() { Logger.log(JSON.stringify(route_('ping', {}))); }
