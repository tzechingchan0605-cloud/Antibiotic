import {L,setLanguage} from './i18n.js';
import {learningPointsHTML,renderSubmissionAnswers,openPrintReport} from './reports.js';
import {updatedTime} from './teacher-dashboard.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function createReflectionRecovery({host,cloud,getLanguage,onClose,onLanguageChange}){
 let profile,epoch=0,stage='loading',token='',selection=null,choices=[],draft='',confirmed=false,busy=false,error='',requestId='';
 const t=key=>L[key]?.[getLanguage()==='en'?1:0]||key;
 const errorText=err=>t(({RECOVERY_BACKEND_UPDATE_REQUIRED:'recoveryBackendRequired',RECOVERY_SESSION_EXPIRED:'recoveryExpired',RECOVERY_SESSION_REQUIRED:'recoveryExpired',RECORD_CHANGED:'recoveryChanged',CONTACT_TEACHER:'recoveryContact'})[err.message]||'recoveryFailed');
 function close(){epoch++;profile=null;token='';selection=null;choices=[];draft='';confirmed=false;busy=false;host.hidden=true;host.innerHTML='';}
 async function run(action){if(busy)return;busy=true;error='';const generation=epoch;render();try{await action(generation);}catch(err){if(generation===epoch)error=errorText(err);}finally{if(generation===epoch){busy=false;render();}}}
 function accept(result){
  if(!result?.ok||typeof result.token!=='string')throw Error('RECOVERY_INVALID_RESPONSE');token=result.token;
  if(result.selection?.record?.submittedAt){selection=result.selection;stage='record';requestId=crypto.randomUUID().replaceAll('-','');draft='';confirmed=false;}
  else if(Array.isArray(result.choices)&&result.choices.length){choices=result.choices;stage='choice';}
  else throw Error('RECOVERY_INVALID_RESPONSE');
 }
 function lookup(){return run(async generation=>{const result=await cloud.recoveryLookup({profile});if(generation===epoch)accept(result);});}
 function render(){
  if(!profile)return;host.hidden=false;
  const lang=getLanguage(),r=selection?.record,complete=!!r?.reflectionSubmittedAt;
  const score=r?.teacherAssessment?.state==='graded'?String(r.teacherAssessment.total)+' / '+r.teacherAssessment.max:r?.teacherAssessment?.state==='ungraded'?t('recoveryUnmarked'):t('recoveryScoreUnknown');
  host.innerHTML=`<button type="button" id="recoveryLanguage" class="language-button">中文 / English</button><button type="button" id="recoveryBack" class="text-button">← ${esc(t('recoveryBack'))}</button><h2>${esc(t('recoveryTitle'))}</h2><p id="recoveryNotice" class="note" role="status">${esc(error||t(stage==='loading'?'recoverySearching':stage==='choice'?'recoveryChoosePerson':'recoveryMatched'))}</p>`+
  (stage==='loading'?`${error?`<button id="recoveryRetryLookup" class="secondary" ${busy?'disabled':''}>${esc(t('recoverySearchAgain'))}</button>`:''}`:stage==='choice'?`<div class="recovery-choices">${choices.map(choice=>`<button type="button" class="secondary recovery-person" data-recovery-choice="${esc(choice.key)}" ${busy?'disabled':''}><strong>${esc(choice.name)}</strong><span>${esc(choice.className)}</span><small>${esc(choice.email)}</small></button>`).join('')}</div>`:
  `<section id="recoverySelected"><p><strong>${esc(t('recoveryOriginalTime'))}</strong> ${esc(updatedTime(r.submittedAt,lang))}</p><p>${esc(t('recoveryScore'))}：<strong>${esc(score)}</strong></p><p id="recoverySelectionReason" class="note">${esc(t(selection.reason==='highest'?'recoveryHighest':selection.reason==='latestUnmarked'?'recoveryAllUnmarked':'recoveryProvisional'))}</p><p>${esc(t(selection.isLatest?'recoveryIsLatest':'recoveryIsOlder'))}${selection.isLatest?'':` ${esc(updatedTime(selection.latestSubmittedAt,lang))}`}</p><p class="note">${esc(t('recordId'))}：${esc(r.id)}</p><details open><summary>${esc(t('recoveryOriginalAnswers'))}</summary><div id="recoveryAnswers">${renderSubmissionAnswers(r,lang)}</div></details><article class="card"><h3>${esc(t('learning'))}</h3>${learningPointsHTML(lang)}</article>${complete?`<p id="recoveryCompleted" class="note">${esc(t('recoveryCompleted'))}</p><button id="recoveryPDF" class="secondary">${esc(t('pdf'))}</button>`:`<label class="choice"><input type="checkbox" id="recoveryConfirm" ${confirmed?'checked':''} ${busy?'disabled':''}>${esc(t('recoveryConfirm'))}</label><section id="recoveryEditor" ${confirmed?'':'hidden'}><label class="field">${esc(L[r.rubricVersion===4?'reflectionQuestion':'reflectionQuestionV3'][lang==='en'?1:0])}<textarea id="recoveryReflection" rows="6" maxlength="2000" ${busy?'disabled':''}>${esc(draft)}</textarea></label><button type="button" id="recoverySubmit" class="primary" ${busy?'disabled':''}>${esc(t('recoverySubmit'))}</button></section>`}</section>`);
  host.querySelector('#recoveryLanguage').onclick=()=>{setLanguage(getLanguage()==='en'?'zh':'en');onLanguageChange();};
  host.querySelector('#recoveryBack').onclick=()=>{close();onClose();};
  host.querySelector('#recoveryRetryLookup')?.addEventListener('click',lookup);
  host.querySelectorAll('[data-recovery-choice]').forEach(button=>button.onclick=()=>run(async generation=>{const result=await cloud.recoveryChoose({token,key:button.dataset.recoveryChoice});if(generation===epoch)accept(result);}));
  host.querySelector('#recoveryConfirm')?.addEventListener('change',event=>{confirmed=event.target.checked;host.querySelector('#recoveryEditor').hidden=!confirmed;});
  host.querySelector('#recoveryReflection')?.addEventListener('input',event=>draft=event.target.value);
  host.querySelector('#recoverySubmit')?.addEventListener('click',()=>{if(!confirmed||!draft.trim()){error=t('reflectionRequired');render();return;}run(async generation=>{const result=await cloud.recoverySubmit({token,id:r.id,version:r.version,text:draft,confirmed:true,requestId});if(generation!==epoch)return;if(!result?.ok||result.record?.id!==r.id||!result.record.reflectionSubmittedAt)throw Error('RECOVERY_INVALID_RESPONSE');selection={...selection,record:result.record};});});
  host.querySelector('#recoveryPDF')?.addEventListener('click',()=>openPrintReport(r,lang));
 }
 return {open(value){close();profile=structuredClone(value);stage='loading';error='';lookup();},close,refresh:render};
}
