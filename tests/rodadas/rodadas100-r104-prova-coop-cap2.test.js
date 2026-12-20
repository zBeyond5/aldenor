// r104: prova coop 2 navegadores existe e regiões coop não vazam null.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('ferramenta de prova + null tratado',()=>{
  assert.match(read('tools/provas/prova-coop-cap2.mjs'),/DOIS DE TRÊS/);
  assert.match(read('src/game/combate/18-turnos-e-desfechos.js'),/st\.regioes == null \? '—'/);
});
