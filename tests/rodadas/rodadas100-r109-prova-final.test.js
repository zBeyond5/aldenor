// r109 (L13-1 + L19-1/7): buildId completo, manifesto, verificador.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('buildId cobre template/appearance/icones; manifest identidade',()=>{
  const b=read('build.js');
  for(const k of ['template','appearance.js','icon-192.png','manifest.json'])
    assert.ok(b.includes(k),k);
  assert.match(b,/id: '\/aldenor', lang: 'pt-BR'/);
});
test('prova-final: manifesto e staging normalizado',()=>{
  const t=read('tools/provas/prova-final.mjs');
  assert.match(t,/normalizeBuild/); assert.match(t,/SEM RELATÓRIO/);
  assert.match(t,/STAGING OK/);
});
