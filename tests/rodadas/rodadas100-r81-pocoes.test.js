// r81 (playtest 21:59 item 1 + paralelo leva5 L5-1): poções.
// Antes (leva5-bug-pocoes): 20 compras pré-cerimônia -> contagem 23,
// recompensa bloqueava a entrega inteira, batalha sem teto.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyBattleCommand } from "../../src/shared/regras/combat.js";
import { GameRng } from "../../src/shared/regras/rng.js";
import { validateCoopChoice } from "../../src/shared/regras/coop-combat.js";
import * as room from "../../src/coop/servidor/room.js";
import { fixtureCampaign } from "../support/coop.js";
import { restorativeFits, grantRestorativeOrGold } from "../../src/coop/servidor/campaign.js";
const read = p => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

test("teto 99 vale sempre (solo+servidor), sem porta da cerimônia", () => {
  assert.match(read("src/game/combate/02-missoes-classes-e-combate.js"), /RESTORATIVE_CAP = 99/);
  assert.doesNotMatch(read("src/game/combate/02-missoes-classes-e-combate.js"),
    /!ceremonyDone\(\) \|\| restorativeCount/);
  const p = { classChosen: false, potions: 98, essences: 0, elixirs: 0, bag: {} };
  assert.equal(restorativeFits(p, 1), true);
  assert.equal(restorativeFits(p, 2), false); // pré-cerimônia também trava em 99
  p.potions = 150; // save antigo >99: preservado, entrada nova não cabe
  assert.equal(restorativeFits(p, 1), false);
  assert.equal(p.potions, 150);
});

test("excedente de recompensa vira ouro por jogador, missão não trava", () => {
  const p = { potions: 99, essences: 0, elixirs: 0, bag: {}, gold: 0 };
  assert.deepEqual(grantRestorativeOrGold(p, "elixirs", 2), { given: 0, gold: 26 });
  assert.equal(p.gold, 26); assert.equal(p.elixirs, 0);
  const q = { potions: 98, essences: 0, elixirs: 0, bag: {}, gold: 0 };
  assert.deepEqual(grantRestorativeOrGold(q, "potions", 2), { given: 1, gold: 7 });
  assert.equal(q.potions, 99);
  // nenhum portão de entrega restou no solo/servidor
  assert.doesNotMatch(read("src/coop/servidor/campaign.js"), /bothFit/);
  assert.doesNotMatch(read("src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js"),
    /espera você abrir espaço|guarda o Rum/);
});

test("batalha solo (Core): 3 consumíveis, o 4º é recusado sem gastar", () => {
  const s = { player: { id: "kael", hp: 10, maxHp: 100, mp: 0, maxMp: 10,
      atk: 5, def: 0, potions: 99, essences: 0, elixirs: 0, consumablesUsed: 3 },
    foes: [{ id: "f", name: "Slime", hp: 50, maxHp: 50, atk: 1, def: 0, key: "slime" }],
    turn: 1, phase: "player", defending: false, chapter: 1 };
  const r = applyBattleCommand(s, { actorId: "kael",
    payload: { action: "potion", target: 0 } }, new GameRng(7));
  assert.equal(r.ok, false);
  assert.match(r.error, /3 consumíveis/);
  assert.equal(s.player.potions, 99);
});

test("coop: limite por jogador validado no servidor (Core coop)", () => {
  const s = fixtureCampaign(5);
  assert.equal(room.startFixtureEncounter(s, { foes: [{ key: "goblin" }] }).ok, true);
  const b = s.world.encounter.battle;
  b.players.a.hp = 5; b.players.b.hp = 5;
  b.players.a.potions = 99; b.players.b.potions = 99;
  b.players.a.consumablesUsed = 3;
  assert.match(validateCoopChoice(b, "a", { action: "potion" }), /3 consumíveis/);
  assert.equal(validateCoopChoice(b, "b", { action: "potion" }), null);
});

test("save >99 não quebra nem perde (clamp 999 preservado)", () => {
  assert.match(read("src/game/sistemas/22-salvamento.js"), /potions: \[0, 999\]/);
  assert.match(read("src/game/ui/20-painel-e-hud.js"), /Itens · ' \+ consLeft/);
  assert.match(read("src/game/coop/25-multiplayer-flag.js"), /ITENS\/DUPLA · /);
});
