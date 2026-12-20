const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { readCss } = require('../support/css.js');
const read = (f) => fs.readFileSync(f, 'utf8');

// r145 (playtest 23:28 + L44-5): Lua II — céu/vinheta, luz pontual,
// batalha carmesim, HUD pulsante, som nos três tempos solo×coop.
test('r145: céu, vinheta e luz pontual carmesim', () => {
  const s13 = read('src/game/mundo/13-renderizacao-das-cenas.js');
  assert.match(s13, /function drawLuaSky\(\)/);
  assert.match(s13, /drawLuaSky\(\); \/\/ r145/);
  // Cache do backdrop separa noite comum de Lua (bug: emprestava).
  assert.match(s13, /var key = biome \+ ":" \+ battleMode\(\);/); // cache por modo (dia/ent/noite/lua)
  assert.match(s13, /battleFloorPal[\s\S]*"#33202A"/);
  assert.match(read('src/game/arte/10-render-de-luz.js'), /heroiLua/);
  assert.match(readCss(), /@keyframes lua-halo/);
  assert.match(readCss(), /body\.reduce-motion \.hud \.phase\.lua/);
});

test('r145/L44-5: Lua soa no aviso, nascimento e amanhecer, solo×coop', () => {
  const s07 = read('src/game/audio/07-audio-e-musica.js');
  for (const n of ['lua_aviso', 'lua_inicio', 'lua_fim'])
    assert.match(s07, new RegExp(`name === "${n}"`));
  const s06 = read('src/game/sistemas/06-estado-e-equipamentos.js');
  const s25 = read('src/game/coop/25-multiplayer-flag.js');
  for (const n of ['lua_aviso', 'lua_inicio', 'lua_fim']) {
    assert.match(s06, new RegExp(`sfx\\("${n}"\\)`));
    assert.match(s25, new RegExp(`sfx\\("${n}"\\)`));
  }
});
