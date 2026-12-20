import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const tpl=readFileSync(new URL('../../src/index.template.html',import.meta.url),'utf8');
const hud=readFileSync(new URL('../../src/game/ui/20-painel-e-hud.js',import.meta.url),'utf8');
test('r48: canvas role=img com descrição dinâmica da cena',()=>{
 assert.match(tpl,/id="game"[^>]*role="img"/);
 assert.match(hud,/sceneLabel = "Aldenor em " \+ locLabel/);
 assert.match(hud,/objectiveTarget\(\)\.label/);
 assert.match(hud,/HUD_LAST\.sceneLabel !== sceneLabel/);
});
