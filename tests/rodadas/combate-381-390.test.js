const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('381-390 vibracao de impacto gated por pref e reduced-motion',()=>{
 const s=read('src/game/arte/08-efeitos-e-acessibilidade.js');
 assert.match(s,/aldenor\.a11y\.vibracao/);
 assert.match(s,/if \(!prefVibracao \|\| prefReduceMotion/);
 assert.match(s,/navigator\.vibrate/);
 assert.match(s,/critico: \[18, 40, 24\]/);
 assert.match(read('src/game/ui/21-menu.js'),/a11y-vibracao/);
 assert.match(read('src/game/ui/23-acoes-e-controles.js'),/act === "a11y-vibracao"/);
});
test('381-390 idle dessincronizado e golpe alinhado a curva',()=>{
 const s=read('src/game/arte/01-animacoes-e-icones.js');
 assert.match(s,/opts\.faseExtra/);
 assert.match(s,/animT < 20\) return "telegraph"/);
 assert.match(s,/animT < 28\) return "golpe"/);
 assert.match(read('src/game/mundo/13-renderizacao-das-cenas.js'),/mobPoseOf\(ally, null, \(ai \+ 1\) \* 613\)/);
});
test('381-390 anel unico e respiro da cena limitado',()=>{
 const s=read('src/game/mundo/13-renderizacao-das-cenas.js');
 assert.doesNotMatch(s,/ellipse\(240, 262, 132, 28/);
 assert.match(read('src/game/mundo/14-loop-e-desempenho.js'),/Math\.min\(proBattle \? 64 : 14,/); // etapa 7: respiro do modelo preservado fora do pro; cena pro centrada
});
