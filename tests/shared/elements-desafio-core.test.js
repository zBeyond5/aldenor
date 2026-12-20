const assert = require('node:assert/strict');
const test = require('node:test');

test('elementos: fraqueza/resistência/imunidade e couraça de chefe T2', async () => {
  const { elementFactorOf } = await import('../../src/shared/regras/elements.js');
  const saqueador = { id: 'x', archetype: 'saqueador_da_costa' }; // luz
  assert.equal(elementFactorOf('sombra', saqueador), 2);
  assert.equal(elementFactorOf('luz', saqueador), 0.5);
  assert.equal(elementFactorOf('fogo', saqueador), 1);
  assert.equal(elementFactorOf(null, saqueador), 1);
  const conjurador = { id: 'y', archetype: 'conjurador_da_costa' }; // fogo, imune sombra
  assert.equal(elementFactorOf('sombra', conjurador), 0);
  assert.equal(elementFactorOf('gelo', conjurador), 2);
  const rainha = { id: 'harpia_rainha', archetype: 'batedor_alado', boss: true, tier: 2 };
  assert.equal(elementFactorOf('luz', rainha), 1);    // fraqueza some
  assert.equal(elementFactorOf('sombra', rainha), 0.85);
  assert.equal(elementFactorOf('luz', { id: 'forjador_cego', boss: true, tier: 2 }), 1);
});

test('status: aplicação, sem renovação, chefe metade+uma vez, controle no herói 1', async () => {
  const { applyStatusEffectOf, endPhaseStatusOf } = await import('../../src/shared/regras/elements.js');
  const h = {};
  assert.equal(applyStatusEffectOf(h, 'veneno'), true);
  assert.equal(h.efeitos.veneno, 4);
  assert.equal(applyStatusEffectOf(h, 'veneno'), false); // não renova
  assert.equal(h.efeitos.veneno, 4);
  const boss = {};
  assert.equal(applyStatusEffectOf(boss, 'veneno', { isBoss: true }), true);
  assert.equal(boss.efeitos.veneno, 2);
  endPhaseStatusOf(boss, 1, () => true);
  endPhaseStatusOf(boss, 1, () => true);
  assert.equal(applyStatusEffectOf(boss, 'veneno', { isBoss: true }), false);
  const hero = {};
  applyStatusEffectOf(hero, 'atordoamento', { isHero: true });
  assert.equal(hero.efeitos.atordoamento, 1);
});

test('status: tick na ordem, expiração e morte interrompe', async () => {
  const { applyStatusEffectOf, endPhaseStatusOf } = await import('../../src/shared/regras/elements.js');
  const h = {};
  applyStatusEffectOf(h, 'queimadura'); // tick 4, dur 2
  applyStatusEffectOf(h, 'veneno');     // tick 3, dur 4
  const ticks = [];
  endPhaseStatusOf(h, 1.45, (d, id) => { ticks.push([id, d]); return true; });
  assert.deepEqual(ticks, [['queimadura', 6], ['veneno', 4]]);
  endPhaseStatusOf(h, 1, () => true);
  assert.equal(h.efeitos.queimadura, undefined);
  assert.equal(h.efeitos.veneno, 2);
  const dying = {};
  applyStatusEffectOf(dying, 'veneno');
  applyStatusEffectOf(dying, 'sangramento');
  let calls = 0;
  endPhaseStatusOf(dying, 1, () => { calls++; return false; });
  assert.equal(calls, 1);
});

test('desafio: presets, captura sem referência e campos desconhecidos', async () => {
  const { desafioConfigOf } = await import('../../src/shared/regras/desafio.js');
  const st = { desafio: { preset: 'desafio', reliquias: { vigor: true }, aperto: true, extra: 7 } };
  const cfg = desafioConfigOf(st);
  assert.equal(cfg.factor, 1.45);
  assert.equal(cfg.reliquias.vigor, true);
  assert.equal(cfg.reliquias.semFuga, false);
  assert.equal(st.desafio.extra, 7);
  st.desafio.preset = 'conto';
  assert.equal(cfg.factor, 1.45); // capturado
  assert.equal(desafioConfigOf({}).factor, 1.0);
  assert.equal(desafioConfigOf({ desafio: { preset: 'x' } }).factor, 1.0);
});

test('contramedidas: cadeados parciais/completos e fator da carga', async () => {
  const { openChargeLocksOf, chargeFactorOf } = await import('../../src/shared/regras/desafio.js');
  const carga = { total: 3, restante: 3, abertos: {}, estado: 'Preparando',
    ataque: { locks: [{ type: 'status', value: 'veneno' },
      { type: 'elemento', value: 'sombra' }, { type: 'dano', value: 20 }] } };
  assert.deepEqual(openChargeLocksOf(carga, { dmg: 5, element: 'sombra', appliedStatus: null }), [1]);
  assert.equal(carga.restante, 2);
  assert.equal(chargeFactorOf(carga), 1.0);
  assert.deepEqual(openChargeLocksOf(carga, { dmg: 25, element: null, appliedStatus: 'veneno' }), [0, 2]);
  assert.equal(carga.restante, 0);
  assert.equal(carga.estado, 'Interrompido');
  assert.equal(chargeFactorOf(carga), 0);
});

test('aperto: limite 42s com tempo injetado', async () => {
  const { apertoBonusOf } = await import('../../src/shared/regras/desafio.js');
  assert.equal(apertoBonusOf({ ativo: true, elegivel: true, tempoMs: 42000 }), 1.25);
  assert.equal(apertoBonusOf({ ativo: true, elegivel: true, tempoMs: 42001 }), 1);
  assert.equal(apertoBonusOf({ ativo: false, elegivel: true, tempoMs: 1000 }), 1);
  assert.equal(apertoBonusOf({ ativo: true, elegivel: false, tempoMs: 1000 }), 1);
  assert.equal(apertoBonusOf(null), 1);
});
