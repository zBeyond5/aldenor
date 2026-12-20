import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("leva138 Maren/Eldrin alcancaveis",()=>{
 assert.match(readFileSync("src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js","utf8"),/tecelaEtapaOf\(S\.luaTecela\) === 1/);
 assert.doesNotMatch(readFileSync("src/game/mundo/15-movimento-e-interacao.js","utf8"),/luaFala && npc\.id !== "anciao"/);});
