import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startServer } from "../../src/coop/servidor/node-server.js";
import { RemoteGameAdapter } from "../../src/coop/cliente/remote-adapter.js";
import * as room from "../../src/coop/servidor/room.js";
import * as cc from "../../src/shared/regras/coop-combat.js";
import { GameRng } from "../../src/shared/regras/rng.js";
import { CLASSES } from "../../src/shared/regras/classes.js";

import { fixtureCampaign } from "../support/coop.js";

// Fixture declarada: classe/nível atribuídos diretamente (não é
// progressão; campanha real começa sem classe avançada).
const campaign = fixtureCampaign;
let seq = 0;
const cmd = (s, actorId, type, payload, revision) => room.applyCommand(s,
  { id: "m3-" + (++seq), actorId, type, payload, revision: revision ?? s.revision }, 100000 + seq * 200);
const choose = (s, actorId, action, extra = {}, revision) => {
  const enc = s.world.encounter;
  return cmd(s, actorId, "battle.choose",
    { battleId: enc.id, roundId: enc.battle.round, action, confirm: true, ...extra }, revision);
};
const foeId = (s, i = 0) => s.world.encounter.battle.foes[i].id;

test("Fase 0: snapshot público sem RNG nem recibos", () => {
  const s = campaign();
  const snap = room.snapshot(s);
  assert.equal("rng" in snap, false);
  assert.equal("receipts" in snap, false);
  assert.equal(JSON.stringify(snap).includes("tokenHash"), false);
});

test("PLAN: alterar escolha, LOCK simultâneo com revisão defasada, duplicado", () => {
  const s = campaign(11);
  assert.equal(room.startFixtureEncounter(s, { foes: [{ key: "goblin" }] }).ok, true);
  const enc = s.world.encounter;
  assert.equal(enc.battle.phase, "PLAN");
  assert.ok(enc.battle.foes[0].intent.targetId); // alvo anunciado
  // escolha não confirmada pode ser alterada, sem consumir recurso
  const mpBefore = enc.battle.players.a.mp;
  assert.equal(cmd(s, "a", "battle.choose",
    { battleId: enc.id, roundId: 1, action: "defend", confirm: false }).ok, true);
  assert.equal(cmd(s, "a", "battle.choose",
    { battleId: enc.id, roundId: 1, action: "attack", targetId: foeId(s), confirm: true }).ok, true);
  assert.equal(enc.battle.players.a.mp, mpBefore);
  // B confirma com a revisão de antes da escolha de A (simultaneidade)
  const stale = s.revision - 1;
  const last = { id: "lock-b", actorId: "b", type: "battle.choose",
    payload: { battleId: enc.id, roundId: 1, action: "attack", targetId: foeId(s), confirm: true },
    revision: stale };
  const r = room.applyCommand(s, last, 200000);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(s.world.encounter.battle.round, 2); // resolveu uma vez
  // retransmissão mesmo ID: recibo, sem resolver de novo
  const rev = s.revision;
  const dup = room.applyCommand(s, last, 200100);
  assert.equal(dup.duplicate, true);
  assert.equal(s.revision, rev);
  // mesmo ID, payload diferente: recusado
  assert.equal(room.applyCommand(s,
    { ...last, payload: { ...last.payload, action: "defend" } }, 200200).ok, false);
  // escolha confirmada não pode ser alterada na mesma rodada
  assert.equal(choose(s, "a", "attack", { targetId: foeId(s) }).ok, true);
  assert.equal(choose(s, "a", "defend").ok, false);
});

test("proteger aliado redireciona e mitiga; proteção circular anula", () => {
  const s = campaign(3);
  room.startFixtureEncounter(s, { foes: [{ key: "golem" }] });
  const b = s.world.encounter.battle;
  b.foes[0].intent = { type: "attack", bruto: 20, targetId: "b", label: "Vai atacar → B" };
  const hpA = b.players.a.hp, hpB = b.players.b.hp;
  assert.equal(choose(s, "a", "protect").ok, true);
  assert.equal(choose(s, "b", "attack", { targetId: foeId(s) }).ok, true);
  assert.equal(b.players.b.hp, hpB); // protegido não tomou o golpe
  assert.ok(b.players.a.hp < hpA);   // protetor tomou, mitigado
  assert.ok(b.log.some((l) => l.includes("se interpõe")));
  // circular
  const s2 = campaign(3);
  room.startFixtureEncounter(s2, { foes: [{ key: "golem" }] });
  choose(s2, "a", "protect"); choose(s2, "b", "protect");
  assert.ok(s2.world.encounter.battle.log.some((l) => l.includes("circular")));
});

test("sincronia carrega com foco conjunto e Golpe em Dupla exige os dois", () => {
  const s = campaign(5, ["cavaleiro", "ladino"], 6);
  room.startFixtureEncounter(s, { foes: [{ key: "golem" }] });
  const b = s.world.encounter.battle;
  b.synchrony = 3;
  const hp = b.foes[0].hp;
  choose(s, "a", "duo", { targetId: foeId(s) });
  choose(s, "b", "duo", { targetId: foeId(s) });
  assert.ok(b.foes[0].hp < hp - 15, "dupla bate forte: " + b.foes[0].hp);
  assert.ok(b.synchrony <= 2); // consumiu 3, recarregou no máximo 2
  assert.ok(b.log.some((l) => l.includes("Golpe em Dupla")));
  // sem sincronia, duo é recusado no PLAN sem mutação
  const s2 = campaign(5);
  room.startFixtureEncounter(s2, { foes: [{ key: "slime" }] });
  const frozen = JSON.stringify(s2);
  assert.equal(choose(s2, "a", "duo", { targetId: foeId(s2) }).ok, false);
  assert.equal(JSON.stringify(s2), frozen);
});

test("resgate de caído, derrota coletiva e fuga conjunta", () => {
  const s = campaign(9);
  s.players.b.hp = 1;
  room.startFixtureEncounter(s, { foes: [{ key: "golem" }] });
  const b = s.world.encounter.battle;
  b.players.b.hp = 0; b.players.b.down = true;
  assert.equal(choose(s, "b", "attack", { targetId: foeId(s) }).ok, false); // caído não ataca
  assert.equal(choose(s, "b", "wait").ok, true);
  assert.equal(choose(s, "a", "rescue", { item: "potion" }).ok, true);
  assert.ok(b.players.b.hp > 0); // resgatado (pode ter apanhado depois, mas vivo ou caído de novo é do RNG)
  assert.equal(b.players.a.potions, 1);
  assert.equal(b.players.a.rescuesUsed, 1);
  // derrota: ambos caem -> volta a Pedraverde com 25% HP, sem encontro
  const s2 = campaign(9);
  room.startFixtureEncounter(s2, { foes: [{ key: "dragon" }] });
  const b2 = s2.world.encounter.battle;
  b2.players.a.hp = 1; b2.players.b.hp = 1;
  b2.foes[0].intent = { type: "heavy", bruto: 60, targetId: "a", label: "x" };
  choose(s2, "a", "defend"); choose(s2, "b", "defend");
  // um caiu; o outro defende sozinho até cair também (dragão bate forte)
  for (let i = 0; i < 6 && s2.world.encounter; i++) {
    const bb = s2.world.encounter.battle;
    for (const id of ["a", "b"])
      choose(s2, id, bb.players[id].hp > 0 ? "defend" : "wait");
  }
  assert.equal(s2.world.encounter, null);
  assert.equal(s2.phase, "active");
  assert.equal(s2.world.region, "vila");
  assert.ok(s2.players.a.hp >= 1 && s2.players.b.hp >= 1);
  // fuga: proposta sozinha vira defesa; conjunta resolve uma vez
  const s3 = campaign(2);
  room.startFixtureEncounter(s3, { foes: [{ key: "slime" }] });
  choose(s3, "a", "flee"); choose(s3, "b", "defend");
  assert.ok(s3.world.encounter); // não fugiu sozinho
  assert.ok(s3.world.encounter.battle.log.some((l) => l.includes("propôs fuga")));
  let fled = false;
  for (let i = 0; i < 8 && s3.world.encounter; i++) {
    choose(s3, "a", "flee"); choose(s3, "b", "flee");
    if (!s3.world.encounter) fled = true;
  }
  assert.equal(fled, true);
  assert.equal(s3.phase, "active");
});

test("liquidação individual única: XP/ouro/loot por pessoa, sem repagar", () => {
  const s = campaign(21, ["cavaleiro", "mago"], 3);
  room.startFixtureEncounter(s, { foes: [{ key: "king" }] });
  const b = s.world.encounter.battle;
  b.foes[0].hp = 1;
  const goldA = s.players.a.gold, goldB = s.players.b.gold;
  choose(s, "a", "attack", { targetId: foeId(s) });
  const lastCmd = { id: "kill-b", actorId: "b", type: "battle.choose",
    payload: { battleId: s.world.encounter.id, roundId: b.round, action: "skill",
      skill: "mag", targetId: foeId(s), confirm: true }, revision: s.revision };
  const r = room.applyCommand(s, lastCmd, 300000);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(s.world.encounter, null); // vitória retorna à exploração
  assert.equal(s.phase, "active");
  assert.equal(s.world.flags.kingDead, false); // fixture NÃO marca progressão
  assert.equal(s.world.lastBattle.outcome, "won");
  assert.ok(s.players.a.gold > goldA && s.players.b.gold > goldB); // ouro individual
  assert.ok(s.players.a.xp > 0 || s.players.a.level > 3);
  assert.ok(s.players.b.xp > 0 || s.players.b.level > 3);
  // retransmissão do comando final: recibo, sem repagar
  const goldAfter = [s.players.a.gold, s.players.b.gold];
  const dup = room.applyCommand(s, lastCmd, 300100);
  assert.equal(dup.duplicate, true);
  assert.deepEqual([s.players.a.gold, s.players.b.gold], goldAfter);
});

test("fixtures de chefes: Rei, Malachar, Harpia e Forjador (invocação/transição)", () => {
  for (const [key, chapter] of [["king", 1], ["dragon", 1], ["harpia_rainha", 2], ["forjador_cego", 2]]) {
    const s = campaign(13, ["cavaleiro", "clerigo"], 6);
    const r = room.startFixtureEncounter(s, { foes: [{ key }], chapter });
    assert.equal(r.ok, true, key);
    const b = s.world.encounter.battle;
    assert.equal(b.fixture, true);
    assert.ok(b.foes[0].boss);
    assert.ok(b.foes[0].intent.targetId);
  }
  // Forjador: preparar -> invocar (golem não paga) -> transição a 68
  const s = campaign(13, ["cavaleiro", "clerigo"], 6);
  room.startFixtureEncounter(s, { foes: [{ key: "forjador_cego" }], chapter: 2 });
  const b = s.world.encounter.battle;
  assert.equal(b.foes[0].intent.type, "preparar");
  choose(s, "a", "defend"); choose(s, "b", "defend");
  assert.equal(b.foes[0].intent.type, "invocar");
  choose(s, "a", "defend"); choose(s, "b", "defend");
  assert.ok(b.foes.some((f) => f.summon && f.hp > 0), "golem invocado");
  b.foes[0].hp = 60; // abaixo do limiar: próxima rodada transiciona
  choose(s, "a", "attack", { targetId: foeId(s) });
  choose(s, "b", "defend");
  assert.equal(b.bossPhase, 2);
  assert.equal(b.foes.some((f) => f.summon), false); // invocação desfeita
  b.foes[0].hp = 1;
  choose(s, "a", "attack", { targetId: foeId(s) });
  choose(s, "b", "defend");
  assert.equal(s.world.encounter, null);
  assert.equal(s.world.fragments.includes("brasa"), false); // fixture não concede fragmento
  assert.equal(s.world.lastBattle.outcome, "won");
});

test("simulações: 15 combinações classificam vitória/derrota/fuga/timeout (fixture nível 6)", () => {
  const ids = CLASSES.map((c) => c.id);
  const results = [];
  for (let i = 0; i < ids.length; i++) for (let j = i; j < ids.length; j++) {
    const tally = { won: 0, lost: 0, fled: 0, timeout: 0 }; let rounds = 0; const runs = 12;
    for (let seed = 1; seed <= runs; seed++) {
      const s = campaign(seed * 31 + i * 7 + j, [ids[i], ids[j]], 6);
      room.startFixtureEncounter(s, { foes: [{ key: "harpia_rainha" }], chapter: 2 });
      let guard = 0;
      while (s.world.encounter && guard++ < 40) {
        const b = s.world.encounter.battle;
        for (const id of ["a", "b"]) {
          const p = b.players[id], ally = b.players[id === "a" ? "b" : "a"];
          const foe = b.foes.find((f) => f.hp > 0);
          if (!foe) break;
          let action = "attack", extra = { targetId: foe.id };
          if (p.hp <= 0) { action = "wait"; extra = {}; }
          else if (ally.hp <= 0 && p.potions > 0 && p.rescuesUsed < 1) { action = "rescue"; extra = { item: "potion" }; }
          else if (p.hp < p.maxHp * 0.25 && p.potions > 0) { action = "potion"; extra = {}; }
          else if (p.classId === "clerigo" && ally.hp > 0 && ally.hp < ally.maxHp * 0.45 && p.mp >= 5) {
            action = "sig"; extra = { allyId: ally.id };
          } else if (b.synchrony >= 3) { action = "duo"; }
          else if (p.weaponType === "arco" && (p.distances[foe.id] ?? 0) === 0) {
            // r61: kite fechado (inimigo acompanha o Recuar); a
            // política ensinada troca p/ adaga quando encostado.
            cmd(s, id, "battle.swap", { battleId: b.id || s.world.encounter.id, roundId: b.round });
            action = "attack"; extra = { targetId: foe.id };
          }
          else if (p.classId === "mago" && p.mp >= 4) { action = "skill"; extra = { skill: "mag", targetId: foe.id }; }
          const r = choose(s, id, action, extra);
          if (!r.ok) { // fallback seguro da política de simulação
            const fb = choose(s, id, /incapacitado/.test(r.error||"") || p.hp <= 0 ? "incapacitado" : p.hp <= 0 ? "wait" : "defend"); // leva202 controle dura
            assert.equal(fb.ok, true, ids[i] + "+" + ids[j] + " " + action + ": " + r.error);
          }
        }
      }
      // Classificação explícita pelo desfecho registrado: derrota
      // restaura HP e volta a Pedraverde — nunca conta como vitória.
      const outcome = s.world.encounter ? "timeout" : s.world.lastBattle?.outcome;
      assert.ok(["won", "lost", "fled", "timeout"].includes(outcome),
        ids[i] + "+" + ids[j] + " desfecho " + outcome);
      tally[outcome]++;
      if (outcome === "won") rounds += guard;
    }
    results.push(`${ids[i]}+${ids[j]}: won=${tally.won} lost=${tally.lost} fled=${tally.fled} timeout=${tally.timeout}/${runs}, média ${tally.won ? (rounds / tally.won).toFixed(1) : "-"} rodadas`);
    assert.equal(tally.won + tally.lost + tally.fled + tally.timeout, runs);
    assert.ok(tally.won >= runs * 0.75, results[results.length - 1]);
  }
  console.log("SIMULAÇÕES HARPIA (fixture, nível 6)\n" + results.join("\n"));
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DIRS = { U: { dx: 0, dy: -1 }, D: { dx: 0, dy: 1 }, L: { dx: -1, dy: 0 }, R: { dx: 1, dy: 0 } };
async function walk(client, dirs) {
  let last;
  for (const d of dirs) {
    await sleep(190); // r142: cadência nova 181 ms no servidor
    last = await client.command("explore.move", DIRS[d]);
    assert.equal(last.ok, true, "passo " + d + ": " + JSON.stringify(last.error));
  }
  return last;
}

test("HTTP: encontro real, batalha coop, recompensas, persistência e falha sem mutação", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-coop3-"));
  let failNext = false;
  let srv = await startServer({ port: 0, dataDir, seed: 12,
    failPersist: () => { const f = failNext; failNext = false; return f; } });
  const base = `http://127.0.0.1:${srv.port}`;
  const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
  const created = await a.create("Kael");
  assert.equal("rng" in created.snapshot, false);
  const joined = await b.join(created.campaignId, created.invite, "Aliada");
  assert.equal(joined.ok, true);
  await a.ready(); await b.ready(); await a.start(); await a.refresh();
  // Falha de persistência: comando não confirma e nada muda
  failNext = true;
  const revBefore = a.snapshot.revision;
  const failed = await a.command("explore.ping", { x: 1, y: 1 }, "ping-fail-1");
  assert.equal(failed.ok, false);
  await a.refresh();
  assert.equal(a.snapshot.revision, revBefore);
  assert.equal(a.snapshot.world.ping, null);
  const retried = await a.command("explore.ping", { x: 1, y: 1 }, "ping-fail-1");
  assert.equal(retried.ok, true); // mesmo ID, agora persiste uma vez
  // Rota conhecida até o encontro da Cripta (seed 12 = morcego)
  await walk(a, "RRRRUU");
  await walk(a, "RRRRRURRRRRUUUUURRRR");
  assert.equal((await a.command("travel.request", { to: "cripta" })).ok, true);
  await b.refresh();
  assert.equal((await b.command("travel.confirm", {})).ok, true);
  await a.refresh();
  const hit = await walk(a, "UUUUUU");
  assert.equal(hit.snapshot.phase, "encounter");
  const enc = hit.snapshot.world.encounter;
  assert.equal(enc.battle.phase, "PLAN");
  assert.ok(enc.battle.foes[0].intent.targetId);
  await b.refresh();
  assert.equal(b.snapshot.world.encounter.id, enc.id);
  // Batalha: ações diferentes, proteção numa rodada, até vencer
  const goldBefore = [a.snapshot.players[a.playerId].gold, b.snapshot.players[b.playerId].gold];
  let guard = 0, protectedOnce = false;
  while (a.snapshot.phase === "encounter" && guard++ < 20) {
    const battle = a.snapshot.world.encounter.battle;
    const foe = battle.foes.find((f) => f.hp > 0);
    const ra = guard === 1
      ? await a.battleChoose("protect")
      : await a.battleChoose("attack", { targetId: foe.id });
    if (guard === 1) protectedOnce = ra.ok;
    assert.equal(ra.ok, true, JSON.stringify(ra.error));
    await b.refresh();
    const rb = await b.battleChoose("attack", { targetId: foe.id });
    assert.equal(rb.ok, true, JSON.stringify(rb.error));
    await a.refresh();
  }
  assert.equal(protectedOnce, true);
  assert.equal(a.snapshot.phase, "active"); // retornou à exploração
  assert.equal(a.snapshot.world.encounter, null);
  const goldAfter = [a.snapshot.players[a.playerId].gold, b.snapshot.players[b.playerId].gold];
  assert.ok(goldAfter[0] > goldBefore[0] && goldAfter[1] > goldBefore[1],
    "recompensa individual: " + goldBefore + " -> " + goldAfter);
  // Reinício preserva resultado; repetir comando não repaga
  await srv.close();
  srv = await startServer({ port: 0, dataDir });
  const a2 = new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  a2.campaignId = created.campaignId; a2.token = created.token; a2.playerId = created.playerId;
  const b2 = new RemoteGameAdapter(`http://127.0.0.1:${srv.port}`);
  b2.campaignId = created.campaignId; b2.token = b.token; b2.playerId = b.playerId;
  // r14: reinício não ressuscita presença; os dois reconectam o stream.
  await a2.connectEvents(); await b2.connectEvents();
  const after = await a2.refresh();
  assert.equal(after.snapshot.phase, "active");
  assert.equal(after.snapshot.players[a.playerId].gold, goldAfter[0]);
  await srv.close();
});

test("HTTP: conexão SSE antiga não pausa a sessão atual", async () => {
  const dataDir = mkdtempSync(join(tmpdir(), "aldenor-coop3-sse-"));
  const srv = await startServer({ port: 0, dataDir, seed: 12 });
  const base = `http://127.0.0.1:${srv.port}`;
  const a = new RemoteGameAdapter(base), b = new RemoteGameAdapter(base);
  const created = await a.create("Kael");
  const joined = await b.join(created.campaignId, created.invite, "Aliada");
  await a.ready(); await b.ready(); await a.start();
  const open = (token) => {
    const ac = new AbortController();
    const p = fetch(`${base}/campaigns/${created.campaignId}/events`,
      { headers: { "x-token": token }, signal: ac.signal }).catch(() => {});
    return { ac, p };
  };
  const old = open(joined.token);
  await sleep(200);
  const current = open(joined.token); // reconexão: nova geração
  await sleep(200);
  old.ac.abort(); await old.p;       // antiga fecha depois
  await sleep(400);
  await a.refresh();
  assert.equal(a.snapshot.phase, "active"); // não pausou
  current.ac.abort(); await current.p;
  for (let i = 0; i < 30; i++) {
    await a.refresh();
    if (a.snapshot.phase === "paused") break;
    await sleep(100);
  }
  assert.equal(a.snapshot.phase, "paused"); // atual fechou: pausa segura
  await srv.close();
});
