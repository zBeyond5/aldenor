const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r68 (paralelo leva2 arte): Morcego de Fumaça silhueta própria.
test('r68: sprite dedicado 16x16 ligado no TIER2_SPRITES', () => {
  const t = fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js', 'utf8');
  const m = t.match(/var MORCEGO_FUMACA = \[([\s\S]*?)\];/);
  assert.ok(m);
  const rows = [...m[1].matchAll(/"([^"]*)"/g)].map(x => x[1]);
  assert.equal(rows.length, 16);
  assert.ok(rows.every(r => r.length === 16));
  const b = fs.readFileSync('src/game/combate/17-encontros-de-batalha.js', 'utf8');
  assert.ok(b.includes('morcego_de_fumaca: function () { return MORCEGO_FUMACA; }'));
});
