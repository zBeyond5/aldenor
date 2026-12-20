import {test} from "node:test"; import assert from "node:assert/strict";
import {readFileSync} from "node:fs"; import * as room from "../../src/coop/servidor/room.js"; import "../support/coop.js";
test("r152 parceiro allowlist: campo ficticio e bolso nao viajam",()=>{
 const s=room.newCampaign("r152",7);
 room.addPlayer(s,{playerId:"a",name:"Kael",tokenHash:"ha",recoveryHash:"ra"});
 room.addPlayer(s,{playerId:"b",name:"Aliada",tokenHash:"hb",recoveryHash:"rb"});
 s.players.b.campoFaseB="segredo"; s.players.b.potionsMaior=9; s.players.b.lastMoveAt=123;
 s.world.campoFaseB=1; s.campoFaseB=2;
 const snap=room.snapshot(s,{forPlayer:"a"});
 const b=snap.players.b;
 for(const k of ["campoFaseB","potionsMaior","lastMoveAt","gold","inventory","potions","talents","xp","tokenHash"]) assert.equal(k in b,false,k);
 for(const k of ["name","level","hp","pos","connected","pubEquip"]) assert.ok(k in b,k);
 assert.equal("campoFaseB" in snap.world,false); assert.equal("campoFaseB" in snap,false);
 assert.ok("inventory" in snap.players.a); // proprio continua completo
 console.log("snapshot bytes",JSON.stringify(snap).length,"parceiro",JSON.stringify(b).length);
});
test("r152 JSON no-store+nosniff worker e node",()=>{
 for(const f of ["src/coop/servidor/worker.js","src/coop/servidor/node-server.js"]){
  const src=readFileSync(f,"utf8"); assert.match(src,/no-store/); assert.match(src,/nosniff/); }
});
