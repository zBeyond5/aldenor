// r254: latência coop local repetível (servidor Node, sem rede externa).
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";
const srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), "lat-")), seed: 7 });
const base = `http://127.0.0.1:${srv.port}`;
const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
const c = await a.create("Kael"); await b.join(c.campaignId, c.invite, "Aliada");
await a.ready(); await b.ready(); await a.start();
const times = [];
for (let i = 0; i < 30; i++) { const t = performance.now(); await a.refresh(); times.push(performance.now() - t); }
times.sort((x, y) => x - y);
console.log(`coop local refresh ms p50 ${times[15].toFixed(1)} p95 ${times[28].toFixed(1)} max ${times[29].toFixed(1)}`);
process.exit(0);
