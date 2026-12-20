// r105 (L12-6/L12-7): validade relativa do convite, foco inicial.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module'; const { readTitle } = createRequire(import.meta.url)('../support/css.js');
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('convite mostra minutos restantes e expirado',()=>{
  const s=read('src/game/coop/25-multiplayer-flag.js');
  assert.match(s,/Válido por ~/); assert.match(s,/Este convite expirou/);
});
test('título foca o botão inicial',()=>{
  assert.match(readTitle(),/initialBtn\.focus\(\{ preventScroll: true \}\)/);
});
