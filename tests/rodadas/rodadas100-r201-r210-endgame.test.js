import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../../src/shared/regras/endgame.js";
import { ngPlusRewardFactorOf } from "../../src/shared/regras/ngplus.js";

test("r201 arena anti-spoiler + mutador + teto + memória", () => {
  assert.deepEqual(E.ecosDisponiveisOf({}), []);
  const s = { bossDead: true, killTypes: { harpia_rainha: 1 } };
  assert.deepEqual(E.ecosDisponiveisOf(s).map(e => e.id), ["dragon", "harpia_rainha"]);
  for (const m of E.MUTADORES_ARENA) {
    const f = E.aplicarMutadorArenaOf({ hp: 100, atk: 10, def: 3 }, m.id);
    assert.ok(f.hp >= 1 && f.atk >= 1 && f.def >= 0);
  }
  assert.equal(E.arenaRecompensaOf(null).fragmentos, 2);
  assert.equal(E.arenaRecompensaOf({ vitorias: 3 }).fragmentos, 1);
  assert.equal(E.arenaRecompensaOf(null).ouro, 0);
  const mem = E.memoriaBatalhaOf({ turnos: 5, danoCausado: 90, danoRecebido: 20, derrota: true, ultimoGolpePesado: true });
  assert.match(mem.causa, /Defender/);
  const eg = E.registrarEcoOf(null, "dragon", 7);
  assert.equal(eg.arena.dragon.melhorTurnos, 7);
});
test("r202 mutadores NG+ mantêm +25%/tier", () => {
  for (let t = 0; t <= 3; t++) assert.equal(ngPlusRewardFactorOf(t), 1 + 0.25 * t);
  assert.equal(E.validarMutadoresNgOf(["elites"], 1).ok, true);
  assert.equal(E.validarMutadoresNgOf(["elites", "noites_longas"], 1).ok, false);
  assert.equal(E.validarMutadoresNgOf([], 2).ok, true); // recusar é válido
  assert.equal(E.eliteChanceOf(["elites"]), 0.25);
  assert.equal(E.eliteChanceOf([]), 0.125);
});
test("r203 relíquias + combinação inviável nomeada", () => {
  assert.equal(E.RELIQUIAS_NOVAS.length, 2);
  const bad = E.combinacaoReliquiasOf({ reliquias: { semPocoes: true } },
    { reliquias: { semMp: true, cargaExtra: true } });
  assert.equal(bad.ok, false); assert.match(bad.aviso, /inviável/);
  assert.equal(E.combinacaoReliquiasOf({}, { reliquias: { semMp: true } }).ok, true);
});
test("r204 eco duplo sem Cap III, respiro declarado", () => {
  assert.equal(E.ecoDuploOf({ bossDead: true }), null);
  const d = E.ecoDuploOf({ bossDead: true, kingDead: true });
  assert.equal(d.ecos.length, 2); assert.equal(d.respiroHpFrac, 0.25);
  assert.doesNotMatch(d.texto, /Terceiro|Capítulo III|trecho vazio/i);
});
test("r205 arma eco stats idênticos, aura só raridade>=4", () => {
  const it = { name: "Espada", atk: 9, def: 1, hp: 4, mp: 2, preco: 80, rarity: 3 };
  const eco = E.armaEcoOf(it);
  for (const k of ["atk", "def", "hp", "mp", "preco"]) assert.equal(eco[k], it[k]);
  assert.equal(eco.aura, false);
  assert.equal(E.armaEcoOf({ ...it, rarity: 4 }).aura, true);
});
test("r206 bestiário contagem derivada, legado sem conclusão falsa", () => {
  assert.deepEqual(E.bestiarioCompletoOf({ a: 1 }, ["a", "b"]),
    { vistos: 1, total: 2, completo: false, titulo: null });
  assert.equal(E.bestiarioCompletoOf({ a: 1, b: 1 }, ["a", "b"]).completo, true);
  assert.equal(E.bestiarioCompletoOf({}, []).completo, false);
});
test("r207 cartão só provado, sem derrotas/tempo/data", () => {
  const c = E.cartaoJornadaOf({ name: "Kael", lvl: 10, player: { class: "mago" },
    bossDead: true, luaSangrenta: { eventos: 3 } }, { nome: "Ana", lvl: 9, gold: 999 });
  assert.ok(c.linhas.some(l => /Kael/.test(l)));
  assert.ok(!c.linhas.join(" ").includes("999"));
  assert.doesNotMatch(c.linhas.join(" "), /derrotas:|tempo de|\d{2}\/\d{2}/i);
  assert.deepEqual(E.cartaoJornadaOf({}, null).linhas, []);
});
test("r208 tempo honesto legado —, aba oculta não conta, créditos sem nomes", () => {
  assert.match(E.tempoTextoOf(null), /—/);
  let eg = E.acumularTempoOf(null, 600, false);
  assert.equal(eg.tempoSegundos, null);
  eg = E.acumularTempoOf(E.acumularTempoOf(eg, 3600, true), 1380, true);
  assert.equal(E.tempoTextoOf(eg), "1h 23min");
  assert.ok(E.creditosOf("abc").every(l => !/Christyan|Luke/.test(l)));
});
test("r209 epílogo só passado provado, 1x, sem gancho", () => {
  assert.equal(E.epilogoOf({}), null);
  const s = { bossDead: true, endgame: { duplo: { vitorias: 1 } } };
  const epi = E.epilogoOf(s);
  assert.ok(epi.falas.some(l => /Malachar caiu/.test(l)));
  assert.doesNotMatch(epi.falas.join(" "), /trecho vazio|Terceiro|Capítulo III/i);
  assert.equal(E.epilogoOf({ ...s, endgame: { duplo: { vitorias: 1 }, epilogoVisto: true } }), null);
});
test("graves: classe NG+, import aviso, único, parceiro", () => {
  assert.equal(E.classeAtivaOf({ ngPlus: { tier: 1 }, quests: {}, capitulo2: false }), true);
  assert.equal(E.classeAtivaOf({ quests: {}, capitulo2: false }), false);
  assert.match(E.importAvisoOf({ name: "Kael", lvl: 9 }, { name: "Ana", lvl: 1 }), /Kael nível 9/);
  assert.match(E.itemUnicoAvisoOf({ talismaVigilia: true }, []), /única/);
  assert.match(E.parceiroEstadoOf({ connected: false, hp: 10 }), /desconectado/);
  const eg = E.endgameSanitize({ tempoSegundos: "x", mutadores: ["elites", "lixo"] });
  assert.equal(eg.tempoSegundos, null); assert.deepEqual(eg.mutadores, ["elites"]);
});
import { readFileSync } from "node:fs";
test("leva177 G1 SW valida marcador antes de cachear/servir", () => {
  const b = readFileSync(new URL("../../build.js", import.meta.url), "utf8");
  assert.match(b, /ehJogo/); assert.match(b, /__ALDENOR_BUILD__/);
  assert.match(b, /content-type/); assert.doesNotMatch(b, /SHELL\.map\(\(u\) => c\.add\(u\)\)/);
});
import { jornadaSanitize } from "../../src/shared/regras/vila-jornada.js";
import { cleanCoopName, fingerprintOf } from "../../src/coop/servidor/room.js";
test("leva179 XSS titulo/chaves + nome coop + profundidade", () => {
  const j = jornadaSanitize({ juramento: { titulo: "<img src=x onerror=alert(1)>" } });
  assert.doesNotMatch(j.juramento.titulo, /[<>]/);
  assert.equal(cleanCoopName("<svg onload=x>Ana\u202E"), "svg onload=xAna");
  assert.ok(cleanCoopName("a".repeat(30)).length === 24);
  let deep = {}; let cur = deep;
  for (let i = 0; i < 200; i++) { cur.a = {}; cur = cur.a; }
  assert.throws(() => fingerprintOf({ actorId: "x", type: "t", payload: deep }), /profundidade/);
  const menu = readFileSync(new URL("../../src/game/ui/21-menu.js", import.meta.url), "utf8");
  assert.match(menu, /escHtml\(ensureJornada\(\)\.juramento\.titulo\)/);
  assert.match(menu, /escHtml\(id\)/);
});
import { festivalOf } from "../../src/shared/regras/vila-jornada.js";
test("leva186 festival adiado nao evapora (ultimaNoite real)", () => {
  // base do ciclo = dia 5; Lua na noite 5, dia 6 proxima salta
  assert.equal(festivalOf(5 * 300 + 200, { proximaNoite: 5, ultimaNoite: -1 }).ativa, false);
  assert.equal(festivalOf(6 * 300 + 10, { proximaNoite: 9, ultimaNoite: 5 }).ativa, true);
  assert.equal(festivalOf(6 * 300 + 10, { proximaNoite: 9, ultimaNoite: -1 }).ativa, false);
});
