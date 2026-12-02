import {SAMPLES} from './model.js';
import {readingCheck,finiteNumber} from './rubric.js';
import {L} from './i18n.js';
import {glossEnglish} from './english-glossary.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=(key,language)=>language==='en'?glossEnglish(L[key][1]):L[key][0];

// Match the VL2 count format, using VL4's own paired presence/diameter check.
// Edited or unconfirmed readings never contribute to this display.
export function observationAccuracy(record){
 let correct=0,total=0;
 for(const plate of record.plates||[])for(const sample of SAMPLES){
  const reading=record.measurements?.[plate.id]?.[sample];
  if(!reading?.confirmedAt||finiteNumber(plate.result?.[sample])===null)continue;
  total++;if(readingCheck(record,plate,sample,reading)===true)correct++;
 }
 return {correct,total};
}
export function activeDuration(record,language='zh'){
 const seconds=Math.round(Object.values(record.timing||{}).reduce((sum,value)=>{const n=finiteNumber(value);return sum+(n!==null&&n>=0?n:0);},0));
 const minutes=Math.floor(seconds/60),remainder=seconds%60;
 return language==='en'?`${minutes} min ${remainder} sec`:`${minutes} 分 ${remainder} 秒`;
}
export function updatedTime(value,language='zh'){
 if(!value)return '—';const date=new Date(value);if(!Number.isFinite(date.getTime()))return '—';
 return new Intl.DateTimeFormat(language==='en'?'en-GB':'zh-Hant-HK',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}).format(date);
}
export function teacherRowsMarkup(records,language='zh'){
 const tr=key=>label(key,language);
 if(!records.length)return `<tr><td colspan="7">${esc(tr('emptyRecords'))}</td></tr>`;
 return [...records].sort((a,b)=>{const x=Date.parse(a.savedAt),y=Date.parse(b.savedAt);return (Number.isFinite(y)?y:0)-(Number.isFinite(x)?x:0);}).map(record=>{
  const profile=record.profile||{},accuracy=observationAccuracy(record);
  const status=record.reflectionSubmittedAt?'complete':record.submittedAt?'reflection':'in-progress';
  const phase=Number.isInteger(record.phase)&&record.phase>=1&&record.phase<=4?record.phase:1;
  const progress=record.reflectionSubmittedAt?tr('teacherComplete'):record.submittedAt?tr('teacherReflection'):`${tr('teacherCloudDraftCount')} · ${tr('teacherPhase')} ${phase}`;
  return `<tr><td><strong>${esc(profile.name||'—')}</strong><small>${esc(profile.email||'—')}</small></td><td>${esc(profile.className||profile.classInfo||'—')}</td><td><span class="teacher-progress ${status}">${esc(progress)}</span></td><td class="teacher-accuracy">${accuracy.correct} / ${accuracy.total}</td><td class="teacher-duration">${esc(activeDuration(record,language))}</td><td class="teacher-updated">${esc(updatedTime(record.savedAt,language))}</td><td><button class="secondary teacher-view" data-view="${esc(record.id)}" aria-label="${esc(tr('viewRecord')+' '+(profile.name||''))}" title="${esc(tr('recordId')+': '+record.id)}">${esc(tr('viewRecord'))}</button></td></tr>`;
 }).join('');
}
