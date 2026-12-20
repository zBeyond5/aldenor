// r91 (L7-1): tela de conclusão do Capítulo II.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const { readCss } = require('../support/css.js');
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("solo: transição abre showEndCap2, sem card; CTA NG+ dois toques", () => {
  assert.match(read("src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js"), /showEndCap2\(\{ pending: pending \}\)/);
  const s = read("src/game/combate/18-turnos-e-desfechos.js");
  assert.match(s, /Dois de três/); assert.match(s, /Novo jogo\+ — tier/);
  assert.match(s, /Tier máximo do novo jogo\+ alcançado/);
  assert.match(s, /Continuar explorando/);
  assert.match(read("src/game/ui/24-tela-inicial-e-retrato.js"), /Confirmar novo jogo+/);
  assert.match(read("src/game/ui/24-tela-inicial-e-retrato.js"), /commitNgPlus\(\)/);
});
test("coop: transição false→true uma vez; NG+ pela dupla", () => {
  const s = read("src/game/coop/25-multiplayer-flag.js");
  assert.match(s, /!prevDois && nowDois/);
  assert.match(s, /coopNgPlusRequest/);
  assert.match(s, /ngplus\.request/);
});
test("resumo 6 cards e compacto 320", () => {
  const s = read("src/game/combate/18-turnos-e-desfechos.js");
  for (const k of ["Monstros derrotados","Conjunto Amanhecer","Regiões visitadas","Ciclo"])
    assert.ok(s.includes(k), k);
  assert.match(readCss(), /max-width: 359px/);
});
