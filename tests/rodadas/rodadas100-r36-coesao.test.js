const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('r36: fuga do Golem e nome do Rum iguais solo/coop',()=>{
  const client=read('src/game/coop/25-multiplayer-flag.js');
  assert.match(client,/f\.key !== "golem_sangue"/);
  assert.match(client,/\["infusao_da_mare", "Rum de Cura"\]/);
  assert.doesNotMatch(client,/Infusão da Maré/);
});
test('r36: custos de habilidade e efeitos de bolsa em paridade',()=>{
  const coop=read('src/shared/regras/coop-combat.js');
  const costs=Object.fromEntries([...coop.match(/SKILL_COSTS = \{([^}]*)\}/)[1]
    .matchAll(/(\w+): (\d+)/g)].map(m=>[m[1],+m[2]]));
  const solo=read('src/game/combate/18-turnos-e-desfechos.js');
  for(const act of ['brutal','storm','healspell','stance','mag']){
    const seg=solo.slice(solo.indexOf(`act === "${act}"`));
    const mp=+seg.match(/S\.mp -= (\d+)/)[1];
    assert.equal(mp,costs[act],act+' custo solo=coop');
  }
  // r95: efeito de bolsa é fórmula única do Core nos dois lados.
  const soloUse=read('src/game/mundo/04-costa-e-minas.js');
  const bagUse=read('src/coop/servidor/campaign.js');
  assert.match(soloUse,/consumableEffectOf\(id, effMaxHp\(\), effMaxMp\(\)\)/);
  assert.match(bagUse,/consumableEffectOf\(itemId, actor\.maxHp, actor\.maxMp\)/);
});
test('r36: recompensas das missoes da vila em paridade',()=>{
  const solo=read('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js');
  const coop=read('src/coop/servidor/campaign.js');
  assert.match(solo,/id === "slimes"\) S\.gold \+= 25/);
  assert.match(coop,/payBoth\(state, events, "slimes", \(p\) => \{ p\.gold \+= 25/);
  assert.match(solo,/id === "goblins"\) \{ S\.gold \+= 40; excessGold = grantRestorativeOrGold\("potions", 1\)\.gold; \}/); // r81: excedente vira ouro
  assert.match(coop,/payBoth\(state, events, "goblins", \(p\) => \{ p\.gold \+= 40; const g = grantRestorativeOrGold\(p, "potions", 1\)/);
  assert.match(solo,/id === "shrooms"\) excessGold = grantRestorativeOrGold\("elixirs", 2\)\.gold/);
  assert.match(coop,/payBoth\(state, events, "shrooms", \(p\) => \{ const g = grantRestorativeOrGold\(p, "elixirs", 2\)/);
});
