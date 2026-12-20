const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
const css=fs.readFileSync('src/styles/07-motion-e-materiais.css','utf8');
test('471-474 performance: passe unico e zero shadowBlur',()=>{
 assert.match(fx,/passe unico, sem alocacao/);
 for(const f of fs.readdirSync('src/game',{recursive:true}).filter(f=>f.endsWith('.js')))
  assert.ok(!fs.readFileSync('src/game/'+(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f),'utf8').includes('shadowBlur'),f);});
test('475-477 reduzir movimento/flashes global e lowFx ambiente',()=>{
 assert.match(css,/body\.reduce-motion \*/);
 assert.match(css,/body\.reduce-flash \.toast::after/);
 assert.match(fx,/classList\.toggle\("reduce-flash"/);
 assert.match(fx,/panelFx\(c, el, weak\) \{ if \(prefReduceMotion \|\| prefReduceFlash\)/);
 assert.match(fx,/lowFxMode\)return;/);});
