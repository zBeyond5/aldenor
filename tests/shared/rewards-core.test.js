const assert = require('node:assert/strict');
const test = require('node:test');

test('recompensas: XP/ouro por inimigo, bônus de nível, chefe sem bônus, invocado não paga', async () => {
  const { computeRewards } = await import('../../src/shared/regras/rewards.js');
  const foes = [
    { xp: 10, gold: 5 },                       // comum: ouro 5 + (3-1)*2 = 9
    { xp: 50, gold: 100, isBoss: true },       // chefe: sem bônus
    { xp: 99, gold: 99, summon: true },        // invocado: nada
  ];
  assert.deepEqual(computeRewards(foes, { level: 3, equippedPieces: 0 }),
    { xp: 60, gold: 109, paidCount: 2 });
  // 6 peças: +15% XP arredondado após a soma
  assert.equal(computeRewards(foes, { level: 3, equippedPieces: 6 }).xp, 69);
});

test('progressão: múltiplos níveis, atributos e recuperação por nível', async () => {
  const { applyXp } = await import('../../src/shared/regras/rewards.js');
  const p = { level: 1, xp: 0, hp: 10, maxHp: 32, mp: 0, maxMp: 10, atk: 7, def: 2, talentPts: 0 };
  const events = applyXp(p, 25 + 50 + 10); // sobe 1->2->3, sobram 10
  assert.equal(p.level, 3);
  assert.equal(p.xp, 10);
  assert.equal(p.maxHp, 44); assert.equal(p.maxMp, 16);
  assert.equal(p.atk, 11); assert.equal(p.def, 4); assert.equal(p.talentPts, 2);
  assert.equal(p.hp, 34); assert.equal(p.mp, 8);
  assert.equal(events.length, 2);
});

test('defesa consumida no primeiro dano (dois inimigos)', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = {
    player: { id: 'kael', hp: 100, maxHp: 100, mp: 0, maxMp: 0, atk: 5, def: 0, potions: 0 },
    foes: [
      { id: 'a', hp: 50, maxHp: 50, mp: 0, atk: 10, def: 0 },
      { id: 'b', hp: 50, maxHp: 50, mp: 0, atk: 10, def: 0 },
    ],
    turn: 1, phase: 'player', defending: false,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
  };
  const r = applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'defend' } }, new GameRng(2));
  const hits = r.events.filter(e => e.type === 'damage');
  assert.equal(hits.length, 2);
  assert.ok(hits[0].data.dmg <= 6, 'primeiro dano reduzido pela metade');
  assert.ok(hits[1].data.dmg >= 10, 'segundo dano integral: postura consumida');
});

test('fuga 60%: sucesso e falha ocorrem na distribuição', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  let fled = 0; const N = 400;
  for (let seed = 0; seed < N; seed++) {
    const s = {
      player: { id: 'kael', hp: 100, maxHp: 100, mp: 0, maxMp: 0, atk: 5, def: 0, potions: 0 },
      foes: [{ id: 'a', hp: 50, maxHp: 50, mp: 0, atk: 1, def: 0 }],
      turn: 1, phase: 'player', defending: false,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
    };
    applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'flee' } }, new GameRng(seed));
    if (s.phase === 'fled') fled++;
  }
  assert.ok(Math.abs(fled / N - 0.6) < 0.07, `fuga ${fled}/${N}`);
});

test('essência escala 50% MP (r95) e elixir cheio', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const base = () => ({
    player: { id: 'kael', hp: 10, maxHp: 62, mp: 3, maxMp: 25, atk: 5, def: 0, potions: 0, essences: 1, elixirs: 1 },
    foes: [{ id: 'a', hp: 50, maxHp: 50, mp: 0, atk: 1, def: 0 }],
    turn: 1, phase: 'player', defending: false,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
  });
  const c = a => ({ id: '1', actorId: 'kael', type: 'battle.action', payload: { action: a } });
  const s = base();
  assert.equal(applyBattleCommand(s, c('essence'), new GameRng(1)).ok, true);
  assert.equal(s.player.mp, 16); assert.equal(s.player.essences, 0); // 3 + max(10, 50% de 25)=13
  const s2 = base(); s2.player.mp = 25;
  assert.equal(applyBattleCommand(s2, c('essence'), new GameRng(1)).ok, false);
  const s3 = base(); s3.player.hp = 62; s3.player.mp = 25;
  assert.equal(applyBattleCommand(s3, c('elixir'), new GameRng(1)).ok, true, 'elixir cheio não bloqueia');
  assert.equal(s3.player.elixirs, 0);
});
