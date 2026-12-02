import {createCloudBridge} from './cloud-bridge.js';
import {CLOUD_ENDPOINT,MODULE_ID} from './cloud-config.js';
import {COLLECTOR_REVISION} from './collector-version.js';
const $=id=>document.getElementById(id);let active=0,bridge;
$('expected').textContent=COLLECTOR_REVISION;
async function check(){
 const run=++active;bridge?.dispose();const transport=createCloudBridge(CLOUD_ENDPOINT,{timeoutMs:20000});bridge=transport;
 $('check').disabled=true;$('copy').disabled=true;$('report').textContent='';$('status').textContent='正在核對 Google 線上版本，不會遞交學生答案…… / Checking the live Google collector…';
 let report;
 try{
  const result=await transport.probe();if(run!==active)return;
  const matches=result.collectorRevision===COLLECTOR_REVISION;
  report={check:'VL4_LIVE_CHECK_1',expectedRevision:COLLECTOR_REVISION,reportedRevision:result.collectorRevision,versionMatches:matches,handshake:'PASS',rpc:result.rpc,capabilities:result.capabilities,storage:result.storage||null,saveTest:'NOT_RUN',studentAnswersRead:false};
  $('status').textContent=matches&&result.rpc==='PASS'?'版本一致，Google JSON 呼叫可用；容量及可編輯狀態列於下方，尚未測試寫入。 / Version matches; JSON RPC works. See allocation/edit checks below; no write was tested.':'Google 已連線，但未確認目前新版；請把下方結果貼回。 / Google connected, but the expected revision is not confirmed. Copy the result below.';
 }catch(error){
  if(run!==active)return;const info=transport.diagnostics,code=/^[A-Z][A-Z0-9_]{4,79}$/.test(error.message)?error.message:'CHECK_FAILED';
  report={check:'VL4_LIVE_CHECK_1',expectedRevision:COLLECTOR_REVISION,reportedRevision:info.collectorRevision,errorCode:code,capabilities:info.capabilities,saveTest:'NOT_RUN',studentAnswersRead:false};
  $('status').textContent='連線檢查未通過，請把下方結果貼回。 / The connection check did not pass. Copy the result below.';
 }finally{transport.dispose();if(run===active)$('check').disabled=false;}
 if(run!==active)return;$('report').textContent='VL4_LIVE_RESULT '+JSON.stringify(report);$('copy').disabled=false;
}
$('check').onclick=check;
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('report').textContent);$('copyStatus').textContent='已複製 / Copied';}catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents($('report'));selection.removeAllRanges();selection.addRange(range);$('copyStatus').textContent='已選取，請按 Ctrl+C / Cmd+C。 / Selected; press Ctrl+C / Cmd+C.';}};
check();
