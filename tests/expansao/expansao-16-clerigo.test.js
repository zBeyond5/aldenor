const assert = require('node:assert/strict');
const test = require('node:test');
const estado = (extra = {}, foeExtra = {}) => ({ turn: 1, phase: 'player', defending: false,
  chapter: 2, tier2Turn: true,
  player: { id: 'kael', hp: 80, maxHp: 100, mp: 20, maxMp: 20, atk: 20, magicAtk: 24,
    def: 0, potions: 2, essences: 1, level: 6, xp: 0, gold: 0, classId: 'clerigo',
    ceremony: true, weaponType: 'maca', weaponName: 'Maça', allowedWeapons: ['maca'],
    ramosClasse: ['elo_luz', 'selo_aurora'], passivasClasse: [],
    heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} }, ...extra },
  foes: [{ id: 'f1', key: 'harpia_da_costa', name: 'Harpia', hp: 500, maxHp: 500,
    atk: 20, def: 0, xp: 1, gold: 1, distance: 0, behavior: 'corpo_a_corpo',
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 20 }, ...foeExtra }] });
const cmd = (action, skill) => ({ actorId: 'kael', payload: { action, target: 0, skill } });

test('16: tabela, Cura mantida, ramos/passivas e prioridade do Elo', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { SKILLS } = await import('../../src/shared/regras/classes.js');
  const cura = SKILLS.find(s => s.id === 'cura');
  assert.equal(cura.mp, 5); assert.equal(cura.target, 'usuario');
  for (const id of ['elo_luz', 'selo_aurora']) {
    const at = a.ATIVAS_CLASSE[id];
    assert.equal(at.classe, 'clerigo');
    assert.ok(at.mp >= 2 && at.mp <= 5 && [1, 2].includes(at.recarga), id);
    for (const k of ['alvo', 'alcance', 'inicio', 'duracao', 'consumo', 'limite', 'icone', 'aviso'])
      assert.ok(at[k], id + ' ' + k);
  }
  assert.ok(a.ATIVAS_CLASSE.elo_luz.consumo.includes('prioridade'));
  assert.deepEqual(a.ELO_PRIORIDADE.slice(0, 3),
    ['atordoamento', 'congelar_dormir', 'veneno']);
  assert.deepEqual(a.ARVORES_CLASSE.clerigo.ramos.map(r => r.id),
    ['elo_luz', 'selo_aurora', 'lenda']);
  assert.deepEqual(a.ARVORES_CLASSE.clerigo.ramos.flatMap(r => r.passivas),
    ['purificacao', 'amparo', 'alvorada', 'misericordia', 'plateia', 'virtuose']);
  for (const [id, nivel] of [['verso_calmante', 8], ['refrao_protetor', 16],
    ['nota_desafinada', 8], ['vaia_plateia', 12], ['piada_mortal', 24],
    ['hino_batalha', 8], ['balada_heroi', 16], ['encore', 20]]) {
    assert.equal(a.ATIVAS_CLASSE[id].nivel, nivel, id);
    assert.equal(a.ATIVAS_CLASSE[id].classe, 'clerigo', id);
  }
});

test('16: Elo protege e limpa um estado pela prioridade; HP cheio ok', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const dois = estado({ heroStatus: { efeitos: { veneno: 2, lentidao: 2 },
    efeitosOrdem: ['lentidao', 'veneno'], statusUsados: {} } });
  assert.equal(run(dois, 'skill', 'elo_luz').ok, true);
  assert.ok(!dois.player.heroStatus.efeitos.veneno, 'veneno sai primeiro (prioridade)');
  assert.ok(dois.player.heroStatus.efeitos.lentidao, 'só um estado removido');
  // proteção reduz o impacto do turno
  const sem = estado(); run(sem, 'attack');
  const com = estado({ hp: 100 }); assert.equal(run(com, 'skill', 'elo_luz').ok, true,
    'HP cheio não bloqueia o Elo');
  assert.ok(100 - com.player.hp < 80 - sem.player.hp, 'Elo protege');
  assert.equal(run(com, 'skill', 'elo_luz').ok, false, 'recarga');
  assert.equal(run(estado({ classId: 'mago' }), 'skill', 'elo_luz').ok, false);
  assert.equal(run(estado({ ramosClasse: [] }), 'skill', 'selo_aurora').ok, false);
  // Cura mantida: autocura, HP cheio recusada
  const cura = estado({ hp: 50 }); run(cura, 'sig');
  assert.ok(cura.player.hp > 50 - 20, 'cura fecha ferimentos');
  assert.equal(run(estado({ hp: 100 }), 'sig').ok, false);
});

test('16: Selo consumido pelo primeiro golpe aliado, inclusive solo', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const s = estado(); run(s, 'skill', 'selo_aurora');
  assert.ok(s.foes[0].selo, 'selo aplicado');
  assert.ok(s.foes[0].hp < 500, 'dano sagrado');
  run(s, 'attack');
  assert.equal(s.foes[0].selo, null, 'consumido pelo golpe do próprio Clérigo');
  // barreira do selo protege no turno do consumo
  const comSelo = estado(); run(comSelo, 'skill', 'selo_aurora');
  const hp1 = comSelo.player.hp; run(comSelo, 'attack');
  const semSelo = estado(); run(semSelo, 'attack'); const hp2 = semSelo.player.hp;
  run(semSelo, 'attack');
  assert.ok(hp1 - comSelo.player.hp < hp2 - semSelo.player.hp, 'barreira do selo');
});

test('16: passivas individuais (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const envenenado = { heroStatus: { efeitos: { veneno: 2 },
    efeitosOrdem: ['veneno'], statusUsados: {} } };
  // Purificação: proteção ampliada ao remover estado
  const pur = estado({ passivasClasse: ['purificacao'], ...envenenado });
  run(pur, 'skill', 'elo_luz');
  const semPur = estado({ ...envenenado }); run(semPur, 'skill', 'elo_luz');
  assert.ok(pur.player.hp > semPur.player.hp);
  // Amparo: defesa melhor com pouca vida
  const amp = estado({ passivasClasse: ['amparo'], hp: 30 });
  run(amp, 'skill', 'elo_luz');
  const semAmp = estado({ hp: 30 }); run(semAmp, 'skill', 'elo_luz');
  assert.ok(amp.player.hp > semAmp.player.hp);
  // Alvorada: dano melhor contra íntegro, igual contra ferido
  const alv = estado({ passivasClasse: ['alvorada'] }); run(alv, 'skill', 'selo_aurora');
  const semAlv = estado(); run(semAlv, 'skill', 'selo_aurora');
  assert.ok(alv.foes[0].hp < semAlv.foes[0].hp);
  const alvF = estado({ passivasClasse: ['alvorada'] }, { hp: 300 });
  run(alvF, 'skill', 'selo_aurora');
  const semAlvF = estado({}, { hp: 300 }); run(semAlvF, 'skill', 'selo_aurora');
  assert.equal(alvF.foes[0].hp, semAlvF.foes[0].hp);
  // Misericórdia: barreira excedente vira MP uma vez por encontro
  const mis = estado({ passivasClasse: ['misericordia'], mp: 10 },
    { selo: { de: 'kael', turnos: 2 } });
  mis.player.muralha = { reducao: 0.5, fonte: 'muralha' };
  run(mis, 'attack');
  const mpApos1 = mis.player.mp;
  mis.foes[0].selo = { de: 'kael', turnos: 2 };
  mis.player.muralha = { reducao: 0.5, fonte: 'muralha' };
  run(mis, 'attack');
  assert.ok(mpApos1 > 10, 'excedente virou MP');
  assert.equal(mis.player.mp, mpApos1 + 1, 'segunda vez só o +1 do básico, sem ciclo');
});

test('16: dupla — Elo no parceiro, alvo caído, dois Clérigos, resgate', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js');
  const clerigo = (id, slot) => ({ id, slot, name: id, classId: 'clerigo',
    weaponType: 'maca', classChosen: true, level: 6, hp: 100, mp: 20, atk: 20,
    def: 0, baseMaxHp: 100, baseMaxMp: 20,
    ramosClasse: ['elo_luz', 'selo_aurora'], passivasClasse: [],
    talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 } });
  const batalha = () => coop.createCoopBattle({ id: 'b16', chapter: 2,
    players: [clerigo('ana', 0), clerigo('bia', 1)],
    foes: [{ key: 'harpia_da_costa', distance: 0 }], rng: new GameRng(42) });
  const b0 = batalha(); b0.players.ana.ramosClasse = [];
  assert.match(coop.validateCoopChoice(b0, 'ana',
    { action: 'skill', skill: 'elo_luz', allyId: 'bia' }) || '', /ramo|Elo/i);
  // Elo no parceiro limpa um estado e protege; selo consumido pelo aliado
  const b = batalha(); const foeId = b.foes[0].id;
  b.foes[0].hp = b.foes[0].maxHp = 500;
  b.players.bia.heroStatus.efeitos = { veneno: 2, lentidao: 2 };
  b.players.bia.heroStatus.efeitosOrdem = ['lentidao', 'veneno'];
  coop.chooseCoopAction(b, 'ana', { action: 'skill', skill: 'elo_luz', allyId: 'bia', confirm: true });
  coop.chooseCoopAction(b, 'bia', { action: 'skill', skill: 'selo_aurora', targetId: foeId, confirm: true });
  coop.resolveCoopRound(b, new GameRng(42));
  assert.ok(!b.players.bia.heroStatus.efeitos.veneno, 'Elo limpou pela prioridade');
  assert.ok(b.foes[0].selo, 'selo aguardando golpe aliado');
  coop.chooseCoopAction(b, 'ana', { action: 'attack', targetId: foeId, confirm: true });
  coop.chooseCoopAction(b, 'bia', { action: 'defend', confirm: true });
  coop.resolveCoopRound(b, new GameRng(42));
  assert.equal(b.foes[0].selo, null, 'golpe aliado consumiu o selo');
  // alvo caído entre planejamento e resolução: Elo não cobra nem ressuscita;
  // cura simultânea não cura morto; resgate continua sendo o caminho
  const b2 = batalha();
  b2.players.bia.hp = 1;
  coop.chooseCoopAction(b2, 'ana', { action: 'skill', skill: 'elo_luz', allyId: 'bia', confirm: true });
  coop.chooseCoopAction(b2, 'bia', { action: 'defend', confirm: true });
  b2.players.bia.hp = 0; b2.players.bia.down = true; // caiu antes de resolver
  const mpAna = b2.players.ana.mp;
  coop.resolveCoopRound(b2, new GameRng(42));
  assert.equal(b2.players.bia.hp, 0, 'Elo não ressuscita');
  assert.equal(b2.players.ana.mp, mpAna, 'sem gasto em alvo caído');
});

test('bardo: ativas por nível solo (verso/nota/piada/hino/encore)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // nível insuficiente recusa
  assert.equal(run(estado({ level: 6 }), 'skill', 'verso_calmante').ok, false);
  // ramo não escolhido recusa mesmo com nível (playtest Miguel)
  assert.equal(run(estado({ level: 24 }), 'skill', 'hino_batalha').ok, false);
  // Verso cura por turno
  const v = estado({ level: 8, hp: 50 }); assert.equal(run(v, 'skill', 'verso_calmante').ok, true);
  assert.ok(v.player.hp > 50 - 20, 'verso pulsou');
  // Nota enfraquece; Piada exige enfraquecido/marcado
  const n = estado({ level: 24 }); assert.equal(run(n, 'skill', 'piada_mortal').ok, false);
  assert.equal(run(n, 'skill', 'nota_desafinada').ok, true);
  assert.ok(n.foes[0].efeitos.enfraquecer > 0, 'nota enfraqueceu');
  const hpAntes = n.foes[0].hp;
  assert.equal(run(n, 'skill', 'piada_mortal').ok, true);
  assert.ok(hpAntes - n.foes[0].hp >= 30, 'piada mortal doeu');
  // Hino: próximo golpe crítico amplificado
  const h = estado({ level: 8, ramosClasse: ['lenda'] }); run(h, 'skill', 'hino_batalha');
  const sem = estado({ level: 8 }); run(sem, 'attack');
  run(h, 'attack');
  assert.ok(h.foes[0].hp < sem.foes[0].hp, 'hino amplificou');
  // Encore repete cura
  const e = estado({ level: 20, hp: 50, ramosClasse: ['lenda'] }); run(e, 'sig');
  const hpE = e.player.hp; assert.equal(run(e, 'skill', 'encore').ok, true);
  assert.ok(e.player.hp > hpE - 20, 'encore curou de novo');
});
