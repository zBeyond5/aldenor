import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/game/arte/10b-art-assets.js', import.meta.url), 'utf8');
const tile = readFileSync(new URL('../../src/game/mundo/11-terreno-e-decoracao.js', import.meta.url), 'utf8');
test('migracao integral: pro em todos os mapas, padrao e pilotos preservados', () => {
  assert.match(src, /if \(artMode === "pro"\) return !!id;/);
  assert.match(src, /artMode !== "baseline" && id === "vila"/);
  assert.match(src, /artProBiomeDetail/);
  assert.match(src, /ART_PRO_BIOME/);
  assert.match(tile, /artProBiomeDetail\(mapId, x, y, t, M\)/);
});
