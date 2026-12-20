// r106 (L14-1/2/4 + L19-3): nome Unicode, flush ao sair, copiar
// honesto, diálogo de fim acessível.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
import { createRequire } from 'node:module'; const { readTitle } = createRequire(import.meta.url)('../support/css.js');
test('cleanName NFC sem bidi, corte por code point (2 cópias)',()=>{
  for(const srcTxt of [read('src/game/sistemas/22-salvamento.js'),readTitle()]){
    assert.match(srcTxt,/normalize\("NFC"\)/); assert.match(srcTxt,/Array\.from/);
  }
});
test('pagehide/visibility flush; copiar verificado; download nomeado',()=>{
  assert.match(read('src/game/sistemas/22-salvamento.js'),/addEventListener\("pagehide"/);
  const coop=read('src/game/coop/25-multiplayer-flag.js');
  assert.match(coop,/if \(fallbackCopy\(text\)\) done\(\); else fail\(\)/);
  assert.match(coop,/return ok;/);
  const act=read('src/game/ui/23-acoes-e-controles.js');
  assert.match(act,/revokeObjectURL/); assert.match(act,/Código de save v4 copiado/);
});
test('endScreen é diálogo com foco',()=>{
  assert.match(read('src/index.template.html'),/id="endScreen" hidden role="dialog" aria-modal="true"/);
  assert.match(read('src/game/combate/18-turnos-e-desfechos.js'),/btnEndEl\)\.focus/);
});
