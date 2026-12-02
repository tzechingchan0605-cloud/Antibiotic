import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {freshRecord} from '../model.js';

test('restored collector is copied byte-for-byte from the selected historical release on desktop and mobile',async({browser})=>{
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write']}),page=await context.newPage(),original=execFileSync('git',['show','8a77543:google-apps-script/VL4-collector-single-file.gs'],{encoding:'utf8'});
 await context.route('https://script.google.com/**',r=>r.abort());
 try{await page.goto('/cloud-collector-update.html');await expect(page.locator('#copy')).toBeEnabled();await page.locator('#copy').click();expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(original);await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(await page.evaluate(()=>({...localStorage}))).toEqual({});}finally{await context.close();}
});

test('rollback startup and teacher viewing retain newer original answers, IDs, images, pending queues and unknown fields',async({page,context})=>{
 const r=freshRecord({name:'Existing newer student',className:'X1',email:'newer@isolated.example'});r.version=400;r.answers.observation='原有答案不可改寫';r.original={answers:{observation:'首次原答'},image:'data:image/png;base64,original'};r.inquirySaveVersion=390;r.finalSaveVersion=400;r.reflectionSupplement={originalSubmittedAt:'2026-12-01T01:00:00Z',unknown:'retain'};r.unknownNewerEvidence={first:[0,false,null],latest:'保留'};
 const saved={'vl4.antibiotics.records.v1':JSON.stringify([r]),'vl4.antibiotics.current.v1':JSON.stringify(r),'vl4.antibiotics.cloud.queue.v1':JSON.stringify([r]),'vl4.antibiotics.cloud.backups.v1':JSON.stringify([r])};
 await context.route('https://script.google.com/**',route=>route.abort());await page.addInitScript(saved=>{for(const [key,value] of Object.entries(saved))localStorage.setItem(key,value);},saved);
 await page.goto('/');await expect(page.locator('#loginDialog')).toBeVisible();expect(await page.evaluate(()=>({...localStorage}))).toEqual(saved);await page.locator('#loginDialog [data-language]').click();expect(await page.evaluate(()=>({...localStorage}))).toEqual(saved);await page.locator('#profileName').fill('Teacher');await page.locator('#profileClass').fill('Teacher');await page.locator('#profileEmail').fill('tzechingchan0605@gmail.com');await page.locator('#loginForm button[type=submit]').click();await expect(page.locator('#teacherRows [data-view]')).toHaveCount(1);await page.locator('#teacherRows [data-view]').click();await expect(page.locator('#teacherReport')).toContainText(r.answers.observation);expect(await page.evaluate(()=>({...localStorage}))).toEqual(saved);
});
