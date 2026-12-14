// Suporte coop: injeta mundo + dados solo extraídos (mesmo caminho
// do servidor Node) e monta campanhas/fixtures declaradas.
import { readFileSync } from "node:fs";
import * as room from "../../server/room.js";
import { parseSoloData, setSoloData, refreshPlayer } from "../../server/campaign.js";

const src = (f) => readFileSync(new URL("../../src/game/" + f, import.meta.url), "utf8");
export const world = room.setWorldData(room.parseWorldData(src("00-mapas-e-sprites.js")));
export const solo = setSoloData(parseSoloData({
  maps: src("00-mapas-e-sprites.js"), enemies: src("01-animacoes-e-icones.js"),
  missions: src("02-missoes-classes-e-combate.js"),
  ceremony: src("03-progressao-e-cerimonia.js"), costa: src("04-costa-e-minas.js"),
  dialog: src("05-grafo-e-dialogos.js"),
  state: src("06-estado-e-equipamentos.js"),
  costaDialog: src("16-dialogos-da-costa-e-de-eldrin.js"),
  shop: src("19-loja-objetivos-e-minimapa.js"), menu: src("21-menu.js"),
  actions: src("23-acoes-e-controles.js"),
}));

/** Campanha nova real: Capítulo I, sem classe avançada. */
export function newCoopCampaign(seed = 7) {
  const s = room.newCampaign("t", seed);
  room.addPlayer(s, { playerId: "a", name: "A", tokenHash: "ha", recoveryHash: "ra" });
  room.addPlayer(s, { playerId: "b", name: "B", tokenHash: "hb", recoveryHash: "rb" });
  room.setReady(s, "a"); room.setReady(s, "b"); room.startSession(s, "a");
  return s;
}

/**
 * FIXTURE DECLARADA (não é progressão): atribui classe avançada e
 * nível diretamente, como as simulações da Missão 03. Campanha real
 * só ganha classe na cerimônia de Eldrin.
 */
export function fixtureCampaign(seed = 7, classes = ["cavaleiro", "clerigo"], level = 1) {
  const s = newCoopCampaign(seed);
  ["a", "b"].forEach((id, i) => {
    const p = s.players[id];
    p.classId = classes[i];
    p.classChosen = true;
    p.ceremonyCycleDone = true;
    p.level = level;
    p.atk = 7 + (level - 1) * 2; p.def = 2 + (level - 1);
    p.baseMaxHp = 32 + (level - 1) * 6; p.baseMaxMp = 10 + (level - 1) * 3;
    refreshPlayer(p, { preserveCurrent: true });
    p.hp = p.maxHp; p.mp = p.maxMp;
  });
  s.world.chapter = 2;
  s.world.flags.ceremonyComplete = true;
  s.world.flags.bossDead = true;
  return s;
}

let seq = 0;
export function makeCmd() {
  return (s, actorId, type, payload, now) => room.applyCommand(s,
    { id: "coop-" + (++seq), actorId, type, payload, revision: s.revision },
    now ?? 100000 + seq * 200);
}
export { room };
