import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// r150: leva72 grave (segredo fora de URL/cache, outro ambiente
// preservado) + regressões do lote.
test("r150/leva72: segredo não vira chave de cache nem fica na URL", () => {
  const build = readFileSync("build.js", "utf8");
  assert.match(build, /limpa\.search = ''/);
  assert.doesNotMatch(build, /c\.put\(e\.request/);
  const coop = readFileSync("src/game/coop/25-multiplayer-flag.js", "utf8");
  assert.match(coop, /segredo sai da URL ao ser lido/);
  assert.match(coop, /Preserva as de fora daqui/);
  const tpl = readFileSync("src/index.template.html", "utf8");
  assert.match(tpl, /name="referrer" content="same-origin"/);
});
