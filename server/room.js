// Lógica autoritativa da campanha cooperativa (pura, sem DOM/transporte).
// Usada pelo servidor Node local e pelo Durable Object (worker.js).
//
// Missão 04 — campanha completa: estado coletivo×individual canônico,
// diálogos/missões/loja/inventário autoritativos, rotas reais com
// confirmação dos dois, encontros fixos por rota/condição, cerimônia,
// Capítulo II, Dois de Três e NG+ com checkpoint. Os dados de mundo e
// de campanha NÃO são copiados: parseWorldData()/parseSoloData()
// extraem os literais do solo (parser sem eval em campaign.js) e o
// hospedeiro injeta via setWorldData()/setSoloData(). Sem dados
// injetados, comandos de campanha são rejeitados — nunca inventam.
import { GameRng } from "../core/rng.js";
import { createCoopBattle, chooseCoopAction, coopReadyToResolve,
  resolveCoopRound, settleCoopBattle, swapCoopWeapon, COOP_ACTIONS }
  from "../core/coop-combat.js";
import {
  extractVar, getSoloData, defaultWorld, defaultPlayerFields,
  normalizeCampaign, refreshPlayer, phaseOf, interactNpc, interactPoint,
  gateInteract, fixedEncounterAt, fixedEncounterStatus, fixedEncounterSpec,
  applyEncounterVictory, travelRoutes, routeRegion, npcsOfRegion,
  pointsOfRegion, shopBuy, shopSell, shopOffers, inventoryEquip,
  inventoryUnequip, inventoryUse, inventoryReroll, inventoryUpgradeRarity,
  inventoryBorinUpgrade, talentSpend, claimPendingLoot, chooseCeremony,
  ngPlusBlockers, applyNgPlus, restoreCheckpoint, lootPools,
  grantLootDecision, mark,
} from "./campaign.js";

export const PROTOCOL_VERSION = 1;
export const MOVE_RATE_MS = 120; // cadência mínima entre passos aceitos

/** Extrai e valida os dados reais de mundo do texto de 00-mapas-e-sprites.js. */
export function parseWorldData(src) {
  if (typeof src !== "string" || !src) throw new Error("fonte de mapas vazia");
  const colsM = /\bCOLS\s*=\s*(\d+)/.exec(src), rowsM = /\bROWS\s*=\s*(\d+)/.exec(src);
  if (!colsM || !rowsM) throw new Error("COLS/ROWS não encontrados no arquivo de mapas");
  const cols = Number(colsM[1]), rows = Number(rowsM[1]);
  const env = {};
  for (const name of ["COSTA_MAP_ID", "MINAS_MAP_ID", "CORACAO_MAP_ID"])
    env[name] = extractVar(src, name, env);
  const data = { cols, rows };
  for (const name of ["MAP", "MAP2", "MAP3", "MAP4", "MAP5", "HOUSES", "NPCS", "CHEST",
    "CRYPT_DOOR", "KING_POS", "CRYPT_CHEST", "MUSHROOMS", "COSTA_NPCS", "COSTA_POINTS",
    "MINAS_NPCS", "MINAS_POINTS"]) data[name] = extractVar(src, name, env);
  for (const name of ["MAP", "MAP2", "MAP3", "MAP4", "MAP5"]) {
    const map = data[name];
    if (!Array.isArray(map) || map.length !== rows ||
        map.some((r) => typeof r !== "string" || r.length > cols))
      throw new Error(name + " não é uma grade " + cols + "x" + rows);
    // Normalização declarada: a linha 12 do MAP5 tem 28 chars no arquivo
    // solo; o servidor completa com parede sólida ("T") em vez de tratar
    // o vazio como andável. Nenhuma outra linha diverge de 30.
    data[name] = map.map((r) => r.padEnd(cols, "T"));
  }
  for (const name of ["NPCS", "COSTA_NPCS", "MINAS_NPCS"])
    for (const n of data[name])
      if (!n || typeof n.id !== "string" || !Number.isInteger(n.x) || !Number.isInteger(n.y))
        throw new Error("NPC inválido em " + name);
  // Saída da Cripta: tile X do MAP2 (gatilho exitCrypt do solo).
  let cryptExit = null;
  data.MAP2.forEach((row, y) => { const x = row.indexOf("X"); if (x >= 0) cryptExit = { x, y }; });
  if (!cryptExit) throw new Error("tile de saída X não encontrado no MAP2");
  data.cryptExit = cryptExit;
  // Portão da Fortaleza: tile G do MAP (gatilho Malachar do solo).
  let fortalezaGate = null;
  data.MAP.forEach((row, y) => { const x = row.indexOf("G"); if (x >= 0) fortalezaGate = { x, y }; });
  if (!fortalezaGate) throw new Error("tile G da Fortaleza não encontrado no MAP");
  data.fortalezaGate = fortalezaGate;
  data.king = data.KING_POS;
  data.regions = {
    vila: { id: "vila", map: data.MAP, npcs: data.NPCS },
    cripta: { id: "cripta", map: data.MAP2, npcs: [] },
    [env.COSTA_MAP_ID]: { id: env.COSTA_MAP_ID, map: data.MAP3, npcs: data.COSTA_NPCS },
    [env.MINAS_MAP_ID]: { id: env.MINAS_MAP_ID, map: data.MAP4, npcs: data.MINAS_NPCS },
    [env.CORACAO_MAP_ID]: { id: env.CORACAO_MAP_ID, map: data.MAP5, npcs: [] },
  };
  data.costaId = env.COSTA_MAP_ID; data.minasId = env.MINAS_MAP_ID;
  data.coracaoId = env.CORACAO_MAP_ID;
  return data;
}

let WORLD = null;
export function setWorldData(data) {
  if (!data || !data.regions || !data.regions.vila || !data.regions.cripta)
    throw new Error("dados de mundo inválidos (use parseWorldData)");
  WORLD = data;
  return WORLD;
}
export const getWorldData = () => WORLD;

/* ---------- Colisão (paridade com isBlocked do solo) ---------- */
export function tileAt(regionId, x, y) {
  const region = WORLD && WORLD.regions[regionId];
  if (!region || x < 0 || y < 0 || x >= WORLD.cols || y >= WORLD.rows) return "T";
  return region.map[y][x] || "T";
}

/**
 * Réplica das regras de isBlocked (15-movimento-e-interacao) sobre os
 * dados parseados. Diferenças declaradas do coop: portais de estrada e
 * portão da Fortaleza são bloqueados para passo (travessia coletiva
 * exige pedido+confirmação) e encontros fixos ativos bloqueiam o tile;
 * companheiros nunca colidem entre si.
 */
export function isBlockedIn(regionId, x, y, flags = {}) {
  const t = tileAt(regionId, x, y);
  if (t === "T" || t === "W" || t === "C") return true;
  if (!WORLD) return true;
  if (regionId === WORLD.minasId || regionId === WORLD.coracaoId) {
    if (t === "F" || t === "o" || t === "D") return true;
    if (regionId === WORLD.minasId)
      for (const n of WORLD.MINAS_NPCS) if (n.x === x && n.y === y) return true;
    for (const pt of Object.values(WORLD.MINAS_POINTS))
      if (pt.map === regionId && pt.x === x && pt.y === y) return true;
    return false;
  }
  if (regionId === "cripta") {
    if (!flags.kingDead && x === WORLD.KING_POS.x && y === WORLD.KING_POS.y) return true;
    if (x === WORLD.CRYPT_CHEST.x && y === WORLD.CRYPT_CHEST.y) return true;
    return false;
  }
  if (regionId === WORLD.costaId) {
    for (const n of WORLD.COSTA_NPCS) if (n.x === x && n.y === y) return true;
    for (const pt of Object.values(WORLD.COSTA_POINTS)) if (pt.x === x && pt.y === y) return true;
    return false;
  }
  // Pedraverde (vila)
  for (const h of WORLD.HOUSES)
    if (x >= h.x && x <= h.x + 2 && y >= h.y && y <= h.y + 1) return true;
  if (x === WORLD.CHEST.x && y === WORLD.CHEST.y) return true;
  if (x === WORLD.CRYPT_DOOR.x && y === WORLD.CRYPT_DOOR.y) return true;
  const taken = flags.mushTaken || [];
  for (let i = 0; i < WORLD.MUSHROOMS.length; i++)
    if (!taken[i] && WORLD.MUSHROOMS[i].x === x && WORLD.MUSHROOMS[i].y === y) return true;
  for (const n of WORLD.NPCS) if (n.x === x && n.y === y) return true;
  return false;
}
export function isBlocked(state, x, y) {
  const regionId = state.world.region;
  if (isBlockedIn(regionId, x, y, state.world.flags)) return true;
  if (!WORLD || !getSoloData()) return false;
  // Portais/portão: passo não teleporta ninguém sozinho.
  for (const r of travelRoutes(state, WORLD))
    if (r.from === regionId && r.portal.x === x && r.portal.y === y) return true;
  // Encontro fixo ativo bloqueia o tile (como costa/minasEncounterAt).
  const enc = fixedEncounterAt(state, regionId, x, y, WORLD);
  if (enc && enc.id !== "rei" && enc.id !== "malachar") {
    const status = fixedEncounterStatus(state, regionId, enc.id, WORLD);
    if (status?.active) return true;
  }
  return false;
}

/* ---------- Estado da campanha ---------- */
const SPAWNS = {
  vila: [{ x: 5, y: 17, dir: "down" }, { x: 6, y: 17, dir: "down" }],
  cripta: [{ x: 15, y: 17, dir: "up" }, { x: 16, y: 17, dir: "up" }],
};
const TUNICS = ["#364B5B", "#69547C"];
const GRACE_STEPS = 5;

function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
}
export const fingerprintOf = (cmd) => canonical([cmd.actorId, cmd.type, cmd.payload || null]);

export function newCampaign(id, seed) {
  return {
    coopVersion: 1, id, revision: 0, phase: "lobby",
    world: defaultWorld(),
    players: {}, invite: null, receipts: {}, checkpoint: null,
    rng: new GameRng(seed >>> 0).serialize(),
  };
}

/** Migração segura de campanhas antigas (ver campaign.normalizeCampaign). */
export function normalizeState(state) {
  const w = state.world || (state.world = {});
  Object.values(state.players || {}).forEach((p, i) => {
    if (!Number.isInteger(p.slot)) p.slot = i;
    if (!p.pos) p.pos = { x: SPAWNS.vila[p.slot].x, y: SPAWNS.vila[p.slot].y };
    if (!p.dir) p.dir = "down";
    if (!p.appearance) p.appearance = { tunic: TUNICS[p.slot] || TUNICS[0] };
    if (!p.presence) p.presence = "explore";
    if (!("lastMoveAt" in p)) p.lastMoveAt = null;
    if (!("connected" in p)) p.connected = false;
    if (!("ready" in p)) p.ready = false;
  });
  if (!("checkpoint" in state)) state.checkpoint = null;
  normalizeCampaign(state);
  return state;
}

const err = (error) => ({ ok: false, error });
const playerCount = (s) => Object.keys(s.players).length;
const bySlot = (s) => Object.values(s.players).sort((a, b) => a.slot - b.slot);
const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/**
 * Campanha nova começa no Capítulo I SEM classe avançada (fixtures de
 * teste declaram classe depois, explicitamente). classId de entrada é
 * ignorado de propósito.
 */
export function addPlayer(state, { playerId, name, tokenHash, recoveryHash, appearance }) {
  if (playerCount(state) >= 2) return err("campanha cheia (dupla privada)");
  if (state.players[playerId]) return err("jogador já existe");
  const slot = playerCount(state);
  const spawn = SPAWNS.vila[slot];
  state.players[playerId] = {
    id: playerId, slot, name: String(name || "Herói").slice(0, 24),
    ready: false, connected: true, tokenHash, recoveryHash,
    pos: { x: spawn.x, y: spawn.y }, dir: spawn.dir,
    appearance: appearance && typeof appearance === "object" ? appearance : { tunic: TUNICS[slot] },
    presence: "explore", lastMoveAt: null,
    ...defaultPlayerFields(),
  };
  refreshPlayer(state.players[playerId], { preserveCurrent: true });
  state.revision++;
  return { ok: true, revision: state.revision };
}

export function setInvite(state, inviteHash, expiresAt) {
  state.invite = { hash: inviteHash, expiresAt, used: false };
  return { ok: true };
}
export function joinWithInvite(state, inviteHash, now, player) {
  const inv = state.invite;
  if (!inv || inv.used) return err("convite inválido ou já usado");
  if (now > inv.expiresAt) return err("convite expirado");
  if (inv.hash !== inviteHash) return err("convite inválido");
  const r = addPlayer(state, player);
  if (r.ok) inv.used = true;
  return r;
}
export function authenticate(state, tokenHash) {
  return Object.values(state.players).find((p) => p.tokenHash === tokenHash) || null;
}
export function recover(state, recoveryHash, newTokenHash) {
  const p = Object.values(state.players).find((x) => x.recoveryHash === recoveryHash);
  if (!p) return err("credencial de recuperação inválida");
  p.tokenHash = newTokenHash; p.connected = true;
  refreshPhase(state);
  return { ok: true, playerId: p.id };
}
function refreshPhase(state) {
  const ps = Object.values(state.players);
  if (state.phase === "lobby") {
    if (ps.length === 2 && ps.every((p) => p.ready))
      state.phase = state.world.encounter ? "encounter" : "active";
    return;
  }
  state.phase = ps.some((p) => !p.connected) ? "paused"
    : state.world.encounter ? "encounter" : "active";
}
export function setReady(state, playerId) {
  const p = state.players[playerId];
  if (!p) return err("jogador desconhecido");
  p.ready = true; state.revision++; refreshPhase(state);
  return { ok: true, revision: state.revision, phase: state.phase };
}
/**
 * Conexão/desconexão pausa a sessão e o relógio do Aperto: o tempo
 * desconectado não conta no PLAN (regra declarada do Aperto).
 */
export function setConnected(state, playerId, connected, now = Date.now()) {
  const p = state.players[playerId];
  if (!p) return err("jogador desconhecido");
  const battle = state.world.encounter?.battle;
  if (battle?.aperto && battle.phase === "PLAN") {
    if (!connected && battle.aperto.planStartedAt !== null) {
      battle.aperto.elapsedMs += Math.max(0, now - battle.aperto.planStartedAt);
      battle.aperto.planStartedAt = null;
    }
    if (connected && battle.aperto.planStartedAt === null &&
        Object.values(state.players).every((x) => x.id === playerId || x.connected))
      battle.aperto.planStartedAt = now;
  }
  p.connected = connected; refreshPhase(state);
  return { ok: true, phase: state.phase };
}

/* ---------- Comandos ---------- */
const exactKeys = (pl, keys) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
  Object.keys(pl).length === keys.length && keys.every((k) => k in pl);
const optKeys = (pl, keys) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
  Object.keys(pl).every((k) => keys.includes(k));
const str = (v, max = 60) => typeof v === "string" && v.length >= 1 && v.length <= max;
const SCHEMAS = {
  "explore.move": (pl) => exactKeys(pl, ["dx", "dy"]) && Number.isInteger(pl.dx) &&
    Number.isInteger(pl.dy) && Math.abs(pl.dx) + Math.abs(pl.dy) === 1,
  "travel.request": (pl) => exactKeys(pl, ["to"]) &&
    ["vila", "cripta", "costa", "minas", "coracao", "fortaleza"].includes(pl.to),
  "travel.confirm": (pl) => pl === undefined || exactKeys(pl, []),
  "npc.interact": (pl) => optKeys(pl, ["npcId", "choice"]) && str(pl.npcId, 40) &&
    (pl.choice === undefined || str(pl.choice, 40)),
  "explore.interact": (pl) => optKeys(pl, ["targetId", "index", "choice"]) &&
    str(pl.targetId, 60) &&
    (pl.index === undefined || Number.isInteger(pl.index)) &&
    (pl.choice === undefined || str(pl.choice, 40)),
  "explore.ping": (pl) => exactKeys(pl, ["x", "y"]) && Number.isInteger(pl.x) && Number.isInteger(pl.y),
  "presence.set": (pl) => exactKeys(pl, ["presence"]) &&
    (pl.presence === "menu" || pl.presence === "explore"),
  "shop.buy": (pl) => exactKeys(pl, ["shopId", "itemId"]) && str(pl.shopId, 20) && str(pl.itemId),
  "shop.sell": (pl) => exactKeys(pl, ["shopId", "itemId"]) && str(pl.shopId, 20) && str(pl.itemId),
  "inventory.equip": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.unequip": (pl) => exactKeys(pl, ["slot"]) && str(pl.slot, 20),
  "inventory.use": (pl) => exactKeys(pl, ["itemId"]) && str(pl.itemId),
  "inventory.reroll": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.upgradeRarity": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.borinUpgrade": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "talent.spend": (pl) => exactKeys(pl, ["talentId"]) && str(pl.talentId, 20),
  "loot.claim": (pl) => pl === undefined || exactKeys(pl, []),
  "ceremony.choose": (pl) => exactKeys(pl, ["classId"]) && str(pl.classId, 20),
  "campaign.aperto": (pl) => exactKeys(pl, ["enabled"]) && typeof pl.enabled === "boolean",
  "ngplus.request": (pl) => pl === undefined || exactKeys(pl, []),
  "ngplus.restore": (pl) => pl === undefined || exactKeys(pl, []),
  "ngplus.confirm": (pl) => pl === undefined || exactKeys(pl, []),
  "battle.choose": (pl) => optKeys(pl, ["battleId", "roundId", "action",
      "targetId", "allyId", "skill", "item", "confirm"]) &&
    typeof pl.battleId === "string" && Number.isInteger(pl.roundId) &&
    COOP_ACTIONS.includes(pl.action) &&
    (pl.targetId === undefined || typeof pl.targetId === "string") &&
    (pl.allyId === undefined || typeof pl.allyId === "string") &&
    (pl.skill === undefined || typeof pl.skill === "string") &&
    (pl.item === undefined || typeof pl.item === "string") &&
    (pl.confirm === undefined || typeof pl.confirm === "boolean"),
  "battle.swap": (pl) => exactKeys(pl, ["battleId", "roundId"]) &&
    typeof pl.battleId === "string" && Number.isInteger(pl.roundId),
};
// Exigem exploração ativa (não lobby/pausa/encontro):
const EXPLORE_COMMANDS = new Set(["explore.move", "travel.request", "travel.confirm",
  "npc.interact", "explore.interact", "shop.buy", "shop.sell", "inventory.equip",
  "inventory.unequip", "inventory.use", "inventory.reroll",
  "inventory.upgradeRarity", "inventory.borinUpgrade", "talent.spend",
  "loot.claim", "ceremony.choose", "campaign.aperto", "ngplus.request",
  "ngplus.restore", "ngplus.confirm"]);
const NEEDS_WORLD = new Set([...EXPLORE_COMMANDS, "explore.ping", "battle.choose", "battle.swap"]);
const NEEDS_PRESENCE_EXPLORE = new Set(["explore.move", "travel.request",
  "travel.confirm", "npc.interact", "explore.interact", "shop.buy", "shop.sell",
  "inventory.borinUpgrade", "loot.claim", "ceremony.choose"]);

function nearNpc(state, player, npcId) {
  const npc = npcsOfRegion(state.world.region, WORLD).find((n) => n.id === npcId);
  return npc && manhattan(player.pos, npc) <= 1 ? npc : null;
}
function startEncounter(state, spec, triggeredBy, events, nextRevision, now, rng) {
  const world = state.world;
  const encId = "enc-" + nextRevision;
  for (const p of bySlot(state)) refreshPlayer(p, { preserveCurrent: true });
  world.encounter = {
    id: encId, enemy: spec.foes[0].key, region: world.region,
    encounterId: spec.encounterId || null, markPrefix: spec.markPrefix || null,
    classNestCredit: spec.classNestCredit || [],
    tile: null, triggeredBy: triggeredBy || null, fixture: !!spec.fixture,
    participants: bySlot(state).map((p) => p.id),
    phase: "PLAN", resolver2P: true, startedRevision: nextRevision,
    battle: createCoopBattle({ id: encId, chapter: spec.chapter || 1,
      region: world.region, foes: spec.foes, players: bySlot(state), rng,
      fixture: !!spec.fixture, encounterId: spec.encounterId || null,
      markPrefix: spec.markPrefix || null,
      ngPlusTier: spec.fixture ? 0 : (world.ngPlusTier || 0),
      now, eliteRoll: !spec.fixture }),
  };
  world.travel = null; world.dialogue = null;
  state.phase = "encounter";
  events.push({ type: "encounter.started", encounterId: spec.encounterId || null,
    enemy: spec.foes[0].key, region: world.region });
  return world.encounter;
}

/**
 * Aplica comando autoritativo. Rejeição não muta estado nem consome
 * RNG (o hospedeiro executa sobre clone e só confirma ao persistir);
 * duplicado devolve o recibo original.
 */
export function applyCommand(state, cmd, now = Date.now()) {
  if (!cmd || typeof cmd.id !== "string" || !cmd.id || cmd.id.length > 128)
    return err("comando sem id válido");
  const fp = fingerprintOf(cmd);
  const prior = state.receipts[cmd.id];
  if (prior) {
    if (prior.fingerprint !== fp) return err("id reutilizado com payload diferente");
    return { ...prior.result, duplicate: true };
  }
  const player = typeof cmd.actorId === "string" ? state.players[cmd.actorId] : null;
  if (!player) return err("ator desconhecido");
  if (!SCHEMAS[cmd.type] || !SCHEMAS[cmd.type](cmd.payload)) return err("schema inválido");
  const battleCtxOk = (cmd.type === "battle.choose" || cmd.type === "battle.swap") &&
    state.world.encounter?.battle &&
    cmd.payload.battleId === state.world.encounter.id &&
    cmd.payload.roundId === state.world.encounter.battle.round &&
    state.world.encounter.battle.phase === "PLAN";
  if (!Number.isInteger(cmd.revision) ||
      (cmd.revision !== state.revision && !battleCtxOk))
    return err("revisão obsoleta: " + state.revision);
  if (!player.connected) return err("jogador desconectado");
  if (EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active")
    return err(state.phase === "encounter"
      ? "encontro ativo: campanha aguarda o fim da batalha"
      : "sessão não ativa (" + state.phase + ")");
  if (!EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active" && state.phase !== "encounter")
    return err("sessão não ativa (" + state.phase + ")");
  if (NEEDS_WORLD.has(cmd.type) && (!WORLD || !getSoloData()))
    return err("dados de mundo/campanha não carregados no servidor");
  if (NEEDS_PRESENCE_EXPLORE.has(cmd.type) && player.presence !== "explore")
    return err("jogador no menu (presence.set explore para agir)");

  const pl = cmd.payload || {};
  const world = state.world;
  const events = [];
  const nextRevision = state.revision + 1;
  const rng = GameRng.deserialize(state.rng);
  let rngUsed = false;
  const finish = () => {
    if (rngUsed) state.rng = rng.serialize();
    state.revision = nextRevision;
    const result = { ok: true, commandId: cmd.id, revision: state.revision, events };
    state.receipts[cmd.id] = { fingerprint: fp, result };
    return result;
  };

  if (cmd.type === "battle.choose" || cmd.type === "battle.swap") {
    const enc = world.encounter;
    if (state.phase !== "encounter" || !enc?.battle) return err("sem batalha ativa");
    if (pl.battleId !== enc.id) return err("battleId divergente");
    if (pl.roundId !== enc.battle.round) return err("roundId divergente");
    if (cmd.type === "battle.swap") {
      const swapped = swapCoopWeapon(enc.battle, player.id);
      if (!swapped.ok) return err(swapped.error);
      events.push({ type: "battle.weapon_swapped", playerId: player.id,
        weaponType: swapped.weaponType });
      return finish();
    }
    const chosen = chooseCoopAction(enc.battle, player.id, pl);
    if (!chosen.ok) return err(chosen.error);
    events.push({ type: "battle.choice", playerId: player.id,
      action: pl.action, confirmed: !!pl.confirm, round: enc.battle.round });
    if (coopReadyToResolve(enc.battle)) {
      rngUsed = true;
      const resolved = resolveCoopRound(enc.battle, rng, now);
      if (!resolved.ok) return err(resolved.error);
      events.push(...resolved.events);
      if (["won", "lost", "fled"].includes(enc.battle.phase)) {
        const outcome = enc.battle.phase;
        const settlement = settleCoopBattle(enc.battle, bySlot(state), world, rng,
          { pools: lootPools(), grantLoot: grantLootDecision });
        events.push({ type: "battle.settled", outcome,
          encounterId: enc.encounterId || null, perPlayer: settlement.perPlayer });
        world.lastBattle = { outcome, encounterId: enc.encounterId || null,
          revision: nextRevision };
        if (outcome === "won") applyEncounterVictory(state, enc, events);
        for (const p of bySlot(state)) refreshPlayer(p, { preserveCurrent: true });
        finishEncounter(state, outcome, events);
      }
    }
    return finish();
  }
  if (cmd.type === "presence.set") {
    player.presence = pl.presence;
    events.push({ type: "presence.changed", playerId: player.id, presence: pl.presence });
    return finish();
  }
  if (cmd.type === "explore.ping") {
    if (pl.x < 0 || pl.y < 0 || pl.x >= WORLD.cols || pl.y >= WORLD.rows)
      return err("ping fora do mapa");
    world.ping = { x: pl.x, y: pl.y, by: player.id, revision: nextRevision };
    events.push({ type: "explore.pinged", ping: { ...world.ping } });
    return finish();
  }
  if (cmd.type === "npc.interact") {
    const npc = npcsOfRegion(world.region, WORLD).find((n) => n.id === pl.npcId);
    if (!npc) return err("NPC inexistente nesta região");
    if (manhattan(player.pos, npc) > 1) return err("longe demais do NPC");
    const r = interactNpc(state, player, npc, pl.choice, events);
    if (r.error) return err(r.error);
    world.dialogue.revision = nextRevision;
    events.push({ type: "npc.dialogue", dialogue: structuredClone(world.dialogue) });
    return finish();
  }
  if (cmd.type === "explore.interact") {
    // Encontro fixo real (Rei/Malachar/ninhos/Minas) por alvo.
    const encTiles = [];
    if (pl.targetId === "rei") encTiles.push(WORLD.king);
    else if (pl.targetId === "malachar") encTiles.push(WORLD.fortalezaGate);
    else {
      const solo = getSoloData();
      const costa = solo.costaEncounters[pl.targetId];
      const minas = solo.minasEncounters[pl.targetId];
      if (costa && world.region === WORLD.costaId) encTiles.push({ x: costa.x, y: costa.y });
      if (minas && (world.region === WORLD.minasId || world.region === WORLD.coracaoId)) {
        encTiles.push({ x: minas.x, y: minas.y });
        for (const f of minas.foes)
          if (Number.isInteger(f.x)) encTiles.push({ x: f.x, y: f.y });
      }
    }
    if (pl.targetId === "malachar")
      return err("a Fortaleza pede travessia com confirmação dos dois (travel.request fortaleza)");
    if (encTiles.length) {
      if (!encTiles.some((t) => manhattan(player.pos, t) <= 1))
        return err("longe demais do encontro");
      const spec = fixedEncounterSpec(state, player, pl.targetId, WORLD);
      if (spec.error) return err(spec.error);
      if (spec.dialogue) {
        world.dialogue = { ...spec.dialogue, revision: nextRevision };
        events.push({ type: "npc.dialogue", dialogue: structuredClone(world.dialogue) });
        return finish();
      }
      rngUsed = true;
      startEncounter(state, spec, player.id, events, nextRevision, now, rng);
      return finish();
    }
    const points = pointsOfRegion(world.region, WORLD)
      .filter((pt) => pt.id === pl.targetId &&
        (pl.index === undefined || pt.index === pl.index));
    if (!points.length) return err("alvo inexistente nesta região");
    const target = points.find((pt) => manhattan(player.pos, pt) <= 1);
    if (!target) return err("longe demais do alvo");
    const gate = gateInteract(state, player, target, events);
    const r = gate || interactPoint(state, player, target, events, WORLD);
    if (r.error) return err(r.error);
    if (r.moveTo) {
      if (isBlocked(state, r.moveTo.x, r.moveTo.y))
        return err("destino do portão/escada bloqueado");
      player.pos = { x: r.moveTo.x, y: r.moveTo.y };
      player.dir = r.moveTo.dir || player.dir;
      player.lastMoveAt = null;
      world.grace = Math.max(world.grace, 3);
      events.push({ type: "player.moved", playerId: player.id,
        pos: { ...player.pos }, dir: player.dir, via: target.id });
    }
    if (r.dialogue) {
      world.dialogue.revision = nextRevision;
      events.push({ type: "npc.dialogue", dialogue: structuredClone(world.dialogue) });
    }
    return finish();
  }
  if (cmd.type === "travel.request") {
    if (world.travel) return err("travessia já aguardando confirmação");
    const route = travelRoutes(state, WORLD)
      .find((r) => r.from === world.region && r.to === pl.to);
    if (!route) return err("rota indisponível: " + world.region + " → " + pl.to);
    if (manhattan(player.pos, route.portal) > 1) return err("longe do portal");
    const gateError = route.gate ? route.gate() : null;
    if (gateError) return err(gateError);
    world.travel = { from: world.region, to: pl.to, region: routeRegion(route),
      portal: route.portal, spawns: route.spawns, dir: route.dir,
      requestedBy: player.id, confirmations: [player.id], revision: nextRevision };
    events.push({ type: "travel.requested", travel: structuredClone(world.travel) });
    return finish();
  }
  if (cmd.type === "travel.confirm") {
    const travel = world.travel;
    if (!travel) return err("nenhuma travessia aguardando confirmação");
    if (travel.confirmations.includes(player.id))
      return err("já confirmou; aguardando o companheiro");
    const requester = state.players[travel.requestedBy];
    if (!requester || manhattan(requester.pos, travel.portal) > 1)
      return err("quem pediu saiu de perto do portal");
    const route = travelRoutes(state, WORLD)
      .find((r) => r.from === world.region && r.to === travel.to);
    if (!route) return err("rota não existe mais a partir daqui");
    const gateError = route.gate ? route.gate() : null;
    if (gateError) return err(gateError);
    world.travel = null;
    if (travel.to === "fortaleza") {
      const spec = fixedEncounterSpec(state, requester, "malachar", WORLD);
      if (spec.error) return err(spec.error);
      if (spec.dialogue) {
        world.dialogue = { ...spec.dialogue, revision: nextRevision };
        events.push({ type: "npc.dialogue", dialogue: structuredClone(world.dialogue) });
        return finish();
      }
      rngUsed = true;
      startEncounter(state, spec, requester.id, events, nextRevision, now, rng);
      return finish();
    }
    const from = world.region;
    world.region = travel.region;
    world.dialogue = null; world.ping = null; world.grace = GRACE_STEPS;
    if (route.onArrive) route.onArrive(state);
    for (const p of bySlot(state)) {
      const s = travel.spawns[p.slot];
      p.pos = { x: s.x, y: s.y }; p.dir = travel.dir; p.lastMoveAt = null;
      if (from === "vila" && world.region !== "vila") p.ceremonyLeftVillage = true;
    }
    events.push({ type: "travel.completed", from, to: travel.to,
      region: world.region,
      positions: Object.fromEntries(bySlot(state).map((p) => [p.id, { ...p.pos, dir: p.dir }])) });
    return finish();
  }
  if (cmd.type === "explore.move") {
    const nx = player.pos.x + pl.dx, ny = player.pos.y + pl.dy;
    if (isBlocked(state, nx, ny)) return err("caminho bloqueado");
    if (player.lastMoveAt !== null && now - player.lastMoveAt < MOVE_RATE_MS)
      return err("movimento rápido demais (rate limit " + MOVE_RATE_MS + "ms)");
    player.pos = { x: nx, y: ny };
    player.dir = pl.dx < 0 ? "left" : pl.dx > 0 ? "right" : pl.dy < 0 ? "up" : "down";
    player.lastMoveAt = now;
    world.steps = (world.steps || 0) + 1; // relógio de fase do servidor
    if (world.region === "vila" && ny < 12) player.ceremonyLeftVillage = true;
    const tile = tileAt(world.region, nx, ny);
    events.push({ type: "player.moved", playerId: player.id,
      pos: { ...player.pos }, dir: player.dir, tile, dayPhase: phaseOf(state) });
    // Frequência da dupla sem dobrar: taxa por passo = metade da solo
    // (dois heróis andando geram, em expectativa, o ritmo de um solo).
    // Vila grama f: Dia/Entardecer 16%→8%, Noite 24%→12%; Cripta c 15%→7,5%.
    if (world.grace > 0) world.grace--;
    else if ((world.region === "vila" && tile === "f") ||
             (world.region === "cripta" && tile === "c")) {
      rngUsed = true;
      const rate = world.region === "cripta" ? 0.075
        : phaseOf(state) === "Noite" ? 0.12 : 0.08;
      if (rng.next("encounters") < rate) {
        const r = rng.next("encounters");
        const enemy = world.region === "cripta"
          ? (r < 0.38 ? "bat" : r < 0.72 ? "spider" : "golem")
          : phaseOf(state) === "Noite"
            ? (r < 0.3 ? "wolf" : r < 0.55 ? "goblin" : r < 0.8 ? "skeleton" : "wolf")
            : (r < 0.45 ? "slime" : r < 0.82 ? "goblin"
              : (player.level >= 2 ? "skeleton" : "wolf"));
        startEncounter(state, { chapter: 1, foes: [{ key: enemy }] },
          player.id, events, nextRevision, now, rng);
      }
    }
    return finish();
  }
  if (cmd.type === "shop.buy" || cmd.type === "shop.sell") {
    const npcId = pl.shopId === "borin" ? "borin" : pl.shopId === "tomas" ? "tomas" : null;
    if (!npcId) return err("loja desconhecida");
    if (pl.shopId === "borin" && world.region !== "vila")
      return err("a loja do Borin fica em Pedraverde");
    if (pl.shopId === "tomas" && world.region !== WORLD.costaId)
      return err("a banca do Tomas fica na Costa");
    if (!nearNpc(state, player, npcId)) return err("longe demais do lojista");
    const r = cmd.type === "shop.buy"
      ? shopBuy(state, player, pl.shopId, pl.itemId, events)
      : shopSell(state, player, pl.shopId, pl.itemId, events);
    if (r.error) return err(r.error);
    return finish();
  }
  if (cmd.type === "inventory.equip" || cmd.type === "inventory.unequip" ||
      cmd.type === "inventory.use" || cmd.type === "inventory.reroll" ||
      cmd.type === "inventory.upgradeRarity" || cmd.type === "inventory.borinUpgrade" ||
      cmd.type === "talent.spend" || cmd.type === "loot.claim" ||
      cmd.type === "ceremony.choose" || cmd.type === "campaign.aperto") {
    let r;
    if (cmd.type === "inventory.equip") r = inventoryEquip(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.unequip") r = inventoryUnequip(state, player, pl.slot, events);
    else if (cmd.type === "inventory.use") r = inventoryUse(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.reroll") { rngUsed = true; r = inventoryReroll(state, player, pl.itemId, rng, events); }
    else if (cmd.type === "inventory.upgradeRarity") r = inventoryUpgradeRarity(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.borinUpgrade") {
      if (world.region !== "vila" || !nearNpc(state, player, "borin"))
        return err("o reforço é com Borin, em Pedraverde");
      r = inventoryBorinUpgrade(state, player, pl.itemId, events);
    } else if (cmd.type === "talent.spend") r = talentSpend(state, player, pl.talentId, events);
    else if (cmd.type === "loot.claim") {
      const near = ["maren", "tomas", "brann"].some((id) => nearNpc(state, player, id));
      if (!near) return err("resgate com Maren, Tomas ou Brann");
      r = claimPendingLoot(player);
      if (r.ok) events.push({ type: "loot.claimed", playerId: player.id, claimed: r.claimed });
    } else if (cmd.type === "ceremony.choose") {
      if (!nearNpc(state, player, "anciao"))
        return err("a cerimônia é com Eldrin, em Pedraverde");
      r = chooseCeremony(state, player, pl.classId, events);
    } else {
      player.desafioAperto = pl.enabled;
      events.push({ type: "campaign.aperto", playerId: player.id, enabled: pl.enabled });
      r = { ok: true };
    }
    if (r.error) return err(r.error);
    return finish();
  }
  if (cmd.type === "ngplus.request" || cmd.type === "ngplus.restore" ||
      cmd.type === "ngplus.confirm") {
    if (cmd.type === "ngplus.confirm") {
      const pending = world.ngPlusPending;
      if (!pending) return err("nenhum NG+/restore aguardando confirmação");
      if (pending.confirmations.includes(player.id))
        return err("já confirmou; aguardando o companheiro");
      if (pending.action === "ngplus") {
        const blockers = ngPlusBlockers(state);
        if (blockers.length) return err("NG+ bloqueado: " + blockers.join("; "));
        world.ngPlusPending = null; world.dialogue = null;
        const r = applyNgPlus(state, WORLD, events);
        if (r.error) return err(r.error);
      } else {
        world.ngPlusPending = null; world.dialogue = null;
        const r = restoreCheckpoint(state, events);
        if (r.error) return err(r.error);
      }
      return finish();
    }
    if (world.ngPlusPending) return err("já há NG+/restore aguardando confirmação");
    if (cmd.type === "ngplus.request") {
      const blockers = ngPlusBlockers(state);
      if (blockers.length) return err("NG+ bloqueado: " + blockers.join("; "));
    } else if (!state.checkpoint) {
      return err("nenhum checkpoint de NG+ para restaurar");
    }
    world.ngPlusPending = { action: cmd.type === "ngplus.request" ? "ngplus" : "restore",
      requestedBy: player.id, confirmations: [player.id], revision: nextRevision };
    events.push({ type: "campaign.ngplus_requested",
      pending: structuredClone(world.ngPlusPending) });
    return finish();
  }
  return err("comando desconhecido");
}

function finishEncounter(state, outcome, events) {
  const world = state.world;
  world.encounter = null;
  world.grace = GRACE_STEPS;
  if (outcome === "lost") {
    world.region = "vila";
    for (const p of bySlot(state)) {
      const s = SPAWNS.vila[p.slot];
      p.pos = { x: s.x, y: s.y }; p.dir = s.dir; p.lastMoveAt = null;
      refreshPlayer(p, { preserveCurrent: true });
      p.hp = Math.max(1, Math.round((p.maxHp || 32) * 0.25));
    }
    events.push({ type: "party.returned", region: "vila" });
  }
  state.phase = Object.values(state.players).some((p) => !p.connected)
    ? "paused" : "active";
}

/**
 * Fixture declarada (testes/dev, não exposta via HTTP): encontro
 * controlado para simulações. Paga recompensa de teste, mas NÃO marca
 * progressão de campanha (flags/fragmentos/quests).
 */
export function startFixtureEncounter(state, { foes, chapter, region } = {}) {
  if (state.world.encounter) return err("encontro já ativo");
  if (!Array.isArray(foes) || !foes.length) return err("fixture sem inimigos");
  const rng = GameRng.deserialize(state.rng);
  const events = [];
  const enc = startEncounter(state,
    { foes, chapter: chapter || state.world.chapter || 1, fixture: true },
    null, events, state.revision + 1, null, rng);
  if (region) { enc.region = region; enc.battle.region = region; }
  state.rng = rng.serialize();
  state.revision++;
  return { ok: true, encounterId: enc.id, revision: state.revision };
}

export function snapshot(state) {
  // RNG, recibos, hashes e checkpoint completo nunca saem do servidor.
  const { receipts, rng, checkpoint, ...rest } = state;
  const players = {};
  for (const [id, p] of Object.entries(state.players)) {
    const { tokenHash, recoveryHash, ...pub } = p;
    players[id] = pub;
  }
  const world = { ...state.world, dayPhase: phaseOf(state) };
  return { ...rest, world, players,
    checkpoint: checkpoint
      ? { available: true, tier: checkpoint.world?.ngPlusTier ?? null,
          revision: checkpoint.revision ?? null }
      : { available: false },
    campaign: getSoloData() ? {
      shops: { borin: shopOffers(state, "borin"), tomas: shopOffers(state, "tomas") },
      sell: getSoloData().costaSell, talents: getSoloData().talents,
      ngPlusBlockers: ngPlusBlockers(state),
    } : null,
    invite: state.invite
      ? { used: state.invite.used, expiresAt: state.invite.expiresAt } : null };
}
export { mark };
