// @ts-check
// Expansão prompt 04: defaults/migração/backup/capacidade do save.
// Donos: campanha=clima/pistas; jogador=ajuda/coleção/árvore.
// Doc completa: docs/expansao/SAVE-E-COOP.md
export const EXPANSAO_SAVE_VERSAO = 1;
export const EXPANSAO_CAPACIDADE = "expansao-ordem-v1";
const expansaoIsObj = (/** @type {any} */ v) => !!v && typeof v === "object" && !Array.isArray(v);
const expansaoClone = (/** @type {any} */ v) => JSON.parse(JSON.stringify(v));
export function expansaoCampanhaDefaults() {
  return { clima: { atual: null }, pistas: {} };
}
export function expansaoJogadorDefaults() {
  return { ajuda: { vistas: {} }, colecao: {}, arvore: { pontos: 0, nos: {} } };
}
export function expansaoDefaults() {
  return { versao: EXPANSAO_SAVE_VERSAO,
    campanha: expansaoCampanhaDefaults(), jogador: expansaoJogadorDefaults() };
}
/** @param {any} value */
export function expansaoSanitize(value) {
  if (!expansaoIsObj(value)) return expansaoDefaults();
  const out = { ...expansaoClone(value), versao: EXPANSAO_SAVE_VERSAO,
    campanha: expansaoCampanhaDefaults(), jogador: expansaoJogadorDefaults() };
  if (expansaoIsObj(value.campanha)) {
    out.campanha = { ...expansaoClone(value.campanha),
      clima: expansaoIsObj(value.campanha.clima)
        ? { ...expansaoClone(value.campanha.clima),
            atual: typeof value.campanha.clima.atual === "string"
              ? value.campanha.clima.atual : null }
        : { atual: null },
      pistas: expansaoIsObj(value.campanha.pistas) ? expansaoClone(value.campanha.pistas) : {} };
  }
  if (expansaoIsObj(value.jogador)) {
    const j = value.jogador;
    out.jogador = { ...expansaoClone(j),
      ajuda: expansaoIsObj(j.ajuda)
        ? { ...expansaoClone(j.ajuda), vistas: expansaoIsObj(j.ajuda.vistas) ? expansaoClone(j.ajuda.vistas) : {} }
        : { vistas: {} },
      colecao: expansaoIsObj(j.colecao) ? expansaoClone(j.colecao) : {},
      arvore: expansaoIsObj(j.arvore)
        ? { ...expansaoClone(j.arvore),
            pontos: Number.isInteger(j.arvore.pontos) && j.arvore.pontos >= 0 ? j.arvore.pontos : 0,
            nos: expansaoIsObj(j.arvore.nos) ? expansaoClone(j.arvore.nos) : {} }
        : { pontos: 0, nos: {} } };
  }
  return out;
}
/** @param {any} value @returns {{ok:boolean, errors:string[]}} */
export function expansaoValidate(value) {
  if (value === undefined) return { ok: true, errors: [] };
  if (!expansaoIsObj(value)) return { ok: false, errors: ["expansao deveria ser um objeto"] };
  const errors = [];
  if (value.versao !== undefined &&
      (!Number.isInteger(value.versao) || value.versao < 1 || value.versao > EXPANSAO_SAVE_VERSAO))
    errors.push("expansao.versao inválida: " + String(value.versao));
  const mapa = (/** @type {any} */ v, /** @type {string} */ campo) => {
    if (v !== undefined && !expansaoIsObj(v)) errors.push(campo + " deveria ser um objeto");
  };
  if (value.campanha !== undefined) {
    if (!expansaoIsObj(value.campanha)) errors.push("expansao.campanha deveria ser um objeto");
    else {
      if (value.campanha.clima !== undefined) {
        if (!expansaoIsObj(value.campanha.clima)) errors.push("expansao.campanha.clima deveria ser um objeto");
        else if (value.campanha.clima.atual !== undefined && value.campanha.clima.atual !== null &&
                 typeof value.campanha.clima.atual !== "string")
          errors.push("expansao.campanha.clima.atual deveria ser texto ou nulo");
      }
      mapa(value.campanha.pistas, "expansao.campanha.pistas");
    }
  }
  if (value.jogador !== undefined) {
    if (!expansaoIsObj(value.jogador)) errors.push("expansao.jogador deveria ser um objeto");
    else {
      if (value.jogador.ajuda !== undefined) {
        if (!expansaoIsObj(value.jogador.ajuda)) errors.push("expansao.jogador.ajuda deveria ser um objeto");
        else mapa(value.jogador.ajuda.vistas, "expansao.jogador.ajuda.vistas");
      }
      mapa(value.jogador.colecao, "expansao.jogador.colecao");
      if (value.jogador.arvore !== undefined) {
        if (!expansaoIsObj(value.jogador.arvore)) errors.push("expansao.jogador.arvore deveria ser um objeto");
        else {
          if (value.jogador.arvore.pontos !== undefined &&
              (!Number.isInteger(value.jogador.arvore.pontos) || value.jogador.arvore.pontos < 0))
            errors.push("expansao.jogador.arvore.pontos inválido");
          mapa(value.jogador.arvore.nos, "expansao.jogador.arvore.nos");
        }
      }
    }
  }
  return { ok: errors.length === 0, errors };
}
/** Migração em cópia, idempotente. @param {any} payload */
export function migrateExpansaoSave(payload) {
  const copia = expansaoClone(payload || {});
  copia.expansao = expansaoSanitize(copia.expansao);
  return copia;
}
/** NG+: permanente do jogador fica; campanha reseta. @param {any} expansao */
export function expansaoNgPlusReset(expansao) {
  return { ...expansaoSanitize(expansao), campanha: expansaoCampanhaDefaults() };
}
/**
 * Escrita com backup: valida antes, rotaciona cópia boa p/ .bak1,
 * grava e relê. Falha antes = cópia boa; depois = novo íntegro/backup.
 * @param {{get:(k:string)=>any,set:(k:string,v:any)=>void}} storage
 * @param {string} key @param {any} value @param {(v:any)=>boolean} validate
 * @returns {{ok:boolean, error?:string, recovered?:boolean}}
 */
export function writeSaveWithBackup(storage, key, value, validate) {
  let valido = false;
  try { valido = !!validate(value); } catch { valido = false; }
  if (!valido) return { ok: false, error: "candidato inválido; nada foi gravado" };
  const anterior = storage.get(key);
  try {
    if (anterior !== null && anterior !== undefined) {
      let anteriorOk = false;
      try { anteriorOk = !!validate(anterior); } catch { anteriorOk = false; }
      if (anteriorOk) storage.set(key + ".bak1", anterior);
    }
    storage.set(key, value);
  } catch (e) {
    let pousou = null;
    try { pousou = storage.get(key); } catch { /* sem leitura */ }
    if (pousou === value) return { ok: true, recovered: true };
    return { ok: false, error: String((e && e.message) || e), recovered: true };
  }
  let relido = null;
  try { relido = storage.get(key); } catch { /* verificação é extra */ }
  if (relido !== null && relido !== value)
    return { ok: false, error: "releitura divergiu do gravado", recovered: true };
  return { ok: true };
}
/**
 * Capacidade do par antes de habilitar regras novas; par antigo
 * mantém coop base. Protocolo/digest divergentes: recusa segura.
 * @param {any} ctx @returns {{enabled:boolean, recusarPar:boolean, motivo:string}}
 */
export function expansaoCoopCapability(ctx) {
  const c = ctx || {};
  if (c.clientProtocol !== undefined && c.serverProtocol !== undefined &&
      c.clientProtocol !== c.serverProtocol)
    return { enabled: false, recusarPar: true, motivo: "protocolo divergente" };
  if (c.clientDigest && c.serverDigest && c.clientDigest !== c.serverDigest)
    return { enabled: false, recusarPar: true, motivo: "digest do mundo divergente" };
  const tem = (/** @type {any} */ lista) => Array.isArray(lista) && lista.includes(EXPANSAO_CAPACIDADE);
  if (!tem(c.clientCapabilities))
    return { enabled: false, recusarPar: false, motivo: "cliente sem capacidade da expansão" };
  if (!tem(c.serverCapabilities))
    return { enabled: false, recusarPar: false, motivo: "servidor sem capacidade da expansão" };
  return { enabled: true, recusarPar: false, motivo: "capacidade presente nos dois lados" };
}
