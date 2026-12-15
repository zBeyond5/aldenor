const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

// Monstros com ciclo e telegraph (decisão 2026-12-15: todos os
// mobs, elites e bosses, anatomia própria, boss com poder).
const CAP1 = { slime: 'SLIME', goblin: 'GOBLIN', skeleton: 'SKELETON',
  wolf: 'WOLF', bat: 'BAT', spider: 'SPIDER', golem: 'GOLEM',
  king: 'KING', dragon: 'DRAGON' };
const TIER2 = { saqueador_da_costa: 'GOBLIN', batedor_alado: 'BAT',
  brutamontes_da_mina: 'GOLEM', conjurador_da_costa: 'SKELETON',
  guardiao_da_mina: 'KING', harpia_da_costa: 'HARPIA',
  brigao_do_naufragio: 'BRIGAO', arqueiro_renegado: 'ARQUEIRO',
  caranguejo_blindado: 'CARANGUEJO', afogado: 'AFOGADO',
  harpia_rainha: 'RAINHA', golem_de_cinza: 'GOLEM_CINZA',
  salamandra_de_brasa: 'SALAMANDRA', cultista_da_forja: 'CULTISTA',
  morcego_de_fumaca: 'BAT', capataz_possuido: 'CAPATAZ',
  forjador_cego: 'FORJADOR' };
const BOSSES = ['king', 'dragon', 'guardiao_da_mina', 'harpia_rainha', 'forjador_cego'];

function grabSprite(name) {
  const src = read('src/game/00-mapas-e-sprites.js');
  const s = src.indexOf(`var ${name} = [`);
  assert.ok(s >= 0, `${name} existe`);
  const body = src.slice(s, src.indexOf('];', s));
  return [...body.matchAll(/"([.A-Za-z]+)"/g)].map(m => m[1])
    .filter(r => r.length >= 16);
}
function loadMobs() {
  const src = read('src/game/01-animacoes-e-icones.js');
  const start = src.indexOf('var MOB_PROFILES');
  const end = src.indexOf('var SCROLL_SPR');
  assert.ok(start >= 0 && end > start, 'compositor de monstros presente');
  const fn = new Function('window',
    src.slice(start, end) +
    '; return { pose: mobLifePose, estado: mobEstadoVisual,' +
    ' profiles: MOB_PROFILES, cacheSize: function () { return mobPoseCacheN; } };');
  return fn({});
}
const ALL = { ...CAP1, ...TIER2 };

test('cobertura: todo mob do catálogo tem perfil e repertório de poses', () => {
  const { pose, profiles } = loadMobs();
  for (const [key, spr] of Object.entries(ALL)) {
    assert.ok(profiles[key], `${key}: perfil anatômico`);
    const base = grabSprite(spr);
    const seen = new Set();
    for (let t = 0; t < 12000; t += 90) {
      const q = pose(key, base, t, 'idle', {});
      seen.add(q.map.join('/') + '|' + q.dx + ',' + q.dy + ',' + q.sx + ',' + q.sy);
    }
    assert.ok(seen.size >= 3, `${key}: ciclo próprio (${seen.size} poses)`);
    const m = pose(key, base, 0, 'idle', {}).map;
    assert.equal(m.length, base.length, `${key}: altura preservada`);
    m.forEach((row, i) => assert.equal(row.length, base[i].length));
  }
  // famílias distintas de verdade, não um ciclo genérico
  const fams = new Set(Object.values(profiles).map(p => p.fam));
  for (const f of ['amorfo', 'humanoide', 'quadrupede', 'voador', 'aracnideo',
    'constructo', 'crustaceo', 'conjurador', 'rei', 'dragao', 'forjador'])
    assert.ok(fams.has(f), `família ${f}`);
});

test('dessincronia: períodos e fases próprios, nunca em coro', () => {
  const { pose, profiles } = loadMobs();
  const periodos = Object.values(profiles).map(p => p.periodo);
  assert.ok(new Set(periodos).size >= 20, 'períodos quase todos distintos');
  // dois humanoides com o mesmo sprite não sincronizam pose a pose
  const goblin = grabSprite('GOBLIN');
  let iguais = 0, total = 0;
  for (let t = 0; t < 30000; t += 150) {
    total++;
    if (pose('goblin', goblin, t, 'idle', {}).map.join('/') ===
        pose('saqueador_da_costa', goblin, t, 'idle', {}).map.join('/')) iguais++;
  }
  assert.ok(iguais < total * 0.6, `goblin×saqueador raramente iguais (${iguais}/${total})`);
});

test('telegraph sustentado difere do idle e recua; golpe avança na pose', () => {
  const { pose, estado } = loadMobs();
  assert.equal(estado({ intent: { type: 'attack' } }, null), 'telegraph');
  assert.equal(estado({ intent: { type: 'heavy' } }, null), 'telegraph');
  assert.equal(estado({ intent: { type: 'defend' } }, null), 'defesa');
  assert.equal(estado({ intent: { type: 'prepare' } }, null), 'preparo');
  assert.equal(estado({ intent: { type: 'avancar' } }, null), 'avanco');
  assert.equal(estado({}, 12), 'golpe');
  assert.equal(estado({}, 20), 'recupera');
  for (const [key, spr] of Object.entries(ALL)) {
    const base = grabSprite(spr);
    const tel = pose(key, base, 1000, 'telegraph', {});
    assert.ok(tel.dx > 0, `${key}: telegraph recua e carrega`);
    const golpe = pose(key, base, 1000, 'golpe', {});
    const sig = q => q.map.join('/') + '|' + q.dx + ',' + q.dy + ',' + q.sx + ',' + q.sy;
    assert.notEqual(sig(golpe), sig(tel), `${key}: golpe ≠ telegraph`);
  }
});

test('movimento sustentado: telegraph e idle variam no tempo (playtest solo)', () => {
  // Na batalha a intenção está quase sempre publicada: o monstro
  // vive em telegraph durante a escolha. Pose estática lia como
  // congelado ("não vi essa movimentação dentro da luta").
  const { pose } = loadMobs();
  for (const [key, spr] of Object.entries(ALL)) {
    const base = grabSprite(spr);
    for (const estado of ['telegraph', 'idle', 'defesa', 'preparo']) {
      const seen = new Set(), dys = new Set(), dxs = new Set();
      for (let t = 0; t < 9000; t += 110) {
        const q = pose(key, base, t, estado, {});
        seen.add(q.map.join('/') + '|' + q.dx + ',' + q.dy + ',' +
          q.sx.toFixed(3) + ',' + q.sy.toFixed(3));
        dys.add(q.dy); dxs.add(q.dx);
      }
      assert.ok(seen.size >= 4,
        `${key}/${estado}: varia no tempo (${seen.size} poses)`);
      assert.ok(Math.max(...dys) - Math.min(...dys) >= 3 ||
        Math.max(...dxs) - Math.min(...dxs) >= 3,
        `${key}/${estado}: desloca o corpo (dy ${[...dys]} dx ${[...dxs]})`);
    }
  }
  // comuns iniciais especificamente: amplitude legível
  for (const key of ['slime', 'goblin']) {
    const base = grabSprite(ALL[key]);
    const dys = new Set(), dxs = new Set();
    for (let t = 0; t < 9000; t += 110) {
      const q = pose(key, base, t, 'telegraph', {});
      dys.add(q.dy); dxs.add(q.dx);
    }
    assert.ok(Math.max(...dxs) - Math.min(...dxs) >= 3,
      `${key}: recuo do telegraph oscila >=3px`);
    assert.ok(Math.max(...dys) - Math.min(...dys) >= 2,
      `${key}: corpo sobe/desce no telegraph`);
  }
});

test('elite tenso e boss poderoso: aura, sombra, olhos só no pesado', () => {
  const { pose } = loadMobs();
  const goblin = grabSprite('GOBLIN');
  const comum = pose('goblin', goblin, 0, 'telegraph', {});
  const elite = pose('goblin', goblin, 0, 'telegraph', { elite: true });
  assert.ok(elite.dx > comum.dx, 'elite telegraph mais marcado');
  assert.ok(elite.sombra > comum.sombra, 'elite sombra maior');
  assert.equal(comum.glow, false, 'comum sem olhos acesos no ataque normal');
  assert.equal(elite.glow, true, 'elite com olhos acesos no telegraph');
  assert.equal(pose('goblin', goblin, 0, 'telegraph', { pesado: true }).glow, true,
    'golpe pesado acende os olhos');
  for (const key of BOSSES) {
    const base = grabSprite(ALL[key]);
    const p = pose(key, base, 500, 'idle', { boss: true });
    assert.ok(p.aura, `${key}: aura de boss`);
    assert.ok(p.sombra >= 1.3, `${key}: peso no chão`);
    assert.equal(pose(key, base, 500, 'telegraph', { boss: true }).glow, true,
      `${key}: olhos acesos no telegraph`);
  }
});

test('cache por mob+pose reutiliza objeto e é limitado', () => {
  const { pose, cacheSize } = loadMobs();
  const wolf = grabSprite('WOLF');
  assert.equal(pose('wolf', wolf, 1000, 'idle', {}),
    pose('wolf', wolf, 1000, 'idle', {}));
  for (const [key, spr] of Object.entries(ALL)) {
    const base = grabSprite(spr);
    for (let t = 0; t < 20000; t += 61)
      pose(key, base, t, t % 3 ? 'idle' : 'telegraph', { elite: t % 5 === 0 });
  }
  assert.ok(cacheSize() <= 421, `cache limitado (${cacheSize()})`);
});

test('integração: arena usa pose, aura, entrada/fase; reduzir movimento congela', () => {
  const cena = read('src/game/13-renderizacao-das-cenas.js');
  assert.match(cena, /function mobPoseOf/);
  assert.match(cena, /mobLifePose\(foe\.key, foe\.enemy\.sprite/);
  assert.match(cena, /function drawMobAura/);
  assert.match(cena, /function mobBossFx/);
  assert.match(cena, /_mobPhaseFx/);
  assert.match(cena, /prefReduceMotion\)\s*\n\s*return \{ map: foe\.enemy\.sprite/);
  assert.match(cena, /var apose = mobPoseOf\(ally, null\)/);
});
