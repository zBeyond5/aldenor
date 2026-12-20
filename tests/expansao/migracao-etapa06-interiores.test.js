"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const painel = read("src/game/ui/20-painel-e-hud.js");
const css = read("src/styles/16-superficies-abas.css");
const cena = art.slice(art.indexOf("Interiores de servico B Pro"),
  art.indexOf("/* Fundo distante em paralaxe"));

test("etapa6 interiores de servico: cena so no pro, painel do modelo preservado", () => {
  assert.match(cena, /function artProInteriorSceneHtml\(shopId, tabId\)/);
  assert.match(cena, /if \(artMode !== "pro"\) return "";/);
  assert.match(cena, /baseline\/hybrid\/signature\/padrao iguais/);
  // painel: cena entra antes do cabecalho, abas/precos/acoes intocados
  assert.match(painel, /artProInteriorSceneHtml\(S\.shopId, active\.id\)/);
  assert.match(painel, /panel\.innerHTML = cena \+ '<div class="shop-head">'/);
  assert.match(painel, /artProPaintInteriorScenes\(panel\)/);
  assert.match(css, /\.shop-scene\{[^}]*image-rendering:pixelated/);
});

test("etapa6 composicao gate B: tres planos, um foco, sem quadriculacao", () => {
  assert.match(cena, /parede continua sem quadriculacao/);
  assert.match(cena, /tres planos \(janela\/horario ao fundo/);
  assert.match(cena, /um foco/);
  assert.match(cena, /junta de pedra esparsa e irregular — nunca grade\/quadricula/);
  assert.match(cena, /paredes laterais em perspectiva: profundidade sutil/);
  assert.match(cena, /primeiro plano: balcao continuo/);
  assert.match(cena, /vinheta de profundidade/);
  // componentes semanticos de cada interior
  assert.match(cena, /bigorna classica: chifre, face, cintura e base no cepo/);
  assert.match(cena, /rede com caimento \(nunca grade\)/);
  assert.match(cena, /bracos curvos da ancora/);
  assert.match(cena, /carta nautica pregada/);
  assert.match(cena, /escada macica ate o piso/);
  assert.match(cena, /nucleo vertical da lente/);
});

test("etapa6 comerciante e o sprite do modelo, horarios e Lua na janela", () => {
  assert.match(cena, /comerciante: sprite do modelo, atras do balcao/);
  assert.match(cena, /portraitFor\(who\)/);
  assert.match(cena, /spr: ELDER, pal: Object\.assign\(\{\}, PAL, \{ A: "#E9D9B6", U: "#4B5860" \}\)/);
  assert.match(cena, /janela em arco: ceu dos 4 horarios/);
  assert.match(cena, /"#C8D4C2", "#E0B078", "#2C3438", "#4A1E24"/);
  assert.match(cena, /tinta do horario sobre o interior inteiro/);
  assert.match(cena, /feixe contido, varredura lenta/);
});

test("etapa6 VFX com ciclo e reduzir movimento congela", () => {
  assert.match(cena, /particula nasce, deriva e apaga \(ciclo por particula\)/);
  assert.match(cena, /tab === "forja" \? 16 : 10/);
  assert.match(cena, /prefReduceMotion/);
  assert.match(cena, /estado medio, sem deriva/);
  assert.match(cena, /if \(!cv\.isConnected\)/); // loop morre com o painel
});

test("etapa6 farol: coluna assentada no piso, nao nicho escuro", () => {
  const farol = art.slice(art.indexOf("function artProFarolTile"),
    art.indexOf("function artProCriptaTile"));
  assert.match(farol, /coluna assentada no piso do salao/);
  assert.match(farol, /fuste pedra quente/);
  assert.match(farol, /piso em volta/);
});
