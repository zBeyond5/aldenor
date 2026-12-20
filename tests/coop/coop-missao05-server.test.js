// ALDENOR 4.0 Missão 05 — fatia servidor: convite único, início
// explícito do anfitrião, continuidade, dados gerados p/ Worker e
// Worker estrutural (DO falso em Node; runtime Cloudflare NÃO provado
// aqui — wrangler ausente, BLOCKED_ENV em docs/DEPLOY.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as room from "../../src/coop/servidor/room.js";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";
import { extractCanonicalData, renderWorldDataModule, canonicalData }
  from "../../src/coop/protocolo/gen-world-data.mjs";
import { WORLD_DATA, SOLO_DATA, WORLD_DATA_DIGEST } from "../../src/coop/protocolo/world-data.js";
import worker, { CampaignRoom } from "../../src/coop/servidor/worker.js";
import { world } from "../support/coop.js"; // injeta mundo/solo reais

let seq = 0;
const cmd = (s, actorId, type, payload = {}, now) => room.applyCommand(s,
  { id: "m5-" + (++seq), actorId, type, payload, revision: s.revision },
  now ?? 100000 + seq * 200);

function lobbyCampaign(seed = 7) {
  const s = room.newCampaign("camp-1", seed);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.setInvite(s, "hash-convite", 1000000);
  const joined = room.joinWithInvite(s, "hash-convite", 1000,
    { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  assert.equal(joined.ok, true);
  return s;
}
function startedCampaign(seed = 7) {
  const s = lobbyCampaign(seed);
  assert.equal(cmd(s, "a", "session.ready", { ready: true }).ok, true);
  assert.equal(cmd(s, "b", "session.ready", { ready: true }).ok, true);
  assert.equal(s.phase, "lobby"); // pronto NÃO inicia
  assert.equal(cmd(s, "a", "session.start").ok, true);
  assert.equal(s.phase, "active");
  return s;
}

test("convite: formato parseável campanha+segredo, sem recovery/token", () => {
  const code = room.formatInviteCode("camp-123", "a".repeat(48));
  assert.equal(code, "ALD1.camp-123." + "a".repeat(48));
  assert.deepEqual(room.parseInviteCode(code),
    { campaignId: "camp-123", secret: "a".repeat(48) });
  for (const bad of ["", "ALD1.camp", "ALD2.camp." + "a".repeat(48),
    "ALD1.camp.curto", "ALD1.camp." + "a".repeat(48) + ".extra",
    "ALD1.camp." + "a".repeat(48) + "?recovery=x", null, 42])
    assert.equal(room.parseInviteCode(bad), null, String(bad));
  assert.throws(() => room.formatInviteCode("camp", "curto"));
});

test("convite: expiração, uso único, rate-limit com bloqueio e renovação do anfitrião", () => {
  const s = room.newCampaign("camp-2", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.setInvite(s, "segredo-1", 5000);
  const guest = { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" };
  assert.match(room.joinWithInvite(s, "segredo-1", 6000, guest).error, /expirado/);
  // 5 tentativas erradas bloqueiam; nem o segredo certo entra no bloqueio
  room.setInvite(s, "segredo-1", 100000);
  for (let i = 0; i < room.INVITE_MAX_ATTEMPTS; i++) {
    const r = room.joinWithInvite(s, "errado", 1000 + i, guest);
    assert.equal(r.ok, false);
    assert.equal(r.persistAttempt, true); // hospedeiro persiste o contador
  }
  const locked = room.joinWithInvite(s, "segredo-1", 2000, guest);
  assert.equal(locked.ok, false);
  assert.ok(locked.lockedUntil > 2000);
  // só anfitrião renova; renovar invalida o anterior e zera o bloqueio
  assert.equal(room.renewInvite(s, "b", "segredo-2", 200000, 2000).ok, false);
  const renewed = room.renewInvite(s, "a", "segredo-2", 200000, 2000);
  assert.equal(renewed.ok, true);
  assert.equal(renewed.generation, 3);
  assert.equal(room.joinWithInvite(s, "segredo-1", 3000, guest).ok, false);
  assert.equal(room.joinWithInvite(s, "segredo-2", 3000, guest).ok, true);
  // uso único + dupla fechada: segundo uso e renovação recusados
  assert.equal(room.joinWithInvite(s, "segredo-2", 3000,
    { playerId: "c", name: "Terceiro", tokenHash: "hc", recoveryHash: "rc" }).ok, false);
  assert.equal(room.renewInvite(s, "a", "segredo-3", 300000, 3000).ok, false);
  assert.equal(Object.keys(s.players).length, 2);
});

test("início explícito: pronto não inicia, só anfitrião, exige 2 conectados+prontos", () => {
  const s = lobbyCampaign();
  assert.equal(s.hostId, "a");
  assert.equal(cmd(s, "a", "explore.move", { dx: 1, dy: 0 }).ok, false); // lobby
  assert.equal(cmd(s, "a", "session.start").ok, false); // ninguém pronto
  assert.equal(cmd(s, "a", "session.ready", { ready: true }).ok, true);
  assert.equal(cmd(s, "b", "session.ready", { ready: true }).ok, true);
  assert.equal(s.phase, "lobby"); // segundo pronto NÃO inicia
  assert.equal(s.sessionStarted, false);
  assert.equal(cmd(s, "b", "session.start").ok, false); // convidado não inicia
  assert.equal(s.phase, "lobby");
  // desconectado impede o início (e perde a prontidão no lobby)
  room.setConnected(s, "b", false);
  assert.equal(s.players.b.ready, false);
  assert.equal(cmd(s, "a", "session.start").ok, false);
  room.setConnected(s, "b", true);
  assert.equal(cmd(s, "a", "session.start").ok, false); // b não está pronto
  assert.equal(cmd(s, "b", "session.ready", { ready: true }).ok, true);
  const started = cmd(s, "a", "session.start");
  assert.equal(started.ok, true);
  assert.equal(s.phase, "active");
  assert.equal(started.events[0].type, "session.started");
  assert.equal(cmd(s, "a", "session.start").ok, false); // já iniciada
  assert.equal(cmd(s, "a", "session.ready", { ready: true }).ok, false);
});

test("prontidão invalidada por mudança de personagem/config", () => {
  const s = lobbyCampaign();
  cmd(s, "a", "session.ready", { ready: true });
  cmd(s, "b", "session.ready", { ready: true });
  const cfg = cmd(s, "b", "session.configure", { name: "Nova", appearance: { hairColor: 5 } });
  assert.equal(cfg.ok, true);
  assert.equal(cfg.events[0].readyInvalidated, true);
  assert.equal(s.players.b.ready, false);
  assert.equal(s.players.b.name, "Nova");
  assert.equal(s.players.b.appearance.hairColor, 5);
  assert.equal(s.players.a.ready, true); // só a própria prontidão cai
  assert.equal(cmd(s, "a", "session.start").ok, false);
  // schema estrito de config
  assert.equal(cmd(s, "b", "session.configure", { appearance: { atk: 99 } }).ok, false);
  assert.equal(cmd(s, "b", "session.configure", { name: "" }).ok, false);
  assert.equal(cmd(s, "b", "session.configure", {}).ok, false);
  cmd(s, "b", "session.ready", { ready: true });
  assert.equal(cmd(s, "a", "session.start").ok, true);
});

test("continuidade: sair/voltar e recuperação preservam identidade, presença e batalha", () => {
  const s = startedCampaign(11);
  s.players.b.gold = 77;
  assert.equal(cmd(s, "b", "presence.set", { presence: "menu" }).ok, true);
  assert.equal(room.startFixtureEncounter(s, { foes: [{ key: "goblin" }] }).ok, true);
  const enc = s.world.encounter;
  const foeId = enc.battle.foes[0].id;
  assert.equal(cmd(s, "a", "battle.choose",
    { battleId: enc.id, roundId: 1, action: "attack", targetId: foeId, confirm: true }).ok, true);
  // B sai no meio do PLAN: pausa, identidade/presença/batalha intactas
  assert.equal(cmd(s, "b", "session.leave").ok, true);
  assert.equal(s.phase, "paused");
  assert.equal(s.players.b.connected, false);
  assert.equal(s.players.b.presence, "menu");
  assert.equal(s.players.b.gold, 77);
  const snap = room.snapshot(s);
  assert.equal(snap.world.encounter.id, enc.id);
  assert.equal(snap.world.encounter.battle.phase, "PLAN");
  assert.equal(snap.world.encounter.battle.players.a.choice.action, "attack");
  assert.equal(snap.world.encounter.battle.players.a.choice.confirmed, true);
  assert.equal(JSON.stringify(snap).includes("recoveryHash"), false);
  assert.equal(JSON.stringify(snap).includes("readyConfig"), false);
  // recuperação rotaciona token e retoma a MESMA batalha/rodada
  const rec = room.recover(s, "rb", "hb-novo", 500000);
  assert.equal(rec.ok, true);
  assert.equal(rec.playerId, "b");
  assert.equal(s.phase, "paused"); // r14: recover não conecta sozinho
  room.setConnected(s, "b", true); // hello do socket novo
  assert.equal(s.phase, "encounter");
  assert.equal(room.authenticate(s, "hb"), null); // token antigo morreu
  assert.equal(room.authenticate(s, "hb-novo").id, "b");
  assert.equal(cmd(s, "b", "presence.set", { presence: "explore" }).ok, true);
  assert.equal(cmd(s, "b", "battle.choose",
    { battleId: enc.id, roundId: 1, action: "attack", targetId: foeId, confirm: true }).ok, true);
  assert.equal(s.world.encounter.battle.round, 2); // resolveu após a volta
  // rate-limit de recuperação
  for (let i = 0; i < room.RECOVERY_MAX_ATTEMPTS; i++)
    assert.equal(room.recover(s, "errada", "x", 600000 + i).persistAttempt, true);
  assert.equal(room.recover(s, "rb", "y", 601000).ok, false); // bloqueada
});

test("recibos: retenção segura mantém união de 7 dias e últimos 500", () => {
  const s = startedCampaign();
  const now = 10000000000;
  for (let i = 0; i < 600; i++)
    s.receipts["old-" + i] = { fingerprint: "f", result: { ok: true },
      createdAt: now - room.RECEIPT_RETENTION_MS - 1000 - i };
  s.receipts["recent"] = { fingerprint: "f", result: { ok: true }, createdAt: now };
  const removed = room.pruneReceipts(s, now);
  assert.ok(removed > 0);
  assert.ok(s.receipts["recent"]); // dentro dos 7 dias
  assert.ok(Object.keys(s.receipts).length >= room.RECEIPT_MIN_KEEP);
  assert.equal(s.receipts["old-0"], undefined); // velho e fora dos 500
});

test("dados gerados: identidade com a extração do Node e digest conferido", () => {
  const fresh = extractCanonicalData();
  assert.deepEqual(canonicalData(WORLD_DATA), fresh.world);
  assert.deepEqual(canonicalData(SOLO_DATA), fresh.solo);
  assert.equal(WORLD_DATA.regions.vila.map.length, world.rows);
  const digest = createHash("sha256")
    .update(JSON.stringify({ world: fresh.world, solo: fresh.solo })).digest("hex");
  assert.equal(WORLD_DATA_DIGEST, digest);
  const onDisk = readFileSync(new URL("../../src/coop/protocolo/world-data.js", import.meta.url), "utf8");
  assert.equal(onDisk, renderWorldDataModule(fresh)); // --check equivalente
});

test("HTTP Node: health público, Origin, convite único, renovação, start, sair/voltar", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-m5-"));
  const srv = await startServer({ port: 0, dataDir, seed: 12 });
  const base = `http://127.0.0.1:${srv.port}`;
  try {
    const health = await (await fetch(base + "/health")).json();
    assert.equal(health.ok, true);
    assert.equal(health.protocolVersion, room.PROTOCOL_VERSION);
    assert.equal(JSON.stringify(health).includes("token"), false);
    const evil = await fetch(base + "/health", { headers: { origin: "https://evil.example" } });
    assert.equal(evil.status, 403);
    const big = await fetch(base + "/campaigns", { method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "x".repeat(70000) }) });
    assert.equal(big.status, 413);

    const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
    const created = await a.create("Kael");
    assert.equal(created.ok, true);
    assert.ok(room.parseInviteCode(created.invite));
    assert.equal(created.invite.includes(created.recovery), false);
    assert.equal(created.invite.includes(created.token), false);
    assert.equal(created.hostId, a.playerId);
    // renovação pelo anfitrião invalida o código anterior
    const renewed = await a.renewInvite();
    assert.equal(renewed.ok, true);
    assert.notEqual(renewed.invite, created.invite);
    assert.equal((await b.joinByCode(created.invite, "Aliada")).ok, false);
    const joined = await b.joinByCode(renewed.invite, "Aliada");
    assert.equal(joined.ok, true, JSON.stringify(joined));
    assert.equal((await new RemoteGameAdapter(base).joinByCode(renewed.invite, "Terceiro")).ok, false);
    // prontos não iniciam; convidado não inicia; anfitrião inicia
    await a.ready(); const rb = await b.ready();
    assert.equal(rb.snapshot.phase, "lobby");
    assert.equal((await b.start()).ok, false);
    await a.refresh();
    assert.equal((await a.start()).ok, true);
    assert.equal(a.snapshot.phase, "active");
    // sair sem apagar identidade; recuperar retoma o mesmo jogador
    assert.equal((await b.leave()).ok, true);
    await a.refresh();
    assert.equal(a.snapshot.phase, "paused");
    assert.ok(a.snapshot.players[b.playerId]);
    const rec = await b.recover(b.campaignId, joined.recovery);
    assert.equal(rec.ok, true);
    assert.equal(rec.playerId, joined.playerId);
    assert.equal(rec.snapshot.phase, "paused"); // r14: stream retoma
    await b.refresh(); assert.equal(b.snapshot.phase, "active");
  } finally { await srv.close(); }
});

test("HTTP Node: rate-limit de convite persiste e renovação destrava", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-m5-rl-"));
  const srv = await startServer({ port: 0, dataDir, seed: 3 });
  const base = `http://127.0.0.1:${srv.port}`;
  try {
    const a = new RemoteGameAdapter(base);
    const created = await a.create("Kael");
    const wrong = room.formatInviteCode(created.campaignId, "b".repeat(48));
    for (let i = 0; i < room.INVITE_MAX_ATTEMPTS; i++)
      assert.equal((await new RemoteGameAdapter(base).joinByCode(wrong, "X")).ok, false);
    const locked = await new RemoteGameAdapter(base).joinByCode(created.invite, "Aliada");
    assert.equal(locked.ok, false);
    assert.equal(locked.status, 429);
    const renewed = await a.renewInvite();
    assert.equal(renewed.ok, true);
    assert.equal((await new RemoteGameAdapter(base).joinByCode(renewed.invite, "Aliada")).ok, true);
  } finally { await srv.close(); }
});

/* DO falso: interpreta só o SQL que worker.js emite. Prova a lógica
 * do hospedeiro em Node, NÃO o runtime Cloudflare (BLOCKED_ENV). */
function fakeCampaignRoom(env = {}) {
  const store = { state: null, receipts: new Map() };
  const sockets = [];
  const sql = {
    exec(query, ...params) {
      if (query.startsWith("CREATE TABLE")) return [];
      if (query.startsWith("SELECT state")) return store.state ? [{ state: store.state }] : [];
      if (query.includes("INSERT INTO session")) { store.state = params[0]; return []; }
      if (query.includes("INSERT INTO receipts")) {
        store.receipts.set(params[0], params); return [];
      }
      if (query.startsWith("DELETE FROM receipts")) return [];
      if (query.startsWith("SELECT command_id")) // r25: recibos reidratados da tabela
        return [...store.receipts.entries()].map(([id, prm]) => ({
          command_id: id, fingerprint: prm[1], result: prm[2], created_at: prm[4] }));
      throw new Error("SQL não simulado: " + query);
    },
  };
  const ctx = {
    storage: { sql, transactionSync: (cb) => cb() },
    acceptWebSocket: (ws) => sockets.push(ws),
    getWebSockets: () => sockets,
  };
  return { roomDO: new CampaignRoom(ctx, env), store, sockets };
}
function fakeSocket() {
  return {
    attachment: null, sent: [], closed: null,
    serializeAttachment(v) { this.attachment = v; },
    deserializeAttachment() { return this.attachment; },
    send(text) { this.sent.push(JSON.parse(text)); },
    close(code, reason) { this.closed = { code, reason }; },
  };
}

test("Worker estrutural: health, Origin produção, create/join/start e WS hibernation", async () => {
  const env = { ENVIRONMENT: "production", ALLOWED_ORIGINS: "https://zbeyond5.github.io" };
  const health = await worker.fetch(new Request("https://coop.example/health"), env);
  const healthBody = await health.json();
  assert.equal(healthBody.ok, true);
  assert.equal(healthBody.worldDataDigest, WORLD_DATA_DIGEST);
  assert.equal(JSON.stringify(healthBody).includes("token"), false);
  const evil = await worker.fetch(new Request("https://coop.example/health",
    { headers: { origin: "https://evil.example" } }), env);
  assert.equal(evil.status, 403);

  const { roomDO, store, sockets } = fakeCampaignRoom(env);
  const req = (path, body, token) => new Request("https://coop.example" + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", ...(token ? { "x-token": token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const created = await (await roomDO.fetch(
    req("/campaigns/camp-w/create", { name: "Kael" }))).json();
  assert.equal(created.ok, true, JSON.stringify(created));
  assert.ok(room.parseInviteCode(created.invite));
  assert.equal(created.invite.includes(created.recovery), false);
  const joined = await (await roomDO.fetch(
    req("/campaigns/camp-w/join", { invite: created.invite, name: "Aliada" }))).json();
  assert.equal(joined.ok, true, JSON.stringify(joined));
  // Presença real (r14): pronto exige socket com hello, não só HTTP.
  assert.equal((await roomDO.fetch(req("/campaigns/camp-w/ready", { ready: true }, created.token))).status, 409);
  for (const tk of [created.token, joined.token]) {
    const sk = fakeSocket(); sk.serializeAttachment({ campaignId: "camp-w", playerId: null, generation: 0 });
    sockets.push(sk);
    await roomDO.webSocketMessage(sk, JSON.stringify({ type: "hello", token: tk }));
    assert.equal(sk.sent.at(-1).type, "welcome");
  }
  assert.equal((await roomDO.fetch(req("/campaigns/camp-w/ready", { ready: true }, created.token))).status, 200);
  const rb = await (await roomDO.fetch(
    req("/campaigns/camp-w/ready", { ready: true }, joined.token))).json();
  assert.equal(rb.snapshot.phase, "lobby"); // pronto não inicia, também no Worker
  const startCmd = { id: "w-start", actorId: created.playerId, type: "session.start",
    payload: {}, revision: rb.snapshot.revision };
  const guestStart = await (await roomDO.fetch(req("/campaigns/camp-w/command",
    { ...startCmd, id: "w-start-b", actorId: joined.playerId }, joined.token))).json();
  assert.equal(guestStart.ok, false);
  const started = await (await roomDO.fetch(
    req("/campaigns/camp-w/command", startCmd, created.token))).json();
  assert.equal(started.ok, true, JSON.stringify(started));
  assert.equal(started.snapshot.phase, "active");
  assert.ok(store.receipts.has("w-start")); // recibo na tabela-espelho

  // WebSocket hibernation: accept + attachment; no Node, Response 101
  // é inválido (válido no Workers) — o accept acontece antes e o
  // socket do servidor fica capturado para dirigir os frames.
  const serverSocket = fakeSocket(), clientSocket = fakeSocket();
  globalThis.WebSocketPair = class { constructor() { return [clientSocket, serverSocket]; } };
  try {
    await assert.rejects(
      () => roomDO.fetch(new Request("https://coop.example/campaigns/camp-w/events",
        { headers: { upgrade: "websocket" } })),
      /status/);
  } finally { delete globalThis.WebSocketPair; }
  assert.equal(sockets.at(-1), serverSocket);
  assert.equal(serverSocket.attachment.playerId, null);
  await roomDO.webSocketMessage(serverSocket, JSON.stringify({ type: "ping" }));
  assert.match(serverSocket.sent.at(-1).error, /hello/);
  await roomDO.webSocketMessage(serverSocket,
    JSON.stringify({ type: "hello", token: joined.token }));
  assert.equal(serverSocket.attachment.playerId, joined.playerId);
  assert.equal(serverSocket.sent.at(-1).type, "welcome");
  await roomDO.webSocketMessage(serverSocket, JSON.stringify({ type: "ping" }));
  assert.equal(serverSocket.sent.at(-1).type, "pong");
  await roomDO.webSocketMessage(serverSocket, "x".repeat(70000));
  assert.equal(serverSocket.closed.code, 1009); // tamanho validado
  roomDO.webSocketClose(serverSocket);
  // O socket do hello inicial também fecha: sem nenhum vivo, pausa.
  for (const sk of sockets) if (sk !== serverSocket && sk.attachment?.playerId === joined.playerId)
    roomDO.webSocketClose(sk);
  const after = JSON.parse(store.state);
  assert.equal(after.players[joined.playerId].connected, false);
  assert.equal(after.phase, "paused"); // presença pausa, identidade fica
  assert.ok(after.players[joined.playerId].recoveryHash);
});
