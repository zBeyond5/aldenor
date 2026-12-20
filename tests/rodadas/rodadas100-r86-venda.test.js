// r86 (playtest 21:59 item 6): vender itens/poções nas lojas.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../support/coop.js"; // injeta dados solo extraídos
import { shopSell, itemSellPriceOf } from "../../src/coop/servidor/campaign.js";

const solo = readFileSync(new URL("../../src/game/sistemas/06-estado-e-equipamentos.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../../src/game/ui/20-painel-e-hud.js", import.meta.url), "utf8");

function actor() {
  return { id: "p1", gold: 10, potions: 2, essences: 1, elixirs: 0, bag: { tonico_salino: 1 },
    inventory: [
      { id: 1, slot: "espada", rarity: 0, level: 1, name: "Espada Comum" },
      { id: 2, slot: "anel", rarity: 4, level: 9, name: "Anel Lendário" },
      { id: 3, slot: "espada", rarity: 2, level: 5, name: "Presente", catalogId: "espada_longa_do_amanhecer" },
    ],
    equipped: { anel: 2 }, hp: 10, maxHp: 20, mp: 5, maxMp: 10, level: 9,
    classId: null, classChosen: false, talents: {}, obtained: {}, fragments: 0 };
}

test("preço round((3+nível)×mult²), abaixo do preço de compra", () => {
  assert.equal(itemSellPriceOf({ rarity: 0, level: 1 }), 4);
  assert.equal(itemSellPriceOf({ rarity: 1, level: 9 }), 17); // compra 60-70
  assert.equal(itemSellPriceOf({ rarity: 4, level: 9 }), 48);
  assert.equal(itemSellPriceOf({ rarity: 5, level: 9 }), 69);
  assert.match(solo, /Math\.round\(\(3 \+ \(it\.level \|\| 1\)\) \* mult \* mult\)/);
});

test("servidor vende equipamento (equipado desequipa) e consumível metade", () => {
  const a = actor(); const ev = [];
  assert.equal(shopSell({}, a, "borin", 1, ev).price, 4);
  assert.equal(a.gold, 14);
  assert.equal(shopSell({}, a, "tomas", 2, ev).price, 48);
  assert.equal(a.equipped.anel, undefined);
  assert.equal(shopSell({}, a, "borin", "pocao", ev).price, 7);
  assert.equal(a.potions, 1);
  assert.equal(shopSell({}, a, "tomas", "tonico_salino", ev).price, 4);
});

test("kit da cerimônia não vende; material só no Tomas", () => {
  const a = actor(); a.bag.fibra_costeira = 1; const ev = [];
  assert.match(shopSell({}, a, "borin", 3, ev).error, /cerimônia/);
  assert.match(shopSell({}, a, "borin", "fibra_costeira", ev).error, /Tomas/);
  assert.ok(shopSell({}, a, "tomas", "fibra_costeira", ev).ok);
});

test("solo: confirmação raro+/equipado e seção nas duas lojas", () => {
  assert.match(solo, /it\.rarity >= 2 \|\| equipped/);
  assert.match(panel, /Borin compra e desmonta/);
  assert.match(panel, /Tomas também compra da mochila/);
});
