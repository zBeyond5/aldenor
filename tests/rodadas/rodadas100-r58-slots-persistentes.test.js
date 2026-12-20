import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/sistemas/22-salvamento.js',import.meta.url),'utf8');
const a=readFileSync(new URL('../../src/game/ui/23-acoes-e-controles.js',import.meta.url),'utf8');
const m=readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
test('r58 (paralelo P1): slots manuais persistem em chaves próprias',()=>{
 assert.match(s,/aldenor\.slot\./); assert.match(s,/loadPersistedSlots\(\)/);
 assert.match(s,/encodePayloadV4\(saveSlots\[i\]\.data\)/);
 assert.equal((a.match(/persistSaveSlot\(s/g)||[]).length,2);
 assert.doesNotMatch(m,/Slots duram nesta sessão/);
});
