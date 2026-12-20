const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
// r63 (paralelo leva2 B2+B3): Clérigo abre cadeado, imunidade
// ensinada, custo da Bola de Fogo catálogo = ação (4).
test('r63: Maça da Mina fogo/queimadura abre Golpe de Pedra inteiro', async () => {
  const el = await import('../../src/shared/regras/elements.js');
  assert.deepEqual(el.WEAPON_ELEMENT_STATUS_OF.maca_da_mina,
    { element: 'fogo', status: 'queimadura' });
  const locks = el.ARCHETYPE_CHALLENGE_OF.brutamontes_da_mina.charges
    .find(c => c.id === 'golpe_de_pedra').locks;
  assert.ok(locks.every(l =>
    (l.type === 'status' && l.value === 'queimadura') ||
    (l.type === 'elemento' && l.value === 'fogo')));
});
test('r63: Ajuda ensina imunidade e catálogo cobra 4', async () => {
  const ajuda = fs.readFileSync('src/game/ui/21-menu.js', 'utf8');
  assert.ok(ajuda.includes('imunidade causa 0'));
  const cls = await import('../../src/shared/regras/classes.js');
  const skills = cls.SKILLS_OF || cls.SKILLS;
  assert.equal(skills.find(s => s.id === 'bola_de_fogo').mp, 4);
});
