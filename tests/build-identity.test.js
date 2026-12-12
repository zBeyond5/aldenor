const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { promisify } = require('node:util');

const root = join(__dirname, '..');
const run = promisify(execFile);

test('a build é idêntica ao original byte a byte', async () => {
  await run(process.execPath, [join(root, 'build.js')]);
  const actual = readFileSync(join(root, 'dist', 'index.html'));
  const expected = readFileSync(join(root, 'original', 'index.html'));

  assert.equal(actual.equals(expected), true, 'dist/index.html difere de original/index.html');
});
