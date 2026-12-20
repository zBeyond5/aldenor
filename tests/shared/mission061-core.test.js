const assert = require('node:assert/strict');
const test = require('node:test');
const { gameVM } = require('../support/game-vm');

test('B4: drop Amanhecer com mochila cheia vira pendente, não 501', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { rollLoot } = await import('../../src/shared/regras/loot.js');
  const { grantTier2LootOf } = await import('../../src/shared/regras/tier2.js');
  const mk = () => ({ level: 3, pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
    obtained: {}, fragments: 0, nextItemId: 501, pendingLoot: null, pendingLootQueue: [],
    inventory: Array.from({ length: 500 }, (_, i) => ({ id: i + 1 })) });
  const a = mk(); const r = rollLoot(a, true, new GameRng(1));
  assert.equal(a.inventory.length, 500); assert.match(a.pendingLoot, /^amanhecer:/);
  assert.equal(r.pending, true);
  const b = mk(); grantTier2LootOf(b, { kind: 'dawn', slot: 'anel', rarity: 2 });
  assert.equal(b.inventory.length, 500); assert.equal(b.pendingLoot, 'amanhecer:anel:2');
});

test('B2/B3: resgate promove fila e save parcial não herda sessão', () => {
  const noop = () => {};
  const vm = gameVM({ atob, btoa, window: {}, setTimeout: () => 1, clearTimeout: noop });
  vm.load('game/arte/appearance.js');
  vm.load('game/mundo/00-mapas-e-sprites.js');
  vm.load('game/combate/02-missoes-classes-e-combate.js');
  vm.load('game/sistemas/03-progressao-e-cerimonia.js');
  vm.load('game/sistemas/06-estado-e-equipamentos.js', '    var S;', '    function xpNeed(');
  vm.load('game/sistemas/22-salvamento.js', '    var SAVE_KEYS', '    var SAVE_RESCUE_MSG');
  vm.evaluate('newGame()');
  vm.load('game/mundo/04-costa-e-minas.js', '    function costaMark', '    /* Loot da Costa:');
  vm.load('game/sistemas/06-estado-e-equipamentos.js', '    function dropsDisabled(', '    function rollRarityIdx(');
  vm.load('game/sistemas/06-estado-e-equipamentos.js', '    function findItem(', '    function equippedItemForSlot(');
  vm.load('game/sistemas/22-salvamento.js', '    function applySave(', '    function saveLabel(');
  Object.assign(vm.context, { DAWN_SLOTS: [], inVillageArea: () => true, fxClearTransient: noop,
    rescueTrappedPosition: () => false, snapCamera: noop, updateHUD: noop,
    renderPanel: noop, scheduleAutosave: noop, ensureDialogState: noop });
  const c = vm.context;
  c.S.pendingLoot = null; c.S.pendingLootQueue = ['elixir_mp', 'pocao_maior'];
  assert.ok(c.claimPendingLoot()); assert.equal(c.S.pendingLoot, 'pocao_maior');
  assert.ok(c.claimPendingLoot()); assert.equal(c.S.pendingLoot, null);
  c.S.kills = 60; c.S.potions = 9; c.S.bag = { tonico_salino: 2 };
  const p = c.snapshot(); delete p.kills; delete p.potions; delete p.bag;
  c.applySave(p);
  assert.equal(c.S.kills, 0); assert.notEqual(c.S.potions, 9);
  assert.equal(c.S.bag.tonico_salino, undefined);
  c.S.pendingLoot = 'elixir_mp';
  c.applySave(c.decodeSave(c.encodeSaveV4()).payload);
  assert.equal(c.S.pendingLoot, 'elixir_mp');
});
