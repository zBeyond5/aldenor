const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');

// Etapa 2A: leitura de sprites, direto dos mapas-fonte.
const src = readFileSync(join(__dirname, '..', '..', 'src/game/mundo/00-mapas-e-sprites.js'), 'utf8');
function spriteMap(name) {
  const start = src.indexOf(`var ${name} = [`);
  assert.ok(start >= 0, `sprite ${name} existe`);
  const end = src.indexOf('];', start);
  const body = src.slice(start, end);
  return [...body.matchAll(/"([.A-Za-z ]{16})"/g)].map(m => m[1].replace(/ /g, '.'));
}
const NAMES = ['SLIME','GOBLIN','SKELETON','WOLF','BAT','SPIDER','GOLEM','KING',
  'HARPIA','ARQUEIRO','CARANGUEJO','RAINHA','GOLEM_CINZA','SALAMANDRA',
  'CULTISTA','CAPATAZ','FORJADOR',
  // Lua Sangrenta: os quatro mobs do evento e as 3 fases do boss
  'ENXAME_OLHOS','VIGIA_CARMESIM','TECELA_CARMESIM',
  'GOLEM_SANGUE_1','GOLEM_SANGUE_2','GOLEM_SANGUE_3'];

test('sprites de inimigos têm silhuetas distintas entre espécies', () => {
  const seen = new Map();
  // Variantes regionais da mesma espécie podem compartilhar forma;
  // a diferenciação é paleta + patente. Espécie nova, forma nova.
  const VARIANTES = { GOLEM_CINZA: 'GOLEM' };
  for (const name of NAMES) {
    const sil = spriteMap(name).map(row => row.replace(/[^.]/g, '#')).join('\n');
    assert.ok(!seen.has(sil) || VARIANTES[name] === seen.get(sil),
      `${name} tem a mesma silhueta de ${seen.get(sil)}`);
    seen.set(sil, name);
  }
});

test('nenhum sprite de inimigo tem pixel isolado flutuando', () => {
  for (const name of NAMES) {
    const map = spriteMap(name);
    for (let r = 0; r < map.length; r++) for (let c = 0; c < map[r].length; c++) {
      if (map[r][c] === '.') continue;
      let neighbors = 0;
      for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nr = r + dr, nc = c + dc;
        if (map[nr] && map[nr][nc] && map[nr][nc] !== '.') neighbors++;
      }
      assert.ok(neighbors > 0, `${name}: pixel isolado em (${c},${r})`);
    }
  }
});
