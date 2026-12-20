import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import {execFileSync} from 'node:child_process';
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');
test('r24: ferramenta de auditoria de toque válida e barras com progressbar',()=>{
 execFileSync('node',['--check','tools/auditoria/auditoria-toque.mjs']);
 const tpl=fs.readFileSync('src/index.template.html','utf8');
 for(const id of ['hudHp','hudMp','hudXp'])
  assert.match(tpl,new RegExp('id="'+id+'" role="progressbar"'));
 const css=readCss();
 assert.doesNotMatch(css,/\.cmd-secondary \.act-btn \{[^}]*font-size: 11px/);
 const hud=fs.readFileSync('src/game/ui/20-painel-e-hud.js','utf8');
 assert.match(hud,/aria-valuenow/);
});
