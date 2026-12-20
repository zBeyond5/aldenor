import {test} from "node:test";import assert from "node:assert/strict";
import {vigiliaOndaOf,vigiliaEstadoOf} from "../../src/shared/expansao/lua-sangrenta.js";import {readFileSync} from "node:fs";
test("r183 2 ondas aprovadas, recompensa << desmontar, save aditivo",()=>{
 assert.deepEqual([vigiliaOndaOf(0).key,vigiliaOndaOf(1).key],["enxame_olhos","tecela_carmesim"]);
 assert.equal(vigiliaOndaOf(2),null);
 const frag=vigiliaOndaOf(0).fragmentos+vigiliaOndaOf(1).fragmentos;
 assert.ok(frag===2 && frag<0.53*10,"2/noite << 5,3/dia desmontar");
 assert.deepEqual(vigiliaEstadoOf({noite:1,onda:2,feitas:3},5),{noite:5,onda:0,feitas:3});
 assert.match(readFileSync("src/game/sistemas/22-salvamento.js","utf8"),/"luaVigilia"/);
 assert.match(readFileSync("src/game/mundo/15-movimento-e-interacao.js","utf8"),/PROTEGER O REFÚGIO/);});
