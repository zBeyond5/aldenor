import { test } from "node:test";
import assert from "node:assert/strict";
import { newCoopCampaign, room } from "../support/coop.js";
let seq=0, now=950000;
const cmd=(s,a,p)=>room.applyCommand(s,{id:"r129-"+(++seq),actorId:a,type:"npc.interact",payload:p,revision:s.revision},now+=200);
test("r129 cerimonia coop: previa nao sela, confirmar sela (L35-1)",()=>{
  const s=newCoopCampaign(9);
  s.world.flags.bossDead=true; s.world.flags.questMain=true;
  s.players.a.pos={x:10,y:16}; s.players.b.pos={x:12,y:16};
  assert.equal(cmd(s,"a",{npcId:"anciao"}).ok,true);
  assert.ok(s.world.dialogue.choices.every(c=>/Arma:/.test(c.label)));
  assert.equal(cmd(s,"a",{npcId:"anciao",choice:"mago"}).ok,true);
  assert.equal(s.players.a.classChosen,false); // previa nao sela
  assert.match(s.world.dialogue.lines.map(l=>l.text||l).join(" "),/Cajado de Carvalho/);
  assert.deepEqual(s.world.dialogue.choices.map(c=>c.id),["confirmar:mago","voltar"]);
  assert.equal(cmd(s,"a",{npcId:"anciao",choice:"voltar"}).ok,true);
  assert.equal(s.players.a.classChosen,false);
  assert.equal(cmd(s,"a",{npcId:"anciao",choice:"mago"}).ok,true);
  assert.equal(cmd(s,"a",{npcId:"anciao",choice:"confirmar:mago"}).ok,true);
  assert.equal(s.players.a.classChosen,true);
  assert.equal(s.players.a.classId,"mago");
});
