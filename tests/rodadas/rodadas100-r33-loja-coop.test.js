const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r33: acoes de menu nao exigem presenca explore; UI mostra distancia',()=>{
  const room=fs.readFileSync('src/coop/servidor/room.js','utf8');
  const set=room.match(/NEEDS_PRESENCE_EXPLORE = new Set\(\[([\s\S]*?)\]\)/)[1];
  for(const t of ['shop.buy','shop.sell','inventory.borinUpgrade','loot.claim','ceremony.choose'])
    assert.ok(!set.includes(t),t+' fora da exigencia');
  for(const t of ['explore.move','npc.interact']) assert.ok(set.includes(t));
  const client=fs.readFileSync('src/game/coop/25-multiplayer-flag.js','utf8');
  assert.match(client,/function nearShop\(shopId\)/);
  assert.match(client,/"longe do " \+ sh\[1\]/);
  assert.match(client,/"longe do Tomas"/);
  assert.match(client,/"longe do Borin"/);
});
test('r33: Borin alcancavel e auditoria modela colisao de entidades',()=>{
  const maps=fs.readFileSync('src/game/mundo/00-mapas-e-sprites.js','utf8');
  assert.match(maps,/"TTTTT#TTTT\.\.\.#\.\.\.\.\.TTTTTTTTTTT"/);
  const audit=fs.readFileSync('tools/auditoria/auditoria-mapas.mjs','utf8');
  assert.match(audit,/function entityBlocked/);
  assert.match(audit,/entityBlocked\(m\.name\)/);
});
