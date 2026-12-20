// Simulação do relógio (r141, playtest 2026-12-17 23:27 + leva48
// L48-4): ciclo/Lua antes×depois em passos e em parede, por perfil.
// O relógio só anda no passo: batalha/diálogo/menu pausam a noite.
// Perfis declarados (estimativa nomeada, não falsa precisão):
// - anda direto: só cadência do passo (antes 150 ms, depois 188 ms
//   com a velocidade −20% da r142; a r141 sozinha mantém 150 ms).
// - luta no caminho: + batalha comum de ~6 s a cada encontro esperado
//   na grama (taxa por passo inalterada: invariante por distância).
// - lê e explora: anda direto × 2,5 de parede (leitura/menus).
import { LUA_CYCLE_STEPS, LUA_DUSK_AT, LUA_NIGHT_AT, luaAdvance, luaStatusOf }
  from "../../src/shared/expansao/lua-sangrenta.js";

const antes = { ciclo: 150, dia: 70, entardecer: 25, noite: 55, passoMs: 150 };
const depois = {
  ciclo: LUA_CYCLE_STEPS, dia: LUA_DUSK_AT,
  entardecer: LUA_NIGHT_AT - LUA_DUSK_AT, noite: LUA_CYCLE_STEPS - LUA_NIGHT_AT,
  passoMs: 188, // com r142 (−20%); sem ela, 150
};
const seg = (passos, ms) => (passos * ms) / 1000;
function linha(nome, a, d, unidade = "") {
  console.log(`${nome.padEnd(38)} antes ${String(a).padStart(8)}${unidade}  depois ${String(d).padStart(8)}${unidade}`);
}
console.log("== Fases (passos de relógio / parede andando sem parar) ==");
for (const f of ["dia", "entardecer", "noite", "ciclo"]) {
  linha(f, `${antes[f]}p/${seg(antes[f], antes.passoMs).toFixed(1)}s`,
    `${depois[f]}p/${seg(depois[f], depois.passoMs).toFixed(1)}s`);
}
console.log("== Lua Sangrenta ==");
// Estreia: 2ª noite = ciclo 1 + início da noite.
const estreiaA = antes.ciclo + antes.dia + antes.entardecer;
const estreiaD = depois.ciclo + depois.dia + depois.entardecer;
linha("estreia (passo do relógio)", estreiaA, estreiaD);
linha("estreia andando direto", seg(estreiaA, antes.passoMs).toFixed(0), seg(estreiaD, depois.passoMs).toFixed(0), "s");
linha("estreia lê/explora (×2,5)", (seg(estreiaA, antes.passoMs) * 2.5).toFixed(0),
  (seg(estreiaD, depois.passoMs) * 2.5).toFixed(0), "s");
linha("margem do aviso (entardecer)", `${antes.entardecer}p/${seg(antes.entardecer, antes.passoMs).toFixed(1)}s`,
  `${depois.entardecer}p/${seg(depois.entardecer, depois.passoMs).toFixed(1)}s`);
linha("recorrência (noites)", "2–4", "2–4");
// Encontros esperados andando na grama a noite inteira (taxa/passo igual).
for (const [nome, taxa] of [["noite comum 24%", 0.24], ["Lua 30%", 0.30]]) {
  linha(`encontros/noite na grama (${nome})`,
    (antes.noite * taxa).toFixed(1), (depois.noite * taxa).toFixed(1));
}
linha("Golem esperado/noite Lua na grama",
  (antes.noite * 0.30 * 0.06).toFixed(2), (depois.noite * 0.30 * 0.06).toFixed(2));
// Sanidade do Core novo: aviso/início/fim e recorrência 2–4.
let st = { proximaNoite: 1, ultimaNoite: -1, avisadaNoite: -1, eventos: 0 };
const marcos = [];
for (let s = 0; s <= depois.ciclo * 3; s++) {
  const r = luaAdvance(st, s, 0.5); st = r.state;
  for (const e of r.eventos) marcos.push(`${e}@${s}`);
}
console.log("marcos estreia→fim:", marcos.join(" "), "| próxima noite:", st.proximaNoite);
console.log("status na estreia:", JSON.stringify(luaStatusOf(
  { proximaNoite: 1, ultimaNoite: 1, avisadaNoite: 1, eventos: 1 }, estreiaD)));
if (depois.ciclo !== antes.ciclo * 2 || depois.dia !== antes.dia * 2 ||
    depois.noite !== antes.noite * 2) { console.error("ciclo não dobrou"); process.exit(1); }
console.log("sim-relogio OK: fases dobradas em passos; parede andando = 2,5× com r142 (mínimo pedido: 2×).");
