import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Lua Sangrenta — efeitos PixelFX reimplementados por código
// (aprovado por Christyan em 2026-12-17). O gerador é referência
// de paleta/timing; nenhum sprite sheet entra no jogo e nenhuma
// regra muda. Este teste trava receitas, gatilhos e acessibilidade.

const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
const fx = src("08-efeitos-e-acessibilidade.js");
const chama = (texto, kind) => texto.includes("})(" + kind) || texto.includes("spawnLuaFx(" + kind);

test("receitas PixelFX registradas com timing, sem asset importado", () => {
  for (const nome of ["shadow/eclipse", "projectiles/flare", "weather/fog",
    "spawn/spawn-portal", "spawn/summon-rise", "arcane/arcane-beam",
    "melee/claw-swipe", "impacts/ground-slam", "nature/toxic-puddle",
    "pickups/loot-beam", "weather/god-rays"])
    assert.ok(fx.includes(nome), "receita ausente: " + nome);
  assert.ok(!/\.png|\.gif|sprite ?sheet/i.test(
    fx.slice(fx.indexOf("LUA_FX_RECIPES"), fx.indexOf("drawFxNumbers"))),
    "efeito não pode depender de imagem importada");
});

test("pool fixo e respeito a reduzir movimento/flashes", () => {
  assert.ok(fx.includes("LUA_FX_POOL"), "pool pré-alocado");
  assert.ok(fx.includes('prefReduceMotion && kind !== "eclipse"'),
    "movimento reduzido corta efeitos de movimento");
  assert.ok(fx.includes("prefReduceFlash ? 0.55 : 1"),
    "flashes reduzidos baixam a intensidade");
  assert.ok(!fx.includes("#00ff") && !/verde/i.test(
    fx.slice(fx.indexOf("LUA_FX_RECIPES"), fx.indexOf("drawFxNumbers"))),
    "rampa blood sem verde");
});

test("gatilhos do arco do evento solo e coop", () => {
  const solo = src("06-estado-e-equipamentos.js");
  for (const kind of ['"flare"', '"eclipse"', '"portal"', '"godrays"'])
    assert.ok(chama(solo, kind), "solo sem " + kind);
  const coop = src("25-multiplayer-flag.js");
  for (const kind of ['"flare"', '"eclipse"', '"godrays"', '"beam"', '"slam"', '"claw"'])
    assert.ok(chama(coop, kind), "coop sem " + kind);
  const batalha = src("17-encontros-de-batalha.js");
  assert.ok(chama(batalha, '"summon"'), "Golem sem invocação");
  assert.ok(chama(batalha, '"portal"'), "mobs sem fenda");
  const turnos = src("18-turnos-e-desfechos.js");
  for (const kind of ['"beam"', '"slam"', '"claw"', '"lootbeam"'])
    assert.ok(chama(turnos, kind), "impacto sem " + kind);
});

test("ambiente e arena: névoa carmesim, eclipse no céu, poça fases 2-3", () => {
  const amb = src("10-iluminacao-e-sprites.js");
  assert.ok(amb.includes("nevoa_carmesim"), "névoa do evento ausente");
  assert.ok(amb.includes("luaExposta() && vrnd() < 0.016"),
    "névoa só fora do refúgio");
  const cenas = src("13-renderizacao-das-cenas.js");
  assert.ok(cenas.includes("drawLuaEclipse"), "eclipse da arena ausente");
  assert.ok(cenas.includes("drawLuaPuddle"), "poça do Golem ausente");
  assert.ok(cenas.includes("golemSanguePhaseOf(b.hp, b.maxHp) >= 2"),
    "poça só nas fases 2-3");
  const loop = src("14-loop-e-desempenho.js");
  assert.ok(loop.includes('drawLuaFx("battle")') && loop.includes('drawLuaFx("explore")'),
    "efeitos desenhados nas duas cenas");
});
