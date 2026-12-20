// r83 (playtest item 3): menu transiciona, arena não redimensiona.
// Medido 390x844 antes: painel 365 (principal) -> 415 (habilidades)
// -> 465 (itens). Depois: 389 nos três estados, deck fixo 148px.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const { readCss } = require('../support/css.js');
const read = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8");
test("deck paginado: uma página por vez, com voltar", () => {
  const s = read("src/game/ui/20-painel-e-hud.js");
  assert.match(s, /data-page="skills"/); assert.match(s, /data-page="items"/);
  assert.match(s, /data-page="main"/); assert.match(s, /data-act="cmd-back"/);
  assert.doesNotMatch(s, /cmd-sub" data-cmd="skills"' \+ \(battleCmdOpen/);
});
test("altura pelo conteúdo em retrato (r291) + transição soft com reduzir movimento", () => {
  const css = readCss();
  assert.doesNotMatch(css, /body\[data-mode="battle"\] \.cmd-deck \{ height: 148px/);
  assert.match(css, /@keyframes cmd-page-in/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s+\.cmd-deck\.cmd-enter \{ animation: none/);
});
test("ação escolhida volta à página principal", () => {
  assert.match(read("src/game/combate/18-turnos-e-desfechos.js"),
    /battleCmdOpen = null; \/\/ ação escolhida/);
});
