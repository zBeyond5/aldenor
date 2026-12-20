const assert = require('node:assert/strict');
const test = require('node:test');

async function core() {
  const t = await import('../../src/shared/regras/tier2.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  return { ...t, GameRng };
}
const foe = (over = {}) => ({ atk: 15, behavior: 'corpo_a_corpo', distance: 0,
  basicOnly: false, patternStep: 0, chargeIdx: 0,
  enemy: { id: 'saqueador_da_costa', status: 'sangramento' }, ...over });

test('intenção Tier 2: carga 1/5/9, avançar precede, status/guarda por step', async () => {
  const { decideTier2IntentOf, GameRng } = await core();
  const carga = decideTier2IntentOf(foe(), 1, new GameRng(1));
  assert.equal(carga.type, 'carga');
  assert.equal(carga.charge.id, 'corte_salino');
  assert.equal(carga.chargeIdx, 1);
  assert.equal(decideTier2IntentOf(foe({ distance: 2 }), 1, new GameRng(1)).type, 'avancar');
  assert.equal(decideTier2IntentOf(foe({ patternStep: 2 }), 2, new GameRng(1)).type, 'status');
  assert.equal(decideTier2IntentOf(foe({ patternStep: 3 }), 2, new GameRng(1)).type, 'defend');
  const conj = decideTier2IntentOf(foe({ behavior: 'conjurador', distance: 2,
    enemy: { id: 'conjurador_da_costa', status: 'queimadura' } }), 2, new GameRng(1));
  assert.equal(conj.type, 'attack');
  assert.equal(decideTier2IntentOf(foe({ basicOnly: true }), 1, new GameRng(1)).type, 'attack');
});

test('Forjador: roteiro completo, transição e vitória com auxiliares', async () => {
  const { decideScriptedBossIntentOf, nextBossStepOf, bossTransitionOf,
    scriptedVictoryOf, GameRng } = await core();
  const rng = new GameRng(7);
  const seq = [];
  let step = 'preparar';
  for (let i = 0; i < 5; i++) {
    const d = decideScriptedBossIntentOf(
      { atk: 19, distance: 0, bossPhase: 1, bossStep: step }, rng);
    seq.push(d.type);
    step = nextBossStepOf(d.type, true);
  }
  assert.deepEqual(seq, ['preparar', 'invocar', 'attack', 'sustentar', 'sustentar']);
  assert.equal(nextBossStepOf('sustentar', false), 'preparar');
  assert.equal(decideScriptedBossIntentOf(
    { atk: 19, distance: 1, bossPhase: 1, bossStep: 'invocar' }, rng).type, 'avancar');
  assert.equal(bossTransitionOf({ bossPhase: 1, hp: 68 }), true);
  assert.equal(bossTransitionOf({ bossPhase: 1, hp: 69 }), false);
  assert.equal(decideScriptedBossIntentOf(
    { atk: 19, distance: 0, bossPhase: 2, bossStep: 'erguer' }, rng).type, 'erguer');
  assert.equal(nextBossStepOf('erguer', false), 'martelo');
  assert.equal(scriptedVictoryOf(0), true);
});

test('loot Tier 2: pools, 40%, chefe/elite garantido, fragmento', async () => {
  const { rollTier2LootOf, COSTA_LOOT_OF, GameRng } = await core();
  const slots = ['espada','armadura','elmo','botas','luvas','escudo','amuleto','anel'];
  const boss = rollTier2LootOf({ obtained: {} }, 'harpia_rainha', true,
    COSTA_LOOT_OF, false, new GameRng(3), slots);
  assert.ok(boss && boss.rarity >= 0);
  let drops = 0; const rng = new GameRng(99);
  for (let i = 0; i < 2000; i++)
    if (rollTier2LootOf({ obtained: {} }, 'afogado', false, COSTA_LOOT_OF, false, rng, slots)) drops++;
  assert.ok(Math.abs(drops / 2000 - 0.4) < 0.04, `drop ${drops}`);
  const full = { obtained: { '0': slots, '1': slots, '2': slots, '3': slots, '4': slots } };
  const frag = rollTier2LootOf(full, 'desconhecido', true, COSTA_LOOT_OF, false, new GameRng(3), slots);
  assert.equal(frag.kind, 'fragment');
});

test('pendingLoot e recompensas elite/aperto', async () => {
  const { grantDecisionOf, claimDecisionOf, tier2RewardsOf } = await core();
  assert.equal(grantDecisionOf({ isRestorative: true, restorativeFits: false,
    inventoryLength: 0, hasSlot: false }), 'pending');
  assert.equal(grantDecisionOf({ isRestorative: false, restorativeFits: true,
    inventoryLength: 500, hasSlot: true }), 'pending');
  assert.equal(claimDecisionOf({ pendingLoot: 'x', isRestorative: false,
    restorativeFits: true, inventoryLength: 500 }), 'wait');
  assert.equal(claimDecisionOf({ pendingLoot: 'x', isRestorative: false,
    restorativeFits: true, inventoryLength: 10 }), 'claim');
  assert.deepEqual(tier2RewardsOf(
    [{ xp: 10, gold: 5, elite: true }, { xp: 99, gold: 99, summon: true }], 1.25, 6),
    { xp: Math.round(Math.round(10 * 1.5 * 1.25) * 1.15), gold: Math.round(5 * 1.25) });
});
