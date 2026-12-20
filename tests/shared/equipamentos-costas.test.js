'use strict';
/* Playtest 2026-12-19: equipamento so tinha frente. Trava a regra:
   todo slot (e toda peca da Lua vestivel) tem mapa de costas e de
   lado, 16 ou 20 de largura (overflow chifres/braco), e detalhe frontal (gema/pingente/olho) nao
   aparece de costas. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const src = readFileSync(join(__dirname, '..', '..', 'src/game',
  'mundo/12-cenario-e-personagens.js'), 'utf8');

function extrair(nome) {
  const ini = src.indexOf('var ' + nome + ' = {');
  assert.ok(ini >= 0, nome + ' existe');
  const fim = src.indexOf('\n    };', ini);
  const bloco = src.slice(ini, fim);
  const out = {};
  const re = /"?(\w+)"?: \[([^\]]*)\]/g;
  let m;
  while ((m = re.exec(bloco))) {
    out[m[1]] = [...m[2].matchAll(/"([^"]*)"|EQ20|EQ_/g)]
      .map((r) => r[1] || (r[0] === 'EQ20' ? '.'.repeat(20) : '................'));
  }
  return out;
}
const SLOTS = ['elmo', 'armadura', 'escudo', 'luvas', 'botas', 'amuleto', 'anel'];
const LUA = ['iris', 'elmo_vigia', 'anel', 'luvas', 'botas', 'manto',
  'veu', 'coracao', 'couraca', 'escudo'];

for (const [nome, chaves] of [['EQUIP_LAYERS_UP', SLOTS],
  ['EQUIP_LAYERS_SIDE', SLOTS], ['LUA_LAYERS_UP', LUA],
  ['LUA_LAYERS_SIDE', LUA]]) {
  test(nome + ': todos os itens, largura 16/20 com overflow', () => {
    const mapas = extrair(nome);
    for (const k of chaves) {
      assert.ok(mapas[k], nome + '.' + k);
      for (const linha of mapas[k]) assert.ok([16, 20].includes(linha.length), k + ' largura ' + linha.length);
      assert.ok([16, 18].includes(mapas[k].length), k + ' altura ' + mapas[k].length);
      assert.ok(mapas[k].some((l) => /[^.]/.test(l)), k + ' nao vazio');
    }
  });
}
test('costas sem detalhe frontal: sem gema em elmo/armadura/amuleto', () => {
  const up = extrair('EQUIP_LAYERS_UP');
  for (const k of ['elmo', 'armadura', 'amuleto'])
    assert.ok(!up[k].join('').includes('g'), k + ' de costas sem gema');
  const lua = extrair('LUA_LAYERS_UP');
  for (const k of ['iris', 'coracao'])
    assert.ok(!lua[k].join('').includes('K'), k + ' de costas sem olho');
});
test('selecao por orientacao no overlay e arma recebe orient', () => {
  assert.match(src, /orient === "up" && LUA_LAYERS_UP/);
  assert.match(src, /orient === "side" && LUA_LAYERS_SIDE/);
  assert.match(src, /layer = EQUIP_LAYERS_UP\[order\[i\]\]/);
  assert.match(src, /layer = EQUIP_LAYERS_SIDE\[order\[i\]\]/);
  assert.match(src, /pubWeaponType, orient\)/);
});
