import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";
import * as room from "../../src/coop/servidor/room.js";

// Dados reais extraídos do solo (mesmo caminho do servidor).
import { world } from "../support/coop.js";

test("mapas reais: parse sem cópia, grades 30x20 e colisão do solo", () => {
  assert.equal(world.cols, 30); assert.equal(world.rows, 20);
  for (const id of ["vila", "cripta", world.costaId, world.minasId, world.coracaoId])
    assert.equal(world.regions[id].map.length, 20, id);
  assert.deepEqual(world.CRYPT_DOOR, { x: 24, y: 9 });
  assert.deepEqual(world.cryptExit, { x: 15, y: 18 });
  assert.equal(world.NPCS.find((n) => n.id === "lia").x, 9);
  const B = room.isBlockedIn;
  // Pedraverde: árvore, água, casa 3x2, NPC, baú, mausoléu, cogumelo, spawn livre
  assert.equal(B("vila", 0, 0), true); assert.equal(B("vila", 20, 10), true);
  assert.equal(B("vila", 8, 14), true); assert.equal(B("vila", 9, 14), true);
  assert.equal(B("vila", 20, 14), true); assert.equal(B("vila", 24, 9), true);
  assert.equal(B("vila", 7, 6), true); assert.equal(B("vila", 7, 6, { mushTaken: [true] }), false);
  assert.equal(B("vila", 5, 17), false); assert.equal(B("vila", 6, 17), false);
  assert.equal(B("vila", 23, 9), false); assert.equal(B("vila", -1, 5), true);
  // Cripta: parede C, Rei Esqueleto (até kingDead), baú da cripta
  assert.equal(B("cripta", 0, 0), true); assert.equal(B("cripta", 15, 3), true);
  assert.equal(B("cripta", 15, 3, { kingDead: true }), false);
  assert.equal(B("cripta", 15, 2), true); assert.equal(B("cripta", 15, 17), false);
  // Costa: NPC e ponto fixo bloqueiam; Minas/Coração: F/o/D, NPC, ponto
  assert.equal(B(world.costaId, 24, 14), true); assert.equal(B(world.costaId, 3, 9), true);
  assert.equal(B(world.minasId, 18, 9), true); assert.equal(B(world.minasId, 5, 2), true);
  assert.equal(B(world.minasId, 8, 6), true); assert.equal(B(world.minasId, 3, 15), true);
  assert.equal(B(world.coracaoId, 6, 15), true); assert.equal(B(world.coracaoId, 2, 1), true);
  assert.equal(world.MAP5[12].length, 30); // linha de 28 chars normalizada com "T"
  assert.equal(B(world.coracaoId, 29, 12), true);
  assert.throws(() => room.parseWorldData("var MAP = [];"), /COLS\/ROWS|não é uma grade/);
});

test("room: spawns, presença, rate limit, inválidos sem mutação/RNG, NPC, ping, travessia, encontro", () => {
  // Seed 12: 1º roll de encontros = 0,0742 (<0,15 cripta), 2º = 0,3101 (bat).
  const s = room.newCampaign("t", 12);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  assert.deepEqual(s.players.a.pos, { x: 5, y: 17 });
  assert.deepEqual(s.players.b.pos, { x: 6, y: 17 });
  assert.equal(s.players.a.dir, "down"); assert.equal(s.players.a.presence, "explore");
  assert.notEqual(s.players.a.appearance.tunic, s.players.b.appearance.tunic);
  assert.deepEqual(
    { region: s.world.region, chapter: s.world.chapter, travel: s.world.travel, encounter: s.world.encounter },
    { region: "vila", chapter: 1, travel: null, encounter: null });
  room.setReady(s, "a"); room.setReady(s, "b");
  assert.equal(s.phase, "lobby"); // Missão 05: pronto não inicia
  room.startSession(s, "a");
  assert.equal(s.phase, "active");

  let seq = 0, now = 1000;
  const cmd = (actorId, type, payload, at) => room.applyCommand(s,
    { id: "c" + (++seq), actorId, type, payload, revision: s.revision }, at ?? (now += 200));
  const frozen = () => JSON.stringify(s);

  // Movimento + rate limit via relógio injetado + duplicado na janela
  const mv = { id: "mv1", actorId: "a", type: "explore.move", payload: { dx: 1, dy: 0 }, revision: s.revision };
  assert.equal(room.applyCommand(s, mv, 5000).ok, true); // a: (6,17), tile do companheiro (sem colisão)
  s.players.a.moveBucket = { tokens: 0, at: 5050 }; // orçamento esgotado (M07.1)
  let before = frozen();
  const fast = room.applyCommand(s, { id: "mv2", actorId: "a", type: "explore.move", payload: { dx: 1, dy: 0 }, revision: s.revision }, 5050);
  assert.equal(fast.ok, false); assert.match(fast.error, /orçamento/);
  assert.equal(frozen(), before); // rejeição sem mutação (RNG incluso)
  assert.equal(room.applyCommand(s, mv, 5050).duplicate, true);
  assert.equal(room.applyCommand(s, { ...mv, payload: { dx: -1, dy: 0 } }, 5200).ok, false);
  assert.equal(cmd("b", "explore.move", { dx: -1, dy: 0 }, 5050).ok, true); // b não herda o rate limit de a
  assert.deepEqual(s.players.b.pos, { x: 5, y: 17 });

  // Inválidos: schema, ping fora do mapa, NPC longe/inexistente, travessia sem pedido/longe
  for (const [type, payload] of [
    ["explore.move", { dx: 1, dy: 1 }], ["explore.move", { dx: 1, dy: 0, z: 9 }],
    ["explore.ping", { x: 30, y: 0 }], ["explore.ping", { x: 1.5, y: 0 }],
    ["npc.interact", { npcId: "ninguem" }], ["npc.interact", { npcId: "lia" }],
    ["travel.confirm", {}], ["travel.request", { to: "cripta" }],
    ["travel.request", { to: "costa" }], ["presence.set", { presence: "dormindo" }],
    ["battle.attack", {}],
  ]) {
    before = frozen();
    assert.equal(cmd("a", type, payload).ok, false, type + " " + JSON.stringify(payload));
    assert.equal(frozen(), before, "mutou em rejeição: " + type);
  }

  // NPC: proximidade ≤1, diálogo coletivo, uma vez por revisão
  s.players.a.pos = { x: 9, y: 15 }; // isolamento de unidade: ao lado da Lia (9,14)
  before = frozen();
  assert.equal(cmd("a", "explore.move", { dx: 0, dy: -1 }).ok, false); // Lia bloqueia
  assert.equal(frozen(), before);
  const talk = cmd("a", "npc.interact", { npcId: "lia" });
  assert.equal(talk.ok, true);
  assert.equal(s.world.dialogue.npcId, "lia"); assert.equal(s.world.dialogue.startedBy, "a");
  const stale = room.applyCommand(s, { id: "stale", actorId: "b", type: "npc.interact", payload: { npcId: "lia" }, revision: s.revision - 1 }, now += 200);
  assert.equal(stale.ok, false); // mesma revisão: só um comando vence

  // Ping válido + presença menu bloqueia agir, explore libera
  assert.equal(cmd("b", "explore.ping", { x: 24, y: 9 }).ok, true);
  assert.deepEqual({ x: s.world.ping.x, y: s.world.ping.y, by: s.world.ping.by }, { x: 24, y: 9, by: "b" });
  assert.equal(cmd("b", "presence.set", { presence: "menu" }).ok, true);
  assert.equal(cmd("b", "explore.move", { dx: 1, dy: 0 }).ok, false);
  assert.equal(cmd("b", "presence.set", { presence: "explore" }).ok, true);

  // Travessia: pedido junto ao mausoléu, auto-confirmação rejeitada,
  // proximidade do solicitante revalidada na confirmação, pouso atômico
  s.players.a.pos = { x: 23, y: 9 };
  assert.equal(cmd("a", "travel.request", { to: "cripta" }).ok, true);
  assert.deepEqual(s.world.travel.confirmations, ["a"]);
  assert.equal(cmd("a", "travel.confirm", {}).ok, false);
  assert.equal(cmd("b", "travel.request", { to: "cripta" }).ok, false); // já pendente
  s.players.a.pos = { x: 20, y: 9 };
  assert.equal(cmd("b", "travel.confirm", {}).ok, false); // solicitante saiu do portal
  assert.equal(s.world.region, "vila"); assert.ok(s.world.travel);
  s.players.a.pos = { x: 23, y: 9 };
  const crossed = cmd("b", "travel.confirm", {});
  assert.equal(crossed.ok, true);
  assert.equal(s.world.region, "cripta"); assert.equal(s.world.travel, null);
  assert.deepEqual(s.players.a.pos, { x: 15, y: 17 }); assert.deepEqual(s.players.b.pos, { x: 16, y: 17 });
  assert.equal(s.players.a.dir, "up"); assert.equal(s.world.grace, 5);
  assert.equal(s.world.dialogue, null); assert.equal(s.world.ping, null);

  // Encontro do servidor: 5 passos de graça no piso c, 6º dispara (seed 12)
  for (let i = 0; i < 5; i++) assert.equal(cmd("a", "explore.move", { dx: 0, dy: -1 }).ok, true);
  assert.equal(s.world.encounter, null); assert.equal(s.world.grace, 0);
  const hit = cmd("a", "explore.move", { dx: 0, dy: -1 });
  assert.equal(hit.ok, true);
  assert.equal(s.phase, "encounter");
  assert.equal(s.world.encounter.enemy, "bat");
  assert.equal(s.world.encounter.id, "enc-" + s.revision);
  assert.deepEqual(s.world.encounter.participants, ["a", "b"]);
  assert.equal(s.world.encounter.phase, "PLAN");
  assert.equal(s.world.encounter.resolver2P, true); // fronteira Missão 03
  assert.equal(cmd("a", "explore.move", { dx: 0, dy: -1 }).ok, false); // um encontro ativo
  assert.equal(cmd("b", "explore.ping", { x: 15, y: 3 }).ok, true); // ping segue permitido
  // Pausa/reconexão preserva o mesmo encontro
  room.setConnected(s, "b", false); assert.equal(s.phase, "paused");
  room.setConnected(s, "b", true); assert.equal(s.phase, "encounter");
  assert.equal(s.world.encounter.id, "enc-" + (s.revision - 1));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DIRS = { U: { dx: 0, dy: -1 }, D: { dx: 0, dy: 1 }, L: { dx: -1, dy: 0 }, R: { dx: 1, dy: 0 } };
async function walk(client, dirs) {
  let last;
  for (const d of dirs) {
    await sleep(195); // orcamento do servidor: 181ms/passo (r142), burst 5
    last = await client.command("explore.move", DIRS[d]);
    assert.equal(last.ok, true, "passo " + d + ": " + JSON.stringify(last.error));
  }
  return last;
}
const posOf = (snap, id) => snap.players[id].pos;

test("coop HTTP: dois clientes caminham, NPC, ping, travessia, encontro, pausa, reinício", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-coop-"));
  let srv = await startServer({ port: 0, dataDir, seed: 12 });
  const base = `http://127.0.0.1:${srv.port}`;
  const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
  const created = await a.create("Kael");
  assert.equal(created.ok, true);
  const joined = await b.join(created.campaignId, created.invite, "Aliada");
  assert.equal(joined.ok, true);
  assert.notEqual(a.playerId, b.playerId);
  const c = new RemoteGameAdapter(base);
  assert.equal((await c.join(created.campaignId, created.invite, "Terceiro")).ok, false);
  b.token = "forjado";
  assert.equal((await b.refresh()).status, 401);
  b.token = joined.token;
  await a.ready(); const rb = await b.ready();
  assert.equal(rb.snapshot.phase, "lobby");
  const st = await a.start();
  assert.equal(st.snapshot.phase, "active");
  await a.refresh();
  // Spawns reais de Pedraverde, presença e aparência placeholder por jogador
  assert.deepEqual(posOf(a.snapshot, a.playerId), { x: 5, y: 17 });
  assert.deepEqual(posOf(a.snapshot, b.playerId), { x: 6, y: 17 });
  assert.equal(a.snapshot.world.region, "vila");
  assert.equal(a.snapshot.players[a.playerId].presence, "explore");
  assert.ok(a.snapshot.players[a.playerId].appearance.tunic);

  // A caminha até a Lia; B não se move (posições/câmeras independentes)
  await walk(a, "RRRRUU"); // (9,15), ao lado da Lia (9,14)
  assert.deepEqual(posOf(a.snapshot, a.playerId), { x: 9, y: 15 });
  await b.refresh();
  assert.deepEqual(posOf(b.snapshot, b.playerId), { x: 6, y: 17 });
  assert.deepEqual(posOf(b.snapshot, a.playerId), { x: 9, y: 15 });
  // Colisão real: Lia bloqueia; revisão não muda em rejeição
  const revBefore = a.snapshot.revision;
  assert.equal((await a.command("explore.move", DIRS.U)).ok, false);
  assert.equal(a.snapshot.revision, revBefore);
  // NPC coletivo: A fala com a Lia, B vê o mesmo diálogo
  assert.equal((await a.command("npc.interact", { npcId: "lia" })).ok, true);
  await b.refresh();
  assert.equal(b.snapshot.world.dialogue.npcId, "lia");
  assert.equal(b.snapshot.world.dialogue.startedBy, a.playerId);
  assert.equal((await b.command("npc.interact", { npcId: "borin" })).ok, false); // longe

  // B caminha até a Mira (14,17), colide, fala; ping e presença
  await walk(b, "RRRRRRR"); // (13,17)
  assert.deepEqual(posOf(b.snapshot, b.playerId), { x: 13, y: 17 });
  assert.equal((await b.command("explore.move", DIRS.R)).ok, false); // Mira bloqueia
  assert.equal((await b.command("npc.interact", { npcId: "mira" })).ok, true);
  await a.refresh();
  assert.equal(a.snapshot.world.dialogue.npcId, "mira");
  assert.equal((await b.command("explore.ping", { x: 24, y: 9 })).ok, true);
  await a.refresh();
  assert.deepEqual({ x: a.snapshot.world.ping.x, y: a.snapshot.world.ping.y, by: a.snapshot.world.ping.by },
    { x: 24, y: 9, by: b.playerId });
  assert.equal((await b.command("explore.ping", { x: 30, y: 0 })).ok, false);
  assert.equal((await b.command("presence.set", { presence: "menu" })).ok, true);
  await b.refresh();
  assert.equal((await b.command("explore.move", DIRS.L)).ok, false); // no menu não anda
  assert.equal((await b.command("presence.set", { presence: "explore" })).ok, true);

  // Inválidos/adversariais sem mutação
  await a.refresh();
  const rev2 = a.snapshot.revision;
  for (const [type, payload] of [
    ["explore.move", { dx: 1, dy: 1 }], ["npc.interact", { npcId: "ninguem" }],
    ["travel.confirm", {}], ["travel.request", { to: "cripta" }], // longe do mausoléu
  ]) assert.equal((await a.command(type, payload)).ok, false, type);
  assert.equal(a.snapshot.revision, rev2);
  // Concorrência: dois comandos na mesma revisão, só um vence
  await a.refresh(); await b.refresh();
  const rev = a.snapshot.revision;
  const [r1, r2] = await Promise.all([
    a.call(`/campaigns/${a.campaignId}/command`, { token: a.token, body: { id: "conc-a", actorId: a.playerId, type: "campaign.aperto", payload: { enabled: true }, revision: rev } }),
    b.call(`/campaigns/${b.campaignId}/command`, { token: b.token, body: { id: "conc-b", actorId: b.playerId, type: "campaign.aperto", payload: { enabled: true }, revision: rev } }),
  ]);
  assert.equal([r1, r2].filter((r) => r.ok).length, 1);

  // A vai ao mausoléu (23,9) sem pisar em grama; travessia com dupla confirmação
  await a.refresh();
  await walk(a, "RRRRRURRRRRUUUUURRRR");
  assert.deepEqual(posOf(a.snapshot, a.playerId), { x: 23, y: 9 });
  assert.equal((await a.command("travel.request", { to: "cripta" })).ok, true);
  assert.equal((await a.command("travel.confirm", {})).ok, false); // já confirmou ao pedir
  await b.refresh();
  assert.equal(b.snapshot.world.travel.to, "cripta");
  assert.equal(b.snapshot.world.region, "vila"); // nada muda antes da confirmação
  assert.equal((await b.command("travel.confirm", {})).ok, true);
  assert.equal(b.snapshot.world.region, "cripta");
  assert.deepEqual(posOf(b.snapshot, a.playerId), { x: 15, y: 17 });
  assert.deepEqual(posOf(b.snapshot, b.playerId), { x: 16, y: 17 });
  assert.equal(b.snapshot.players[a.playerId].dir, "up");
  // Volta: A pede junto à saída X, B confirma; pouso à esquerda do mausoléu
  await a.refresh();
  assert.equal((await a.command("travel.request", { to: "vila" })).ok, true);
  await b.refresh();
  assert.equal((await b.command("travel.confirm", {})).ok, true);
  assert.equal(b.snapshot.world.region, "vila");
  assert.deepEqual(posOf(b.snapshot, a.playerId), { x: 23, y: 9 });
  assert.deepEqual(posOf(b.snapshot, b.playerId), { x: 22, y: 9 });
  assert.equal(b.snapshot.players[a.playerId].dir, "down");
  // Desce de novo e caminha no piso c: graça de 5, 6º passo = encontro (seed 12)
  await a.refresh();
  assert.equal((await a.command("travel.request", { to: "cripta" })).ok, true);
  await b.refresh();
  assert.equal((await b.command("travel.confirm", {})).ok, true);
  await a.refresh();
  const hit = await walk(a, "UUUUUU");
  assert.equal(hit.snapshot.phase, "encounter");
  const encounterId = hit.snapshot.world.encounter.id;
  assert.equal(hit.snapshot.world.encounter.enemy, "bat");
  assert.equal(hit.snapshot.world.encounter.resolver2P, true);
  await b.refresh(); // mesmo encontro, mesmo id, para os dois clientes
  assert.equal(b.snapshot.world.encounter.id, encounterId);
  assert.deepEqual(b.snapshot.world.encounter.participants.sort(), [a.playerId, b.playerId].sort());
  assert.equal((await a.command("explore.move", DIRS.U)).ok, false); // encontro ativo trava exploração

  // Desconexão via SSE pausa; recuperação retoma no mesmo encontro
  const ac = new AbortController();
  const sse = fetch(`${base}/campaigns/${b.campaignId}/events`, { headers: { "x-token": b.token }, signal: ac.signal }).catch(() => {});
  await sleep(150);
  ac.abort(); await sse;
  for (let i = 0; i < 40; i++) { await a.refresh(); if (a.snapshot.phase === "paused") break; await sleep(100); }
  assert.equal(a.snapshot.phase, "paused");
  assert.equal((await a.command("explore.move", DIRS.U)).ok, false);
  const rec = await b.recover(b.campaignId, joined.recovery);
  assert.equal(rec.ok, true);
  // r14: recover sozinho não conecta; o stream do adapter retoma.
  assert.equal(rec.snapshot.phase, "paused");
  await b.refresh();
  assert.equal(b.snapshot.phase, "encounter");
  assert.equal(rec.snapshot.world.encounter.id, encounterId);
  const revisionBeforeRestart = rec.snapshot.revision;
  const posBeforeRestart = posOf(rec.snapshot, a.playerId);

  // Reinício do servidor recupera estado, posições e o mesmo encontro
  await srv.close();
  srv = await startServer({ port: 0, dataDir });
  const a2 = new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  a2.campaignId = created.campaignId; a2.token = created.token; a2.playerId = created.playerId;
  const after = await a2.refresh();
  assert.equal(after.ok, true);
  assert.equal(after.snapshot.revision, revisionBeforeRestart);
  assert.equal(after.snapshot.world.region, "cripta");
  assert.equal(after.snapshot.world.encounter.id, encounterId);
  assert.deepEqual(posOf(after.snapshot, a.playerId), posBeforeRestart);
  assert.equal(Object.keys(after.snapshot.players).length, 2);
  await srv.close();
});
