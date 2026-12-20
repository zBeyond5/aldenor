// Campanha coop (Missão 04): extração canônica, migração, comandos
// autoritativos idempotentes, cerimônia, rotas/portões, Aperto,
// liquidação elegível, Dois de Três e NG+/checkpoint.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { newCoopCampaign, fixtureCampaign, world, solo, room }
  from "../support/coop.js";
import { parseSoloData, phaseOf, refreshPlayer } from "../../src/coop/servidor/campaign.js";

let seq = 0, now = 500000;
const cmd = (s, actor, type, payload, at) => room.applyCommand(s,
  { id: "cc-" + (++seq), actorId: actor, type, payload, revision: s.revision },
  at ?? (now += 200));
const place = (s, id, x, y) => { s.players[id].pos = { x, y }; };
function winBattle(s) {
  const b = s.world.encounter.battle;
  for (const f of b.foes) if (!f.summon) f.hp = 1;
  let guard = 0;
  while (s.world.encounter && guard++ < 10) {
    const bb = s.world.encounter.battle;
    const foe = bb.foes.find((f) => f.hp > 0 && !f.summon) ||
      bb.foes.find((f) => f.hp > 0);
    for (const id of ["a", "b"]) {
      if (!s.world.encounter) break;
      const p = s.world.encounter.battle.players[id];
      const r = cmd(s, id, "battle.choose", {
        battleId: s.world.encounter.id,
        roundId: s.world.encounter.battle.round,
        action: p.hp > 0 ? "attack" : "wait", confirm: true,
        ...(p.hp > 0 ? { targetId: foe.id } : {}) });
      if (!r.ok) cmd(s, id, "battle.choose", {
        battleId: s.world.encounter.id,
        roundId: s.world.encounter.battle.round,
        action: "defend", confirm: true });
    }
  }
  return s.world.lastBattle?.outcome;
}

test("extração canônica: fichas do solo, multiplicadores separados, falha alto", () => {
  assert.equal(solo.enemies.king.hp, 58);
  assert.equal(solo.enemies.dragon.hp, 92);
  assert.equal(solo.enemies.harpia_rainha.chapter, 2);
  assert.equal(solo.enemies.forjador_cego.bossScript, true);
  assert.ok(solo.items.length >= 25);
  assert.equal(solo.quests.find((q) => q.id === "slimes").target, 4);
  const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
  const sources = {
    maps: src("00-mapas-e-sprites.js"), enemies: src("01-animacoes-e-icones.js"),
    missions: src("02-missoes-classes-e-combate.js"),
    ceremony: src("03-progressao-e-cerimonia.js"), costa: src("04-costa-e-minas.js"),
    dialog: src("05-grafo-e-dialogos.js"), state: src("06-estado-e-equipamentos.js"),
    costaDialog: src("16-dialogos-da-costa-e-de-eldrin.js"),
    shop: src("19-loja-objetivos-e-minimapa.js"), menu: src("21-menu.js"),
    actions: src("23-acoes-e-controles.js"),
  };
  assert.throws(() => parseSoloData({ ...sources, enemies: "" }), /fonte solo ausente/);
  assert.throws(() => parseSoloData({ ...sources,
    costaDialog: sources.costaDialog.replaceAll("grantXpGold(113, 135)", "grantXpGold(1, 1)") }),
    /regra solo não conferida/);
});

test("campanha nova sem classe avançada; migração segura sem herdar sessão", () => {
  const s = newCoopCampaign(3);
  for (const p of Object.values(s.players)) {
    assert.equal(p.classChosen, false);
    assert.equal(p.hp, 32); assert.equal(p.maxHp, 32);
  }
  // Estado antigo (Missões 01–03) com classe de sessão, sem cerimônia:
  const old = room.newCampaign("old", 3);
  room.addPlayer(old, { playerId: "a", name: "A", tokenHash: "h", recoveryHash: "r" });
  room.addPlayer(old, { playerId: "b", name: "B", tokenHash: "h2", recoveryHash: "r2" });
  delete old.players.a.classChosen; delete old.players.b.classChosen;
  old.players.a.classId = "mago"; old.players.b.classId = "ladino";
  old.world = { region: "vila", flags: {}, fragments: [], chapter: 1,
    travel: null, encounter: null, dialogue: null, ping: null, grace: 5 };
  room.normalizeState(old);
  assert.equal(old.players.a.classChosen, false);
  assert.equal(old.players.a.classId, "cavaleiro"); // placeholder, sem multiplicador
  assert.equal(old.players.b.classChosen, false);
  assert.deepEqual(old.world.quests.slimes, "none");
  // Com evidência de cerimônia na campanha, a classe é reconhecida:
  const done = structuredClone(old);
  done.world.flags.ceremonyComplete = true; done.world.chapter = 2;
  delete done.players.a.classChosen;
  done.players.a.classId = "mago";
  room.normalizeState(done);
  assert.equal(done.players.a.classChosen, true);
  assert.equal(done.players.a.classId, "mago");
});

test("diálogo/missão: efeito uma vez por destinatário, retry sem duplicar", () => {
  const s = newCoopCampaign(5);
  place(s, "a", 10, 16);
  const offer = cmd(s, "a", "npc.interact", { npcId: "anciao" });
  assert.equal(offer.ok, true);
  assert.ok(s.world.dialogue.lines.length >= 1);
  assert.deepEqual(s.world.dialogue.choices.map((c) => c.id), ["aceitar", "depois"]);
  const accept = { id: "accept-1", actorId: "a", type: "npc.interact",
    payload: { npcId: "anciao", choice: "aceitar" }, revision: s.revision };
  assert.equal(room.applyCommand(s, accept, now += 200).ok, true);
  // M07.1: aceitar cria proposta; parceiro confirma remotamente.
  assert.ok(s.world.questProposal);
  assert.equal(cmd(s, "b", "quest.respond",
    { proposalId: s.world.questProposal.id, accept: true }).ok, true);
  assert.equal(s.players.a.potions, 4);
  assert.equal(s.players.b.potions, 4); // uma vez por destinatário
  const dup = room.applyCommand(s, accept, now += 200);
  assert.equal(dup.duplicate, true);
  assert.equal(s.players.a.potions, 4);
  // Revisão obsoleta (concorrência) não muta:
  const stale = room.applyCommand(s, { id: "stale-1", actorId: "b",
    type: "npc.interact", payload: { npcId: "anciao", choice: "aceitar" },
    revision: 0 }, now += 200);
  assert.equal(stale.ok, false);
  assert.equal(s.players.b.potions, 4);
});

test("baú coletivo: bolsa cheia (99) abre e excedente vira ouro (r81)", () => {
  const s = fixtureCampaign(5, ["cavaleiro", "clerigo"], 3);
  for (const p of Object.values(s.players)) { p.potions = 99; p.essences = 0; p.elixirs = 0; }
  place(s, "a", 19, 14);
  const gold = s.players.a.gold;
  assert.equal(cmd(s, "a", "explore.interact", { targetId: "bau_vila" }).ok, true);
  assert.equal(s.world.flags.chestOpen, true);
  assert.equal(s.players.a.gold, gold + 37); // 30 + 7 da poção que não coube
  assert.equal(s.players.b.gold, gold + 37);
  place(s, "b", 19, 14);
  assert.equal(cmd(s, "b", "explore.interact", { targetId: "bau_vila" }).ok, true);
  assert.equal(s.players.a.gold, gold + 37); // não repaga
});

test("loja/inventário/talentos/reroll/raridade/reforço/pendingLoot", () => {
  const s = fixtureCampaign(9, ["patrulheiro", "clerigo"], 5);
  s.world.region = world.costaId;
  s.players.a.gold = 500;
  s.players.a.bag.fibra_costeira = 2;
  place(s, "a", 4, 14); // Tomas (4,15)
  assert.equal(cmd(s, "a", "shop.sell", { shopId: "tomas", itemId: "fibra_costeira" }).ok, true);
  assert.equal(s.players.a.bag.fibra_costeira, 1);
  assert.equal(cmd(s, "a", "shop.buy", { shopId: "tomas", itemId: "anel_da_mare" }).ok, true);
  const anel = s.players.a.inventory.find((i) => i.catalogId === "anel_da_mare");
  assert.ok(anel);
  assert.equal(cmd(s, "a", "inventory.equip", { itemId: anel.id }).ok, true);
  assert.equal(s.players.a.equipped.anel, anel.id);
  assert.equal(cmd(s, "a", "inventory.unequip", { slot: "anel" }).ok, true);
  // Reforço do Borin exige Borin + material:
  assert.equal(cmd(s, "a", "inventory.borinUpgrade", { itemId: anel.id }).ok, false);
  s.world.region = "vila"; place(s, "a", 16, 16);
  assert.equal(cmd(s, "a", "inventory.borinUpgrade", { itemId: anel.id }).ok, true);
  assert.equal(anel.grade, 1);
  assert.equal(cmd(s, "a", "inventory.borinUpgrade", { itemId: anel.id }).ok, false);
  // Item do Amanhecer: reroll e raridade com Fragmentos
  s.players.a.fragments = 13;
  s.players.a.inventory.push({ id: 900, slot: "elmo", rarity: 1, level: 5,
    name: "Elmo do Amanhecer", atk: 0, def: 3, hp: 4, mp: 0 });
  assert.equal(cmd(s, "a", "inventory.reroll", { itemId: 900 }).ok, true);
  assert.equal(s.players.a.fragments, 10);
  assert.equal(cmd(s, "a", "inventory.upgradeRarity", { itemId: 900 }).ok, true);
  assert.equal(s.players.a.fragments, 0);
  // Talento
  s.players.a.talentPts = 1;
  const atkBefore = s.players.a.atk;
  assert.equal(cmd(s, "a", "talent.spend", { talentId: "poder" }).ok, true);
  assert.equal(s.players.a.atk, atkBefore + 1);
  // Consumível fora de batalha
  s.players.a.hp = 10;
  assert.equal(cmd(s, "a", "inventory.use", { itemId: "pocao" }).ok, true);
  assert.ok(s.players.a.hp > 10);
  // pendingLoot: resgate só com espaço, uma vez
  s.world.region = world.costaId; place(s, "a", 24, 13); // Maren
  s.players.a.potions = 99; s.players.a.essences = 0; s.players.a.elixirs = 0;
  s.players.a.bag = {};
  s.players.a.pendingLoot = "tonico_salino";
  assert.equal(cmd(s, "a", "loot.claim", {}).ok, false);
  s.players.a.hp = 10;
  assert.equal(cmd(s, "a", "inventory.use", { itemId: "pocao" }).ok, true);
  assert.equal(cmd(s, "a", "loot.claim", {}).ok, true);
  assert.equal(s.players.a.bag.tonico_salino, 1);
  assert.equal(cmd(s, "a", "loot.claim", {}).ok, false);
});

test("cerimônia: iguais, desconexão entre escolhas, troca selada", () => {
  const s = newCoopCampaign(11);
  s.world.flags.bossDead = true; s.world.flags.questMain = true;
  place(s, "a", 10, 16); place(s, "b", 12, 16);
  assert.equal(cmd(s, "a", "ceremony.choose", { classId: "mago" }).ok, true);
  assert.equal(s.players.a.classId, "mago");
  assert.ok(s.players.a.inventory.some((i) => i.catalogId === "cajado_de_carvalho"));
  // Desconexão entre escolhas pausa e preserva a primeira:
  room.setConnected(s, "b", false, now += 200);
  assert.equal(s.phase, "paused");
  assert.equal(s.players.a.classId, "mago");
  room.setConnected(s, "b", true, now += 200);
  assert.equal(s.phase, "active");
  // Costa bloqueada até os dois:
  place(s, "a", 5, 17);
  assert.equal(cmd(s, "a", "travel.request", { to: "costa" }).ok, false);
  place(s, "b", 12, 16);
  assert.equal(cmd(s, "b", "ceremony.choose", { classId: "mago" }).ok, true);
  assert.equal(s.world.chapter, 2); // escolhas iguais permitidas
  // Troca gratuita única na vila:
  place(s, "a", 10, 16);
  assert.equal(cmd(s, "a", "ceremony.choose", { classId: "ladino" }).ok, true);
  assert.equal(cmd(s, "a", "ceremony.choose", { classId: "clerigo" }).ok, false);
});

test("rotas/portões: Minas pede Maré; Fortaleza pede confirmação dos dois", () => {
  const s = fixtureCampaign(13, ["cavaleiro", "clerigo"], 5);
  place(s, "a", 13, 17);
  const r = cmd(s, "a", "travel.request", { to: "minas" });
  assert.equal(r.ok, false);
  assert.match(r.error, /Fragmento da Maré/);
  // Fortaleza sem missão: diálogo, sem batalha
  const s2 = newCoopCampaign(13);
  const gate = world.fortalezaGate;
  place(s2, "a", gate.x, gate.y + 1);
  assert.equal(cmd(s2, "a", "explore.interact", { targetId: "malachar" }).ok, false);
  assert.equal(cmd(s2, "a", "travel.request", { to: "fortaleza" }).ok, true);
  assert.equal(cmd(s2, "b", "travel.confirm", {}).ok, true);
  assert.equal(s2.world.encounter, null);
  assert.ok(s2.world.dialogue.lines.length >= 1);
});

test("ninho de classe: mesma classe credita os dois; outra classe não bloqueia", () => {
  const s = fixtureCampaign(17, ["cavaleiro", "cavaleiro"], 6);
  s.world.region = world.costaId;
  s.world.quests.o_farol_apagado = "active";
  s.world.marks.costa_ninho_destrocos = "done";
  s.world.marks.costa_ninho_ruinas = "done";
  for (const p of Object.values(s.players)) p.classObjectiveDone = true;
  place(s, "a", 21, 10);
  assert.equal(cmd(s, "a", "explore.interact", { targetId: "ninho_ponte" }).ok, true);
  assert.equal(winBattle(s), "won");
  assert.equal(s.players.a.classNestDone, true);
  assert.equal(s.players.b.classNestDone, true);
});

test("liquidação elegível: auxiliar vivo não paga; derrotado paga; invocação nunca", () => {
  const mk = (auxHp) => {
    const s = fixtureCampaign(19, ["cavaleiro", "clerigo"], 8);
    room.startFixtureEncounter(s, { chapter: 2,
      foes: [{ key: "forjador_cego" }, { key: "golem_de_cinza" }] });
    const b = s.world.encounter.battle;
    b.foes[0].hp = 1; b.foes[1].hp = auxHp;
    const gold = s.players.a.gold;
    cmd(s, "a", "battle.choose", { battleId: s.world.encounter.id,
      roundId: b.round, action: "attack", targetId: b.foes[0].id, confirm: true });
    cmd(s, "b", "battle.choose", { battleId: s.world.encounter.id,
      roundId: b.round, action: "defend", confirm: true });
    return { s, goldDelta: s.players.a.gold - gold };
  };
  const alive = mk(500);
  assert.equal(alive.s.world.lastBattle.outcome, "won");
  const dead = mk(1);
  // Auxiliar derrotado antes do roteirizado cair paga a mais:
  assert.ok(dead.goldDelta >= alive.goldDelta);
  assert.equal(alive.s.world.fragments.includes("brasa"), false); // fixture
});

test("Aperto: pausa em desconexão e bônus individual de quem optou", () => {
  const s = fixtureCampaign(23, ["cavaleiro", "clerigo"], 8);
  s.players.a.desafioAperto = true;
  room.startFixtureEncounter(s, { chapter: 2, foes: [{ key: "brigao_do_naufragio" }] });
  const b = s.world.encounter.battle;
  assert.equal(b.aperto.optIn.a, true);
  assert.equal(b.aperto.optIn.b, false);
  b.aperto.planStartedAt = 1000;
  room.setConnected(s, "b", false, 6000);
  assert.equal(b.aperto.elapsedMs, 5000);
  assert.equal(b.aperto.planStartedAt, null);
  room.setConnected(s, "b", true, 60000);
  assert.equal(b.aperto.planStartedAt, 60000); // pausa não contou
  b.foes[0].hp = 1;
  const xpA = s.players.a.xp, xpB = s.players.b.xp;
  cmd(s, "a", "battle.choose", { battleId: s.world.encounter.id,
    roundId: b.round, action: "attack", targetId: b.foes[0].id, confirm: true }, 61000);
  const r = cmd(s, "b", "battle.choose", { battleId: s.world.encounter.id,
    roundId: b.round, action: "defend", confirm: true }, 61000);
  const settled = r.events.find((e) => e.type === "battle.settled");
  assert.equal(settled.perPlayer.a.apertoBonus, 1.25);
  assert.equal(settled.perPlayer.b.apertoBonus, 1);
  assert.ok(s.players.a.xp >= xpA && s.players.b.xp >= xpB);
});

test("relógio de fase do servidor (clockSteps coletivo, ciclo 300 r141)", () => {
  const s = newCoopCampaign(29);
  s.world.clockSteps = 139; assert.equal(phaseOf(s), "Dia");
  s.world.clockSteps = 140; assert.equal(phaseOf(s), "Entardecer");
  s.world.clockSteps = 190; assert.equal(phaseOf(s), "Noite");
  s.world.clockSteps = 300; assert.equal(phaseOf(s), "Dia");
  const snap = room.snapshot(s);
  assert.equal(snap.world.dayPhase, "Dia");
});

test("Dois de Três: pré-requisitos no servidor; NG+ bloqueios e checkpoint", () => {
  const s = fixtureCampaign(31, ["patrulheiro", "clerigo"], 9);
  place(s, "a", 10, 16);
  cmd(s, "a", "npc.interact", { npcId: "anciao" });
  assert.equal(s.world.doisDeTres.done, false); // sem fragmentos/entrega
  s.world.fragments = ["mare", "brasa"];
  s.world.marks.costa_rainha = "done";
  s.world.marks.minas_forja_cega = "done";
  s.world.quests.o_coracao_da_mina = "done";
  for (const p of Object.values(s.players)) {
    p.potions = 1; p.essences = 0; p.elixirs = 0; p.bag = {};
  }
  cmd(s, "a", "npc.interact", { npcId: "anciao" });
  assert.equal(s.world.doisDeTres.done, true);
  assert.equal(s.players.a.bag.balsamo_da_mina, 1);
  assert.equal(s.players.b.bag.balsamo_da_mina, 1);
  // Pendência bloqueia NG+:
  s.players.a.pendingLoot = "tonico_salino";
  assert.equal(cmd(s, "a", "ngplus.request", {}).ok, false);
  s.players.a.pendingLoot = null;
  assert.equal(cmd(s, "a", "ngplus.request", {}).ok, true);
  assert.equal(s.world.ngPlusTier, 0); // aguarda o parceiro
  assert.equal(cmd(s, "b", "ngplus.confirm", {}).ok, true);
  assert.equal(s.world.ngPlusTier, 1);
  assert.equal(s.world.region, "vila");
  assert.equal(s.world.doisDeTres.done, false);
  assert.ok(s.world.fragments.includes("mare")); // posse preservada
  assert.equal(s.players.a.classId, "patrulheiro"); // classe preservada
  const snap = room.snapshot(s);
  assert.equal(snap.checkpoint.available, true);
  assert.equal(JSON.stringify(snap).includes("tokenHash"), false);
  // Restore com confirmação dos dois, checkpoint consumido:
  assert.equal(cmd(s, "a", "ngplus.restore", {}).ok, true);
  assert.equal(cmd(s, "b", "ngplus.confirm", {}).ok, true);
  assert.equal(s.world.ngPlusTier, 0);
  assert.equal(s.world.doisDeTres.done, true);
  assert.equal(cmd(s, "a", "ngplus.restore", {}).ok, false);
});
