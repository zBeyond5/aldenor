// @ts-check
/**
 * IA Tier 2, chefes roteirizados e loot regional (Missão 05
 * Fases 8–10), fiéis a decideIntent/decideBossIntent (17),
 * transições do Forjador (18) e rollTier2Loot/pools (04).
 * Extração + paridade; batalhas Cap II ainda NÃO delegam —
 * o legado consulta estas decisões e apresenta.
 */
import { challengeOfOf } from "./elements.js";
import { SLOT_DEFS, RARITY_MULT } from "./loot.js";
import { ngPlusRewardFactorOf } from "./ngplus.js";

export const COSTA_LOOT_OF = {
  harpia_da_costa:     { "1": ["pena_do_batedor", "arco_da_mare"] },
  brigao_do_naufragio: { "0": ["infusao_da_mare"], "1": ["insignia_do_saqueador", "espada_salina"] },
  arqueiro_renegado:   { "0": ["amuleto_da_costa"], "1": ["arco_da_mare", "anel_da_mare"] },
  caranguejo_blindado: { "0": ["sal_mineral"], "1": ["adaga_da_mare"] },
  afogado:             { "0": ["elixir_mp", "fibra_costeira"], "1": ["manto_da_mare"] },
  sentinela_do_farol:  { "0": ["tonico_salino"], "1": ["anel_da_mare", "manto_da_mare"] },
  enguia_de_vidro:     { "0": ["fibra_costeira"], "1": ["amuleto_da_costa"] },
  harpia_rainha:       { "0": ["colete_da_costa", "amuleto_da_costa"],
                         "1": ["espada_salina", "arco_da_mare", "adaga_da_mare", "manto_da_mare", "anel_da_mare"] },
};
export const MINAS_LOOT_OF = {
  golem_de_cinza:      { "0": ["minerio_das_minas", "luvas_da_mina"], "1": ["couraca_da_mina"] },
  salamandra_de_brasa: { "0": ["escama_ignea", "balsamo_da_mina"], "1": ["maca_da_mina"] },
  cultista_da_forja:   { "0": ["pocao_maior", "lasca_de_cristal"], "1": ["cajado_de_cristal"] },
  morcego_de_fumaca:   { "0": ["asa_de_fumaca"], "1": ["anel_da_mina"] },
  capataz_possuido:    { "0": ["luvas_da_mina"], "1": ["couraca_da_mina", "maca_da_mina"] },
  mineira_afogada:     { "0": ["sal_mineral", "fibra_costeira"], "1": ["luvas_da_mina"] },
  verme_de_brasa:      { "0": ["escama_ignea"], "1": ["couraca_da_mina", "anel_da_mina"] },
  forjador_cego:       { "0": ["luvas_da_mina"],
                         "1": ["couraca_da_mina", "maca_da_mina", "cajado_de_cristal", "anel_da_mina"] },
};

/**
 * Intenção Tier 2 (sem bossScript). Ordem do legado: carga nas
 * rodadas 1/5/9 (rotação por chargeIdx), avançar do corpo a
 * corpo tem precedência e consome a vaga, status em step%4===2,
 * guarda corpo a corpo em step%4===3, depois por comportamento.
 * @param {any} b {atk,behavior,distance,basicOnly,patternStep,chargeIdx,enemy}
 * @param {number} round turno do encontro
 * @param {any} rng {next(stream)}
 * @returns {any} decisão {type,bruto,status?,charge?,chargeIdx}
 */
export function decideTier2IntentOf(b, round, rng) {
  const step = b.patternStep || 0;
  const ficha = challengeOfOf(b.enemy);
  let charge = null, chargeIdx = b.chargeIdx || 0;
  if ((round - 1) % 4 === 0 && !b.basicOnly && ficha && ficha.charges.length) {
    const cIdx = ((chargeIdx % ficha.charges.length) + ficha.charges.length) % ficha.charges.length;
    charge = ficha.charges[cIdx];
    chargeIdx = cIdx + 1;
  }
  const roll = () => Math.floor(rng.next("combat") * 3);
  if (b.behavior === "corpo_a_corpo" && b.distance > 0)
    return { type: "avancar", bruto: null, chargeIdx };
  if (charge)
    return { type: "carga", bruto: b.atk + roll(), charge, affinity: ficha.affinity, chargeIdx };
  const status = b.enemy && b.enemy.status;
  if (!b.basicOnly && status && step % 4 === 2)
    return { type: "status", status, bruto: b.atk + (status === "atordoamento" ? 3 : -2) + roll(), chargeIdx };
  if (!b.basicOnly && b.behavior === "corpo_a_corpo" && step % 4 === 3)
    return { type: "defend", bruto: Math.max(1, b.atk - 3) + roll(), chargeIdx };
  return { type: "attack", bruto: b.atk + roll(), chargeIdx };
}

/**
 * Roteiro do Forjador Cego: distância > 0 publica Avançar sem
 * consumir a etapa; fase 2 alterna erguer/martelo; fase 1 segue
 * preparar→invocar→atacar→sustentar. Harpia Rainha não tem
 * bossScript: usa decideTier2IntentOf como chefe Tier 2.
 * @param {any} b {atk,distance,bossPhase,bossStep} @param {any} rng
 */
export function decideScriptedBossIntentOf(b, rng) {
  const roll = () => Math.floor(rng.next("combat") * 3);
  if (b.distance > 0) return { type: "avancar", bruto: null };
  if (b.bossPhase === 2)
    return b.bossStep === "martelo"
      ? { type: "martelo", bruto: b.atk + roll() }
      : { type: "erguer", bruto: null };
  const step = b.bossStep || "preparar";
  if (step === "preparar") return { type: "preparar", bruto: null };
  if (step === "invocar") return { type: "invocar", bruto: null };
  if (step === "atacar") return { type: "attack", bruto: b.atk + roll() };
  return { type: "sustentar", bruto: null };
}

/**
 * Próxima etapa do roteiro após resolver a intenção (18):
 * preparar→invocar→atacar→sustentar (enquanto o golem viver;
 * sem golem volta a preparar), erguer↔martelo.
 * @param {string} intentType @param {boolean} summonAlive
 */
export function nextBossStepOf(intentType, summonAlive) {
  if (intentType === "preparar") return "invocar";
  if (intentType === "invocar") return "atacar";
  if (intentType === "attack") return "sustentar";
  if (intentType === "sustentar") return summonAlive ? "sustentar" : "preparar";
  if (intentType === "erguer") return "martelo";
  if (intentType === "martelo") return "erguer";
  return null;
}

/**
 * Transição de fase do Forjador: HP vivo no limiar escalado
 * (68 no tier 0) cancela a fase inimiga e desfaz a invocação
 * sem pagamento. Vitória roteirizada: chefe caído encerra o
 * encontro mesmo com auxiliares vivos.
 * @param {any} b {bossPhase,hp,bossThreshold}
 */
export function bossTransitionOf(b) {
  const threshold = typeof b.bossThreshold === "number" ? b.bossThreshold : 68;
  return b.bossPhase === 1 && b.hp > 0 && b.hp <= threshold;
}
/** @param {number} bossHp */
export function scriptedVictoryOf(bossHp) { return bossHp <= 0; }

/**
 * Decisão de loot Tier 2 (sem conceder): normal 40%, chefe e
 * elite 100%, raridade 55/25/12/6/2, pool regional por
 * raridade; fora do pool, peça do Amanhecer não obtida ou
 * Fragmento se completa. Ordem de RNG do legado preservada.
 * @param {any} state {obtained} @param {string} enemyId
 * @param {boolean} isBoss @param {any} pools @param {boolean} isElite
 * @param {any} rng @param {string[]} dawnSlotIds
 */
export function rollTier2LootOf(state, enemyId, isBoss, pools, isElite, rng, dawnSlotIds) {
  if (!isBoss && !isElite && rng.next("loot") >= 0.40) return null;
  let roll = rng.next("loot") * 100, rarity = 0;
  const weights = [55, 25, 12, 6, 2];
  while (rarity < 4 && roll >= weights[rarity]) { roll -= weights[rarity]; rarity++; }
  const pool = pools && pools[enemyId] && pools[enemyId][String(rarity)];
  if (pool && pool.length)
    return { kind: "catalog", rarity, pick: pool[Math.floor(rng.next("loot") * pool.length)] };
  const obt = (state.obtained && state.obtained[String(rarity)]) || [];
  const avail = dawnSlotIds.filter(id => obt.indexOf(id) < 0);
  if (!avail.length) return { kind: "fragment", rarity };
  return { kind: "dawn", rarity, slot: avail[Math.floor(rng.next("loot") * avail.length)] };
}

/**
 * Decisão de concessão/pendingLoot: restaurativo acima do teto
 * ou mochila cheia (500) fica pendente; resgate só com espaço
 * e consome o pendente uma única vez.
 * @param {any} ctx {isRestorative,restorativeFits,inventoryLength,hasSlot}
 */
export function grantDecisionOf(ctx) {
  if (ctx.isRestorative && !ctx.restorativeFits) return "pending";
  if (ctx.hasSlot && ctx.inventoryLength >= 500) return "pending";
  return "grant";
}
/** @param {any} ctx {pendingLoot,isRestorative,restorativeFits,inventoryLength} */
export function claimDecisionOf(ctx) {
  if (!ctx.pendingLoot) return "none";
  if (ctx.isRestorative) return ctx.restorativeFits ? "claim" : "wait";
  return ctx.inventoryLength >= 500 ? "wait" : "claim";
}

/**
 * Recompensas Tier 2: elite XP ×1,5 (ouro igual), aperto
 * +25% composto, arredondado uma vez por inimigo; conjunto
 * 6+ peças +15% XP após a soma. Invocados não pagam.
 * @param {Array<{xp:number,gold:number,elite?:boolean,summon?:boolean}>} foes
 * @param {number} apertoBonus 1 ou 1.25 @param {number} equippedPieces
 */
export function tier2RewardsOf(foes, apertoBonus, equippedPieces, ngPlusTier) {
  let xp = 0, gold = 0;
  for (const f of foes) {
    if (f.summon) continue;
    xp += Math.round(f.xp * (f.elite ? 1.5 : 1) * apertoBonus);
    gold += Math.round(f.gold * apertoBonus);
  }
  if (equippedPieces >= 6) xp = Math.round(xp * 1.15);
  const ngF = ngPlusRewardFactorOf(ngPlusTier || 0);
  if (ngF !== 1) { xp = Math.round(xp * ngF); gold = Math.round(gold * ngF); }
  return { xp, gold };
}

/** Catálogo Tier 2 (fonte: ITEMS_TIER2 legado, campos de concessão). */
export const ITEMS_TIER2_OF = [{"id":"espada_do_recruta","name":"Espada do Recruta","category":"arma","slot":"espada","weaponType":"espada","rarity":0,"stats":{"atk":1,"def":1},"effect":null},{"id":"arco_do_recruta","name":"Arco do Recruta","category":"arma","slot":"espada","weaponType":"arco","rarity":0,"stats":{"atk":1},"effect":null},{"id":"cajado_do_recruta","name":"Cajado do Recruta","category":"arma","slot":"espada","weaponType":"cajado","rarity":0,"stats":{"hp":1,"mp":1},"effect":null},{"id":"adaga_do_recruta","name":"Adaga do Recruta","category":"arma","slot":"espada","weaponType":"adaga","rarity":0,"stats":{"atk":1},"effect":null},{"id":"maca_do_recruta","name":"Alaúde do Recruta","category":"arma","slot":"espada","weaponType":"maca","rarity":0,"stats":{"def":1},"effect":null},{"id":"espada_salina","name":"Espada Salina","category":"arma","slot":"espada","weaponType":"espada","rarity":1,"stats":{"atk":2},"effect":null},{"id":"arco_da_mare","name":"Arco da Maré","category":"arma","slot":"espada","weaponType":"arco","rarity":1,"stats":{"def":1},"effect":null},{"id":"cajado_de_cristal","name":"Cajado de Cristal","category":"arma","slot":"espada","weaponType":"cajado","rarity":1,"stats":{"mp":2},"effect":null},{"id":"adaga_da_mare","name":"Adaga da Maré","category":"arma","slot":"espada","weaponType":"adaga","rarity":1,"stats":{"def":1},"effect":null},{"id":"maca_da_mina","name":"Alaúde da Mina","category":"arma","slot":"espada","weaponType":"maca","rarity":1,"stats":{"atk":2},"effect":null},{"id":"colete_da_costa","name":"Colete da Costa","category":"armadura","slot":"armadura","weaponType":null,"rarity":0,"stats":{"hp":3},"effect":null},{"id":"manto_da_mare","name":"Manto da Maré","category":"armadura","slot":"armadura","weaponType":null,"rarity":1,"stats":{"mp":2},"effect":null},{"id":"couraca_da_mina","name":"Couraça da Mina","category":"armadura","slot":"armadura","weaponType":null,"rarity":1,"stats":{"def":2},"effect":null},{"id":"luvas_da_mina","name":"Luvas da Mina","category":"armadura","slot":"luvas","weaponType":null,"rarity":0,"stats":{"mp":1,"def":1},"effect":null},{"id":"anel_da_mare","name":"Anel da Maré","category":"acessorio","slot":"anel","weaponType":null,"rarity":1,"stats":{"atk":1,"mp":2},"effect":null},{"id":"anel_da_mina","name":"Anel da Mina","category":"acessorio","slot":"anel","weaponType":null,"rarity":1,"stats":{"def":1,"hp":2},"effect":null},{"id":"amuleto_da_costa","name":"Amuleto da Costa","category":"acessorio","slot":"amuleto","weaponType":null,"rarity":0,"stats":{"hp":1,"mp":1},"effect":null},{"id":"tonico_salino","name":"Tônico Salino","category":"consumivel","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":{"mp":6}},{"id":"infusao_da_mare","name":"Rum de Cura","category":"consumivel","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":{"hp":10,"mp":2}},{"id":"balsamo_da_mina","name":"Bálsamo da Mina","category":"consumivel","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":{"hp":15,"mp":1}},{"id":"sal_mineral","name":"Casca Rígida","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null},{"id":"fibra_costeira","name":"Fibra Costeira","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null},{"id":"minerio_das_minas","name":"Minério do Amanhecer","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null},{"id":"lasca_de_cristal","name":"Lasca de Cristal","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null},{"id":"insignia_do_saqueador","name":"Insígnia do Saqueador","category":"trofeu","slot":null,"weaponType":null,"rarity":1,"stats":{},"effect":null},{"id":"pena_do_batedor","name":"Pena de Tempestade","category":"material","slot":null,"weaponType":null,"rarity":1,"stats":{},"effect":null},{"id":"selo_do_guardiao","name":"Selo do Guardião","category":"trofeu","slot":null,"weaponType":null,"rarity":2,"stats":{},"effect":null},{"id":"escama_ignea","name":"Escama Ígnea","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null},{"id":"asa_de_fumaca","name":"Asa de Fumaça","category":"material","slot":null,"weaponType":null,"rarity":0,"stats":{},"effect":null}];
const RESTORATIVE_BAG_IDS_OF = ["tonico_salino", "infusao_da_mare", "balsamo_da_mina"];
/** @param {string} id */
export function catalogItemOf(id) {
  return ITEMS_TIER2_OF.find(i => i.id === id) || null;
}
/** @param {any} p jogador @param {string} id */
function isRestorativeOf(p, id) {
  if (id === "elixir_mp" || id === "pocao_maior") return true;
  const c = catalogItemOf(id);
  return !!(c && c.category === "consumivel" && c.effect && (c.effect.hp || c.effect.mp));
}
/** @param {any} p */
function restorativeCountOf(p) {
  let n = (p.potions || 0) + (p.potionsMaior || 0) + (p.essences || 0) + (p.elixirs || 0);
  for (const id of RESTORATIVE_BAG_IDS_OF) n += (p.bag && p.bag[id]) || 0;
  return n;
}
/**
 * Concessão real do loot Tier 2 (legado grantCatalogItem +
 * ramo Amanhecer/Fragmento de rollTier2Loot), mutando o jogador
 * serializável. Múltiplos pendentes vão para pendingLootQueue
 * sem sobrescrever o pendingLoot (formato antigo preservado).
 * @param {any} p jogador {inventory,bag,pendingLoot,pendingLootQueue,
 *   potions,essences,elixirs,fragments,obtained,nextItemId,level}
 * @param {any} d decisão de rollTier2LootOf
 * @returns {any} evento de loot {kind,pick?,rarity,pending?,item?,fragment?,total?}
 */
export function grantTier2LootOf(p, d) {
  p.inventory = p.inventory || []; p.bag = p.bag || {};
  p.obtained = p.obtained || {}; p.nextItemId = p.nextItemId || 1;
  if (d.kind === "fragment") {
    p.fragments = (p.fragments || 0) + 1;
    return { kind: "fragment", fragment: true, rarity: d.rarity, total: p.fragments };
  }
  if (d.kind === "dawn") {
    const sd = SLOT_DEFS.find(x => x.id === d.slot);
    const mult = RARITY_MULT[d.rarity];
    const lf = 1 + (Math.max(1, p.level || 1) - 1) * 0.25;
    const sc = (/** @type {number} */ base) =>
      base > 0 ? Math.max(1, Math.round(base * lf * mult)) : 0;
    const item = { id: p.nextItemId++, slot: d.slot, rarity: d.rarity,
      level: Math.max(1, p.level || 1), name: sd.label + " do Amanhecer",
      atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp) };
    (p.obtained[String(d.rarity)] || (p.obtained[String(d.rarity)] = [])).push(d.slot);
    if (p.inventory.length >= 500) {
      const pendId = "amanhecer:" + d.slot + ":" + d.rarity;
      if (!p.pendingLoot) p.pendingLoot = pendId;
      else (p.pendingLootQueue || (p.pendingLootQueue = [])).push(pendId);
      return { kind: "dawn", rarity: d.rarity, pending: true, pendingId: pendId };
    }
    p.inventory.push(item);
    return { kind: "dawn", rarity: d.rarity, item };
  }
  const id = d.pick;
  const pend = () => {
    if (!p.pendingLoot) p.pendingLoot = id;
    else (p.pendingLootQueue || (p.pendingLootQueue = [])).push(id);
    return { kind: "catalog", pick: id, rarity: d.rarity, pending: true };
  };
  if (isRestorativeOf(p, id) && restorativeCountOf(p) + 1 > 99) return pend(); // teto 99 (r81)
  if (id === "elixir_mp") { p.essences = (p.essences || 0) + 1;
    return { kind: "catalog", pick: id, rarity: d.rarity }; }
  if (id === "pocao_maior") { p.potionsMaior = (p.potionsMaior || 0) + 1;
    return { kind: "catalog", pick: id, rarity: d.rarity }; }
  const c = catalogItemOf(id);
  if (!c) return { kind: "catalog", pick: id, rarity: d.rarity };
  if (c.slot) {
    if (p.inventory.length >= 500) return pend();
    const item = { id: p.nextItemId++, slot: c.slot, rarity: c.rarity,
      level: Math.max(1, p.level || 1), name: c.name, catalogId: c.id,
      weaponType: c.weaponType || undefined, grade: 0,
      atk: c.stats.atk || 0, def: c.stats.def || 0,
      hp: c.stats.hp || 0, mp: c.stats.mp || 0 };
    p.inventory.push(item);
    return { kind: "catalog", pick: id, rarity: d.rarity, item };
  }
  p.bag[id] = (p.bag[id] || 0) + 1;
  return { kind: "catalog", pick: id, rarity: d.rarity, total: p.bag[id] };
}
