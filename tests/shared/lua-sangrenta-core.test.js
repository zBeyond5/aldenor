const assert = require('node:assert/strict');
const test = require('node:test');

// Lua Sangrenta (decisão 2026-12-15, missão 2026-12-16): estreia na
// segunda noite (ciclo 1 do relógio de 300 passos (r141, dobro do playtest)), recorrência a cada
// 2–4 noites, aviso no entardecer, fim ao amanhecer, refúgio em
// interiores e na faixa da vila. Regra pura do Core, mesma no solo e
// no servidor coop.
async function lua() { return import('../../src/shared/expansao/lua-sangrenta.js'); }

test('lua sangrenta: estreia exatamente na segunda noite', async () => {
  const { luaAdvance, luaStatusOf } = await lua();
  // Primeira noite (ciclo 0, passos 190–299): nada acontece.
  let r = luaAdvance(null, 200, 0.5);
  assert.deepEqual(r.eventos, []);
  assert.equal(r.state.proximaNoite, 1);
  assert.equal(luaStatusOf(r.state, 200).ativa, false);
  // Entardecer da segunda noite (passo 300+140): aviso único.
  r = luaAdvance(r.state, 440, 0.5);
  assert.deepEqual(r.eventos, ['aviso']);
  assert.equal(luaStatusOf(r.state, 440).aviso, true);
  // Repetir no mesmo entardecer não avisa de novo.
  r = luaAdvance(r.state, 460, 0.5);
  assert.deepEqual(r.eventos, []);
  // Noite da estreia (passo 490): a lua nasce, uma vez só.
  r = luaAdvance(r.state, 490, 0.5);
  assert.deepEqual(r.eventos, ['inicio']);
  assert.equal(r.state.eventos, 1);
  assert.equal(luaStatusOf(r.state, 520).ativa, true);
  r = luaAdvance(r.state, 599, 0.5);
  assert.deepEqual(r.eventos, []);
});

test('lua sangrenta: fim ao amanhecer sorteia próxima lua em 2–4 noites', async () => {
  const { luaAdvance } = await lua();
  const estreia = { proximaNoite: 1, ultimaNoite: 1, avisadaNoite: 1, eventos: 1 };
  for (const [rng, esperado] of [[0, 3], [0.34, 4], [0.67, 5], [0.999, 5]]) {
    const r = luaAdvance(estreia, 600, rng); // amanhecer do ciclo 2
    assert.deepEqual(r.eventos, ['fim']);
    assert.equal(r.state.proximaNoite, esperado, `rng ${rng}`);
    assert.equal(r.state.avisadaNoite, -1);
    // Idempotente: avançar de novo no mesmo dia não sorteia outra vez.
    const r2 = luaAdvance(r.state, 620, 0);
    assert.deepEqual(r2.eventos, []);
    assert.equal(r2.state.proximaNoite, esperado);
  }
});

test('lua sangrenta: recorrência completa aviso → início → fim', async () => {
  const { luaAdvance, luaStatusOf } = await lua();
  let st = { proximaNoite: 4, ultimaNoite: 1, avisadaNoite: -1, eventos: 1 };
  let r = luaAdvance(st, 4 * 300 + 140, 0.1);
  assert.deepEqual(r.eventos, ['aviso']);
  r = luaAdvance(r.state, 4 * 300 + 190, 0.1);
  assert.deepEqual(r.eventos, ['inicio']);
  assert.equal(r.state.eventos, 2);
  assert.equal(luaStatusOf(r.state, 4 * 300 + 240).ativa, true);
  r = luaAdvance(r.state, 5 * 300, 0.1);
  assert.deepEqual(r.eventos, ['fim']);
  assert.equal(r.state.proximaNoite, 6); // 4 + 2 (rng baixo)
});

test('lua sangrenta: save legado agenda sem perder a estreia', async () => {
  const { luaSanitizeState, luaStatusOf } = await lua();
  // Sem campo e ainda na primeira noite: estreia na segunda, como decidido.
  assert.equal(luaSanitizeState(undefined, 80).proximaNoite, 1);
  // Sem campo e já muito além: próxima noite, não some nem dispara retroativo.
  const legado = luaSanitizeState(undefined, 40 * 300 + 200);
  assert.equal(legado.proximaNoite, 41);
  assert.equal(luaStatusOf(legado, 40 * 300 + 200).ativa, false);
  // Campo corrompido cai no mesmo caminho seguro.
  assert.equal(luaSanitizeState({ proximaNoite: 'x' }, 80).proximaNoite, 1);
  // Noite do evento perdida por salto de relógio: reagenda para a seguinte.
  const perdido = luaSanitizeState(
    { proximaNoite: 3, ultimaNoite: -1, avisadaNoite: 3, eventos: 0 }, 6 * 300);
  assert.equal(perdido.proximaNoite, 7);
  assert.equal(perdido.avisadaNoite, -1);
});

test('lua sangrenta: carregar no meio da noite do evento anuncia uma vez', async () => {
  const { luaAdvance, luaStatusOf } = await lua();
  const st = { proximaNoite: 2, ultimaNoite: -1, avisadaNoite: -1, eventos: 0 };
  const r = luaAdvance(st, 2 * 300 + 220, 0.5);
  assert.deepEqual(r.eventos, ['inicio']);
  assert.equal(luaStatusOf(r.state, 2 * 300 + 220).ativa, true);
});

test('lua sangrenta: refúgio é interior e faixa da vila, não a floresta', async () => {
  const { luaIsRefuge } = await lua();
  assert.equal(luaIsRefuge('vila', 17), true);   // Pedraverde
  assert.equal(luaIsRefuge('vila', 12), true);
  assert.equal(luaIsRefuge('vila', 8), false);   // floresta
  assert.equal(luaIsRefuge('cripta', 5), true);
  assert.equal(luaIsRefuge('minas_de_brasa', 5), true);
  assert.equal(luaIsRefuge('coracao_da_mina', 5), true);
  assert.equal(luaIsRefuge('costa_do_naufragio', 15), false);
});

test('lua sangrenta: estado persiste no save v4 e save legado carrega', () => {
  const { saveCodec } = require('../support/save-codec');
  const ctx = saveCodec();
  ctx.S.steps = 262; ctx.S.clockSteps = 524; // r141: relógio aditivo no save
  ctx.S.luaSangrenta = { proximaNoite: 1, ultimaNoite: 1, avisadaNoite: 1, eventos: 1 };
  const dec = ctx.decodeSave(ctx.encodeSaveV4());
  assert.equal(dec.ok, true, dec.error);
  assert.equal(dec.payload.clockSteps, 524);
  assert.deepEqual({ ...dec.payload.luaSangrenta },
    { proximaNoite: 1, ultimaNoite: 1, avisadaNoite: 1, eventos: 1 });
  // Legado: payload sem o campo decodifica igual (migração agenda no load).
  const ctx2 = saveCodec();
  delete ctx2.S.luaSangrenta;
  const dec2 = ctx2.decodeSave(ctx2.encodeSaveV4());
  assert.equal(dec2.ok, true, dec2.error);
  assert.equal(dec2.payload.luaSangrenta, undefined);
});
