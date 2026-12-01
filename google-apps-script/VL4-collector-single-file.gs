/** VL4 Antibiotic collector: paste this entire file into Code.gs. */
const VL4_MODULE = 'VL_BIO_ANTIBIOTICS';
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
    return ContentService.createTextOutput(JSON.stringify({ok: true, service: 'VL4', moduleId: VL4_MODULE}))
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
      const target = window.top, active = new Set();
      function reply(requestId, ok, result, code) {
        target.postMessage({type:'VL4_RESPONSE', moduleId, channel, requestId,
          ok, ...(ok ? {result} : {code:code || 'CLOUD_REQUEST_FAILED'})}, parentOrigin);
      }
      window.addEventListener('message', event => {
        const m = event.data;
        if (event.source !== target || event.origin !== parentOrigin || !m ||
            m.type !== 'VL4_REQUEST' || m.moduleId !== moduleId || m.channel !== channel ||
            !/^[A-Za-z0-9_-]{24,80}$/.test(m.requestId || '') || active.has(m.requestId) ||
            !['save','list','recoveryStart','recoveryVerify','recoverySubmit','gradesImport'].includes(m.action)) return;
        active.add(m.requestId);
        const done = result => {active.delete(m.requestId); reply(m.requestId, true, result);};
        const failed = error => {
          active.delete(m.requestId);
          const match = String(error && error.message || '').match(/\\b[A-Z][A-Z0-9_]{4,}\\b/);
          reply(m.requestId, false, null, match ? match[0] : 'CLOUD_REQUEST_FAILED');
        };
        const runner = google.script.run.withSuccessHandler(done).withFailureHandler(failed);
        const payload = m.payload || {};
        if (m.action === 'save') runner.saveRecord(payload.record);
        else if(m.action==='list') runner.listRecords(payload.password, payload.cursor || '', payload.limit || 25);
        else if(m.action==='recoveryStart')runner.startReflectionRecovery(payload.profile,payload.registeredEmail);
        else if(m.action==='recoveryVerify')runner.verifyReflectionRecovery(payload.challengeId,payload.code);
        else if(m.action==='recoverySubmit')runner.submitReflectionRecovery(payload.token,payload.id,payload.version,payload.text,payload.confirmed,payload.requestId);
        else if(m.action==='gradesImport')runner.importTeacherAssessments(payload.password,payload.entries);
      });
      target.postMessage({type:'VL4_READY', moduleId, channel, requestId:handshakeId, capabilities:['reflection-v1','grades-v1']}, parentOrigin);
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
  validateRecord_(record);
  if(record.teacherAssessment || record.reflectionSupplement)throw Error('SERVER_FIELDS_FORBIDDEN');
  return reflectionLock_(()=>{
    const row=reflectionRows_().find(r=>r[0]===VL4_MODULE&&r[1]===record.id);
    if(row){const stored=reflectionRead_(row);if(stored.reflectionSupplement){
      if(record.version>stored.version)throw Error('RECORD_PROTECTED');
      return {ok:true,saved:true,moduleId:VL4_MODULE,id:stored.id,acceptedVersion:stored.version,duplicate:true};
    }}
    return writeRecordLocked_(record);
  });
}

function writeRecordLocked_(record) {
  const json = validateRecord_(record);
  const hash = digest_(json);
    const sheets = sheets_();
    const records = sheets.records, chunks = sheets.chunks;
    const rows = records.getLastRow() > 1 ? records.getRange(2, 1, records.getLastRow() - 1, VL4_HEADERS.length).getValues() : [];
    const existingIndex = rows.findIndex(row => row[0] === VL4_MODULE && row[1] === record.id);
    const existing = existingIndex >= 0 ? rows[existingIndex] : null;
    if (existing && Number(existing[2]) >= record.version) {
      if (Number(existing[2]) === record.version && existing[8] !== hash) throw new Error('VERSION_CONFLICT');
      return { ok: true, saved: true, moduleId: VL4_MODULE, id: record.id,
        acceptedVersion: Number(existing[2]), savedAt: String(existing[3]), duplicate: true };
    }
    const batch = Utilities.getUuid();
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
    ensureRows_(chunks, chunks.getLastRow() + payloadRows.length);
    const chunkRange = chunks.getRange(chunks.getLastRow() + 1, 1, payloadRows.length, 3);
    chunkRange.setNumberFormat('@');
    chunkRange.setValues(payloadRows.map(row => [row[0], row[1], 'json:' + row[2]]));
    SpreadsheetApp.flush();
    const savedAt = new Date().toISOString();
    const metadata = [[VL4_MODULE, record.id, record.version, savedAt,
      record.profile.email, record.profile.name, record.profile.className, payloadRows.length, hash, batch]];
    const rowIndex = existing ? existingIndex + 2 : records.getLastRow() + 1;
    ensureRows_(records, rowIndex);
    const target = records.getRange(rowIndex, 1, 1, VL4_HEADERS.length);
    target.setNumberFormat('@');
    // Profile columns also need formula protection; payload remains original.
    metadata[0][4] = "'" + metadata[0][4];
    metadata[0][5] = "'" + metadata[0][5];
    metadata[0][6] = "'" + metadata[0][6];
    target.setValues(metadata);
    SpreadsheetApp.flush();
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

// BEGIN GENERATED REFLECTION SERVICE
const VL4_MANUAL_SPECS={"1":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"methodEvaluation":2,"evidenceAnalysis":2,"writtenExpression":2,"knowledgeBacteria":2,"knowledgeResistance":2,"knowledgeLimits":2,"knowledgeRevision":2},"2":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":2},"3":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":8},"4":{"observation":2,"hypothesis":1,"repeat":1,"control":1,"designQuality":2,"reflection":8}};
// Shared by the website and generated Apps Script. No browser or Google service calls.
function normaliseIdentity(value){return typeof value==='string'?value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '):'';}
function matchesProfile(record,profile){return ['name','className','email'].some(key=>normaliseIdentity(profile?.[key])&&normaliseIdentity(profile[key])===normaliseIdentity(record.profile?.[key]));}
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
function reflectionRead_(row){
 const s=sheets_(),parts=[],all=s.chunks.getLastRow()>1?s.chunks.getRange(2,1,s.chunks.getLastRow()-1,3).getValues():[];
 for(const c of all)if(c[0]===row[9]){const n=Number(c[1]);if(!Number.isSafeInteger(n)||n<0||parts[n]!==undefined||typeof c[2]!=='string'||!c[2].startsWith('json:'))throw Error('STORED_CHUNK_INVALID');parts[n]=c[2].slice(5);}
 if(parts.length!==Number(row[7])||Array.from({length:Number(row[7])},(_,i)=>parts[i]).some(p=>typeof p!=='string'))throw Error('STORED_RECORD_INCOMPLETE');
 const raw=parts.join('');if(digest_(raw)!==row[8])throw Error('STORED_RECORD_CHECKSUM_FAILED');const record=JSON.parse(raw);validateRecord_(record);if(record.id!==row[1]||record.version!==Number(row[2]))throw Error('STORED_RECORD_MISMATCH');return record;
}
function gradeSheet_(create){const ss=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));return create?ensureSheet_(ss,'VL4_Grades',['ID','AssessmentJSON','UpdatedAt']):ss.getSheetByName('VL4_Grades');}
function grades_(){const s=gradeSheet_(false),result=Object.create(null);if(s&&s.getLastRow()>1)for(const row of s.getRange(2,1,s.getLastRow()-1,3).getValues()){if(typeof row[1]!=='string'||!row[1].startsWith('json:'))throw Error('GRADE_DATA_INVALID');const value=JSON.parse(row[1].slice(5));result[row[0]]=value;}return result;}
function withAssessment_(record,grades){const value=JSON.parse(JSON.stringify(record));delete value.teacherAssessment;if(grades[record.id])value.teacherAssessment=grades[record.id];return value;}
function cleanSearch_(profile){if(!profile||['name','className','email'].some(k=>typeof profile[k]!=='string'||profile[k].length>254)||!Object.values(profile).some(normaliseIdentity))throw Error('PROFILE_REQUIRED');return {name:profile.name,className:profile.className,email:profile.email};}
function reflectionCandidates_(profile,email){return reflectionRows_().filter(r=>r[0]===VL4_MODULE&&normaliseIdentity(String(r[4]).replace(/^'/,''))===email).map(reflectionRead_).filter(r=>r.submittedAt&&matchesProfile(r,profile)&&normaliseIdentity(r.profile.email)===email);}
function reflectionCache_(){return CacheService.getScriptCache();}
function privateKey_(kind,value){return 'VL4_'+kind+'_'+digest_(value);}
function reflectionToken_(){return (Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');}
function authorizeReflectionRecovery_(){
 if(Session.getActiveUser().getEmail().trim().toLowerCase()!==VL4_TEACHER_EMAIL)throw Error('OWNER_SETUP_ONLY');
 gradeSheet_(true);const quota=MailApp.getRemainingDailyQuota();return {ok:true,remainingEmailQuota:quota};
}
/** Returns no record, score, destination address or candidate count before verification. */
function startReflectionRecovery(profile,registeredEmail){
 profile=cleanSearch_(profile);const email=normaliseIdentity(registeredEmail);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw Error('REGISTERED_EMAIL_REQUIRED');
 return reflectionLock_(()=>{
  const cache=reflectionCache_(),rateKey=privateKey_('RATE',email),rate=JSON.parse(cache.get(rateKey)||'null'),now=Date.now();
  if(rate&&(now-rate.last<60000||rate.count>=5))throw Error('VERIFICATION_RATE_LIMIT');
  // Global cap limits abuse through arbitrary mailbox guesses; no student list is ever public.
  const global=Number(cache.get('VL4_OTP_GLOBAL')||0);if(global>=100)throw Error('VERIFICATION_RATE_LIMIT');cache.put('VL4_OTP_GLOBAL',String(global+1),3600);
  cache.put(rateKey,JSON.stringify({last:now,count:(rate?.count||0)+1}),3600);
  const challenge=reflectionToken_(),found=reflectionCandidates_(profile,email),code=String(parseInt(digest_(reflectionToken_()).slice(0,12),16)%1000000).padStart(6,'0');
  cache.put(privateKey_('OTP',challenge),JSON.stringify({email:email,profile:profile,eligible:found.length>0,hash:digest_(challenge+'\u0000'+code),tries:0,expires:now+600000}),600);
  if(found.length){if(MailApp.getRemainingDailyQuota()<1)throw Error('VERIFICATION_EMAIL_UNAVAILABLE');MailApp.sendEmail({to:found[0].profile.email.trim(),subject:'VL4 補交反思驗證碼 / Reflection verification code',body:'VL4 補交反思 / Reflection recovery\n\n'+code+'\n\n驗證碼於 10 分鐘後失效。請勿向他人提供。\nThis code expires in 10 minutes. Do not share it.'});}
  return {ok:true,challengeId:challenge,expiresIn:600};
 });
}
function reflectionSession_(token){if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token))throw Error('VERIFICATION_REQUIRED');const raw=reflectionCache_().get(privateKey_('SESSION',token));if(!raw)throw Error('VERIFICATION_EXPIRED');const session=JSON.parse(raw);if(session.expires<Date.now())throw Error('VERIFICATION_EXPIRED');return session;}
function reflectionSelection_(session){const g=grades_(),rows=reflectionCandidates_(session.profile,session.email).map(r=>withAssessment_(r,g)),selection=selectReflectionRecord(rows);if(!selection)throw Error('CONTACT_TEACHER');return selection;}
function verifyReflectionRecovery(challenge,code){
 return reflectionLock_(()=>{
  if(typeof challenge!=='string'||! /^[a-f0-9]{64}$/.test(challenge)||typeof code!=='string'||! /^\d{6}$/.test(code))throw Error('VERIFICATION_FAILED');
  const cache=reflectionCache_(),key=privateKey_('OTP',challenge),raw=cache.get(key);if(!raw)throw Error('VERIFICATION_EXPIRED');const data=JSON.parse(raw);
  if(data.expires<Date.now()||data.tries>=5)throw Error('VERIFICATION_EXPIRED');data.tries++;cache.put(key,JSON.stringify(data),Math.max(1,Math.ceil((data.expires-Date.now())/1000)));
  if(!data.eligible||!constantEqual_(data.hash,digest_(challenge+'\u0000'+code)))throw Error('VERIFICATION_FAILED');
  const selection=reflectionSelection_(data),token=reflectionToken_(),session={email:data.email,profile:data.profile,selectedId:selection.record.id,expires:Date.now()+900000};
  cache.put(privateKey_('SESSION',token),JSON.stringify(session),900);cache.remove(key);
  return {ok:true,token:token,selection:selection};
 });
}
function submitReflectionRecovery(token,id,expectedVersion,text,confirmed,requestId){
 return reflectionLock_(()=>{
  const session=reflectionSession_(token);
  if(id!==session.selectedId||confirmed!==true||typeof text!=='string'||!text.trim()||text.length>2000||typeof requestId!=='string'||! /^[a-f0-9]{32}$/.test(requestId))throw Error('REFLECTION_REQUEST_INVALID');
  const row=reflectionRows_().find(r=>r[0]===VL4_MODULE&&r[1]===id);if(!row)throw Error('CONTACT_TEACHER');const record=reflectionRead_(row);
  if(normaliseIdentity(record.profile.email)!==session.email||!matchesProfile(record,session.profile)||!record.submittedAt)throw Error('VERIFICATION_REQUIRED');
  if(record.reflectionSubmittedAt)return {ok:true,alreadyCompleted:true,record:withAssessment_(record,grades_())};
  if(record.version!==expectedVersion)throw Error('RECORD_CHANGED');
  const at=new Date().toISOString(),previous=record.answers?.reflection||'';
  record.answers=record.answers||{};record.answers.reflection=text;record.reflectionSubmittedAt=at;record.savedAt=at;record.version++;record.finalSaveVersion=record.version;
  record.reflectionSupplement={submittedAt:at,originalSubmittedAt:record.submittedAt,previousReflection:previous,requestId:requestId};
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
