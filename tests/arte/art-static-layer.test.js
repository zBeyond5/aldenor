import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/* Frente G: camada de objetos estáticos + sombras (Pedraverde com
   atlas). Carrega 10b + 12 em sandbox com stubs de desenho e prova
   segmentação por footY, ordem Y-sort com dinâmicos/overlay/herói/
   parceiro, variante de fade de copa e caminho baseline intacto. */
function loadLayer({ search = '?art=hybrid' } = {}) {
  const log = [];
  let canvasSeq = 0;
  function fakeCtx(owner) {
    return {
      owner, imageSmoothingEnabled: false, globalAlpha: 1, fillStyle: '',
      save() { log.push(owner + ':save'); }, restore() { log.push(owner + ':restore'); },
      translate() {}, scale() {},
      fillRect() { log.push(owner + ':fillRect'); },
      drawImage(src, ...a) {
        log.push(owner + ':drawImage:' + (src && src.__id ? src.__id : 'atlas') +
          ':' + a.join(','));
      },
    };
  }
  const mainCtx = fakeCtx('main');
  const MAP = Array.from({ length: 20 }, () => '.'.repeat(30));
  const setT = (x, y) => { MAP[y] = MAP[y].slice(0, x) + 'T' + MAP[y].slice(x + 1); };
  setT(4, 3); setT(6, 3); setT(5, 5); setT(5, 6);
  const sandbox = {
    console, URLSearchParams, Promise, Image: class {},
    TILE: 16, COLS: 30, ROWS: 20, MAP,
    S: { mapId: 'vila', px: 5, py: 4, chestOpen: false },
    HOUSES: [{ x: 8, y: 2 }, { x: 20, y: 2, shop: true }],
    CAM: { rx: 0, ry: 0, viewW: 480, viewH: 320 },
    ctx: mainCtx, tick: 0,
    prefReduceMotion: true, prefReduceFlash: false, prefPixelLight: false,
    performance: { now: () => 0 },
    hash2: (x, y, s) => (s === 403 ? 0.2 : 0.1),
    lowQuality: () => false,
    rectVisible: () => true,
    drawGroundShadow: (x, y, w) => log.push('shadow:' + w),
    drawSprite: () => log.push('sprite'),
    cachedEnt: (key) => { log.push('cachedEnt:' + key);
      sandbox.ctx.drawImage({ __id: 'entcache' }, 0, 0); },
    juiceSquashOf: () => 0, juiceFlashOf: () => 0,
    PAL: {}, ELDER: {}, BORIN: {}, LIA_SPR: {}, MIRA_SPR: {},
    TILE_LAYER: {}, STATIC_ENTS: {},
    document: {
      createElement: () => {
        const cv = { __id: 'seg' + (++canvasSeq), width: 0, height: 0 };
        cv.getContext = () => fakeCtx(cv.__id);
        return cv;
      },
    },
    fetch: () => Promise.reject(new Error('sem rede')),
    window: {
      location: { search },
      localStorage: { getItem: () => null, setItem: () => {} },
    },
  };
  sandbox.window.window = sandbox.window;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const src = ['../../src/game/arte/10b-art-assets.js',
    '../../src/game/mundo/12-cenario-e-personagens.js']
    .map(p => readFileSync(new URL(p, import.meta.url), 'utf8')).join('\n');
  vm.runInContext(src + `
    ;drawHeroExplore = function () { globalThis.__log.push('hero'); };
    globalThis.__api = { artMode: () => artMode, AssetManager, SpriteRegistry,
      artDrawFrame, staticLayer, staticLayerStats, drawExploreEnts,
      currentFadeSet, layer: () => STATIC_LAYER,
      setPrerender: (v, f) => { artPrerender = v; artPrerenderFade = f; } };`,
    sandbox);
  sandbox.__log = log;
  return { api: sandbox.__api, log, sandbox };
}

function readyAtlas(api) {
  const frames = {};
  for (const n of ['pedraverde/tree-small-01', 'pedraverde/tree-small-02',
    'pedraverde/pine-01', 'pedraverde/bush-01', 'pedraverde/bush-02',
    'pedraverde/house-original-01', 'pedraverde/house-original-02',
    'pedraverde/market-stall'])
    frames[n] = { x: 0, y: 0, w: 32, h: 32, anchor: [0.5, 1], layer: 'object' };
  api.SpriteRegistry.register('hybrid', { frames, animations: {} }, { __id: 'atlas' });
  api.AssetManager.mode = 'hybrid';
  api.AssetManager.state = 'ready';
}
const ent = (kind, x, y, ref = null) => ({ kind, x, y, ref, side: null,
  footY: (y + 1) * 16, bx: x * 16 - 2, by: y * 16 - 8, bw: 20, bh: 26 });

test('segmentação: faixa por footY, corte em dinâmico e em overlay', () => {
  const { api } = loadLayer(); readyAtlas(api);
  const house = { x: 8, y: 2 };
  const ents = [
    ent('arttree', 4, 3), ent('npc', 5, 3, { id: 'anciao', x: 5, y: 3 }),
    ent('arttree', 6, 3),
    { ...ent('house', 8, 2, house), footY: 64 },
    ent('chest', 9, 3),
    ent('fence', 3, 5),
  ];
  const items = api.staticLayer(ents).items;
  const shape = items.map(it => it.ents ? 'seg:' + it.ents.map(e => e.kind).join('+')
    : it.overlay ? 'overlay:' + it.overlay.kind : 'dyn:' + it.ent.kind);
  assert.equal(shape.join('|'),
    'seg:arttree|dyn:npc|seg:arttree+house|overlay:house|dyn:chest|seg:fence');
  const st = api.staticLayerStats();
  assert.equal(st.segments, 3);
  assert.equal(st.staticEnts, 4);
  assert.equal(st.builds, 0); // preguiçoso: nada construído ainda
  api.drawExploreEnts(ents, 176, null, null, 0);
  assert.ok(api.staticLayerStats().bytes > 0);
  // reconstruir só quando a lista/atlas muda
  assert.equal(api.staticLayer(ents), api.layer());
});

test('ordem: blits, dinâmicos, overlay, parceiro e herói pelo pé', () => {
  const { api, log, sandbox } = loadLayer(); readyAtlas(api);
  sandbox.S.px = 20; sandbox.S.py = 10; // sem fade neste quadro
  const ents = [
    ent('arttree', 4, 3), ent('npc', 5, 3, { id: 'anciao', x: 5, y: 3 }),
    { ...ent('house', 8, 2, sandbox.HOUSES[0]), footY: 64 },
    ent('fence', 3, 5),
  ];
  const coop = { drawPartner: () => log.push('partner') };
  api.drawExploreEnts(ents, 176, null, null, 0); log.length = 0; // build fora da ordem
  // herói pé=64 (mesma faixa da casa: casa antes, herói depois);
  // parceiro pé=50 entra antes da primeira faixa (64)
  api.drawExploreEnts(ents, 64, 50, coop, 0);
  const main = log.filter(l => !l.includes(':save') && !l.includes(':restore'));
  const seq = main.filter(l => l.startsWith('main:') || l === 'hero' ||
    l === 'partner' || l === 'sprite' || l.startsWith('shadow'));
  // sombra do NPC é dinâmica; sombras de árvore/casa estão no segmento
  assert.deepEqual(seq.map(s => s.split(':').slice(0, 2).join(':')), [
    'partner',                  // pé 50 < primeira faixa (64)
    'main:drawImage',           // segmento árvore (com sombra pré-renderizada)
    'shadow:11', 'sprite',      // NPC dinâmico
    'main:drawImage',           // segmento casa
    'main:fillRect', 'main:fillRect', // bandeira (overlay animado)
    'hero',                     // pé 64: depois da faixa 64, antes da 96
    'main:drawImage',           // segmento cerca
  ]);
  assert.equal(log.filter(l => l.startsWith('shadow:')).length, 1);
});

test('fade de copa: variante chaveada, cacheada e limitada', () => {
  const { api, sandbox } = loadLayer(); readyAtlas(api);
  // herói (5,4); árvores em (5,5) e (5,6) esmaecem (sul, até 2 tiles)
  const ents = [ent('arttree', 5, 5), ent('arttree', 5, 6), ent('arttree', 4, 3)];
  assert.equal(Object.keys(api.currentFadeSet()).sort().join(','), '5,5,5,6');
  api.drawExploreEnts(ents, 80, null, null, 0);
  let st = api.staticLayerStats();
  assert.equal(st.variantBuilds, 2);
  assert.equal(st.variants, 2);
  api.drawExploreEnts(ents, 80, null, null, 0); // mesmo lugar: sem rebuild
  assert.equal(api.staticLayerStats().variantBuilds, 2);
  sandbox.S.py = 10; // longe: volta ao segmento base, sem variante nova
  api.drawExploreEnts(ents, 176, null, null, 0);
  st = api.staticLayerStats();
  assert.equal(st.variantBuilds, 2);
  sandbox.S.py = 4; // volta: variante vem do cache
  api.drawExploreEnts(ents, 80, null, null, 0);
  assert.equal(api.staticLayerStats().variantBuilds, 2);
});

test('baseline opt-in: caminho original, nenhuma camada criada', () => {
  const { api, log } = loadLayer({ search: '?art=baseline' });
  assert.equal(api.artMode(), 'baseline');
  const ents = [ent('fence', 3, 5), ent('rock', 4, 5)];
  api.drawExploreEnts(ents, 176, null, null, 0);
  assert.equal(api.layer(), null);
  assert.deepEqual(log.filter(l => l.startsWith('cachedEnt:')),
    ['cachedEnt:fence3,5null', 'cachedEnt:rock4,5']);
});

test('artDrawFrame: sem save/restore no caminho comum, com alpha mantém', () => {
  const { api, log } = loadLayer(); readyAtlas(api);
  api.artDrawFrame('pedraverde/tree-small-01', 80, 64, {});
  assert.equal(log.filter(l => l.endsWith(':save')).length, 0);
  api.artDrawFrame('pedraverde/tree-small-01', 80, 64, { alpha: 0.35 });
  assert.equal(log.filter(l => l.endsWith(':save')).length, 1);
  assert.equal(log.filter(l => l.endsWith(':restore')).length, 1);
});

test('signature: camada estática cobre mausoléu/barraca sem cortar', () => {
  const { api, sandbox } = loadLayer({ search: '?art=signature' });
  assert.equal(api.artMode(), 'signature');
  const frames = {};
  for (const n of ['mausoleum', 'market-stall', 'lantern-post'])
    frames[`pedraverde/signature/${n}`] =
      { x: 0, y: 0, w: 48, h: 48, anchor: [0.5, 1], layer: 'object' };
  api.SpriteRegistry.register('signature', { frames, animations: {} },
    { __id: 'atlas' });
  api.AssetManager.mode = 'signature';
  api.AssetManager.state = 'ready';
  sandbox.S.px = 20; sandbox.S.py = 10;
  const ents = [
    ent('mausoleum', 24, 9),
    { ...ent('sigprop', 16, 13, { kind: 'stall' }), footY: 14 * 16 },
    ent('sigprop', 14, 13, { kind: 'lantern' }),
  ];
  const layer = api.staticLayer(ents);
  const segs = layer.items.filter(it => it.ents);
  assert.equal(segs.length, 2);
  // caixa do mausoléu 48x48 assentado pelo pé (não a caixa 24x24 antiga)
  assert.ok(segs[0].box.w >= 52 && segs[0].box.h >= 60,
    JSON.stringify(segs[0].box));
  assert.ok(segs[1].box.w >= 56, JSON.stringify(segs[1].box));
  sandbox.drawFlame = () => {}; // overlay do mausoléu (véu/chama)
  api.drawExploreEnts(ents, 176, null, null, 0);
  assert.ok(api.staticLayerStats().bytes > 0);
});
