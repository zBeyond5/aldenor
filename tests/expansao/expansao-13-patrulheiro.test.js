const assert = require('node:assert/strict');
const test = require('node:test');
const estado = (extra = {}, foeExtra = {}) => ({ turn: 1, phase: 'player', defending: false,
  chapter: 2, tier2Turn: true,
  player: { id: 'kael', hp: 80, maxHp: 100, mp: 20, maxMp: 20, atk: 20, def: 0,
    potions: 2, essences: 1, level: 6, xp: 0, gold: 0, classId: 'patrulheiro',
    ceremony: true, weaponType: 'arco', weaponName: 'Arco', allowedWeapons: ['arco', 'adaga'],
    ramosClasse: ['passo_recuado', 'marca_caca'], passivasClasse: [],
    heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} }, ...extra },
  foes: [{ id: 'f1', key: 'harpia_da_costa', name: 'Harpia', hp: 300, maxHp: 300,
    atk: 20, def: 0, xp: 1, gold: 1, distance: 0, behavior: 'corpo_a_corpo',
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 20 }, ...foeExtra }] });
const cmd = (action, skill) => ({ actorId: 'kael', payload: { action, target: 0, skill } });

test('13: tabela, Tiro Potente mantido, ramos/passivas', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { SKILLS } = await import('../../src/shared/regras/classes.js');
  const tiro = SKILLS.find(s => s.id === 'tiro_potente');
  assert.equal(tiro.mp, 4); assert.equal(tiro.power, 1.8); assert.deepEqual(tiro.range, [1, 2]);
  for (const id of ['passo_recuado', 'marca_caca']) {
    const at = a.ATIVAS_CLASSE[id];
    assert.equal(at.classe, 'patrulheiro');
    assert.ok(at.mp >= 2 && at.mp <= 5 && [1, 2].includes(at.recarga), id);
    for (const k of ['alvo', 'alcance', 'inicio', 'duracao', 'consumo', 'limite', 'icone', 'aviso'])
      assert.ok(at[k], id + ' ' + k);
  }
  assert.deepEqual(a.ARVORES_CLASSE.patrulheiro.ramos.map(r => r.id),
    ['passo_recuado', 'marca_caca']);
  assert.deepEqual(a.ARVORES_CLASSE.patrulheiro.ramos.flatMap(r => r.passivas),
    ['pe_leve', 'respiracao', 'olho_vivo', 'perseguicao']);
});

test('13: Passo Recuado move no modelo, limite vira guarda, recarga/classe', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const s = estado();
  assert.equal(run(s, 'skill', 'passo_recuado').ok, true);
  assert.equal(s.foes[0].distance, 1, 'sai do engajamento no modelo real');
  assert.equal(s.player.hp, 80, 'corpo a corpo não alcança após o passo');
  assert.equal(run(s, 'skill', 'passo_recuado').ok, false, 'recarga');
  // limite de distância: guarda breve sem mover
  const lim = estado({}, { distance: 2, behavior: 'distancia' });
  const sem = estado({}, { distance: 2, behavior: 'distancia' });
  run(sem, 'attack'); run(lim, 'skill', 'passo_recuado');
  assert.equal(lim.foes[0].distance, 2);
  assert.ok(lim.player.hp > sem.player.hp, 'guarda breve reduz o impacto');
  // arco sem alcance: Tiro Potente engajado recusado (assinatura mantida)
  assert.equal(run(estado(), 'sig').ok, false);
  assert.equal(run(estado({ classId: 'mago' }), 'skill', 'passo_recuado').ok, false);
  assert.equal(run(estado({ ramosClasse: [] }), 'skill', 'marca_caca').ok, false);
  assert.equal(run(estado({ ceremony: false }), 'skill', 'marca_caca').ok, false);
});

test('13: Marca beneficia primeiro acerto, renova sem empilhar, expira', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const com = estado({}, { distance: 1 }); run(com, 'skill', 'marca_caca');
  assert.ok(com.foes[0].marca, 'marca aplicada');
  const hp0 = com.foes[0].hp; run(com, 'attack');
  const danoMarcado = hp0 - com.foes[0].hp;
  const sem = estado({}, { distance: 1 }); run(sem, 'attack');
  assert.ok(danoMarcado > 300 - sem.foes[0].hp, 'primeiro acerto fortalecido');
  assert.equal(com.foes[0].marca, null, 'consumida uma vez');
  // reaplicar renova sem empilhar (turnos não somam além do teto)
  const re = estado({}, { distance: 1, marca: { de: 'kael', turnos: 1 } });
  run(re, 'skill', 'marca_caca');
  assert.ok(re.foes[0].marca.turnos <= 2, 'renova, não empilha: ' + re.foes[0].marca.turnos);
  // expira sem consumo
  const ex = estado({}, { distance: 1 }); run(ex, 'skill', 'marca_caca');
  run(ex, 'defend'); run(ex, 'defend'); run(ex, 'defend');
  assert.equal(ex.foes[0].marca, null, 'expira');
});

test('13: passivas individuais (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // Respiração: próximo Tiro Potente −1 MP após recuar
  const r = estado({ passivasClasse: ['respiracao'] });
  run(r, 'skill', 'passo_recuado'); const mp0 = r.player.mp;
  assert.equal(run(r, 'sig').ok, true);
  assert.equal(r.player.mp, mp0 - 3, 'tiro 4→3 MP');
  // Pé Leve: lentidão penaliza menos o básico
  const lento = { efeitos: { lentidao: 2 }, efeitosOrdem: ['lentidao'], statusUsados: {} };
  const com = estado({ passivasClasse: ['pe_leve'], heroStatus: JSON.parse(JSON.stringify(lento)) }, { distance: 1 });
  run(com, 'attack');
  const sem = estado({ heroStatus: JSON.parse(JSON.stringify(lento)) }, { distance: 1 });
  run(sem, 'attack');
  assert.ok(com.foes[0].hp < sem.foes[0].hp, 'pé leve atenua lentidão');
  // Olho Vivo: crítico maior contra marcado
  const olho = estado({ passivasClasse: ['olho_vivo'] }, { distance: 1, marca: { de: 'kael', turnos: 2 } });
  run(olho, 'attack');
  const normal = estado({}, { distance: 1, marca: { de: 'kael', turnos: 2 } });
  run(normal, 'attack');
  assert.ok(olho.foes[0].hp < normal.foes[0].hp);
  // Perseguição: marca não consumida dura +1 turno
  const per = estado({ passivasClasse: ['perseguicao'] }, { distance: 1 });
  run(per, 'skill', 'marca_caca'); run(per, 'defend'); run(per, 'defend');
  assert.ok(per.foes[0].marca, 'ainda marcada após 2 turnos');
});

test('13: dupla — marca consumida pelo aliado, duas marcas, servidor revalida', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js');
  const jogador = (id, slot, extra = {}) => ({ id, slot, name: id, level: 6,
    hp: 100, mp: 20, atk: 20, def: 0, baseMaxHp: 100, baseMaxMp: 20,
    classChosen: true, talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 }, ...extra });
  const patr = (id, slot) => jogador(id, slot, { classId: 'patrulheiro', weaponType: 'arco',
    ramosClasse: ['passo_recuado', 'marca_caca'], passivasClasse: [] });
  const batalha = (ps) => coop.createCoopBattle({ id: 'b13', chapter: 2,
    players: ps, foes: [{ key: 'harpia_da_costa', distance: 1 }], rng: new GameRng(42) });
  // servidor revalida antes do gasto
  const b0 = batalha([patr('ana', 0), jogador('bia', 1, { classId: 'cavaleiro', weaponType: 'espada' })]);
  b0.players.ana.ramosClasse = [];
  assert.match(coop.validateCoopChoice(b0, 'ana',
    { action: 'skill', skill: 'marca_caca', targetId: b0.foes[0].id }) || '', /ramo|Marca/i);
  // aliado consome a marca na mesma rodada (prioridade estável)
  const b = batalha([patr('ana', 0), jogador('bia', 1, { classId: 'cavaleiro', weaponType: 'espada' })]);
  const foeId = b.foes[0].id; b.players.bia.distances[foeId] = 0;
  b.foes[0].hp = b.foes[0].maxHp = 500;
  assert.equal(coop.chooseCoopAction(b, 'ana',
    { action: 'skill', skill: 'marca_caca', targetId: foeId, confirm: true }).ok, true);
  assert.equal(coop.chooseCoopAction(b, 'bia',
    { action: 'attack', targetId: foeId, confirm: true }).ok, true);
  assert.equal(coop.resolveCoopRound(b, new GameRng(42)).ok, true);
  assert.equal(b.foes[0].marca, null, 'consumida pelo primeiro acerto da equipe');
  assert.equal(b.players.ana.mp, b.players.ana.maxMp - 3);
  // passo na dupla altera distância só do patrulheiro
  const b2 = batalha([patr('ana', 0), patr('bia', 1)]);
  const f2 = b2.foes[0].id; b2.players.ana.distances[f2] = 0; b2.players.bia.distances[f2] = 0;
  coop.chooseCoopAction(b2, 'ana', { action: 'skill', skill: 'passo_recuado', targetId: f2, confirm: true });
  coop.chooseCoopAction(b2, 'bia', { action: 'skill', skill: 'marca_caca', targetId: f2, confirm: true });
  coop.resolveCoopRound(b2, new GameRng(42));
  assert.equal(b2.players.ana.distances[f2], 1);
  assert.equal(b2.players.bia.distances[f2], 0, 'distância do aliado intacta');
  assert.ok(b2.foes[0].marca, 'duas marcas no mesmo alvo: uma só, renovada');
});
