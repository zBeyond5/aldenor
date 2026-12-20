// Orçamentos independentes por categoria (art pipeline, fases 6–9).
// Uso: node tools/art/budget.mjs [--json]   (exit 1 se algo estourar)
// Requer dist/ buildado. Tetos e justificativas: budgets.json.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAPAS = ['src/game/mundo/00-mapas-e-sprites.js', 'src/game/mundo/04-costa-e-minas.js'];
const DADOS = ['src/game/combate/02-missoes-classes-e-combate.js',
  'src/game/mundo/05-grafo-e-dialogos.js',
  'src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js'];
const AUDIO = ['src/game/audio/07-audio-e-musica.js'];

function gzipOf(files) {
  return gzipSync(Buffer.concat(files.map((f) => readFileSync(join(root, f))))).length;
}
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
}
function bytesOf(files) {
  return files.reduce((n, f) => n + statSync(f).size, 0);
}

export function measureBudgets() {
  const budgets = JSON.parse(readFileSync(join(root, 'tools/art/budgets.json'), 'utf8'));
  const game = readdirSync(join(root, 'src/game'), { recursive: true })
    .filter((f) => f.endsWith('.js')).sort().map((f) => 'src/game/' + f);
  const reserved = new Set([...MAPAS, ...DADOS, ...AUDIO]);
  const codigo = [
    ...game.filter((f) => !reserved.has(f)),
    ...['regras', 'expansao', 'contratos'].flatMap((d) =>
      readdirSync(join(root, 'src/shared', d)).filter((f) => f.endsWith('.js'))
        .sort().map((f) => 'src/shared/' + d + '/' + f)),
    ...readdirSync(join(root, 'src/styles')).filter((f) => f.endsWith('.css'))
      .sort().map((f) => 'src/styles/' + f),
    ...readdirSync(join(root, 'src/title')).sort().map((f) => 'src/title/' + f),
    'src/index.template.html', 'src/game/arte/appearance.js',
  ];
  const atlases = walk(join(root, 'dist/assets/atlases'));
  const packs = {};
  for (const f of atlases) {
    const name = f.split('/').pop().replace(/\.(png|json)$/, '');
    packs[name] = (packs[name] || 0) + statSync(f).size;
  }
  const amostras = walk(join(root, 'dist/assets'))
    .filter((f) => /\.(ogg|mp3|wav|m4a)$/.test(f));
  const pwaShell = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
    'apple-touch-icon.png', 'favicon-32.png', 'logo-128.png',
    'manifest.webmanifest', 'sw.js']
    .map((f) => join(root, 'dist', f)).filter(existsSync);
  const rows = [];
  const add = (id, usado, teto, unidade) => rows.push({
    id, usado, teto, unidade,
    pct: teto ? Math.round((usado / teto) * 1000) / 10 : 0,
    status: usado > teto ? 'FAIL' : usado > teto * 0.85 ? 'WARN' : 'OK',
  });
  const c = budgets.categorias;
  add('codigo', gzipOf(codigo), c.codigo.gzipMax, 'gzip');
  add('primeiraCarga', gzipOf(['dist/index.html']), c.primeiraCarga.gzipMax, 'gzip');
  add('mapas', gzipOf(MAPAS), c.mapas.gzipMax, 'gzip');
  add('dados', gzipOf(DADOS), c.dados.gzipMax, 'gzip');
  add('audio.codigo', gzipOf(AUDIO), c.audio.gzipMax, 'gzip');
  add('audio.amostras', bytesOf(amostras), c.audio.amostrasMax, 'bytes');
  add('assetsArte.total', bytesOf(atlases), c.assetsArte.totalMax, 'bytes');
  for (const [name, bytes] of Object.entries(packs).sort())
    add('assetsArte.pack.' + name, bytes, c.assetsArte.porPackMax, 'bytes');
  add('lazyTotal', bytesOf(walk(join(root, 'dist/assets'))),
    c.lazyTotal.totalMax, 'bytes');
  add('pwaShell', bytesOf(pwaShell), c.pwaShell.totalMax, 'bytes');
  const shot = join(root, 'dist/screenshot-titulo.png');
  add('screenshot', existsSync(shot) ? statSync(shot).size : 0,
    c.screenshot.totalMax, 'bytes');
  return { budgets, rows, packs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { rows } = measureBudgets();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    for (const r of rows)
      console.log(`${r.status.padEnd(4)} ${r.id.padEnd(28)} ` +
        `${String(r.usado).padStart(9)} / ${String(r.teto).padStart(9)} ` +
        `${r.unidade} (${r.pct}%)`);
  }
  if (rows.some((r) => r.status === 'FAIL')) process.exit(1);
}
