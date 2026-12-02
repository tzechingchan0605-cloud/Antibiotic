import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {randomUUID,createHash,createHmac} from 'node:crypto';
const source=await readFile(new URL('../../google-apps-script/Code.gs',import.meta.url),'utf8');
export function backendMock(backendSource = source) {
  class Sheet {
    rows = [];
    maxRows = 1000;
    maxColumns = 26;
    writable = true;
    getMaxColumns(){return this.maxColumns;}
    getParent(){return {getSheets:()=>[...sheets.values()]};}
    getLastRow() { return this.rows.length; }
    getMaxRows() { return this.maxRows; }
    insertRowsAfter(_, amount) { this.maxRows += amount; }
    setFrozenRows() {}
    deleteRow(index) { this.rows.splice(index - 1, 1); }
    getRange(row, column, height, width) {
      return { canEdit:()=>this.writable, setNumberFormat() { return this; },
        getValues: () => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => this.rows[row - 1 + y]?.[column - 1 + x] ?? '')),
        setValues: values => values.forEach((items, y) => {
          this.rows[row - 1 + y] ||= [];
          items.forEach((value, x) => { this.rows[row - 1 + y][column - 1 + x] = value; });
        }) };
    }
  }
  const sheets = new Map();
  const props = new Map([['SPREADSHEET_ID', 'isolated-test-sheet'], ['SETUP_TEACHER_PASSWORD', 'a-test-only-long-password-123'],
    ['ALLOWED_APP_ORIGINS', 'https://vl4.example.edu']]);
  let flushes = 0;const emails=[],cache=new Map();let clockOffset=0;
  const TimeDate=class extends Date{static now(){return Date.now()+clockOffset;}};
  const context = vm.createContext({Date:TimeDate,
    CacheService:{getScriptCache:()=>({get:key=>{const v=cache.get(key);return v&&v.expires>Date.now()+clockOffset?v.value:null;},put:(key,value,ttl)=>cache.set(key,{value,expires:Date.now()+clockOffset+ttl*1000}),remove:key=>cache.delete(key)})},
    MailApp:{getRemainingDailyQuota:()=>100,sendEmail:mail=>emails.push(mail)},
    Session:{getActiveUser:()=>({getEmail:()=> 'tzechingchan0605@gmail.com'})},
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => props.get(key) || null,
      setProperties: values => Object.entries(values).forEach(([k, v]) => props.set(k, v)),
      setProperty: (k, v) => props.set(k, v), deleteProperty: key => props.delete(key) }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => sheets.get(name), insertSheet: name => {
      const sheet = new Sheet(); sheets.set(name, sheet); return sheet;
    } }), flush: () => { flushes++; } },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: randomUUID, DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (_, text) => Array.from(createHash('sha256').update(text).digest()),
      computeHmacSha256Signature: (text, secret) => Array.from(createHmac('sha256', secret).update(text).digest()),
      base64EncodeWebSafe: value => Buffer.from(typeof value === 'string' ? value : value).toString('base64url'),
      base64DecodeWebSafe: value => Array.from(Buffer.from(value, 'base64url')),
      newBlob: value => ({ getDataAsString: () => Buffer.from(value).toString('utf8') }) }
  });
  vm.runInContext(backendSource, context);
  context.initializeVL4_();
  return { context, sheets, props, emails,cache, advance:ms=>clockOffset+=ms, get flushes() { return flushes; } };
}
