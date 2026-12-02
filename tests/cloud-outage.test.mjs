import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudSync} from '../cloud-sync.js';
import {freshRecord} from '../model.js';
import {CLOUD_QUEUE_KEY,CLOUD_BACKUP_KEY,MODULE_ID} from '../cloud-config.js';

const endpoint = 'https://script.google.com/macros/s/isolated-outage-test/exec';
function storageMock() {
  const values = new Map();
  return {getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value)};
}
function record(id) {
  const value = freshRecord({name: 'Isolated fixture', className: 'X1-01', email: 'outage@test.example'});
  Object.assign(value,{id,version:1});
  value.answers.observation = `Original answer for ${id}`;
  return value;
}
function ack(value) {
  return {ok:true,saved:true,moduleId:MODULE_ID,id:value.id,acceptedVersion:value.version};
}

for(const code of ['CLOUD_BRIDGE_TIMEOUT','CLOUD_REQUEST_TIMEOUT','CLOUD_SEND_FAILED','CLOUD_BRIDGE_RECONNECTED','CLOUD_BRIDGE_LOAD_FAILED']) {
  test(`${code} stops after one connection attempt and preserves every queued inquiry and backup`, async () => {
    const storage = storageMock(), calls = [], values = [record('outage_student_01'),record('outage_student_02'),record('outage_student_03')];
    const sync = createCloudSync({endpoint,storage,autoFlush:false,retryBaseMs:60000,
      transport:{save:async value=>{calls.push(value.id);throw Error(code);}}});
    try {
      for(const value of values)await sync.enqueue(value);
      const before = [CLOUD_QUEUE_KEY,CLOUD_BACKUP_KEY].map(key=>storage.getItem(key));
      await assert.rejects(sync.flush(),new RegExp(code));
      assert.deepEqual(calls,[values[0].id]);
      assert.deepEqual([CLOUD_QUEUE_KEY,CLOUD_BACKUP_KEY].map(key=>storage.getItem(key)),before);
      assert.equal(sync.pendingCount,values.length);
      assert.equal(sync.state.error,code);
      assert(values.every(value=>!sync.isConfirmed(value)));
    } finally {sync.dispose();}
  });
}

test('a connection failure retains unacknowledged inquiries and a later flush saves them without resending confirmed ones', async () => {
  const storage = storageMock(), calls = [], values = [record('outage_student_01'),record('outage_student_02'),record('outage_student_03')];
  let unavailable = true;
  const sync = createCloudSync({endpoint,storage,autoFlush:false,retryBaseMs:60000,
    transport:{save:async value=>{calls.push(value.id);if(unavailable&&value.id===values[1].id)throw Error('CLOUD_REQUEST_TIMEOUT');return ack(value);}}});
  try {
    for(const value of values)await sync.enqueue(value);
    const backup = storage.getItem(CLOUD_BACKUP_KEY);
    await assert.rejects(sync.flush(),/CLOUD_REQUEST_TIMEOUT/);
    assert.deepEqual(calls,values.slice(0,2).map(value=>value.id));
    assert.deepEqual(JSON.parse(storage.getItem(CLOUD_QUEUE_KEY)),values.slice(1));
    assert.equal(storage.getItem(CLOUD_BACKUP_KEY),backup);
    assert.equal(sync.isConfirmed(values[0]),true);
    unavailable = false;
    await sync.flush();
    assert.deepEqual(calls,[values[0].id,values[1].id,values[1].id,values[2].id]);
    assert.equal(sync.pendingCount,0);
    assert(values.every(value=>sync.isConfirmed(value)));
    assert.equal(storage.getItem(CLOUD_BACKUP_KEY),backup);
  } finally {sync.dispose();}
});

test('a record validation failure continues to other inquiries and keeps the rejected original queued', async () => {
  const storage = storageMock(), calls = [], values = [record('rejected_student_01'),record('healthy_student_02'),record('healthy_student_03')];
  const sync = createCloudSync({endpoint,storage,autoFlush:false,retryBaseMs:60000,
    transport:{save:async value=>{calls.push(value.id);if(value.id===values[0].id)throw Error('STUDENT_RECORD_REQUIRED');return ack(value);}}});
  try {
    for(const value of values)await sync.enqueue(value);
    const backup = storage.getItem(CLOUD_BACKUP_KEY);
    await assert.rejects(sync.flush(),/STUDENT_RECORD_REQUIRED/);
    assert.deepEqual(calls,values.map(value=>value.id));
    assert.deepEqual(JSON.parse(storage.getItem(CLOUD_QUEUE_KEY)),[values[0]]);
    assert.equal(storage.getItem(CLOUD_BACKUP_KEY),backup);
    assert.equal(sync.isConfirmed(values[0]),false);
    assert(values.slice(1).every(value=>sync.isConfirmed(value)));
  } finally {sync.dispose();}
});
