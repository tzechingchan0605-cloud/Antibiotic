import {test,expect} from '@playwright/test';
import {readFile,mkdir} from 'node:fs/promises';
import {CLOUD_ENDPOINT} from '../cloud-config.js';
import {collector,installIsolatedRoutes,login,current,queued,APP_ORIGIN,ENDPOINT,TEACHER} from './fixtures/cloud-collector.mjs';

async function isolated(browser,service,mobile=false){
 const source=await readFile(new URL('../app.bundle.js',import.meta.url),'utf8');
 // Speed up only this mocked outage, never the deployed timeout.
 const bundle=source.replace(`var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`,`var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`).replace('var REQUEST_TIMEOUT = 45e3;','var REQUEST_TIMEOUT = 700;');
 expect(bundle).toContain('var REQUEST_TIMEOUT = 700;');
 const context=await browser.newContext({baseURL:APP_ORIGIN,...(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{})});
 await installIsolatedRoutes(context,service,bundle);return context;
}

test('inaccessible Google error page preserves two answers and login retry recovers the same ID into cloud teacher progress without a new inquiry',async({browser})=>{
 const service=collector();service.bridgeUnavailable=true;
 const context=await isolated(browser,service,true),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('/');await login(page,{name:'Two-answer test',className:'X1-01',email:'two@isolated.example'});
  await page.locator('#observation').fill('FIRST ANSWER: less growth near mould');await page.locator('#orientationNext').click();await page.locator('#reason').fill('SECOND ANSWER: diffusion can inhibit visible growth');
  await expect.poll(async()=>(await queued(page))[0]?.answers?.reason).toBe('SECOND ANSWER: diffusion can inhibit visible growth');
  const id=(await current(page)).id;await expect(page.locator('#cloudErrorDetail')).toHaveAttribute('data-code','CLOUD_BRIDGE_TIMEOUT');await expect(page.locator('#cloudRecordReceipt')).toHaveAttribute('data-state','pending');expect(service.records.size).toBe(0);expect(service.saveAttempts).toBe(0);
  await expect(page.locator('#cloudStatus')).toHaveAttribute('data-state','syncing');await expect(page.locator('#cloudErrorDetail')).toBeVisible();await expect(page.locator('#cloudErrorDetail')).toHaveAttribute('data-code','CLOUD_BRIDGE_TIMEOUT');await expect(page.locator('#cloudEndpointCheck')).toHaveAttribute('href',ENDPOINT);await mkdir('artifacts/saving-retry',{recursive:true});await page.screenshot({path:'artifacts/saving-retry/mobile-sync-failure.png'});await page.reload();await expect(page.locator('#loginDialog')).toBeVisible();await expect(page.locator('#loginCloudErrorDetail')).toHaveAttribute('data-code','CLOUD_BRIDGE_TIMEOUT');await expect(page.locator('#loginRetryCloud')).toBeVisible();await expect(page.locator('#openReflectionRecovery')).toBeHidden();
  const before=await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/records|current|backups/.test(k))));
  let release;service.saveGate=new Promise(r=>release=r);service.bridgeUnavailable=false;await page.locator('#loginRetryCloud').click();await expect.poll(()=>service.saveAttempts).toBe(1);expect(service.records.size).toBe(0);await expect(page.locator('#loginCloudStatus')).not.toHaveAttribute('data-state','synced');release();service.saveGate=null;
  await expect(page.locator('#loginCloudStatus')).toHaveAttribute('data-state','synced');await expect(page.locator('#loginCloudErrorDetail')).toBeHidden();expect(await queued(page)).toEqual([]);expect([...service.records.keys()]).toEqual([id]);expect(service.records.get(id).answers.observation).toBe('FIRST ANSWER: less growth near mould');expect(service.records.get(id).answers.reason).toBe('SECOND ANSWER: diffusion can inhibit visible growth');expect(service.records.get(id).submittedAt).toBeNull();
  expect(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/records|current|backups/.test(k))))).toEqual(before);
  await login(page,{name:'Teacher',className:'Teacher',email:TEACHER});await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherRows [data-view]')).toHaveCount(1);await expect(page.locator('#teacherCloudCounts')).toContainText('雲端已保存 1');await expect(page.locator('#teacherRows')).toContainText('未遞交草稿');
  const saves=service.saveAttempts,cloudBefore=JSON.stringify([...service.records]),storageBefore=await page.evaluate(()=>({...localStorage}));
  await page.locator(`[data-view="${id}"]`).click();await expect(page.locator('#teacherReport')).toContainText(service.records.get(id).answers.reason);await expect(page.locator('#teacherDetailTitle')).toHaveText('雲端已保存草稿（未遞交）');await expect(page.locator('#teacherPDF')).toBeDisabled();
  const reads=service.listCalls.length;await page.locator('#teacherRecordScope').selectOption('submitted');await expect(page.locator('#teacherRows [data-view]')).toHaveCount(0);await page.locator('#teacherRecordScope').selectOption('all');await page.locator(`[data-view="${id}"]`).click();await page.locator('#teacherDialog [data-language]').click();await expect(page.locator('#teacherDetailTitle')).toHaveText('Cloud-saved draft (not submitted)');expect(service.listCalls.length).toBe(reads);expect(service.saveAttempts).toBe(saves);expect(JSON.stringify([...service.records])).toBe(cloudBefore);expect(await page.evaluate(()=>({...localStorage}))).toEqual(storageBefore);await page.screenshot({path:'artifacts/saving-retry/mobile-cloud-progress.png'});expect(service.blockedExternal).toEqual([]);expect(errors).toEqual([]);
  expect(await page.locator('#teacherDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }finally{await context.close();}
});

test('latest-answer receipt turns pending immediately on editing and waits for its own cloud acknowledgment',async({browser})=>{
 const service=collector(),context=await isolated(browser,service),page=await context.newPage();let release;
 try{
  await page.goto('/');await expect(page.locator('#loginCloudStatus')).toContainText('目前沒有待傳紀錄');await login(page,{name:'Receipt test',className:'X1',email:'receipt@isolated.example'});await expect(page.locator('#cloudRecordReceipt')).toHaveAttribute('data-state','synced');
  const id=(await current(page)).id;service.saveGate=new Promise(r=>release=r);await page.locator('#observation').fill('A new unacknowledged answer');await expect(page.locator('#cloudRecordReceipt')).toHaveAttribute('data-state','pending');await expect(page.locator('#cloudRecordReceipt')).not.toContainText('已獲雲端確認保存');await expect.poll(async()=>(await queued(page))[0]?.answers.observation).toBe('A new unacknowledged answer');expect(service.records.get(id).answers.observation).not.toBe('A new unacknowledged answer');release();service.saveGate=null;await expect(page.locator('#cloudRecordReceipt')).toHaveAttribute('data-state','synced');expect(service.records.get(id).answers.observation).toBe('A new unacknowledged answer');await expect(page.locator('#cloudRecordReceipt')).toHaveAttribute('data-record-id',id);
 }finally{release?.();await context.close();}
});
