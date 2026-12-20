// Playtest: morte SAO ~1s, animacao completa antes do card, drops visuais.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const read = p => fs.readFileSync(p, 'utf8');
const fx = read('src/game/arte/08-efeitos-e-acessibilidade.js');
const turnos = read('src/game/combate/18-turnos-e-desfechos.js');
const painel = read('src/game/ui/20-painel-e-hud.js');
const cena = read('src/game/mundo/13-renderizacao-das-cenas.js');
test('morte desintegra ~1s no contato, com som e vibracao', () => {
  assert.match(fx, /dissolve: 1000/);
  assert.match(fx, /qi < \(\(e\.h/);
  assert.match(fx, /foe\._deathAt = wait > 16 \? FX\.heroImpactAt/);
  assert.match(fx, /hapticImpact\("derrota"\); sfx\("morte"\)/);
  assert.match(read('src/game/audio/07-audio-e-musica.js'), /name === "morte"/);
  assert.match(cena, /foeVisible\(b\)/);
});
test('conclusao espera animacao + morte; pular conclui sem travar', () => {
  assert.match(turnos, /FX\.lastHeroAnimAt \+ 840/);
  assert.match(turnos, /impactEnd \+ \(prefReduceMotion \? 250 : 1000\)/);
  assert.match(turnos, /b\._finishEnd = function/);
  assert.match(fx, /S\.battle\._finishEnd/);
});
test('card mostra sprite do drop com moldura de raridade', () => {
  assert.match(painel, /function dropVisualOf/);
  assert.match(painel, /post-drop-slot rar-frame-/);
  assert.match(painel, /data-icon=/);
  assert.match(turnos, /dropVisuals\.concat\(lines\.slice\(1\)\)/);
  assert.match(read('src/game/coop/25-multiplayer-flag.js'), /dropVisualOf\(l\)/);
  assert.match(read('src/styles/17-combate.css'), /\.post-drop-slot\{/);
});
