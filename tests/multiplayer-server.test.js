import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../server/node-server.js";
import { RemoteGameAdapter } from "../server/client/remote-adapter.js";

test("coop: dois clientes, comando autoritativo, pausa, reconexão, reinício, adversariais", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-coop-"));
  let srv = await startServer({ port: 0, dataDir });
  const base = `http://127.0.0.1:${srv.port}`;
  const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
  const created = await a.create("Kael");
  assert.equal(created.ok, true);
  const joined = await b.join(created.campaignId, created.invite, "Aliada");
  assert.equal(joined.ok, true);
  assert.notEqual(a.playerId, b.playerId);
  // terceiro rejeitado (convite consumido) e identidade forjada
  const c = new RemoteGameAdapter(base);
  assert.equal((await c.join(created.campaignId, created.invite, "Terceiro")).ok, false);
  b.token = "forjado";
  assert.equal((await b.refresh()).status, 401);
  b.token = joined.token;
  await a.ready(); const rb = await b.ready();
  assert.equal(rb.snapshot.phase, "active");
  await a.refresh();
  const posBefore = { ...a.snapshot.players[a.playerId].pos };
  const move = await a.command("explore.move", { dx: 1, dy: 0 });
  assert.equal(move.ok, true);
  assert.equal(move.snapshot.players[a.playerId].pos.x, posBefore.x + 1);
  // duplicado idempotente + mesmo id payload diferente + revisão obsoleta
  const dupBody = { id: "cmd-fixo", actorId: a.playerId, type: "explore.move", payload: { dx: 0, dy: 1 }, revision: move.snapshot.revision };
  const first = await a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: dupBody });
  assert.equal(first.ok, true);
  const dup = await a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: dupBody });
  assert.equal(dup.duplicate, true);
  assert.equal(dup.snapshot.revision, first.snapshot.revision);
  const evil = await a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: { ...dupBody, payload: { dx: -1, dy: 0 } } });
  assert.equal(evil.ok, false);
  const stale = await a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: { id: "cmd-velho", actorId: a.playerId, type: "explore.move", payload: { dx: 1, dy: 0 }, revision: 0 } });
  assert.equal(stale.ok, false);
  // concorrência: dois comandos mesma revisão, só um vence
  await a.refresh(); await b.refresh();
  const rev = a.snapshot.revision;
  const [r1, r2] = await Promise.all([
    a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: { id: "conc-a", actorId: a.playerId, type: "explore.move", payload: { dx: 1, dy: 0 }, revision: rev } }),
    b.call(`/campaigns/${b.campaignId}/command`, { token: b.token, body: { id: "conc-b", actorId: b.playerId, type: "explore.move", payload: { dx: 1, dy: 0 }, revision: rev } }),
  ]);
  assert.equal([r1, r2].filter((r) => r.ok).length, 1);
  // desconexão via SSE -> pausa; reconexão por recuperação retoma
  const ac = new AbortController();
  const sse = fetch(`${base}/campaigns/${b.campaignId}/events`, { headers: { "x-token": b.token }, signal: ac.signal }).catch(() => {});
  await new Promise((r) => setTimeout(r, 150));
  ac.abort(); await sse;
  for (let i = 0; i < 40; i++) { await a.refresh(); if (a.snapshot.phase === "paused") break; await new Promise((r) => setTimeout(r, 100)); }
  assert.equal(a.snapshot.phase, "paused");
  const blocked = await a.command("explore.move", { dx: 1, dy: 0 });
  assert.equal(blocked.ok, false);
  const rec = await b.recover(b.campaignId, joined.recovery);
  assert.equal(rec.ok, true);
  assert.equal(rec.snapshot.phase, "active");
  const revisionBeforeRestart = rec.snapshot.revision;
  // reinício do servidor recupera estado persistido
  await srv.close();
  srv = await startServer({ port: 0, dataDir });
  const a2 = new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  a2.campaignId = created.campaignId; a2.token = created.token; a2.playerId = created.playerId;
  const after = await a2.refresh();
  assert.equal(after.ok, true);
  assert.equal(after.snapshot.revision, revisionBeforeRestart);
  assert.equal(Object.keys(after.snapshot.players).length, 2);
  await srv.close();
});
