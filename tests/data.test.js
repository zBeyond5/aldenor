const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { runInNewContext } = require('node:vm');

test('os cinco mapas preservam as dimensões gravadas no jogo', () => {
  const filename = join(__dirname, '..', 'src', 'game', '00-mapas-e-sprites.js');
  const data = {};
  runInNewContext(readFileSync(filename, 'utf8'), data, { filename, timeout: 1000 });

  assert.equal(data.COLS, 30);
  assert.equal(data.ROWS, 20);
  for (const name of ['MAP', 'MAP2', 'MAP3', 'MAP4', 'MAP5']) {
    const map = data[name];
    assert.ok(Array.isArray(map), name);
    assert.equal(map.length, data.ROWS, name);
    for (const [index, row] of map.entries()) {
      assert.equal(typeof row, 'string', `${name}, linha ${index + 1}`);
      // O Coração da Mina tem uma linha de 28 caracteres no original.
      const width = name === 'MAP5' && index === 12 ? 28 : data.COLS;
      assert.equal(row.length, width, `${name}, linha ${index + 1}`);
    }
  }
});
