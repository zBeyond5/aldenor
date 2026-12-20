// Auditoria de foco visível (r34, backlog 9): Tab real nas
// superfícies (título, exploração, menu+abas) em 390x844; cada
// foco precisa de outline/box-shadow visível, nome acessível e
// estar dentro da viewport. Falha se regredir.
// Uso: node build.js && node tools/auditoria/auditoria-foco.mjs
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { saveCodec } = require('../../tests/support/save-codec.js');
const codec = saveCodec();
const code = codec.encodeSaveV4();
const browser = await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.route('https://fonts.googleapis.com/**',
  (r) => r.fulfill({ contentType: 'text/css', body: '' }));
await page.addInitScript((c) => localStorage.setItem('aldenor.autosave.v3', c), code);
await page.goto(new URL('../../dist/index.html', import.meta.url).href);
await page.waitForTimeout(800);

let fails = 0, total = 0;
async function tabAudit(label, tabs) {
  const seen = [];
  for (let i = 0; i < tabs; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(60);
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName, cls: el.className || '', id: el.id || '',
        name: (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().slice(0, 40),
        outline: cs.outlineStyle + ' ' + cs.outlineWidth,
        shadow: cs.boxShadow !== 'none',
        inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
        visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden',
      };
    });
    if (!info) continue;
    total++;
    const key = info.tag + info.id + info.name;
    const outlineOk = !/^none/.test(info.outline) && !/ 0px$/.test(info.outline);
    const ok = info.visible && info.inView && info.name && (outlineOk || info.shadow);
    if (!ok) { fails++; console.log('FALHA', label, JSON.stringify(info)); }
    if (!seen.includes(key)) seen.push(key);
  }
  console.log(label + ': ' + seen.length + ' focos distintos');
  return seen;
}
await tabAudit('titulo', 12);
await page.getByRole('button', { name: 'Continuar' }).click();
await page.getByRole('button', { name: 'Retomar jornada' }).click();
await page.waitForTimeout(900);
await tabAudit('exploracao', 16);
await page.getByRole('button', { name: 'Menu', exact: true }).click();
await page.waitForTimeout(400);
await tabAudit('menu', 30);
console.log(`focos auditados ${total}, falhas ${fails}`);
await browser.close();
process.exit(fails ? 1 : 0);
