import test from 'node:test';
import assert from 'node:assert/strict';
import {freshRecord,generateResult,confirmMeasurement} from '../model.js';
import {observationAccuracy,activeDuration,updatedTime,teacherRowsMarkup} from '../teacher-dashboard.js';

function fixture(){const r=freshRecord({name:'Student',className:'X1-01',email:'student@example.com'});for(const p of r.plates){generateResult(p);for(const [sample,value] of Object.entries(p.result))confirmMeasurement(r,p.id,sample,{value:String(value),visible:value?'yes':'no'});}return r;}
test('dashboard accuracy counts confirmed VL4 presence/diameter pairs, with the existing tolerance',()=>{
 const r=fixture();assert.deepEqual(observationAccuracy(r),{correct:12,total:12});
 const p=r.plates[0];r.measurements[p.id].X.value=String(p.result.X+1);assert.equal(observationAccuracy(r).correct,12);
 r.measurements[p.id].X.value=String(p.result.X+1.1);r.measurements[p.id].Y.value='6';r.measurements[p.id].Z.visible='no';assert.deepEqual(observationAccuracy(r),{correct:9,total:12});
 r.measurements[p.id].X.confirmedAt=null;assert.deepEqual(observationAccuracy(r),{correct:9,total:11});
 const before=JSON.stringify(r);observationAccuracy(r);assert.equal(JSON.stringify(r),before);assert.deepEqual(observationAccuracy(freshRecord({})),{correct:0,total:0});
 const legacy=fixture();legacy.plates[0].result.Y=6;assert.deepEqual(observationAccuracy(legacy),{correct:12,total:12});
});
test('teacher overview uses saved active seconds and Hong Kong update times, with safe missing values',()=>{
 const r={timing:{1:60.2,2:67.7,3:-100,4:'bad',extra:Infinity}};assert.equal(activeDuration(r),'2 分 8 秒');assert.equal(activeDuration(r,'en'),'2 min 8 sec');assert.equal(activeDuration({}),'0 分 0 秒');
 assert.match(updatedTime('2026-11-28T16:05:00Z','en'),/29\/11\/2026.*0:05/);assert.equal(updatedTime('not a date'),'—');assert.equal(updatedTime(null),'—');
});
test('teacher rows are escaped, bilingual and read-only; status is separate from accuracy',()=>{
 const r=fixture();r.id='safe-id';r.profile.name='<img src=x onerror=alert(1)>';r.profile.email='a&b@example.com';r.timing={1:128};r.phase=3;
 const before=JSON.stringify(r),html=teacherRowsMarkup([r]);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img/);assert.match(html,/a&amp;b/);assert.match(html,/12 \/ 12/);assert.match(html,/階段 3/);assert.match(html,/data-view="safe-id"/);assert.match(html,/2 分 8 秒/);assert.equal(JSON.stringify(r),before);
 r.submittedAt='2026-11-29T00:00:00Z';assert.match(teacherRowsMarkup([r]),/待提交反思/);r.reflectionSubmittedAt=r.submittedAt;assert.match(teacherRowsMarkup([r],'en'),/Completed/);assert.match(teacherRowsMarkup([r],'en'),/View record/);assert.match(teacherRowsMarkup([]),/colspan="7"/);
});
