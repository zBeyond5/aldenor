import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import * as cc from "../../src/shared/regras/coop-combat.js";
import { GameRng } from "../../src/shared/regras/rng.js";
import { fixtureCampaign, solo } from "../support/coop.js";

// Lua Sangrenta fatia (b) no jogo (2026-12-17): Vigia, Tecelã e
// Golem de Sangue jogáveis solo e coop pela tabela única do Core.
// A regra pura (tabela/fases/intenção/fuga) está em
// lua-sangrenta-mobs-core.test.js; aqui, a fiação nos dois lados.

const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");

test("extração coop: Golem é boss, Vigia/Tecelã são elites natos", () => {
  const e = solo.enemies;
  assert.equal(e.golem_sangue.boss, true);
  assert.deepEqual(
    [e.golem_sangue.hp, e.golem_sangue.atk, e.golem_sangue.def], [50, 8, 2]);
  assert.equal(e.vigia_carmesim.elite, true);
  assert.equal(e.vigia_carmesim.boss, false);
  assert.equal(e.tecela_carmesim.elite, true);
  assert.equal(e.enxame_olhos.boss, false);
});

test("coop: elite nato não escala de novo; boss escala como boss", () => {
  const s = fixtureCampaign(11);
  assert.equal(room.startFixtureEncounter(s,
    { chapter: 1, foes: [{ key: "vigia_carmesim" }] }).ok, true);
  const vigia = s.world.encounter.battle.foes[0];
  assert.equal(vigia.elite, true);
  assert.equal(vigia.maxHp, Math.round(34 * cc.COOP_PARAMS.foeHpFactor));
  assert.equal(vigia.atk, 9); // sem +2 de promoção
  assert.ok(!s.world.encounter.battle.log.some((l) => l.includes("HP ×1,5")),
    "sem anúncio de promoção para elite nato");

  const s2 = fixtureCampaign(11);
  assert.equal(room.startFixtureEncounter(s2,
    { chapter: 1, foes: [{ key: "golem_sangue" }] }).ok, true);
  const golem = s2.world.encounter.battle.foes[0];
  assert.equal(golem.boss, true);
  assert.equal(golem.maxHp, Math.round(50 * cc.COOP_PARAMS.bossHpFactor));
});

test("coop: intenções próprias e fuga permitida só do Golem", () => {
  const intencao = (key, step, hpFrac = 1) => {
    const s = fixtureCampaign(5);
    room.startFixtureEncounter(s, { chapter: 1, foes: [{ key }] });
    const b = s.world.encounter.battle;
    const f = b.foes[0];
    f.patternStep = step;
    f.hp = Math.max(1, Math.round(f.maxHp * hpFrac));
    cc.decideCoopIntents(b, new GameRng(9));
    return { battle: b, foe: f };
  };
  assert.equal(intencao("vigia_carmesim", 2).foe.intent.type, "heavy");
  assert.equal(intencao("vigia_carmesim", 0).foe.intent.type, "attack");
  assert.equal(intencao("tecela_carmesim", 1).foe.intent.type, "poison");
  assert.equal(intencao("tecela_carmesim", 0).foe.intent.type, "attack");
  // Golem por fase: defesa na massa, pesado nos braços e no crânio.
  assert.equal(intencao("golem_sangue", 2, 1).foe.intent.type, "defend");
  assert.equal(intencao("golem_sangue", 2, 0.5).foe.intent.type, "heavy");
  assert.equal(intencao("golem_sangue", 1, 0.2).foe.intent.type, "heavy");

  const golem = intencao("golem_sangue", 0);
  assert.equal(cc.validateCoopChoice(golem.battle, "a", { action: "flee" }), null);
  const rei = intencao("king", 0);
  assert.equal(cc.validateCoopChoice(rei.battle, "a", { action: "flee" }),
    "não se foge de chefe");
});

test("coop: virada de fase do Golem nos terços, com anúncio", () => {
  const s = fixtureCampaign(3);
  room.startFixtureEncounter(s, { chapter: 1, foes: [{ key: "golem_sangue" }] });
  const b = s.world.encounter.battle;
  const f = b.foes[0];
  assert.equal(f.phase, 1);
  f.hp = Math.floor(f.maxHp / 3); // exatamente 1/3: já é fase 3
  let seq = 0;
  const choose = (id) => room.applyCommand(s,
    { id: "lua-" + (++seq), actorId: id, type: "battle.choose",
      payload: { battleId: s.world.encounter.id, roundId: b.round,
        action: "defend", confirm: true },
      revision: s.revision }, 300000 + seq * 200);
  assert.equal(choose("a").ok, true);
  assert.equal(choose("b").ok, true);
  assert.equal(f.phase, 3);
  assert.ok(b.log.some((l) => l.includes("entra na fase 3")),
    "anúncio da fase 3 no registro: " + b.log.join(" | "));
});

test("solo: tabela única, intenções nomeadas, fuga e sprite por fase", () => {
  const mov = src("15-movimento-e-interacao.js");
  assert.match(mov, /AldenorCore\.luaEncounterOf\(r, S\.lvl\)/);
  assert.match(mov, /startBattle\(key, bossLua\)/);
  assert.doesNotMatch(mov, /r < 0\.38 \? "enxame_olhos"/);

  const bat = src("17-encontros-de-batalha.js");
  assert.match(bat, /Feixe carmesim marcado/); // r182
  assert.match(bat, /Vai tecer a teia/);
  assert.match(bat, /key === "golem_sangue"\) &&/);
  assert.match(bat, /elite: !!base\.elite/);
  assert.match(bat, /Boss opcional — a fuga é permitida/);

  const turnos = src("18-turnos-e-desfechos.js");
  assert.match(turnos, /b\.isBoss && b\.key !== "golem_sangue"/);

  const cena = src("13-renderizacao-das-cenas.js");
  assert.match(cena, /function mobSpriteOf/);
  assert.match(cena, /GOLEM_SANGUE_1, GOLEM_SANGUE_2, GOLEM_SANGUE_3/);
  assert.match(cena, /golemSanguePhaseOf\(foe\.hp, foe\.maxHp\)/);
});
