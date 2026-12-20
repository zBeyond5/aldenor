// Playthrough automatizado da campanha coop (Missão 04): duas
// identidades, sem forjar flags — preparação só por comandos reais
// (quests, baús, cogumelos, grind, loja, talentos, cura).
// Seed controlada declarada: 20261214. Classes: Patrulheiro (a) +
// Clérigo (b) — exercita arco/adaga, ninho da harpia/poleiro e
// ninho dos feridos/Lúcia/abrigo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { newCoopCampaign, world, room } from "../support/coop.js";
import { travelRoutes } from "../../src/coop/servidor/campaign.js";

const SEED = 20261214;
let seq = 0;
let now = 1000000;
function cmd(s, actor, type, payload) {
  now += 200;
  const r = room.applyCommand(s, { id: "pt-" + (++seq), actorId: actor,
    type, payload, revision: s.revision }, now);
  return r;
}
function must(s, actor, type, payload, label) {
  const r = cmd(s, actor, type, payload);
  assert.equal(r.ok, true, (label || type) + ": " + JSON.stringify(r.error));
  return r;
}
const other = (id) => id === "a" ? "b" : "a";
const milestones = [];
const mark = (s, label) => milestones.push(label +
  " (Nv a=" + s.players.a.level + " b=" + s.players.b.level +
  ", ouro a=" + s.players.a.gold + " b=" + s.players.b.gold + ")");

/* ---------- política de batalha ---------- */
function battlePolicy(s) {
  let guard = 0;
  while (s.world.encounter && guard++ < 80) {
    const b = s.world.encounter.battle;
    for (const id of ["a", "b"]) {
      if (!s.world.encounter) break;
      const bb = s.world.encounter.battle;
      const p = bb.players[id], ally = bb.players[other(id)];
      const foe = bb.foes.filter((f) => f.hp > 0)
        .sort((x, y) => x.hp - y.hp)[0];
      if (!foe) break;
      const dist = p.distances[foe.id] ?? 0;
      // Patrulheiro: troca arco/adaga conforme a distância.
      if (p.classId === "patrulheiro" && p.classChosen && !p.swapped &&
          p.hp > 0 && !p.choice?.confirmed &&
          ((p.weaponType === "arco" && dist === 0) ||
           (p.weaponType === "adaga" && dist > 0))) {
        cmd(s, id, "battle.swap",
          { battleId: s.world.encounter.id, roundId: bb.round });
      }
      let action = "attack", extra = { targetId: foe.id };
      if (p.hp <= 0) { action = "wait"; extra = {}; }
      else if (ally.hp <= 0 && p.potions > 0 && p.rescuesUsed < 1) {
        action = "rescue"; extra = { item: "potion" };
      } else if (p.hp < p.maxHp * 0.55 && p.potions > 0) {
        action = "potion"; extra = {};
      } else if (p.hp < p.maxHp * 0.3 && (p.bag.balsamo_da_mina || 0) > 0) {
        action = "bag"; extra = { item: "balsamo_da_mina" };
      } else if (p.hp < p.maxHp * 0.3 && (p.bag.infusao_da_mare || 0) > 0) {
        action = "bag"; extra = { item: "infusao_da_mare" };
      } else if (p.classId === "clerigo" && p.classChosen && p.mp >= 5 &&
          (ally.hp < ally.maxHp * 0.55 || p.hp < p.maxHp * 0.55)) {
        action = "sig";
        extra = { allyId: ally.hp / ally.maxHp < p.hp / p.maxHp ? ally.id : p.id };
      } else if (bb.synchrony >= 3) {
        action = "duo"; extra = { targetId: foe.id };
      } else if (dist > 0 && ["espada", "adaga", "maca"].includes(p.weaponType)) {
        action = "protect"; extra = {};
      } else if (p.weaponType === "arco" && dist === 0) {
        action = "recuar"; extra = { targetId: foe.id };
      } else if (p.mp < 4 && p.essences > 0 &&
          (p.classId === "clerigo" || p.classId === "mago")) {
        action = "essence"; extra = {};
      } else if (p.classId === "mago" && p.mp >= 4) {
        action = "skill"; extra = { skill: "mag", targetId: foe.id };
      } else if (p.classChosen && p.mp >= 3 && foe.hp > p.atk * 2) {
        action = "skill"; extra = { skill: "brutal", targetId: foe.id };
      }
      const r = cmd(s, id, "battle.choose", {
        battleId: s.world.encounter.id, roundId: bb.round,
        action, confirm: true, ...extra });
      if (!r.ok) {
        const fb = cmd(s, id, "battle.choose", {
          battleId: s.world.encounter.id, roundId: bb.round,
          action: /incapacitado/.test(r.error||"") ? "incapacitado" : p.hp > 0 ? "defend" : "wait", confirm: true });
        assert.equal(fb.ok, true, "fallback " + action + ": " + r.error);
      }
    }
  }
  assert.equal(s.world.encounter, null, "batalha não terminou em 80 rodadas");
  return s.world.lastBattle?.outcome;
}

/* ---------- navegação BFS sobre a colisão real ---------- */
function bfsPath(s, actor, goals) {
  const start = s.players[actor].pos;
  const key = (x, y) => x + "," + y;
  const goalSet = new Set(goals.map((g) => key(g.x, g.y)));
  if (goalSet.has(key(start.x, start.y))) return [];
  const prev = new Map([[key(start.x, start.y), null]]);
  const queue = [{ ...start }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (prev.has(key(nx, ny))) continue;
      if (room.isBlocked(s, nx, ny) && !goalSet.has(key(nx, ny))) continue;
      if (room.isBlocked(s, nx, ny)) continue;
      prev.set(key(nx, ny), cur);
      if (goalSet.has(key(nx, ny))) {
        const path = [];
        let node = { x: nx, y: ny };
        while (prev.get(key(node.x, node.y))) {
          const p = prev.get(key(node.x, node.y));
          path.unshift({ dx: node.x - p.x, dy: node.y - p.y });
          node = p;
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
function goTo(s, actor, goals, label) {
  let guard = 0;
  while (guard++ < 60) {
    if (s.world.encounter) { battlePolicy(s); continue; }
    const pos = s.players[actor].pos;
    if (goals.some((g) => g.x === pos.x && g.y === pos.y)) return;
    const path = bfsPath(s, actor, goals);
    assert.ok(path, "sem caminho para " + (label || JSON.stringify(goals)) +
      " de " + JSON.stringify(pos) + " em " + s.world.region);
    for (const step of path) {
      const r = cmd(s, actor, "explore.move", step);
      if (!r.ok) break; // bloqueio novo (encontro fixo): recalcula
      if (s.world.encounter) break;
    }
  }
  throw new Error("goTo não convergiu: " + label);
}
const adjacent = (x, y) => [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }];
const goNear = (s, actor, x, y, label) => goTo(s, actor, adjacent(x, y), label);

function npc(s, actor, npcId, x, y, choice) {
  goNear(s, actor, x, y, npcId);
  const r = must(s, actor, "npc.interact",
    { npcId, ...(choice ? { choice } : {}) }, "npc " + npcId);
  // Aceite remoto (M07.1): parceiro confirma a proposta de onde estiver.
  const qp = s.world.questProposal;
  if (qp) must(s, actor === "a" ? "b" : "a", "quest.respond",
    { proposalId: qp.id, accept: true }, "quest.respond " + qp.questId);
  return r;
}
function point(s, actor, targetId, x, y, index) {
  goNear(s, actor, x, y, targetId);
  const r = must(s, actor, "explore.interact",
    { targetId, ...(index !== undefined ? { index } : {}) }, "ponto " + targetId);
  if (s.world.encounter) return battlePolicy(s);
  return r;
}
function travel(s, actor, to) {
  const route = travelRoutes(s, world)
    .find((r) => r.from === s.world.region && r.to === to);
  assert.ok(route, "rota " + s.world.region + "→" + to);
  goNear(s, actor, route.portal.x, route.portal.y, "portal " + to);
  must(s, actor, "travel.request", { to }, "travel.request " + to);
  must(s, other(actor), "travel.confirm", {}, "travel.confirm " + to);
  if (s.world.encounter) return battlePolicy(s);
}
function restorativeCount(p) {
  return p.potions + p.essences + p.elixirs +
    ["tonico_salino", "infusao_da_mare", "balsamo_da_mina"]
      .reduce((n, id) => n + (p.bag[id] || 0), 0);
}
function makeRestorativeRoom(s, roomFor) {
  for (const id of ["a", "b"]) {
    let guard = 0;
    while (restorativeCount(s.players[id]) + roomFor > 99 && guard++ < 10) {
      const used = ["elixir", "pocao", "essencia", "infusao_da_mare",
        "balsamo_da_mina", "tonico_salino"]
        .some((item) => cmd(s, id, "inventory.use", { itemId: item }).ok ||
          cmd(s, id, "inventory.discard", { itemId: item }).ok);
      if (!used) break;
    }
  }
}
function healAtMira(s) {
  npc(s, "a", "mira", 14, 17); npc(s, "b", "mira", 14, 17);
}
function spendTalents(s) {
  for (const id of ["a", "b"]) {
    while (s.players[id].talentPts > 0) {
      const t = s.players[id].talents;
      const pick = t.poder < 2 ? "poder" : t.vital < 2 ? "vital"
        : t.guarda < 1 ? "guarda" : "poder";
      if (!cmd(s, id, "talent.spend", { talentId: pick }).ok) break;
    }
  }
}
function equipBest(s) {
  for (const id of ["a", "b"]) {
    const p = s.players[id];
    for (const it of [...p.inventory]) {
      if (p.equipped[it.slot] === it.id) continue;
      const cur = p.inventory.find((i) => i.id === p.equipped[it.slot]);
      const score = (i) => (i.atk || 0) + (i.def || 0) + (i.hp || 0) / 4;
      if (!cur || score(it) > score(cur))
        cmd(s, id, "inventory.equip", { itemId: it.id });
    }
  }
}
function grindCrypt(s, targetLevel) {
  let guard = 0;
  while ((s.players.a.level < targetLevel || s.players.b.level < targetLevel) &&
         guard++ < 40) {
    if (s.world.region !== "cripta") {
      if (s.world.region === "vila") healAtMira(s);
      travel(s, "a", "cripta");
    }
    // Anda pelo piso da cripta até disparar encontro.
    const spots = [{ x: 8, y: 10 }, { x: 21, y: 10 }, { x: 8, y: 14 }, { x: 21, y: 14 }];
    goTo(s, "a", [spots[guard % spots.length]], "grind cripta");
    if (s.world.encounter) battlePolicy(s);
    spendTalents(s); equipBest(s);
    if (s.players.a.hp < s.players.a.maxHp * 0.4 ||
        s.players.b.hp < s.players.b.maxHp * 0.4) {
      if (s.world.region === "cripta") travel(s, "a", "vila");
      healAtMira(s);
    }
  }
}

test("playthrough: Pedraverde→Cripta→Rei→Fortaleza→Malachar→Eldrin→Costa→Harpia→Minas→Forjador→Dois de Três→NG+", () => {
  const s = newCoopCampaign(SEED);
  assert.equal(s.players.a.classChosen, false);
  assert.equal(s.players.b.classChosen, false);

  /* Capítulo I: quests, baú, cogumelos */
  npc(s, "a", "anciao", 11, 16, "aceitar");
  npc(s, "a", "lia", 9, 14, "aceitar");
  npc(s, "a", "mira", 14, 17, "aceitar");
  npc(s, "a", "borin", 16, 17, "aceitar");
  point(s, "a", "bau_vila", 20, 14);
  [[7, 6], [24, 6], [6, 8]].forEach(([x, y], i) =>
    point(s, "a", "cogumelo", x, y, i));
  assert.equal(s.world.qprog.shrooms, 3);
  npc(s, "a", "mira", 14, 17);
  assert.equal(s.world.quests.shrooms, "done");
  mark(s, "quests aceitas + cogumelos entregues");

  /* Preparação real: grind na cripta, entregas, loja */
  grindCrypt(s, 3);
  if (s.world.region === "cripta") travel(s, "a", "vila");
  healAtMira(s);
  if (s.world.quests.slimes === "active" && s.world.qprog.slimes >= 4)
    npc(s, "a", "lia", 9, 14);
  if (s.world.quests.goblins === "active" && s.world.qprog.goblins >= 3)
    npc(s, "a", "borin", 16, 17);
  for (const id of ["a", "b"]) {
    goNear(s, id, 16, 17, "borin loja");
    cmd(s, id, "shop.buy", { shopId: "borin", itemId: "espada_aco" });
    cmd(s, id, "shop.buy", { shopId: "borin", itemId: "armadura_couro" });
    if (s.players[id].potions < 2)
      cmd(s, id, "shop.buy", { shopId: "borin", itemId: "pocao" });
  }
  spendTalents(s); equipBest(s); healAtMira(s);
  mark(s, "preparação Cap. I (grind+loja)");

  /* Rei Esqueleto por rota real */
  travel(s, "a", "cripta");
  let outcome = point(s, "a", "rei", 15, 3);
  let tries = 0;
  while (outcome !== "won" && tries++ < 3) {
    grindCrypt(s, 4);
    if (s.world.region !== "cripta") travel(s, "a", "cripta");
    outcome = point(s, "a", "rei", 15, 3);
  }
  assert.equal(outcome, "won", "Rei Esqueleto");
  assert.equal(s.world.flags.kingDead, true);
  point(s, "a", "bau_cripta", 15, 2);
  assert.equal(s.players.a.amulet, true);
  assert.equal(s.players.b.amulet, true);
  mark(s, "Rei Esqueleto + baú da cripta");

  /* Fortaleza/Malachar com confirmação dos dois */
  travel(s, "a", "vila");
  healAtMira(s); spendTalents(s); equipBest(s);
  outcome = travel(s, "a", "fortaleza");
  tries = 0;
  while (outcome !== "won" && tries++ < 3) {
    grindCrypt(s, 5);
    if (s.world.region === "cripta") travel(s, "a", "vila");
    healAtMira(s);
    outcome = travel(s, "a", "fortaleza");
  }
  assert.equal(outcome, "won", "Malachar");
  assert.equal(s.world.flags.bossDead, true);
  mark(s, "Malachar");

  makeRestorativeRoom(s, 2);
  /* Cerimônia: escolhas independentes */
  goNear(s, "a", 11, 16, "eldrin cerimônia");
  must(s, "a", "ceremony.choose", { classId: "patrulheiro" }, "cerimônia a");
  assert.equal(s.players.a.classId, "patrulheiro");
  assert.equal(s.players.b.classChosen, false);
  // Costa ainda bloqueada com um só escolhido:
  const blocked = (() => {
    goNear(s, "a", 5, 18, "portal costa");
    return cmd(s, "a", "travel.request", { to: "costa" });
  })();
  assert.equal(blocked.ok, false, "Costa bloqueada antes dos dois escolherem");
  goNear(s, "b", 11, 16, "eldrin cerimônia b");
  must(s, "b", "ceremony.choose", { classId: "clerigo" }, "cerimônia b");
  assert.equal(s.world.chapter, 2);
  equipBest(s); spendTalents(s);
  mark(s, "cerimônia (patrulheiro+clérigo)");

  /* Costa: entrada, Maren, ninhos comuns e de classe */
  travel(s, "a", "costa");
  outcome = point(s, "a", "entrada_brigao", 10, 10);
  assert.equal(outcome, "won", "Brigão da entrada");
  npc(s, "a", "tomas", 4, 15, "aceitar");
  point(s, "a", "bau_casco", 13, 9);
  npc(s, "a", "maren", 24, 14, "aceitar");
  assert.equal(s.world.quests.o_farol_apagado, "active");
  outcome = point(s, "a", "ninho_destrocos", 16, 11);
  assert.equal(outcome, "won", "ninho destroços");
  outcome = point(s, "a", "ninho_ruinas", 18, 3);
  assert.equal(outcome, "won", "ninho ruínas");
  makeRestorativeRoom(s, 1);
  npc(s, "a", "tomas", 4, 15);
  assert.equal(s.world.quests.destrocos_de_familia, "done");
  // Incumbências de classe sem bloquear a combinação:
  point(s, "a", "poleiro", 26, 9);
  outcome = point(s, "a", "ninho_harpia", 27, 10);
  assert.equal(outcome, "won", "ninho harpia");
  assert.equal(s.players.a.classNestDone, true);
  assert.equal(s.players.b.classNestDone, false);
  npc(s, "b", "lucia", 7, 15);
  point(s, "b", "abrigo", 26, 16);
  outcome = point(s, "b", "ninho_feridos", 27, 16);
  assert.equal(outcome, "won", "ninho feridos");
  assert.equal(s.players.b.classNestDone, true);
  equipBest(s); spendTalents(s);
  npc(s, "a", "maren", 24, 14, "aceitar");
  assert.equal(s.world.quests.o_farol_apagado, "done");
  assert.equal(s.world.quests.a_rainha_do_farol, "active");
  mark(s, "Farol Apagado entregue");

  /* Harpia Rainha pelo topo do farol */
  point(s, "a", "escada_farol", 27, 8);
  outcome = point(s, "a", "rainha", 25, 3);
  tries = 0;
  while (outcome !== "won" && tries++ < 3) {
    npc(s, "a", "lucia", 7, 15); npc(s, "b", "lucia", 7, 15);
    point(s, "a", "escada_farol", 27, 8);
    outcome = point(s, "a", "rainha", 25, 3);
  }
  assert.equal(outcome, "won", "Harpia Rainha");
  assert.ok(s.world.fragments.includes("mare"));
  point(s, "a", "retorno_farol", 27, 6);
  makeRestorativeRoom(s, 1);
  npc(s, "a", "maren", 24, 14);
  assert.equal(s.world.quests.a_rainha_do_farol, "done");
  equipBest(s); spendTalents(s);
  mark(s, "Harpia Rainha + Fragmento da Maré");

  /* Minas: Brann, galeria, chave, Coração */
  travel(s, "a", "minas");
  npc(s, "a", "brann", 3, 15, "aceitar");
  assert.equal(s.world.quests.fumaca_nas_montanhas, "active");
  point(s, "a", "portao_galeria", 8, 6);
  outcome = point(s, "a", "vigia_da_galeria", 16, 6);
  assert.equal(outcome, "won", "vigia da galeria");
  outcome = point(s, "a", "salamandra_do_patio", 23, 6);
  assert.equal(outcome, "won", "salamandra do pátio");
  outcome = point(s, "a", "capataz_do_portao", 26, 6);
  assert.equal(outcome, "won", "capataz");
  assert.equal(s.world.marks.chave_da_mina, "done");
  travel(s, "a", "coracao");
  point(s, "a", "boca_do_poco", 3, 14);
  travel(s, "a", "minas");
  point(s, "a", "portao_galeria", 8, 6);
  npc(s, "a", "brann", 3, 15, "aceitar");
  assert.equal(s.world.quests.fumaca_nas_montanhas, "done");
  assert.equal(s.world.quests.o_coracao_da_mina, "active");
  npc(s, "a", "brann", 3, 15, "aceitar"); // baú do capataz
  mark(s, "Fumaça entregue + Coração ativo");

  point(s, "a", "portao_galeria", 8, 6);
  travel(s, "a", "coracao");
  point(s, "a", "portao_interno", 6, 15);
  point(s, "b", "portao_interno", 6, 15);
  outcome = point(s, "a", "golem_dos_trilhos", 12, 15);
  assert.equal(outcome, "won", "golem dos trilhos");
  if (s.world.quests.o_bau_do_capataz === "active")
    point(s, "a", "bau_capataz", 15, 8);
  outcome = point(s, "a", "cultista_da_chamine", 24, 15);
  assert.equal(outcome, "won", "cultista + auxiliar");
  point(s, "a", "maca", 27, 17); point(s, "b", "maca", 27, 17);
  point(s, "a", "escada_canal", 28, 13);
  outcome = point(s, "a", "salamandra_do_canal", 24, 3);
  assert.equal(outcome, "won", "salamandra do canal");
  outcome = point(s, "a", "golem_dos_moldes", 18, 3);
  assert.equal(outcome, "won", "golem dos moldes");
  makeRestorativeRoom(s, 2);
  point(s, "a", "maca", 12, 2);
  point(s, "b", "escada_canal", 28, 13);
  point(s, "b", "maca", 12, 2);
  equipBest(s); spendTalents(s);
  outcome = point(s, "a", "forja_cega", 5, 3);
  tries = 0;
  while (outcome !== "won" && tries++ < 3) {
    point(s, "a", "maca", 12, 2); point(s, "b", "maca", 12, 2);
    outcome = point(s, "a", "forja_cega", 5, 3);
  }
  assert.equal(outcome, "won", "Forjador Cego");
  assert.ok(s.world.fragments.includes("brasa"));
  mark(s, "Forjador Cego + Fragmento da Brasa");

  /* Entregas finais + Dois de Três */
  point(s, "a", "escada_enfermaria", 28, 11);
  point(s, "a", "portao_interno", 6, 15);
  travel(s, "a", "minas");
  point(s, "a", "portao_galeria", 8, 6);
  makeRestorativeRoom(s, 1);
  npc(s, "a", "brann", 3, 15);
  assert.equal(s.world.quests.o_coracao_da_mina, "done");
  if (s.world.quests.o_bau_do_capataz === "active")
    npc(s, "a", "brann", 3, 15);
  travel(s, "a", "vila");
  makeRestorativeRoom(s, 1);
  npc(s, "a", "anciao", 11, 16);
  assert.equal(s.world.doisDeTres.done, true);
  if (s.world.doisDeTres.balsamoPending.a) {
    makeRestorativeRoom(s, 1);
    npc(s, "a", "anciao", 11, 16);
  }
  if (s.world.doisDeTres.balsamoPending.b) {
    makeRestorativeRoom(s, 1);
    npc(s, "b", "anciao", 11, 16);
  }
  assert.deepEqual(s.world.doisDeTres.balsamoPending, {});
  assert.equal(s.world.flags.capitulo2Concluido, true);
  mark(s, "Dois de Três");

  if (s.players.a.pendingLoot || s.players.b.pendingLoot) {
    travel(s, "a", "costa");
    makeRestorativeRoom(s, 1);
    npc(s, "b", "tomas", 4, 15); npc(s, "a", "tomas", 4, 15);
    travel(s, "a", "vila");
  }
  /* NG+ com confirmação dos dois */
  const tierBefore = s.world.ngPlusTier;
  must(s, "a", "ngplus.request", {}, "ngplus.request");
  assert.equal(s.world.ngPlusTier, tierBefore);
  must(s, "b", "ngplus.confirm", {}, "ngplus.confirm");
  assert.equal(s.world.ngPlusTier, tierBefore + 1);
  assert.equal(s.world.region, "vila");
  assert.equal(s.world.chapter, 1);
  assert.ok(s.world.fragments.includes("mare"));
  assert.ok(s.world.fragments.includes("brasa"));
  assert.equal(s.players.a.classId, "patrulheiro");
  assert.equal(s.snapshot ?? true, true);
  const snap = room.snapshot(s);
  assert.equal(snap.checkpoint.available, true);
  mark(s, "NG+ confirmado pelos dois");
  console.log("PLAYTHROUGH seed=" + SEED + "\n" + milestones.join("\n"));
});
