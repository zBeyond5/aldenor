const assert = require('node:assert/strict');
const test = require('node:test');

test('chefes: padrões e fases fiéis ao legado', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { decideBossIntent } = await import('../../src/shared/regras/combat.js');
  const rng = new GameRng(11);
  const king = (step, hp) => decideBossIntent({ key: 'king', atk: 10, hp, maxHp: 58, patternStep: step }, rng);
  assert.equal(king(2, 58).type, 'defend');
  assert.ok(king(2, 58).bruto >= 7 && king(2, 58).bruto <= 9);
  assert.equal(king(0, 58).type, 'attack');
  assert.equal(king(1, 29).type, 'heavy'); // 50% = fase 2
  assert.ok(king(1, 29).bruto >= 14 && king(1, 29).bruto <= 16);
  assert.equal(king(0, 30).phase, 1);
  const drag = (step, hp) => decideBossIntent({ key: 'dragon', atk: 12, hp, maxHp: 92, patternStep: step }, rng);
  assert.equal(drag(2, 92).type, 'heavy');
  assert.equal(drag(1, 46).type, 'attack');
  assert.ok(drag(1, 46).bruto >= 14 && drag(1, 46).bruto <= 16);
  assert.equal(drag(0, 46).type, 'heavy');
  assert.ok(drag(0, 46).bruto >= 17 && drag(0, 46).bruto <= 19);
});

test('brutal interrompe pesado sem dano; fuga de chefe recusada sem RNG', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const mk = () => ({
    player: { id: 'kael', hp: 62, maxHp: 62, mp: 25, maxMp: 25, atk: 30, def: 7, potions: 0, level: 6, xp: 0, gold: 0 },
    foes: [{ id: 'dragon', key: 'dragon', boss: true, hp: 92, maxHp: 92, mp: 0, atk: 12, def: 3, xp: 60, gold: 80, intent: { type: 'heavy', bruto: 17 }, phase: 1 }],
    turn: 1, phase: 'player', defending: false });
  const s = mk(); const hpBefore = s.player.hp;
  const r = applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'skill', skill: 'brutal', target: 0 } }, new GameRng(5));
  assert.ok(r.events.some(e => e.type === 'intent.interrupted'));
  assert.equal(s.player.hp, hpBefore, 'golpe interrompido não causa dano');
  const s2 = mk(); const rng = new GameRng(5); const snap = JSON.stringify(rng.serialize());
  assert.equal(applyBattleCommand(s2, { id: '2', actorId: 'kael', type: 'battle.action', payload: { action: 'flee' } }, rng).ok, false);
  assert.equal(JSON.stringify(rng.serialize()), snap);
});

test('NG+: tiers, elegibilidade, preservação e reset', async () => {
  const ng = await import('../../src/shared/regras/ngplus.js');
  assert.deepEqual([0,1,2,3].map(ng.ngPlusHpFactorOf), [1, 1.4, 1.8, 2.2]);
  assert.deepEqual([0,1,2,3].map(ng.ngPlusDmgFactorOf), [1, 1.25, 1.5, 1.75]);
  assert.equal(ng.ngPlusEligibilityOf({ state: { mode: 'explore', ngPlus: { tier: 0 } }, doisDeTresDone: false }).ok, false);
  assert.equal(ng.ngPlusEligibilityOf({ state: { mode: 'battle', battle: {}, ngPlus: { tier: 0 } }, doisDeTresDone: true }).ok, false);
  assert.equal(ng.ngPlusEligibilityOf({ state: { mode: 'explore', ngPlus: { tier: 3 } }, doisDeTresDone: true }).maximo, true);
  assert.equal(ng.ngPlusEligibilityOf({ state: { mode: 'explore', ngPlus: { tier: 1 } }, doisDeTresDone: true, blockers: ['pendente'] }).ok, false);
  const current = { lvl: 8, gold: 500, bossDead: true, kingDead: true, mapId: 'fortaleza',
    ngPlus: { tier: 1 }, campoDesconhecido: { x: 1 },
    quests: { fragmento_da_mare: 'done', outra: 'done' }, inventory: [{ id: 1 }] };
  const fresh = { bossDead: false, kingDead: false, mapId: 'vila', quests: { fragmento_da_mare: 'locked' } };
  const cand = ng.buildNgPlusCandidateOf(current, fresh);
  assert.equal(cand.lvl, 8); assert.equal(cand.gold, 500);
  assert.equal(cand.bossDead, false); assert.equal(cand.mapId, 'vila');
  assert.equal(cand.ngPlus.tier, 2);
  assert.deepEqual(cand.campoDesconhecido, { x: 1 });
  assert.equal(cand.quests.fragmento_da_mare, 'done');
  assert.equal(cand.quests.outra, undefined);
});
