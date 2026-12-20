const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r169 bestiário habitat/fraqueza anti-spoiler',()=>{
 const j=fs.readFileSync('src/game/ui/21-menu.js','utf8');
 assert.match(j,/sentinela_do_farol: "Salão do Farol Partido"/);
 assert.match(j,/enguia_de_vidro: "Poças da praia da Costa"/);
 assert.match(j,/visitedCosta \? ' · Costa do Naufrágio' : ''/);
 assert.match(j,/visitedCosta \? "Costa" : "Além"/);
 // fraqueza já pública via afinidade (elemTxt) permanece
 assert.match(j,/fraco a /);
});
