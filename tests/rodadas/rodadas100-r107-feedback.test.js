// r107 (L15-1/5/6 + L19-2): toast proporcional, toque longo,
// aria-live granular, canvas contextlost.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('toast duração por tamanho e fila 6',()=>{
  assert.match(read('src/game/ui/19-loja-objetivos-e-minimapa.js'),/2600 \+ String\(text/);
  assert.match(read('src/game/ui/24-tela-inicial-e-retrato.js'),/toastQueue\.length > 6/);
});
test('contextlost/restored com preventDefault e caches limpos',()=>{
  const s=read('src/game/mundo/09-canvas-e-camera.js');
  assert.match(s,/contextlost/); assert.match(s,/contextrestored/);
  assert.match(s,/BACKDROP_CACHE = \{\}/);
});
test('painel sem aria-live; toque longo sem seleção',()=>{
  assert.doesNotMatch(read('src/index.template.html'),/id="panel" aria-live/);
  assert.match(readCss(),/-webkit-touch-callout: none/);
});
