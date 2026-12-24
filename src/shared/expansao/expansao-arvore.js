// @ts-check
// Expansão 09-17: árvore global (especializações), motor de classe e
// as cinco classes (Cavaleiro 11, demais 13-16, equilíbrio 17). Regras puras/determinísticas; apresentação não decide.
// Estado persistido: expansao.jogador.arvore {pontos, nos, especs,
// classe:{pontos, marcos:[], ramos:[], passivas:[], equipadas:[]}}.
// Talentos antigos (poder/vital/arcano/guarda 0-3) e efeitos intactos.
const clone = (/** @type {any} */ v) => JSON.parse(JSON.stringify(v));
export const ESPECS_GLOBAIS = [
  { id: "impulso", raiz: "poder", nome: "Impulso", texto: "Primeiro ataque básico +3 de dano bruto." },
  { id: "ruptura", raiz: "poder", nome: "Ruptura", texto: "Após quebrar a guarda inimiga, o próximo básico +4." },
  { id: "folego", raiz: "vital", nome: "Fôlego", texto: "Primeira poção da batalha cura +50%." },
  { id: "tenacidade", raiz: "vital", nome: "Tenacidade", texto: "Com vida baixa (≤35%), o primeiro dano recebido −30%." },
  { id: "reserva", raiz: "arcano", nome: "Reserva", texto: "Primeira defesa bem-sucedida recupera 3 MP." },
  { id: "economia", raiz: "arcano", nome: "Economia", texto: "Primeira ativa custa −2 MP (mínimo 1)." },
  { id: "postura", raiz: "guarda", nome: "Postura", texto: "Primeiro impacto recebido −30%." },
  { id: "retomada", raiz: "guarda", nome: "Retomada", texto: "Primeiro estado negativo dura 1 turno a menos (mín. 1)." },
];
const especDe = (/** @type {string} */ id) => ESPECS_GLOBAIS.find(e => e.id === id) || null;
/** Saneia a árvore persistida contra os talentos reais (servidor/Core).
 *  @param {any} arvore @param {any} talents */
export function arvoreSanear(arvore, talents) {
  const a = arvore && typeof arvore === "object" ? clone(arvore) : {};
  a.pontos = Number.isInteger(a.pontos) && a.pontos >= 0 ? a.pontos : 0;
  if (!a.nos || typeof a.nos !== "object") a.nos = {};
  const raizes = new Set(); const especs = [];
  for (const id of Array.isArray(a.especs) ? a.especs : []) {
    const e = especDe(id);
    if (!e || raizes.has(e.raiz) || especs.length >= 2) continue;
    if (talents && (talents[e.raiz] || 0) < 1) continue;
    raizes.add(e.raiz); especs.push(id);
  }
  a.especs = especs;
  return a;
}
/** Validação estrita p/ servidor: recusa estado adulterado.
 *  @param {{talents?:any, talentPts?:number, arvore?:any}} s */
export function arvoreValidarGlobal(s) {
  const erros = [];
  if (!Number.isInteger(s.talentPts) || s.talentPts < 0) erros.push("pontos globais negativos/inválidos");
  for (const raiz of ["poder", "vital", "arcano", "guarda"]) {
    const n = (s.talents || {})[raiz] || 0;
    if (!Number.isInteger(n) || n < 0 || n > 3) erros.push("talento " + raiz + " inválido");
  }
  const especs = (s.arvore && s.arvore.especs) || [];
  if (especs.length > 2) erros.push("mais de duas especializações equipadas");
  const raizes = especs.map((/** @type {string} */ id) => especDe(id)?.raiz);
  if (raizes.some((/** @type {any} */ r) => !r)) erros.push("especialização desconhecida");
  if (new Set(raizes).size !== raizes.length) erros.push("duas especializações da mesma raiz");
  for (const id of especs) {
    const e = especDe(id);
    if (e && ((s.talents || {})[e.raiz] || 0) < 1) erros.push(id + " sem pré-requisito");
  }
  return { ok: erros.length === 0, erros };
}
/** Prévia reversível de equipar: não muta. @param {any} s @param {string} id */
export function arvorePreviaEspec(s, id) {
  const e = especDe(id);
  if (!e) return { ok: false, erro: "especialização desconhecida" };
  const copia = clone(s); copia.arvore = arvoreSanear(copia.arvore, copia.talents);
  const r = arvoreEquiparEspec(copia, id);
  return { ...r, antes: "Sem " + e.nome + ".", depois: e.nome + ": " + e.texto,
    equipadas: copia.arvore.especs };
}
/** Equipa especialização (sem custo: direito vem do investimento na raiz).
 *  @param {any} s @param {string} id */
export function arvoreEquiparEspec(s, id) {
  const e = especDe(id);
  if (!e) return { ok: false, erro: "especialização desconhecida" };
  s.arvore = arvoreSanear(s.arvore, s.talents);
  if (s.arvore.especs.includes(id)) return { ok: true, jaEquipada: true };
  if ((s.talents?.[e.raiz] || 0) < 1)
    return { ok: false, erro: "invista 1 ponto em " + e.raiz + " para liberar" };
  if (s.arvore.especs.some((/** @type {string} */ x) => especDe(x)?.raiz === e.raiz))
    return { ok: false, erro: "uma especialização por raiz" };
  if (s.arvore.especs.length >= 2)
    return { ok: false, erro: "máximo de duas especializações equipadas" };
  s.arvore.especs.push(id);
  return { ok: true, equipadas: s.arvore.especs.slice() };
}
/** @param {any} s @param {string} id */
export function arvoreDesequiparEspec(s, id) {
  s.arvore = arvoreSanear(s.arvore, s.talents);
  s.arvore.especs = s.arvore.especs.filter((/** @type {string} */ x) => x !== id);
  return { ok: true, equipadas: s.arvore.especs.slice() };
}
/** Prévia de reembolso de uma raiz: dependentes que saem junto.
 *  @param {any} s @param {string} raiz */
export function arvorePreviaReembolsoGlobal(s, raiz) {
  const nivel = (s.talents || {})[raiz] || 0;
  if (!nivel) return { ok: false, erro: "sem investimento em " + raiz };
  const dependentes = ((s.arvore && s.arvore.especs) || [])
    .filter((/** @type {string} */ id) => especDe(id)?.raiz === raiz);
  return { ok: true, raiz, pontosDevolvidos: nivel, dependentes,
    texto: "Devolve " + nivel + " ponto(s) de " + raiz +
      (dependentes.length ? "; sai junto: " + dependentes.join(", ") : "") +
      ". Pontos de classe não mudam." };
}
/** Reembolso seguro fora de combate; devolve pontos e bônus de atributo
 *  é responsabilidade do chamador via `atributos` retornado.
 *  @param {any} s @param {string} raiz @param {{emCombate?:boolean}} [ctx] */
export function arvoreReembolsarGlobal(s, raiz, ctx) {
  if (ctx && ctx.emCombate) return { ok: false, erro: "reembolso só fora de combate" };
  const prev = arvorePreviaReembolsoGlobal(s, raiz);
  if (!prev.ok) return prev;
  const nivel = s.talents[raiz];
  s.talents[raiz] = 0;
  s.talentPts = Math.max(0, (s.talentPts || 0)) + nivel;
  s.arvore = arvoreSanear(s.arvore, s.talents);
  const atributos = { poder: { atk: -nivel }, vital: { maxHp: -4 * nivel },
    arcano: { maxMp: -2 * nivel }, guarda: { def: -nivel } }[raiz] || {};
  return { ok: true, pontosDevolvidos: nivel, dependentes: prev.dependentes, atributos };
}
// ---- Efeitos em batalha (uso = flags por batalha, mutadas) ----
const tem = (/** @type {string[]} */ especs, /** @type {string} */ id) =>
  Array.isArray(especs) && especs.includes(id);
/** Bônus bruto do ataque básico. @param {string[]} especs @param {any} uso */
export function arvoreBonusBasico(especs, uso) {
  let bonus = 0;
  if (tem(especs, "impulso") && !uso.impulso) { uso.impulso = true; bonus += 3; }
  if (tem(especs, "ruptura") && uso.guardaQuebrada) { uso.guardaQuebrada = false; bonus += 4; }
  return bonus;
}
/** Custo da ativa com Economia (piso 1). @param {number} custo
 *  @param {string[]} especs @param {any} uso */
export function arvoreCustoAtiva(custo, especs, uso) {
  if (tem(especs, "economia") && !uso.economia) {
    uso.economia = true;
    return Math.max(1, custo - 2);
  }
  return custo;
}
/** Cura da poção com Fôlego. @param {number} cura @param {string[]} especs @param {any} uso */
export function arvoreCuraPocao(cura, especs, uso) {
  if (tem(especs, "folego") && !uso.folego) { uso.folego = true; return Math.round(cura * 1.5); }
  return cura;
}
/** Dano recebido com Postura/Tenacidade (uma redução, a maior aplicável).
 *  @param {number} dmg @param {string[]} especs @param {any} uso
 *  @param {{hp:number, maxHp:number}} alvo */
export function arvoreDanoRecebido(dmg, especs, uso, alvo) {
  if (dmg <= 0) return dmg;
  const vidaBaixa = alvo.hp <= alvo.maxHp * 0.35;
  if (tem(especs, "postura") && !uso.postura) { uso.postura = true; return Math.max(1, Math.floor(dmg * 0.7)); }
  if (tem(especs, "tenacidade") && vidaBaixa && !uso.tenacidade) {
    uso.tenacidade = true; return Math.max(1, Math.floor(dmg * 0.7));
  }
  return dmg;
}
/** MP da Reserva após defesa bem-sucedida. @param {string[]} especs @param {any} uso */
export function arvoreMpReserva(especs, uso) {
  if (tem(especs, "reserva") && !uso.reserva) { uso.reserva = true; return 3; }
  return 0;
}
/** Duração de estado negativo com Retomada. @param {number} dur
 *  @param {string[]} especs @param {any} uso */
export function arvoreDuracaoEstado(dur, especs, uso) {
  if (tem(especs, "retomada") && !uso.retomada && dur > 1) { uso.retomada = true; return dur - 1; }
  return dur;
}
// ---- Motor da árvore de classe (10) ----
// Marcos reais: as duas conquistas regionais do Cap. II (Fragmentos),
// em qualquer ordem — os próximos níveis não são garantidos até o fim
// do II para todo jogador, então marco regional é a fonte. Cada marco
// credita 1 ponto de classe (retroativo, uma vez) e libera a escolha
// de um ramo; passiva custa 1 ponto, até 2 equipadas. Catálogo por
// classe é injetado (Cavaleiro no 11; demais classes sem catálogo =
// prévia honesta, nenhum botão vazio).
export const MARCOS_CLASSE = ["fragmento_da_mare", "fragmento_da_brasa"];
/** @param {any} s estado com .arvore */
export function arvoreClasseEstado(s) {
  if (!s.arvore || typeof s.arvore !== "object") s.arvore = {};
  const c = s.arvore.classe && typeof s.arvore.classe === "object" ? s.arvore.classe : {};
  c.pontos = Number.isInteger(c.pontos) && c.pontos >= 0 ? c.pontos : 0;
  for (const k of ["marcos", "ramos", "passivas", "equipadas"])
    if (!Array.isArray(c[k])) c[k] = [];
  s.arvore.classe = c;
  return c;
}
/** Credita marcos feitos (retroativo, idempotente).
 *  @param {any} s @param {string[]} marcosFeitos */
export function arvoreCreditarMarcos(s, marcosFeitos) {
  const c = arvoreClasseEstado(s);
  let creditados = 0;
  for (const m of MARCOS_CLASSE)
    if ((marcosFeitos || []).includes(m) && !c.marcos.includes(m)) {
      c.marcos.push(m); c.pontos++; creditados++;
    }
  return { ok: true, creditados, pontos: c.pontos };
}
const ramosDe = (/** @type {any} */ catalogo, /** @type {string} */ classId) =>
  (catalogo && catalogo[classId] && catalogo[classId].ramos) || null;
/** Escolhe ramo desbloqueado por marco. @param {any} s @param {string} classId
 *  @param {string} ramoId @param {any} catalogo */
export function arvoreEscolherRamo(s, classId, ramoId, catalogo) {
  const ramos = ramosDe(catalogo, classId);
  if (!ramos) return { ok: false, erro: "árvore desta classe ainda em preparação" };
  const ramo = ramos.find((/** @type {any} */ r) => r.id === ramoId);
  if (!ramo) return { ok: false, erro: "ramo desconhecido para esta classe" };
  const c = arvoreClasseEstado(s);
  if (c.ramos.includes(ramoId)) return { ok: true, jaEscolhido: true };
  if (c.ramos.length >= c.marcos.length)
    return { ok: false, erro: "complete uma conquista regional (Fragmento) para liberar um ramo" };
  c.ramos.push(ramoId);
  return { ok: true, ramos: c.ramos.slice(), ativa: ramo.ativa };
}
/** Compra+equipa passiva (1 ponto, máx. 2 equipadas, fora de combate).
 *  @param {any} s @param {string} classId @param {string} passivaId
 *  @param {any} catalogo @param {{emCombate?:boolean}} [ctx] */
export function arvoreComprarPassiva(s, classId, passivaId, catalogo, ctx) {
  if (ctx && ctx.emCombate) return { ok: false, erro: "troca de passiva só fora de combate" };
  const ramos = ramosDe(catalogo, classId);
  if (!ramos) return { ok: false, erro: "árvore desta classe ainda em preparação" };
  const c = arvoreClasseEstado(s);
  const ramo = ramos.find((/** @type {any} */ r) => r.passivas.includes(passivaId));
  if (!ramo) return { ok: false, erro: "passiva desconhecida para esta classe" };
  if (!c.ramos.includes(ramo.id)) return { ok: false, erro: "desbloqueie o ramo " + ramo.id + " antes" };
  if (c.passivas.includes(passivaId)) {
    if (!c.equipadas.includes(passivaId) && c.equipadas.length < 2) c.equipadas.push(passivaId);
    return { ok: true, equipadas: c.equipadas.slice() };
  }
  if (c.pontos < 1) return { ok: false, erro: "sem ponto de classe" };
  if (c.equipadas.length >= 2) return { ok: false, erro: "máximo de duas passivas equipadas" };
  c.pontos--; c.passivas.push(passivaId); c.equipadas.push(passivaId);
  return { ok: true, pontos: c.pontos, equipadas: c.equipadas.slice() };
}
/** @param {any} s @param {string} passivaId @param {{emCombate?:boolean}} [ctx] */
export function arvoreDesequiparPassiva(s, passivaId, ctx) {
  if (ctx && ctx.emCombate) return { ok: false, erro: "troca de passiva só fora de combate" };
  const c = arvoreClasseEstado(s);
  c.equipadas = c.equipadas.filter((/** @type {string} */ x) => x !== passivaId);
  return { ok: true, equipadas: c.equipadas.slice() };
}
/** Reembolso de classe: devolve pontos das passivas, desequipa.
 *  @param {any} s @param {{emCombate?:boolean}} [ctx] */
export function arvoreReembolsarClasse(s, ctx) {
  if (ctx && ctx.emCombate) return { ok: false, erro: "reembolso só fora de combate" };
  const c = arvoreClasseEstado(s);
  const devolvidos = c.passivas.length;
  c.pontos += devolvidos; c.passivas = []; c.equipadas = [];
  return { ok: true, pontosDevolvidos: devolvidos, pontos: c.pontos };
}
/** Validação estrita p/ servidor. @param {any} s @param {string} classId
 *  @param {string[]} marcosFeitos @param {any} catalogo */
export function arvoreValidarClasse(s, classId, marcosFeitos, catalogo) {
  const erros = [];
  const c = arvoreClasseEstado(clone(s));
  const marcosReais = MARCOS_CLASSE.filter(m => (marcosFeitos || []).includes(m));
  if (c.marcos.some((/** @type {string} */ m) => !marcosReais.includes(m)))
    erros.push("marco creditado sem conquista regional");
  if (c.pontos + c.passivas.length > marcosReais.length)
    erros.push("pontos de classe acima dos marcos");
  if (c.ramos.length > marcosReais.length) erros.push("ramos acima dos marcos");
  const ramos = ramosDe(catalogo, classId) || [];
  for (const r of c.ramos)
    if (!ramos.some((/** @type {any} */ x) => x.id === r)) erros.push("ramo de outra classe: " + r);
  for (const p of c.passivas) {
    const ramo = ramos.find((/** @type {any} */ x) => x.passivas.includes(p));
    if (!ramo || !c.ramos.includes(ramo.id)) erros.push("passiva sem ramo: " + p);
  }
  if (c.equipadas.length > 2) erros.push("mais de duas passivas equipadas");
  return { ok: erros.length === 0, erros };
}
/** Saneamento autoritativo (servidor): corta o que não tem direito.
 *  @param {any} classe @param {string} classId @param {string[]} marcosFeitos
 *  @param {any} catalogo */
export function arvoreSanearClasse(classe, classId, marcosFeitos, catalogo) {
  const s = { arvore: { classe: clone(classe || {}) } };
  const c = arvoreClasseEstado(s);
  c.marcos = c.marcos.filter((/** @type {string} */ m) =>
    MARCOS_CLASSE.includes(m) && (marcosFeitos || []).includes(m));
  const ramos = ramosDe(catalogo, classId) || [];
  c.ramos = c.ramos.filter((/** @type {string} */ r) =>
    ramos.some((/** @type {any} */ x) => x.id === r)).slice(0, c.marcos.length);
  c.passivas = c.passivas.filter((/** @type {string} */ p) => {
    const ramo = ramos.find((/** @type {any} */ x) => x.passivas.includes(p));
    return ramo && c.ramos.includes(ramo.id);
  });
  c.equipadas = c.equipadas.filter((/** @type {string} */ p) => c.passivas.includes(p)).slice(0, 2);
  c.pontos = Math.min(c.pontos, Math.max(0, c.marcos.length - c.passivas.length));
  return c;
}
/** Prévia da árvore de classe sem consumir. @param {any} s
 *  @param {string} classId @param {any} catalogo */
export function arvorePreviaClasse(s, classId, catalogo) {
  const copia = clone(s);
  const c = arvoreClasseEstado(copia);
  const ramos = ramosDe(catalogo, classId);
  return { pontos: c.pontos, marcos: c.marcos.slice(),
    ramos: (ramos || []).map((/** @type {any} */ r) => ({ id: r.id, ativa: r.ativa,
      passivas: r.passivas.slice(), escolhido: c.ramos.includes(r.id),
      desbloqueavel: !c.ramos.includes(r.id) && c.ramos.length < c.marcos.length })) };
}
/** Treino isolado de classe: resolvedor real em cópia, sem tocar
 *  progresso/recompensas/save. @param {any} estado @param {string} acao
 *  @param {Function} resolver @param {Function} rngFactory */
export function arvoreTreinoClasse(estado, acao, resolver, rngFactory) {
  const copia = clone(estado);
  const r = resolver(copia, { actorId: "kael", type: "battle.action",
    payload: { action: acao, target: 0 } }, rngFactory());
  return { ok: !!(r && r.ok), eventos: (r && r.events) || [], estadoTreino: copia };
}
// ---- Ativas novas por classe (11, 13-16): assinatura existente +
// 2 novas por ramo, 4 passivas. Comparado ao básico (ATK+0..3, 0 MP,
// devolve 1 MP): cada ativa troca o turno/MP por efeito que o básico
// não faz (negar impacto, abrir janela, mover, marcar, limpar...).
export const ATIVAS_CLASSE = {
  muralha: { id: "muralha", classe: "cavaleiro", nome: "Muralha", mp: 3, recarga: 2, icone: "escudo",
    alvo: "usuário ou aliado vivo", alcance: "— (sem contato)",
    inicio: "imediato, no turno do Cavaleiro",
    duracao: "até o próximo ataque elegível ou o fim do turno inimigo",
    consumo: "consumida pelo primeiro impacto; não acumula com Proteger/Defender (vale a maior redução, uma só)",
    limite: "uma Muralha por alvo; recarga de 2 turnos completos",
    aviso: "Escudo de bronze erguido sobre o alvo.", reducao: 0.5 },
  quebra_guarda: { id: "quebra_guarda", classe: "cavaleiro", nome: "Quebra-Guarda", mp: 3, recarga: 1, icone: "faisca",
    alvo: "inimigo engajado", alcance: "contato (distância 0)",
    inicio: "imediato, golpe adjacente de 0,8×ATK",
    duracao: "vulnerabilidade até ser consumida ou o fim do próximo turno do jogador",
    consumo: "o próximo dano sofrido pelo alvo é +30% e consome a abertura",
    limite: "uma abertura por alvo; recarga de 1 turno completo",
    aviso: "Fissura no escudo do alvo: a guarda abriu." },
  passo_recuado: { id: "passo_recuado", classe: "patrulheiro", nome: "Passo Recuado", mp: 2, recarga: 2, icone: "passo",
    alvo: "inimigo vivo (referência do passo)", alcance: "distância 0-2",
    inicio: "imediato: distância +1 no modelo real (máx. 2)",
    duracao: "a nova distância vale até o inimigo avançar; no limite, guarda breve até o próximo impacto",
    consumo: "guarda breve (se encurralado) consumida pelo primeiro impacto, -30%",
    limite: "não passa da distância 2; recarga de 2 turnos completos",
    aviso: "Folhas levantadas: o Patrulheiro sai do engajamento." },
  marca_caca: { id: "marca_caca", classe: "patrulheiro", nome: "Marca da Caça", mp: 3, recarga: 2, icone: "pena",
    alvo: "inimigo vivo", alcance: "distância 0-2",
    inicio: "imediato, sem dano: retículo de pena sobre o alvo",
    duracao: "até o primeiro acerto da equipe ou 2 turnos (Perseguição: 3)",
    consumo: "o primeiro dano da equipe é +25% e consome a marca",
    limite: "uma marca por alvo; reaplicar renova sem empilhar; recarga de 2 turnos completos",
    aviso: "Retículo de pena: o próximo acerto da equipe é fortalecido." },
  cortina_fumaca: { id: "cortina_fumaca", classe: "ladino", nome: "Cortina de Fumaça", mp: 3, recarga: 2, icone: "fumaca",
    alvo: "usuário", alcance: "— (sem contato)",
    inicio: "imediato: nuvem curta que não oculta alvo nem intenção inimiga",
    duracao: "redução até o próximo impacto; abordagem até o próximo golpe do Ladino",
    consumo: "primeiro impacto -40% consome a fumaça; próximo golpe +15% consome a abordagem",
    limite: "uma cortina por vez; recarga de 2 turnos completos",
    aviso: "Nuvem curta: o Ladino some por um instante, a intenção inimiga continua visível." },
  lamina_retorno: { id: "lamina_retorno", classe: "ladino", nome: "Lâmina de Retorno", mp: 3, recarga: 1, icone: "lamina",
    alvo: "inimigo vivo", alcance: "arremesso curto (distância 0-1)",
    inicio: "imediato, golpe de 0,9×ATK com rastro curvo",
    duracao: "instantâneo; consulta o veneno antes do acerto sem disparar pulso extra",
    consumo: "+30% contra alvo envenenado; não consome nem renova o veneno",
    limite: "recarga de 1 turno completo",
    aviso: "Rastro curvo: a lâmina volta à mão do Ladino." },
  laco_gelo: { id: "laco_gelo", classe: "mago", nome: "Laço de Gelo", mp: 3, recarga: 2, icone: "gelo",
    alvo: "inimigo vivo", alcance: "distância 0-2",
    inicio: "imediato: cristais nos pés, dano moderado de gelo (0,7× magia)",
    duracao: "lentidão por 1 turno reduz o avanço; contra imune ao controle, dano maior (1,1×) sem lentidão",
    consumo: "a lentidão expira ao fim do turno do alvo",
    limite: "recarga de 2 turnos completos",
    aviso: "Cristais nos pés do alvo: o avanço trava." },
  descarga_arcana: { id: "descarga_arcana", classe: "mago", nome: "Descarga Arcana", mp: 3, recarga: 2, icone: "anel",
    alvo: "inimigo vivo", alcance: "distância 0-2",
    inicio: "imediato: anel violeta, dano base 0,6× magia",
    duracao: "instantâneo; antecipa metade do dano restante da própria queimadura",
    consumo: "a parcela antecipada é subtraída dos pulsos futuros (soma = total devido, sem pagar duas vezes); queimadura do parceiro não é consumida",
    limite: "uma antecipação por aplicação de queimadura; recarga de 2 turnos completos",
    aviso: "Anel violeta: a queimadura do próprio Mago explode adiantada." },
  elo_luz: { id: "elo_luz", classe: "clerigo", nome: "Elo de Luz", mp: 3, recarga: 2, icone: "elo",
    alvo: "usuário ou parceiro vivo", alcance: "— (sem contato)",
    inicio: "imediato: fio dourado protege (-35% no próximo impacto)",
    duracao: "proteção até o próximo impacto; limpeza instantânea de um estado removível",
    consumo: "limpa um estado pela prioridade fixa exibida na prévia: atordoamento > congelar/dormir > veneno > queimadura > sangramento > lentidão > enfraquecer > quebrar",
    limite: "não cura nem ressuscita (Resgate continua sendo o caminho); recarga de 2 turnos completos",
    aviso: "Fio dourado: o Elo protege e purifica um estado." },
  selo_aurora: { id: "selo_aurora", classe: "clerigo", nome: "Selo da Aurora", mp: 3, recarga: 2, icone: "selo",
    alvo: "inimigo vivo", alcance: "distância 0-2",
    inicio: "imediato: dano sagrado 0,8× magia (luz) e selo no chão sob o alvo",
    duracao: "selo até o primeiro golpe aliado elegível ou 2 turnos",
    consumo: "o atacante do próximo golpe aliado (inclusive o próprio Bardo) ganha barreira -25%",
    limite: "um selo por alvo; conversão de excesso uma vez por encontro; recarga de 2 turnos completos",
    aviso: "Selo no chão: quem golpear a seguir é protegido pela aurora." },
  verso_calmante: { id: "verso_calmante", classe: "clerigo", nome: "Verso Calmante", mp: 3, recarga: 3, nivel: 8, icone: "elo",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Cura 6 HP/turno por 3 turnos." },
  refrao_protetor: { id: "refrao_protetor", classe: "clerigo", nome: "Refrão Protetor", mp: 4, recarga: 3, nivel: 16, icone: "escudo",
    alvo: "usuário ou parceiro vivo", alcance: "—", inicio: "imediato: refrão ergue barreira (-40%)",
    duracao: "barreira até o próximo impacto; eco até o próximo golpe do alvo",
    consumo: "o próximo golpe do alvo é +50% e consome o eco", limite: "um eco por alvo; recarga de 3 turnos",
    aviso: "Barreira -40%; próximo golpe +50%." },
  nota_desafinada: { id: "nota_desafinada", classe: "clerigo", nome: "Nota Desafinada", mp: 3, recarga: 2, nivel: 8, icone: "faisca",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Dano de som + enfraquecer." },
  vaia_plateia: { id: "vaia_plateia", classe: "clerigo", nome: "Vaia da Plateia", mp: 4, recarga: 3, nivel: 12, icone: "faisca",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Dano em engajados; 30% atordoa." },
  piada_mortal: { id: "piada_mortal", classe: "clerigo", nome: "Piada Mortal", mp: 6, recarga: 4, nivel: 24, icone: "faisca",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "2,2×ATK crítico em enfraquecido/marcado." },
  hino_batalha: { id: "hino_batalha", classe: "clerigo", nome: "Hino de Batalha", mp: 3, recarga: 3, nivel: 8, icone: "elo",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Próximo golpe do alvo é crítico." },
  balada_heroi: { id: "balada_heroi", classe: "clerigo", nome: "Balada do Herói", mp: 4, recarga: 4, nivel: 16, icone: "lamina",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Aliado ganha golpe extra fraco já." },
  encore: { id: "encore", classe: "clerigo", nome: "Encore!", mp: 4, recarga: 4, nivel: 20, icone: "elo",
    alvo: "alvo", alcance: "0-2", inicio: "imediato", duracao: "ver aviso", consumo: "ver aviso", limite: "recarga", aviso: "Repete o espírito da última habilidade." },
};
export const ATIVAS_CAVALEIRO = { muralha: ATIVAS_CLASSE.muralha,
  quebra_guarda: ATIVAS_CLASSE.quebra_guarda };
export const ARVORES_CLASSE = {
  cavaleiro: {
    ramos: [
      { id: "muralha", ativa: "muralha", passivas: ["pes_firmes", "aco_vivo"] },
      { id: "quebra_guarda", ativa: "quebra_guarda", passivas: ["brecha", "replica"] },
    ],
    detalhes: {
      muralha: { nome: "Ramo da Muralha",
        texto: "Ativa Muralha (3 MP, recarga 2): reduz o próximo dano no usuário ou aliado pela metade, sem acumular com Proteger." },
      quebra_guarda: { nome: "Ramo da Quebra-Guarda",
        texto: "Ativa Quebra-Guarda (3 MP, recarga 1): golpe de contato que abre vulnerabilidade (+30% no próximo dano)." },
    },
    passivas: {
      pes_firmes: { nome: "Pés Firmes", texto: "Resiste ao primeiro empurrão/controle da batalha." },
      aco_vivo: { nome: "Aço Vivo", texto: "Ao bloquear (Defender/Muralha), devolve 2 MP, uma vez por batalha." },
      brecha: { nome: "Brecha", texto: "Após Quebra-Guarda, seu próximo ataque básico +4." },
      replica: { nome: "Réplica", texto: "Ao sofrer dano, um contra-ataque reduzido por turno, sem reação de reação." },
    },
  },
  patrulheiro: {
    ramos: [
      { id: "passo_recuado", ativa: "passo_recuado", passivas: ["pe_leve", "respiracao"] },
      { id: "marca_caca", ativa: "marca_caca", passivas: ["olho_vivo", "perseguicao"] },
    ],
    detalhes: {
      passo_recuado: { nome: "Ramo do Passo Recuado",
        texto: "Ativa Passo Recuado (2 MP, recarga 2): distância +1 no modelo real; no limite, guarda breve (-30% no próximo impacto)." },
      marca_caca: { nome: "Ramo da Marca da Caça",
        texto: "Ativa Marca da Caça (3 MP, recarga 2): o primeiro acerto da equipe no alvo é +25% e consome a marca." },
    },
    passivas: {
      pe_leve: { nome: "Pé Leve", texto: "Lentidão penaliza metade no seu ataque básico." },
      respiracao: { nome: "Respiração", texto: "Após Passo Recuado, o próximo Tiro Potente custa -1 MP." },
      olho_vivo: { nome: "Olho Vivo", texto: "Seu acerto contra alvo marcado é crítico: +10% além da marca." },
      perseguicao: { nome: "Perseguição", texto: "Marca não consumida dura 1 turno a mais." },
    },
  },
  ladino: {
    ramos: [
      { id: "cortina_fumaca", ativa: "cortina_fumaca", passivas: ["desvio", "emboscada"] },
      { id: "lamina_retorno", ativa: "lamina_retorno", passivas: ["toxina_lenta", "precisao"] },
    ],
    detalhes: {
      cortina_fumaca: { nome: "Ramo da Cortina de Fumaça",
        texto: "Ativa Cortina de Fumaça (3 MP, recarga 2): próximo impacto -40% e próximo golpe +15%, sem ocultar a intenção inimiga." },
      lamina_retorno: { nome: "Ramo da Lâmina de Retorno",
        texto: "Ativa Lâmina de Retorno (3 MP, recarga 1): arremesso curto 0,9×ATK, +30% contra envenenado sem pulso extra." },
    },
    passivas: {
      desvio: { nome: "Desvio", texto: "Após a fumaça ser consumida, o impacto seguinte também é reduzido (-20%)." },
      emboscada: { nome: "Emboscada", texto: "O golpe ao sair da fumaça é +35% em vez de +15%." },
      toxina_lenta: { nome: "Toxina Lenta", texto: "Lâmina de Retorno prolonga seu próprio veneno em 1 turno, uma vez por aplicação." },
      precisao: { nome: "Precisão", texto: "Lâmina de Retorno +15% contra inimigo ferido (abaixo da metade)." },
    },
  },
  mago: {
    ramos: [
      { id: "laco_gelo", ativa: "laco_gelo", passivas: ["cristal", "concentracao"] },
      { id: "descarga_arcana", ativa: "descarga_arcana", passivas: ["catalisador", "ressonancia"] },
    ],
    detalhes: {
      laco_gelo: { nome: "Ramo do Laço de Gelo",
        texto: "Ativa Laço de Gelo (3 MP, recarga 2): dano de gelo e lentidão por 1 turno; contra imune ao controle, dano maior." },
      descarga_arcana: { nome: "Ramo da Descarga Arcana",
        texto: "Ativa Descarga Arcana (3 MP, recarga 2): antecipa metade da própria queimadura, subtraindo dos pulsos futuros." },
    },
    passivas: {
      cristal: { nome: "Cristal", texto: "Laço de Gelo concede barreira curta (-30% no próximo impacto)." },
      concentracao: { nome: "Concentração", texto: "Após o Laço, o próximo básico de cajado custa -1 MP." },
      catalisador: { nome: "Catalisador", texto: "Ao consumir a própria queimadura na Descarga, recupera 2 MP." },
      ressonancia: { nome: "Ressonância", texto: "Descarga ampliada (1,0× magia) contra alvo sem queimadura." },
    },
  },
  clerigo: {
    ramos: [
      { id: "elo_luz", ativa: "elo_luz", ativas: ["elo_luz", "verso_calmante", "refrao_protetor"], passivas: ["purificacao", "amparo"] },
      { id: "selo_aurora", ativa: "selo_aurora", ativas: ["selo_aurora", "nota_desafinada", "vaia_plateia", "piada_mortal"], passivas: ["alvorada", "misericordia"] },
      { id: "lenda", ativa: "hino_batalha", ativas: ["hino_batalha", "balada_heroi", "encore"], passivas: ["plateia", "virtuose"] },
    ],
    detalhes: {
      elo_luz: { nome: "Ramo da Canção",
        texto: "Elo (marco), Verso Calmante (nv.8), Refrão Protetor (nv.16)." },
      selo_aurora: { nome: "Ramo da Zombaria",
        texto: "Selo (marco), Nota (nv.8), Vaia (nv.12), Piada Mortal (nv.24)." },
      lenda: { nome: "Ramo da Lenda",
        texto: "Hino (nv.8), Balada (nv.16), Encore! (nv.20)." },
    },
    passivas: {
      purificacao: { nome: "Purificação", texto: "Elo protege mais (-50%) quando remove um estado." },
      amparo: { nome: "Amparo", texto: "Elo protege mais (+15%) em alvo com pouca vida (≤35%)." },
      alvorada: { nome: "Alvorada", texto: "Selo da Aurora +25% contra alvo íntegro." },
      misericordia: { nome: "Misericórdia", texto: "Barreira excedente do Selo vira +2 MP, uma vez por encontro." },
      plateia: { nome: "Plateia", texto: "Hino de Batalha também devolve 2 MP ao alvo." },
      virtuose: { nome: "Virtuose", texto: "Balada do Herói e Encore! causam +25% de dano." },
    },
  },
};
/** Erro de uso de ativa nova de classe (Core e servidor). Alvo pode
 *  ser inimigo (com distance) ou aliado, conforme a ativa.
 *  @param {string} skill @param {any} p jogador @param {any} alvo */
export function classeAtivaErro(skill, p, alvo) {
  const at = ATIVAS_CLASSE[skill];
  if (!at) return null;
  if (p.classId !== at.classe) return at.nome + " é de outra classe";
  if (p.ceremony === false || p.classChosen === false)
    return at.nome + " só após a cerimônia de Eldrin";
  const ramoDa = ((ARVORES_CLASSE[at.classe] || {}).ramos || [])
    .find(r => (r.ativas || [r.ativa]).includes(skill));
  if (ramoDa && !(p.ramosClasse || []).includes(ramoDa.id))
    return "desbloqueie o ramo " + at.nome + " com um marco regional";
  if (!ramoDa && !(p.ramosClasse || []).includes(skill))
    return "desbloqueie o ramo " + at.nome + " com um marco regional";
  if (at.nivel && (p.level || 1) < at.nivel)
    return at.nome + " desbloqueia no nível " + at.nivel;
  if (((p.recargas || {})[skill] || 0) > 0) return at.nome + " em recarga";
  if (p.mp < at.mp) return "MP insuficiente para " + at.nome;
  const dist = alvo ? (alvo.distance ?? alvo.distancia ?? 0) : 0;
  const precisaFoe = ["quebra_guarda", "passo_recuado", "marca_caca",
    "lamina_retorno", "laco_gelo", "descarga_arcana", "selo_aurora",
    "nota_desafinada", "vaia_plateia", "piada_mortal", "balada_heroi", "encore"].includes(skill);
  if (precisaFoe && (!alvo || alvo.hp <= 0)) return "Escolha um inimigo vivo.";
  if (skill === "quebra_guarda" && dist !== 0)
    return "Quebra-Guarda exige contato (distância 0).";
  if (skill === "lamina_retorno" && dist > 1)
    return "Lâmina de Retorno é arremesso curto (distância 0-1).";
  if (["muralha", "elo_luz", "verso_calmante", "refrao_protetor", "hino_batalha"].includes(skill) && alvo && alvo.hp <= 0)
    return "Alvo caído não recebe " + at.nome + ".";
  if (skill === "piada_mortal" && alvo && !alvo.marca && !alvo.selo &&
      !alvo.vulneravel && !((alvo.efeitos || {}).enfraquecer > 0))
    return "Piada Mortal exige alvo enfraquecido ou marcado.";
  return null;
}
/** @deprecated alias do 11. @param {string} skill @param {any} p @param {any} alvo */
export function cavaleiroAtivaErro(skill, p, alvo) {
  return classeAtivaErro(skill, p, alvo);
}
/** Prioridade fixa de limpeza do Elo de Luz (exibida na prévia). */
export const ELO_PRIORIDADE = ["atordoamento", "congelar_dormir", "veneno",
  "queimadura", "sangramento", "lentidao", "enfraquecer", "quebrar"];
