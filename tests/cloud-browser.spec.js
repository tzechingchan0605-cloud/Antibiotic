import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import ExcelJS from 'exceljs';
import { CLOUD_ENDPOINT } from '../cloud-config.js';
import {freshRecord} from '../model.js';

import {MODULE,ENDPOINT,GOOGLE_ORIGIN,APP_ORIGIN,CURRENT,RECORDS,QUEUE,TEACHER,READ_FAILURE,collector,installIsolatedRoutes,login,current,queued,assertSynced} from './fixtures/cloud-collector.mjs';

test('isolated Google-origin bridge collects independent desktop/mobile inquiries and authenticates every class export page', async ({ browser }) => {
  test.setTimeout(60000);
  const source = await readFile(new URL('../app.bundle.js', import.meta.url), 'utf8');
  const marker = `var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`;
  expect(source.split(marker)).toHaveLength(2);
  const bundle = source.replace(marker, `var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`);
  const config = await readFile(new URL('../cloud-config.js', import.meta.url), 'utf8');
  expect(config).toContain(`export const CLOUD_ENDPOINT = '${CLOUD_ENDPOINT}';`);
  const service = collector(), contexts = [], errors = [];
  let releaseFirstSave;
  service.saveGate = new Promise(resolve => { releaseFirstSave = resolve; });
  try {
    const desktopContext = await browser.newContext({ baseURL: APP_ORIGIN });
    const mobileContext = await browser.newContext({ baseURL: APP_ORIGIN,
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const teacherContext = await browser.newContext({ baseURL: APP_ORIGIN, acceptDownloads: true });
    contexts.push(desktopContext, mobileContext, teacherContext);
    for (const context of contexts) await installIsolatedRoutes(context, service, bundle);
    const desktop = await desktopContext.newPage(), mobile = await mobileContext.newPage(), teacher = await teacherContext.newPage();
    for (const page of [desktop, mobile, teacher]) page.on('pageerror', error => errors.push(error.message));

    await desktop.goto('/');
    const desktopProfile = { name: '桌面學生', className: 'S4X1-01', email: 'desktop@isolated.example' };
    await login(desktop, desktopProfile);
    await expect(desktop.locator('#cloudStatus')).toHaveAttribute('data-state', 'syncing');
    expect(service.records.size).toBe(0); // READY and iframe load did not acknowledge a save.
    releaseFirstSave();
    service.saveGate = null;
    await expect(desktop.locator('#cloudStatus')).toHaveAttribute('data-state', 'synced');
    const firstId = (await current(desktop)).id;
    const firstAnswer = '桌面探究：黴菌附近少或沒有可見細菌生長。';
    await desktop.locator('#observation').fill(firstAnswer);
    await desktop.locator('#orientationNext').click();
    await expect(desktop.locator('#phase-2')).toBeVisible();
    const imageBase64 = await desktop.evaluate(() => {
      const canvas = document.createElement('canvas'); canvas.width = 80; canvas.height = 40;
      const context = canvas.getContext('2d'); context.fillStyle = '#087b78'; context.fillRect(0, 0, 80, 40);
      context.fillStyle = '#fff'; context.fillRect(10, 10, 20, 20);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await desktop.locator('#setupPhoto').setInputFiles({ name: 'isolated-student-design.png', mimeType: 'image/png',
      buffer: Buffer.from(imageBase64, 'base64') });
    await expect.poll(() => desktop.evaluate(() => document.getElementById('setupCanvas').getContext('2d')
      .getImageData(500, 200, 1, 1).data[3])).toBe(255);
    await desktop.locator('#designDescription').fill('四個象限放置樣本及載體對照，保持距離。');
    await desktop.locator('#saveDesign').click();
    await assertSynced(desktop, service, firstId, firstAnswer);
    const firstImage = (await current(desktop)).design.image;
    expect(firstImage).toMatch(/^data:image\/png;base64,/);
    expect(service.records.get(firstId).design.image).toBe(firstImage);

    await mobile.goto('/');
    await login(mobile, { name: '手機學生', className: 'S4X2-02', email: 'mobile@isolated.example' });
    const mobileId = (await current(mobile)).id;
    const mobileAnswer = '手機探究：需要用對照判斷紙碟附近的可見生長。';
    await mobile.locator('#observation').fill(mobileAnswer);
    await assertSynced(mobile, service, mobileId, mobileAnswer);
    expect(await mobile.evaluate(key => JSON.parse(localStorage.getItem(key)).map(record => record.id), RECORDS)).toEqual([mobileId]);

    service.failSaves = true;
    const revisedMobile = mobileAnswer + ' 新的獨立平板有助比較一致性。';
    await mobile.locator('#observation').fill(revisedMobile);
    await expect(mobile.locator('#cloudStatus')).toHaveAttribute('data-state', 'error');
    expect(service.records.get(mobileId).answers.observation).toBe(mobileAnswer);
    expect((await queued(mobile))[0].answers.observation).toBe(revisedMobile);
    await expect(mobile.locator('#cloudStatus')).toContainText('本機備份仍保留');
    service.failSaves = false;
    await mobile.locator('#retryCloud').click();
    await assertSynced(mobile, service, mobileId, revisedMobile);

    await desktop.locator('#accountButton').click();
    await login(desktop, desktopProfile);
    const secondId = (await current(desktop)).id;
    expect(secondId).not.toBe(firstId);
    await expect(desktop.locator('#observation')).toHaveValue('');
    const secondAnswer = '同一電郵的第二次探究，保留自己的獨立紀錄。';
    await desktop.locator('#observation').fill(secondAnswer);
    await assertSynced(desktop, service, secondId, secondAnswer);
    expect(service.records.size).toBe(3);
    expect([...service.records.values()].filter(record => record.profile.email === desktopProfile.email)).toHaveLength(2);

    await teacher.goto('/');
    expect(await teacher.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), RECORDS)).toEqual([]);
    const downloads = [];
    teacher.on('download', download => downloads.push(download));
    await login(teacher, { name: '教師', className: 'S4', email: TEACHER });
    await expect(teacher.locator('#teacherDialog')).toBeVisible();
    expect(service.listCalls).toHaveLength(0);
    await expect(teacher.locator('#teacherRows')).not.toContainText('桌面學生');
    await teacher.locator('#refreshCloud').click();
    await expect(teacher.locator('#dashboardStatus')).toHaveText(READ_FAILURE);
    expect(service.listCalls).toHaveLength(0); // Teacher email alone cannot even invoke a class read.

    await teacher.locator('#teacherPassword').fill('wrong-isolated-password');
    await teacher.locator('#refreshCloud').click();
    await expect.poll(() => service.authFailures).toBe(1);
    await expect(teacher.locator('#dashboardStatus')).toHaveText(READ_FAILURE);
    await teacher.locator('#exportExcel').click();
    await expect.poll(() => service.authFailures).toBe(2);
    await expect(teacher.locator('#dashboardStatus')).toHaveText(READ_FAILURE);
    expect(downloads).toHaveLength(0);

    await teacher.locator('#teacherPassword').fill(service.password);
    const beforeRead = service.listCalls.length;
    await teacher.locator('#refreshCloud').click();
    await expect(teacher.locator('#dashboardStatus')).toHaveText('完整雲端讀取完成；已遞交探究 · 0');
    await expect(teacher.locator('#teacherRows [data-view]')).toHaveCount(3); // All authenticated cloud-saved progress is visible, even before submission.
    expect(service.listCalls.slice(beforeRead)).toHaveLength(2);
    expect(service.listCalls.slice(beforeRead).every(call => call.authenticated)).toBe(true);
    expect(service.listCalls.at(-1).cursor).not.toBe('');
    await expect(teacher.locator('#teacherPassword')).toHaveValue('');
    await expect(teacher.locator('#teacherDetail')).toBeHidden();

    await expect(teacher.locator('#exportLocal,#importRecords')).toHaveCount(0);
    const beforeExport = service.listCalls.length;
    const downloading = teacher.waitForEvent('download');
    await teacher.locator('#exportExcel').click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/全班學習紀錄\.xlsx$/);
    expect(service.listCalls.slice(beforeExport)).toHaveLength(2); // Export freshly rereads all pages.
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(await download.path());
    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual([
      '學生探究答案', '量度與計算', '教師評分', '評分準則', '操作事件紀錄', '裝置設計圖']);
    const answers = workbook.getWorksheet('學生探究答案');
    expect(answers.rowCount).toBe(4);
    expect(answers.getColumn(1).values.slice(2)).toEqual([firstId, mobileId, secondId]);
    const workbookText = JSON.stringify(answers.getSheetValues());
    expect(workbookText).toContain(firstAnswer);
    expect(workbookText).toContain(revisedMobile);
    expect(workbookText).toContain(secondAnswer);
    expect(workbook.getWorksheet('裝置設計圖').getImages()).toHaveLength(1);
    expect(JSON.stringify(workbook.model)).not.toContain(service.password);

    service.failLaterPage = true;
    const beforeFailedExport = service.listCalls.length;
    await teacher.locator('#exportExcel').click();
    await expect.poll(() => service.listCalls.length).toBe(beforeFailedExport + 2);
    await expect(teacher.locator('#dashboardStatus')).toContainText('上次成功讀取');
    await expect(teacher.locator('#teacherRows [data-view]')).toHaveCount(3);
    await expect(teacher.locator('#teacherDetail')).toBeHidden();
    expect(downloads).toHaveLength(1); // The earlier successful workbook only; no partial-class download.
    service.failLaterPage = false;

    const savesBeforeDemo = service.saveAttempts;
    await teacher.locator('#teacherDemo').click();
    await expect(teacher.locator('#demoBanner')).toBeVisible();
    await teacher.locator('#observation').fill('教師示範不應加入學生資料。');
    await teacher.locator('#teacherBack').click();
    await expect(teacher.locator('#teacherDialog')).toBeVisible();
    expect(service.saveAttempts).toBe(savesBeforeDemo);
    expect(service.records.size).toBe(3);
    expect(await teacher.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), RECORDS)).toEqual([]);
    expect(await teacher.evaluate(password => Object.values(localStorage).some(value => value.includes(password)), service.password)).toBe(false);
    expect(service.blockedExternal).toEqual([]);
    expect(errors).toEqual([]);
    expect(await readFile(new URL('../cloud-config.js', import.meta.url), 'utf8')).toBe(config);
  } finally {
    releaseFirstSave?.();
    await Promise.all(contexts.map(context => context.close()));
  }
});


test('refresh updates the open final report and late class replies cannot restore an older version',async({browser})=>{
 const source=await readFile(new URL('../app.bundle.js',import.meta.url),'utf8');const bundle=source.replace(`var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`,`var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`);
 const service=collector(),context=await browser.newContext({baseURL:APP_ORIGIN});await installIsolatedRoutes(context,service,bundle);
 const old=freshRecord({name:'Recovery test student',className:'X1-01',email:'recovery@isolated.example'});old.version=3;old.savedAt=old.submittedAt=old.reflectionSubmittedAt='2026-11-30T01:00:00Z';old.answers.reflection='OLDER SAVED ANSWER';service.records.set(old.id,old);
 const page=await context.newPage();try{
  await page.goto('/');await login(page,{name:'Teacher',className:'Teacher',email:TEACHER});await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherRows [data-view]')).toHaveCount(1);await page.locator('#teacherRows [data-view]').click();await expect(page.locator('#teacherReport')).toContainText('OLDER SAVED ANSWER');
  const final={...structuredClone(old),version:4,savedAt:'2026-11-30T01:10:00Z'};final.answers.reflection='FINAL SUBMITTED ANSWER';service.records.set(old.id,final);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherReport')).toContainText('FINAL SUBMITTED ANSWER');
  const clickLatest={...structuredClone(final),version:5};clickLatest.answers.reflection='FRESH VIEW WITHOUT MANUAL REFRESH';service.records.set(old.id,clickLatest);await page.locator('#teacherRows [data-view]').click();await expect(page.locator('#teacherReport')).toContainText('FINAL SUBMITTED ANSWER');await page.locator('#refreshCloud').click();await expect(page.locator('#teacherReport')).toContainText('FRESH VIEW WITHOUT MANUAL REFRESH');
  let release;service.listGate=new Promise(resolve=>release=resolve);const count=service.listCalls.length;await page.locator('#refreshCloud').click();await expect.poll(()=>service.listCalls.length).toBe(count+1);
  const newer={...structuredClone(final),version:6,savedAt:'2026-11-30T01:15:00Z'};newer.answers.reflection='LATEST CLOUD VERSION';service.records.set(old.id,newer);await page.locator('#refreshCloud').click();await expect(page.locator('#teacherReport')).toContainText('LATEST CLOUD VERSION');release();await expect.poll(()=>service.completedLists).toBe(count+2);await page.waitForTimeout(100);await expect(page.locator('#teacherReport')).toContainText('LATEST CLOUD VERSION');
  await page.locator('#closeTeacher').click();await login(page,{name:'Teacher',className:'Teacher',email:TEACHER});await expect(page.locator('#teacherDetail')).toBeHidden();await expect(page.locator('#teacherReport')).toBeEmpty();
  expect(service.saveAttempts).toBe(0);expect(service.blockedExternal).toEqual([]);
 }finally{await context.close();}
});
