const assert = require('node:assert/strict');
const test = require('node:test');
test('missões: só transições válidas, sem mutação na recusa', async () => {
  const { transitionQuest } = await import('../../src/shared/regras/quests.js');
  const s = { quests: {} };
  assert.equal(transitionQuest(s, 'o_retorno', 'done').ok, false);
  assert.equal(s.quests.o_retorno, undefined);
  assert.equal(transitionQuest(s, 'o_retorno', 'active').ok, true);
  assert.equal(transitionQuest(s, 'o_retorno', 'done').ok, true);
  assert.equal(transitionQuest(s, 'o_retorno', 'active').ok, false);
});
