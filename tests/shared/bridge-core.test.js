const assert = require('node:assert/strict');
const test = require('node:test');
const { gameVM } = require('../support/game-vm');

function bridgeVM() {
  const logs = [];
  const battle = {
    key: 'goblin', chapter: 1, isBoss: false, stance: 0, turn: 1,
    hp: 3, maxHp: 20, atk: 6, ngDmgFactor: 1, poisonTurns: 0,
    enemyGuardTurns: 0, heroDefending: false, busy: false,
    intent: { type: 'attack', bruto: 7 },
    enemy: { name: 'Goblin', def: 1, xp: 10, gold: 5 },
    log: logs,
  };
  const S = {
    mode: 'battle', battle, hp: 32, maxHp: 32, mp: 10, maxMp: 10,
    atk: 20, def: 2, lvl: 3, xp: 0, gold: 0, talentPts: 0,
    potions: 1, ess: 1, elixirs: 1, kills: 0, killTypes: {},
    quests: {}, qprog: {}, inventory: [], obtained: {}, equipped: {},
    fragments: 0, nextItemId: 1, pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
    rng: null, mapId: 'estrada', grace: 0, msg: '',
  };
  const vm = gameVM({
    S, console, setTimeout: () => 0, clearTimeout() {},
    prefReduceFlash: true, prefReduceMotion: true,
    battleLog: t => logs.push(t), renderPanel() {}, updateHUD() {},
    sfx() {}, feedback() {}, floatText() {}, presentHeal() {},
    battleHeroPos: () => ({ x: 0, y: 0 }), battleEnemyPos: () => ({ x: 0, y: 0 }),
    exploreHeroPos: () => ({ x: 0, y: 0 }),
    effMaxHp: () => S.maxHp, effMaxMp: () => S.maxMp,
    effAtk: () => S.atk, heroEffDef: () => S.def,
    equippedCount: () => 0, ceremonyDone: () => false,
    equippedItemForSlot: () => null, unlock() {}, checkRich() {},
    juiceExitBattle() {}, tryAutosave() {}, scheduleAutosave() {},
    heroAttackAnim() {}, enemyAttackAnim() {}, battleTransition() {},
    decideIntent() {}, allFoes: b => [b].concat(b.allies || []),
    lootLines: () => [], ensureLootState() {},
    QUESTS: [], xpNeed: () => S.lvl * 25,
    document: { hidden: true }, FX: { shakeEnd: 0, hitStopUntil: 0 },
    fxNow: () => 0, juiceLayerOn: () => false,
  });
  vm.load('game/sistemas/00-rng-core.js');
  vm.load('game/combate/18-turnos-e-desfechos.js', '    function battleAct(', '    function hitEnemy(');
  vm.load('game/combate/18-turnos-e-desfechos.js', '    function checkBattleEnd()', '    function rnd(');
  return { vm, S, battle, logs };
}

test('ponte Cap I: ataque passa pelo Core e vitória credita uma vez', () => {
  const { vm, S, battle } = bridgeVM();
  let calls = 0;
  const original = vm.context.AldenorCore.applyBattleCommand;
  vm.context.AldenorCore.applyBattleCommand = (s, c, r) => { calls++; return original(s, c, r); };
  vm.context.battleAct('atk');
  assert.equal(calls, 1, 'applyBattleCommand do Core foi chamado');
  assert.equal(battle.hp, 0);
  // XP 10 creditado uma vez; ouro 5 + (3-1)*2 = 9, uma vez.
  assert.equal(S.xp, 10);
  assert.equal(S.gold, 9);
  assert.equal(S.kills, 1);
  assert.equal(S.battle, null);
});

test('ponte Cap I: recusa do Core não consome turno', () => {
  const { vm, S, battle, logs } = bridgeVM();
  S.hp = S.maxHp; S.potions = 0;
  vm.context.battleAct('pot');
  assert.deepEqual(logs, ['Você não tem poções!']);
  assert.equal(battle.turn, 1);
  assert.equal(S.battle, battle);
});
