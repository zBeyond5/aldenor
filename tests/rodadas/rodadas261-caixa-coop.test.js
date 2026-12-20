import test from 'node:test'; import assert from 'node:assert/strict';
import {readCss} from '../support/css.js';
test('r261: coop sem uppercase residual',()=>{
 const css=readCss(); const tail=css.slice(css.lastIndexOf('r261'));
 assert.match(tail,/\.coop-battle-head[^{]*\{[^}]*text-transform:none/);
 assert.match(tail,/\.coop-card h3/); assert.match(tail,/\.coop-badge/);
});
