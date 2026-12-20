// Auditoria de alcançabilidade (r22): BFS em TODOS os mapas a partir
// do spawn real, com as arestas de teleporte do jogo (escada do Farol
// Partido sobe ao topo isolado; portão D abre por interação). Todo
// NPC, ponto de interação, encontro e tile andável precisa ser
// alcançável ou adjacente a tile alcançável. Falha (exit 1) se algo
// ficar órfão — roda em <1s, sem navegador.
// Uso: node tools/auditoria/auditoria-mapas.mjs
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const s00 = read('src/game/mundo/00-mapas-e-sprites.js');
const s04 = read('src/game/mundo/04-costa-e-minas.js');
function rowsOf(name) {
  const m = s00.match(new RegExp('var ' + name + ' = \\[(.*?)\\];', 's'));
  return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
}
function points(src, name) { // { id: {x,y,...} } ou [{id,x,y}]
  const i = src.indexOf('var ' + name + ' =');
  const ends = [src.indexOf('\n    };', i), src.indexOf('\n    ];', i)].filter(e => e > i);
  const seg = src.slice(i, Math.min(...ends));
  const out = [];
  for (const m of seg.matchAll(/(\w+):\s*\{([^}]*?x:\s*(\d+),\s*y:\s*(\d+)[^}]*)\}/g))
    out.push({ id: m[1], x: +m[3], y: +m[4], rest: m[2] });
  for (const m of seg.matchAll(/\{\s*id:\s*"(\w+)"[^}]*?x:\s*(\d+),\s*y:\s*(\d+)/g))
    out.push({ id: m[1], x: +m[2], y: +m[3], rest: '' });
  return out;
}
const SOLID = new Set(['T', 'W', 'C', 'F', 'o']); // D abre por interação
/* r33: colisão de entidades entra no BFS — sem ela a auditoria
   aprovava o Borin, cercado por casa+Mira+árvores sem tile
   adjacente alcançável (loja impossível no solo e no coop). */
function entityBlocked(name) {
  const blocked = new Set();
  const add = (x, y) => blocked.add(x + ',' + y);
  if (name.startsWith('MAP (')) {
    for (const h of points(s00, 'HOUSES'))
      for (let dx = 0; dx <= 2; dx++) for (let dy = 0; dy <= 1; dy++) add(h.x + dx, h.y + dy);
    for (const n of points(s00, 'NPCS')) add(n.x, n.y);
    add(20, 14); // baú do lago
  } else if (name.startsWith('MAP3')) {
    for (const n of points(s00, 'COSTA_NPCS')) add(n.x, n.y);
    for (const n of points(s00, 'COSTA_POINTS')) add(n.x, n.y);
  } else if (name.startsWith('MAP4')) {
    for (const n of points(s00, 'MINAS_NPCS')) add(n.x, n.y);
    for (const n of points(s00, 'MINAS_POINTS'))
      if (/MINAS_MAP_ID/.test(n.rest)) add(n.x, n.y);
  } else if (name.startsWith('MAP5')) {
    for (const n of points(s00, 'MINAS_POINTS'))
      if (/CORACAO_MAP_ID/.test(n.rest)) add(n.x, n.y);
  }
  return blocked;
}
function bfs(rows, seeds, blocked = new Set()) {
  const seen = new Set(seeds.map(s => s.join(',')));
  const q = [...seeds];
  while (q.length) {
    const [x, y] = q.pop();
    for (const [nx, ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      const k = nx + ',' + ny;
      if (seen.has(k) || ny < 0 || ny >= rows.length || nx < 0 || nx >= rows[0].length) continue;
      if (SOLID.has(rows[ny][nx]) || blocked.has(k)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
const adj = (seen, x, y) => seen.has(x+','+y) || seen.has((x+1)+','+y) ||
  seen.has((x-1)+','+y) || seen.has(x+','+(y+1)) || seen.has(x+','+(y-1));
// spawns reais (grafo/movimento) + teleporte da escada do farol
const MAPS = [
  { name: 'MAP (vila)', rows: rowsOf('MAP'), seeds: [[5, 17]] },
  { name: 'MAP2 (cripta)', rows: rowsOf('MAP2'), seeds: [[15, 17]] },
  { name: 'MAP3 (costa)', rows: rowsOf('MAP3'), seeds: [[2, 16], [26, 6]] },
  { name: 'MAP4 (minas)', rows: rowsOf('MAP4'), seeds: [[3, 6]] },
  { name: 'MAP5 (coração)', rows: rowsOf('MAP5'), seeds: [[3, 16]] },
];
const targets = {
  'MAP (vila)': [...points(s00, 'NPCS'),
    { id: 'bau_lago', x: 20, y: 14 }, { id: 'mausoleu', x: 24, y: 9 },
    ...[...s00.match(/MUSHROOMS = \[(.*?)\]/s)[1].matchAll(/x:\s*(\d+),\s*y:\s*(\d+)/g)]
      .map((m, i) => ({ id: 'cogumelo' + i, x: +m[1], y: +m[2] }))],
  'MAP2 (cripta)': [{ id: 'rei', x: 15, y: 3 }, { id: 'bau_cripta', x: 15, y: 2 },
    { id: 'saida', x: 15, y: 18 }],
  'MAP3 (costa)': [...points(s00, 'COSTA_NPCS'), ...points(s00, 'COSTA_POINTS'),
    ...points(s04, 'COSTA_ENCOUNTERS')],
  'MAP4 (minas)': [...points(s00, 'MINAS_NPCS'),
    ...points(s00, 'MINAS_POINTS').filter(p => /MINAS_MAP_ID/.test(p.rest)),
    ...points(s04, 'MINAS_ENCOUNTERS').filter(p => /MINAS_MAP_ID/.test(p.rest))],
  'MAP5 (coração)': [...points(s00, 'MINAS_POINTS').filter(p => /CORACAO_MAP_ID/.test(p.rest)),
    ...points(s04, 'MINAS_ENCOUNTERS').filter(p => /CORACAO_MAP_ID/.test(p.rest))],
};
let fails = 0, totalTargets = 0;
for (const m of MAPS) {
  const seen = bfs(m.rows, m.seeds, entityBlocked(m.name));
  let walk = 0, orphan = [];
  const blocked = entityBlocked(m.name);
  m.rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (!SOLID.has(c) && !blocked.has(x + ',' + y)) {
      walk++; if (!seen.has(x + ',' + y)) orphan.push(x + ',' + y);
    }
  }));
  const bad = (targets[m.name] || []).filter(t => !adj(seen, t.x, t.y));
  totalTargets += (targets[m.name] || []).length;
  console.log(`${m.name}: ${seen.size}/${walk} tiles alcançáveis, ` +
    `${(targets[m.name] || []).length} alvos, órfãos ${orphan.length}, alvos inalcançáveis ${bad.length}` +
    (bad.length ? ' [' + bad.map(b => b.id).join(', ') + ']' : '') +
    (orphan.length ? ' tiles: ' + orphan.slice(0, 10).join(' ') : ''));
  fails += orphan.length + bad.length;
}
console.log(fails === 0
  ? `OK: 5 mapas, ${totalTargets} alvos (NPCs/pontos/encontros) alcançáveis, 0 tiles órfãos`
  : `FALHA: ${fails} itens inalcançáveis`);
process.exit(fails ? 1 : 0);
