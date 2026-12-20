const assert = require('node:assert/strict');
const test = require('node:test');
const estado = (extra = {}, foeExtra = {}) => ({ turn: 1, phase: 'player', defending: false,
  chapter: 2, tier2Turn: true,
  player: { id: 'kael', hp: 80, maxHp: 100, mp: 20, maxMp: 20, atk: 20, def: 0,
    potions: 2, essences: 1, level: 6, xp: 0, gold: 0, classId: 'ladino',
    ceremony: true, weaponType: 'adaga', weaponName: 'Adaga', allowedWeapons: ['adaga'],
    ramosClasse: ['cortina_fumaca', 'lamina_retorno'], passivasClasse: [],
    heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} }, ...extra },
  foes: [{ id: 'f1', key: 'harpia_da_costa', name: 'Harpia', hp: 300, maxHp: 300,
    atk: 20, def: 0, xp: 1, gold: 1, distance: 0, behavior: 'corpo_a_corpo',
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 20 }, ...foeExtra }] });
const cmd = (action, skill) => ({ actorId: 'kael', payload: { action, target: 0, skill } });
const envenenado = (turnos = 3) => ({ efeitos: { veneno: turnos },
  efeitosOrdem: ['veneno'], venenoAutor: 'kael' });

test('14: tabela, Golpe Furtivo mantido, ramos/passivas', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { SKILLS } = await import('../../src/shared/regras/classes.js');
  const furtivo = SKILLS.find(s => s.id === 'golpe_furtivo');
  assert.equal(furtivo.mp, 4); assert.equal(furtivo.power, 1.6);
  assert.deepEqual(furtivo.range, [0, 0]);
  for (const id of ['cortina_fumaca', 'lamina_retorno']) {
    const at = a.ATIVAS_CLASSE[id];
    assert.equal(at.classe, 'ladino');
    assert.ok(at.mp >= 2 && at.mp <= 5 && [1, 2].includes(at.recarga), id);
    for (const k of ['alvo', 'alcance', 'inicio', 'duracao', 'consumo', 'limite', 'icone', 'aviso'])
      assert.ok(at[k], id + ' ' + k);
  }
  assert.deepEqual(a.ARVORES_CLASSE.ladino.ramos.map(r => r.id),
    ['cortina_fumaca', 'lamina_retorno']);
  assert.deepEqual(a.ARVORES_CLASSE.ladino.ramos.flatMap(r => r.passivas),
    ['desvio', 'emboscada', 'toxina_lenta', 'precisao']);
});

test('14: Cortina reduz próximo impacto e prepara abordagem; intenção preservada', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const sem = estado(); run(sem, 'attack');
  const com = estado(); const r = run(com, 'skill', 'cortina_fumaca');
  assert.equal(r.ok, true);
  assert.ok(com.player.hp > sem.player.hp, 'fumaça reduz o impacto');
  assert.equal(com.foes[0].intent.type, 'attack', 'intenção não some na fumaça');
  assert.equal(run(com, 'skill', 'cortina_fumaca').ok, false, 'recarga');
  // abordagem: próximo golpe fortalecido e consumido
  const hp0 = com.foes[0].hp; run(com, 'attack');
  const base = estado(); run(base, 'attack');
  assert.ok(hp0 - com.foes[0].hp > 300 - base.foes[0].hp, 'abordagem fortalece');
  assert.equal(com.player.abordagem, false, 'consumida');
  assert.equal(run(estado({ classId: 'mago' }), 'skill', 'cortina_fumaca').ok, false);
  assert.equal(run(estado({ ramosClasse: [] }), 'skill', 'lamina_retorno').ok, false);
});

test('14: Lâmina consulta veneno sem pulso extra; imune e alcance', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // com veneno: bônus; log de veneno igual ao sem Lâmina (um tick por turno)
  const comV = estado({}, envenenado());
  const r1 = run(comV, 'skill', 'lamina_retorno');
  const ticks1 = r1.events.filter(e => e.type === 'status.tick' && e.data.status === 'veneno');
  assert.equal(ticks1.length, 1, 'sem pulso extra de veneno');
  assert.equal(comV.foes[0].efeitos.veneno, 2, 'veneno só tickou o turno');
  const semV = estado(); run(semV, 'skill', 'lamina_retorno');
  assert.ok(comV.foes[0].hp < semV.foes[0].hp - 3, 'bônus contra envenenado além do tick');
  // imune/sem veneno: sem bônus e sem aplicar veneno
  const imune = estado({}, { imuneVeneno: true }); run(imune, 'skill', 'lamina_retorno');
  assert.ok(!imune.foes[0].efeitos.veneno);
  assert.equal(imune.foes[0].hp, semV.foes[0].hp);
  // alcance curto: distância 2 recusada sem gastar MP
  const longe = estado({}, { distance: 2 });
  assert.equal(run(longe, 'skill', 'lamina_retorno').ok, false);
  assert.equal(longe.player.mp, 20);
  // veneno expirando no turno: bônus vale na consulta antes do tick
  const exp = estado({}, envenenado(1)); run(exp, 'skill', 'lamina_retorno');
  assert.ok(!exp.foes[0].efeitos.veneno, 'expirou no tick');
  assert.ok(exp.foes[0].hp < semV.foes[0].hp - 3, 'bônus consultado antes de expirar');
});

test('14: passivas individuais (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // Desvio: segundo impacto fraco após a fumaça consumida
  const des = estado({ passivasClasse: ['desvio'] });
  run(des, 'skill', 'cortina_fumaca'); const hp1 = des.player.hp;
  run(des, 'attack'); const dano2 = hp1 - des.player.hp;
  const semDes = estado(); run(semDes, 'skill', 'cortina_fumaca');
  const hp2 = semDes.player.hp; run(semDes, 'attack');
  assert.ok(dano2 < hp2 - semDes.player.hp, 'desvio reduz impacto adicional');
  // Emboscada: primeiro golpe ao sair da fumaça mais forte que abordagem comum
  const emb = estado({ passivasClasse: ['emboscada'] });
  run(emb, 'skill', 'cortina_fumaca'); const h1 = emb.foes[0].hp; run(emb, 'attack');
  const comum = estado(); run(comum, 'skill', 'cortina_fumaca');
  const h2 = comum.foes[0].hp; run(comum, 'attack');
  assert.ok(h1 - emb.foes[0].hp > h2 - comum.foes[0].hp);
  // Toxina Lenta: prolonga o próprio veneno uma vez por aplicação
  const tox = estado({ passivasClasse: ['toxina_lenta'] }, envenenado(3));
  run(tox, 'skill', 'lamina_retorno');
  assert.equal(tox.foes[0].efeitos.veneno, 3, '3 +1 prolongado -1 tick');
  run(tox, 'attack'); run(tox, 'skill', 'lamina_retorno');
  assert.equal(tox.foes[0].efeitos.veneno, 1, 'não prolonga de novo na mesma aplicação');
  // veneno do parceiro não prolonga
  const alheio = estado({ passivasClasse: ['toxina_lenta'] },
    { ...envenenado(3), venenoAutor: 'bia' });
  run(alheio, 'skill', 'lamina_retorno');
  assert.equal(alheio.foes[0].efeitos.veneno, 2);
  // Precisão: golpe melhor contra ferido
  const ferido = estado({ passivasClasse: ['precisao'] }, { hp: 100 });
  run(ferido, 'skill', 'lamina_retorno');
  const feridoSem = estado({}, { hp: 100 }); run(feridoSem, 'skill', 'lamina_retorno');
  assert.ok(ferido.foes[0].hp < feridoSem.foes[0].hp);
  const inteiro = estado({ passivasClasse: ['precisao'] }); run(inteiro, 'skill', 'lamina_retorno');
  const inteiroSem = estado(); run(inteiroSem, 'skill', 'lamina_retorno');
  assert.equal(inteiro.foes[0].hp, inteiroSem.foes[0].hp, 'sem bônus contra íntegro');
});

test('14: dupla — dois Ladinos, fumaça e servidor revalida', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js');
  const ladino = (id, slot) => ({ id, slot, name: id, classId: 'ladino',
    weaponType: 'adaga', classChosen: true, level: 6, hp: 100, mp: 20, atk: 20,
    def: 0, baseMaxHp: 100, baseMaxMp: 20,
    ramosClasse: ['cortina_fumaca', 'lamina_retorno'], passivasClasse: [],
    talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 } });
  const batalha = () => coop.createCoopBattle({ id: 'b14', chapter: 2,
    players: [ladino('ana', 0), ladino('bia', 1)],
    foes: [{ key: 'harpia_da_costa', distance: 0 }], rng: new GameRng(42) });
  const b0 = batalha(); b0.players.ana.ramosClasse = [];
  assert.match(coop.validateCoopChoice(b0, 'ana',
    { action: 'skill', skill: 'lamina_retorno', targetId: b0.foes[0].id }) || '',
    /ramo|Lâmina/i);
  const b = batalha(); const foeId = b.foes[0].id;
  b.foes[0].hp = b.foes[0].maxHp = 500;
  b.foes[0].efeitos = { veneno: 3 }; b.foes[0].efeitosOrdem = ['veneno'];
  b.foes[0].venenoAutor = 'ana';
  b.foes[0].intent = { type: 'attack', bruto: 40, targetId: 'ana', label: 'Vai atacar' };
  coop.chooseCoopAction(b, 'ana', { action: 'skill', skill: 'cortina_fumaca', confirm: true });
  coop.chooseCoopAction(b, 'bia', { action: 'skill', skill: 'lamina_retorno', targetId: foeId, confirm: true });
  const hpAna = b.players.ana.hp;
  assert.equal(coop.resolveCoopRound(b, new GameRng(42)).ok, true);
  assert.ok(hpAna - b.players.ana.hp < 40, 'fumaça reduz impacto na dupla');
  assert.equal(b.foes[0].efeitos.veneno, 2, 'um tick só, sem pulso extra');
  assert.equal(b.players.bia.mp, b.players.bia.maxMp - 3);
});
