const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
const { readCss } = require('../support/css.js');
test('r37: relogio do dia e aviso da Lua visiveis no HUD',()=>{
  const tpl=fs.readFileSync('src/index.template.html','utf8');
  assert.match(tpl,/class="phase" id="hudPhase"/);
  assert.doesNotMatch(tpl,/phase sr-only/);
  const hud=fs.readFileSync('src/game/ui/20-painel-e-hud.js','utf8');
  assert.match(hud,/Lua esta noite/);
  assert.match(hud,/classList\.toggle\("lua"/);
  const css=readCss();
  assert.match(css,/\.hud \.phase\.lua/);
});
