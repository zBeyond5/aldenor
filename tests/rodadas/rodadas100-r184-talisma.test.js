import {test} from "node:test";import assert from "node:assert/strict";
import {luaAvisoAntecipadoOf,TALISMA_VIGILIA,luaAdvance} from "../../src/shared/expansao/lua-sangrenta.js";
test("r184 talismã sem stats/aura, aviso antecipado, sorteio intacto 200 noites",()=>{
 assert.deepEqual([TALISMA_VIGILIA.atk,TALISMA_VIGILIA.def,TALISMA_VIGILIA.rarity],[0,0,2]);
 const st={proximaNoite:5,ultimaNoite:2,avisadaNoite:-1,eventos:1};
 assert.equal(luaAvisoAntecipadoOf(st,4*300+150,true),true);
 assert.equal(luaAvisoAntecipadoOf(st,4*300+150,false),false);
 assert.equal(luaAvisoAntecipadoOf(st,5*300+150,true),false);
 let gaps=[];let s={proximaNoite:1,ultimaNoite:-1,avisadaNoite:-1,eventos:0};
 for(let n=0;n<200;n++){let r=luaAdvance(s,n*300+200,((n*37)%100)/100);s=r.state;
  r=luaAdvance(s,(n+1)*300+10,((n*53)%100)/100);if(r.eventos.includes("fim"))gaps.push(s.proximaNoite);s=r.state;}
 assert.ok(gaps.length>10);});
