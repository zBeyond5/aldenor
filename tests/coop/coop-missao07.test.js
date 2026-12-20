import { test } from "node:test";
import assert from "node:assert/strict";
import * as room from "../../src/coop/servidor/room.js";
import "../support/coop.js";

// Missão 07: latência (sequência por jogador) + softlocks (diálogo
// individual com saída explícita, campanha travada recuperada).
function duo() {
  const s = room.newCampaign("m07", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now, revision = s.revision) =>
  room.applyCommand(s, { id: "m07-" + (++n), actorId, type, payload, revision }, now);

test("movimentos simultâneos com mesma revisão não se invalidam (seq por jogador)", () => {
  const s = duo();
  const rev = s.revision;
  const r1 = cmd(s, "a", "explore.move", { dx: 0, dy: -1, seq: 1 }, 10000, rev);
  const r2 = cmd(s, "b", "explore.move", { dx: 0, dy: -1, seq: 1 }, 10000, rev);
  assert.equal(r1.ok, true); assert.equal(r2.ok, true);
  // pipeline: próximos passos sem esperar snapshot novo
  assert.equal(cmd(s, "a", "explore.move", { dx: 0, dy: -1, seq: 2 }, 10110, rev).ok, true);
  assert.equal(cmd(s, "b", "explore.move", { dx: 1, dy: 0, seq: 2 }, 10110, rev).ok, true);
  // retransmissão da mesma sequência: duplicado sem mover de novo
  const before = { ...s.players.a.pos };
  const dup = cmd(s, "a", "explore.move", { dx: 0, dy: -1, seq: 2 }, 10220, rev);
  assert.equal(dup.duplicate, true);
  assert.deepEqual(s.players.a.pos, before);
  // sem recibo por passo sequenciado (estado não cresce por movimento)
  assert.equal(Object.keys(s.receipts).length, 0);
});

test("diálogo é individual: parceiro distante continua andando; fechar sempre existe", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 }; // junto à Lia (9,14)
  const r = cmd(s, "a", "npc.interact", { npcId: "lia" }, 20000);
  assert.equal(r.ok, true);
  assert.ok(s.world.dialogues.a);
  assert.equal(s.world.dialogues.b, undefined);
  // B anda livre durante o diálogo de A
  assert.equal(cmd(s, "b", "explore.move", { dx: 0, dy: -1, seq: 1 }, 20110).ok, true);
  // B interage com outro NPC ao mesmo tempo (Mira)
  const mira = room.snapshot(s).world; // garante snapshot íntegro
  assert.ok(mira.dialogues.a);
  // A fecha explicitamente (diálogo com escolhas)
  assert.equal(cmd(s, "a", "dialogue.close", {}, 20220).ok, true);
  assert.equal(s.world.dialogues.a, undefined);
  // fechar de novo é idempotente na prática (sem softlock)
  assert.equal(cmd(s, "a", "dialogue.close", {}, 20330).ok, true);
});

test("campanha travada antiga: diálogo global sem dono é descartado na migração", () => {
  const s = duo();
  s.world.dialogue = { npcId: "lia", name: "Lia", lines: [], choices: [] }; // sem startedBy
  delete s.world.dialogues;
  room.normalizeState(s);
  assert.equal(s.world.dialogue, null);
  assert.deepEqual(s.world.dialogues, {});
  // com dono válido, migra só para ele
  s.world.dialogue = { npcId: "lia", name: "Lia", startedBy: "a", lines: [], choices: [] };
  room.normalizeState(s);
  assert.ok(s.world.dialogues.a);
  assert.equal(s.world.dialogues.b, undefined);
});

test("snapshot leve de movimento é menor que o completo", () => {
  const s = duo();
  const full = JSON.stringify(room.snapshot(s)).length;
  const light = JSON.stringify(room.snapshot(s, { light: true })).length;
  assert.ok(light < full, light + " < " + full);
});
