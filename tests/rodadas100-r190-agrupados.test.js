import {test} from "node:test";import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("agrupados leva110/118/119",()=>{
 assert.match(readFileSync("src/styles.css","utf8"),/#aldenorTitle \.sheet:not\(\[hidden\]\) \{ animation: none/);
 assert.match(readFileSync("src/game/20-painel-e-hud.js","utf8"),/luaIconIdOf\(it\)/);
 const coop=readFileSync("src/game/25-multiplayer-flag.js","utf8");
 assert.match(coop,/session\.configure", \{ name: newName \}/);
 assert.match(readFileSync("server/room.js","utf8"),/pl\.appearance !== undefined/);});
