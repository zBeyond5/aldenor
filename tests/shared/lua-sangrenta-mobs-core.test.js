const assert = require('node:assert/strict');
const test = require('node:test');

// Lua Sangrenta fatia (b) (2026-12-17): Vigia, Tecelã e Golem de
// Sangue entram na tabela da lua. Regra pura do Core: tabela única
// solo/coop, fases do boss por HP, intenção por fase e fuga permitida
// só do Golem (boss opcional do evento, estreia na segunda noite).

test('tabela da lua: quatro mobs do evento somam 74%, Golem é o boss', async () => {
  const { luaEncounterOf } = await import('../../src/shared/expansao/lua-sangrenta.js');
  const casos = [
    [0, 'enxame_olhos', false], [0.339, 'enxame_olhos', false],
    [0.34, 'tecela_carmesim', false], [0.519, 'tecela_carmesim', false],
    [0.52, 'vigia_carmesim', false], [0.679, 'vigia_carmesim', false],
    [0.68, 'golem_sangue', true], [0.739, 'golem_sangue', true],
    [0.74, 'wolf', false], [0.84, 'goblin', false],
    [0.94, 'skeleton', false],
  ];
  for (const [r, key, boss] of casos) {
    assert.deepEqual(luaEncounterOf(r, 2), { key, boss }, `r=${r}`);
  }
  // Nível 1 não vê esqueleto nem na lua; entrada inválida cai no Enxame.
  assert.equal(luaEncounterOf(0.99, 1).key, 'wolf');
  assert.equal(luaEncounterOf(NaN, 2).key, 'enxame_olhos');
  // Distribuição medida em grade fina bate com o desenho 34/18/16/6/26.
  const conta = {};
  for (let i = 0; i < 10000; i++) {
    const { key } = luaEncounterOf(i / 10000, 2);
    conta[key] = (conta[key] || 0) + 1;
  }
  assert.deepEqual(conta, {
    enxame_olhos: 3400, tecela_carmesim: 1800, vigia_carmesim: 1600,
    golem_sangue: 600, wolf: 1000, goblin: 1000, skeleton: 600,
  });
});

test('fases do Golem de Sangue por HP: terços exatos', async () => {
  const { golemSanguePhaseOf } = await import('../../src/shared/expansao/lua-sangrenta.js');
  assert.equal(golemSanguePhaseOf(60, 60), 1);
  assert.equal(golemSanguePhaseOf(41, 60), 1);
  assert.equal(golemSanguePhaseOf(40, 60), 2); // exatamente 2/3 já é fase 2
  assert.equal(golemSanguePhaseOf(21, 60), 2);
  assert.equal(golemSanguePhaseOf(20, 60), 3); // exatamente 1/3 já é fase 3
  assert.equal(golemSanguePhaseOf(1, 60), 3);
  assert.equal(golemSanguePhaseOf(10, 0), 1); // entrada degenerada não quebra
});

test('intenção do Golem muda por fase e é determinística', async () => {
  const { decideBossIntent } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const golem = (step, hp) => decideBossIntent(
    { key: 'golem_sangue', atk: 8, hp, maxHp: 60, patternStep: step },
    new GameRng(7));
  // Fase 1 (massa espinhenta): ataca, ataca, defende — sem pesado.
  assert.deepEqual([0, 1, 2].map(s => golem(s, 60).type),
    ['attack', 'attack', 'defend']);
  assert.equal(golem(0, 60).phase, 1);
  // Fase 2 (braços): garra pesada telegrafada a cada 3 passos.
  assert.deepEqual([0, 1, 2].map(s => golem(s, 40).type),
    ['attack', 'attack', 'heavy']);
  assert.equal(golem(2, 40).phase, 2);
  assert.ok(golem(2, 40).bruto >= 12); // atk 8 + 4 + sorteio 0–2
  // Fase 3 (crânio): pesado a cada 2 passos, bruto maior.
  assert.deepEqual([0, 1, 2, 3].map(s => golem(s, 20).type),
    ['attack', 'heavy', 'attack', 'heavy']);
  assert.equal(golem(1, 20).phase, 3);
  assert.ok(golem(1, 20).bruto >= 13); // atk 8 + 5 + sorteio 0–2
  // Mesmo estado + mesmo RNG = mesma intenção.
  assert.deepEqual(golem(2, 40), golem(2, 40));
});

test('fuga permitida do Golem, proibida dos demais chefes', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const batalha = (key) => ({
    player: { id: 'kael', hp: 32, maxHp: 32, mp: 0, maxMp: 0, atk: 7, def: 2, potions: 0 },
    foes: [{ id: 'f', key, name: key, hp: 60, maxHp: 60, mp: 0, atk: 8, def: 2, boss: true }],
    turn: 1, phase: 'player', defending: false,
  });
  const fugir = { id: '1', actorId: 'kael', type: 'battle.action', payload: { action: 'flee' } };
  // Golem: comando aceito (sucesso ou falha da fuga é sorteio, não erro).
  const rGolem = applyBattleCommand(batalha('golem_sangue'), fugir, new GameRng(3));
  assert.equal(rGolem.ok, true);
  // Rei e Malachar: continua proibido.
  for (const key of ['king', 'dragon']) {
    const r = applyBattleCommand(batalha(key), fugir, new GameRng(3));
    assert.equal(r.ok, false, key);
    assert.equal(r.error, 'não se foge de chefe');
  }
});

test('virada de fase do Golem no Core solo: evento nos terços', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const batalha = (hp) => ({
    player: { id: 'kael', hp: 200, maxHp: 200, mp: 0, maxMp: 0, atk: 26, def: 3, potions: 0 },
    foes: [{ id: 'f', key: 'golem_sangue', name: 'Golem de Sangue',
      hp, maxHp: 54, mp: 0, atk: 8, def: 2, boss: true, phase: 1 }],
    turn: 1, phase: 'player', defending: false,
  });
  const atacar = { id: '1', actorId: 'kael', type: 'battle.action',
    payload: { action: 'attack', target: 0 } };
  // 54 -> ~31: cruza 2/3 (36), fase 2 anunciada uma vez.
  const s = batalha(54);
  const r1 = applyBattleCommand(s, atacar, new GameRng(3));
  assert.equal(s.foes[0].phase, 2);
  assert.ok(r1.events.some(e => e.type === 'boss.phase' && e.data.phase === 2));
  // ~31 -> ~8: cruza 1/3 (18), fase 3.
  const r2 = applyBattleCommand(s, { ...atacar, id: '2' }, new GameRng(3));
  assert.equal(s.foes[0].phase, 3);
  assert.ok(r2.events.some(e => e.type === 'boss.phase' && e.data.phase === 3));
});
