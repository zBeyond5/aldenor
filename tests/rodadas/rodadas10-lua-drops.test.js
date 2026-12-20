const assert=require('node:assert/strict');const test=require('node:test');
test('Lua drops: só Raro+, Mítico só no Boss, lendário garantido 1ª vitória',async()=>{
 const {luaRarityOf,rollLuaLoot,LUA_DROP_CATALOG}=await import('../../src/shared/regras/loot.js');
 const {GameRng}=await import('../../src/shared/regras/rng.js');
 for(const key of Object.keys(LUA_DROP_CATALOG))
  for(let i=0;i<100;i++) assert.ok(luaRarityOf(key,i/100,false)>=2);
 assert.equal(luaRarityOf('vigia_carmesim',0.001,false),4);
 assert.equal(luaRarityOf('golem_sangue',0.001,false),5);
 assert.equal(luaRarityOf('golem_sangue',0.5,true),4);
 const st={inventory:[],nextItemId:1,level:3};
 const first=rollLuaLoot(st,'golem_sangue',new GameRng(42));
 assert.equal(first.item.name,'Coração do Golem');
 assert.ok(first.item.rarity>=4);
 assert.equal(st.luaGolemVitorias,1);
 const st2={inventory:[],nextItemId:1,level:2};
 const drop=rollLuaLoot(st2,'tecela_carmesim',new GameRng(7));
 assert.ok(LUA_DROP_CATALOG.tecela_carmesim.some(c=>c.name===drop.item.name));
 assert.ok(drop.item.rarity>=2&&drop.item.rarity<=4);
});
