'use strict';
/*
 * Laboratório de Arte do Aldenor (fase 13 do pipeline de arte).
 * Bancada isolada: nada aqui é importado pelo jogo nem pelo build.
 * A primeira metade são funções puras (testáveis em Node); a segunda é a
 * interface, que só roda no navegador.
 */

/* ============================ funções puras ============================ */

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;

function slug(texto) {
  const semAcentos = [...String(texto || 'asset').normalize('NFD')]
    .filter(ch => ch.codePointAt(0) < 0x300 || ch.codePointAt(0) > 0x36f)
    .join('');
  return semAcentos
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'asset';
}

function hexValido(cor) {
  if (typeof cor !== 'string') return null;
  const m = cor.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return '#' + h.slice(0, 6);
}

/*
 * Resolve o caminho de um asset do manifesto para uma URL relativa ao lab
 * (tools/art-lab/). Convenções aceitas, nesta ordem:
 *   http(s):/data:/blob:  -> intacto
 *   /assets/...           -> ../../assets/... (relativo à raiz do repo)
 *   assets/... tools/... dist/... -> ../../ + caminho
 *   ../sprites/x.png      -> relativo a assets/manifests/ => ../../assets/sprites/x.png
 *   sprites/x.png, x.png  -> ../../assets/sprites/x.png
 *   ./x.png               -> relativo ao próprio lab (amostras locais)
 */
function resolveAssetPath(caminho) {
  if (!caminho || typeof caminho !== 'string') return null;
  const p = caminho.trim();
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  if (p.startsWith('./')) return p;
  if (p.startsWith('/')) return '../..' + p;
  if (/^(assets|tools|dist|src)\//.test(p)) return '../../' + p;
  if (p.startsWith('../')) return '../../assets/' + p.replace(/^(\.\.\/)+/, '');
  return '../../assets/' + p;
}

function inferirTipo(bruto, caminho) {
  const declarado = String(bruto.type || bruto.kind || bruto.category || bruto.tipo || '').toLowerCase();
  const mapa = {
    tile: 'tile', tileset: 'tile', terreno: 'tile',
    sprite: 'sprite', personagem: 'sprite', character: 'sprite', mob: 'sprite', npc: 'sprite',
    icon: 'icone', icone: 'icone', 'ícone': 'icone', item: 'icone',
    atlas: 'atlas', sheet: 'sprite', spritesheet: 'sprite',
    ui: 'ui', interface: 'ui', vfx: 'vfx', efeito: 'vfx', particula: 'vfx',
    background: 'cenario', cenario: 'cenario', 'cenário': 'cenario',
    palette: 'paleta', paleta: 'paleta',
  };
  if (mapa[declarado]) return mapa[declarado];
  if (bruto.layer === 'ground') return 'tile';
  if (bruto.layer === 'overhead' || bruto.layer === 'decor') return 'vfx';
  const p = String(caminho || '').toLowerCase();
  if (/tile|terreno|chao|chão/.test(p)) return 'tile';
  if (/icon|icone|ícone|item/.test(p)) return 'icone';
  if (/atlas/.test(p)) return 'atlas';
  if (/vfx|efeito|particula/.test(p)) return 'vfx';
  if (/ui|interface|hud/.test(p)) return 'ui';
  if (/cenario|cenário|background|fundo/.test(p)) return 'cenario';
  return declarado || 'sprite';
}

function normalizarAnimacoes(bruto) {
  const fonte = bruto.animations || bruto.animacoes || bruto.anims;
  const saida = {};
  if (!fonte) return saida;
  const entradas = Array.isArray(fonte)
    ? fonte.map(a => [a && (a.name || a.nome || a.id), a])
    : Object.entries(fonte);
  for (const [nome, anim] of entradas) {
    if (!nome || !anim) continue;
    const framesBrutos = Array.isArray(anim) ? anim : (anim.frames || anim.quadros || []);
    const frames = framesBrutos.map(f => {
      if (typeof f === 'number') return f;
      if (f && typeof f === 'object') {
        if (typeof f.index === 'number') return f.index;
        if (typeof f.frame === 'number') return f.frame;
        return { x: f.x || 0, y: f.y || 0, w: f.w || f.width || 0, h: f.h || f.height || 0 };
      }
      return null;
    }).filter(f => f !== null);
    saida[String(nome)] = {
      frames,
      fps: Number((anim && (anim.fps || anim.frameRate))) || 8,
      loop: !anim || anim.loop !== false,
    };
  }
  return saida;
}

/* Âncora/colisão: aceita fração (0..1) ou pixels (convertidos se houver dimensão). */
function normalizarPonto(ponto, largura, altura, padrao) {
  if (!ponto || typeof ponto !== 'object') return { ...padrao };
  let x = Number(Array.isArray(ponto) ? ponto[0] : ponto.x);
  let y = Number(Array.isArray(ponto) ? ponto[1] : ponto.y);
  if (!Number.isFinite(x)) x = padrao.x;
  if (!Number.isFinite(y)) y = padrao.y;
  if (x > 1 && largura) x /= largura;
  if (y > 1 && altura) y /= altura;
  return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
}

function normalizarRetangulo(ret, largura, altura, padrao) {
  if (!ret || typeof ret !== 'object') return { ...padrao };
  let { x, y } = ret;
  let w = ret.w !== undefined ? ret.w : ret.width;
  let h = ret.h !== undefined ? ret.h : ret.height;
  x = Number(x); y = Number(y); w = Number(w); h = Number(h);
  if (![x, y, w, h].every(Number.isFinite)) return { ...padrao };
  if ((x > 1 || w > 1) && largura) { x /= largura; w /= largura; }
  if ((y > 1 || h > 1) && altura) { y /= altura; h /= altura; }
  return {
    x: clamp(x, 0, 1), y: clamp(y, 0, 1),
    w: clamp(w, 0.01, 1), h: clamp(h, 0.01, 1),
  };
}

function normalizarAsset(bruto, indice) {
  const b = (bruto && typeof bruto === 'object') ? bruto : {};
  const caminho = b.sprite || b.path || b.src || b.file || b.arquivo ||
    (b.url && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(b.url) ? b.url : null);
  const nome = b.name || b.nome || b.id ||
    (caminho ? caminho.split('/').pop().replace(/\.[a-z0-9]+$/i, '') : `asset-${indice + 1}`);
  const dims = (b.dimensions && typeof b.dimensions === 'object') ? b.dimensions
    : (b.resolution && typeof b.resolution === 'object') ? b.resolution : {};
  const largura = Number(b.width || b.largura || dims.w || dims.width) || null;
  const altura = Number(b.height || b.altura || dims.h || dims.height) || null;
  const frame = (b.frame && typeof b.frame === 'object') ? b.frame : {};
  const paletaBruta = b.palette || b.paleta || b.colors || b.cores || [];
  return {
    id: String(b.id || slug(nome)),
    name: String(nome),
    type: inferirTipo(b, caminho),
    path: caminho,
    url: resolveAssetPath(caminho),
    width: largura,
    height: altura,
    frameWidth: Number(b.frameWidth || frame.width || frame.w) || largura,
    frameHeight: Number(b.frameHeight || frame.height || frame.h) || altura,
    cols: Number(b.cols || b.columns || b.colunas) || null,
    rows: Number(b.rows || b.linhas) || null,
    frameCount: Number(b.frameCount || b.frames && !Array.isArray(b.frames) && b.frames) || null,
    animations: normalizarAnimacoes(b),
    palette: (Array.isArray(paletaBruta) ? paletaBruta : Object.values(paletaBruta))
      .map(hexValido).filter(Boolean),
    anchor: normalizarPonto(b.anchor || b.ancora, largura, altura, { x: 0.5, y: 1 }),
    collision: normalizarRetangulo(b.collision || b.colisao || b.hitbox, largura, altura,
      { x: 0.25, y: 0.6, w: 0.5, h: 0.4 }),
    biome: b.biome || b.bioma || b.region || b.regiao || null,
    variant: b.variant || b.variante || b.art || null,
    atlas: b.atlas || null,
    atlasUrl: resolveAssetPath(typeof b.atlas === 'string' ? b.atlas : null),
    layers: Array.isArray(b.layers || b.camadas) ? (b.layers || b.camadas) : [],
    tags: Array.isArray(b.tags) ? b.tags.map(String) : [],
    sample: Boolean(b.sample),
    raw: b,
  };
}

/*
 * Aceita os formatos plausíveis de assets/manifests/assets.json:
 * lista pura, {assets|entries|items|files:[...]}, ou mapa id -> asset.
 * Paletas e atlas de topo são preservados quando existirem.
 */
function normalizarManifesto(bruto) {
  let lista = [];
  let paletas = [];
  let atlas = [];
  let meta = {};
  if (Array.isArray(bruto)) {
    lista = bruto;
  } else if (bruto && typeof bruto === 'object') {
    meta = { version: bruto.version || null, generatedAt: bruto.generatedAt || null };
    paletas = bruto.palettes || bruto.paletas || [];
    atlas = bruto.atlases || bruto.atlas || [];
    const chave = ['assets', 'entries', 'items', 'files', 'sprites'].find(k => Array.isArray(bruto[k]));
    if (chave) lista = bruto[chave];
    else {
      lista = Object.entries(bruto)
        .filter(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) &&
          !['palettes', 'paletas', 'atlases', 'atlas', 'meta'].includes(k))
        .map(([id, v]) => ({ id, ...v }));
    }
  }
  return {
    assets: lista.map((a, i) => normalizarAsset(a, i)),
    palettes: Array.isArray(paletas) ? paletas : Object.values(paletas),
    atlases: Array.isArray(atlas) ? atlas : [atlas].filter(Boolean),
    meta,
  };
}

/* Frames de um atlas JSON: TexturePacker ({frames:{nome:{frame:{x,y,w,h}}}}),
   lista de retângulos, ou mapa nome -> retângulo. */
function normalizarAtlas(bruto) {
  const frames = [];
  const fonte = bruto && bruto.frames !== undefined ? bruto.frames : bruto;
  const empurrar = (nome, r) => {
    if (!r || typeof r !== 'object') return;
    const f = r.frame && typeof r.frame === 'object' ? r.frame : r;
    const w = Number(f.w !== undefined ? f.w : f.width);
    const h = Number(f.h !== undefined ? f.h : f.height);
    if (!(w > 0 && h > 0)) return;
    frames.push({ name: String(nome), x: Number(f.x) || 0, y: Number(f.y) || 0, w, h });
  };
  if (Array.isArray(fonte)) fonte.forEach((f, i) => empurrar(f.name || f.filename || i, f));
  else if (fonte && typeof fonte === 'object') {
    Object.entries(fonte).forEach(([nome, f]) => empurrar(nome, f));
  }
  return frames;
}

function frameRect(asset, indice, larguraImagem, alturaImagem) {
  const fw = asset.frameWidth || larguraImagem;
  const fh = asset.frameHeight || alturaImagem;
  const cols = asset.cols || Math.max(1, Math.floor(larguraImagem / fw) || 1);
  const col = ((indice % cols) + cols) % cols;
  const row = Math.floor(indice / cols);
  return { x: col * fw, y: row * fh, w: fw, h: fh, cols };
}

function totalFrames(asset, larguraImagem, alturaImagem) {
  if (asset.frameCount) return asset.frameCount;
  const fw = asset.frameWidth || larguraImagem;
  const fh = asset.frameHeight || alturaImagem;
  if (!fw || !fh || !larguraImagem || !alturaImagem) return 1;
  return Math.max(1, Math.floor(larguraImagem / fw) * Math.floor(alturaImagem / fh));
}

/* Posição (0..n-1) da animação num instante, nos modos loop/pingpong/once. */
function posicaoAnimacao(total, fps, decorridoMs, modo) {
  if (total <= 1) return 0;
  const passo = Math.floor((decorridoMs / 1000) * Math.max(0.1, fps));
  if (modo === 'once') return Math.min(total - 1, passo);
  if (modo === 'pingpong') {
    /* vai-e-volta com pausa nos extremos: 0,1,2,3,3,2,1,0,0,... */
    const ciclo = total * 2;
    const p = passo % ciclo;
    return p < total ? p : ciclo - 1 - p;
  }
  return passo % total;
}

/* Roteiro de cor do dia: tintura ambiente interpolada por hora (0..24). */
const ROTEIRO_DIA = [
  { h: 0, rotulo: 'madrugada', rgb: [38, 44, 78], a: 0.42, ceu: ['#10142b', '#232a4a'] },
  { h: 5.5, rotulo: 'amanhecer', rgb: [120, 92, 96], a: 0.30, ceu: ['#3a3350', '#8a5f52'] },
  { h: 7.5, rotulo: 'manhã', rgb: [255, 214, 160], a: 0.08, ceu: ['#7fa8c4', '#d9c9a3'] },
  { h: 12, rotulo: 'meio-dia', rgb: [255, 240, 214], a: 0.03, ceu: ['#8fc0dc', '#e6d9b8'] },
  { h: 17, rotulo: 'tarde', rgb: [255, 196, 128], a: 0.10, ceu: ['#7d9db8', '#dcb98a'] },
  { h: 18.5, rotulo: 'entardecer', rgb: [214, 118, 62], a: 0.26, ceu: ['#4a3a5c', '#c46a3e'] },
  { h: 20, rotulo: 'anoitecer', rgb: [70, 66, 110], a: 0.36, ceu: ['#1c2140', '#4a3a52'] },
  { h: 22, rotulo: 'noite', rgb: [34, 40, 76], a: 0.44, ceu: ['#0d1024', '#1e2444'] },
  { h: 24, rotulo: 'madrugada', rgb: [38, 44, 78], a: 0.42, ceu: ['#10142b', '#232a4a'] },
];

function ambientePorHora(hora, luaSangrenta) {
  const h = ((hora % 24) + 24) % 24;
  let i = 0;
  while (i < ROTEIRO_DIA.length - 2 && ROTEIRO_DIA[i + 1].h <= h) i++;
  const a = ROTEIRO_DIA[i];
  const b = ROTEIRO_DIA[i + 1];
  const t = clamp((h - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const rgb = a.rgb.map((v, k) => Math.round(lerp(v, b.rgb[k], t)));
  const base = {
    rotulo: t < 0.5 ? a.rotulo : b.rotulo,
    rgb,
    alpha: Number(lerp(a.a, b.a, t).toFixed(3)),
    ceu: t < 0.5 ? a.ceu : b.ceu,
  };
  if (luaSangrenta) {
    return {
      rotulo: 'Lua Sangrenta',
      rgb: [148, 32, 38],
      alpha: Math.max(base.alpha, 0.34),
      ceu: ['#1c0a12', '#4a1420'],
    };
  }
  return base;
}

/* URLs A/B/C/Signature preservando os demais parâmetros da base. */
function urlsComparacao(base) {
  const variantes = ['baseline', 'pro', 'hybrid', 'signature'];
  const limpa = String(base || '../../dist/index.html').trim() || '../../dist/index.html';
  const [caminho, query] = limpa.split('?');
  const params = new URLSearchParams(query || '');
  const saida = {};
  for (const v of variantes) {
    params.set('art', v);
    saida[v] = `${caminho}?${params.toString()}`;
  }
  return saida;
}

/* Paleta a partir de pixels RGBA (ImageData.data ou equivalente). */
function paletaDePixels(dados, maximo = 16) {
  const contagem = new Map();
  for (let i = 0; i + 3 < dados.length; i += 4) {
    if (dados[i + 3] < 128) continue;
    const hex = '#' + [dados[i], dados[i + 1], dados[i + 2]]
      .map(v => v.toString(16).padStart(2, '0')).join('');
    contagem.set(hex, (contagem.get(hex) || 0) + 1);
  }
  return [...contagem.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maximo)
    .map(([hex, n]) => ({ hex, n }));
}

/* Diferença média (0..1) entre duas bordas de tile: 0 = costura perfeita. */
function pontuarCostura(bordaA, bordaB) {
  const n = Math.min(bordaA.length, bordaB.length);
  if (!n) return null;
  let soma = 0;
  for (let i = 0; i < n; i++) {
    const a = bordaA[i]; const b = bordaB[i];
    soma += (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / (3 * 255);
  }
  return Number((soma / n).toFixed(4));
}

function filtrarAssets(assets, filtro) {
  const q = slug(filtro.query || '');
  return assets.filter(a => {
    if (filtro.type && a.type !== filtro.type) return false;
    if (filtro.biome && a.biome !== filtro.biome) return false;
    if (filtro.variant && a.variant !== filtro.variant) return false;
    if (!q) return true;
    const texto = slug([a.id, a.name, a.type, a.biome || '', a.variant || '', ...a.tags].join(' '));
    return texto.includes(q);
  });
}

/* ===================== catálogo de amostra (fallback) =====================
 * Sprites 16×16 desenhados por mapa de pixels, para a bancada funcionar
 * mesmo sem assets/manifests/assets.json. Nunca entram no jogo. */

const VAZIO16 = '................';
const repetirLinhas = (padrao, total) =>
  Array.from({ length: total }, (_, i) => padrao[i % padrao.length]);

const HEROI_BASE = [
  VAZIO16,
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hssssssh....',
  '....ses..ses....',
  '....ssssssss....',
  '.....ssssss.....',
  '...tttttttttt...',
  '..stttttttttts..',
  '..stttbbbbtttw..',
  '...tttttttttt...',
  '....pppppppp....',
  '....pppppppp....',
];
const HEROI_PERNAS = [
  ['....ppp..ppp....', '....ppp..ppp....', '...oooo..oooo...'],
  ['.....pppppp.....', '....ppp..ppp....', '...oooo...oooo..'],
  ['....ppp..ppp....', '...ppp....ppp...', '..oooo....oooo..'],
  ['.....pppppp.....', '....ppp..ppp....', '..oooo...oooo...'],
];

const AMOSTRAS = [
  {
    id: 'amostra-heroi', name: 'Herói (amostra)', type: 'sprite', biome: 'pedraverde',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 4,
    legend: { h: '#6b4423', s: '#e8b88a', e: '#241a12', t: '#3f6b4f', b: '#b08d57', p: '#4a3a2c', o: '#2e2118', w: '#e8e0cc' },
    framesPixels: HEROI_PERNAS.map(pernas => [...HEROI_BASE, ...pernas]),
    animations: {
      idle: { frames: [0, 1], fps: 2 },
      andar: { frames: [0, 1, 2, 3], fps: 8 },
      ataque: { frames: [0, 2], fps: 6 },
    },
    anchor: { x: 0.5, y: 1 }, collision: { x: 0.31, y: 0.62, w: 0.38, h: 0.38 },
    tags: ['amostra', 'personagem'],
  },
  {
    id: 'amostra-slime', name: 'Slime (amostra)', type: 'sprite', biome: 'pedraverde',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 2,
    legend: { g: '#7fae6d', d: '#4c7a3f', e: '#1e2b18' },
    framesPixels: [
      [...Array(7).fill(VAZIO16),
        '.....gggggg.....', '...gggggggggg...', '..gggggggggggg..',
        '..ggeeggggeegg..', '..gggggggggggg..', '.gggggggggggggg.',
        '.ggdggggggggdgg.', '..dddddddddddd..', VAZIO16],
      [...Array(9).fill(VAZIO16),
        '...gggggggggg...', '..gggggggggggg..', '.ggeeggggggeegg.',
        '.gggggggggggggg.', 'ggdggggggggggdgg', '.dddddddddddddd.', VAZIO16],
    ],
    animations: { idle: { frames: [0, 1], fps: 3 }, pulo: { frames: [1, 0], fps: 6 } },
    anchor: { x: 0.5, y: 0.94 }, collision: { x: 0.12, y: 0.56, w: 0.76, h: 0.38 },
    tags: ['amostra', 'mob'],
  },
  {
    id: 'amostra-tile-grama', name: 'Tile grama (amostra)', type: 'tile', biome: 'pedraverde',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 1,
    legend: { g: '#5d8a4a', d: '#42663a', l: '#8fbc72' },
    framesPixels: [repetirLinhas([
      'ggglggggdggggggg', 'ggggggggggglgggg',
      'gdggggglgggggdgg', 'ggggdggggggggglg',
    ], 16)],
    anchor: { x: 0.5, y: 0.5 }, collision: { x: 0, y: 0, w: 1, h: 1 },
    tags: ['amostra', 'terreno'],
  },
  {
    id: 'amostra-tile-pedra', name: 'Tile pedra (amostra)', type: 'tile', biome: 'minas-de-brasa',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 1,
    legend: { g: '#6e6259', d: '#4a4038', l: '#96887a' },
    framesPixels: [repetirLinhas([
      'ggggggggdggggggg', 'gllgggggdggglggg',
      'dddddddddddddddd', 'ggggdgggggggglgg',
      'ggglggggdggggggg', 'ggggggggdggglggg',
      'dddddddddddddddd', 'gglgggggdggggggg',
    ], 16)],
    anchor: { x: 0.5, y: 0.5 }, collision: { x: 0, y: 0, w: 1, h: 1 },
    tags: ['amostra', 'terreno'],
  },
  {
    id: 'amostra-arvore', name: 'Árvore (amostra)', type: 'cenario', biome: 'pedraverde',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 1,
    legend: { g: '#4c7a3f', d: '#33542c', l: '#7fae6d', t: '#5a4030' },
    framesPixels: [[
      '.....gggggg.....', '...gggggggggg...', '..ggglggggdggg..',
      '.gggggggggggggg.', '.gglgggggdggggg.', '..gggggggggggg..',
      '...ggdggggglg...', '....gggggggg....', '.......tt.......',
      '.......tt.......', '......tttt......', '.......tt.......',
      '......tttt......', '.....tttttt.....', '....dddddddd....', VAZIO16,
    ]],
    anchor: { x: 0.5, y: 0.94 }, collision: { x: 0.38, y: 0.62, w: 0.25, h: 0.31 },
    tags: ['amostra', 'decoracao'],
  },
  {
    id: 'amostra-espada', name: 'Espada (amostra)', type: 'icone', biome: null,
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 1,
    legend: { w: '#e8e0cc', g: '#b08d57', b: '#5a4030' },
    framesPixels: [[
      '..............ww', '.............www', '............ww..',
      '...........ww...', '..........ww....', '.........ww.....',
      '........ww......', '.......ww.......', '......ww........',
      '.....ww.........', '....gwwg........', '...g.ww.g.......',
      '....bb..........', '...bb...........', '..bb............',
      '.bb.............',
    ]],
    anchor: { x: 0.5, y: 0.5 }, collision: { x: 0.06, y: 0.06, w: 0.88, h: 0.88 },
    tags: ['amostra', 'item'],
  },
  {
    id: 'amostra-portal', name: 'Portal (amostra)', type: 'vfx', biome: 'costa-do-naufragio',
    variant: 'sample', sample: true, frameWidth: 16, frameHeight: 16, cols: 2,
    legend: { v: '#7a5fa8', c: '#c9b8e8', s: '#ffffff' },
    framesPixels: [
      [VAZIO16, VAZIO16,
        '.....vvvvvv.....', '...vvvvvvvvvv...', '..vvvccccccvvv..',
        '..vvccccccccvv..', '.vvcccsscccccvv.', '.vvccccccccccvv.',
        '.vvccccssccccvv.', '.vvccccccccccvv.', '..vvccccccccvv..',
        '..vvvccccccvvv..', '...vvvvvvvvvv...', '.....vvvvvv.....',
        VAZIO16, VAZIO16],
      [VAZIO16, VAZIO16,
        '.....vvvvvv.....', '...vvvvvvvvvv...', '..vvvccccccvvv..',
        '..vvcccsscccvv..', '.vvccccccccccvv.', '.vvccccssccccvv.',
        '.vvccccccccccvv.', '.vvcccsscccccvv.', '..vvccccccccvv..',
        '..vvvccccccvvv..', '...vvvvvvvvvv...', '.....vvvvvv.....',
        VAZIO16, VAZIO16],
    ],
    animations: { girar: { frames: [0, 1], fps: 4 } },
    anchor: { x: 0.5, y: 0.88 }, collision: { x: 0.19, y: 0.19, w: 0.62, h: 0.69 },
    tags: ['amostra', 'efeito'],
  },
];

function catalogoAmostra() {
  return AMOSTRAS.map((a, i) => {
    const normalizado = normalizarAsset(a, i);
    normalizado.palette = [...new Set(Object.values(a.legend))];
    normalizado.legend = a.legend;
    normalizado.framesPixels = a.framesPixels;
    normalizado.width = a.frameWidth * a.framesPixels.length;
    normalizado.height = a.frameHeight;
    normalizado.frameCount = a.framesPixels.length;
    return normalizado;
  });
}

/*
 * Monta o catálogo gerado (catalog.json). Sem manifesto (ou manifesto
 * vazio/ilegível) cai para a amostra, marcado com fallback:true.
 * Saída determinística: sem carimbo de tempo.
 */
function montarCatalogo(manifestoBruto, fonte) {
  const normalizado = manifestoBruto ? normalizarManifesto(manifestoBruto) : null;
  if (!normalizado || !normalizado.assets.length) {
    const assets = catalogoAmostra().map(({ framesPixels, legend, raw, ...resto }) => resto);
    return {
      schema: 'aldenor-art-lab-catalog/1',
      generatedFrom: fonte || null,
      fallback: true,
      count: assets.length,
      assets,
      palettes: [],
      atlases: [],
    };
  }
  return {
    schema: 'aldenor-art-lab-catalog/1',
    generatedFrom: fonte || 'assets/manifests/assets.json',
    fallback: false,
    count: normalizado.assets.length,
    assets: normalizado.assets.map(({ raw, ...resto }) => resto),
    palettes: normalizado.palettes,
    atlases: normalizado.atlases,
  };
}

const ArtLab = {
  clamp, slug, hexValido, resolveAssetPath, inferirTipo,
  normalizarAsset, normalizarManifesto, normalizarAtlas,
  frameRect, totalFrames, posicaoAnimacao, ambientePorHora,
  urlsComparacao, paletaDePixels, pontuarCostura, filtrarAssets,
  catalogoAmostra, montarCatalogo, AMOSTRAS,
};

if (typeof module !== 'undefined' && module.exports) module.exports = ArtLab;
if (typeof window !== 'undefined') window.ArtLab = ArtLab;

/* ============================ interface (navegador) ============================ */

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const estado = {
    assets: [], selecionado: null, imagem: null, imagemOk: false,
    modo: 'cena', zoom: 6, panX: 0, panY: 0,
    tocando: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    animacao: '', animInicio: performance.now(), frameManual: 0,
    hora: 10, luaSangrenta: false, clima: '', fundo: 'ceu',
    camadas: { tiles: true, sombra: true, sprite: true, luz: true, ambiente: true, clima: true, grid: true, colisao: true, ancora: true },
    grid: 8, qualidade: 'pixel', escalaInteira: true, stress: false, onion: false,
    tileRep: 6, tileMix: 0.5, tileB: null, imagemTileB: null,
    atlasFrames: [], fixado: null, ultimoDesenho: null,
    temposFrame: [], ultimoTick: performance.now(),
  };
  const cacheImagens = new Map();

  /* ---------- imagens: amostra procedural ou arquivo do manifesto ---------- */
  function folhaDaAmostra(asset) {
    const fw = asset.frameWidth; const fh = asset.frameHeight;
    const c = document.createElement('canvas');
    c.width = fw * asset.framesPixels.length; c.height = fh;
    const ctx = c.getContext('2d');
    asset.framesPixels.forEach((linhas, f) => {
      linhas.forEach((linha, y) => {
        [...linha.padEnd(fw, '.')].forEach((ch, x) => {
          const cor = asset.legend[ch];
          if (!cor) return;
          ctx.fillStyle = cor;
          ctx.fillRect(f * fw + x, y, 1, 1);
        });
      });
    });
    return c;
  }

  function carregarImagem(asset) {
    if (!asset) return Promise.resolve(null);
    if (cacheImagens.has(asset.id)) return cacheImagens.get(asset.id);
    const promessa = new Promise(resolve => {
      if (asset.framesPixels) { resolve(folhaDaAmostra(asset)); return; }
      if (!asset.url) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = asset.url;
    });
    cacheImagens.set(asset.id, promessa);
    return promessa;
  }

  const larguraImg = () => estado.imagem ? (estado.imagem.naturalWidth || estado.imagem.width) : 0;
  const alturaImg = () => estado.imagem ? (estado.imagem.naturalHeight || estado.imagem.height) : 0;

  function frameAtual(agora) {
    const a = estado.selecionado;
    if (!a || !estado.imagemOk) return 0;
    const anim = estado.animacao ? a.animations[estado.animacao] : null;
    const total = anim ? anim.frames.length : totalFrames(a, larguraImg(), alturaImg());
    if (!estado.tocando) return clamp(estado.frameManual, 0, Math.max(0, total - 1));
    const fps = Number($('anim-fps').value) || (anim && anim.fps) || 8;
    const pos = posicaoAnimacao(total, fps, agora - estado.animInicio, $('anim-modo').value);
    return pos;
  }

  function retanguloFrame(posicao) {
    const a = estado.selecionado;
    const anim = estado.animacao ? a.animations[estado.animacao] : null;
    const entrada = anim ? anim.frames[posicao] : posicao;
    if (entrada && typeof entrada === 'object') return entrada;
    return frameRect(a, entrada || 0, larguraImg(), alturaImg());
  }

  /* ---------- catálogo ---------- */
  function preencherFiltro(id, valores) {
    const sel = $(id);
    const atual = sel.value;
    sel.innerHTML = '<option value="">todos</option>' +
      valores.map(v => `<option value="${v}">${v}</option>`).join('');
    sel.value = valores.includes(atual) ? atual : '';
  }

  function renderizarCatalogo() {
    const filtrados = filtrarAssets(estado.assets, {
      query: $('busca').value,
      type: $('filtro-tipo').value,
      biome: $('filtro-bioma').value,
      variant: $('filtro-variante').value,
    });
    $('catalogo-resumo').textContent =
      `${filtrados.length} de ${estado.assets.length} assets`;
    const lista = $('lista-assets');
    lista.innerHTML = '';
    for (const asset of filtrados) {
      const li = document.createElement('li');
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.setAttribute('aria-current', estado.selecionado && asset.id === estado.selecionado.id ? 'true' : 'false');
      if (asset.framesPixels) {
        const mini = document.createElement('canvas');
        mini.width = asset.frameWidth; mini.height = asset.frameHeight;
        const folha = folhaDaAmostra(asset);
        mini.getContext('2d').drawImage(folha, 0, 0, asset.frameWidth, asset.frameHeight, 0, 0, asset.frameWidth, asset.frameHeight);
        botao.appendChild(mini);
      } else if (asset.url) {
        const img = document.createElement('img');
        img.alt = ''; img.loading = 'lazy'; img.src = asset.url;
        img.onerror = () => img.remove();
        botao.appendChild(img);
      }
      const texto = document.createElement('span');
      const nome = document.createElement('span');
      nome.className = 'nome'; nome.textContent = asset.name;
      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = [asset.type, asset.biome, asset.variant,
        asset.frameWidth ? `${asset.frameWidth}×${asset.frameHeight}` : null]
        .filter(Boolean).join(' · ');
      texto.append(nome, meta);
      botao.appendChild(texto);
      botao.addEventListener('click', () => selecionar(asset));
      li.appendChild(botao);
      lista.appendChild(li);
    }
    const tileB = $('tile-b');
    const tileBAnterior = tileB.value;
    const tiles = estado.assets.filter(a => a.type === 'tile');
    tileB.innerHTML = tiles.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
    if (tiles.some(a => a.id === tileBAnterior)) tileB.value = tileBAnterior;
    else if (tiles.length) tileB.value = tiles[tiles.length - 1].id;
    atualizarTileB();
  }

  async function atualizarTileB() {
    const asset = estado.assets.find(a => a.id === $('tile-b').value) || null;
    estado.tileB = asset;
    estado.imagemTileB = asset ? await carregarImagem(asset) : null;
  }

  function definirCatalogo(assets, fonte) {
    estado.assets = assets;
    $('fonte-catalogo').textContent = fonte;
    preencherFiltro('filtro-tipo', [...new Set(assets.map(a => a.type))].sort());
    preencherFiltro('filtro-bioma', [...new Set(assets.map(a => a.biome).filter(Boolean))].sort());
    preencherFiltro('filtro-variante', [...new Set(assets.map(a => a.variant).filter(Boolean))].sort());
    renderizarCatalogo();
    if (assets.length) selecionar(assets.find(a => a.type === 'sprite') || assets[0]);
  }

  async function carregarCatalogo() {
    $('fonte-catalogo').textContent = 'carregando…';
    try {
      const r = await fetch('../../assets/manifests/assets.json', { cache: 'no-store' });
      if (r.ok) {
        const manifesto = await r.json();
        const { assets } = normalizarManifesto(manifesto);
        if (assets.length) {
          definirCatalogo(assets, 'assets/manifests/assets.json (ao vivo)');
          return;
        }
      }
    } catch (e) { /* sem manifesto: tenta o catálogo gerado */ }
    try {
      const r = await fetch('catalog.json', { cache: 'no-store' });
      if (r.ok) {
        const catalogo = await r.json();
        if (!catalogo.fallback && Array.isArray(catalogo.assets) && catalogo.assets.length) {
          definirCatalogo(catalogo.assets.map((a, i) => normalizarAsset(a, i)),
            'catalog.json gerado do manifesto');
          return;
        }
      }
    } catch (e) { /* cai para a amostra embutida */ }
    definirCatalogo(catalogoAmostra(), 'amostra embutida (sem manifesto ainda)');
  }

  /* ---------- seleção e controles ---------- */
  function mostrarPaleta(cores) {
    const caixa = $('paleta');
    caixa.innerHTML = '';
    for (const cor of cores) {
      const hex = typeof cor === 'string' ? cor : cor.hex;
      const b = document.createElement('button');
      b.type = 'button';
      b.style.background = hex;
      b.title = `Copiar ${hex}`;
      b.innerHTML = `<span>${hex}</span>`;
      b.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText(hex);
        b.title = `Copiado: ${hex}`;
      });
      caixa.appendChild(b);
    }
    if (!cores.length) caixa.innerHTML = '<span class="nota">Sem paleta declarada — extraia da imagem.</span>';
  }

  function sincronizarColisaoAncora() {
    const ler = id => Number($(id).value) / 100;
    const a = estado.selecionado;
    if (a) {
      a.collision = { x: ler('col-x'), y: ler('col-y'), w: ler('col-w'), h: ler('col-h') };
      a.anchor = { x: ler('anc-x'), y: ler('anc-y') };
    }
    $('col-anc-resumo').textContent = a
      ? `colisão ${Math.round(a.collision.x * 100)},${Math.round(a.collision.y * 100)} ` +
        `${Math.round(a.collision.w * 100)}×${Math.round(a.collision.h * 100)}% · ` +
        `âncora ${Math.round(a.anchor.x * 100)},${Math.round(a.anchor.y * 100)}%`
      : '';
  }

  async function selecionar(asset) {
    estado.selecionado = asset;
    estado.panX = 0; estado.panY = 0; estado.fixado = null;
    estado.atlasFrames = [];
    $('lista-atlas').innerHTML = '';
    $('asset-nome').textContent = asset.name;
    $('asset-meta').textContent = [asset.id, asset.type, asset.biome, asset.variant, asset.path]
      .filter(Boolean).join(' · ');
    $('json-bruto').textContent = JSON.stringify(asset.raw || asset, null, 2);
    const animSel = $('animacao');
    const nomes = Object.keys(asset.animations || {});
    animSel.innerHTML = '<option value="">(folha inteira)</option>' +
      nomes.map(n => `<option value="${n}">${n}</option>`).join('');
    estado.animacao = nomes.includes('andar') ? 'andar' : (nomes[0] || '');
    animSel.value = estado.animacao;
    if (estado.animacao) $('anim-fps').value = asset.animations[estado.animacao].fps;
    $('anim-fps-valor').textContent = $('anim-fps').value;
    $('frame-w').value = asset.frameWidth || '';
    $('frame-h').value = asset.frameHeight || '';
    $('sheet-cols').value = asset.cols || '';
    const pct = v => Math.round(v * 100);
    $('col-x').value = pct(asset.collision.x); $('col-y').value = pct(asset.collision.y);
    $('col-w').value = pct(asset.collision.w); $('col-h').value = pct(asset.collision.h);
    $('anc-x').value = pct(asset.anchor.x); $('anc-y').value = pct(asset.anchor.y);
    sincronizarColisaoAncora();
    mostrarPaleta(asset.palette || []);
    estado.imagem = await carregarImagem(asset);
    estado.imagemOk = Boolean(estado.imagem);
    $('palco-vazio').hidden = estado.imagemOk;
    if (estado.imagemOk) {
      if (!asset.frameWidth) { asset.frameWidth = larguraImg(); $('frame-w').value = asset.frameWidth; }
      if (!asset.frameHeight) { asset.frameHeight = alturaImg(); $('frame-h').value = asset.frameHeight; }
      atualizarFaixaFrame();
      ajustarZoom();
      atualizarCostura();
    }
    renderizarCatalogo();
  }

  function atualizarFaixaFrame() {
    const a = estado.selecionado;
    if (!a) return;
    const anim = estado.animacao ? a.animations[estado.animacao] : null;
    const total = anim ? anim.frames.length : totalFrames(a, larguraImg(), alturaImg());
    $('frame').max = Math.max(0, total - 1);
  }

  function ajustarZoom() {
    const palco = $('palco');
    const a = estado.selecionado;
    if (!a || !estado.imagemOk) return;
    const fw = estado.modo === 'folha' ? larguraImg() : (a.frameWidth || larguraImg());
    const fh = estado.modo === 'folha' ? alturaImg() : (a.frameHeight || alturaImg());
    const alvo = estado.modo === 'tiles' ? estado.tileRep : 1;
    let z = Math.min(palco.clientWidth / (fw * alvo), palco.clientHeight / (fh * alvo)) * 0.92;
    if (estado.escalaInteira && z >= 1) z = Math.max(1, Math.floor(z));
    definirZoom(clamp(z, 0.25, 16));
  }

  function definirZoom(z) {
    estado.zoom = z;
    $('zoom').value = clamp(z, 1, 16);
    $('zoom-valor').textContent = `${Number(z.toFixed(2))}×`;
  }

  /* ---------- costura e paleta a partir dos pixels ---------- */
  let cachePixels = null;
  function pixelsDoFrame(asset, imagem, indice) {
    const rect = frameRect(asset, indice || 0,
      imagem.naturalWidth || imagem.width, imagem.naturalHeight || imagem.height);
    const chave = `${asset.id}:${rect.x},${rect.y},${rect.w},${rect.h}`;
    if (cachePixels && cachePixels.chave === chave) return cachePixels.resultado;
    const c = document.createElement('canvas');
    c.width = rect.w; c.height = rect.h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imagem, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    let resultado;
    try {
      resultado = { rect, dados: ctx.getImageData(0, 0, rect.w, rect.h).data };
    } catch (e) {
      resultado = { rect, dados: null }; // imagem de outra origem sem CORS
    }
    cachePixels = { chave, resultado };
    return resultado;
  }

  function atualizarCostura() {
    const a = estado.selecionado;
    if (!a || !estado.imagemOk) { $('seam').textContent = 'Costura (bordas opostas): —'; return; }
    const { rect, dados } = pixelsDoFrame(a, estado.imagem, 0);
    if (!dados) { $('seam').textContent = 'Costura: pixels inacessíveis (CORS).'; return; }
    const px = (x, y) => {
      const i = (y * rect.w + x) * 4;
      return [dados[i], dados[i + 1], dados[i + 2]];
    };
    const esquerda = []; const direita = []; const topo = []; const base = [];
    for (let y = 0; y < rect.h; y++) { esquerda.push(px(0, y)); direita.push(px(rect.w - 1, y)); }
    for (let x = 0; x < rect.w; x++) { topo.push(px(x, 0)); base.push(px(x, rect.h - 1)); }
    const h = pontuarCostura(esquerda, direita);
    const v = pontuarCostura(topo, base);
    $('seam').textContent =
      `Costura horizontal ${h} · vertical ${v} (0 = perfeita; tile repetível pede valores baixos)`;
  }

  /* ---------- desenho do palco ---------- */
  const tela = $('tela');
  const ctx = tela.getContext('2d');

  function desenharFundo(w, h, ambiente) {
    if (estado.fundo === 'checker') {
      const s = 16;
      for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#2b211a' : '#3a2c20';
        ctx.fillRect(x * s, y * s, s, s);
      }
      return;
    }
    if (estado.fundo === 'escuro') { ctx.fillStyle = '#171310'; ctx.fillRect(0, 0, w, h); return; }
    if (estado.fundo === 'claro') { ctx.fillStyle = '#ece2d0'; ctx.fillRect(0, 0, w, h); return; }
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, ambiente.ceu[0]);
    grad.addColorStop(0.72, ambiente.ceu[1]);
    grad.addColorStop(0.72, '#2e2118');
    grad.addColorStop(1, '#1d150e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    if (estado.luaSangrenta || estado.hora >= 19.5 || estado.hora < 5.5) {
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.16, 26, 0, Math.PI * 2);
      ctx.fillStyle = estado.luaSangrenta ? '#b03a3a' : '#e8e0cc';
      ctx.fill();
    }
  }

  function desenharTilesDeFundo(w, h) {
    const tile = estado.assets.find(a => a.type === 'tile');
    if (!tile) return;
    if (estado._tileFundoId !== tile.id) {
      estado._tileFundoId = tile.id;
      estado._tileFundo = null;
      carregarImagem(tile).then(img => { estado._tileFundo = img; });
    }
    const img = estado._tileFundo;
    if (!img) return;
    const fw = tile.frameWidth || 16; const fh = tile.frameHeight || 16;
    const escala = Math.max(2, Math.round(estado.zoom / 2));
    const tw = fw * escala; const th = fh * escala;
    const y0 = Math.floor(h * 0.72);
    for (let y = y0; y < h; y += th) {
      for (let x = 0; x < w; x += tw) {
        ctx.drawImage(img, 0, 0, fw, fh, x, y, tw, th);
      }
    }
  }

  function desenharClima(w, h, agora) {
    if (!estado.clima || !estado.camadas.clima) return;
    const n = estado.stress ? 60 : 140;
    const pseudo = i => {
      const x = Math.sin(i * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };
    if (estado.clima === 'chuva') {
      ctx.strokeStyle = 'rgba(170,200,225,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = ((pseudo(i) * w + agora * 0.12) % (w + 40)) - 20;
        const y = (pseudo(i + 500) * h + agora * 0.55) % h;
        ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14);
      }
      ctx.stroke();
    } else if (estado.clima === 'neblina') {
      for (let i = 0; i < 14; i++) {
        const x = ((pseudo(i) * w + agora * 0.008 * (1 + pseudo(i + 9))) % (w + 260)) - 130;
        const y = h * (0.35 + pseudo(i + 40) * 0.6);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 130);
        grad.addColorStop(0, 'rgba(220,222,230,0.13)');
        grad.addColorStop(1, 'rgba(220,222,230,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - 130, y - 130, 260, 260);
      }
    } else if (estado.clima === 'vagalumes') {
      for (let i = 0; i < 46; i++) {
        const x = pseudo(i) * w + Math.sin(agora / 900 + i) * 22;
        const y = h * 0.3 + pseudo(i + 77) * h * 0.65 + Math.cos(agora / 1100 + i * 2) * 14;
        const brilho = 0.35 + 0.65 * Math.abs(Math.sin(agora / 700 + i * 1.7));
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = estado.luaSangrenta
          ? `rgba(255,120,90,${brilho})` : `rgba(255,224,150,${brilho})`;
        ctx.fill();
      }
    }
  }

  function desenharOverlays(dx, dy, dw, dh, rect) {
    const a = estado.selecionado;
    if (estado.camadas.grid) {
      const passo = estado.grid * (dw / rect.w);
      if (passo >= 3) {
        ctx.strokeStyle = 'rgba(236,226,208,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = dx; x <= dx + dw + 0.5; x += passo) { ctx.moveTo(x, dy); ctx.lineTo(x, dy + dh); }
        for (let y = dy; y <= dy + dh + 0.5; y += passo) { ctx.moveTo(dx, y); ctx.lineTo(dx + dw, y); }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(176,141,87,0.9)';
      ctx.strokeRect(dx, dy, dw, dh);
    }
    if (estado.camadas.colisao && a) {
      const cx = dx + a.collision.x * dw; const cy = dy + a.collision.y * dh;
      const cw = a.collision.w * dw; const ch = a.collision.h * dh;
      ctx.save();
      ctx.beginPath(); ctx.rect(cx, cy, cw, ch); ctx.clip();
      ctx.fillStyle = 'rgba(192,57,43,0.20)';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = 'rgba(192,57,43,0.55)';
      ctx.beginPath();
      for (let x = cx - ch; x < cx + cw; x += 10) {
        ctx.moveTo(x, cy + ch); ctx.lineTo(x + ch, cy);
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx, cy, cw, ch);
    }
    if (estado.camadas.ancora && a) {
      const ax = dx + a.anchor.x * dw; const ay = dy + a.anchor.y * dh;
      ctx.strokeStyle = '#d3af7d'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ax - 12, ay); ctx.lineTo(ax + 12, ay);
      ctx.moveTo(ax, ay - 12); ctx.lineTo(ax, ay + 12);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(ax, ay, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(211,175,125,0.4)';
      ctx.beginPath(); ctx.moveTo(dx - 24, ay); ctx.lineTo(dx + dw + 24, ay); ctx.stroke();
    }
    if (estado.fixado) {
      const escala = dw / rect.w;
      ctx.strokeStyle = '#7fae6d'; ctx.lineWidth = 2;
      ctx.strokeRect(dx + estado.fixado.x * escala, dy + estado.fixado.y * escala, escala, escala);
    }
  }

  function desenhar(agora) {
    const palco = $('palco');
    const dpr = estado.qualidade === 'suave' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const w = palco.clientWidth; const h = palco.clientHeight;
    if (tela.width !== Math.round(w * dpr) || tela.height !== Math.round(h * dpr)) {
      tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = estado.qualidade === 'suave';
    const ambiente = ambientePorHora(estado.hora, estado.luaSangrenta);
    const rotuloAmbiente =
      `${ambiente.rotulo} · tintura rgb(${ambiente.rgb.join(',')}) α=${ambiente.alpha}`;
    if (estado._rotuloAmbiente !== rotuloAmbiente) {
      estado._rotuloAmbiente = rotuloAmbiente;
      $('ambiente-rotulo').textContent = rotuloAmbiente;
    }
    desenharFundo(w, h, ambiente);

    const a = estado.selecionado;
    if (!a || !estado.imagemOk) { estado.ultimoDesenho = null; return; }
    const posicao = frameAtual(agora);
    if (estado.tocando) {
      $('frame').value = posicao;
      $('frame-valor').textContent = posicao;
    }
    const rect = retanguloFrame(posicao);

    if (estado.modo === 'folha') {
      const dw = larguraImg() * estado.zoom; const dh = alturaImg() * estado.zoom;
      const dx = (w - dw) / 2 + estado.panX; const dy = (h - dh) / 2 + estado.panY;
      if (estado.camadas.sprite) ctx.drawImage(estado.imagem, dx, dy, dw, dh);
      if (estado.camadas.grid) {
        ctx.strokeStyle = 'rgba(236,226,208,0.35)';
        const total = totalFrames(a, larguraImg(), alturaImg());
        for (let i = 0; i < total; i++) {
          const r = frameRect(a, i, larguraImg(), alturaImg());
          ctx.strokeRect(dx + r.x * estado.zoom, dy + r.y * estado.zoom,
            r.w * estado.zoom, r.h * estado.zoom);
        }
        ctx.strokeStyle = '#d3af7d'; ctx.lineWidth = 2;
        ctx.strokeRect(dx + rect.x * estado.zoom, dy + rect.y * estado.zoom,
          rect.w * estado.zoom, rect.h * estado.zoom);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(109,157,184,0.9)';
        for (const f of estado.atlasFrames) {
          ctx.strokeRect(dx + f.x * estado.zoom, dy + f.y * estado.zoom,
            f.w * estado.zoom, f.h * estado.zoom);
        }
      }
      estado.ultimoDesenho = { dx, dy, dw, dh, rect: { x: 0, y: 0, w: larguraImg(), h: alturaImg() } };
    } else if (estado.modo === 'tiles') {
      const rep = estado.tileRep;
      const celula = Math.min(rect.w, rect.h) * estado.zoom;
      const total = celula * rep;
      const dx = (w - total) / 2 + estado.panX; const dy = (h - total) / 2 + estado.panY;
      for (let ty = 0; ty < rep; ty++) {
        for (let tx = 0; tx < rep; tx++) {
          const x = dx + tx * celula; const y = dy + ty * celula;
          ctx.drawImage(estado.imagem, rect.x, rect.y, rect.w, rect.h, x, y, celula, celula);
          if (estado.imagemTileB && estado.tileB) {
            const rb = frameRect(estado.tileB, 0,
              estado.imagemTileB.naturalWidth || estado.imagemTileB.width,
              estado.imagemTileB.naturalHeight || estado.imagemTileB.height);
            /* Transição: fronteira vertical na mistura, com pena de 1 célula. */
            const fronteira = dx + estado.tileMix * total;
            const pena = celula;
            const alfa = clamp((x + celula / 2 - (fronteira - pena / 2)) / pena, 0, 1);
            if (alfa > 0) {
              ctx.save();
              ctx.globalAlpha = alfa;
              ctx.drawImage(estado.imagemTileB, rb.x, rb.y, rb.w, rb.h, x, y, celula, celula);
              ctx.restore();
            }
          }
        }
      }
      if (estado.camadas.grid) {
        ctx.strokeStyle = 'rgba(236,226,208,0.25)';
        for (let i = 0; i <= rep; i++) {
          ctx.beginPath();
          ctx.moveTo(dx + i * celula, dy); ctx.lineTo(dx + i * celula, dy + total);
          ctx.moveTo(dx, dy + i * celula); ctx.lineTo(dx + total, dy + i * celula);
          ctx.stroke();
        }
      }
      estado.ultimoDesenho = { dx, dy, dw: total, dh: total, rect: { x: 0, y: 0, w: rect.w * rep, h: rect.h * rep } };
    } else {
      /* cena */
      if (estado.camadas.tiles && estado.fundo === 'ceu') desenharTilesDeFundo(w, h);
      const dw = rect.w * estado.zoom; const dh = rect.h * estado.zoom;
      const dx = (w - dw) / 2 + estado.panX;
      const chaoY = h * 0.72;
      const dy = estado.fundo === 'ceu'
        ? chaoY - a.anchor.y * dh + estado.panY
        : (h - dh) / 2 + estado.panY;
      if (estado.camadas.sombra) {
        ctx.beginPath();
        ctx.ellipse(dx + a.anchor.x * dw, dy + a.anchor.y * dh + 4,
          dw * 0.34, Math.max(4, dh * 0.07), 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fill();
      }
      if (estado.camadas.sprite) {
        if (estado.onion && estado.animacao) {
          const anim = a.animations[estado.animacao];
          for (const delta of [-1, 1]) {
            const vizinho = anim.frames[(posicao + delta + anim.frames.length) % anim.frames.length];
            const r = typeof vizinho === 'object' ? vizinho
              : frameRect(a, vizinho, larguraImg(), alturaImg());
            ctx.save();
            ctx.globalAlpha = 0.32;
            ctx.drawImage(estado.imagem, r.x, r.y, r.w, r.h,
              dx + delta * dw * 0.06, dy, dw, dh);
            ctx.restore();
          }
        }
        if (estado.stress) {
          const cols = 20; const linhas = 12;
          const cw = w / cols; const ch = h / linhas;
          for (let i = 0; i < cols * linhas; i++) {
            const x = (i % cols) * cw; const y = Math.floor(i / cols) * ch;
            ctx.drawImage(estado.imagem, rect.x, rect.y, rect.w, rect.h,
              x + 2, y + 2, cw - 4, ch - 4);
          }
        } else {
          ctx.drawImage(estado.imagem, rect.x, rect.y, rect.w, rect.h, dx, dy, dw, dh);
        }
      }
      if (estado.camadas.luz) {
        const grad = ctx.createRadialGradient(
          dx + dw / 2, dy + dh / 2, 0, dx + dw / 2, dy + dh / 2, dw * 1.4);
        grad.addColorStop(0, 'rgba(255,196,128,0.20)');
        grad.addColorStop(1, 'rgba(255,196,128,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(dx - dw, dy - dh, dw * 3, dh * 3);
      }
      estado.ultimoDesenho = { dx, dy, dw, dh, rect };
      desenharOverlays(dx, dy, dw, dh, rect);
    }

    if (estado.camadas.ambiente) {
      ctx.fillStyle = `rgba(${ambiente.rgb.join(',')},${ambiente.alpha})`;
      ctx.fillRect(0, 0, w, h);
    }
    desenharClima(w, h, agora);
  }

  /* ---------- desempenho ---------- */
  let ultimoPerf = 0;
  function registrarPerf(agora) {
    const dt = agora - estado.ultimoTick;
    estado.ultimoTick = agora;
    if (dt > 0 && dt < 1000) {
      estado.temposFrame.push(dt);
      if (estado.temposFrame.length > 180) estado.temposFrame.shift();
    }
    if (agora - ultimoPerf < 250 || !estado.temposFrame.length) return;
    ultimoPerf = agora;
    const tempos = [...estado.temposFrame].sort((x, y) => x - y);
    const media = tempos.reduce((s, v) => s + v, 0) / tempos.length;
    const p95 = tempos[Math.floor(tempos.length * 0.95)] || media;
    $('perf-texto').textContent =
      `FPS ${(1000 / media).toFixed(0)} · frame médio ${media.toFixed(1)} ms · p95 ${p95.toFixed(1)} ms` +
      (estado.stress ? ' · estresse 240 cópias' : '');
    const g = $('perf-grafico');
    const gctx = g.getContext('2d');
    gctx.clearRect(0, 0, g.width, g.height);
    gctx.strokeStyle = 'rgba(176,141,87,0.6)';
    const y16 = g.height - (16.7 / 50) * g.height;
    gctx.beginPath(); gctx.moveTo(0, y16); gctx.lineTo(g.width, y16); gctx.stroke();
    gctx.fillStyle = '#b8a98f';
    gctx.fillText('16,7 ms', 4, y16 - 3);
    const passo = g.width / 180;
    estado.temposFrame.forEach((t, i) => {
      const altura = clamp((t / 50) * g.height, 1, g.height);
      gctx.fillStyle = t > 33 ? '#c0392b' : t > 16.7 ? '#d3af7d' : '#7fae6d';
      gctx.fillRect(i * passo, g.height - altura, Math.max(1, passo - 0.5), altura);
    });
  }

  function loop(agora) {
    desenhar(agora);
    registrarPerf(agora);
    requestAnimationFrame(loop);
  }

  /* ---------- eventos ---------- */
  function ligar() {
    $('btn-recarregar').addEventListener('click', carregarCatalogo);
    for (const id of ['busca', 'filtro-tipo', 'filtro-bioma', 'filtro-variante']) {
      $(id).addEventListener('input', renderizarCatalogo);
    }
    document.querySelectorAll('[data-modo]').forEach(botao => {
      botao.addEventListener('click', () => {
        estado.modo = botao.dataset.modo;
        document.querySelectorAll('[data-modo]').forEach(b =>
          b.setAttribute('aria-selected', b === botao ? 'true' : 'false'));
        estado.panX = 0; estado.panY = 0;
        ajustarZoom();
      });
    });
    $('zoom').addEventListener('input', e => definirZoom(Number(e.target.value)));
    $('btn-zoom-mais').addEventListener('click', () => definirZoom(clamp(estado.zoom * 1.25, 0.25, 16)));
    $('btn-zoom-menos').addEventListener('click', () => definirZoom(clamp(estado.zoom / 1.25, 0.25, 16)));
    $('btn-fit').addEventListener('click', ajustarZoom);
    $('btn-1x').addEventListener('click', () => definirZoom(1));

    const btnPlay = $('btn-play');
    const sincronizarPlay = () => {
      btnPlay.textContent = estado.tocando ? 'Pausar' : 'Tocar';
      btnPlay.setAttribute('aria-pressed', estado.tocando ? 'true' : 'false');
    };
    sincronizarPlay();
    btnPlay.addEventListener('click', () => {
      estado.tocando = !estado.tocando;
      estado.animInicio = performance.now();
      sincronizarPlay();
    });
    estado._alternarPlay = () => btnPlay.click();
    $('animacao').addEventListener('change', e => {
      estado.animacao = e.target.value;
      const anim = estado.selecionado && estado.selecionado.animations[estado.animacao];
      if (anim) { $('anim-fps').value = anim.fps; $('anim-fps-valor').textContent = anim.fps; }
      estado.animInicio = performance.now();
      atualizarFaixaFrame();
    });
    $('anim-fps').addEventListener('input', e => {
      $('anim-fps-valor').textContent = e.target.value;
      estado.animInicio = performance.now();
    });
    $('anim-modo').addEventListener('change', () => { estado.animInicio = performance.now(); });
    $('frame').addEventListener('input', e => {
      estado.frameManual = Number(e.target.value);
      $('frame-valor').textContent = e.target.value;
      if (estado.tocando) { estado.tocando = false; sincronizarPlay(); }
    });
    for (const [id, campo] of [['frame-w', 'frameWidth'], ['frame-h', 'frameHeight'], ['sheet-cols', 'cols']]) {
      $(id).addEventListener('change', e => {
        if (!estado.selecionado) return;
        estado.selecionado[campo] = Number(e.target.value) || null;
        atualizarFaixaFrame();
        atualizarCostura();
      });
    }
    $('onion').addEventListener('change', e => { estado.onion = e.target.checked; });

    const sincronizarHora = () => {
      const h = Math.floor(estado.hora);
      const m = Math.round((estado.hora - h) * 60);
      $('hora-valor').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      $('hora').value = estado.hora;
    };
    $('hora').addEventListener('input', e => {
      estado.hora = Number(e.target.value);
      if (estado.hora < 19) estado.luaSangrenta = false;
      sincronizarHora();
    });
    document.querySelectorAll('[data-hora]').forEach(botao => {
      botao.addEventListener('click', () => {
        estado.hora = Number(botao.dataset.hora);
        estado.luaSangrenta = botao.dataset.lua === '1';
        sincronizarHora();
      });
    });
    sincronizarHora();
    $('clima').addEventListener('change', e => { estado.clima = e.target.value; });
    $('fundo').addEventListener('change', e => { estado.fundo = e.target.value; });

    document.querySelectorAll('[data-camada]').forEach(caixa => {
      caixa.addEventListener('change', () => {
        estado.camadas[caixa.dataset.camada] = caixa.checked;
      });
    });
    $('grid-tamanho').addEventListener('change', e => { estado.grid = Number(e.target.value); });
    for (const id of ['col-x', 'col-y', 'col-w', 'col-h', 'anc-x', 'anc-y']) {
      $(id).addEventListener('input', sincronizarColisaoAncora);
    }

    $('tile-rep').addEventListener('input', e => {
      estado.tileRep = Number(e.target.value);
      $('tile-rep-valor').textContent = `${estado.tileRep}×${estado.tileRep}`;
    });
    $('tile-b').addEventListener('change', atualizarTileB);
    $('tile-mix').addEventListener('input', e => {
      estado.tileMix = Number(e.target.value) / 100;
      $('tile-mix-valor').textContent = `${e.target.value}%`;
    });

    $('btn-paleta-extrair').addEventListener('click', () => {
      const a = estado.selecionado;
      if (!a || !estado.imagemOk) return;
      const { dados } = pixelsDoFrame(a, estado.imagem, 0);
      if (!dados) { mostrarPaleta([]); return; }
      mostrarPaleta(paletaDePixels(dados, 24));
    });

    $('qualidade').addEventListener('change', e => { estado.qualidade = e.target.value; });
    $('escala-inteira').addEventListener('change', e => { estado.escalaInteira = e.target.checked; });
    $('stress').addEventListener('change', e => { estado.stress = e.target.checked; });

    $('btn-atlas').addEventListener('click', async () => {
      const a = estado.selecionado;
      const lista = $('lista-atlas');
      if (!a || !a.atlasUrl) {
        lista.innerHTML = '<li>Este asset não declara atlas no manifesto.</li>';
        return;
      }
      try {
        const r = await fetch(a.atlasUrl, { cache: 'no-store' });
        if (!r.ok) throw new Error(String(r.status));
        estado.atlasFrames = normalizarAtlas(await r.json());
        lista.innerHTML = estado.atlasFrames
          .map(f => `<li>${f.name} — ${f.x},${f.y} ${f.w}×${f.h}</li>`).join('') ||
          '<li>Atlas sem frames reconhecíveis.</li>';
      } catch (e) {
        lista.innerHTML = `<li>Falha ao carregar ${a.atlasUrl} (${e.message}).</li>`;
      }
    });

    /* comparar A/B/C/Signature */
    const sincronizarCompare = () => {
      const urls = urlsComparacao($('compare-base').value);
      for (const v of ['baseline', 'pro', 'hybrid', 'signature']) $(`link-${v}`).href = urls[v];
      return urls;
    };
    $('compare-base').addEventListener('input', sincronizarCompare);
    sincronizarCompare();
    const carregarFrames = () => {
      const urls = sincronizarCompare();
      for (const v of ['baseline', 'pro', 'hybrid', 'signature']) {
        const frame = $(`frame-${v}`);
        frame.src = 'about:blank';
        requestAnimationFrame(() => { frame.src = urls[v]; });
      }
    };
    $('btn-compare-carregar').addEventListener('click', carregarFrames);
    $('btn-compare-recarregar').addEventListener('click', carregarFrames);

    /* importar arquivo (manifesto JSON ou imagem solta) */
    async function importarArquivo(arquivo) {
      if (!arquivo) return;
      if (arquivo.type.startsWith('image/')) {
        const url = URL.createObjectURL(arquivo);
        const asset = normalizarAsset({
          id: slug(arquivo.name), name: arquivo.name, path: arquivo.name, url,
        }, estado.assets.length);
        asset.url = url;
        estado.assets = [asset, ...estado.assets];
        renderizarCatalogo();
        selecionar(asset);
        return;
      }
      try {
        const manifesto = JSON.parse(await arquivo.text());
        const { assets } = normalizarManifesto(manifesto);
        if (assets.length) definirCatalogo(assets, `arquivo importado: ${arquivo.name}`);
      } catch (e) {
        $('fonte-catalogo').textContent = `falha ao importar ${arquivo.name}: ${e.message}`;
      }
    }
    $('input-arquivo').addEventListener('change', e => importarArquivo(e.target.files[0]));
    const palco = $('palco');
    palco.addEventListener('dragover', e => e.preventDefault());
    palco.addEventListener('drop', e => {
      e.preventDefault();
      importarArquivo(e.dataTransfer.files[0]);
    });

    /* interação no palco: pan, zoom, inspetor de pixel */
    let arrastando = null;
    tela.addEventListener('pointerdown', e => {
      arrastando = { x: e.clientX, y: e.clientY, panX: estado.panX, panY: estado.panY, moveu: false };
      tela.setPointerCapture(e.pointerId);
    });
    tela.addEventListener('pointermove', e => {
      const caixa = tela.getBoundingClientRect();
      const mx = e.clientX - caixa.left; const my = e.clientY - caixa.top;
      if (arrastando) {
        const dx = e.clientX - arrastando.x; const dy = e.clientY - arrastando.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) arrastando.moveu = true;
        estado.panX = arrastando.panX + dx;
        estado.panY = arrastando.panY + dy;
        return;
      }
      const d = estado.ultimoDesenho;
      if (!d || !estado.selecionado || !estado.imagemOk) return;
      const px = Math.floor(((mx - d.dx) / d.dw) * d.rect.w);
      const py = Math.floor(((my - d.dy) / d.dh) * d.rect.h);
      if (px < 0 || py < 0 || px >= d.rect.w || py >= d.rect.h) {
        $('inspector').textContent = 'Pixel: fora do frame';
        return;
      }
      let cor = '—';
      const { dados } = pixelsDoFrame(estado.selecionado, estado.imagem, 0);
      if (dados && estado.modo === 'cena') {
        const i = (py * d.rect.w + px) * 4;
        cor = dados[i + 3] === 0 ? 'transparente'
          : '#' + [dados[i], dados[i + 1], dados[i + 2]]
            .map(v => v.toString(16).padStart(2, '0')).join('');
      }
      $('inspector').textContent =
        `Pixel ${px},${py} · ${cor}` +
        (estado.fixado ? ` · fixado ${estado.fixado.x},${estado.fixado.y}` : '') +
        ' · arraste desloca · roda zoom · clique fixa';
      estado._pixelHover = { x: px, y: py };
    });
    tela.addEventListener('pointerup', () => {
      if (arrastando && !arrastando.moveu && estado._pixelHover) {
        estado.fixado = estado._pixelHover;
      }
      arrastando = null;
    });
    tela.addEventListener('wheel', e => {
      e.preventDefault();
      definirZoom(clamp(estado.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.25, 16));
    }, { passive: false });

    document.addEventListener('keydown', e => {
      const alvo = e.target;
      if (alvo && /INPUT|SELECT|TEXTAREA/.test(alvo.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); estado._alternarPlay(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        estado.tocando = false;
        estado.frameManual = clamp(
          Number($('frame').value) + (e.key === 'ArrowRight' ? 1 : -1),
          0, Number($('frame').max));
        $('frame').value = estado.frameManual;
        $('frame-valor').textContent = estado.frameManual;
      }
    });
  }

  ligar();
  carregarCatalogo();
  requestAnimationFrame(loop);
}
