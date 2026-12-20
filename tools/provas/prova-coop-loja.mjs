// Prova visual coop de dois navegadores (r33, pendência da r23):
// sobe o servidor Node local, cria campanha, entra com dois
// contextos Chromium 390x844, abre a loja nos dois, compra no A e
// confere: sem id cru, motivo de desabilitação visível, ouro do A
// cai, ouro/bolsa do B intactos (loot individual), sem overflow.
// Uso: node build.js && node tools/provas/prova-coop-loja.mjs [--out dir]
import { chromium } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../../src/coop/servidor/node-server.js';
import { RemoteGameAdapter } from '../../src/coop/cliente/remote-adapter.js';

const outDir = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1] : '/tmp';
const dataDir = mkdtempSync(join(tmpdir(), 'aldenor-r33-'));
const srv = await startServer({ port: 0, dataDir, seed: 33 });
const base = `http://127.0.0.1:${srv.port}`;
const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
const created = await a.create('Kael');
const joined = await b.join(created.campaignId, created.invite, 'Aliada');
await a.ready(); await b.ready(); await a.refresh();
const started = await a.start();
// anda até junto do Borin (16,17): rota BFS do spawn (5,17)
const DIRS = { U: { dx: 0, dy: -1 }, D: { dx: 0, dy: 1 }, R: { dx: 1, dy: 0 }, L: { dx: -1, dy: 0 } };
for (const d of 'URRRRRURRRRURRRRDDDL') {
  await new Promise((res) => setTimeout(res, 160));
  const r = await a.command('explore.move', DIRS[d]);
  if (!r.ok) { console.log('passo', d, r.error); break; }
}
await a.refresh();
console.log('pos A', a.snapshot?.players?.[created.playerId]?.pos);
if (!started.ok) throw new Error('session.start: ' + started.error);

const browser = await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{});
async function clientPage(recovery, playerId) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const errors = [];
  await ctx.addInitScript(([server, session]) => {
    localStorage.setItem('aldenor.coop.server', server);
    localStorage.setItem('aldenor.coop.campaigns.v1', session);
  }, [base, JSON.stringify([{ campaignId: created.campaignId, recovery, playerId,
      server: base, environment: 'local', updatedAt: Date.now() }])]);
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**',
    (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.goto(new URL('../../dist/index.html?coop=1', import.meta.url).href);
  await page.waitForTimeout(2800);
  return { ctx, page, errors };
}
const A = await clientPage(created.recovery, created.playerId);
const B = await clientPage(joined.recovery, joined.playerId);

for (const P of [A, B]) {
  const cont = P.page.getByRole('button', { name: 'Continuar', exact: true }).last();
  if (await cont.count()) { await cont.click(); await P.page.waitForTimeout(2000); }
}
async function openShop(P) {
  await P.page.getByRole('button', { name: 'Menu', exact: true }).click();
  await P.page.waitForTimeout(700);
  return P.page.locator('.panel').innerText();
}
const shopA0 = await openShop(A);
const shopB0 = await openShop(B);
await A.page.screenshot({ path: join(outDir, 'r33-loja-a.png') });
await B.page.screenshot({ path: join(outDir, 'r33-loja-b.png') });

const rawId = /tonico_salino|infusao_da_mare|balsamo_da_mina|pocao|essencia/;
const buyBtn = A.page.locator('.panel button:not([disabled])')
  .filter({ hasText: /comprar poção/i }).first();
const buyLabel = await buyBtn.innerText();
await buyBtn.click();
await A.page.waitForTimeout(1200);
const shopA1 = await A.page.locator('.panel').innerText();
await B.page.waitForTimeout(800);
const shopB1 = await B.page.locator('.panel').innerText();
await A.page.screenshot({ path: join(outDir, 'r33-loja-a-depois.png') });
const overflowA = await A.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const overflowB = await B.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const gold = (t) => { const m = t.match(/Loja · (\d+) de ouro/i); return m ? +m[1] : null; };
const potions = (t) => { const m = t.match(/USAR POÇÃO ×(\d+)/i); return m ? +m[1] : null; };
const result = {
  buyLabel, goldA: [gold(shopA0), gold(shopA1)], goldB: [gold(shopB0), gold(shopB1)],
  potionsA: [potions(shopA0), potions(shopA1)], potionsB: [potions(shopB0), potions(shopB1)],
  rawIdA: rawId.test(shopA0), rawIdB: rawId.test(shopB0),
  disabledReason: /sem ouro|HP cheio|nenhum|longe do/i.test(shopA0),
  overflowA, overflowB, errors: [...A.errors, ...B.errors],
};
console.log(JSON.stringify(result, null, 1));
await browser.close(); await srv.close();
const ok = result.goldA[1] < result.goldA[0] && result.goldB[0] === result.goldB[1]
  && result.potionsA[1] === result.potionsA[0] + 1
  && result.potionsB[0] === result.potionsB[1]
  && !result.rawIdA && !result.rawIdB && result.disabledReason
  && overflowA <= 0 && overflowB <= 0 && !result.errors.length;
if (!ok) { console.error('PROVA FALHOU'); process.exit(1); }
console.log('PROVA OK');
