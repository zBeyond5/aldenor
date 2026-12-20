import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import "../support/coop.js";

// Missão diária 2026-12-18 (tarde): proposta coop legível.
// Antes: segunda proposta com uma pendente voltava ok em silêncio
// (a pendente seguia, ninguém sabia) e o TTL vencia com o parceiro
// que deve responder desconectado, apagando a oferta na pausa.

function duo() {
  const s = room.newCampaign("prop-ttl", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now) =>
  room.applyCommand(s, { id: "pt-" + (++n), actorId, type, payload,
    revision: s.revision }, now);

test("proposta concorrente de outra missão: erro legível, pendente intacta", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 }; // junto à Lia (slimes)
  s.players.b.pos = { x: 14, y: 16 }; // junto à Mira (shrooms)
  assert.equal(cmd(s, "a", "quest.propose", { npcId: "lia" }, 10000).ok, true);
  const pending = s.world.questProposal;
  const r = cmd(s, "b", "quest.propose", { npcId: "mira" }, 10100);
  assert.equal(r.ok, false);
  assert.match(r.error, /já há uma missão em oferta/);
  assert.match(r.error, /Slimes na floresta/); // nomeia a pendente
  assert.match(r.error, /Kael/); // e quem propôs
  assert.match(r.error, /Aceitem, recusem ou cancelem/); // e a saída
  assert.equal(s.world.questProposal.id, pending.id); // sem sobrescrita
  assert.equal(s.world.quests.shrooms, "none");
  // recusada a pendente, propor a outra volta a funcionar
  assert.equal(cmd(s, "b", "quest.respond",
    { proposalId: pending.id, accept: false }, 10200).ok, true);
  assert.equal(cmd(s, "b", "quest.propose", { npcId: "mira" }, 10300).ok, true);
  assert.equal(s.world.questProposal.questId, "shrooms");
});

test("mesma missão de novo é idempotente (sem erro, sem duplicar)", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  s.players.b.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 20000);
  const id = s.world.questProposal.id;
  const r = cmd(s, "b", "quest.propose", { npcId: "lia" }, 20100);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.questProposal.id, id);
});

test("TTL pausa com respondedor desconectado e devolve o tempo restante", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 30000);
  const qp = s.world.questProposal;
  const expiresAt = qp.expiresAt;
  room.setConnected(s, "b", false, 30100); // quem responde cai
  assert.equal(s.phase, "paused");
  // muito depois do TTL, comando do propositor não apaga a oferta
  cmd(s, "a", "explore.ping", { x: 6, y: 17 }, expiresAt + 3600000);
  assert.equal(s.world.questProposal?.id, qp.id);
  // reconecta 1h depois: janela desloca exatamente a pausa
  const backAt = expiresAt + 3600000 + 1000;
  room.setConnected(s, "b", true, backAt);
  assert.equal(s.world.questProposal.expiresAt, expiresAt + (backAt - 30100));
  assert.equal(s.world.questProposal.ttlPausedAt, undefined);
  const r = cmd(s, "b", "quest.respond",
    { proposalId: qp.id, accept: true }, backAt + 1000);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.quests.slimes, "active");
});

test("depois de reconectar, o TTL restante volta a vencer normalmente", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 40000);
  room.setConnected(s, "b", false, 40100);
  room.setConnected(s, "b", true, 40200); // pausa curta de 100ms
  const expiresAt = s.world.questProposal.expiresAt;
  cmd(s, "b", "explore.move", { dx: 0, dy: -1, seq: 1 }, expiresAt + 1);
  assert.equal(s.world.questProposal, null); // expirou com os dois presentes
});

test("legado: respondedor já desconectado sem marcador não perde a oferta", () => {
  const s = duo();
  s.players.a.pos = { x: 9, y: 15 };
  cmd(s, "a", "quest.propose", { npcId: "lia" }, 50000);
  const qp = s.world.questProposal;
  s.players.b.connected = false; // caiu antes de a pausa existir
  s.phase = "paused";
  const vencido = qp.expiresAt;
  cmd(s, "a", "explore.ping", { x: 6, y: 17 }, vencido + 60000);
  assert.equal(s.world.questProposal?.id, qp.id); // sweep respeita a ausência
  room.setConnected(s, "b", true, vencido + 61000);
  const r = cmd(s, "b", "quest.respond",
    { proposalId: qp.id, accept: true }, vencido + 62000);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.quests.slimes, "active");
});

test("cliente: banner diz que a proposta fica guardada sem o parceiro", () => {
  const src = readFileSync(
    new URL("../../src/game/coop/25-multiplayer-flag.js", import.meta.url), "utf8");
  assert.match(src, /a proposta fica guardada até ele voltar/);
  // chave do banner inclui a conexão: o texto troca ao cair/voltar
  assert.match(src, /coop\.partner \? coop\.partner\.connected/);
});
