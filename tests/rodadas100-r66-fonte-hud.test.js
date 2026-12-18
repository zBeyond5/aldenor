const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r66 (paralelo A1): fonte informativa >=12px; portão de texto.
test('r66: styles.css sem font-size <12 (exceto bullet decorativo)', () => {
  const css = fs.readFileSync('src/styles.css', 'utf8').split('\n')
    .filter(l => !l.includes('::before')).join('\n');
  assert.ok(!/font-size: (9|10|11|11\.5)px/.test(css));
  const tool = fs.readFileSync('tools/auditoria-toque.mjs', 'utf8');
  assert.ok(tool.includes('SHOW_TEXT'));
});
