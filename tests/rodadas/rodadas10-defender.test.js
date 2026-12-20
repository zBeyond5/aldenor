const assert=require('node:assert/strict'); const test=require('node:test');
test('defender absorve metade e contra-ataca (rodada 1)',async()=>{
 const {GameRng}=await import('../../src/shared/regras/rng.js');
 const {applyBattleCommand}=await import('../../src/shared/regras/combat.js');
 const s={player:{id:'kael',name:'Kael',hp:62,maxHp:62,mp:25,atk:17,def:7,potions:2},
  foes:[{id:'vigia',name:'Vigia',hp:34,maxHp:34,atk:9,def:2,intent:{type:'heavy',bruto:15}}],
  turn:1,phase:'player',defending:false,pity:{sinceRare:0,sinceEpic:0,sinceLegendary:0}};
 const r=applyBattleCommand(s,{id:'1',actorId:'kael',type:'battle.action',payload:{action:'defend',target:0}},new GameRng(7));
 assert.equal(r.ok,true);
 const counter=r.events.find(e=>e.type==='counter');
 assert.ok(counter,'evento counter presente');
 assert.ok(counter.data.dmg>=1);
 assert.ok(s.foes[0].hp<34,'inimigo perdeu HP no contra-ataque');
});
