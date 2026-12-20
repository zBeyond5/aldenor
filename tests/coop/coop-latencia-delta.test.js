import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import "../support/coop.js";

// Aperto final de latência (playtest 2026-12-14 22:15: "lag quase
// imperceptível, diminua ainda mais"): delta de movimento em vez
// de snapshot leve de 3,2 KB por passo, interpolação do parceiro
// com buffer menor + assentamento, feedback imediato de interação.

function duo() {
  const s = room.newCampaign("delta", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now) =>
  room.applyCommand(s, { id: "dl-" + (++n), actorId, type, payload,
    revision: s.revision }, now);

test("passo comum vira delta pequeno com posição absoluta", () => {
  const s = duo();
  const r = cmd(s, "a", "explore.move", { dx: 1, dy: 0, seq: 1 }, 10000);
  assert.equal(r.ok, true, r.error);
  const d = room.snapshotForCommand(s, "explore.move", r);
  assert.equal(d.delta, true);
  assert.equal(d.revision, s.revision);
  assert.deepEqual(d.players.a.pos, s.players.a.pos);
  assert.equal(d.players.a.moveSeq, 1);
  assert.equal(d.world.steps, s.world.steps);
  const light = JSON.stringify(room.snapshot(s, { light: true })).length;
  const delta = JSON.stringify(d).length;
  assert.ok(delta < light / 4, `delta ${delta}B << leve ${light}B`);
  // nada sensível nem inventário no delta
  assert.ok(!JSON.stringify(d).includes("tokenHash"));
  assert.equal(d.players.a.inventory, undefined);
});

test("encontro no passo volta ao snapshot leve (sem delta)", () => {
  const s = duo();
  const r = cmd(s, "a", "explore.move", { dx: 1, dy: 0, seq: 1 }, 10000);
  const fake = { ...r, events: [...r.events,
    { type: "encounter.started", encounterId: "e1" }] };
  const d = room.snapshotForCommand(s, "explore.move", fake);
  assert.notEqual(d.delta, true);
  assert.equal(d.light, true);
  // comando que não é movimento: snapshot normal
  const d2 = room.snapshotForCommand(s, "npc.interact", { ok: true, events: [] });
  assert.notEqual(d2.delta, true);
  // movimento recusado/duplicado: sem delta
  assert.notEqual(room.snapshotForCommand(s, "explore.move",
    { ok: false, events: [] }).delta, true);
  assert.notEqual(room.snapshotForCommand(s, "explore.move",
    { ok: true, duplicate: true, events: [] }).delta, true);
});

test("proposta expirada pelo passo viaja no delta (banner some)", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 20000);
  assert.ok(s.world.questProposal);
  const after = s.world.questProposal.expiresAt + 1;
  const r = cmd(s, "b", "explore.move", { dx: 1, dy: 0, seq: 1 }, after);
  assert.equal(r.ok, true, r.error);
  const d = room.snapshotForCommand(s, "explore.move", r);
  assert.equal(d.delta, true);
  assert.equal(d.world.questProposal, null, "expiração visível no delta");
});

test("cliente mescla delta, assenta parceiro e responde no toque", () => {
  const src = readFileSync(new URL("../../src/game/coop/25-multiplayer-flag.js",
    import.meta.url), "utf8");
  assert.match(src, /function mergeMoveDelta/);
  assert.match(src, /if \(snap\.delta\)/);
  // buffer 55 + extrapolação 100 com assentamento ao tile confirmado
  assert.match(src, /var renderAt = now - 55/);
  assert.match(src, /over > 100\) extra = 100 \* Math\.max\(0, 1 - \(over - 100\) \/ 180\)/);
  // feedback imediato de interação, limpo na resposta
  assert.match(src, /coop\.interactPendingAt = performance\.now\(\)/);
  assert.match(src, /coop\.interactPendingAt = 0/);
  const worker = readFileSync(new URL("../../src/coop/servidor/worker.js", import.meta.url), "utf8");
  const node = readFileSync(new URL("../../src/coop/servidor/node-server.js", import.meta.url), "utf8");
  assert.match(worker, /snapshotForCommand/);
  assert.match(node, /snapshotForCommand/);
});
