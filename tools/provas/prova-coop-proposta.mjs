// Prova visual coop (missão diária 2026-12-18): A propõe missão à
// Lia, banner dos dois em 390x844; B cai (contexto fechado) e o
// banner de A passa a dizer que a proposta fica guardada (TTL
// pausado no servidor). Uso: node build.js && node tools/provas/prova-coop-proposta.mjs
import { chromium } from 'playwright-core';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../../src/coop/servidor/node-server.js';
import { RemoteGameAdapter } from '../../src/coop/cliente/remote-adapter.js';
const outDir = '/tmp/aldenor-proposta';
import { mkdirSync } from 'node:fs'; mkdirSync(outDir, { recursive: true });
const dataDir = mkdtempSync(join(tmpdir(), 'aldenor-prop-'));
const srv = await startServer({ port: 0, dataDir, seed: 18 });
const base = `http://127.0.0.1:${srv.port}`;
const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
const created = await a.create('Kael');
const joined = await b.join(created.campaignId, created.invite, 'Aliada');
await a.ready(); await b.ready(); await a.refresh();
const started = await a.start();
if (!started.ok) throw new Error('start: ' + started.error);
await a.refresh();
console.log('spawn A', a.snapshot?.players?.[created.playerId]?.pos);
const DIRS = { U: { dx: 0, dy: -1 }, D: { dx: 0, dy: 1 }, R: { dx: 1, dy: 0 }, L: { dx: -1, dy: 0 } };
for (const d of 'UURRRR') {
  await new Promise((res) => setTimeout(res, 170));
  const r = await a.command('explore.move', DIRS[d]);
  console.log('passo', d, r.ok, r.error || '');
}
await a.refresh();
console.log('pos A', a.snapshot?.players?.[created.playerId]?.pos);
const prop = await a.command('quest.propose', { npcId: 'lia' });
console.log('propose', prop.ok, prop.error || '');
await a.refresh();
console.log('proposal', a.snapshot?.world?.questProposal?.questId);

const browser = await chromium.launch();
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
  const cont = page.getByRole('button', { name: 'Continuar', exact: true }).last();
  if (await cont.count()) { await cont.click(); await page.waitForTimeout(2000); }
  return { ctx, page, errors };
}
const A = await clientPage(created.recovery, created.playerId);
const B = await clientPage(joined.recovery, joined.playerId);
await A.page.waitForTimeout(800); await B.page.waitForTimeout(800);
const bannerA1 = await A.page.evaluate(() => document.body.innerText.slice(0, 600));
console.log('A antes:', JSON.stringify(bannerA1));
await A.page.screenshot({ path: join(outDir, 'proposta-a-aguardando.png') });
await B.page.screenshot({ path: join(outDir, 'proposta-b-aceitar.png') });
// B cai: fecha o contexto inteiro
await B.ctx.close();
await A.page.waitForTimeout(3000);
const bannerA2 = await A.page.evaluate(() => document.body.innerText.slice(0, 600));
console.log('A depois da queda de B:', JSON.stringify(bannerA2));
await A.page.screenshot({ path: join(outDir, 'proposta-a-guardada.png') });
const overflow = await A.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
console.log(JSON.stringify({ overflow, errorsA: A.errors, guardada: /fica guardada/.test(bannerA2) }));
await browser.close(); await srv.close();
