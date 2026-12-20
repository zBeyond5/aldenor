"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const terreno = read("src/game/mundo/11-terreno-e-decoracao.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");
const sprites = read("src/game/mundo/00-mapas-e-sprites.js");

test("etapa5 fortaleza mapa: fora do atlas, superficie continua", () => {
  const fort = art.slice(art.indexOf("function artProFortalezaTile"),
    art.indexOf("var DRAGON_PRO"));
  assert.match(fort, /MURO de basalto quente, valor baixo/);
  assert.match(fort, /PATIO de basalto: valor medio contra o muro/);
  assert.match(fort, /nunca grama do atlas/);
  assert.doesNotMatch(fort, /px, py \+ 7, 16, 1/); // sem junta de tijolo
  assert.match(terreno, /artProFortalezaTile\(x, y, t, M\)/);
  assert.match(terreno, /muro virava piso marrom, patio/);
});

test("etapa5 componentes preservados: bandeira/faixa/portao/patio", () => {
  const fort = art.slice(art.indexOf("function artProFortalezaTile"),
    art.indexOf("var DRAGON_PRO"));
  assert.match(fort, /bandeira vinho do modelo, mesmos lugares/);
  assert.match(fort, /y === 0 && x % 5 === 2/);
  assert.match(fort, /faixa de metal do modelo, continua entre tiles/);
  assert.match(fort, /PORTAO: grades, correntes e brasas/);
  assert.match(fort, /cadeado losango/);
  assert.match(fort, /rachadura do patio do modelo/);
  assert.match(fort, /brasa rara do modelo no patio/);
  assert.match(fort, /tocheiro flanqueando o portao/);
});

test("etapa5 VFX tocheiro/portao/cinza por horario, Lua carmesim", () => {
  assert.match(terreno, /fortaleza pro \(etapa 5\)/);
  assert.match(terreno, /faisca ~0,9s: nasce, sobe, apaga/);
  assert.match(terreno, /brasa atras das grades respira/);
  assert.match(terreno, /cinza deriva/);
});

test("etapa5 arena propria 4 horarios, baseline intacta", () => {
  assert.match(cenas, /Arena da Fortaleza B Pro \(etapa 5\)/);
  assert.match(cenas, /portao em arco ao fundo/);
  assert.match(cenas, /braseiros de bacia com tripe/);
  assert.match(cenas, /circulo bronze do modelo, contido/);
  assert.match(cenas, /piso continua abaixo da cena, sem grade/);
  // baseline continua com a arena do modelo (faixas + grade)
  assert.match(cenas, /battlePerspectiveFloor\("#22262F"/);
});

test("etapa5 Malachar pro sem borboleta, modelo preservado", () => {
  assert.match(art, /presenca sem borboleta/);
  assert.match(art, /var DRAGON_PRO = \[/);
  assert.match(art, /function artProDragonMap/);
  assert.match(cenas, /Malachar pro plantado, sem borboleta/);
  assert.match(cenas, /var hover = dragonPro \? 0/);
  assert.match(cenas, /bafo contido: brasa nasce na boca/);
  // sprite do modelo intocado (simetrico, fora do pro)
  assert.match(sprites, /var DRAGON = \[/);
  assert.ok(sprites.includes('"DD' + ".".repeat(28) + 'DD"'));
});
