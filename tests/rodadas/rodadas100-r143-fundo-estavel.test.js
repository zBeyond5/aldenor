const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// r143 (playtest 23:27): fundo/luz estáveis no mesmo mapa. O véu
// regional era escolhido por limiar da posição do herói e pintava a
// tela inteira; agora é gradiente ancorado no mundo. Prova medida
// em captura 390×844 (cor média): py12→11 antes (97,99,65)→
// (73,89,62), depois (87,95,67)→(86,94,67); px17→18 ΔB +18→+2.
test('r143: grade regional em espaço de mundo, sem limiar do herói', () => {
  const s = fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js', 'utf8');
  assert.doesNotMatch(s, /S\.py <= 4|S\.px >= 18 && S\.py|S\.py < 12/);
  assert.match(s, /createLinearGradient\(0, 0, 0, ROWS \* TILE\)/);
  assert.match(s, /createRadialGradient\(/);
  assert.match(s, /REGION_GRADE_CACHE/);
});

test('r143: exposição da Lua ao sair do refúgio é gradual (6 tiles)', () => {
  const s = fs.readFileSync('src/game/arte/10-iluminacao-e-sprites.js', 'utf8');
  assert.match(s, /\(12 - S\.py\) \/ 6/);
  assert.doesNotMatch(s, /\(12 - S\.py\) \/ 3/);
});
