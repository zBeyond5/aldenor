// Equipamento 32x32 com LOD (decisao Christyan 2026-12-19, bancada
// equip-densidade): grade dobra onde a peca e vista grande
// (batalha/arena u>=2), LOD 16 simplificado na exploracao (u=1),
// corpo 16 intocado, detalhe contido sem grade no torso.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const src12 = readFileSync(join(__dirname, '..', '..', 'src/game/mundo/12-cenario-e-personagens.js'), 'utf8');
const agents = readFileSync(join(__dirname, '..', '..', 'AGENTS.md'), 'utf8');

test('LOD: 32 na batalha/arena, 16 simplificado na exploracao', () => {
  assert.match(src12, /if \(u >= 2\) \{ \/\* grade 32/);
  assert.match(src12, /LOD exploracao: mapa 16 simplificado/);
  assert.match(src12, /drawSprite32\(weaponMap32Cached/);
});

test('regra registrada no AGENTS.md, 64 segue rejeitado', () => {
  assert.match(agents, /equipamento em\s+grade 32×32/);
  assert.match(agents, /64×64 segue rejeitado/);
});

// Extrai e executa o compositor 32 com entradas sinteticas: prova
// grade, silhueta preservada, detalhe alem do upscale e contorno.
function carregar() {
  const ini = src12.indexOf('var EQUIP_COMPOSITE_CACHE');
  const fim = src12.indexOf('function drawEquipmentOverlay', ini);
  const corpo = src12.slice(ini, fim);
  const EQ_ = '................';
  const fn = new Function('EQ_', corpo +
    '; return { equipComposite32, weaponMap32 };');
  return fn(EQ_);
}
const PAL_T = { M: '#c3cedb', m: '#72879c', d: '#334155', g: '#e5484d',
  e: '#eef3f8', s: '#1c2534', a: '#c9a66b', t: '#7a5c2e',
  J: '#2a1620', U: '#8e2f3e', Q: '#4a2432', r: '#ff6a55', w: '#e8dcc0' };
function layer(rows) {
  const out = new Array(16).fill('................');
  for (const [y, r] of Object.entries(rows)) out[y] = r;
  return out;
}

test('compositor 32: grade 40x36 com overflow, silhueta, detalhe e contorno', () => {
  const { equipComposite32 } = carregar();
  const entries = [
    { slot: 'elmo', it: { rarity: 5 }, luaArte: null, dy: 0, pal: PAL_T,
      layer: layer({ 2: '.....MMMMMM.....', 3: '....MMmmmmmm....', 4: '....m......m....' }) },
    { slot: 'armadura', it: { rarity: 5 }, luaArte: null, dy: 0, pal: PAL_T,
      layer: layer({ 8: '....mmmmmmmm....', 9: '....mmmmmmmm....',
        10: '....mmmmmmmm....', 11: '....dddddddd....' }) },
    { slot: 'escudo', it: { rarity: 5 }, luaArte: null, dy: 0, pal: PAL_T,
      layer: layer({ 8: '.dd.............', 9: 'dMd.............',
        10: 'dmd.............', 11: 'dmd.............', 12: '.dd.............', 13: '.d..............' }) },
  ];
  const comp = equipComposite32(entries, 'down', false);
  assert.equal(comp.map.length, 36);
  assert.ok(comp.map.every((r) => r.length === 40));
  const filled = comp.map.join('').split('').filter((c) => c !== '.').length;
  // base 16: elmo 20 + armadura 32 + escudo 20 = 72 celulas -> x4=288
  // + contorno; detalhe troca cor sem criar massa sobre o corpo
  assert.ok(filled > 288 && filled < 288 + 180, 'contorno contido: ' + filled);
  const cores = new Set(Object.values(comp.pal));
  assert.ok(cores.size >= 6, 'detalhe alem do upscale: ' + [...cores].join(','));
  // olhos livres: linha dos olhos do corpo (6) -> linhas 16-17 (margem 4)
  assert.equal(comp.map[16].slice(12, 28), '................');
  assert.equal(comp.map[17].slice(12, 28), '................');
  // cache: mesma entrada, mesmo objeto
  assert.equal(equipComposite32(entries, 'down', false), comp);
});

test('arma 32: fio/fuller e contorno, espada vertical longe da cabeca', () => {
  const { weaponMap32 } = carregar();
  const espada = ['..............W.', '..............WV', '..............WV',
    '..............WV', '..............WV', '..............WV', '..............WV',
    '..............WV', '..............WV', '.............aaa', '..............t.',
    '..............t.', '..............a.', '................', '................', '................'];
  const pal = { W: '#D7DEE6', V: '#7F8FA0', a: '#B08D57', t: '#5E3A22', d: '#4A2E18', g: '#e5484d' };
  const m = weaponMap32(espada, pal, 'espada');
  assert.equal(m.length, 32);
  assert.ok(m.every((r) => r.length === 32));
  // lamina x14-15 longe da cabeca da grade 32 (x13-14 do corpo), rosto x<24 livre
  for (let y = 0; y < 18; y++)
    assert.equal(m[y].slice(0, 24), '........................', 'linha ' + y);
  assert.ok(m.join('').includes('V'), 'fuller presente');
});
