// @ts-check
/**
 * Lua Sangrenta — relógio do evento (decisão de Christyan, 2026-12-15;
 * primeira missão diária de melhoria, 2026-12-16).
 *
 * Regra pura, sem DOM/storage: o cliente solo e o servidor coop chamam
 * as mesmas funções com o relógio de passos de cada um (solo:
 * S.clockSteps; coop: world.clockSteps coletivo e autoritativo).
 * Playtest 2026-12-17 23:27 (r141): horários no mínimo o dobro —
 * ciclo de 300 passos, Dia <140, Entardecer <190, Noite ≥190, com
 * as mesmas proporções de antes (70/25/55 dobrados). A "noite N" é
 * o ciclo N e a estreia é a segunda noite (ciclo 1). Depois, a lua
 * volta em 2–4 noites, sorteado pelo RNG de gameplay de quem chama
 * (nunca Math.random: o sorteio entra como parâmetro).
 *
 * Estado persistido (aditivo no save v4 e no mundo coop):
 * { proximaNoite, ultimaNoite, avisadaNoite, eventos }.
 * Save legado sem o campo não perde a estreia: agenda a noite seguinte.
 */

export const LUA_CYCLE_STEPS = 300;
export const LUA_DUSK_AT = 140;
export const LUA_NIGHT_AT = 190;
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
/**
 * Tabela de encontros da noite da lua (fatia b, 2026-12-17): fonte
 * única para solo e coop — antes cada lado tinha sua cópia e só o
 * Enxame era do evento (38%). Agora os quatro mobs aprovados somam
 * 74% dos encontros da lua e a noite comum fica com 26%. O Golem é
 * o boss do evento (6% dos encontros; com a taxa de 30% por passo de
 * grama no solo, ~1,8% por passo) e a fuga dele é permitida: estreia
 * na segunda noite, com o herói fraco, não pode ser parede sem saída.
 * @param {number} r sorteio 0–1 do RNG de encontros de quem chama
 * @param {number} lvl nível do herói que pisou na grama
 * @returns {{ key: string, boss: boolean }}
 */
export function luaEncounterOf(r, lvl) {
  const x = typeof r === "number" && isFinite(r) ? Math.min(0.999999, Math.max(0, r)) : 0;
  if (x < 0.34) return { key: "enxame_olhos", boss: false };
  if (x < 0.52) return { key: "tecela_carmesim", boss: false };
  if (x < 0.68) return { key: "vigia_carmesim", boss: false };
  if (x < 0.74) return { key: "golem_sangue", boss: true };
  if (x < 0.84) return { key: "wolf", boss: false };
  if (x < 0.94) return { key: "goblin", boss: false };
  return { key: lvl >= 2 ? "skeleton" : "wolf", boss: false };
}

/**
 * Fase de vida do Golem de Sangue (decisão de Christyan, 2026-12-15:
 * os três estágios do sprite são as três fases). >2/3 massa
 * espinhenta, >1/3 forma com braços, ≤1/3 crânio de osso.
 * @param {number} hp @param {number} maxHp
 * @returns {1|2|3}
 */
export function golemSanguePhaseOf(hp, maxHp) {
  if (!(maxHp > 0) || hp > (maxHp * 2) / 3) return 1;
  if (hp > maxHp / 3) return 2;
  return 3;
}

export function luaIsRefuge(mapId, py, px) {
  /* r181: acampamento da Costa (sudoeste, pouso 2,16) é refúgio. */
  if ((mapId === "costa_do_naufragio" || mapId === "costa") &&
      typeof py === "number" && py >= 14 && typeof px === "number" && px <= 5) return true;
  if (mapId === "interior_do_farol" || mapId === "galeria_inundada") return true; // leva158 interiores
  if (mapId === "cripta" || mapId === "minas" || mapId === "minas_de_brasa" ||
      mapId === "coracao" || mapId === "coracao_da_mina") return true;
  if (mapId === "vila" && typeof py === "number" && py >= 12) return true;
  return false;
}

/* r181 Costa sob a Lua SEM mob novo: tabela preparada e DESLIGADA
   (⚖ arte de mob da Lua na Costa é decisão de Christyan). Flag off
   => nenhum encontro do evento na Costa; on só em harness/teste. */
export const LUA_COSTA_MOB_FLAG = false;
export function luaCostaEncounterOf(r, lvl, flag) {
  if (flag !== true) return null;
  const x = typeof r === "number" && isFinite(r) ? Math.min(0.999999, Math.max(0, r)) : 0;
  if (x < 0.55) return { key: "enxame_olhos", boss: false };
  if (x < 0.85) return { key: "tecela_carmesim", boss: false };
  return { key: lvl >= 2 ? "skeleton" : "wolf", boss: false };
}
/* r181: 1ª Lua ensina oportunidade+refúgio; da 2ª em diante, curto. */
export function luaAvisoTextoOf(eventos) {
  return (!eventos || eventos < 1)
    ? "A lua nasce vermelha esta noite. Pedraverde, interiores e o acampamento da Costa são refúgio — fora deles, a noite guarda perigo e recompensa para quem ousar."
    : "A lua nasce vermelha esta noite. Pedraverde e os interiores são refúgio.";
}

/* r182 Vigia: feixe marcado (prepare) -> pesado, sprite aprovado
   intacto. Ciclo 4: ataque, marca, feixe pesado, ataque. */
export function vigiaIntentOf(step, atk, roll) {
  const s = ((step || 0) % 4 + 4) % 4, r = roll || 0;
  if (s === 1) return { type: "prepare", bruto: null, feixe: true };
  if (s === 2) return { type: "heavy", bruto: atk + 4 + r, feixe: true };
  return { type: "attack", bruto: atk + r };
}

/* r183 Vigília "Quem fica acordado": 2 ondas curtas (corte prep18:
   3ª onda é sobra) com mobs aprovados, fuga permitida, recompensa
   2 fragmentos/noite (<< desmontar ~5,3/dia a 10 batalhas). */
export const VIGILIA_ONDAS = [
  { key: "enxame_olhos", fragmentos: 1 },
  { key: "tecela_carmesim", fragmentos: 1 },
];
export function vigiliaOndaOf(onda) {
  return (onda === 0 || onda === 1) ? VIGILIA_ONDAS[onda] : null;
}
export function vigiliaEstadoOf(raw, noite) {
  const o = raw && typeof raw === "object" ? raw : {};
  if (o.noite !== noite) return { noite, onda: 0, feitas: o.feitas || 0 };
  return { noite, onda: Math.min(2, Math.max(0, o.onda || 0)), feitas: o.feitas || 0 };
}

/* r184 Talismã da vigília: utilidade sem poder — aviso um
   entardecer antes; sorteio/estreia intocados. */
export function luaAvisoAntecipadoOf(raw, steps, temTalisma) {
  if (!temTalisma) return false;
  const st = luaStatusOf(raw, steps);
  return st.fase === "Entardecer" && st.proximaNoite === st.noite + 1;
}
export const TALISMA_VIGILIA = { name: "Talismã da Vigília", slot: "amuleto",
  rarity: 2, atk: 0, def: 0, hp: 0, mp: 0 };

/* r185 Vila fala da Lua por fase (1 caixa, prioridade Lua>chefe>
   capítulo no prefixo) + cena do amanhecer pós-1ª vitória 1×. */
export function luaFaseSocialOf(raw, steps) {
  const st = luaStatusOf(raw, steps);
  if (st.aviso) return "vespera";
  if (st.ativa) return "refugio";
  if (st.eventos > 0 && st.fase === "Dia" && st.noite === (raw && raw.ultimaNoite) + 1) return "manha";
  return null;
}
const LUA_FALAS = {
  anciao: { vespera: "Eldrin: “A lua vermelha vem. Quem fica acordado, guarda os outros.”",
    refugio: "Eldrin: “Fique no círculo de luz, Kael — ou proteja-o comigo.”",
    manha: "Eldrin: “Amanheceu. A vila dormiu porque alguém vigiou.”" },
  mira: { vespera: "Mira: “Preparei bandagens. Lua vermelha nunca é só céu bonito.”",
    refugio: "Mira: “Aqui dentro você está seguro. Respire.”",
    manha: "Mira: “Você voltou inteiro. A lua não levou ninguém desta vez.”" },
  borin: { vespera: "Borin: “Afie a lâmina hoje. Amanhã o campo é dos olhos.”",
    refugio: "Borin: “A forja fica acesa a noite toda. Luz também é arma.”",
    manha: "Borin: “Vi o Golem cair de longe uma vez. A forja cantou.”" },
  maren: { vespera: "Maren: “Do farol, a lua vermelha parece um olho abrindo.”",
    refugio: "Maren: “A luz do farol não alcança a floresta hoje.”",
    manha: "Maren: “O mar amanheceu calmo. A lua soltou a costa.”" },
};
export function luaFalaNpcOf(npcId, fase) {
  return (LUA_FALAS[npcId] && LUA_FALAS[npcId][fase]) || null;
}

/* r186 calendário em faixa: nunca a noite exata do sorteio. */
export function luaJanelaTextoOf(raw, steps, temTalisma) {
  const st = luaStatusOf(raw, steps);
  if (st.ativa) return "A lua está no céu agora — Pedraverde e os interiores são refúgio.";
  if (st.aviso) return "A lua nasce vermelha esta noite.";
  if (temTalisma && luaAvisoAntecipadoOf(raw, steps, true))
    return "O Talismã esfria: a lua nasce vermelha amanhã à noite.";
  if (!st.eventos) return "A primeira lua vermelha ainda não nasceu.";
  return "Próxima lua em 2–4 noites após a última — prepare-se no entardecer.";
}

/* r187 eclipse curto ~1 em 4 Luas (determinístico pela noite do
   evento, sem consumir RNG/sorteio): encontros densos, pesos de
   drop/Mítico/garantido intocados. */
export function luaEclipseOf(raw, steps) {
  const st = luaStatusOf(raw, steps);
  if (!st.ativa) return false;
  return ((st.noite * 2654435761) >>> 0) % 4 === 0;
}
export function luaTaxaEncontroOf(eclipse, coop) {
  return coop ? (eclipse ? 0.19 : 0.15) : (eclipse ? 0.38 : 0.30);
}

/* r188 Colecionador de Olhos: duplicata da Lua -> fragmentos,
   taxa pior que desmontar [1,1,2,3,5,8], melhor que descartar. */
export function colecionadorFragmentosOf(rarity) {
  const desmontar = [1, 1, 2, 3, 5, 8][Math.min(5, Math.max(0, rarity || 0))];
  return Math.max(1, desmontar - 1);
}
export function colecionadorConfirmacoesOf(rarity) {
  return rarity >= 5 ? 2 : rarity >= 4 ? 1 : 0;
}

/* r189 "A tecelã desfeita": 3 etapas fora da noite, sem voz à
   Tecelã (⚖), recompensa na curva de missão. */
export const TECELA_ETAPAS = [
  { npc: "anciao", texto: "Eldrin: “Há fios carmesins presos na cerca da vila. A tecelã passou — e desfez o próprio rastro.”" },
  { npc: "maren", texto: "Maren: “Achei fios na areia, Kael. Eles apontam para o mar e somem na espuma. Ela não tece para nós.”" },
  { npc: "anciao", texto: "Eldrin: “Então o fio era um aviso, não uma armadilha. Guarde o que aprendeu: nem todo olho quer caçar.”" },
];
export function tecelaEtapaOf(raw) {
  const e = raw && typeof raw === "object" ? raw.etapa : 0;
  return Math.min(3, Math.max(0, e || 0));
}
export const TECELA_RECOMPENSA = { xp: 40, gold: 35 };
