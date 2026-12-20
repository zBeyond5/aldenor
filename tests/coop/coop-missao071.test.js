import { test } from "node:test";
import assert from "node:assert/strict";
import * as room from "../../src/coop/servidor/room.js";
import "../support/coop.js";

function duo() {
  const s = room.newCampaign("m071", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now) =>
  room.applyCommand(s, { id: "m071-" + (++n), actorId, type, payload, revision: s.revision }, now);

test("jitter: chegadas comprimidas consomem orçamento, sem rejeição; média limitada", () => {
  const s = duo();
  // 5 passos chegando quase juntos (jitter comprimiu os intervalos)
  for (let i = 1; i <= 5; i++)
    assert.equal(cmd(s, "a", "explore.move", { dx: 1, dy: 0, seq: i }, 10000 + i * 10).ok, true, "passo " + i);
  // 6º imediato: orçamento esgotado
  const r = cmd(s, "a", "explore.move", { dx: 1, dy: 0, seq: 6 }, 10060);
  assert.equal(r.ok, false); assert.match(r.error, /orçamento/);
  // após recarga canônica, o mesmo seq entra (retry sem snap-back)
  assert.equal(cmd(s, "a", "explore.move", { dx: 1, dy: 0, seq: 6 }, 10210).ok, true);
});

test("aceite remoto: A propõe junto ao NPC, B aceita do outro lado do mapa", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 }; // junto à Lia
  s.players.b.pos = { x: 6, y: 17 }; // extremidade oposta
  const r = cmd(s, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 20000);
  assert.equal(r.ok, true);
  assert.equal(s.world.quests.slimes, "none"); // ainda não ativa
  const qp = s.world.questProposal;
  assert.ok(qp && qp.questId === "slimes" && qp.proposedBy === "a" && qp.expiresAt > 20000);
  // B anda livre com proposta pendente e aceita remotamente
  assert.equal(cmd(s, "b", "explore.move", { dx: 0, dy: -1, seq: 1 }, 20100).ok, true);
  // quem propôs não responde
  assert.equal(cmd(s, "a", "quest.respond", { proposalId: qp.id, accept: true }, 20200).ok, false);
  const ok = cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: true }, 20300);
  assert.equal(ok.ok, true);
  assert.equal(s.world.quests.slimes, "active");
  assert.equal(s.world.questProposal, null);
  // responder de novo não duplica
  assert.equal(cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: true }, 20400).ok, false);
});

test("recusa e expiração não bloqueiam; nova proposta depois funciona", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 30000);
  const qp = s.world.questProposal; assert.ok(qp);
  assert.equal(cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: false }, 30100).ok, true);
  assert.equal(s.world.quests.slimes, "none");
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 30200);
  const qp2 = s.world.questProposal; assert.ok(qp2 && qp2.id !== qp.id);
  const expired = cmd(s, "b", "quest.respond",
    { proposalId: qp2.id, accept: true }, qp2.expiresAt + 1);
  assert.equal(expired.ok, true); // expiração encerra sem bloquear
  assert.equal(s.world.questProposal, null);
  assert.equal(s.world.quests.slimes, "none");
});

test("proposta sobrevive a snapshot/reconexão (consultável)", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 40000);
  const snap = room.snapshot(s);
  assert.equal(snap.world.questProposal.questId, "slimes");
  const revived = room.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(revived.world.questProposal.questId, "slimes");
});
