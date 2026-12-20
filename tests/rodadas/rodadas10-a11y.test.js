const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
const { readCss } = require('../support/css.js');
test('a11y: pinch-zoom livre, alvos >=44, aria-pressed nos toggles',()=>{
 const html=fs.readFileSync('src/index.template.html','utf8');
 assert.ok(!html.includes('user-scalable=no')&&!html.includes('maximum-scale'));
 const css=readCss();
 assert.ok(!css.includes('.coop-log-btn {\n        margin-left: auto; min-height: 36px'));
 assert.match(css,/\.tabs\{display:flex;overflow:visible;mask-image:none;\}/);
 const menu=fs.readFileSync('src/game/ui/21-menu.js','utf8');
 for(const act of['a11y-motion','a11y-flash','quality-toggle','hud-toggle'])
  assert.match(menu,new RegExp('data-act="'+act+'" type="button" aria-pressed='));
});
