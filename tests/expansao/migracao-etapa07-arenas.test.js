"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const cenas = read("src/game/mundo/13-renderizacao-das-cenas.js");
const loop = read("src/game/mundo/14-loop-e-desempenho.js");

test("etapa7 arenas externas pro proprias, baseline intacta", () => {
  assert.match(cenas, /Arenas externas B Pro \(etapa 7\)/);
  assert.match(cenas, /ceu em degrade continuo \(sem faixas\)/);
  assert.match(cenas, /astro fora do HUD/);
  assert.match(cenas, /nuvens macias, nunca retangulo/);
  assert.match(cenas, /casas do modelo: parede marfim quente/);
  assert.match(cenas, /caminho de terra contido, bordas irregulares/);
  assert.match(cenas, /clareira: luz filtrada em manchas, nunca faixa/);
  assert.match(cenas, /tronco caido a direita, topo cortado e musgo/);
  assert.match(cenas, /nenuFares e junco do modelo, colados na margem/);
  assert.match(cenas, /poco espelhado no primeiro plano/);
  assert.match(cenas, /farol partido do modelo, inteiro no quadro, sem listras/);
  assert.match(cenas, /mastro do naufragio com vela rasgada/);
  // baseline continua com o palco do modelo (faixas de ceu + pinheiros)
  assert.match(cenas, /ctx\.fillStyle = sky\[0\]; ctx\.fillRect\(0, 0, 480, 80\);/);
  assert.match(cenas, /pine\(x, 176, near, 238\)/);
});

test("etapa7 heroi inteiro e inferior preenchida so no pro", () => {
  assert.match(cenas, /primeiro plano organico e baixo/);
  assert.match(cenas, /heroi inteiro/);
  assert.match(loop, /janela mais larga \(heroi inteiro/);
  assert.match(loop, /var winW = \(arenaBattle\.allies \|\| \[\]\)\.length \? 376 : 320;/); // cena maior no retrato (playtest Miguel)
  assert.match(loop, /placa do inimigo fora do HUD/);
  assert.match(cenas, /inferior preenchida — macro, textura e bordas/);
  assert.match(cenas, /no pro o piso continua exato na borda da cena/);
  assert.match(cenas, /topo e parede, nao ceu/);
  assert.match(cenas, /tapete continua na mesma largura da arena/);
});

test("etapa7 VFX das arenas com ciclo e cor do horario", () => {
  assert.match(cenas, /vida da arena — surgimento, deriva e fim/);
  assert.match(cenas, /fumaca da chamine sobe e some/);
  assert.match(cenas, /folhas caem \/ vaga-lumes/);
  assert.match(cenas, /anel de peixe \+ brilho/);
  assert.match(cenas, /espuma avanca e recua/);
  assert.match(cenas, /lanterna respira, feixe varre/);
  assert.match(cenas, /velas em clusters junto as colunas, sem fileira/);
});

test("etapa7 intencao cor+forma, buffs abaixo, morte SAO e drops preservados", () => {
  assert.match(cenas, /var INTENT_STYLE = \{/);
  assert.match(cenas, /attack:\{cor:"#FF7A6B",marca:"corte"\}/);
  assert.match(cenas, /drawStatusPips\(foePips, g\.ecx \+ \(b\.eLunge \|\| 0\), 220, "foe"\)/);
  const fx = read("src/game/arte/08-efeitos-e-acessibilidade.js");
  assert.match(fx, /desintegração SAO ~1s/);
  const turnos = read("src/game/combate/18-turnos-e-desfechos.js");
  assert.match(turnos, /drops: dropVisuals\.concat\(lines\.slice\(1\)\)/);
});
