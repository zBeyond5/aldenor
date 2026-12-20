import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as room from "../../src/coop/servidor/room.js";
import { fixtureCampaign } from "../support/coop.js";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";

// r148 A4: convite normalizado, bytes sob Lua+inventário cheio,
// persistência após restart do hospedeiro, relógio no snapshot.
test("r148: convite colado com quebras/minúsculas normaliza", () => {
  const src = readFileSync("src/game/coop/25-multiplayer-flag.js", "utf8");
  const ini = src.indexOf("function parseInviteCode");
  const fim = src.indexOf("function inviteLink");
  const parseInviteCode = new Function(
    src.slice(ini, fim) + "; return parseInviteCode;")();
  const segredo = "AbC_dEf-0123456789AbC_dEf-0123456789";
  const colado = "ald1.camp-1.\n" + segredo.slice(0, 10) + " " +
    segredo.slice(10);
  const r = parseInviteCode(colado);
  assert.equal(r.campaignId, "camp-1");
  assert.equal(r.secret, segredo); // segredo intacto, case-sensitive
  assert.equal(r.code, "ALD1.camp-1." + segredo);
  assert.equal(parseInviteCode("lixo"), null);
});

test("r148: snapshot/delta sob Lua e inventário cheio cabem no orçamento", () => {
  const s = fixtureCampaign(7);
  s.world.clockSteps = 490;
  s.world.luaSangrenta = { proximaNoite: 1, ativa: true, avisada: true };
  for (const id of ["a", "b"]) {
    s.players[id].inventory = Array.from({ length: 30 }, (_, i) =>
      ({ id: i + 1, slot: "espada", rarity: 3, level: 5, atk: 9, def: 2 }));
    s.players[id].bag = Array.from({ length: 20 }, () =>
      ({ kind: "pocao", n: 3 }));
  }
  const snap = room.snapshot(s, { forPlayer: "a" });
  assert.ok(JSON.stringify(snap).length < 12000,
    "snapshot " + JSON.stringify(snap).length);
  assert.equal(snap.world.clockSteps, 490); // relógio p/ reconexão
  const d = room.moveDelta(s, "b", "a");
  assert.ok(JSON.stringify(d).length < 1500,
    "delta " + JSON.stringify(d).length);
});

test("r148: campanha sobrevive a restart do hospedeiro (persistência)", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-r148-"));
  let srv = await startServer({ port: 0, dataDir, seed: 7 });
  const a = new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  const created = await a.create("Kael");
  await a.ready();
  srv.close();
  srv = await startServer({ port: 0, dataDir, seed: 7 });
  const r = await fetch(
    `http://127.0.0.1:${srv.port}/campaigns/${created.campaignId}/snapshot`,
    { headers: { "x-token": created.token } });
  const body = await r.json();
  assert.ok(body.snapshot && body.snapshot.players[created.playerId],
    "identidade após restart");
  srv.close();
});
