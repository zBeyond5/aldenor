'use strict';
/* Playtest B Pro: botoes sem placa/icone ilegivel e clima+horario
   sumidos do HUD. Trava placa de toque, fase visivel e clima. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const ler = (f) => readFileSync(join(__dirname, '..', '..', f), 'utf8');
test('HUD: clima+horario visiveis junto do HP', () => {
  const css = ler('src/styles/09-hud.css');
  assert.match(css, /\.hud \.phase\{display:inline-block!important/);
  assert.doesNotMatch(css, /\.hud \.phase\{display:none/);
  const hud = ler('src/game/ui/20-painel-e-hud.js');
  assert.match(hud, /climaRegional/);
  assert.match(hud, /Céu aberto/);
  assert.match(hud, /Tempestade/);
});
test('botoes de exploracao com placa e alvo >=48px', () => {
  const css = ler('src/styles/09-hud.css');
  assert.match(css, /#btnMenu,#btnMapToggle,#btnQuick,#btnSound\{/);
  assert.match(css, /min-width:48px;min-height:48px/);
  assert.match(css, /touch-action:manipulation/);
});
test('icones mapa/mochila ocos, nao massa solida', () => {
  const ico = ler('src/game/arte/01-animacoes-e-icones.js');
  assert.match(ico, /mochila: \[\[6,1,4,2\]/);
  assert.doesNotMatch(ico, /mochila: \[\[6,2,4,2\],\[4,4,8,3\],\[3,7,10,7\]\]/);
});
