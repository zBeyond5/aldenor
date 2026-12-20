const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');
test('r32: previa da cerimonia mostra pose+arma por classe',()=>{
  const s10=fs.readFileSync('src/game/arte/10-iluminacao-e-sprites.js','utf8');
  const s16=fs.readFileSync('src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js','utf8');
  for(const id of ['cavaleiro','patrulheiro','mago','ladino','clerigo'])
    assert.match(s10,new RegExp(id+':\\s+\\{ phase: \\d, weapon:'));
  const weapons=[...s10.matchAll(/weapon: "(\w+)"/g)].map(m=>m[1]);
  assert.equal(new Set(weapons).size,5,'cinco armas distintas');
  assert.match(s10,/battleIdleMap\(spec\.phase\)/);
  assert.match(s16,/class="cer-pose"/);
  assert.match(s16,/paintClassPose\(poseCv, cer\.classId\)/);
  assert.match(s16,/aria-label="Pose do /);
});
