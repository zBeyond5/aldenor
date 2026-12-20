// Sim B2 Minas (r174/r175): fórmulas reais, herói nv8 Minas, 5 classes.
// Mineira: assinatura ×1,6 mas anti_assinatura ×0,6 → spam não domina básico.
// Verme elite: carga telegraph ×1,5 a cada 3; Defender metade+contra cheio.
let seed=20261218; const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const dmg=(b,def)=>Math.max(1,Math.round(b*8/(8+def)));
const CLASSES={cavaleiro:{hp:1.25,atk:.95,def:1.30},patrulheiro:{hp:.85,atk:1.05,def:.85},
 mago:{hp:.75,atk:.85*1.4,def:.75},ladino:{hp:.85,atk:1.15,def:.80},clerigo:{hp:1,atk:.85,def:1.10}};
const heroOf=c=>{const m=CLASSES[c];return{maxHp:Math.round(68*m.hp),hp:Math.round(68*m.hp),
 atk:Math.round(21*m.atk),def:Math.round(9*m.def),mp:24,potions:2};};
export const MINEIRA={hp:44,atk:14,def:2}; export const VERME={hp:72,atk:16,def:3};
function fight(hero,mob,strategy){
 let foe=mob.hp,step=0,turns=0;
 while(turns++<60){
  const charge=mob===VERME&&step%3===2;
  let defending=false;
  if(hero.potions>0&&hero.hp<=14){hero.potions--;hero.hp=Math.min(hero.maxHp,hero.hp+18);}
  else if(charge&&strategy==='defender'){defending=true;}
  else if(strategy==='spam'&&hero.mp>=4){hero.mp-=4;
    foe-=dmg(hero.atk*1.6*(mob===MINEIRA?0.6:1)+Math.floor(rnd()*4),mob.def);
    if(foe<=0)return{won:true,turns};}
  else{foe-=dmg(hero.atk+Math.floor(rnd()*4),mob.def);if(foe<=0)return{won:true,turns};}
  let d=dmg((mob.atk+Math.floor(rnd()*3))*(charge?1.5:1),hero.def);
  if(defending)d=Math.max(1,Math.floor(d/2));
  hero.hp-=d;
  if(defending&&charge&&hero.hp>0){foe-=dmg(hero.atk+Math.floor(rnd()*4),mob.def);
    if(foe<=0)return{won:true,turns};}
  if(hero.hp<=0)return{won:false,turns};
  step++;
 }
 return{won:false,turns};
}
const N=Number(process.argv[2]||20000); let fail=0;
for(const[nome,mob,strats]of[['mineira_afogada',MINEIRA,['atacar','spam']],
 ['verme_de_brasa',VERME,['defender','atacar']]])
 for(const cls of Object.keys(CLASSES)){
  const res={};
  for(const strat of strats){
   let w=0,lost=0,turns=0;
   for(let i=0;i<N;i++){const h=heroOf(cls);const r=fight(h,mob,strat);
    if(r.won){w++;lost+=(h.maxHp-h.hp)/h.maxHp;turns+=r.turns;}}
   res[strat]={win:100*w/N,hp:w?100*lost/w:100,turns:w?turns/w:99};
   console.log(`${nome} ${cls} ${strat}: vitória ${res[strat].win.toFixed(1)}% HP perdido ${res[strat].hp.toFixed(1)}% turnos ${res[strat].turns.toFixed(1)}`);
  }
  if(nome==='mineira_afogada'){
   if(res.atacar.hp>42)fail=1;
   if(res.spam.turns<res.atacar.turns-0.3&&res.spam.hp<res.atacar.hp)fail=1; // spam domina
  } else {
   if(res.defender.win<95)fail=1;
   if(res.defender.hp>res.atacar.hp+2)fail=1; // Defender nunca pior (margem ruído)
  }
 }
process.exit(fail);
