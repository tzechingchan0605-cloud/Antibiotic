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
