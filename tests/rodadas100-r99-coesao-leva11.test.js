// r99: coesão leva11 D1/D2/D4/D5/D7 + fontes L7-6.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
import {turnosTextOf} from '../core/combat.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('D2 plural core sem (s)',()=>{
  assert.equal(turnosTextOf(1),'1 turno'); assert.equal(turnosTextOf(3),'3 turnos');
  for(const f of ['core/combat.js','src/game/18-turnos-e-desfechos.js'])
    assert.doesNotMatch(read(f),/turno\(s\)/);
});
test('D1 grade 4 colunas + dica fora; D4 disabled distinto; fontes ≥11',()=>{
  const css=read('src/styles.css');
  assert.match(css,/cmd-items-grid \{ grid-template-columns: repeat\(4, 1fr\)/);
  assert.match(css,/cmd-page-hint \{ display: none; \}/);
  assert.match(css,/\.act-btn:disabled \{[^}]*border: 1px dashed/); // leva176 contraste
  assert.doesNotMatch(css.split('\n').filter(l=>!l.includes('::before')).join('\n'),/font-size: (7\.5|8\.5|10\.5|11|11\.5)px/);
});
test('D5 bolsa cheia inline; D7 % anima e banner não empilha',()=>{
  const s=read('src/game/20-painel-e-hud.js');
  assert.match(s,/Bolsa cheia \(/);
  assert.match(s,/post-xp-pct/); assert.match(s,/stepPct/);
  assert.match(s,/if \(postBattleCard\) levelBannerLvl = 0/);
});
