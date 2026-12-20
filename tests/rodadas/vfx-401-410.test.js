const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const fx=fs.readFileSync('src/game/arte/08-efeitos-e-acessibilidade.js','utf8');
const cena=fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8');
test('401 celebracao generica anel+motes',()=>{
 assert.match(fx,/function celebrateFx/);assert.match(fx,/ringfx: 580, riser: 880/);
 assert.match(fx,/e\.kind === "ringfx" \|\| e\.kind === "riser"/);});
test('402-404 status pip nasce reage desintegra + corpo',()=>{
 assert.match(cena,/PIP_FX/);assert.match(cena,/rec\.pulse = tick/);
 assert.match(cena,/rec\.gone = tick/);assert.match(cena,/function drawStatusBody/);
 for(const id of['veneno','queimadura','congelar_dormir','atordoamento','enfraquecer'])
  assert.ok(cena.includes(id),id);});
test('405-409 celebracoes aplicadas',()=>{
 for(const f of['16-dialogos-da-costa-e-de-eldrin.js','18-turnos-e-desfechos.js',
  '06-estado-e-equipamentos.js','15-movimento-e-interacao.js'])
  assert.match(fs.readFileSync('src/game/'+(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f),'utf8'),/celebrateFx/,f);});
