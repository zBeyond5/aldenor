"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const art = fs.readFileSync(path.join(__dirname, "..", "..", "src/game/arte/10b-art-assets.js"), "utf8");
test("costa pro: poca organica sem bloco e piso claro vs parede escura", () => {
  const costa = art.slice(art.indexOf("function artProCostaTile"), art.indexOf("function artProCostaPoint"));
  // poca sobre a mesma base do piso, fileiras de largura variavel
  assert.match(costa, /Poca de mare ORGANICA/);
  assert.match(costa, /var ww =/);
  assert.doesNotMatch(costa, /pool \? "#46545E"/);
  assert.doesNotMatch(costa, /waterNb === 4\) artProPx\(px \+ 2, py \+ 2, 12, 12/);
  // piso r claro quente, parede C escura: valores opostos
  assert.match(costa, /PISO de pedra clara quente/);
  assert.match(costa, /"#94876E"/);
  assert.match(costa, /PAREDE\/penhasco \(solido\): valor/);
  assert.match(costa, /"#4A4640"/);
  assert.doesNotMatch(costa, /t === "r"[\s\S]{0,200}"#4E5E68"/);
});
