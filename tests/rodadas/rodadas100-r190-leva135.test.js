import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("leva135 lootbeam condicional",()=>{
 const s=readFileSync("src/game/combate/18-turnos-e-desfechos.js","utf8");
 assert.match(s,/enxame_olhos"\) \{[\s\S]{0,300}lootbeam/);});
