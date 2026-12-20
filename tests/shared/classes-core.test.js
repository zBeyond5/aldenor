const assert = require('node:assert/strict');
const test = require('node:test');

test('adapter: comando repetido não reaplica nem consome RNG', async () => {
  const { LocalGameAdapter } = await import('../../src/shared/contratos/adapter.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = {
    player: { id: 'kael', hp: 62, maxHp: 62, mp: 25, maxMp: 25, atk: 30, def: 7, potions: 0,
      level: 3, xp: 0, gold: 0, inventory: [], obtained: {}, fragments: 0, nextItemId: 1,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 } },
    foes: [{ id: 'goblin', hp: 50, maxHp: 50, mp: 0, atk: 1, def: 0, xp: 10, gold: 5 }],
    turn: 1, phase: 'player', defending: false,
  };
  const rng = new GameRng(9);
  const adapter = new LocalGameAdapter({
    applyCommand: cmd => applyBattleCommand(s, cmd, rng),
    getRevision: () => s.turn,
  });
  const cmd = { id: 'enc-1:1:atk', actorId: 'kael', type: 'battle.action',
    payload: { action: 'attack', target: 0 } };
  assert.equal(adapter.dispatch(cmd).ok, true);
  const hpAfter = s.foes[0].hp, rngAfter = JSON.stringify(rng.serialize());
  const dup = adapter.dispatch(cmd);
  assert.equal(dup.duplicate, true);
  assert.equal(s.foes[0].hp, hpAfter);
  assert.equal(JSON.stringify(rng.serialize()), rngAfter);
});

test('classes: atributos efetivos das cinco classes', async () => {
  const { derivedStatsOf, CLASSES } = await import('../../src/shared/regras/classes.js');
  const base = { atk: 17, def: 8, maxHp: 62, maxMp: 25 };
  const eq = { atk: 3, def: 2, hp: 6, mp: 1 };
  const cav = derivedStatsOf('cavaleiro', base, eq, false);
  assert.equal(cav.maxHp, (62 - 6) * 1.25 + 6);
  assert.equal(cav.crit, 0.05);
  const mago = derivedStatsOf('mago', base, eq, false);
  assert.ok(mago.magic > mago.atk);
  assert.equal(CLASSES.length, 5);
  assert.deepEqual(CLASSES[1].weapons, ['arco', 'adaga']);
});

test('armas nas distâncias 0/1/2, arco engajado, recuo, troca, contra-ataque', async () => {
  const { basicAttackErrorOf, recuarErrorOf, swapErrorOf, counterAttackAllowedOf } =
    await import('../../src/shared/regras/classes.js');
  const ctx = (weaponType, foeDistance, mp = 10) =>
    ({ weaponType, allowed: [weaponType], mp, foeHp: 10, foeDistance });
  assert.equal(basicAttackErrorOf(ctx('espada', 0)), null);
  assert.ok(basicAttackErrorOf(ctx('espada', 1)));
  assert.ok(basicAttackErrorOf(ctx('arco', 0)), 'arco engajado não acerta');
  assert.equal(basicAttackErrorOf(ctx('arco', 2)), null);
  assert.equal(basicAttackErrorOf(ctx('cajado', 2)), null);
  assert.ok(basicAttackErrorOf(ctx('cajado', 0, 1)), 'cajado exige 2 MP');
  assert.equal(recuarErrorOf({ foeHp: 10, foeDistance: 0 }), null);
  assert.ok(recuarErrorOf({ foeHp: 10, foeDistance: 2 }));
  assert.equal(swapErrorOf({ classId: 'patrulheiro', ceremony: true, swapped: false, hasCandidate: true, sameWeapon: false }), null);
  assert.ok(swapErrorOf({ classId: 'mago', ceremony: true, swapped: false, hasCandidate: true, sameWeapon: false }));
  assert.equal(counterAttackAllowedOf({ chapter: 2, heroHp: 10, foeHp: 10, foeDistance: 0, weaponType: 'espada' }), true);
  assert.equal(counterAttackAllowedOf({ chapter: 2, heroHp: 10, foeHp: 10, foeDistance: 0, weaponType: 'arco' }), false);
});

test('habilidades: classe, nível, MP, alvo e distância', async () => {
  const { skillAccessErrorOf } = await import('../../src/shared/regras/classes.js');
  const ok = { classId: 'patrulheiro', level: 6, mp: 10, foeHp: 10, foeDistance: 2 };
  assert.equal(skillAccessErrorOf('tiro_potente', ok), null);
  assert.ok(skillAccessErrorOf('tiro_potente', { ...ok, foeDistance: 0 }));
  assert.ok(skillAccessErrorOf('tiro_potente', { ...ok, classId: 'mago' }));
  assert.ok(skillAccessErrorOf('tiro_potente', { ...ok, level: 3 }));
  assert.ok(skillAccessErrorOf('tiro_potente', { ...ok, mp: 1 }));
  assert.ok(skillAccessErrorOf('tiro_potente', { ...ok, foeHp: 0 }));
  assert.equal(skillAccessErrorOf('cura', { classId: 'clerigo', level: 4, mp: 5 }), null);
});
