import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../../src/styles/13-polimento2.css',import.meta.url),'utf8');
const painel=readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
test('r282 loja caixa de frase e nomes próprios',()=>{
 assert.match(painel,/Forja do Borin/);assert.doesNotMatch(painel,/DE OURO<\/div>/);
 assert.match(css,/body\[data-mode="shop"\] \.speaker\{font-family:var\(--font-body\)/);});
test('r283 fragmentos só quando há',()=>{
 assert.match(painel,/S\.fragments\|\|0\)>0/);});
test('r284 coop caixa de frase',()=>{
 assert.match(css,/\.coop-btn,\.coop-card h3\{text-transform:none/);});
