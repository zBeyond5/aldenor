const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r62 (derivado paralelo leva2 N2): Ajuda prometia contra-ataque;
// core/coop tinham (só pesado/carga/martelo), solo legado nenhum.
test('r62: solo contra-ataca pesado/carga/martelo como core e coop', () => {
  const solo = fs.readFileSync('src/game/combate/18-turnos-e-desfechos.js', 'utf8');
  assert.ok(solo.includes('Contra-ataque da guarda: '));
  assert.ok(solo.includes('defendiaEste && isHeavy'));
  assert.equal((solo.match(/, null, true\)/g) || []).length, 2); // martelo + pesado
  assert.ok(solo.includes('foe, chargeFactor, true)')); // carga
  const ajuda = fs.readFileSync('src/game/ui/21-menu.js', 'utf8');
  assert.ok(ajuda.includes('se absorver golpe pesado ou ataque grande, contra-ataca'));
});
