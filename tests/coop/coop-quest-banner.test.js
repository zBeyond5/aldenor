import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as room from "../../src/coop/servidor/room.js";
import { normalizeCampaign } from "../../src/coop/servidor/campaign.js";
import "../support/coop.js";
import { createRequire } from 'node:module'; const { readCss } = createRequire(import.meta.url)('../support/css.js');

// Playtest humano 2026-12-14 22:01: "não consigo aceitar de longe;
// as opções somem; os dois ficam com o diálogo travado na tela".
// Causa: em retrato o #panel de exploração é display:none (3.5) e o
// card da proposta vivia dentro dele — existia no HTML, invisível.
// Propositor ainda ficava preso no diálogo "Avisei seu companheiro".

function duo() {
  const s = room.newCampaign("banner", 7);
  room.addPlayer(s, { playerId: "a", name: "Kael", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "Aliada", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  s.players.a.pos = { x: 9, y: 15 }; // junto da Lia (9,14)
  s.players.b.pos = { x: 5, y: 17 }; // longe
  return s;
}
let n = 0;
const cmd = (s, actorId, type, payload, now, revision) =>
  room.applyCommand(s, { id: "bn-" + (++n), actorId, type, payload,
    revision: revision === undefined ? s.revision : revision }, now);

test("propor fecha o diálogo do propositor (não fica preso esperando)", () => {
  const s = duo();
  const r = cmd(s, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 10000);
  assert.equal(r.ok, true, r.error);
  assert.ok(s.world.questProposal, "proposta criada");
  assert.equal(s.world.dialogues.a, undefined, "diálogo do propositor fechado");
  assert.equal(s.world.dialogue, null);
  // propositor livre para andar com a proposta pendente
  assert.equal(cmd(s, "a", "explore.move", { dx: 0, dy: 1, seq: 1 }, 10200).ok, true);
  assert.ok(s.world.questProposal, "proposta persiste andando");
});

test("parceiro distante aceita e recusa de qualquer posição", () => {
  const s = duo();
  cmd(s, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 20000);
  const qp = s.world.questProposal;
  const r = cmd(s, "b", "quest.respond", { proposalId: qp.id, accept: true }, 20100);
  assert.equal(r.ok, true, r.error);
  assert.equal(s.world.quests.slimes, "active");
  assert.equal(s.world.questProposal, null);

  const s2 = duo();
  cmd(s2, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 21000);
  const r2 = cmd(s2, "b", "quest.respond",
    { proposalId: s2.world.questProposal.id, accept: false }, 21100);
  assert.equal(r2.ok, true, r2.error);
  assert.equal(s2.world.quests.slimes, "none");
  assert.equal(s2.world.questProposal, null);
});

test("campanha travada no staging recupera: diálogo obsoleto some, proposta fica", () => {
  const s = duo();
  cmd(s, "a", "npc.interact", { npcId: "lia", choice: "aceitar" }, 30000);
  // simula o estado travado antigo: diálogo sem escolhas do propositor
  s.world.dialogues.a = { npcId: "lia", name: "Lia, a aldeã", startedBy: "a",
    lines: [{ who: "Lia, a aldeã", text: "Avisei seu companheiro…" }], choices: [] };
  s.world.dialogue = s.world.dialogues.a;
  normalizeCampaign(s);
  assert.equal(s.world.dialogues.a, undefined, "diálogo travado limpo na migração");
  assert.ok(s.world.questProposal, "proposta continua respondível");
  const r = cmd(s, "b", "quest.respond",
    { proposalId: s.world.questProposal.id, accept: true }, 30100);
  assert.equal(r.ok, true, r.error);
});

test("cliente: banner da proposta fora do #panel oculto + FECHAR local", () => {
  const src = readFileSync(new URL("../../src/game/coop/25-multiplayer-flag.js", import.meta.url), "utf8");
  const css = readCss();
  assert.match(src, /coop-quest-banner/);
  assert.match(src, /renderQuestBanner/);
  assert.match(css, /\.coop-quest-banner \{/);
  // o card não vive mais dentro do painel de exploração/diálogo/menu
  const panelSection = src.slice(src.indexOf("renderPanel = function"));
  assert.ok(!panelSection.slice(0, 6000).includes("questProposalHtml(snap)"),
    "card fora do #panel (display:none em exploração retrato)");
  // FECHAR fecha na tela sem esperar RTT e não reabre por snapshot velho
  assert.match(src, /dismissedDialogue/);
});

test("texto nítido: overlay pós-blit + DPR 2, sprites intactos", () => {
  const coop = readFileSync(new URL("../../src/game/coop/25-multiplayer-flag.js", import.meta.url), "utf8");
  const loop = readFileSync(new URL("../../src/game/mundo/14-loop-e-desempenho.js", import.meta.url), "utf8");
  const cam = readFileSync(new URL("../../src/game/mundo/09-canvas-e-camera.js", import.meta.url), "utf8");
  assert.match(coop, /drawHiOverlay/);
  assert.match(loop, /drawHiOverlay\(performance\.now\(\)/);
  assert.match(loop, /hiTexts/);
  assert.match(cam, /devicePixelRatio\) \|\| 1, 3\)/);
});
