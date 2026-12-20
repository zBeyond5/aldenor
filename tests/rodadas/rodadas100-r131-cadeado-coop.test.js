import { test } from "node:test";
import assert from "node:assert/strict";
import { fixtureCampaign, makeCmd, room } from "../support/coop.js";

// r131 (L40-1/L40-3/L40-2): cadeado de carga abre no coop como no
// solo, assinatura herda o elemento da arma e o log nomeia o fator.
function setup(classes = ["ladino", "clerigo"], level = 10) {
  const s = fixtureCampaign(7, classes, level);
  room.startFixtureEncounter(s, { foes: [{ key: "brigao_do_naufragio" }], chapter: 2 });
  const b = s.world.encounter.battle;
  const foe = b.foes[0];
  foe.hp = foe.maxHp = 500;
  foe.intent = { type: "carga", bruto: 30, targetId: "a", label: "Ataque grande → A",
    charge: { name: "Corte Salino", statusOnHit: "sangramento", remaining: 2, opened: [],
      locks: [{ type: "status", value: "sangramento" }, { type: "elemento", value: "sombra" }] } };
  return { s, b, foe, cmd: makeCmd() };
}
const choose = (cmd, s, id, action, extra = {}) => cmd(s, id, "battle.choose",
  { battleId: s.world.encounter.id, roundId: s.world.encounter.battle.round,
    action, confirm: true, ...extra });

test("r131: golpe certo abre os dois cadeados e interrompe a carga coop", () => {
  const { s, b, foe, cmd } = setup();
  b.players.a.weaponType = "adaga";
  b.players.a.weaponCatalogId = "adaga_da_mare"; // sombra + sangramento
  const hpA = b.players.a.hp;
  assert.equal(choose(cmd, s, "a", "attack", { targetId: foe.id }).ok, true);
  assert.equal(choose(cmd, s, "b", "defend").ok, true);
  assert.ok(b.log.some((l) => l.includes("Cadeados abertos") && l.includes("interrompido")),
    b.log.join(" | "));
  assert.ok(b.log.some((l) => l.includes("sombra: fraqueza ×2")), b.log.join(" | "));
  assert.equal(b.players.a.hp, hpA); // carga interrompida não bate
});

test("r131: golpe errado não abre cadeado e log nomeia resistência", () => {
  const { s, b, foe, cmd } = setup();
  b.players.a.weaponType = "espada";
  b.players.a.weaponCatalogId = "espada_salina"; // luz+quebrar: nenhum dos dois
  choose(cmd, s, "a", "attack", { targetId: foe.id });
  choose(cmd, s, "b", "defend");
  assert.ok(!b.log.some((l) => l.includes("Cadeado")), b.log.join(" | "));
  assert.ok(b.log.some((l) => l.includes("luz: resistido ×0,5")), b.log.join(" | "));
});

test("r131: assinatura coop herda elemento da arma (fraqueza no log)", () => {
  const { s, b, foe, cmd } = setup();
  b.players.a.weaponType = "adaga";
  b.players.a.weaponCatalogId = "adaga_da_mare";
  b.players.a.mp = b.players.a.maxMp = 30;
  assert.equal(choose(cmd, s, "a", "sig", { targetId: foe.id }).ok, true);
  choose(cmd, s, "b", "defend");
  assert.ok(b.log.some((l) => l.includes("golpe furtivo") && l.includes("sombra: fraqueza ×2")),
    b.log.join(" | "));
  assert.ok(b.log.some((l) => l.includes("Cadeado") || l.includes("Cadeados")), b.log.join(" | "));
});
