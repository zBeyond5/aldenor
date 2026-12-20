import {test} from "node:test";import assert from "node:assert/strict";
import {LUA_COSTA_MOB_FLAG,luaCostaEncounterOf,luaIsRefuge,luaAvisoTextoOf} from "../../src/shared/expansao/lua-sangrenta.js";
import {readFileSync} from "node:fs";
test("r181 flag desligada: 0 mob Lua na Costa; tabela válida em harness",()=>{
 assert.equal(LUA_COSTA_MOB_FLAG,false);
 for(let i=0;i<1000;i++) assert.equal(luaCostaEncounterOf(i/1000,3,LUA_COSTA_MOB_FLAG),null);
 const keys=new Set();for(let i=0;i<1000;i++)keys.add(luaCostaEncounterOf(i/1000,3,true).key);
 assert.ok(keys.has("enxame_olhos")&&keys.has("tecela_carmesim"));});
test("r181 refúgio acampamento + aviso 1ª Lua ensina oportunidade",()=>{
 assert.equal(luaIsRefuge("costa_do_naufragio",16,2),true);
 assert.equal(luaIsRefuge("costa_do_naufragio",10,20),false);
 assert.match(luaAvisoTextoOf(0),/recompensa/);assert.doesNotMatch(luaAvisoTextoOf(0),/Golem|Mítico|drop/i);
 assert.match(readFileSync("src/game/arte/10-iluminacao-e-sprites.js","utf8"),/acampamento refúgio/);});
