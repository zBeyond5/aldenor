const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r61 (paralelo leva2 B1): kite infinito do Patrulheiro — corpo a
// corpo acompanha o Recuar na mesma rodada (solo, core e coop).
// Antes (sim 20k): Brigão básico 100% vitória, 0% HP perdido.
function state() {
  return {
    chapter: 2, tier2Turn: true, turn: 2, phase: 'player', defending: false,
    desafio: { preset: 'aventura', factor: 1, reliquias: {}, aperto: false },
    player: { id: 'kael', name: 'Kael', hp: 80, maxHp: 80, mp: 20, maxMp: 20,
      atk: 20, def: 5, magicAtk: 22, level: 6, xp: 0, gold: 0, talentPts: 0,
      potions: 2, essences: 1, elixirs: 1, equippedPieces: 0,
      classId: 'patrulheiro', ceremony: true, weaponType: 'arco',
      weaponName: 'Arco', weaponId: 1, weaponCatalogId: null,
      allowedWeapons: ['arco', 'adaga'], bag: {}, inventory: [], obtained: {},
      fragments: 0, nextItemId: 10, pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
      heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} } },
    foes: [{ id: 'f1', name: 'Brigão', key: 'brigao_do_naufragio', hp: 52, maxHp: 52,
      mp: 0, atk: 15, def: 2, xp: 23, gold: 20, distance: 0,
      behavior: 'corpo_a_corpo', counter: { id: 'engajamento' },
      efeitos: {}, efeitosOrdem: [], statusUsados: {}, patternStep: 1,
      intent: { type: 'attack', bruto: 15 },
      enemy: { id: 'brigao_do_naufragio', name: 'Brigão', tier: 2, boss: false,
        archetype: 'saqueador_da_costa', status: 'sangramento', def: 2 } }],
  };
}
const cmd = (action) => ({ id: 'c1', actorId: 'kael',
  type: 'battle.action', payload: { action, target: 0 } });

test('r61: corpo a corpo acompanha o Recuar e volta a engajar', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = state();
  const r = applyBattleCommand(s, cmd('recuar'), new GameRng(3));
  assert.equal(r.ok, true);
  assert.equal(s.player.hp, 80, 'ataque anunciado cai fora de alcance');
  assert.equal(s.foes[0].distance, 0, 'mas ele acompanha: sem kite infinito');
});

test('r61: lentidão impede o acompanhamento (controle continua valendo)', async () => {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const s = state();
  s.foes[0].efeitos = { lentidao: 2 }; s.foes[0].efeitosOrdem = ['lentidao'];
  applyBattleCommand(s, cmd('recuar'), new GameRng(3));
  assert.equal(s.foes[0].distance, 1);
});

test('r61: paridade solo legado e coop acompanham também', () => {
  const solo = fs.readFileSync('src/game/combate/18-turnos-e-desfechos.js', 'utf8');
  assert.ok(!solo.includes('foe.recuou && foe.behavior === "a_distancia"'));
  const coop = fs.readFileSync('src/shared/regras/coop-combat.js', 'utf8');
  assert.ok(coop.includes('acompanha o recuo de'));
});
