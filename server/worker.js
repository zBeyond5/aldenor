// Adaptador Cloudflare (estruturado, NÃO testado: wrangler/miniflare
// indisponíveis offline nesta missão; nenhum deploy autorizado).
// LIMITAÇÃO Missão 04: o Worker ainda não empacota/injeta os dados
// extraídos do solo (setWorldData/setSoloData); sem injeção, room.js
// rejeita comandos de campanha em vez de inventar mapa/catálogo.
// O servidor Node local é o hospedeiro validado desta missão.
// Reusa a mesma lógica pura de room.js; o DO persiste estado+recibos
// numa linha SQLite por campanha (transação do storage do DO).
import * as room from "./room.js";

async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class CampaignRoom {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS session (id TEXT PRIMARY KEY, state TEXT)");
  }
  load(id) {
    const row = [...this.ctx.storage.sql.exec("SELECT state FROM session WHERE id=?", id)][0];
    return row ? JSON.parse(row.state) : null;
  }
  persist(state) {
    this.ctx.storage.sql.exec(
      "INSERT INTO session(id,state) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state",
      state.id, JSON.stringify(state));
  }
  async fetch(request) {
    // Mesmo contrato HTTP do servidor Node; WebSocket hibernation é a
    // evolução prevista (ctx.acceptWebSocket) após preflight aprovado.
    const url = new URL(request.url);
    const data = request.method === "POST" ? await request.json().catch(() => ({})) : {};
    const id = url.pathname.split("/")[2];
    let state = id ? this.load(id) : null;
    if (!state) return Response.json({ ok: false, error: "campanha inexistente" }, { status: 404 });
    const player = room.authenticate(state, await sha256(request.headers.get("x-token") || ""));
    if (!player) return Response.json({ ok: false, error: "identidade inválida" }, { status: 401 });
    if (url.pathname.endsWith("/command")) {
      if (data.actorId !== player.id) return Response.json({ ok: false, error: "ator forjado" }, { status: 403 });
      // Transação: clone -> persistir -> confirmar (Missão 03 Fase 0)
      const clone = structuredClone(state);
      const r = room.applyCommand(clone, data);
      if (r.ok && !r.duplicate) { this.persist(clone); state = clone; }
      return Response.json({ ...r, snapshot: room.snapshot(state) }, { status: r.ok ? 200 : 409 });
    }
    return Response.json({ ok: true, playerId: player.id, snapshot: room.snapshot(state) });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const id = url.pathname.split("/")[2] || "new";
    const stub = env.CAMPAIGN.get(env.CAMPAIGN.idFromName(id));
    return stub.fetch(request);
  },
};
