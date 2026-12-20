const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const read = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');

// Playtest 2026-12-18: cogumelos insuficientes e gelo do Mago
// impossível de interagir. Trava as duas causas raiz.
test('cogumelos: mundo tem folga sobre o alvo e coleta prévia conta', () => {
  const s00 = read('src/game/mundo/00-mapas-e-sprites.js');
  const mush = [...s00.match(/MUSHROOMS = \[(.*?)\];/s)[1]
    .matchAll(/x:\s*(\d+),\s*y:\s*(\d+)/g)].length;
  assert.equal(mush, 3, 'só 3 pontos de cogumelo');
  assert.match(read('src/game/sistemas/06-estado-e-equipamentos.js'), /MUSHROOM_RESPAWN = 150/);
  assert.match(read('src/game/mundo/15-movimento-e-interacao.js'), /Ainda não é hora de colher/);
  const s05 = read('src/game/mundo/05-grafo-e-dialogos.js');
  assert.match(s05, /accept_shrooms[\s\S]{0,300}qprog\.shrooms = Math\.max/);
});

test('incumbência de classe: ponto vence o ninho adjacente', () => {
  const s16 = read('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js');
  assert.match(s16, /classPoint && tryPoint\(false, classPoint\)/);
  const s19 = read('src/game/ui/19-loja-objetivos-e-minimapa.js');
  assert.match(s19, /CLASS_POINT\[S\.player\.class\]/);
});
