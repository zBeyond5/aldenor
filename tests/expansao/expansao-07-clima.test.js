const assert = require('node:assert/strict');
const test = require('node:test');

test('07: janela de 12 passos externos, primeira chuva previsível, determinístico', async () => {
  const c = await import('../../src/shared/expansao/expansao-clima.js');
  assert.equal(c.CLIMA_JANELA_PASSOS, 12);
  assert.equal(c.climaCondicao(7, 'vila', 0), 'ceu_aberto');
  assert.equal(c.climaCondicao(7, 'vila', 1), 'chuva', 'primeira chuva previsível');
  // mesma semente/região/janela reproduz (recarga/reconexão)
  for (let j = 0; j < 20; j++)
    assert.equal(c.climaCondicao(7, 'vila', j), c.climaCondicao(7, 'vila', j));
  // sequência separada do RNG de combate: só função da semente/região/janela
  const seq = Array.from({ length: 12 }, (_, j) => c.climaCondicao(3, 'costa', j));
  assert.ok(seq.includes('chuva') && seq.includes('ceu_aberto'));

  const clima = c.climaEstado(null, 7, 'vila');
  assert.equal(clima.atual, 'ceu_aberto');
  // colisão/menu/render/recarga não contam: só passo externo confirmado
  for (let i = 0; i < 20; i++) c.climaAvancarPasso(clima, { externo: false });
  assert.equal(clima.janela, 0);
  for (let i = 0; i < 11; i++) c.climaAvancarPasso(clima, { externo: true });
  assert.equal(clima.atual, 'ceu_aberto');
  const prev = c.climaPrevisao(clima);
  assert.equal(prev.agora, 'ceu_aberto');
  assert.equal(prev.proxima, 'chuva');
  assert.equal(prev.faltamPassos, 1);
  assert.match(prev.comoAvancar, /passo/);
  c.climaAvancarPasso(clima, { externo: true });
  assert.equal(clima.atual, 'chuva');
  assert.equal(clima.janela, 1);
  // serializar/recarregar reproduz previsão
  const copia = c.climaEstado(JSON.parse(JSON.stringify(clima)), 7, 'vila');
  assert.deepEqual(c.climaPrevisao(copia), c.climaPrevisao(clima));
});

test('07: congela no encontro, interior não cria clima, Sibila após 2 janelas', async () => {
  const c = await import('../../src/shared/expansao/expansao-clima.js');
  const clima = c.climaEstado(null, 7, 'vila');
  c.climaCongelar(clima);
  for (let i = 0; i < 30; i++) c.climaAvancarPasso(clima, { externo: true });
  assert.equal(clima.atual, 'ceu_aberto', 'congelado até liquidar');
  assert.equal(clima.janela, 0);
  c.climaDescongelar(clima);
  // interior: não avança nem troca
  for (let i = 0; i < 30; i++) c.climaAvancarPasso(clima, { externo: false, interior: true });
  assert.equal(clima.janela, 0);
  // rastrear chuva: 2 janelas sem ela -> expedição local opcional sem espera
  const seco = c.climaEstado({ atual: 'ceu_aberto', regiao: 'vila', janela: 5,
    passos: 0, semente: 999, rastreada: 'chuva', janelasSemRastreada: 2 }, 999, 'vila');
  assert.equal(c.climaExpedicaoDisponivel(seco), true);
  c.climaIniciarExpedicao(seco);
  assert.equal(seco.atual, 'chuva');
  assert.equal(seco.janelasSemRastreada, 0);
  // chuva com Lua coexistem no texto; movimento reduzido é só apresentação
  const txt = c.climaTexto(c.climaEstado({ atual: 'chuva', regiao: 'vila', janela: 1,
    passos: 0, semente: 7 }, 7, 'vila'), { lua: true, movimentoReduzido: true });
  assert.match(txt, /[Cc]huva/);
  assert.match(txt, /Lua/);
});
