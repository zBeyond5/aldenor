const assert = require('node:assert/strict');
const test = require('node:test');

async function run(skill, player = {}, foe = {}, seed = 11) {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = {
    player: { id: 'kael', hp: 40, maxHp: 62, mp: 25, maxMp: 25, atk: 16, def: 7,
      magicAtk: 20, arcano: 2, potions: 0, level: 3, xp: 0, gold: 0, talentPts: 0,
      inventory: [], obtained: {}, fragments: 0, nextItemId: 1, equippedPieces: 0,
      pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 }, ...player },
    foes: [{ id: 'goblin', hp: 200, maxHp: 200, mp: 0, atk: 1, def: 4, xp: 10, gold: 5, ...foe }],
    turn: 1, phase: 'player', defending: false,
  };
  const rng = new GameRng(seed);
  const r = applyBattleCommand(s, { id: '1', actorId: 'kael', type: 'battle.action',
    payload: { action: 'skill', skill, target: 0 } }, rng);
  return { s, r };
}
const dmgOf = r => r.events.find(e => e.type === 'damage' && e.actorId === 'kael').data.dmg;

test('habilidades Cap I: custos e faixas fiéis ao legado', async () => {
  // brutal: MP3, bruto atk16+9+[0..3] vs DEF4 -> dano 21..24 (K=8: *8/12)
  let { s, r } = await run('brutal');
  assert.equal(s.player.mp, 22);
  assert.ok(dmgOf(r) >= 17 && dmgOf(r) <= 19, `brutal ${dmgOf(r)}`);
  // storm: MP7, magic20+13+[0..5] vs floor(4/2)=2 -> *8/10
  ({ s, r } = await run('storm'));
  assert.equal(s.player.mp, 18);
  assert.ok(dmgOf(r) >= 26 && dmgOf(r) <= 30, `storm ${dmgOf(r)}`);
  // mag: MP4, magic20+6+arcano2+[0..3] vs DEF2
  ({ s, r } = await run('mag'));
  assert.equal(s.player.mp, 21);
  assert.ok(dmgOf(r) >= 22 && dmgOf(r) <= 25, `mag ${dmgOf(r)}`);
  // healspell: MP5, cura 18; HP cheio recusa sem mutar
  ({ s, r } = await run('healspell'));
  assert.equal(s.player.mp, 20);
  assert.ok(s.player.hp >= 55);
  const full = await run('healspell', { hp: 62 });
  assert.equal(full.r.ok, false);
  assert.equal(full.s.player.mp, 25);
  // stance: MP2, DEF+4 na batalha
  ({ s, r } = await run('stance'));
  assert.equal(s.player.mp, 23);
  assert.equal(s.player.stance, 4);
  // MP insuficiente recusa transacional
  const poor = await run('storm', { mp: 3 });
  assert.equal(poor.r.ok, false);
  assert.equal(poor.s.player.mp, 3);
  assert.equal(poor.s.foes[0].hp, 200);
});

test('brutal interrompe heavy; replay determinístico', async () => {
  const a = await run('brutal', {}, { intent: { type: 'heavy', bruto: 20 } });
  assert.ok(a.r.events.some(e => e.type === 'intent.interrupted'));
  const b = await run('storm');
  const c = await run('storm');
  assert.equal(dmgOf(b.r), dmgOf(c.r));
});
