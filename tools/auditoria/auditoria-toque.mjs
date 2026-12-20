// Auditoria de acessibilidade medida (r24): alvos de toque ≥44px de
// altura, nome acessível em todo controle e fonte ≥12px, nas
// superfícies reais (título, exploração, menu+abas, batalha) em
// 390×844 e 320×640. Complementa tools/auditoria-contraste.mjs.
// Requer: node build.js antes. Uso: node tools/auditoria/auditoria-toque.mjs
import {chromium} from 'playwright-core';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {saveCodec} = require('../../tests/support/save-codec.js');
const codec = saveCodec();
Object.assign(codec.S, {mapId: 'cripta', px: 15, py: 4, dir: 'up',
  dialogSeen: {'cripta.rei.1': true, 'cripta.rei.2': true}});
const browser = await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});
let fails = 0, surfaces = 0;
async function measure(page, label) {
  surfaces++;
  const bad = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('button,a,input,select,summary,[role="button"]')
      .forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const name = (el.getAttribute('aria-label') || el.textContent ||
          el.value || '').trim();
        if (r.height < 44) out.push(`toque ${Math.round(r.width)}x${Math.round(r.height)} "${name.slice(0, 24)}"`);
        if (!name) out.push(`sem nome acessível ${el.tagName}.${String(el.className).slice(0, 30)}`);
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 12) out.push(`fonte ${fs}px "${name.slice(0, 24)}"`);
      });
    // r66 (paralelo A1): texto informativo também >=12px — a r24
    // só media controles e o HUD (HP/MP) ficava a 11px.
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const txt = node.textContent.trim();
      if (!txt) continue;
      const el = node.parentElement;
      if (!el || el.closest('[aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 12) {
        const key = fs + '|' + String(el.className) + '|' + txt.slice(0, 16);
        if (!seen.has(key)) { seen.add(key);
          out.push(`texto ${fs}px "${txt.slice(0, 24)}"`); }
      }
    }
    return out;
  });
  console.log(`${label}: ${bad.length === 0 ? 'OK' : bad.join('; ')}`);
  fails += bad.length;
}
for (const vp of [{width: 390, height: 844}, {width: 320, height: 640}]) {
  const page = await browser.newPage({viewport: vp});
  await page.route('https://fonts.googleapis.com/**',
    r => r.fulfill({contentType: 'text/css', body: ''}));
  await page.addInitScript(({k, c}) => localStorage.setItem(k, c),
    {k: 'aldenor.autosave.v3', c: codec.encodeSaveV4()});
  await page.goto(new URL('../../dist/index.html', import.meta.url).href);
  await page.waitForTimeout(900);
  await measure(page, `${vp.width}px título`);
  await page.getByRole('button', {name: 'Continuar'}).click();
  await page.getByRole('button', {name: 'Retomar jornada'}).click();
  await page.waitForTimeout(1800);
  await measure(page, `${vp.width}px exploração`);
  await page.getByRole('button', {name: 'Menu', exact: true}).click();
  await page.waitForTimeout(500);
  await measure(page, `${vp.width}px menu`);
  for (const tab of ['Mochila', 'Bestiário', 'Talentos']) {
    const t = page.locator('.tab-btn').filter({hasText: new RegExp(tab, 'i')}).first();
    if (await t.count()) {
      await t.click(); await page.waitForTimeout(350);
      await measure(page, `${vp.width}px menu-${tab}`);
    }
  }
  await page.locator('.back-btn').first().click();
  await page.waitForTimeout(400);
  await page.keyboard.press('KeyE');
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(300);
    if (await page.evaluate(() => document.body.dataset.mode) === 'battle') break;
    await page.keyboard.press('KeyE');
  }
  await page.waitForTimeout(1000);
  await measure(page, `${vp.width}px batalha`);
  await page.close();
}
await browser.close();
console.log(fails === 0
  ? `OK: ${surfaces} superfícies, toque ≥44px, nomes acessíveis, fonte ≥12px`
  : `FALHA: ${fails} problemas`);
process.exit(fails ? 1 : 0);
