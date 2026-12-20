import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import { newCoopCampaign } from "../support/coop.js";

// r147 A4: conexão/presença legíveis + L47-2 builds + L50-6 órfão.
test("r147/L47-2: buildId de cada aparelho viaja no snapshot", () => {
  const s = newCoopCampaign(7);
  room.setConnected(s, "a", true, Date.now(), "build-aaa");
  room.setConnected(s, "b", true, Date.now(), "build-bbb");
  const snap = room.snapshot(s, { forPlayer: "a" });
  assert.equal(snap.players.a.buildId, "build-aaa");
  assert.equal(snap.players.b.buildId, "build-bbb");
  room.setConnected(s, "a", true, Date.now(), "x".repeat(80));
  assert.equal(s.players.a.buildId.length, 32); // teto
});

test("r147: reconexão conta tentativa, chip mostra presença, lobby avisa", () => {
  const src = readFileSync("src/game/coop/25-multiplayer-flag.js", "utf8");
  assert.match(src, /tentativa " \+ coop\.reconnectTry/);
  assert.match(src, /presenceLabel\(p\)/);
  assert.match(src, /versões diferentes do jogo/);
  assert.match(src, /campanha fica/);
  assert.match(src, /buildId: BUILD\.buildId/);
});
