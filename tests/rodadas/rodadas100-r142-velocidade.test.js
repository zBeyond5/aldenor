const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = (f) => fs.readFileSync(f, 'utf8');

// r142 (playtest 23:28): personagem ~20% mais lento em todos os
// modos, animação sincronizada sem patinar, predição coop na mesma
// cadência, encontros por distância intactos.
test('r142: cadência canônica única 188/175 ms', () => {
  const s06 = read('src/game/sistemas/06-estado-e-equipamentos.js');
  assert.match(s06, /var PASSO_MS = 188, PASSO_MIN_MS = 175;/);
  assert.ok(Math.abs(1000 / 188 / (1000 / 150) - 0.8) < 0.01); // −20%
  assert.match(read('src/game/mundo/15-movimento-e-interacao.js'),
    /nowStep - lastStepAt < PASSO_MIN_MS/);
  assert.match(read('src/game/ui/23-acoes-e-controles.js'), /\}, PASSO_MS\);/);
  // Coop: trava que faltava na predição + backpressure proporcional.
  const s25 = read('src/game/coop/25-multiplayer-flag.js');
  assert.match(s25, /nowCoopStep - \(coop\.lastStepAt \|\| 0\) < PASSO_MIN_MS/);
  assert.match(s25, /coop\.rttMs \/ PASSO_MS/);
  // Servidor: token bucket proporcional (145/0,8).
  assert.match(read('src/coop/servidor/room.js'), /MOVE_RATE_MS = 181/);
});

test('r142: animação acompanha sem patinar', () => {
  // Deslize 168→210 ms e ciclo de poses 468→583 ms: mesma razão
  // deslize/cadência (1,12) e poses por passo (3,1) de antes.
  assert.match(read('src/game/mundo/12-cenario-e-personagens.js'), /dur: 210/);
  assert.match(read('src/game/arte/01-animacoes-e-icones.js'),
    /Math\.floor\(t \/ 4\.375\) % 8/);
  assert.ok(Math.abs(210 / 188 - 168 / 150) < 0.01);
  // Teclado segurado sem quantização p/ 200 ms (acumulador).
  assert.match(read('src/game/mundo/15-movimento-e-interacao.js'),
    /lastHeldMove \+ PASSO_MS \* 60 \/ 1000/);
});
