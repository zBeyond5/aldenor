const assert = require('node:assert/strict');
const test = require('node:test');
const estado = (extra = {}, foeExtra = {}) => ({ turn: 1, phase: 'player', defending: false,
  chapter: 2, tier2Turn: true,
  player: { id: 'kael', hp: 80, maxHp: 100, mp: 20, maxMp: 20, atk: 20, magicAtk: 28,
    def: 0, potions: 2, essences: 1, level: 6, xp: 0, gold: 0, classId: 'mago',
    ceremony: true, weaponType: 'cajado', weaponName: 'Cajado', allowedWeapons: ['cajado'],
    ramosClasse: ['laco_gelo', 'descarga_arcana'], passivasClasse: [],
    heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} }, ...extra },
  foes: [{ id: 'f1', key: 'harpia_da_costa', name: 'Harpia', hp: 500, maxHp: 500,
    atk: 20, def: 0, xp: 1, gold: 1, distance: 1, behavior: 'corpo_a_corpo',
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 20 }, ...foeExtra }] });
const cmd = (action, skill) => ({ actorId: 'kael', payload: { action, target: 0, skill } });
const queimando = (turnos, autor = 'kael') => ({ efeitos: { queimadura: turnos },
  efeitosOrdem: ['queimadura'], queimaduraAutor: autor });

test('15: tabela, Bola de Fogo mantida, ramos/passivas', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { SKILLS } = await import('../../src/shared/regras/classes.js');
  const bola = SKILLS.find(s => s.id === 'bola_de_fogo');
  assert.equal(bola.mp, 4); assert.deepEqual(bola.range, [0, 2]);
  for (const id of ['laco_gelo', 'descarga_arcana']) {
    const at = a.ATIVAS_CLASSE[id];
    assert.equal(at.classe, 'mago');
    assert.ok(at.mp >= 2 && at.mp <= 5 && [1, 2].includes(at.recarga), id);
    for (const k of ['alvo', 'alcance', 'inicio', 'duracao', 'consumo', 'limite', 'icone', 'aviso'])
      assert.ok(at[k], id + ' ' + k);
  }
  assert.deepEqual(a.ARVORES_CLASSE.mago.ramos.map(r => r.id),
    ['laco_gelo', 'descarga_arcana']);
  assert.deepEqual(a.ARVORES_CLASSE.mago.ramos.flatMap(r => r.passivas),
    ['cristal', 'concentracao', 'catalisador', 'ressonancia']);
});

test('15: Bola de Fogo aplica queimadura com autor; Laço reduz avanço', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const bola = estado(); assert.equal(run(bola, 'skill', 'mag').ok, true);
  assert.ok(bola.foes[0].efeitos.queimadura >= 1, 'queimadura do Cap II preservada');
  assert.equal(bola.foes[0].queimaduraAutor, 'kael', 'autor persistido');
  // Laço: lentidão de 1 turno impede o avanço anunciado
  const laco = estado({}, { distance: 2, intent: { type: 'avancar', bruto: null } });
  assert.equal(run(laco, 'skill', 'laco_gelo').ok, true);
  assert.equal(laco.foes[0].distance, 2, 'avanço reduzido/impedido por um turno');
  assert.ok(laco.foes[0].hp < 500, 'dano moderado');
  // imune ao controle: sem lentidão, dano maior
  const imune = estado({}, { distance: 2, imuneControle: true,
    intent: { type: 'avancar', bruto: null } });
  run(imune, 'skill', 'laco_gelo');
  assert.ok(!imune.foes[0].efeitos.lentidao);
  assert.ok(imune.foes[0].hp < laco.foes[0].hp, 'dano moderado maior contra imune');
  assert.equal(run(estado({ classId: 'ladino' }), 'skill', 'laco_gelo').ok, false);
  assert.equal(run(estado({ ramosClasse: [] }), 'skill', 'descarga_arcana').ok, false);
});

test('15: Descarga antecipa parte da própria queimadura sem pagar duas vezes', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // própria, 2 turnos × 4 = 8 devido: antecipa 4, residual 1 pulso de 4
  const com = estado({}, queimando(2));
  run(com, 'skill', 'descarga_arcana');
  const danoDescarga = 500 - com.foes[0].hp;
  const semQueima = estado(); run(semQueima, 'skill', 'descarga_arcana');
  const danoBase = 500 - semQueima.foes[0].hp;
  // antecipado 4 + pulso residual 4 na mesma fase inimiga = total devido 8
  assert.equal(danoDescarga - danoBase, 8, 'antecipado+residual = total devido');
  assert.ok(!com.foes[0].efeitos.queimadura, 'residual tickou e acabou');
  run(com, 'defend');
  assert.equal(500 - com.foes[0].hp, danoBase + 8, 'sem pagar duas vezes depois');
  // último pulso: 1×4, antecipa 2, residual 2
  const ultimo = estado({}, queimando(1));
  run(ultimo, 'skill', 'descarga_arcana');
  assert.equal(500 - ultimo.foes[0].hp, danoBase + 4, 'antecipa 2 + residual 2');
  run(ultimo, 'defend');
  assert.equal(500 - ultimo.foes[0].hp, danoBase + 4, 'sem pagar duas vezes no último pulso');
  // queimadura do parceiro: não consome
  const parceiro = estado({}, queimando(2, 'bia'));
  run(parceiro, 'skill', 'descarga_arcana');
  assert.equal(500 - parceiro.foes[0].hp, danoBase + 4, 'só o tick normal do turno');
  assert.equal(parceiro.foes[0].efeitos.queimadura, 1);
  assert.equal(parceiro.foes[0].queimaduraAutor, 'bia');
  // ausente: só dano base
  assert.ok(!semQueima.foes[0].efeitos.queimadura);
});

test('15: passivas individuais (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // Cristal: barreira curta após o Laço
  const cri = estado({ passivasClasse: ['cristal'] }, { distance: 0 });
  run(cri, 'skill', 'laco_gelo');
  const semCri = estado({}, { distance: 0 }); run(semCri, 'skill', 'laco_gelo');
  assert.ok(cri.player.hp > semCri.player.hp, 'barreira reduz o impacto');
  // Concentração: próximo básico de cajado custa 1 MP em vez de 2
  const con = estado({ passivasClasse: ['concentracao'] });
  run(con, 'skill', 'laco_gelo'); const mp0 = con.player.mp;
  assert.equal(run(con, 'attack').ok, true);
  assert.equal(con.player.mp, mp0 - 1 + 1, 'custo 1, devolve 1 do básico');
  // Catalisador: recupera MP ao consumir a própria queimadura
  const cat = estado({ passivasClasse: ['catalisador'] }, queimando(2));
  run(cat, 'skill', 'descarga_arcana');
  const semCat = estado({}, queimando(2)); run(semCat, 'skill', 'descarga_arcana');
  assert.equal(cat.player.mp, semCat.player.mp + 2);
  // Ressonância: amplia contra alvo sem queimadura, não com queimadura
  const res = estado({ passivasClasse: ['ressonancia'] });
  run(res, 'skill', 'descarga_arcana');
  const semRes = estado(); run(semRes, 'skill', 'descarga_arcana');
  assert.ok(res.foes[0].hp < semRes.foes[0].hp, 'amplia sem queimadura');
  const resQ = estado({ passivasClasse: ['ressonancia'] }, queimando(2));
  run(resQ, 'skill', 'descarga_arcana');
  const semResQ = estado({}, queimando(2)); run(semResQ, 'skill', 'descarga_arcana');
  assert.equal(resQ.foes[0].hp, semResQ.foes[0].hp, 'sem ampliação com queimadura própria');
});

test('15: dupla — autor distingue Magos, servidor revalida', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js');
  const mago = (id, slot) => ({ id, slot, name: id, classId: 'mago',
    weaponType: 'cajado', classChosen: true, level: 6, hp: 100, mp: 20, atk: 20,
    def: 0, baseMaxHp: 100, baseMaxMp: 20,
    ramosClasse: ['laco_gelo', 'descarga_arcana'], passivasClasse: [],
    talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 } });
  const batalha = () => coop.createCoopBattle({ id: 'b15', chapter: 2,
    players: [mago('ana', 0), mago('bia', 1)],
    foes: [{ key: 'harpia_da_costa', distance: 1 }], rng: new GameRng(42) });
  const b0 = batalha(); b0.players.ana.ramosClasse = [];
  assert.match(coop.validateCoopChoice(b0, 'ana',
    { action: 'skill', skill: 'descarga_arcana', targetId: b0.foes[0].id }) || '',
    /ramo|Descarga/i);
  const b = batalha(); const foeId = b.foes[0].id;
  b.foes[0].hp = b.foes[0].maxHp = 500;
  b.foes[0].efeitos = { queimadura: 2 }; b.foes[0].efeitosOrdem = ['queimadura'];
  b.foes[0].queimaduraAutor = 'ana';
  // bia tenta descarregar a queimadura da ana: não consome; ana consome a própria
  coop.chooseCoopAction(b, 'bia', { action: 'skill', skill: 'descarga_arcana', targetId: foeId, confirm: true });
  coop.chooseCoopAction(b, 'ana', { action: 'defend', confirm: true });
  coop.resolveCoopRound(b, new GameRng(42));
  assert.equal(b.foes[0].queimaduraAutor, 'ana');
  assert.equal(b.foes[0].efeitos.queimadura, 1, 'só tick normal');
  coop.chooseCoopAction(b, 'ana', { action: 'skill', skill: 'descarga_arcana', targetId: foeId, confirm: true });
  coop.chooseCoopAction(b, 'bia', { action: 'defend', confirm: true });
  const hpAntes = b.foes[0].hp;
  coop.resolveCoopRound(b, new GameRng(42));
  assert.ok(hpAntes - b.foes[0].hp > 10, 'ana antecipa a própria queimadura');
  assert.ok(!b.foes[0].efeitos.queimadura || b.foes[0].efeitos.queimadura <= 1);
});
