// @ts-check
/**
 * Contratos de conteúdo da expansão A Ordem de Malachar (prompt 03, R01).
 * Puro e determinístico: valida o catálogo imutável (nunca progresso salvo).
 *
 * Relações especificadas:
 *   região → clima → encontro → espécie → item
 *   ação → habilidade → efeito → apresentação → ajuda
 * IDs estáveis, independentes de tradução: ^[a-z][a-z0-9_]*$ (o nome
 * traduzível vive em `nome`, nunca no ID). Extensões são opcionais:
 * dados antigos sem clima/apresentação/ajuda continuam aceitos; só o
 * que está presente é conferido. Nenhum dado do piloto vive aqui.
 */

/** Efeitos conhecidos hoje (STATUS_DEFS de src/game/02 + efeitos de skill). */
export const EXPANSAO_EFEITOS_CONHECIDOS = [
  "veneno", "queimadura", "congelar_dormir", "enfraquecer", "quebrar",
  "sangramento", "lentidao", "atordoamento", "usar_arma", "cura",
];

const COLECOES = ["regioes", "climas", "encontros", "especies", "itens",
  "acoes", "habilidades", "efeitos"];
const ID_RE = /^[a-z][a-z0-9_]*$/;
// Progresso salvo não entra no catálogo imutável.
const CAMPOS_PROGRESSO = ["obtido", "quantidade", "progresso", "concluido",
  "visto", "equipado", "nivelAtual"];

/**
 * @param {any} catalogo
 * @returns {{ok:boolean, errors:{id:string,campo:string,mensagem:string}[]}}
 */
export function validateContentCatalog(catalogo) {
  /** @type {{id:string,campo:string,mensagem:string}[]} */
  const errors = [];
  const err = (id, campo, mensagem) => errors.push({ id: String(id), campo, mensagem });
  if (!catalogo || typeof catalogo !== "object" || Array.isArray(catalogo))
    return { ok: false, errors: [{ id: "(catalogo)", campo: "catalogo", mensagem: "catálogo ausente ou inválido" }] };

  /** @type {Record<string, Map<string, any>>} */
  const porColecao = {};
  for (const nome of COLECOES) {
    const lista = catalogo[nome] === undefined ? [] : catalogo[nome];
    if (!Array.isArray(lista)) { err(nome, nome, "coleção deveria ser uma lista"); porColecao[nome] = new Map(); continue; }
    const mapa = new Map();
    for (const item of lista) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        err(nome, "id", "entrada inválida na coleção " + nome); continue;
      }
      if (typeof item.id !== "string" || !ID_RE.test(item.id))
        err(item.id ?? nome, "id", "id inválido (estável, sem tradução): " + String(item.id));
      else if (mapa.has(item.id))
        err(item.id, "id", "id duplicado na coleção " + nome + ": " + item.id);
      else mapa.set(item.id, item);
      for (const campo of CAMPOS_PROGRESSO)
        if (campo in item)
          err(item.id ?? nome, campo, "progresso salvo não entra no catálogo imutável: campo " + campo);
    }
    porColecao[nome] = mapa;
  }

  const efeitosConhecidos = new Set(
    porColecao.efeitos.size ? [...porColecao.efeitos.keys()] : EXPANSAO_EFEITOS_CONHECIDOS);
  const ref = (colecao, donoId, campo, alvo, obrigatorio) => {
    if (alvo === undefined || alvo === null) {
      if (obrigatorio) err(donoId, campo, "referência obrigatória ausente: " + campo);
      return;
    }
    if (!porColecao[colecao].has(alvo))
      err(donoId, campo, "referência inexistente em " + campo + ": " + String(alvo));
  };
  const refLista = (colecao, donoId, campo, alvos) => {
    if (alvos === undefined || alvos === null) return;
    if (!Array.isArray(alvos)) { err(donoId, campo, campo + " deveria ser uma lista de ids"); return; }
    for (const alvo of alvos) ref(colecao, donoId, campo, alvo, false);
  };

  // região → clima
  for (const r of porColecao.regioes.values()) refLista("climas", r.id, "climas", r.climas);
  // encontro → região/clima/espécie/item
  for (const e of porColecao.encontros.values()) {
    ref("regioes", e.id, "regiao", e.regiao, false);
    ref("climas", e.id, "clima", e.clima, false);
    ref("especies", e.id, "especie", e.especie, true);
    refLista("itens", e.id, "itens", e.itens);
    if (e.regiao && e.clima) {
      const regiao = porColecao.regioes.get(e.regiao);
      if (regiao && Array.isArray(regiao.climas) && regiao.climas.length &&
          !regiao.climas.includes(e.clima))
        err(e.id, "clima", "clima " + e.clima + " não ocorre na região " + e.regiao);
    }
  }
  // espécie → item (drops)
  for (const s of porColecao.especies.values()) refLista("itens", s.id, "itens", s.itens);
  // habilidade → efeito
  for (const h of porColecao.habilidades.values()) {
    if (h.efeito !== undefined && h.efeito !== null && !efeitosConhecidos.has(h.efeito))
      err(h.id, "efeito", "efeito desconhecido: " + String(h.efeito));
  }
  // ação → habilidade → efeito → apresentação → ajuda (+ pré-requisitos)
  for (const a of porColecao.acoes.values()) {
    ref("habilidades", a.id, "habilidade", a.habilidade, false);
    if (a.efeito !== undefined && a.efeito !== null && !efeitosConhecidos.has(a.efeito))
      err(a.id, "efeito", "efeito desconhecido: " + String(a.efeito));
    for (const campo of ["apresentacao", "ajuda"])
      if (a[campo] !== undefined && a[campo] !== null && typeof a[campo] !== "string")
        err(a.id, campo, campo + " deveria ser texto (id/chave de apresentação ou ajuda)");
    refLista("acoes", a.id, "preRequisitos", a.preRequisitos);
  }
  // ciclo de pré-requisitos (DFS com pilha)
  const estado = new Map(); // 0=visitando, 1=pronto
  const visitar = (id, caminho) => {
    if (estado.get(id) === 1) return;
    if (estado.get(id) === 0) {
      err(id, "preRequisitos", "ciclo de pré-requisitos: " + [...caminho, id].join(" → "));
      return;
    }
    estado.set(id, 0);
    const acao = porColecao.acoes.get(id);
    for (const pre of (acao && acao.preRequisitos) || [])
      if (porColecao.acoes.has(pre)) visitar(pre, [...caminho, id]);
    estado.set(id, 1);
  };
  for (const id of porColecao.acoes.keys()) visitar(id, []);

  // item exclusivo não pode ser compartilhado (marcado ou com 2+ donos)
  /** @type {Map<string, string[]>} */
  const donosDoItem = new Map();
  const registrarDono = (itemId, dono) => {
    if (!donosDoItem.has(itemId)) donosDoItem.set(itemId, []);
    donosDoItem.get(itemId).push(dono);
  };
  for (const s of porColecao.especies.values())
    for (const itemId of s.itens || []) registrarDono(itemId, "especie:" + s.id);
  for (const e of porColecao.encontros.values())
    for (const itemId of e.itens || []) registrarDono(itemId, "encontro:" + e.id);
  for (const item of porColecao.itens.values()) {
    if (!item.exclusivo) continue;
    const donos = donosDoItem.get(item.id) || [];
    if (item.compartilhado === true || donos.length > 1)
      err(item.id, "exclusivo",
        "item exclusivo compartilhado: " + item.id + " (" + (donos.join(", ") || "compartilhado") + ")");
  }

  errors.sort((a, b) => (a.id + a.campo).localeCompare(b.id + b.campo));
  return { ok: errors.length === 0, errors };
}

/**
 * Adapta os dados antigos (extração canônica solo) ao contrato, sem
 * renomear nenhum identificador: espécies/itens/encontros existentes
 * entram como estão; clima/apresentação/ajuda ausentes = extensão
 * opcional não usada. Catálogo resultante é imutável (sem progresso).
 * @param {any} solo parseSoloData() de server/campaign.js
 */
export function adaptLegacyCatalog(solo) {
  const itensDeLoot = (pool) => {
    /** @type {Record<string, string[]>} */
    const porEspecie = {};
    for (const [foe, byRarity] of Object.entries(pool || {})) {
      const ids = new Set();
      for (const lista of Object.values(byRarity || {}))
        for (const id of lista || []) ids.add(id);
      porEspecie[foe] = [...ids].sort();
    }
    return porEspecie;
  };
  const loot = { ...itensDeLoot(solo.costaLoot), ...itensDeLoot(solo.minasLoot) };
  const itemIds = new Set((solo.items || []).map((/** @type {any} */ i) => i.id));
  return {
    versao: 1,
    regioes: [
      { id: "vila", nome: "Pedraverde e arredores" },
      { id: "cripta", nome: "Cripta Sombria" },
      { id: "costa_do_naufragio", nome: "Costa do Naufrágio" },
      { id: "minas_de_brasa", nome: "Minas de Brasa" },
      { id: "coracao_da_mina", nome: "Coração da Mina" },
    ],
    climas: [],
    especies: Object.entries(solo.enemies || {}).map(([id, e]) => ({
      id, nome: e.name,
      // drops legados podem citar consumíveis fora de ITEMS_TIER2
      // (elixir_mp/pocao_maior): só referências do catálogo entram.
      itens: (loot[id] || []).filter((itemId) => itemIds.has(itemId)),
    })),
    itens: (solo.items || []).map((/** @type {any} */ i) => ({ id: i.id, nome: i.name })),
    encontros: [
      ...Object.entries(solo.costaEncounters || {}).map(([id, e]) => ({
        id, regiao: "costa_do_naufragio", especie: e.enemy })),
      ...Object.entries(solo.minasEncounters || {}).flatMap(([id, e]) =>
        (e.foes || []).map((/** @type {any} */ f, i) => ({
          id: id + (i ? "_" + i : ""), regiao: "minas_de_brasa", especie: f.enemy }))),
    ],
    habilidades: [],
    acoes: [],
    efeitos: EXPANSAO_EFEITOS_CONHECIDOS.map((id) => ({ id })),
  };
}
