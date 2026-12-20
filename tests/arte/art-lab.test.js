'use strict';
/*
 * Laboratório de arte (tools/art-lab): funções puras, gerador de catálogo,
 * servidor local e isolamento do jogo/build. Nada aqui toca o jogo.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

const lab = require('../../tools/art-lab/art-lab.js');
const raiz = join(__dirname, '..', '..');
const ler = (...partes) => readFileSync(join(raiz, ...partes), 'utf8');

test('resolveAssetPath cobre as convenções de caminho do manifesto', () => {
  assert.equal(lab.resolveAssetPath('assets/sprites/kael.png'), '../../assets/sprites/kael.png');
  assert.equal(lab.resolveAssetPath('sprites/kael.png'), '../../assets/sprites/kael.png');
  assert.equal(lab.resolveAssetPath('kael.png'), '../../assets/kael.png');
  assert.equal(lab.resolveAssetPath('../../sprites/kael.png'), '../../assets/sprites/kael.png');
  assert.equal(lab.resolveAssetPath('/assets/kael.png'), '../../assets/kael.png');
  assert.equal(lab.resolveAssetPath('https://exemplo.test/kael.png'), 'https://exemplo.test/kael.png');
  assert.equal(lab.resolveAssetPath('./amostra.png'), './amostra.png');
  assert.equal(lab.resolveAssetPath(null), null);
  assert.equal(lab.resolveAssetPath(''), null);
});

test('normalizarManifesto aceita lista, {assets} e mapa id->asset', () => {
  const entrada = {
    id: 'kael', name: 'Kael', type: 'sprite', path: 'assets/sprites/kael.png',
    frameWidth: 16, frameHeight: 16, cols: 4, biome: 'pedraverde', variant: 'pro',
    animations: { andar: { frames: [0, 1, 2, 3], fps: 8 } },
    palette: ['#3F6B4F', 'b08d57', 'lixo'],
    anchor: { x: 8, y: 16 }, width: 64, height: 16,
    collision: { x: 0.25, y: 0.5, w: 0.5, h: 0.5 },
    atlas: 'assets/atlases/kael.json', tags: ['personagem'],
  };
  for (const bruto of [[entrada], { assets: [entrada] }, { kael: { ...entrada, id: undefined } }]) {
    const { assets } = lab.normalizarManifesto(bruto);
    assert.equal(assets.length, 1);
    const [a] = assets;
    assert.equal(a.id, 'kael');
    assert.equal(a.url, '../../assets/sprites/kael.png');
    assert.equal(a.atlasUrl, '../../assets/atlases/kael.json');
    assert.deepEqual(a.palette, ['#3f6b4f', '#b08d57']);
    assert.deepEqual(a.anchor, { x: 0.125, y: 1 }); // pixels convertidos pela dimensão
    assert.deepEqual(a.collision, { x: 0.25, y: 0.5, w: 0.5, h: 0.5 });
    assert.deepEqual(a.animations.andar, { frames: [0, 1, 2, 3], fps: 8, loop: true });
  }
  assert.deepEqual(lab.normalizarManifesto(null).assets, []);
  assert.deepEqual(lab.normalizarManifesto({}).assets, []);
  const inferido = lab.normalizarManifesto([{ path: 'assets/tiles/grama.png' }]).assets[0];
  assert.equal(inferido.type, 'tile');
  assert.equal(inferido.name, 'grama');
});

test('normalizarAtlas lê TexturePacker e lista de retângulos', () => {
  const tp = lab.normalizarAtlas({
    frames: {
      'kael-0': { frame: { x: 0, y: 0, w: 16, h: 16 } },
      'kael-1': { frame: { x: 16, y: 0, w: 16, h: 16 } },
      quebrado: { frame: { x: 0, y: 0, w: 0, h: 0 } },
    },
  });
  assert.deepEqual(tp, [
    { name: 'kael-0', x: 0, y: 0, w: 16, h: 16 },
    { name: 'kael-1', x: 16, y: 0, w: 16, h: 16 },
  ]);
  assert.deepEqual(
    lab.normalizarAtlas([{ name: 'a', x: 1, y: 2, width: 8, height: 9 }]),
    [{ name: 'a', x: 1, y: 2, w: 8, h: 9 }],
  );
  assert.deepEqual(lab.normalizarAtlas(null), []);
});

test('folha: frameRect e totalFrames respeitam grade e frameCount', () => {
  const asset = { frameWidth: 16, frameHeight: 16, cols: 4 };
  assert.deepEqual(lab.frameRect(asset, 5, 64, 32), { x: 16, y: 16, w: 16, h: 16, cols: 4 });
  assert.equal(lab.totalFrames(asset, 64, 32), 8);
  assert.equal(lab.totalFrames({ ...asset, frameCount: 6 }, 64, 32), 6);
  assert.equal(lab.totalFrames({}, 0, 0), 1);
});

test('animação: loop, vai-e-volta e uma-vez', () => {
  assert.equal(lab.posicaoAnimacao(4, 8, 0, 'loop'), 0);
  assert.equal(lab.posicaoAnimacao(4, 8, 250, 'loop'), 2);
  assert.equal(lab.posicaoAnimacao(4, 8, 500, 'loop'), 0);
  assert.equal(lab.posicaoAnimacao(4, 8, 500, 'pingpong'), 3);
  assert.equal(lab.posicaoAnimacao(4, 8, 625, 'pingpong'), 2);
  assert.equal(lab.posicaoAnimacao(4, 8, 5000, 'once'), 3);
  assert.equal(lab.posicaoAnimacao(1, 8, 5000, 'loop'), 0);
});

test('ambiente por hora: noite mais escura que meio-dia, Lua Sangrenta própria', () => {
  const meioDia = lab.ambientePorHora(12, false);
  const noite = lab.ambientePorHora(22, false);
  const entardecer = lab.ambientePorHora(18.5, false);
  assert.equal(meioDia.rotulo, 'meio-dia');
  assert.ok(noite.alpha > meioDia.alpha);
  assert.equal(entardecer.rotulo, 'entardecer');
  const lua = lab.ambientePorHora(23, true);
  assert.equal(lua.rotulo, 'Lua Sangrenta');
  assert.ok(lua.rgb[0] > lua.rgb[1] && lua.rgb[0] > lua.rgb[2]);
  assert.deepEqual(lab.ambientePorHora(24, false), lab.ambientePorHora(0, false));
});

test('comparar A/B/C/Signature gera ?art= preservando os demais parâmetros', () => {
  const urls = lab.urlsComparacao('../../dist/index.html?coop=1');
  assert.equal(urls.baseline, '../../dist/index.html?coop=1&art=baseline');
  assert.equal(urls.pro, '../../dist/index.html?coop=1&art=pro');
  assert.equal(urls.hybrid, '../../dist/index.html?coop=1&art=hybrid');
  assert.equal(urls.signature, '../../dist/index.html?coop=1&art=signature');
  assert.equal(lab.urlsComparacao('').pro, '../../dist/index.html?art=pro');
  assert.equal(
    lab.urlsComparacao('https://aldenor-staging.pages.dev/?art=velho').hybrid,
    'https://aldenor-staging.pages.dev/?art=hybrid',
  );
});

test('paleta de pixels ignora transparente e ordena por frequência', () => {
  const dados = new Uint8ClampedArray([
    255, 0, 0, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 0,
  ]);
  assert.deepEqual(lab.paletaDePixels(dados), [
    { hex: '#ff0000', n: 2 },
    { hex: '#00ff00', n: 1 },
  ]);
});

test('costura: bordas iguais pontuam 0, opostas pontuam alto', () => {
  const borda = [[10, 20, 30], [40, 50, 60]];
  assert.equal(lab.pontuarCostura(borda, borda), 0);
  assert.equal(lab.pontuarCostura([[0, 0, 0]], [[255, 255, 255]]), 1);
  assert.equal(lab.pontuarCostura([], []), null);
});

test('amostra embutida é íntegra: mapas 16×16, legenda válida, animações no alcance', () => {
  const amostra = lab.catalogoAmostra();
  assert.ok(amostra.length >= 6);
  const tipos = new Set(amostra.map(a => a.type));
  for (const tipo of ['sprite', 'tile', 'icone', 'vfx']) assert.ok(tipos.has(tipo), tipo);
  for (const asset of amostra) {
    assert.equal(asset.frameWidth, 16, asset.id);
    assert.equal(asset.frameHeight, 16, asset.id);
    for (const linhas of asset.framesPixels) {
      assert.equal(linhas.length, 16, asset.id);
      for (const linha of linhas) assert.equal(linha.length, 16, `${asset.id}: "${linha}"`);
    }
    for (const cor of Object.values(asset.legend)) assert.ok(lab.hexValido(cor), cor);
    for (const anim of Object.values(asset.animations)) {
      for (const f of anim.frames) {
        assert.ok(f >= 0 && f < asset.framesPixels.length, `${asset.id} frame ${f}`);
      }
    }
  }
});

test('montarCatalogo: sem manifesto cai para amostra marcada; com manifesto usa ele', () => {
  const fallback = lab.montarCatalogo(null, 'assets/manifests/assets.json (ausente)');
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.count, lab.catalogoAmostra().length);
  assert.ok(fallback.assets.every(a => !('framesPixels' in a) && !('raw' in a)));
  const vazio = lab.montarCatalogo({ assets: [] });
  assert.equal(vazio.fallback, true);
  const real = lab.montarCatalogo({ assets: [{ id: 'x', path: 'assets/x.png' }] });
  assert.equal(real.fallback, false);
  assert.equal(real.count, 1);
  assert.equal(real.assets[0].url, '../../assets/x.png');
});

test('catalog.json versionado é o fallback coerente com a amostra', () => {
  const catalogo = JSON.parse(ler('tools', 'art-lab', 'catalog.json'));
  assert.equal(catalogo.schema, 'aldenor-art-lab-catalog/1');
  assert.equal(catalogo.fallback, false, 'catalogo gerado do manifesto real');
  assert.ok(catalogo.count >= 60);
  assert.ok(catalogo.assets.every(a => a.url && a.url.endsWith('.png')));
  if (catalogo.fallback) {
    assert.deepEqual(
      catalogo.assets.map(a => a.id),
      lab.catalogoAmostra().map(a => a.id),
    );
    assert.equal(catalogo.count, catalogo.assets.length);
  }
});

test('gerador: manifesto válido, ilegível e ausente', async () => {
  const { gerarCatalogo } = await import('../../tools/art-lab/generate-catalog.mjs');
  const valido = gerarCatalogo({
    manifestoTexto: JSON.stringify({ assets: [{ id: 'a', path: 'assets/a.png' }] }),
    fonte: 'assets/manifests/assets.json',
  });
  assert.equal(valido.fallback, false);
  assert.equal(valido.count, 1);
  assert.equal(gerarCatalogo({ manifestoTexto: '{quebrado' }).fallback, true);
  assert.equal(gerarCatalogo({}).fallback, true);
});

test('manifesto real do pipeline: sprite/dimensions/anchor-array/layer', () => {
  const { assets } = lab.normalizarManifesto({ assets: [{
    id: 'pedraverde/house-barn', variant: 'pro', biome: 'pedraverde',
    layer: 'object', sprite: 'assets/sprites/pro/house-barn.png',
    url: 'https://exemplo.test/pacote', anchor: [0.5, 1],
    dimensions: { w: 64, h: 64 }, palette: 'pedraverde+aldenor-master',
    collision: { type: 'solid', tiles: [[0, 2]] },
  }, {
    id: 'pedraverde/grass-01', layer: 'ground',
    sprite: 'assets/sprites/pro/grass-01.png', dimensions: { w: 16, h: 16 },
  }] });
  assert.equal(assets[0].url, '../../assets/sprites/pro/house-barn.png');
  assert.equal(assets[0].width, 64);
  assert.equal(assets[0].frameWidth, 64);
  assert.deepEqual(assets[0].anchor, { x: 0.5, y: 1 });
  assert.deepEqual(assets[0].palette, []);
  assert.equal(assets[1].type, 'tile');
});

test('filtro do catálogo combina busca e facetas', () => {
  const assets = lab.catalogoAmostra();
  assert.ok(lab.filtrarAssets(assets, { query: 'heroi' }).some(a => a.id === 'amostra-heroi'));
  assert.ok(lab.filtrarAssets(assets, { type: 'tile' }).every(a => a.type === 'tile'));
  assert.equal(lab.filtrarAssets(assets, { query: 'nada-aqui' }).length, 0);
});

test('HTML expõe todos os ids que o JS procura e os três comparadores', () => {
  const html = ler('tools', 'art-lab', 'index.html');
  const js = ler('tools', 'art-lab', 'art-lab.js');
  const ids = new Set([...js.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map(m => m[1]));
  assert.ok(ids.size > 30);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `id ausente no HTML: ${id}`);
  for (const variante of ['baseline', 'pro', 'hybrid']) {
    assert.ok(html.includes(`id="frame-${variante}"`), variante);
    assert.ok(html.includes(`id="link-${variante}"`), variante);
  }
  assert.ok(html.includes('art-lab.css') && html.includes('art-lab.js'));
});

test('isolamento: jogo e build não referenciam o laboratório', () => {
  for (const arquivo of [['build.js'], ['src', 'index.template.html']]) {
    assert.ok(!ler(...arquivo).includes('art-lab'), arquivo.join('/'));
  }
  const html = ler('tools', 'art-lab', 'index.html');
  assert.ok(!/<script[^>]+src="[^"]*src\//.test(html), 'lab não importa código do jogo');
});

test('servidor local serve o lab, o catálogo e bloqueia traversal', async () => {
  const { createArtLabServer, resolverCaminho, RAIZ_REPO } =
    await import('../../tools/art-lab/serve.mjs');
  assert.equal(resolverCaminho(RAIZ_REPO, '/%2e%2e%2fpackage.json'), null);
  assert.ok(resolverCaminho(RAIZ_REPO, '/tools/art-lab/index.html')
    .endsWith(join('tools', 'art-lab', 'index.html')));

  const servidor = createArtLabServer();
  await new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${servidor.address().port}`;
    const pagina = await fetch(`${base}/tools/art-lab/`);
    assert.equal(pagina.status, 200);
    assert.match(await pagina.text(), /Laboratório de Arte/);
    const catalogo = await fetch(`${base}/tools/art-lab/catalog.json`);
    assert.equal(catalogo.status, 200);
    assert.equal((await catalogo.json()).schema, 'aldenor-art-lab-catalog/1');
    const fuga = await fetch(`${base}/%2e%2e%2fpackage.json`);
    assert.equal(fuga.status, 403);
    const ausente = await fetch(`${base}/tools/art-lab/nao-existe.png`);
    assert.equal(ausente.status, 404);
  } finally {
    await new Promise(resolve => servidor.close(resolve));
  }
});
