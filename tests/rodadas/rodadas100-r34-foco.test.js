const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
const { readTitle } = require('../support/css.js');
test('r34: titulo inativo inert e chip coop fora do menu',()=>{
  const title=readTitle();
  assert.match(title,/root\.inert = !active/);
  assert.match(title,/document\.activeElement\.blur\(\)/);
  const coop=fs.readFileSync('src/game/coop/25-multiplayer-flag.js','utf8');
  assert.match(coop,/S\.mode !== "menu" && S\.mode !== "shop"/);
  assert.ok(fs.existsSync('tools/auditoria/auditoria-foco.mjs'));
});
