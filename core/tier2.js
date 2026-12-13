// @ts-check
/**
 * IA Tier 2, chefes roteirizados e loot regional (Missão 05
 * Fases 8–10), fiéis a decideIntent/decideBossIntent (17),
 * transições do Forjador (18) e rollTier2Loot/pools (04).
 * Extração + paridade; batalhas Cap II ainda NÃO delegam —
 * o legado consulta estas decisões e apresenta.
 */
import { challengeOfOf } from "./elements.js";

export const COSTA_LOOT_OF = {
  harpia_da_costa:     { "1": ["pena_do_batedor", "arco_da_mare"] },
  brigao_do_naufragio: { "0": ["infusao_da_mare"], "1": ["insignia_do_saqueador", "espada_salina"] },
  arqueiro_renegado:   { "0": ["amuleto_da_costa"], "1": ["arco_da_mare", "anel_da_mare"] },
  caranguejo_blindado: { "0": ["sal_mineral"], "1": ["adaga_da_mare"] },
  afogado:             { "0": ["elixir_mp", "fibra_costeira"], "1": ["manto_da_mare"] },
  harpia_rainha:       { "0": ["colete_da_costa", "amuleto_da_costa"],
                         "1": ["espada_salina", "arco_da_mare", "adaga_da_mare", "manto_da_mare", "anel_da_mare"] },
};
export const MINAS_LOOT_OF = {
  golem_de_cinza:      { "0": ["minerio_das_minas", "luvas_da_mina"], "1": ["couraca_da_mina"] },
  salamandra_de_brasa: { "0": ["escama_ignea", "balsamo_da_mina"], "1": ["maca_da_mina"] },
  cultista_da_forja:   { "0": ["pocao_maior", "lasca_de_cristal"], "1": ["cajado_de_cristal"] },
  morcego_de_fumaca:   { "0": ["asa_de_fumaca"], "1": ["anel_da_mina"] },
  capataz_possuido:    { "0": ["luvas_da_mina"], "1": ["couraca_da_mina", "maca_da_mina"] },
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
export function tier2RewardsOf(foes, apertoBonus, equippedPieces) {
  let xp = 0, gold = 0;
  for (const f of foes) {
    if (f.summon) continue;
    xp += Math.round(f.xp * (f.elite ? 1.5 : 1) * apertoBonus);
    gold += Math.round(f.gold * apertoBonus);
  }
  if (equippedPieces >= 6) xp = Math.round(xp * 1.15);
  return { xp, gold };
}
