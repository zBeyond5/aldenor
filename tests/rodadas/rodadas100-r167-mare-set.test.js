const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
test('r167 conjunto Maré +3% ≤ Amanhecer, allowlist declarada',()=>{
 const s=fs.readFileSync('src/game/sistemas/06-estado-e-equipamentos.js','utf8');
 assert.match(s,/mareSetActive\(\) \|\| minaSetActive\(\)\) d = Math\.max\(1, Math\.round\(d \* 1\.03\)\)/);
 assert.ok(s.indexOf('1.05')<s.indexOf('1.03'),'Amanhecer tem precedência');
 assert.match(fs.readFileSync('src/shared/regras/combat.js','utf8'),/else if \(p\.mareSet \|\| p\.minaSet\).*1\.03/);
 assert.match(fs.readFileSync('src/coop/servidor/room.js','utf8'),/"mareSet", "minaSet"\]/);
 assert.match(fs.readFileSync('src/game/ui/21-menu.js','utf8'),/statCard\("Maré"/);
});
