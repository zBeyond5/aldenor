const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

// Ciclo de andar guiado por manequim (protótipo B, 2026-12-15):
// compõe as poses de verdade a partir dos mapas-base do jogo.
function loadCycle() {
  const base = read('src/game/mundo/00-mapas-e-sprites.js');
  const grab = name => {
    const start = base.indexOf(`var ${name} = [`);
    const body = base.slice(start, base.indexOf('];', start));
    return [...body.matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  };
  const src = read('src/game/arte/01-animacoes-e-icones.js');
  const start = src.indexOf('var WALK_LEGS_FRONT');
  const end = src.indexOf('try {\n      window.AldenorWalkCycle');
  const code = src.slice(start, end);
  const fn = new Function('KNIGHT_DOWN', 'KNIGHT_UP', 'KNIGHT_SIDE',
    code + '; return { poses: WALK_POSES, map: walkPoseMap, idx: walkPoseIndex };');
  return fn(grab('KNIGHT_DOWN'), grab('KNIGHT_UP'), grab('KNIGHT_SIDE'));
}

test('8 poses com fases de peso e braços em oposição às pernas', () => {
  const { poses } = loadCycle();
  assert.equal(poses.length, 8);
  assert.deepEqual(poses.map(p => p.f),
    ['contato', 'descida', 'passagem', 'impulso',
     'contato', 'descida', 'passagem', 'impulso']);
  // desce ao receber o peso, sobe na passagem
  assert.equal(poses[1].bob, 1);
  assert.equal(poses[2].bob, -1);
  // braço esquerdo oposto ao direito em toda pose de contato
  assert.equal(poses[0].aL, -poses[0].aR);
  assert.equal(poses[4].aL, -poses[4].aR);
  // transferência lateral de peso troca de lado na segunda metade
  assert.equal(poses[0].sway, -poses[4].sway);
});

test('mapas compostos são 16×16 com pés e mãos em toda pose/direção', () => {
  const { map } = loadCycle();
  for (const orient of ['down', 'up', 'side']) {
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const m = map(orient, i);
      assert.equal(m.length, 16);
      m.forEach(row => assert.equal(row.length, 16));
      const feet = m.slice(13).join('').split('').filter(c => c === 'F').length;
      assert.ok(feet >= 4, `${orient} pose ${i} tem pés (${feet})`);
      seen.add(m.join('\n'));
    }
    assert.ok(seen.size >= 6, `${orient}: poses distintas (${seen.size})`);
  }
  // lado mantém a espada do mapa base acompanhando o braço
  assert.ok(map('side', 0).join('').includes('L'));
});

test('ciclo de ~583 ms (r142 −20%): índice avança 8 poses em 35 ticks', () => {
  const { idx } = loadCycle();
  assert.equal(idx(0), 0);
  assert.equal(idx(34), 7);
  assert.equal(idx(35), 0);
});

test('solo e parceiro usam o ciclo; batalha e reduce-motion intactos', () => {
  const solo = read('src/game/mundo/12-cenario-e-personagens.js');
  assert.ok(solo.includes('WALK_POSES[walkPoseIndex(tick)]'));
  assert.ok(solo.includes('equipPoseLayer')); // botas dos pés, luvas nas mãos
  const coop = read('src/game/coop/25-multiplayer-flag.js');
  assert.ok(coop.includes('WALK_POSES[walkPoseIndex(tick)]'));
  // batalha chama o overlay sem pose: camadas estáticas de sempre
  const cena = read('src/game/mundo/13-renderizacao-das-cenas.js');
  assert.ok(cena.includes('drawEquipmentOverlay(90 + (b.pLunge || 0), 298 + heroBob, 5, false,'));
});
