const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
test('481-490 validacao: inventario VFX presente com spawn/fim',()=>{
 for(const f of ['celebrateFx','heroFx','tileFx','examineFx','panelFx','spawnLuaFx','spawnSkillFx','deathFx','feedback','floatText','presentHeal'])
  assert.match(fx,new RegExp('function '+f),f);
 assert.match(fx,/updateLuaFx/); // fim: expiracao do pool
 assert.match(fx,/prefReduceMotion && kind !== "eclipse"/); // reduzido barra ambiente
 assert.match(fx,/fxParticleCap/);});
