import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const src=f=>readFileSync(new URL('../../src/game/'+(JSON.parse(readFileSync(new URL('../../src/manifest.json',import.meta.url),'utf8')).game.find(e=>e.endsWith('/'+f))||f),import.meta.url),'utf8');
test('r11: 12 itens da Lua com arte própria 16/20 overflow, rosto livre', async()=>{
 const {LUA_DROP_CATALOG,rollLuaLoot}=await import('../../src/shared/regras/loot.js');
 const {GameRng}=await import('../../src/shared/regras/rng.js');
 const artes=Object.values(LUA_DROP_CATALOG).flat().map(i=>i.arte);
 assert.equal(artes.length,12); assert.equal(new Set(artes).size,12);
 const st={inventory:[],nextItemId:1,level:3};
 const drop=rollLuaLoot(st,'vigia_carmesim',new GameRng(3));
 assert.ok(artes.includes(drop.item.luaArte));
 const s=src('01-animacoes-e-icones.js');
 for(const name of ['LUA_ICONS','LUA_LAYERS','LUA_WEAPONS']){
   const blk=s.split('var '+name)[1].split('\n    };')[0];
   const items=[...blk.matchAll(/"(\w+)": \[(.*?)\]/gs)];
   assert.equal(items.length, name==='LUA_WEAPONS'?2:12, name);
   for(const [,k,body] of items){
     const rows=[...body.matchAll(/"([^"]*)"|EQ20/g)].map(m=>m[1]||'.'.repeat(20));
     assert.ok([16,18].includes(rows.length),k+' altura'); assert.ok(rows.every(r=>[16,20].includes(r.length)),k+' largura');
     if(name==='LUA_LAYERS'){ // olhos/boca (linhas 6-7, cols 5-10) livres
       const oy=rows.length>16?2:0, ox=rows[0].length>16?2:0;
       for(let y=6;y<8;y++) for(let x=5;x<11;x++) assert.equal(rows[y+oy][x+ox],'.',k+' rosto');
     }
   }
 }
 // fiação: ícone no menu/reveal, camada e arma no personagem
 assert.match(src('21-menu.js'),/luaIconIdOf\(it\)/);
 assert.match(src('20-painel-e-hud.js'),/luaIconIdOf\(rit\)/);
 assert.match(src('12-cenario-e-personagens.js'),/LUA_LAYERS\[luaArte\]/);
 assert.match(src('12-cenario-e-personagens.js'),/LUA_WEAPONS\[luaArte\]/);
 assert.match(src('10-iluminacao-e-sprites.js'),/lua:/);
});
