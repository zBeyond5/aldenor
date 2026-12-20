import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../../src/game/coop/25-multiplayer-flag.js", import.meta.url), "utf8");
test("r139/L41-2: distância com nome no coop (Engajado/Alcance/Longe)", () => {
  assert.ok(src.includes("DISTANCE_LABELS[mine.distances[f.id] || 0]"));
  assert.ok(!src.includes('" · dist. "'));
});
test("r139/L41-3: Confirmar nomeia o alvo mirado", () => {
  assert.ok(src.includes('selFoe ? " → " + esc(selFoe.name)'));
});
test("r139/L38-1: sincronia em texto + aria, não só pips/title", () => {
  assert.ok(src.includes('>Sincronia ' + "' + b.synchrony + " + '"/5 "'));
  assert.ok(src.includes('aria-label="Sincronia '));
});
