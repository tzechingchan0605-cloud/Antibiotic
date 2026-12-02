import {expect} from '@playwright/test';
import {randomBytes} from 'node:crypto';
const MODULE = 'VL_BIO_ANTIBIOTICS';
const ENDPOINT = 'https://script.google.com/macros/s/VL4_ISOLATED_TEST/exec';
const GOOGLE_ORIGIN = 'https://script.google.com';
const APP_ORIGIN = 'http://127.0.0.1:4173';
const CURRENT = 'vl4.antibiotics.current.v1';
const RECORDS = 'vl4.antibiotics.records.v1';
const QUEUE = 'vl4.antibiotics.cloud.queue.v1';
const TEACHER = 'tzechingchan0605@gmail.com';
const READ_FAILURE = '全班讀取失敗；不能以部分本機資料匯出全班，請重試。';

// This fake collector exists only in this test's Node process. Every request to
// Google is fulfilled/aborted locally; test records never reach the live endpoint.
function collector() {
  return { records: new Map(), password: randomBytes(24).toString('base64url'),
    listCalls: [], authFailures: 0, saveAttempts: 0, failSaves: false,
    failLaterPage: false, saveGate: null, blockedExternal: [] };
}

function bridgeHTML(url, expired = false, capabilities = [], revision = '') {
  const parentOrigin = url.searchParams.get('parentOrigin');
  const channel = url.searchParams.get('channel');
  const handshake = url.searchParams.get('requestId');
  if (parentOrigin !== APP_ORIGIN || !/^[a-f0-9]{48}$/.test(channel || '') ||
      !/^[a-f0-9]{48}$/.test(handshake || '')) throw Error('INVALID_TEST_BRIDGE_PARAMETERS');
  return `<!doctype html><meta charset="utf-8"><title>Isolated VL4 mock bridge</title>
    <script>
      'use strict';
      const parentOrigin=${JSON.stringify(parentOrigin)}, channel=${JSON.stringify(channel)};
      const moduleId=${JSON.stringify(MODULE)}, target=window.top;
      window.addEventListener('message', async event => {
        const data=event.data;
        if(event.origin!==parentOrigin || event.source!==target || !data ||
          data.type!=='VL4_REQUEST' || data.channel!==channel || data.moduleId!==moduleId ||
          !/^[a-f0-9]{48}$/.test(data.requestId||'') || !['save','list','health','storageHealth'].includes(data.action))return;
        let response;
        if(${JSON.stringify(expired)}){target.postMessage({type:'VL4_RESPONSE',moduleId,channel,requestId:data.requestId,ok:false,code:'CLOUD_REQUEST_FAILED'},parentOrigin);return;}
        try{
          const fetched=await fetch('/vl4-isolated-api',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({action:data.action,payload:data.payload,channel,requestId:data.requestId,
              moduleId,parentOrigin})});
          response=await fetched.json();
        }catch{response={ok:false,code:'ISOLATED_NETWORK_FAILURE'};}
        target.postMessage({type:'VL4_RESPONSE',moduleId,channel,requestId:data.requestId,...response},parentOrigin);
      });
      target.postMessage({type:'VL4_READY',moduleId,channel,requestId:${JSON.stringify(handshake)},capabilities:${JSON.stringify(capabilities)},collectorRevision:${JSON.stringify(revision)}},parentOrigin);
    </script>`;
}

async function installIsolatedRoutes(context, service, bundle) {
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === APP_ORIGIN) {
      if (/^\/app\.bundle(?:\.[a-f0-9]{12})?\.js$/.test(url.pathname)) {
        await route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: bundle });
      } else await route.continue();
      return;
    }
    if (url.origin !== GOOGLE_ORIGIN) {
      service.blockedExternal.push(url.origin);
      await route.abort('blockedbyclient');
      return;
    }
    if (url.pathname === new URL(ENDPOINT).pathname) {
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: service.bridgeUnavailable ? '<!doctype html><meta charset="utf-8"><h1>Google 雲端硬碟</h1><p>抱歉，現時無法開啟該檔案。</p>' : bridgeHTML(url, service.expiredBridge, service.bridgeCapabilities||[], service.collectorRevision||'') });
      return;
    }
    if (url.pathname !== '/vl4-isolated-api' || request.method() !== 'POST') {
      service.blockedExternal.push(request.url());
      await route.abort('blockedbyclient');
      return;
    }
    const data = request.postDataJSON();
    if (data.parentOrigin !== APP_ORIGIN || data.moduleId !== MODULE ||
        !/^[a-f0-9]{48}$/.test(data.channel || '') || !/^[a-f0-9]{48}$/.test(data.requestId || '')) {
      throw Error('INVALID_TEST_API_ENVELOPE');
    }
    let response;
    if(data.action==='health'){service.healthCalls=(service.healthCalls||0)+1;response={ok:true,result:{ok:true,moduleId:MODULE,revision:service.collectorRevision,protocol:'json-rpc-v1',writeTest:'NOT_RUN'}};}
    else if(data.action==='storageHealth'){service.storageHealthCalls=(service.storageHealthCalls||0)+1;response={ok:true,result:service.storageStatus||{ok:true,indexAppendEditable:true,indexExistingEditable:null,payloadAppendEditable:true,capacityBand:'BELOW_10M_CELLS',writeTest:'NOT_RUN',answerCellsRead:false}};}
    else if (data.action === 'save') {
      service.saveAttempts++;
      if (service.saveGate) await service.saveGate;
      if (service.failSaves) { await route.abort('internetdisconnected'); return; }
      if(service.saveErrorCode){await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:false,code:service.saveErrorCode})});return;}
      const record = data.payload.record;
      if (record.moduleId !== MODULE || record.demo !== false || record.role === 'teacher' ||
          record.profile?.email?.toLowerCase() === TEACHER) {
        response = { ok: false, code: 'STUDENT_RECORD_REQUIRED' };
      } else {
        const stored = service.records.get(record.id);
        if (!stored || record.version > stored.version) service.records.set(record.id, structuredClone(record));
        response = { ok: true, result: { ok: true, saved: true, moduleId: MODULE,
          id: record.id, acceptedVersion: service.records.get(record.id).version } };
      }
    } else if (data.action === 'list') {
      const { password, cursor = '' } = data.payload;
      // Never capture passwords in the test's call history or output.
      service.listCalls.push({ cursor, authenticated: password === service.password });
      if (password !== service.password) {
        service.authFailures++;
        response = { ok: false, code: 'TEACHER_AUTH_FAILED' };
      } else if (cursor && service.failLaterPage) {
        response = { ok: false, code: 'ISOLATED_LATER_PAGE_FAILURE' };
      } else {
        const snapshot = cursor ? JSON.parse(Buffer.from(cursor, 'base64url').toString()) :
          { offset: 0, ids: [...service.records.keys()] };
        const ids = snapshot.ids.slice(snapshot.offset, snapshot.offset + 2);
        const offset = snapshot.offset + ids.length;
        const nextCursor = offset < snapshot.ids.length ?
          Buffer.from(JSON.stringify({ offset, ids: snapshot.ids })).toString('base64url') : null;
        response = { ok: true, result: { ok: true, records: ids.map(id => service.records.get(id)),
          snapshotCount: snapshot.ids.length, nextCursor, complete: !nextCursor } };
      }
    } else throw Error('INVALID_TEST_API_ACTION');
    if(data.action==='list'&&service.listGate){const gate=service.listGate;service.listGate=null;await gate;}
    await route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify(response) });
    if(data.action==='list')service.completedLists=(service.completedLists||0)+1;
  });
}

async function login(page, profile) {
  await expect(page.locator('#loginDialog')).toBeVisible();
  await page.locator('#profileName').fill(profile.name);
  await page.locator('#profileClass').fill(profile.className);
  await page.locator('#profileEmail').fill(profile.email);
  await page.locator('#loginForm button[type="submit"]').click();
}

const current = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), CURRENT);
const queued = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), QUEUE);

async function assertSynced(page, service, id, answer) {
  await expect.poll(() => service.records.get(id)?.answers?.observation).toBe(answer);
  await expect(page.locator('#cloudStatus')).toHaveAttribute('data-state', 'synced');
  expect(await queued(page)).toEqual([]);
}


export {MODULE,ENDPOINT,GOOGLE_ORIGIN,APP_ORIGIN,CURRENT,RECORDS,QUEUE,TEACHER,READ_FAILURE,collector,installIsolatedRoutes,login,current,queued,assertSynced};
