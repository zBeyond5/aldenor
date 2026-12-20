import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
const core = (f) => readFileSync(new URL("../../src/shared/regras/" + f, import.meta.url), "utf8");
test("r138/L40-4: 5 armas declaram elemento+status na loja e no itemStatsText", () => {
  const loja = src("04-costa-e-minas.js");
  for (const t of ["luz e quebrar", "luz e enfraquecer", "sombra e sangramento",
                   "gelo e congelar/dormir", "fogo e queimadura"]) assert.ok(loja.includes(t), t);
  assert.ok(src("06-estado-e-equipamentos.js").includes("weaponElementStatus(it)"));
});
test("r138/L40-6: neutro honesto solo/coop/legado; bestiário e Ajuda sem regra falsa", () => {
  assert.ok(core("combat.js").includes("sem efeito elemental"));
  assert.ok(core("coop-combat.js").includes("sem efeito elemental"));
  assert.ok(src("17-encontros-de-batalha.js").includes("sem efeito elemental"));
  const menu = src("21-menu.js");
  assert.ok(!menu.includes("aceita todos os status enfraquecidos (chefe)"));
  assert.ok(menu.includes("couraça: sem ×2"));
});
