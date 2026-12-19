// CSS modular (src/styles/ + src/title/): lê na ordem do manifesto,
// exatamente como o build concatena.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
function readCss() {
  const root = join(__dirname, '..', '..');
  const man = JSON.parse(readFileSync(join(root, 'src', 'manifest.json'), 'utf8'));
  return man.css.map((f) => readFileSync(join(root, 'src', f), 'utf8')).join('');
}
function readTitle() {
  const root = join(__dirname, '..', '..');
  const man = JSON.parse(readFileSync(join(root, 'src', 'manifest.json'), 'utf8'));
  return man.title.map((f) => readFileSync(join(root, 'src', f), 'utf8')).join('');
}
module.exports = { readCss, readTitle };
