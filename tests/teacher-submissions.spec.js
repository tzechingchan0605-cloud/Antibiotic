import {test,expect} from '@playwright/test';
import {readFile,mkdir} from 'node:fs/promises';
import {freshRecord} from '../model.js';
import {CLOUD_ENDPOINT} from '../cloud-config.js';
import {collector,installIsolatedRoutes,login,APP_ORIGIN,ENDPOINT,TEACHER} from './fixtures/cloud-collector.mjs';
function submission(id,name='Submitted Student'){
 const r=freshRecord({name,className:'X1-03',email:'submitted@isolated.example'});r.id=id;r.version=17;r.inquirySaveVersion=12;r.savedAt=r.submittedAt='2026-12-01T01:00:00Z';r.answers.observation='THE SUBMITTED INQUIRY ANSWER';r.answers.reflection='PRIVATE UNSUBMITTED REFLECTION DRAFT';return r;
}
async function isolated(browser,service){const source=await readFile(new URL('../app.bundle.js',import.meta.url),'utf8'),bundle=source.replace(`var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`,`var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`);const context=await browser.newContext({baseURL:APP_ORIGIN});await installIsolatedRoutes(context,service,bundle);return context;}
test('view opens the loaded submitted cloud version without a second class request',async({browser})=>{
 const service=collector(),record=submission('submitted_cloud_record');service.records.set(record.id,record);const context=await isolated(browser,service),page=await context.newPage();let release;
 try{
  await page.goto('/');await login(page,{name:'Teacher',className:'Teacher',email:TEACHER});await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherRows [data-view]')).toHaveCount(1);const reads=service.listCalls.length;
  service.listGate=new Promise(resolve=>release=resolve);await page.locator('#teacherRows [data-view]').click();await expect(page.locator('#teacherDetail')).toBeVisible({timeout:1500});await expect(page.locator('#teacherReport')).toContainText(record.answers.observation);expect(service.listCalls.length).toBe(reads);
 }finally{release?.();await context.close();}
});

test('submitted filter excludes cloud drafts; teacher saves their exact submitted versions as real PDFs, including pending reflection, without local or cloud writes',async({browser})=>{
 test.setTimeout(90000);const service=collector(),pending=submission('submitted_pending_record'),complete=submission('submitted_final_record','Completed Student'),draft=submission('cloud_unsubmitted_draft','Unsubmitted Draft');complete.reflectionSubmittedAt='2026-12-01T01:05:00Z';complete.finalSaveVersion=15;complete.answers.reflection='THE ACTUAL FINAL SUBMITTED REFLECTION';draft.submittedAt=null;for(const r of [pending,complete,draft])service.records.set(r.id,r);const server=JSON.stringify([...service.records]),context=await isolated(browser,service),page=await context.newPage();
 const local=submission('local_legacy_record','LOCAL RECORD NOT A CLOUD SUBMISSION');delete local.schemaVersion;await page.addInitScript(value=>localStorage.setItem('vl4.antibiotics.records.v1',JSON.stringify([value])),local);
 try{
  await page.goto('/');await login(page,{name:'Teacher',className:'Teacher',email:TEACHER});await expect(page.locator('#teacherRows [data-view]')).toHaveCount(0);await expect(page.locator('#teacherRows')).not.toContainText(local.profile.name);await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherRows [data-view]')).toHaveCount(3);await page.locator('#teacherRecordScope').selectOption('submitted');await expect(page.locator('#teacherRows [data-view]')).toHaveCount(2);await expect(page.locator('#teacherRows')).not.toContainText(draft.profile.name);const storage=await page.evaluate(()=>({...localStorage})),reads=service.listCalls.length;await mkdir('artifacts/teacher-submissions',{recursive:true});
  for(const record of [pending,complete]){
   await page.locator(`[data-view="${record.id}"]`).click();await expect(page.locator('#teacherReport')).toContainText(record.answers.observation);await expect(page.locator('#teacherPDF')).toBeEnabled();await expect(page.locator('#teacherReport')).not.toContainText(pending.answers.reflection);await expect(page.locator('#teacherRecordVersion')).toHaveAttribute('data-submitted-version',String(record.reflectionSubmittedAt?record.finalSaveVersion:record.inquirySaveVersion));
   for(const lang of ['zh','en']){
    if(lang==='en')await page.locator('#teacherDialog [data-language]').click();const popupPromise=page.waitForEvent('popup');await page.locator('#teacherPDF').click();const popup=await popupPromise;await expect(popup.locator('.vl4-report')).toBeVisible();await expect(popup).toHaveTitle(`VL4_${record.profile.className}_${record.profile.name}`);await expect(popup.locator('body')).toContainText(record.id);await expect(popup.locator('.report-meta')).toContainText((lang==='en'?'Submitted version':'遞交版本')+'：'+String(record.reflectionSubmittedAt?record.finalSaveVersion:record.inquirySaveVersion));await expect(popup.locator('body')).not.toContainText(pending.answers.reflection);if(record.reflectionSubmittedAt)await expect(popup.locator('body')).toContainText(complete.answers.reflection);const bytes=await popup.pdf({path:`artifacts/teacher-submissions/${record.id}-${lang}.pdf`,format:'A4',printBackground:true});expect(bytes.subarray(0,5).toString()).toBe('%PDF-');expect(bytes.length).toBeGreaterThan(5000);await popup.close();
   }
   await page.locator('#teacherDialog [data-language]').click();
  }
  expect(service.listCalls.length).toBe(reads);service.failLaterPage=true;await page.locator('#refreshCloud').click();await expect(page.locator('#dashboardStatus')).toContainText('上次成功讀取');await expect(page.locator('#teacherRows [data-view]')).toHaveCount(2);await page.locator(`[data-view="${pending.id}"]`).click();await expect(page.locator('#teacherReport')).toContainText(pending.answers.observation);await expect(page.locator('#teacherPDF')).toBeEnabled();await page.setViewportSize({width:390,height:844});await page.locator('#teacherDetailTitle').scrollIntoViewIfNeeded();expect(await page.locator('#teacherDialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);await page.screenshot({path:'artifacts/teacher-submissions/submitted-report-mobile.png'});
  expect(service.saveAttempts).toBe(0);expect(JSON.stringify([...service.records])).toBe(server);expect(await page.evaluate(()=>({...localStorage}))).toEqual(storage);expect(service.blockedExternal).toEqual([]);
 }finally{await context.close();}
});
