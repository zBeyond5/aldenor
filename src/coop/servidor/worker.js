// Adaptador Cloudflare Workers + Durable Object SQLite (Missão 05).
// Estruturalmente completo: dados canônicos gerados no build
// (src/coop/protocolo/gen-world-data.mjs -> src/coop/protocolo/world-data.js, importados
// sem filesystem), WebSocket Hibernation API (ctx.acceptWebSocket +
// webSocketMessage/Close/Error + serializeAttachment), transações
// SQLite (ctx.storage.transactionSync), retenção de recibos e
// validação de Origin/schema/tamanho em todas as rotas.
//
// NÃO VALIDADO EM RUNTIME NESTA MISSÃO: wrangler/miniflare ausentes no
// ambiente (BLOCKED_ENV — ver docs/DEPLOY.md). Nenhum deploy foi feito
// nem autorizado. A lógica de jogo é a mesma room.js/campaign.js do
// servidor Node validado; o que falta provar é o hospedeiro.
import * as room from "./room.js";
import { setSoloData } from "./campaign.js";
import { WORLD_DATA, SOLO_DATA, WORLD_DATA_DIGEST } from "../protocolo/world-data.js";

// Injeção dos dados canônicos (clones: o módulo gerado é imutável na
// prática e nenhum estado de campanha pode vazar para ele).
room.setWorldData(structuredClone(WORLD_DATA));
setSoloData(structuredClone(SOLO_DATA));

const MAX_BODY_BYTES = 65536;
const isPlainObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const validName = (v) => v === undefined ||
  (typeof v === "string" && v.trim().length >= 1 && v.length <= 24);
const validAppearanceField = (v) => v === undefined || room.isValidAppearance(v);

function secret() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Origin: lista explícita por ambiente (ALLOWED_ORIGINS). Sem lista,
 * produção falha fechada para navegadores; dev/staging aceita só
 * localhost e "null" (file://). Requisição sem Origin (curl/servidor)
 * passa — autenticação continua obrigatória nas rotas de campanha. */
function originAllowed(env, origin) {
  if (!origin) return true;
  const list = String(env?.ALLOWED_ORIGINS || "")
    .split(",").map((o) => o.trim()).filter(Boolean);
  if (list.length) return list.includes(origin);
  if (env?.ENVIRONMENT === "production") return false;
  if (origin === "null") return true;
  try {
    const u = new URL(origin);
    return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  } catch { return false; }
}
function corsHeaders(env, request) {
  const origin = request.headers.get("origin");
  return {
    "access-control-allow-origin": origin || "null",
    "access-control-allow-headers": "content-type, x-token",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "vary": "Origin",
  };
}
function json(env, request, code, obj) {
  const headers = corsHeaders(env, request);
  headers["cache-control"] = "no-store"; // r152/leva72-4
  headers["x-content-type-options"] = "nosniff";
  if (code === 429) headers["retry-after"] = "10"; // r115: espera declarada
  return Response.json(obj, { status: code, headers });
}
async function readJson(request) {
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES)
    return { error: "Pedido grande demais para o servidor. Recarregue o jogo e tente de novo.", status: 413 };
  if (!text) return { data: {} };
  let data;
  try { data = JSON.parse(text); } catch { return { error: "json inválido", status: 400 }; }
  if (!isPlainObject(data)) return { error: "schema inválido", status: 400 };
  return { data };
}

export class CampaignRoom {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    // Estado autoritativo em memória durante a vida ativa do DO
    // (Missão 07.1): evita SELECT+JSON.parse a cada frame. O SQLite
    // continua a fonte durável; cache só é atualizado APÓS persistir,
    // e eviction/hibernação reconstrói do SQLite no próximo load().
    this.stateCache = null;
    this.timings = { loadMs: 0, persistMs: 0, transactMs: 0, samples: 0 };
    this.ipHits = new Map(); // complementar; o guard persistido manda
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS session (" +
      "id TEXT PRIMARY KEY, state TEXT NOT NULL, revision INTEGER NOT NULL, updated_at INTEGER NOT NULL)");
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS receipts (" +
      "command_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result TEXT NOT NULL, " +
      "revision INTEGER NOT NULL, created_at INTEGER NOT NULL)");
  }

  load() {
    if (this.stateCache) return this.stateCache;
    const t0 = Date.now();
    const row = [...this.ctx.storage.sql.exec(
      "SELECT state FROM session WHERE id='state'")][0];
    if (!row) { this.timings.loadMs = Date.now() - t0; return null; }
    const parsed = JSON.parse(row.state);
    /* Recibos vivem na tabela, não no blob (r25): com 500 recibos
       eles eram 94% dos bytes persistidos a cada passo. Blob legado
       com recibos embutidos migra para a tabela neste load. */
    const legacy = parsed.receipts || {};
    const receipts = { ...legacy };
    for (const r of this.ctx.storage.sql.exec(
      "SELECT command_id,fingerprint,result,created_at FROM receipts"))
      receipts[r.command_id] = { fingerprint: r.fingerprint,
        result: JSON.parse(r.result), createdAt: r.created_at };
    if (Object.keys(legacy).length) {
      const sql = this.ctx.storage.sql;
      this.ctx.storage.transactionSync(() => {
        for (const [id, r] of Object.entries(legacy))
          sql.exec("INSERT INTO receipts(command_id,fingerprint,result,revision,created_at) " +
            "VALUES(?,?,?,?,?) ON CONFLICT(command_id) DO NOTHING",
            id, r.fingerprint, JSON.stringify(r.result),
            r.result?.revision ?? parsed.revision ?? 0, r.createdAt || Date.now());
      });
    }
    parsed.receipts = receipts;
    this.stateCache = room.normalizeState(parsed);
    this.timings.loadMs = Date.now() - t0;
    return this.stateCache;
  }

  /**
   * Persiste estado + recibo novo numa ÚNICA transação SQLite e aplica
   * a retenção documentada (união: 7 dias OU últimos 500 recibos) na
   * tabela-espelho. O blob NÃO carrega recibos (r25): eles vivem só
   * na tabela e são reidratados no load — passo de movimento
   * persiste ~6 KB em vez de ~110 KB com a janela cheia.
   */
  persist(state, now = Date.now(), newReceiptId = null) {
    const t0 = Date.now();
    const sql = this.ctx.storage.sql;
    this.ctx.storage.transactionSync(() => {
      sql.exec(
        "INSERT INTO session(id,state,revision,updated_at) VALUES('state',?,?,?) " +
        "ON CONFLICT(id) DO UPDATE SET state=excluded.state, " +
        "revision=excluded.revision, updated_at=excluded.updated_at",
        JSON.stringify({ ...state, receipts: undefined }), state.revision, now);
      if (newReceiptId && state.receipts[newReceiptId]) {
        const r = state.receipts[newReceiptId];
        sql.exec(
          "INSERT INTO receipts(command_id,fingerprint,result,revision,created_at) " +
          "VALUES(?,?,?,?,?) ON CONFLICT(command_id) DO NOTHING",
          newReceiptId, r.fingerprint, JSON.stringify(r.result),
          r.result.revision, r.createdAt || now);
      }
      // Poda só quando entra recibo novo: passos de movimento não
      // geram recibo e não devem pagar o DELETE a cada frame.
      if (newReceiptId) sql.exec(
        "DELETE FROM receipts WHERE created_at < ? AND command_id NOT IN " +
        "(SELECT command_id FROM receipts ORDER BY created_at DESC, revision DESC LIMIT ?)",
        now - room.RECEIPT_RETENTION_MS, room.RECEIPT_MIN_KEEP);
    });
    this.stateCache = state; // só após a transação confirmar
    this.timings.persistMs = Date.now() - t0;
    this.timings.samples++;
  }

  /** Clone -> aplicar -> persistir -> confirmar (mesmo contrato do Node). */
  transact(state, fn, now = Date.now()) {
    // Auditoria: nunca transacionar sobre estado capturado antes de
    // um await — relê o cache atual (lost update entre comandos
    // HTTP concorrentes sobrescrevia a primeira mutação).
    state = this.load() || state;
    const clone = structuredClone(state);
    const result = fn(clone);
    if (result?.duplicate || result?.noop) return { result, state }; // r146: no-op não persiste
    if (result?.ok === false && !result.persistAttempt) return { result, state };
    this.persist(clone, now, result?.ok ? result.commandId || null : null);
    return { result, state: clone };
  }

  ipLimited(request, limit = 30, windowMs = 60000) {
    const ip = request.headers.get("cf-connecting-ip") || "?";
    const now = Date.now();
    const hits = (this.ipHits.get(ip) || []).filter((t) => now - t < windowMs);
    hits.push(now);
    this.ipHits.set(ip, hits);
    if (this.ipHits.size > 512) for (const [k, v] of this.ipHits)
      if (!v.some((t) => now - t < windowMs)) this.ipHits.delete(k); // r153 poda
    return hits.length > limit;
  }

  broadcast(msg, except = null) {
    // r146/L54-5: socket de geração vencida (recover/kick/hello novo)
    // não ouve mais nada — a emergência fecha a janela.
    const refState = msg._snap || (msg._snapCmd && msg._snapCmd[0]) || this.load();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const att = ws.deserializeAttachment();
      if (!att?.playerId) continue; // ainda sem hello/autenticação
      const dono = refState?.players?.[att.playerId];
      if (!dono || dono.connectionGeneration !== att.generation) {
        try { ws.close(1008, "identidade revogada"); } catch { /* já fechado */ }
        continue;
      }
      const { _snap, _snapCmd, ...rest } = msg;
      const out = { ...rest };
      if (_snap) out.snapshot = room.snapshot(_snap, { forPlayer: att.playerId });
      if (_snapCmd) out.snapshot = room.snapshotForCommand(_snapCmd[0], _snapCmd[1], _snapCmd[2], att.playerId);
      try { ws.send(JSON.stringify(out)); } catch { /* socket morto: close trata */ }
    }
  }

  async fetch(request) {
    const env = this.env;
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean);
    const campaignId = parts[1];
    const action = parts[2];
    const now = Date.now();

    if (request.method === "POST" && action === "create") {
      if (this.ipLimited(request))
        return json(env, request, 429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
      const { data, error, status } = await readJson(request);
      if (error) return json(env, request, status, { ok: false, error });
      if (!validName(data.name) || !validAppearanceField(data.appearance))
        return json(env, request, 400, { ok: false, error: "schema inválido" });
      if (this.load()) return json(env, request, 409, { ok: false, error: "Esta campanha já existe — entre com o convite ou recupere o acesso." });
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      const state = room.newCampaign(campaignId, seed);
      const playerId = "p-" + crypto.randomUUID().slice(0, 8);
      const token = secret(), recovery = secret(), inviteSecret = secret();
      room.addPlayer(state, { playerId, name: data.name, appearance: data.appearance,
        tokenHash: await sha256(token), recoveryHash: await sha256(recovery), connected: false });
      const inviteExpiresAt = now + room.INVITE_TTL_MS;
      room.setInvite(state, await sha256(inviteSecret), inviteExpiresAt);
      if (this.load()) return json(env, request, 409, { ok: false, error: "Esta campanha já existe — entre com o convite ou recupere o acesso." });
      this.persist(state, now);
      return json(env, request, 201, { ok: true, campaignId, playerId, token, recovery,
        invite: room.formatInviteCode(campaignId, inviteSecret), inviteExpiresAt,
        hostId: playerId, snapshot: room.snapshot(state, { forPlayer: playerId }) });
    }

    let state = this.load();
    if (!state || state.id !== campaignId)
      return json(env, request, 404, { ok: false, error: "Campanha não encontrada — confira o código do convite ou crie uma nova." });

    if (request.method === "POST" && action === "join") {
      if (this.ipLimited(request))
        return json(env, request, 429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
      const { data, error, status } = await readJson(request);
      if (error) return json(env, request, status, { ok: false, error });
      if (!validName(data.name) || !validAppearanceField(data.appearance) ||
          typeof data.invite !== "string" || data.invite.length > 256)
        return json(env, request, 400, { ok: false, error: "schema inválido" });
      const parsed = room.parseInviteCode(data.invite);
      if (!parsed || parsed.campaignId !== campaignId)
        return json(env, request, 403, { ok: false, error: "convite inválido" });
      const playerId = "p-" + crypto.randomUUID().slice(0, 8);
      const token = secret(), recovery = secret();
      const inviteHash = await sha256(parsed.secret);
      const tokenHash = await sha256(token), recoveryHash = await sha256(recovery);
      const t = this.transact(state, (clone) => room.joinWithInvite(clone, inviteHash, now,
        { playerId, name: data.name, appearance: data.appearance, tokenHash, recoveryHash, connected: false }), now);
      if (!t.result.ok)
        return json(env, request, t.result.lockedUntil ? 429 : 403,
          { ok: false, error: t.result.error, lockedUntil: t.result.lockedUntil || null });
      state = t.state;
      this.broadcast({ type: "presence", playerId, connected: false, _snap: state });
      return json(env, request, 200, { ok: true, campaignId, playerId, token, recovery,
        hostId: state.hostId, snapshot: room.snapshot(state, { forPlayer: playerId }) });
    }

    if (request.method === "POST" && action === "recover") {
      if (this.ipLimited(request))
        return json(env, request, 429, { ok: false, error: "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido." });
      const { data, error, status } = await readJson(request);
      if (error) return json(env, request, status, { ok: false, error });
      if (typeof data.recovery !== "string" || !data.recovery || data.recovery.length > 256)
        return json(env, request, 400, { ok: false, error: "schema inválido" });
      const token = secret();
      const recoveryHash = await sha256(data.recovery), tokenHash = await sha256(token);
      const t = this.transact(state, (clone) => room.recover(clone, recoveryHash, tokenHash, now), now);
      if (!t.result.ok)
        return json(env, request, t.result.lockedUntil ? 429 : 403,
          { ok: false, error: t.result.error, lockedUntil: t.result.lockedUntil || null });
      state = t.state;
      for (const ws of this.ctx.getWebSockets())
        if (ws.deserializeAttachment()?.playerId === t.result.playerId) {
          try { ws.close(1008, "identidade recuperada em outro aparelho"); } catch { /* já fechado */ }
        }
      this.broadcast({ type: "presence", playerId: t.result.playerId, connected: false,
        _snap: state });
      return json(env, request, 200, { ok: true, playerId: t.result.playerId, token,
        snapshot: room.snapshot(state, { forPlayer: t.result.playerId }) });
    }

    // WebSocket (hibernation): autenticação no primeiro frame (hello
    // com token) — token nunca vai na URL nem no link de convite.
    if (request.method === "GET" && action === "events") {
      if (request.headers.get("upgrade") !== "websocket")
        return json(env, request, 426, { ok: false, error: "esperado upgrade websocket" });
      /* r153 (leva54-6): teto de sockets/campanha + prazo de hello */
      if (this.ctx.getWebSockets().length >= 8)
        return json(env, request, 429, { ok: false, error: "Muitas conexões nesta campanha. Feche uma aba e tente de novo." });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ campaignId, playerId: null, generation: 0, helloBy: Date.now() + 10000 });
      setTimeout(() => { try {
        if (!server.deserializeAttachment()?.playerId)
          server.close(1008, "hello não recebido a tempo — reconecte");
      } catch { /* já fechado */ } }, 10000);
      return new Response(null, { status: 101, webSocket: client });
    }

    const player = room.authenticate(state,
      await sha256(request.headers.get("x-token") || ""));
    if (!player) return json(env, request, 401, { ok: false, error: "Sessão expirada — recupere o acesso com seu código de recuperação." });

    if (request.method === "GET" && action === "snapshot")
      return json(env, request, 200, { ok: true, playerId: player.id, snapshot: room.snapshot(state, { forPlayer: player.id }) });

    if (request.method === "POST" && action === "ready") {
      const { data, error, status } = await readJson(request);
      if (error) return json(env, request, status, { ok: false, error });
      if (data.ready !== undefined && typeof data.ready !== "boolean")
        return json(env, request, 400, { ok: false, error: "schema inválido" });
      const t = this.transact(state, (clone) =>
        room.setReady(clone, player.id, data.ready !== false, now), now);
      state = t.state;
      if (t.result.ok && !t.result.noop) this.broadcast({ type: "state", _snap: state });
      return json(env, request, t.result.ok ? 200 : 409,
        { ...t.result, snapshot: room.snapshot(state, { forPlayer: player.id }) });
    }

    if (request.method === "POST" && action === "invite" && parts[3] === "renew") {
      const inviteSecret = secret();
      const inviteExpiresAt = now + room.INVITE_TTL_MS;
      const inviteHash = await sha256(inviteSecret);
      const t = this.transact(state, (clone) =>
        room.renewInvite(clone, player.id, inviteHash, inviteExpiresAt, now), now);
      if (!t.result.ok) return json(env, request, 409, { ok: false, error: t.result.error });
      state = t.state;
      return json(env, request, 200, { ok: true,
        invite: room.formatInviteCode(campaignId, inviteSecret), inviteExpiresAt,
        generation: t.result.generation, snapshot: room.snapshot(state, { forPlayer: player.id }) });
    }

    if (request.method === "POST" && action === "leave") {
      const t = this.transact(state, (clone) => room.leaveSession(clone, player.id, now), now);
      state = t.state;
      // r146/L54-2: broadcast projeta por destinatário (_snap), como
      // todo o resto — snapshot pronto vazava o bolso de quem saiu.
      this.broadcast({ type: "presence", playerId: player.id, connected: false,
        _snap: state });
      return json(env, request, 200, { ...t.result, snapshot: room.snapshot(state, { forPlayer: player.id }) });
    }

    if (request.method === "POST" && action === "command") {
      const { data, error, status } = await readJson(request);
      if (error) return json(env, request, status, { ok: false, error });
      if (typeof data.id !== "string" || typeof data.type !== "string" ||
          typeof data.actorId !== "string" || !Number.isInteger(data.revision))
        return json(env, request, 400, { ok: false, error: "schema inválido" });
      if (data.actorId !== player.id)
        return json(env, request, 403, { ok: false, error: "ator forjado" });
      const t = this.transact(state, (clone) => room.applyCommand(clone, data, now), now);
      const r = t.result;
      state = t.state;
      if (r.ok && !r.duplicate && !r.noop)
        this.broadcast({ type: "events", revision: r.revision, events: r.events,
          _snapCmd: [state, data.type, r] });
      return json(env, request, r.ok ? 200 : 409, { ...r, snapshot: room.snapshotForCommand(state, data.type, r, player.id) });
    }

    return json(env, request, 404, { ok: false, error: "rota" });
  }

  /* ---- WebSocket Hibernation: o DO pode dormir entre frames; a
   * identidade vive no attachment serializado, o estado no SQLite. ---- */
  async webSocketMessage(ws, message) {
    const send = (obj) => { try { ws.send(JSON.stringify(obj)); } catch { /* fechado */ } };
    if (typeof message !== "string") return ws.close(1003, "só texto JSON");
    if (new TextEncoder().encode(message).length > MAX_BODY_BYTES)
      return ws.close(1009, "Pedido grande demais para o servidor. Recarregue o jogo e tente de novo.");
    let data;
    try { data = JSON.parse(message); } catch { return send({ type: "error", error: "json inválido" }); }
    if (!isPlainObject(data) || typeof data.type !== "string")
      return send({ type: "error", error: "schema inválido" });
    const att = ws.deserializeAttachment() || {};
    const now = Date.now();
    let state = this.load();
    if (!state) return ws.close(1011, "campanha inexistente");

    if (!att.playerId) {
      if (att.helloBy && now > att.helloBy)
        return ws.close(1008, "hello não recebido a tempo — reconecte");
      if (data.type !== "hello" || typeof data.token !== "string" || data.token.length > 256)
        return send({ type: "error", error: "primeiro frame deve ser hello {token}" });
      const player = room.authenticate(state, await sha256(data.token));
      if (!player) return ws.close(1008, "identidade inválida");
      const t = this.transact(state, (clone) => room.setConnected(clone, player.id, true, now, data.buildId), now);
      state = t.state;
      ws.serializeAttachment({ campaignId: att.campaignId, playerId: player.id,
        generation: t.result.connectionGeneration });
      // Hello novo revoga sockets antigos do mesmo jogador: sem isso
      // um socket esquecido manteria a presença viva para sempre.
      for (const other of this.ctx.getWebSockets())
        if (other !== ws && other.deserializeAttachment()?.playerId === player.id) {
          try { other.close(1000, "substituído por nova conexão"); } catch { /* já fechado */ }
        }
      send({ type: "welcome", playerId: player.id, snapshot: room.snapshot(state, { forPlayer: player.id }) });
      this.broadcast({ type: "presence", playerId: player.id, connected: true,
        _snap: state }, ws);
      return;
    }

    // r146/L54-5: frame de socket revogado não executa nada.
    const donoAtual = state.players[att.playerId];
    if (!donoAtual || donoAtual.connectionGeneration !== att.generation)
      return ws.close(1008, "identidade revogada");
    if (data.type === "ping") return send({ type: "pong", revision: state.revision });
    if (data.type === "ready") {
      if (typeof data.ready !== "boolean")
        return send({ type: "error", error: "schema inválido" });
      const t = this.transact(state, (clone) =>
        room.setReady(clone, att.playerId, data.ready, now), now);
      state = t.state;
      send({ type: "result", ...t.result, snapshot: room.snapshot(state, { forPlayer: att.playerId }) });
      if (t.result.ok && !t.result.noop) this.broadcast({ type: "state", _snap: state }, ws);
      return;
    }
    if (data.type === "leave") {
      const t = this.transact(state, (clone) => room.leaveSession(clone, att.playerId, now), now);
      state = t.state;
      send({ type: "result", ...t.result, snapshot: room.snapshot(state, { forPlayer: att.playerId }) });
      this.broadcast({ type: "presence", playerId: att.playerId, connected: false,
        _snap: state }, ws);
      return ws.close(1000, "saiu");
    }
    if (data.type === "command") {
      const cmd = data.command;
      if (!isPlainObject(cmd) || typeof cmd.id !== "string" ||
          typeof cmd.type !== "string" || !Number.isInteger(cmd.revision))
        return send({ type: "error", error: "schema inválido" });
      if (cmd.actorId !== att.playerId)
        return send({ type: "error", error: "ator forjado" });
      const t = this.transact(state, (clone) => room.applyCommand(clone, cmd, now), now);
      const r = t.result;
      state = t.state;
      send({ type: "result", ...r,
        snapshot: room.snapshotForCommand(state, cmd.type, r, att.playerId) });
      if (r.ok && !r.duplicate && !r.noop)
        this.broadcast({ type: "events", revision: r.revision, events: r.events,
          _snapCmd: [state, cmd.type, r] }, ws);
      return;
    }
    return send({ type: "error", error: "tipo desconhecido" });
  }

  webSocketClose(ws) { this.handleSocketGone(ws); }
  webSocketError(ws) { this.handleSocketGone(ws); }

  handleSocketGone(ws) {
    const att = ws.deserializeAttachment();
    if (!att?.playerId) return;
    // Outro socket vivo do mesmo jogador (reconexão) mantém presença.
    const others = this.ctx.getWebSockets().filter((other) =>
      other !== ws && !other.closed &&
      other.deserializeAttachment()?.playerId === att.playerId &&
      other.deserializeAttachment()?.generation === att.generation);
    if (others.length) return;
    const state = this.load();
    if (!state) return;
    const player = state.players[att.playerId];
    // Socket antigo (geração vencida) não pausa a sessão atual.
    if (!player || player.connectionGeneration !== att.generation) return;
    const t = this.transact(state, (clone) =>
      room.setConnected(clone, att.playerId, false, Date.now()));
    this.broadcast({ type: "presence", playerId: att.playerId, connected: false,
      _snap: t.state }, ws);
  }
}

const edgeCreateHits = new Map();
function edgeCreateLimited(request, limit = 30, windowMs = 60000) {
  const ip = request.headers.get("cf-connecting-ip") || "?";
  const now = Date.now();
  const hits = (edgeCreateHits.get(ip) || []).filter((t) => now - t < windowMs);
  hits.push(now); edgeCreateHits.set(ip, hits);
  if (edgeCreateHits.size > 512) for (const [k, v] of edgeCreateHits)
    if (!v.some((t) => now - t < windowMs)) edgeCreateHits.delete(k);
  return hits.length > limit;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!originAllowed(env, request.headers.get("origin")))
      return json(env, request, 403, { ok: false, error: "origin não permitida" });
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: corsHeaders(env, request) });
    // Endpoint público SEM segredo: saúde, protocolo e digest dos
    // dados canônicos. Nenhuma campanha, nenhum token, nenhuma lista.
    if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/"))
      return json(env, request, 200, { ok: true, service: "aldenor-coop",
        protocolVersion: room.PROTOCOL_VERSION,
        environment: env?.ENVIRONMENT || "local",
        worldDataDigest: WORLD_DATA_DIGEST,
        capabilities: ["expansao-ordem-v1"],
        colo: request.cf?.colo || null });

    // Diagnóstico (Missão 07.1): echo WS sem campanha/credencial,
    // para o laboratório medir RTT até a borda/Worker e o colo.
    if (request.method === "GET" && url.pathname === "/diag") {
      if (request.headers.get("upgrade") !== "websocket")
        return json(env, request, 200, { ok: true, colo: request.cf?.colo || null,
          country: request.cf?.country || null, serverNow: Date.now() });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      let diagHits = []; // r153: teto de frame + rate iguais aos da campanha
      server.addEventListener("message", (ev) => {
        if (typeof ev.data !== "string" ||
            new TextEncoder().encode(ev.data).length > MAX_BODY_BYTES)
          return server.close(1009, "Pedido grande demais para o servidor.");
        const agora = Date.now();
        diagHits = diagHits.filter((t) => agora - t < 60000); diagHits.push(agora);
        if (diagHits.length > 600) return server.close(1008, "muitos pings — aguarde");
        try {
          const d = JSON.parse(ev.data);
          if (d && d.type === "ping")
            server.send(JSON.stringify({ type: "pong", id: d.id ?? null,
              colo: request.cf?.colo || null, serverNow: Date.now() }));
        } catch { /* frame inválido: ignora */ }
      });
      return new Response(null, { status: 101, webSocket: client });
    }
    const declared = Number(request.headers.get("content-length") || 0);
    if (declared > MAX_BODY_BYTES)
      return json(env, request, 413, { ok: false, error: "Pedido grande demais para o servidor. Recarregue o jogo e tente de novo." });
    const parts = url.pathname.split("/").filter(Boolean);
    let campaignId = null;
    /* r153 (leva54-4): teto de criação na borda, fora do DO
       recém-nascido (ipHits dele nasce vazio). Contador por isolate
       do Worker: declarado — teto global exigiria serviço novo (⚖). */
    if (request.method === "POST" && url.pathname === "/campaigns" &&
        edgeCreateLimited(request))
      return json(env, request, 429, { ok: false, error: "Muitas campanhas criadas seguidas. Aguarde um minuto e tente de novo — nada foi perdido." });
    if (request.method === "POST" && url.pathname === "/campaigns") {
      campaignId = crypto.randomUUID();
      url.pathname = "/campaigns/" + campaignId + "/create";
    } else if (request.method === "POST" && url.pathname === "/join") {
      // Lê uma cópia só para extrair a campanha do código único; o
      // corpo original segue intacto para o DO validar tudo de novo.
      const peek = await request.clone().json().catch(() => null);
      const parsed = room.parseInviteCode(peek?.invite);
      if (!parsed)
        return json(env, request, 400, { ok: false, error: "Código de convite inválido — confira as letras e tente de novo." });
      campaignId = parsed.campaignId;
      url.pathname = "/campaigns/" + campaignId + "/join";
    } else if (parts[0] === "campaigns" && parts[1]) {
      campaignId = parts[1];
    } else {
      return json(env, request, 404, { ok: false, error: "rota" });
    }
    /* r153: id fora de formato morre antes de qualquer persist */
    if (!room.isValidCampaignId(campaignId))
      return json(env, request, 400, { ok: false, error: "Código de campanha inválido — confira o convite e tente de novo." });
    const stub = env.CAMPAIGN.get(env.CAMPAIGN.idFromName(campaignId));
    return stub.fetch(new Request(url, request));
  },
};
