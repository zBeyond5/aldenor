import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r137/L42-3: cadência mínima global PASSO_MIN_MS no tryMove (r142)", () => {
  const m = src("15-movimento-e-interacao.js");
  assert.ok(m.includes("nowStep - lastStepAt < PASSO_MIN_MS"));
  assert.ok(m.includes("held.left && !held.right")); // opostas cancelam
});
test("r137/L42-1/2: direcional dono único + deslizar troca direção", () => {
  const c = src("23-acoes-e-controles.js");
  assert.ok(c.includes("dpadOwner") && c.includes("2º dedo ignorado"));
  assert.ok(c.includes('addEventListener("pointermove"') && c.includes("elementFromPoint"));
  assert.ok(c.includes("dpad-active"));
});
test("r137/A3-139: teclado batalha completo + Tab preso no painel", () => {
  const c = src("23-acoes-e-controles.js");
  for (const k of ["Digit1", "Digit5", "KeyG", "KeyR", "KeyQ", "KeyF", "KeyP", "Escape", "Tab"])
    assert.ok(c.includes(k), k);
});
