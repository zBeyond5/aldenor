// @ts-check
/** Lote 20 (201–210) B5 Endgame: regras puras, sem DOM.
 * Arena de Ecos, mutadores NG+ (recompensa +25% intacta), relíquias,
 * eco duplo, arma eco cosmética, bestiário final, cartão, tempo honesto,
 * créditos neutros, epílogo sem gancho. Cap. III: nenhum conteúdo. */
export function endgameDefaults() {
  return { arena: {}, duplo: { vitorias: 0, melhorTurnos: 0 },
    mutadores: [], mutadorPendente: null,
    reliquias: { semMp: false, cargaExtra: false },
    ecoArma: false, ecoArmaAtiva: false, bestiarioTitulo: false,
    tempoSegundos: null, sessoes: 0,
    epilogoVisto: false, derrotas: 0, fugas: 0, maiorGolpe: 0, duploPendente: null };
}
export function endgameSanitize(raw) {
  const d = endgameDefaults();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return d;
  const o = JSON.parse(JSON.stringify(d));
  if (raw.arena && typeof raw.arena === "object")
    for (const [id, v] of Object.entries(raw.arena).slice(0, 12))
      if (/^[a-z0-9_]{1,32}$/.test(id) && v && typeof v === "object")
        o.arena[id] = { vitorias: Math.max(0, v.vitorias | 0),
          melhorTurnos: Math.max(0, v.melhorTurnos | 0) };
  if (raw.duplo && typeof raw.duplo === "object")
    o.duplo = { vitorias: Math.max(0, raw.duplo.vitorias | 0),
      melhorTurnos: Math.max(0, raw.duplo.melhorTurnos | 0) };
  o.mutadores = Array.isArray(raw.mutadores)
    ? [...new Set(raw.mutadores.filter((m) => MUTADORES_NG.some((x) => x.id === m)))].slice(0, 3) : [];
  o.mutadorPendente = MUTADORES_NG.some((x) => x.id === raw.mutadorPendente)
    ? raw.mutadorPendente : null;
  if (raw.reliquias && typeof raw.reliquias === "object") {
    o.reliquias.semMp = !!raw.reliquias.semMp;
    o.reliquias.cargaExtra = !!raw.reliquias.cargaExtra;
  }
  o.ecoArma = !!raw.ecoArma; o.ecoArmaAtiva = !!raw.ecoArmaAtiva; o.bestiarioTitulo = !!raw.bestiarioTitulo;
  o.tempoSegundos = (typeof raw.tempoSegundos === "number" && raw.tempoSegundos >= 0)
    ? Math.floor(raw.tempoSegundos) : null; // legado: null = "—", nunca estimado
  o.sessoes = Math.max(0, raw.sessoes | 0);
  o.epilogoVisto = !!raw.epilogoVisto;
  o.derrotas = Math.max(0, raw.derrotas | 0); o.fugas = Math.max(0, raw.fugas | 0);
  o.maiorGolpe = Math.max(0, raw.maiorGolpe | 0);
  o.duploPendente = (raw.duploPendente && typeof raw.duploPendente === "object" &&
    ECOS.some((e) => e.id === raw.duploPendente.eco2))
    ? { etapa: 2, eco2: raw.duploPendente.eco2,
        mutador2: String(raw.duploPendente.mutador2 || "eclipse").slice(0, 16),
        turnos1: Math.max(0, raw.duploPendente.turnos1 | 0) } : null;
  return o;
}
/* 201 Arena: só chefes já derrotados (anti-spoiler), 1 mutador/luta. */
export const ECOS = [
  { id: "king", nome: "Eco do Rei Esqueleto", tier2: false },
  { id: "dragon", nome: "Eco de Malachar", tier2: false },
  { id: "harpia_rainha", nome: "Eco da Harpia Rainha", tier2: true },
  { id: "forjador_cego", nome: "Eco do Forjador Cego", tier2: true },
  { id: "golem_sangue", nome: "Eco do Golem de Sangue", tier2: false }
];
export function ecoDerrotadoOf(s, id) {
  if (!s) return false;
  if (id === "dragon") return !!s.bossDead || ((s.killTypes || {}).dragon > 0);
  if (id === "king") return !!s.kingDead || ((s.killTypes || {}).king > 0);
  if (id === "golem_sangue") return (s.luaGolemVitorias || 0) > 0;
  return ((s.killTypes || {})[id] || 0) > 0;
}
export function ecosDisponiveisOf(s) {
  return ECOS.filter((e) => ecoDerrotadoOf(s, e.id));
}
export const MUTADORES_ARENA = [
  { id: "mare", nome: "Maré", desc: "O eco ataca +2 e defende −1: a água expõe e empurra.",
    atkBonus: 2, defBonus: -1, hpFactor: 1 },
  { id: "tremor", nome: "Tremor", desc: "O eco tem +20% de HP e ataca −1: pesado, mas lento.",
    atkBonus: -1, defBonus: 0, hpFactor: 1.2 },
  { id: "eclipse", nome: "Eclipse", desc: "O eco ataca +15% e defende +1 sob a coroa carmesim.",
    atkBonus: 0, atkFactor: 1.15, defBonus: 1, hpFactor: 1 }
];
export function mutadorArenaOf(id) {
  return MUTADORES_ARENA.find((m) => m.id === id) || MUTADORES_ARENA[0];
}
/** Aplica mutador à ficha (cópia): telegrafado, sem tier/drop novo. */
export function aplicarMutadorArenaOf(ficha, mutadorId) {
  const m = mutadorArenaOf(mutadorId);
  return { hp: Math.max(1, Math.round(ficha.hp * m.hpFactor)),
    atk: Math.max(1, Math.round(ficha.atk * (m.atkFactor || 1)) + m.atkBonus),
    def: Math.max(0, ficha.def + m.defBonus), mutador: m.id };
}
/** Recompensa com teto: 1ª vitória 2 fragmentos, repetição 1. Sem
 * ouro/XP extra além da luta — arena não vira melhor fonte que a Lua. */
export function arenaRecompensaOf(record) {
  return { fragmentos: record && record.vitorias > 0 ? 1 : 2, ouro: 0, xpBonus: 0 };
}
export function registrarEcoOf(endgame, ecoId, turnos) {
  const e = endgameSanitize(endgame);
  const r = e.arena[ecoId] || { vitorias: 0, melhorTurnos: 0 };
  r.vitorias++; if (!r.melhorTurnos || turnos < r.melhorTurnos) r.melhorTurnos = turnos;
  e.arena[ecoId] = r; return e;
}
/** Memória de batalha (L37): resumo/causa derivados dos eventos. */
export function memoriaBatalhaOf(ev) {
  const e = ev || {};
  const turnos = Math.max(0, e.turnos | 0);
  const causado = Math.max(0, e.danoCausado | 0), recebido = Math.max(0, e.danoRecebido | 0);
  let causa = null;
  if (e.derrota) causa = e.ultimoGolpePesado
    ? "Causa: o golpe pesado telegrafado entrou sem Defender."
    : recebido > causado ? "Causa: dano recebido superou o causado — cure ou defenda antes."
    : "Causa: a luta se arrastou; consumíveis e assinatura decidem.";
  return { turnos, danoCausado: causado, danoRecebido: recebido, causa,
    texto: turnos + " turnos · causou " + causado + " · recebeu " + recebido +
      (causa ? " · " + causa : "") };
}
/* 202 Mutadores NG+: identidade por ciclo, +25%/tier intacto (provado
 * em teste contra ngPlusRewardFactorOf; recompensa maior é decisão dele). */
export const MUTADORES_NG = [
  { id: "noites_longas", nome: "Noites longas",
    desc: "A noite dura mais: mais risco e mais Lua por ciclo." },
  { id: "elites", nome: "Elites frequentes",
    desc: "Elites aparecem com o dobro da frequência." },
  { id: "mare_tremor", nome: "Maré e tremor",
    desc: "Maré Baixa e Tremor ficam mais prováveis." }
];
export function validarMutadoresNgOf(mutadores, tier) {
  const lista = Array.isArray(mutadores) ? mutadores : [];
  const validos = [...new Set(lista.filter((m) => MUTADORES_NG.some((x) => x.id === m)))];
  const teto = Math.min(3, Math.max(0, tier | 0));
  return { ok: validos.length <= teto && validos.length === lista.length,
    mutadores: validos.slice(0, teto), teto };
}
export function eliteChanceOf(mutadores) {
  return (mutadores || []).includes("elites") ? 0.25 : 0.125;
}
/* 203 Relíquias novas no sistema existente + combinação inviável nomeada. */
export const RELIQUIAS_NOVAS = [
  { id: "semMp", nome: "Sem consumível de MP",
    desc: "Essências e tônicos de MP não podem ser usados em batalha." },
  { id: "cargaExtra", nome: "Carga extra do chefe",
    desc: "Chefes ganham uma carga telegrafada a mais por luta." }
];
export function combinacaoReliquiasOf(desafio, endgame) {
  const d = (desafio && desafio.reliquias) || {};
  const r = (endgame && endgame.reliquias) || {};
  if (r.semMp && d.semPocoes && r.cargaExtra)
    return { ok: false, aviso: "Combinação inviável declarada: sem poções, sem MP e carga extra juntos fecham a rota de cura — desligue uma." };
  return { ok: true, aviso: null };
}
/* 204 Eco duplo: 2 chefes em sequência, respiro 25% HP declarado. */
export function ecoDuploOf(s) {
  const disp = ecosDisponiveisOf(s);
  if (disp.length < 2) return null;
  const dois = disp.slice(-2);
  return { ecos: dois.map((e) => e.id),
    mutadores: ["mare", "eclipse"], respiroHpFrac: 0.25,
    texto: "Dois ecos em sequência (" + dois.map((e) => e.nome).join(" e ") +
      "), mutadores distintos. Entre eles, respiro de 25% do HP. Fugir entre os dois mantém o registro do primeiro." };
}
/* 205 Arma eco: overlay cosmético, stats idênticos, valor = base. */
export function armaEcoOf(item) {
  if (!item) return null;
  return { ...item, ecoArma: true, nomeEco: (item.name || "Arma") + " · Eco",
    atk: item.atk, def: item.def, hp: item.hp, mp: item.mp,
    preco: item.preco, aura: (item.rarity || 0) >= 4 };
}
/* 206 Bestiário: contagem derivada do registro real. */
export function bestiarioCompletoOf(seen, registroIds) {
  const ids = [...new Set(registroIds || [])];
  const vistos = ids.filter((id) => seen && seen[id]).length;
  return { vistos, total: ids.length, completo: ids.length > 0 && vistos === ids.length,
    titulo: vistos === ids.length && ids.length > 0 ? "Cronista de Aldenor" : null };
}
/* 207 Cartão: só campos provados/públicos; sem derrotas/tempo/data. */
export function cartaoJornadaOf(s, publico) {
  const linhas = [];
  if (s && s.name) linhas.push(String(s.name).slice(0, 24));
  if (s && s.lvl) linhas.push("Nível " + s.lvl +
    (s.player && s.player.class ? " · " + s.player.class : ""));
  const chefes = ecosDisponiveisOf(s || {}).length;
  if (chefes) linhas.push("Chefes derrotados: " + chefes);
  if (s && s.luaSangrenta && s.luaSangrenta.eventos > 0)
    linhas.push("Noites de Lua vividas: " + s.luaSangrenta.eventos);
  const j = s && s.jornada;
  if (j && j.juramento && j.juramento.titulo) linhas.push(j.juramento.titulo);
  if (publico && publico.nome) linhas.push("Com " + String(publico.nome).slice(0, 24) +
    (publico.lvl ? " · nível " + publico.lvl : ""));
  return { linhas: linhas.slice(0, 6), titulo: "Jornada em Aldenor" };
}
/* 208 Tempo honesto + créditos neutros (nomes são decisão dele). */
export function acumularTempoOf(endgame, segundos, visivel) {
  const e = endgameSanitize(endgame);
  if (!visivel || !(segundos > 0)) return e; // aba oculta/pausa não contam
  e.tempoSegundos = (e.tempoSegundos === null ? 0 : e.tempoSegundos) +
    Math.min(3600, Math.floor(segundos));
  return e;
}
export function tempoTextoOf(endgame) {
  const e = endgameSanitize(endgame);
  if (e.tempoSegundos === null) return "— (contando desde a atualização)";
  const h = Math.floor(e.tempoSegundos / 3600), m = Math.floor((e.tempoSegundos % 3600) / 60);
  return h > 0 ? h + "h " + String(m).padStart(2, "0") + "min" : m + "min";
}
export function creditosOf(buildId) {
  return ["ALDENOR", "Obrigado por jogar.",
    "Uma jornada de Pedraverde à Lua Sangrenta.",
    buildId ? "Versão " + String(buildId).slice(0, 16) : "Versão do staging"];
}
/* 209 Epílogo sem gancho: só passado provado, nenhuma promessa. */
export function epilogoOf(s) {
  const e = endgameSanitize(s && s.endgame);
  const elegivel = e.duplo.vitorias > 0 ||
    ((s && s.ngPlus && s.ngPlus.tier) || 0) > 0;
  if (!elegivel || e.epilogoVisto) return null;
  const falas = ["Eldrin: “Você voltou. Pedraverde lembra de cada passo.”"];
  if (s.bossDead) falas.push("Eldrin: “Malachar caiu, e a Lâmina voltou à vila.”");
  if (s.luaSangrenta && s.luaSangrenta.eventos > 0)
    falas.push("Mira: “Você atravessou a Lua e voltou ao amanhecer.”");
  if (s.capitulo2Concluido) falas.push("Eldrin: “As forjas se calaram. A vila respira.”");
  const j = s.jornada;
  if (j && j.juramento) falas.push("Eldrin: “" + j.juramento.titulo + " — a palavra ficou.”");
  if (e.derrotas || e.fugas || e.maiorGolpe)
    falas.push("Registro: " + e.derrotas + (e.derrotas === 1 ? " derrota, " : " derrotas, ") +
      e.fugas + (e.fugas === 1 ? " fuga, " : " fugas, ") +
      "maior golpe " + e.maiorGolpe + ".");
  falas.push("A jornada fica guardada no Diário. Obrigado por jogar.");
  return { falas: falas.slice(0, 6) };
}
/* Graves agrupados (helpers puros). */
/** leva170 A1: classe escolhida num ciclo vale no NG+ desde o Cap. I;
 * regiões continuam pedindo a cerimônia do ciclo (gate separado). */
export function classeAtivaOf(s) {
  if (!s) return false;
  const cerimonia = !!(s.quests && s.quests.cerimonia_eldrin === "done" && s.capitulo2 === true);
  const ng = ((s.ngPlus && s.ngPlus.tier) || 0) > 0;
  return cerimonia || ng;
}
/** leva174: importar nomeia o que substitui antes de apagar. */
export function importAvisoOf(atual, novo) {
  const a = atual ? (atual.name || "herói") + " nível " + (atual.lvl || "?") : "jornada atual";
  const n = novo ? (novo.name || "herói") + " nível " + (novo.lvl || "?") : "código";
  return "Importar " + n + " substitui " + a +
    " neste aparelho. A jornada atual fica guardada no backup da sessão (restaurável no painel). Toque de novo para confirmar.";
}
/** leva164: aviso de unicidade antes de perder peça única. */
export function itemUnicoAvisoOf(item, inventario) {
  if (!item) return null;
  if (item.talismaVigilia)
    return "Peça única: o Talismã da Vigília não volta se sair da mochila.";
  const copias = (inventario || []).filter((i) =>
    i && ((item.luaArte && i.luaArte === item.luaArte) ||
      (item.catalogId && i.catalogId === item.catalogId))).length;
  if ((item.luaArte || item.catalogId) && copias <= 1)
    return "Cópia única de " + (item.name || "item") +
      ": recuperar custa muitas lutas. Confirme de novo para continuar.";
  return null;
}
/** leva166: parceiro desconectado legível na batalha. */
export function parceiroEstadoOf(player) {
  if (!player) return "";
  if (player.connected === false) return "desconectado — aguardando reconexão";
  if (player.hp <= 0) return "caído";
  return player.choice && player.choice.confirmed ? "pronto" : "preparando";
}
