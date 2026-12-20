const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r67 (paralelo leva2 AU1): Costa sem ambiente, Minas/Coração mortos.
test('r67: costa tem AMB_REGION e evento; cena cripta usa região real', () => {
  const t = fs.readFileSync('src/game/audio/07-audio-e-musica.js', 'utf8');
  assert.ok(t.includes('costa:     { f: 620'));
  assert.ok(t.includes('ambRegion === "costa"'));
  assert.ok(t.includes('(scene === "vila" || scene === "cripta") ? regionAtHero()'));
});
