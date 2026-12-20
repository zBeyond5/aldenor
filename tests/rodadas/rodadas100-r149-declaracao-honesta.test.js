import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');

// r149: declaração honesta — crítico real, Fragmentos, dvh (L46-4).
test("r149: nenhuma tela promete % de crítico que o combate não lê", () => {
  for (const f of readdirSync("src/game",{recursive:true}).filter(f=>f.endsWith(".js"))) {
    const src = readFileSync("src/game/" + (JSON.parse(readFileSync("src/manifest.json","utf8")).game.find(e=>e.endsWith("/"+f))||f), "utf8");
    assert.doesNotMatch(src, /Crítico base/, f);
  }
  const cer = readFileSync("src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js", "utf8");
  assert.match(cer, /Crítico: acontece no dado máximo/);
});

test("r149/L46-4: todo dvh de altura tem fallback vh", () => {
  const linhas = readCss().split("\n");
  linhas.forEach((ln, i) => {
    if (/^\s*(height|max-height|min-height):[^;]*dvh/.test(ln)) {
      const antes = linhas[i - 1] || "";
      assert.ok(/vh/.test(ln.replace(/dvh/g, "")) ||
        /^\s*(height|max-height|min-height):[^;]*vh/.test(antes),
        "linha " + (i + 1) + ": " + ln.trim());
    }
  });
});

test("r149/leva51: moeda da forja desambiguada na ajuda", () => {
  const menu = readFileSync("src/game/ui/21-menu.js", "utf8");
  assert.match(menu, /moeda da forja, não os fragmentos da história/);
});
