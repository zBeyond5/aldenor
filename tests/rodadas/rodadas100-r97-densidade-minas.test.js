// r97 (L7-4): densidade Minas/Coração diferenciadas.
"use strict";
const test=require("node:test");const assert=require("node:assert/strict");
const fs=require("node:fs");const path=require("node:path");
const s=fs.readFileSync(path.join(__dirname,"..","..","src/game/mundo/11-terreno-e-decoracao.js"),"utf8");
test("Minas fria × Coração quente, viga/lanterna, juntas",()=>{
  for(const k of ["Minas cinza-fria × Coração quente","juntas de placa","viga de suporte + lanterna","fissura de piso com brasa","fumaça em camadas"])
    assert.ok(s.includes(k),k);
});
