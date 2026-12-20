const assert = require('node:assert/strict');
const test = require('node:test');

async function battle(foeOverrides = {}, playerOverrides = {}) {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = {
    player: { id: 'kael', hp: 62, maxHp: 62, mp: 25, maxMp: 25, atk: 30, def: 7, potions: 0,
      level: 3, xp: 0, gold: 0, talentPts: 0, inventory: [], obtained: {}, fragments: 0,
      nextItemId: 1, equippedPieces: 0,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 }, ...playerOverrides },
    foes: [{ id: 'goblin', hp: 5, maxHp: 20, mp: 0, atk: 6, def: 0, xp: 10, gold: 5, ...foeOverrides }],
    turn: 1, phase: 'player', defending: false,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
  };
  const cmd = { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'attack', target: 0 } };
  return { s, cmd, GameRng, applyBattleCommand };
}

test('vitória credita XP/ouro uma vez; repetir comando não duplica', async () => {
  const { s, cmd, GameRng, applyBattleCommand } = await battle();
  const rng = new GameRng(42);
  const r = applyBattleCommand(s, cmd, rng);
  assert.equal(s.phase, 'won');
  assert.equal(s.player.gold, 5 + (3 - 1) * 2);
  assert.ok(r.events.some(e => e.type === 'rewards'));
  const goldAfter = s.player.gold;
  assert.equal(applyBattleCommand(s, cmd, rng).ok, false);
  assert.equal(s.player.gold, goldAfter);
});

test('chefe: drop garantido; pity no limite força piso e reseta seletivo', async () => {
  const { s, cmd, GameRng, applyBattleCommand } = await battle(
    { boss: true },
    { pity: { sinceRare: 19, sinceEpic: 39, sinceLegendary: 74 } });
  const r = applyBattleCommand(s, cmd, new GameRng(7));
  const loot = r.events.filter(e => e.type === 'loot');
  assert.equal(loot.length, 1);
  assert.equal(loot[0].data.item.rarity, 4);
  assert.deepEqual(s.player.pity, { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 });
});

test('duplicata por raridade vira Fragmento', async () => {
  const obtained = { '4': ['espada','armadura','elmo','botas','luvas','escudo','amuleto','anel'] };
  const { s, cmd, GameRng, applyBattleCommand } = await battle(
    { boss: true },
    { obtained, pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 74 } });
  const r = applyBattleCommand(s, cmd, new GameRng(7));
  assert.equal(s.player.fragments, 1);
  assert.ok(r.events.some(e => e.type === 'loot' && e.data.fragment));
});

test('vitória por veneno encerra sem turno extra', async () => {
  const { s, GameRng, applyBattleCommand } = await battle({ hp: 3, status: { poison: 2 } });
  s.player.atk = 0;
  const r = applyBattleCommand(s,
    { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'defend' } },
    new GameRng(3));
  assert.equal(s.phase, 'won');
  assert.ok(r.events.some(e => e.type === 'battle.won'));
});

test('estatística: drop 40% e raridades 55/25/12/6/2 (seed fixa)', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { rollLoot } = await import('../../src/shared/regras/loot.js');
  const rng = new GameRng(2026);
  let drops = 0; const rar = [0,0,0,0,0]; const N = 4000;
  for (let i = 0; i < N; i++) {
    const st = { level: 1, inventory: [], obtained: {}, fragments: 0, nextItemId: 1,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 } };
    const r = rollLoot(st, false, rng);
    if (r) { drops++; rar[r.item ? r.item.rarity : r.rarity]++; }
  }
  assert.ok(Math.abs(drops / N - 0.40) < 0.03, `drop ${drops}/${N}`);
  const expected = [0.55, 0.25, 0.12, 0.06, 0.02];
  rar.forEach((c, i) => assert.ok(Math.abs(c / drops - expected[i]) < 0.04, `raridade ${i}`));
});
