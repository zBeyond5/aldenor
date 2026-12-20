const assert=require('node:assert/strict');const test=require('node:test');const fs=require('node:fs');
test('PWA: manifesto, ícones, SW só do shell com versão por hash',()=>{
 const build=fs.readFileSync('build.js','utf8');
 assert.match(build,/manifest\.webmanifest/);
 assert.match(build,/aldenor-shell-\$\{buildHash\}/);
 assert.match(build,/url\.pathname\.includes\('\/health'\)/);
 const html=fs.readFileSync('src/index.template.html','utf8');
 assert.match(html,/rel="manifest"/);
 assert.match(html,/serviceWorker.*register\("sw\.js"\)/s);
 for(const n of[192,512]) assert.ok(fs.statSync(`src/pwa/icon-${n}.png`).size>500);
});
