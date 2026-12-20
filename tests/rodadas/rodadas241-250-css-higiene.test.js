import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs'; import {createRequire} from 'node:module';
const {readCss}=createRequire(import.meta.url)('../support/css.js');
test('r242: cada modulo CSS balanceado (sem chave extraviada)',()=>{
  const man=JSON.parse(readFileSync(new URL('../../src/manifest.json',import.meta.url),'utf8'));
  for(const f of man.css){
    const t=readFileSync(new URL('../../src/'+f,import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
    assert.equal((t.match(/\{/g)||[]).length,(t.match(/\}/g)||[]).length,f);
  }
});
test('r245: sem hack text-transform lowercase',()=>{
  assert.doesNotMatch(readCss(),/text-transform:\s*lowercase/);
});
