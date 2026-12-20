const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
// Extrai KNIGHT_SIDE + idle do fonte real e executa isolado.
const src00=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
const src01=fs.readFileSync('src/game/arte/01-animacoes-e-icones.js','utf8');
const knight=src00.match(/var KNIGHT_SIDE = \[[\s\S]*?\];/)[0];
const idle=src01.slice(src01.indexOf('var BATTLE_IDLE_PERIOD'),
  src01.indexOf('try {\n      window.AldenorBattleIdle'));
const fn=new Function(knight+idle+';return {battleIdleMap,battleIdlePose,BATTLE_IDLE_PERIOD,KNIGHT_SIDE};');
const {battleIdleMap,battleIdlePose,BATTLE_IDLE_PERIOD,KNIGHT_SIDE}=fn();
test('r21: 4 poses de idle distintas, rosto intacto, membros articulam',()=>{
 const maps=[0,1,2,3].map(p=>battleIdleMap(p).map);
 assert.equal(new Set(maps.map(m=>m.join('|'))).size,4,'poses distintas');
 for(const m of maps){
  assert.equal(m.length,16); m.forEach(r=>assert.equal(r.length,16));
  // cabeça/rosto e tronco intactos (overlay de equipamento alinhado)
  for(let y=0;y<8;y++) if(y!==0) assert.equal(m[y],KNIGHT_SIDE[y],'linha '+y);
 }
 // joelhos: linhas de perna mudam entre fases
 assert.notEqual(maps[1][14]+maps[1][15],maps[0][14]+maps[0][15]);
 assert.notEqual(maps[3][14]+maps[3][15],maps[0][14]+maps[0][15]);
 // mão da espada sobe/desce; braço de trás balança em oposição
 assert.equal(battleIdleMap(1).handDy,-1);
 assert.equal(battleIdleMap(3).handDy,1);
 assert.notEqual(maps[1][9],maps[3][9]);
});
test('r21: ritmo por classe distinto e reduce-motion congela na pose neutra',()=>{
 const periods=Object.values(BATTLE_IDLE_PERIOD);
 assert.equal(new Set(periods).size,periods.length,'períodos únicos por classe');
 assert.ok(BATTLE_IDLE_PERIOD.ladino<BATTLE_IDLE_PERIOD.mago);
 assert.equal(battleIdlePose(999,'ladino',true).phase,0);
 assert.equal(battleIdlePose(0,'cavaleiro',false).phase,0);
 assert.notEqual(battleIdlePose(20,'ladino',false).phase,
   battleIdlePose(20,'mago',false).phase);
});
test('r21: batalha solo e coop usam idle, sem bob do corpo inteiro',()=>{
 const s13=fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js','utf8');
 const s25=fs.readFileSync('src/game/coop/25-multiplayer-flag.js','utf8');
 assert.match(s13,/battleIdlePose\(tick/);
 assert.match(s25,/battleIdlePose\(tick \+ 24/);
 assert.doesNotMatch(s13,/heroBob = \(!prefReduceMotion/);
 assert.doesNotMatch(s25,/var bob = \(!prefReduceMotion/);
});
