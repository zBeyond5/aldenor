const assert = require('node:assert/strict');
const test = require('node:test');

test('08: ciclo recolhe→vulnerável→avança, aviso até a decisão, resposta básica', async () => {
  const c = await import('../../src/shared/expansao/expansao-caramujo.js');
  assert.equal(c.CARAMUJO.id, 'caramujo_de_bronze');
  assert.match(c.CARAMUJO.habitat, /lago|chuva|trilha/i);
  assert.match(c.CARAMUJO.pista, /recolh|concha|saída/i);
  const seq = [0, 1, 2, 3].map((t) => c.caramujoIntent(t).estado);
  assert.deepEqual(seq, ['recolhido', 'vulneravel', 'avanco', 'recolhido']);
  assert.match(c.caramujoIntent(0).aviso, /proteg|concha/i);
  assert.match(c.caramujoIntent(1).aviso, /vulnerável|golpe forte/i);
  assert.equal(c.caramujoIntent(2).tipo, 'heavy');
  // dano: recolhido protege, saída vulnerável, avanço normal
  assert.ok(c.caramujoDanoRecebido(20, 'recolhido') <= 5);
  assert.equal(c.caramujoDanoRecebido(20, 'vulneravel'), 30);
  assert.equal(c.caramujoDanoRecebido(20, 'avanco'), 20);
  assert.ok(c.caramujoDanoRecebido(1, 'recolhido') >= 1, 'básico sempre responde');
});

test('08: recompensa por jogador idempotente, troféu, 20% + garantia na 5ª', async () => {
  const c = await import('../../src/shared/expansao/expansao-caramujo.js');
  const colecao = {};
  // primeiro triunfo garante troféu (Espiral)
  let r = c.caramujoRecompensa(colecao, 'enc-1', 0.99, false);
  assert.equal(r.item, 'espiral_de_bronze');
  assert.equal(r.trofeu, true);
  // repetir requisição/recriar sessão/desconectar no pagamento: não duplica
  const copia = JSON.parse(JSON.stringify(colecao));
  r = c.caramujoRecompensa(copia, 'enc-1', 0.01, false);
  assert.equal(r.repetida, true);
  assert.equal(copia.caramujo.vitorias, 1);
  // quatro falhas (rng alto) e quinto acerto garantido; contador zera ao pagar
  for (let i = 2; i <= 5; i++) {
    r = c.caramujoRecompensa(copia, 'enc-' + i, 0.99, false);
    assert.equal(r.item, null, 'falha ' + i);
  }
  assert.equal(copia.caramujo.semMaterial, 4);
  r = c.caramujoRecompensa(copia, 'enc-6', 0.99, false);
  assert.equal(r.item, 'espiral_de_bronze', 'quinta sem material paga');
  assert.equal(copia.caramujo.semMaterial, 0);
  // 20%: rng baixo paga e zera
  r = c.caramujoRecompensa(copia, 'enc-7', 0.19, false);
  assert.equal(r.item, 'espiral_de_bronze');
  r = c.caramujoRecompensa(copia, 'enc-8', 0.20, false);
  assert.equal(r.item, null, '20% é rng < 0,20');
  // mochila cheia: entrega pendente recuperável, sem duplicar ao resgatar
  const cheia = {};
  r = c.caramujoRecompensa(cheia, 'enc-cheia', 0.5, true);
  assert.equal(r.pendente, 'espiral_de_bronze');
  assert.equal(c.caramujoResgatarPendente(cheia), 'espiral_de_bronze');
  assert.equal(c.caramujoResgatarPendente(cheia), null);
  // parceiro veterano x novato: coleções individuais independentes
  const vet = JSON.parse(JSON.stringify(copia)), nov = {};
  assert.equal(c.caramujoRecompensa(nov, 'enc-1', 0.99, false).trofeu, true);
  assert.ok(vet.caramujo.vitorias > 1);
});

test('08: Espiral→sinete (Borin), atalho opcional (Sibila), seco preserva rota', async () => {
  const c = await import('../../src/shared/expansao/expansao-caramujo.js');
  const bag = { espiral_de_bronze: 1 };
  const pistas = {};
  assert.equal(c.caramujoAtalhoDisponivel(bag, pistas), false);
  const sinete = c.caramujoForjarSinete(bag, pistas);
  assert.equal(sinete.ok, true);
  assert.equal(bag.espiral_de_bronze, undefined);
  assert.equal(bag.sinete_de_trilha, 1);
  assert.equal(c.caramujoAtalhoDisponivel(bag, pistas), true);
  assert.equal(c.caramujoForjarSinete(bag, pistas).ok, false, 'sem Espiral não forja');
  // condição correta/incorreta do encontro
  assert.equal(c.caramujoPresente({ atual: 'chuva' }), true);
  assert.equal(c.caramujoPresente({ atual: 'ceu_aberto' }), false);
  assert.ok(c.CARAMUJO_POS.x > 0 && c.CARAMUJO_POS.y > 0);
});
