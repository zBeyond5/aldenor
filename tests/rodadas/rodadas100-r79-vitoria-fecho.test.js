"use strict";
// r79 (paralelo L4-3): vitoria num canal so + FECHAR com contraste.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"); const path = require("node:path");
const { readCss } = require('../support/css.js');
const read = p => fs.readFileSync(path.join(__dirname,"..","..",p),"utf8");
test("retrato: toast sem repetir na folha", () => {
  assert.match(read("src/game/ui/20-painel-e-hud.js"),
    /isPortrait\(\) && S\.mode === "explore" \? "" : S\.msg/);
});
test("FECHAR do banner >= 4,5:1", () => {
  const m = readCss().match(/\.level-banner \.act-btn \{[^}]*background: (#[0-9a-fA-F]{6}); color: (#[0-9a-fA-F]{6})/);
  assert.ok(m);
  const lum = c => { const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255)
    .map(x=>x<=0.03928?x/12.92:((x+0.055)/1.055)**2.4);
    return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]; };
  const [a,b]=[lum(m[1]),lum(m[2])].sort((x,y)=>y-x);
  assert.ok((a+0.05)/(b+0.05) >= 4.5);
});
