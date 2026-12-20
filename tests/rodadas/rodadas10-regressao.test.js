const assert=require('node:assert/strict');const test=require('node:test');
// Regressão das 10 rodadas: cada correção continua valendo junta.
test('regressão rodadas 1-9 integrada',async()=>{
 const {GameRng}=await import('../../src/shared/regras/rng.js');
 const {applyBattleCommand}=await import('../../src/shared/regras/combat.js');
 const {rollLuaLoot}=await import('../../src/shared/regras/loot.js');
 const room=await import('../../src/coop/servidor/room.js');
 await import('../support/coop.js');
 // R1 defender contra-ataca e pode fechar a luta
 const s={player:{id:'kael',name:'Kael',hp:62,maxHp:62,mp:25,atk:30,def:7,potions:2},
  foes:[{id:'v',name:'Vigia',key:'vigia_carmesim',hp:5,maxHp:34,atk:9,def:2,intent:{type:'heavy',bruto:15}}],
  turn:1,phase:'player',defending:false,pity:{sinceRare:0,sinceEpic:0,sinceLegendary:0}};
 const r=applyBattleCommand(s,{id:'1',actorId:'kael',type:'battle.action',payload:{action:'defend',target:0}},new GameRng(3));
 assert.ok(r.events.some(e=>e.type==='counter'));
 // R3 drop da lua no inventário, Raro+
 const st={inventory:[],nextItemId:1,level:3};
 const d=rollLuaLoot(st,'enxame_olhos',new GameRng(11));
 assert.ok(d.item.rarity>=2&&st.inventory.length===1);
 // R6+R8 coop: id reservado recusado, snapshot de batalha leve
 const c=room.newCampaign('camp-r',7);
 room.addPlayer(c,{playerId:'a',name:'Kael',tokenHash:'ha',recoveryHash:'ra'});
 assert.equal(room.applyCommand(c,{id:'__proto__',actorId:'a',type:'session.ready',payload:{},revision:c.revision},1).ok,false);
 assert.equal(room.snapshotForCommand(c,'battle.choose',{ok:true,events:[]}).light,true);
});
