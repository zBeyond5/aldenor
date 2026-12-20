// @ts-check
/**
 * Desafios, relíquias, contramedidas e aperto (Missão 05 Fase 7),
 * fiéis ao legado (02/17/18). Tempo do aperto é injetado pela
 * fronteira — o Core nunca consulta relógio.
 */
export const DESAFIO_PRESETS_OF = {
  conto:    { label: "Conto",    factor: 0.65 },
  aventura: { label: "Aventura", factor: 1.0 },
  desafio:  { label: "Desafio",  factor: 1.45 },
};
export const DESAFIO_PRESET_IDS_OF = ["conto", "aventura", "desafio"];
export const APERTO_LIMIT_MS_OF = 42000;
export const APERTO_BONUS_OF = 1.25;

export function desafioDefaultsOf() {
  return { preset: "aventura",
    reliquias: { vigor: false, semPocoes: false, semFuga: false }, aperto: false };
}

/**
 * Normaliza a extensão desafio sem apagar campos desconhecidos.
 * @param {any} state objeto com .desafio (save ou estado)
 */
export function ensureDesafioStateOf(state) {
  if (!state) return state;
  if (!state.desafio || typeof state.desafio !== "object" || Array.isArray(state.desafio))
    state.desafio = desafioDefaultsOf();
  const d = state.desafio;
  if (DESAFIO_PRESET_IDS_OF.indexOf(d.preset) < 0) d.preset = "aventura";
  if (!d.reliquias || typeof d.reliquias !== "object" || Array.isArray(d.reliquias))
    d.reliquias = {};
  for (const k of ["vigor", "semPocoes", "semFuga"])
    if (typeof d.reliquias[k] !== "boolean") d.reliquias[k] = false;
  if (typeof d.aperto !== "boolean") d.aperto = false;
  return state;
}

/**
 * Configuração capturada no início do encontro (cópia, não referência).
 * @param {any} state
 */
export function desafioConfigOf(state) {
  ensureDesafioStateOf(state);
  const d = state.desafio;
  return { preset: d.preset, factor: DESAFIO_PRESETS_OF[d.preset].factor,
    reliquias: { vigor: !!d.reliquias.vigor, semPocoes: !!d.reliquias.semPocoes,
      semFuga: !!d.reliquias.semFuga },
    aperto: !!d.aperto };
}

/**
 * Fator do raw inimigo contra o herói: preset × NG+ × enfraquecer.
 * @param {{desafioFactor?:number,ngDmgFactor?:number,foeWeakened?:boolean}} ctx
 */
export function enemyRawFactorOf(ctx) {
  let f = typeof ctx.desafioFactor === "number" ? ctx.desafioFactor : 1;
  if (typeof ctx.ngDmgFactor === "number") f *= ctx.ngDmgFactor;
  if (ctx.foeWeakened) f *= 0.75;
  return f;
}

/**
 * Abre cadeados de uma carga com um impacto: dano resolvido,
 * elemento do golpe e status aceito neste impacto.
 * @param {any} carga {ataque:{locks},total,restante,abertos,estado}
 * @param {{dmg:number,element?:string|null,appliedStatus?:string|null}} hit
 * @returns {number[]} índices abertos neste impacto
 */
export function openChargeLocksOf(carga, hit) {
  const opened = [];
  if (!carga || carga.restante <= 0) return opened;
  carga.ataque.locks.forEach((/** @type {any} */ lock, /** @type {number} */ li) => {
    if (carga.abertos[li]) return;
    const ok = lock.type === "dano" ? hit.dmg >= lock.value
      : lock.type === "elemento" ? hit.element === lock.value
      : hit.appliedStatus === lock.value;
    if (ok) { carga.abertos[li] = true; opened.push(li); }
  });
  if (opened.length) {
    carga.restante = carga.total - Object.keys(carga.abertos).length;
    if (carga.restante === 0) carga.estado = "Interrompido";
  }
  return opened;
}

/**
 * Fator da carga executada: 1,5 × restante/total (0 = cancelada).
 * @param {{restante:number,total:number}} carga
 */
export function chargeFactorOf(carga) {
  return carga.restante === 0 ? 0 : 1.5 * carga.restante / carga.total;
}

/**
 * Bônus do aperto: ativo, elegível e tempo de escolha ≤ 42s.
 * Tempo injetado pela fronteira (ms acumulados de escolha).
 * @param {{ativo?:boolean,elegivel?:boolean,tempoMs?:number}|null} aperto
 */
export function apertoBonusOf(aperto) {
  return aperto && aperto.ativo && aperto.elegivel &&
    typeof aperto.tempoMs === "number" && aperto.tempoMs <= APERTO_LIMIT_MS_OF
    ? APERTO_BONUS_OF : 1;
}
