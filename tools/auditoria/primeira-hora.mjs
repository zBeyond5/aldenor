// Primeira hora cronometrada (r51): criação -> intro -> Eldrin ->
// primeira batalha na floresta, no navegador real (390x844).
// Mede cliques, comandos de diálogo, passos e tempo de parede de
// cada trecho; falha se o fluxo travar ou estourar o orçamento.
// Uso: node build.js && node tools/auditoria/primeira-hora.mjs [--out x.png]
import { chromium } from 'playwright-core';
const outArg = process.argv.indexOf('--out');
const out = outArg > 0 ? process.argv[outArg + 1] : null;
import fs from 'node:fs';
const chromePadrao = new URL('../../../.chrome/chrome-headless-shell-linux64/chrome-headless-shell', import.meta.url).pathname;
const exe = process.env.CHROME_PATH || (fs.existsSync(chromePadrao) ? chromePadrao : null);
const browser = await chromium.launch(exe?{executablePath:exe,args:['--no-sandbox']}:{});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
if (process.argv.includes('--reduzir'))
  await page.addInitScript(() => localStorage.setItem('aldenor.a11y.motion', '1'));
const t0 = Date.now(); const marks = {};
const mark = k => { marks[k] = +((Date.now() - t0) / 1000).toFixed(2); };
const mode = () => page.locator('body').getAttribute('data-mode');
const pos = () => page.evaluate(() => window.__ALDENOR_MINIMAP__.player());
/* r158: passo espera por condição (posição/modo), não tempo fixo */
async function passo(k) {
  const antes = await pos().catch(() => null);
  await page.keyboard.press(k);
  await page.waitForFunction((a) => {
    const p = window.__ALDENOR_MINIMAP__.player();
    return document.body.dataset.mode === 'battle' || !a || p.x !== a.x || p.y !== a.y;
  }, antes, { timeout: 600 }).catch(() => {});
  await page.waitForTimeout(200); // cadência do próximo passo (188ms)
}
await page.goto(new URL('../../dist/index.html', import.meta.url).href);
await page.getByRole('button', { name: 'Nova aventura' }).click();
await page.waitForTimeout(350);
// Geometria da criação: nota final não pode ficar sob o rodapé fixo.
const criacao = await page.evaluate(() => {
  const sheet = document.getElementById('atSheet-new');
  sheet.scrollTop = sheet.scrollHeight;
  const nota = sheet.querySelector('.creator-note').getBoundingClientRect();
  const acoes = sheet.querySelector('.creator-actions').getBoundingClientRect();
  return { notaBottom: Math.round(nota.bottom), acoesTop: Math.round(acoes.top),
           cortada: nota.bottom > acoes.top + 1 };
});
if (out) await page.screenshot({ path: out });
await page.getByRole('button', { name: 'Iniciar a jornada' }).click();
await page.waitForFunction(() => document.body.dataset.mode === 'dialog');
mark('criacao_s');
let comandosIntro = 0;
while (await mode() === 'dialog' && comandosIntro < 10) {
  await page.keyboard.press('KeyE'); comandosIntro++; await page.waitForTimeout(220);
}
mark('intro_s');
const spawn = await pos();
let passosEldrin = 0;
for (let i = 0; i < 6; i++) { await passo('ArrowRight'); passosEldrin++; }
await passo('ArrowUp'); // encara Eldrin (bloqueado)
const perto = await pos();
mark('ate_eldrin_s');
await page.keyboard.press('KeyE');
let comandosEldrin = 0;
for (let i = 0; i < 16 && await mode() === 'dialog'; i++) {
  const aceitar = page.getByRole('button', { name: /ACEITAR A MISSÃO/ });
  if (await aceitar.count() && await aceitar.first().isVisible().catch(() => false)) {
    await aceitar.first().click(); comandosEldrin++; break;
  }
  await page.keyboard.press('KeyE'); comandosEldrin++; await page.waitForTimeout(220);
}
await page.waitForTimeout(300);
mark('missao_aceita_s');
const objetivo = await page.evaluate(() => window.__ALDENOR_MINIMAP__.target());
if (out) await page.screenshot({ path: out.replace(/\.png$/, '-pos-eldrin.png') });
// Rota real até a floresta oeste: contorna a casa, sobe pela estrada
// de terra (x=10) e entra na grama alta (x=9, y=7).
const rota = ['ArrowLeft', ...Array(10).fill('ArrowUp'), 'ArrowLeft'];
let passosFloresta = 0;
for (const k of rota) {
  if (await mode() === 'battle') break;
  await passo(k); passosFloresta++;
}
mark('floresta_s');
let passosBatalha = 0;
for (let i = 0; i < 80 && await mode() !== 'battle'; i++) {
  await passo(i % 2 ? 'ArrowRight' : 'ArrowLeft');
  passosBatalha++;
}
mark('primeira_batalha_s');
const inimigo = await page.locator('.enemy-name').first().textContent().catch(() => null);
const r = { criacao, comandosIntro, spawn, passosEldrin, perto,
  comandosEldrin, objetivo, passosFloresta, passosBatalha,
  inimigo: inimigo && inimigo.trim(), tempos: marks, errors };
console.log(JSON.stringify(r, null, 1));
await browser.close();
const ok = !errors.length && !criacao.cortada &&
  comandosIntro <= (process.argv.includes('--reduzir') ? 2 : 4) &&
  comandosEldrin <= (process.argv.includes('--reduzir') ? 4 : 8) &&
  perto.x === 11 && perto.y === 17 &&
  inimigo && passosBatalha <= 80;
if (!ok) { console.error('primeira-hora: orçamento/fluxo estourou'); process.exit(1); }
console.log('primeira-hora: OK');
