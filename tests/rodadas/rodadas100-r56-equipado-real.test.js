import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../../src/game/ui/21-menu.js',import.meta.url),'utf8');
test('r56 (paralelo V1): resumo de equipado lê inventário real, helper único',()=>{
 assert.match(s,/function equippedSummary\(\)/);
 assert.equal((s.match(/equippedSummary\(\)/g)||[]).length,2); // def + 1 uso (r213: Mochila nao repete resumo do Heroi)
 assert.doesNotMatch(s,/S\.sword \? "Espada de Aço \(ATK \+3\)" : "Espada curta"/);
 assert.doesNotMatch(s,/Bolsa de restauração|A bolsa guarda/);
});
