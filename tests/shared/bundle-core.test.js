const assert = require('node:assert/strict');
const test = require('node:test');
const { gameVM } = require('../support/game-vm');

test('bundle: AldenorCore.applyBattleCommand funcional e determinístico', () => {
  const vm = gameVM();
  const run = () => vm.evaluate(`(function () {
    var s = {
      player: { id: 'kael', hp: 62, maxHp: 62, mp: 25, maxMp: 25, atk: 30, def: 7,
        potions: 0, level: 3, xp: 0, gold: 0, inventory: [], obtained: {},
        fragments: 0, nextItemId: 1, equippedPieces: 0,
        pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 } },
      foes: [{ id: 'goblin', hp: 5, maxHp: 20, mp: 0, atk: 6, def: 0, xp: 10, gold: 5 }],
      turn: 1, phase: 'player', defending: false
    };
    var r = AldenorCore.applyBattleCommand(s,
      { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'attack', target: 0 } },
      new AldenorCore.GameRng(42));
    return JSON.stringify({ ok: r.ok, phase: s.phase, gold: s.player.gold });
  })()`);
  assert.equal(run(), run());
  assert.deepEqual(JSON.parse(run()), { ok: true, phase: 'won', gold: 9 });
});
