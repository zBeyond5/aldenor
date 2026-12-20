import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as V from "../../src/shared/regras/vila-jornada.js";
const src = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("r191 festival 70 noites: nunca Lua, nunca dois seguidos, ciclo 7", () => {
  let lua = 1, ultima = -1, fests = [];
  for (let dia = 0; dia < 70; dia++) {
    const f = V.festivalOf(dia * 300 + 10, { proximaNoite: lua, ultimaNoite: ultima });
    if (dia === lua) { ultima = dia; lua = dia + 2 + (dia % 3); } // ultima só à noite
    if (f.ativa) { assert.notEqual(dia, lua); fests.push(dia); }
  }
  assert.ok(fests.length >= 8 && fests.length <= 11, fests.join(","));
  for (let i = 1; i < fests.length; i++) assert.ok(fests[i] - fests[i - 1] >= 6);
  assert.equal(V.festivalOf(4 * 300 + 150, { proximaNoite: 99 }).aviso, true);
  assert.equal(V.festivalOf(5 * 300, { proximaNoite: 99 }).recompensa.ouro, 0);
});
test("r192/199 NPCs e sprites proprios, pose articulada", () => {
  const m = src("src/game/mundo/00-mapas-e-sprites.js");
  assert.match(m, /violeta.*Violeta, a violeira/); assert.match(m, /VIOLETA_SPR/);
  assert.match(m, /crianca.*Criança da Vila/); assert.match(m, /CRIANCA_SPR/);
  assert.match(src("src/game/arte/01-animacoes-e-icones.js"), /id === "violeta"[\s\S]*arco/);
  assert.equal(V.criancaEstadoOf({}).altura, 12);
  assert.equal(V.criancaEstadoOf({ capitulo2Concluido: true }).altura, 16);
});
test("r193 cancoes pista anti-spoiler e save legado 0/6", () => {
  assert.equal(Object.keys(V.jornadaSanitize(null).cancoes).length, 0);
  assert.doesNotMatch(V.cancaoPistaOf(V.CANCOES[2], {}), /Costa/);
  assert.match(V.cancaoPistaOf(V.CANCOES[2], { costa_do_naufragio: true }), /Costa/);
  assert.equal(V.CANCOES.length, 6);
});
test("r194 prefixo prioridade e 1x por estado", () => {
  const st = { luaAtiva: true, bossDead: true, capitulo2Concluido: true, ngPlusTier: 1 };
  const p = V.prefixoSocialOf(st, "tomas", {});
  assert.match(p.texto, /luz/);
  assert.equal(V.prefixoSocialOf(st, "tomas", { [p.chave]: true }), null);
  assert.equal(V.VIZINHOS.length, 3);
  assert.ok(V.VIZINHOS.every((v) => v.ouro <= 15));
});
test("r195 juramento so titulo, stats intactos por construcao", () => {
  for (const c of ["cavaleiro", "patrulheiro", "mago", "ladino", "clerigo"]) {
    const j = V.juramentoOf(c, 3); assert.ok(j.titulo); assert.equal(j.bonus, null);
  }
  assert.doesNotMatch(src("src/game/mundo/15-movimento-e-interacao.js"), /juramento[\s\S]{0,200}S\.atk \+=/);
});
test("r196 diario anti-spoiler, antes do registro declarado", () => {
  const marcos = V.marcosDiarioOf({ bossDead: true, jornada: null });
  assert.equal(marcos[0].antesDoRegistro, true);
  assert.doesNotMatch(V.historiaAteAquiOf({}).join(" "), /Capítulo III|Fragmento do/);
  assert.doesNotMatch(src("src/game/ui/21-menu.js"), /go-jornada|aba nova/);
});
test("r197 8 conquistas, retroativa so provada, fixar", () => {
  assert.equal(V.CONQUISTAS_JORNADA.length, 8);
  assert.deepEqual(V.conquistasRetroativasOf({ jornada: null }), []);
  assert.match(src("src/game/ui/21-menu.js"), /fixadaId/);
});
test("r198 refugio cosmetico: sim precos e revenda sem arbitragem", () => {
  const total = V.REFUGIO_ITENS.reduce((a, i) => a + i.preco, 0);
  assert.ok(total > 900 && total < 1440, "total " + total + " vs ouro fim ~1440");
  for (const i of V.REFUGIO_ITENS) assert.ok(V.refugioRevendaOf(i.preco) < i.preco);
});
test("r200 gate NPCxestado nomeia faltante; graves agrupados", () => {
  assert.equal(V.gateMatrizNpcOf(V.NPC_ESTADOS).ok, true);
  assert.deepEqual(V.gateMatrizNpcOf(V.NPC_ESTADOS.filter((x) => x !== "violeta")).faltam, ["violeta"]);
  assert.equal(V.mascararSegredoOf("ALD1.abc." + "x".repeat(40)), "ALD1.••••");
  assert.match(src("src/game/ui/23-acoes-e-controles.js"), /leva144 TalkBack/);
  assert.match(src("src/game/coop/25-multiplayer-flag.js"), /leva151 G2/);
  assert.match(src("src/game/audio/07-audio-e-musica.js"), /aldenor\.audio\.mudo/);
  assert.match(src("src/game/ui/21-menu.js"), /Fortaleza Negra/);
  assert.match(src("src/game/mundo/11-terreno-e-decoracao.js"), /leva157 saida da Galeria/);
});
