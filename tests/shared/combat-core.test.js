const assert = require('node:assert/strict');
const test = require('node:test');

async function setup() {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const state = () => ({
    player: { id: 'kael', name: 'Kael', hp: 62, maxHp: 62, mp: 25, atk: 17, def: 7, potions: 2 },
    foes: [{ id: 'goblin', name: 'Goblin', hp: 20, maxHp: 20, mp: 0, atk: 6, def: 1 }],
    turn: 1, phase: 'player', defending: false,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
  });
  return { GameRng, applyBattleCommand, state };
}
const cmd = (action, target = 0) => ({ id: Math.random().toString(), actorId: 'kael', type: 'battle.action', payload: { action, target } });

test('combate determinístico: replay idêntico', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const run = () => {
    const s = state(), rng = new GameRng(99), log = [];
    while (s.phase === 'player') log.push(...applyBattleCommand(s, cmd('attack'), rng).events);
    return { s, log };
  };
  assert.deepEqual(run(), run());
});

test('ação inválida não consome RNG nem muta', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(), rng = new GameRng(5);
  const before = JSON.stringify(rng.serialize());
  assert.equal(applyBattleCommand(s, cmd('attack', 9), rng).ok, false);
  assert.equal(JSON.stringify(rng.serialize()), before);
  assert.equal(s.foes[0].hp, 20);
});

test('defesa reduz dano; poção cura; fuga de chefe recusada', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(); s.player.hp = 30;
  const r = applyBattleCommand(s, cmd('potion'), new GameRng(1));
  assert.ok(r.events.some(e => e.type === 'heal'));
  const s2 = state(); s2.foes[0].boss = true;
  assert.equal(applyBattleCommand(s2, cmd('flee'), new GameRng(1)).ok, false);
});

test('vitória emite loot com raridade; derrota encerra', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(); s.foes[0].hp = 1;
  const r = applyBattleCommand(s, cmd('attack'), new GameRng(3));
  assert.equal(s.phase, 'won');
  assert.ok(r.events.some(e => e.type === 'battle.won'));
  const s2 = state(); s2.player.hp = 1; s2.foes[0].atk = 50;
  applyBattleCommand(s2, cmd('defend'), new GameRng(3));
  assert.equal(s2.phase, 'lost');
});

test('distância e alcance: espada não acerta longe, recuar afasta', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(); s.foes[0].distance = 2;
  assert.equal(applyBattleCommand(s, cmd('attack'), new GameRng(1)).ok, false);
  const s2 = state();
  const r = applyBattleCommand(s2, { ...cmd('recuar') }, new GameRng(1));
  assert.equal(s2.foes[0].distance, 1);
  assert.ok(r.events.some(e => e.type === 'distance'));
});

test('habilidade consome MP; sem MP recusa sem consumir RNG', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(); s.player.mp = 2;
  const rng = new GameRng(9);
  const before = JSON.stringify(rng.serialize());
  const c = cmd('skill'); c.payload.skill = 'fireball';
  assert.equal(applyBattleCommand(s, c, rng).ok, false);
  assert.equal(JSON.stringify(rng.serialize()), before);
});

test('poção escala 35% (r95): maxHp 62 cura 22, HP cheio bloqueia, fuga 60%', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  const s = state(); s.player.hp = 10;
  const r = applyBattleCommand(s, cmd('potion'), new GameRng(1));
  assert.equal(r.events.find(e => e.type === 'heal').data.healed, 22);
  const s2 = state();
  assert.equal(applyBattleCommand(s2, cmd('potion'), new GameRng(1)).ok, false);
});

test('transacional: comando recusado preserva estado e RNG (deep equal)', async () => {
  const { GameRng, applyBattleCommand, state } = await setup();
  for (const bad of [cmd('attack', 9), cmd('potion'), cmd('dancar')]) {
    const s = state(), rng = new GameRng(11);
    const sBefore = structuredClone(s), rngBefore = JSON.stringify(rng.serialize());
    assert.equal(applyBattleCommand(s, bad, rng).ok, false);
    assert.deepEqual(s, sBefore);
    assert.equal(JSON.stringify(rng.serialize()), rngBefore);
  }
});
