import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r136: typewriter 125 chars/s, toque completa, janela anti-duplo toque 250ms", () => {
  const d = src("15-movimento-e-interacao.js");
  assert.ok(d.includes("S.dialog.typed += 3") && d.includes("}, 24);")); // 125/s
  assert.ok(d.includes("completedAt") && d.includes("< 250") && d.includes("completedBy"));
  assert.ok(d.includes("lineAlreadySeen")); // fala lida instantânea
});
test("r136: criador — matriz sanitize/key/describe íntegra nos extremos", () => {
  const code = readFileSync(new URL("../../src/game/arte/appearance.js", import.meta.url), "utf8");
  const ctx = { window: {} }; vm.runInNewContext(code, ctx);
  const AP = ctx.window.AldenorAppearance;
  const keys = new Set();
  for (const skin of [0, 5]) for (const hairStyle of [0, 5])
  for (const hairColor of [0, 7]) for (const eyeColor of [0, 3])
  for (const outfit of [0, 3]) for (const outfitColor of [0, 5])
  for (const accessory of [0, 2]) {
    const a = { skin, hairStyle, hairColor, eyeColor, outfit, outfitColor, accessory };
    assert.equal(JSON.stringify(AP.sanitize(a)), JSON.stringify(a));
    keys.add(AP.key(a));
    assert.ok(AP.describe(a).length > 5);
    const pal = AP.heroPalette(a, { S: "#000", K: "#000" });
    assert.ok(pal && typeof pal === "object");
  }
  assert.equal(keys.size, 128); // extremos todos distintos
  assert.equal(JSON.stringify(AP.sanitize(null)), JSON.stringify(AP.DEFAULT));
  assert.equal(AP.sanitize({ skin: 99, hairStyle: -1 }).skin, 5);
});
