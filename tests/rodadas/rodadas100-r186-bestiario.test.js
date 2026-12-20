import {test} from "node:test";import assert from "node:assert/strict";
import {luaJanelaTextoOf} from "../../src/shared/expansao/lua-sangrenta.js";
test("r186 faixa sem noite exata; legado/zerado/completo",()=>{
 assert.match(luaJanelaTextoOf(null,0,false),/primeira lua/);
 const st={proximaNoite:7,ultimaNoite:4,avisadaNoite:-1,eventos:2};
 const t=luaJanelaTextoOf(st,5*300+10,false);assert.match(t,/2–4 noites/);assert.doesNotMatch(t,/7|em 2 noite\./);
 assert.match(luaJanelaTextoOf(st,7*300+200,false),/no céu agora/);});
