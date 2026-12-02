import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {backendMock} from './fixtures/apps-script.mjs';
const source=await readFile(new URL('../google-apps-script/VL4_Check.gs',import.meta.url),'utf8');
function fixture(){
 const b=backendMock(),logs=[];
 b.sheets.get('VL4_Records').rows.push(['private student row: never read']);
 b.sheets.get('VL4_PayloadChunks').rows.push(['private answer payload: never read']);
 for(const sheet of b.sheets.values()){
  const getRange=sheet.getRange.bind(sheet);
  sheet.getRange=(row,col,height,width)=>{assert.equal(row,1,'Only headers may be read');assert.equal(height,1);const range=getRange(row,col,height,width);range.setValues=range.setNumberFormat=()=>{throw Error('Diagnostic must never write');};return range;};
  for(const method of ['insertRowsAfter','deleteRow','setFrozenRows'])sheet[method]=()=>{throw Error('Diagnostic must never mutate sheets');};
 }
 const getProps=b.context.PropertiesService.getScriptProperties;
 b.context.PropertiesService.getScriptProperties=()=>{const props=getProps();for(const method of ['setProperties','setProperty','deleteProperty'])props[method]=()=>{throw Error('Diagnostic must never mutate properties');};return props;};
 b.context.Logger={log:line=>logs.push(line)};
 vm.runInContext(source,b.context);
 return {...b,logs};
}
const snapshot=b=>JSON.stringify({props:[...b.props],sheets:[...b.sheets].map(([name,s])=>[name,s.rows])});
function run(b){const before=snapshot(b),report=b.context.checkVL4Cloud();assert.equal(snapshot(b),before);assert.equal(report.writeTest,'NOT_RUN');assert.equal(report.liveDeploymentTest,'NOT_RUN');assert.equal(b.logs.length,1);assert.match(b.logs[0],/^VL4_CHECK_RESULT /);for(const secret of ['isolated-test-sheet','a-test-only-long-password-123','private student row','private answer payload',b.props.get('TEACHER_PASSWORD_SALT'),b.props.get('TEACHER_PASSWORD_HASH')].filter(Boolean))assert.equal(b.logs[0].includes(secret),false);return report;}
test('read-only collector check reads headers, never student rows or write APIs, and does not claim a save',()=>{const b=fixture();b.props.set('ALLOWED_APP_ORIGINS','https://tzechingchan0605-cloud.github.io');const r=run(b);assert.equal(r.summary,'READ_CHECKS_PASSED_ONLY');assert.equal(r.spreadsheetRead,'PASS');assert.equal(r.recordsHeader,'PASS');assert.equal(r.chunksHeader,'PASS');});
test('read-only check identifies missing properties without initializing or resetting credentials',()=>{const b=fixture();for(const key of ['SPREADSHEET_ID','TEACHER_PASSWORD_HASH','CURSOR_SECRET'])b.props.delete(key);const r=run(b);assert.equal(r.summary,'NEEDS_REVIEW');assert(r.issues.includes('SPREADSHEET_ID_MISSING'));assert(r.issues.includes('TEACHER_READ_SETUP_INCOMPLETE'));assert(r.issues.includes('CLASS_READ_CURSOR_NOT_CONFIGURED'));assert.equal(r.spreadsheetRead,'NOT_CHECKED');});
test('full spreadsheet URL is reported and its target checked without normalizing the original property',()=>{const b=fixture(),url='https://docs.google.com/spreadsheets/d/private-fixture-id/edit';b.props.set('SPREADSHEET_ID',url);const open=b.context.SpreadsheetApp.openById;b.context.SpreadsheetApp.openById=id=>{assert.equal(id,'private-fixture-id');return open(id);};const r=run(b);assert.equal(r.spreadsheetSetting,'FULL_URL_FOUND');assert(r.issues.includes('SPREADSHEET_PROPERTY_CONTAINS_URL'));assert.equal(b.props.get('SPREADSHEET_ID'),url);assert.equal(b.logs[0].includes('private-fixture-id'),false);});
test('missing or changed headers are reported without creating or repairing research sheets',()=>{const b=fixture();b.sheets.delete('VL4_PayloadChunks');b.sheets.get('VL4_Records').rows[0][0]='different header';const r=run(b);assert.equal(r.recordsHeader,'MISMATCH');assert.equal(r.chunksHeader,'MISSING');});
for(const [message,expected] of [
 ['You do not have permission to call SpreadsheetApp.openById. Required permissions: private-id','GOOGLE_AUTHORIZATION_REQUIRED'],
 ['You do not have permission to access private-id','SPREADSHEET_ACCESS_DENIED'],
 ['Service invoked too many times: private-id','GOOGLE_SERVICE_LIMIT'],
 ['Unexpected error while getting method openById for private-id','SPREADSHEET_ID_OR_ACCESS_ERROR'],
 ['An unclassified error involving private-id','GOOGLE_READ_ERROR']
])test(`collector read check classifies ${expected} without exposing private Google error text`,()=>{const b=fixture();b.context.SpreadsheetApp.openById=()=>{throw Error(message);};const r=run(b);assert.equal(r.spreadsheetRead,expected);assert.equal(b.logs[0].includes('private-id'),false);});
test('public copy page pins the exact diagnostic source and cannot silently provide altered code',async()=>{const html=await readFile(new URL('../cloud-check.html',import.meta.url),'utf8');const sha=createHash('sha256').update(source).digest('hex');assert(html.includes(`data-code-sha256="${sha}"`));assert(html.includes('CHECKSUM_FAILED'));assert(!html.includes('app.bundle'));});
