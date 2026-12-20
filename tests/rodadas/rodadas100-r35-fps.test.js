const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r35: poses memoizadas e orcamento de FPS auditavel',()=>{
  const s=fs.readFileSync('src/game/arte/01-animacoes-e-icones.js','utf8');
  assert.match(s,/npcPoseMemo\[memoKey\]/);
  assert.match(s,/Math\.floor\(t \/ 83\)/);
  assert.match(s,/mobPoseMemo\[memoKey\]/);
  assert.ok(fs.existsSync('tools/auditoria/auditoria-fps.mjs'));
});
