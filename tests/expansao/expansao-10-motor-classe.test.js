const assert = require('node:assert/strict');
const test = require('node:test');

// Catálogo de exemplo só em fixture (10); o do Cavaleiro chega no 11.
const CAT = { cavaleiro: { ramos: [
  { id: 'ramo_a', ativa: 'ativa_a', passivas: ['pass_a1', 'pass_a2'] },
  { id: 'ramo_b', ativa: 'ativa_b', passivas: ['pass_b1', 'pass_b2'] } ] } };

test('10: marcos regionais em qualquer ordem creditam retroativo uma vez', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const s = { arvore: { pontos: 0, nos: {}, especs: [] } };
  // veterano: os dois marcos já feitos, ordem invertida
  let r = a.arvoreCreditarMarcos(s, ['fragmento_da_brasa', 'fragmento_da_mare']);
  assert.equal(r.creditados, 2);
  assert.equal(s.arvore.classe.pontos, 2, 'saldo p/ ao menos duas passivas até o fim do II');
  r = a.arvoreCreditarMarcos(s, ['fragmento_da_mare', 'fragmento_da_brasa']);
  assert.equal(r.creditados, 0, 'ponto repetido não credita de novo');
  assert.equal(s.arvore.classe.pontos, 2);
  const novo = { arvore: {} };
  assert.equal(a.arvoreCreditarMarcos(novo, []).creditados, 0);
  assert.equal(a.arvoreCreditarMarcos(novo, ['fragmento_da_mare']).creditados, 1);
  assert.equal(novo.arvore.classe.pontos, 1);
});

test('10: ramos por marco, passiva custa 1, máx 2 equipadas, reembolso', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const s = { arvore: {} };
  a.arvoreCreditarMarcos(s, ['fragmento_da_mare']);
  assert.equal(a.arvoreEscolherRamo(s, 'cavaleiro', 'ramo_a', CAT).ok, true);
  assert.equal(a.arvoreEscolherRamo(s, 'cavaleiro', 'ramo_b', CAT).ok, false,
    'segundo ramo exige segundo marco');
  assert.equal(a.arvoreComprarPassiva(s, 'cavaleiro', 'pass_a1', CAT).ok, true);
  assert.equal(s.arvore.classe.pontos, 0);
  assert.equal(a.arvoreComprarPassiva(s, 'cavaleiro', 'pass_a2', CAT).ok, false, 'sem ponto');
  a.arvoreCreditarMarcos(s, ['fragmento_da_mare', 'fragmento_da_brasa']);
  assert.equal(a.arvoreEscolherRamo(s, 'cavaleiro', 'ramo_b', CAT).ok, true);
  assert.equal(a.arvoreComprarPassiva(s, 'cavaleiro', 'pass_b1', CAT).ok, true);
  assert.deepEqual(s.arvore.classe.equipadas.sort(), ['pass_a1', 'pass_b1']);
  // reembolso fora de combate devolve pontos e desequipa
  assert.equal(a.arvoreReembolsarClasse(s, { emCombate: true }).ok, false);
  const r = a.arvoreReembolsarClasse(s, { emCombate: false });
  assert.equal(r.ok, true); assert.equal(s.arvore.classe.pontos, 2);
  assert.deepEqual(s.arvore.classe.equipadas, []);
  assert.deepEqual(s.arvore.classe.passivas, []);
});

test('10: classe errada, troca em luta e bloqueio do servidor', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const s = { arvore: {} };
  a.arvoreCreditarMarcos(s, ['fragmento_da_mare', 'fragmento_da_brasa']);
  assert.equal(a.arvoreEscolherRamo(s, 'mago', 'ramo_a', CAT).ok, false, 'classe sem catálogo');
  assert.equal(a.arvoreComprarPassiva(s, 'cavaleiro', 'pass_a1', CAT).ok, false,
    'passiva sem ramo desbloqueado');
  a.arvoreEscolherRamo(s, 'cavaleiro', 'ramo_a', CAT);
  assert.equal(a.arvoreComprarPassiva(s, 'cavaleiro', 'pass_a1', CAT,
    { emCombate: true }).ok, false, 'troca durante a luta bloqueada');
  // servidor revalida: pontos inventados / ramo sem marco recusados
  const adulterado = { arvore: { classe: { pontos: 9, marcos: [], ramos: ['ramo_a'],
    passivas: ['pass_a1'], equipadas: ['pass_a1'] } } };
  const v = a.arvoreValidarClasse(adulterado, 'cavaleiro', [], CAT);
  assert.equal(v.ok, false);
  const ok = { arvore: {} };
  a.arvoreCreditarMarcos(ok, ['fragmento_da_mare']);
  a.arvoreEscolherRamo(ok, 'cavaleiro', 'ramo_a', CAT);
  a.arvoreComprarPassiva(ok, 'cavaleiro', 'pass_a1', CAT);
  assert.equal(a.arvoreValidarClasse(ok, 'cavaleiro', ['fragmento_da_mare'], CAT).ok, true);
  // saneamento corta o que não tem direito (servidor autoritativo)
  const saneado = a.arvoreSanearClasse(adulterado.arvore.classe, 'cavaleiro', [], CAT);
  assert.equal(saneado.pontos, 0); assert.deepEqual(saneado.ramos, []);
  assert.deepEqual(saneado.equipadas, []);
});

test('10: prévia/treino não consomem; veterano e NG+ preservam', async () => {
  const a = await import('../../src/shared/expansao/expansao-arvore.js');
  const { expansaoNgPlusReset, expansaoSanitize } = await import('../../src/shared/expansao/expansao-save.js');
  const s = { arvore: {} };
  a.arvoreCreditarMarcos(s, ['fragmento_da_mare']);
  const antes = JSON.stringify(s);
  const prev = a.arvorePreviaClasse(s, 'cavaleiro', CAT);
  assert.equal(JSON.stringify(s), antes, 'prévia não consome recursos');
  assert.equal(prev.ramos.length, 2);
  assert.equal(prev.ramos[0].desbloqueavel, true);
  // treino isolado com resolvedor real em cópia
  const { applyBattleCommand } = await import('../../src/shared/regras/combat.js');
  const { GameRng } = await import('../../src/shared/regras/rng.js');
  const estado = { turn: 1, phase: 'player', defending: false, chapter: 1,
    player: { id: 'kael', hp: 50, maxHp: 50, mp: 10, maxMp: 10, atk: 10, def: 5,
      potions: 1, level: 4, xp: 0, gold: 0 },
    foes: [{ id: 'f', key: 'wolf', name: 'Lobo', hp: 30, maxHp: 30, atk: 8, def: 0,
      xp: 1, gold: 1, intent: { type: 'attack', bruto: 8 } }] };
  const copia = JSON.stringify(estado);
  const t = a.arvoreTreinoClasse(estado, 'defend', applyBattleCommand, () => new GameRng(7));
  assert.equal(t.ok, true);
  assert.equal(JSON.stringify(estado), copia, 'treino não toca o estado real');
  // NG+: árvore do jogador é permanente, campanha reseta
  const exp = expansaoSanitize({ versao: 1, campanha: { clima: { atual: 'chuva' } },
    jogador: { arvore: { pontos: 0, nos: {}, especs: ['impulso'],
      classe: { pontos: 1, marcos: ['fragmento_da_mare'], ramos: ['ramo_a'],
        passivas: [], equipadas: [] } } } });
  const ng = expansaoNgPlusReset(exp);
  assert.equal(ng.jogador.arvore.classe.pontos, 1);
  assert.deepEqual(ng.jogador.arvore.especs, ['impulso']);
  assert.equal(ng.campanha.clima.atual, null);
});
