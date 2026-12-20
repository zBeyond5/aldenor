const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { saveCodec } = require('../support/save-codec');

const ROOT = join(__dirname, '..', '..');
const FIX = join(__dirname, '..', 'fixtures', 'expansao');

test('02: inventário determinístico, por ID, com donos e lacunas', async () => {
  const { buildInventory, renderInventory } = await import('../../tools/expansao/inventario.mjs');
  const a = buildInventory();
  const b = buildInventory();
  assert.deepEqual(a, b);
  assert.equal(renderInventory(a), renderInventory(b));
  // arquivo gerado confere com a geração (duas gerações sem diferença)
  const onDisk = readFileSync(join(ROOT, 'docs/expansao/INVENTARIO.json'), 'utf8');
  assert.equal(onDisk, JSON.stringify(a, null, 2) + '\n');
  for (const cat of ['especies','variantes','chefes','eventos','recompensas','talentos','pontos','missoes','estados','mecanicasEnsinaveis','classes','habilidades','itens','regioes'])
    assert.ok(Array.isArray(a.categorias[cat]) && a.categorias[cat].length, cat);
  const ids = (cat) => a.categorias[cat].map((x) => x.id);
  assert.ok(ids('especies').includes('dragon'));
  assert.ok(ids('chefes').includes('dragon'));
  assert.ok(ids('classes').includes('mago'));
  assert.ok(ids('talentos').includes('poder'));
  assert.ok(ids('missoes').includes('slimes'));
  for (const [cat, rows] of Object.entries(a.categorias)) {
    const seen = new Set();
    for (const r of rows) {
      assert.ok(r.id && r.fonte && r.dono, `${cat}:${r.id}`);
      assert.ok(!seen.has(r.id), `duplicado ${cat}:${r.id}`);
      seen.add(r.id);
    }
    assert.deepEqual(ids(cat), [...ids(cat)].sort(), `${cat} ordenado`);
  }
  const lacunas = a.lacunas.map((l) => l.id);
  for (const id of ['clima','pistas','ajuda','colecao','arvore']) assert.ok(lacunas.includes(id), id);
  assert.ok(a.fontes.some((f) => f.tipo === 'gerado' && f.caminho.includes('world-data')));
  assert.ok(a.fontes.some((f) => f.tipo === 'fonte'));
});

const MARCOS = {
  'inicio.json': { lvl: 1, classe: 'cavaleiro', cerimonia: false, capitulo2: false },
  'pre-cerimonia.json': { lvl: 5, classe: 'cavaleiro', cerimonia: false, capitulo2: false, bossDead: true },
  'pos-cerimonia.json': { lvl: 6, classe: 'mago', cerimonia: true, capitulo2: true },
  'fim-capitulo2.json': { lvl: 12, classe: 'mago', cerimonia: true, capitulo2: true, concluido: true },
  'ngplus.json': { lvl: 12, classe: 'mago', cerimonia: false, capitulo2: false, ngTier: 1 },
  'inventario-cheio.json': { lvl: 8, classe: 'cavaleiro', cerimonia: true, capitulo2: true, restaurativos: 99 },
};

function loadFixture(codec, payload) {
  const code = codec.encodePayloadV4(structuredClone(payload));
  const res = codec.decodeSave(code);
  assert.equal(res.ok, true, res.error);
  return res.payload;
}

test('02: fixtures carregam pelo caminho real (decodeSave v4) com marco válido', () => {
  const codec = saveCodec();
  for (const [file, marco] of Object.entries(MARCOS)) {
    const fx = JSON.parse(readFileSync(join(FIX, file), 'utf8'));
    assert.ok(fx.marco && fx.direitos, file);
    const p = loadFixture(codec, fx.payload);
    assert.equal(p.lvl, marco.lvl, file);
    assert.equal(p.player.class, marco.classe, file);
    assert.equal(codec.ceremonyDone(p), marco.cerimonia, file);
    assert.equal(p.capitulo2, marco.capitulo2, file);
    if (marco.bossDead !== undefined) assert.equal(p.bossDead, marco.bossDead, file);
    if (marco.concluido) assert.equal(p.capitulo2Concluido, true, file);
    if (marco.ngTier) assert.equal(p.ngPlus.tier, marco.ngTier, file);
    if (marco.restaurativos) {
      const total = p.potions + p.potionsMaior + p.ess + p.elixirs +
        Object.values(p.bag || {}).reduce((s, n) => s + n, 0);
      assert.equal(total, marco.restaurativos, file);
    }
    // posição válida: dentro da grade e fora de tile sólido conhecido
    assert.ok(p.px >= 0 && p.px < 30 && p.py >= 0 && p.py < 20, file);
    assert.ok(['vila','cripta','costa_do_naufragio','interior_do_farol','minas_de_brasa','coracao_da_mina','galeria_inundada'].includes(p.mapId), file);
    assert.ok(p.hp > 0 && p.hp <= p.maxHp, file);
  }
});

test('02: fixture de dupla tem progressos diferentes e ambos válidos', () => {
  const codec = saveCodec();
  const fx = JSON.parse(readFileSync(join(FIX, 'dupla-progressos-diferentes.json'), 'utf8'));
  const a = loadFixture(codec, fx.jogadores[0].payload);
  const b = loadFixture(codec, fx.jogadores[1].payload);
  assert.notEqual(a.lvl, b.lvl);
  assert.notEqual(codec.ceremonyDone(a), codec.ceremonyDone(b));
  assert.ok(fx.campanha && fx.campanha.dono === 'servidor-autoritativo');
  assert.ok(existsSync(join(FIX, 'README.md')));
});
