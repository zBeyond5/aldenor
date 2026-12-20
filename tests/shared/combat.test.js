const assert = require('node:assert/strict');
const test = require('node:test');

const { gameVM } = require('../support/game-vm');

function combatVM(globals = {}) {
  const vm = gameVM(globals);
  vm.load('game/mundo/00-mapas-e-sprites.js');
  vm.load('game/combate/02-missoes-classes-e-combate.js');
  vm.load('game/sistemas/03-progressao-e-cerimonia.js');
  vm.load('game/sistemas/06-estado-e-equipamentos.js', '    var RARITIES', '    function equippedItemForSlot(');
  vm.load('game/combate/17-encontros-de-batalha.js');
  vm.load('game/combate/18-turnos-e-desfechos.js', '    function battleAct(', '    function hitEnemy(');
  return vm;
}

test('dano usa K=8, arredonda e cai com DEF crescente até o mínimo de 1', () => {
  const { calcDamage } = combatVM().context;
  for (const [raw, defense, expected] of [
    [15, 0, 15],
    [15, 4, 10],
    [15, 8, 8], // 7,5 arredonda para cima
    [15, 16, 5],
    [15, 999, 1],
    [0, 0, 1],
  ]) assert.equal(calcDamage(raw, defense), expected, `bruto ${raw}, DEF ${defense}`);
});

test('ataque básico distingue distâncias 0/1/2 por arma e exige MP para cajado', () => {
  const S = { mp: 2, inventory: [{ id: 1, slot: 'espada' }] };
  const { basicAttackError, recuarError } = combatVM({ S }).context;
  const battle = { activeWeaponId: 1, hp: 20 };
  const outOfRange = 'Alvo fora do alcance da arma equipada.';

  for (const [weapon, expected] of [
    ['espada', [null, outOfRange, outOfRange]],
    ['arco', [outOfRange, null, null]],
    ['cajado', [null, null, null]],
  ]) {
    S.inventory[0].weaponType = weapon;
    for (const [distance, error] of expected.entries()) {
      battle.distance = distance;
      assert.equal(basicAttackError(battle), error, `${weapon} a distância ${distance}`);
      assert.equal(recuarError(battle),
        distance === 0 ? null : 'Só é possível recuar de um inimigo engajado.');
    }
  }
  S.mp = 1;
  assert.match(basicAttackError(battle), /exige 2 MP/);
});

test('inimigo corpo a corpo anuncia avanço a 1/2 e ataque ao engajar', () => {
  const foe = { chapter: 2, behavior: 'corpo_a_corpo', basicOnly: true, atk: 12 };
  const { decideIntent } = combatVM({ S: { battle: { turn: 1 } } }).context;

  for (const distance of [1, 2]) {
    foe.distance = distance;
    decideIntent(foe);
    assert.equal(foe.intent.type, 'avancar');
    assert.equal(foe.intent.label, `Avançar para ${distance - 1}`);
    assert.equal(foe.intent.bruto, null);
  }
  foe.distance = 0;
  decideIntent(foe);
  assert.equal(foe.intent.type, 'attack');
  assert.ok(foe.intent.bruto >= 12 && foe.intent.bruto <= 14);
});

test('recusa por alcance mantém turno, RNG e intenção até a resolução do recuo', () => {
  const messages = [];
  let enemyTurns = 0;
  const battle = {
    chapter: 2, turn: 1, hp: 20, distance: 0, atk: 12, activeWeaponId: 1,
    behavior: 'corpo_a_corpo', basicOnly: true, enemy: { name: 'Brigão' }, log: messages,
  };
  const S = {
    mode: 'battle', battle, hp: 32, mp: 10,
    inventory: [{ id: 1, slot: 'espada', weaponType: 'arco' }],
  };
  const { context } = combatVM({
    S, renderPanel() {}, updateHUD() {},
    enemyTurn() { enemyTurns++; },
  });
  context.decideIntent(battle);
  const intent = battle.intent;
  const announced = structuredClone(intent);
  const seed = context.combatSeed;

  context.battleAct('atk');
  assert.deepEqual(messages, ['Alvo fora do alcance da arma equipada.']);
  assert.equal(enemyTurns, 0);
  assert.equal(S.hp, 32);
  assert.equal(S.mp, 10);
  assert.equal(battle.hp, 20);
  assert.equal(battle.turn, 1);
  assert.equal(battle.distance, 0);
  assert.equal(battle.intent, intent);
  assert.deepEqual(structuredClone(battle.intent), announced);
  assert.equal(context.combatSeed, seed);

  context.battleAct('recuar');
  assert.equal(enemyTurns, 1);
  assert.equal(battle.distance, 1);
  assert.equal(battle.intent, intent);
  assert.deepEqual(structuredClone(battle.intent), announced);
  assert.equal(context.combatSeed, seed);
});

test('RNG de combate repete a sequência para a mesma semente de relógio', () => {
  function sequence(now) {
    const { combatRandom } = combatVM({ Date: { now: () => now } }).context;
    return Array.from({ length: 8 }, () => combatRandom());
  }

  const rolls = sequence(1000);
  assert.deepEqual(rolls, sequence(1000));
  assert.notDeepEqual(rolls, sequence(1001));
  assert.ok(new Set(rolls).size > 1);
  assert.ok(rolls.every(roll => roll >= 0 && roll < 1));
});

test('RNGs visuais do mapa e do título repetem a sequência com a mesma semente', () => {
  const vm = gameVM();
  vm.load('game/mundo/09-canvas-e-camera.js', '    var visualSeed', '    function hash2(');
  vm.load('title/02-titulo-cena.js', '      function seeded(', '      var stars =');
  const { context } = vm;
  const sequence = random => Array.from({ length: 8 }, () => random());
  const seed = context.visualSeed;
  const rolls = sequence(context.vrnd);
  context.visualSeed = seed;
  assert.deepEqual(sequence(context.vrnd), rolls);
  assert.notDeepEqual(sequence(context.vrnd), rolls);
  assert.deepEqual(sequence(context.seeded(777)), sequence(context.seeded(777)));
  assert.notDeepEqual(sequence(context.seeded(777)), sequence(context.seeded(778)));
});
