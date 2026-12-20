// Manifesto de prova + verificador de staging (r109, L13-1).
// Uso:
//  node tools/provas/prova-final.mjs --relatorios <dir rodadas-100> [--de 11 --ate 110]
//  node tools/provas/prova-final.mjs --staging https://aldenor-staging.pages.dev
//      --health https://aldenor-coop-staging.hlivescript.workers.dev/health
// Manifesto: rodada -> relatório -> teste(s) -> captura(s) citadas;
// falha se rodada do intervalo ficar sem relatório (órfã).
// Staging: HTTP 200, hash normalizado (sem o bloco __ALDENOR_BUILD__,
// que difere por ambiente) igual ao dist local, buildId e /health.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const sha = (t) => createHash('sha256').update(t).digest('hex');
export function normalizeBuild(html) {
  return html.replace(/window\.__ALDENOR_BUILD__ = \{[^}]*\};/,
    'window.__ALDENOR_BUILD__ = {};');
}
if (opt('--staging')) {
  const url = opt('--staging');
  const res = await fetch(url);
  const html = await res.text();
  const local = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
  const remoteHash = sha(normalizeBuild(html)).slice(0, 16);
  const localHash = sha(normalizeBuild(local)).slice(0, 16);
  const buildId = (html.match(/"buildId":"([a-f0-9]+)"/) || [])[1] || null;
  let health = null;
  if (opt('--health')) {
    const h = await fetch(opt('--health'));
    health = { status: h.status, body: (await h.text()).slice(0, 200) };
  }
  const result = { url, status: res.status, remoteHash, localHash,
    hashIgual: remoteHash === localHash, buildId, health };
  console.log(JSON.stringify(result, null, 1));
  if (res.status !== 200 || !result.hashIgual) process.exit(1);
  console.log('STAGING OK');
} else {
  const dir = opt('--relatorios');
  if (!dir) { console.error('uso: --relatorios <dir> ou --staging <url>'); process.exit(2); }
  const de = Number(opt('--de', 11)), ate = Number(opt('--ate', 110));
  const tests = readdirSync(new URL('../../tests', import.meta.url));
  const rows = []; let orfas = 0;
  for (let n = de; n <= ate; n++) {
    const nn = String(n).padStart(3, '0');
    const rel = join(dir, `relatorio-${nn}.md`);
    if (!existsSync(rel)) { orfas++; rows.push([n, 'SEM RELATÓRIO', '', '']); continue; }
    const txt = readFileSync(rel, 'utf8');
    const titulo = (txt.split('\n')[0] || '').replace(/^#\s*/, '');
    const testes = tests.filter((t) => t.includes(`-r${n}-`) || t.includes(`-r${nn}-`));
    const caps = [...new Set([...txt.matchAll(/capturas\/([\w.-]+\.png)/g)].map((m) => m[1]))];
    rows.push([n, titulo, testes.join(' ') || '—', caps.join(' ') || '—']);
  }
  console.log('| Rodada | Título | Teste | Capturas citadas |');
  console.log('|---|---|---|---|');
  for (const r of rows) console.log(`| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} |`);
  console.log(`\nmanifesto: ${ate - de + 1 - orfas}/${ate - de + 1} rodadas com relatório, ${orfas} órfãs`);
  if (orfas) process.exit(1);
}
