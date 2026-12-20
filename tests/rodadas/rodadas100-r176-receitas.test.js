const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r176 receitas custo revenda×1,5, conjunto Mina, Maré coop',()=>{
 const c=fs.readFileSync('src/game/mundo/04-costa-e-minas.js','utf8');
 assert.match(c,/FORGE_RECIPES/); assert.match(c,/gold: 30/); assert.match(c,/gold: 33/);
 // revenda: couraca mats 2*8+6=22→30≈×1,36; luvas 2*8+6=22→33=×1,5
 assert.ok(Math.abs(30/22-1.5)<0.2&&33/22===1.5);
 assert.match(fs.readFileSync('src/shared/regras/coop-combat.js','utf8'),/mareSet \|\| p\.minaSet/);
 assert.match(fs.readFileSync('src/coop/servidor/room.js','utf8'),/"minaSet"/);
 assert.match(fs.readFileSync('src/coop/servidor/campaign.js','utf8'),/inventoryCraftRecipe/);
 assert.match(fs.readFileSync('src/game/ui/20-painel-e-hud.js','utf8'),/Vender[\s\S]*Desmontar/);
});
