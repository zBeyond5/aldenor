// Simulação das assinaturas de classe (r43): ganho de dano bruto
// esperado por MP sobre o ataque básico, com as tabelas reais do
// Core. Bruto pré-DEF (a DEF do alvo cancela na comparação, exceto
// couraça de chefe Cap. II ×0,6 em habilidade — Tiro Potente perfura).
// Herói nível 4 (desbloqueio) e 8, base ATK 7+2/nível, arma +3.
// Uso: node tools/simulacoes/sim-assinaturas.mjs
import {CLASSES, SKILLS} from '../../src/shared/regras/classes.js';
const eqAtk=3;
for(const lvl of [4,8]){
 const persisted=7+(lvl-1)*2+eqAtk;
 console.log(`\nNível ${lvl} (ATK persistido ${persisted}, arma +${eqAtk})`);
 for(const cls of CLASSES){
  const atk=(persisted-eqAtk)*cls.mult.atk+eqAtk;
  const magic=cls.magicPowerFactor?(persisted-eqAtk)*cls.mult.atk*cls.magicPowerFactor+eqAtk:null;
  const basic=cls.id==='cavaleiro'?atk+1.5:cls.id==='mago'?magic:atk; // espada rola 0..3
  const sig=SKILLS.find(s=>s.class===cls.id);
  let sigRaw, sigMp=sig.mp, note='';
  if(cls.id==='mago'){sigRaw=magic+6+1.5;sigMp=4;note='fórmula real mag (tabela diz 5 MP)';}
  else if(cls.id==='clerigo'){sigRaw=18;note='cura HP, não dano';}
  else sigRaw=atk*sig.power;
  const brutal=atk+10.5;
  const gain=(sigRaw-basic)/sigMp, gainB=(brutal-basic)/3;
  console.log(`  ${cls.id.padEnd(12)} básico ${basic.toFixed(1)}  ${sig.id} ${sigRaw.toFixed(1)} (${sigMp} MP, +${gain.toFixed(2)}/MP)`+
   (cls.id==='cavaleiro'?` ×N alvos engajados`:'')+
   `  Corte Brutal ${brutal.toFixed(1)} (3 MP, +${gainB.toFixed(2)}/MP) ${note}`);
 }
}
