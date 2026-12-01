import { test, expect } from '@playwright/test';

// Functional tests must never submit synthetic student records to production.
test.beforeEach(async ({ context }) => {
  await context.route('https://script.google.com/**', route => route.abort('blockedbyclient'));
});
import { mkdir, stat, readFile } from 'node:fs/promises';
import {collector,installIsolatedRoutes,ENDPOINT,APP_ORIGIN} from './fixtures/cloud-collector.mjs';
import {CLOUD_ENDPOINT} from '../cloud-config.js';

const RECORDS = 'vl4.antibiotics.records.v1';
const CURRENT = 'vl4.antibiotics.current.v1';
const DATA_KEYS = [RECORDS, CURRENT, 'vl4.antibiotics.cloud.queue.v1',
  'vl4.antibiotics.cloud.backups.v1', 'vl4.antibiotics.cloud.confirmations.v1'];
const SAMPLES = ['X', 'Y', 'Z', 'C'];
const PROFILE = { name: '陳小明', className: 'S4X1-05', email: 'student@school.edu.hk' };

test.beforeAll(async () => { await mkdir('artifacts', { recursive: true }); });
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

async function login(page, profile = PROFILE) {
  await expect(page.locator('#loginDialog')).toBeVisible();
  await page.locator('#profileName').fill(profile.name);
  await page.locator('#profileClass').fill(profile.className);
  await page.locator('#profileEmail').fill(profile.email);
  await page.locator('#loginForm button[type="submit"]').click();
}

async function current(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) || 'null'), CURRENT);
}

async function records(page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) || '[]'), RECORDS);
}

async function storageSnapshot(page) {
  return page.evaluate(keys => Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), DATA_KEYS);
}

async function assertNoOverflow(page) {
  const sizes = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(sizes.scroll).toBeLessThanOrEqual(sizes.width + 1);
}

async function screenshot(page, path) {
  // A clicked control may be recreated by rendering; omit incidental focus rings
  // from review screenshots without changing focus behavior in the application.
  await page.evaluate(() => document.activeElement?.blur());
  await page.screenshot({ path, fullPage: true });
}

async function planInvestigation(page, { wrongAnswers = false, guidance = false } = {}) {
  await expect(page.locator('#phase-1')).toBeVisible();
  await expect(page.getByLabel('你的初步觀察', { exact: true })).toBeVisible();
  await expect(page.locator('#inference, #comparison, #backgroundCards')).toHaveCount(0);
  await expect(page.locator('#historyFigure')).toContainText('清晰區');
  await expect(page.locator('#historyFigure')).toContainText('（沒有可見細菌生長的區域）');
  await expect(page.locator('#historyFigure marker, #historyFigure [marker-end]')).toHaveCount(0);
  const leaders = await page.locator('#historyFigure .history-label-lines path').evaluateAll(paths => paths.map(path => path.getAttribute('d')));
  expect(leaders).toHaveLength(3);
  for (const path of leaders) expect(path).toMatch(/^M[\d.]+ [\d.]+H[\d.]+/);
  await page.locator('#observation').fill('黴菌附近少或沒有可見細菌菌落。');
  await page.locator('#orientationNext').click();
  await expect(page.locator('#phase-2')).toBeVisible();
  await expect(page.locator('#phase-2 .design-stack > .card .card-kicker')).toHaveText([
    '01 · 假說建立器', '02 · 公平測試', '03 · 實驗前提', '04 · 對照組設計', '05 · 實驗裝置設計'
  ]);
  await expect(page.locator('#controlPrediction, #otherHypothesis, #backupRecords')).toHaveCount(0);
  await page.locator('#prediction').selectOption('X_Z');
  await page.locator('#largestPrediction').selectOption('na');
  await expect(page.locator('#largestNASuffix')).toBeVisible();
  await expect(page.locator('#largestSuffix')).toBeHidden();
  await page.locator('#largestPrediction').selectOption('Z');
  await expect(page.locator('#largestSuffix')).toBeVisible();
  await page.locator('#reason').fill('不同樣本可能抑制這株細菌的可見生長，需要比較才知道。');
  await page.locator('[data-group="iv"][data-variable="sample"]').click();
  await page.locator('[data-group="dv"][data-variable="zone"]').click();
  for (const value of ['disc', 'medium', 'strain', 'distribution', 'preparation']) {
    await page.locator(`[data-group="cv"][data-variable="${value}"]`).click();
  }
  for (const value of ['distribution', 'sterile', 'sameConditions']) {
    await page.locator(`[data-multi="assumptions"][value="${value}"]`).check();
  }
  await page.locator('#controlPlan').fill('相同紙碟載體但不含抗生素，保持相同種類的細菌、培養基及觀察條件。');
  await page.locator('#designDescription').fill('X、Y、Z 及空白對照分別放於四個象限，遠離邊緣並保持間距；每片平板相同。');
  await page.locator('#saveDesign').click();
  await expect(page.locator('#designStatus')).not.toBeEmpty();
  await expect(page.locator('#repeatChoice')).toHaveCount(0);
  await expect(page.locator('#plannedReplicates')).not.toHaveAttribute('placeholder');
  await expect(page.locator('#plannedReplicateReason')).not.toHaveAttribute('placeholder');
  expect(await page.locator('#plannedReplicates option').evaluateAll(options=>options.map(o=>o.value).filter(Boolean))).toEqual(Array.from({length:20},(_,i)=>String(i+1)));
  await page.locator('#plannedReplicates').selectOption('2');
  await page.locator('#plannedReplicateReason').fill('用兩片新平板初步比較一致性，同一圈重讀不算獨立重複。');
  if (wrongAnswers) {
    await page.locator('#prediction').selectOption('none');
    await page.locator('#largestPrediction').selectOption('na');
    await page.locator('[data-group="iv"][data-variable="sample"]').click();
    await page.locator('[data-group="iv"][data-variable="zone"]').click();
    await page.locator('[data-group="dv"][data-variable="zone"]').click();
    await page.locator('[data-group="dv"][data-variable="strain"]').click();
    for (const value of ['disc', 'medium', 'strain', 'distribution', 'preparation']) {
      await page.locator(`[data-group="cv"][data-variable="${value}"]`).click();
    }
    await page.locator('[data-group="cv"][data-variable="zone"]').click();
    for (const value of ['distribution', 'sterile', 'sameConditions']) {
      await page.locator(`[data-multi="assumptions"][value="${value}"]`).uncheck();
    }
    await page.locator('[data-multi="assumptions"][value="death"]').check();
  }
  if(guidance){
    const description=await page.locator('#designDescription').inputValue();
    await page.locator('#designDescription').fill('');
    await page.locator('#saveDesign').click();
    await expect(page.locator('#toast')).toHaveText('請先繪畫、上載圖片或填寫文字設計，再按「儲存裝置設計」。');
    await expect(page.locator('#designDescription')).toBeFocused();
    await page.locator('#designDescription').fill(description+' ');
    await page.locator('#designNext').click();
    await expect(page.locator('#toast')).toHaveText('請先按「儲存裝置設計」，再繼續。');
    await expect(page.locator('#saveDesign')).toBeFocused();
    const box=await page.locator('#saveDesign').boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(page.viewportSize().height);
    await page.locator('#saveDesign').click();
    await page.locator('[data-group="iv"][data-variable="sample"]').click();
    await page.locator('#designNext').click();
    await expect(page.locator('#iv button').first()).toBeFocused();
    await expect(page.locator('#toast')).toHaveText('請完成所有必填回答；不用猜中參考答案。');
    await page.locator('[data-group="iv"][data-variable="sample"]').click();
    for(const v of ['distribution','sterile','sameConditions'])await page.locator(`[data-multi="assumptions"][value="${v}"]`).uncheck();
    await page.locator('#designNext').click();
    await expect(page.locator('[data-multi="assumptions"]').first()).toBeFocused();
    for(const v of ['distribution','sterile','sameConditions'])await page.locator(`[data-multi="assumptions"][value="${v}"]`).check();
  }
  await page.locator('#designNext').click();
  await expect(page.locator('#phase-3')).toBeVisible();
}

async function preparePlate(page, index) {
  // The three independent plates share one incubation. Plate 1 is always
  // prepared through the actual pointer controls; later plates may be automated.
  if (!(await current(page)).plates.every(plate => plate.completed)) {
    await prepareFirstPlate(page);
    for (const later of [1, 2]) {
      await page.locator(`[data-auto="${later}"]`).click();
      await expect(page.locator(later === 1 ? '[data-plate="2"]' : '#setTemperature')).toBeEnabled();
    }
    await incubatePreparedPlates(page);
  }
  await page.locator(`[data-plate="${index}"]`).click();
  await expect.poll(async () => (await current(page))?.plates[index]?.completed,
    { timeout: 15000 }).toBe(true);
  const plate = (await current(page)).plates[index];
  await expect(page.locator('#measurementRows input[data-reading="X"]')).toBeEnabled();
  await expect(page.locator('.reading-table th[data-i18n="diameter"]')).toHaveText(/清晰區的總直徑|Total clear-zone diameter/);
  await expect(page.locator('[data-note]')).toHaveCount(0);
  await expect(page.locator('.reading-table thead th')).toHaveCount(3);
  for (const sample of SAMPLES) {
    await page.locator(`#measurementRows [data-visible="${sample}"]`).selectOption(
      ['X', 'Z'].includes(sample) ? 'yes' : 'no');
    await page.locator(`#measurementRows [data-reading="${sample}"]`).fill(
      Number(plate.result[sample]).toFixed(1));
  }
  await page.locator('[data-reading="Y"]').press('Enter');
  await expect(page.locator('[data-reading="Z"]')).toBeFocused();
  await page.locator('#confirmReadings').click();
  await expect(page.locator('[data-reading="Y"]')).toHaveValue('0.0');
  await expect(page.locator('[data-reading="C"]')).toHaveValue('0.0');
  await expect.poll(async () => {
    const state = await current(page);
    return SAMPLES.every(sample => Boolean(state?.measurements[plate.id]?.[sample]?.confirmedAt));
  }).toBe(true);
  const confirmed=await current(page);
  const pending=confirmed.plates.some(other=>other.id!==plate.id&&!SAMPLES.every(sample=>confirmed.measurements[other.id]?.[sample]?.confirmedAt));
  if(pending){
    await expect.poll(()=>page.locator('#plateTabs').evaluate(tabs=>{const r=tabs.getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight;})).toBe(true);
    expect(confirmed.plates[index].id).toBe(plate.id);
  }else await expect(page.locator('#confirmReadings')).toBeInViewport();
  await expect(page.locator('#measurementStatus')).toHaveText(/讀數已確認，請為其他瓊脂板作量度與記錄（如有）。|Readings confirmed. Measure and record the other agar plates, if any remain./);

  return plate.result;
}

async function clickSVG(page, x, y) {
  await page.locator('#plateSVG').scrollIntoViewIfNeeded();
  const point = await svgScreenPoint(page, 'plateSVG', x, y);
  await page.mouse.click(point.x, point.y);
}

async function labelAndInoculate(page) {
  await page.locator('#flipPlate').click();
  await expect(page.locator('#selectMarker')).toBeEnabled();
  await page.locator('#selectMarker').click();
  await clickSVG(page, 200, 200);
  await expect(page.locator('#quadrantLabels')).toBeVisible();
  for (const [quadrant, sample] of Object.entries({ NW: 'X', NE: 'Y', SW: 'Z', SE: 'C' })) {
    await page.locator(`#quadrantLabels [data-quadrant="${quadrant}"]`).selectOption(sample);
  }
  await expect(page.locator('#flipPlate')).toBeEnabled();
  await page.locator('#flipPlate').click();
  await expect(page.locator('#selectDropper')).toBeEnabled();
  await page.locator('#selectDropper').click();
  await page.locator('#bacteriaBottle').click();
  await expect(page.locator('#toolCursor')).toHaveAttribute('data-loaded', 'true');
  await clickSVG(page, 200, 200);
  await expect(page.locator('#selectSpreader')).toBeEnabled();
}

async function spreadByRotation(page) {
  if (!(await page.locator('#selectSpreader').getAttribute('class'))?.includes('selected')) {
    await page.locator('#selectSpreader').click();
  }
  for (let angle = 0; angle < 180; angle += 30) {
    if (await page.locator('#selectTweezers').isEnabled()) break;
    if (angle) {
      await page.locator('#rotateRight').click();
      await page.locator('#rotateRight').click();
    }
    await dragSVG(page, 'plateSVG', [200, 50], [200, 350], 60);
  }
  await expect(page.locator('#selectTweezers')).toBeEnabled();
}

async function placeDiscs(page) {
  // Labels rotate with the plate. Convert each labelled centre to screen
  // coordinates after the alcohol and lamp cycle for each disc.
  const rotation = Number(await page.locator('#plateSVG').getAttribute('data-rotation'));
  const angle = rotation * Math.PI / 180;
  for (const [sample, position] of Object.entries({ X: [130, 130], Y: [270, 130], Z: [130, 270], C: [270, 270] })) {
    await page.locator('#selectTweezers').click();
    await page.locator('#alcoholBeaker').click();
    await page.locator('#alcoholLamp').click();
    await page.locator(`#discTray [data-tray-disc="${sample}"]`).click();
    const [x, y] = position.map(coordinate => coordinate - 200);
    await clickSVG(page, 200 + x * Math.cos(angle) - y * Math.sin(angle),
      200 + x * Math.sin(angle) + y * Math.cos(angle));
    await expect(page.locator(`#discTray [data-tray-disc="${sample}"]`)).toBeDisabled();
  }
  await expect(page.locator('#sealPlate')).toBeEnabled();
}

async function prepareFirstPlate(page) {
  await page.locator('[data-plate="0"]').click();
  await labelAndInoculate(page);
  await spreadByRotation(page);
  await placeDiscs(page);
  await expect(page.locator('#sealPlate')).toBeEnabled();
  await page.locator('#sealPlate').click();
  await expect(page.locator('[data-plate="1"]')).toBeEnabled();
}

async function incubatePreparedPlates(page) {
  await expect(page.locator('#setTemperature')).toBeEnabled();
  await page.locator('#setTemperature').click();
  await page.locator('#setDuration').click();
  await expect(page.locator('#incubate')).toBeEnabled();
  await page.locator('#incubate').click();
  await expect(page.locator('#measurementRows input[data-reading="X"]')).toBeEnabled({ timeout: 15000 });
}

async function analyseInvestigation(page, { beforeSubmit } = {}) {
  await page.locator('#experimentNext').click();
  await expect(page.locator('#phase-4')).toBeVisible();
  await expect(page.locator('[data-i18n="meanNote"]')).toHaveCount(0);
  await expect(page.locator('[data-i18n="mean"]')).toHaveText(/清晰區的總直徑平均值計算|Mean clear-zone total diameter calculation/);
  await expect(page.locator('#submitInquiry')).toHaveText('觀看學習重點以回答反思題目 →');
  await expect(page.locator('#submitInquiry .submit-reflection-emphasis')).toHaveText('回答反思題目');
  await expect(page.locator('#submitInquiry .submit-reflection-emphasis')).toHaveCSS('color','rgb(185, 28, 28)');
  await page.locator('#submitInquiry').screenshot({path:'artifacts/teacher-dashboard/reflection-button-zh.png'});
  await expect(page.locator('#mean-C').locator('..')).toContainText(/C（對照）|C \(control\)/);
  const state = await current(page);
  for (const sample of SAMPLES) {
    const mean = (state.plates.reduce((sum, plate) =>
      sum + Number(state.measurements[plate.id][sample].value), 0) / 3).toFixed(1);
    await page.locator(`[data-mean="${sample}"]`).fill(mean);
  }
  await expect(page.locator('#studentGraph,#graphInputs,#confirmGraph,#extensionCard')).toHaveCount(0);
  await page.locator('#submitInquiry').click();
  await expect(page.locator('#submitDialog')).toBeHidden();
  await expect(page.locator('#zoneMeaning input').first()).toBeFocused();
  for(const [id,value] of Object.entries({zoneMeaning:'inhibition',zoneDiameterMeaning:'extent',repeatPurpose:'consistency',repeatVariation:'check',controlPurpose:'baseline'}))await page.locator(`input[name="${id}"][value="${value}"]`).check();
  await page.locator('[data-multi="effectiveSamples"][value="X"]').check();await page.locator('[data-multi="effectiveSamples"][value="Z"]').check();
  for(const [id,value] of Object.entries({rank1:'Z',rank2:'X',rank3:'na',rank4:'na'}))await page.locator('#'+id).selectOption(value);
  if (beforeSubmit) await beforeSubmit();
  await page.locator('#submitInquiry').click();
  await expect(page.locator('#submitDialog')).toBeVisible();
  await page.locator('#confirmSubmit').click();
  await expect(page.locator('#learningSection')).toBeVisible();
  await expect(page.locator('#learningContent')).not.toContainText('學習重溫備註');
  await expect(page.locator('#learningContent')).toContainText('過度或不當使用抗生素');
  await expect(page.locator('#learningContent')).toContainText('具抗生素抗性的則較容易存活、繁殖並遺傳抗藥性特徵');
  await expect(page.locator('#learningContent')).toContainText('原有抗生素的效果可能下降；不必完全佔據群落。');
  await expect(page.locator('.reflection-card [data-i18n="reflection"]')).toHaveText('學習反思');
  await expect(page.locator('#originalSummary > b')).toHaveText('你的實驗結果：');
  await expect(page.locator('#originalSummary table tbody tr')).toHaveCount(3);
  await expect(page.locator('#originalSummary')).not.toContainText('假說建立器');
  await expect(page.locator('#originalSummary')).not.toContainText('原始研究');
  await expect(page.locator('#reflectionFields')).toContainText('持續使用該抗生素後，它的效果可能如何改變？');
  await expect(page.locator('[data-i18n="learning"]')).toHaveCSS('font-size','25.6px');
}

test('student completes an evidence-based inquiry, preserves language-independent data, and exports bilingual PDFs', async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant-HK');
  await login(page);
  await screenshot(page, 'artifacts/vl4-desktop-context.png');
  await planInvestigation(page);
  const first = await preparePlate(page, 0);

  // Revisions must retain the first reading and keep the generated observation fixed.
  await page.locator('[data-reading="X"]').fill((first.X + 0.3).toFixed(1));
  await page.locator('#confirmReadings').click();
  let saved = await current(page);
  expect(saved.measurements['plate-1'].X.first.value).toBe(first.X.toFixed(1));
  expect(saved.measurements['plate-1'].X.value).toBe((first.X + 0.3).toFixed(1));
  expect(saved.measurements['plate-1'].X.revisions).toHaveLength(1);
  expect(saved.plates[0].result).toEqual(first);

  // Settle answer debouncing; switching the interface must not record a student edit.
  await page.waitForTimeout(500);
  const beforeLanguage = await storageSnapshot(page);
  await page.locator('.topbar [data-language]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('[data-reading="X"]')).toHaveValue((first.X + 0.3).toFixed(1));
  await page.waitForTimeout(500);
  expect(await storageSnapshot(page)).toEqual(beforeLanguage);
  await page.locator('.topbar [data-language]').click();
  await page.waitForTimeout(500);
  expect(await storageSnapshot(page)).toEqual(beforeLanguage);

  await preparePlate(page, 1);
  await preparePlate(page, 2);
  await page.locator('[data-plate="0"]').click();
  expect((await current(page)).plates[0].result).toEqual(first);
  await screenshot(page, 'artifacts/vl4-desktop-lab.png');
  await analyseInvestigation(page);
  saved = await current(page);
  expect(saved.original.answers.prediction).toBe('X_Z');
  expect(saved.original.answers.largestPrediction).toBe('Z');
  expect(saved.original.plannedReplicates).toBe(2);
  expect(saved.answers.plannedReplicates).toBe('2');
  expect(saved.actualReplicates).toBe(3);
  expect(saved.plates.filter(plate => plate.completed)).toHaveLength(3);
  expect(saved.plates[0].result).toEqual(first);
  await expect(page.locator('#prediction')).toBeDisabled();
  await expect(page.locator('#observation')).toBeDisabled();
  await expect(page.locator('#downloadPDF')).toBeDisabled();

  await page.locator('#saveReflection').click();
  await expect(page.locator('#toast')).toHaveText('請先完成學習反思，再按「儲存並提交學習反思」。');
  await expect(page.locator('#reflection')).toBeFocused();
  await page.locator('#reflection').fill('我保留部分樣本能抑制生長的假說：X、Z 三次均有圈而對照沒有。我原建議兩次，實際三次有助比較變異，但仍不能保證全部細菌死亡或最佳治療。');
  await page.locator('#saveReflection').click();
  await expect(page.locator('#reflection')).toBeDisabled();
  await expect(page.locator('#downloadPDF')).toBeEnabled();
  saved = await current(page);
  expect(saved.submittedAt).toBeTruthy();
  expect(saved.reflectionSubmittedAt).toBeTruthy();
  expect(saved.original.answers.observation).toContain('黴菌附近');
  const activeSeconds = Object.values(saved.timing).reduce((sum, value) => sum + value, 0);
  expect(activeSeconds).toBeGreaterThan(0);
  expect(activeSeconds).toBeLessThan(120);

  for (const [lang, name] of [['zh-Hant-HK', 'zh'], ['en', 'en']]) {
    if (name === 'en') await page.locator('.topbar [data-language]').click();
    const popupPromise = page.waitForEvent('popup');
    await page.locator('#downloadPDF').click();
    const popup = await popupPromise;
    await expect(popup.locator('.vl4-report')).toBeVisible();
    await expect(popup.locator('html')).toHaveAttribute('lang', lang);
    await expect(popup).toHaveTitle(`VL4_${saved.profile.className}_${saved.profile.name}`);
    await expect(popup.locator('body')).toContainText('黴菌附近少或沒有可見細菌菌落。');
    await expect(popup.locator('body')).toContainText(saved.id);
    if (name === 'en') await expect(popup.locator('body')).toContainText('Your original research plan');
    else await expect(popup.locator('body')).toContainText('你的原始研究計劃');
    const path = `artifacts/vl4-student-${name}.pdf`;
    await popup.pdf({ path, format: 'A4', printBackground: true });
    expect((await stat(path)).size).toBeGreaterThan(5000);
    await popup.close();
  }
  await assertNoOverflow(page);
  expect(errors).toEqual([]);
});

async function svgScreenPoint(page, id, x, y) {
  return page.evaluate(({ id, x, y }) => {
    const point = new DOMPoint(x, y).matrixTransform(document.getElementById(id).getScreenCTM());
    return { x: point.x, y: point.y };
  }, { id, x, y });
}

async function dragSVG(page, id, from, to, steps = 8) {
  await page.locator('#' + id).scrollIntoViewIfNeeded();
  const start = await svgScreenPoint(page, id, ...from);
  const finish = await svgScreenPoint(page, id, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(finish.x, finish.y, { steps });
  await page.mouse.up();
}

test('manual preparation uses vertical strokes and labelled plate coordinates before shared incubation', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/');
  await login(page);
  await planInvestigation(page);
  await expect(page.locator('[data-plate="1"]')).toBeDisabled();
  await expect(page.locator('[data-auto="0"]')).toHaveCount(0);
  await labelAndInoculate(page);
  await expect(page.locator('#assistSpread')).toBeHidden();
  await page.locator('#selectSpreader').click();
  await dragSVG(page, 'plateSVG', [200, 80], [200, 320], 48);
  let state = await current(page);
  const baseline = state.plates[0].coverage;
  expect(baseline.length).toBeGreaterThan(0);
  await dragSVG(page, 'plateSVG', [324, 76], [324, 324]);
  state = await current(page);
  expect(state.plates[0].rotation).toBeCloseTo(90, 1);
  expect(state.plates[0].coverage).toEqual(baseline);
  await dragSVG(page, 'plateSVG', [200, 80], [200, 320], 48);
  state = await current(page);
  expect(state.plates[0].coverage.length).toBeGreaterThan(baseline.length);
  expect(state.plates[0].result).toBeNull();
  await expect(page.locator('#selectTweezers')).toBeDisabled();
  await expect(page.locator('#incubate')).toBeDisabled();
  // Return to zero, then perform the six rotated vertical strokes needed for
  // an even lawn. No assistance or direct state mutation is used on plate 1.
  for (let i = 0; i < 6; i++) await page.locator('#rotateLeft').click();
  await spreadByRotation(page);
  await placeDiscs(page);
  state = await current(page);
  expect((await current(page)).plates[0].discPositions).toEqual({
    X: { x: 130, y: 130 }, Y: { x: 270, y: 130 }, Z: { x: 130, y: 270 }, C: { x: 270, y: 270 },
  });
  const resultsBefore = (await current(page)).plates.map(plate => plate.result);
  await page.locator('#sealPlate').click();
  await expect(page.locator('[data-plate="1"]')).toBeEnabled();
  await expect(page.locator('#incubate')).toBeDisabled();
  expect((await current(page)).plates.map(plate => plate.result)).toEqual(resultsBefore);
  await page.locator('[data-auto="1"]').click();
  await expect(page.locator('[data-plate="2"]')).toBeEnabled();
  await page.locator('[data-auto="2"]').click();
  await incubatePreparedPlates(page);
  await page.locator('[data-plate="0"]').click();
  const fixed = (await current(page)).plates[0].result;
  await dragSVG(page, 'plateSVG', [75, 355], [105, 325]);
  await page.waitForTimeout(500);
  state = await current(page);
  expect(state.events.some(event => event.type === 'ruler_moved')).toBe(true);
  expect(state.plates[0].result).toEqual(fixed);
});

test('completion gates reject missing data and invalid Enter readings while complete incorrect answers remain submitable', async ({ page }) => {
  test.setTimeout(90000);
  const service=collector(),source=await readFile(new URL('../app.bundle.js',import.meta.url),'utf8');await installIsolatedRoutes(page.context(),service,source.replace(`var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`,`var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`));
  await page.goto('/');
  await login(page);
  await page.locator('#orientationNext').click();
  await expect(page.locator('#phase-1')).toBeVisible();
  await expect(page.locator('#observation')).toBeFocused();
  await expect(page.locator('#toast')).toBeVisible();
  await planInvestigation(page, { wrongAnswers: true });
  await page.locator('#experimentNext').click();
  await expect(page.locator('#phase-3')).toBeVisible();
  await expect(page.locator('[data-reading="X"]')).toBeDisabled();
  const first = await preparePlate(page, 0);
  await page.locator('[data-reading="X"]').fill(first.X.toFixed(1));
  await page.locator('#experimentNext').click();
  await expect(page.locator('#toast')).toHaveText('讀數已填寫，請按「確認／更新本瓊脂板讀數」，再繼續。');
  await expect(page.locator('#confirmReadings')).toBeFocused();
  await expect(page.locator('[data-i18n="measureDefinition"]')).toHaveText('量度並記錄清晰區的總直徑（mm）');
  await expect(page.locator('#neutralRuler')).toHaveCount(0);
  await page.locator('[data-visible="Y"]').selectOption('');
  await page.locator('[data-reading="Y"]').fill('0');
  await page.locator('#confirmReadings').click();
  await expect(page.locator('[data-visible="Y"]')).toBeFocused();
  await expect(page.locator('#toast')).toHaveText('請先選擇紙碟外是否有可見清晰區（有／沒有）。');
  await page.locator('[data-reading="Y"]').press('Enter');
  await expect(page.locator('[data-visible="Y"]')).toBeFocused();
  await page.locator('[data-reading="Y"]').fill('18');
  await page.locator('[data-visible="Y"]').selectOption('no');
  await expect(page.locator('[data-reading="Y"]')).toHaveValue('0');
  await expect.poll(async () => (await current(page)).measurements['plate-1'].Y.value).toBe('0');
  for (const invalid of ['', '-0.1', '6.01']) {
    await page.locator('[data-reading="X"]').fill(invalid);
    await page.locator('[data-reading="X"]').press('Enter');
    await expect(page.locator('[data-reading="X"]')).toBeFocused();
    await expect(page.locator('#phase-3')).toBeVisible();
  }
  await page.locator('[data-reading="X"]').fill(first.X.toFixed(1));
  await page.locator('[data-reading="X"]').press('Enter');
  await expect(page.locator('[data-reading="Y"]')).toBeFocused();
  await page.locator('[data-reading="C"]').press('Enter');
  await expect(page.locator('#confirmReadings')).toBeFocused();
  await page.locator('#confirmReadings').click();
  await preparePlate(page, 1);
  await preparePlate(page, 2);
  await analyseInvestigation(page, { beforeSubmit: async () => {
    for(const invalid of ['', '-0.1', '40.01']){
      await page.locator('[data-mean="X"]').fill(invalid);
      await page.locator('[data-mean="X"]').press('Enter');
      await expect(page.locator('[data-mean="X"]')).toBeFocused();
    }
    for(const [input,rounded] of [['6.01','6.0'],['6.25','6.3'],['6','6.0']]){
      await page.locator('[data-mean="X"]').fill(input);
      await page.locator('[data-mean="X"]').press('Enter');
      await expect(page.locator('[data-mean="X"]')).toHaveValue(rounded);
      await expect(page.locator('[data-mean="Y"]')).toBeFocused();
      await expect.poll(async()=>(await current(page)).means.X).toBe(rounded);
    }
    await page.locator('[data-mean="C"]').press('Enter');
    await expect(page.locator('#zoneMeaning input').first()).toBeFocused();
    await page.locator('input[name="zoneMeaning"][value="death"]').check();
    await page.locator('input[name="zoneDiameterMeaning"][value="treatment"]').check();
    await page.locator('input[name="repeatPurpose"][value="guarantee"]').check();
    await page.locator('input[name="repeatVariation"][value="delete"]').check();
    await page.locator('input[name="controlPurpose"][value="same"]').check();
  } });
  const state = await current(page);
  expect(state.submittedAt).toBeTruthy();
  expect(state.original.answers.prediction).toBe('none');
  expect(state.original.answers.largestPrediction).toBe('na');
  expect(state.original.answers.iv).toEqual(['zone']);
  expect(state.original.answers.assumptions).toEqual(['death']);
  expect(state.answers.zoneMeaning).toBe('death');
  expect(state.means.X).toBe('6.0');
  expect(state.graph.values).toEqual({});
  await page.locator('#accountButton').click();
  await login(page, { name: '教師', className: 'S4', email: 'tzechingchan0605@gmail.com' });
  await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator(`[data-view="${state.id}"]`)).toBeVisible();
  await page.locator(`[data-view="${state.id}"]`).click();
  await expect(page.locator('#teacherReport')).toContainText('直徑最大就是最佳治療');
});

test('new MC questions and selected conclusion are required, bilingual, and lock after submission', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/');
  await login(page);
  await planInvestigation(page);
  for (let i = 0; i < 3; i++) await preparePlate(page, i);
  await analyseInvestigation(page, { beforeSubmit: async () => {
    await expect(page.locator('#analysisFields fieldset')).toHaveCount(6);
    await expect(page.locator('#analysisFields textarea')).toHaveCount(0);
    await expect(page.locator('#analysisFields .question-number')).toHaveText(['1','2','3','4','5','6']);
    await expect(page.locator('#controlPurpose legend')).not.toContainText('生長');
    await expect(page.locator('#rank3 option[value="na"],#rank4 option[value="na"]')).toHaveCount(2);
    const samples=page.locator('[data-multi="effectiveSamples"]');await expect(samples).toHaveCount(5);await expect(page.locator('[data-multi="effectiveSamples"][value="C"]')).toBeVisible();
    await page.locator('[data-multi="effectiveSamples"][value="X"]').uncheck();await page.locator('[data-multi="effectiveSamples"][value="Z"]').uncheck();await page.locator('#submitInquiry').click();await expect(page.locator('#submitDialog')).toBeHidden();await expect(samples.first()).toBeFocused();
    await page.locator('[data-multi="effectiveSamples"][value="none"]').check();await page.locator('[data-multi="effectiveSamples"][value="X"]').check();await expect(page.locator('[data-multi="effectiveSamples"][value="none"]')).not.toBeChecked();await page.locator('[data-multi="effectiveSamples"][value="Z"]').check();
    await page.locator('#rank4').selectOption('');
    await page.locator('#submitInquiry').click();
    await expect(page.locator('#submitDialog')).toBeHidden();
    await expect(page.locator('#rank4')).toBeFocused();
    const missingRank=await page.locator('#rank4').boundingBox();expect(missingRank.y).toBeGreaterThanOrEqual(0);expect(missingRank.y+missingRank.height).toBeLessThanOrEqual(page.viewportSize().height);
    await page.locator('#rank4').selectOption('na');
    await page.waitForTimeout(500);
    const before=await storageSnapshot(page);
    await page.locator('.topbar [data-language]').click();
    await expect(page.locator('#controlPurpose legend')).toContainText('main role of C');
    await expect(page.locator('#rank4')).toHaveValue('na');
    await expect(page.locator('input[name="zoneMeaning"][value="inhibition"]')).toBeChecked();
    await page.waitForTimeout(500);
    expect(await storageSnapshot(page)).toEqual(before);
    await assertNoOverflow(page);
    await screenshot(page,'artifacts/vl4-analysis-desktop-en.png');
    await page.locator('.topbar [data-language]').click();
    await page.setViewportSize({width:390,height:844});
    await assertNoOverflow(page);
    await screenshot(page,'artifacts/vl4-analysis-mobile-zh.png');
  } });
  const state=await current(page);
  expect(state.analysisVersion).toBe(2);
  expect(state.submittedAt).toBeTruthy();
  expect(state.answers.effectiveSamples).toEqual(['X','Z']);
  expect(state.answers.rank1).toBe('Z');
  await expect(page.locator('#rank1')).toBeDisabled();
  await expect(page.locator('input[name="zoneMeaning"][value="inhibition"]')).toBeDisabled();
  await expect(page.locator('#learningContent')).toContainText('清晰區如何形成');
  await page.locator('#learningSection').scrollIntoViewIfNeeded();
  await page.screenshot({path:'artifacts/vl4-learning-mobile-zh.png'});
});

test('account changes and reloads start blank inquiries without merging records for the same email', async ({ page }) => {
  await page.goto('/');
  await login(page);
  await page.locator('#observation').fill('第一位學生的原始觀察');
  await page.waitForTimeout(500);
  const firstId = (await current(page)).id;
  await page.locator('#accountButton').click();
  await expect(page.locator('#profileName')).toHaveValue('');
  await expect(page.locator('#profileEmail')).toHaveValue('');
  await login(page, { name: '另一位同學', className: 'S4X1-06', email: 'other@school.edu.hk' });
  const secondId = (await current(page)).id;
  expect(secondId).not.toBe(firstId);
  await expect(page.locator('#observation')).toHaveValue('');
  await page.locator('#accountButton').click();
  await login(page);
  const thirdId = (await current(page)).id;
  expect(new Set([firstId, secondId, thirdId]).size).toBe(3);
  const saved = await records(page);
  expect(saved.filter(record => record.profile.email === PROFILE.email)).toHaveLength(2);
  expect(saved.find(record => record.id === firstId).answers.observation).toBe('第一位學生的原始觀察');
  await page.locator('.topbar [data-language]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.reload();
  await expect(page.locator('#loginDialog')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hant-HK');
  await expect(page.locator('#profileName')).toHaveValue('');
  await expect(page.locator('#profileEmail')).toHaveValue('');
  await expect(page.locator('#main')).toBeHidden();
  expect((await records(page)).map(record => record.id)).toEqual(saved.map(record => record.id));
});

test('teacher demonstration operates without creating student records or upload snapshots', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/');
  await login(page);
  await page.locator('#accountButton').click();
  const before = await storageSnapshot(page);
  await login(page, { name: '教師', className: 'S4', email: 'tzechingchan0605@gmail.com' });
  await expect(page.locator('#teacherDialog')).toBeVisible();
  await page.locator('#teacherDemo').click();
  await expect(page.locator('#demoBanner')).toBeVisible();
  await planInvestigation(page);
  await prepareFirstPlate(page);
  await page.locator('[data-auto="1"]').click();
  await expect(page.locator('[data-plate="2"]')).toBeEnabled();
  await page.locator('[data-auto="2"]').click();
  await incubatePreparedPlates(page);
  await page.waitForTimeout(500);
  await page.locator('.topbar [data-language]').click();
  await page.waitForTimeout(500);
  expect(await storageSnapshot(page)).toEqual(before);
  await page.locator('#teacherBack').click();
  await expect(page.locator('#teacherDialog')).toBeVisible();
  expect(await storageSnapshot(page)).toEqual(before);
});

test('360px mobile supports manual preparation, later automatic plates and measurement without overflow', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await assertNoOverflow(page);
  const language = page.locator('#loginDialog [data-language]');
  await language.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await screenshot(page, 'artifacts/vl4-mobile-login-en.png');
  await language.click();
  await login(page);
  await assertNoOverflow(page);
  await planInvestigation(page);
  await assertNoOverflow(page);
  await preparePlate(page, 0);
  await assertNoOverflow(page);
  await page.locator('#plateSVG').scrollIntoViewIfNeeded();
  await screenshot(page, 'artifacts/vl4-mobile-lab.png');
  const plate = await page.locator('#plateSVG').boundingBox();
  expect(plate.width).toBeLessThanOrEqual(328);
  const button = await page.locator('#selectSpreader').boundingBox();
  expect(button.height).toBeGreaterThanOrEqual(44);
  const fixed = (await current(page)).plates[0].result;
  await page.locator('#toggleZoom').click();
  await expect(page.locator('#plateSVG')).not.toHaveAttribute('viewBox', '0 0 400 460');
  await assertNoOverflow(page);
  await page.locator('#rulerSample').selectOption('Z');
  await page.locator('#plateSVG').scrollIntoViewIfNeeded();
  await screenshot(page, 'artifacts/vl4-mobile-measurement.png');
  expect((await current(page)).plates[0].result).toEqual(fixed);
  await page.locator('#toggleZoom').click();
  await expect(page.locator('#plateSVG')).toHaveAttribute('viewBox', '0 0 400 460');
  await page.locator('.topbar [data-language]').click();
  await assertNoOverflow(page);
  await expect(page.locator('[data-reading="Y"]')).toHaveValue('0.0');
});

test('damaged local student records are retained instead of silently overwritten', async ({ page }) => {
  const damaged = '{"student_data":"preserve this damaged backup"';
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value),
    { key: RECORDS, value: damaged });
  await page.goto('/');
  await login(page);
  await page.locator('#observation').fill('資料損壞時的新回答不得覆蓋舊紀錄。');
  await page.waitForTimeout(500);
  expect(await page.evaluate(key => localStorage.getItem(key), RECORDS)).toBe(damaged);
  await expect(page.locator('#localStatus')).not.toBeEmpty();
  await expect(page.locator('#cloudStatus')).not.toHaveAttribute('data-state', 'synced');
});

test('missing design answers and unsaved setup guide students to the relevant control',async({page})=>{
 await page.goto('/');await login(page);await planInvestigation(page,{guidance:true});
});


test('final submission waits for its own cloud acknowledgment and recovers after an offline reload',async({browser})=>{
 test.setTimeout(120000);const service=collector();const source=await readFile(new URL('../app.bundle.js',import.meta.url),'utf8');const bundle=source.replace(`var CLOUD_ENDPOINT = ${JSON.stringify(CLOUD_ENDPOINT)};`,`var CLOUD_ENDPOINT = ${JSON.stringify(ENDPOINT)};`);const context=await browser.newContext({baseURL:APP_ORIGIN});await installIsolatedRoutes(context,service,bundle);const page=await context.newPage();
 try{
  await page.goto('/');await login(page);await planInvestigation(page);for(let i=0;i<3;i++)await preparePlate(page,i);await analyseInvestigation(page);await expect(page.locator('#cloudStatus')).toHaveAttribute('data-state','synced');
  const inquiry=await current(page);expect(service.records.get(inquiry.id).submittedAt).toBeTruthy();expect(inquiry.inquirySaveVersion).toBeGreaterThan(0);await expect(page.locator('#completionHeading')).toHaveAttribute('data-state','synced');expect(service.records.get(inquiry.id).reflectionSubmittedAt).toBeNull();service.failSaves=true;
  await page.locator('#reflection').fill('FINAL OFFLINE RESPONSE: resistant bacteria survive, reproduce and pass resistance to offspring.');await page.locator('#saveReflection').click();await expect(page.locator('#reflection')).toBeDisabled();await expect(page.locator('#finalSyncStatus')).toHaveAttribute('data-state','error');await expect(page.locator('#finalSyncStatus')).toContainText('尚未獲雲端確認');await expect(page.locator('#retryFinalSync')).toBeVisible();await expect(page.locator('#completionHeading')).toContainText('尚未完成雲端遞交');expect(service.records.get(inquiry.id).reflectionSubmittedAt).toBeNull();
  await page.setViewportSize({width:390,height:844});await page.locator('#finalSyncStatus').scrollIntoViewIfNeeded();await assertNoOverflow(page);await screenshot(page,'artifacts/vl4-final-cloud-pending-mobile.png');await page.setViewportSize({width:1280,height:900});
  const final=await current(page);expect(final.finalSaveVersion).toBeGreaterThan(inquiry.version);service.failSaves=false;await page.reload();await expect(page.locator('#loginDialog')).toBeVisible();await expect.poll(()=>service.records.get(inquiry.id)?.answers.reflection).toBe(final.answers.reflection);const recovered=service.records.get(inquiry.id);expect(recovered.reflectionSubmittedAt).toBe(final.reflectionSubmittedAt);expect(recovered.original).toEqual(final.original);expect(recovered.design).toEqual(final.design);expect(recovered.timing).toEqual(final.timing);expect(recovered.version).toBeGreaterThanOrEqual(final.finalSaveVersion);await expect(page.locator('#loginCloudStatus')).toHaveAttribute('data-state','synced');
  await login(page,{name:'Teacher',className:'Teacher',email:'tzechingchan0605@gmail.com'});await page.locator('#teacherPassword').fill(service.password);await page.locator('#refreshCloud').click();await expect(page.locator(`#teacherRows [data-view="${inquiry.id}"]`)).toBeVisible();await page.locator(`#teacherRows [data-view="${inquiry.id}"]`).click();await expect(page.locator('#teacherReport')).toContainText(final.answers.reflection);await expect(page.locator('#teacherRecordVersion')).toContainText('雲端遞交版本');await expect(page.locator('#teacherRecordVersion')).toHaveAttribute('data-submitted-version',String(final.finalSaveVersion));await expect(page.locator('#teacherRecordVersion')).toHaveAttribute('data-record-id',final.id);await page.setViewportSize({width:390,height:844});await page.locator('#teacherRecordVersion').scrollIntoViewIfNeeded();await assertNoOverflow(page);await screenshot(page,'artifacts/vl4-latest-cloud-report-mobile.png');expect(service.blockedExternal).toEqual([]);
 }finally{await context.close();}
});
