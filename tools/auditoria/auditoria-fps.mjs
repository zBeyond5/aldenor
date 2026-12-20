// Orçamento de FPS em retrato (r35, backlog 8): exploração e menu
// em 390x844 com o medidor real (__ALDENOR_PERF__), CPU estrangulada
// 4x via CDP para aproximar celular modesto. Falha se o trabalho
// médio por quadro passar do orçamento ou ops explodirem.
// Uso: node build.js && node tools/auditoria/auditoria-fps.mjs
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { saveCodec } = require('../../tests/support/save-codec.js');
const code = saveCodec().encodeSaveV4();
const browser = await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.route('https://fonts.googleapis.com/**',
  (r) => r.fulfill({ contentType: 'text/css', body: '' }));
await page.addInitScript((c) => {
  localStorage.setItem('aldenor.autosave.v3', c);
  localStorage.setItem('aldenor.perf', '1');
}, code);
await page.goto(new URL('../../dist/index.html', import.meta.url).href);
await page.getByRole('button', { name: 'Continuar' }).click();
await page.getByRole('button', { name: 'Retomar jornada' }).click();
await page.waitForTimeout(1200);
async function measure(label, ms) {
  await page.evaluate(() => window.__ALDENOR_PERF__.setHud(true));
  await page.waitForTimeout(ms);
  const st = await page.evaluate(() => window.__ALDENOR_PERF__.stats());
  console.log(label, JSON.stringify({
    fps: +st.fps.toFixed(1), workAvg: +st.workAvg.toFixed(2),
    workP95: +st.workP95.toFixed(2), intervalP95: +st.intervalP95.toFixed(1),
    ops: Object.fromEntries(Object.entries(st.ops).map(([k, v]) => [k, Math.round(v)])),
    sec: Object.fromEntries(Object.entries(st.sec).map(([k, v]) => [k, +v.toFixed(2)])),
    lowFx: st.lowFx,
  }));
  return st;
}
const explore = await measure('exploracao', 4000);
// anda para forçar câmera/entidades
await page.keyboard.down('ArrowUp'); await page.waitForTimeout(1500);
await page.keyboard.up('ArrowUp');
const walking = await measure('andando', 3000);
await browser.close();
// Orçamento: trabalho médio < 12ms com CPU 4x mais lenta
// (quadro de 16,7ms a 60fps com folga) e ops limitadas.
const ok = explore.workAvg < 12 && walking.workAvg < 12
  && explore.ops.rect < 900 && walking.ops.rect < 900;
console.log(ok ? 'FPS OK' : 'FPS FORA DO ORÇAMENTO');
process.exit(ok ? 0 : 1);
