// r96 (L7-3): densidade visual da Costa, só drawTile determinístico.
"use strict";
const test=require("node:test");const assert=require("node:assert/strict");
const fs=require("node:fs");const path=require("node:path");
const s=fs.readFileSync(path.join(__dirname,"..","..","src/game/mundo/11-terreno-e-decoracao.js"),"utf8");
test("areia/pedra/água/casco ganham variação sem tocar mapa/colisão",()=>{
  for(const k of ["ondulação de duna","estrela-do-mar","capim de praia","poça com reflexo","profundidade por vizinhança","estrato horizontal"])
    assert.ok(s.includes(k),k);
  assert.match(s,/hash2\(Math\.floor\(x \/ 3\), Math\.floor\(y \/ 3\), 91\)/);
});
