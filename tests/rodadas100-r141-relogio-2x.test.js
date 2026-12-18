const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// r141 (playtest Christyan 2026-12-17 23:27): horários no mínimo o
// dobro. Ciclo 150→300 passos (Dia 70→140, Entardecer 25→50, Noite
// 55→110), estreia segue na 2ª noite, recorrência 2–4, aviso no
// entardecer. clockSteps aditivo: legado deriva steps×2 e preserva
// fase/noite/Lua em andamento; steps continua o contador da jornada.
test('r141: constantes do ciclo dobradas, proporções iguais', async () => {
  const core = await import('../core/lua-sangrenta.js');
  assert.equal(core.LUA_CYCLE_STEPS, 300);
  assert.equal(core.LUA_DUSK_AT, 140);
  assert.equal(core.LUA_NIGHT_AT, 190);
  assert.equal(core.LUA_DEBUT_NIGHT, 1);
  const fase = (s) => core.luaStatusOf(null, s).fase;
  assert.equal(fase(139), 'Dia'); assert.equal(fase(140), 'Entardecer');
  assert.equal(fase(189), 'Entardecer'); assert.equal(fase(190), 'Noite');
  assert.equal(fase(299), 'Noite'); assert.equal(fase(300), 'Dia');
});

test('r141: save legado no meio da Lua preserva o evento', async () => {
  const core = await import('../core/lua-sangrenta.js');
  const { gameVM } = require('./support/game-vm');
  const noop = () => {};
  const vm = gameVM({ atob, btoa, window: {}, setTimeout: () => 1, clearTimeout: noop });
  vm.load('appearance.js');
  vm.load('game/00-mapas-e-sprites.js');
  vm.load('game/02-missoes-classes-e-combate.js');
  vm.load('game/03-progressao-e-cerimonia.js');
  vm.load('game/06-estado-e-equipamentos.js', '    var S;', '    function xpNeed(');
  vm.load('game/22-salvamento.js', '    var SAVE_KEYS', '    var SAVE_RESCUE_MSG');
  vm.evaluate('newGame()');
  vm.load('game/04-costa-e-minas.js', '    function costaMark', '    /* Loot da Costa:');
  vm.load('game/06-estado-e-equipamentos.js', '    function dropsDisabled(', '    function rollRarityIdx(');
  vm.load('game/06-estado-e-equipamentos.js', '    function findItem(', '    function equippedItemForSlot(');
  vm.load('game/22-salvamento.js', '    function applySave(', '    function saveLabel(');
  Object.assign(vm.context, { DAWN_SLOTS: [], inVillageArea: () => true, fxClearTransient: noop,
    rescueTrappedPosition: () => false, snapCamera: noop, updateHUD: noop,
    renderPanel: noop, scheduleAutosave: noop, ensureDialogState: noop });
  const ctx = vm.context;
  // Save pré-r141: steps 245 = estreia ativa (ciclo 1, pos 95/150).
  const payload = JSON.parse(JSON.stringify(ctx.S));
  payload.steps = 245;
  delete payload.clockSteps;
  payload.luaSangrenta = { proximaNoite: 1, ultimaNoite: 1, avisadaNoite: 1, eventos: 1 };
  ctx.applySave(payload);
  assert.equal(ctx.S.clockSteps, 490); // mesma posição no ciclo dobrado
  assert.equal(ctx.S.steps, 245); // contador da jornada intacto
  assert.equal(core.luaStatusOf(ctx.S.luaSangrenta, ctx.S.clockSteps).ativa, true);
  // E o campo novo persiste no save v4.
  const dec = ctx.decodeSave(ctx.encodeSaveV4());
  assert.equal(dec.payload.clockSteps, 490);
});

test('r141: nenhum sítio de fase preso ao ciclo 150', () => {
  for (const f of ['src/game/06-estado-e-equipamentos.js',
    'src/game/10-iluminacao-e-sprites.js', 'src/game/10-paleta-da-luz.js',
    'src/game/10-render-de-luz.js', 'src/game/21-menu.js',
    'server/campaign.js', 'server/room.js']) {
    const s = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /(steps|clockNow\(\))[^\n]*(%|\/) 150/, f);
    assert.match(s, /clockSteps|clockNow|300/, f);
  }
});
