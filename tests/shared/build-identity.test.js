const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { promisify } = require('node:util');

const root = join(__dirname, '..', '..');
const run = promisify(execFile);

// A identidade byte a byte com original/index.html provou a
// modularização (2026-12-12). Desde a primeira correção intencional
// em src/ (interruptor de movimento, 2026-12-12), o contrato é:
// build determinística e estrutura completa do jogo no arquivo final.
test('a build é determinística e contém o jogo completo', async () => {
  await run(process.execPath, [join(root, 'build.js')]);
  const first = readFileSync(join(root, 'dist', 'index.html'));
  await run(process.execPath, [join(root, 'build.js')]);
  const second = readFileSync(join(root, 'dist', 'index.html'));

  assert.equal(first.equals(second), true, 'duas builds seguidas diferem');
  const html = first.toString('utf8');
  for (const marker of ['ALDENOR', 'aldenorTitle', 'gameUI', 'AldenorAppearance']) {
    assert.ok(html.includes(marker), `dist/index.html sem o marcador ${marker}`);
  }
  assert.ok(first.length > 500000, 'dist/index.html pequeno demais para o jogo completo');
});
