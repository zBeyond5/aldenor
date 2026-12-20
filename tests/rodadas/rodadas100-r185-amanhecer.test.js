import {test} from "node:test";import assert from "node:assert/strict";
import {luaFaseSocialOf,luaFalaNpcOf} from "../../src/shared/expansao/lua-sangrenta.js";import {readFileSync} from "node:fs";
test("r185 matriz fase x NPC + cena 1x",()=>{
 const st={proximaNoite:1,ultimaNoite:-1,avisadaNoite:1,eventos:0};
 assert.equal(luaFaseSocialOf(st,1*300+150),"vespera");
 assert.equal(luaFaseSocialOf({...st,ultimaNoite:1,eventos:1},1*300+200),"refugio");
 assert.equal(luaFaseSocialOf({proximaNoite:4,ultimaNoite:1,avisadaNoite:-1,eventos:1},2*300+10),"manha");
 for(const npc of["anciao","mira","borin","maren"])for(const f of["vespera","refugio","manha"])
  assert.ok(luaFalaNpcOf(npc,f),npc+f);
 assert.match(readFileSync("src/game/sistemas/06-estado-e-equipamentos.js","utf8"),/luaCenaAmanhecer = true/);});
