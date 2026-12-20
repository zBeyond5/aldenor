"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const sprites = read("src/game/arte/10-iluminacao-e-sprites.js");
const cenario = read("src/game/mundo/12-cenario-e-personagens.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");
const coop = read("src/game/coop/25-multiplayer-flag.js");
const titulo = read("src/title/03-titulo-criacao.js");

test("etapa8 raster pro: contorno seletivo SE, sem bevel emborrachado, sem veu invertido", () => {
  assert.match(sprites, /Personagens B Pro \(etapa 8, só \?art=pro\)/);
  assert.match(sprites, /contorno seletivo SE: sombra assenta, luz respira/);
  // anti-emborrachado: sem bevel por celula (luz/sombra do mapa cru)
  assert.doesNotMatch(sprites, /topo do cluster: luz NW/);
  assert.match(sprites, /anti-emborrachado/);
  assert.match(sprites, /clarão de impacto: silhueta limpa/);
  assert.match(sprites, /var key = \(pro \? "p" : ""\)/);
  // baseline preservada: contorno integral + gradiente historico
  assert.match(sprites, /drawSpriteOutline\(g, map, pal, scale, flip\);/);
  assert.match(sprites, /vg\.addColorStop\(0, "rgba\(16,14,34,0\.30\)"\)/);
});

test("etapa8 retratos pro: cada NPC nomeado com a propria silhueta", () => {
  for (const [who, spr] of [
    ["Maren, a faroleira", "MAREN_SPR"], ["Tomas, o sucateiro", "TOMAS_SPR"],
    ["Irmã Lúcia", "LUCIA_SPR"], ["Ivo, vigia aposentado", "IVO_SPR"],
    ["Brann, o mineiro", "BRANN_SPR"], ["Sibila, a cartógrafa", "SIBILA_SPR"],
    ["Violeta, a violeira", "VIOLETA_SPR"], ["Criança da Vila", "CRIANCA_SPR"],
  ]) assert.ok(sprites.includes(`"${who}": [${spr},`), who);
  assert.match(sprites, /Fundo de retrato pro: carvão do DESIGN\.md com luz quente NW/);
  // baseline continua com o mapa historico (preservado, nao apagado)
  assert.match(sprites, /if \(who === "Maren, a faroleira"\) return \{ spr: VILLAGER/);
});

test("etapa8 exploracao/batalha: sombra NPC, marcador losango, rim NW, selo elite", () => {
  assert.match(cenario, /sombra projetada por horário assenta o NPC/);
  assert.match(cenario, /losango carmesim com núcleo marfim/);
  assert.match(cenario, /Armas simplificadas \(100exec\)/);
  assert.match(cenario, /Anel do conjunto contido/);
  assert.match(cenario, /equipamento veste material, raridade é acento/);
  assert.match(cenario, /WEAPON_MAPS/);
  assert.match(cenario, /etapa 8 pro: aura presente/);
  assert.match(cenas, /rim do lado da luz \(NW\)/);
  assert.match(cenas, /selo de elite em losangos bronze/);
  // baseline: "!" rosa e coroa amarela preservados
  assert.match(cenario, /ctx\.fillStyle = "#E09AA0";/);
  assert.match(cenas, /ctx\.fillStyle = "#F2C063";/);
});

test("etapa8 coop identificado por forma e criacao sem azul orfao", () => {
  assert.match(coop, /identificação do parceiro por forma — losango/);
  assert.match(coop, /mesmo losango bronze de identificação da/);
  assert.match(titulo, /escudo veste a cor do traje com aro bronze e luz NW/);
  assert.match(titulo, /brilho contido na lâmina, sem cruz cartoon/);
  assert.match(titulo, /mesma luz NW por cluster do mundo \(etapa 8\)/);
  // contrato coop intocado: aparencia/equipamento publicos seguem o caminho
  assert.match(coop, /appearanceSprite\(frameName, frameMap, orient, p\.appearance\)/);
  assert.match(coop, /sanitizePubEquip\(p\.pubEquip\)/);
});
