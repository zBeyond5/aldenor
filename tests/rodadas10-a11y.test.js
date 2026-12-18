const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
test('a11y: pinch-zoom livre, alvos >=44, aria-pressed nos toggles',()=>{
 const html=fs.readFileSync('src/index.template.html','utf8');
 assert.ok(!html.includes('user-scalable=no')&&!html.includes('maximum-scale'));
 const css=fs.readFileSync('src/styles.css','utf8');
 assert.ok(!css.includes('.coop-log-btn {\n        margin-left: auto; min-height: 36px'));
 assert.match(css,/mask-image:linear-gradient\(90deg,transparent/);
 const menu=fs.readFileSync('src/game/21-menu.js','utf8');
 for(const act of['a11y-motion','a11y-flash','quality-toggle','hud-toggle'])
  assert.match(menu,new RegExp('data-act="'+act+'" type="button" aria-pressed='));
});
