// Shared by the website and generated Apps Script. No browser or Google service calls.
export function normaliseIdentity(value){return typeof value==='string'?value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '):'';}
export function matchesProfile(record,profile){return ['name','className','email'].some(key=>normaliseIdentity(profile?.[key])&&normaliseIdentity(profile[key])===normaliseIdentity(record.profile?.[key]));}
export function profileMatchCount(record,profile){return ['name','className','email'].filter(key=>normaliseIdentity(profile?.[key])&&normaliseIdentity(profile[key])===normaliseIdentity(record.profile?.[key])).length;}
export function recoveryProfileKey(profile){return JSON.stringify(['name','className','email'].map(key=>normaliseIdentity(profile?.[key])));}
export function selectReflectionRecord(records){
 const rows=records.filter(r=>r.moduleId==='VL_BIO_ANTIBIOTICS'&&r.demo===false&&r.submittedAt).slice().sort((a,b)=>Date.parse(b.submittedAt)-Date.parse(a.submittedAt)||a.id.localeCompare(b.id));
 if(!rows.length)return null;
 const complete=rows.every(r=>['graded','ungraded'].includes(r.teacherAssessment?.state));
 const graded=rows.filter(r=>r.teacherAssessment?.state==='graded'&&typeof r.teacherAssessment.total==='number'&&Number.isFinite(r.teacherAssessment.total));
 graded.sort((a,b)=>b.teacherAssessment.total-a.teacherAssessment.total||Date.parse(b.submittedAt)-Date.parse(a.submittedAt)||a.id.localeCompare(b.id));
 const record=graded[0]||rows[0];
 return {record,latestId:rows[0].id,latestSubmittedAt:rows[0].submittedAt,isLatest:record.id===rows[0].id,scoreComplete:complete,reason:!complete?'provisional':graded.length?'highest':'latestUnmarked'};
}
