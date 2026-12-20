const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

// Monstros com ciclo e telegraph (decisão 2026-12-15: todos os
// mobs, elites e bosses, anatomia própria, boss com poder).
const CAP1 = { slime: 'SLIME', goblin: 'GOBLIN', skeleton: 'SKELETON',
  wolf: 'WOLF', bat: 'BAT', spider: 'SPIDER', golem: 'GOLEM',
  king: 'KING', dragon: 'DRAGON',
  enxame_olhos: 'ENXAME_OLHOS', vigia_carmesim: 'VIGIA_CARMESIM',
  tecela_carmesim: 'TECELA_CARMESIM', golem_sangue: 'GOLEM_SANGUE_1' };
const TIER2 = { saqueador_da_costa: 'GOBLIN', batedor_alado: 'BAT',
  brutamontes_da_mina: 'GOLEM', conjurador_da_costa: 'SKELETON',
  guardiao_da_mina: 'KING', harpia_da_costa: 'HARPIA',
  brigao_do_naufragio: 'BRIGAO', arqueiro_renegado: 'ARQUEIRO',
  caranguejo_blindado: 'CARANGUEJO', afogado: 'AFOGADO',
  harpia_rainha: 'RAINHA', golem_de_cinza: 'GOLEM_CINZA',
  salamandra_de_brasa: 'SALAMANDRA', cultista_da_forja: 'CULTISTA',
  morcego_de_fumaca: 'BAT', capataz_possuido: 'CAPATAZ',
  forjador_cego: 'FORJADOR' };
const BOSSES = ['king', 'dragon', 'guardiao_da_mina', 'harpia_rainha', 'forjador_cego', 'golem_sangue'];

function grabSprite(name) {
  const src = read('src/game/mundo/00-mapas-e-sprites.js');
  const s = src.indexOf(`var ${name} = [`);
  assert.ok(s >= 0, `${name} existe`);
  const body = src.slice(s, src.indexOf('];', s));
  return [...body.matchAll(/"([.A-Za-z]+)"/g)].map(m => m[1])
    .filter(r => r.length >= 16);
}
function loadMobs() {
  const src = read('src/game/arte/01-animacoes-e-icones.js');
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
    'constructo', 'crustaceo', 'conjurador', 'rei', 'dragao', 'forjador', 'olho'])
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
  assert.equal(estado({}, 12), 'telegraph'); // r386: antecipação da curva
  assert.equal(estado({}, 24), 'golpe');
  assert.equal(estado({}, 40), 'recupera');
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
      // corpo contido de propósito: quem se move é o membro
      // (teste de articulação abaixo); balanço grande era a queixa
      assert.ok(Math.max(...dys) - Math.min(...dys) >= 2 ||
        Math.max(...dxs) - Math.min(...dxs) >= 2,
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
    assert.ok(Math.max(...dxs) - Math.min(...dxs) >= 2,
      `${key}: recuo do telegraph oscila`);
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
  const cena = read('src/game/mundo/13-renderizacao-das-cenas.js');
  assert.match(cena, /function mobPoseOf/);
  assert.match(cena, /mobLifePose\(foe\.key, mobSpriteOf\(foe\)/);
  assert.match(cena, /function drawMobAura/);
  assert.match(cena, /function mobBossFx/);
  assert.match(cena, /_mobPhaseFx/);
  assert.match(cena, /prefReduceMotion\)\s*\n\s*return \{ map: mobSpriteOf\(foe\)/);
  assert.match(cena, /var apose = mobPoseOf\(ally, null, \(ai \+ 1\) \* 613\)/); // r385 dessincronia
});

test('articulação: membros alternam em todo estado, não só balanço', () => {
  // Raiz do playtest "só se balançam, não se movimentam": a pose
  // de telegraph era um mapa único por estado (0 células de
  // diferença entre passos) e só dx/dy/sy do corpo oscilavam.
  const { pose } = loadMobs();
  const diff = (a, b, r0, r1, c0, c1) => {
    let n = 0;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++)
      if (a[r][c] !== b[r][c]) n++;
    return n;
  };
  for (const [key, spr] of Object.entries(ALL)) {
    const base = grabSprite(spr);
    for (const estado of ['idle', 'telegraph', 'defesa', 'preparo', 'recupera']) {
      const maps = new Set(); let prev = null, mx = 0;
      for (let t = 0; t < 9000; t += 90) {
        const q = pose(key, base, t, estado, {});
        maps.add(q.map.join('/'));
        if (prev) mx = Math.max(mx,
          diff(prev, q.map, 0, base.length - 1, 0, base[0].length - 1));
        prev = q.map;
      }
      assert.ok(maps.size >= 3,
        `${key}/${estado}: mapa articula (${maps.size} mapas distintos)`);
      assert.ok(mx >= 8,
        `${key}/${estado}: membros mudam de lugar (${mx} células)`);
    }
  }
  // iniciais especificamente: perna sai do chão e arma bombeia
  const goblin = grabSprite('GOBLIN');
  let legMx = 0, armMx = 0, prev = null;
  for (let t = 0; t < 9000; t += 90) {
    const q = pose('goblin', goblin, t, 'telegraph', {});
    if (prev) {
      legMx = Math.max(legMx, diff(prev, q.map, 12, 15, 0, 15));
      armMx = Math.max(armMx, diff(prev, q.map, 7, 11, 13, 15));
    }
    prev = q.map;
  }
  assert.ok(legMx >= 4, `goblin telegraph: pernas alternam (${legMx})`);
  assert.ok(armMx >= 2, `goblin telegraph: arma bombeia (${armMx})`);
});
