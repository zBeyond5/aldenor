import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newCoopCampaign} from '../support/coop.js';
import {inventoryUse, shopOffers} from '../../src/coop/servidor/campaign.js';
test('r26: essência/elixir coop fora de batalha = solo e batalha coop',()=>{
 const s=newCoopCampaign(); const a=s.players.a;
 a.baseMaxHp=80; a.hp=10; a.baseMaxMp=40; a.mp=3; a.essences=1; a.elixirs=1; a.potions=1;
 assert.equal(inventoryUse(s,a,'essencia',[]).ok,true);
 assert.equal(a.mp,23,'r95: essência restaura 50% do MP máx (mín. 10)');
 a.mp=3;
 assert.equal(inventoryUse(s,a,'elixir',[]).ok,true);
 assert.equal(a.hp,80); assert.equal(a.mp,40);
 a.hp=10;
 assert.equal(inventoryUse(s,a,'pocao',[]).ok,true);
 assert.equal(a.hp,38,'r95: poção cura 35% do HP máx (mín. 16)');
});
test('r26: descrições da loja coop batem com a solo',()=>{
 const s=newCoopCampaign();
 const offers=shopOffers(s,'borin');
 assert.equal(offers.find(o=>o.id==='essencia').desc,'Restaura 50% do MP máx (mín. 10)');
 assert.equal(offers.find(o=>o.id==='pocao').desc,'Cura 35% do HP máx (mín. 16)');
 const solo=fs.readFileSync('src/game/ui/20-painel-e-hud.js','utf8');
 assert.match(solo,/50% do MP máx, mín\. 10/);
 assert.doesNotMatch(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/Restaura 8 MP/);
});
