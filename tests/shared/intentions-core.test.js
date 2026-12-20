const assert = require('node:assert/strict');
const test = require('node:test');
async function run(foe, action = 'defend', player = {}) {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = {
    player: { id: 'kael', hp: 100, maxHp: 100, mp: 0, maxMp: 0, atk: 10, def: 0, potions: 0, ...player },
    foes: [{ id: 'f', name: 'F', hp: 100, maxHp: 100, mp: 0, atk: 8, def: 0, ...foe }],
    turn: 1, phase: 'player', defending: false,
  };
  const r = applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action', payload: { action, target: 0 } }, new GameRng(5));
  return { s, r };
}
test('heavy usa bruto pré-sorteado da intenção', async () => {
  const { s } = await run({ intent: { type: 'heavy', bruto: 13 } }, 'attack');
  assert.equal(s.player.hp, 87);
});
test('prepare não causa dano', async () => {
  const { s, r } = await run({ intent: { type: 'prepare', bruto: null } });
  assert.equal(s.player.hp, 100);
  assert.ok(r.events.some(e => e.type === 'intent.prepare'));
});
test('defend: guarda 1 turno e contra-ataque se herói atacou', async () => {
  const { s } = await run({ intent: { type: 'defend', bruto: 5 } }, 'attack');
  assert.equal(s.foes[0].guardTurns, 1);
  assert.equal(s.player.hp, 95);
  const { s: s2 } = await run({ intent: { type: 'defend', bruto: 5 } }, 'defend');
  assert.equal(s2.player.hp, 100);
});
test('guarda inimiga reduz dano do herói pela metade e consome', async () => {
  const { s, r } = await run({ guardTurns: 1, intent: { type: 'prepare', bruto: null } }, 'attack');
  const d = r.events.find(e => e.type === 'damage' && e.actorId === 'kael');
  assert.equal(d.data.guarded, true);
  assert.equal(s.foes[0].guardTurns, 0);
});
test('poison aplica 3 turnos/2 dano, sem tick na aplicação', async () => {
  const { s } = await run({ intent: { type: 'poison', bruto: 4 } });
  assert.deepEqual(s.player.poison, { turns: 3, dmg: 2, fresh: false });
  assert.equal(s.player.hp, 100 - 2); // bruto 4 vs DEF 0, defendendo metade=2; sem tick
});
test('tick de veneno ativo: 2 por turno', async () => {
  const { s } = await run({ intent: { type: 'prepare', bruto: null } }, 'defend',
    { poison: { turns: 2, dmg: 2, fresh: false } });
  assert.equal(s.player.hp, 98);
  assert.equal(s.player.poison.turns, 1);
});
test('esquiva do morcego: limitada e anunciada', async () => {
  let dodges = 0;
  for (let seed = 0; seed < 200; seed++) {
    const { GameRng } = await import('../../src/shared/regras/rng.js');
    const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
    const s = { player: { id: 'kael', hp: 100, maxHp: 100, mp: 0, maxMp: 0, atk: 10, def: 0, potions: 0 },
      foes: [{ id: 'bat', name: 'Morcego', key: 'bat', hp: 100, maxHp: 100, mp: 0, atk: 6, def: 0, dodgesLeft: 2, dodgeChance: 0.35, intent: { type: 'attack', bruto: 6 } }],
      turn: 1, phase: 'player', defending: false };
    const r = applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'attack', target: 0 } }, new GameRng(seed));
    if (r.events.some(e => e.type === 'dodge')) { dodges++; assert.equal(s.foes[0].hp, 100); }
  }
  assert.ok(Math.abs(dodges / 200 - 0.35) < 0.09, `esquiva ${dodges}/200`);
});
