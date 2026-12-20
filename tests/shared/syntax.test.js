const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const { Script } = require('node:vm');

const src = join(__dirname, '..', '..', 'src');

test('todos os arquivos JavaScript de src compilam separadamente', () => {
  const files = readdirSync(src, { recursive: true, withFileTypes: true });

  // src/title/*.js são fatias de uma IIFE única: compilam como bundle.
  // src/shared/ e src/coop/ são ESM (fonte única cliente+servidor): compilam como módulo, fora daqui.
  const man = JSON.parse(readFileSync(join(src, 'manifest.json'), 'utf8'));
  new Script(man.title.map((f) => readFileSync(join(src, f), 'utf8')).join(''), { filename: 'title-bundle' });
  for (const file of files) {
    if (file.isFile() && file.name.endsWith('.js') && !file.parentPath.endsWith('title') && !file.parentPath.includes(join('src','shared')) && !file.parentPath.includes(join('src','coop'))) {
      const filename = join(file.parentPath, file.name);
      new Script(readFileSync(filename, 'utf8'), { filename });
    }
  }
});
