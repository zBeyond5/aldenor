const assert = require('node:assert/strict');
const test = require('node:test');

test('05: registro único, estados, perfis, uma por vez, domínio por ação', async () => {
  const g = await import('../../src/shared/expansao/expansao-guia.js');
  const licoes = g.GUIA_LICOES;
  assert.ok(licoes.length >= 6);
  const ids = new Set(licoes.map((l) => l.id));
  assert.equal(ids.size, licoes.length, 'ids únicos');
  for (const l of licoes) {
    assert.ok(l.gatilho && l.texto && l.toque && l.teclado && l.dominio && l.revisao >= 1, l.id);
  }
  // abertura: Lia/terra seca, andar, interagir, Eldrin, marcador, brotos
  for (const id of ['abertura_lia', 'andar', 'interagir', 'falar_eldrin', 'marcador', 'lamina_brotos'])
    assert.ok(ids.has(id), id);
  assert.match(licoes.find((l) => l.id === 'abertura_lia').texto, /Lia.*seca|seca.*chuva/);
  assert.match(licoes.find((l) => l.id === 'lamina_brotos').texto, /broto/);

  const ajuda = { vistas: {} };
  const ativa = g.guiaDisparar(ajuda, 'inicio');
  assert.equal(ativa.id, 'abertura_lia');
  assert.equal(ajuda.licoes.abertura_lia, 'vista');
  // uma por vez: segundo gatilho não troca a ativa
  assert.equal(g.guiaDisparar(ajuda, 'primeiro_passo').id, 'abertura_lia');
  // fechar sem recompensa: dispensada, próxima pode aparecer
  g.guiaFechar(ajuda, true);
  assert.equal(ajuda.licoes.abertura_lia, 'dispensada');
  assert.equal(g.guiaAtiva(ajuda), null);
  assert.equal(g.guiaDisparar(ajuda, 'inicio'), null, 'dispensada não volta sozinha');
  // rever manualmente funciona
  assert.equal(g.guiaRever(ajuda, 'abertura_lia').id, 'abertura_lia');
  g.guiaFechar(ajuda, false);
  assert.equal(ajuda.licoes.abertura_lia, 'vista');

  // veterano: fez a ação antes do gatilho -> praticada, sem dica redundante
  const vet = { vistas: {} };
  g.guiaObservar(vet, 'andar');
  assert.equal(vet.licoes.andar, 'praticada');
  assert.equal(g.guiaDisparar(vet, 'primeiro_passo'), null);
  // praticar com dica ativa encerra e marca praticada
  const novo = { vistas: {} };
  g.guiaDisparar(novo, 'primeiro_passo');
  g.guiaObservar(novo, 'andar');
  assert.equal(novo.licoes.andar, 'praticada');
  assert.equal(g.guiaAtiva(novo), null);

  // perfis
  const off = { vistas: {}, perfil: 'desligado' };
  assert.equal(g.guiaDisparar(off, 'inicio'), null);
  const nov = { vistas: {}, perfil: 'novidades' };
  assert.equal(g.guiaDisparar(nov, 'primeiro_passo'), null, 'andar não é novidade');
  assert.equal(g.guiaDisparar(nov, 'inicio').id, 'abertura_lia', 'abertura é novidade');
  // pular tudo não bloqueia: tudo dispensado/praticado, gatilhos inertes
  const skip = { vistas: {} };
  g.guiaPularTudo(skip);
  for (const l of licoes) assert.ok(['dispensada', 'praticada'].includes(skip.licoes[l.id]));
  assert.equal(g.guiaDisparar(skip, 'inicio'), null);
  // salvar individualmente: estado é JSON puro por jogador (dupla isolada)
  const a = { vistas: {} }, b = { vistas: {} };
  g.guiaDisparar(a, 'inicio'); g.guiaFechar(a, true);
  assert.equal(b.licoes, undefined, 'fechar de um não afeta o outro');
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  // trocar dispositivo: texto traz toque e teclado sempre
  assert.match(ativa.toque, /joystick|toque|botão/i);
  assert.match(ativa.teclado, /seta|WASD|tecla/i);
});
