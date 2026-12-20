'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const ler = (f) => readFileSync(join(__dirname, '..', '..', 'src/game', JSON.parse(readFileSync(join(__dirname,'..','..','src/manifest.json'),'utf8')).game.find(e=>e.endsWith('/'+f))||f), 'utf8');
test('120Hz: gate de desenho nao capa em 60 e sim segue fixa 60', () => {
  const loop = ler('14-loop-e-desempenho.js');
  assert.match(loop, /gateMs = folhaAberta \? 33 : 7/);
  assert.match(loop, /STEP_MS = 1000 \/ 60/);
  assert.match(loop, /simAcc \+=/);
});
test('sem churn conhecido no caminho quente', () => {
  assert.doesNotMatch(ler('13-renderizacao-das-cenas.js'), /setLineDash\(\[/);
  assert.doesNotMatch(ler('08-efeitos-e-acessibilidade.js'), /FX\.squash\.forEach/);
});
