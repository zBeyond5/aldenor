const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// r144 (playtest 23:28): Lua com profundidade I — chão por material,
// veias/poças, névoa parallax, brasas. FX por código (PixelFX
// weather/fog), sem sheet importada, respeitando preferências.
test('r144: chão da Lua por material com exposição espacial', () => {
  const s = fs.readFileSync('src/game/mundo/13-renderizacao-das-cenas.js', 'utf8');
  assert.match(s, /function drawLuaGround\(\)/);
  assert.match(s, /t === "f" \? 0\.20/); // grama absorve mais
  assert.match(s, /t === "#" \? 0\.10/); // caminho menos
  assert.match(s, /\(12 - y\) \/ 6/); // exposição por tile, não pelo herói
  assert.match(s, /poça que reflete a lua/);
  assert.match(s, /function drawLuaFog\(\)/);
  assert.match(s, /prefReduceMotion \? \(b \* 211\) % span/);
  assert.match(s, /drawLuaGround\(\); \/\/ r144/);
  assert.match(s, /drawLuaFog\(\); \/\/ r144/);
});
