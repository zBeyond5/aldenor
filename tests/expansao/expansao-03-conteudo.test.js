const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const piloto = () => JSON.parse(readFileSync(
  join(__dirname, '..', 'fixtures/expansao/piloto-conteudo.json'), 'utf8'));

test('03: piloto isolado (Sibila/chuva/Caramujo/Espiral) é válido e fora do jogo', async () => {
  const { validateContentCatalog } = await import('../../src/shared/expansao/expansao-conteudo.js');
  const cat = piloto();
  const nomes = JSON.stringify(cat);
  for (const n of ['Sibila', 'chuva', 'Caramujo', 'Espiral']) assert.match(nomes, new RegExp(n, 'i'));
  assert.deepEqual(validateContentCatalog(cat), { ok: true, errors: [] });
  // piloto não aparece no bundle nem nas fontes do jogo
  const dist = join(__dirname, '..', '..', 'dist/index.html');
  if (existsSync(dist)) {
    const html = readFileSync(dist, 'utf8');
    for (const id of ['piloto_caramujo', 'piloto_espiral', 'piloto_chuva', 'piloto_sibila'])
      assert.ok(!html.includes(id), id);
  }
});

test('03: duplicata, referência, ciclo, efeito desconhecido e exclusivo compartilhado falham com ID+campo', async () => {
  const { validateContentCatalog } = await import('../../src/shared/expansao/expansao-conteudo.js');
  const cases = [
    ['duplicata', (c) => c.especies.push({ ...c.especies[0] }), /piloto_caramujo.*id|id.*piloto_caramujo/],
    ['referencia', (c) => { c.encontros[0].especie = 'nao_existe'; }, /encontro.*especie|especie/],
    ['referencia-clima', (c) => { c.encontros[0].clima = 'neve_inexistente'; }, /clima/],
    ['referencia-item', (c) => { c.especies[0].itens = ['item_fantasma']; }, /itens/],
    ['ciclo', (c) => { c.acoes[0].preRequisitos = [c.acoes[1].id]; c.acoes[1].preRequisitos = [c.acoes[0].id]; }, /preRequisitos.*ciclo|ciclo/],
    ['efeito', (c) => { c.habilidades[0].efeito = 'efeito_inventado'; }, /efeito/],
    ['exclusivo-compartilhado', (c) => {
      c.itens[0].exclusivo = true;
      c.especies.push({ id: 'piloto_outra', nome: 'Outra', itens: [c.itens[0].id] });
    }, /exclusivo|compartilhad/],
    ['progresso-no-catalogo', (c) => { c.itens[0].obtido = true; }, /obtido|progresso/],
    ['id-invalido', (c) => { c.climas[0].id = 'Chuva Forte!'; }, /id/],
  ];
  for (const [nome, mutar, re] of cases) {
    const cat = structuredClone(piloto());
    mutar(cat);
    const res = validateContentCatalog(cat);
    assert.equal(res.ok, false, nome);
    assert.ok(res.errors.length, nome);
    for (const e of res.errors) assert.ok(e.id && e.campo && e.mensagem, `${nome}: ${JSON.stringify(e)}`);
    assert.match(res.errors.map((e) => `${e.id} ${e.campo} ${e.mensagem}`).join(' | '), re, nome);
  }
});

test('03: dados antigos adaptados continuam aceitos; build valida conteúdo', async () => {
  const { validateContentCatalog, adaptLegacyCatalog } = await import('../../src/shared/expansao/expansao-conteudo.js');
  const { extractCanonicalData } = await import('../../src/coop/protocolo/gen-world-data.mjs');
  const { solo } = extractCanonicalData();
  const legado = adaptLegacyCatalog(solo);
  assert.deepEqual(validateContentCatalog(legado), { ok: true, errors: [] });
  assert.ok(legado.especies.some((e) => e.id === 'dragon'));
  assert.ok(legado.itens.length >= 29);
  const build = readFileSync(join(__dirname, '..', '..', 'build.js'), 'utf8');
  assert.match(build, /validar-conteudo/);
  const { execFileSync } = require('node:child_process');
  const out = execFileSync(process.execPath,
    [join(__dirname, '..', '..', 'tools/expansao/validar-conteudo.mjs')], { encoding: 'utf8' });
  assert.match(out, /conteúdo válido/i);
});
