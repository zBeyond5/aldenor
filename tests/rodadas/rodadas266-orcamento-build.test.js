import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { measureBudgets } from '../../tools/art/budget.mjs';
import { validateAtlasDir } from '../../tools/art/validate-atlas.mjs';

/* Art pipeline: o teto único de 1,95 MB (r266) virou orçamentos
   independentes por categoria (tools/art/budgets.json, com
   justificativa por teto). Arte não paga por código e vice-versa;
   atlas é lazy e tem orçamento próprio por pack. */
test('orçamento por categoria: código/assets/mapas/áudio/dados/lazy', () => {
  const { rows } = measureBudgets();
  const table = rows.map((r) =>
    `${r.status} ${r.id} ${r.usado}/${r.teto} ${r.unidade} (${r.pct}%)`).join('\n');
  for (const r of rows)
    assert.ok(r.usado <= r.teto, `${r.id} estourou: ${r.usado} > ${r.teto}\n${table}`);
  const ids = rows.map((r) => r.id);
  for (const id of ['codigo', 'primeiraCarga', 'mapas', 'dados',
                    'audio.codigo', 'audio.amostras', 'assetsArte.total',
                    'lazyTotal'])
    assert.ok(ids.includes(id), 'categoria ausente: ' + id);
});

test('atlas lazy: manifesto de pacotes existe e SW não precacheia arte', () => {
  const manifest = JSON.parse(readFileSync(
    new URL('../../dist/assets/manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.version, 1);
  assert.ok(Array.isArray(manifest.packs));
  for (const pack of manifest.packs) {
    assert.ok(existsSync(new URL('../../dist/' + pack.json, import.meta.url)), pack.json);
    assert.ok(existsSync(new URL('../../dist/' + pack.image, import.meta.url)), pack.image);
    assert.match(pack.sha256.json, /^[a-f0-9]{64}$/);
    assert.match(pack.sha256.image, /^[a-f0-9]{64}$/);
  }
  const sw = readFileSync(new URL('../../dist/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /aldenor-assets-v1/);           // cache lazy próprio
  const shell = sw.match(/const SHELL = \[([^\]]+)\]/)[1];
  assert.ok(!shell.includes('assets/'), 'arte fora do precache do shell');
});

test('contrato de atlas em assets/atlases é válido (ou baseline sem atlas)', () => {
  const { errors } = validateAtlasDir(
    new URL('../../assets/atlases', import.meta.url).pathname);
  assert.deepEqual(errors, []);
});
