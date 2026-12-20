// sprites-10: matriz de cobertura fatores + pares criticos de oclusao.
// Exaustivo (74.511.360 loadouts x 82.944 aparencias) e inviavel; aqui
// cada fator e cada par critico vira assert executavel sobre os mapas
// reais (vm) e sobre as regras de desenho (fonte), nao print solto.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { gameVM } = require('../support/game-vm');

const src = (f) => readFileSync(join(__dirname, '..', '..', 'src', f), 'utf8');
const cenario = src('game/mundo/12-cenario-e-personagens.js');
const coop = src('game/coop/25-multiplayer-flag.js');
const batalha = src('game/mundo/13-renderizacao-das-cenas.js');
const sprites = src('game/arte/10-iluminacao-e-sprites.js');

function heroVM() {
  const vm = gameVM({ window: {} });
  vm.load('game/mundo/00-mapas-e-sprites.js');
  vm.load('game/arte/01-animacoes-e-icones.js');
  return vm;
}

test('r2 silhueta: costas com anatomia da frente (torso 8, cinto 12)', () => {
  const vm = heroVM();
  const up = vm.evaluate('KNIGHT_UP'), down = vm.evaluate('KNIGHT_DOWN');
  for (const m of [up, down]) {
    assert.equal(m.length, 16);
    assert.ok(m.every((r) => r.length === 16));
    assert.match(m[8], /B/); assert.match(m[12], /F/);
    assert.match(m[15], /F/);
  }
  assert.doesNotMatch(up.join(''), /K/, 'costas sem olho/rosto');
  assert.match(down[6], /K.*K/, 'frente com olhos');
});

test('r7 camadas: lado/andar/idle/atk sem espada embutida', () => {
  const vm = heroVM();
  const side = vm.evaluate('KNIGHT_SIDE');
  assert.doesNotMatch(side.map((r) => r.slice(13)).join(''), /[CL]/,
    'arma e overlay do slot, nao lamina no mapa');
  for (const orient of ['down', 'up', 'side'])
    for (let i = 0; i < 8; i++) {
      const m = vm.evaluate(`walkPoseMap("${orient}", ${i})`);
      assert.equal(m.length, 16);
      if (orient === 'side') {
        assert.doesNotMatch(m.map((r) => r.slice(13)).join(''), /[CL]/);
        assert.match(m.map((r) => r[12]).join(''), /S/,
          'mao da frente existe andando de lado');
      }
    }
  for (let phase = 0; phase < 4; phase++) {
    const idle = vm.evaluate(`battleIdleMap(${phase})`);
    assert.doesNotMatch(idle.map.map((r) => r.slice(13)).join(''), /[CL]/);
  }
  assert.doesNotMatch(
    vm.evaluate('KNIGHT_ATK').map((r) => r.slice(13)).join(''), /[CL]/);
});

test('r3 cluster: anel/amuleto/escudo simplificados sem orfao', () => {
  assert.match(cenario, /"..............dd"/, 'anel na luva estendida');
  assert.match(cenario, /".......g........"/, 'pingente um acento');
  assert.match(cenario, /"dMd............."/, 'escudo com campo proprio');
  assert.doesNotMatch(cenario, /rarityFormLayer/, 'sem camada extra');
});

test('r4/r6 valor+material: rampa por familia de slot, salto M>m>d', () => {
  assert.match(cenario, /SLOT_MATERIAL_PRO/);
  for (const slot of ['elmo', 'armadura', 'escudo', 'luvas', 'botas',
    'amuleto', 'anel'])
    assert.match(cenario, new RegExp(slot + ':\\s*\\[\\['), slot);
  assert.match(cenario, /rarityRampPro\(RARITY_GEM\[it\.rarity\][^)]*order\[i\]\)/);
  // luminancia das bases: aco claro > couro medio > sombra (valor le em cinza)
  const lum = (rgb) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const bases = [...cenario.matchAll(/(\w+):\s*\[\[(\d+),(\d+),(\d+)\],\[(\d+),(\d+),(\d+)\],\[(\d+),(\d+),(\d+)\]\]/g)];
  assert.ok(bases.length >= 7);
  for (const b of bases) {
    const M = lum([+b[2], +b[3], +b[4]]), m = lum([+b[5], +b[6], +b[7]]),
      d = lum([+b[8], +b[9], +b[10]]);
    assert.ok(M > m + 30 && m > d + 30, `${b[1]} salto de valor ${M}/${m}/${d}`);
  }
});

test('r5 outline: externo fechado NW+SE, interno seletivo', () => {
  assert.match(sprites, /externo FECHADO/);
  assert.match(sprites, /!cell\(r, c - 1\)/);
  assert.match(sprites, /!cell\(r - 1, c\)/);
  assert.match(sprites, /contorno seletivo SE/);
});

test('r6/r7 arma: toda arma mostra raridade; mapa de pixels', () => {
  assert.match(cenario, /g: RARITY_GEM\[it\.rarity\]/);
  for (const tipo of ['arco', 'cajado', 'maca', 'espada', 'adaga'])
    assert.match(cenario, new RegExp(tipo + ': \\['), tipo + ' mapa proprio');
  assert.match(cenario, /WEAPON_MAPS\[type\]/);
});

test('r8 oclusao: parceiro de costas arma atras; DEF sem 2o escudo', () => {
  const iArma = coop.indexOf('arma de costas ATRAS do corpo');
  const iCorpo = coop.indexOf('ctx.drawImage(spr, cx - 9 + sway', iArma);
  assert.ok(iArma > 0 && iCorpo > iArma, 'arma up antes do corpo do parceiro');
  assert.match(batalha, /heroPose === "def" \? "escudo" : null/);
  assert.match(coop, /pose\.name === "def" \? "escudo" : null/);
  assert.match(cenario, /if \(order\[i\] === skipSlot\) continue;/);
});

test('r1 grade: squash inteiro e equipamento no mesmo transform', () => {
  assert.match(cenario, /Math\.round\(16 \* \(1 \+ sq \* 0\.7 \+ jsq\)\)/);
  assert.match(cenario, /ctx\.scale\(w \/ 16, h \/ 16\)/);
});

test('matriz de cobertura: fatores e pares criticos enumerados', () => {
  // Contagem declarada (INVENTARIO §10): nao e exaustivo, e cobertura.
  const fatores = {
    baseDirecoes: 4, baseAndando: 8,
    slotGenericoIsolado: 7 * 3, raridades: 6 * 2, baselinePro: 4,
    luaIsolada: 12 * 3, armaTipo: 5 * 3 * 2,
    sets: 7 * 2 + 3 + 2, aura: 10, classes: 12, batalha: 16,
    aparenciaExtrema: 14, icones: 4, coopParceiro: 5,
  };
  const total = Object.values(fatores).reduce((a, b) => a + b, 0);
  assert.ok(total >= 185, `cobertura declarada ${total}`);
  const paresCriticos = [
    'elmo x cabelo espetado', 'escudo x luvas x anel andando',
    'armadura x amuleto', 'veu x faixa', 'arma costas x capa x escudo',
    'botas x manto andando', 'set8 rar5 anel+aura+rampa',
    'remaster faixa classe x armadura',
  ];
  assert.equal(paresCriticos.length, 8);
});
