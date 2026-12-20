const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
const { readCss } = require('../support/css.js');
test("r113 paisagem pequena tem layout próprio",()=>{
  const css=readCss();
  assert.match(css,/orientation: landscape\) and \(max-height: 500px\)/);
});
test("r113 DPR 3 com teto de área e visualViewport",()=>{
  const s=fs.readFileSync("src/game/mundo/09-canvas-e-camera.js","utf8");
  assert.match(s,/devicePixelRatio\) \|\| 1, 3\)/);
  assert.match(s,/2400000/); assert.match(s,/visualViewport\.addEventListener\("resize"/);
});
