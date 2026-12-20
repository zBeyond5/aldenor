const assert = require('node:assert/strict');
const test = require('node:test');

async function engine() {
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  return { GameRng, applyBattleCommand };
}
function state(over = {}, foeOver = {}, playerOver = {}) {
  return {
    chapter: 2, tier2Turn: true, turn: 1, phase: 'player', defending: false,
    desafio: { preset: 'aventura', factor: 1, reliquias: {}, aperto: false },
    lootPools: null, aperto: null,
    player: { id: 'kael', name: 'Kael', hp: 80, maxHp: 80, mp: 20, maxMp: 20,
      atk: 20, def: 5, magicAtk: 22, level: 6, xp: 0, gold: 0, talentPts: 0,
      potions: 2, essences: 1, elixirs: 1, equippedPieces: 0,
      classId: 'cavaleiro', ceremony: true, weaponType: 'espada',
      weaponName: 'Espada', weaponId: 1, weaponCatalogId: null,
      allowedWeapons: ['espada'], bag: {}, inventory: [], obtained: {},
      fragments: 0, nextItemId: 10, pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
      heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} }, ...playerOver },
    foes: [{ id: 'f1', name: 'Brigão', key: 'brigao_do_naufragio', hp: 52, maxHp: 52,
      mp: 0, atk: 15, def: 2, xp: 23, gold: 20, distance: 0,
      behavior: 'corpo_a_corpo', counter: { id: 'engajamento' },
      efeitos: {}, efeitosOrdem: [], statusUsados: {}, patternStep: 0,
      intent: { type: 'attack', bruto: 15 },
      enemy: { id: 'brigao_do_naufragio', name: 'Brigão', tier: 2, boss: false,
        archetype: 'saqueador_da_costa', status: 'sangramento', def: 2 }, ...foeOver }],
    ...over,
  };
}
const cmd = (action, extra = {}) => ({ id: 'c1', actorId: 'kael',
  type: 'battle.action', payload: { action, target: 0, ...extra } });

test('B: arco engajado recusa sem mutar; a distância 2 acerta voador ×1,5', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const s = state({}, { distance: 0, behavior: 'a_distancia',
    counter: { id: 'voador', rawMult: 1.5 } },
    { classId: 'patrulheiro', weaponType: 'arco', weaponName: 'Arco', allowedWeapons: ['arco', 'adaga'] });
  const before = JSON.stringify(s);
  assert.equal(applyBattleCommand(s, cmd('attack'), new GameRng(1)).ok, false);
  assert.equal(JSON.stringify(s), before);
  s.foes[0].distance = 2;
  const r = applyBattleCommand(s, cmd('attack'), new GameRng(1));
  assert.equal(r.ok, true);
  // bruto 20*1.5=30, DEF 2 -> round(30*8/10)=24
  assert.equal(s.foes[0].hp, 52 - 24);
});

test('B: cajado custa 2 MP, devolve 1; troca do Patrulheiro é gratuita', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const s = state({}, { distance: 2, behavior: 'conjurador' },
    { classId: 'mago', weaponType: 'cajado', weaponName: 'Cajado', allowedWeapons: ['cajado'] });
  applyBattleCommand(s, cmd('attack'), new GameRng(2));
  assert.equal(s.player.mp, 19); // 20-2+1
  const s2 = state({}, {}, { classId: 'patrulheiro', weaponType: 'arco',
    allowedWeapons: ['arco', 'adaga'],
    swapCandidate: { id: 9, name: 'Adaga', type: 'adaga' } });
  const r = applyBattleCommand(s2, cmd('swap-weapon'), new GameRng(2));
  assert.equal(r.freeTurn, true);
  assert.equal(s2.turn, 1);
  assert.equal(s2.player.weaponType, 'adaga');
});

test('B/C: assinatura e elemento/status (tiro potente, bola de fogo)', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const s = state({}, { distance: 1, behavior: 'a_distancia',
    counter: { id: 'voador', rawMult: 1.5 } },
    { classId: 'patrulheiro', weaponType: 'arco', allowedWeapons: ['arco', 'adaga'] });
  applyBattleCommand(s, cmd('sig'), new GameRng(3));
  // raw=20*1.8*1.5=54 -> round(54*8/10)=43
  assert.equal(s.foes[0].hp, 52 - 43);
  assert.equal(s.foes[0].efeitos.lentidao, 1); // tick/duração no fim da fase dele
  const s2 = state({}, { enemy: { id: 'x', tier: 2, boss: false, archetype: 'conjurador_da_costa' } },
    { classId: 'mago', weaponType: 'cajado', allowedWeapons: ['cajado'] });
  applyBattleCommand(s2, cmd('skill', { skill: 'mag' }), new GameRng(3));
  assert.equal(s2.foes[0].efeitos.queimadura, 1);
});

test('C/D: carga com cadeados, relíquias e status no herói', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const carga = { nomeAtaque: 'Corte Salino', total: 2, restante: 2, abertos: {},
    ataque: { statusOnHit: 'sangramento',
      locks: [{ type: 'status', value: 'sangramento' }, { type: 'elemento', value: 'sombra' }] } };
  const s = state({}, { intent: { type: 'carga', bruto: 15, carga } },
    { classId: 'ladino', weaponType: 'adaga', weaponName: 'Adaga da Maré',
      weaponCatalogId: 'adaga_da_mare', allowedWeapons: ['adaga'] });
  applyBattleCommand(s, cmd('attack'), new GameRng(4));
  assert.equal(carga.restante, 0); // sangramento + sombra abrem os dois
  assert.equal(s.player.hp, 80); // carga cancelada
  const s2 = state({ desafio: { factor: 1.45,
    reliquias: { semPocoes: true, semFuga: true } } });
  assert.equal(applyBattleCommand(s2, cmd('potion'), new GameRng(4)).ok, false);
  assert.equal(applyBattleCommand(s2, cmd('flee'), new GameRng(4)).ok, false);
});

test('E: compostos com intenções próprias e recompensa individual', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const s = state();
  s.foes[0].hp = 1;
  s.foes.push({ ...s.foes[0], id: 'f2', name: 'Arqueiro', hp: 30, maxHp: 38,
    distance: 2, behavior: 'a_distancia', xp: 21, gold: 14,
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 14 } });
  applyBattleCommand(s, cmd('attack'), new GameRng(5));
  assert.equal(s.foes[0].hp <= 0, true); // principal caiu, encontro segue
  assert.ok(s.player.hp < 80); // arqueiro agiu
});

test('F/G: Harpia chefe sem fuga; Forjador invoca e vitória roteirizada', async () => {
  const { GameRng, applyBattleCommand } = await engine();
  const harpia = state({}, { name: 'Harpia Rainha', key: 'harpia_rainha',
    boss: true, hp: 95, maxHp: 95, atk: 13, def: 3, xp: 113, gold: 135,
    enemy: { id: 'harpia_rainha', tier: 2, boss: true, archetype: 'guardiao_da_mina' } });
  assert.equal(applyBattleCommand(harpia, cmd('flee'), new GameRng(6)).ok, false);
  const s = state({ bossScript: true, scriptedBoss: true, bossPhase: 1,
    bossStep: 'invocar', bossThreshold: 68,
    summonTemplate: { key: 'golem_de_cinza', name: 'Golem de Cinza', hp: 46,
      atk: 17, def: 4, behavior: 'corpo_a_corpo',
      counter: { id: 'blindado', rawMult: 0.75 }, archetype: 'brutamontes_da_mina',
      status: 'atordoamento' } },
    { name: 'O Forjador Cego', key: 'forjador_cego', boss: true, bossScript: true,
      hp: 100, maxHp: 145, atk: 18, def: 3, xp: 113, gold: 135,
      intent: { type: 'invocar', bruto: null },
      enemy: { id: 'forjador_cego', tier: 2, boss: true, archetype: 'guardiao_da_mina' } });
  applyBattleCommand(s, cmd('defend'), new GameRng(6));
  assert.equal(s.foes.length, 2);
  assert.equal(s.foes[1].summon, true);
  assert.equal(s.bossStep, 'atacar');
  s.foes[0].hp = 1;
  s.foes[0].intent = { type: 'attack', bruto: 18 };
  const goldBefore = s.player.gold;
  applyBattleCommand(s, cmd('attack'), new GameRng(6));
  assert.equal(s.phase, 'won'); // invocação viva não impede
  assert.equal(s.player.gold, goldBefore + 135); // golem não paga
});
