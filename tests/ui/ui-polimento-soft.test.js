const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { readCss } = require('../support/css.js');
const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

test('polimento soft: camada presente, sem sombra dura nem navy no ghost', () => {
  const css = readCss();
  assert.ok(css.includes('Polimento soft'));
  const soft = css.slice(css.indexOf('Polimento soft'), css.indexOf('SISTEMA DE INTERFACE'));
  assert.ok(soft.includes('border-image: none'));
  assert.ok(!soft.includes('rgba(43,51,80')); // navy do VOLTAR não volta
  assert.ok(!soft.includes('0 3px 0')); // sem sombra dura de botão
  assert.ok(soft.includes('prefers-reduced-motion'));
});

test('lobby: uma linha de estado em vez de pílulas empilhadas', () => {
  const s = read('src/game/coop/25-multiplayer-flag.js');
  assert.ok(s.includes('estado.join(" · ")'));
  assert.ok(!s.includes('>Conectado</span>')); // padrão não se anuncia
  assert.ok(s.includes('desconectado')); // exceção continua visível
});

test('diário/talentos: selo só quando o estado foge do padrão', () => {
  const s = read('src/game/ui/21-menu.js');
  assert.ok(!s.includes('>Disponível</span>'));
  assert.ok(!s.includes('>Sem pontos</span>'));
  assert.ok(s.includes('>Em andamento</span>'));
  assert.ok(s.includes('>Pronta para entregar</span>'));
});
