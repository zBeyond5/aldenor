// Simulação da economia da primeira hora (r27): tabela de encontros
// diurna da floresta (15-movimento: slime 45%, goblin 37%, esqueleto
// 18% a partir do nível 2), recompensas do catálogo ENEMIES reais,
// XP nível×25, dano max(1, round(bruto*8/(8+DEF))). Mede ouro/XP por
// batalha, batalhas até nível 3, dano recebido e se poção (15) e
// espada+armadura (105) cabem no ouro entregue sem grind forçado.
// Uso: node tools/simulacoes/sim-economia.mjs [N]
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../src/game/arte/01-animacoes-e-icones.js', import.meta.url), 'utf8');
const EN = {};
for (const m of src.matchAll(/(\w+):\s*\{\s*name: "[^"]+",\s*sprite: \w+,\s*pal: [^,]+,\s*hp: (\d+),\s*atk: (\d+),\s*def: (\d+),\s*xp: (\d+),\s*gold: (\d+)/g))
  EN[m[1]] = {hp: +m[2], atk: +m[3], def: +m[4], xp: +m[5], gold: +m[6]};
const damage = (raw, def) => Math.max(1, Math.round(raw * 8 / (8 + def)));
let seed = 1234567;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const N = Number(process.argv[2] || 20000);
let battles = 0, gold = 0, xp = 0, dmgTaken = 0, runs = 0, affordBoth = 0;
for (let i = 0; i < N; i++) {
  let lvl = 1, curXp = 0, g = 20, b = 0, taken = 0; // ouro inicial 20
  while (lvl < 3 && b < 60) {
    const r = rnd();
    const key = lvl < 2 ? (r < 0.45 ? 'slime' : 'goblin')
      : (r < 0.45 ? 'slime' : r < 0.82 ? 'goblin' : 'skeleton');
    const e = EN[key];
    const heroDmg = damage(7 + (lvl - 1) * 2 + 1, e.def); // ATK base 7, +2/nível, bruto médio +1
    const turns = Math.ceil(e.hp / heroDmg);
    taken += Math.max(0, turns - 1) * damage(e.atk + 1, 2 + (lvl - 1)); // DEF base 2, +1/nível (18:524)
    g += e.gold + (lvl - 1) * 2; curXp += e.xp; b++;
    while (curXp >= lvl * 25) { curXp -= lvl * 25; lvl++; }
  }
  runs++; battles += b; gold += g; xp += curXp; dmgTaken += taken;
  if (g >= 105) affordBoth++; // espada 60 + armadura 45, sem missões
}
const avg = x => (x / runs).toFixed(1);
console.log(`primeira hora (${N} corridas até nível 3, só floresta diurna):`);
console.log(`batalhas até nível 3: ${avg(battles)} · ouro acumulado (inicial 20): ${avg(gold)}`);
const pocLiquidas = Math.max(0, dmgTaken / runs / 16 - 2); // 2 poções iniciais (06)
console.log(`dano recebido total: ${avg(dmgTaken)} HP · poções líquidas (16 HP, menos 2 iniciais): ${pocLiquidas.toFixed(1)} = ${Math.round(pocLiquidas * 15)} de ouro`);
console.log(`espada+armadura (105) sem missões: ${(100 * affordBoth / runs).toFixed(0)}% das corridas já pagam ao nível 3`);
console.log(`missões secundárias somam 65 de ouro (slimes 25 + goblins 40) além disso`);
// Arbitragem: nenhum item comprável pode ser revendível por >= preço.
const s04 = fs.readFileSync(new URL('../../src/game/mundo/04-costa-e-minas.js', import.meta.url), 'utf8');
const shop = [...s04.matchAll(/\{ id: "(\w+)",\s+price: (\d+)/g)].map(m => [m[1], +m[2]]);
const sellBlock = s04.match(/COSTA_SELL = \{([^}]+)\}/)[1];
const sell = Object.fromEntries([...sellBlock.matchAll(/(\w+): (\d+)/g)].map(m => [m[1], +m[2]]));
const arb = shop.filter(([id, p]) => sell[id] !== undefined && sell[id] >= p);
console.log(arb.length === 0
  ? 'arbitragem compra→venda: nenhuma (ids de loja e venda disjuntos ou venda < compra)'
  : 'ARBITRAGEM: ' + JSON.stringify(arb));
if (arb.length) process.exit(1);
