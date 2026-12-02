import test from 'node:test';
import assert from 'node:assert/strict';
import {publicSyncError,syncErrorMessageKey} from '../sync-messages.js';
import {createCloudBridge} from '../cloud-bridge.js';
import {createCloudSync} from '../cloud-sync.js';
import {freshRecord,KEYS} from '../model.js';
import {CLOUD_BACKUP_KEY,CLOUD_QUEUE_KEY,CLOUD_CONFIRMATION_KEY,MODULE_ID} from '../cloud-config.js';

test('sync advice distinguishes inaccessible collector, timeout, setup and local failure without displaying private backend text',()=>{
 for(const code of ['CLOUD_BRIDGE_TIMEOUT','CLOUD_BRIDGE_LOAD_FAILED','CLOUD_SEND_FAILED'])assert.equal(syncErrorMessageKey(code),'cloudConnectionAdvice');
 assert.equal(syncErrorMessageKey('CLOUD_REQUEST_TIMEOUT'),'cloudServerTimeoutAdvice');
 assert.equal(syncErrorMessageKey('BACKEND_NOT_INITIALIZED'),'cloudSetupAdvice');
 assert.equal(syncErrorMessageKey('LOCAL_SAVE_FAILED'),'cloudLocalAdvice');
 for(const value of [undefined,'Error: payload contains private text','<script>secret</script>','https://private.example'])assert.equal(publicSyncError(value),'CLOUD_REQUEST_FAILED');
});

test('failed Google frame load reconnects on retry without treating load as a save',async()=>{
 const listeners=new Map();let frame,count=0;
 const host={location:{origin:'https://vl4.example.edu'},addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)};
 const document={body:{appendChild(){}},createElement:()=>{const window={parent:null};window.parent=window;frame={style:{},contentWindow:window,remove(){}};count++;return frame;}};
 const bridge=createCloudBridge('https://script.google.com/macros/s/isolated/exec',{window:host,document,timeoutMs:30});
 const failure=assert.rejects(bridge.save({}),/CLOUD_BRIDGE_LOAD_FAILED/);frame.onerror();await failure;
 const retry=assert.rejects(bridge.save({}),/CLOUD_BRIDGE_TIMEOUT/);assert.equal(count,2);assert.match(frame.style.cssText,/left:-10000px/);assert.notEqual(frame.hidden,true);await retry;bridge.dispose();
});

test('owner endpoint replacement requeues original confirmed records by the same ID, preserving complete originals and backups',async()=>{
 const old='https://script.google.com/macros/s/isolated-old/exec',endpoint='https://script.google.com/macros/s/isolated-new/exec';
 const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 const r=freshRecord({name:'Isolated fixture',className:'X1',email:'endpoint@test.example'});r.version=9;r.answers.observation='Original answer';r.answers.reason='Second answer';r.answers.reflection='Original final reflection';r.submittedAt=r.reflectionSubmittedAt='2026-12-01T01:00:00Z';r.unknownHistoricalField={preserved:true};
 for(const key of [KEYS.records,CLOUD_BACKUP_KEY])storage.setItem(key,JSON.stringify([r]));storage.setItem(KEYS.current,JSON.stringify(r));storage.setItem(CLOUD_QUEUE_KEY,'[]');storage.setItem(CLOUD_CONFIRMATION_KEY,JSON.stringify({[r.id]:{endpoint:old,version:9}}));
 const protectedKeys=[KEYS.records,KEYS.current,CLOUD_BACKUP_KEY],before=protectedKeys.map(k=>storage.getItem(k)),sent=[];
 const sync=createCloudSync({endpoint,storage,autoFlush:false,transport:{save:async value=>{sent.push(value);return {ok:true,saved:true,moduleId:MODULE_ID,id:value.id,acceptedVersion:value.version};}}});
 try{assert.equal(sync.isConfirmed(r),false);assert.equal(sync.pendingCount,1);await sync.flush();assert.deepEqual(sent,[r]);assert.equal(sync.isConfirmed(r),true);assert.equal(sync.pendingCount,0);assert.deepEqual(protectedKeys.map(k=>storage.getItem(k)),before);}finally{sync.dispose();}
});

test('generic Google RPC failure reloads its bootstrap frame; a fresh retry accepts only its own new acknowledgment',async()=>{
 const listeners=new Map();let frame,count=0,posted;
 const host={location:{origin:'https://vl4.example.edu'},addEventListener:(n,f)=>listeners.set(n,f),removeEventListener:n=>listeners.delete(n)};
 const document={body:{appendChild(){}},createElement:()=>{const win={parent:null};win.parent=win;frame={style:{},contentWindow:win,remove(){}};count++;return frame;}};
 const bridge=createCloudBridge('https://script.google.com/macros/s/isolated/exec',{window:host,document,timeoutMs:1000});
 function ready(){const params=new URL(frame.src).searchParams,source={parent:frame.contentWindow,postMessage:m=>posted=m};listeners.get('message')({source,origin:'https://script.google.com',data:{type:'VL4_READY',moduleId:MODULE_ID,channel:params.get('channel'),requestId:params.get('requestId')}});return source;}
 function response(source,ok,result,code){listeners.get('message')({source,origin:'https://script.google.com',data:{type:'VL4_RESPONSE',moduleId:MODULE_ID,channel:posted.channel,requestId:posted.requestId,ok,result,code}});}
 const r=freshRecord({name:'Isolated fixture',className:'X1',email:'frame@test.example'});r.version=1;
 const first=assert.rejects(bridge.save(r),/CLOUD_REQUEST_FAILED/),old=ready();await new Promise(resolve=>setTimeout(resolve,0));response(old,false,null,'CLOUD_REQUEST_FAILED');await first;
 const retry=bridge.save(r),fresh=ready();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(count,2);let accepted=false;retry.then(()=>accepted=true);response(old,true,{ok:true,saved:true,moduleId:MODULE_ID,id:r.id,acceptedVersion:1});await new Promise(resolve=>setTimeout(resolve,0));assert.equal(accepted,false);response(fresh,true,{ok:true,saved:true,moduleId:MODULE_ID,id:r.id,acceptedVersion:1});assert.equal((await retry).id,r.id);bridge.dispose();
});
