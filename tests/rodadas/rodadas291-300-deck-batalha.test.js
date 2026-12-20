import test from 'node:test'; import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {readCss}=createRequire(import.meta.url)('../support/css.js');
const css=readCss();
// r291: deck sem altura fixa (linhas 163px > 148px cortavam a utilitária)
test('r291: cmd-deck altura pelo conteúdo',()=>{
  const last=[...css.matchAll(/body\[data-mode="battle"\] \.cmd-deck\{([^}]*)\}/g)].pop();
  assert.ok(last && /height:auto/.test(last[1]), last&&last[1]);
});
// r293: submenu mostra duas fileiras de itens
test('r293: cmd-sub teto >=150px',()=>{
  const m=[...css.matchAll(/body\[data-mode="battle"\] \.cmd-sub\{([^}]*)\}/g)].pop();
  const v=m&&/max-height:(\d+)px/.exec(m[1]);
  assert.ok(v && Number(v[1])>=150, m&&m[1]);
});
