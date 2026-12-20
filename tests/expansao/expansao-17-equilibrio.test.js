const assert = require('node:assert/strict');
const test = require('node:test');

test('17: matriz completa 5 solos + 15 duplas, sem trava nem inválida', async () => {
  const eq = await import('../../tools/expansao/equilibrio.mjs');
  const rel = eq.rodarMatriz();
  // 5 classes × 2 equipamentos × 4 cenários; 15 duplas idem
  assert.equal(Object.keys(rel.solo).length, 40);
  assert.equal(Object.keys(rel.coop).length, 120);
  assert.equal(Object.keys(rel.invertida).length, 15);
  const ativas = ['muralha', 'quebra_guarda', 'passo_recuado', 'marca_caca',
    'cortina_fumaca', 'lamina_retorno', 'laco_gelo', 'descarga_arcana',
    'elo_luz', 'selo_aurora'];
  for (const grupo of ['solo', 'coop']) {
    const uso = {};
    for (const [chave, v] of Object.entries(rel[grupo])) {
      assert.equal(v.novo.n, 20, chave + ' 20 sementes');
      assert.equal(v.novo.travadas, 0, chave + ' sem trava/repetição infinita');
      assert.equal(v.novo.invalidas, 0, chave + ' sem ação inválida');
      assert.ok(v.novo.taxa >= v.base.taxa,
        chave + ' novo não piora a base (' + v.novo.taxa + ' vs ' + v.base.taxa + ')');
      for (const [k, x] of Object.entries(v.novo.uso)) uso[k] = (uso[k] || 0) + x;
      for (const f of v.novo.falhas) {
        assert.ok(Number.isInteger(f.seed) && Array.isArray(f.acoes),
          'falha guarda seed e ações');
      }
    }
    for (const at of ativas)
      assert.ok(uso[at] > 0, grupo + ' usa ' + at + ' (' + (uso[at] || 0) + ')');
  }
  // ordem invertida viável e duplas sem curador viáveis
  for (const [dupla, v] of Object.entries(rel.invertida))
    assert.ok(v.taxa > 0, 'invertida ' + dupla);
  const semCurador = Object.entries(rel.coop)
    .filter(([k]) => !k.includes('clerigo'));
  assert.ok(semCurador.length > 0);
  for (const [k, v] of semCurador)
    assert.ok(v.novo.taxa > 0, 'sem curador viável: ' + k);
});

test('17: saída sem MP termina para as cinco classes', async () => {
  const eq = await import('../../tools/expansao/equilibrio.mjs');
  for (const classId of eq.CLASSES) {
    const r = eq.simSolo(classId, 'comum', 'comum', 1700, true, 0);
    assert.ok(['won', 'lost'].includes(r.fase),
      classId + ' sem MP termina (' + r.fase + ')');
    assert.equal(r.invalidas, 0, classId);
  }
});
