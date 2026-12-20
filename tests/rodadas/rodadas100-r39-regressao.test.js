const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r39: regressao orquestra todos os portoes do lote',()=>{
  const s=fs.readFileSync('tools/provas/regressao.mjs','utf8');
  for(const gate of ['build','suite','typecheck:core','world-data --check',
    'contraste','mapas','economia','foco','prova-coop-loja','smoke'])
    assert.match(s,new RegExp("'"+gate.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"'"),gate);
});
