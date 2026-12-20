const assert = require('node:assert/strict');
const test = require('node:test');

const base = () => ({ talents: { poder: 1, vital: 1, arcano: 1, guarda: 1 },
  talentPts: 2, arvore: { pontos: 0, nos: {} } });

test('09: oito especializações, máx 2 equipadas, 1 por raiz, pré-requisito', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  assert.equal(a.ESPECS_GLOBAIS.length, 8);
  for (const e of a.ESPECS_GLOBAIS) {
    const s = base();
    assert.equal(a.arvoreEquiparEspec(s, e.id).ok, true, e.id);
    assert.deepEqual(s.arvore.especs, [e.id]);
  }
  const s = base();
  assert.equal(a.arvoreEquiparEspec(s, 'impulso').ok, true);
  assert.equal(a.arvoreEquiparEspec(s, 'ruptura').ok, false, 'duas da mesma raiz');
  assert.equal(a.arvoreEquiparEspec(s, 'folego').ok, true);
  assert.equal(a.arvoreEquiparEspec(s, 'reserva').ok, false, 'terceira seleção');
  const sem = base(); sem.talents.poder = 0;
  assert.equal(a.arvoreEquiparEspec(sem, 'impulso').ok, false, 'pré-requisito perdido');
  assert.equal(a.arvoreEquiparEspec(base(), 'inexistente').ok, false);
  // prévia reversível não muta
  const p = base(); const prev = a.arvorePreviaEspec(p, 'impulso');
  assert.equal(prev.ok, true); assert.deepEqual(p.arvore.especs || [], []);
  assert.match(prev.antes + prev.depois, /Impulso|ataque/i);
});

test('09: reembolso seguro mostra dependentes, cancelar não mexe, sem pontos negativos', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const s = base(); s.talents.poder = 2; s.talentPts = 0;
  a.arvoreEquiparEspec(s, 'impulso');
  const prev = a.arvorePreviaReembolsoGlobal(s, 'poder');
  assert.equal(prev.ok, true);
  assert.deepEqual(prev.dependentes, ['impulso']);
  assert.equal(s.talents.poder, 2, 'cancelar = não aplicar');
  const r = a.arvoreReembolsarGlobal(s, 'poder', { emCombate: false });
  assert.equal(r.ok, true);
  assert.equal(s.talents.poder, 0); assert.equal(s.talentPts, 2);
  assert.deepEqual(s.arvore.especs, [], 'dependente sai junto');
  assert.equal(s.arvore.pontos, 0, 'não mexe em pontos de classe');
  assert.equal(a.arvoreReembolsarGlobal(s, 'poder', {}).ok, false, 'sem investimento');
  const c = base();
  assert.equal(a.arvoreReembolsarGlobal(c, 'vital', { emCombate: true }).ok, false);
  assert.equal(c.talents.vital, 1);
  // validação servidor: estado adulterado é recusado/saneado
  const adulterado = base(); adulterado.talentPts = -3;
  adulterado.arvore.especs = ['impulso', 'ruptura', 'folego'];
  const v = a.arvoreValidarGlobal(adulterado);
  assert.equal(v.ok, false);
  const saneado = a.arvoreSanear(adulterado.arvore, adulterado.talents);
  assert.ok(saneado.especs.length <= 2);
});

test('09: mesma ação com e sem especialização demonstra a diferença (Core)', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const mk = (especs) => ({ turn: 1, phase: 'player', defending: false, chapter: 1,
    player: { id: 'kael', hp: 20, maxHp: 60, mp: 10, maxMp: 20, atk: 10, def: 0,
      potions: 2, essences: 1, elixirs: 0, level: 3, xp: 0, gold: 0, especs },
    foes: [{ id: 'f1', key: 'wolf', name: 'Lobo', hp: 200, maxHp: 200, atk: 12, def: 0,
      xp: 1, gold: 1, intent: { type: 'attack', bruto: 12 } }] });
  const run = (especs, action, skill) => {
    const s = mk(especs);
    const r = applyBattleCommand(s, { actorId: 'kael',
      payload: { action, target: 0, skill } }, new GameRng(42));
    assert.equal(r.ok, true, JSON.stringify(r));
    return s;
  };
  // Impulso: primeiro básico mais forte
  assert.ok(run(['impulso'], 'attack').foes[0].hp < run([], 'attack').foes[0].hp);
  // Fôlego: primeira poção cura mais (hp 20 -> diferença visível)
  assert.ok(run(['folego'], 'potion').player.hp > run([], 'potion').player.hp);
  // Postura/Tenacidade: primeiro impacto menor
  assert.ok(run(['postura'], 'attack').player.hp > run([], 'attack').player.hp);
  const baixo = mk(['tenacidade']); baixo.player.hp = 15; // 25% = vida baixa
  const baixoSem = mk([]); baixoSem.player.hp = 15;
  for (const s of [baixo, baixoSem]) applyBattleCommand(s,
    { actorId: 'kael', payload: { action: 'attack', target: 0 } }, new GameRng(42));
  assert.ok(baixo.player.hp > baixoSem.player.hp);
  // Economia: primeira ativa custa menos, piso de 1 MP
  assert.equal(a.arvoreCustoAtiva(4, ['economia'], {}), 2);
  assert.equal(a.arvoreCustoAtiva(2, ['economia'], {}), 1, 'piso 1 MP');
  assert.equal(a.arvoreCustoAtiva(4, ['economia'], { economia: true }), 4, 'só a primeira');
  assert.ok(run(['economia'], 'skill', 'brutal').player.mp >
            run([], 'skill', 'brutal').player.mp);
  // Reserva: defesa bem-sucedida devolve MP uma vez
  assert.ok(run(['reserva'], 'defend').player.mp > run([], 'defend').player.mp);
  // Ruptura: após quebrar guarda, próximo básico mais forte
  const uso = {};
  assert.equal(a.arvoreBonusBasico(['ruptura'], uso), 0);
  uso.guardaQuebrada = true;
  assert.ok(a.arvoreBonusBasico(['ruptura'], uso) > 0);
  assert.equal(a.arvoreBonusBasico(['ruptura'], uso), 0, 'consome');
  // Retomada: primeiro estado negativo elegível dura menos
  assert.equal(a.arvoreDuracaoEstado(3, ['retomada'], {}), 2);
  assert.equal(a.arvoreDuracaoEstado(1, ['retomada'], {}), 1, 'mínimo 1');
});

test('09: save antigo ida e volta preserva direitos sem cobrar de novo', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { expansaoSanitize } = await import('../../src/shared/expansao/expansao-save.js');
  const antigo = { versao: 1, jogador: { arvore: { pontos: 0, nos: {} } } };
  const s1 = expansaoSanitize(antigo);
  assert.deepEqual(a.arvoreSanear(s1.jogador.arvore, { poder: 2 }).especs, []);
  const comEspec = expansaoSanitize({ versao: 1,
    jogador: { arvore: { pontos: 1, nos: {}, especs: ['impulso'] } } });
  assert.deepEqual(comEspec.jogador.arvore.especs, ['impulso']);
});
