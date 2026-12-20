const assert = require('node:assert/strict');
const test = require('node:test');

const estado = (extra = {}) => ({ turn: 1, phase: 'player', defending: false,
  chapter: 2, tier2Turn: true,
  player: { id: 'kael', hp: 80, maxHp: 100, mp: 20, maxMp: 20, atk: 20, def: 0,
    potions: 2, essences: 1, elixirs: 0, level: 6, xp: 0, gold: 0,
    classId: 'cavaleiro', ceremony: true, weaponType: 'espada', weaponName: 'Espada',
    allowedWeapons: ['espada'], ramosClasse: ['muralha', 'quebra_guarda'],
    passivasClasse: [], heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} },
    ...extra },
  foes: [{ id: 'f1', key: 'harpia_da_costa', name: 'Harpia', hp: 300, maxHp: 300,
    atk: 20, def: 0, xp: 1, gold: 1, distance: 0, behavior: 'corpo_a_corpo',
    efeitos: {}, efeitosOrdem: [], statusUsados: {},
    intent: { type: 'attack', bruto: 20 } }] });
const cmd = (action, skill) => ({ actorId: 'kael', payload: { action, target: 0, skill } });

test('11: tabela das ativas, custo 2-5 MP, recarga 1-2, Giratório mantido', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { SKILLS } = await import('../../src/shared/regras/classes.js');
  const gir = SKILLS.find(s => s.id === 'golpe_giratorio');
  assert.equal(gir.mp, 4); assert.equal(gir.power, 1.2);
  for (const id of ['muralha', 'quebra_guarda']) {
    const at = a.ATIVAS_CAVALEIRO[id];
    assert.ok(at.mp >= 2 && at.mp <= 5, id + ' custo');
    assert.ok(at.recarga === 1 || at.recarga === 2, id + ' recarga');
    for (const k of ['alvo', 'alcance', 'inicio', 'duracao', 'consumo', 'limite', 'icone', 'aviso'])
      assert.ok(at[k], id + ' ' + k);
  }
  assert.deepEqual(a.ARVORES_CLASSE.cavaleiro.ramos.map(r => r.id),
    ['muralha', 'quebra_guarda']);
});

test('11: Muralha reduz um impacto, recarga e validações (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  const sem = estado(); run(sem, 'attack');
  const com = estado(); const r = run(com, 'skill', 'muralha');
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.ok(com.player.hp > sem.player.hp, 'muralha reduz o impacto do turno');
  assert.equal(com.player.mp, 20 - 3);
  // recarga: reusar no turno seguinte é recusado sem gastar MP
  const mpAntes = com.player.mp;
  const r2 = run(com, 'skill', 'muralha');
  assert.equal(r2.ok, false); assert.match(r2.error, /recarga/i);
  assert.equal(com.player.mp, mpAntes);
  // classe errada / sem ramo / sem cerimônia
  assert.equal(run(estado({ classId: 'mago' }), 'skill', 'muralha').ok, false);
  assert.equal(run(estado({ ramosClasse: [] }), 'skill', 'muralha').ok, false);
  assert.equal(run(estado({ ceremony: false }), 'skill', 'muralha').ok, false);
  // Quebra-Guarda: contato exigido, abre vulnerabilidade consumida 1x
  const longe = estado(); longe.foes[0].distance = 1;
  assert.equal(run(longe, 'skill', 'quebra_guarda').ok, false, 'alcance errado');
  const q = estado(); assert.equal(run(q, 'skill', 'quebra_guarda').ok, true);
  assert.equal(q.foes[0].vulneravel, true);
  const hpAposQuebra = q.foes[0].hp;
  run(q, 'attack');
  const danoComBrecha = hpAposQuebra - q.foes[0].hp;
  const base = estado(); run(base, 'attack');
  assert.ok(danoComBrecha > 300 - base.foes[0].hp, 'oportunidade de dano adicional');
  assert.equal(q.foes[0].vulneravel, false, 'consumida');
  // alvo abatido
  const morto = estado(); morto.foes[0].hp = 0;
  assert.equal(run(morto, 'skill', 'quebra_guarda').ok, false);
});

test('11: quatro passivas individuais (solo)', async () => {
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const run = (s, action, skill) => applyBattleCommand(s, cmd(action, skill), new GameRng(42));
  // Aço Vivo: bloquear devolve MP uma vez
  const aco = estado({ passivasClasse: ['aco_vivo'], mp: 10 });
  run(aco, 'skill', 'muralha');
  assert.equal(aco.player.mp, 10 - 3 + 2, 'MP devolvido ao bloquear');
  // Brecha: próximo básico após Quebra-Guarda mais forte que sem passiva
  const comB = estado({ passivasClasse: ['brecha'] });
  run(comB, 'skill', 'quebra_guarda'); const h1 = comB.foes[0].hp; run(comB, 'attack');
  const semB = estado(); run(semB, 'skill', 'quebra_guarda');
  const h2 = semB.foes[0].hp; run(semB, 'attack');
  assert.ok(h1 - comB.foes[0].hp > h2 - semB.foes[0].hp);
  // Réplica: um contra-ataque reduzido por turno, sem reação de reação
  const rep = estado({ passivasClasse: ['replica'] });
  rep.foes.push({ ...rep.foes[0], id: 'f2', name: 'Harpia 2' });
  const r = run(rep, 'attack');
  const replicas = r.events.filter(e => e.type === 'replica');
  assert.equal(replicas.length, 1, 'máximo uma réplica por turno');
  assert.ok(replicas[0].data.dmg < 20, 'dano reduzido');
  // Pés Firmes: resiste ao primeiro empurrão/controle
  const pes = estado({ passivasClasse: ['pes_firmes'] });
  pes.foes[0].intent = { type: 'status', bruto: 10, status: 'atordoamento' };
  run(pes, 'attack');
  assert.ok(!pes.player.heroStatus.efeitos.atordoamento, 'primeiro controle resistido');
  const semPes = estado();
  semPes.foes[0].intent = { type: 'status', bruto: 10, status: 'atordoamento' };
  run(semPes, 'attack');
  assert.ok(semPes.player.heroStatus.efeitos.atordoamento, 'sem passiva, controla');
});

test('11: dupla — Muralha×Proteger uma redução, dois Cavaleiros, servidor revalida', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js'); // injeta mundo/dados como o servidor
  const jogador = (id, slot, extra = {}) => ({ id, slot, name: id, classId: 'cavaleiro',
    classChosen: true, level: 6, hp: 100, mp: 20, atk: 20, def: 0,
    baseMaxHp: 100, baseMaxMp: 20, weaponType: 'espada',
    ramosClasse: ['muralha', 'quebra_guarda'], passivasClasse: [],
    talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 }, ...extra });
  const batalha = () => coop.createCoopBattle({
    id: 'b11', chapter: 2, players: [jogador('ana', 0), jogador('bia', 1)],
    foes: [{ key: 'harpia_da_costa', distance: 0 }], rng: new GameRng(42) });
  // servidor revalida antes do gasto: sem ramo recusa
  const b0 = batalha(); b0.players.ana.ramosClasse = [];
  assert.match(coop.validateCoopChoice(b0, 'ana',
    { action: 'skill', skill: 'muralha', allyId: 'bia' }) || '', /ramo|Muralha/i);
  assert.equal(coop.validateCoopChoice(batalha(), 'ana',
    { action: 'skill', skill: 'muralha', allyId: 'bia' }), null);
  // dois Cavaleiros: muralha no aliado + proteger = uma única redução
  const b = batalha();
  const foeId = b.foes[0].id;
  b.foes[0].intent = { type: 'attack', bruto: 40, targetId: 'bia', label: 'Vai atacar' };
  assert.equal(coop.chooseCoopAction(b, 'ana',
    { action: 'skill', skill: 'muralha', allyId: 'bia', confirm: true }).ok, true);
  assert.equal(coop.chooseCoopAction(b, 'bia',
    { action: 'attack', targetId: foeId, confirm: true }).ok, true);
  const hpBia = b.players.bia.hp;
  const r = coop.resolveCoopRound(b, new GameRng(42));
  assert.equal(r.ok, true);
  const dano = hpBia - b.players.bia.hp;
  assert.ok(dano > 0 && dano <= 22, 'uma redução de ~50% sobre 40, dano=' + dano);
  assert.equal(b.players.ana.mp, b.players.ana.maxMp - 3, 'custo pago uma vez');
  // recarga no servidor: próximo PLAN recusa muralha da ana
  if (b.phase === 'PLAN')
    assert.match(coop.validateCoopChoice(b, 'ana',
      { action: 'skill', skill: 'muralha', allyId: 'bia' }) || '', /recarga/i);
});
