import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r134: crossfade de cena medido no código (desce 0,16s sobe 0,55s)", () => {
  const a = src("07-audio-e-musica.js");
  assert.ok(a.includes("linearRampToValueAtTime(0.0001, t + 0.16)"));
  assert.ok(a.includes("linearRampToValueAtTime(1, t + 0.55)"));
});
test("r134: ducking diálogo 0,45 / telegraph chefe 0,6 com volta suave", () => {
  const a = src("07-audio-e-musica.js");
  assert.ok(a.includes("musicDuck") && a.includes("applyDucking"));
  assert.ok(a.includes('S.mode === "dialog") want = 0.45'));
  assert.ok(a.includes("want = 0.6") && a.includes("setTargetAtTime(want, audioCtx.currentTime, 0.25)"));
});
test("r134: passos por terreno cobrem Costa (areia) além dos 5 kinds", () => {
  assert.ok(src("12-cenario-e-personagens.js").includes('b === "costa") return "areia"'));
  const a = src("07-audio-e-musica.js");
  for (const k of ["grama", "terra", "areia", "pedra", "madeira"]) assert.ok(a.includes(k + ":"), k);
});
