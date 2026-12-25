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
import { rollLoot, rollLuaLoot, LUA_DROP_CATALOG, SLOT_DEFS, consumableEffectOf } from "./loot.js";
import { decideBossIntent } from "./combat.js";
import { especieDe, especieIntent, especieDanoRecebido, especieReflete, rajadaDistancia } from "../expansao/expansao-especies.js";
import { vigiaIntentOf } from "../expansao/lua-sangrenta.js";
import { golemSanguePhaseOf } from "../expansao/lua-sangrenta.js";
import { openChargeLocksOf } from "./desafio.js";
import { ELO_PRIORIDADE, arvoreSanear, arvoreBonusBasico, arvoreCustoAtiva, arvoreCuraPocao, arvoreDanoRecebido, arvoreMpReserva, ATIVAS_CLASSE, classeAtivaErro, ARVORES_CLASSE, arvoreSanearClasse } from "../expansao/expansao-arvore.js";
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
 * Catálogo de inimigos do coop: NÃO é copiado para cá. O hospedeiro
 * extrai ENEMIES (01) + ENEMIES_TIER2 (02) dos arquivos do solo com
 * parser de literais validado (server/campaign.js parseSoloData) e
 * injeta via setCoopEnemies(), como os mapas. Só os multiplicadores
 * coop (COOP_PARAMS) são próprios. Sem injeção, criar batalha falha
 * explicitamente em vez de inventar ficha.
 */
export let COOP_ENEMIES = {};
const REQUIRED_FOES = ["slime", "goblin", "skeleton", "wolf", "bat", "spider",
  "golem", "king", "dragon", "enxame_olhos", "vigia_carmesim",
  "tecela_carmesim", "golem_sangue", "harpia_da_costa", "brigao_do_naufragio",
  "arqueiro_renegado", "caranguejo_blindado", "afogado", "harpia_rainha",
  "golem_de_cinza", "salamandra_de_brasa", "cultista_da_forja",
  "morcego_de_fumaca", "capataz_possuido", "forjador_cego"];
export function setCoopEnemies(catalog) {
  if (!catalog || typeof catalog !== "object" || Array.isArray(catalog))
    throw new Error("catálogo coop inválido (use parseSoloData)");
  for (const key of REQUIRED_FOES) {
    const f = catalog[key];
    if (!f || typeof f.name !== "string" ||
        !["hp", "atk", "def", "xp", "gold"].every((k) => Number.isFinite(f[k])))
      throw new Error("ficha coop ausente/inválida extraída do solo: " + key);
  }
  COOP_ENEMIES = catalog;
  return COOP_ENEMIES;
}

const CLASS_WEAPON = { cavaleiro: "espada", patrulheiro: "arco", mago: "cajado", ladino: "adaga", clerigo: "maca" };
const CLASS_PRIORITY = { ladino: 30, patrulheiro: 25, mago: 20, clerigo: 15, cavaleiro: 10 };
const SKILL_COSTS = { brutal: 3, storm: 7, mag: 4, healspell: 5, stance: 2, fireball: 4, heal: 5 };
for (const k of Object.keys(ATIVAS_CLASSE)) SKILL_COSTS[k] = ATIVAS_CLASSE[k].mp;
const SIG_BY_CLASS = { cavaleiro: "golpe_giratorio", patrulheiro: "tiro_potente", ladino: "golpe_furtivo", clerigo: "cura" };
export const COOP_ACTIONS = ["attack", "defend", "protect", "potion", "potion_maior", "essence", "elixir",
  "bag", "rescue", "skill", "sig", "recuar", "flee", "duo", "incapacitado", "wait"];

/** Atributos efetivos do herói coop a partir do jogador da campanha. */
export function coopHeroStats(p) {
  const level = p.level || 1;
  const persisted = {
    atk: p.atk ?? (7 + (level - 1) * 2), def: p.def ?? (2 + (level - 1)),
    maxHp: p.baseMaxHp ?? (32 + (level - 1) * 6), maxMp: p.baseMaxMp ?? (10 + (level - 1) * 3),
  };
  const eq = p.equipmentStats || { atk: 0, def: 0, hp: 0, mp: 0 };
  // Capítulo I sem cerimônia: sem multiplicador de classe (solo:
  // derivedStats devolve o persistido intacto). classChosen===false
  // é explícito; ausência = fixture declarada com classe.
  if (p.classChosen === false) {
    const set4 = (p.equippedPieces || 0) >= 4;
    return {
      maxHp: Math.max(1, Math.round(persisted.maxHp + eq.hp + (set4 ? 10 : 0))),
      maxMp: Math.max(0, Math.round(persisted.maxMp + eq.mp)),
      atk: persisted.atk + eq.atk,
      def: persisted.def + eq.def + (set4 ? 1 : 0),
      magicAtk: persisted.atk + eq.atk, crit: 0,
    };
  }
  // derivedStatsOf espera o persistido JÁ com equipamento (solo);
  // aqui persisted é base — soma eq antes, senão subtrai 2x.
  const withEq = { atk: persisted.atk + eq.atk, def: persisted.def + eq.def,
    maxHp: persisted.maxHp + eq.hp, maxMp: persisted.maxMp + eq.mp };
  const d = derivedStatsOf(p.classId || "cavaleiro", withEq, eq, (p.equippedPieces || 0) >= 4);
  return {
    maxHp: Math.max(1, Math.round(d.maxHp)), maxMp: Math.max(0, Math.round(d.maxMp)),
    atk: d.atk, def: d.def, magicAtk: d.magic ?? d.atk, crit: d.crit,
  };
}

function makeFoe(spec, battleId, index, ngHpFactor = 1) {
  const base = COOP_ENEMIES[spec.key];
  if (!base) throw new Error("inimigo coop desconhecido: " + spec.key);
  // Elite nato (Vigia/Tecelã da Lua): a ficha já é de elite, o selo
  // é visual. Só a promoção sorteada escala HP/ATK/DEF.
  const promoted = !!spec.elite && !base.boss;
  const elite = (promoted || !!base.elite) && !base.boss;
  const hpFactor = (base.boss ? COOP_PARAMS.bossHpFactor : COOP_PARAMS.foeHpFactor) * (promoted ? 1.5 : 1) * ngHpFactor;
  const maxHp = Math.max(1, Math.round(base.hp * hpFactor));
  return {
    id: battleId + ":foe:" + index, key: spec.key, name: base.name,
    hp: maxHp, maxHp, atk: base.atk + (promoted ? 2 : 0), def: base.def + (promoted ? 1 : 0),
    xp: base.xp, gold: base.gold, boss: !!base.boss, elite, summon: !!spec.summon,
    chapter: base.chapter, behavior: base.behavior || "corpo_a_corpo",
    status: base.status || null, counter: base.counter || null,
    archetype: base.archetype || null, bossScript: !!base.bossScript,
    patternStep: 0, chargeIdx: 0, guardTurns: 0, phase: 1,
    // Limiar do Forjador escala com o HP efetivo (68/145 no solo).
    bossThreshold: base.bossScript ? Math.round(68 * maxHp / base.hp) : null,
    basicOnly: !!spec.basicOnly,
    dodgesLeft: spec.key === "bat" ? 2 : 0, dodgeChance: 0.35,
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: null, distance0: spec.distance ?? base.distance ?? 0,
    distanceByPlayer: spec.distanceByPlayer || null,
  };
}

/**
 * Cria a batalha coop. players = jogadores da campanha (2, por slot).
 * foes = [{key, elite?, distance?}]. rng = GameRng do servidor.
 */
export function createCoopBattle({ id, chapter, region, foes, players, rng, fixture,
  encounterId, markPrefix, ngPlusTier, now, eliteRoll }) {
  const tier = Number.isInteger(ngPlusTier) ? ngPlusTier : 0;
  const ngHpFactor = 1 + 0.4 * tier;
  // Elite do solo (Cap II): um sorteio por encontro elegível
  // (nenhum chefe), u<0,125, promove o primeiro normal. Só em
  // encontro real (eliteRoll); fixture declara elite no spec.
  let specs = foes;
  if (eliteRoll && (chapter || 1) === 2 &&
      foes.every((f) => !(COOP_ENEMIES[f.key] || {}).boss) &&
      rng.next("combat") < 0.125)
    specs = foes.map((f, i) => i === 0 ? { ...f, elite: true } : f);
  const battle = {
    id, chapter: chapter || 1, region: region || null, fixture: !!fixture,
    encounterId: encounterId || null, markPrefix: markPrefix || null,
    ngPlusTier: tier, ngDmgFactor: 1 + 0.25 * tier,
    round: 1, phase: "PLAN", synchrony: 0, settled: false,
    players: {}, foes: specs.map((f, i) => makeFoe(f, id, i, ngHpFactor)),
    defeatedFoes: [], instanceSeq: 0, bossPhase: 1, bossStep: "preparar",
    // Aperto autoritativo compatível com PLAN: o relógio do
    // servidor soma só o tempo de PLAN de cada rodada (abertura da
    // rodada -> LOCK dos dois), pausando em desconexão; bônus
    // individual de quem optou (desafioAperto) se o total <=42s.
    aperto: { limitMs: 42000, elapsedMs: 0,
      planStartedAt: typeof now === "number" ? now : null,
      optIn: Object.fromEntries(players.map((p) => [p.id, !!p.desafioAperto])) },
    log: [],
  };
  if (specs.some((f) => f.elite))
    battle.log.push("Um " + battle.foes.find((f) => f.elite).name +
      " Elite surge: HP ×1,5, ATK +2, DEF +1 e drop garantido.");
  for (const p of players) {
    const st = coopHeroStats(p);
    battle.players[p.id] = {
      id: p.id, slot: p.slot, name: p.name, classId: p.classId || "cavaleiro",
      level: p.level || 1, hp: Math.min(p.hp ?? st.maxHp, st.maxHp), maxHp: st.maxHp,
      mp: Math.min(p.mp ?? st.maxMp, st.maxMp), maxMp: st.maxMp,
      atk: st.atk, def: st.def, magicAtk: st.magicAtk,
      weaponType: p.weaponType || CLASS_WEAPON[p.classId || "cavaleiro"],
      weaponCatalogId: p.weaponCatalogId || null,
      equippedPieces: p.equippedPieces || 0, mareSet: !!p.mareSet, minaSet: !!p.minaSet,
      classChosen: p.classChosen !== false,
      talents: { poder: 0, vital: 0, arcano: 0, guarda: 0, ...(p.talents || {}) },
      especs: arvoreSanear({ especs: p.especs ||
          ((p.expansao && p.expansao.arvore && p.expansao.arvore.especs) || []) },
        { poder: 0, vital: 0, arcano: 0, guarda: 0, ...(p.talents || {}) }).especs,
      arvoreUso: {},
      // Servidor revalida a árvore de classe antes de qualquer gasto:
      // ramos/passivas só valem com marco creditado no save do jogador.
      ...(() => { const cl = arvoreSanearClasse(
          (p.expansao && p.expansao.arvore && p.expansao.arvore.classe) ||
          { marcos: p.ramosClasse ? ["fragmento_da_mare", "fragmento_da_brasa"] : [],
            ramos: p.ramosClasse || [], passivas: p.passivasClasse || [],
            equipadas: p.passivasClasse || [], pontos: 0 },
          p.classId || "cavaleiro",
          ((p.expansao && p.expansao.arvore && p.expansao.arvore.classe &&
            p.expansao.arvore.classe.marcos) ||
            (p.ramosClasse ? ["fragmento_da_mare", "fragmento_da_brasa"] : [])),
          ARVORES_CLASSE);
        return { ramosClasse: cl.ramos, passivasClasse: cl.equipadas }; })(),
      recargas: {}, muralha: null,
      bag: { ...(p.bag || {}) },
      activeWeaponId: p.activeWeaponId ?? null,
      weapons: (p.weapons || []).map((w) => ({ ...w })),
      swapped: false,
      heroSource: { classId: p.classId || "cavaleiro", classChosen: p.classChosen,
        level: p.level || 1, atk: p.atk, def: p.def,
        baseMaxHp: p.baseMaxHp, baseMaxMp: p.baseMaxMp,
        equipmentStats: { ...(p.equipmentStats || { atk: 0, def: 0, hp: 0, mp: 0 }) },
        equippedPieces: p.equippedPieces || 0 },
      potions: p.potions ?? 2, potionsMaior: p.potionsMaior ?? 0, essences: p.essences ?? 1, elixirs: p.elixirs ?? 0,
      distances: {}, choice: null, defending: false, stance: 0,
      poison: null, heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} },
      rescuesUsed: 0, consumablesUsed: 0, down: (p.hp ?? st.maxHp) <= 0,
    };
    for (const f of battle.foes)
      battle.players[p.id].distances[f.id] =
        f.distanceByPlayer?.[p.id] ?? f.distance0;
  }
  for (const f of battle.foes) { delete f.distance0; delete f.distanceByPlayer; }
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
        { atk: f.atk, behavior: f.behavior, distance: dist, basicOnly: !!f.summon || !!f.basicOnly,
          patternStep: f.patternStep, chargeIdx: f.chargeIdx,
          enemy: { id: f.key, archetype: f.archetype, boss: f.boss, tier: 2, status: f.status } },
        battle.round, rng);
      f.chargeIdx = d.chargeIdx;
    } else if (f.key === "king" || f.key === "dragon" || f.key === "golem_sangue") {
      d = decideBossIntent(f, rng); // Golem: 3 fases por HP, como no solo
    } else {
      const step = f.patternStep || 0, roll = rng.int("combat", 0, 2);
      if (f.key === "wolf") d = step % 2 === 0
        ? { type: "prepare", bruto: null } : { type: "attack", bruto: f.atk + 3 + roll };
      else if (f.key === "skeleton") d = step % 3 === 2
        ? { type: "defend", bruto: Math.max(1, f.atk - 3) + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "spider") d = step % 3 === 1
        ? { type: "poison", bruto: Math.max(1, f.atk - 4) + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "vigia_carmesim") d = vigiaIntentOf(step, f.atk, roll); // r182 alvo declarado no label
      else if (f.key === "tecela_carmesim") d = step % 3 === 1
        ? { type: "poison", bruto: Math.max(1, f.atk - 4) + roll } : { type: "attack", bruto: f.atk + roll };
      else if (f.key === "golem") d = step % 3 === 2
        ? { type: "heavy", bruto: f.atk + 5 + roll } : { type: "attack", bruto: f.atk + roll };
      else if (especieDe(f.key)) { const ei = especieIntent(f.key, step,
          { alvo: target ? target.name : null, ultimaAcao: f.ultimaAcaoHeroi || null });
        d = { type: ei.tipo, bruto: ei.bruto === null ? null : ei.bruto + roll,
          label: ei.label, aviso: ei.aviso }; }
      else if (f.key === "goblin") d = { type: "attack",
        bruto: f.atk + roll + (target && target.hp <= target.maxHp * 0.3 ? 2 : 0) };
      else d = { type: "attack", bruto: f.atk + roll };
    }
    f.intent = {
      type: d.type, bruto: d.bruto ?? null, status: d.status || null,
      targetId: target ? target.id : null,
      label: (d.label || INTENT_LABEL[d.type] || "Vai atacar") +
        (target ? " → " + target.name : "") + (d.aviso ? " — " + d.aviso : ""),
      charge: d.charge ? { name: d.charge.name, locks: d.charge.locks,
        statusOnHit: d.charge.statusOnHit, remaining: d.charge.locks.length, opened: [] } : null,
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
    (choice.action === "skill" && ["brutal", "storm", "mag", "fireball", "quebra_guarda",
      "passo_recuado", "marca_caca", "lamina_retorno", "laco_gelo", "descarga_arcana",
      "selo_aurora", "nota_desafinada", "vaia_plateia", "piada_mortal", "balada_heroi", "encore"].includes(choice.skill)) ||
    (choice.action === "sig" && p.classId !== "clerigo" && p.classId !== "cavaleiro");
  if (needsFoe && (!foe || foe.hp <= 0)) return "alvo inválido";
  const dist = foe ? p.distances[foe.id] ?? 0 : 0;
  if (choice.action === "attack") {
    const wr = WEAPON_RANGES[p.weaponType];
    if (!wr || !rangeAllowsOf(wr.range, dist)) return "fora do alcance da arma";
    if (p.mp + (p.concentracao ? 1 : 0) < wr.mpCost) return "MP insuficiente para o cajado";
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
  if (["potion","potion_maior","essence","elixir","bag","rescue"].includes(choice.action) &&
      (p.consumablesUsed || 0) >= 3)
    return "limite de 3 consumíveis nesta batalha atingido";
  if (choice.action === "potion" && (p.potions <= 0 || p.hp >= p.maxHp)) return "poção indisponível";
  if (choice.action === "potion_maior" && ((p.potionsMaior || 0) <= 0 || p.hp >= p.maxHp)) return "poção maior indisponível";
  if (choice.action === "essence" && (p.essences <= 0 || p.mp >= p.maxMp)) return "essência indisponível";
  if (choice.action === "elixir" && p.elixirs <= 0) return "sem elixires";
  if (choice.action === "bag") {
    // Consumíveis regionais em batalha (solo 20: tônico/rum/bálsamo)
    const eff = consumableEffectOf(choice.item, p.maxHp, p.maxMp);
    if (!eff) return "consumível da bolsa inválido";
    if (!((p.bag || {})[choice.item] > 0)) return "sem esse consumível na bolsa";
    if ((!eff.hp || p.hp >= p.maxHp) && (!eff.mp || p.mp >= p.maxMp))
      return "HP/MP já cheios para esse consumível";
  }
  // Golem de Sangue é boss opcional do evento: fuga permitida dele.
  if (choice.action === "flee" &&
      battle.foes.some((f) => f.boss && f.hp > 0 && f.key !== "golem_sangue"))
    return "não se foge de chefe";
  if (choice.action === "duo" && battle.synchrony < COOP_PARAMS.duoCost)
    return "sincronia insuficiente para o Golpe em Dupla";
  if (choice.action === "skill") {
    if (ATIVAS_CLASSE[choice.skill]) {
      const alvo = ["muralha", "elo_luz", "verso_calmante", "refrao_protetor", "hino_batalha"].includes(choice.skill)
        ? (choice.allyId ? battle.players[choice.allyId] : p)
        : (foe ? { ...foe, distance: dist } : null);
      const cavErro = classeAtivaErro(choice.skill, p, alvo);
      if (cavErro) return cavErro;
    }
    const cost = SKILL_COSTS[choice.skill];
    if (cost === undefined) return "habilidade desconhecida";
    // Portões de talento do solo (21-menu/20-painel); Bola de Fogo
    // (mag/fireball) é livre como no menu legado.
    const gate = { brutal: ["poder", 2], storm: ["arcano", 2],
      healspell: ["vital", 2], heal: ["vital", 2], stance: ["guarda", 1] }[choice.skill];
    if (gate && ((p.talents || {})[gate[0]] || 0) < gate[1])
      return "habilidade exige talento " + gate[0] + " nível " + gate[1];
    if (p.mp < Math.max(1, cost - ((p.especs || []).includes("economia") && !p.arvoreUso?.economia ? 2 : 0))) return "MP insuficiente";
    if (["healspell", "heal"].includes(choice.skill)) {
      const t = choice.allyId ? battle.players[choice.allyId] : p;
      if (!t || t.hp <= 0 || t.hp >= t.maxHp) return "alvo de cura inválido";
    }
  }
  if (choice.action === "sig") {
    if (p.classChosen === false) return "assinatura só após a cerimônia de Eldrin";
    const sigId = SIG_BY_CLASS[p.classId];
    if (!sigId) return "assinatura indisponível (Mago usa Bola de Fogo)";
    const sig = SKILLS.find((s) => s.id === sigId);
    if (p.level < sig.unlockLevel) return "assinatura desbloqueia no nível " + sig.unlockLevel;
    if (p.mp < Math.max(1, sig.mp - ((p.especs || []).includes("economia") && !p.arvoreUso?.economia ? 2 : 0) - (p.respiracao && sigId === "tiro_potente" ? 1 : 0))) return "MP insuficiente para a assinatura";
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

/**
 * Troca de arma do Patrulheiro em PLAN (grátis, 1×/rodada, como no
 * solo Cap II): arco <-> adaga entre as instâncias próprias.
 * Não consome a escolha da rodada.
 */
export function swapCoopWeapon(battle, playerId) {
  const p = battle.players[playerId];
  if (!p) return { ok: false, error: "jogador fora da batalha" };
  if (battle.phase !== "PLAN") return { ok: false, error: "batalha não está em PLAN" };
  if (p.hp <= 0) return { ok: false, error: "caído não troca de arma" };
  if (p.classId !== "patrulheiro" || p.classChosen === false)
    return { ok: false, error: "a troca em batalha é exclusiva do Patrulheiro" };
  if (p.swapped) return { ok: false, error: "já trocou de arma nesta rodada" };
  if (p.choice && p.choice.confirmed)
    return { ok: false, error: "escolha já confirmada; troque antes de confirmar" };
  const wanted = p.weaponType === "arco" ? ["adaga"]
    : p.weaponType === "adaga" ? ["arco"] : ["arco", "adaga"];
  let cand = null;
  for (const type of wanted) {
    for (const w of p.weapons || []) {
      if (w.weaponType !== type || w.id === p.activeWeaponId) continue;
      if (!cand || (w.atk || 0) > (cand.atk || 0)) cand = w;
    }
    if (cand) break;
  }
  if (!cand) return { ok: false, error: "sem arma reserva para trocar" };
  const old = (p.weapons || []).find((w) => w.id === p.activeWeaponId) || null;
  const eq = p.heroSource.equipmentStats;
  for (const k of ["atk", "def", "hp", "mp"])
    eq[k] = (eq[k] || 0) + (cand[k] || 0) - (old ? old[k] || 0 : 0);
  p.activeWeaponId = cand.id;
  p.weaponType = cand.weaponType;
  p.weaponCatalogId = cand.catalogId || null;
  p.swapped = true;
  const st = coopHeroStats(p.heroSource);
  p.maxHp = st.maxHp; p.maxMp = st.maxMp; p.atk = st.atk; p.def = st.def;
  p.magicAtk = st.magicAtk;
  p.hp = Math.min(p.hp, p.maxHp); p.mp = Math.min(p.mp, p.maxMp);
  battle.log.push(p.name + " troca para " + (cand.name || cand.weaponType) + ".");
  return { ok: true, weaponType: p.weaponType, weaponId: cand.id };
}

function foeDefOf(f) {
  return Math.max(0, f.def - (hasStatusOf(f, "quebrar") ? 2 : 0));
}
function heroDamageOf(p, raw, def) {
  let d = damage(raw, def);
  if (p.equippedPieces >= 2) d = Math.max(1, Math.round(d * 1.05));
  else if (p.mareSet || p.minaSet) d = Math.max(1, Math.round(d * 1.03)); // r176 leva100-2: Maré/Mina valem no coop
  return d;
}

/**
 * RESOLVE determinístico da rodada travada. Ordem: proteção/defesa,
 * distância, suporte/resgate, ataques por prioridade de classe
 * (desempate alterna por rodada — nunca sempre o anfitrião), uma
 * única fase inimiga, ticks de status, vitória/derrota/próxima.
 */
export function resolveCoopRound(battle, rng, now) {
  // Aperto: fecha o intervalo de PLAN desta rodada no relógio do
  // servidor (now injetado); sem now (fixture), não acumula.
  if (battle.aperto && typeof now === "number" &&
      typeof battle.aperto.planStartedAt === "number")
    battle.aperto.elapsedMs += Math.max(0, now - battle.aperto.planStartedAt);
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
      battle.phase = "fled"; battle.outcome = "fled";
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
    if (p.hp > 0 && p.choice.action === "skill" && p.choice.skill === "passo_recuado") {
      p.mp -= arvoreCustoAtiva(SKILL_COSTS.passo_recuado, p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
      (p.recargas || (p.recargas = {})).passo_recuado = ATIVAS_CLASSE.passo_recuado.recarga + 1;
      const foeP = battle.foes.find((f) => f.id === p.choice.targetId && f.hp > 0);
      if (foeP && (p.distances[foeP.id] ?? 0) < 2) {
        p.distances[foeP.id] = (p.distances[foeP.id] ?? 0) + 1;
        log(p.name + " usa Passo Recuado (folhas levantadas): distância " + p.distances[foeP.id] + " de " + foeP.name + ".");
        events.push({ type: "distance", actorId: p.id, data: { target: foeP.id, distance: p.distances[foeP.id] } });
      } else {
        p.muralha = { reducao: Math.max(p.muralha?.reducao || 0, 0.3), fonte: "passo", de: p.id };
        log(p.name + " está encurralado: Passo Recuado vira guarda breve (-30%).");
      }
      if ((p.passivasClasse || []).includes("respiracao")) p.respiracao = true;
    }
    if (p.choice.action !== "recuar" || p.hp <= 0) continue;
    const foe = battle.foes.find((f) => f.id === p.choice.targetId && f.hp > 0);
    if (foe && (p.distances[foe.id] ?? 0) === 0) {
      p.distances[foe.id] = 1;
      (foe.recuouBy = foe.recuouBy || []).push(p.id); // r61 kite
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
    if (factor === 0) { log(foe.name + " é imune a " + opts.element + "! (" + opts.element + ": imune!)"); return 0; }
    const elementNote = !opts.element ? ""
      : factor === 2 ? " (" + opts.element + ": fraqueza ×2)"
      : factor === 0.5 ? " (" + opts.element + ": resistido ×0,5)"
      : factor === 0.85 ? " (" + opts.element + ": resistido ×0,85)"
      : " (" + opts.element + ": sem efeito elemental)";
    let def = foeDefOf(foe);
    if (opts.halfDef) def = Math.floor(def / 2);
    const couraca = foe.boss && foe.chapter === 2 && opts.ability ? 0.6 : 1;
    let dmg = heroDamageOf(p, raw * factor * couraca, def);
    if (foe.vulneravel && dmg > 0 && opts.skill !== "quebra_guarda") {
      dmg = Math.max(1, Math.round(dmg * 1.3)); foe.vulneravel = false;
    }
    if (foe.marca && dmg > 0 && opts.skill !== "marca_caca") {
      const olho = (p.passivasClasse || []).includes("olho_vivo") ? 0.10 : 0;
      dmg = Math.max(1, Math.round(dmg * (1.25 + olho))); foe.marca = null;
      log("Marca da Caça consumida" + (olho ? " com Olho Vivo (crítico)" : " (+25%)") + ".");
    }
    let guarded = false;
    if (foe.selo && dmg > 0 && opts.skill !== "selo_aurora") {
      foe.selo = null;
      const usoP = p.arvoreUso || (p.arvoreUso = {});
      if ((p.muralha?.reducao || 0) >= 0.25 &&
          (p.passivasClasse || []).includes("misericordia") && !usoP.misericordia) {
        usoP.misericordia = true;
        p.mp = Math.min(p.maxMp, p.mp + 2);
        log("Selo da Aurora: barreira excedente de " + p.name + " vira +2 MP (Misericórdia).");
      } else {
        if ((p.muralha?.reducao || 0) < 0.25)
          p.muralha = { reducao: 0.25, fonte: "selo", de: p.id };
        log("Selo da Aurora: " + p.name + " ganha barreira -25%.");
      }
    }
    if (p.bardo?.hino && dmg > 0) { dmg = Math.round(dmg * 1.5); p.bardo.hino = false; opts.crit = true; log("Hino de Batalha: crítico de " + p.name + "!"); }
    if (p.bardo?.refrao && dmg > 0) { dmg = Math.round(dmg * 1.5); p.bardo.refrao = false; log("Eco do Refrão: golpe de " + p.name + " +50%."); }
    if (p.abordagem && dmg > 0) {
      const emb = (p.passivasClasse || []).includes("emboscada");
      dmg = Math.max(1, Math.round(dmg * (emb ? 1.35 : 1.15)));
      p.abordagem = false;
      log(emb ? "Emboscada de " + p.name + "!" : "Abordagem da fumaça de " + p.name + ".");
    }
    if (especieDe(foe.key) && dmg > 0)
      dmg = especieDanoRecebido(foe.key, dmg,
        especieIntent(foe.key, foe.patternStep || 0).estado, foe);
    else if (foe.guardTurns > 0 && dmg > 0) {
      dmg = Math.max(1, Math.floor(dmg / 2)); foe.guardTurns--; guarded = true; (p.arvoreUso || (p.arvoreUso = {})).guardaQuebrada = true;
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    if (foe.hp > 0 && especieReflete(foe.key,
        especieIntent(foe.key, foe.patternStep || 0).estado, "attack")) {
      const ref = Math.max(1, Math.floor(dmg / 2));
      p.hp = Math.max(0, p.hp - ref);
      log("Asas de âmbar refletem " + ref + " de dano em " + p.name + " (sem ciclo).");
      events.push({ type: "reflect", actorId: foe.id, data: { target: p.id, dmg: ref } });
    }
    hitsByFoe[foe.id] = hitsByFoe[foe.id] || new Set();
    if (dmg > 0) hitsByFoe[foe.id].add(p.id);
    log((opts.label || p.name + " ataca") + ": " + dmg + " de dano em " + foe.name +
      (opts.crit ? " (Crítico!)" : "") + (guarded ? " (guarda inimiga)" : "") + elementNote + ".");
    events.push({ type: "damage", actorId: p.id,
      data: { target: foe.id, dmg, crit: !!opts.crit, guarded, skill: opts.skill || null } });
    let appliedStatus = null;
    if (foe.hp > 0 && dmg > 0 && opts.statusId &&
        applyStatusEffectOf(foe, opts.statusId, { isBoss: foe.boss })) {
      appliedStatus = opts.statusId;
      if (opts.statusId === "veneno") { foe.venenoAutor = p.id; foe.venenoProlongado = false; }
      if (opts.statusId === "queimadura") foe.queimaduraAutor = p.id;
      log(STATUS_DEFS_OF[opts.statusId].label + " em " + foe.name + ".");
      events.push({ type: "status.applied", data: { target: foe.id, status: opts.statusId } });
    }
    // r131 (L40-1): cadeado de carga abre no coop como no solo —
    // mesma função do Core; golpe de qualquer um dos dois conta.
    const charge = foe.intent?.charge;
    if (foe.hp > 0 && dmg > 0 && charge && charge.remaining > 0) {
      const carga = { ataque: { locks: charge.locks }, total: charge.locks.length,
        restante: charge.remaining,
        abertos: Object.fromEntries((charge.opened || []).map((i) => [i, true])) };
      const opened = openChargeLocksOf(carga,
        { dmg, element: opts.element || null, appliedStatus });
      if (opened.length) {
        charge.opened = Object.keys(carga.abertos).map(Number);
        charge.remaining = carga.restante;
        const names = opened.map((i) => { const lock = charge.locks[i];
          return lock.type === "dano" ? lock.value + "+ de dano"
            : lock.type === "elemento" ? lock.value
            : STATUS_DEFS_OF[lock.value].label; });
        if (charge.remaining === 0) {
          log("Cadeados abertos (" + names.join(" · ") + "): " + charge.name +
            " de " + foe.name + " foi interrompido!");
          events.push({ type: "intent.interrupted", data: { target: foe.id } });
        } else log("Cadeado aberto (" + names.join(" · ") + "): " + charge.name +
          " enfraquece — restam " + charge.remaining + "/" + charge.locks.length + ".");
      }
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
      if (!t || t.hp <= 0) { log(label + ": alvo caído não é curado (use Resgate)."); return; }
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
        p.consumablesUsed = (p.consumablesUsed || 0) + 1;
        p.rescuesUsed++;
        ally.hp = Math.max(1, Math.round(ally.maxHp * COOP_PARAMS.rescueHpFactor[item]));
        ally.down = false; syncGain += 1;
        log(p.name + " resgata " + ally.name + " (" + ally.hp + " HP)!");
        events.push({ type: "rescue", actorId: p.id, data: { target: ally.id, hp: ally.hp } });
      }
    } else if (c.action === "potion") { p.consumablesUsed = (p.consumablesUsed || 0) + 1; p.potions--; healAlly(p, arvoreCuraPocao(consumableEffectOf("pocao", p.maxHp, p.maxMp).hp, p.especs || [], p.arvoreUso || (p.arvoreUso = {})), p.name + " bebe uma poção"); }
    else if (c.action === "potion_maior") { p.consumablesUsed = (p.consumablesUsed || 0) + 1; p.potionsMaior = (p.potionsMaior || 0) - 1; healAlly(p, consumableEffectOf("pocao_maior", p.maxHp, p.maxMp).hp, p.name + " bebe uma Poção Maior"); }
    else if (c.action === "essence") { p.consumablesUsed = (p.consumablesUsed || 0) + 1; p.essences--; p.mp = Math.min(p.maxMp, p.mp + consumableEffectOf("essencia", p.maxHp, p.maxMp).mp); log(p.name + " restaura MP com a essência."); }
    else if (c.action === "elixir") { p.consumablesUsed = (p.consumablesUsed || 0) + 1; p.elixirs--; p.hp = p.maxHp; p.mp = p.maxMp; log(p.name + " usa um Elixir!"); }
    else if (c.action === "bag") {
      const eff = consumableEffectOf(c.item, p.maxHp, p.maxMp);
      if (eff && (p.bag[c.item] || 0) > 0) {
        p.consumablesUsed = (p.consumablesUsed || 0) + 1;
        p.bag[c.item]--; if (!p.bag[c.item]) delete p.bag[c.item];
        if (eff.hp) healAlly(p, eff.hp, p.name + " usa um consumível da bolsa");
        if (eff.mp) { p.mp = Math.min(p.maxMp, p.mp + eff.mp);
          log(p.name + " recupera MP com o consumível da bolsa."); }
      }
    }
    else if (c.action === "skill" && ["healspell", "heal"].includes(c.skill)) {
      const t = c.allyId ? battle.players[c.allyId] : p;
      if (t && t.hp > 0) {
        p.mp -= arvoreCustoAtiva(SKILL_COSTS[c.skill], p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
        healAlly(t, 18, p.name + " conjura Luz Restauradora");
      } else log(p.name + ": alvo caído não é curado (use Resgate); sem gasto.");
    } else if (c.action === "sig" && p.classId === "clerigo") {
      const t = c.allyId ? battle.players[c.allyId] : p;
      if (t && t.hp > 0) { p.mp -= 5; healAlly(t, 18, p.name + " canta a Canção Restauradora"); (p.bardo || (p.bardo = {})).ultima = "cura"; }
      else log(p.name + ": alvo caído não é curado (use Resgate); sem gasto.");
    } else if (c.action === "skill" && c.skill === "elo_luz") {
      const t = c.allyId ? battle.players[c.allyId] : p;
      if (!t || t.hp <= 0) {
        log(p.name + ": Elo de Luz em alvo caído não tem efeito nem gasto (use Resgate).");
      } else {
        p.mp -= arvoreCustoAtiva(SKILL_COSTS.elo_luz, p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
        (p.recargas || (p.recargas = {})).elo_luz = ATIVAS_CLASSE.elo_luz.recarga + 1;
        const removido = ELO_PRIORIDADE.find(id => (t.heroStatus.efeitos[id] || 0) > 0);
        if (removido) removeStatusEffectOf(t.heroStatus, removido);
        else if (t.poison) t.poison = null;
        let reducaoElo = 0.35;
        if (removido && (p.passivasClasse || []).includes("purificacao")) reducaoElo += 0.15;
        if (t.hp <= t.maxHp * 0.35 && (p.passivasClasse || []).includes("amparo")) reducaoElo += 0.15;
        t.muralha = { reducao: Math.max(t.muralha?.reducao || 0, Math.min(0.65, reducaoElo)),
          fonte: "elo", de: p.id };
        log(p.name + " tece o Elo de Luz sobre " + t.name + " (fio dourado, -" +
          Math.round(reducaoElo * 100) + "%)" +
          (removido ? " e limpa " + STATUS_DEFS_OF[removido].label : "") + ".");
        events.push({ type: "elo_luz", actorId: p.id, data: { target: t.id, removido: removido || null } });
      }
    } else if (c.action === "skill" && ["verso_calmante", "refrao_protetor", "hino_batalha"].includes(c.skill)) {
      const t = c.allyId ? battle.players[c.allyId] : p;
      if (!t || t.hp <= 0) log(p.name + ": alvo caído não recebe a canção (use Resgate); sem gasto.");
      else {
        p.mp -= arvoreCustoAtiva(SKILL_COSTS[c.skill], p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
        (p.recargas || (p.recargas = {}))[c.skill] = ATIVAS_CLASSE[c.skill].recarga + 1;
        const bd = t.bardo || (t.bardo = {});
        if (c.skill === "verso_calmante") { bd.verso = 3; log(p.name + " canta o Verso Calmante para " + t.name + " (6 HP/turno, 3 turnos)."); }
        else if (c.skill === "refrao_protetor") { t.muralha = { reducao: Math.max(t.muralha?.reducao || 0, 0.4), fonte: "refrao", de: p.id }; bd.refrao = true; log(p.name + " ergue o Refrão Protetor sobre " + t.name + " (barreira -40%, eco +50%)."); }
        else { bd.hino = true; if ((p.passivasClasse || []).includes("plateia")) t.mp = Math.min(t.maxMp, t.mp + 2); log(p.name + " inspira " + t.name + " com o Hino de Batalha (crítico garantido)."); }
        (p.bardo || (p.bardo = {})).ultima = c.skill;
        events.push({ type: c.skill, actorId: p.id, data: { target: t.id } });
      }
    } else if (c.action === "skill" && c.skill === "muralha") {
      p.mp -= arvoreCustoAtiva(SKILL_COSTS.muralha, p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
      (p.recargas || (p.recargas = {})).muralha = ATIVAS_CLASSE.muralha.recarga + 1;
      const alvoM = c.allyId ? battle.players[c.allyId] : p;
      if (alvoM && alvoM.hp > 0) {
        alvoM.muralha = { reducao: 0.5, fonte: "muralha", de: p.id };
        log(p.name + " ergue a Muralha sobre " + alvoM.name + " (escudo de bronze).");
        events.push({ type: "muralha", actorId: p.id, data: { target: alvoM.id } });
      }
    } else if (c.action === "skill" && c.skill === "cortina_fumaca") {
      p.mp -= arvoreCustoAtiva(SKILL_COSTS.cortina_fumaca, p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
      (p.recargas || (p.recargas = {})).cortina_fumaca = ATIVAS_CLASSE.cortina_fumaca.recarga + 1;
      p.muralha = { reducao: Math.max(p.muralha?.reducao || 0, 0.4), fonte: "fumaca", de: p.id };
      p.abordagem = true;
      log(p.name + " ergue a Cortina de Fumaça (nuvem curta; intenção inimiga visível).");
      events.push({ type: "cortina_fumaca", actorId: p.id, data: { target: p.id } });
    } else if (c.action === "skill" && c.skill === "stance") {
      if (!p.stance) p.mp -= SKILL_COSTS.stance; p.stance = 4; // r175 reuso 0 MP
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
    !(p.choice.action === "skill" && ["healspell", "heal", "stance", "muralha", "passo_recuado", "cortina_fumaca", "elo_luz", "verso_calmante", "refrao_protetor", "hino_batalha"].includes(p.choice.skill)) &&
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
      p.mp -= Math.max(0, wr.mpCost -
        (p.concentracao && p.weaponType === "cajado" ? (p.concentracao = false, 1) : 0));
      const roll = p.weaponType === "espada" ? rng.int("combat", 0, 3) : 0;
      let raw = (p.weaponType === "cajado" ? p.magicAtk : p.atk) + roll + arvoreBonusBasico(p.especs || [], p.arvoreUso || (p.arvoreUso = {})) + (p.arvoreUso?.brecha ? (p.arvoreUso.brecha = false, 4) : 0);
      if (hasStatusOf(p.heroStatus, "lentidao"))
        raw = Math.max(1, raw - ((p.passivasClasse || []).includes("pe_leve") ? 1 : 2));
      if (p.weaponType === "arco" && foe.counter?.id === "voador") raw *= foe.counter.rawMult || 1.5;
      if (foe.counter?.id === "blindado" && p.weaponType !== "cajado") raw *= 0.75;
      if (hasStatusOf(p.heroStatus, "enfraquecer")) raw *= 0.75;
      const meta = p.weaponCatalogId ? WEAPON_ELEMENT_STATUS_OF[p.weaponCatalogId] : null;
      const dealt = hitFoe(p, foe, raw, { phys: p.weaponType !== "cajado",
        crit: p.weaponType === "espada" && roll === 3,
        element: meta?.element, statusId: meta?.status });
      if (dealt > 0 && battle.chapter === 2 && p.mp < p.maxMp) p.mp++;
    } else if (c.action === "skill") {
      p.mp -= arvoreCustoAtiva(SKILL_COSTS[c.skill], p.especs || [], p.arvoreUso || (p.arvoreUso = {}));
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
      } else if (c.skill === "quebra_guarda") {
        (p.recargas || (p.recargas = {})).quebra_guarda = ATIVAS_CLASSE.quebra_guarda.recarga + 1;
        hitFoe(p, foe, p.atk * 0.8 * weak,
          { phys: true, ability: true, label: p.name + " usa Quebra-Guarda (fissura no escudo)", skill: c.skill });
        if (foe.hp > 0) foe.vulneravel = true;
        if ((p.passivasClasse || []).includes("brecha")) (p.arvoreUso || (p.arvoreUso = {})).brecha = true;
      } else if (c.skill === "marca_caca") {
        (p.recargas || (p.recargas = {})).marca_caca = ATIVAS_CLASSE.marca_caca.recarga + 1;
        foe.marca = { de: p.id, turnos: (p.passivasClasse || []).includes("perseguicao") ? 3 : 2, fresca: true };
        log(p.name + " marca " + foe.name + " (retículo de pena): próximo acerto da equipe +25%.");
        events.push({ type: "marca_caca", actorId: p.id, data: { target: foe.id } });
      } else if (c.skill === "lamina_retorno") {
        (p.recargas || (p.recargas = {})).lamina_retorno = ATIVAS_CLASSE.lamina_retorno.recarga + 1;
        const envenenado = (foe.efeitos?.veneno || 0) > 0;
        let rawL = p.atk * 0.9 * weak;
        if (envenenado) rawL *= 1.3;
        if ((p.passivasClasse || []).includes("precisao") && foe.hp < foe.maxHp / 2) rawL *= 1.15;
        hitFoe(p, foe, rawL, { phys: true, ability: true,
          label: p.name + " usa Lâmina de Retorno (rastro curvo" +
            (envenenado ? ", veneno consultado sem pulso extra" : "") + ")", skill: c.skill });
        if (envenenado && foe.hp > 0 && foe.venenoAutor === p.id && !foe.venenoProlongado &&
            (p.passivasClasse || []).includes("toxina_lenta")) {
          foe.efeitos.veneno++; foe.venenoProlongado = true;
          log("Toxina Lenta: veneno de " + p.name + " dura 1 turno a mais.");
        }
      } else if (c.skill === "laco_gelo") {
        (p.recargas || (p.recargas = {})).laco_gelo = ATIVAS_CLASSE.laco_gelo.recarga + 1;
        const imune = !!foe.imuneControle || (!!foe.boss && !!(foe.statusUsados || {}).lentidao);
        hitFoe(p, foe, p.magicAtk * (imune ? 1.1 : 0.7) * weak,
          { halfDef: true, ability: true, element: "gelo",
            label: p.name + " usa Laço de Gelo (cristais nos pés" +
              (imune ? ", imune ao controle" : "") + ")", skill: c.skill });
        if (!imune && foe.hp > 0) {
          if ((foe.efeitos?.lentidao || 0) > 0) foe.efeitos.lentidao = Math.max(foe.efeitos.lentidao, 1);
          else if (applyStatusEffectOf(foe, "lentidao", { isBoss: foe.boss }))
            foe.efeitos.lentidao = 1;
          log("Lentidão em " + foe.name + " por 1 turno.");
        }
        if ((p.passivasClasse || []).includes("cristal"))
          p.muralha = { reducao: Math.max(p.muralha?.reducao || 0, 0.3), fonte: "cristal", de: p.id };
        if ((p.passivasClasse || []).includes("concentracao")) p.concentracao = true;
      } else if (c.skill === "descarga_arcana") {
        (p.recargas || (p.recargas = {})).descarga_arcana = ATIVAS_CLASSE.descarga_arcana.recarga + 1;
        const turnosQ = foe.efeitos?.queimadura || 0;
        const propria = turnosQ > 0 && foe.queimaduraAutor === p.id;
        const tickQ = foe.statusTickOverride?.queimadura ?? 4;
        const antecipado = propria ? Math.ceil(turnosQ * tickQ / 2) : 0;
        const ress = !turnosQ && (p.passivasClasse || []).includes("ressonancia");
        hitFoe(p, foe, p.magicAtk * (ress ? 1.0 : 0.6) * weak + antecipado,
          { halfDef: true, ability: true,
            label: p.name + " usa Descarga Arcana (anel violeta" +
              (propria ? ", queimadura própria antecipada +" + antecipado : "") + ")",
            skill: c.skill });
        if (propria && foe.hp > 0) {
          foe.efeitos.queimadura = 1;
          foe.statusTickOverride = { ...(foe.statusTickOverride || {}),
            queimadura: turnosQ * tickQ - antecipado };
        }
        if (propria && (p.passivasClasse || []).includes("catalisador")) {
          p.mp = Math.min(p.maxMp, p.mp + 2);
          log("Catalisador: " + p.name + " recupera 2 MP.");
        }
      } else if (c.skill === "selo_aurora") {
        (p.recargas || (p.recargas = {})).selo_aurora = ATIVAS_CLASSE.selo_aurora.recarga + 1;
        const integro = foe.hp >= foe.maxHp;
        hitFoe(p, foe, p.magicAtk * 0.8 *
          (integro && (p.passivasClasse || []).includes("alvorada") ? 1.25 : 1) * weak,
          { halfDef: true, ability: true, element: "luz",
            label: p.name + " usa Selo da Aurora (selo no chão)", skill: c.skill });
        if (foe.hp > 0) foe.selo = { de: p.id, turnos: 2, fresca: true };
      } else if (["nota_desafinada", "vaia_plateia", "piada_mortal", "balada_heroi", "encore"].includes(c.skill)) {
        (p.recargas || (p.recargas = {}))[c.skill] = ATIVAS_CLASSE[c.skill].recarga + 1;
        const virt = (p.passivasClasse || []).includes("virtuose") ? 1.25 : 1;
        const ally = partnerOf(battle, p.id);
        if (c.skill === "nota_desafinada")
          hitFoe(p, foe, p.magicAtk * 0.8 * weak, { halfDef: true, ability: true, statusId: "enfraquecer",
            label: p.name + " toca a Nota Desafinada", skill: c.skill });
        else if (c.skill === "vaia_plateia")
          for (const f of aliveFoes(battle).filter(x => (p.distances[x.id] ?? 0) === 0))
            hitFoe(p, f, p.magicAtk * 0.6 * weak, { halfDef: true, ability: true,
              statusId: rng.chance("combat", 0.3) ? "atordoamento" : null,
              label: p.name + " comanda a Vaia da Plateia", skill: c.skill });
        else if (c.skill === "piada_mortal")
          hitFoe(p, foe, p.atk * 2.2 * weak, { phys: true, ability: true, crit: true,
            label: p.name + " conta a Piada Mortal", skill: c.skill });
        else if (c.skill === "balada_heroi") {
          const heroi = ally && ally.hp > 0 ? ally : p;
          hitFoe(heroi, foe, heroi.atk * 0.6 * virt, { phys: true, ability: true,
            label: "Balada do Herói: golpe extra de " + heroi.name, skill: c.skill });
        } else {
          const ult = ally?.bardo?.ultima || p.bardo?.ultima;
          if (ult === "cura" || ult === "elo_luz" || ult === "verso_calmante") {
            const t = ally && ally.hp > 0 ? ally : p;
            const healed = Math.min(18, t.maxHp - t.hp); t.hp += healed;
            log("Encore! A canção se repete: " + t.name + " recupera " + healed + " HP.");
            events.push({ type: "heal", actorId: p.id, data: { target: t.id, healed } });
          } else if (ult)
            hitFoe(p, foe, p.magicAtk * 0.8 * virt * weak, { halfDef: true, ability: true,
              label: p.name + " pede Encore! (bis)", skill: c.skill });
          else { p.muralha = { reducao: Math.max(p.muralha?.reducao || 0, 0.35), fonte: "encore", de: p.id };
            log("Encore! Sem habilidade anterior, a plateia vira barreira (-35%) para " + p.name + "."); }
        }
        if (c.skill !== "encore") (p.bardo || (p.bardo = {})).ultima = c.skill;
      } else if (c.skill === "storm") {
        const roll = rng.int("combat", 0, 5);
        hitFoe(p, foe, (p.magicAtk + 13 + roll) * weak,
          { crit: roll === 5, halfDef: true, ability: true, label: p.name + " conjura Tempestade Arcana", skill: c.skill });
      } else if (c.skill === "mag" || c.skill === "fireball") {
        const roll = rng.int("combat", 0, 3);
        const fireBonus = p.equippedPieces >= 8 ? 4 : 0;
        hitFoe(p, foe, (p.magicAtk + 6 + ((p.talents || {}).arcano || 0) + fireBonus + roll) * weak,
          { crit: roll === 3, halfDef: true, ability: true, element: "fogo",
            statusId: "queimadura", label: p.name + " conjura Bola de Fogo", skill: c.skill });
      }
    } else if (c.action === "sig") {
      const sigId = SIG_BY_CLASS[p.classId];
      const sig = SKILLS.find((s) => s.id === sigId);
      p.mp -= Math.max(1, arvoreCustoAtiva(sig.mp, p.especs || [], p.arvoreUso || (p.arvoreUso = {})) -
        (p.respiracao && sigId === "tiro_potente" ? (p.respiracao = false, 1) : 0));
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
      if (f.counter?.id === "anti_assinatura") raw *= 0.6; // r174
        const meta = p.weaponCatalogId ? WEAPON_ELEMENT_STATUS_OF[p.weaponCatalogId] : null;
        hitFoe(p, f, raw, { phys: true, ability: sigId !== "tiro_potente",
          element: meta?.element, statusId,
          label: p.name + " usa " + sigId.replace(/_/g, " "), skill: sigId });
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
  if (scripted && battle.bossPhase === 1 && scripted.hp > 0 &&
      scripted.hp <= (scripted.bossThreshold ?? 68)) {
    transitioned = true;
    battle.bossPhase = 2; battle.bossStep = "erguer";
    const hadSummon = battle.foes.some((f) => f.summon && f.hp > 0);
    battle.foes = battle.foes.filter((f) => !f.summon);
    log(hadSummon ? "A bigorna rachou. O Golem se desfez nas cinzas."
      : "A bigorna rachou. O Forjador ergue o martelo.");
    events.push({ type: "boss.phase", data: { target: scripted.id, phase: 2 } });
  }
  for (const f of battle.foes) {
    if (!f.boss || f.hp <= 0) continue;
    // Golem de Sangue: 3 fases nos terços de HP; demais chefes, na metade.
    const fase = f.key === "golem_sangue"
      ? golemSanguePhaseOf(f.hp, f.maxHp)
      : (f.hp <= f.maxHp / 2 ? 2 : 1);
    if (fase > (f.phase || 1)) {
      f.phase = fase;
      log(f.name + " entra na fase " + fase + "!");
      events.push({ type: "boss.phase", data: { target: f.id, phase: fase } });
    }
  }

  // leva202: status aplicado nesta fase nao tica na mesma rodada
  const efeitosAntes = new Map(players.map((p) => [p.id,
    new Set(Object.keys(p.heroStatus?.efeitos || {}))]));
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
        let dmg = damage(bruto * (battle.ngDmgFactor || 1) *
          (hasStatusOf(f, "enfraquecer") ? 0.75 : 1), def);
        const wasDefending = receiver.defending;
        if (wasDefending) (battle._posturaFirme ||= new Set()).add(receiver.id);
        if (receiver.defending) { dmg = Math.max(1, Math.floor(dmg / 2)); receiver.defending = false;
          const mpR = arvoreMpReserva(receiver.especs || [], receiver.arvoreUso || (receiver.arvoreUso = {}));
          if (mpR) receiver.mp = Math.min(receiver.maxMp, receiver.mp + mpR); }
        if (!receiver.defending && !receiver.muralha && receiver.desvioPronto) {
          receiver.desvioPronto = false;
          dmg = Math.max(1, Math.floor(dmg * 0.8));
          log("Desvio de " + receiver.name + ": impacto atenuado (-20%).");
        }
        if (receiver.muralha) {
          dmg = Math.max(1, Math.floor(dmg * Math.min(1 - receiver.muralha.reducao,
            mitigated ? COOP_PARAMS.protectMitigation : 1)));
          const fonteB = receiver.muralha.fonte;
          if (fonteB === "fumaca" && (receiver.passivasClasse || []).includes("desvio"))
            receiver.desvioPronto = true;
          receiver.muralha = null;
          if (fonteB === "muralha" && (receiver.passivasClasse || []).includes("aco_vivo") &&
              !(receiver.arvoreUso || (receiver.arvoreUso = {})).acoVivo) {
            receiver.arvoreUso.acoVivo = true;
            receiver.mp = Math.min(receiver.maxMp, receiver.mp + 2);
            log("Aço Vivo: " + receiver.name + " recupera 2 MP ao bloquear.");
          }
        } else if (mitigated) dmg = Math.max(1, Math.floor(dmg * COOP_PARAMS.protectMitigation));
        dmg = arvoreDanoRecebido(dmg, receiver.especs || [], receiver.arvoreUso || (receiver.arvoreUso = {}), receiver);
        receiver.hp = Math.max(0, receiver.hp - dmg);
        log(label + ": " + receiver.name + " perde " + dmg + " de HP.");
        events.push({ type: "damage", actorId: f.id, data: { target: receiver.id, dmg, protected: mitigated } });
        if (dmg > 0 && receiver.hp > 0 && f.hp > 0 &&
            (receiver.passivasClasse || []).includes("replica") &&
            !(receiver.arvoreUso || (receiver.arvoreUso = {})).replicaTurno) {
          receiver.arvoreUso.replicaTurno = true;
          const rd = damage(receiver.atk * 0.5, f.def);
          f.hp = Math.max(0, f.hp - rd);
          log("Réplica de " + receiver.name + ": " + f.name + " perde " + rd + " de HP.");
          events.push({ type: "replica", actorId: receiver.id, data: { target: f.id, dmg: rd } });
          if (f.hp === 0) events.push({ type: "foe.defeated", data: { target: f.id } });
        }
        if (wasDefending && (it.type === "heavy" || it.type === "carga" || it.type === "martelo") && receiver.hp > 0 && f.hp > 0) {
          const cd = damage(receiver.atk + rng.int("combat", 0, 3), f.def);
          f.hp = Math.max(0, f.hp - cd);
          log("Contra-ataque da guarda de " + receiver.name + ": " + f.name + " perde " + cd + " de HP.");
          events.push({ type: "counter", actorId: receiver.id, data: { target: f.id, dmg: cd } });
          if (f.hp === 0) events.push({ type: "foe.defeated", data: { target: f.id } });
        }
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
          // Invocação sem escala coop de HP (como o solo), mas com o
          // fator de HP do NG+ do ciclo.
          summon.hp = summon.maxHp = Math.round(
            COOP_ENEMIES.golem_de_cinza.hp * (1 + 0.4 * (battle.ngPlusTier || 0)));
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
                 it.type !== "defend") { // leva195 Recuar evita carga corpo a corpo (paridade solo)
        log("Ataque de " + f.name + " fora de alcance de " + target.name + ".");
      } else if (it.type === "carga") {
        const charge = it.charge;
        if (charge && charge.remaining === 0) log(charge.name + " de " + f.name + " foi interrompido!");
        else {
          const factor = charge ? 1.5 * charge.remaining / charge.locks.length : 1;
          const dealt = dealTo(target, it.bruto * factor,
            f.name + " usa " + (charge ? charge.name : "ataque grande"));
          if (dealt > 0 && target.hp > 0 && charge?.statusOnHit &&
              !battle._posturaFirme?.has(target.id) && // leva197 postura firme

              applyStatusEffectOf(target.heroStatus, charge.statusOnHit, { isHero: true }))
            log(STATUS_DEFS_OF[charge.statusOnHit].label + " em " + target.name + ".");
        }
      } else {
        const dealt = dealTo(target, it.bruto,
          f.name + (it.type === "heavy" ? " usa golpe pesado" : " ataca"));
        if (f.key === "raia_de_vendaval" &&
            especieIntent(f.key, f.patternStep || 0).estado === "rajada") {
          target.distances[f.id] = rajadaDistancia(target.distances[f.id] ?? 0);
          log("A rajada empurra " + target.name + " uma faixa (distância " +
            target.distances[f.id] + "), sem sair do modelo de distância.");
        }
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
      // r61: quem foi recuado acompanha na mesma rodada (paridade
      // solo; no coop nem a_distancia acompanhava). Carga já
      // resolveu fora de alcance antes. Salvo lentidão/controle.
      for (const pid of f.recuouBy || []) {
        const p = players.find((x) => x.id === pid);
        if (p && p.hp > 0 && f.hp > 0 && (p.distances[f.id] ?? 0) === 1 &&
            !hasStatusOf(f, "lentidao") && !controlledByStatusOf(f)) {
          p.distances[f.id] = 0;
          log(f.name + " acompanha o recuo de " + p.name + " e volta a ficar engajado.");
          events.push({ type: "distance", actorId: f.id, data: { target: p.id, distance: 0 } });
        }
      }
      f.recuouBy = [];
      f.patternStep = (f.patternStep || 0) + 1;
    }
  }

  // 6) Ticks de status (heróis e inimigos), expiração
  for (const p of players) {
    if (p.hp <= 0) continue;
    const frescos = {};
    for (const id of Object.keys(p.heroStatus?.efeitos || {}))
      if (!efeitosAntes.get(p.id)?.has(id)) { frescos[id] = p.heroStatus.efeitos[id]; delete p.heroStatus.efeitos[id]; }
    endPhaseStatusOf(p.heroStatus, 1, (dmg, statusId) => {
      p.hp = Math.max(0, p.hp - dmg);
      log(STATUS_DEFS_OF[statusId].label + ": " + p.name + " perde " + dmg + " de HP.");
      events.push({ type: "status.tick", data: { target: p.id, status: statusId, dmg } });
      if (p.hp === 0) { p.down = true; log(p.name + " caiu!"); }
      return p.hp > 0;
    });
    Object.assign(p.heroStatus.efeitos, frescos);
    for (const id of Object.keys(frescos))
      if (!p.heroStatus.efeitosOrdem.includes(id)) p.heroStatus.efeitosOrdem.push(id);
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
  for (const f of battle.foes) for (const k of ["marca", "selo"])
    if (f[k]) { if (f[k].fresca) f[k].fresca = false;
      else if (--f[k].turnos <= 0) f[k] = null; }
  battle.round++;
  battle.phase = "PLAN";
  if (battle.aperto) battle.aperto.planStartedAt = typeof now === "number" ? now : null;
  for (const p of players) { p.choice = null; p.defending = false; p.swapped = false;
    p.muralha = null; if (p.arvoreUso) p.arvoreUso.replicaTurno = false;
    for (const k of Object.keys(p.recargas || {})) if (p.recargas[k] > 0) p.recargas[k]--;
    if (p.bardo?.verso > 0 && p.hp > 0) { p.bardo.verso--;
      const hv = Math.min(6, p.maxHp - p.hp); p.hp += hv;
      if (hv > 0) { log("Verso Calmante: " + p.name + " recupera " + hv + " HP.");
        events.push({ type: "heal", data: { target: p.id, healed: hv } }); } } }
  decideCoopIntents(battle, rng);
  events.push({ type: "round.plan", data: { round: battle.round, synchrony: battle.synchrony } });
  return { ok: true, events };
}

function finishRound(battle, events, syncGain, phase) {
  battle.synchrony = Math.min(COOP_PARAMS.synchronyMax, battle.synchrony + Math.min(2, syncGain));
  battle.phase = phase;
  battle.outcome = phase;
  // Elegíveis derrotados: todo não-invocado com HP 0 entra uma vez
  // (auxiliar vivo do Forjador roteirizado NÃO entra nem paga).
  for (const f of battle.foes)
    if (f.hp <= 0 && !f.summon && !battle.defeatedFoes.some((x) => x.id === f.id))
      battle.defeatedFoes.push(f);
  for (const p of Object.values(battle.players)) p.choice = null;
  events.push({ type: phase === "won" ? "battle.won" : "battle.lost" });
  return { ok: true, events };
}

/**
 * Liquidação única do encontro: recompensas individuais por pessoa
 * (mesma unidade do solo: drop por inimigo elegível), flags coletivas.
 * Idempotente via battle.settled. Muta os jogadores da campanha.
 */
export function settleCoopBattle(battle, campaignPlayers, world, rng, opts = {}) {
  if (battle.settled) return { ok: true, duplicate: true, perPlayer: {} };
  battle.settled = true;
  // Só elegíveis DERROTADOS pagam: invocações excluídas, auxiliar
  // vivo do Forjador roteirizado excluído, auxiliar derrotado paga.
  const paid = [...new Map(
    (battle.defeatedFoes || []).filter((f) => !f.summon && f.hp <= 0)
      .map((f) => [f.id, f])).values()];
  const perPlayer = {};
  const won = battle.phase === "won";
  for (const cp of campaignPlayers) {
    const bp = battle.players[cp.id];
    if (!bp) continue;
    // Sincroniza recursos mesmo em derrota/fuga.
    cp.hp = bp.hp; cp.mp = bp.mp;
    /* leva128: vitória com parceiro caído levanta com piso 25%. */
    if (won && cp.hp <= 0) cp.hp = Math.max(1, Math.round((cp.maxHp || bp.maxHp || 32) * 0.25));
    cp.potions = bp.potions; cp.potionsMaior = bp.potionsMaior || 0; cp.essences = bp.essences; cp.elixirs = bp.elixirs;
    cp.bag = { ...(bp.bag || {}) };
    if (!won) { perPlayer[cp.id] = { xp: 0, gold: 0, loot: [] }; continue; }
    let rewards, loot = [];
    if (battle.chapter === 2) {
      const apertoBonus = battle.aperto && battle.aperto.optIn &&
        battle.aperto.optIn[cp.id] &&
        battle.aperto.elapsedMs <= battle.aperto.limitMs ? 1.25 : 1;
      rewards = tier2RewardsOf(
        paid.map((f) => ({ xp: f.xp, gold: f.gold, elite: f.elite })),
        apertoBonus, cp.equippedPieces || 0, battle.ngPlusTier || 0);
      const pools = opts.pools || { ...COSTA_LOOT_OF, ...MINAS_LOOT_OF };
      for (const f of paid) {
        if (pools[f.key]) {
          const d = rollTier2LootOf(cp, f.key, f.boss, pools, f.elite, rng,
            SLOT_DEFS.map((s) => s.id));
          if (d) loot.push(opts.grantLoot ? opts.grantLoot(cp, d)
            : grantTier2LootOf(cp, d));
        } else {
          const l = LUA_DROP_CATALOG[f.key] ? rollLuaLoot(cp, f.key, rng) : rollLoot(cp, f.boss, rng);
          if (l) loot.push(l);
        }
      }
    } else {
      rewards = computeRewards(
        paid.map((f) => ({ xp: f.xp, gold: f.gold, isBoss: f.boss })),
        { level: cp.level || 1, equippedPieces: cp.equippedPieces || 0, ngPlusTier: battle.ngPlusTier || 0 });
      for (const f of paid) {
        const l = LUA_DROP_CATALOG[f.key] ? rollLuaLoot(cp, f.key, rng) : rollLoot(cp, f.boss, rng);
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
    perPlayer[cp.id] = { xp: rewards.xp, gold: rewards.gold, loot, levelEvents,
      apertoBonus: battle.chapter === 2 && battle.aperto?.optIn?.[cp.id] &&
        battle.aperto.elapsedMs <= battle.aperto.limitMs ? 1.25 : 1 };
  }
  // Progressão coletiva só de encontro real: fixture declarada
  // paga recompensa de teste, mas não marca campanha.
  if (won && world && !battle.fixture) {
    world.flags = world.flags || {};
    world.qprog = world.qprog || { slimes: 0, goblins: 0, shrooms: 0 };
    world.quests = world.quests || {};
    for (const cp of campaignPlayers) {
      cp.kills = cp.kills || 0; cp.killTypes = cp.killTypes || {};
      for (const f of paid) {
        cp.kills++; cp.killTypes[f.key] = (cp.killTypes[f.key] || 0) + 1;
      }
    }
    for (const f of paid) {
      if (f.key === "slime" && world.quests.slimes === "active") world.qprog.slimes++;
      if (f.key === "goblin" && world.quests.goblins === "active") world.qprog.goblins++;
    }
    for (const f of paid) {
      if (f.key === "king") world.flags.kingDead = true;
      if (f.key === "dragon") { world.flags.dragonDead = true; world.flags.bossDead = true; }
      if (f.key === "harpia_rainha" && !world.fragments?.includes("mare"))
        (world.fragments = world.fragments || []).push("mare");
      if (f.key === "forjador_cego" && !world.fragments?.includes("brasa"))
        (world.fragments = world.fragments || []).push("brasa");
    }
  }
  return { ok: true, perPlayer, paidCount: paid.length };
}
