import {COLLECTOR_REVISION} from '../collector-version.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {backendMock} from './fixtures/apps-script.mjs';
import {freshRecord} from '../model.js';
import {MODULE_ID} from '../cloud-config.js';

const origin='https://vl4.example.edu',channel='a'.repeat(48),handshake='b'.repeat(48);
const single=await readFile(new URL('../google-apps-script/VL4-collector-single-file.gs',import.meta.url),'utf8');
const template=await readFile(new URL('../google-apps-script/Bridge.html',import.meta.url),'utf8');
function bridge(backend,inline){
 let html;
 if(inline){
  backend.context.HtmlService={XFrameOptionsMode:{ALLOWALL:1},createHtmlOutput:html=>({html,setTitle(){return this;},setXFrameOptionsMode(){return this;}})};
  html=backend.context.doGet({parameter:{parentOrigin:origin,channel,requestId:handshake}}).html;
 }else html=template.replace('<?!= JSON.stringify(VL4_COLLECTOR_REVISION) ?>',JSON.stringify(COLLECTOR_REVISION)).replace('<?!= saveFailureCode_.toString() ?>',backend.context.saveFailureCode_.toString()).replace('<?!= JSON.stringify(parentOrigin) ?>',JSON.stringify(origin)).replace('<?!= JSON.stringify(channel) ?>',JSON.stringify(channel)).replace('<?!= JSON.stringify(requestId) ?>',JSON.stringify(handshake));
 const messages=[],handlers=new Map(),target={postMessage:(data,to)=>{assert.equal(to,origin);messages.push(JSON.parse(JSON.stringify(data)));}};
 const context=vm.createContext({window:{top:target,addEventListener:(key,fn)=>handlers.set(key,fn)},google:{script:{run:{withSuccessHandler(done){return {withFailureHandler(failed){return {collectorBridge(raw){try{done(backend.context.collectorBridge(raw));}catch(error){failed(error);}}};}};}}}}});
 vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],context);
 assert.equal(messages[0].type,'VL4_READY');
 let request=0;
 return record=>{
  const requestId=(++request).toString(16).padStart(48,'0');
  handlers.get('message')({source:target,origin,data:{type:'VL4_REQUEST',moduleId:MODULE_ID,channel,requestId,action:'save',payload:{record}}});
  const reply=messages.at(-1);assert.equal(reply.requestId,requestId);return reply;
 };
}
for(const inline of [false,true])test(`${inline?'actual single-file doGet output':'two-file bridge'} returns real backend codes, preserves failed originals and never discloses unclassified Google errors`,()=>{
 const b=backendMock(inline?single:undefined),send=bridge(b,inline),record=freshRecord({name:'Isolated bridge fixture',className:'X1',email:'bridge@test.example'});record.version=1;record.answers.observation='First saved answer';record.answers.reason='Second saved answer';
 const sheetsBefore=JSON.stringify([...b.sheets].map(([name,s])=>[name,s.rows]));
 const spreadsheet=b.props.get('SPREADSHEET_ID');b.props.delete('SPREADSHEET_ID');const failed=send(record);assert.equal(failed.ok,false);assert.equal(failed.code,'BACKEND_NOT_INITIALIZED');assert.equal(JSON.stringify([...b.sheets].map(([name,s])=>[name,s.rows])),sheetsBefore);
 b.props.set('SPREADSHEET_ID',spreadsheet);const saved=send(record);assert.equal(saved.ok,true);assert.equal(saved.result.saved,true);assert.equal(saved.result.id,record.id);assert.equal(saved.result.acceptedVersion,1);
 const beforeConflict=JSON.stringify([...b.sheets].map(([name,s])=>[name,s.rows]));const conflict=send({...record,answers:{...record.answers,reason:'Different content at the same version'}});assert.equal(conflict.code,'VERSION_CONFLICT');assert.equal(JSON.stringify([...b.sheets].map(([name,s])=>[name,s.rows])),beforeConflict);
 b.context.SpreadsheetApp.openById=()=>{throw Error('Exception: permission denied for private-person@example.test at private document ID');};const unknown=send({...record,version:2});assert.equal(unknown.code,'SAVE_READ_INDEX_PERMISSION');assert.equal(JSON.stringify(unknown).includes('private-person'),false);assert.equal(JSON.stringify([...b.sheets].map(([name,s])=>[name,s.rows])),beforeConflict);
});
