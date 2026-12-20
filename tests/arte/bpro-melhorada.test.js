import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../src/game/arte/10b-art-assets.js', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../../src/game/mundo/12-cenario-e-personagens.js', import.meta.url), 'utf8');
test('B Pro melhorada: detalhe so no modo pro, base B preservada', () => {
  assert.match(src, /artProHouseDetail/);
  assert.match(src, /if \(artMode !== "pro"\) return;/);
  assert.match(src, /pedraverde\/house-barn/); // massa B continua a base
  assert.match(src, /artProGroundDetail\(x, y, terrain, grid\)/);
  assert.match(src, /artProCastShadow/);
  assert.match(src, /proprop/);
  assert.match(scene, /artMode === "pro"/);
  assert.match(scene, /proprop: 1/); // entra no cache estatico
});
test('B Pro melhorada: horarios e ciclo de vida da atmosfera', () => {
  assert.match(src, /function artProTime\(\)/);
  assert.match(src, /luaStatus\(\)\.ativa\) return 3/);
  assert.match(src, /Math\.sin\(life \* Math\.PI\)/); // spawn->fim
  assert.match(src, /fumaca das chamines/);
  assert.match(src, /faiscas da forja/);
});
