// r59 (origem: auditoria paralela C2): tabelas duplicadas core x
// legado sem trava — editar um lado só era deriva silenciosa
// (mesma classe do defeito da r46). Compara os literais reais.
const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function literal(file, name) {
  const src = readFileSync(join(__dirname, '..', '..', file), 'utf8');
  const at = src.indexOf('var ' + name + ' = ');
  assert.ok(at >= 0, name + ' não encontrado em ' + file);
  let i = src.indexOf('=', at) + 1;
  while (/\s/.test(src[i])) i++;
  const open = src[i], close = open === '{' ? '}' : ']';
  let depth = 0, inStr = false;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (inStr) { if (c === '"' && src[j - 1] !== '\\') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === open) depth++;
    else if (c === close && --depth === 0)
      return eval('(' + src.slice(i, j + 1) + ')'); // literal de dados do repo
  }
  throw new Error('literal sem fechamento: ' + name);
}

test('r59 (paralelo C2): elements core = legado (02)', async () => {
  const core = await import('../../src/shared/regras/elements.js');
  const f = 'src/game/combate/02-missoes-classes-e-combate.js';
  assert.deepEqual(literal(f, 'STATUS_DEFS'), core.STATUS_DEFS_OF);
  assert.deepEqual(literal(f, 'ELEMENT_LABELS'), core.ELEMENT_LABELS_OF);
  assert.deepEqual(literal(f, 'ELEMENT_OPPOSITE'), core.ELEMENT_OPPOSITE_OF);
  assert.deepEqual(literal(f, 'WEAPON_ELEMENT_STATUS'), core.WEAPON_ELEMENT_STATUS_OF);
  assert.deepEqual(literal(f, 'ARCHETYPE_CHALLENGE'), core.ARCHETYPE_CHALLENGE_OF);
});

test('r59 (paralelo C2): tier2 core = legado (02/04)', async () => {
  const core = await import('../../src/shared/regras/tier2.js');
  assert.deepEqual(literal('src/game/mundo/04-costa-e-minas.js', 'COSTA_LOOT'), core.COSTA_LOOT_OF);
  assert.deepEqual(literal('src/game/mundo/04-costa-e-minas.js', 'MINAS_LOOT'), core.MINAS_LOOT_OF);
  // ITEMS_TIER2: core é projeção (sem range/source/upgradeStat,
  // que só o legado usa p/ apresentação/reforço); campos comuns
  // têm de ser idênticos item a item.
  const legado = literal('src/game/combate/02-missoes-classes-e-combate.js', 'ITEMS_TIER2');
  const proj = legado.map(({ range, source, upgradeStat, ...resto }) => resto);
  assert.deepEqual(proj, core.ITEMS_TIER2_OF);
});
