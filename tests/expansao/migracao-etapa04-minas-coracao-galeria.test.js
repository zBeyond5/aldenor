"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const terreno = read("src/game/mundo/11-terreno-e-decoracao.js");
const cenario = read("src/game/mundo/12-cenario-e-personagens.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");

test("etapa4 minas/coracao: tile proprio, chao x parede, sem quadriculacao", () => {
  const minas = art.slice(art.indexOf("function artProMinasTile"),
    art.indexOf("function artProGaleriaTile"));
  assert.match(minas, /PAREDE basalto\/rocha negra, valor baixo/);
  assert.match(minas, /PISO de cinza quente: valor medio/);
  assert.match(minas, /nunca a mesma/);
  assert.match(minas, /fora\) \{ artProPx\(px, py, 16, 16, P\.wall\)/);
  assert.doesNotMatch(minas, /px, py \+ 7, 16, 1/); // sem junta de tijolo
  assert.match(terreno, /artProMinasTile\(mapId, x, y, t, M\)/);
});

test("etapa4 componentes preservados: viga/lanterna/cascalho/fuligem/cristal", () => {
  const minas = art.slice(art.indexOf("function artProMinasTile"),
    art.indexOf("function artProGaleriaTile"));
  assert.match(minas, /viga de escoramento \+ lanterna do modelo, mesmos lugares/);
  assert.match(minas, /\(x \* 3 \+ y \* 5\) % 11 === 0/);
  assert.match(minas, /cascalho\/carvao do modelo/);
  assert.match(minas, /fuligem \+ reflexo de brasa/);
  assert.match(minas, /cristal-ember na parede/);
  assert.match(minas, /fissura com brasa do modelo \+ lasca de cristal/);
  assert.match(minas, /trilho assentado/);
  assert.match(minas, /fornalha assentada/);
  assert.match(minas, /portao fechado: grade, travessas, cadeado/);
});

test("etapa4 coracao landmark proprio: cristal + veios de ouro", () => {
  assert.match(art, /function artProCoracaoCrystal/);
  assert.match(art, /cristal-ember landmark central|Landmark do Coracao/);
  assert.match(art, /veios de ouro convergindo para o cristal do canal/);
  assert.match(cenario, /add\("coracaocrystal", 15, 6, 7 \* TILE\)/);
  assert.match(cenario, /artProCoracaoCrystal\(px, py\)/);
});

test("etapa4 galeria propria sem heranca das minas", () => {
  const gal = art.slice(art.indexOf("function artProGaleriaTile"),
    art.indexOf("function artProCoracaoCrystal"));
  assert.match(gal, /AGUA rasa profunda continua, sem listra/);
  assert.match(gal, /trilho submerso\/encharcado/);
  assert.match(gal, /fungo palido raro, nunca neon/);
  assert.match(gal, /escoramento molhado \+ lanterna \(mesmos lugares\)/);
  assert.match(terreno, /artProGaleriaTile\(x, y, t, M\); \/\* galeria propria, sem heranca \*\//);
});

test("etapa4 marcos/pontos semanticos, estados preservados, so no pro", () => {
  for (const kind of ["vagonete", "carvao", "molde", "canal", "viga", "placa_turno"])
    assert.match(art, new RegExp(`k === "${kind}"`), kind);
  for (const ref of ["voz_da_forja", "boca_do_poco", "bau_capataz",
                     "bigorna", "veio_tremor", "tocha_galeria"])
    assert.match(art, new RegExp(`ref === "${ref}"`), ref);
  assert.match(art, /estado do modelo preservado/);
  assert.match(cenario, /artProMarcoMinas\(mk, px, py\)/);
  assert.match(cenario, /artProMinasPoint\(e\.ref, px, py\)/);
});

test("etapa4 VFX fogo/agua/cristal por horario, Lua carmesim", () => {
  assert.match(terreno, /minas\/coracao\/galeria pro \(etapa 4\)/);
  assert.match(terreno, /faisca ~0,8s/);
  assert.match(terreno, /anel de gota/);
  assert.match(terreno, /fissura de cristal pulsando lento/);
  assert.match(terreno, /lanterna da viga: halo que respira/);
});

test("etapa4 arenas proprias 4 horarios, baseline herda minas", () => {
  assert.match(cenas, /Arenas proprias B Pro \(etapa 4\)/);
  assert.match(cenas, /cristal-ember landmark central, facetado/);
  assert.match(cenas, /agua espelhada: reflexos verticais quebrados/);
  assert.match(cenas, /return "coracao";/);
  assert.match(cenas, /return "galeria";/);
  // baseline continua herdando a arena das minas do modelo
  assert.match(cenas, /battleStoneWall\("#322e32"/);
  assert.match(cenas, /GALERIA_MAP_ID\) return "minas";/);
});
