/** VL4 Antibiotic collector: paste this entire file into Code.gs. */
// Existing installation: Save and update the same deployment; keep original properties and data.
const VL4_MODULE = 'VL_BIO_ANTIBIOTICS';
const VL4_COLLECTOR_REVISION = "VL4_RPC_JSON_20261202_1";
const VL4_TEACHER_EMAIL = 'tzechingchan0605@gmail.com';
const VL4_RECORDS_SHEET = 'VL4_Records';
const VL4_CHUNKS_SHEET = 'VL4_PayloadChunks';
const VL4_CHUNK_SIZE = 40000; // Below Google Sheets' 50,000-character cell limit.
const VL4_MAX_PAYLOAD = 8 * 1024 * 1024;
const VL4_HEADERS = ['Module', 'ID', 'Version', 'SavedAt', 'Email', 'Name', 'Class', 'Chunks', 'SHA256', 'Batch'];

/** Run setupCollector from the editor with the teacher account. */
function setupCollector() {
  const user = Session.getActiveUser().getEmail().trim().toLowerCase();
  if (user !== VL4_TEACHER_EMAIL) throw new Error('OWNER_SETUP_ONLY');
  return initializeVL4_();
}

function initializeVL4_() {
  const props = PropertiesService.getScriptProperties();
  let source = String(props.getProperty('SPREADSHEET_ID') || '').trim();
  if (!source) {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) source = active.getId();
  }
  const match = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]+)(?:[/?#]|$)/.exec(source);
  const id = match ? match[1] : source;
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(id)) throw new Error('SPREADSHEET_ID_REQUIRED_OR_INVALID');
  const origins = (props.getProperty('ALLOWED_APP_ORIGINS') || 'https://tzechingchan0605-cloud.github.io')
    .split(',').map(s => s.trim()).filter(Boolean);
  if (!origins.length || origins.some(s => !/^https?:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/.test(s))) {
    throw new Error('ALLOWED_APP_ORIGINS_INVALID');
  }
  const password = props.getProperty('SETUP_TEACHER_PASSWORD');
  const reset = password !== null;
  const existingHash = props.getProperty('TEACHER_PASSWORD_HASH');
  const existingSalt = props.getProperty('TEACHER_PASSWORD_SALT');
  if (reset && password.length < 12) throw new Error('LONG_SETUP_PASSWORD_REQUIRED');
  if (!reset && (!existingSalt || !/^[a-f0-9]{64}$/.test(existingHash || ''))) {
    throw new Error('LONG_SETUP_PASSWORD_REQUIRED');
  }
  // Prepare sheets before changing password/configuration properties.
  const ss = SpreadsheetApp.openById(id);
  ensureSheet_(ss, VL4_RECORDS_SHEET, VL4_HEADERS);
  ensureSheet_(ss, VL4_CHUNKS_SHEET, ['Batch', 'Index', 'Payload']);
  SpreadsheetApp.flush();
  const values = {SPREADSHEET_ID: id, ALLOWED_APP_ORIGINS: origins.join(',')};
  if (reset) {
    const salt = Utilities.getUuid() + Utilities.getUuid();
    values.TEACHER_PASSWORD_SALT = salt;
    values.TEACHER_PASSWORD_HASH = digest_(salt + '\u0000' + password);
  }
  if (!props.getProperty('CURSOR_SECRET')) {
    values.CURSOR_SECRET = Utilities.getUuid() + Utilities.getUuid();
  }
  props.setProperties(values);
  if (reset) props.deleteProperty('SETUP_TEACHER_PASSWORD');
  return {ok: true, moduleId: VL4_MODULE, initialized: true};
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else if (JSON.stringify(sheet.getRange(1, 1, 1, headers.length).getValues()[0]) !== JSON.stringify(headers)) {
    throw new Error('VL4_SHEET_SCHEMA_MISMATCH');
  }
  return sheet;
}

function ensureRows_(sheet, needed) {
  const current = sheet.getMaxRows();
  if (needed > current) sheet.insertRowsAfter(current, Math.max(needed - current, 100));
}

function allowedOrigins_() {
  return (PropertiesService.getScriptProperties().getProperty('ALLOWED_APP_ORIGINS') || '')
    .split(',').map(s => s.trim()).filter(Boolean);
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.channel && !p.requestId && !p.parentOrigin) {
    return ContentService.createTextOutput(JSON.stringify({ok: true, service: 'VL4', moduleId: VL4_MODULE, revision: VL4_COLLECTOR_REVISION}))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const token = /^[A-Za-z0-9_-]{24,80}$/;
  if (!allowedOrigins_().includes(p.parentOrigin) ||
      !token.test(p.channel || '') || !token.test(p.requestId || '')) {
    return HtmlService.createHtmlOutput('VL4: open the configured laboratory website.');
  }
  const safe = value => JSON.stringify(value).replace(/</g, '\u003c');
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
    (() => {
      const parentOrigin = ${safe(p.parentOrigin)};
      const channel = ${safe(p.channel)};
      const handshakeId = ${safe(p.requestId)};
      const moduleId = 'VL_BIO_ANTIBIOTICS';
      const collectorRevision = ${safe(VL4_COLLECTOR_REVISION)};
      const target = window.top, active = new Set();
      const classifyFailure = ${saveFailureCode_.toString()};
      function reply(requestId, ok, result, code) {
        target.postMessage({type:'VL4_RESPONSE', moduleId, channel, requestId,
          ok, ...(ok ? {result} : {code:code || 'CLOUD_REQUEST_FAILED'})}, parentOrigin);
      }
      window.addEventListener('message', event => {
        const m = event.data;
        if (event.source !== target || event.origin !== parentOrigin || !m ||
            m.type !== 'VL4_REQUEST' || m.moduleId !== moduleId || m.channel !== channel ||
            !/^[A-Za-z0-9_-]{24,80}$/.test(m.requestId || '') || active.has(m.requestId) ||
            !['health','storageHealth','save','list','recoveryLookup','recoveryChoose','recoverySubmit','gradesImport'].includes(m.action)) return;
        active.add(m.requestId);
        const failed = error => {active.delete(m.requestId);reply(m.requestId,false,null,classifyFailure(error,'RPC'));};
        const done = raw => {
          let response;try{response=JSON.parse(raw);}catch(error){failed({message:'RPC_RESPONSE_INVALID'});return;}
          active.delete(m.requestId);
          if(response&&response.ok===true)reply(m.requestId,true,response.result);
          else reply(m.requestId,false,null,classifyFailure({message:response&&response.code||'RPC_RESPONSE_INVALID'},'RPC'));
        };
        google.script.run.withSuccessHandler(done).withFailureHandler(failed)
          .collectorBridge(JSON.stringify({moduleId:moduleId,action:m.action,payload:m.payload||{}}));
      });
      target.postMessage({type:'VL4_READY', moduleId, channel, requestId:handshakeId, collectorRevision:collectorRevision, capabilities:['reflection-profile-v2','grades-v1','json-rpc-v1','save-stages-v1','storage-health-v1']}, parentOrigin);
    })();
  </script></body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle('VL4 cloud bridge')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function digest_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)
    .map(n => ('0' + (n & 255).toString(16)).slice(-2)).join('');
}

function constantEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let different = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    different |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return different === 0;
}

function authenticate_(password) {
  const props = PropertiesService.getScriptProperties();
  const salt = props.getProperty('TEACHER_PASSWORD_SALT');
  const expected = props.getProperty('TEACHER_PASSWORD_HASH');
  if (!salt || !expected) throw new Error('BACKEND_NOT_INITIALIZED');
  if (typeof password !== 'string' || password.length > 500 ||
    !constantEqual_(digest_(salt + '\u0000' + password), expected)) throw new Error('TEACHER_AUTH_FAILED');
}

function sheets_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('BACKEND_NOT_INITIALIZED');
  const ss = SpreadsheetApp.openById(id);
  const records = ss.getSheetByName(VL4_RECORDS_SHEET), chunks = ss.getSheetByName(VL4_CHUNKS_SHEET);
  if (!records || !chunks) throw new Error('BACKEND_NOT_INITIALIZED');
  return { records: records, chunks: chunks };
}

function validateRecord_(record) {
  if (!record || record.schemaVersion !== 1 || record.moduleId !== VL4_MODULE || record.demo !== false ||
    record.role === 'teacher' || typeof record.id !== 'string' || !/^[A-Za-z0-9_-]{8,120}$/.test(record.id) ||
    !Number.isSafeInteger(record.version) || record.version < 1 || !record.profile ||
    typeof record.profile.email !== 'string' || record.profile.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.profile.email) ||
    record.profile.email.trim().toLowerCase() === VL4_TEACHER_EMAIL ||
    typeof record.profile.name !== 'string' || record.profile.name.length > 100 ||
    typeof record.profile.className !== 'string' || record.profile.className.length > 100) {
    throw new Error('STUDENT_RECORD_REQUIRED');
  }
  const json = JSON.stringify(record);
  if (json.length > VL4_MAX_PAYLOAD) throw new Error('RECORD_TOO_LARGE');
  // Credentials have no place in research answers or event envelopes.
  const forbidden = /^(password|teacherPassword|teacherKey|cloudTeacherKey|SETUP_TEACHER_PASSWORD)$/i;
  function inspect(value) {
    if (!value || typeof value !== 'object') return;
    Object.keys(value).forEach(key => {
      if (forbidden.test(key)) throw new Error('CREDENTIAL_FIELD_FORBIDDEN');
      inspect(value[key]);
    });
  }
  inspect(record);
  return json;
}

/** Public student writer: validated, idempotent, serialized, and acknowledged after flush. */
function saveRecord(record) {
  return saveStep_('ENTRY',()=>{
  saveStep_('VALIDATE',()=>validateRecord_(record));
  if(record.teacherAssessment || record.reflectionSupplement)throw Error('SERVER_FIELDS_FORBIDDEN');
  return saveStep_('LOCK',()=>reflectionLock_(()=>{
    const row=saveStep_('READ_INDEX',()=>reflectionRows_()).find(r=>r[0]===VL4_MODULE&&r[1]===record.id);
    if(row){const stored=saveStep_('READ_EXISTING',()=>reflectionRead_(row));if(stored.reflectionSupplement){
      if(record.version>stored.version)throw Error('RECORD_PROTECTED');
      return {ok:true,saved:true,moduleId:VL4_MODULE,id:stored.id,acceptedVersion:stored.version,duplicate:true};
    }}
    return writeRecordLocked_(record);
  }));
  });
}

function writeRecordLocked_(record) {
  const json = saveStep_('VALIDATE',()=>validateRecord_(record));
  const hash = saveStep_('DIGEST',()=>digest_(json));
    const sheets = saveStep_('OPEN_SHEETS',()=>sheets_());
    const records = sheets.records, chunks = sheets.chunks;
    const rows = saveStep_('READ_INDEX',()=>records.getLastRow() > 1 ? records.getRange(2, 1, records.getLastRow() - 1, VL4_HEADERS.length).getValues() : []);
    const existingIndex = rows.findIndex(row => row[0] === VL4_MODULE && row[1] === record.id);
    const existing = existingIndex >= 0 ? rows[existingIndex] : null;
    if (existing && Number(existing[2]) >= record.version) {
      if (Number(existing[2]) === record.version && existing[8] !== hash) {
        const same=saveStep_('READ_EXISTING',()=>stableRecordJSON_(reflectionRead_(existing))===stableRecordJSON_(JSON.parse(json)));
        if(!same)throw new Error('VERSION_CONFLICT');
      }
      return { ok: true, saved: true, moduleId: VL4_MODULE, id: record.id,
        acceptedVersion: Number(existing[2]), savedAt: String(existing[3]), duplicate: true };
    }
    const batch = saveStep_('BATCH',()=>Utilities.getUuid());
    const payloadRows = [];
    for (let offset = 0, index = 0; offset < json.length; index++) {
      let end = Math.min(json.length, offset + VL4_CHUNK_SIZE);
      // Never split a Unicode surrogate pair across two spreadsheet cells.
      if (end < json.length && /[\uD800-\uDBFF]/.test(json.charAt(end - 1)) &&
          /[\uDC00-\uDFFF]/.test(json.charAt(end))) end--;
      payloadRows.push([batch, index, json.slice(offset, end)]);
      offset = end;
    }
    // Every chunk has a fixed text prefix, so student text can never become
    // a Sheet formula. The prefix is removed before reconstruction/checksum.
    saveStep_('CHUNKS_GROW',()=>ensureRows_(chunks, chunks.getLastRow() + payloadRows.length));
    const chunkRange = saveStep_('CHUNKS_RANGE',()=>chunks.getRange(chunks.getLastRow() + 1, 1, payloadRows.length, 3));
    saveStep_('CHUNKS_FORMAT',()=>chunkRange.setNumberFormat('@'));
    saveStep_('CHUNKS_WRITE',()=>chunkRange.setValues(payloadRows.map(row => [row[0], row[1], 'json:' + row[2]])));
    saveStep_('CHUNKS_FLUSH',()=>SpreadsheetApp.flush());
    const savedAt = new Date().toISOString();
    const metadata = [[VL4_MODULE, record.id, record.version, savedAt,
      record.profile.email, record.profile.name, record.profile.className, payloadRows.length, hash, batch]];
    const rowIndex = existing ? existingIndex + 2 : records.getLastRow() + 1;
    saveStep_('INDEX_GROW',()=>ensureRows_(records, rowIndex));
    const target = saveStep_('INDEX_RANGE',()=>records.getRange(rowIndex, 1, 1, VL4_HEADERS.length));
    saveStep_('INDEX_FORMAT',()=>target.setNumberFormat('@'));
    // Profile columns also need formula protection; payload remains original.
    metadata[0][4] = "'" + metadata[0][4];
    metadata[0][5] = "'" + metadata[0][5];
    metadata[0][6] = "'" + metadata[0][6];
    saveStep_('INDEX_WRITE',()=>target.setValues(metadata));
    saveStep_('INDEX_FLUSH',()=>SpreadsheetApp.flush());
    return { ok: true, saved: true, moduleId: VL4_MODULE, id: record.id,
      acceptedVersion: record.version, savedAt: savedAt, duplicate: false };
}

function cursorSecret_() {
  const secret = PropertiesService.getScriptProperties().getProperty('CURSOR_SECRET');
  if (!secret) throw new Error('BACKEND_NOT_INITIALIZED');
  return secret;
}

function cursorSignature_(payload) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, cursorSecret_())).replace(/=+$/, '');
}

function makeCursor_(offset, total) {
  const payload = Utilities.base64EncodeWebSafe(JSON.stringify({ moduleId: VL4_MODULE,
    offset: offset, total: total, expires: Date.now() + 10 * 60 * 1000 })).replace(/=+$/, '');
  return payload + '.' + cursorSignature_(payload);
}

function readCursor_(cursor) {
  if (typeof cursor !== 'string' || cursor.length > 1000) throw new Error('CURSOR_INVALID');
  const parts = cursor.split('.');
  if (parts.length !== 2 || !constantEqual_(cursorSignature_(parts[0]), parts[1])) throw new Error('CURSOR_INVALID');
  let parsed;
  try { parsed = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()); }
  catch (_) { throw new Error('CURSOR_INVALID'); }
  if (!parsed || parsed.moduleId !== VL4_MODULE || parsed.expires < Date.now() ||
    !Number.isSafeInteger(parsed.offset) || !Number.isSafeInteger(parsed.total) ||
    parsed.offset < 0 || parsed.total < parsed.offset) throw new Error('CURSOR_EXPIRED_OR_INVALID');
  return parsed;
}

/** Authentication is checked on every page, including signed cursor requests. */
function listRecords(password, cursor, limit) {
  authenticate_(password);
  const pageSize = Math.max(1, Math.min(25, Number.isSafeInteger(limit) ? limit : 25));
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('BACKEND_BUSY');
  try {
    const sheets = sheets_();
    const total = Math.max(0, sheets.records.getLastRow() - 1);
    const page = cursor ? readCursor_(cursor) : { offset: 0, total: total };
    if (page.total > total) throw new Error('SNAPSHOT_UNAVAILABLE');
    const amount = Math.min(pageSize, page.total - page.offset);
    const rows = amount ? sheets.records.getRange(page.offset + 2, 1, amount, VL4_HEADERS.length).getValues() : [];
    const batches = new Set(rows.map(row => row[9]));
    const allChunks = sheets.chunks.getLastRow() > 1 ? sheets.chunks.getRange(2, 1, sheets.chunks.getLastRow() - 1, 3).getValues() : [];
    const payloads = {};
    allChunks.forEach(row => {
      if (batches.has(row[0])) {
        if (!payloads[row[0]]) payloads[row[0]] = [];
        const content = String(row[2]);
        if (!content.startsWith('json:')) throw new Error('STORED_CHUNK_INVALID');
        payloads[row[0]][Number(row[1])] = content.slice(5);
      }
    });
    const assessments=grades_();
    const result = rows.map(row => {
      const parts = payloads[row[9]] || [];
      if (row[0] !== VL4_MODULE || parts.length !== Number(row[7]) ||
          Array.from({ length: Number(row[7]) }, (_, i) => parts[i]).some(part => typeof part !== 'string')) {
        throw new Error('STORED_RECORD_INCOMPLETE');
      }
      const json = parts.join('');
      if (digest_(json) !== row[8]) throw new Error('STORED_RECORD_CHECKSUM_FAILED');
      const record = JSON.parse(json);
      validateRecord_(record);
      if (record.id !== row[1] || record.version !== Number(row[2])) throw new Error('STORED_RECORD_MISMATCH');
      return withAssessment_(record,assessments);
    });
    const nextOffset = page.offset + amount;
    const nextCursor = nextOffset < page.total ? makeCursor_(nextOffset, page.total) : null;
    return { ok: true, records: result, nextCursor: nextCursor,
      complete: nextCursor === null, snapshotCount: page.total };
  } finally { lock.releaseLock(); }
}

/** Optional owner-only maintenance from the script editor after making a backup. */
function pruneOrphanChunks_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('BACKEND_BUSY');
  try {
    const sheets = sheets_();
    const manifests = sheets.records.getLastRow() > 1 ? sheets.records.getRange(2, 10, sheets.records.getLastRow() - 1, 1).getValues() : [];
    const active = new Set(manifests.map(row => row[0]));
    const rows = sheets.chunks.getLastRow() > 1 ? sheets.chunks.getRange(2, 1, sheets.chunks.getLastRow() - 1, 1).getValues() : [];
    let removed = 0;
    for (let i = rows.length - 1; i >= 0; i--) {
      if (!active.has(rows[i][0])) { sheets.chunks.deleteRow(i + 2); removed++; }
    }
    SpreadsheetApp.flush();
    return { ok: true, removed: removed };
  } finally { lock.releaseLock(); }
}

// BEGIN GENERATED COLLECTOR RPC
/** VL1-style single RPC boundary. Both request and response are JSON strings. */
function collectorBridge(raw) {
  try {
    if(typeof raw!=='string'||!raw||raw.length>VL4_MAX_PAYLOAD+100000)throw Error('RPC_REQUEST_INVALID');
    let request;try{request=JSON.parse(raw);}catch(error){throw Error('RPC_REQUEST_INVALID');}
    if(!request||request.moduleId!==VL4_MODULE)throw Error('RPC_MODULE_MISMATCH');
    const p=request.payload||{};if(!p||typeof p!=='object'||Array.isArray(p))throw Error('RPC_REQUEST_INVALID');
    let result;
    switch(request.action){
      case 'health':result={ok:true,moduleId:VL4_MODULE,revision:VL4_COLLECTOR_REVISION,protocol:'json-rpc-v1',writeTest:'NOT_RUN'};break;
      case 'storageHealth':result=collectorStorageHealth_();break;
      case 'save':result=saveRecord(p.record);break;
      case 'list':result=listRecords(p.password,p.cursor||'',p.limit||25);break;
      case 'recoveryLookup':result=lookupReflectionRecovery(p.profile);break;
      case 'recoveryChoose':result=chooseReflectionRecovery(p.token,p.key);break;
      case 'recoverySubmit':result=submitReflectionRecovery(p.token,p.id,p.version,p.text,p.confirmed,p.requestId);break;
      case 'gradesImport':result=importTeacherAssessments(p.password,p.entries);break;
      default:throw Error('RPC_ACTION_UNSUPPORTED');
    }
    return JSON.stringify({ok:true,result:result});
  }catch(error){return JSON.stringify({ok:false,code:saveFailureCode_(error,'RPC')});}
}
// Compare JSON semantics only for duplicate-version checks. Never rewrite the
// original stored JSON/hash. Arrays retain order and every unknown field counts.
function stableRecordJSON_(value){
  if(Array.isArray(value))return '['+value.map(stableRecordJSON_).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stableRecordJSON_(value[key])).join(',')+'}';
  return JSON.stringify(value);
}

// Only allocation metadata and edit permissions; never reads answer/payload cells.
function collectorStorageHealth_(){
  try{
    const sheets=sheets_(),book=sheets.records.getParent();
    const appendEditable=(sheet,width)=>sheet.getRange(Math.min(sheet.getMaxRows(),sheet.getLastRow()+1),1,1,width).canEdit();
    const used=sheets.records.getLastRow();
    const existing=used>1?sheets.records.getRange(2,1,used-1,10).canEdit():null;
    const cells=book.getSheets().reduce((sum,sheet)=>sum+sheet.getMaxRows()*sheet.getMaxColumns(),0);
    return {ok:true,indexAppendEditable:appendEditable(sheets.records,10),indexExistingEditable:existing,payloadAppendEditable:appendEditable(sheets.chunks,3),capacityBand:cells>=10000000?'AT_LEAST_10M_CELLS':cells>=9900000?'NEAR_10M_CELLS':'BELOW_10M_CELLS',writeTest:'NOT_RUN',answerCellsRead:false};
  }catch(error){return {ok:false,code:saveFailureCode_(error,'STORAGE'),writeTest:'NOT_RUN',answerCellsRead:false};}
}

// BEGIN GENERATED SAVE ERRORS
// SAVE_PIPELINE_STAGES_V1
// Shared by both collectors and their generated Google RPC pages.
// Fixed codes only: never include a student answer, ID, email or raw Google error.
function saveFailureCode_(error, stage) {
  const raw = typeof error === 'string' ? error : String(error && typeof error.message === 'string' ? error.message : error || '');
  const known = ["ALLOWED_APP_ORIGINS_INVALID","ALLOWED_APP_ORIGINS_REQUIRED","BACKEND_BUSY","BACKEND_NOT_INITIALIZED","CONTACT_TEACHER","CREDENTIAL_FIELD_FORBIDDEN","CURSOR_EXPIRED_OR_INVALID","CURSOR_INVALID","GRADE_DATA_INVALID","GRADE_IMPORT_INVALID","GRADE_RECORD_ID_INVALID","LONG_SETUP_PASSWORD_REQUIRED","OWNER_SETUP_ONLY","PROFILE_REQUIRED","RECORD_CHANGED","RECORD_PROTECTED","RECORD_TOO_LARGE","RECOVERY_SESSION_EXPIRED","RECOVERY_SESSION_REQUIRED","REFLECTION_REQUEST_INVALID","RPC_ACTION_UNSUPPORTED","RPC_MODULE_MISMATCH","RPC_REQUEST_INVALID","SERVER_FIELDS_FORBIDDEN","SNAPSHOT_UNAVAILABLE","SPREADSHEET_ID_REQUIRED","SPREADSHEET_ID_REQUIRED_OR_INVALID","STORED_CHUNK_INVALID","STORED_RECORD_CHECKSUM_FAILED","STORED_RECORD_INCOMPLETE","STORED_RECORD_MISMATCH","STUDENT_RECORD_REQUIRED","TEACHER_AUTH_FAILED","VERSION_CONFLICT","VL4_SHEET_SCHEMA_MISMATCH","RPC_RESPONSE_INVALID"];
  const words = raw.match(/\b[A-Z][A-Z0-9_]{4,79}\b/g) || [];
  const stages = ['ENTRY','VALIDATE','LOCK','READ_INDEX','READ_EXISTING','DIGEST','OPEN_SHEETS','BATCH','CHUNKS_GROW','CHUNKS_RANGE','CHUNKS_FORMAT','CHUNKS_WRITE','CHUNKS_FLUSH','INDEX_GROW','INDEX_RANGE','INDEX_FORMAT','INDEX_WRITE','INDEX_FLUSH','RPC','STORAGE'];
  for (const word of words) {
    if (known.includes(word)) return word;
    for (const name of stages) if (['AUTH_REQUIRED','PERMISSION','LIMIT','RANGE','ACCESS','SERVICE','ERROR'].some(reason=>word==='SAVE_'+name+'_'+reason)) return word;
  }
  if (!stages.includes(stage)) stage = 'RPC';
  const reason = /authorization is required|permission to call|not authorized|required permissions|需要授權/i.test(raw) ? 'AUTH_REQUIRED' :
    /permission|protected|read.only|not allowed to edit|沒有權限|無權/i.test(raw) ? 'PERMISSION' :
    /quota|\blimit\b|too many|maximum/i.test(raw) ? 'LIMIT' :
    /out of bounds|outside.*range|number of (rows|columns)|invalid (argument|range)|parameters.*signature|範圍/i.test(raw) ? 'RANGE' :
    /openById|not found|does not exist/i.test(raw) ? 'ACCESS' :
    /service error|internal error|temporar|timed? out|try again/i.test(raw) ? 'SERVICE' : 'ERROR';
  return 'SAVE_' + stage + '_' + reason;
}
function saveStep_(stage, action) {
  try { return action(); }
  catch (error) { throw new Error(saveFailureCode_(error, stage)); }
}

// BEGIN GENERATED REFLECTION SERVICE
const VL4_MANUAL_SPECS={"1":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"methodEvaluation":2,"evidenceAnalysis":2,"writtenExpression":2,"knowledgeBacteria":2,"knowledgeResistance":2,"knowledgeLimits":2,"knowledgeRevision":2},"2":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":2},"3":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":8},"4":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":8}};
// Shared by the website and generated Apps Script. No browser or Google service calls.
function normaliseIdentity(value){return typeof value==='string'?value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '):'';}
function matchesProfile(record,profile){return ['name','className','email'].some(key=>normaliseIdentity(profile?.[key])&&normaliseIdentity(profile[key])===normaliseIdentity(record.profile?.[key]));}
function profileMatchCount(record,profile){return ['name','className','email'].filter(key=>normaliseIdentity(profile?.[key])&&normaliseIdentity(profile[key])===normaliseIdentity(record.profile?.[key])).length;}
function recoveryProfileKey(profile){return JSON.stringify(['name','className','email'].map(key=>normaliseIdentity(profile?.[key])));}
function selectReflectionRecord(records){
 const rows=records.filter(r=>r.moduleId==='VL_BIO_ANTIBIOTICS'&&r.demo===false&&r.submittedAt).slice().sort((a,b)=>Date.parse(b.submittedAt)-Date.parse(a.submittedAt)||a.id.localeCompare(b.id));
 if(!rows.length)return null;
 const complete=rows.every(r=>['graded','ungraded'].includes(r.teacherAssessment?.state));
 const graded=rows.filter(r=>r.teacherAssessment?.state==='graded'&&typeof r.teacherAssessment.total==='number'&&Number.isFinite(r.teacherAssessment.total));
 graded.sort((a,b)=>b.teacherAssessment.total-a.teacherAssessment.total||Date.parse(b.submittedAt)-Date.parse(a.submittedAt)||a.id.localeCompare(b.id));
 const record=graded[0]||rows[0];
 return {record,latestId:rows[0].id,latestSubmittedAt:rows[0].submittedAt,isLatest:record.id===rows[0].id,scoreComplete:complete,reason:!complete?'provisional':graded.length?'highest':'latestUnmarked'};
}

// Authoritative recovery operations. Included in both generated collectors.
function reflectionLock_(action){const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('BACKEND_BUSY');try{return action();}finally{lock.releaseLock();}}
function reflectionRows_(){const s=sheets_();return s.records.getLastRow()>1?s.records.getRange(2,1,s.records.getLastRow()-1,10).getValues():[];}
function reflectionRead_(row,preloadedChunks){
 const s=sheets_(),parts=[],all=Array.isArray(preloadedChunks)?preloadedChunks:s.chunks.getLastRow()>1?s.chunks.getRange(2,1,s.chunks.getLastRow()-1,3).getValues():[];
 for(const c of all)if(c[0]===row[9]){const n=Number(c[1]);if(!Number.isSafeInteger(n)||n<0||parts[n]!==undefined||typeof c[2]!=='string'||!c[2].startsWith('json:'))throw Error('STORED_CHUNK_INVALID');parts[n]=c[2].slice(5);}
 if(parts.length!==Number(row[7])||Array.from({length:Number(row[7])},(_,i)=>parts[i]).some(p=>typeof p!=='string'))throw Error('STORED_RECORD_INCOMPLETE');
 const raw=parts.join('');if(digest_(raw)!==row[8])throw Error('STORED_RECORD_CHECKSUM_FAILED');const record=JSON.parse(raw);validateRecord_(record);if(record.id!==row[1]||record.version!==Number(row[2]))throw Error('STORED_RECORD_MISMATCH');return record;
}
function gradeSheet_(create){const ss=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));return create?ensureSheet_(ss,'VL4_Grades',['ID','AssessmentJSON','UpdatedAt']):ss.getSheetByName('VL4_Grades');}
function grades_(){const s=gradeSheet_(false),result=Object.create(null);if(s&&s.getLastRow()>1)for(const row of s.getRange(2,1,s.getLastRow()-1,3).getValues()){if(typeof row[1]!=='string'||!row[1].startsWith('json:'))throw Error('GRADE_DATA_INVALID');const value=JSON.parse(row[1].slice(5));result[row[0]]=value;}return result;}
function withAssessment_(record,grades){const value=JSON.parse(JSON.stringify(record));delete value.teacherAssessment;if(grades[record.id])value.teacherAssessment=grades[record.id];return value;}
function cleanSearch_(profile){if(!profile||['name','className','email'].some(k=>typeof profile[k]!=='string'||profile[k].length>254)||!Object.values(profile).some(normaliseIdentity))throw Error('PROFILE_REQUIRED');return {name:profile.name,className:profile.className,email:profile.email};}
function reflectionCandidates_(profile){
 const rows=reflectionRows_().filter(row=>row[0]===VL4_MODULE&&matchesProfile({profile:{name:String(row[5]).replace(/^'/,''),className:String(row[6]).replace(/^'/,''),email:String(row[4]).replace(/^'/,'')}},profile));
 if(!rows.length)return [];
 const s=sheets_(),chunks=s.chunks.getLastRow()>1?s.chunks.getRange(2,1,s.chunks.getLastRow()-1,3).getValues():[];
 return rows.map(row=>reflectionRead_(row,chunks)).filter(record=>record.submittedAt&&matchesProfile(record,profile));
}
function reflectionCache_(){return CacheService.getScriptCache();}
function privateKey_(kind,value){return 'VL4_'+kind+'_'+digest_(value);}
function reflectionToken_(){return (Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');}
function reflectionSession_(token){
 if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token))throw Error('RECOVERY_SESSION_REQUIRED');
 const raw=reflectionCache_().get(privateKey_('PROFILE_SESSION',token));if(!raw)throw Error('RECOVERY_SESSION_EXPIRED');const session=JSON.parse(raw);if(session.expires<Date.now())throw Error('RECOVERY_SESSION_EXPIRED');return session;
}
function saveReflectionSession_(token,session){reflectionCache_().put(privateKey_('PROFILE_SESSION',token),JSON.stringify(session),Math.max(1,Math.ceil((session.expires-Date.now())/1000)));}
function recoveryGroups_(records){
 const groups=new Map();for(const record of records){const key=digest_(recoveryProfileKey(record.profile));if(!groups.has(key))groups.set(key,{key:key,profile:record.profile,records:[]});groups.get(key).records.push(record);}return [...groups.values()];
}
function chooseReflectionRecord_(token,session,key,records){
 if(!session.groups.includes(key))throw Error('REFLECTION_REQUEST_INVALID');
 const g=grades_(),eligible=records.filter(record=>digest_(recoveryProfileKey(record.profile))===key).map(record=>withAssessment_(record,g)),selection=selectReflectionRecord(eligible);if(!selection)throw Error('CONTACT_TEACHER');
 session.selectedId=selection.record.id;session.selectedProfile=recoveryProfileKey(selection.record.profile);saveReflectionSession_(token,session);
 return {ok:true,token:token,selection:selection,identityMethod:'profile-match-no-verification'};
}
/** Owner-requested profile matching: no email code, login verification or mail permission. */
function lookupReflectionRecovery(profile){
 profile=cleanSearch_(profile);
 return reflectionLock_(()=>{
  const records=reflectionCandidates_(profile),allGroups=recoveryGroups_(records);if(!allGroups.length)throw Error('CONTACT_TEACHER');
  const strength=group=>Math.max(...group.records.map(record=>profileMatchCount(record,profile))),best=Math.max(...allGroups.map(strength)),groups=allGroups.filter(group=>strength(group)===best);
  const token=reflectionToken_(),session={profile:profile,groups:groups.map(group=>group.key),expires:Date.now()+900000};
  if(groups.length===1)return chooseReflectionRecord_(token,session,groups[0].key,records);
  saveReflectionSession_(token,session);
  return {ok:true,token:token,choices:groups.map(group=>{
   const email=String(group.profile.email),at=email.indexOf('@'),masked=at>0?email.slice(0,1)+'***'+email.slice(at):'***';
   return {key:group.key,name:group.profile.name,className:group.profile.className,email:masked};
  }),identityMethod:'profile-match-no-verification'};
 });
}
function chooseReflectionRecovery(token,key){return reflectionLock_(()=>{const session=reflectionSession_(token);return chooseReflectionRecord_(token,session,key,reflectionCandidates_(session.profile));});}
function submitReflectionRecovery(token,id,expectedVersion,text,confirmed,requestId){
 return reflectionLock_(()=>{
  const session=reflectionSession_(token);
  if(id!==session.selectedId||confirmed!==true||typeof text!=='string'||!text.trim()||text.length>2000||typeof requestId!=='string'||! /^[a-f0-9]{32}$/.test(requestId))throw Error('REFLECTION_REQUEST_INVALID');
  const row=reflectionRows_().find(r=>r[0]===VL4_MODULE&&r[1]===id);if(!row)throw Error('CONTACT_TEACHER');const record=reflectionRead_(row);
  if(recoveryProfileKey(record.profile)!==session.selectedProfile||!matchesProfile(record,session.profile)||!record.submittedAt)throw Error('RECOVERY_SESSION_REQUIRED');
  if(record.reflectionSubmittedAt)return {ok:true,alreadyCompleted:true,record:withAssessment_(record,grades_())};
  if(record.version!==expectedVersion)throw Error('RECORD_CHANGED');
  const at=new Date().toISOString(),previous=record.answers?.reflection||'';
  record.answers=record.answers||{};record.answers.reflection=text;record.reflectionSubmittedAt=at;record.savedAt=at;record.version++;record.finalSaveVersion=record.version;
  record.reflectionSupplement={submittedAt:at,originalSubmittedAt:record.submittedAt,previousReflection:previous,requestId:requestId,identityMethod:'profile-match-no-verification'};
  record.events=record.events||[];record.events.push({type:'reflection_supplemented',at:at,phase:4,details:{recordId:id}});
  writeRecordLocked_(record);return {ok:true,alreadyCompleted:false,record:withAssessment_(record,grades_())};
 });
}
/** Only authenticated teachers may add scores; never inferred from student identity or text. */
function importTeacherAssessments(password,entries){
 authenticate_(password);if(!Array.isArray(entries)||!entries.length||entries.length>1000)throw Error('GRADE_IMPORT_INVALID');
 return reflectionLock_(()=>{
  const rows=reflectionRows_(),known=new Map(rows.map(r=>[r[1],r])),seen=new Set(),validated=[];
  for(const entry of entries){
   if(!entry||!known.has(entry.id)||seen.has(entry.id))throw Error('GRADE_RECORD_ID_INVALID');seen.add(entry.id);
   const record=reflectionRead_(known.get(entry.id)),version=record.analysisVersion===2?record.rubricVersion||2:1,max=version===1?32:version===2?23:29;
   if(entry.rubricVersion!==version||!['graded','ungraded'].includes(entry.state)||(entry.state==='graded'?(typeof entry.total!=='number'||!Number.isFinite(entry.total)||entry.total<0||entry.total>max):entry.total!==null)||!entry.manual||Array.isArray(entry.manual)||typeof entry.manual!=='object')throw Error('GRADE_IMPORT_INVALID');
   const specs=VL4_MANUAL_SPECS[version];for(const key of Object.keys(entry.manual)){const n=entry.manual[key];if(!Object.prototype.hasOwnProperty.call(specs,key)||(n!==null&&(typeof n!=='number'||!Number.isFinite(n)||n<0||n>specs[key]||!Number.isInteger(n*(version>=3?1:2)))))throw Error('GRADE_IMPORT_INVALID');}
   validated.push({id:entry.id,state:entry.state,total:entry.total,manual:entry.manual,rubricVersion:version,max:max,source:'teacher-xlsx',syncedAt:new Date().toISOString()});
  }
  // Validate the complete batch before writing; preserve existing grades not in this import.
  const all=grades_();for(const entry of validated){
   // An older/unmarked workbook must not clear marks already held in the collector.
   // Explicit numeric marks may update them; blank cells only mean no new mark.
   const previous=all[entry.id],manual={...(previous?.manual||{})};
   for(const key of Object.keys(entry.manual))if(entry.manual[key]!==null||manual[key]===undefined)manual[key]=entry.manual[key];
   const preserveTotal=entry.state==='ungraded'&&previous?.state==='graded';
   all[entry.id]={...previous,...entry,manual:manual,state:preserveTotal?'graded':entry.state,total:preserveTotal?previous.total:entry.total};
  }
  const s=gradeSheet_(true),values=Object.keys(all).map(id=>[id,'json:'+JSON.stringify(all[id]),all[id].syncedAt]);ensureRows_(s,values.length+1);if(values.length)s.getRange(2,1,values.length,3).setNumberFormat('@').setValues(values);SpreadsheetApp.flush();return {ok:true,imported:validated.length};
 });
}
