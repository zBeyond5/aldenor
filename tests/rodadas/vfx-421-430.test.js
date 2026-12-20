const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync('src/game/'+(JSON.parse(fs.readFileSync('src/manifest.json','utf8')).game.find(e=>e.endsWith('/'+f))||f),'utf8');
const fx=read('08-efeitos-e-acessibilidade.js');
test('421-423 dialogo mapa descoberta',()=>{
 assert.match(fx,/function heroFx/);assert.match(fx,/function panelFx/);
 assert.match(read('15-movimento-e-interacao.js'),/421 abrir/);
 assert.match(read('15-movimento-e-interacao.js'),/421 fechar/);
 assert.match(fs.readFileSync('src/styles/09-hud.css','utf8'),/ald-pop/);
 assert.match(read('19-loja-objetivos-e-minimapa.js'),/422 halo do marcador/);
 assert.match(read('24-tela-inicial-e-retrato.js'),/422 abrir mapa/);
 assert.match(read('05-grafo-e-dialogos.js'),/NOVO LUGAR!/);
 assert.match(read('19-loja-objetivos-e-minimapa.js'),/423 marcador novo/);});
test('424-427 quests talentos save ng+',()=>{
 assert.match(read('05-grafo-e-dialogos.js'),/MISSÃO ACEITA!/);
 assert.match(read('18-turnos-e-desfechos.js'),/questProgFx/);
 assert.match(read('19-loja-objetivos-e-minimapa.js'),/424 rastreado mudou/);
 assert.match(read('23-acoes-e-controles.js'),/NOVA HABILIDADE!/);
 assert.match(read('22-salvamento.js'),/JORNADA RETOMADA/);
 assert.match(read('22-salvamento.js'),/426 autosave/);
 assert.match(read('03-progressao-e-cerimonia.js'),/NOVO JOGO\+ · TIER/);
 assert.match(read('03-progressao-e-cerimonia.js'),/spawnLuaFx\("godrays"/);});
test('428-429 festival refugio + reduzir movimento',()=>{
 assert.match(read('06-estado-e-equipamentos.js'),/FESTIVAL DA MARÉ!/);
 assert.match(read('13-renderizacao-das-cenas.js'),/428 confete/);
 assert.match(read('23-acoes-e-controles.js'),/429 decorar/);
 assert.match(read('04-costa-e-minas.js'),/429 descansar/);
 assert.match(read('10-iluminacao-e-sprites.js'),/429 entrar no refúgio/);
 const css=fs.readFileSync('src/styles/07-motion-e-materiais.css','utf8');
 assert.match(css,/\.fxshine::after/);
 assert.match(css,/body\.reduce-motion \.fxshine::after\{display:none\}/);
 assert.match(fx,/if \(prefReduceMotion\) return;/);});
