// r98 (L7-5): título honesto.
"use strict";
const test=require("node:test");const assert=require("node:assert/strict");
const fs=require("node:fs");const path=require("node:path");
const { readTitle } = require('../support/css.js');
const read=p=>fs.readFileSync(path.join(__dirname,"..","..",p),"utf8");
test("Continuar desabilita sem save; build visível",()=>{
  assert.match(readTitle(),/sem jornada guardada/);
  assert.match(readTitle(),/contBtn\.disabled = true/);
  assert.match(read("src/index.template.html"),/id="atBuild"/);
  assert.match(read("build.js"),/coopConfig\.buildId = buildId/);
});
