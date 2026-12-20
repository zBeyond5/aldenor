// r93 (L4-5): onboarding coop explica dupla/código/progresso.
"use strict";
const test=require("node:test");const assert=require("node:assert/strict");
const fs=require("node:fs");const path=require("node:path");
const s=fs.readFileSync(path.join(__dirname,"..","..","src/game/coop/25-multiplayer-flag.js"),"utf8");
test("painel explica campanha da dupla sem clique novo",()=>{
  assert.match(s,/Campanha para dois: crie e envie o código de convite/);
  assert.match(s,/O mundo e o progresso são da dupla; nível, ouro e itens são de cada herói/);
  assert.match(s,/Recebeu um código ou link do companheiro\?/);
});
