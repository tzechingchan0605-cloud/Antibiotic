// Authoritative recovery operations. Included in both generated collectors.
function reflectionLock_(action){const lock=LockService.getScriptLock();if(!lock.tryLock(30000))throw Error('BACKEND_BUSY');try{return action();}finally{lock.releaseLock();}}
function reflectionRows_(){const s=sheets_();return s.records.getLastRow()>1?s.records.getRange(2,1,s.records.getLastRow()-1,10).getValues():[];}
function reflectionRead_(row,preloadedChunks){
 const s=sheets_(),parts=[],all=Array.isArray(preloadedChunks)?preloadedChunks:s.chunks.getLastRow()>1?s.chunks.getRange(2,1,s.chunks.getLastRow()-1,3).getValues():[];
 for(const c of all)if(c[0]===row[9]){const n=Number(c[1]);if(!Number.isSafeInteger(n)||n<0||parts[n]!==undefined||typeof c[2]!=='string'||!c[2].startsWith('json:'))throw Error('STORED_CHUNK_INVALID');parts[n]=c[2].slice(5);}
 if(parts.length!==Number(row[7])||Array.from({length:Number(row[7])},(_,i)=>parts[i]).some(p=>typeof p!=='string'))throw Error('STORED_RECORD_INCOMPLETE');
 const raw=parts.join('');if(digest_(raw)!==row[8])throw Error('STORED_RECORD_CHECKSUM_FAILED');const record=JSON.parse(raw);validateRecord_(record);if(record.id!==row[1]||record.version!==Number(row[2]))throw Error('STORED_RECORD_MISMATCH');return record;
}
function gradeSheet_(create){const ss=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'));return create?ensureSheet_(ss,'VL4_Grades',['ID','AssessmentJSON','UpdatedAt']):ss.getSheetByName('VL4_Grades');}
function grades_(){const s=gradeSheet_(false),result=Object.create(null);if(s&&s.getLastRow()>1)for(const row of s.getRange(2,1,s.getLastRow()-1,3).getValues()){if(typeof row[1]!=='string'||!row[1].startsWith('json:'))throw Error('GRADE_DATA_INVALID');const value=JSON.parse(row[1].slice(5));result[row[0]]=value;}return result;}
function withAssessment_(record,grades){const value=JSON.parse(JSON.stringify(record));delete value.teacherAssessment;if(grades[record.id])value.teacherAssessment=grades[record.id];return value;}
function cleanSearch_(profile){if(!profile||['name','className','email'].some(k=>typeof profile[k]!=='string'||profile[k].length>254)||!Object.values(profile).some(normaliseIdentity))throw Error('PROFILE_REQUIRED');return {name:profile.name,className:profile.className,email:profile.email};}
function reflectionCandidates_(profile){
 const rows=reflectionRows_().filter(row=>row[0]===VL4_MODULE&&matchesProfile({profile:{name:String(row[5]).replace(/^'/,''),className:String(row[6]).replace(/^'/,''),email:String(row[4]).replace(/^'/,'')}},profile));
 if(!rows.length)return [];
 const s=sheets_(),chunks=s.chunks.getLastRow()>1?s.chunks.getRange(2,1,s.chunks.getLastRow()-1,3).getValues():[];
 return rows.map(row=>reflectionRead_(row,chunks)).filter(record=>record.submittedAt&&matchesProfile(record,profile));
}
function reflectionCache_(){return CacheService.getScriptCache();}
function privateKey_(kind,value){return 'VL4_'+kind+'_'+digest_(value);}
function reflectionToken_(){return (Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,'');}
function reflectionSession_(token){
 if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token))throw Error('RECOVERY_SESSION_REQUIRED');
 const raw=reflectionCache_().get(privateKey_('PROFILE_SESSION',token));if(!raw)throw Error('RECOVERY_SESSION_EXPIRED');const session=JSON.parse(raw);if(session.expires<Date.now())throw Error('RECOVERY_SESSION_EXPIRED');return session;
}
function saveReflectionSession_(token,session){reflectionCache_().put(privateKey_('PROFILE_SESSION',token),JSON.stringify(session),Math.max(1,Math.ceil((session.expires-Date.now())/1000)));}
function recoveryGroups_(records){
 const groups=new Map();for(const record of records){const key=digest_(recoveryProfileKey(record.profile));if(!groups.has(key))groups.set(key,{key:key,profile:record.profile,records:[]});groups.get(key).records.push(record);}return [...groups.values()];
}
function chooseReflectionRecord_(token,session,key,records){
 if(!session.groups.includes(key))throw Error('REFLECTION_REQUEST_INVALID');
 const g=grades_(),eligible=records.filter(record=>digest_(recoveryProfileKey(record.profile))===key).map(record=>withAssessment_(record,g)),selection=selectReflectionRecord(eligible);if(!selection)throw Error('CONTACT_TEACHER');
 session.selectedId=selection.record.id;session.selectedProfile=recoveryProfileKey(selection.record.profile);saveReflectionSession_(token,session);
 return {ok:true,token:token,selection:selection,identityMethod:'profile-match-no-verification'};
}
/** Owner-requested profile matching: no email code, login verification or mail permission. */
function lookupReflectionRecovery(profile){
 profile=cleanSearch_(profile);
 return reflectionLock_(()=>{
  const records=reflectionCandidates_(profile),allGroups=recoveryGroups_(records);if(!allGroups.length)throw Error('CONTACT_TEACHER');
  const strength=group=>Math.max(...group.records.map(record=>profileMatchCount(record,profile))),best=Math.max(...allGroups.map(strength)),groups=allGroups.filter(group=>strength(group)===best);
  const token=reflectionToken_(),session={profile:profile,groups:groups.map(group=>group.key),expires:Date.now()+900000};
  if(groups.length===1)return chooseReflectionRecord_(token,session,groups[0].key,records);
  saveReflectionSession_(token,session);
  return {ok:true,token:token,choices:groups.map(group=>{
   const email=String(group.profile.email),at=email.indexOf('@'),masked=at>0?email.slice(0,1)+'***'+email.slice(at):'***';
   return {key:group.key,name:group.profile.name,className:group.profile.className,email:masked};
  }),identityMethod:'profile-match-no-verification'};
 });
}
function chooseReflectionRecovery(token,key){return reflectionLock_(()=>{const session=reflectionSession_(token);return chooseReflectionRecord_(token,session,key,reflectionCandidates_(session.profile));});}
function submitReflectionRecovery(token,id,expectedVersion,text,confirmed,requestId){
 return reflectionLock_(()=>{
  const session=reflectionSession_(token);
  if(id!==session.selectedId||confirmed!==true||typeof text!=='string'||!text.trim()||text.length>2000||typeof requestId!=='string'||! /^[a-f0-9]{32}$/.test(requestId))throw Error('REFLECTION_REQUEST_INVALID');
  const row=reflectionRows_().find(r=>r[0]===VL4_MODULE&&r[1]===id);if(!row)throw Error('CONTACT_TEACHER');const record=reflectionRead_(row);
  if(recoveryProfileKey(record.profile)!==session.selectedProfile||!matchesProfile(record,session.profile)||!record.submittedAt)throw Error('RECOVERY_SESSION_REQUIRED');
  if(record.reflectionSubmittedAt)return {ok:true,alreadyCompleted:true,record:withAssessment_(record,grades_())};
  if(record.version!==expectedVersion)throw Error('RECORD_CHANGED');
  const at=new Date().toISOString(),previous=record.answers?.reflection||'';
  record.answers=record.answers||{};record.answers.reflection=text;record.reflectionSubmittedAt=at;record.savedAt=at;record.version++;record.finalSaveVersion=record.version;
  record.reflectionSupplement={submittedAt:at,originalSubmittedAt:record.submittedAt,previousReflection:previous,requestId:requestId,identityMethod:'profile-match-no-verification'};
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
