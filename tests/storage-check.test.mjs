import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source=await readFile(new URL('../google-apps-script/VL4_StorageCheck.gs',import.meta.url),'utf8');
function fixture(options={}){
 const records=[['Module','ID','Version','SavedAt','Email','Name','Class','Chunks','SHA256','Batch'],['VL_BIO_ANTIBIOTICS','keep-id',8,'original-time','PRIVATE_STUDENT','原答','X1',1,'old-hash','old-batch']],chunks=[['Batch','Index','Payload'],['old-batch',0,'json:{"original":"不可改寫"}']];
 if(options.badHeader)records[0][0]='OTHER_SCHEMA';
 const stats={opened:0,originalWrites:0,studentReads:0,created:0,flushes:0,propertyReads:[],logs:[]},id='PRIVATE_SPREADSHEET_IDENTIFIER_1234567890';
 class Sheet{
  constructor(name,rows=[],original=false){this.name=name;this.rows=rows;this.original=original;}
  getLastRow(){return this.rows.length;}getMaxRows(){return 1000;}getMaxColumns(){return 26;}
  getRange(row,column,height,width){const self=this;return {
   canEdit:()=>true,isPartOfMerge:()=>Boolean(self.original&&options.merged),
   getDataValidations:()=>[Array.from({length:width},()=>self.original&&options.validation?{getAllowInvalid:()=>false,getCriteriaValues:()=>{throw Error('Never read private validation contents');}}:null)],
   getValues:()=>{if(self.original&&row!==1){stats.studentReads++;throw Error('Student answer reads forbidden');}if(!self.original&&options.badReadBack)return [['',0,'']];return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>self.rows[row-1+y]?.[column-1+x]??''));},
   setNumberFormat(){if(self.original){stats.originalWrites++;throw Error('Original formatting forbidden');}return this;},
   setValues(values){if(self.original){stats.originalWrites++;throw Error('Original writes forbidden');}if(options.writeError)throw Error(options.writeError);values.forEach((items,y)=>{self.rows[row-1+y]||=[];items.forEach((value,x)=>self.rows[row-1+y][column-1+x]=value);});return this;}
  };}
 }
 const sheets=new Map([['VL4_Records',new Sheet('VL4_Records',records,true)],['VL4_PayloadChunks',new Sheet('VL4_PayloadChunks',chunks,true)]]),original=JSON.stringify([...sheets].map(([n,s])=>[n,s.rows]));
 const book={getSheetByName:n=>sheets.get(n),getSheets:()=>[...sheets.values()],insertSheet:n=>{if(options.createError)throw Error(options.createError);assert(!sheets.has(n),'Cannot reuse an existing sheet');stats.created++;const s=new Sheet(n);sheets.set(n,s);return s;}};
 const context=vm.createContext({Session:{getActiveUser:()=>({getEmail:()=>options.owner===false?'':'tzechingchan0605@gmail.com'})},PropertiesService:{getScriptProperties:()=>({getProperty:key=>{stats.propertyReads.push(key);return options.noId?'':id;}})},SpreadsheetApp:{openById:value=>{assert.equal(value,id);stats.opened++;return book;},flush:()=>{stats.flushes++;if(options.flushAt===stats.flushes)throw Error('Service Spreadsheets failed while accessing '+id+' for private-person@example.test');}},Utilities:{getUuid:()=> '12345678-1234-1234-1234-123456789012'},Logger:{log:value=>stats.logs.push(value)}});
 vm.runInContext(source,context);const report=JSON.parse(JSON.stringify(context.checkVL4Storage()));
 assert.equal(JSON.stringify([...sheets].filter(([n])=>['VL4_Records','VL4_PayloadChunks'].includes(n)).map(([n,s])=>[n,s.rows])),original);
 assert.equal(stats.originalWrites,0);assert.equal(stats.studentReads,0);assert.equal(report.studentDataRead,false);assert.equal(report.studentDataWritten,false);
 assert(!JSON.stringify(report).includes('PRIVATE_STUDENT'));assert(!JSON.stringify(report).includes('不可改寫'));assert(!JSON.stringify(report).includes(id));assert(!JSON.stringify(report).includes('private-person@example.test'));
 return {report,stats,sheets};
}
test('owner diagnostic writes and verifies dummy data only in a new sheet, without reading student rows or changing properties',()=>{const {report,stats,sheets}=fixture();assert.equal(report.writeTest,'PASS');assert.equal(report.summary,'DIAGNOSTIC_WRITE_PASSED_STUDENT_SAVE_NOT_TESTED');assert.equal(stats.created,1);assert.deepEqual(stats.propertyReads,['SPREADSHEET_ID']);assert.equal(stats.flushes,2);const sheet=sheets.get(report.diagnosticSheetName);assert.equal(sheet.rows[0][0],'VL4_DIAGNOSTIC_ONLY');assert.equal(sheet.rows[0][2].length,40005);assert.equal(JSON.parse(sheet.rows[0][2].slice(5)).studentRecord,false);assert.equal(stats.logs[0],'VL4_STORAGE_RESULT '+JSON.stringify(report));});
test('the actual native flush error is retained with private identifiers and emails redacted; original answers remain unchanged',()=>{const {report,stats}=fixture({flushAt:2});assert.equal(report.stage,'DIAGNOSTIC_FLUSH');assert.equal(report.writeTest,'FAIL');assert.match(report.nativeError,/Service Spreadsheets failed/);assert.match(report.nativeError,/\[spreadsheet\]/);assert.match(report.nativeError,/\[email\]/);assert.equal(stats.created,1);});
test('a flush failure before writing stops without creating any diagnostic sheet',()=>{const {report,stats}=fixture({flushAt:1});assert.equal(report.stage,'EMPTY_FLUSH');assert.equal(report.emptyFlush,'FAIL');assert.equal(report.writeTest,'NOT_RUN');assert.equal(stats.created,0);});
test('merged/validated student append ranges are identified from metadata without modifying them',()=>{const {report}=fixture({merged:true,validation:true});assert.equal(report.writeTest,'PASS');assert.equal(report.summary,'STUDENT_APPEND_RANGE_NEEDS_REVIEW');assert.equal(report.appendRanges.payload.merged,true);assert.equal(report.appendRanges.payload.rejectsInvalid,true);});
test('anonymous callers cannot open the book or create a sheet',()=>{const {report,stats}=fixture({owner:false});assert.equal(report.nativeError,'OWNER_EDITOR_REQUIRED');assert.equal(stats.opened,0);assert.equal(stats.created,0);assert.deepEqual(stats.propertyReads,[]);});
test('missing configuration or mismatched headers never initialize or write student sheets',()=>{for(const options of [{noId:true},{badHeader:true}]){const {report,stats}=fixture(options);assert.equal(report.summary,'NEEDS_REVIEW');assert.equal(report.writeTest,'NOT_RUN');assert.equal(stats.created,0);}});
test('native creation/write failures preserve the exact failing stage without cleanup or student changes',()=>{for(const [options,stage] of [[{createError:'Service Spreadsheets temporarily unavailable'},'CREATE_DIAGNOSTIC'],[{writeError:'Invalid argument in diagnostic range'},'DIAGNOSTIC_WRITE']]){const {report}=fixture(options);assert.equal(report.stage,stage);assert.equal(report.summary,'NEEDS_REVIEW');assert.equal(report.writeTest,stage==='CREATE_DIAGNOSTIC'?'NOT_RUN':'FAIL');}});
test('a silent missing write never reports success',()=>{const {report}=fixture({badReadBack:true});assert.equal(report.stage,'DIAGNOSTIC_READ_BACK');assert.equal(report.writeTest,'FAIL');assert.equal(report.nativeError,'DIAGNOSTIC_READ_BACK_MISMATCH');});
test('copy page pins the exact helper source and never loads the student application',async()=>{const html=await readFile(new URL('../cloud-storage-check.html',import.meta.url),'utf8');assert.equal(html.match(/data-code-sha256="([a-f0-9]{64})"/)[1],createHash('sha256').update(source).digest('hex'));assert(!/app\.bundle|localStorage|cloud-sync\.js/.test(html));});
test('adding the helper does not replace collector functions or run any operation automatically',async()=>{const collector=await readFile(new URL('../google-apps-script/VL4-collector-single-file.gs',import.meta.url),'utf8'),context=vm.createContext({});vm.runInContext(collector,context);const originalGet=context.doGet.toString(),originalSave=context.saveRecord.toString();vm.runInContext(source,context);assert.equal(context.doGet.toString(),originalGet);assert.equal(context.saveRecord.toString(),originalSave);assert.equal(typeof context.checkVL4Storage,'function');});
