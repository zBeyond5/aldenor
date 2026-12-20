const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r159 matriz FX x preferencias',()=>{
 const s=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
 assert.match(s,/prefReduceFlash && \(kind === "flare"/);
 assert.match(s,/prefReduceMotion && kind !== "eclipse"/);
 assert.match(s,/juiceLayerOn/);});
test('r159 mensagens dizem o que fazer',()=>{
 for(const f of ['src/coop/servidor/worker.js','src/coop/servidor/node-server.js']){
  const s=fs.readFileSync(f,'utf8');
  assert.doesNotMatch(s,/error: "campanha inexistente"/);
  assert.match(s,/confira o código do convite/);}});
