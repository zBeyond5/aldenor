// @ts-check
/**
 * Lua Sangrenta — relógio do evento (decisão de Christyan, 2026-12-15;
 * primeira missão diária de melhoria, 2026-12-16).
 *
 * Regra pura, sem DOM/storage: o cliente solo e o servidor coop chamam
 * as mesmas funções com o relógio de passos de cada um (solo: S.steps;
 * coop: world.steps coletivo e autoritativo). O ciclo existente é de
 * 150 passos — Dia <70, Entardecer <95, Noite ≥95 — então a "noite N"
 * é o ciclo N, e a estreia é a segunda noite (ciclo 1). Depois, a lua
 * volta em 2–4 noites, sorteado pelo RNG de gameplay de quem chama
 * (nunca Math.random: o sorteio entra como parâmetro).
 *
 * Estado persistido (aditivo no save v4 e no mundo coop):
 * { proximaNoite, ultimaNoite, avisadaNoite, eventos }.
 * Save legado sem o campo não perde a estreia: agenda a noite seguinte.
 */

export const LUA_CYCLE_STEPS = 150;
export const LUA_DUSK_AT = 70;
export const LUA_NIGHT_AT = 95;
export const LUA_DEBUT_NIGHT = 1;

/** @param {number} steps */
export function luaNightIndex(steps) {
  const s = typeof steps === "number" && isFinite(steps) && steps > 0 ? Math.floor(steps) : 0;
  return Math.floor(s / LUA_CYCLE_STEPS);
}

/** @param {number} steps */
export function luaCyclePos(steps) {
  const s = typeof steps === "number" && isFinite(steps) && steps > 0 ? Math.floor(steps) : 0;
  return s % LUA_CYCLE_STEPS;
}

/** @param {any} v @param {number} min */
function luaInt(v, min) {
  return (typeof v === "number" && Math.floor(v) === v && v >= min) ? v : null;
}

/**
 * Estado válido a partir de qualquer entrada. Sem campo (save legado ou
 * campanha coop antiga): estreia na segunda noite se ainda não passou,
 * senão na noite seguinte.
 * @param {any} raw @param {number} steps
 */
export function luaSanitizeState(raw, steps) {
  const night = luaNightIndex(steps);
  const proxima = raw && typeof raw === "object" && !Array.isArray(raw)
    ? luaInt(raw.proximaNoite, 0) : null;
  if (proxima === null) {
    return {
      proximaNoite: night < LUA_DEBUT_NIGHT ? LUA_DEBUT_NIGHT : night + 1,
      ultimaNoite: -1, avisadaNoite: -1, eventos: 0,
    };
  }
  const ultima = luaInt(raw.ultimaNoite, -1);
  const avisada = luaInt(raw.avisadaNoite, -1);
  const eventos = luaInt(raw.eventos, 0);
  const st = {
    proximaNoite: proxima,
    ultimaNoite: ultima === null ? -1 : ultima,
    avisadaNoite: avisada === null ? -1 : avisada,
    eventos: eventos === null ? 0 : eventos,
  };
  // Noite do evento ficou para trás sem acontecer (salto de relógio,
  // save antigo): reagenda para a noite seguinte em vez de sumir.
  if (st.proximaNoite < night && st.ultimaNoite !== st.proximaNoite) {
    st.proximaNoite = night + 1;
    st.avisadaNoite = -1;
  }
  return st;
}

/**
 * Leitura do momento, sem mutar: onde o relógio está em relação ao evento.
 * @param {any} raw @param {number} steps
 */
export function luaStatusOf(raw, steps) {
  const st = luaSanitizeState(raw, steps);
  const noite = luaNightIndex(steps);
  const pos = luaCyclePos(steps);
  const fase = pos < LUA_DUSK_AT ? "Dia" : pos < LUA_NIGHT_AT ? "Entardecer" : "Noite";
  return {
    noite, pos, fase,
    proximaNoite: st.proximaNoite,
    aviso: fase === "Entardecer" && noite === st.proximaNoite,
    ativa: fase === "Noite" && noite === st.proximaNoite,
    eventos: st.eventos,
  };
}

/**
 * Avança o relógio do evento até `steps`, devolvendo o novo estado e os
 * marcos cruzados desde o estado anterior: "aviso" (entardecer da noite
 * do evento), "inicio" (a lua nasce) e "fim" (amanhecer, com o sorteio
 * da próxima lua a 2–4 noites). Idempotente: chamar de novo no mesmo
 * passo não repete marco nem sorteio.
 * @param {any} raw @param {number} steps @param {number} [rng01]
 * @returns {{ state: any, eventos: string[] }}
 */
export function luaAdvance(raw, steps, rng01) {
  const night = luaNightIndex(steps);
  const pos = luaCyclePos(steps);
  const rawProxima = raw && typeof raw === "object" && !Array.isArray(raw)
    ? luaInt(raw.proximaNoite, 0) : null;
  const rawUltima = raw && typeof raw === "object" && !Array.isArray(raw)
    ? luaInt(raw.ultimaNoite, -1) : null;
  const eventos = [];

  // Amanhecer depois da noite do evento: fecha e sorteia a próxima lua.
  // Detectado antes do sanitize, que reagendaria a noite passada.
  if (rawProxima !== null && rawUltima === rawProxima && night === rawProxima + 1) {
    const r = typeof rng01 === "number" && isFinite(rng01)
      ? Math.min(0.999999, Math.max(0, rng01)) : 0;
    const st = luaSanitizeState(raw, steps);
    st.proximaNoite = rawProxima + 2 + Math.floor(r * 3); // +2, +3 ou +4 noites
    st.avisadaNoite = -1;
    eventos.push("fim");
    return { state: st, eventos };
  }

  const st = luaSanitizeState(raw, steps);
  if (night === st.proximaNoite && pos >= LUA_DUSK_AT && pos < LUA_NIGHT_AT &&
      st.avisadaNoite !== night) {
    st.avisadaNoite = night;
    eventos.push("aviso");
  }
  if (night === st.proximaNoite && pos >= LUA_NIGHT_AT && st.ultimaNoite !== night) {
    if (st.avisadaNoite !== night) st.avisadaNoite = night;
    st.ultimaNoite = night;
    st.eventos += 1;
    eventos.push("inicio");
  }
  return { state: st, eventos };
}

/**
 * Refúgio: onde a lua não alcança — interiores (Cripta, Minas, Coração)
 * e a faixa da vila de Pedraverde (y≥12, mesma faixa de inVillageArea).
 * Aceita ids de mapa do solo e ids de região do coop.
 * @param {string} mapId @param {number} [py]
 */
export function luaIsRefuge(mapId, py) {
  if (mapId === "cripta" || mapId === "minas" || mapId === "minas_de_brasa" ||
      mapId === "coracao" || mapId === "coracao_da_mina") return true;
  if (mapId === "vila" && typeof py === "number" && py >= 12) return true;
  return false;
}
