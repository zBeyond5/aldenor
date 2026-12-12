const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const src = join(__dirname, 'src');
const game = join(src, 'game');
const dist = join(__dirname, 'dist');
const template = readFileSync(join(src, 'index.template.html'), 'utf8');

const gameFiles = readdirSync(game).filter((file) => file.endsWith('.js')).sort();
const parts = {
  CSS: readFileSync(join(src, 'styles.css'), 'utf8'),
  APPEARANCE_JS: readFileSync(join(src, 'appearance.js'), 'utf8'),
  TITLE_JS: readFileSync(join(src, 'title.js'), 'utf8'),
  GAME_JS: gameFiles.map((file) => readFileSync(join(game, file), 'utf8')).join(''),
};

const html = template.replace(/\{\{(CSS|APPEARANCE_JS|TITLE_JS|GAME_JS)\}\}/g, (_, name) => parts[name]);
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html, 'utf8');
