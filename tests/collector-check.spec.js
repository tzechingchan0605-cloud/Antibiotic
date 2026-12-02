import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const origin='http://127.0.0.1:4173';
const source=await readFile(new URL('../google-apps-script/VL4_Check.gs',import.meta.url),'utf8');
test('read-only diagnostic can be copied on desktop/mobile without invoking a collector or changing student storage',async({browser})=>{
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write']}),requests=[];
 await context.route('**/*',route=>{const url=new URL(route.request().url());requests.push(url);return url.origin===origin?route.continue():route.abort('blockedbyclient');});
 await context.addInitScript(()=>localStorage.setItem('vl4.antibiotics.records.v1','original isolated student storage'));
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto('/cloud-check.html');await expect(page.locator('#copy')).toBeEnabled();const before=await page.evaluate(()=>({...localStorage}));await expect(page.locator('#code')).toHaveValue(source);await page.locator('#copy').click();await expect(page.locator('#status')).toContainText('Copied');expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(source);
  await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await expect(page.locator('body')).toContainText('Keep the original Code.gs');await expect(page.locator('body')).toContainText('No deployment');expect(await page.evaluate(()=>({...localStorage}))).toEqual(before);expect(requests.every(u=>u.origin===origin)).toBe(true);expect(requests.some(u=>/cloud-sync|app.bundle|\/exec/.test(u.pathname))).toBe(false);expect(errors).toEqual([]);
 }finally{await context.close();}
});
for(const corrupt of [false,true])test(`diagnostic copy rejects ${corrupt?'corrupt source':'missing file'} without modifying saved records`,async({page})=>{
 await page.route('**/google-apps-script/VL4_Check.gs*',r=>r.fulfill({status:corrupt?200:404,contentType:'text/plain',body:corrupt?source+'\n// altered content':'not found'}));await page.goto('/cloud-check.html');const before=await page.evaluate(()=>({...localStorage}));await expect(page.locator('#status')).toContainText('Could not load');await expect(page.locator('#copy')).toBeDisabled();expect(await page.evaluate(()=>({...localStorage}))).toEqual(before);
});
