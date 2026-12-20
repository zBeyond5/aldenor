const assert = require('node:assert/strict');
const test = require('node:test');

test('equipar valida inventário e slot; bônus de conjunto por peças', async () => {
  const { equip, unequip, setBonus } = await import('../../src/shared/regras/inventory.js');
  const s = { inventory: [{ id: 1, slot: 'espada' }, { id: 2, slot: 'elmo' }], equipped: {} };
  assert.equal(equip(s, 99).ok, false);
  assert.equal(equip(s, 1).ok, true);
  assert.equal(equip(s, 2).ok, true);
  assert.equal(setBonus(s).damageMult, 1.05);
  assert.equal(unequip(s, 'espada').ok, true);
  assert.equal(setBonus(s).pieces, 1);
});
