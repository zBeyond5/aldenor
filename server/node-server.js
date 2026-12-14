// Servidor local autoritativo (Node, HTTP + SSE). Persistência atômica
// em arquivo JSON por campanha: estado+recibos gravados juntos
// (tmp + rename). Sem dependências externas.
import { createServer } from "node:http";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as room from "./room.js";

const hash = (s) => createHash("sha256").update(s).digest("hex");
const secret = () => randomBytes(24).toString("hex");
// Mapas reais do jogo solo, parseados em runtime (sem cópia divergente).
const DEFAULT_MAP_PATH = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "game", "00-mapas-e-sprites.js");

export function startServer({ port = 8787, dataDir = join(process.cwd(), "server", "data"), seed, mapPath = DEFAULT_MAP_PATH } = {}) {
  room.setWorldData(room.parseWorldData(readFileSync(mapPath, "utf8")));
  mkdirSync(dataDir, { recursive: true });
  const campaigns = new Map(); // id -> state
  const listeners = new Map(); // id -> Set<res>
  const file = (id) => join(dataDir, id.replace(/[^a-z0-9-]/gi, "") + ".json");
  function load(id) {
    if (campaigns.has(id)) return campaigns.get(id);
    if (!existsSync(file(id))) return null;
    const s = room.normalizeState(JSON.parse(readFileSync(file(id), "utf8")));
    campaigns.set(id, s); return s;
  }
  function persist(state) {
    const tmp = file(state.id) + ".tmp";
    writeFileSync(tmp, JSON.stringify(state));
    renameSync(tmp, file(state.id));
  }
  function broadcast(id, msg) {
    for (const res of listeners.get(id) || []) res.write(`data: ${JSON.stringify(msg)}\n\n`);
  }
  const send = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 65536) return send(res, 413, { ok: false, error: "payload grande" }); }
    let data = {}; try { data = body ? JSON.parse(body) : {}; } catch { return send(res, 400, { ok: false, error: "json inválido" }); }
    const url = new URL(req.url, "http://local");
    const parts = url.pathname.split("/").filter(Boolean);

    if (req.method === "POST" && url.pathname === "/campaigns") {
      const id = randomUUID();
      // seed injetável só p/ testes determinísticos; produção = aleatório.
      const state = room.newCampaign(id, seed === undefined ? randomBytes(4).readUInt32LE() : seed >>> 0);
      const playerId = "p-" + randomUUID().slice(0, 8);
      const token = secret(), recovery = secret(), invite = secret();
      room.addPlayer(state, { playerId, name: data.name, tokenHash: hash(token), recoveryHash: hash(recovery) });
      room.setInvite(state, hash(invite), Date.now() + 15 * 60 * 1000);
      campaigns.set(id, state); persist(state);
      return send(res, 201, { ok: true, campaignId: id, playerId, token, recovery, invite, snapshot: room.snapshot(state) });
    }
    if (parts[0] !== "campaigns" || !parts[1]) return send(res, 404, { ok: false, error: "rota" });
    const state = load(parts[1]);
    if (!state) return send(res, 404, { ok: false, error: "campanha inexistente" });
    const action = parts[2];

    if (req.method === "POST" && action === "join") {
      const playerId = "p-" + randomUUID().slice(0, 8);
      const token = secret(), recovery = secret();
      const r = room.joinWithInvite(state, hash(String(data.invite || "")), Date.now(),
        { playerId, name: data.name, tokenHash: hash(token), recoveryHash: hash(recovery) });
      if (!r.ok) return send(res, 403, r);
      persist(state); broadcast(state.id, { type: "presence", playerId, connected: true, snapshot: room.snapshot(state) });
      return send(res, 200, { ok: true, campaignId: state.id, playerId, token, recovery, snapshot: room.snapshot(state) });
    }
    if (req.method === "POST" && action === "recover") {
      const token = secret();
      const r = room.recover(state, hash(String(data.recovery || "")), hash(token));
      if (!r.ok) return send(res, 403, r);
      persist(state); broadcast(state.id, { type: "presence", playerId: r.playerId, connected: true, snapshot: room.snapshot(state) });
      return send(res, 200, { ok: true, playerId: r.playerId, token, snapshot: room.snapshot(state) });
    }
    const player = room.authenticate(state, hash(String(req.headers["x-token"] || "")));
    if (!player) return send(res, 401, { ok: false, error: "identidade inválida" });

    if (req.method === "GET" && action === "snapshot") return send(res, 200, { ok: true, playerId: player.id, snapshot: room.snapshot(state) });
    if (req.method === "GET" && action === "events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
      if (!listeners.has(state.id)) listeners.set(state.id, new Set());
      listeners.get(state.id).add(res);
      room.setConnected(state, player.id, true); persist(state);
      res.write(`data: ${JSON.stringify({ type: "welcome", playerId: player.id, snapshot: room.snapshot(state) })}\n\n`);
      broadcast(state.id, { type: "presence", playerId: player.id, connected: true, snapshot: room.snapshot(state) });
      const beat = setInterval(() => res.write(": ping\n\n"), 200);
      res.on("close", () => {
        clearInterval(beat);
        listeners.get(state.id)?.delete(res);
        room.setConnected(state, player.id, false); persist(state);
        broadcast(state.id, { type: "presence", playerId: player.id, connected: false, snapshot: room.snapshot(state) });
      });
      return;
    }
    if (req.method === "POST" && action === "ready") {
      const r = room.setReady(state, player.id); persist(state);
      broadcast(state.id, { type: "state", snapshot: room.snapshot(state) });
      return send(res, 200, { ...r, snapshot: room.snapshot(state) });
    }
    if (req.method === "POST" && action === "command") {
      if (data.actorId !== player.id) return send(res, 403, { ok: false, error: "ator forjado" });
      const before = JSON.stringify(state);
      const r = room.applyCommand(state, data, Date.now());
      if (r.ok && !r.duplicate) { persist(state); broadcast(state.id, { type: "events", revision: r.revision, events: r.events, snapshot: room.snapshot(state) }); }
      else if (!r.ok && JSON.stringify(state) !== before) return send(res, 500, { ok: false, error: "mutação em rejeição" });
      return send(res, r.ok ? 200 : 409, { ...r, snapshot: room.snapshot(state) });
    }
    return send(res, 404, { ok: false, error: "rota" });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () =>
    resolve({ server, port: server.address().port, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }) })));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { port } = await startServer({ port: Number(process.env.PORT || 8787) });
  console.log(`Aldenor coop local em http://127.0.0.1:${port}`);
}
