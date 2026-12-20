import {test} from "node:test";import assert from "node:assert/strict";
import {colecionadorFragmentosOf,colecionadorConfirmacoesOf} from "../../src/shared/expansao/lua-sangrenta.js";
test("r188 taxa pior que desmontar, confirmações",()=>{
 const des=[1,1,2,3,5,8];
 for(let r=2;r<=5;r++){assert.ok(colecionadorFragmentosOf(r)<des[r]);assert.ok(colecionadorFragmentosOf(r)>=1);}
 assert.deepEqual([2,4,5].map(colecionadorConfirmacoesOf),[0,1,2]);});
