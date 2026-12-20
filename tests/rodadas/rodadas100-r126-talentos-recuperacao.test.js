const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r126 previa do proximo ponto e cura com numero (L27-3/L33)",()=>{
  const m=fs.readFileSync("src/game/ui/21-menu.js","utf8");
  assert.match(m,/Próximo ponto:/); assert.match(m,/destrava Corte Brutal/);
  const h=fs.readFileSync("src/game/ui/20-painel-e-hud.js","utf8");
  assert.match(h,/cura ' \+ AldenorCore\.consumableEffectOf\("pocao"/);
  assert.match(h,/LUZ RESTAURADORA · cura 18 HP/);
});
