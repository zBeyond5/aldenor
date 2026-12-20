// @ts-check
/**
 * Elementos e status do Capítulo II (Missão 05 Fase 6), fiéis a
 * STATUS_DEFS, ELEMENT, elementFactor/applyStatusEffect/
 * endPhaseStatus do legado (02-missoes-classes-e-combate.js).
 * Extração + paridade; batalhas Cap II ainda não delegam.
 */
export const STATUS_DEFS_OF = {
  veneno:          { label: "Veneno",          duration: 4, tick: 3 },
  queimadura:      { label: "Queimadura",      duration: 2, tick: 4 },
  congelar_dormir: { label: "Congelar/dormir", duration: 2, tick: 0 },
  enfraquecer:     { label: "Enfraquecer",     duration: 2, tick: 0 },
  quebrar:         { label: "Quebrar",         duration: 2, tick: 0 },
  sangramento:     { label: "Sangramento",     duration: 3, tick: 3 },
  lentidao:        { label: "Lentidão",        duration: 2, tick: 0 },
  atordoamento:    { label: "Atordoamento",    duration: 2, tick: 0 },
};
export const ELEMENT_LABELS_OF = { fogo: "Fogo", gelo: "Gelo", luz: "Luz", sombra: "Sombra" };
export const ELEMENT_OPPOSITE_OF = { fogo: "gelo", gelo: "fogo", luz: "sombra", sombra: "luz" };
export const WEAPON_ELEMENT_STATUS_OF = {
  espada_salina:    { element: "luz",    status: "quebrar" },
  arco_da_mare:     { element: "luz",    status: "enfraquecer" },
  adaga_da_mare:    { element: "sombra", status: "sangramento" },
  cajado_de_cristal:{ element: "gelo",   status: "congelar_dormir" },
  maca_da_mina:     { element: "fogo",   status: "queimadura" },
};
/** Ficha de desafio por arquétipo: afinidade, imunidade e cargas. */
export const ARCHETYPE_CHALLENGE_OF = {
  saqueador_da_costa: { affinity: "luz", immune: [], charges: [
    { id: "corte_salino", name: "Corte Salino", statusOnHit: "sangramento",
      locks: [{ type: "status", value: "sangramento" }, { type: "elemento", value: "sombra" }] },
  ] },
  batedor_alado: { affinity: "sombra", immune: [], charges: [
    { id: "rasante", name: "Rasante", statusOnHit: "lentidao",
      locks: [{ type: "status", value: "lentidao" }, { type: "dano", value: 20 }] },
    { id: "rajada", name: "Rajada", statusOnHit: "lentidao",
      locks: [{ type: "status", value: "enfraquecer" }, { type: "elemento", value: "luz" }] },
  ] },
  brutamontes_da_mina: { affinity: "gelo", immune: [], charges: [
    { id: "martelada", name: "Martelada", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "quebrar" }, { type: "dano", value: 9 }] },
    { id: "esmagamento", name: "Esmagamento", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "atordoamento" }] },
    { id: "golpe_de_pedra", name: "Golpe de Pedra", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "queimadura" }, { type: "elemento", value: "fogo" }] },
  ] },
  conjurador_da_costa: { affinity: "fogo", immune: ["sombra"], charges: [
    { id: "labareda", name: "Labareda", statusOnHit: "queimadura",
      locks: [{ type: "status", value: "congelar_dormir" }, { type: "elemento", value: "gelo" }] },
  ] },
  sentinela_do_farol: { affinity: "luz", immune: [], charges: [
    { id: "feixe_do_farol", name: "Feixe do Farol", statusOnHit: "enfraquecer",
      locks: [{ type: "status", value: "enfraquecer" }, { type: "elemento", value: "sombra" }] },
  ] },
  enguia_de_vidro: { affinity: "luz", immune: [], charges: [
    { id: "descarga_de_vidro", name: "Descarga de Vidro", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "atordoamento" }, { type: "elemento", value: "gelo" }] },
  ] },
  harpia_rainha: { affinity: "luz", immune: [], charges: [
    { id: "ruptura_da_rainha", name: "Ruptura da Rainha", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "veneno" }, { type: "elemento", value: "sombra" },
              { type: "dano", value: 20 }] },
  ] },
  mineira_afogada: { affinity: "gelo", immune: [], charges: [
    { id: "picaretada_fria", name: "Picaretada Fria", statusOnHit: "lentidao",
      locks: [{ type: "status", value: "lentidao" }, { type: "elemento", value: "fogo" }] },
  ] },
  verme_de_brasa: { affinity: "fogo", immune: [], charges: [
    { id: "carga_de_brasa", name: "Carga de Brasa", statusOnHit: "queimadura",
      locks: [{ type: "status", value: "queimadura" }, { type: "elemento", value: "gelo" }] },
  ] },
  guardiao_da_mina: { affinity: "luz", immune: [], charges: [
    { id: "ruptura_do_guardiao", name: "Ruptura do Guardião", statusOnHit: "atordoamento",
      locks: [{ type: "status", value: "veneno" }, { type: "elemento", value: "sombra" },
              { type: "dano", value: 20 }] },
  ] },
};

/** @param {any} rec ficha do receptor (id/archetype/boss/tier) */
export function challengeOfOf(rec) {
  if (!rec || rec.id === "forjador_cego") return null;
  return ARCHETYPE_CHALLENGE_OF[rec.archetype || rec.id] || null;
}

/**
 * Fator elemental: imune ×0, oposto ×2, mesmo ×0,5; couraça de
 * chefe Tier 2 elimina fraqueza (×1) e atenua resistência (×0,85).
 * @param {string|null} element @param {any} rec
 */
export function elementFactorOf(element, rec) {
  if (!element) return 1;
  const ch = challengeOfOf(rec);
  if (!ch || !ch.affinity) return 1;
  if (ch.immune && ch.immune.indexOf(element) >= 0) return 0;
  const bossT2 = !!(rec.boss && rec.tier === 2);
  if (ELEMENT_OPPOSITE_OF[ch.affinity] === element) return bossT2 ? 1 : 2;
  if (ch.affinity === element) return bossT2 ? 0.85 : 0.5;
  return 1;
}

/**
 * Aplica status: mesmo status ativo não acumula nem renova; chefe
 * aceita metade da duração (mín. 1), uma vez por status por luta;
 * controle sobre o herói dura 1 turno.
 * @param {any} holder @param {string} statusId
 * @param {{isBoss?:boolean,isHero?:boolean}} [opts]
 */
export function applyStatusEffectOf(holder, statusId, opts) {
  const def = STATUS_DEFS_OF[statusId];
  if (!holder || !statusId || !def) return false;
  if (!holder.efeitos) holder.efeitos = {};
  if (!holder.efeitosOrdem) holder.efeitosOrdem = [];
  if (!holder.statusUsados) holder.statusUsados = {};
  if (holder.efeitos[statusId]) return false;
  const isBoss = !!(opts && opts.isBoss);
  if (isBoss && holder.statusUsados[statusId]) return false;
  let dur = def.duration;
  if (opts && opts.isHero &&
      (statusId === "atordoamento" || statusId === "congelar_dormir")) dur = 1;
  if (isBoss) {
    dur = Math.max(1, Math.floor(dur / 2));
    holder.statusUsados[statusId] = true;
  }
  holder.efeitos[statusId] = dur;
  holder.efeitosOrdem.push(statusId);
  return true;
}

/** @param {any} holder @param {string} statusId */
export function removeStatusEffectOf(holder, statusId) {
  if (!holder) return;
  if (holder.efeitos) delete holder.efeitos[statusId];
  if (holder.efeitosOrdem)
    holder.efeitosOrdem = holder.efeitosOrdem.filter((/** @type {string} */ x) => x !== statusId);
}

/** @param {any} holder @param {string} statusId */
export function hasStatusOf(holder, statusId) {
  return !!(holder && holder.efeitos && holder.efeitos[statusId] > 0);
}

/** Perda de ação por controle. @param {any} holder */
export function controlledByStatusOf(holder) {
  return hasStatusOf(holder, "atordoamento") || hasStatusOf(holder, "congelar_dormir");
}

/**
 * Fim da fase do afetado: tick na ordem de aplicação, uma unidade
 * de duração, para na derrota. applyDamage(dano,id) -> vivo?
 * @param {any} holder @param {number} factor
 * @param {(dmg:number,id:string)=>boolean} applyDamage
 */
export function endPhaseStatusOf(holder, factor, applyDamage) {
  if (!holder || !holder.efeitos) return;
  const ordem = (holder.efeitosOrdem || []).slice();
  for (const id of ordem) {
    if (!holder.efeitos[id]) continue;
    const tick = (holder.statusTickOverride && holder.statusTickOverride[id]) ??
      STATUS_DEFS_OF[id].tick;
    let alive = true;
    if (tick) alive = applyDamage(Math.max(1, Math.round(tick * (factor || 1))), id);
    holder.efeitos[id]--;
    if (holder.efeitos[id] <= 0) { delete holder.efeitos[id];
      if (holder.statusTickOverride) delete holder.statusTickOverride[id]; }
    if (!alive) break;
  }
  holder.efeitosOrdem = (holder.efeitosOrdem || []).filter(
    (/** @type {string} */ x) => holder.efeitos[x] > 0);
}
