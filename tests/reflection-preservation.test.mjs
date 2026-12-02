import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {backendMock} from './fixtures/apps-script.mjs';
import {freshRecord} from '../model.js';

// Exercise the editable service even before the generated collectors are rebuilt.
const collector = await readFile(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8');
const service = await readFile(new URL('../google-apps-script/reflection-service.gs', import.meta.url), 'utf8');
const source = collector.split('// Authoritative recovery operations.')[0] + service;
const password = 'a-test-only-long-password-123';
const plain = value => JSON.parse(JSON.stringify(value));
const snapshot = backend => plain([...backend.sheets].map(([name, sheet]) => [name, sheet.rows]));

function record(id = 'preserve_student_01', email = 'preserve@school.edu.hk') {
  const value = freshRecord({name: '保存測試', className: 'X1', email});
  Object.assign(value, {id, version: 9, submittedAt: '2026-10-01T02:03:04.000Z', phase: 4, unlocked: 4});
  value.answers = {...value.answers, observation: '  原本答案\n保留空格  ', reflection: ' 尚未提交的草稿 ', customAnswer: {raw: ['x', 0, false]}};
  value.design = {image: 'data:image/png;base64,' + 'a'.repeat(85000), description: '原圖', saved: true};
  value.original = {capturedAt: '2026-09-30T01:00:00.000Z', answers: plain(value.answers), design: plain(value.design), unknownOriginal: {retain: true}};
  value.measurements = {'plate-1': {X: {value: '19.0', first: {value: '18.0'}, last: {value: '19.0'}, revisions: [{previous: {value: '18.0'}, next: {value: '19.0'}}]}}};
  value.plates[0].operations.push({type: 'original_operation', at: value.submittedAt, custom: [0, '']});
  value.plates[0].result = {X: 19, Y: 0, Z: 27, C: 0};
  value.events = [{type: 'original_event', at: value.submittedAt, phase: 3, details: {raw: 'original'}}];
  value.timing = {1: 23.4, 2: 100, 3: 321, 4: 45};
  value.unknownResearchEvidence = {nested: [{value: 'retain verbatim'}], zero: 0, empty: ''};
  return value;
}

function lookup(backend,value){
 const found=backend.context.lookupReflectionRecovery(value.profile);
 return found.selection?found:backend.context.chooseReflectionRecovery(found.token,backend.context.digest_(backend.context.recoveryProfileKey(value.profile)));
}

function stored(backend, id) {
  return plain(backend.context.listRecords(password, '', 25).records.find(value => value.id === id));
}

test('lookup and selection never write research records, payloads or grades', () => {
  const backend = backendMock(source), value = record();
  backend.context.saveRecord(value);
  const before = snapshot(backend), flushes = backend.flushes;
  const matched = lookup(backend, value);
  assert.equal(matched.selection.record.id, value.id);
  assert.deepEqual(snapshot(backend), before);
  assert.equal(backend.flushes, flushes);
});

test('supplement preserves every unrelated field, raw text, original snapshots and existing chunk history', () => {
  const backend = backendMock(source), value = record(), peer = record('preserve_peer_0002', 'peer@school.edu.hk');
  backend.context.saveRecord(value);
  backend.context.saveRecord(peer);
  const initialChunks = plain(backend.sheets.get('VL4_PayloadChunks').rows);
  const matched = lookup(backend, value), text = '  補交答案\n選擇、繁殖及遺傳。  ';
  const result = plain(backend.context.submitReflectionRecovery(matched.token, value.id, value.version, text, true, 'a'.repeat(32)));
  const updated = result.record;
  const expected = {...plain(value), answers: {...value.answers, reflection: text}};
  const unrelated = {...updated};
  for (const key of ['reflectionSubmittedAt', 'savedAt', 'version', 'finalSaveVersion', 'reflectionSupplement', 'events']) delete unrelated[key];
  for (const key of ['reflectionSubmittedAt', 'savedAt', 'version', 'finalSaveVersion', 'reflectionSupplement', 'events']) delete expected[key];
  assert.deepEqual(unrelated, expected);
  assert.equal(updated.answers.reflection, text);
  assert.equal(updated.reflectionSupplement.previousReflection, value.answers.reflection);
  assert.equal(updated.reflectionSupplement.originalSubmittedAt, value.submittedAt);
  assert.deepEqual(updated.events.slice(0, -1), value.events);
  assert.equal(updated.events.at(-1).type, 'reflection_supplemented');
  assert.equal(updated.version, value.version + 1);
  assert.equal(updated.finalSaveVersion, updated.version);
  assert.deepEqual(stored(backend, peer.id), peer);
  assert.deepEqual(plain(backend.sheets.get('VL4_PayloadChunks').rows.slice(0, initialChunks.length)), initialChunks);

  const after = snapshot(backend);
  const retry = backend.context.submitReflectionRecovery(matched.token, value.id, value.version, 'different retry text', true, 'a'.repeat(32));
  assert.equal(retry.alreadyCompleted, true);
  assert.deepEqual(plain(retry.record), updated);
  backend.context.saveRecord({...value, version: updated.version});
  backend.context.saveRecord(value);
  assert.throws(() => backend.context.saveRecord({...value, version: updated.version + 1}), /RECORD_PROTECTED/);
  assert.deepEqual(snapshot(backend), after);
});

test('a changed record version or a different inquiry cannot receive a matched supplement', () => {
  const backend = backendMock(source), value = record(), peer = record('preserve_peer_0002', 'peer@school.edu.hk');
  backend.context.saveRecord(value);
  backend.context.saveRecord(peer);
  const matched = lookup(backend, value);
  const newer = {...value, version: value.version + 1, unknownResearchEvidence: {latest: 'retain'}};
  backend.context.saveRecord(newer);
  const before = snapshot(backend);
  assert.throws(() => backend.context.submitReflectionRecovery(matched.token, value.id, value.version, 'text', true, 'a'.repeat(32)), /RECORD_CHANGED/);
  assert.throws(() => backend.context.submitReflectionRecovery(matched.token, peer.id, peer.version, 'text', true, 'a'.repeat(32)), /REFLECTION_REQUEST_INVALID/);
  assert.deepEqual(snapshot(backend), before);
  assert.deepEqual(stored(backend, value.id), newer);
});

test('interrupted supplement writes retain the last readable record and retries add one event only', () => {
  for (const failAt of [1, 2]) {
    const backend = backendMock(source), value = record();
    backend.context.saveRecord(value);
    const matched = lookup(backend, value), flush = backend.context.SpreadsheetApp.flush;
    let calls = 0;
    backend.context.SpreadsheetApp.flush = () => {
      flush();
      if (++calls === failAt) throw Error('SIMULATED_STORAGE_FAILURE');
    };
    assert.throws(() => backend.context.submitReflectionRecovery(matched.token, value.id, value.version, 'safe reflection', true, 'a'.repeat(32)), failAt===1?/SAVE_CHUNKS_FLUSH_ERROR/:/SAVE_INDEX_FLUSH_ERROR/);
    backend.context.SpreadsheetApp.flush = flush;
    const readable = stored(backend, value.id);
    assert.deepEqual(readable.original, value.original);
    assert.deepEqual(readable.measurements, value.measurements);
    if (failAt === 1) assert.deepEqual(readable, value);
    const retry = backend.context.submitReflectionRecovery(matched.token, value.id, value.version, 'safe reflection', true, 'a'.repeat(32));
    assert.equal(retry.record.version, value.version + 1);
    assert.equal(retry.record.events.filter(event => event.type === 'reflection_supplemented').length, 1);
    assert.deepEqual(plain(retry.record.original), value.original);
  }
});

test('blank imported scores preserve old marks, numeric zero updates them, and imports leave research data untouched', () => {
  const backend = backendMock(source), value = record(), peer = record('preserve_peer_0002', 'peer@school.edu.hk');
  backend.context.saveRecord(value);
  backend.context.saveRecord(peer);
  const researchBefore = snapshot(backend);
  const entry = {id: value.id, rubricVersion: 4, state: 'graded', total: 23, manual: {observation: 2, reflection: 7}};
  backend.context.importTeacherAssessments(password, [entry, {...entry, id: peer.id, total: 10}]);
  const peerAssessment = stored(backend, peer.id).teacherAssessment;
  backend.context.importTeacherAssessments(password, [{...entry, state: 'ungraded', total: null, manual: {observation: null, reflection: null, hypothesis: 1}}]);
  let assessment = stored(backend, value.id).teacherAssessment;
  assert.equal(assessment.state, 'graded');
  assert.equal(assessment.total, 23);
  assert.deepEqual(assessment.manual, {observation: 2, reflection: 7, hypothesis: 1});
  assert.deepEqual(stored(backend, peer.id).teacherAssessment, peerAssessment);
  backend.context.importTeacherAssessments(password, [{...entry, total: 0, manual: {observation: 0, reflection: null}}]);
  assessment = stored(backend, value.id).teacherAssessment;
  assert.equal(assessment.total, 0);
  assert.deepEqual(assessment.manual, {observation: 0, reflection: 7, hypothesis: 1});
  assert.deepEqual(snapshot(backend).filter(([name]) => name !== 'VL4_Grades'), researchBefore);
  const beforeInvalid = snapshot(backend);
  assert.throws(() => backend.context.importTeacherAssessments(password, [{...entry, total: 999}]), /GRADE_IMPORT_INVALID/);
  assert.throws(() => backend.context.importTeacherAssessments(password, [{...entry, manual: {constructor: 0}}]), /GRADE_IMPORT_INVALID/);
  assert.deepEqual(snapshot(backend), beforeInvalid);
});

test('historical student-supplied assessments are never treated as authenticated teacher marks', () => {
  const backend = backendMock(source), value = record();
  value.teacherAssessment = {state: 'graded', total: 29, manual: {observation: 2, reflection: 8}};
  // Simulate an old payload saved before the public writer rejected server fields.
  backend.context.writeRecordLocked_(value);
  const before = snapshot(backend), matched = lookup(backend, value);
  assert.equal(matched.selection.scoreComplete, false);
  assert.equal(matched.selection.reason, 'provisional');
  assert.equal(matched.selection.record.teacherAssessment, undefined);
  assert.equal(stored(backend, value.id).teacherAssessment, undefined);
  assert.deepEqual(snapshot(backend), before);
  backend.context.importTeacherAssessments(password, [{id: value.id, rubricVersion: 4, state: 'ungraded', total: null, manual: {observation: null, reflection: null}}]);
  const assessment = stored(backend, value.id).teacherAssessment;
  assert.equal(assessment.state, 'ungraded');
  assert.equal(assessment.total, null);
  assert.deepEqual(assessment.manual, {observation: null, reflection: null});
  assert.deepEqual(snapshot(backend).filter(([name]) => name !== 'VL4_Grades'), before);
});
