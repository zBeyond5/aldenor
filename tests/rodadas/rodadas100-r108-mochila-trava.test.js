// r108 (L12-3 + L19-6 + L20-2): mochila colapsada, trava solo/coop/
// servidor, recompra da última venda.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import {shopSell, inventoryDiscard, inventoryDismantle, inventoryLock} from '../../src/coop/servidor/campaign.js';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('servidor: travado não vende/desmonta/descarta; destravar libera',()=>{
  const actor={id:'a',gold:0,fragments:0,equipped:{},bag:{},
    inventory:[{id:7,slot:'anel',name:'Anel',rarity:2,level:5,locked:true}]};
  assert.match(shopSell({},actor,'borin',7,[]).error,/travado/);
  assert.match(inventoryDismantle({},actor,7,[]).error,/travado/);
  assert.match(inventoryDiscard({},actor,7,[]).error,/travado/);
  assert.equal(inventoryLock({},actor,7,[]).locked,false);
  assert.equal(actor.inventory.length,1);
});
test('solo: colapso, trava e recompra presentes',()=>{
  assert.match(read('src/game/ui/21-menu.js'),/bag-toggle-/);
  assert.match(read('src/game/sistemas/06-estado-e-equipamentos.js'),/function buybackLastSold/);
  assert.match(read('src/game/ui/20-painel-e-hud.js'),/Recomprar/);
  assert.match(read('src/coop/servidor/room.js'),/inventory\.lock/);
});
