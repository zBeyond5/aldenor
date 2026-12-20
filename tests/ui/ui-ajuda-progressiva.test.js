const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const read = p => fs.readFileSync(path.join(__dirname, '..', '..', p), 'utf8');

test('ajuda progressiva: Capítulo II só depois de descoberto', () => {
  const s = read('src/game/ui/21-menu.js');
  const help = s.slice(s.indexOf('S.mode === "help"'), s.indexOf('S.mode === "save"'));
  // Costa/cadeados/elementos atrás da cerimônia; Minas atrás do Fragmento.
  assert.ok(help.includes('ceremonyDone()'));
  assert.ok(help.indexOf('ceremonyDone()') < help.indexOf('Costa do Naufrágio'));
  assert.ok(help.indexOf('fragmentProgress("fragmento_da_mare")') < help.indexOf('Minas de Brasa'));
  // Relíquias/Elite são avançado: só após Malachar. Bolsa é básica: sempre.
  assert.ok(help.indexOf('S.bossDead') < help.indexOf('Relíquias de dificuldade'));
  assert.ok(help.includes('99 consumíveis'));
});
