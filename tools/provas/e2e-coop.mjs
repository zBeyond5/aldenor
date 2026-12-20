import { chromium } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dataDir = mkdtempSync(join(tmpdir(), "aldenor-m03-"));
const srv = await startServer({ port: 0, dataDir, seed: 12 });
const base = `http://127.0.0.1:${srv.port}`;
const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
const created = await a.create("Kael");
const joined = await b.join(created.campaignId, created.invite, "Aliada");
await a.ready(); await b.ready(); await a.refresh();
// Missão 05: pronto não inicia — anfitrião dá session.start.
const started = await a.start();
if (!started.ok) throw new Error("session.start: " + started.error);
const DIRS = { U: { dx: 0, dy: -1 }, R: { dx: 1, dy: 0 } };
async function walk(c, dirs) {
  for (const d of dirs) { await sleep(135); const r = await c.command("explore.move", DIRS[d]);
    if (!r.ok) throw new Error("passo " + d + ": " + r.error); }
}
await walk(a, "RRRRUU"); await walk(a, "RRRRRURRRRRUUUUURRRR");
await a.command("travel.request", { to: "cripta" });
await b.refresh(); await b.command("travel.confirm", {});
await a.refresh(); await walk(a, "UUUUUU");
if (a.snapshot.phase !== "encounter") throw new Error("sem encontro: " + a.snapshot.phase);
console.log("encontro", a.snapshot.world.encounter.id, a.snapshot.world.encounter.enemy);

const browser = await chromium.launch();
async function clientPage(recovery, playerId) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(([server, session]) => {
    localStorage.setItem("aldenor.coop.server", server);
    localStorage.setItem("aldenor.coop.session", session);
  }, [base, JSON.stringify({ campaignId: created.campaignId, recovery, playerId })]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(new URL("../../dist/index.html?coop=1", import.meta.url).href);
  await page.waitForTimeout(2500);
  return { ctx, page };
}
const A = await clientPage(created.recovery, created.playerId);
const B = await clientPage(joined.recovery, joined.playerId);
await A.page.screenshot({ path: new URL("../../missao03-cliente-a-plan.png", import.meta.url).pathname });
await B.page.screenshot({ path: new URL("../../missao03-cliente-b-plan.png", import.meta.url).pathname });
const textA = await A.page.locator("#coop-box").innerText();
console.log("UI A:\n" + textA);
// A protege, B ataca pela UI real
await A.page.getByRole("button", { name: "Proteger aliado" }).click();
await A.page.waitForTimeout(600);
await B.page.getByRole("button", { name: "Atacar", exact: true }).click();
await B.page.waitForTimeout(1200);
await A.page.screenshot({ path: new URL("../../missao03-cliente-a-rodada2.png", import.meta.url).pathname });
await B.page.screenshot({ path: new URL("../../missao03-cliente-b-rodada2.png", import.meta.url).pathname });
console.log("UI A rodada2:\n" + await A.page.locator("#coop-box").innerText());
await browser.close();
await srv.close();
console.log("E2E OK");
