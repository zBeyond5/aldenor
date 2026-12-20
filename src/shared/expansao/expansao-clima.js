// @ts-check
// Expansão 07: relógio regional e previsão de Sibila.
// Piloto: céu aberto e chuva na trilha externa, janela de 12 passos
// externos confirmados (nunca render, colisão, menu ou recarga).
// Sequência derivada de mundo/região/janela, separada do RNG de
// combate; primeira chuva previsível (janela 1). Servidor controla
// a sessão na dupla (world.expansao.clima); solo salva na campanha.
export const CLIMA_JANELA_PASSOS = 12;
export const CLIMA_CONDICOES = ["ceu_aberto", "chuva"];
const climaHash = (/** @type {string} */ s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
/** Condição determinística da janela. @param {number} semente
 *  @param {string} regiao @param {number} janela */
export function climaCondicao(semente, regiao, janela) {
  if (janela <= 0) return "ceu_aberto";
  if (janela === 1) return "chuva"; // primeira chuva previsível
  return climaHash(semente + ":" + regiao + ":" + janela) % 3 === 0
    ? "chuva" : "ceu_aberto";
}
/** Normaliza o estado salvo (aditivo sobre {atual:null} do prompt 04).
 *  @param {any} clima @param {number} [semente] @param {string} [regiao] */
export function climaEstado(clima, semente, regiao) {
  const c = clima && typeof clima === "object" ? clima : {};
  if (!Number.isInteger(c.semente)) c.semente = Number.isInteger(semente) ? semente : 1;
  if (typeof c.regiao !== "string") c.regiao = regiao || "vila";
  if (!Number.isInteger(c.janela) || c.janela < 0) c.janela = 0;
  if (!Number.isInteger(c.passos) || c.passos < 0) c.passos = 0;
  if (!CLIMA_CONDICOES.includes(c.atual))
    c.atual = climaCondicao(c.semente, c.regiao, c.janela);
  if (!CLIMA_CONDICOES.includes(c.rastreada)) c.rastreada = "chuva";
  if (!Number.isInteger(c.janelasSemRastreada) || c.janelasSemRastreada < 0)
    c.janelasSemRastreada = 0;
  c.congelado = !!c.congelado;
  return c;
}
/** Um passo confirmado. Só externo conta; congelado (encontro) e
 *  interior não avançam nem criam clima novo.
 *  @param {any} clima @param {{externo?:boolean, interior?:boolean}} ctx
 *  @returns {{mudou:boolean, atual:string}} */
export function climaAvancarPasso(clima, ctx) {
  const c = climaEstado(clima);
  if (!ctx || !ctx.externo || ctx.interior || c.congelado)
    return { mudou: false, atual: c.atual };
  c.passos++;
  if (c.passos < CLIMA_JANELA_PASSOS) return { mudou: false, atual: c.atual };
  c.passos = 0;
  c.janela++;
  const nova = climaCondicao(c.semente, c.regiao, c.janela);
  const mudou = nova !== c.atual;
  c.atual = nova;
  c.janelasSemRastreada = nova === c.rastreada ? 0 : c.janelasSemRastreada + 1;
  return { mudou, atual: c.atual };
}
/** Previsão: agora, próxima e como avançar. @param {any} clima */
export function climaPrevisao(clima) {
  const c = climaEstado(clima);
  const faltam = CLIMA_JANELA_PASSOS - c.passos;
  return { agora: c.atual,
    proxima: climaCondicao(c.semente, c.regiao, c.janela + 1),
    faltamPassos: faltam,
    comoAvancar: "Ande " + faltam + (faltam === 1 ? " passo" : " passos") +
      " pela trilha externa para virar a janela do céu." };
}
/** @param {any} clima */
export function climaCongelar(clima) { climaEstado(clima).congelado = true; return clima; }
/** @param {any} clima */
export function climaDescongelar(clima) { climaEstado(clima).congelado = false; return clima; }
/** Após 2 janelas sem a condição rastreada, Sibila oferece expedição.
 *  @param {any} clima */
export function climaExpedicaoDisponivel(clima) {
  const c = climaEstado(clima);
  return c.atual !== c.rastreada && c.janelasSemRastreada >= 2;
}
/** Expedição local opcional, sem espera real. @param {any} clima */
export function climaIniciarExpedicao(clima) {
  const c = climaEstado(clima);
  c.atual = c.rastreada;
  c.janelasSemRastreada = 0;
  c.expedicao = true;
  return c;
}
const CLIMA_NOMES = { ceu_aberto: "céu aberto", chuva: "chuva" };
/** Texto com ícone; Lua coexiste; movimento reduzido é apresentação.
 *  @param {any} clima @param {{lua?:boolean, movimentoReduzido?:boolean}} [ctx] */
export function climaTexto(clima, ctx) {
  const c = climaEstado(clima);
  const p = climaPrevisao(c);
  return (c.atual === "chuva" ? "☂ Chuva" : "☀ Céu aberto") +
    (ctx && ctx.lua ? " sob a Lua Sangrenta" : "") +
    " agora; depois, " + CLIMA_NOMES[p.proxima] + ". " + p.comoAvancar +
    (ctx && ctx.movimentoReduzido ? " (gotas reduzidas)" : "");
}
const CLIMA_REGIONAL = { ceu_aberto: ["☀", "Céu aberto"], chuva: ["☂", "Chuva"],
  neblina: ["≋", "Neblina"], tempestade: ["⚡", "Tempestade"],
  neve: ["❄", "Neve"], cinzas: ["∴", "Cinzas"] };
/** Ícone+nome+texto por condição regional: nunca só cor/som; modo
 *  reduzido mantém ícone, estado do chão e texto (26).
 *  @param {string} condicao @param {{movimentoReduzido?:boolean, lua?:boolean}} [ctx] */
export function climaTextoRegional(condicao, ctx) {
  const [icone, nome] = CLIMA_REGIONAL[condicao] || CLIMA_REGIONAL.ceu_aberto;
  return { icone, nome, texto: icone + " " + nome +
    (ctx && ctx.lua ? " sob a Lua Sangrenta" : "") +
    (ctx && ctx.movimentoReduzido ? " (efeitos reduzidos: ícone e texto)" : "") };
}
