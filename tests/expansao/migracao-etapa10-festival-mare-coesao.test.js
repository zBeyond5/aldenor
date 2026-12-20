"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const art = read("src/game/arte/10b-art-assets.js");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");

test("etapa10 festival pro: componentes do modelo preservados, so pro", () => {
  // gate: pro + vila + festival ativo; baseline historico intacto fora dele
  assert.match(art, /function artProFestivalAtivo\(\) \{\s+return artMode === "pro"/);
  assert.match(art, /festivalAtual\(\)\.ativa/);
  assert.match(cenas, /artProFestival\(now\)/);
  assert.match(cenas, /r191 bandeirolas\+barracas/);
  assert.match(cenas, /\[\[7, 18\], \[17, 18\]\]/); // ancoradouros do modelo
  // mesmos ancoradouros e paleta do modelo, refeitos B Pro
  assert.match(art, /artProFestBarraca\(7, 18, "#8D4145"\); artProFestBarraca\(17, 18, "#557653"\)/);
  for (const cor of ["#8D4145", "#C9A66B", "#557653", "#69547C"])
    assert.ok(art.includes(cor), cor);
  // corda com catenaria + bandeirola triangular sombreada + balanco
  assert.match(art, /quadraticCurveTo/);
  assert.match(art, /rgba\(20,14,10,0\.28\)/);
  // confete e notas respeitam reduce-motion; lanterna nasce no entardecer
  assert.match(art, /if \(!reduz\) \{ \/\* confete contido/);
  assert.match(art, /notas da Violeta/);
  assert.match(art, /t >= 1 && t < 3 && artProFestivalAtivo\(\)/);
});

test("etapa10 mare pro: estado legivel sem mudar regra", () => {
  assert.match(art, /function artProMare\(now\)/);
  assert.match(art, /S\.mapId !== COSTA_MAP_ID/);
  assert.match(art, /mareBaixa\(\)\.ativa/);
  assert.match(art, /faixa molhada irregular/);
  assert.match(art, /espuma recuada/);
  assert.match(art, /espuma na areia/);
  assert.match(cenas, /artProMare\(now\)/);
  // arena costa: recuo so no pro, baseline preservada
  assert.match(cenas, /var mareArena = typeof artMode !== "undefined" && artMode === "pro"/);
  assert.match(cenas, /mareArena \? 196 : 212/);
});

test("etapa10 coesao: nenhuma regra de jogo tocada na camada", () => {
  // camada so desenha: sem escrita em S., sem RNG do jogo
  const trecho = art.slice(art.indexOf("Etapa 10: Festival"),
    art.indexOf("function artDrawAtmosphere"));
  assert.ok(trecho.length > 1000);
  assert.doesNotMatch(trecho, /S\.\w+\s*=[^=]/);
  assert.doesNotMatch(trecho, /Math\.random/);
  assert.doesNotMatch(trecho, /localStorage|fetch\(/);
});
