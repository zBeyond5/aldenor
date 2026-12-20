const assert = require('node:assert/strict');
const test = require('node:test');

const { gameVM } = require('../support/game-vm');

function guide({ grid, map = 'cripta', start: [px, py], target }) {
  const S = { px, py, mapId: map, mode: 'explore', quests: {} };
  const vm = gameVM({
    S,
    prefGuideTrail: true,
    objectiveTarget: () => target,
  });
  const { context, load, evaluate } = vm;
  load('game/mundo/00-mapas-e-sprites.js');
  load('game/sistemas/03-progressao-e-cerimonia.js');
  load('game/mundo/04-costa-e-minas.js');
  load('game/sistemas/06-estado-e-equipamentos.js', '    function curMap(', '    function unlock(');
  load('game/mundo/15-movimento-e-interacao.js', '    function tileAt(', '    function tryMove(');
  load('game/mundo/13-renderizacao-das-cenas.js', '    var GUIDE_EXITS', '    function drawGuideTrail(');
  if (grid) {
    context.curMap = () => grid;
    context.COLS = grid[0].length;
    context.ROWS = grid.length;
  }
  return {
    S,
    path: () => structuredClone(evaluate('guidePath().map(function (p) { return [p.x, p.y]; })')),
    reached: () => evaluate('guideBfs(guideGoalTiles(objectiveTarget()), false).reached'),
  };
}

test('BFS acha o caminho mínimo na mesma região contornando paredes reais da colisão', () => {
  const route = guide({
    grid: ['TTTTTT', 'T.TT.T', 'T....T', 'TTTTTT'],
    start: [1, 1],
    target: { map: 'cripta', x: 4, y: 1 },
  });
  assert.equal(route.reached(), true);
  assert.deepEqual(route.path(), [[1, 1], [1, 2], [2, 2], [3, 2], [4, 2], [4, 1]]);
});

test('ao chegar, sobra apenas a posição atual', () => {
  const route = guide({ start: [15, 17], target: { map: 'cripta', x: 15, y: 17 } });
  assert.equal(route.reached(), true);
  assert.deepEqual(route.path(), [[15, 17]]);
});

test('objetivo nas Minas guia primeiro à saída real da Cripta para Pedraverde', () => {
  const route = guide({ start: [15, 16], target: { map: 'minas_de_brasa', x: 3, y: 6 } });
  assert.equal(route.reached(), true);
  assert.deepEqual(route.path(), [[15, 16], [15, 17], [15, 18]]);
});

test('portão fechado interrompe a trilha e a missão ativa libera a passagem', () => {
  const wall = 'TTTTTTTTTTTTT';
  const route = guide({
    grid: [...Array(6).fill(wall), 'TTTTT...D...T', wall],
    map: 'minas_de_brasa',
    start: [5, 6],
    target: { map: 'minas_de_brasa', x: 11, y: 6 },
  });
  assert.equal(route.reached(), false);
  assert.deepEqual(route.path(), [[5, 6], [6, 6], [7, 6]]);

  route.S.quests.fumaca_nas_montanhas = 'active';
  assert.equal(route.reached(), true);
  assert.deepEqual(route.path(), [[5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6]]);
});

test('objetivo isolado termina a busca com uma rota parcial', () => {
  const route = guide({
    grid: ['TTTTTT', 'T..T.T', 'TTTTTT'],
    start: [1, 1],
    target: { map: 'cripta', x: 4, y: 1 },
  });
  assert.equal(route.reached(), false);
  assert.deepEqual(route.path(), [[1, 1], [2, 1]]);
});
