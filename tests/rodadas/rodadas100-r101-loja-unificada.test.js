// r101 (D6 leva11): loja do Borin lista cada item uma vez, com
// Vender e Desmontar na mesma linha; coop idem; rodapé sólido.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('solo: seção única compra+desmonta, sem lista duplicada',()=>{
  const s=read('src/game/ui/20-painel-e-hud.js');
  assert.match(s,/Borin compra e desmonta/);
  assert.equal((s.match(/dismantle-item-/g)||[]).length,1);
  assert.doesNotMatch(s,/Desmontar na forja/);
});
test('coop: desmontar junto do item, um só laço de inventário p/ ações',()=>{
  const s=read('src/game/coop/25-multiplayer-flag.js');
  assert.equal((s.match(/"inventory\.dismantle", \{ itemId/g)||[]).length,1);
});
test('rodapé da loja sticky com fundo sólido e respiro de rolagem',()=>{
  const css=readCss();
  assert.match(css,/body\[data-mode="shop"\] \.dialog-actions \{[^}]*position: sticky/);
  assert.match(css,/scroll-padding-bottom: 76px/);
});
