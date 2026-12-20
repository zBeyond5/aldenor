import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
test("r132: fmtNum pt-BR é fonte única e cobre HUD/loja/menu/coop", () => {
  const estado = src("06-estado-e-equipamentos.js");
  assert.match(estado, /function fmtNum\(n\)[\s\S]*toLocaleString\("pt-BR"\)/);
  assert.equal((1234567).toLocaleString("pt-BR"), "1.234.567");
  for (const f of ["20-painel-e-hud.js", "21-menu.js", "25-multiplayer-flag.js"])
    assert.ok(src(f).includes("fmtNum("), f + " sem fmtNum");
  assert.ok(!src("20-painel-e-hud.js").includes('hudSet("gold", E.hudGold, String(S.gold))'));
});
test("r132: HUD da Lua legível e cena aria nomeia aviso/ativa", () => {
  const hud = src("20-painel-e-hud.js");
  assert.ok(hud.includes('"● Lua Sangrenta"') && hud.includes('"◐ Lua esta noite"'));
  assert.ok(hud.includes('"lua sangrenta"') && hud.includes("lua sangrenta esta noite"));
  const css = readCss();
  assert.ok(css.includes(".hud .phase.lua")); // forma+cor, não só cor
});
