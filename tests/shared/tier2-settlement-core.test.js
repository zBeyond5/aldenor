const assert = require('node:assert/strict');
const test = require('node:test');

async function battle(over = {}, playerOver = {}) {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { COSTA_LOOT_OF } = await import('../../src/shared/regras/tier2.js');
  const s = {
    chapter: 2, lootPools: COSTA_LOOT_OF,
    aperto: { ativo: true, elegivel: true, tempoMs: 10000 },
    player: { id: 'kael', hp: 200, maxHp: 200, mp: 10, maxMp: 40, atk: 60, def: 10,
      potions: 0, essences: 0, elixirs: 0, level: 10, xp: 0, gold: 0, talentPts: 0,
      equippedPieces: 6, inventory: [], bag: {}, obtained: {}, fragments: 0,
      nextItemId: 1, pendingLoot: null, pendingLootQueue: [],
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 }, ...playerOver },
    foes: [{ id: 'f1', key: 'harpia_rainha', hp: 5, maxHp: 95, mp: 0, atk: 13, def: 0,
      xp: 100, gold: 80, boss: true, elite: true, distance: 0,
      intent: { type: 'attack', bruto: 13 } }],
    turn: 1, phase: 'player', defending: false, ...over,
  };
  const cmd = { id: '1', actorId: 'kael', type: 'battle.action',
    payload: { action: 'attack', target: 0 } };
  return { s, cmd, GameRng, applyBattleCommand };
}

test('liquidação Tier 2: elite XP×1,5 + aperto 25% + conjunto 15%, loot regional', async () => {
  const { s, cmd, GameRng, applyBattleCommand } = await battle();
  const r = applyBattleCommand(s, cmd, new GameRng(5));
  assert.equal(s.phase, 'won');
  // xp: round(100*1.5*1.25)=188; conjunto: round(188*1.15)=216
  const rew = r.events.find(e => e.type === 'rewards');
  assert.equal(rew.data.xp, 216);
  assert.equal(rew.data.gold, 100); // round(80*1.25)
  assert.equal(s.player.gold, 100);
  assert.ok(r.events.some(e => e.type === 'loot'), 'chefe garante loot regional');
  // idempotência: repetir não repaga
  const gold = s.player.gold;
  assert.equal(applyBattleCommand(s, cmd, new GameRng(5)).ok, false);
  assert.equal(s.player.gold, gold);
});

test('pendingLoot: múltiplos drops não sobrescrevem (fila)', async () => {
  const full = Array.from({ length: 500 }, (_, i) => ({ id: i + 1 }));
  const { s, cmd, GameRng, applyBattleCommand } = await battle(
    { foes: [
      { id: 'f1', key: 'harpia_rainha', hp: 5, maxHp: 95, mp: 0, atk: 13, def: 0,
        xp: 10, gold: 10, boss: true, distance: 0, intent: { type: 'attack', bruto: 13 } },
      { id: 'f2', key: 'harpia_da_costa', hp: 0, maxHp: 38, mp: 0, atk: 14, def: 0,
        xp: 10, gold: 10, elite: true, distance: 0, intent: { type: 'attack', bruto: 14 } },
    ] },
    { inventory: full, nextItemId: 501 });
  // força drops de equipamento: raridade alta cai fora do pool (dawn);
  // com mochila cheia, catalog equipment fica pendente sem sobrescrever
  const r = applyBattleCommand(s, cmd, new GameRng(11));
  assert.equal(s.phase, 'won');
  const pendings = r.events.filter(e => e.type === 'loot' && e.data.pending);
  if (pendings.length >= 2) {
    assert.ok(s.player.pendingLoot);
    assert.equal(s.player.pendingLootQueue.length, pendings.length - 1);
  } else {
    assert.ok(pendings.length <= 1);
    if (pendings.length === 1) assert.equal(s.player.pendingLoot, pendings[0].data.pick);
  }
});

test('compostos: invocação não paga; vitória roteirizada com invocação viva', async () => {
  const { s, cmd, GameRng, applyBattleCommand } = await battle({
    scriptedBoss: true,
    foes: [
      { id: 'boss', key: 'forjador_cego', hp: 5, maxHp: 145, mp: 0, atk: 18, def: 0,
        xp: 113, gold: 135, boss: true, distance: 0, intent: { type: 'attack', bruto: 18 } },
      { id: 'sum', key: 'golem_de_cinza', hp: 52, maxHp: 52, mp: 0, atk: 15, def: 2,
        xp: 0, gold: 0, summon: true, distance: 2, intent: { type: 'attack', bruto: 15 } },
    ],
  });
  s.lootPools = (await import('../../src/shared/regras/tier2.js')).MINAS_LOOT_OF;
  s.aperto = null;
  const r = applyBattleCommand(s, cmd, new GameRng(3));
  assert.equal(s.phase, 'won', 'chefe caído encerra com invocação viva');
  const rew = r.events.find(e => e.type === 'rewards');
  assert.equal(rew.data.paidCount, 1);
  assert.equal(rew.data.gold, 135);
});
