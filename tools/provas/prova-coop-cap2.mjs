// Prova coop 2 navegadores (r104, pendências r91/r92): campanha
// semeada no limiar do Dois de Três, parceiro equipado lendário;
// A fala com Eldrin pelo adaptador e a tela de conclusão tem de
// abrir nos DOIS clientes (transição false→true), com CTA NG+.
// Uso: node build.js && node tools/prova-coop-cap2.mjs [--out dir]
import { chromium } from 'playwright-core';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from '../../src/coop/servidor/node-server.js';
import { RemoteGameAdapter } from '../../src/coop/cliente/remote-adapter.js';

const outDir = process.argv.includes('--out')
  ? process.argv[process.argv.indexOf('--out') + 1] : '/tmp';
const dataDir = mkdtempSync(join(tmpdir(), 'aldenor-r104-'));
let srv = await startServer({ port: 0, dataDir, seed: 104 });
let base = `http://127.0.0.1:${srv.port}`;
const a0 = new RemoteGameAdapter(base), b0 = new RemoteGameAdapter(base);
const created = await a0.create('Kael');
const joined = await b0.join(created.campaignId, created.invite, 'Aliada');
await a0.ready(); await b0.ready(); await a0.refresh();
const started = await a0.start();
if (!started.ok) throw new Error('session.start: ' + started.error);
await srv.close();
a0.eventsAbort?.abort(); b0.eventsAbort?.abort();
await new Promise((r) => setTimeout(r, 600)); // disconnect persiste; semear depois
// Semeia o limiar: fragmentos, coração feito, dupla equipada junto
// ao Eldrin (10,16/11,16) — o resto é o servidor real decidindo.
const file = join(dataDir, readdirSync(dataDir).find((f) => f.endsWith('.json') && !f.includes('receipts')));
const state = JSON.parse(readFileSync(file, 'utf8'));
state.world.fragments = ['mare', 'brasa'];
state.world.marks = { ...(state.world.marks || {}), costa_rainha: 'done', minas_forja_cega: 'done' };
state.world.quests.o_coracao_da_mina = 'done';
Object.values(state.players).forEach((p, i) => {
  p.level = 9; p.pos = { x: 10 + i, y: 16 }; p.potions = 1; p.essences = 0; p.elixirs = 0; p.bag = {};
  p.inventory = [
    { id: 901, slot: 'espada', name: 'Garra do Vigia', rarity: 4, level: 8, atk: 9, def: 0, hp: 0, mp: 0, luaArte: 'garra', luaOrigem: 'vigia_carmesim' },
    { id: 902, slot: 'armadura', name: 'Couraça do Golem de Sangue', rarity: 5, level: 8, atk: 0, def: 6, hp: 10, mp: 0, luaArte: 'couraca', luaOrigem: 'golem_sangue' },
  ];
  p.equipped = { espada: 901, armadura: 902 };
});
writeFileSync(file, JSON.stringify(state));
srv = await startServer({ port: 0, dataDir, seed: 104 });
base = `http://127.0.0.1:${srv.port}`;
const a = new RemoteGameAdapter(base);
await a.recover(created.campaignId, created.recovery);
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
  const cont = page.getByRole('button', { name: 'Continuar', exact: true }).last();
  if (await cont.count()) { await cont.click(); await page.waitForTimeout(2000); }
  return { ctx, page, errors };
}
const A = await clientPage(created.recovery, created.playerId);
const B = await clientPage(joined.recovery, joined.playerId);
await A.page.waitForTimeout(1200);
await A.page.screenshot({ path: join(outDir, 'r104-parceiro-equipado-a.png') });
await B.page.screenshot({ path: join(outDir, 'r104-parceiro-equipado-b.png') });
// Transição: A entrega os Fragmentos a Eldrin; os dois veem a tela.
await a.refresh();
const falar = A.page.getByRole('button', { name: /Falar/i }).first();
const cmd = { ok: await falar.count() > 0 };
if (cmd.ok) await falar.click();
await A.page.waitForTimeout(1800); await B.page.waitForTimeout(800);
const txtA = await A.page.evaluate(() => document.body.innerText);
const txtB = await B.page.evaluate(() => document.body.innerText);
await A.page.screenshot({ path: join(outDir, 'r104-conclusao-a.png') });
await B.page.screenshot({ path: join(outDir, 'r104-conclusao-b.png') });
const overflowA = await A.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const overflowB = await B.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const result = { cmdOk: cmd.ok, conclusaoA: /DOIS DE TRÊS/i.test(txtA),
  conclusaoB: /DOIS DE TRÊS/i.test(txtB), ctaA: /NOVO JOGO\+/i.test(txtA),
  ctaB: /NOVO JOGO\+/i.test(txtB), overflowA, overflowB,
  errors: [...A.errors, ...B.errors] };
console.log(JSON.stringify({...result, cmd}, null, 1));
await browser.close(); await srv.close();
const ok = result.cmdOk && result.conclusaoA && result.conclusaoB
  && result.ctaA && result.ctaB && overflowA <= 0 && overflowB <= 0 && !result.errors.length;
if (!ok) { console.error('PROVA FALHOU'); process.exit(1); }
console.log('PROVA OK');
