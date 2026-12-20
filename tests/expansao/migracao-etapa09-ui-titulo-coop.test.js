"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const css = read("src/styles/18-ui-pro.css");
const manifest = JSON.parse(read("src/manifest.json"));
const icones = read("src/game/arte/01-animacoes-e-icones.js");
const sprites = read("src/game/arte/10-iluminacao-e-sprites.js");
const art = read("src/game/arte/10b-art-assets.js");
const minimapa = read("src/game/ui/19-loja-objetivos-e-minimapa.js");
const painel = read("src/game/ui/20-painel-e-hud.js");
const menu = read("src/game/ui/21-menu.js");
const titulo = read("src/title/02-titulo-cena.js");
const coop = read("src/game/coop/25-multiplayer-flag.js");

test("etapa9 fundacao: camada UI pro so sob data-art=pro, manifesto registra", () => {
  assert.ok(manifest.css.includes("styles/18-ui-pro.css"));
  assert.match(art, /document\.documentElement\.dataset\.art = artMode/);
  assert.match(css, /html\[data-art="pro"\] \.hud\{/);
  // nenhuma regra da camada vaza para baseline/hybrid/signature
  const regras = css.split("\n").filter((l) => /^[a-z.#\[]/.test(l.trim()) && l.includes("{"));
  for (const r of regras)
    assert.ok(r.includes('data-art="pro"') || r.startsWith("@"),
      "regra sem gate pro: " + r);
  // missoes: interface anterior preservada, sem regra de layout no Diario
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /quest-item/);
  assert.match(css, /Interface de missões \(Diário\) preservada/);
});

test("etapa9 icones unicos: glifo pixel por funcao, baseline preservada", () => {
  assert.match(icones, /glifo pixel único por função, grade/);
  for (const nome of ["fogo", "corte", "tempestade", "cura", "postura",
    "pocao", "essencia", "elixir", "poder", "vital", "arcano", "guarda",
    "menu", "mapa", "mochila", "expandir", "dado"])
    assert.ok(icones.includes(nome + ": ["), nome);
  // modelo de linha fina continua existindo fora do pro
  assert.match(icones, /stroke-width="1\.7" stroke-linecap="round"/);
  assert.match(icones, /function icoPro\(name, cls\)/);
  // habilidades e consumiveis de batalha com icone proprio
  for (const uso of ['icoPro("corte")', 'icoPro("tempestade")', 'icoPro("cura")',
    'icoPro("postura")', 'icoPro("fogo")', 'icoPro("pocao")',
    'icoPro("essencia")', 'icoPro("elixir")'])
    assert.ok(painel.includes(uso), uso);
  // talentos: icone por talento + pips em losango so no pro
  assert.match(menu, /icoPro\(t\.id\)/);
  assert.match(menu, /"◆"\.repeat\(lvl\)/);
  assert.match(menu, /"●"\.repeat\(lvl\)/);
});

test("etapa9 itens: silhueta unica por slot, carvao no vazio, luz NW", () => {
  assert.match(sprites, /SLOT_ICONS_PRO/);
  for (const slot of ["luvas", "elmo", "botas"])
    assert.ok(sprites.includes(slot + ": ["), slot);
  assert.match(sprites, /pal\[k\] = pro \? "#3A3022" : "#3E5468"/);
  assert.match(sprites, /filete de\s*\n?\s*raridade na base/);
});

test("etapa9 minimapa pro: cartografia carvao/bronze, jogador losango", () => {
  assert.match(minimapa, /cartografia carvão\/bronze/);
  assert.match(minimapa, /buildMinimapTerrainPro/);
  assert.match(minimapa, /terrainKey = S\.mapId \+ \(minimapPro\(\) \? ":pro" : ""\)/);
  assert.match(minimapa, /jogador = losango marfim de filete bronze/);
  // pergaminho baseline preservado
  assert.match(minimapa, /"#D8C69E"/);
});

test("etapa9 titulo/coop pro: grade sobre a cena aprovada, dupla presente", () => {
  assert.match(titulo, /drawTitleProGrade/);
  assert.match(titulo, /dither determinístico em cluster/);
  assert.match(coop, /coop-duo-pro/);
  assert.match(coop, /data-coop-duo="partner"/);
  // contrato coop intocado: criar/entrar/pronto/iniciar seguem os mesmos atos
  for (const ato of ['data-coop="create"', 'data-coop="join"',
    'data-coop="ready-on"', 'data-coop="start"'])
    assert.ok(coop.includes(ato), ato);
});

test("etapa9 coesao: HUD legivel, dialogo coeso, deck sem caixa dupla, transicao", () => {
  assert.match(css, /HUD de exploração: sem placa/);
  assert.match(css, /diálogo: sem cartão, retrato com filete/);
  assert.match(css, /deck sem caixa dentro de caixa/);
  assert.match(css, /ald-pro-rise/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  // estado de interruptor por forma
  assert.match(menu, /b\.dataset\.state = "on"/);
  assert.match(css, /\[data-state="off"\]::before\{content:"◇ "/);
});
