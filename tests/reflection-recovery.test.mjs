import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {backendMock} from './fixtures/apps-script.mjs';import {freshRecord} from '../model.js';import {selectReflectionRecord,matchesProfile} from '../reflection-policy.js';import {buildWorkbook} from '../reports.js';import {readTeacherAssessments} from '../assessment-import.js';import {scoreColumnsFor} from '../rubric.js';
const password='a-test-only-long-password-123';
function record(id='inquiry_learner_01',date='2026-10-01T01:00:00Z',email='student@school.edu.hk'){const r=freshRecord({name:'陳小明',className:'X1',email});r.id=id;r.version=3;r.submittedAt=date;r.answers.observation='原來的作答';r.original={capturedAt:date,answers:{observation:'首次原文'}};return r;}
function plain(value){return JSON.parse(JSON.stringify(value));}
function grade(id,total){return {id,rubricVersion:4,state:total===null?'ungraded':'graded',total,manual:{observation:1,reflection:null}};}
function lookup(b,profile,expectedProfile=profile){
 const result=b.context.lookupReflectionRecovery(profile);
 if(result.selection)return result;
 const key=b.context.digest_(b.context.recoveryProfileKey(expectedProfile));
 return b.context.chooseReflectionRecovery(result.token,key);
}
test('any single profile field can find a submission without email verification; shared classes require record selection',()=>{
 const b=backendMock(),own=record(),peer=record('inquiry_peer_0002',undefined,'peer@school.edu.hk');peer.profile.name='同班同學';b.context.saveRecord(own);b.context.saveRecord(peer);
 for(const key of ['name','className','email']){
  const profile={name:'',className:'',email:'',[key]:own.profile[key]};assert(matchesProfile(own,profile));
  const found=lookup(b,profile,own.profile);assert.equal(found.selection.record.id,own.id);assert.equal(found.identityMethod,'profile-match-no-verification');
 }
 const broad=b.context.lookupReflectionRecovery({name:'',className:'X1',email:''});assert.equal(broad.choices.length,2);assert.equal(broad.selection,undefined);assert(!JSON.stringify(broad).includes(own.answers.observation));assert(!JSON.stringify(broad).includes(peer.profile.email));assert.equal(b.emails.length,0);
 assert.throws(()=>b.context.chooseReflectionRecovery(broad.token,'not-a-matching-group'),/REFLECTION_REQUEST_INVALID/);
 assert.throws(()=>b.context.lookupReflectionRecovery({name:'不存在',className:'',email:''}),/CONTACT_TEACHER/);
 assert.throws(()=>b.context.submitReflectionRecovery('x'.repeat(64),own.id,3,'unauthorized',true,'a'.repeat(32)),/RECOVERY_SESSION_REQUIRED/);
});
test('additional matching fields resolve a shared class without making them mandatory',()=>{
 const b=backendMock(),own=record(),peer=record('inquiry_best_peer','2026-11-01T00:00:00Z','peer@school.edu.hk');peer.profile.name='同班同學';b.context.saveRecord(own);b.context.saveRecord(peer);
 assert.equal(b.context.lookupReflectionRecovery(own.profile).selection.record.id,own.id);
 assert.equal(b.context.lookupReflectionRecovery({...own.profile,email:'錯誤電郵'}).selection.record.id,own.id);
 assert.equal(b.context.lookupReflectionRecovery({name:'',className:'',email:own.profile.email}).selection.record.id,own.id);
 assert.equal(b.context.lookupReflectionRecovery({name:'',className:own.profile.className,email:''}).choices.length,2);
 assert.equal(b.emails.length,0);
});
test('highest earlier score wins; equal scores use original submission time, and zero is a real grade',()=>{
 const old=record(),latest=record('inquiry_learner_02','2026-11-01T01:00:00Z');
 for(const [a,b,expected] of [[20,10,old.id],[10,10,latest.id],[0,null,old.id],[null,null,latest.id]]){
  old.teacherAssessment={state:a===null?'ungraded':'graded',total:a};latest.teacherAssessment={state:b===null?'ungraded':'graded',total:b};const selected=selectReflectionRecord([latest,old]);assert.equal(selected.record.id,expected);assert.equal(selected.scoreComplete,true);assert.equal(selected.isLatest,expected===latest.id);
 }
 delete latest.teacherAssessment;const provisional=selectReflectionRecord([old,latest]);assert.equal(provisional.reason,'provisional');assert.equal(provisional.scoreComplete,false);
});
test('lookup does not require or send a code; the selected-record session expires without changing records',async()=>{
 const b=backendMock(),r=record();b.context.saveRecord(r);const found=lookup(b,r.profile);assert.equal(found.selection.record.id,r.id);assert.equal(b.emails.length,0);
 for(const name of ['Code.gs','VL4-collector-single-file.gs'])assert.doesNotMatch(await readFile(new URL('../google-apps-script/'+name,import.meta.url),'utf8'),/MailApp|function verifyReflectionRecovery|function startReflectionRecovery/);
 b.advance(900001);assert.throws(()=>b.context.submitReflectionRecovery(found.token,r.id,r.version,'text',true,'a'.repeat(32)),/RECOVERY_SESSION_EXPIRED/);assert.equal(b.context.listRecords(password,'',25).records[0].reflectionSubmittedAt,null);
});
test('same-ID supplement is idempotent, preserves originals, scores and time, and exports one completed row',async()=>{
 const b=backendMock(),r=record(),newer=record('inquiry_learner_02','2026-11-01T01:00:00Z');b.context.saveRecord(r);b.context.saveRecord(newer);b.context.importTeacherAssessments(password,[grade(r.id,20),grade(newer.id,10)]);
 const matched=lookup(b,r.profile);assert.equal(matched.selection.reason,'highest');assert.equal(matched.selection.record.id,r.id);assert.equal(matched.selection.latestSubmittedAt,newer.submittedAt);assert(!matched.selection.isLatest);
 assert.throws(()=>b.context.submitReflectionRecovery(matched.token,newer.id,newer.version,'wrong selected record',true,'a'.repeat(32)),/REFLECTION_REQUEST_INVALID/);
 assert.throws(()=>b.context.submitReflectionRecovery(matched.token,r.id,r.version,'text',false,'a'.repeat(32)),/REFLECTION_REQUEST_INVALID/);
 const first=b.context.submitReflectionRecovery(matched.token,r.id,r.version,'補交：抗性細菌存活及繁殖。',true,'a'.repeat(32));
 const retry=b.context.submitReflectionRecovery(matched.token,r.id,r.version,'do not overwrite',true,'a'.repeat(32));assert.equal(retry.alreadyCompleted,true);assert.equal(retry.record.answers.reflection,first.record.answers.reflection);assert.equal(retry.record.version,first.record.version);
 assert.equal(first.record.submittedAt,r.submittedAt);assert.deepEqual(plain(first.record.original),r.original);assert.deepEqual(plain(first.record.timing),r.timing);assert.equal(first.record.answers.observation,r.answers.observation);assert.equal(first.record.teacherAssessment.total,20);assert.equal(b.sheets.get('VL4_Records').rows.length,3);
 assert.throws(()=>b.context.saveRecord({...r,version:100}),/RECORD_PROTECTED/);assert.equal(b.context.saveRecord(r).acceptedVersion,first.record.version);
 const listed=plain(b.context.listRecords(password,'',25).records),workbook=await buildWorkbook(listed),answers=workbook.getWorksheet('學生探究答案');const matching=answers.getRows(2,answers.rowCount-1).filter(row=>row.getCell(1).value===r.id);assert.equal(matching.length,1);assert.equal(matching[0].getCell(5).value,'已完成');assert(JSON.stringify(matching[0].values).includes(first.record.answers.reflection));const cols=scoreColumnsFor(r),score=workbook.getWorksheet('教師評分').getRow(2);assert.equal(score.getCell(cols.findIndex(c=>c.id==='overall')+5).value.result,20);assert.match(score.getCell(cols.findIndex(c=>c.id==='overall')+5).formula,/ISBLANK/);
});
test('missing or unknown grading stays provisional; confirmed all-unmarked uses latest; grade import authenticates and validates the entire batch',()=>{
 const b=backendMock(),r=record(),latest=record('inquiry_learner_02','2026-11-01T01:00:00Z');b.context.saveRecord(r);b.context.saveRecord(latest);
 assert.equal(lookup(b,r.profile).selection.reason,'provisional');assert.throws(()=>b.context.importTeacherAssessments('wrong',[grade(r.id,0)]),/TEACHER_AUTH_FAILED/);assert.throws(()=>b.context.importTeacherAssessments(password,[grade(r.id,0),grade(latest.id,-1)]),/GRADE_IMPORT_INVALID/);assert(!b.sheets.has('VL4_Grades'));
 b.context.importTeacherAssessments(password,[grade(r.id,null),grade(latest.id,null)]);b.advance(3600001);const selected=lookup(b,r.profile).selection;assert.equal(selected.reason,'latestUnmarked');assert.equal(selected.record.id,latest.id);assert.equal(selected.record.teacherAssessment.total,null);
});
test('real marked XLSX imports by ID, retains blank versus zero, rejects invalid pasted scores and missing formula results',async()=>{
 const r=record(),other=record('inquiry_learner_02'),w=await buildWorkbook([r,other]),cols=scoreColumnsFor(r),scores=w.getWorksheet('教師評分'),totalIndex=cols.findIndex(c=>c.id==='overall')+5;
 scores.getRow(2).getCell(totalIndex).value=0;const entries=await readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]);assert.equal(entries[0].total,0);assert.equal(entries[0].state,'graded');assert.equal(entries[1].state,'ungraded');assert.equal(entries[1].total,null);
 const manualIndex=cols.findIndex(c=>c.manual)+5;scores.getRow(2).getCell(manualIndex).value=-1;await assert.rejects(readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]),/GRADE_VALUE_INVALID/);scores.getRow(2).getCell(manualIndex).value=null;scores.getRow(2).getCell(totalIndex).value={formula:'SUM(1,2)'};await assert.rejects(readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]),/GRADE_RECALCULATE_REQUIRED/);
});
test('standalone collector also uses the same profile-matched recovery and grading policy',async()=>{const b=backendMock(await readFile(new URL('../google-apps-script/VL4-collector-single-file.gs',import.meta.url),'utf8')),r=record();b.context.saveRecord(r);assert.equal(lookup(b,r.profile).selection.record.id,r.id);});
