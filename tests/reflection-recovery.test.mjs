import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {backendMock} from './fixtures/apps-script.mjs';import {freshRecord} from '../model.js';import {selectReflectionRecord,matchesProfile} from '../reflection-policy.js';import {buildWorkbook} from '../reports.js';import {readTeacherAssessments} from '../assessment-import.js';import {scoreColumnsFor} from '../rubric.js';
const password='a-test-only-long-password-123';
function record(id='inquiry_learner_01',date='2026-10-01T01:00:00Z',email='student@school.edu.hk'){const r=freshRecord({name:'陳小明',className:'X1',email});r.id=id;r.version=3;r.submittedAt=date;r.answers.observation='原來的作答';r.original={capturedAt:date,answers:{observation:'首次原文'}};return r;}
function plain(value){return JSON.parse(JSON.stringify(value));}
function grade(id,total){return {id,rubricVersion:4,state:total===null?'ungraded':'graded',total,manual:{observation:1,reflection:null}};}
function verify(b,profile,registeredEmail='student@school.edu.hk'){
 const start=b.context.startReflectionRecovery(profile,registeredEmail);assert.deepEqual(Object.keys(start).sort(),['challengeId','expiresIn','ok']);const code=b.emails.at(-1).body.match(/\b\d{6}\b/)[0];return b.context.verifyReflectionRecovery(start.challengeId,code);
}
test('candidate matching accepts any single field, but class matches cannot reveal peers or redirect their OTP',()=>{
 const b=backendMock(),own=record(),peer=record('inquiry_peer_0002',undefined,'peer@school.edu.hk');peer.profile.name='同班同學';b.context.saveRecord(own);b.context.saveRecord(peer);
 for(const key of ['name','className','email'])assert(matchesProfile(own,{name:'錯姓名',className:'錯班別',email:'wrong@school.edu.hk',[key]:own.profile[key]}));
 const data=verify(b,{...own.profile,email:'mistyped@school.edu.hk'});assert.equal(data.selection.record.id,own.id);assert(!JSON.stringify(data).includes(peer.profile.email));assert.equal(b.emails[0].to,own.profile.email);
 b.advance(3600001);const fake=b.context.startReflectionRecovery(own.profile,'not-registered@school.edu.hk');assert.equal(b.emails.length,1);assert.throws(()=>b.context.verifyReflectionRecovery(fake.challengeId,'000000'),/VERIFICATION_FAILED/);
 assert.throws(()=>b.context.submitReflectionRecovery('x'.repeat(64),own.id,3,'unauthorized',true,'a'.repeat(32)),/VERIFICATION_REQUIRED/);
});
test('highest earlier score wins; equal scores use original submission time, and zero is a real grade',()=>{
 const old=record(),latest=record('inquiry_learner_02','2026-11-01T01:00:00Z');
 for(const [a,b,expected] of [[20,10,old.id],[10,10,latest.id],[0,null,old.id],[null,null,latest.id]]){
  old.teacherAssessment={state:a===null?'ungraded':'graded',total:a};latest.teacherAssessment={state:b===null?'ungraded':'graded',total:b};const selected=selectReflectionRecord([latest,old]);assert.equal(selected.record.id,expected);assert.equal(selected.scoreComplete,true);assert.equal(selected.isLatest,expected===latest.id);
 }
 delete latest.teacherAssessment;const provisional=selectReflectionRecord([old,latest]);assert.equal(provisional.reason,'provisional');assert.equal(provisional.scoreComplete,false);
});
test('verification is bounded, single-use, expiring and required before original answers are released',()=>{
 const b=backendMock(),r=record();b.context.saveRecord(r);const start=b.context.startReflectionRecovery(r.profile,r.profile.email),actual=b.emails[0].body.match(/\b\d{6}\b/)[0],wrong=actual==='000000'?'111111':'000000';
 for(let i=0;i<5;i++)assert.throws(()=>b.context.verifyReflectionRecovery(start.challengeId,wrong),/VERIFICATION_FAILED/);assert.throws(()=>b.context.verifyReflectionRecovery(start.challengeId,actual),/VERIFICATION_EXPIRED/);assert.throws(()=>b.context.startReflectionRecovery(r.profile,r.profile.email),/VERIFICATION_RATE_LIMIT/);
 b.advance(3600001);const good=verify(b,r.profile);assert(good.token);assert.throws(()=>b.context.verifyReflectionRecovery(start.challengeId,actual),/VERIFICATION_EXPIRED/);b.advance(900001);assert.throws(()=>b.context.submitReflectionRecovery(good.token,r.id,r.version,'text',true,'a'.repeat(32)),/VERIFICATION_EXPIRED/);
});
test('same-ID supplement is idempotent, preserves originals, scores and time, and exports one completed row',async()=>{
 const b=backendMock(),r=record(),newer=record('inquiry_learner_02','2026-11-01T01:00:00Z');b.context.saveRecord(r);b.context.saveRecord(newer);b.context.importTeacherAssessments(password,[grade(r.id,20),grade(newer.id,10)]);
 const verified=verify(b,r.profile);assert.equal(verified.selection.reason,'highest');assert.equal(verified.selection.record.id,r.id);assert.equal(verified.selection.latestSubmittedAt,newer.submittedAt);assert(!verified.selection.isLatest);
 assert.throws(()=>b.context.submitReflectionRecovery(verified.token,newer.id,newer.version,'wrong selected record',true,'a'.repeat(32)),/REFLECTION_REQUEST_INVALID/);
 assert.throws(()=>b.context.submitReflectionRecovery(verified.token,r.id,r.version,'text',false,'a'.repeat(32)),/REFLECTION_REQUEST_INVALID/);
 const first=b.context.submitReflectionRecovery(verified.token,r.id,r.version,'補交：抗性細菌存活及繁殖。',true,'a'.repeat(32));
 const retry=b.context.submitReflectionRecovery(verified.token,r.id,r.version,'do not overwrite',true,'a'.repeat(32));assert.equal(retry.alreadyCompleted,true);assert.equal(retry.record.answers.reflection,first.record.answers.reflection);assert.equal(retry.record.version,first.record.version);
 assert.equal(first.record.submittedAt,r.submittedAt);assert.deepEqual(plain(first.record.original),r.original);assert.deepEqual(plain(first.record.timing),r.timing);assert.equal(first.record.answers.observation,r.answers.observation);assert.equal(first.record.teacherAssessment.total,20);assert.equal(b.sheets.get('VL4_Records').rows.length,3);
 assert.throws(()=>b.context.saveRecord({...r,version:100}),/RECORD_PROTECTED/);assert.equal(b.context.saveRecord(r).acceptedVersion,first.record.version);
 const listed=plain(b.context.listRecords(password,'',25).records),workbook=await buildWorkbook(listed),answers=workbook.getWorksheet('學生探究答案');const matching=answers.getRows(2,answers.rowCount-1).filter(row=>row.getCell(1).value===r.id);assert.equal(matching.length,1);assert.equal(matching[0].getCell(5).value,'已完成');assert(JSON.stringify(matching[0].values).includes(first.record.answers.reflection));const cols=scoreColumnsFor(r),score=workbook.getWorksheet('教師評分').getRow(2);assert.equal(score.getCell(cols.findIndex(c=>c.id==='overall')+5).value.result,20);assert.match(score.getCell(cols.findIndex(c=>c.id==='overall')+5).formula,/ISBLANK/);
});
test('missing or unknown grading stays provisional; confirmed all-unmarked uses latest; grade import authenticates and validates the entire batch',()=>{
 const b=backendMock(),r=record(),latest=record('inquiry_learner_02','2026-11-01T01:00:00Z');b.context.saveRecord(r);b.context.saveRecord(latest);
 assert.equal(verify(b,r.profile).selection.reason,'provisional');assert.throws(()=>b.context.importTeacherAssessments('wrong',[grade(r.id,0)]),/TEACHER_AUTH_FAILED/);assert.throws(()=>b.context.importTeacherAssessments(password,[grade(r.id,0),grade(latest.id,-1)]),/GRADE_IMPORT_INVALID/);assert(!b.sheets.has('VL4_Grades'));
 b.context.importTeacherAssessments(password,[grade(r.id,null),grade(latest.id,null)]);b.advance(3600001);const selected=verify(b,r.profile).selection;assert.equal(selected.reason,'latestUnmarked');assert.equal(selected.record.id,latest.id);assert.equal(selected.record.teacherAssessment.total,null);
});
test('real marked XLSX imports by ID, retains blank versus zero, rejects invalid pasted scores and missing formula results',async()=>{
 const r=record(),other=record('inquiry_learner_02'),w=await buildWorkbook([r,other]),cols=scoreColumnsFor(r),scores=w.getWorksheet('教師評分'),totalIndex=cols.findIndex(c=>c.id==='overall')+5;
 scores.getRow(2).getCell(totalIndex).value=0;const entries=await readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]);assert.equal(entries[0].total,0);assert.equal(entries[0].state,'graded');assert.equal(entries[1].state,'ungraded');assert.equal(entries[1].total,null);
 const manualIndex=cols.findIndex(c=>c.manual)+5;scores.getRow(2).getCell(manualIndex).value=-1;await assert.rejects(readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]),/GRADE_VALUE_INVALID/);scores.getRow(2).getCell(manualIndex).value=null;scores.getRow(2).getCell(totalIndex).value={formula:'SUM(1,2)'};await assert.rejects(readTeacherAssessments(await w.xlsx.writeBuffer(),[r,other]),/GRADE_RECALCULATE_REQUIRED/);
});
test('standalone collector also uses the same verified recovery and grading policy',async()=>{const b=backendMock(await readFile(new URL('../google-apps-script/VL4-collector-single-file.gs',import.meta.url),'utf8')),r=record();b.context.saveRecord(r);assert.equal(verify(b,r.profile).selection.record.id,r.id);});
