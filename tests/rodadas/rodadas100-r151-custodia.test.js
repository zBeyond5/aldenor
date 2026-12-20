const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const { readTitle } = require('../support/css.js');
const title=readTitle(),menu=fs.readFileSync('src/game/ui/21-menu.js','utf8'),
coop=fs.readFileSync('src/game/coop/25-multiplayer-flag.js','utf8'),tpl=fs.readFileSync('src/index.template.html','utf8');
test('r151 nova aventura nomeia e guarda em slot livre; cancelar nao grava',()=>{
 assert.match(title,/Jornada guardada: /);assert.match(title,/saveSummary\(ra151\.payload/);
 assert.match(title,/aldenor\.slot\." \+ \(livre \+ 1\)/);
 assert.match(title,/if \(!window\.confirm\(msg151\)\) return;/);
 assert.doesNotMatch(tpl,/não será apagado ao começar/);});
test('r151 declaracao do que sai + codigo e chave',()=>{
 assert.match(menu,/O que sai do aparelho/);assert.match(menu,/Sem rastreadores/);
 assert.match(menu,/guarde como uma chave/);});
test('r151 convite expirado podado e persistido; r150 preservado',()=>{
 assert.match(coop,/inviteExpiresAt < Date\.now\(\)/);assert.match(coop,/if \(podou\) saveKnown/);
 assert.match(coop,/Preserva as de fora daqui/);});
