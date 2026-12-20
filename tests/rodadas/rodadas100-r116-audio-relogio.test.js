const test=require("node:test"),assert=require("node:assert"),fs=require("node:fs");
test("r116 sem rajada de notas na volta da aba oculta",()=>{
  const s=fs.readFileSync("src/game/audio/07-audio-e-musica.js","utf8");
  assert.match(s,/nextTime < audioCtx\.currentTime - 0\.25/);
  assert.match(s,/voicePool\.length = 0/);
  assert.match(s,/if \(MUSIC\.timer \|\| !audioCtx\) return;/); // 1 scheduler
});
test("r116 relógio não salta: dt com teto e acumulador zerado",()=>{
  const loop=fs.readFileSync("src/game/mundo/14-loop-e-desempenho.js","utf8");
  assert.match(loop,/Math\.min\(250, nowMs - prevMs\)/);
  const fx=fs.readFileSync("src/game/arte/08-efeitos-e-acessibilidade.js","utf8");
  assert.match(fx,/simAcc = 0/);
});
