// Servidor local autoritativo (Node, HTTP + SSE). Missão 05: convite
// único parseável (ALD1.<campanha>.<segredo>, sem recovery no link),
// início explícito session.start do anfitrião, renovação de convite,
// sair/voltar sem apagar identidade, Origin/schema/tamanho validados.
// Persistência atômica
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
let WORLD_DIGEST = "";
try { WORLD_DIGEST = (readFileSync(join(dirname(fileURLToPath(import.meta.url)),
  "..", "protocolo", "world-data.js"), "utf8")
  .match(/WORLD_DATA_DIGEST = "([a-f0-9]{64})"/) || [])[1] || ""; } catch {}
const secret = () => randomBytes(24).toString("hex");
// Mapas e catálogos reais do jogo solo, extraídos em runtime com
// validação (sem cópia divergente): mapas, inimigos, missões, lojas,
// diálogos, cerimônia, talentos.
const GAME_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "game");
const DEFAULT_MAP_PATH = join(GAME_DIR, "mundo", "00-mapas-e-sprites.js");
const SOLO_SOURCES = {
  maps: "mundo/00-mapas-e-sprites.js", enemies: "arte/01-animacoes-e-icones.js",
  missions: "combate/02-missoes-classes-e-combate.js",
  ceremony: "sistemas/03-progressao-e-cerimonia.js", costa: "mundo/04-costa-e-minas.js",
  dialog: "mundo/05-grafo-e-dialogos.js", state: "sistemas/06-estado-e-equipamentos.js",
  costaDialog: "mundo/16-dialogos-da-costa-e-de-eldrin.js",
  shop: "ui/19-loja-objetivos-e-minimapa.js", menu: "ui/21-menu.js",
  actions: "ui/23-acoes-e-controles.js",
};

const MAX_BODY_BYTES = 65536;
const isPlainObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const validName = (v) => v === undefined ||
  (typeof v === "string" && v.trim().length >= 1 && v.length <= 24);
const validAppearanceField = (v) => v === undefined || room.isValidAppearance(v);

/** @param {{port?:number,dataDir?:string,seed?:any,mapPath?:string,failPersist?:any,allowedOrigins?:any}} [opts] */
export function startServer({ port = 8787, dataDir = join(process.cwd(), "src", "coop", "servidor", "data"), seed, mapPath = DEFAULT_MAP_PATH, failPersist = null, allowedOrigins = null } = {}) {
  room.setWorldData(room.parseWorldData(readFileSync(mapPath, "utf8")));
  setSoloData(parseSoloData(Object.fromEntries(Object.entries(SOLO_SOURCES)
    .map(([k, f]) => [k, readFileSync(join(GAME_DIR, f), "utf8")]))));
  mkdirSync(dataDir, { recursive: true });
  const campaigns = new Map(); // id -> state (confirmado/persistido)
  const listeners = new Map(); // id -> Map<res, {playerId, generation}>
  const generations = new Map(); // campaignId+playerId -> geração atual
  const file = (id) => join(dataDir, id.replace(/[^a-z0-9-]/gi, "") + ".json");
  const receiptsFile = (id) =>
    join(dataDir, id.replace(/[^a-z0-9-]/gi, "") + ".receipts.json");
  const receiptsWritten = new Map(); // id -> assinatura já gravada
  function load(id) {
    if (campaigns.has(id)) return campaigns.get(id);
    if (!existsSync(file(id))) return null;
    const parsed = JSON.parse(readFileSync(file(id), "utf8"));
    /* Recibos em arquivo próprio (r25): o blob de estado, gravado a
       cada passo, não carrega a janela de até 500 recibos. Legado
       com recibos embutidos continua carregando e migra no persist. */
    if (existsSync(receiptsFile(id))) {
      try {
        const rec = JSON.parse(readFileSync(receiptsFile(id), "utf8"));
        parsed.receipts = { ...(parsed.receipts || {}), ...rec };
        receiptsWritten.set(id, receiptsSignature(parsed.receipts));
      } catch { /* arquivo de recibos ilegível: segue com o blob */ }
    }
    const s = room.normalizeState(parsed);
    campaigns.set(id, s); return s;
  }
  function receiptsSignature(receipts) {
    const keys = Object.keys(receipts || {});
    return keys.length + ":" + (keys[keys.length - 1] || "");
  }
  function persist(state) {
    if (failPersist && failPersist()) throw new Error("falha de persistência (injetada)");
    const sig = receiptsSignature(state.receipts);
    if (receiptsWritten.get(state.id) !== sig) {
      const rtmp = receiptsFile(state.id) + ".tmp";
      writeFileSync(rtmp, JSON.stringify(state.receipts || {}));
      renameSync(rtmp, receiptsFile(state.id));
      receiptsWritten.set(state.id, sig);
    }
    const tmp = file(state.id) + ".tmp";
    writeFileSync(tmp, JSON.stringify({ ...state, receipts: undefined }));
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
    if (result && (result.duplicate || result.noop)) return { result, state }; // r146
    // Recusa com persistAttempt (rate-limit de convite/recovery):
    // persiste SÓ o contador de tentativas do clone, nada mais muda.
    if (result && result.ok === false && !result.persistAttempt)
      return { result, state };
    persist(clone);
    campaigns.set(clone.id, clone);
    return { result, state: clone };
  }
  // Rate-limit por IP nas rotas sem autenticação (join/recover/create):
  // complementa o contador persistido por campanha (room.js).
  const ipHits = new Map(); // ip -> [timestamps]
  function ipLimited(req, limit = 30, windowMs = 60000) {
    const ip = req.socket.remoteAddress || "?";
    const now = Date.now();
    const hits = (ipHits.get(ip) || []).filter((t) => now - t < windowMs);
    hits.push(now); ipHits.set(ip, hits);
    if (ipHits.size > 512) for (const [k, v] of ipHits)
      if (!v.some((t) => now - t < windowMs)) ipHits.delete(k); // r153 poda
    return hits.length > limit;
  }
  function broadcast(id, msg) {
    for (const [res, info] of (listeners.get(id) || new Map()).entries()) {
      const { _snap, _snapCmd, ...rest } = msg;
      const out = { ...rest };
      if (_snap) out.snapshot = room.snapshot(_snap, { forPlayer: info.playerId });
      if (_snapCmd) out.snapshot = room.snapshotForCommand(_snapCmd[0], _snapCmd[1], _snapCmd[2], info.playerId);
      res.write(`data: ${JSON.stringify(out)}\n\n`);
    }
  }
  // Origin: sem header (curl/Node) passa; com header, só origens
  // permitidas. Padrão local: localhost/127.0.0.1 qualquer porta e
  // "null" (dist/index.html via file://). Produção: allowedOrigins
  // explícito (ver docs/DEPLOY.md) — nunca "*" com credencial.
  function originAllowed(origin) {
    if (!origin) return true;
    if (allowedOrigins) return allowedOrigins.includes(origin);
    if (origin === "null") return true;
    try {
      const u = new URL(origin);
      return u.hostname === "localhost" || u.hostname === "127.0.0.1";
    } catch { return false; }
  }
  const corsFor = (req) => ({
    "access-control-allow-origin": req.headers.origin || "http://127.0.0.1",
    "access-control-allow-headers": "content-type, x-token",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "vary": "Origin",
  });
  const send = (res, code, obj, req) => {
    res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...(req ? corsFor(req) : {}) });
    res.end(JSON.stringify(obj));
  };

  const server = createServer(async (req, res) => {
    const reply = (code, obj) => send(res, code, obj, req);
    try {
      if (!originAllowed(req.headers.origin))
        return reply(403, { ok: false, error: "origin não permitida" });
      if (req.method === "OPTIONS") { res.writeHead(204, corsFor(req)); return res.end(); }
      const url = new URL(req.url, "http://local");
      // Endpoint público SEM segredo: saúde/versão, nenhuma campanha.
      if (req.method === "GET" && (url.pathname === "/health" || url.pathname === "/"))
        return reply(200, { ok: true, service: "aldenor-coop",
          protocolVersion: room.PROTOCOL_VERSION, environment: "local",
          worldDataDigest: WORLD_DIGEST, capabilities: ["expansao-ordem-v1"] });
      let body = "", bytes = 0;
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > MAX_BODY_BYTES) return reply(413, { ok: false, error: "Pedido grande demais para o servidor. Recarregue o jogo e tente de novo." });
        body += chunk;
      }
      let data = {};
      try { data = body ? JSON.parse(body) : {}; }
      catch { return reply(400, { ok: false, error: "json inválido" }); }
      if (!isPlainObject(data)) return reply(400, { ok: false, error: "schema inválido" });
      const parts = url.pathname.split("/").filter(Boolean);

      if (req.method === "POST" && url.pathname === "/campaigns") {
        if (ipLimited(req)) return reply(429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
        if (!validName(data.name) || !validAppearanceField(data.appearance))
          return reply(400, { ok: false, error: "schema inválido" });
        const id = randomUUID();
        const state = room.newCampaign(id, seed === undefined ? randomBytes(4).readUInt32LE() : seed >>> 0);
        const playerId = "p-" + randomUUID().slice(0, 8);
        const token = secret(), recovery = secret(), inviteSecret = secret();
        room.addPlayer(state, { playerId, name: data.name,
          appearance: data.appearance, tokenHash: hash(token), recoveryHash: hash(recovery), connected: false });
        const inviteExpiresAt = Date.now() + room.INVITE_TTL_MS;
        room.setInvite(state, hash(inviteSecret), inviteExpiresAt);
        persist(state); campaigns.set(id, state);
        // invite = código único campanha+segredo (sem token/recovery).
        return reply(201, { ok: true, campaignId: id, playerId, token, recovery,
          invite: room.formatInviteCode(id, inviteSecret), inviteExpiresAt,
          hostId: playerId, snapshot: room.snapshot(state, { forPlayer: playerId }) });
      }
      // Entrada só pelo código único: a campanha vem do próprio código.
      if (req.method === "POST" && url.pathname === "/join") {
        const parsed = room.parseInviteCode(data.invite);
        if (!parsed) return reply(400, { ok: false, error: "Código de convite inválido — confira as letras e tente de novo." });
        parts.splice(0, parts.length, "campaigns", parsed.campaignId, "join");
        data = { ...data, inviteSecret: parsed.secret };
      }
      if (parts[0] !== "campaigns" || !parts[1]) return reply(404, { ok: false, error: "rota" });
      if (!room.isValidCampaignId(parts[1])) return reply(400, { ok: false, error: "Código de campanha inválido — confira o convite e tente de novo." }); // r153
      let state = load(parts[1]);
      if (!state) return reply(404, { ok: false, error: "Campanha não encontrada — confira o código do convite ou crie uma nova." });
      const action = parts[2];

      if (req.method === "POST" && action === "join") {
        if (ipLimited(req)) return reply(429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
        if (!validName(data.name) || !validAppearanceField(data.appearance) ||
            typeof data.invite !== "string" || data.invite.length > 256)
          return reply(400, { ok: false, error: "schema inválido" });
        // Aceita o código único (conferindo a campanha) e, por
        // compatibilidade local, o segredo puro na rota da campanha.
        let inviteSecret = data.inviteSecret || null;
        if (!inviteSecret) {
          const parsed = room.parseInviteCode(data.invite);
          if (parsed) {
            if (parsed.campaignId !== state.id)
              return reply(403, { ok: false, error: "convite de outra campanha" });
            inviteSecret = parsed.secret;
          } else inviteSecret = data.invite;
        }
        const playerId = "p-" + randomUUID().slice(0, 8);
        const token = secret(), recovery = secret();
        const t = transact(state, (clone) => room.joinWithInvite(clone,
          hash(inviteSecret), Date.now(),
          { playerId, name: data.name, appearance: data.appearance,
            tokenHash: hash(token), recoveryHash: hash(recovery), connected: false }));
        if (!t.result.ok)
          return reply(t.result.lockedUntil ? 429 : 403,
            { ok: false, error: t.result.error, lockedUntil: t.result.lockedUntil || null });
        state = t.state;
        broadcast(state.id, { type: "presence", playerId, connected: false, _snap: state });
        return reply(200, { ok: true, campaignId: state.id, playerId, token, recovery,
          hostId: state.hostId, snapshot: room.snapshot(state, { forPlayer: playerId }) });
      }
      if (req.method === "POST" && action === "recover") {
        if (ipLimited(req)) return reply(429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
        if (typeof data.recovery !== "string" || !data.recovery || data.recovery.length > 256)
          return reply(400, { ok: false, error: "schema inválido" });
        const token = secret();
        const t = transact(state, (clone) =>
          room.recover(clone, hash(data.recovery), hash(token), Date.now()));
        if (!t.result.ok)
          return reply(t.result.lockedUntil ? 429 : 403,
            { ok: false, error: t.result.error, lockedUntil: t.result.lockedUntil || null });
        state = t.state;
        broadcast(state.id, { type: "presence", playerId: t.result.playerId, connected: false, _snap: state });
        return reply(200, { ok: true, playerId: t.result.playerId, token, snapshot: room.snapshot(state, { forPlayer: t.result.playerId }) });
      }
      const player = room.authenticate(state, hash(String(req.headers["x-token"] || "")));
      if (!player) return reply(401, { ok: false, error: "Sessão expirada — recupere o acesso com seu código de recuperação." });

      if (req.method === "GET" && action === "snapshot")
        return reply(200, { ok: true, playerId: player.id, snapshot: room.snapshot(state, { forPlayer: player.id }) });
      if (req.method === "GET" && action === "events") {
        if ((listeners.get(state.id)?.size || 0) >= 8) // r153 teto sockets
          return reply(429, { ok: false, error: "Muitas conexões nesta campanha. Feche uma aba e tente de novo." });
        res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", ...corsFor(req) });
        if (!listeners.has(state.id)) listeners.set(state.id, new Map());
        // Geração por jogador: conexão antiga que fecha depois não
        // pausa nem invalida a sessão atual (Missão 03, Fase 0).
        const genKey = state.id + ":" + player.id;
        const generation = (generations.get(genKey) || 0) + 1;
        generations.set(genKey, generation);
        listeners.get(state.id).set(res, { playerId: player.id, generation });
        state = transact(state, (clone) => room.setConnected(clone, player.id, true, Date.now(), req.headers["x-build"])).state;
        res.write(`data: ${JSON.stringify({ type: "welcome", playerId: player.id, snapshot: room.snapshot(state, { forPlayer: player.id }) })}\n\n`);
        broadcast(state.id, { type: "presence", playerId: player.id, connected: true, _snap: state });
        const beat = setInterval(() => res.write(": ping\n\n"), 200);
        res.on("close", () => {
          clearInterval(beat);
          listeners.get(state.id)?.delete(res);
          if (generations.get(genKey) !== generation) return; // conexão antiga
          const current = load(state.id);
          if (!current) return;
          try {
            const t = transact(current, (clone) => room.setConnected(clone, player.id, false));
            broadcast(state.id, { type: "presence", playerId: player.id, connected: false, _snap: t.state });
          } catch { /* persistência falhou: estado vivo permanece o confirmado */ }
        });
        return;
      }
      if (req.method === "POST" && action === "ready") {
        if (data.ready !== undefined && typeof data.ready !== "boolean")
          return reply(400, { ok: false, error: "schema inválido" });
        const t = transact(state, (clone) =>
          room.setReady(clone, player.id, data.ready !== false, Date.now()));
        state = t.state;
        if (t.result.ok && !t.result.noop) broadcast(state.id, { type: "state", _snap: state });
        return reply(t.result.ok ? 200 : 409, { ...t.result, snapshot: room.snapshot(state, { forPlayer: player.id }) });
      }
      // Renovação do convite: só anfitrião, invalida o código anterior.
      if (req.method === "POST" && action === "invite" && parts[3] === "renew") {
        const inviteSecret = secret();
        const inviteExpiresAt = Date.now() + room.INVITE_TTL_MS;
        const t = transact(state, (clone) => room.renewInvite(clone, player.id,
          hash(inviteSecret), inviteExpiresAt, Date.now()));
        if (!t.result.ok) return reply(409, { ok: false, error: t.result.error });
        state = t.state;
        return reply(200, { ok: true, invite: room.formatInviteCode(state.id, inviteSecret),
          inviteExpiresAt, generation: t.result.generation, snapshot: room.snapshot(state, { forPlayer: player.id }) });
      }
      // Sair sem apagar identidade: token/recovery seguem válidos.
      if (req.method === "POST" && action === "leave") {
        const t = transact(state, (clone) => room.leaveSession(clone, player.id, Date.now()));
        state = t.state;
        broadcast(state.id, { type: "presence", playerId: player.id, connected: false, _snap: state });
        return reply(200, { ...t.result, snapshot: room.snapshot(state, { forPlayer: player.id }) });
      }
      if (req.method === "POST" && action === "command") {
        if (data.actorId !== player.id) return reply(403, { ok: false, error: "ator forjado" });
        const before = JSON.stringify(state);
        const t = transact(state, (clone) => room.applyCommand(clone, data, Date.now()));
        const r = t.result;
        if (!r.ok && JSON.stringify(t.state) !== before)
          return reply(500, { ok: false, error: "mutação em rejeição" });
        state = t.state;
        if (r.ok && !r.duplicate)
          broadcast(state.id, { type: "events", revision: r.revision, events: r.events, _snapCmd: [state, data.type, r] });
        return reply(r.ok ? 200 : 409, { ...r, snapshot: room.snapshotForCommand(state, data.type, r, player.id) });
      }
      return reply(404, { ok: false, error: "rota" });
    } catch (e) {
      // Falha de persistência: nada foi confirmado (clone descartado).
      return reply(500, { ok: false, error: "persistência falhou; nada confirmado" });
    }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () =>
    resolve({ server, port: /** @type {import("node:net").AddressInfo} */ (server.address()).port, close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }) })));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { port } = await startServer({ port: Number(process.env.PORT || 8787),
    allowedOrigins: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
      : null });
  console.log(`Aldenor coop local em http://127.0.0.1:${port}`);
}
