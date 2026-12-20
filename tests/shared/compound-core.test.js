const assert = require('node:assert/strict');
const test = require('node:test');

// Encontros compostos (Missão 04 Fase 5): contrato foes[] do Core.
// b.allies do legado só existe no Capítulo II (startTier2Battle e
// invocação do Forjador); aqui valida-se o motor genérico.
async function setup() {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const foe = (id, over = {}) => ({
    id, name: id, hp: 30, maxHp: 30, mp: 0, atk: 6, def: 0,
    xp: 10, gold: 5, intent: { type: 'attack', bruto: 6 }, ...over,
  });
  const state = (foes) => ({
    player: { id: 'kael', name: 'Kael', hp: 200, maxHp: 200, mp: 25, maxMp: 25,
      atk: 30, def: 50, potions: 0, level: 3, xp: 0, gold: 0, talentPts: 0,
      equippedPieces: 0, inventory: [], obtained: {}, fragments: 0, nextItemId: 1,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 } },
    foes, turn: 1, phase: 'player', defending: false,
  });
  const cmd = (action, target = 0, extra = {}) => ({
    id: 'c' + Math.random(), actorId: 'kael', type: 'battle.action',
    payload: { action, target, ...extra },
  });
  return { GameRng, applyBattleCommand, foe, state, cmd };
}

test('dois inimigos: alvo por índice, vitória só com ambos caídos', async () => {
  const { GameRng, applyBattleCommand, foe, state, cmd } = await setup();
  const s = state([foe('a', { hp: 5 }), foe('b', { hp: 5 })]);
  const rng = new GameRng(11);
  applyBattleCommand(s, cmd('attack', 1), rng);
  assert.equal(s.foes[1].hp, 0);
  assert.equal(s.foes[0].hp, 5); // intacto
  assert.equal(s.phase, 'player'); // um vivo: sem vitória
  applyBattleCommand(s, cmd('attack', 0), rng);
  assert.equal(s.phase, 'won');
});

test('alvo morto ou inexistente: recusa sem mutação nem RNG', async () => {
  const { GameRng, applyBattleCommand, foe, state, cmd } = await setup();
  const s = state([foe('a', { hp: 0 }), foe('b')]);
  const rng = new GameRng(7);
  const beforeState = JSON.stringify(s);
  const beforeRng = JSON.stringify(rng.serialize());
  assert.equal(applyBattleCommand(s, cmd('attack', 0), rng).ok, false);
  assert.equal(applyBattleCommand(s, cmd('attack', 5), rng).ok, false);
  assert.equal(JSON.stringify(s), beforeState);
  assert.equal(JSON.stringify(rng.serialize()), beforeRng);
});

test('três inimigos: turnos na ordem nativa, intenção/guarda/status por combatente', async () => {
  const { GameRng, applyBattleCommand, foe, state, cmd } = await setup();
  const s = state([
    foe('a', { hp: 100, maxHp: 100, intent: { type: 'attack', bruto: 6 } }),
    foe('b', { intent: { type: 'defend', bruto: 9 } }),
    foe('c', { intent: { type: 'prepare', bruto: null }, status: { poison: 2 } }),
  ]);
  const r = applyBattleCommand(s, cmd('attack', 0), new GameRng(3));
  const enemyEvents = r.events.filter(e => e.actorId && e.actorId !== 'kael');
  assert.deepEqual(enemyEvents.map(e => e.actorId), ['a', 'b', 'c']);
  assert.equal(s.foes[1].guardTurns, 1); // guarda só do b
  assert.equal(s.foes[2].hp, 27); // tick de veneno só no c (30-3)
  assert.equal(s.foes[2].status.poison, 1);
  // Contra-ataque da guarda só contra quem atacou o próprio guarda:
  // herói atacou 'a', logo 'b' não contra-ataca.
  assert.ok(!r.events.some(e => e.data && e.data.kind === 'counter'));
});

test('contra-ataque da guarda quando o herói ataca o próprio guarda', async () => {
  const { GameRng, applyBattleCommand, foe, state, cmd } = await setup();
  const s = state([
    foe('a', { intent: { type: 'prepare', bruto: null } }),
    foe('b', { hp: 100, maxHp: 100, intent: { type: 'defend', bruto: 9 } }),
  ]);
  const r = applyBattleCommand(s, cmd('attack', 1), new GameRng(3));
  assert.ok(r.events.some(e => e.actorId === 'b' && e.data && e.data.kind === 'counter'));
});

test('recompensa individual; invocação não paga; derrotado anterior conta', async () => {
  const { GameRng, applyBattleCommand, foe, state, cmd } = await setup();
  const s = state([
    foe('a', { hp: 5, xp: 10, gold: 5 }),
    foe('summon', { hp: 5, xp: 99, gold: 99, summon: true }),
  ]);
  s.defeatedFoes = [foe('antes', { hp: 0, xp: 4, gold: 2 })];
  const rng = new GameRng(5);
  applyBattleCommand(s, cmd('attack', 0), rng);
  const r = applyBattleCommand(s, cmd('attack', 1), rng);
  assert.equal(s.phase, 'won');
  const rewards = r.events.find(e => e.type === 'rewards');
  // XP 10+4; ouro (5+4)+(2+4) com bônus de nível 3; invocação fora.
  assert.deepEqual(
    { xp: rewards.data.xp, gold: rewards.data.gold, paid: rewards.data.paidCount },
    { xp: 14, gold: 15, paid: 2 });
  // Repetir após vitória não duplica.
  const gold = s.player.gold;
  assert.equal(applyBattleCommand(s, cmd('attack', 0), rng).ok, false);
  assert.equal(s.player.gold, gold);
});
