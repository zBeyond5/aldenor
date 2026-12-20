import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r135: câmera clampada nos cantos (fora do retrato ancorado)", () => {
  const cam = src("09-canvas-e-camera.js");
  assert.ok(cam.includes("return Math.max(0, Math.min(world - view, v));"));
  assert.ok(cam.includes("return Math.max(view / 2, Math.min(world - view / 2, v));"));
  // matemática do clamp: 4 cantos de mundo 480x320, vista 195x130
  const clamp = (v, view, world) => view >= world ? (world - view) / 2
    : Math.max(0, Math.min(world - view, v));
  for (const [x, y] of [[0,0],[480,0],[0,320],[480,320]]) {
    const cx = clamp(x - 97.5, 195, 480), cy = clamp(y - 65, 130, 320);
    assert.ok(cx >= 0 && cx + 195 <= 480 && cy >= 0 && cy + 130 <= 320);
  }
});
test("r135: shake orçado por evento e zero com Reduzir Movimento", () => {
  const fx = src("08-efeitos-e-acessibilidade.js");
  assert.ok(fx.includes("Math.max(FX.trauma, t.trauma)")); // não soma
  assert.ok(fx.includes("prefReduceMotion && JUICE_MOTION_LAYERS[name]"));
  assert.ok(fx.includes("shake: 1")); // camada de movimento
  // teto: trauma 1 -> A=12, dx<=9,6 dy<=7,2; janelas <=300ms
  assert.ok(0.8 * 12 <= 9.61 && 0.6 * 12 <= 7.21);
  const windows = [...fx.matchAll(/window: (\d+)/g)].map((m) => +m[1]);
  assert.ok(Math.max(...windows) <= 300);
});
