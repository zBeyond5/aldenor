const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r28: Registro da jornada derivado, sem campo novo no save',()=>{
 const s=fs.readFileSync('src/game/ui/21-menu.js','utf8');
 assert.match(s,/Registro da jornada/);
 assert.match(s,/S\.luaSangrenta && S\.luaSangrenta\.eventos/);
 assert.match(s,/Math\.floor\(clockNow\(\) \/ 300\)/); // r141: noites pelo relógio 2x
});
