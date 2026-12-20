// Simulação da estreia da Lua Sangrenta (fatia d / rodada 15).
// Fórmulas reais: dano=max(1,round(bruto*8/(8+DEF))); básico ATK+0..3;
// Defender corta metade e contra-ataca o pesado com básico cheio
// (core/combat.js); fuga 60%; poção +16; encontro 30%/passo de grama
// na lua, tabela luaEncounterOf; escala solo HP+(lvl-1)*2 (boss não).
// Uso: node tools/simulacoes/sim-lua-estreia.mjs [N]
let seed=987654321; const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const dmg=(b,def)=>Math.max(1,Math.round(b*8/(8+def)));
const MOBS={
 enxame_olhos:{hp:24,atk:7,def:1,xp:26,intent:(s,a)=>({type:'attack',bruto:a+Math.floor(rnd()*3)})},
 tecela_carmesim:{hp:30,atk:8,def:1,xp:38,intent:(s,a)=>s%3===1?{type:'poison',bruto:Math.max(1,a-4)+Math.floor(rnd()*3)}:{type:'attack',bruto:a+Math.floor(rnd()*3)}},
 vigia_carmesim:{hp:34,atk:9,def:2,xp:44,intent:(s,a)=>s%3===2?{type:'heavy',bruto:a+4+Math.floor(rnd()*3)}:{type:'attack',bruto:a+Math.floor(rnd()*3)}},
 golem_sangue:{hp:Number(process.env.GHP||50),atk:8,def:2,xp:90,boss:true,intent:(s,a,hp,max)=>{const f=hp>max*2/3?1:hp>max/3?2:3,r=Math.floor(rnd()*3);
   if(f===1)return s%3===2?{type:'defend',bruto:Math.max(1,a-3)+r}:{type:'attack',bruto:a+r};
   if(f===2)return s%3===2?{type:'heavy',bruto:a+4+r}:{type:'attack',bruto:a+1+r};
   return s%2===1?{type:'heavy',bruto:a+5+r}:{type:'attack',bruto:a+2+r};}},
 wolf:{hp:22,atk:7,def:1,xp:18,intent:(s,a)=>({type:'attack',bruto:a+Math.floor(rnd()*3)})},
 goblin:{hp:20,atk:6,def:1,xp:15,intent:(s,a)=>({type:'attack',bruto:a+Math.floor(rnd()*3)})},
 skeleton:{hp:26,atk:8,def:2,xp:24,intent:(s,a)=>({type:'attack',bruto:a+Math.floor(rnd()*3)})}};
function encounter(lvl){const x=rnd();return x<.34?'enxame_olhos':x<.52?'tecela_carmesim':x<.68?'vigia_carmesim':x<.74?'golem_sangue':x<.84?'wolf':x<.94?'goblin':(lvl>=2?'skeleton':'wolf');}
// estratégia: atacar; defender pesado; poção se HP<=12; fugir do Golem se HP<50%
function fight(hero,key,lvl,opts={}){
 const mob=MOBS[key];
 const foe={maxHp:mob.hp+(mob.boss?0:(lvl-1)*2),atk:mob.atk+(mob.boss?0:Math.floor((lvl-1)/2)),def:mob.def};
 foe.hp=foe.maxHp; let step=0,guard=0,poison=0,turns=0;
 while(turns++<80){
  const it=mob.intent(step,foe.atk,foe.hp,foe.maxHp);
  let defending=false;
  if(opts.fleeGolem&&key==='golem_sangue'&&hero.hp<hero.maxHp*0.5){
    if(rnd()<0.6)return{fled:true,turns};
  } else if(hero.potions>0&&hero.hp<=12){hero.potions--;hero.hp=Math.min(hero.maxHp,hero.hp+16);}
  else if(it.type==='heavy'&&opts.defend!==false){defending=true;}
  else{let d=dmg(hero.atk+Math.floor(rnd()*4),foe.def);if(guard>0)d=Math.max(1,Math.floor(d/2));foe.hp-=d;
    if(foe.hp<=0)return{won:true,turns,xp:mob.xp};}
  guard=0;
  if(it.type==='defend'){guard=1; if(!defending){/* contra só se atacou: simplificado, herói atacou */}}
  let d=dmg(it.bruto,hero.def);
  const wasDef=defending;
  if(defending)d=Math.max(1,Math.floor(d/2));
  if(it.type!=='defend'||!defending)hero.hp-=d; // guarda sem ataque não contra-ataca
  if(wasDef&&it.type==='heavy'&&hero.hp>0){foe.hp-=dmg(hero.atk+Math.floor(rnd()*4),foe.def);
    if(foe.hp<=0)return{won:true,turns,xp:mob.xp};}
  if(it.type==='poison')poison=3;
  if(poison>0){hero.hp-=2;poison--;}
  if(hero.hp<=0)return{won:false,turns};
  step++;
 }
 return{won:false,turns};
}
function heroOf(lvl,equip){return{maxHp:32+(lvl-1)*6,hp:32+(lvl-1)*6,atk:7+(lvl-1)*2+(equip?3:0),def:2+(lvl-1)+(equip?2:0),potions:2};}
const N=Number(process.argv[2]||20000);
for(const lvl of[2,3])for(const equip of[false,true]){
 console.log(`\nNível ${lvl} ${equip?'com espada/armadura (+3/+2)':'sem equipamento'} — lutas isoladas, HP cheio, 2 poções`);
 for(const key of['enxame_olhos','tecela_carmesim','vigia_carmesim','golem_sangue']){
  for(const defend of[true,false]){
   let w=0,hp=0;for(let i=0;i<N;i++){const h=heroOf(lvl,equip);const r=fight(h,key,lvl,{defend});if(r.won){w++;hp+=h.hp;}}
   console.log(`  ${key.padEnd(16)} defender-pesado=${defend?'sim':'não'} vitória ${(100*w/N).toFixed(1)}% HP médio ${(w?hp/w:0).toFixed(1)}`);
  }
 }
 // noite inteira caçando: 55 passos de noite, 30% encontro/passo de grama
 // (assume grama em todo passo = teto de exposição), HP/poções carregam,
 // foge do Golem com HP<50%, para de caçar com HP<=8 (volta ao refúgio).
 let alive=0,xp=0,fights=0,golem=0;
 for(let i=0;i<N;i++){const h=heroOf(lvl,equip);let dead=false;
  for(let s=0;s<55&&!dead;s++){if(h.hp<=8)break;if(rnd()>=Number(process.env.RATE||0.30))continue;
   const key=encounter(lvl);fights++;if(key==='golem_sangue')golem++;
   const r=fight(h,key,lvl,{fleeGolem:true});if(r.won)xp+=r.xp;else if(!r.fled)dead=true;}
  if(!dead)alive++;}
 console.log(`  NOITE caçando (teto): sobrevive ${(100*alive/N).toFixed(1)}% · lutas/noite ${(fights/N).toFixed(1)} · Golem/noite ${(golem/N).toFixed(2)} · XP médio ${(xp/N).toFixed(0)}`);
}
