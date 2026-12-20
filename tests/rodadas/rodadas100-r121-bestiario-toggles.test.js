const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r121 bestiario ordena habitat->HP e nomeia nao encontrado (A2 121)",()=>{
  const s=fs.readFileSync("src/game/ui/21-menu.js","utf8");
  assert.match(s,/HAB_ORD/); assert.match(s,/ENEMIES\[a\]\.hp - ENEMIES\[b\]\.hp/);
  assert.ok((s.match(/Não encontrado/g)||[]).length>=2); // r169 região só após visitar (anti-spoiler)
  assert.match(s,/a\.hp - b\.hp/); // Costa/Minas tambem por HP
});
test("r121 toggles com aria-pressed (leva31 L31-5)",()=>{
  const s=fs.readFileSync("src/game/ui/21-menu.js","utf8");
  for(const a of ["camera-zoom","perf-toggle","input-mode","audio-mute","auto-toggle"])
    assert.match(s,new RegExp('data-act="'+a+'"[^>]*aria-pressed'));
  const t=fs.readFileSync("src/index.template.html","utf8");
  assert.match(t,/id="btnSound"[^>]*aria-pressed/);
});
