// anti-emborrachado (playtest 2026-12-19): matriz normal, jogo nao.
// Causa: bevel por celula (0.3 celula -> celula inteira em escala 1)
// + gradiente source-atop + contorno de celula inteira + blit fracionario.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const src10 = readFileSync(join(__dirname, '..', '..', 'src/game/arte/10-iluminacao-e-sprites.js'), 'utf8');
const src12 = readFileSync(join(__dirname, '..', '..', 'src/game/mundo/12-cenario-e-personagens.js'), 'utf8');
const src14 = readFileSync(join(__dirname, '..', '..', 'src/game/mundo/14-loop-e-desempenho.js'), 'utf8');

test('drawSpritePro sem bevel por celula nem gradiente sobre o sprite', () => {
  const ini = src10.indexOf('function drawSpritePro');
  const fim = src10.indexOf('var VIVID_CACHE', ini);
  const corpo = src10.slice(ini, fim);
  assert.doesNotMatch(corpo, /rgba\(255,226,170/);
  assert.doesNotMatch(corpo, /createLinearGradient/);
  assert.match(corpo, /scale >= 3/); // contorno so onde fio de 1px cabe
  assert.match(corpo, /var t = 1;/);
});

test('blit e batalha em escala uniforme, destino inteiro', () => {
  assert.match(src14, /1 \+ Math\.round\(CAM\.x - CAM\.rx\)/);
  assert.match(src14, /Math\.floor\(s \* 16\) \/ 16/); // cena maior no retrato (playtest Miguel)
  assert.match(src12, /Math\.round\(w \* 18 \/ 16\)/);
  assert.match(src12, /if \(w !== 16 \|\| h !== 16\)/);
});

function extrair(src, nome) {
  const ini = src.indexOf('var ' + nome + ' = {');
  const bloco = src.slice(ini, src.indexOf('\n    };', ini));
  const out = {};
  let m; const re = /"?(\w+)"?: \[([^\]]*)\]/g;
  while ((m = re.exec(bloco)))
    out[m[1]] = [...m[2].matchAll(/"([^"]*)"|EQ20|EQ_/g)].map((r) => r[1] || (r[0] === 'EQ20' ? '.'.repeat(20) : '................'));
  return out;
}

test('olhos livres: capacete cobre cabelo, rosto aberto (y6)', () => {
  // grade 20x18: corpo em (2,2), olhos y6 -> linha 8, x5/x10 -> 7/12
  for (const nome of ['EQUIP_LAYERS', 'EQUIP_LAYERS_SIDE']) {
    const elmo = extrair(src12, nome).elmo;
    assert.equal(elmo.length, 18, nome);
    for (let x = 6; x <= 13; x++) assert.equal(elmo[8][x], '.', nome + ' olho x' + x);
    assert.ok(elmo[0].includes('d'), nome + ' chifre overflow');
  }
});

test('peito normal: armadura na largura do torso, sem centro claro', () => {
  const arm = extrair(src12, 'EQUIP_LAYERS').armadura;
  for (const y of [8, 9, 10]) {
    assert.ok(!arm[y].includes('M'), 'sem highlight estufado linha ' + y);
    assert.equal(arm[y].indexOf('m'), y === 8 ? 2 : 4); // pauldron y8 x2-13, torso x4-11
    assert.equal(arm[y].lastIndexOf('m'), y === 8 ? 13 : 11);
  }
});

test('braco estendido ombro-cotovelo-luva, perna visivel', () => {
  const luvas = extrair(src12, 'EQUIP_LAYERS').luvas; // grade 20, corpo x+2
  assert.ok(luvas[9][4] === 'm' && luvas[9][15] === 'm'); // cotovelo
  assert.ok(luvas[11][2] === 'd' && luvas[11][17] === 'd'); // luva overflow
  const botas = extrair(src12, 'EQUIP_LAYERS').botas;
  assert.equal(botas[13], '................'); // perna
  assert.ok(botas[15].includes('d'));
});
