import {test} from "node:test";import assert from "node:assert/strict";
import {luaEclipseOf,luaTaxaEncontroOf,luaEncounterOf} from "../../src/shared/expansao/lua-sangrenta.js";
import {luaRarityOf} from "../../src/shared/regras/loot.js";import {readFileSync} from "node:fs";
test("r187 eclipse ~1/4 em 200 Luas, pesos intocados, música derivada",()=>{
 let ecl=0,N=0;for(let noite=1;noite<=600;noite+=3){N++;
  if(luaEclipseOf({proximaNoite:noite,ultimaNoite:noite,avisadaNoite:noite,eventos:1},noite*300+200))ecl++;}
 assert.ok(ecl/N>0.15&&ecl/N<0.38,ecl+"/"+N);
 assert.equal(luaTaxaEncontroOf(true,false),0.38);assert.equal(luaTaxaEncontroOf(false,true),0.15);
 // pesos: tabela encontro inalterada (74% evento)
 let ev=0;for(let i=0;i<10000;i++)if(["enxame_olhos","tecela_carmesim","vigia_carmesim","golem_sangue"].includes(luaEncounterOf(i/10000,2).key))ev++;
 assert.ok(Math.abs(ev/10000-0.74)<0.01);
 assert.match(readFileSync("src/game/audio/07-audio-e-musica.js","utf8"),/lua: \{ stepDur/);});
