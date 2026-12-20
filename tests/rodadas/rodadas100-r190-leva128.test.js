import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("leva128 piso HP vitória coop com caído",()=>{
 assert.match(readFileSync("src/shared/regras/coop-combat.js","utf8"),/won && cp\.hp <= 0/);});
