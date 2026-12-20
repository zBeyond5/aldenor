import {test} from "node:test";import assert from "node:assert/strict";
import {TECELA_ETAPAS,tecelaEtapaOf,TECELA_RECOMPENSA} from "../../src/shared/expansao/lua-sangrenta.js";
test("r189 grafo 3 etapas sem voz da Tecelã, recompensa curva",()=>{
 assert.equal(TECELA_ETAPAS.length,3);
 assert.ok(TECELA_ETAPAS.every(e=>!/Tecelã:/.test(e.texto)));
 assert.deepEqual([tecelaEtapaOf(null),tecelaEtapaOf({etapa:2}),tecelaEtapaOf({etapa:9})],[0,2,3]);
 assert.ok(TECELA_RECOMPENSA.xp<=50&&TECELA_RECOMPENSA.gold<=40);});
