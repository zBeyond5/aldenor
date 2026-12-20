const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r65 (paralelo leva2 R1): fetch coop sem timeout pendurava.
test('r65: call() aborta em 8s e online reconecta', () => {
  const t = fs.readFileSync('src/game/coop/25-multiplayer-flag.js', 'utf8');
  assert.ok(t.includes('setTimeout(function () { ctrl.abort(); }, 8000)'));
  assert.ok(t.includes('signal: ctrl ? ctrl.signal : undefined'));
  assert.ok(t.includes('window.addEventListener("online"'));
});
