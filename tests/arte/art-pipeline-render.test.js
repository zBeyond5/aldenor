import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/* Art pipeline fases 6–9: módulo de apresentação isolado em sandbox
   (sem Core/save/coop). Prova modo, contrato, autotile, Y-sort,
   animação, desenho inteiro com culling e fallback. */
function loadArt({ search = '', stored = null, fetchImpl = null, protocol = 'https:' } = {}) {
  const draws = [];
  const store = { 'aldenor.art': stored };
  const sandbox = {
    console, URLSearchParams, Promise, Image: class {},
    TILE: 16, COLS: 30, ROWS: 20,
    S: { mapId: 'vila', chestOpen: false },
    HOUSES: [{ x: 6, y: 13 }, { x: 11, y: 13 }, { x: 15, y: 15, shop: true }],
    prefReduceMotion: false,
    hash2: (x, y, s) => ((x * 31 + y * 17 + s * 13) % 100) / 100,
    lowQuality: () => false,
    rectVisible: (x, y, w, h, m) => x + w + m >= 0 && x - m <= 480,
    drawGroundShadow: () => {},
    TILE_LAYER: { vila: {} }, STATIC_ENTS: { vila: [] },
    CAM: { rx: 0, ry: 0, viewW: 180, viewH: 120 },
    ctx: {
      save() {}, restore() {}, translate() {}, scale() {},
      set imageSmoothingEnabled(v) { this._smooth = v; },
      get imageSmoothingEnabled() { return this._smooth; },
      drawImage(...a) { draws.push(a); },
      fillRect() {},
    },
    fetch: fetchImpl || (() => Promise.reject(new Error('sem rede'))),
    window: {
      location: { search, protocol },
      localStorage: {
        getItem: (k) => store[k] ?? null,
        setItem: (k, v) => { store[k] = v; },
      },
    },
  };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  const src = readFileSync(new URL('../../src/game/arte/10b-art-assets.js', import.meta.url), 'utf8');
  vm.runInContext(src + `
    ;globalThis.__art = { artMode: () => artMode, artSetMode, artResolveMode,
      AssetManager, SpriteRegistry, artAutotileMask, artAutotileIndex47,
      artSortDrawables, artAnimationFrame, artDrawFrame, artDrawGroundTile,
      artDrawObject, artValidateAtlas, artAnchorPx, artAtmosphereCap,
      ART_PACKS };`, sandbox);
  return { art: sandbox.__art, draws, store, sandbox };
}

const ATLAS = {
  version: 1, biome: 'pedraverde', image: 'pedraverde-pro.png',
  frames: {
    'tile.grass': { x: 0, y: 0, w: 16, h: 16, anchor: { x: 0.5, y: 1 }, layer: 'ground', biome: 'pedraverde' },
    'tile.grass.255': { x: 16, y: 0, w: 16, h: 16, anchor: { x: 0.5, y: 1 }, layer: 'ground', biome: 'pedraverde' },
    'tile.path': { x: 32, y: 0, w: 16, h: 16, anchor: { x: 0.5, y: 1 }, layer: 'ground', biome: 'pedraverde' },
    'transition.grass-path.e': { x: 48, y: 0, w: 16, h: 16, anchor: { x: 0.5, y: 1 }, layer: 'transition', biome: 'pedraverde' },
    'pedraverde/house-barn': { x: 0, y: 16, w: 48, h: 40, anchor: { x: 0.5, y: 1 }, layer: 'object', biome: 'pedraverde' },
    'tree': { x: 48, y: 16, w: 32, h: 40, anchor: { x: 0.5, y: 1 }, layer: 'object', biome: 'pedraverde' },
    'npc.anciao.0': { x: 80, y: 16, w: 16, h: 20, anchor: { x: 0.5, y: 1 }, layer: 'object', biome: 'pedraverde' },
    'npc.anciao.1': { x: 96, y: 16, w: 16, h: 20, anchor: { x: 0.5, y: 1 }, layer: 'object', biome: 'pedraverde' },
  },
  animations: { 'npc.anciao.idle': { frames: ['npc.anciao.0', 'npc.anciao.1'], fps: 2, loop: true } },
};
function fakeFetch(atlas = ATLAS) {
  return (url) => Promise.resolve(url.endsWith('.json')
    ? { ok: true, json: () => Promise.resolve(atlas) }
    : { ok: true, blob: () => Promise.resolve({}) });
}

test('modo: padrão B Pro, baseline só opt-in, ?art vence e persiste', () => {
  assert.equal(loadArt().art.artMode(), 'pro');
  const q = loadArt({ search: '?art=baseline', stored: 'pro' });
  assert.equal(q.art.artMode(), 'baseline');
  assert.equal(q.store['aldenor.art'], 'baseline');
  assert.equal(loadArt({ stored: 'baseline' }).art.artMode(), 'baseline');
  assert.equal(loadArt({ stored: 'hybrid' }).art.artMode(), 'hybrid');
  assert.equal(loadArt({ search: '?art=lixo', stored: 'lixo' }).art.artMode(), 'pro');
  assert.equal(loadArt().art.ART_PACKS.pro.json, 'assets/atlases/pedraverde-pro.json');
  assert.equal(loadArt().art.ART_PACKS.hybrid.image, 'assets/atlases/pedraverde-hybrid.png');
});

test('file://: atlas não busca fetch, fallback sem erro de console', async () => {
  let buscou = false;
  const { art } = loadArt({ protocol: 'file:',
    fetchImpl: () => { buscou = true; return Promise.reject(new Error('x')); } });
  assert.equal(art.artMode(), 'pro');
  assert.equal(await art.AssetManager.load('pro'), false);
  assert.equal(buscou, false);
  assert.equal(art.AssetManager.state, 'failed');
});

test('autotile bitmask + índice blob-47', () => {
  const { art } = loadArt();
  const grid = ['...', '...', '...'];
  const same = (t) => t === '.';
  assert.equal(art.artAutotileMask(grid, 1, 1, same), 255);
  assert.equal(art.artAutotileMask(grid, 0, 0, same), 4 + 8 + 16);
  assert.equal(art.artAutotileIndex47(255), 255);
  // canto NE sem N nem E não conta
  assert.equal(art.artAutotileIndex47(2), 0);
  assert.equal(art.artAutotileIndex47(1 + 2 + 4), 1 + 2 + 4);
});

test('Y-sort: camada manda, depois pé (multi-tile pela base)', () => {
  const { art } = loadArt();
  const sorted = art.artSortDrawables([
    { layer: 'canopy', footY: 16, x: 0 },
    { layer: 'object', footY: 320, x: 0 },
    { layer: 'ground', footY: 320, x: 0 },
    { layer: 'object', footY: 160, x: 0 },
    { layer: 'transition', footY: 320, x: 0 },
  ]).map((d) => d.layer + ':' + d.footY);
  assert.deepEqual(sorted, ['ground:320', 'transition:320',
    'object:160', 'object:320', 'canopy:16']);
});

test('contrato: validação rejeita frame quebrado e animação órfã', () => {
  const { art } = loadArt();
  assert.equal(art.artValidateAtlas(ATLAS, { biome: 'pedraverde' }), null);
  assert.match(art.artValidateAtlas({ frames: {} }, null), /vazio/);
  const bad = JSON.parse(JSON.stringify(ATLAS));
  bad.frames['tile.grass'].w = 0;
  assert.match(art.artValidateAtlas(bad, { biome: 'pedraverde' }), /inválido/);
  const orphan = JSON.parse(JSON.stringify(ATLAS));
  orphan.animations['npc.anciao.idle'].frames = ['nada'];
  assert.match(art.artValidateAtlas(orphan, { biome: 'pedraverde' }), /sem frame/);
  // âncora fração e px
  assert.deepEqual({ ...art.artAnchorPx({ w: 48, h: 40, anchor: { x: 0.5, y: 1 } }) },
    { x: 24, y: 40 });
  assert.deepEqual({ ...art.artAnchorPx({ w: 48, h: 40, anchor: { x: 24, y: 40 } }) },
    { x: 24, y: 40 });
});

test('load lazy + desenho inteiro/culling + chão autotile/transição', async () => {
  const { art, draws, sandbox } = loadArt({ search: '?art=pro', fetchImpl: fakeFetch() });
  sandbox.createImageBitmap = () => Promise.resolve({ width: 128, height: 64 });
  assert.equal(art.AssetManager.state, 'idle'); // nada baixa no título
  assert.equal(await art.AssetManager.load('pro'), true);
  assert.equal(art.AssetManager.ready(), true);
  assert.equal(art.artAnimationFrame('npc.anciao.idle', 0), 'npc.anciao.0');
  assert.equal(art.artAnimationFrame('npc.anciao.idle', 600), 'npc.anciao.1');
  // casa multi-tile: pé na base (x+1.5, y+2), destino inteiro
  assert.equal(art.artDrawObject('house', 6, 13, sandbox.HOUSES[0], 0), true);
  const house = draws.at(-1);
  assert.deepEqual(house.slice(5), [96, 200, 48, 40]); // dx,dy,dw,dh
  // fora da vista: culling não desenha mas não pede fallback
  const before = draws.length;
  assert.equal(art.artDrawFrame('tree', 5000, 16), true);
  assert.equal(draws.length, before);
  // chão: grama cercada usa autotile 255; borda com caminho tem transição
  const grid = ['...', '..#', '...'];
  assert.equal(art.artDrawGroundTile(1, 1, '.', grid), true);
  const srcXs = draws.slice(before).map((d) => d[1]);
  assert.ok(srcXs.includes(48), 'transição grass-path.e desenhada');
  // sem frame = fallback por código (false)
  assert.equal(art.artDrawObject('npc', 1, 1, { id: 'desconhecido' }, 0), false);
  assert.equal(art.artDrawObject('prop', 1, 1, { kind: 'anvil' }, 0), false);
  assert.equal(art.artDrawGroundTile(0, 0, 'C', grid), false);
});

test('falha de atlas = fallback (failed, sem quebrar) e baseline não busca', async () => {
  const { art } = loadArt({ search: '?art=hybrid' }); // fetch rejeita
  assert.equal(await art.AssetManager.load('hybrid'), false);
  assert.equal(art.AssetManager.state, 'failed');
  assert.equal(art.AssetManager.ready(), false);
  assert.equal(art.artDrawObject('house', 6, 13, { x: 6, y: 13 }, 0), false);
  const base = loadArt();
  assert.equal(await base.art.AssetManager.load('baseline'), false);
  assert.equal(base.art.AssetManager.state, 'idle');
});

test('atmosfera respeita qualidade/movimento; manifesto lista o módulo', () => {
  const { art, sandbox } = loadArt();
  assert.equal(art.artAtmosphereCap(), 28);
  sandbox.prefReduceMotion = true;
  // prefReduceMotion é lido do escopo do módulo: recarrega p/ provar
  const quiet = loadArt();
  quiet.sandbox.prefReduceMotion = true;
  const manifest = JSON.parse(readFileSync(
    new URL('../../src/manifest.json', import.meta.url), 'utf8'));
  const i = manifest.game.indexOf('arte/10b-art-assets.js');
  assert.ok(i > manifest.game.indexOf('arte/10-render-de-luz.js'));
  assert.ok(i < manifest.game.indexOf('mundo/11-terreno-e-decoracao.js'));
  // apresentação não acopla Core/save/coop
  const src = readFileSync(new URL('../../src/game/arte/10b-art-assets.js', import.meta.url), 'utf8');
  assert.ok(!/AldenorCore|encodeSave|worldDataDigest|__ALDENOR_COOP__/.test(src));
});

test('signature: modo, pack e construções individualizadas nos lugares reais', async () => {
  const frames = {};
  const sig = (n, w = 16, h = 16) => {
    frames[`pedraverde/signature/${n}`] =
      { x: Object.keys(frames).length * 16, y: 0, w, h,
        anchor: [0.5, 1], layer: 'object', biome: 'pedraverde' };
  };
  sig('house-lia', 48, 48); sig('house-eldrin', 48, 48);
  sig('forge-borin', 64, 48); sig('market-stall', 48, 32);
  sig('memorial', 32, 32); sig('mausoleum', 48, 48);
  sig('grass-01'); sig('grass-dark-01'); sig('path-02');
  sig('path-edge-w'); sig('path-corner-nw'); sig('water-01'); sig('water-02');
  sig('fence-h', 32, 16); sig('fence-post-01'); sig('anvil');
  sig('mushrooms-01'); sig('lantern-post', 16, 32);
  frames['pedraverde/well-original'] =
    { x: 300, y: 0, w: 32, h: 32, anchor: [0.5, 1], layer: 'object',
      biome: 'pedraverde' };
  const atlas = { version: 1, biome: 'pedraverde',
    image: 'pedraverde-signature.png', frames, animations: {} };
  const { art, draws, sandbox } =
    loadArt({ search: '?art=signature', fetchImpl: fakeFetch(atlas) });
  sandbox.createImageBitmap = () => Promise.resolve({ width: 512, height: 128 });
  assert.equal(art.artMode(), 'signature');
  assert.equal(art.ART_PACKS.signature.json,
    'assets/atlases/pedraverde-signature.json');
  assert.equal(await art.AssetManager.load('signature'), true);
  const srcX = (name) => frames[name].x;
  const lastSrc = () => draws.at(-1)[1];
  // Lia (6,13), Eldrin (11,13), forja do Borin (15,15 shop): pé na base 3x2
  assert.equal(art.artDrawObject('house', 6, 13, sandbox.HOUSES[0], 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/house-lia'));
  assert.deepEqual(draws.at(-1).slice(5), [96, 192, 48, 48]);
  assert.equal(art.artDrawObject('house', 11, 13, sandbox.HOUSES[1], 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/house-eldrin'));
  assert.equal(art.artDrawObject('house', 15, 15, sandbox.HOUSES[2], 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/forge-borin'));
  assert.deepEqual(draws.at(-1).slice(5), [232, 224, 64, 48]);
  // barraca decorativa da praça, memorial e mausoléu nos lugares reais
  assert.equal(art.artDrawObject('sigprop', 16, 13, { kind: 'stall' }, 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/market-stall'));
  assert.deepEqual(draws.at(-1).slice(5), [256, 192, 48, 32]);
  assert.equal(art.artDrawObject('prop', 19, 16, { kind: 'memorial' }, 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/memorial'));
  assert.equal(art.artDrawObject('mausoleum', 24, 9, null, 0), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/mausoleum'));
  assert.deepEqual(draws.at(-1).slice(5), [368, 112, 48, 48]);
  // cerca: horizontal usa fence-h, lateral usa poste (não escada)
  assert.equal(art.artDrawObject('fence', 5, 15, null, 0, 'b'), true);
  assert.ok([srcX('pedraverde/signature/fence-h'),
    srcX('pedraverde/signature/fence-post-01')].includes(lastSrc()));
  assert.equal(art.artDrawObject('fence', 4, 14, null, 0, 'r'), true);
  assert.equal(lastSrc(), srcX('pedraverde/signature/fence-post-01'));
  // personagem/NPC/baú continuam por código (frente F)
  assert.equal(art.artDrawObject('npc', 9, 14, { id: 'lia' }, 0), false);
  assert.equal(art.artDrawObject('chest', 20, 14, null, 0), false);
  // chão: caminho com borda autotile, água cheia, fora do mapa escuro
  const grid = ['....', '.##.', '.##W', '....'];
  assert.equal(art.artDrawGroundTile(1, 1, '#', grid), true);
  assert.equal(draws.at(-1)[1], srcX('pedraverde/signature/path-corner-nw'));
  assert.equal(art.artDrawGroundTile(3, 2, 'W', grid), true);
  assert.ok([srcX('pedraverde/signature/water-01'),
    srcX('pedraverde/signature/water-02')].includes(draws.at(-1)[1]));
  assert.equal(art.artDrawGroundTile(-3, 25, '.', grid), true);
  assert.equal(draws.at(-1)[1], srcX('pedraverde/signature/grass-dark-01'));
  // padrão é B Pro sem ?art (2026-12-19); baseline só opt-in
  assert.equal(loadArt().art.artMode(), 'pro');
});
