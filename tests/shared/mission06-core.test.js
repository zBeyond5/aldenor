const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');

test('adapter: id reutilizado com payload diferente e comando obsoleto recusados', async () => {
  const { LocalGameAdapter } = await import('../../src/shared/contratos/adapter.js');
  let applied = 0;
  const ad = new LocalGameAdapter({ applyCommand: () => { applied++; return { ok: true, events: [] }; }, getRevision: () => 5 });
  const cmd = { id: 'e:1:atk', actorId: 'kael', type: 'battle.action', revision: 5, payload: { action: 'attack', target: 0 } };
  assert.equal(ad.dispatch(cmd).ok, true);
  assert.equal(ad.dispatch(cmd).duplicate, true);
  assert.equal(ad.dispatch({ ...cmd, payload: { action: 'flee' } }).ok, false);
  assert.equal(ad.dispatch({ ...cmd, id: 'e:2:atk', revision: 4 }).ok, false);
  assert.equal(applied, 1);
});

test('invariantes: HP/MP acima do máximo, consumível negativo, id duplicado', async () => {
  const { checkInvariants } = await import('../../src/shared/contratos/contracts.js');
  const v = checkInvariants({ level: 1, hp: 99, maxHp: 10, mp: 9, maxMp: 5, gold: 0, potions: -1,
    inventory: [{ id: 1 }, { id: 1 }] });
  assert.ok(v.length >= 4, v.join(','));
});

test('incapacitado delega antes do enemyTurn legado; cura 8 peças no Core', () => {
  const src = fs.readFileSync('src/game/combate/18-turnos-e-desfechos.js', 'utf8');
  const i = src.indexOf('act === "incapacitado" && coreDelegable');
  assert.ok(i > 0 && i < src.indexOf('enemyTurn(); return;', i));
  assert.ok(src.includes('!b.coreCredited && equippedCount() >= 8'));
  assert.ok(fs.readFileSync('src/shared/regras/combat.js', 'utf8').includes('dawnHeal'));
});

test('pendingLootQueue: promoção e bloqueio NG+ presentes nos consumidores', () => {
  assert.ok(fs.readFileSync('src/game/mundo/04-costa-e-minas.js', 'utf8').includes('pendingLootQueue.shift()'));
  assert.ok(fs.readFileSync('src/game/sistemas/03-progressao-e-cerimonia.js', 'utf8').includes('pendingLootQueue.length'));
});
