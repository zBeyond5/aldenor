"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const terreno = read("src/game/mundo/11-terreno-e-decoracao.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");
const titulo = read("src/title/01-titulo-base.js");

test("etapa2 costa: poca organica so dentro do mapa, mar sem faixa", () => {
  const costa = art.slice(art.indexOf("function artProCostaTile"),
    art.indexOf("function artProFarolTile"));
  assert.match(costa, /Poca de mare ORGANICA/);
  assert.match(costa, /x >= 0 && y >= 0/); // fora do mapa e mar continuo
  assert.doesNotMatch(costa, /y % 4/); // sem faixa horizontal
  assert.match(costa, /espuma quebrada em segmentos/);
  assert.match(costa, /PISO de pedra clara quente/);
  assert.match(costa, /PAREDE\/penhasco \(solido\): valor/);
});

test("etapa2 farol: interior proprio, nao herda tile da costa", () => {
  assert.match(art, /function artProFarolTile/);
  assert.match(art, /tapete bronze/);
  assert.match(art, /janela estreita so na parede norte/);
  assert.match(terreno, /artProFarolTile\(x, y, t, M\)/);
});

test("etapa2 pontos: todos semanticos, estados preservados", () => {
  for (const ref of ["escada", "porta_farol", "lanterna_farol", "bau_casco",
    "bau_mare", "gelo", "cofre", "abrigo", "poleiro", "rede_mare",
    "placa_farol", "ponte"])
    assert.match(art, new RegExp(`ref === "${ref}"`), ref);
  assert.match(art, /costaMark\("costa_objetivo_classe"\)/);
  assert.match(art, /mareBaixa\(\)\.ativa/);
  assert.doesNotMatch(art.slice(art.indexOf("function artProCostaPoint"),
    art.indexOf("Fundo distante")), /#8D4145", 0\.95\);[\s\S]{0,80}faixa/);
});

test("etapa2 VFX mare/espuma por horario no drawTileAnim", () => {
  assert.match(terreno, /costa pro \(etapa 2\): mare viva/);
  assert.match(terreno, /espuma viva so na margem real/);
  assert.match(terreno, /corredor do farol: motes/);
});

test("etapa2 arena farol propria so no pro, baseline herda costa", () => {
  assert.match(cenas, /FAROL_MAP_ID && typeof artMode !== "undefined" &&\s+artMode === "pro"\) return "farol"/);
  assert.match(cenas, /Arena propria do Interior do Farol Partido/);
  assert.match(cenas, /farol:\[\["#7E786C"/);
});

test("etapa2 titulo aceita autosave dentro do farol/galeria", () => {
  assert.match(titulo, /"interior_do_farol"/);
  assert.match(titulo, /"galeria_inundada"/);
  assert.match(titulo, /p\.mapId === "costa_do_naufragio" &&\s+typeof p\.px/);
});
