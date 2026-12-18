const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r37: relogio do dia e aviso da Lua visiveis no HUD',()=>{
  const tpl=fs.readFileSync('src/index.template.html','utf8');
  assert.match(tpl,/class="phase" id="hudPhase"/);
  assert.doesNotMatch(tpl,/phase sr-only/);
  const hud=fs.readFileSync('src/game/22-salvamento.js','utf8');
  assert.match(hud,/Lua esta noite/);
  assert.match(hud,/classList\.toggle\("lua"/);
  const css=fs.readFileSync('src/styles.css','utf8');
  assert.match(css,/\.hud \.phase\.lua/);
});
