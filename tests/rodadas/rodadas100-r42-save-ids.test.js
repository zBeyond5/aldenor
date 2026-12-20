import test from 'node:test'; import assert from 'node:assert/strict'; import {createRequire} from 'node:module';
const require=createRequire(import.meta.url); const {saveCodec}=require('../support/save-codec.js');
function trial(mut){const c=saveCodec();const p=JSON.parse(JSON.stringify(c.snapshot()));mut(p);
 return c.decodeSave(c.encodePayloadV4(p));}
const item=(id,slot)=>({id,slot,rarity:0,atk:1,def:0,hp:0,mp:0,level:1});
test('r42: save recusa colisão de ids e equipado em slot errado',()=>{
 assert.equal(trial(()=>{}).ok,true);
 assert.match(trial(p=>{p.inventory=[item(1,'espada'),item(1,'anel')];p.nextItemId=2;}).error,/mesmo id/);
 assert.match(trial(p=>{p.inventory=[item(50,'espada')];p.nextItemId=2;}).error,/colide/);
 assert.match(trial(p=>{p.inventory=[item(1,'anel')];p.equipped={espada:1};p.nextItemId=2;}).error,/pertence ao slot/);
 assert.match(trial(p=>{p.luaGolemVitorias='x';}).error,/luaGolemVitorias/);
 assert.equal(trial(p=>{p.inventory=[item(1,'espada')];p.equipped={espada:1};p.nextItemId=2;p.luaGolemVitorias=3;}).ok,true);
});
