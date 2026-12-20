const assert = require('node:assert/strict');
const test = require('node:test');

test('RNG determinístico: mesma seed, mesma sequência por stream', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const a = new GameRng(42), b = new GameRng(42);
  for (let i = 0; i < 50; i++) assert.equal(a.next('combat'), b.next('combat'));
  // streams independentes: loot não perturba combate
  const c = new GameRng(42);
  c.next('loot'); c.next('loot');
  const d = new GameRng(42);
  assert.equal(c.next('combat'), d.next('combat'));
});

test('RNG serializa e retoma a sequência (replay)', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const a = new GameRng(7);
  for (let i = 0; i < 10; i++) a.next('loot');
  const restored = GameRng.deserialize(JSON.parse(JSON.stringify(a.serialize())));
  for (let i = 0; i < 10; i++) assert.equal(a.next('loot'), restored.next('loot'));
});

test('RNG distribuição uniforme aproximada', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const rng = new GameRng(1234);
  let sum = 0; const N = 20000;
  for (let i = 0; i < N; i++) sum += rng.next('encounters');
  assert.ok(Math.abs(sum / N - 0.5) < 0.01);
});

test('comando inválido não aplica nem consome; duplicado é idempotente', async () => {
  const { LocalGameAdapter } = await import('../../src/shared/contratos/adapter.js');
  let applied = 0, revision = 0;
  const adapter = new LocalGameAdapter({
    applyCommand: () => { applied++; return { ok: true, events: [], revision: ++revision }; },
    getRevision: () => revision,
  });
  assert.equal(adapter.dispatch({ id: '1', actorId: 'kael', type: 'hack' }).ok, false);
  assert.equal(applied, 0);
  assert.equal(adapter.dispatch({ id: '2', actorId: 'kael', type: 'move' }).ok, true);
  assert.equal(adapter.dispatch({ id: '2', actorId: 'kael', type: 'move' }).duplicate, true);
  assert.equal(applied, 1);
});

test('invariantes detectam estado quebrado', async () => {
  const { checkInvariants } = await import('../../src/shared/contratos/contracts.js');
  assert.deepEqual(checkInvariants({ level: 3, hp: 10, mp: 5, gold: 20 }), []);
  assert.ok(checkInvariants({ level: 0, hp: -1, mp: 0, gold: -5 }).length >= 3);
});

test('paridade: dano do Core = fórmula do cliente', async () => {
  const { damage } = await import('../../src/shared/regras/rules.js');
  for (const [raw, def] of [[10,0],[10,2],[25,7],[3,20],[100,3],[1,0]]) {
    assert.equal(damage(raw, def), Math.max(1, Math.round(raw * 8 / (8 + def))));
  }
});

test('paridade: raridade e pity', async () => {
  const { rollRarity } = await import('../../src/shared/regras/rules.js');
  const fresh = { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 };
  assert.equal(rollRarity(0, fresh), 0);
  assert.equal(rollRarity(0.99, fresh), 4);
  assert.equal(rollRarity(0, { sinceRare: 20, sinceEpic: 0, sinceLegendary: 0 }), 2);
  assert.equal(rollRarity(0, { sinceRare: 40, sinceEpic: 40, sinceLegendary: 0 }), 3);
  assert.equal(rollRarity(0, { sinceRare: 75, sinceEpic: 75, sinceLegendary: 75 }), 4);
});
