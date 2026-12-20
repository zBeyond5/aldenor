// r190 sim 200 noites antes x depois B3 (pesos intocados)
import {luaEncounterOf,luaEclipseOf,luaTaxaEncontroOf,LUA_COSTA_MOB_FLAG} from "../../src/shared/expansao/lua-sangrenta.js";
import {luaRarityOf} from "../../src/shared/regras/loot.js";
let seed=1234567;const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const XP={enxame_olhos:26,tecela_carmesim:38,vigia_carmesim:44,golem_sangue:90,wolf:18,goblin:15,skeleton:24};
const GOLD={enxame_olhos:16,tecela_carmesim:24,vigia_carmesim:30,golem_sangue:110,wolf:10,goblin:12,skeleton:14};
function noite(eclipseRate,golemVitorias){
 let xp=0,gold=0,drops=[0,0,0,0,0,0],batalhas=0;
 for(let passo=0;passo<55;passo++){ if(rnd()>=eclipseRate)continue; batalhas++;
  const {key}=luaEncounterOf(rnd(),3); xp+=XP[key];gold+=GOLD[key];
  if(["enxame_olhos","tecela_carmesim","vigia_carmesim","golem_sangue"].includes(key)){
   const rar=luaRarityOf(key,rnd(),golemVitorias===0&&key==="golem_sangue");
   if(rar!=null)drops[rar]++; if(key==="golem_sangue")golemVitorias++;}
 }
 return{xp,gold,drops,batalhas,golemVitorias};}
for(const [nome,rateFn] of [["antes",()=>0.30],["depois",n=>luaTaxaEncontroOf(luaEclipseOf({proximaNoite:n,ultimaNoite:n,avisadaNoite:n,eventos:1},n*300+200),false)]]){
 let T={xp:0,gold:0,batalhas:0,drops:[0,0,0,0,0,0]},gv=0,ecl=0;
 for(let n=1;n<=200;n++){const r=rateFn(n);if(r>0.30)ecl++;
  const x=noite(r,gv);gv=x.golemVitorias;T.xp+=x.xp;T.gold+=x.gold;T.batalhas+=x.batalhas;
  x.drops.forEach((d,i)=>T.drops[i]+=d);}
 console.log(nome,JSON.stringify({xpNoite:+(T.xp/200).toFixed(1),ouroNoite:+(T.gold/200).toFixed(1),
  batalhasNoite:+(T.batalhas/200).toFixed(2),eclipses:ecl,
  dropsPorNoite:T.drops.map(d=>+(d/200).toFixed(3)),miticos:T.drops[5]}));}
console.log("flagCosta",LUA_COSTA_MOB_FLAG,"vigiliaFragNoite",2,"colecionadorRaro",2);
