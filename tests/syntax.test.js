const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { Script } = require('node:vm');

const src = join(__dirname, '..', 'src');

test('todos os arquivos JavaScript de src compilam separadamente', () => {
  const files = readdirSync(src, { recursive: true, withFileTypes: true });

  for (const file of files) {
    if (file.isFile() && file.name.endsWith('.js')) {
      const filename = join(file.parentPath, file.name);
      new Script(readFileSync(filename, 'utf8'), { filename });
    }
  }
});
