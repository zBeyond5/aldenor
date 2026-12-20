const assert = require('node:assert/strict');
const test = require('node:test');

test('06: cada categoria tem gatilho+domínio; futuras marcadas p/ rodada dona', async () => {
  const g = await import('../../src/shared/expansao/expansao-guia.js');
  const cats = {};
  for (const l of g.GUIA_LICOES) (cats[l.categoria] ||= []).push(l);
  for (const c of ['abertura', 'exploracao', 'missoes', 'turnos', 'recursos',
    'mochila', 'progressao', 'mundo', 'dupla', 'continuidade'])
    assert.ok(cats[c] && cats[c].length >= 1, c);
  for (const l of g.GUIA_LICOES) {
    assert.ok(l.gatilho && l.dominio && l.texto && l.toque && l.teclado, l.id);
    // domínio testado: observar marca praticada (ou já dispensada fica)
    const a = { vistas: {} };
    g.guiaObservar(a, l.dominio);
    assert.equal(a.licoes[l.id], 'praticada', l.id);
    if (l.futura) { // marcada p/ rodada dona, não dispara agora
      assert.ok(l.futura.length > 2, l.id);
      assert.equal(g.guiaDisparar({ vistas: {} }, l.gatilho)?.id === l.id, false, l.id);
    }
  }
  // estados inventariados têm lição própria
  for (const s of ['veneno', 'queimadura', 'enfraquecer', 'lentidao', 'atordoamento',
    'sangramento', 'congelar_dormir', 'quebrar'])
    assert.ok(g.GUIA_LICOES.some((l) => l.id === 'estado_' + s), s);
});

test('06: golpe anunciado só se existir; dano evitado calculado; vitória encerra', async () => {
  const g = await import('../../src/shared/expansao/expansao-guia.js');
  const pesado = g.guiaTextoCombate({ type: 'heavy', bruto: 20 });
  assert.match(pesado, /Ele vai saltar\. Defenda agora para reduzir o dano/);
  assert.match(pesado, /10/, 'dano evitado calculado (metade de 20)');
  const leve = g.guiaTextoCombate({ type: 'attack', bruto: 6 });
  assert.doesNotMatch(leve, /saltar/);
  assert.match(g.guiaTextoCombate(null), /intenção/i);
  // vitória antecipada encerra a lição sem defender
  const a = { vistas: {} };
  assert.equal(g.guiaDisparar(a, 'primeira_batalha').id, 'combate_intencao');
  g.guiaObservar(a, 'vitoria_batalha');
  assert.equal(g.guiaAtiva(a), null);
  assert.equal(a.licoes.combate_intencao, 'praticada');
  // fuga também encerra; MP zero e mochila cheia têm lição e não bloqueiam
  const b = { vistas: {} };
  g.guiaDisparar(b, 'primeira_batalha');
  g.guiaObservar(b, 'fugir_batalha');
  assert.equal(g.guiaAtiva(b), null);
  assert.ok(g.guiaDisparar({ vistas: {} }, 'mp_zero'));
  assert.ok(g.guiaDisparar({ vistas: {} }, 'mochila_cheia'));
  // parceiro que ignora: pular tudo de um não toca o outro
  const p1 = { vistas: {} }, p2 = { vistas: {} };
  g.guiaPularTudo(p1);
  assert.ok(g.guiaDisparar(p2, 'primeira_batalha'));
});

test('06: treino local usa o mesmo resolvedor sem tocar progresso/relógio', async () => {
  const g = await import('../../src/shared/expansao/expansao-guia.js');
  const combat = await import('../../src/shared/regras/combat.js');
  const rng = await import('../../src/shared/regras/rng.js');
  const estado = {
    player: { id: 'kael', hp: 32, maxHp: 32, mp: 0, maxMp: 10, atk: 7, def: 2,
      potions: 1, level: 1, xp: 0, gold: 20, inventory: [], bag: {} },
    foes: [{ id: 'f1', hp: 20, maxHp: 20, atk: 10, def: 0, xp: 5, gold: 5,
      key: 'slime', name: 'Slime', intent: { type: 'heavy', bruto: 20 } }],
    turn: 1, phase: 'player', chapter: 1,
  };
  const antes = JSON.stringify(estado);
  const r = g.guiaTreinoDupla(estado, 'defend',
    (s, cmd, r2) => combat.applyBattleCommand(s, cmd, r2),
    () => new rng.GameRng(42));
  assert.equal(JSON.stringify(estado), antes, 'progresso intocado');
  assert.ok(r && typeof r.danoRecebido === 'number', 'simulação resolveu');
  assert.ok(r.danoRecebido <= 10, 'defender reduziu o golpe de 20: ' + r.danoRecebido);
  // prévia de árvore/progressão sem custo nem alteração de save
  const save = { pontos: 1, nos: {} };
  const previa = g.guiaPreviaProgressao(save, 'no_teste', 1);
  assert.equal(previa.pontos, 0);
  assert.equal(previa.nos.no_teste, true);
  assert.deepEqual(save, { pontos: 1, nos: {} }, 'save intocado');
});
