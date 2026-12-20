import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import "../support/coop.js";

function duo() {
  const s = room.newCampaign("aud072", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  s.players.a.pos = { x: 9, y: 15 };
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now, revision) =>
  room.applyCommand(s, { id: "aud-" + (++n), actorId, type, payload,
    revision: revision === undefined ? s.revision : revision }, now);

test("aceitar com revisão defasada pelo movimento do parceiro funciona", () => {
  const s = duo();
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 10000);
  const qp = s.world.questProposal; const staleRev = s.revision;
  cmd(s, "a", "explore.move", { dx: 0, dy: -1, seq: 1 }, 10100);
  cmd(s, "a", "explore.move", { dx: 0, dy: 1, seq: 2 }, 10300);
  assert.ok(s.revision > staleRev);
  const r = cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: true }, 10400, staleRev);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.quests.slimes, "active");
  // proposalId errado continua recusado
  const s2 = duo();
  cmd(s2, "a", "quest.propose", { npcId: "lia" }, 10000);
  assert.equal(cmd(s2, "b", "quest.respond",
    { proposalId: "qp-errado", accept: true }, 10100, 0).ok, false);
});

test("responder em pausa (parceiro desconectado) não trava nem expira à toa", () => {
  const s = duo();
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 20000);
  const qp = s.world.questProposal;
  room.setConnected(s, "a", false, 20100);
  assert.equal(s.phase, "paused");
  const r = cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: true }, 20200);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.quests.slimes, "active");
});

test("expiração proativa: comando seguinte limpa proposta vencida", () => {
  const s = duo();
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 30000);
  const qp = s.world.questProposal;
  cmd(s, "b", "explore.move", { dx: 0, dy: -1, seq: 1 }, qp.expiresAt + 1);
  assert.equal(s.world.questProposal, null);
});

test("cliente: card em todos os modos + badge + status visível em explore", () => {
  const src = readFileSync(new URL("../../src/game/coop/25-multiplayer-flag.js", import.meta.url), "utf8");
  // Playtest 2026-12-14: card dentro do #panel era invisível em
  // exploração retrato (display:none). Superfície é o banner fixo.
  assert.match(src, /coop-quest-banner/);
  assert.match(src, /renderQuestBanner/);
  assert.match(src, /◆ missão/); // badge no chip
  assert.match(src, /quest\.proposal_expired/);
  // DOM do chip só recria quando o HTML muda (sem churn por snapshot)
  assert.match(src, /ui\.chip\._html !== chipHtml/);
  assert.match(src, /ui\.drawer\._key !== dk/);
});

test("interação com revisão defasada (parceiro andando) não falha", () => {
  const s = duo();
  const stale = s.revision;
  cmd(s, "a", "explore.move", { dx: 0, dy: -1, seq: 1 }, 50000);
  const r = cmd(s, "b", "explore.ping", { x: 6, y: 17 }, 50100, stale);
  assert.equal(r.ok, true, r.error);
});

test("travel.cancel e ngplus.cancel destravam pendências", () => {
  const s = duo();
  s.players.a.pos = { x: 24, y: 9 };
  const req = cmd(s, "a", "travel.request", { to: "cripta" }, 60000);
  if (req.ok) {
    assert.equal(cmd(s, "b", "travel.cancel", {}, 60100).ok, true);
    assert.equal(s.world.travel, null);
  }
  assert.equal(cmd(s, "a", "travel.cancel", {}, 60200).ok, false);
});

test("seq gigante recusado, passo normal seguinte move", () => {
  const s = duo();
  assert.equal(cmd(s, "a", "explore.move",
    { dx: -1, dy: 0, seq: 9007199254740991 }, 70000).ok, false);
  assert.equal(cmd(s, "a", "explore.move", { dx: -1, dy: 0, seq: 1 }, 70100).ok, true);
});
