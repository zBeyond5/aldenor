import { test } from "node:test";
import assert from "node:assert/strict";
import * as room from "../../src/coop/servidor/room.js";
import { newCoopCampaign } from "../support/coop.js";
import { normalizeCampaign } from "../../src/coop/servidor/campaign.js";

// Lua Sangrenta no coop: o relógio do evento é o world.clockSteps coletivo (r141)
// e autoritativo — os dois veem a mesma lua, o snapshot/delta carregam
// o estado, e campanha antiga sem o campo agenda a próxima lua.
test("coop: aviso, início e fim da lua pelo relógio coletivo", () => {
  const s = newCoopCampaign(7);
  let seq = 0, now = 1000;
  const move = (dx, dy) => room.applyCommand(s,
    { id: "lua" + (++seq), actorId: "a", type: "explore.move",
      payload: { dx, dy }, revision: s.revision }, now += 200);

  // Relógio a um passo do entardecer da segunda noite (passo 439).
  s.world.clockSteps = 439; s.world.grace = 999;
  let r = move(1, 0); // passo 440: entardecer do ciclo 1
  assert.equal(r.ok, true);
  assert.ok(r.events.some((e) => e.type === "lua.aviso"), JSON.stringify(r.events));
  assert.equal(room.snapshot(s).world.luaSangrenta.avisadaNoite, 1);
  assert.equal(room.moveDelta(s).world.luaSangrenta.proximaNoite, 1);

  // Um passo antes da noite: nasce a lua, uma vez só.
  s.world.clockSteps = 489;
  r = move(-1, 0); // passo 490
  assert.ok(r.events.some((e) => e.type === "lua.inicio"));
  assert.equal(s.world.luaSangrenta.eventos, 1);
  r = move(1, 0);
  assert.ok(!r.events.some((e) => e.type.startsWith("lua.")));

  // Amanhecer: fecha e sorteia a próxima lua a 2–4 noites da estreia.
  s.world.clockSteps = 599;
  r = move(-1, 0); // passo 600
  assert.ok(r.events.some((e) => e.type === "lua.fim"));
  assert.ok(s.world.luaSangrenta.proximaNoite >= 3 &&
            s.world.luaSangrenta.proximaNoite <= 5,
    "próxima lua: " + s.world.luaSangrenta.proximaNoite);
});

test("coop: campanha antiga sem o campo agenda a próxima lua na migração", () => {
  const s = newCoopCampaign(7);
  delete s.world.luaSangrenta;
  delete s.world.clockSteps; // campanha pré-r141: só steps (ciclo 150)
  s.world.steps = 40 * 150;
  normalizeCampaign(s); // mesmo caminho da carga de campanha antiga
  assert.equal(s.world.clockSteps, 40 * 300); // deriva steps×2, mesma noite
  assert.equal(s.world.luaSangrenta.proximaNoite, 41);
});
