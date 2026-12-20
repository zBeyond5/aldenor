import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r133: Fugir declara 60% e custo da falha solo+coop (L34-4)", () => {
  assert.ok(src("20-painel-e-hud.js").includes("Fugir · 60%"));
  assert.ok(src("20-painel-e-hud.js").includes("se falhar, você perde o turno"));
  assert.ok(src("25-multiplayer-flag.js").includes("60% de chance, os dois precisam escolher"));
});
test("r133: Recuar diz efeito real — acompanha na mesma rodada (L34-5)", () => {
  const solo = src("20-painel-e-hud.js");
  assert.ok(solo.includes("acompanha na mesma rodada e volta a engajar"));
  assert.ok(solo.includes("escapar da carga"));
  assert.ok(src("25-multiplayer-flag.js").includes("acompanham na mesma rodada"));
});
