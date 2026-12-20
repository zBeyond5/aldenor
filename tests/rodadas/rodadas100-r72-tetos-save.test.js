"use strict";
// r72 (paralelo L3-2): tetos de tamanho/chaves/extras do save.
const test = require("node:test");
const assert = require("node:assert/strict");
const { saveCodec, saveCode } = require("../support/save-codec");
const base = { px:5, py:17, hp:24, maxHp:32, mp:8, maxMp:10, atk:7, def:2, lvl:1, xp:6, gold:21, mapId:"vila" };
test("fuzz grande e recusado; legitimo e legado passam", () => {
  const c = saveCodec();
  assert.equal(c.decodeSave(saveCode(base)).ok, true);
  const seen = {}; for (let i=0;i<20000;i++) seen["k"+i]=true;
  assert.equal(c.decodeSave(saveCode({...base, seen})).ok, false);
  assert.equal(c.decodeSave(saveCode({...base, extraGigante:"x".repeat(500000)})).ok, false);
  const extras = {...base}; for (let i=0;i<5000;i++) extras["e"+i]=1;
  assert.equal(c.decodeSave(saveCode(extras)).ok, false);
  assert.equal(c.decodeSave("A".repeat(600000)).ok, false);
  const inv = Array.from({length:200},(_,i)=>({id:i+1,slot:"espada",rarity:2,atk:9,def:0,hp:0,mp:0,level:9,name:"Espada do Amanhecer"}));
  assert.equal(c.decodeSave(saveCode({...base, inventory:inv, nextItemId:201})).ok, true);
  assert.equal(c.decodeSave(saveCode({...base, campoFuturo:{versao:9}})).ok, true);
});
