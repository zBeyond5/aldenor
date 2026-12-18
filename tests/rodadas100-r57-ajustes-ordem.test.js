import test from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../src/game/21-menu.js',import.meta.url),'utf8');
test('r57 (paralelo V2): Ajustes abre por acessibilidade/áudio, Relíquias por último',()=>{
 const iA=s.indexOf('>ACESSIBILIDADE'), iAu=s.indexOf('>ÁUDIO'), iR=s.indexOf('RELÍQUIAS DE DIFICULDADE');
 assert.ok(iA>0 && iA<iAu && iAu<iR, `${iA} ${iAu} ${iR}`);
});
