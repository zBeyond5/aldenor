import { test } from "node:test";
import assert from "node:assert/strict";
import { newCoopCampaign, room } from "../support/coop.js";
import { refreshPlayer } from "../../src/coop/servidor/campaign.js";
let seq=0, now=900000;
const cmd=(s,a,t,p)=>room.applyCommand(s,{id:"r128-"+(++seq),actorId:a,type:t,payload:p,revision:s.revision},now+=200);
test("r128 kit coop igual ao solo + consumivel + reparo (L35-2)",()=>{
  const s=newCoopCampaign(7);
  s.world.flags.bossDead=true; s.world.flags.questMain=true;
  s.players.a.pos={x:10,y:16}; s.players.b.pos={x:12,y:16};
  const ess0=s.players.a.essences;
  assert.equal(cmd(s,"a","ceremony.choose",{classId:"mago"}).ok,true);
  const caj=s.players.a.inventory.find(i=>i.catalogId==="cajado_de_carvalho");
  assert.deepEqual([caj.rarity,caj.atk,caj.def,caj.hp,caj.mp],[0,0,0,1,1]);
  assert.equal(s.players.a.essences,ess0+1);
  const pot0=s.players.b.potionsMaior;
  assert.equal(cmd(s,"b","ceremony.choose",{classId:"clerigo"}).ok,true);
  const maca=s.players.b.inventory.find(i=>i.catalogId==="maca_do_amanhecer");
  assert.deepEqual([maca.rarity,maca.atk,maca.def],[0,0,1]);
  assert.equal(s.players.b.potionsMaior,pot0+1);
  // reparo aditivo de kit ja quebrado
  const broken={inventory:[{id:1,slot:"espada",catalogId:"espada_longa_do_amanhecer",
    name:"Espada Longa do Amanhecer",weaponType:"espada",level:3,def:0,hp:0,mp:0}],
    equipped:{},level:3,hp:10,maxHp:32,mp:5,maxMp:10,classChosen:true,classId:"cavaleiro"};
  refreshPlayer(broken);
  assert.deepEqual([broken.inventory[0].rarity,broken.inventory[0].atk,broken.inventory[0].def],[0,1,1]);
});
