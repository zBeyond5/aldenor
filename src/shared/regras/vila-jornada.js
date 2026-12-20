// @ts-check
/** Lote 19 (191–200) B4 Vila/jornada: regras puras, sem DOM.
 * Festival nunca na Lua, canções, Vizinhos, Juramento só título,
 * diário anti-spoiler, conquistas, refúgio cosmético, criança. */
export function festivalDiaOf(dia, luaNoite) {
  const base = dia - ((dia % 7) + 7) % 7 + 5; // 1 a cada 7 ciclos
  return base === luaNoite ? base + 1 : base; // adia 1, nunca Lua
}
export function festivalOf(clock, lua) {
  const c = Math.max(0, Math.floor(clock || 0));
  const dia = Math.floor(c / 300), fase = c % 300;
  const luaNoite = lua && typeof lua.proximaNoite === "number" ? lua.proximaNoite : -99;
  const luaUltima = lua && typeof lua.ultimaNoite === "number" ? lua.ultimaNoite : -99;
  // leva186: adiamento não evapora — última Lua também adia (dia seguinte estável)
  let fest = festivalDiaOf(dia, luaNoite);
  if (festivalDiaOf(dia, luaUltima) === dia) fest = dia;
  else if (fest < dia) fest = festivalDiaOf(dia + 7, luaNoite);
  const ativa = dia === fest && !(lua && luaNoite === dia);
  return { ativa, dia, diaFestival: fest, emDias: Math.max(0, fest - dia),
    aviso: dia === fest - 1 && fase >= 140 && fase < 190,
    recompensa: { ouro: 0, pocoes: 1 } }; // teto: consumível, zero poder/ouro
}
export function jornadaDefaults() {
  return { festival: { dia: -1, vizinhos: [], ouviu: false, entregou: false, recompensa: false },
    cancoes: {}, vizinhos: {}, prefixoVisto: {}, juramento: null,
    marcos: [], fixada: null, refugio: [], colecionadorTrocou: false, festivalFeito: false };
}
export function jornadaSanitize(raw) {
  const d = jornadaDefaults();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return d;
  const o = JSON.parse(JSON.stringify(d));
  if (raw.festival && typeof raw.festival === "object") {
    o.festival.dia = Number.isInteger(raw.festival.dia) ? raw.festival.dia : -1;
    o.festival.vizinhos = Array.isArray(raw.festival.vizinhos)
      ? [...new Set(raw.festival.vizinhos.filter((x) => typeof x === "string"))].slice(0, 9) : [];
    o.festival.ouviu = !!raw.festival.ouviu; o.festival.entregou = !!raw.festival.entregou;
    o.festival.recompensa = !!raw.festival.recompensa;
  }
  for (const k of ["cancoes", "vizinhos", "prefixoVisto"])
    if (raw[k] && typeof raw[k] === "object" && !Array.isArray(raw[k]))
      for (const [id, v] of Object.entries(raw[k]).slice(0, 40))
        if (/^[a-z0-9_:. -]{1,48}$/i.test(id) && !(k === "cancoes" && v !== true)) o[k][id] = v === true ? true : String(v).slice(0, 24);
  if (raw.juramento && typeof raw.juramento === "object" && typeof raw.juramento.titulo === "string")
    o.juramento = { classe: String(raw.juramento.classe || "").slice(0, 24),
      titulo: raw.juramento.titulo.replace(/[<>&"'`\u0000-\u001F\u007F]/g, "").slice(0, 48), noite: Number.isInteger(raw.juramento.noite) ? raw.juramento.noite : -1 };
  o.marcos = Array.isArray(raw.marcos) ? raw.marcos.filter((m) => m && typeof m.id === "string")
    .slice(0, 40).map((m) => ({ id: m.id.slice(0, 32), noite: Number.isInteger(m.noite) ? m.noite : -1 })) : [];
  o.fixada = typeof raw.fixada === "string" ? raw.fixada.slice(0, 32) : null;
  o.refugio = Array.isArray(raw.refugio) ? [...new Set(raw.refugio.filter((x) => typeof x === "string"))].slice(0, 12) : [];
  o.colecionadorTrocou = raw.colecionadorTrocou === true;
  o.festivalFeito = raw.festivalFeito === true || o.festival.recompensa;
  return o;
}
export const CANCOES = [
  { id: "cancao_vila", map: "vila", regiao: "Pedraverde", nome: "Verso da praça" },
  { id: "cancao_cripta", map: "cripta", regiao: "Cripta Sombria", nome: "Verso das velas" },
  { id: "cancao_costa", map: "costa_do_naufragio", regiao: "Costa do Naufrágio", nome: "Verso da maré" },
  { id: "cancao_farol", map: "interior_do_farol", regiao: "Farol Partido", nome: "Verso da lanterna" },
  { id: "cancao_minas", map: "minas_de_brasa", regiao: "Minas de Brasa", nome: "Verso da forja" },
  { id: "cancao_coracao", map: "coracao_da_mina", regiao: "Coração da Mina", nome: "Verso do eco" }
];
export function cancaoPistaOf(frag, visited) {
  if (!frag) return "";
  return visited && visited[frag.map]
    ? "Violeta cantarola: um verso dorme em " + frag.regiao + "."
    : "Violeta cantarola um verso de um lugar que você ainda não conhece.";
}
export const VIZINHOS = [
  { id: "viz_tomas", giver: "tomas", nome: "Uma corda para Tomas", ouro: 15, item: "fibra_costeira", itemNome: "Fibra Costeira" },
  { id: "viz_lucia", giver: "lucia", nome: "Chá para Lúcia", ouro: 15, item: "infusao_da_mare", itemNome: "Rum de Cura" },
  { id: "viz_mira", giver: "mira", nome: "Flores para Mira", ouro: 15, item: "tonico_salino", itemNome: "Tônico Salino" }
];
/** Prefixo social único: Lua > chefe > capítulo > NG+; 1× por estado. */
export function prefixoSocialOf(st, npcId, visto) {
  const s = st || {};
  let chave = null, texto = "";
  if (s.luaAtiva) { chave = "lua"; texto = "Fique perto da luz esta noite."; }
  else if (s.bossDead && !s.cerimonia) { chave = "chefe"; texto = "Malachar caiu! Pedraverde celebra."; }
  else if (s.capitulo2Concluido) { chave = "capitulo"; texto = "As forjas se calaram. Obrigado por voltar."; }
  else if ((s.ngPlusTier || 0) > 0) { chave = "retorno"; texto = "Você voltou. Pedraverde lembra de você."; }
  if (!chave) return null;
  const k = npcId + ":" + chave;
  if (visto && visto[k]) return null;
  return { chave: k, texto };
}
export const JURAMENTO_TITULOS = { cavaleiro: "Juramentado da Guarda", patrulheiro: "Juramentado da Trilha",
  mago: "Juramentado da Chama Serena", ladino: "Juramentado da Sombra Leal", clerigo: "Juramentado da Luz Cuidadora" };
export function juramentoOf(classe, noite) {
  const titulo = JURAMENTO_TITULOS[classe];
  return titulo ? { classe, titulo, noite: noite | 0, bonus: null } : null; // bônus é decisão dele
}
export function marcosDiarioOf(s) {
  const j = jornadaSanitize(s && s.jornada), out = [];
  const ordem = {}; j.marcos.forEach((m, i) => { ordem[m.id] = { i, noite: m.noite }; });
  const add = (id, nome, feito) => { if (feito) out.push({ id, nome,
    noite: ordem[id] ? ordem[id].noite : -1, ordem: ordem[id] ? ordem[id].i : 999,
    antesDoRegistro: !ordem[id] }); };
  add("lua", "Primeira Lua Sangrenta", !!(s.luaSangrenta && s.luaSangrenta.eventos > 0));
  add("golem", "Golem de Sangue derrotado", (s.luaGolemVitorias || 0) > 0);
  add("chefe", "Malachar derrotado", !!s.bossDead);
  add("festival", "Festival da Maré", j.festivalFeito || j.festival.recompensa);
  add("cancoes", "Canção inteira ouvida", CANCOES.every((c) => j.cancoes[c.id]));
  add("juramento", j.juramento ? j.juramento.titulo : "Juramento", !!j.juramento);
  add("capitulo2", "Forjas caladas", !!s.capitulo2Concluido);
  return out.sort((a, b) => a.ordem - b.ordem);
}
export function historiaAteAquiOf(s) {
  const linhas = ["Você chegou a Pedraverde e ouviu Eldrin."];
  if (s.bossDead) linhas.push("Malachar caiu e a Lâmina voltou à vila.");
  if (s.luaSangrenta && s.luaSangrenta.eventos > 0) linhas.push("Você atravessou a Lua Sangrenta e voltou ao amanhecer.");
  if (s.capitulo2Concluido) linhas.push("As forjas das Minas se calaram.");
  const j = jornadaSanitize(s.jornada);
  if (j.juramento) linhas.push("Você jurou como " + j.juramento.titulo + ".");
  return linhas.slice(0, 6);
}
export const CONQUISTAS_JORNADA = [
  { id: "j_festival", name: "Noite de bandeirolas", desc: "Participe do Festival da Maré." },
  { id: "j_cancoes", name: "Canção inteira", desc: "Reúna os 6 versos das Canções de Aldenor." },
  { id: "j_vizinhos", name: "Bom vizinho", desc: "Feche a cadeia Vizinhos." },
  { id: "j_juramento", name: "Palavra dada", desc: "Faça o Juramento da sua classe." },
  { id: "j_mare", name: "Pés na areia molhada", desc: "Viva uma Maré Baixa na Costa." },
  { id: "j_vigilia", name: "Quem fica acordado", desc: "Complete a vigília do refúgio." },
  { id: "j_eclipse", name: "Coroa carmesim", desc: "Viva um eclipse da Lua Sangrenta." },
  { id: "j_colecionador", name: "Troca na lanterna", desc: "Troque com o Colecionador de Olhos." }
];
export function conquistasRetroativasOf(s) {
  const j = jornadaSanitize(s.jornada), out = [];
  if (j.festivalFeito || j.festival.recompensa) out.push("j_festival");
  if (CANCOES.every((c) => j.cancoes[c.id])) out.push("j_cancoes");
  if (VIZINHOS.every((v) => j.vizinhos[v.id] === "done")) out.push("j_vizinhos");
  if (j.juramento) out.push("j_juramento");
  if (s.luaVigilia && (s.luaVigilia.feitas || 0) > 0) out.push("j_vigilia");
  if (j.colecionadorTrocou) out.push("j_colecionador");
  return out; // maré/eclipse sem flag provada: valem daqui pra frente
}
export const REFUGIO_ITENS = [
  { id: "tapete", nome: "Tapete de lã", preco: 120 }, { id: "mesa", nome: "Mesa de carvalho", preco: 180 },
  { id: "estante", nome: "Estante de mapas", preco: 240 }, { id: "lanterna", nome: "Lanterna de bronze", preco: 160 },
  { id: "vaso", nome: "Vaso de ervas", preco: 90 }, { id: "quadro", nome: "Quadro da maré", preco: 300, marco: "festival" }
];
export function refugioRevendaOf(preco) { return Math.floor(preco * 0.5); }
export function criancaEstadoOf(s) {
  const cresceu = !!(s.capitulo2Concluido || (s.luaSangrenta && s.luaSangrenta.eventos > 0));
  const j = jornadaSanitize(s.jornada);
  return { altura: cresceu ? 16 : 12, cresceu,
    fala: (j.festivalFeito || j.festival.recompensa) ? "Eu dancei no festival até a lua subir!"
      : cresceu ? "Eu já alcanço a maçaneta sozinha. A vila mudou, né?"
      : "Quando eu crescer, vou ver o mar de perto." };
}
/** Gate NPC×estado (L32-7): par descoberto falha nomeando qual. */
export const NPC_ESTADOS = ["anciao", "lia", "mira", "borin", "sibila", "violeta", "crianca",
  "maren", "tomas", "lucia", "ivo", "brann", "colecionador"];
export function gateMatrizNpcOf(ids) {
  const faltam = NPC_ESTADOS.filter((id) => !ids.includes(id));
  return { ok: faltam.length === 0, faltam };
}
/** Leva147: print não vaza segredo — mascara ALD1/ALDR1/save. */
export function mascararSegredoOf(texto) {
  return String(texto || "")
    .replace(/ALD1\.[A-Za-z0-9-]+\.[A-Za-z0-9_-]+/gi, "ALD1.••••")
    .replace(/ALDR1\.[A-Za-z0-9-]+\.[A-Za-z0-9_-]+/gi, "ALDR1.••••");
}
