import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import { newCoopCampaign } from "../support/coop.js";

// r146 (leva54 grave): fronteira de confiança coop — leave projeta
// por destinatário, spam autenticado tem teto, no-op não custa,
// socket revogado não ouve nem executa.
test("r146/L54-3: spam de presence.set para no no-op e no teto", () => {
  const s = newCoopCampaign(7);
  const rev0 = s.revision, recibos0 = Object.keys(s.receipts).length;
  let noop = 0, aceitos = 0, recusados = 0;
  for (let i = 0; i < 200; i++) {
    const r = room.applyCommand(s, { id: "spam" + i, actorId: "a",
      type: "presence.set", payload: { presence: "explore" },
      revision: 9999 }, 100000); // mesmo instante, revisão errada
    if (r.noop) noop++; else if (r.ok) aceitos++; else recusados++;
  }
  assert.equal(noop, 200); // já estava em explore: tudo no-op
  assert.equal(s.revision, rev0);
  assert.equal(Object.keys(s.receipts).length, recibos0);
  // Alternando de verdade: rajada cabe, sustentado para no teto.
  let okAlt = 0, errAlt = 0;
  for (let i = 0; i < 200; i++) {
    const r = room.applyCommand(s, { id: "alt" + i, actorId: "a",
      type: "presence.set", payload: { presence: i % 2 ? "explore" : "menu" },
      revision: s.revision }, 100000);
    if (r.ok && !r.noop) okAlt++; else if (!r.ok) errAlt++;
  }
  assert.ok(okAlt <= room.CMD_BURST, "aceitos " + okAlt);
  // Recusado não muda a presença: o seguinte de mesmo valor vira
  // no-op gratuito — revisão/recibos continuam limitados mesmo assim.
  assert.ok(errAlt >= 80, "recusados " + errAlt);
  assert.ok(s.revision <= rev0 + room.CMD_BURST);
  // Depois de 1 s, o balde recarrega e o jogador real volta a agir.
  const r = room.applyCommand(s, { id: "depois", actorId: "a",
    type: "presence.set", payload: { presence: "explore" },
    revision: s.revision }, 101000);
  assert.equal(r.ok, true);
});

test("r146/L54-2: nenhum broadcast com snapshot pronto; projeção limpa", () => {
  const worker = readFileSync("src/coop/servidor/worker.js", "utf8");
  assert.doesNotMatch(worker, /broadcast\(\{[^}]*snapshot: room\.snapshot/);
  const s = newCoopCampaign(7);
  s.players.a.inventory = [{ id: 1, slot: "espada", rarity: 4 }];
  s.players.a.gold = 999;
  const snapB = room.snapshot(s, { forPlayer: "b" });
  for (const campo of ["inventory", "bag", "gold", "fragments", "talents",
    "pity", "obtained", "pendingLoot", "moveBucket", "cmdBucket"])
    assert.equal(snapB.players.a[campo], undefined, campo);
});

test("r146/L54-5: broadcast e frame conferem a geração do socket", () => {
  const worker = readFileSync("src/coop/servidor/worker.js", "utf8");
  assert.match(worker, /dono\.connectionGeneration !== att\.generation/);
  assert.match(worker, /donoAtual\.connectionGeneration !== att\.generation/);
  assert.match(worker, /identidade recuperada em outro aparelho/);
});
