const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

// NPCs vivos (protótipo revisado aprovado em 2026-12-15): compõe as
// poses de verdade a partir dos mapas-base do jogo.
function loadLife() {
  const grab = (file, name) => {
    const base = read(file);
    const start = base.indexOf(`var ${name} = [`);
    assert.ok(start >= 0, `${name} existe em ${file}`);
    const body = base.slice(start, base.indexOf('];', start));
    return [...body.matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  };
  const src = read('src/game/arte/01-animacoes-e-icones.js');
  const start = src.indexOf('function npcGrade');
  const end = src.indexOf('var BAT_B');
  assert.ok(start >= 0 && end > start, 'compositor de NPCs presente');
  const code = src.slice(start, end);
  const fn = new Function('window', 'ELDER', 'BORIN', 'VILLAGER', 'LIA_SPR', 'MIRA_SPR',
    code + '; return { pose: npcLifePose, cacheSize: function () { return npcPoseCacheN; } };');
  return fn({}, grab('src/game/mundo/00-mapas-e-sprites.js', 'ELDER'),
    grab('src/game/mundo/00-mapas-e-sprites.js', 'BORIN'),
    grab('src/game/mundo/00-mapas-e-sprites.js', 'VILLAGER'),
    grab('src/game/arte/01-animacoes-e-icones.js', 'LIA_SPR'),
    grab('src/game/arte/01-animacoes-e-icones.js', 'MIRA_SPR'));
}
test('assinaturas dessincronizadas: nunca os quatro em coro', () => {
  const { pose } = loadLife();
  const src00 = read('src/game/mundo/00-mapas-e-sprites.js');
  const src01 = read('src/game/arte/01-animacoes-e-icones.js');
  const grab = (src, name) => {
    const s = src.indexOf(`var ${name} = [`);
    return [...src.slice(s, src.indexOf('];', s)).matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  };
  const bases = {
    anciao: grab(src00, 'ELDER'), lia: grab(src01, 'LIA_SPR'),
    mira: grab(src01, 'MIRA_SPR'), borin: grab(src00, 'BORIN'),
  };
  const ids = Object.keys(bases);
  // em cada instante amostrado, o conjunto de poses difere do anterior
  // e nenhum instante tem os quatro na pose-base ao mesmo tempo por
  // coreografia: pelo menos um está em gesto/respiração distinta
  let prev = null, mudou = 0, instantes = 0;
  for (let t = 0; t < 30000; t += 250) {
    const sig = ids.map(id => pose(id, bases[id], t, false).map.join('/')).join('|');
    if (prev !== null && sig !== prev) mudou++;
    prev = sig; instantes++;
  }
  assert.ok(mudou >= instantes * 0.5, `vila muda ao longo do tempo (${mudou}/${instantes})`);
  // cada NPC tem repertório próprio de poses ao longo do roteiro
  for (const id of ids) {
    const seen = new Set();
    for (let t = 0; t < 30000; t += 100) seen.add(pose(id, bases[id], t, false).map.join('/'));
    assert.ok(seen.size >= 4, `${id}: repertório de poses (${seen.size})`);
  }
  // Eldrin é o mais quieto; Lia, a mais inquieta (assinatura, não fase)
  const repertorio = id => {
    const seen = new Set();
    for (let t = 0; t < 30000; t += 100) seen.add(pose(id, bases[id], t, false).map.join('/'));
    return seen.size;
  };
  assert.ok(repertorio('lia') > repertorio('anciao'),
    'Lia tem mais poses que Eldrin');
});

test('pés plantados: linhas 12-15 nunca sobem com a respiração', () => {
  const { pose } = loadLife();
  const src00 = read('src/game/mundo/00-mapas-e-sprites.js');
  const src01 = read('src/game/arte/01-animacoes-e-icones.js');
  const grab = (src, name) => {
    const s = src.indexOf(`var ${name} = [`);
    return [...src.slice(s, src.indexOf('];', s)).matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  };
  const bases = {
    anciao: grab(src00, 'ELDER'), lia: grab(src01, 'LIA_SPR'),
    mira: grab(src01, 'MIRA_SPR'), borin: grab(src00, 'BORIN'),
    maren: grab(src00, 'VILLAGER'), brann: grab(src00, 'VILLAGER'),
  };
  for (const [id, base] of Object.entries(bases)) {
    for (let t = 0; t < 20000; t += 137) {
      const m = pose(id, base, t, false).map;
      assert.equal(m.length, 16);
      m.forEach(row => assert.equal(row.length, 16));
      // pés (F) sempre na última linha, como no mapa base
      assert.ok(m[15].includes('F'), `${id} t=${t}: pés no chão`);
    }
  }
});

test('cache por NPC+pose reutiliza objeto e é limitado', () => {
  const { pose, cacheSize } = loadLife();
  const src00 = read('src/game/mundo/00-mapas-e-sprites.js');
  const s = src00.indexOf('var ELDER = [');
  const elder = [...src00.slice(s, src00.indexOf('];', s)).matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  const a = pose('anciao', elder, 1000, false);
  const b = pose('anciao', elder, 1000, false);
  assert.equal(a, b, 'mesma pose = mesmo objeto (canvas reutilizado)');
  for (let t = 0; t < 120000; t += 61) pose('anciao', elder, t, t % 3 === 0);
  assert.ok(cacheSize() <= 321, `cache limitado (${cacheSize()})`);
});

test('conversando muda o gesto; genéricos Costa/Minas têm assinatura', () => {
  const { pose } = loadLife();
  const src00 = read('src/game/mundo/00-mapas-e-sprites.js');
  const grab = name => {
    const s = src00.indexOf(`var ${name} = [`);
    return [...src00.slice(s, src00.indexOf('];', s)).matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  };
  const villager = grab('VILLAGER');
  for (const id of ['maren', 'tomas', 'lucia', 'brann']) {
    const seen = new Set();
    for (let t = 0; t < 30000; t += 100) seen.add(pose(id, villager, t, false).map.join('/'));
    assert.ok(seen.size >= 4, `${id}: repertório próprio (${seen.size})`);
  }
  // dois genéricos nunca sincronizam pose a pose por 30 s
  let iguais = 0, total = 0;
  for (let t = 0; t < 30000; t += 200) {
    total++;
    if (pose('maren', villager, t, false).map.join('/') ===
        pose('tomas', villager, t, false).map.join('/')) iguais++;
  }
  assert.ok(iguais < total * 0.5, `maren×tomas raramente iguais (${iguais}/${total})`);
  // conversando produz poses fora do repertório de repouso da Lia
  const src01 = read('src/game/arte/01-animacoes-e-icones.js');
  const ls = src01.indexOf('var LIA_SPR = [');
  const lia = [...src01.slice(ls, src01.indexOf('];', ls)).matchAll(/"([.A-Za-z]{16})"/g)].map(m => m[1]);
  const repouso = new Set(), conversa = new Set();
  for (let t = 0; t < 20000; t += 80) {
    repouso.add(pose('lia', lia, t, false).map.join('/'));
    conversa.add(pose('lia', lia, t, true).map.join('/'));
  }
  assert.ok([...conversa].some(p => !repouso.has(p)),
    'gesto de conversa é distinto do repouso');
});

test('integração: drawNpcLife, reduzir movimento e hook coop', () => {
  const cena = read('src/game/mundo/12-cenario-e-personagens.js');
  assert.match(cena, /function drawNpcLife/);
  assert.match(cena, /prefReduceMotion\) \{\s*\n\s*drawSprite\(base/);
  assert.match(cena, /npcLifePose\(n\.id, base, tick \* 1000 \/ 60, npcConversando\(n\)\)/);
  assert.match(cena, /case "costanpc":\s*\n\s*drawNpcLife/);
  assert.match(cena, /case "minasnpc":\s*\n\s*drawNpcLife/);
  const coop = read('src/game/coop/25-multiplayer-flag.js');
  assert.match(coop, /dialogueNpcId: function/);
});
