// @ts-check
import { expansaoNgPlusReset } from "../expansao/expansao-save.js";
/**
 * Novo Jogo+ (Missão 04), puro e fiel a 03-progressao-e-cerimonia.js.
 * Sem localStorage/DOM: a fronteira de persistência fica no cliente.
 */
export const NGPLUS_MAX_TIER = 3;
export const NGPLUS_RESET_KEYS = ["px", "py", "dir", "mapId", "quest", "bossDead",
  "chestOpen", "kingDead", "cryptChestOpen", "qprog", "mushTaken",
  "shroomsGot", "seen", "dialogSeen", "knownNpcs", "visitedMaps",
  "dialogHistory", "capitulo2", "capitulo2Concluido"];

/** @param {any} st */
export function ngPlusTierOf(st) {
  const t = st && st.ngPlus && typeof st.ngPlus === "object" && !Array.isArray(st.ngPlus)
    ? st.ngPlus.tier : undefined;
  return (typeof t === "number" && Math.floor(t) === t && t >= 0 && t <= NGPLUS_MAX_TIER) ? t : 0;
}
/** @param {number} tier */
export function ngPlusHpFactorOf(tier) { return 1 + 0.4 * tier; }
/** @param {number} tier */
export function ngPlusDmgFactorOf(tier) { return 1 + 0.25 * tier; }
/** Recompensa NG+ (r77, L3-6): +25% XP/ouro por tier — o ciclo
 * repetido pagava igual com HP ×1,4/1,8/2,2. @param {number} tier */
export function ngPlusRewardFactorOf(tier) {
  const t = Number.isInteger(tier) ? Math.min(3, Math.max(0, tier)) : 0;
  return 1 + 0.25 * t;
}

/**
 * Elegibilidade fiel ao legado. ctx: {state, doisDeTresDone, blockers}
 * @param {{state:any, doisDeTresDone:boolean, blockers?:string[]}} ctx
 */
export function ngPlusEligibilityOf(ctx) {
  const S = ctx.state, tier = ngPlusTierOf(S);
  if (!ctx.doisDeTresDone)
    return { ok: false, tier, destino: tier,
      error: "Conclua o Capítulo II (Dois de três) neste ciclo para iniciar o Novo Jogo+." };
  if (tier >= NGPLUS_MAX_TIER)
    return { ok: false, tier, destino: tier, maximo: true, error: "Tier máximo alcançado." };
  if (!S || S.battle || S.dialog || S.mode === "battle" || S.mode === "dialog" ||
      S.mode === "end" || S.mode === "title")
    return { ok: false, tier, destino: tier + 1,
      error: "O Novo Jogo+ começa fora de batalha e diálogo, pelo menu de campanha." };
  const blockers = ctx.blockers || [];
  return { ok: blockers.length === 0, tier, destino: tier + 1, blockers,
    error: blockers.length ? blockers[0] : null };
}

/**
 * Candidato do reinício: preserva personagem/equipamentos/fragmentos/
 * campos desconhecidos; reseta só NGPLUS_RESET_KEYS + quests do ciclo.
 * @param {any} current snapshot atual @param {any} fresh snapshot de Nova aventura
 */
export function buildNgPlusCandidateOf(current, fresh) {
  const candidate = JSON.parse(JSON.stringify(current));
  for (const k of NGPLUS_RESET_KEYS) candidate[k] = fresh[k];
  candidate.quests = JSON.parse(JSON.stringify(fresh.quests || {}));
  for (const id of ["fragmento_da_mare", "fragmento_da_brasa"]) {
    if (current.quests && current.quests[id] === "done") candidate.quests[id] = "done";
  }
  // Expansão: permanente do jogador fica; clima/pistas da campanha resetam.
  if (candidate.expansao !== undefined)
    candidate.expansao = expansaoNgPlusReset(candidate.expansao);
  if (!candidate.ngPlus || typeof candidate.ngPlus !== "object" || Array.isArray(candidate.ngPlus))
    candidate.ngPlus = { tier: 0 };
  candidate.ngPlus.tier = ngPlusTierOf(current) + 1;
  return candidate;
}
