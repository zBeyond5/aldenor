"use strict";
// r71 (paralelo L3-1): telegraph de chefe nao pode cortar.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const css = fs.readFileSync(path.join(__dirname, "..", "src", "styles.css"), "utf8");
test("intent-telegraph quebra linha, sem nowrap", () => {
  assert.doesNotMatch(css, /\.intent-telegraph\s*\{[^}]*nowrap/);
  assert.match(css, /\.intent-line\s*\{[^}]*overflow-wrap:\s*break-word/);
});
