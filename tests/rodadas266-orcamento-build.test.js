import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs'; import {gzipSync} from 'node:zlib';
test('r266: build dentro do orcamento medido',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url));
 assert.ok(html.length<1950000, String(html.length));
 assert.ok(gzipSync(html).length<520000, String(gzipSync(html).length));
});
