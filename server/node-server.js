// Servidor local autoritativo (Node, HTTP + SSE). Persistência atômica
// em arquivo JSON por campanha: estado+RNG+recibos gravados juntos
// (tmp + rename) ANTES do ACK. Toda mutação roda sobre um clone:
// falha de persistência descarta o clone — nenhuma mutação sobrevive
// em memória (Missão 03, Fase 0). Sem dependências externas.
import { createServer } from "node:http";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as room from "./room.js";
import { parseSoloData, setSoloData } from "./campaign.js";

const hash = (s) => createHash("sha256").update(s).digest("hex");
const secret = () => randomBytes(24).toString("hex");
// Mapas e catálogos reais do jogo solo, extraídos em runtime com
// validação (sem cópia divergente): mapas, inimigos, missões, lojas,
// diálogos, cerimônia, talentos.
const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "game");
const DEFAULT_MAP_PATH = join(GAME_DIR, "00-mapas-e-sprites.js");
const SOLO_SOURCES = {
  maps: "00-mapas-e-sprites.js", enemies: "01-animacoes-e-icones.js",
  missions: "02-missoes-classes-e-combate.js",
  ceremony: "03-progressao-e-cerimonia.js", costa: "04-costa-e-minas.js",
  dialog: "05-grafo-e-dialogos.js", state: "06-estado-e-equipamentos.js",
  costaDialog: "16-dialogos-da-costa-e-de-eldrin.js",
  shop: "19-loja-objetivos-e-minimapa.js", menu: "21-menu.js",
  actions: "23-acoes-e-controles.js",
};

export function startServer({ port = 8787, dataDir = join(process.cwd(), "server", "data"), seed, mapPath = DEFAULT_MAP_PATH, failPersist = null } = {}) {
  room.setWorldData(room.parseWorldData(readFileSync(mapPath, "utf8")));
  setSoloData(parseSoloData(Object.fromEntries(Object.entries(SOLO_SOURCES)
    .map(([k, f]) => [k, readFileSync(join(GAME_DIR, f), "utf8")]))));
  mkdirSync(dataDir, { recursive: true });
  const campaigns = new Map(); // id -> state (confirmado/persistido)
  const listeners = new Map(); // id -> Map<res, {playerId, generation}>
  const generations = new Map(); // campaignId+playerId -> geração atual
  const file = (id) => join(dataDir, id.replace(/[^a-z0-9-]/gi, "") + ".json");
  function load(id) {
    if (campaigns.has(id)) return campaigns.get(id);
    if (!existsSync(file(id))) return null;
    const s = room.normalizeState(JSON.parse(readFileSync(file(id), "utf8")));
    campaigns.set(id, s); return s;
  }
  function persist(state) {
    if (failPersist && failPersist()) throw new Error("falha de persistência (injetada)");
    const tmp = file(state.id) + ".tmp";
    writeFileSync(tmp, JSON.stringify(state));
    renameSync(tmp, file(state.id));
  }
  /**
   * Transação: muta um clone, persiste, só então troca o estado vivo.
   * fn(clone) -> resultado; resultado !ok não persiste nem troca.
   * Lança em falha de persistência (clone descartado).
   */
  function transact(state, fn) {
    const clone = structuredClone(state);
    const result = fn(clone);
    if (result && result.ok === false) return { result, state };
    if (result && result.duplicate) return { result, state };
    persist(clone);
    campaigns.set(clone.id, clone);
    return { result, state: clone };
  }
  function broadcast(id, msg) {
    for (const res of (listeners.get(id) || new Map()).keys())
      res.write(`data: ${JSON.stringify(msg)}\n\n`);
  }
  const CORS = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type, x-token",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  };
  const send = (res, code, obj) => {
    res.writeHead(code, { "content-type": "application/json", ...CORS });
    res.end(JSON.stringify(obj));
  };

  const server = createServer(async (req, res) => {
    try {
      if (req.method === "OPTIONS") { res.writeHead(204, CORS); return res.end(); }
      let body = "";
      for await (const chunk of req) { body += chunk; if (body.length > 65536) return send(res, 413, { ok: false, error: "payload grande" }); }
      let data = {}; try { data = body ? JSON.parse(body) : {}; } catch { return send(res, 400, { ok: false, error: "json inválido" }); }
      const url = new URL(req.url, "http://local");
      const parts = url.pathname.split("/").filter(Boolean);

      if (req.method === "POST" && url.pathname === "/campaigns") {
        const id = randomUUID();
        const state = room.newCampaign(id, seed === undefined ? randomBytes(4).readUInt32LE() : seed >>> 0);
        const playerId = "p-" + randomUUID().slice(0, 8);
        const token = secret(), recovery = secret(), invite = secret();
        room.addPlayer(state, { playerId, name: data.name,
          appearance: data.appearance, tokenHash: hash(token), recoveryHash: hash(recovery) });
        room.setInvite(state, hash(invite), Date.now() + 15 * 60 * 1000);
        persist(state); campaigns.set(id, state);
        return send(res, 201, { ok: true, campaignId: id, playerId, token, recovery, invite, snapshot: room.snapshot(state) });
      }
      if (parts[0] !== "campaigns" || !parts[1]) return send(res, 404, { ok: false, error: "rota" });
      let state = load(parts[1]);
      if (!state) return send(res, 404, { ok: false, error: "campanha inexistente" });
      const action = parts[2];

      if (req.method === "POST" && action === "join") {
        const playerId = "p-" + randomUUID().slice(0, 8);
        const token = secret(), recovery = secret();
        const t = transact(state, (clone) => room.joinWithInvite(clone,
          hash(String(data.invite || "")), Date.now(),
          { playerId, name: data.name, appearance: data.appearance,
            tokenHash: hash(token), recoveryHash: hash(recovery) }));
        if (!t.result.ok) return send(res, 403, t.result);
        state = t.state;
        broadcast(state.id, { type: "presence", playerId, connected: true, snapshot: room.snapshot(state) });
        return send(res, 200, { ok: true, campaignId: state.id, playerId, token, recovery, snapshot: room.snapshot(state) });
      }
      if (req.method === "POST" && action === "recover") {
        const token = secret();
        const t = transact(state, (clone) =>
          room.recover(clone, hash(String(data.recovery || "")), hash(token)));
        if (!t.result.ok) return send(res, 403, t.result);
        state = t.state;
        broadcast(state.id, { type: "presence", playerId: t.result.playerId, connected: true, snapshot: room.snapshot(state) });
        return send(res, 200, { ok: true, playerId: t.result.playerId, token, snapshot: room.snapshot(state) });
      }
      const player = room.authenticate(state, hash(String(req.headers["x-token"] || "")));
      if (!player) return send(res, 401, { ok: false, error: "identidade inválida" });

      if (req.method === "GET" && action === "snapshot")
        return send(res, 200, { ok: true, playerId: player.id, snapshot: room.snapshot(state) });
      if (req.method === "GET" && action === "events") {
        res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", ...CORS });
        if (!listeners.has(state.id)) listeners.set(state.id, new Map());
        // Geração por jogador: conexão antiga que fecha depois não
        // pausa nem invalida a sessão atual (Missão 03, Fase 0).
        const genKey = state.id + ":" + player.id;
        const generation = (generations.get(genKey) || 0) + 1;
        generations.set(genKey, generation);
        listeners.get(state.id).set(res, { playerId: player.id, generation });
        state = transact(state, (clone) => room.setConnected(clone, player.id, true)).state;
        res.write(`data: ${JSON.stringify({ type: "welcome", playerId: player.id, snapshot: room.snapshot(state) })}\n\n`);
        broadcast(state.id, { type: "presence", playerId: player.id, connected: true, snapshot: room.snapshot(state) });
        const beat = setInterval(() => res.write(": ping\n\n"), 200);
        res.on("close", () => {
          clearInterval(beat);
          listeners.get(state.id)?.delete(res);
          if (generations.get(genKey) !== generation) return; // conexão antiga
          const current = load(state.id);
          if (!current) return;
          try {
            const t = transact(current, (clone) => room.setConnected(clone, player.id, false));
            broadcast(state.id, { type: "presence", playerId: player.id, connected: false, snapshot: room.snapshot(t.state) });
          } catch { /* persistência falhou: estado vivo permanece o confirmado */ }
        });
        return;
      }
      if (req.method === "POST" && action === "ready") {
        const t = transact(state, (clone) => room.setReady(clone, player.id));
        state = t.state;
        broadcast(state.id, { type: "state", snapshot: room.snapshot(state) });
        return send(res, 200, { ...t.result, snapshot: room.snapshot(state) });
      }
      if (req.method === "POST" && action === "command") {
        if (data.actorId !== player.id) return send(res, 403, { ok: false, error: "ator forjado" });
        const before = JSON.stringify(state);
        const t = transact(state, (clone) => room.applyCommand(clone, data, Date.now()));
        const r = t.result;
        if (!r.ok && JSON.stringify(t.state) !== before)
          return send(res, 500, { ok: false, error: "mutação em rejeição" });
        state = t.state;
        if (r.ok && !r.duplicate)
          broadcast(state.id, { type: "events", revision: r.revision, events: r.events, snapshot: room.snapshot(state) });
        return send(res, r.ok ? 200 : 409, { ...r, snapshot: room.snapshot(state) });
      }
      return send(res, 404, { ok: false, error: "rota" });
    } catch (e) {
      // Falha de persistência: nada foi confirmado (clone descartado).
      return send(res, 500, { ok: false, error: "persistência falhou; nada confirmado" });
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () =>
    resolve({ server, port: server.address().port, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }) })));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { port } = await startServer({ port: Number(process.env.PORT || 8787) });
  console.log(`Aldenor coop local em http://127.0.0.1:${port}`);
}
