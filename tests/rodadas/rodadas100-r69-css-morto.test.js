const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const { readCss } = require('../support/css.js');
// r69 (paralelo C1): CSS morto removido, portão estendido.
test('r69: classes mortas fora do CSS e portão cobre classe', () => {
  const css = readCss();
  for (const c of ['battle-group-label','dialog-box','diff-group','form-label',
    'hero-chip','log-head','loot-reveal','minimap-legend','title-form',
    'title-stack','title-warn','type-hint'])
    assert.ok(!new RegExp('\\.' + c + '(?![-\\w])').test(css), c);
  assert.ok(fs.readFileSync('tools/auditoria/auditoria-morto.mjs','utf8').includes('classe morta'));
});
