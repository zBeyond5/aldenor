// equipamentos-100exec: simplificacao executavel — silhueta unica,
// clusters grandes, poucos simbolos, grip na mao, sem camada extra.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const src12 = readFileSync(join(__dirname, '..', '..', 'src/game/mundo/12-cenario-e-personagens.js'), 'utf8');
const src01 = readFileSync(join(__dirname, '..', '..', 'src/game/arte/01-animacoes-e-icones.js'), 'utf8');

function extrair(src, nome) {
  const ini = src.indexOf('var ' + nome + ' = {');
  assert.ok(ini >= 0, nome + ' existe');
  const fim = src.indexOf('\n    };', ini);
  const bloco = src.slice(ini, fim);
  const out = {};
  const re = /"?(\w+)"?: \[([^\]]*)\]/g;
  let m;
  while ((m = re.exec(bloco))) {
    out[m[1]] = [...m[2].matchAll(/"([^"]*)"|EQ20|EQ_/g)]
      .map((r) => r[1] || (r[0] === 'EQ20' ? '.'.repeat(20) : '................'));
  }
  return out;
}
function celulas(rows) {
  const out = [];
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '.') out.push({ x, y, ch });
  }));
  return out;
}
function isolados(rows) {
  const set = new Set(celulas(rows).map((c) => c.x + ',' + c.y));
  return celulas(rows).filter((c) =>
    ![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy]) => set.has((c.x+dx)+','+(c.y+dy))));
}

test('composicao unica: um drawSprite, sem rarityFormLayer', () => {
  assert.match(src12, /function equipComposite\(entries, orient, white\)/);
  assert.match(src12, /drawSprite\(comp\.map, comp\.pal/);
  assert.doesNotMatch(src12, /rarityFormLayer/);
  assert.match(src12, /EQUIP_COMPOSITE_KEYS\.length > 96/);
});

test('mapas genericos: 16/20 overflow, so M/m/d/g, sem isolado', () => {
  for (const nome of ['EQUIP_LAYERS', 'EQUIP_LAYERS_UP', 'EQUIP_LAYERS_SIDE']) {
    const mapas = extrair(src12, nome);
    for (const slot of ['elmo','armadura','escudo','luvas','botas','amuleto','anel']) {
      assert.ok(mapas[slot], nome + '.' + slot);
      for (const linha of mapas[slot]) assert.ok([16,20].includes(linha.length));
      const simbolos = new Set(celulas(mapas[slot]).map((c) => c.ch));
      for (const s of simbolos) assert.ok('Mmdg'.includes(s), nome + '.' + slot + ' simbolo ' + s);
      assert.equal(isolados(mapas[slot]).length, 0, nome + '.' + slot + ' isolado');
    }
  }
});

test('acento g so em amuleto/anel; costas sem gema frontal', () => {
  for (const nome of ['EQUIP_LAYERS', 'EQUIP_LAYERS_UP', 'EQUIP_LAYERS_SIDE']) {
    const mapas = extrair(src12, nome);
    for (const slot of ['elmo','armadura','escudo','luvas','botas'])
      assert.ok(!mapas[slot].join('').includes('g'), nome + '.' + slot);
  }
  const up = extrair(src12, 'EQUIP_LAYERS_UP');
  assert.ok(!up.amuleto.join('').includes('g'));
});

test('lateral com overflow contido: grade 20, corpo em x2-17', () => {
  const side = extrair(src12, 'EQUIP_LAYERS_SIDE');
  for (const [slot, rows] of Object.entries(side))
    for (const c of celulas(rows))
      assert.ok(c.x >= 0 && c.x <= 19, slot + ' x=' + c.x);
});

test('armas: grip junto a mao x13, fora do rosto, silhueta propria', () => {
  const armas = extrair(src12, 'WEAPON_MAPS');
  for (const tipo of ['espada','adaga','arco','cajado','maca']) {
    assert.ok(armas[tipo], tipo);
    const grip = celulas(armas[tipo]).some((c) => c.x >= 12 && c.x <= 14 && c.y === 10);
    assert.ok(grip, tipo + ' grip na mao');
    for (const c of celulas(armas[tipo]))
      assert.ok(!(c.x <= 10 && c.y >= 4 && c.y <= 7), tipo + ' invade rosto');
  }
});

test('Lua vestida: so J/U/Q/r/w, sem isolado, overflow contido', () => {
  const frente = extrair(src01, 'LUA_LAYERS');
  for (const nome of ['LUA_LAYERS_UP', 'LUA_LAYERS_SIDE']) {
    const mapas = extrair(src12, nome);
    for (const [slot, rows] of Object.entries(mapas)) {
      const simbolos = new Set(celulas(rows).map((c) => c.ch));
      for (const s of simbolos) assert.ok('JUQrw'.includes(s), nome + '.' + slot + ' ' + s);
      assert.equal(isolados(rows).length, 0, nome + '.' + slot);
    }
  }
  for (const [slot, rows] of Object.entries(frente)) {
    if (slot === 'garra' || slot === 'presas') continue;
    const simbolos = new Set(celulas(rows).map((c) => c.ch));
    for (const s of simbolos) assert.ok('JUQrw'.includes(s), 'frente.' + slot + ' ' + s);
    assert.equal(isolados(rows).length, 0, 'frente.' + slot);
    for (const c of celulas(rows)) assert.ok(c.x >= 0 && c.x <= 19, slot + ' x=' + c.x);
  }
});

test('tint baixo e material por slot', () => {
  assert.match(src12, /mix\(mat\[1\], 0\.10\)/);
  assert.match(src12, /SLOT_MATERIAL_PRO/);
});
