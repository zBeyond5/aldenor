const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r64 (paralelo leva2 N1): recomendação inalcançável "seu +1".
test('r64: nenhuma recomendação usa S.lvl + 1; Costa fixa nv5', () => {
  for (const f of fs.readdirSync('src/game',{recursive:true}).filter(f=>f.endsWith('.js'))) {
    const t = fs.readFileSync('src/game/' + (JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f), 'utf8');
    assert.ok(!t.includes('S.lvl + 1'), f);
  }
  const t = fs.readFileSync('src/game/sistemas/03-progressao-e-cerimonia.js', 'utf8');
  assert.ok(t.includes('nível recomendado: 5 (a Rainha pede 6–7)'));
});
