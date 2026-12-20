// r87 (playtest 21:59 item 7): desmontar na forja por fragmentos.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../support/coop.js";
import { inventoryDismantle, DISMANTLE_FRAGMENTS } from "../../src/coop/servidor/campaign.js";

const solo = readFileSync(new URL("../../src/game/sistemas/06-estado-e-equipamentos.js", import.meta.url), "utf8");

function actor() {
  return { id: "p1", gold: 0, fragments: 1, bag: {},
    inventory: [
      { id: 1, slot: "botas", rarity: 0, level: 2, name: "Botas" },
      { id: 2, slot: "armadura", rarity: 5, level: 9, name: "Couraça do Golem", luaOrigem: "golem_de_sangue" },
      { id: 3, slot: "espada", rarity: 2, level: 5, name: "Presente", catalogId: "espada_longa_do_amanhecer" },
    ],
    equipped: { armadura: 2 }, hp: 10, maxHp: 20, mp: 5, maxMp: 10, level: 9,
    classId: null, classChosen: false, talents: {}, obtained: {} };
}

test("tabela [1,1,2,3,5,8] vs reroll 3 / upgrade 10 (sem loop)", () => {
  assert.deepEqual(DISMANTLE_FRAGMENTS, [1, 1, 2, 3, 5, 8]);
  assert.ok(DISMANTLE_FRAGMENTS[5] < 10, "Mítico não paga upgrade sozinho");
  assert.match(solo, /DISMANTLE_FRAGMENTS = \[1, 1, 2, 3, 5, 8\]/);
});

test("servidor desmonta (Lua inclusa, equipado desequipa), kit fora", () => {
  const a = actor(); const ev = [];
  assert.equal(inventoryDismantle({}, a, 1, ev).fragments, 1);
  assert.equal(inventoryDismantle({}, a, 2, ev).fragments, 8);
  assert.equal(a.fragments, 10);
  assert.equal(a.equipped.armadura, undefined);
  assert.match(inventoryDismantle({}, a, 3, ev).error, /cerimônia/);
});

test("solo confirma Lendário/Mítico/equipado em dois toques", () => {
  assert.match(solo, /it\.rarity >= 4 \|\| equipped/);
});
