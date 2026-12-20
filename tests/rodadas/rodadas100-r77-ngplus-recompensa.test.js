"use strict";
// r77 (paralelo L3-6): recompensa NG+ +25%/tier, paridade solo/coop.
const test = require("node:test");
const assert = require("node:assert/strict");
test("fator e aplicacao Cap I/II", async () => {
  const ng = await import("../../src/shared/regras/ngplus.js");
  assert.deepEqual([0,1,2,3,9].map(ng.ngPlusRewardFactorOf), [1,1.25,1.5,1.75,1.75]);
  const { computeRewards } = await import("../../src/shared/regras/rewards.js");
  const foes = [{ xp: 20, gold: 10, isBoss: true }];
  assert.deepEqual(computeRewards(foes, { level: 10, equippedPieces: 0 }),
    { xp: 20, gold: 10, paidCount: 1 });
  assert.deepEqual(computeRewards(foes, { level: 10, equippedPieces: 0, ngPlusTier: 3 }),
    { xp: 35, gold: 18, paidCount: 1 });
  const { tier2RewardsOf } = await import("../../src/shared/regras/tier2.js");
  assert.deepEqual(tier2RewardsOf([{ xp: 20, gold: 10 }], 1, 0, 2), { xp: 30, gold: 15 });
  assert.deepEqual(tier2RewardsOf([{ xp: 20, gold: 10 }], 1, 0), { xp: 20, gold: 10 });
});
