// @ts-check
/**
 * Motor de combate cooperativo (ALDENOR 4.0 Missão 03).
 * Rodada PLAN -> LOCK -> RESOLVE com dois heróis por ID estável.
 * Reutiliza as regras puras do Core (dano, classes, elementos/status,
 * loot, recompensas, intenções de chefe/Tier 2) — NÃO executa o
 * resolvedor solo (applyBattleCommand) duas vezes e não altera o
 * caminho solo. Parâmetros coop ficam separados do balanceamento solo.
 * Determinístico: estado + escolhas + RNG do servidor = resultado.
 */
import { damage } from "./rules.js";
import { CLASSES, WEAPON_RANGES, SKILLS, classByIdOf, derivedStatsOf, rangeAllowsOf } from "./classes.js";
import { computeRewards, applyXp } from "./rewards.js";
import { rollLoot, SLOT_DEFS } from "./loot.js";
import { decideBossIntent } from "./combat.js";
import { decideTier2IntentOf, decideScriptedBossIntentOf, nextBossStepOf,
  rollTier2LootOf, grantTier2LootOf, tier2RewardsOf,
  COSTA_LOOT_OF, MINAS_LOOT_OF } from "./tier2.js";
import { STATUS_DEFS_OF, WEAPON_ELEMENT_STATUS_OF, elementFactorOf,
  applyStatusEffectOf, removeStatusEffectOf, hasStatusOf,
  controlledByStatusOf, endPhaseStatusOf } from "./elements.js";

/** Parâmetros exclusivos do coop (hipóteses iniciais, Missão 05 calibra). */
export const COOP_PARAMS = {
  foeHpFactor: 1.6,        // comum: dois heróis batem, HP sobe sem dobrar
  bossHpFactor: 1.5,
  protectMitigation: 0.65, // dano redirecionado ao protetor, após a DEF dele
  synchronyMax: 5,
  duoCost: 3,              // Golpe em Dupla
  rescueHpFactor: { potion: 0.3, elixir: 0.5 },
  fleeChance: 0.6,         // mesma regra solo, uma resolução para o grupo
};

/**
 * Catálogo de inimigos do coop: fichas idênticas às do solo
 * (ENEMIES Cap I em 01-animacoes-e-icones.js; ENEMIES_TIER2 em
 * 02-missoes-classes-e-combate.js). Fixtures de chefe usam as
 * mesmas fichas e são declaradas como fixture onde invocadas.
 */
export const COOP_ENEMIES = {
  slime:    { name: "Slime Verde", hp: 14, atk: 4, def: 0, xp: 9, gold: 7, chapter: 1 },
  goblin:   { name: "Goblin Saqueador", hp: 20, atk: 6, def: 1, xp: 15, gold: 13, chapter: 1 },
  skeleton: { name: "Esqueleto Errante", hp: 26, atk: 8, def: 2, xp: 24, gold: 19, chapter: 1 },
  wolf:     { name: "Lobo Cinzento", hp: 22, atk: 7, def: 1, xp: 18, gold: 10, chapter: 1 },
  bat:      { name: "Morcego da Cripta", hp: 16, atk: 6, def: 0, xp: 14, gold: 9, chapter: 1 },
  spider:   { name: "Aranha Tecelã", hp: 24, atk: 8, def: 1, xp: 21, gold: 14, chapter: 1 },
  golem:    { name: "Golem de Pedra", hp: 40, atk: 9, def: 4, xp: 34, gold: 26, chapter: 1 },
  king:     { name: "Rei Esqueleto", hp: 58, atk: 10, def: 2, xp: 75, gold: 90, chapter: 1, boss: true },
  dragon:   { name: "Malachar, o Dragão Negro", hp: 92, atk: 12, def: 3, xp: 120, gold: 250, chapter: 1, boss: true },
  harpia_da_costa:     { name: "Harpia da Costa", hp: 38, atk: 14, def: 1, xp: 21, gold: 14, chapter: 2, behavior: "a_distancia", status: "lentidao", counter: { id: "voador", rawMult: 1.5 }, distance: 2, archetype: "batedor_alado" },
  brigao_do_naufragio: { name: "Brigão do Naufrágio", hp: 52, atk: 15, def: 2, xp: 23, gold: 20, chapter: 2, behavior: "corpo_a_corpo", status: "sangramento", distance: 0, archetype: "saqueador_da_costa" },
  afogado:             { name: "Afogado", hp: 36, atk: 16, def: 0, xp: 36, gold: 29, chapter: 2, behavior: "conjurador", status: "queimadura", distance: 2, archetype: "conjurador_da_costa" },
  caranguejo_blindado: { name: "Caranguejo Blindado", hp: 46, atk: 17, def: 4, xp: 51, gold: 39, chapter: 2, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado", rawMult: 0.75 }, distance: 0, archetype: "brutamontes_da_mina" },
  golem_de_cinza:      { name: "Golem de Cinza", hp: 46, atk: 17, def: 4, xp: 51, gold: 39, chapter: 2, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado", rawMult: 0.75 }, distance: 0, archetype: "brutamontes_da_mina" },
  salamandra_de_brasa: { name: "Salamandra de Brasa", hp: 52, atk: 15, def: 2, xp: 23, gold: 20, chapter: 2, behavior: "corpo_a_corpo", status: "sangramento", distance: 0, archetype: "saqueador_da_costa" },
  cultista_da_forja:   { name: "Cultista da Forja", hp: 36, atk: 16, def: 0, xp: 36, gold: 29, chapter: 2, behavior: "conjurador", status: "queimadura", distance: 2, archetype: "conjurador_da_costa" },
  harpia_rainha:       { name: "Harpia Rainha", hp: 95, atk: 13, def: 3, xp: 113, gold: 135, chapter: 2, boss: true, behavior: "corpo_a_corpo", status: "lentidao", distance: 0, archetype: "guardiao_da_mina" },
  forjador_cego:       { name: "O Forjador Cego", hp: 145, atk: 18, def: 3, xp: 113, gold: 135, chapter: 2, boss: true, behavior: "corpo_a_corpo", status: "lentidao", distance: 0, archetype: "guardiao_da_mina", bossScript: true },
};

const CLASS_WEAPON = { cavaleiro: "espada", patrulheiro: "arco", mago: "cajado", ladino: "adaga", clerigo: "maca" };
const CLASS_PRIORITY = { ladino: 30, patrulheiro: 25, mago: 20, clerigo: 15, cavaleiro: 10 };
const SKILL_COSTS = { brutal: 3, storm: 7, mag: 4, healspell: 5, stance: 2, fireball: 4, heal: 5 };
const SIG_BY_CLASS = { cavaleiro: "golpe_giratorio", patrulheiro: "tiro_potente", ladino: "golpe_furtivo", clerigo: "cura" };
export const COOP_ACTIONS = ["attack", "defend", "protect", "potion", "essence", "elixir",
  "rescue", "skill", "sig", "recuar", "flee", "duo", "incapacitado", "wait"];

/** Atributos efetivos do herói coop a partir do jogador da campanha. */
export function coopHeroStats(p) {
  const level = p.level || 1;
  const persisted = {
    atk: p.atk ?? (7 + (level - 1) * 2), def: p.def ?? (2 + (level - 1)),
    maxHp: p.baseMaxHp ?? (32 + (level - 1) * 6), maxMp: p.baseMaxMp ?? (10 + (level - 1) * 3),
  };
  const eq = p.equipmentStats || { atk: 0, def: 0, hp: 0, mp: 0 };
  const d = derivedStatsOf(p.classId || "cavaleiro", persisted, eq, (p.equippedPieces || 0) >= 4);
  return {
    maxHp: Math.max(1, Math.round(d.maxHp)), maxMp: Math.max(0, Math.round(d.maxMp)),
    atk: d.atk, def: d.def, magicAtk: d.magic ?? d.atk, crit: d.crit,
  };
}

function makeFoe(spec, battleId, index) {
  const base = COOP_ENEMIES[spec.key];
  if (!base) throw new Error("inimigo coop desconhecido: " + spec.key);
  const elite = !!spec.elite && !base.boss;
  const hpFactor = (base.boss ? COOP_PARAMS.bossHpFactor : COOP_PARAMS.foeHpFactor) * (elite ? 1.5 : 1);
  const maxHp = Math.max(1, Math.round(base.hp * hpFactor));
  return {
    id: battleId + ":foe:" + index, key: spec.key, name: base.name,
    hp: maxHp, maxHp, atk: base.atk + (elite ? 2 : 0), def: base.def + (elite ? 1 : 0),
    xp: base.xp, gold: base.gold, boss: !!base.boss, elite, summon: !!spec.summon,
    chapter: base.chapter, behavior: base.behavior || "corpo_a_corpo",
    status: base.status || null, counter: base.counter || null,
    archetype: base.archetype || null, bossScript: !!base.bossScript,
    patternStep: 0, chargeIdx: 0, guardTurns: 0, phase: 1,
    dodgesLeft: spec.key === "bat" ? 2 : 0, dodgeChance: 0.35,
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: null, distance0: spec.distance ?? base.distance ?? 0,
  };
}

/**
 * Cria a batalha coop. players = jogadores da campanha (2, por slot).
 * foes = [{key, elite?, distance?}]. rng = GameRng do servidor.
 */
export function createCoopBattle({ id, chapter, region, foes, players, rng, fixture }) {
  const battle = {
    id, chapter: chapter || 1, region: region || null, fixture: !!fixture,
    round: 1, phase: "PLAN", synchrony: 0, settled: false,
    players: {}, foes: foes.map((f, i) => makeFoe(f, id, i)),
    defeatedFoes: [], instanceSeq: 0, bossPhase: 1, bossStep: "preparar",
    log: [],
  };
  for (const p of players) {
    const st = coopHeroStats(p);
    battle.players[p.id] = {
      id: p.id, slot: p.slot, name: p.name, classId: p.classId || "cavaleiro",
      level: p.level || 1, hp: Math.min(p.hp ?? st.maxHp, st.maxHp), maxHp: st.maxHp,
      mp: Math.min(p.mp ?? st.maxMp, st.maxMp), maxMp: st.maxMp,
      atk: st.atk, def: st.def, magicAtk: st.magicAtk,
      weaponType: p.weaponType || CLASS_WEAPON[p.classId || "cavaleiro"],
      weaponCatalogId: p.weaponCatalogId || null,
      equippedPieces: p.equippedPieces || 0,
      potions: p.potions ?? 2, essences: p.essences ?? 1, elixirs: p.elixirs ?? 0,
      distances: {}, choice: null, defending: false, stance: 0,
      poison: null, heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} },
      rescuesUsed: 0, down: (p.hp ?? st.maxHp) <= 0,
    };
    for (const f of battle.foes) battle.players[p.id].distances[f.id] = f.distance0;
  }
  for (const f of battle.foes) delete f.distance0;
  decideCoopIntents(battle, rng);
  return battle;
}

const alivePlayers = (b) => Object.values(b.players).filter((p) => p.hp > 0);
const aliveFoes = (b) => b.foes.filter((f) => f.hp > 0);
const partnerOf = (b, id) => Object.values(b.players).find((p) => p.id !== id) || null;

/** Alvo da IA: ferido tem peso maior; desempate pelo RNG do servidor. */
function pickTarget(battle, rng) {
  const alive = alivePlayers(battle);
  if (!alive.length) return null;
  if (alive.length === 1) return alive[0];
  const weights = alive.map((p) => 1 + (1 - p.hp / p.maxHp) * 1.5);
  let r = rng.next("combat") * (weights[0] + weights[1]);
  return r < weights[0] ? alive[0] : alive[1];
}

const INTENT_LABEL = {
  attack: "Vai atacar", heavy: "Golpe pesado", defend: "Vai se defender",
  prepare: "Está se preparando", poison: "Vai aplicar veneno", avancar: "Vai avançar",
  status: "Ataque com status", carga: "Ataque grande", preparar: "Revira as brasas",
  invocar: "Vai invocar", sustentar: "Mantém o molde", erguer: "Ergue o martelo",
  martelo: "Martelo em área",
};

/** Decide e publica intenções (com alvo) para a rodada de PLAN. */
export function decideCoopIntents(battle, rng) {
  for (const f of aliveFoes(battle)) {
    const target = pickTarget(battle, rng);
    const dist = target ? battle.players[target.id].distances[f.id] ?? 0 : 0;
    let d;
    if (f.bossScript) {
      d = decideScriptedBossIntentOf(
        { atk: f.atk, distance: dist, bossPhase: battle.bossPhase, bossStep: battle.bossStep }, rng);
    } else if (f.chapter === 2) {
      d = decideTier2IntentOf(
        { atk: f.atk, behavior: f.behavior, distance: dist, basicOnly: !!f.summon,
          patternStep: f.patternStep, chargeIdx: f.chargeIdx,
          enemy: { id: f.key, archetype: f.archetype, boss: f.boss, tier: 2, status: f.status } },
        battle.round, rng);
      f.chargeIdx = d.chargeIdx;
    } else if (f.key === "king" || f.key === "dragon") {
      d = decideBossIntent(f, rng);
    } else {
      const step = f.patternStep || 0, roll = rng.int("combat", 0, 2);
      if (f.key === "wolf") d = step % 2 === 0
        ? { type: "prepare", bruto: null } : { type: "attack", bruto: f.atk + 3 + roll };
      else if (f.key === "skeleton") d = step % 3 === 2
        ? { type: "defend", bruto: Math.max(1, f.atk - 3) + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "spider") d = step % 3 === 1
        ? { type: "poison", bruto: Math.max(1, f.atk - 4) + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "golem") d = step % 3 === 2
        ? { type: "heavy", bruto: f.atk + 5 + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "goblin") d = { type: "attack",
        bruto: f.atk + roll + (target && target.hp <= target.maxHp * 0.3 ? 2 : 0) };
      else d = { type: "attack", bruto: f.atk + roll };
    }
    f.intent = {
      type: d.type, bruto: d.bruto ?? null, status: d.status || null,
      targetId: target ? target.id : null,
      label: (INTENT_LABEL[d.type] || "Vai atacar") +
        (target ? " → " + target.name : ""),
      charge: d.charge ? { name: d.charge.name, locks: d.charge.locks,
        statusOnHit: d.charge.statusOnHit, remaining: d.charge.locks.length } : null,
    };
  }
}

/** Valida uma escolha de PLAN sem mutar nem consumir RNG. */
export function validateCoopChoice(battle, playerId, choice) {
  const p = battle.players[playerId];
  if (!p) return "jogador fora da batalha";
  if (battle.phase !== "PLAN") return "batalha não está em PLAN";
  if (!choice || !COOP_ACTIONS.includes(choice.action)) return "ação desconhecida";
  const ally = partnerOf(battle, playerId);
  if (p.hp <= 0) return choice.action === "wait" ? null : "caído: só pode aguardar resgate";
  if (controlledByStatusOf(p.heroStatus))
    return choice.action === "incapacitado" ? null : "incapacitado: perde a ação";
  if (choice.action === "incapacitado") return "não está incapacitado";
  if (choice.action === "wait") return "aguardar é só para caído";
  const foe = choice.targetId ? battle.foes.find((f) => f.id === choice.targetId) : null;
  const needsFoe = ["attack", "recuar", "duo"].includes(choice.action) ||
    (choice.action === "skill" && ["brutal", "storm", "mag", "fireball"].includes(choice.skill)) ||
    (choice.action === "sig" && p.classId !== "clerigo" && p.classId !== "cavaleiro");
  if (needsFoe && (!foe || foe.hp <= 0)) return "alvo inválido";
  const dist = foe ? p.distances[foe.id] ?? 0 : 0;
  if (choice.action === "attack") {
    const wr = WEAPON_RANGES[p.weaponType];
    if (!wr || !rangeAllowsOf(wr.range, dist)) return "fora do alcance da arma";
    if (p.mp < wr.mpCost) return "MP insuficiente para o cajado";
  }
  if (choice.action === "recuar" && dist !== 0) return "só recua de inimigo engajado";
  if (choice.action === "protect") {
    if (!ally || ally.hp <= 0) return "companheiro caído não pode ser protegido";
    if (choice.allyId && choice.allyId !== ally.id) return "proteger é sempre o companheiro";
  }
  if (choice.action === "rescue") {
    if (!ally || ally.hp > 0) return "companheiro não está caído";
    if (p.rescuesUsed >= 1) return "limite de resgate nesta batalha";
    const item = choice.item || "potion";
    if (item === "potion" && p.potions <= 0) return "sem poções para resgatar";
    if (item === "elixir" && p.elixirs <= 0) return "sem elixires para resgatar";
    if (item !== "potion" && item !== "elixir") return "item de resgate inválido";
  }
  if (choice.action === "potion" && (p.potions <= 0 || p.hp >= p.maxHp)) return "poção indisponível";
  if (choice.action === "essence" && (p.essences <= 0 || p.mp >= p.maxMp)) return "essência indisponível";
  if (choice.action === "elixir" && p.elixirs <= 0) return "sem elixires";
  if (choice.action === "flee" && battle.foes.some((f) => f.boss && f.hp > 0))
    return "não se foge de chefe";
  if (choice.action === "duo" && battle.synchrony < COOP_PARAMS.duoCost)
    return "sincronia insuficiente para o Golpe em Dupla";
  if (choice.action === "skill") {
    const cost = SKILL_COSTS[choice.skill];
    if (cost === undefined) return "habilidade desconhecida";
    if (p.mp < cost) return "MP insuficiente";
    if (["healspell", "heal"].includes(choice.skill)) {
      const t = choice.allyId ? battle.players[choice.allyId] : p;
      if (!t || t.hp <= 0 || t.hp >= t.maxHp) return "alvo de cura inválido";
    }
  }
  if (choice.action === "sig") {
    const sigId = SIG_BY_CLASS[p.classId];
    if (!sigId) return "assinatura indisponível (Mago usa Bola de Fogo)";
    const sig = SKILLS.find((s) => s.id === sigId);
    if (p.level < sig.unlockLevel) return "assinatura desbloqueia no nível " + sig.unlockLevel;
    if (p.mp < sig.mp) return "MP insuficiente para a assinatura";
    if (sigId === "golpe_giratorio" &&
        !aliveFoes(battle).some((f) => (p.distances[f.id] ?? 0) === 0))
      return "Golpe Giratório só atinge engajados";
    if (sigId === "tiro_potente" && !rangeAllowsOf([1, 2], dist)) return "alvo fora do alcance (1–2)";
    if (sigId === "golpe_furtivo" && dist !== 0) return "Golpe Furtivo só engajado";
    if (sigId === "cura") {
      const t = choice.allyId ? battle.players[choice.allyId] : p;
      if (!t || t.hp <= 0 || t.hp >= t.maxHp) return "alvo de cura inválido";
    }
  }
  return null;
}

/** Registra/altera escolha em PLAN (sem consumir recurso). */
export function chooseCoopAction(battle, playerId, choice) {
  const p = battle.players[playerId];
  if (p && p.choice && p.choice.confirmed) return { ok: false, error: "escolha já confirmada" };
  const error = validateCoopChoice(battle, playerId, choice);
  if (error) return { ok: false, error };
  p.choice = {
    action: choice.action, targetId: choice.targetId || null,
    allyId: choice.allyId || null, skill: choice.skill || null,
    item: choice.item || null, confirmed: !!choice.confirm,
  };
  return { ok: true, locked: coopReadyToResolve(battle) };
}

export function coopReadyToResolve(battle) {
  return battle.phase === "PLAN" &&
    Object.values(battle.players).every((p) => p.choice && p.choice.confirmed);
}

function foeDefOf(f) {
  return Math.max(0, f.def - (hasStatusOf(f, "quebrar") ? 2 : 0));
}
function heroDamageOf(p, raw, def) {
  let d = damage(raw, def);
  if (p.equippedPieces >= 2) d = Math.max(1, Math.round(d * 1.05));
  return d;
}

/**
 * RESOLVE determinístico da rodada travada. Ordem: proteção/defesa,
 * distância, suporte/resgate, ataques por prioridade de classe
 * (desempate alterna por rodada — nunca sempre o anfitrião), uma
 * única fase inimiga, ticks de status, vitória/derrota/próxima.
 */
export function resolveCoopRound(battle, rng) {
  const events = [];
  const log = (text) => { battle.log.push(text); events.push({ type: "log", data: { text } }); };
  if (!coopReadyToResolve(battle)) return { ok: false, error: "rodada não travada", events };
  battle.phase = "RESOLVE";
  const players = Object.values(battle.players).sort((a, b) => a.slot - b.slot);
  let syncGain = 0;
  const hitsByFoe = {};

  // Fuga conjunta: uma única resolução; proposta sem par vira defesa.
  const fleeing = players.filter((p) => p.choice.action === "flee" && p.hp > 0);
  if (fleeing.length === players.filter((p) => p.hp > 0).length && fleeing.length) {
    if (rng.chance("combat", COOP_PARAMS.fleeChance)) {
      battle.phase = "fled";
      log("A dupla escapou!");
      events.push({ type: "battle.fled" });
      return { ok: true, events };
    }
    log("Não conseguiram fugir!");
    events.push({ type: "flee.failed" });
    for (const p of fleeing) p.choice = { action: "defend", confirmed: true };
  } else {
    for (const p of fleeing) {
      log(p.name + " propôs fuga, mas o companheiro ficou — ergue a guarda.");
      p.choice = { action: "defend", confirmed: true };
    }
  }

  // 1) Proteção/defesa (proteção circular se anula)
  const protectors = players.filter((p) => p.choice.action === "protect" && p.hp > 0);
  const protectMap = {}; // allyId -> protectorId
  if (protectors.length === 2) {
    log("Proteção circular: os dois se anulam e apenas defendem.");
    for (const p of protectors) { p.defending = true; p.choice = { action: "defend", confirmed: true }; }
  } else if (protectors.length === 1) {
    const ally = partnerOf(battle, protectors[0].id);
    if (ally && ally.hp > 0) protectMap[ally.id] = protectors[0].id;
  }
  for (const p of players) {
    p.defending = p.choice.action === "defend" || p.choice.action === "protect";
    if (p.choice.action === "defend") log(p.name + " ergue a guarda.");
    if (p.choice.action === "protect" && protectMap[partnerOf(battle, p.id)?.id] === p.id)
      log(p.name + " protege " + partnerOf(battle, p.id).name + ".");
    if (p.choice.action === "incapacitado") log(p.name + " está incapacitado e perde a ação.");
  }

  // 2) Distância
  for (const p of players) {
    if (p.choice.action !== "recuar" || p.hp <= 0) continue;
    const foe = battle.foes.find((f) => f.id === p.choice.targetId && f.hp > 0);
    if (foe && (p.distances[foe.id] ?? 0) === 0) {
      p.distances[foe.id] = 1;
      log(p.name + " recua de " + foe.name + " (distância 1).");
      events.push({ type: "distance", actorId: p.id, data: { target: foe.id, distance: 1 } });
    }
  }

  const hitFoe = (p, foe, raw, opts = {}) => {
    if (!foe || foe.hp <= 0) return 0;
    if (opts.phys && foe.key === "bat" && foe.dodgesLeft > 0 &&
        rng.chance("combat", foe.dodgeChance)) {
      foe.dodgesLeft--;
      log(foe.name + " desviou do ataque de " + p.name + "!");
      events.push({ type: "dodge", actorId: foe.id, data: { target: foe.id } });
      return 0;
    }
    const factor = elementFactorOf(opts.element || null,
      { id: foe.key, archetype: foe.archetype, boss: foe.boss, tier: foe.chapter });
    if (factor === 0) { log(foe.name + " é imune!"); return 0; }
    let def = foeDefOf(foe);
    if (opts.halfDef) def = Math.floor(def / 2);
    const couraca = foe.boss && foe.chapter === 2 && opts.ability ? 0.6 : 1;
    let dmg = heroDamageOf(p, raw * factor * couraca, def);
    let guarded = false;
    if (foe.guardTurns > 0 && dmg > 0) {
      dmg = Math.max(1, Math.floor(dmg / 2)); foe.guardTurns--; guarded = true;
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    hitsByFoe[foe.id] = hitsByFoe[foe.id] || new Set();
    if (dmg > 0) hitsByFoe[foe.id].add(p.id);
    log((opts.label || p.name + " ataca") + ": " + dmg + " de dano em " + foe.name +
      (opts.crit ? " (Crítico!)" : "") + (guarded ? " (guarda inimiga)" : "") + ".");
    events.push({ type: "damage", actorId: p.id,
      data: { target: foe.id, dmg, crit: !!opts.crit, guarded, skill: opts.skill || null } });
    if (foe.hp > 0 && dmg > 0 && opts.statusId &&
        applyStatusEffectOf(foe, opts.statusId, { isBoss: foe.boss })) {
      log(STATUS_DEFS_OF[opts.statusId].label + " em " + foe.name + ".");
      events.push({ type: "status.applied", data: { target: foe.id, status: opts.statusId } });
    }
    if (foe.hp === 0) {
      log(foe.name + " caiu!");
      events.push({ type: "foe.defeated", data: { target: foe.id } });
      if (!foe.summon && !battle.defeatedFoes.some((f) => f.id === foe.id))
        battle.defeatedFoes.push(foe);
    }
    return dmg;
  };
  const retarget = (p, choice) => {
    let foe = battle.foes.find((f) => f.id === choice.targetId);
    if (foe && foe.hp > 0) return foe;
    const next = aliveFoes(battle)[0] || null;
    if (next) {
      log("Alvo de " + p.name + " já caiu — redireciona para " + next.name + ".");
      events.push({ type: "retarget", actorId: p.id, data: { target: next.id } });
    }
    return next;
  };

  // 3) Suporte/resgate/consumíveis
  for (const p of players) {
    if (p.hp <= 0) continue;
    const c = p.choice;
    const healAlly = (t, amount, label) => {
      const healed = Math.min(amount, t.maxHp - t.hp);
      if (healed > 0) {
        t.hp += healed; syncGain += t.id !== p.id ? 1 : 0;
        log(label + ": " + t.name + " recupera " + healed + " de HP.");
        events.push({ type: "heal", actorId: p.id, data: { target: t.id, healed } });
      }
    };
    if (c.action === "rescue") {
      const ally = partnerOf(battle, p.id);
      if (ally && ally.hp <= 0) {
        const item = c.item || "potion";
        if (item === "potion") p.potions--; else p.elixirs--;
        p.rescuesUsed++;
        ally.hp = Math.max(1, Math.round(ally.maxHp * COOP_PARAMS.rescueHpFactor[item]));
        ally.down = false; syncGain += 1;
        log(p.name + " resgata " + ally.name + " (" + ally.hp + " HP)!");
        events.push({ type: "rescue", actorId: p.id, data: { target: ally.id, hp: ally.hp } });
      }
    } else if (c.action === "potion") { p.potions--; healAlly(p, 16, p.name + " bebe uma poção"); }
    else if (c.action === "essence") { p.essences--; p.mp = p.maxMp; log(p.name + " restaura o MP."); }
    else if (c.action === "elixir") { p.elixirs--; p.hp = p.maxHp; p.mp = p.maxMp; log(p.name + " usa um Elixir!"); }
    else if (c.action === "skill" && ["healspell", "heal"].includes(c.skill)) {
      p.mp -= SKILL_COSTS[c.skill];
      healAlly(c.allyId ? battle.players[c.allyId] : p, 18, p.name + " conjura Luz Restauradora");
    } else if (c.action === "sig" && p.classId === "clerigo") {
      p.mp -= 5;
      healAlly(c.allyId ? battle.players[c.allyId] : p, 18, p.name + " conjura Cura");
    } else if (c.action === "skill" && c.skill === "stance") {
      p.mp -= SKILL_COSTS.stance; p.stance = 4;
      log(p.name + " assume Postura de Ferro (DEF +4).");
    }
  }

  // 4) Ataques/habilidades/dupla por prioridade estável
  const duoPlayers = players.filter((p) => p.choice.action === "duo" && p.hp > 0);
  const duoPaired = duoPlayers.length === 2 &&
    duoPlayers[0].choice.targetId === duoPlayers[1].choice.targetId;
  if (duoPlayers.length && !duoPaired)
    log("Golpe em Dupla sem confirmação do parceiro vira ataque comum.");
  const attackers = players.filter((p) => p.hp > 0 &&
    ["attack", "skill", "sig", "duo"].includes(p.choice.action) &&
    !(p.choice.action === "skill" && ["healspell", "heal", "stance"].includes(p.choice.skill)) &&
    !(p.choice.action === "sig" && p.classId === "clerigo"));
  const tieSlot = battle.round % 2 === 1 ? 0 : 1; // alterna, sem privilegiar anfitrião
  attackers.sort((a, b) =>
    (CLASS_PRIORITY[b.classId] - CLASS_PRIORITY[a.classId]) ||
    ((a.slot === tieSlot ? 0 : 1) - (b.slot === tieSlot ? 0 : 1)));
  let duoDone = false;
  for (const p of attackers) {
    if (p.hp <= 0) continue;
    const c = p.choice;
    if (c.action === "duo" && duoPaired) {
      if (duoDone) continue;
      duoDone = true;
      const foe = retarget(p, c);
      if (!foe) continue;
      battle.synchrony -= COOP_PARAMS.duoCost;
      const [x, y] = duoPlayers;
      const raw = x.atk + y.atk + rng.int("combat", 0, 3);
      hitFoe(x, foe, raw, { phys: true, label: "Golpe em Dupla de " + x.name + " e " + y.name, skill: "duo" });
      hitsByFoe[foe.id]?.add(y.id);
      events.push({ type: "duo", data: { target: foe.id, synchrony: battle.synchrony } });
      continue;
    }
    const foe = retarget(p, c);
    if (!foe && c.action !== "sig") continue;
    if (c.action === "attack" || (c.action === "duo" && !duoPaired)) {
      const wr = WEAPON_RANGES[p.weaponType];
      if (!rangeAllowsOf(wr.range, p.distances[foe.id] ?? 0)) {
        log(p.name + " está fora de alcance de " + foe.name + ".");
        continue;
      }
      p.mp -= wr.mpCost;
      const roll = p.weaponType === "espada" ? rng.int("combat", 0, 3) : 0;
      let raw = (p.weaponType === "cajado" ? p.magicAtk : p.atk) + roll;
      if (hasStatusOf(p.heroStatus, "lentidao")) raw = Math.max(1, raw - 2);
      if (p.weaponType === "arco" && foe.counter?.id === "voador") raw *= foe.counter.rawMult || 1.5;
      if (foe.counter?.id === "blindado" && p.weaponType !== "cajado") raw *= 0.75;
      if (hasStatusOf(p.heroStatus, "enfraquecer")) raw *= 0.75;
      const meta = p.weaponCatalogId ? WEAPON_ELEMENT_STATUS_OF[p.weaponCatalogId] : null;
      const dealt = hitFoe(p, foe, raw, { phys: p.weaponType !== "cajado",
        crit: p.weaponType === "espada" && roll === 3,
        element: meta?.element, statusId: meta?.status });
      if (dealt > 0 && battle.chapter === 2 && p.mp < p.maxMp) p.mp++;
    } else if (c.action === "skill") {
      p.mp -= SKILL_COSTS[c.skill];
      const weak = hasStatusOf(p.heroStatus, "enfraquecer") ? 0.75 : 1;
      if (c.skill === "brutal") {
        const roll = rng.int("combat", 0, 3);
        const interrupted = foe.intent?.type === "heavy";
        hitFoe(p, foe, (p.atk + 9 + roll) * weak,
          { phys: true, crit: roll === 3, ability: true, label: p.name + " usa Corte Brutal", skill: c.skill });
        if (interrupted && foe.hp > 0) {
          foe.intent = { ...foe.intent, type: "interrupted", bruto: null };
          log(p.name + " interrompeu o golpe pesado de " + foe.name + "!");
        }
      } else if (c.skill === "storm") {
        const roll = rng.int("combat", 0, 5);
        hitFoe(p, foe, (p.magicAtk + 13 + roll) * weak,
          { crit: roll === 5, halfDef: true, ability: true, label: p.name + " conjura Tempestade Arcana", skill: c.skill });
      } else if (c.skill === "mag" || c.skill === "fireball") {
        const roll = rng.int("combat", 0, 3);
        const fireBonus = p.equippedPieces >= 8 ? 4 : 0;
        hitFoe(p, foe, (p.magicAtk + 6 + fireBonus + roll) * weak,
          { crit: roll === 3, halfDef: true, ability: true, element: "fogo",
            statusId: "queimadura", label: p.name + " conjura Bola de Fogo", skill: c.skill });
      }
    } else if (c.action === "sig") {
      const sigId = SIG_BY_CLASS[p.classId];
      const sig = SKILLS.find((s) => s.id === sigId);
      p.mp -= sig.mp;
      const weak = hasStatusOf(p.heroStatus, "enfraquecer") ? 0.75 : 1;
      const statusId = { golpe_giratorio: "atordoamento", tiro_potente: "lentidao",
        golpe_furtivo: "veneno" }[sigId];
      const targets = sigId === "golpe_giratorio"
        ? aliveFoes(battle).filter((f) => (p.distances[f.id] ?? 0) === 0)
        : [foe].filter(Boolean);
      for (const f of targets) {
        let raw = p.atk * sig.power * weak;
        if (sigId === "tiro_potente" && f.counter?.id === "voador") raw *= f.counter.rawMult || 1.5;
        if (f.counter?.id === "blindado") raw *= 0.75;
        hitFoe(p, f, raw, { phys: true, ability: sigId !== "tiro_potente",
          statusId, label: p.name + " usa " + sigId.replace(/_/g, " "), skill: sigId });
      }
    }
  }
  // Sincronia: foco conjunto no mesmo alvo + suporte/proteção efetivos.
  for (const set of Object.values(hitsByFoe)) if (set.size >= 2) syncGain += 1;

  const scripted = battle.foes.find((f) => f.bossScript);
  const victory = () => scripted ? scripted.hp <= 0 : aliveFoes(battle).length === 0;
  if (victory()) return finishRound(battle, events, syncGain, "won");

  // Transição do Forjador (cancela a fase inimiga, como no solo)
  let transitioned = false;
  if (scripted && battle.bossPhase === 1 && scripted.hp > 0 && scripted.hp <= 68) {
    transitioned = true;
    battle.bossPhase = 2; battle.bossStep = "erguer";
    const hadSummon = battle.foes.some((f) => f.summon && f.hp > 0);
    battle.foes = battle.foes.filter((f) => !f.summon);
    log(hadSummon ? "A bigorna rachou. O Golem se desfez nas cinzas."
      : "A bigorna rachou. O Forjador ergue o martelo.");
    events.push({ type: "boss.phase", data: { target: scripted.id, phase: 2 } });
  }
  for (const f of battle.foes)
    if (f.boss && f.hp > 0 && f.hp <= f.maxHp / 2 && f.phase !== 2) {
      f.phase = 2;
      log(f.name + " entra na fase 2!");
      events.push({ type: "boss.phase", data: { target: f.id, phase: 2 } });
    }

  // 5) Uma única fase inimiga
  if (!transitioned) {
    for (const f of aliveFoes(battle).slice()) {
      if (!alivePlayers(battle).length) break;
      if (!battle.foes.includes(f)) continue;
      const it = f.intent || { type: "attack", bruto: f.atk, targetId: alivePlayers(battle)[0]?.id };
      let target = battle.players[it.targetId];
      if (!target || target.hp <= 0) target = alivePlayers(battle)[0];
      if (!target) break;
      const distTo = (p) => p.distances[f.id] ?? 0;
      const dealTo = (victim, bruto, label, opts = {}) => {
        let receiver = victim, mitigated = false;
        const protectorId = protectMap[victim.id];
        const protector = protectorId ? battle.players[protectorId] : null;
        if (protector && protector.hp > 0 && distTo(protector) <= 1 && !opts.area) {
          receiver = protector; mitigated = true; syncGain += 1;
          log(protector.name + " se interpõe e protege " + victim.name + "!");
          events.push({ type: "protect", actorId: protector.id, data: { target: victim.id } });
        }
        const def = Math.max(0, receiver.def + (receiver.stance || 0) -
          (hasStatusOf(receiver.heroStatus, "quebrar") ? 2 : 0));
        let dmg = damage(bruto * (hasStatusOf(f, "enfraquecer") ? 0.75 : 1), def);
        if (receiver.defending) { dmg = Math.max(1, Math.floor(dmg / 2)); receiver.defending = false; }
        if (mitigated) dmg = Math.max(1, Math.floor(dmg * COOP_PARAMS.protectMitigation));
        receiver.hp = Math.max(0, receiver.hp - dmg);
        log(label + ": " + receiver.name + " perde " + dmg + " de HP.");
        events.push({ type: "damage", actorId: f.id, data: { target: receiver.id, dmg, protected: mitigated } });
        if (receiver.hp === 0) {
          receiver.down = true;
          log(receiver.name + " caiu! O companheiro pode resgatar.");
          events.push({ type: "player.down", data: { target: receiver.id } });
        }
        return dmg;
      };
      if (it.type !== "carga" && controlledByStatusOf(f)) {
        log(f.name + " está incapacitado e perde a ação.");
      } else if (it.type === "avancar") {
        if (hasStatusOf(f, "lentidao")) log("Lentidão impede o avanço de " + f.name + ".");
        else {
          for (const p of players) if ((p.distances[f.id] ?? 0) > 0) p.distances[f.id]--;
          log(f.name + " avança em direção à dupla.");
          events.push({ type: "distance", actorId: f.id, data: { target: target.id } });
        }
      } else if (f.bossScript && ["preparar", "invocar", "sustentar", "erguer"].includes(it.type)) {
        if (it.type === "preparar") log("O Forjador Cego revira as brasas e prepara um molde.");
        if (it.type === "sustentar") log("O Forjador Cego mantém o molde no fogo.");
        if (it.type === "erguer") log("O Forjador Cego ergue o martelo sobre a zona engajada.");
        if (it.type === "invocar") {
          battle.instanceSeq++;
          const summon = makeFoe({ key: "golem_de_cinza", summon: true, distance: 2 },
            battle.id, "summon" + battle.instanceSeq);
          summon.hp = summon.maxHp = COOP_ENEMIES.golem_de_cinza.hp; // invocação sem escala coop
          battle.foes.push(summon);
          for (const p of players) p.distances[summon.id] = 2;
          log("O molde se abre: um Golem de Cinza entra a distância 2!");
          events.push({ type: "summon", data: { target: summon.id } });
        }
        battle.bossStep = nextBossStepOf(it.type,
          battle.foes.some((x) => x.summon && x.hp > 0)) || battle.bossStep;
      } else if (f.bossScript && it.type === "martelo") {
        const engaged = alivePlayers(battle).filter((p) => distTo(p) === 0);
        if (!engaged.length) log("O martelo em área cai na zona engajada vazia.");
        for (const p of engaged) dealTo(p, it.bruto, "O martelo em área acerta", { area: true });
        battle.bossStep = "erguer";
      } else if (it.type === "interrupted") {
        log("O golpe de " + f.name + " foi cancelado.");
      } else if (it.type === "prepare") {
        log(f.name + " se prepara para um golpe forte.");
      } else if (it.type === "defend") {
        f.guardTurns = 1;
        log(f.name + " se defende (guarda por 1 turno).");
        events.push({ type: "intent.defend", actorId: f.id });
        const attacker = players.find((p) => hitsByFoe[f.id]?.has(p.id) && p.hp > 0 &&
          distTo(p) === 0 && ["espada", "adaga"].includes(p.weaponType));
        if (attacker) dealTo(attacker, it.bruto, f.name + " contra-ataca");
      } else if (f.behavior === "corpo_a_corpo" && distTo(target) !== 0 &&
                 !["defend", "carga"].includes(it.type)) {
        log("Ataque de " + f.name + " fora de alcance de " + target.name + ".");
      } else if (it.type === "carga") {
        const charge = it.charge;
        if (charge && charge.remaining === 0) log(charge.name + " de " + f.name + " foi interrompido!");
        else {
          const factor = charge ? 1.5 * charge.remaining / charge.locks.length : 1;
          const dealt = dealTo(target, it.bruto * factor,
            f.name + " usa " + (charge ? charge.name : "ataque grande"));
          if (dealt > 0 && target.hp > 0 && charge?.statusOnHit &&
              applyStatusEffectOf(target.heroStatus, charge.statusOnHit, { isHero: true }))
            log(STATUS_DEFS_OF[charge.statusOnHit].label + " em " + target.name + ".");
        }
      } else {
        const dealt = dealTo(target, it.bruto,
          f.name + (it.type === "heavy" ? " usa golpe pesado" : " ataca"));
        if (dealt > 0 && target.hp > 0) {
          if (it.type === "poison") {
            target.poison = { turns: 3, dmg: 2, fresh: true };
            log(target.name + " foi envenenado.");
          }
          if (it.type === "status" && it.status &&
              applyStatusEffectOf(target.heroStatus, it.status, { isHero: true }))
            log(STATUS_DEFS_OF[it.status].label + " em " + target.name + ".");
        }
        if (f.bossScript && battle.bossPhase === 1) battle.bossStep = "sustentar";
      }
      f.patternStep = (f.patternStep || 0) + 1;
    }
  }

  // 6) Ticks de status (heróis e inimigos), expiração
  for (const p of players) {
    if (p.hp <= 0) continue;
    endPhaseStatusOf(p.heroStatus, 1, (dmg, statusId) => {
      p.hp = Math.max(0, p.hp - dmg);
      log(STATUS_DEFS_OF[statusId].label + ": " + p.name + " perde " + dmg + " de HP.");
      events.push({ type: "status.tick", data: { target: p.id, status: statusId, dmg } });
      if (p.hp === 0) { p.down = true; log(p.name + " caiu!"); }
      return p.hp > 0;
    });
    const pz = p.poison;
    if (pz && pz.turns > 0 && p.hp > 0) {
      if (pz.fresh) pz.fresh = false;
      else {
        p.hp = Math.max(0, p.hp - pz.dmg); pz.turns--;
        log("Veneno: " + p.name + " perde " + pz.dmg + " de HP.");
        if (p.hp === 0) { p.down = true; log(p.name + " caiu!"); }
      }
    }
  }
  for (const f of aliveFoes(battle).slice()) {
    endPhaseStatusOf(f, 1, (dmg, statusId) => {
      f.hp = Math.max(0, f.hp - dmg);
      log(STATUS_DEFS_OF[statusId].label + ": " + f.name + " perde " + dmg + " de HP.");
      events.push({ type: "status.tick", data: { target: f.id, status: statusId, dmg } });
      return f.hp > 0;
    });
    if (f.hp === 0 && !f.summon && !battle.defeatedFoes.some((x) => x.id === f.id))
      battle.defeatedFoes.push(f);
  }

  if (victory()) return finishRound(battle, events, syncGain, "won");
  if (!alivePlayers(battle).length) return finishRound(battle, events, syncGain, "lost");
  battle.synchrony = Math.min(COOP_PARAMS.synchronyMax, battle.synchrony + Math.min(2, syncGain));
  battle.round++;
  battle.phase = "PLAN";
  for (const p of players) { p.choice = null; p.defending = false; }
  decideCoopIntents(battle, rng);
  events.push({ type: "round.plan", data: { round: battle.round, synchrony: battle.synchrony } });
  return { ok: true, events };
}

function finishRound(battle, events, syncGain, phase) {
  battle.synchrony = Math.min(COOP_PARAMS.synchronyMax, battle.synchrony + Math.min(2, syncGain));
  battle.phase = phase;
  for (const p of Object.values(battle.players)) p.choice = null;
  events.push({ type: phase === "won" ? "battle.won" : "battle.lost" });
  return { ok: true, events };
}

/**
 * Liquidação única do encontro: recompensas individuais por pessoa
 * (mesma unidade do solo: drop por inimigo elegível), flags coletivas.
 * Idempotente via battle.settled. Muta os jogadores da campanha.
 */
export function settleCoopBattle(battle, campaignPlayers, world, rng) {
  if (battle.settled) return { ok: true, duplicate: true, perPlayer: {} };
  battle.settled = true;
  const paid = [...new Map(
    battle.foes.concat(battle.defeatedFoes).filter((f) => !f.summon)
      .map((f) => [f.id, f])).values()];
  const perPlayer = {};
  const won = battle.phase === "won";
  for (const cp of campaignPlayers) {
    const bp = battle.players[cp.id];
    if (!bp) continue;
    // Sincroniza recursos mesmo em derrota/fuga.
    cp.hp = bp.hp; cp.mp = bp.mp;
    cp.potions = bp.potions; cp.essences = bp.essences; cp.elixirs = bp.elixirs;
    if (!won) { perPlayer[cp.id] = { xp: 0, gold: 0, loot: [] }; continue; }
    let rewards, loot = [];
    if (battle.chapter === 2) {
      rewards = tier2RewardsOf(
        paid.map((f) => ({ xp: f.xp, gold: f.gold, elite: f.elite })), 1, cp.equippedPieces || 0);
      const pools = { ...COSTA_LOOT_OF, ...MINAS_LOOT_OF };
      for (const f of paid) {
        if (pools[f.key]) {
          const d = rollTier2LootOf(cp, f.key, f.boss, pools, f.elite, rng,
            SLOT_DEFS.map((s) => s.id));
          if (d) loot.push(grantTier2LootOf(cp, d));
        } else {
          const l = rollLoot(cp, f.boss, rng);
          if (l) loot.push(l);
        }
      }
    } else {
      rewards = computeRewards(
        paid.map((f) => ({ xp: f.xp, gold: f.gold, isBoss: f.boss })),
        { level: cp.level || 1, equippedPieces: cp.equippedPieces || 0 });
      for (const f of paid) {
        const l = rollLoot(cp, f.boss, rng);
        if (l) loot.push(l);
      }
    }
    cp.gold = (cp.gold || 0) + rewards.gold;
    if ((cp.equippedPieces || 0) >= 8)
      cp.hp = Math.min(bp.maxHp, cp.hp + Math.min(5, bp.maxHp - cp.hp));
    cp.xp = cp.xp || 0; cp.atk = cp.atk ?? 7; cp.def = cp.def ?? 2;
    cp.baseMaxHp = cp.baseMaxHp ?? 32; cp.baseMaxMp = cp.baseMaxMp ?? 10;
    const before = { level: cp.level || 1, maxHp: cp.baseMaxHp, maxMp: cp.baseMaxMp };
    // applyXp opera sobre máximos base; máximos efetivos derivam da classe.
    const xpHost = { level: before.level, xp: cp.xp, hp: cp.hp, maxHp: before.maxHp,
      mp: cp.mp, maxMp: before.maxMp, atk: cp.atk, def: cp.def, talentPts: cp.talentPts || 0 };
    const levelEvents = applyXp(xpHost, rewards.xp);
    cp.level = xpHost.level; cp.xp = xpHost.xp; cp.atk = xpHost.atk; cp.def = xpHost.def;
    cp.baseMaxHp = xpHost.maxHp; cp.baseMaxMp = xpHost.maxMp;
    cp.talentPts = xpHost.talentPts;
    const st = coopHeroStats(cp);
    cp.maxHp = st.maxHp; cp.maxMp = st.maxMp;
    cp.hp = Math.min(st.maxHp, cp.hp + (xpHost.hp - Math.min(before.maxHp, bp.hp)));
    cp.mp = Math.min(st.maxMp, cp.mp + Math.max(0, xpHost.mp - Math.min(before.maxMp, bp.mp)));
    perPlayer[cp.id] = { xp: rewards.xp, gold: rewards.gold, loot, levelEvents };
  }
  if (won && world) {
    world.flags = world.flags || {};
    for (const f of paid) {
      if (f.key === "king") world.flags.kingDead = true;
      if (f.key === "dragon") world.flags.dragonDead = true;
      if (f.key === "harpia_rainha" && !world.fragments?.includes("mare"))
        (world.fragments = world.fragments || []).push("mare");
      if (f.key === "forjador_cego" && !world.fragments?.includes("brasa"))
        (world.fragments = world.fragments || []).push("brasa");
    }
  }
  return { ok: true, perPlayer, paidCount: paid.length };
}
