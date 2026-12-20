const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { gameVM } = require('../support/game-vm');

const paletteFile = 'game/arte/10-paleta-da-luz.js';
const renderFile = 'game/arte/10-render-de-luz.js';
const legacyFile = 'game/arte/10-iluminacao-e-sprites.js';
const source = file => readFileSync(join(__dirname, '..', '..', 'src', file), 'utf8');

function lightingVM() {
  const images = [];
  const calls = [];
  let canvases = 0;
  function context(label) {
    return {
      label,
      globalAlpha: 1,
      globalCompositeOperation: 'source-over',
      imageSmoothingEnabled: true,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: image => images.push(image),
      clearRect() {},
      fillRect() {},
      drawImage(canvas, ...rect) {
        calls.push([label, canvas.label, this.globalAlpha, this.globalCompositeOperation,
          this.imageSmoothingEnabled, ...rect]);
      },
      save() {
        this.saved = [this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled];
      },
      restore() {
        [this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled] = this.saved;
      },
    };
  }
  const game = gameVM({
    document: {
      createElement() {
        const label = ++canvases;
        const ctx = context(label);
        return { label, getContext: () => ctx };
      },
    },
    ctx: context('world'),
    S: { mapId: 'vila', px: 15, py: 10, steps: 110, clockSteps: 220, mushTaken: {} },
    CAM: { rx: 0, ry: 0, viewW: 480, viewH: 320 },
    tick: 20,
    prefReduceFlash: false,
    prefReduceMotion: false,
    lowQuality: () => false,
  });
  game.load('game/mundo/00-mapas-e-sprites.js');
  game.load('game/sistemas/03-progressao-e-cerimonia.js', 'function mapById', '    /* Padrões do Capítulo II');
  game.load('game/mundo/09-canvas-e-camera.js', 'function rectVisible', '    var SCENE_RECT');
  game.load('game/mundo/09-canvas-e-camera.js', 'function hash(x', '    /* Preferências de apresentação');
  game.load(legacyFile, null, '    /* ---------- Partículas ambientais');
  game.load('game/sistemas/06-estado-e-equipamentos.js', '    function clockNow()', '    function phase()');
  game.load(paletteFile);
  game.load(renderFile);
  return { ...game, images, calls, canvasCount: () => canvases };
}

test('quantização tem patamares, extremos limitados e dither Bayer determinístico', () => {
  const { evaluate } = lightingVM();
  const levels = (value, bands = 5, shift = 0) => Array.from(evaluate(
    `Array.from({ length: 16 }, (_, i) => quantizeLight(${value}, ${bands}, (i % 4) + ${shift}, i >> 2))`,
  ));
  assert.deepEqual(levels(-1), Array(16).fill(0));
  assert.deepEqual(levels(2), Array(16).fill(5));
  assert.deepEqual(levels(0.41), Array(16).fill(2));
  const transition = levels(0.5);
  assert.equal(transition.filter(level => level === 2).length, 8);
  assert.equal(transition.filter(level => level === 3).length, 8);
  assert.notDeepEqual(transition, levels(0.5, 5, 1));
  assert.deepEqual(transition, levels(0.5, 5, -4));
  assert.deepEqual(levels(1, 3), Array(16).fill(3));
});

test('color script interpola RGB e opacidade, fecha o ciclo e respeita a escuridão anterior', () => {
  const { context, evaluate } = lightingVM();
  const sample = (region, step) => ({ ...evaluate(`sampleLightAmbient(LIGHT_AMBIENT_SCRIPT[${JSON.stringify(region)}], ${step})`) });
  assert.deepEqual(sample('surface', 160), { r: 205, g: 124, b: 62, a: 0.17 }); // r141 ciclo 300
  assert.deepEqual(sample('surface', 180), { r: 127, g: 91, b: 81, a: 0.26 });
  assert.deepEqual(sample('surface', 300), sample('surface', 0));
  assert.deepEqual(sample('surface', -1), sample('surface', 299));
  assert.ok(sample('surface', 299).a < 0.04);
  assert.ok(sample(context.COSTA_MAP_ID, 180).b > sample('surface', 180).b);

  for (const mapId of ['vila', context.COSTA_MAP_ID, 'cripta', context.MINAS_MAP_ID, context.CORACAO_MAP_ID]) {
    context.S.mapId = mapId;
    for (let step = 0; step < 300; step++) {
      context.S.steps = step; context.S.clockSteps = step;
      const next = sample(mapId === 'vila' ? 'surface' : mapId, step);
      assert.ok(next.a >= 0 && next.a <= evaluate('darknessCompute().a') + 1e-12, `${mapId}, passo ${step}`);
    }
  }
});

test('cores do compositor B1 vêm da paleta e o compositor A permanece idêntico', () => {
  const { context, images } = lightingVM();
  function colors(group) {
    return Object.values(group).flatMap(value => typeof value === 'number' ? [value] : colors(value));
  }
  const allowed = new Set(colors(context.LIGHT_PALETTE));
  for (const { keys } of Object.values(context.LIGHT_AMBIENT_SCRIPT)) {
    for (const [, color] of keys) assert.ok(allowed.has(color), `Cor ambiente fora da paleta: ${color}`);
  }
  const visible = new Set();
  for (const { data } of images) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]) visible.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]);
    }
  }
  for (const color of visible) assert.ok(allowed.has(color), `Cor rasterizada fora da paleta: ${color.toString(16)}`);
  assert.ok(visible.has(context.LIGHT_PALETTE.warm.fogo.core));
  assert.ok(visible.has(context.LIGHT_PALETTE.cool.violeta.outer));

  const paletteData = source(paletteFile).split('    /* Passo, cor, opacidade.')[0];
  const code = source(paletteFile).slice(paletteData.length) + source(renderFile);
  assert.doesNotMatch(code, /#[\da-f]{3,8}\b|\b0x[\da-f]+\b|["']\s*\d+\s*,\s*\d+\s*,\s*\d+|["'](?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*[\d.%+-]/i);
  assert.deepEqual(source(renderFile).match(/\.fillStyle\s*=.*;/g), ['.fillStyle = dark.css;']);
  const legacy = source(legacyFile).split('    /* ---------- Partículas ambientais')[0];
  // Hash atualizado em 2026-12-16: o compositor legado ganhou a mistura
  // carmesim da Lua Sangrenta (luaTintMix), mudança intencional e
  // espelhada no compositor B1 — fora do evento, a tintura é a mesma.
  // Hash atualizado em 2026-12-18: lanternas da praca Signature como
  // fonte noturna, espelhadas no compositor B1 (gate "signature") e
  // inertes nos demais modos — fora do Signature, a luz e a mesma.
  assert.equal(createHash('sha256').update(legacy).digest('hex'),
    'dbc8af333212854c1ee12f15672b432bc3d18b0ebccfb885df038d8c7ec4f7a0');
});

test('compositor limita os carimbos, reserva a luz do herói e degrada em qualidade baixa', () => {
  const { context, evaluate, calls, canvasCount } = lightingVM();
  context.S.mapId = 'cripta';
  const initialCanvases = canvasCount();
  for (const [low, cap, cell] of [[false, 16, 2], [true, 6, 4]]) {
    context.lowQuality = () => low;
    calls.length = 0;
    evaluate('drawPixelLighting()');
    const cuts = calls.filter(call => call[3] === 'destination-out');
    const blits = calls.filter(call => call[0] === 'world');
    assert.equal(cuts.length, cap);
    assert.equal(cuts[0][2], 0.75, 'luz do herói reservada');
    assert.ok(calls.length <= cap * 2 + 2);
    assert.equal(blits.length, 2);
    assert.equal(blits[1][3], 'lighter');
    assert.ok(blits.every(call => !call[4]));
    assert.equal(context.PIXEL_LIGHT.shadow.width, Math.ceil(481 / cell) + 1);
    assert.equal(context.PIXEL_LIGHT.shadow.height, Math.ceil(321 / cell) + 1);
    assert.equal(context.ctx.globalAlpha, 1);
    assert.equal(context.ctx.globalCompositeOperation, 'source-over');
    assert.equal(context.ctx.imageSmoothingEnabled, true);
  }
  assert.equal(canvasCount(), initialCanvases);
  assert.ok(context.PIXEL_LIGHT_SOURCES[context.MINAS_MAP_ID].some(light => light.id === 'portal'));
  assert.equal(context.PIXEL_LIGHT_SOURCES[context.COSTA_MAP_ID].length, 5); // r154 fogueira/Maren/escada/portal/placa
});

test('cintilação é reprodutível e as preferências estabilizam e limitam a emissão', () => {
  const { context, evaluate, calls } = lightingVM();
  function draw(tick) {
    context.tick = tick;
    calls.length = 0;
    evaluate('drawPixelLighting()');
    return calls.slice();
  }
  assert.deepEqual(draw(20), draw(20));
  assert.notDeepEqual(draw(20), draw(40));
  context.prefReduceMotion = true;
  assert.deepEqual(draw(20), draw(40));
  context.prefReduceMotion = false;
  context.prefReduceFlash = true;
  assert.deepEqual(draw(20), draw(40));
  const additive = calls.filter(call => call[0] === 'world' && call[3] === 'lighter');
  assert.equal(additive.length, 1);
  assert.equal(additive[0][2], 0.16);

  // Mover a câmera dentro da mesma célula não move a grade no mundo.
  context.CAM.rx = 0;
  const atOrigin = draw(20);
  context.CAM.rx = 1;
  assert.deepEqual(draw(20), atOrigin);
});

test('preferência A/B inicia ligada, persiste fora do save e funciona sem armazenamento', () => {
  const file = 'game/arte/08-efeitos-e-acessibilidade.js';
  const from = '    var prefPixelLight';
  const until = '    /* Fase 5:';
  const storage = new Map();
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  const first = gameVM({ window: { localStorage } });
  first.load(file, from, until);
  assert.equal(first.evaluate('prefPixelLight'), true);
  first.evaluate('setPixelLight(false)');
  assert.deepEqual([...storage], [['aldenor.luz.aprimorada', '0']]);
  const reopened = gameVM({ window: { localStorage } });
  reopened.load(file, from, until);
  assert.equal(reopened.evaluate('prefPixelLight'), false);
  const blocked = gameVM({ window: {} });
  blocked.load(file, from, until);
  assert.equal(blocked.evaluate('prefPixelLight'), true);
  assert.equal(blocked.evaluate('setPixelLight(false); prefPixelLight'), false);
});
