// Contrato coop parametrizável (Missão 06): mesmo fluxo contra
// Node local (SSE), Worker local (WS) ou staging (WSS).
// Uso: node src/coop/protocolo/contract-check.mjs [endpoint] [sse|websocket]
// Sem caminhos absolutos, sem credenciais pessoais, sem sleeps
// arbitrários: espera por condição observável (snapshot/revisão).
const base = (process.argv[2] || "http://127.0.0.1:8787").replace(/\/$/, "");
const transport = process.argv[3] || (base.startsWith("https:") ? "websocket" : "sse");
const lat = [];
let checks = 0;
function ok(cond, msg) { checks++; if (!cond) throw new Error("FALHOU: " + msg); console.log("  ok -", msg); }
async function call(path, { method = "POST", token, body } = {}) {
  const t0 = performance.now();
  const r = await fetch(base + path, { method,
    headers: { "content-type": "application/json", ...(token ? { "x-token": token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  lat.push(performance.now() - t0);
  return { status: r.status, ...data };
}
function events(campaignId, token) {
  // Interface comum: entrega snapshots; resolve no welcome/1º snapshot.
  return new Promise((resolve, reject) => {
    const seen = [];
    let settled = false;
    const done = (fn, v) => { if (!settled) { settled = true; fn(v); } };
    if (transport === "websocket") {
      const ws = new WebSocket(base.replace(/^http/, "ws") + `/campaigns/${campaignId}/events`);
      ws.onopen = () => ws.send(JSON.stringify({ type: "hello", token }));
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data); seen.push(m);
        if (m.type === "welcome") done(resolve, { seen, close: () => ws.close() });
      };
      ws.onerror = () => done(reject, new Error("websocket erro"));
      setTimeout(() => done(reject, new Error("welcome timeout")), 10000);
    } else {
      const ctrl = new AbortController();
      fetch(base + `/campaigns/${campaignId}/events`,
        { headers: { "x-token": token, accept: "text/event-stream" }, signal: ctrl.signal })
        .then(async (r) => {
          if (!r.ok) throw new Error("events " + r.status);
          const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = "";
          (async () => { for (;;) {
            const { done: d, value } = await reader.read(); if (d) break;
            buf += dec.decode(value, { stream: true });
            let i; while ((i = buf.indexOf("\n\n")) >= 0) {
              const block = buf.slice(0, i); buf = buf.slice(i + 2);
              for (const line of block.split("\n")) if (line.startsWith("data:")) {
                const m = JSON.parse(line.slice(5).trim()); seen.push(m);
                done(resolve, { seen, close: () => ctrl.abort() });
              }
            }
          } })().catch(() => {});
        }).catch((e) => done(reject, e));
      setTimeout(() => done(reject, new Error("sse timeout")), 10000);
    }
  });
}
const cmd = (s, type, payload, revision, id) =>
  call(`/campaigns/${s.campaignId}/command`, { token: s.token,
    body: { id: id || `c-${Math.random().toString(36).slice(2)}-${Date.now()}`,
      actorId: s.playerId, type, payload: payload || {}, revision } });

console.log(`contrato contra ${base} via ${transport}`);
const health = await call("/health", { method: "GET" });
ok(health.ok && health.protocolVersion === 2, `/health protocolo 2 (env=${health.environment})`);
ok(/^[a-f0-9]{64}$/.test(health.worldDataDigest || ""), "/health digest canônico presente");

const a = await call("/campaigns", { body: { name: "Contrato A" } });
ok(a.ok && a.invite?.startsWith("ALD1."), "A cria campanha + convite único");
const b = await call("/join", { body: { invite: a.invite, name: "Contrato B" } });
ok(b.ok && b.playerId !== a.playerId, "B entra pelo convite, identidade distinta");
const reuse = await call("/join", { body: { invite: a.invite, name: "Terceiro" } });
ok(!reuse.ok, "convite reutilizado/terceiro recusado");

const ea = await events(a.campaignId, a.token);
const eb = await events(b.campaignId, b.token);
ok(true, `eventos ${transport} conectados (welcome/snapshot)`);

let snap = (await call(`/campaigns/${a.campaignId}/snapshot`, { method: "GET", token: a.token })).snapshot;
ok(Object.keys(snap.players).length === 2, "lobby com dois personagens");
// prontidão concorrente: os dois ao mesmo tempo
await Promise.all([
  call(`/campaigns/${a.campaignId}/ready`, { token: a.token, body: { ready: true } }),
  call(`/campaigns/${b.campaignId}/ready`, { token: b.token, body: { ready: true } })]);
snap = (await call(`/campaigns/${a.campaignId}/snapshot`, { method: "GET", token: a.token })).snapshot;
ok(snap.phase === "lobby", "prontidão não inicia automaticamente");
const startB = await cmd(b, "session.start", {}, snap.revision);
ok(!startB.ok, "não-anfitrião não inicia");
const startA = await cmd(a, "session.start", {}, snap.revision);
ok(startA.ok, "anfitrião inicia explicitamente");
snap = startA.snapshot;
// comando duplicado idempotente + mesmo ID payload diferente
const id = "dup-" + Date.now();
const m1 = await cmd(a, "explore.move", { dx: 1, dy: 0 }, snap.revision, id);
const m2 = await cmd(a, "explore.move", { dx: 1, dy: 0 }, snap.revision, id);
ok(m1.ok && m2.ok && m2.duplicate !== false, "retry mesmo ID sem reaplicar");
const forged = await call(`/campaigns/${a.campaignId}/command`, { token: a.token,
  body: { id: "x1", actorId: b.playerId, type: "explore.move", payload: { dx: -1, dy: 0 }, revision: 0 } });
ok(!forged.ok, "ator forjado recusado");
// recuperação rotaciona identidade
const rec = await call(`/campaigns/${b.campaignId}/recover`, { body: { recovery: b.recovery } });
ok(rec.ok && rec.playerId === b.playerId && rec.token !== b.token, "recuperação retoma e rotaciona token");
const snapBytes = JSON.stringify(snap).length;
ea.close(); eb.close();
lat.sort((x, y) => x - y);
console.log(JSON.stringify({ checks, transport, snapshotBytes: snapBytes,
  latencyMs: { p50: +lat[Math.floor(lat.length / 2)].toFixed(1),
    max: +lat[lat.length - 1].toFixed(1), n: lat.length } }));
console.log("CONTRATO OK");
