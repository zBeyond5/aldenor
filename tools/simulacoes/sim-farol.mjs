// AVISO leva190: modelo de papel, NÃO prova luta real (distância/alcance fora). Sentinela agora distância 0+elite; prova é teste no motor. Não citar como evidência.
// Simulação B1 Costa viva (r162/r163): fórmulas reais dano=max(1,round(bruto*8/(8+DEF))),
// básico ATK+0..3, Defender metade + contra-ataque cheio no pesado/carga,
// carga telegraph ×1,5 (18-turnos). Herói nível 5 equipado Costa, mult de classe (core/classes).
// Uso: node tools/simulacoes/sim-farol.mjs [N]
let seed=20261218; const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const dmg=(b,def)=>Math.max(1,Math.round(b*8/(8+def)));
const CLASSES={cavaleiro:{hp:1.25,atk:.95,def:1.30},patrulheiro:{hp:.85,atk:1.05,def:.85},
 mago:{hp:.75,atk:.85*1.4,def:.75},ladino:{hp:.85,atk:1.15,def:.80},clerigo:{hp:1,atk:.85,def:1.10}};
const heroOf=c=>{const m=CLASSES[c];return{maxHp:Math.round(56*m.hp),hp:Math.round(56*m.hp),
 atk:Math.round(18*m.atk),def:Math.round(8*m.def),potions:2};};
export const SENTINELA={hp:68,atk:15,def:2}; export const ENGUIA={hp:40,atk:13,def:1};
function fight(hero,mob,strategy){
 let foe=mob.hp,step=0,stun=0,turns=0;
 while(turns++<60){
  const charge=mob===SENTINELA&&step%3===2; // telegraph: intenção carga conhecida na escolha
  let defending=false;
  if(stun>0){stun--;}
  else if(hero.potions>0&&hero.hp<=12){hero.potions--;hero.hp=Math.min(hero.maxHp,hero.hp+16);}
  else if(charge&&strategy==='defender'){defending=true;}
  else{foe-=dmg(hero.atk+Math.floor(rnd()*4),mob.def);if(foe<=0)return{won:true,turns};}
  let bruto=mob.atk+Math.floor(rnd()*3);
  let d=dmg(bruto*(charge?1.5:1),hero.def);
  if(defending)d=Math.max(1,Math.floor(d/2));
  hero.hp-=d;
  if(defending&&charge&&hero.hp>0){foe-=dmg(hero.atk+Math.floor(rnd()*4),mob.def);
    if(foe<=0)return{won:true,turns};}
  if(mob===ENGUIA&&!defending&&rnd()<0.25)stun=1; // descarga: atordoa quem não defendeu
  if(hero.hp<=0)return{won:false,turns};
  step++;
 }
 return{won:false,turns};
}
const N=Number(process.argv[2]||20000);
let fail=0;
for(const[ nome,mob]of[['sentinela_do_farol',SENTINELA],['enguia_de_vidro',ENGUIA]])
 for(const cls of Object.keys(CLASSES))for(const strat of['defender','atacar']){
  let w=0,lost=0;for(let i=0;i<N;i++){const h=heroOf(cls);const r=fight(h,mob,strat);
   if(r.won){w++;lost+=(h.maxHp-h.hp)/h.maxHp;}}
  const win=100*w/N, hpLost=w?100*lost/w:100;
  console.log(`${nome} ${cls} ${strat}: vitória ${win.toFixed(1)}% HP perdido médio ${hpLost.toFixed(1)}%`);
  if(strat==='defender'&&win<95)fail=1;
  if(nome==='enguia_de_vidro'&&strat==='atacar'&&hpLost>42)fail=1; // ensinada: atacar; Defender é contramedida da descarga
 }
process.exit(fail);
