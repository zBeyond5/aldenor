// Frente H — capturas reais 390x844 + benchmark (integração Signature).
// Mesmo método da frente G: Chromium headless, DPR1 isMobile,
// reduced-motion, save semeado, jogador parado, dist/ local servido.
// Uso: cd ~/workspace/aldenor && node build.js &&
//   CHROME_PATH=~/workspace/.chrome/chrome-headless-shell-linux64/chrome-headless-shell \
//   node audit/art-pipeline-2/frente-h-capturas.mjs [--bench]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.join(HERE, '..', '..');
const DIST = path.join(REPO, 'dist');
const BENCH = process.argv.includes('--bench');
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('playwright-core');
const { saveCodec } = require(path.join(REPO, 'tests/support/save-codec.js'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = path.join(DIST, decodeURIComponent(url.pathname));
  if (url.pathname === '/') file = path.join(DIST, 'index.html');
  if (!file.startsWith(DIST) || !fs.existsSync(file) ||
      fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end('nf');
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ||
    'application/octet-stream', 'cache-control': 'no-store' });
  res.end(fs.readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

function saveCode({ px, py, clockSteps }) {
  const c = saveCodec();
  Object.assign(c.S, { mapId: 'vila', px, py, dir: 'up', clockSteps });
  return c.encodeSaveV4();
}

const INSTRUMENT = () => {
  const DC = { on: false, cheap: false, raf: 0, drawn: 0, ops: {} };
  window.__DC = DC;
  const proto = CanvasRenderingContext2D.prototype;
  for (const op of ['fillRect', 'drawImage', 'arc', 'ellipse', 'fill',
                    'stroke', 'beginPath', 'save', 'restore']) {
    const orig = proto[op];
    if (!orig) continue;
    proto[op] = function (...args) {
      if (DC.on) {
        if (DC.cheap) {
          if (op === 'drawImage' && args[0].width === 992 &&
              args[0].height === 832) DC.drawn++;
        } else {
          DC.ops[op] = (DC.ops[op] || 0) + 1;
          if (op === 'drawImage' && args[0].width === 992 &&
              args[0].height === 832) DC.drawn++;
        }
      }
      return orig.apply(this, args);
    };
  }
  (function tick() { if (DC.on) DC.raf++; requestAnimationFrame(tick); })();
};

async function openGame(browser, { mode, px, py, clockSteps, throttle = 0,
                                   perf = false }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',
    r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://fonts.gstatic.com/**', r => r.abort());
  if (throttle) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  }
  await page.addInitScript(({ code, perf }) => {
    localStorage.setItem('aldenor.autosave.v3', code);
    if (perf) localStorage.setItem('aldenor.perf', '1');
  }, { code: saveCode({ px, py, clockSteps }), perf });
  await page.addInitScript(INSTRUMENT);
  await page.goto(`${base}/index.html?art=${mode}`, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Retomar jornada' }).click();
  await page.waitForFunction(() => document.body.dataset.mode === 'explore');
  if (mode !== 'baseline')
    await page.waitForFunction(
      () => window.__ALDENOR_ART__.state() === 'ready', null,
      { timeout: 15000 });
  await page.waitForTimeout(2500);
  return { ctx, page, errors };
}

async function hideHud(page) {
  await page.evaluate(() => {
    const game = document.getElementById('game');
    document.querySelectorAll('body *').forEach(el => {
      if (el !== game && !el.contains(game) && !game.contains(el))
        el.style.visibility = 'hidden';
    });
  });
  await page.waitForTimeout(400);
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox'] });

// --- capturas: B/C/Signature centro dia com HUD; Signature dia/noite
// com e sem HUD; Signature spawn/forja/mausoléu/floresta sem HUD ---
const SHOTS = [
  { file: 'frente-h-b-centro-dia-hud.png', mode: 'pro', px: 10, py: 16, clockSteps: 0, hud: true },
  { file: 'frente-h-c-centro-dia-hud.png', mode: 'hybrid', px: 10, py: 16, clockSteps: 0, hud: true },
  { file: 'frente-h-signature-centro-dia-hud.png', mode: 'signature', px: 10, py: 16, clockSteps: 0, hud: true },
  { file: 'frente-h-signature-centro-noite-hud.png', mode: 'signature', px: 10, py: 16, clockSteps: 230, hud: true },
  { file: 'signature-dia.png', mode: 'signature', px: 11, py: 16, clockSteps: 0, hud: false },
  { file: 'signature-noite.png', mode: 'signature', px: 11, py: 16, clockSteps: 230, hud: false },
  { file: 'frente-h-signature-spawn-dia.png', mode: 'signature', px: 5, py: 17, clockSteps: 0, hud: false },
  { file: 'frente-h-signature-forja-dia.png', mode: 'signature', px: 16, py: 18, clockSteps: 0, hud: false },
  { file: 'frente-h-signature-mausoleu-dia.png', mode: 'signature', px: 21, py: 9, clockSteps: 0, hud: false },
  { file: 'frente-h-signature-floresta-dia.png', mode: 'signature', px: 13, py: 8, clockSteps: 0, hud: false },
  { file: 'frente-h-signature-forja-noite.png', mode: 'signature', px: 16, py: 18, clockSteps: 230, hud: false },
];
for (const shot of SHOTS) {
  const { ctx, page, errors } = await openGame(browser, shot);
  if (!shot.hud) await hideHud(page);
  await page.screenshot({ path: path.join(HERE, shot.file) });
  const art = await page.evaluate(() => ({
    mode: window.__ALDENOR_ART__.mode(),
    state: window.__ALDENOR_ART__.state(),
    frames: window.__ALDENOR_ART__.frames(),
    layer: window.__ALDENOR_ART__.staticLayerStats(),
  }));
  console.log(shot.file, JSON.stringify(art), 'erros', errors.length);
  await ctx.close();
}

if (BENCH) {
  const r2 = v => Math.round(v * 100) / 100;
  const median = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  async function countRun(cfg) {
    const { ctx, page, errors } = await openGame(browser,
      { ...cfg, perf: true });
    await page.evaluate(() => {
      window.__ALDENOR_PERF__.setHud(true);
      const DC = window.__DC;
      DC.ops = {}; DC.raf = 0; DC.drawn = 0; DC.on = true;
    });
    await page.waitForFunction(() => window.__DC.raf >= 300, null,
      { timeout: 30000 });
    const data = await page.evaluate(() => {
      const DC = window.__DC; DC.on = false;
      return { raf: DC.raf, drawn: DC.drawn, ops: DC.ops,
        perf: window.__ALDENOR_PERF__.stats(),
        lowFx: window.__ALDENOR_PERF__.lowFx(),
        layer: window.__ALDENOR_ART__.staticLayerStats() };
    });
    await ctx.close();
    const per = o => Object.fromEntries(Object.entries(o)
      .map(([k, n]) => [k, r2(n / data.drawn)]).sort((a, b) => b[1] - a[1]));
    return { label: cfg.label, raf: data.raf, drawn: data.drawn,
      skipped: data.raf - data.drawn, lowFx: data.lowFx, errors,
      opsPerDrawn: per(data.ops),
      totalPerDrawn: r2(Object.values(data.ops).reduce((s, n) => s + n, 0) /
        data.drawn),
      benchMetricPerDrawn: r2(((data.ops.fillRect || 0) +
        (data.ops.drawImage || 0) + (data.ops.ellipse || 0) +
        (data.ops.arc || 0)) / data.drawn),
      sec: Object.fromEntries(Object.entries(data.perf.sec)
        .map(([k, v]) => [k, r2(v)])),
      workAvg: r2(data.perf.workAvg), fps: r2(data.perf.fps),
      layer: data.layer };
  }
  async function costRun(cfg) {
    const reps = [];
    for (let i = 0; i < 3; i++) {
      const { ctx, page, errors } = await openGame(browser,
        { ...cfg, throttle: 4, perf: true });
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        window.__ALDENOR_PERF__.setHud(true);
        const DC = window.__DC;
        DC.ops = {}; DC.raf = 0; DC.drawn = 0; DC.cheap = true; DC.on = true;
      });
      await page.waitForTimeout(5000);
      const d = await page.evaluate(() => {
        const DC = window.__DC; DC.on = false;
        return { raf: DC.raf, drawn: DC.drawn,
          perf: window.__ALDENOR_PERF__.stats(),
          lowFx: window.__ALDENOR_PERF__.lowFx(),
          layer: window.__ALDENOR_ART__.staticLayerStats() };
      });
      await ctx.close();
      reps.push({ raf: d.raf, drawn: d.drawn, skipped: d.raf - d.drawn,
        workAvg: r2(d.perf.workAvg), workP95: r2(d.perf.workP95),
        fps: r2(d.perf.fps),
        sec: Object.fromEntries(Object.entries(d.perf.sec)
          .map(([k, v]) => [k, r2(v)])),
        lowFx: d.lowFx, errors, layer: d.layer });
    }
    return { label: cfg.label + '-cpu4x', reps,
      workAvg: median(reps.map(r => r.workAvg)),
      workP95: median(reps.map(r => r.workP95)),
      fps: median(reps.map(r => r.fps)),
      drawn: median(reps.map(r => r.drawn)),
      skipped: median(reps.map(r => r.skipped)),
      secEnts: median(reps.map(r => r.sec.ents)),
      secLight: median(reps.map(r => r.sec.light)),
      secTiles: median(reps.map(r => r.sec.tiles)) };
  }
  const results = { when: new Date().toISOString(), counts: [], costs: [] };
  for (const cfg of [
    { label: 'signature-spawn-dia', mode: 'signature', px: 5, py: 17, clockSteps: 0 },
    { label: 'signature-centro-noite', mode: 'signature', px: 10, py: 16, clockSteps: 230 },
    { label: 'hybrid-centro-noite', mode: 'hybrid', px: 10, py: 16, clockSteps: 230 },
    { label: 'hybrid-spawn-dia', mode: 'hybrid', px: 5, py: 17, clockSteps: 0 },
  ]) {
    const r = await countRun(cfg);
    results.counts.push(r);
    console.log('count', r.label, 'total/desenhado', r.totalPerDrawn,
      'metrica', r.benchMetricPerDrawn, 'work', r.workAvg, 'fps', r.fps,
      'layer', JSON.stringify(r.layer));
  }
  for (const cfg of [
    { label: 'signature-centro-noite', mode: 'signature', px: 10, py: 16, clockSteps: 230 },
    { label: 'hybrid-centro-noite', mode: 'hybrid', px: 10, py: 16, clockSteps: 230 },
    { label: 'signature-spawn-dia', mode: 'signature', px: 5, py: 17, clockSteps: 0 },
  ]) {
    const r = await costRun(cfg);
    results.costs.push(r);
    console.log('custo', r.label, 'work', r.workAvg, 'p95', r.workP95,
      'fps', r.fps, 'ents', r.secEnts, 'light', r.secLight);
  }
  fs.writeFileSync(path.join(HERE, 'frente-h-bench.json'),
    JSON.stringify(results, null, 2));
  console.log('JSON:', path.join(HERE, 'frente-h-bench.json'));
}

await browser.close();
server.close();
