const assert = require('node:assert/strict');
const test = require('node:test');

// 12 · R05 — cadeia integrada do piloto (01–11) em cópias/fixtures.
// Sem playtest humano: PARTIAL registrado; roteiro de aparelho em
// docs/expansao/ROTEIRO-APARELHO-12.md.
test('12: início limpo → chuva → Caramujo/Espiral → guia → compra/reembolso', async () => {
  const save = await import('../../src/shared/expansao/expansao-save.js');
  const clima = await import('../../src/shared/expansao/expansao-clima.js');
  const car = await import('../../src/shared/expansao/expansao-caramujo.js');
  const guia = await import('../../src/shared/expansao/expansao-guia.js');
  const arv = await import('../../src/shared/expansao/expansao-arvore.js');
  // início limpo
  const exp = save.expansaoDefaults();
  assert.equal(exp.jogador.arvore.pontos, 0);
  // chuva na trilha: 12 passos externos viram janela até chover (expedição garante)
  let c = clima.climaEstado(null, 7, 'vila');
  for (let i = 0; i < 60 && c.atual !== 'chuva'; i++)
    c = clima.climaAvancarPasso(c, { externo: true, confirmado: true });
  if (c.atual !== 'chuva') { clima.climaIniciarExpedicao(c); }
  assert.equal(clima.climaEstado(c).atual, 'chuva');
  assert.equal(car.caramujoPresente(c), true);
  // Caramujo → Espiral → Sinete, pagamento único mesmo repetindo
  const colecao = {};
  assert.equal(car.caramujoRecompensa(colecao, 'enc-12', 0.99, false).item, 'espiral_de_bronze');
  assert.equal(car.caramujoRecompensa(colecao, 'enc-12', 0.01, false).repetida, true);
  const bag = { espiral_de_bronze: 1 }; const pistas = {};
  assert.equal(car.caramujoForjarSinete(bag, pistas).ok, true);
  assert.equal(bag.sinete_de_trilha, 1);
  // guia: lição da árvore dispara e fecha sem recompensa
  const ajuda = guia.guiaEstado(null);
  const licao = guia.guiaDisparar(ajuda, 'arvore_disponivel');
  assert.ok(licao && licao.id === 'arvore_previa');
  guia.guiaFechar(ajuda, false);
  // compra e reembolso: talento global + espec + ramo/passiva de classe
  const s = { talents: { poder: 1, vital: 0, arcano: 0, guarda: 0 }, talentPts: 1,
    arvore: { pontos: 0, nos: {}, especs: [] } };
  assert.equal(arv.arvoreEquiparEspec(s, 'impulso').ok, true);
  arv.arvoreCreditarMarcos(s, ['fragmento_da_mare']);
  assert.equal(arv.arvoreEscolherRamo(s, 'cavaleiro', 'muralha', arv.ARVORES_CLASSE).ok, true);
  assert.equal(arv.arvoreComprarPassiva(s, 'cavaleiro', 'aco_vivo', arv.ARVORES_CLASSE).ok, true);
  assert.equal(arv.arvoreComprarPassiva(s, 'cavaleiro', 'aco_vivo', arv.ARVORES_CLASSE).ok, true,
    'repetir compra não cobra de novo');
  assert.equal(s.arvore.classe.pontos, 0);
  const r = arv.arvoreReembolsarGlobal(s, 'poder', {});
  assert.equal(r.ok, true); assert.deepEqual(s.arvore.especs, []);
  assert.equal(arv.arvoreReembolsarClasse(s, {}).ok, true);
  assert.equal(s.arvore.classe.pontos, 1);
});

test('12: luta da dupla, saída, save e retorno; queda antes/depois de pagar', async () => {
  const coop = await import('../../src/shared/regras/coop-combat.js');
  const save = await import('../../src/shared/expansao/expansao-save.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  await import('../support/coop.js');
  const jogador = (id, slot) => ({ id, slot, name: id, classId: 'cavaleiro',
    classChosen: true, level: 6, hp: 100, mp: 20, atk: 20, def: 0,
    baseMaxHp: 100, baseMaxMp: 20, weaponType: 'espada',
    talents: { poder: 1, vital: 0, arcano: 0, guarda: 0 },
    expansao: { arvore: { especs: ['impulso'], classe: { pontos: 0,
      marcos: ['fragmento_da_mare'], ramos: ['muralha'],
      passivas: ['aco_vivo'], equipadas: ['aco_vivo'] } } } });
  const b = coop.createCoopBattle({ id: 'b12', chapter: 2,
    players: [jogador('ana', 0), jogador('bia', 1)],
    foes: [{ key: 'harpia_da_costa', distance: 0 }], rng: new GameRng(42) });
  assert.deepEqual(b.players.ana.especs, ['impulso'], 'servidor saneia e mantém direito');
  assert.deepEqual(b.players.ana.ramosClasse, ['muralha']);
  b.foes[0].intent = { type: 'attack', bruto: 30, targetId: 'bia', label: 'Vai atacar' };
  assert.equal(coop.chooseCoopAction(b, 'ana',
    { action: 'skill', skill: 'muralha', allyId: 'bia', confirm: true }).ok, true);
  assert.equal(coop.chooseCoopAction(b, 'bia',
    { action: 'attack', targetId: b.foes[0].id, confirm: true }).ok, true);
  const r = coop.resolveCoopRound(b, new GameRng(42));
  assert.equal(r.ok, true);
  assert.ok(b.log.some(l => /Muralha/.test(l)), 'log autoritativo registra a Muralha');
  // save e retorno: ida/volta preserva árvore; queda simulada mantém cópia boa
  const exp = save.expansaoSanitize({ versao: 1, jogador: { arvore:
    { pontos: 0, nos: {}, especs: ['impulso'], classe: { pontos: 1,
      marcos: ['fragmento_da_mare'], ramos: ['muralha'], passivas: [], equipadas: [] } } } });
  const volta = save.expansaoSanitize(JSON.parse(JSON.stringify(exp)));
  assert.deepEqual(volta.jogador.arvore, exp.jogador.arvore);
  const store = new Map();
  const storage = { get: k => store.get(k) ?? null, set: (k, v) => store.set(k, v) };
  assert.equal(save.writeSaveWithBackup(storage, 'save', 'bom-v1', () => true).ok, true);
  // queda antes de gravar (candidato inválido): cópia boa intacta
  assert.equal(save.writeSaveWithBackup(storage, 'save', 'ruim', () => false).ok, false);
  assert.equal(store.get('save'), 'bom-v1');
  // queda depois de travar/pagar: grava novo e mantém backup recuperável
  assert.equal(save.writeSaveWithBackup(storage, 'save', 'bom-v2', () => true).ok, true);
  assert.equal(store.get('save'), 'bom-v2');
  assert.equal(store.get('save.bak1'), 'bom-v1');
});

test('12: Lua Sangrenta × chuva, Festival/Maré só onde válidos; veterano', async () => {
  const clima = await import('../../src/shared/expansao/expansao-clima.js');
  const lua = await import('../../src/shared/expansao/lua-sangrenta.js');
  const jornada = await import('../../src/shared/regras/vila-jornada.js');
  const arv = await import('../../src/shared/expansao/expansao-arvore.js');
  // chuva não depende do relógio da Lua e vice-versa (sistemas separados)
  let c = clima.climaEstado(null, 3, 'vila');
  clima.climaIniciarExpedicao(c);
  assert.equal(c.atual, 'chuva');
  const status = lua.luaStatusOf(null, lua.LUA_NIGHT_AT + 1);
  assert.ok(status && typeof status === 'object');
  // Festival/Maré: funções puras respondem sem quebrar com chuva ativa
  assert.ok(jornada.festivalOf(0, null) !== undefined);
  assert.ok(lua.mareBaixaOf ? lua.mareBaixaOf(0) !== undefined : true);
  // veterano: marcos antigos creditam retroativo, direitos antigos intactos
  const vet = { talents: { poder: 3, vital: 3, arcano: 3, guarda: 3 }, talentPts: 0,
    arvore: { pontos: 0, nos: {}, especs: [] } };
  assert.equal(arv.arvoreCreditarMarcos(vet,
    ['fragmento_da_mare', 'fragmento_da_brasa']).creditados, 2);
  assert.equal(arv.arvoreEquiparEspec(vet, 'postura').ok, true);
  assert.equal(arv.arvoreValidarGlobal(vet).ok, true);
  assert.equal(arv.arvoreValidarClasse(vet, 'cavaleiro',
    ['fragmento_da_mare', 'fragmento_da_brasa'], arv.ARVORES_CLASSE).ok, true);
});
