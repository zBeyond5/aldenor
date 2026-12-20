// @ts-check
// Expansão 08: Caramujo de Bronze — ciclo jogável na chuva.
// Recolhe (protegido) → sai (vulnerável) → avança (golpe forte
// anunciado). Recompensa por jogador com identidade estável do
// encontro persistida na coleção (mesma transação do save):
// repetir requisição/sessão/desconectar no pagamento não duplica.
export const CARAMUJO = {
  id: "caramujo_de_bronze", nome: "Caramujo de Bronze",
  hp: 30, atk: 7, def: 3, xp: 22, gold: 18,
  habitat: "Margem do lago de Pedraverde, na chuva",
  pista: "Recolhido na concha, quase não sofre dano; na saída fica vulnerável — guarde o golpe forte para a saída e defenda o avanço.",
  drop: "espiral_de_bronze",
};
/** Posição elegível fora da rota obrigatória (margem do lago). */
export const CARAMUJO_POS = { x: 19, y: 10, map: "vila" };
/** Só aparece na chuva; em tempo seco a rota normal fica intacta.
 *  @param {any} clima */
export function caramujoPresente(clima) {
  return !!clima && clima.atual === "chuva";
}
/** Intenção por passo do padrão; aviso dura até a decisão.
 *  @param {number} passo */
export function caramujoIntent(passo) {
  const estado = ["recolhido", "vulneravel", "avanco"][((passo % 3) + 3) % 3];
  if (estado === "recolhido")
    return { estado, tipo: "defend", bruto: null,
      aviso: "Recolhido na concha de bronze: protegido. Prepare-se ou defenda." };
  if (estado === "vulneravel")
    return { estado, tipo: "prepare", bruto: null,
      aviso: "Saiu da concha — vulnerável! Guarde o golpe forte para a saída: é agora." };
  return { estado, tipo: "heavy", bruto: CARAMUJO.atk + 4,
    aviso: "Ele vai avançar com a concha. Defenda agora para reduzir o dano." };
}
/** Dano recebido por estado; ação básica sempre responde (>=1).
 *  @param {number} base @param {string} estado */
export function caramujoDanoRecebido(base, estado) {
  if (estado === "recolhido") return Math.max(1, Math.floor(base / 4));
  if (estado === "vulneravel") return Math.ceil(base * 1.5);
  return base;
}
/** Estado da coleção do jogador (expansao.jogador.colecao).
 *  @param {any} colecao */
export function caramujoColecao(colecao) {
  const c = colecao && typeof colecao === "object" ? colecao : {};
  if (!c.caramujo || typeof c.caramujo !== "object")
    c.caramujo = { vitorias: 0, semMaterial: 0, encontros: {}, pendente: null };
  if (!c.caramujo.encontros) c.caramujo.encontros = {};
  return c;
}
/** Liquida a recompensa de um encontro (idempotente por encontroId).
 *  Primeiro triunfo: troféu garantido. Depois: 20% de material com
 *  garantia na quinta vitória consecutiva sem material; contador
 *  zera ao pagar. Mochila cheia: entrega pendente recuperável.
 *  @param {any} colecao @param {string} encontroId @param {number} rngValor
 *  @param {boolean} mochilaCheia */
export function caramujoRecompensa(colecao, encontroId, rngValor, mochilaCheia) {
  const c = caramujoColecao(colecao).caramujo;
  if (c.encontros[encontroId])
    return { ...c.encontros[encontroId], repetida: true };
  c.vitorias++;
  let item = null, trofeu = false;
  if (c.vitorias === 1) { item = CARAMUJO.drop; trofeu = true; }
  else if (rngValor < 0.20 || c.semMaterial >= 4) item = CARAMUJO.drop;
  if (item) c.semMaterial = 0; else c.semMaterial++;
  const resultado = { item: mochilaCheia ? null : item, trofeu,
    pendente: mochilaCheia ? item : null, repetida: false };
  if (resultado.pendente) c.pendente = resultado.pendente;
  c.encontros[encontroId] = resultado;
  return resultado;
}
/** Resgata a entrega pendente uma única vez. @param {any} colecao */
export function caramujoResgatarPendente(colecao) {
  const c = caramujoColecao(colecao).caramujo;
  const item = c.pendente || null;
  c.pendente = null;
  return item;
}
/** Borin dá uso à Espiral: sinete de trilha. @param {any} bag @param {any} pistas */
export function caramujoForjarSinete(bag, pistas) {
  if (!bag || !(bag.espiral_de_bronze > 0))
    return { ok: false, erro: "Borin: “Traga uma Espiral de Bronze e eu faço o sinete de trilha.”" };
  bag.espiral_de_bronze--;
  if (!bag.espiral_de_bronze) delete bag.espiral_de_bronze;
  bag.sinete_de_trilha = (bag.sinete_de_trilha || 0) + 1;
  if (pistas && typeof pistas === "object") pistas.atalho_sibila = true;
  return { ok: true };
}
/** Atalho opcional de Sibila revelado pelo sinete. @param {any} bag @param {any} pistas */
export function caramujoAtalhoDisponivel(bag, pistas) {
  return !!((bag && bag.sinete_de_trilha > 0) || (pistas && pistas.atalho_sibila));
}
