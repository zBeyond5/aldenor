// Lógica autoritativa da campanha cooperativa (pura, sem DOM/transporte).
// Usada pelo servidor Node local e pelo Durable Object (worker.js).
//
// Missão 02 — exploração cooperativa sobre os mapas reais do jogo solo.
// Os dados de mundo NÃO são copiados para cá: parseWorldData() extrai as
// declarações literais de src/game/00-mapas-e-sprites.js (MAP..MAP5,
// HOUSES, NPCS, CHEST, CRYPT_DOOR, MUSHROOMS, COSTA_NPCS, MINAS_NPCS,
// pontos fixos etc.) com um parser de literais próprio (sem eval), e o
// hospedeiro injeta o resultado via setWorldData() na inicialização
// (node-server.js lê o arquivo em runtime). Sem dados injetados, os
// comandos de exploração são rejeitados — nunca inventam mapa.
import { GameRng } from "../core/rng.js";
import { createCoopBattle, chooseCoopAction, coopReadyToResolve,
  resolveCoopRound, settleCoopBattle, COOP_ACTIONS, coopHeroStats } from "../core/coop-combat.js";
import { CLASSES } from "../core/classes.js";

export const PROTOCOL_VERSION = 1;
export const MOVE_RATE_MS = 120; // cadência mínima entre passos aceitos

/* ---------- Parser de literais do arquivo de mapas ---------- */
// Subconjunto de JS usado nas declarações de dados: arrays, objetos com
// chaves identificadoras, strings, números, booleanos, null e referências
// a constantes já parseadas (ex.: map: MINAS_MAP_ID em MINAS_POINTS).
function parseLiteral(src, pos, env) {
  let i = pos;
  const skip = () => {
    for (;;) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") i++; }
      else if (src.startsWith("/*", i)) { const e = src.indexOf("*/", i); if (e < 0) throw new Error("comentário não fechado"); i = e + 2; }
      else return;
    }
  };
  function value() {
    skip();
    const c = src[i];
    if (c === "[") {
      i++; const arr = [];
      for (;;) { skip(); if (src[i] === "]") { i++; return arr; }
        arr.push(value()); skip(); if (src[i] === ",") i++; }
    }
    if (c === "{") {
      i++; const obj = {};
      for (;;) { skip(); if (src[i] === "}") { i++; return obj; }
        let key;
        if (src[i] === '"' || src[i] === "'") key = value();
        else { const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i)); if (!m) throw new Error("chave inválida em " + i); key = m[0]; i += m[0].length; }
        skip(); if (src[i] !== ":") throw new Error("esperado ':' em " + i); i++;
        obj[key] = value(); skip(); if (src[i] === ",") i++; }
    }
    if (c === '"' || c === "'") {
      const quote = c; let j = i + 1;
      while (j < src.length && src[j] !== quote) { if (src[j] === "\\") j++; j++; }
      if (j >= src.length) throw new Error("string não fechada em " + i);
      const raw = src.slice(i, j + 1); i = j + 1;
      return quote === '"' ? JSON.parse(raw) : raw.slice(1, -1).replace(/\\'/g, "'");
    }
    const num = /^-?\d+(\.\d+)?/.exec(src.slice(i));
    if (num && /[\d-]/.test(c)) { i += num[0].length; return Number(num[0]); }
    const id = /^[A-Za-z_$][\w$]*/.exec(src.slice(i));
    if (id) {
      i += id[0].length;
      if (id[0] === "true") return true;
      if (id[0] === "false") return false;
      if (id[0] === "null") return null;
      if (id[0] in env) return env[id[0]];
      throw new Error("identificador desconhecido nos dados de mapa: " + id[0]);
    }
    throw new Error("literal inesperado em " + i + ": " + src.slice(i, i + 20));
  }
  return value();
}

function extractVar(src, name, env) {
  const m = new RegExp("\\bvar\\s+" + name + "\\s*=").exec(src);
  if (!m) throw new Error("declaração não encontrada no arquivo de mapas: " + name);
  return parseLiteral(src, m.index + m[0].length, env);
}

/** Extrai e valida os dados reais de mundo do texto de 00-mapas-e-sprites.js. */
export function parseWorldData(src) {
  if (typeof src !== "string" || !src) throw new Error("fonte de mapas vazia");
  const colsM = /\bCOLS\s*=\s*(\d+)/.exec(src), rowsM = /\bROWS\s*=\s*(\d+)/.exec(src);
  if (!colsM || !rowsM) throw new Error("COLS/ROWS não encontrados no arquivo de mapas");
  const cols = Number(colsM[1]), rows = Number(rowsM[1]);
  const env = {};
  for (const name of ["COSTA_MAP_ID", "MINAS_MAP_ID", "CORACAO_MAP_ID"]) env[name] = extractVar(src, name, env);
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
  data.regions = {
    vila: { id: "vila", map: data.MAP, npcs: data.NPCS },
    cripta: { id: "cripta", map: data.MAP2, npcs: [] },
    [env.COSTA_MAP_ID]: { id: env.COSTA_MAP_ID, map: data.MAP3, npcs: data.COSTA_NPCS },
    [env.MINAS_MAP_ID]: { id: env.MINAS_MAP_ID, map: data.MAP4, npcs: data.MINAS_NPCS },
    [env.CORACAO_MAP_ID]: { id: env.CORACAO_MAP_ID, map: data.MAP5, npcs: [] },
  };
  data.costaId = env.COSTA_MAP_ID; data.minasId = env.MINAS_MAP_ID; data.coracaoId = env.CORACAO_MAP_ID;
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
 * Réplica das regras de isBlocked (src/game/15-movimento-e-interacao.js)
 * sobre os dados parseados. Diferenças declaradas: entidades de encontro
 * fixo da Costa/Minas (costaEncounterAt/minasEncounterAt) vivem fora do
 * arquivo de mapas e ainda não bloqueiam no servidor; companheiros nunca
 * colidem entre si (decisão coop).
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
export const isBlocked = (state, x, y) => isBlockedIn(state.world.region, x, y, state.world.flags);

/* ---------- Estado da campanha ---------- */
// Spawns reais do solo: Pedraverde (5,17) dir down (06-estado), segundo
// herói ao lado (6,17); Cripta (15,17) dir up (enterCrypt), segundo (16,17).
// Retorno da Cripta pousa à esquerda do mausoléu (exitCrypt): CRYPT_DOOR-1,
// segundo herói um tile a mais a oeste.
const SPAWNS = {
  vila: [{ x: 5, y: 17, dir: "down" }, { x: 6, y: 17, dir: "down" }],
  cripta: [{ x: 15, y: 17, dir: "up" }, { x: 16, y: 17, dir: "up" }],
};
const TUNICS = ["#364B5B", "#69547C"]; // placeholder de aparência por slot
const GRACE_STEPS = 5; // como enterCrypt/exitCrypt do solo

function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
}
export const fingerprintOf = (cmd) => canonical([cmd.actorId, cmd.type, cmd.payload || null]);

export function newCampaign(id, seed) {
  return {
    coopVersion: 1, id, revision: 0, phase: "lobby",
    world: {
      region: "vila", flags: {}, fragments: [], chapter: 1,
      travel: null, encounter: null, dialogue: null, ping: null, grace: GRACE_STEPS,
    },
    players: {}, invite: null, receipts: {},
    rng: new GameRng(seed >>> 0).serialize(),
  };
}

/** Completa campos novos em estados persistidos por versões anteriores. */
export function normalizeState(state) {
  const w = state.world || (state.world = {});
  if (w.region === "pedraverde" || !w.region) w.region = "vila";
  w.flags = w.flags || {}; w.fragments = w.fragments || [];
  if (!Number.isInteger(w.chapter)) w.chapter = 1;
  for (const k of ["travel", "encounter", "dialogue", "ping"]) if (!(k in w)) w[k] = null;
  if (!Number.isInteger(w.grace)) w.grace = GRACE_STEPS;
  Object.values(state.players || {}).forEach((p, i) => {
    if (!Number.isInteger(p.slot)) p.slot = i;
    if (!p.pos) p.pos = { x: SPAWNS.vila[p.slot].x, y: SPAWNS.vila[p.slot].y };
    if (!p.dir) p.dir = "down";
    if (!p.appearance) p.appearance = { tunic: TUNICS[p.slot] || TUNICS[0] };
    if (!p.presence) p.presence = "explore";
    if (!("lastMoveAt" in p)) p.lastMoveAt = null;
    // Missão 03: estado individual completo (classe/atributos/consumíveis)
    if (!CLASSES.some((c) => c.id === p.classId)) p.classId = "cavaleiro";
    p.level = p.level || 1; p.xp = p.xp || 0;
    p.atk = p.atk ?? 7; p.def = p.def ?? 2;
    p.baseMaxHp = p.baseMaxHp ?? p.maxHp ?? 32;
    p.baseMaxMp = p.baseMaxMp ?? p.maxMp ?? 10;
    p.potions = p.potions ?? 2; p.essences = p.essences ?? 1; p.elixirs = p.elixirs ?? 0;
    p.inventory = p.inventory || []; p.bag = p.bag || {};
    p.pity = p.pity && p.pity.sinceRare !== undefined ? p.pity
      : { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 };
    p.obtained = p.obtained || {}; p.nextItemId = p.nextItemId || 1;
    p.fragments = p.fragments || 0; p.talentPts = p.talentPts || 0;
    if (!("pendingLoot" in p)) p.pendingLoot = null;
    p.pendingLootQueue = p.pendingLootQueue || [];
  });
  if (w.encounter && state.phase === "active") state.phase = "encounter";
  return state;
}

const err = (error) => ({ ok: false, error });
const playerCount = (s) => Object.keys(s.players).length;
const bySlot = (s) => Object.values(s.players).sort((a, b) => a.slot - b.slot);

export function addPlayer(state, { playerId, name, tokenHash, recoveryHash, classId, appearance }) {
  if (playerCount(state) >= 2) return err("campanha cheia (dupla privada)");
  if (state.players[playerId]) return err("jogador já existe");
  const slot = playerCount(state);
  const spawn = SPAWNS.vila[slot];
  state.players[playerId] = {
    id: playerId, slot, name: String(name || "Herói").slice(0, 24), ready: false, connected: true,
    tokenHash, recoveryHash, pos: { x: spawn.x, y: spawn.y }, dir: spawn.dir,
    appearance: appearance && typeof appearance === "object" ? appearance : { tunic: TUNICS[slot] },
    presence: "explore", lastMoveAt: null,
    classId: CLASSES.some((c) => c.id === classId) ? classId : "cavaleiro",
    level: 1, xp: 0, atk: 7, def: 2, baseMaxHp: 32, baseMaxMp: 10,
    hp: 32, maxHp: 32, mp: 10, maxMp: 10, gold: 20, inventory: [], bag: {},
    potions: 2, essences: 1, elixirs: 0, talentPts: 0, fragments: 0,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
    obtained: {}, nextItemId: 1, pendingLoot: null, pendingLootQueue: [],
  };
  const st = coopHeroStats(state.players[playerId]);
  state.players[playerId].maxHp = st.maxHp; state.players[playerId].hp = st.maxHp;
  state.players[playerId].maxMp = st.maxMp; state.players[playerId].mp = st.maxMp;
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
  // Desconexão pausa qualquer fase jogável; reconexão retoma onde estava
  // (inclusive encontro ativo, que continua o mesmo).
  state.phase = ps.some((p) => !p.connected) ? "paused"
    : state.world.encounter ? "encounter" : "active";
}

export function setReady(state, playerId) {
  const p = state.players[playerId];
  if (!p) return err("jogador desconhecido");
  p.ready = true; state.revision++; refreshPhase(state);
  return { ok: true, revision: state.revision, phase: state.phase };
}
export function setConnected(state, playerId, connected) {
  const p = state.players[playerId];
  if (!p) return err("jogador desconhecido");
  p.connected = connected; refreshPhase(state);
  return { ok: true, phase: state.phase };
}

/* ---------- Comandos ---------- */
const exactKeys = (pl, keys) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
  Object.keys(pl).length === keys.length && keys.every((k) => k in pl);
const SCHEMAS = {
  "explore.move": (pl) => exactKeys(pl, ["dx", "dy"]) && Number.isInteger(pl.dx) &&
    Number.isInteger(pl.dy) && Math.abs(pl.dx) + Math.abs(pl.dy) === 1,
  "travel.request": (pl) => exactKeys(pl, ["to"]) && (pl.to === "vila" || pl.to === "cripta"),
  "travel.confirm": (pl) => pl === undefined || exactKeys(pl, []),
  "npc.interact": (pl) => exactKeys(pl, ["npcId"]) && typeof pl.npcId === "string" &&
    pl.npcId.length >= 1 && pl.npcId.length <= 40,
  "explore.ping": (pl) => exactKeys(pl, ["x", "y"]) && Number.isInteger(pl.x) && Number.isInteger(pl.y),
  "presence.set": (pl) => exactKeys(pl, ["presence"]) &&
    (pl.presence === "menu" || pl.presence === "explore"),
  // Missão 03: escolha de PLAN (battleId/roundId travam o contexto)
  "battle.choose": (pl) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
    Object.keys(pl).every((k) => ["battleId", "roundId", "action", "targetId",
      "allyId", "skill", "item", "confirm"].includes(k)) &&
    typeof pl.battleId === "string" && Number.isInteger(pl.roundId) &&
    COOP_ACTIONS.includes(pl.action) &&
    (pl.targetId === undefined || typeof pl.targetId === "string") &&
    (pl.allyId === undefined || typeof pl.allyId === "string") &&
    (pl.skill === undefined || typeof pl.skill === "string") &&
    (pl.item === undefined || typeof pl.item === "string") &&
    (pl.confirm === undefined || typeof pl.confirm === "boolean"),
};
// Comandos que exigem o mundo jogável (não lobby/pausa/encontro):
const EXPLORE_COMMANDS = new Set(["explore.move", "travel.request", "travel.confirm", "npc.interact"]);
const NEEDS_WORLD = new Set(["explore.move", "travel.request", "travel.confirm", "npc.interact", "explore.ping"]);
const NEEDS_PRESENCE_EXPLORE = new Set(["explore.move", "travel.request", "travel.confirm", "npc.interact"]);

const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// Portal da região atual: mausoléu (vila) ou tile X de saída (cripta).
const portalOf = (region) => region === "vila" ? WORLD.CRYPT_DOOR
  : region === "cripta" ? WORLD.cryptExit : null;
const nearPortal = (state, player) => {
  const portal = portalOf(state.world.region);
  return !!portal && manhattan(player.pos, portal) <= 1;
};

/**
 * Aplica comando autoritativo. `now` é o relógio injetado pelo hospedeiro
 * (ms); só o rate limit de movimento o usa. Rejeição não muta o estado
 * nem consome RNG; duplicado devolve o recibo original.
 */
export function applyCommand(state, cmd, now = Date.now()) {
  if (!cmd || typeof cmd.id !== "string" || !cmd.id || cmd.id.length > 128) return err("comando sem id válido");
  const fp = fingerprintOf(cmd);
  const prior = state.receipts[cmd.id];
  if (prior) {
    if (prior.fingerprint !== fp) return err("id reutilizado com payload diferente");
    return { ...prior.result, duplicate: true };
  }
  const player = typeof cmd.actorId === "string" ? state.players[cmd.actorId] : null;
  if (!player) return err("ator desconhecido");
  if (!SCHEMAS[cmd.type] || !SCHEMAS[cmd.type](cmd.payload)) return err("schema inválido");
  // battle.choose simultâneo: revisão global defasada não bloqueia se
  // battleId/roundId ainda são o contexto atual (revalidação segura;
  // ID/recibo preservados na retransmissão).
  const battleCtxOk = cmd.type === "battle.choose" && state.world.encounter?.battle &&
    cmd.payload.battleId === state.world.encounter.id &&
    cmd.payload.roundId === state.world.encounter.battle.round &&
    state.world.encounter.battle.phase === "PLAN";
  if (!Number.isInteger(cmd.revision) ||
      (cmd.revision !== state.revision && !battleCtxOk))
    return err("revisão obsoleta: " + state.revision);
  if (!player.connected) return err("jogador desconectado");
  if (EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active")
    return err(state.phase === "encounter"
      ? "encontro ativo: exploração aguarda o fim da batalha" : "sessão não ativa (" + state.phase + ")");
  if (!EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active" && state.phase !== "encounter")
    return err("sessão não ativa (" + state.phase + ")");
  if (NEEDS_WORLD.has(cmd.type) && !WORLD) return err("dados de mundo não carregados no servidor");
  if (NEEDS_PRESENCE_EXPLORE.has(cmd.type) && player.presence !== "explore")
    return err("jogador no menu (presence.set explore para agir)");

  const pl = cmd.payload || {};
  const world = state.world;
  const events = [];
  const nextRevision = state.revision + 1;

  if (cmd.type === "battle.choose") {
    const enc = world.encounter;
    if (state.phase !== "encounter" || !enc?.battle) return err("sem batalha ativa");
    if (pl.battleId !== enc.id) return err("battleId divergente");
    if (pl.roundId !== enc.battle.round) return err("roundId divergente");
    const chosen = chooseCoopAction(enc.battle, player.id, pl);
    if (!chosen.ok) return err(chosen.error);
    events.push({ type: "battle.choice", playerId: player.id,
      action: pl.action, confirmed: !!pl.confirm, round: enc.battle.round });
    if (coopReadyToResolve(enc.battle)) {
      const rng = GameRng.deserialize(state.rng);
      const resolved = resolveCoopRound(enc.battle, rng);
      if (!resolved.ok) return err(resolved.error);
      events.push(...resolved.events);
      if (["won", "lost", "fled"].includes(enc.battle.phase)) {
        const settlement = settleCoopBattle(enc.battle, bySlot(state), world, rng);
        events.push({ type: "battle.settled", outcome: enc.battle.phase,
          perPlayer: settlement.perPlayer });
        finishEncounter(state, enc.battle.phase, events);
      }
      state.rng = rng.serialize();
    }
  } else if (cmd.type === "presence.set") {
    player.presence = pl.presence;
    events.push({ type: "presence.changed", playerId: player.id, presence: pl.presence });
  } else if (cmd.type === "explore.ping") {
    if (pl.x < 0 || pl.y < 0 || pl.x >= WORLD.cols || pl.y >= WORLD.rows)
      return err("ping fora do mapa");
    world.ping = { x: pl.x, y: pl.y, by: player.id, revision: nextRevision };
    events.push({ type: "explore.pinged", ping: { ...world.ping } });
  } else if (cmd.type === "npc.interact") {
    const npc = (WORLD.regions[world.region]?.npcs || []).find((n) => n.id === pl.npcId);
    if (!npc) return err("NPC inexistente nesta região");
    if (manhattan(player.pos, npc) > 1) return err("longe demais do NPC");
    // Diálogo coletivo acompanhado: um por vez, visível aos dois no
    // snapshot; novo interagir (nova revisão) substitui o anterior.
    // Texto/efeitos do grafo solo são missão futura.
    world.dialogue = { npcId: npc.id, name: npc.name, region: world.region, startedBy: player.id, revision: nextRevision };
    events.push({ type: "npc.dialogue", dialogue: { ...world.dialogue } });
  } else if (cmd.type === "travel.request") {
    if (world.travel) return err("travessia já aguardando confirmação");
    if (pl.to === world.region) return err("já estão nesta região");
    if (!portalOf(world.region)) return err("rota indisponível a partir de " + world.region);
    if (!nearPortal(state, player)) return err("longe do portal (mausoléu/saída)");
    world.travel = { from: world.region, to: pl.to, requestedBy: player.id, confirmations: [player.id], revision: nextRevision };
    events.push({ type: "travel.requested", travel: { ...world.travel } });
  } else if (cmd.type === "travel.confirm") {
    const travel = world.travel;
    if (!travel) return err("nenhuma travessia aguardando confirmação");
    if (travel.confirmations.includes(player.id)) return err("já confirmou; aguardando o companheiro");
    const requester = state.players[travel.requestedBy];
    if (!requester || !nearPortal(state, requester))
      return err("quem pediu saiu de perto do portal");
    // Atômico: região, posições, direção e graça mudam juntos; diálogo e
    // ping da região anterior não atravessam.
    const from = world.region;
    world.region = travel.to;
    world.travel = null; world.dialogue = null; world.ping = null; world.grace = GRACE_STEPS;
    const spawns = travel.to === "cripta" ? SPAWNS.cripta
      : [{ x: WORLD.CRYPT_DOOR.x - 1, y: WORLD.CRYPT_DOOR.y, dir: "down" },
         { x: WORLD.CRYPT_DOOR.x - 2, y: WORLD.CRYPT_DOOR.y, dir: "down" }];
    for (const p of bySlot(state)) {
      const s = spawns[p.slot];
      p.pos = { x: s.x, y: s.y }; p.dir = s.dir; p.lastMoveAt = null;
    }
    events.push({ type: "travel.completed", from, to: travel.to, region: world.region,
      positions: Object.fromEntries(bySlot(state).map((p) => [p.id, { ...p.pos, dir: p.dir }])) });
  } else if (cmd.type === "explore.move") {
    const nx = player.pos.x + pl.dx, ny = player.pos.y + pl.dy;
    if (isBlocked(state, nx, ny)) return err("caminho bloqueado");
    if (player.lastMoveAt !== null && now - player.lastMoveAt < MOVE_RATE_MS)
      return err("movimento rápido demais (rate limit " + MOVE_RATE_MS + "ms)");
    player.pos = { x: nx, y: ny };
    player.dir = pl.dx < 0 ? "left" : pl.dx > 0 ? "right" : pl.dy < 0 ? "up" : "down";
    player.lastMoveAt = now;
    const tile = tileAt(world.region, nx, ny);
    events.push({ type: "player.moved", playerId: player.id, pos: { ...player.pos }, dir: player.dir, tile });
    // Encontro do servidor (paridade solo): graça consome o passo sem
    // roll; grama f da vila 16% (taxa diurna — servidor ainda não tem
    // relógio de fase), piso c da cripta 15%. RNG só em passo aceito
    // sobre tile de encontro após a graça.
    if (world.grace > 0) world.grace--;
    else if ((world.region === "vila" && tile === "f") || (world.region === "cripta" && tile === "c")) {
      const rng = GameRng.deserialize(state.rng);
      const rate = world.region === "vila" ? 0.16 : 0.15;
      if (rng.next("encounters") < rate) {
        const r = rng.next("encounters");
        const enemy = world.region === "cripta"
          ? (r < 0.38 ? "bat" : r < 0.72 ? "spider" : "golem")
          : (r < 0.45 ? "slime" : r < 0.82 ? "goblin" : (player.level >= 2 ? "skeleton" : "goblin"));
        const encId = "enc-" + nextRevision;
        world.encounter = {
          id: encId, enemy, region: world.region,
          tile: { x: nx, y: ny }, triggeredBy: player.id,
          participants: bySlot(state).map((p) => p.id),
          phase: "PLAN", resolver2P: true, startedRevision: nextRevision,
          battle: createCoopBattle({ id: encId, chapter: world.chapter || 1,
            region: world.region, foes: [{ key: enemy }],
            players: bySlot(state), rng }),
        };
        world.travel = null; // encontro cancela travessia pendente
        state.phase = "encounter";
        events.push({ type: "encounter.started", encounter: { ...world.encounter } });
      }
      state.rng = rng.serialize();
    }
  }

  state.revision = nextRevision;
  const result = { ok: true, commandId: cmd.id, revision: state.revision, events };
  state.receipts[cmd.id] = { fingerprint: fp, result };
  return result;
}

/** Encerra o encontro: vitória/fuga voltam à exploração no tile;
 *  derrota acorda a dupla em Pedraverde com 25% do HP (sem perder
 *  progresso). Posições seguras e coerentes para os dois. */
function finishEncounter(state, outcome, events) {
  const world = state.world;
  world.encounter = null;
  world.grace = GRACE_STEPS;
  if (outcome === "lost") {
    world.region = "vila";
    for (const p of bySlot(state)) {
      const s = SPAWNS.vila[p.slot];
      p.pos = { x: s.x, y: s.y }; p.dir = s.dir; p.lastMoveAt = null;
      p.hp = Math.max(1, Math.round((p.maxHp || 32) * 0.25));
    }
    events.push({ type: "party.returned", region: "vila" });
  }
  state.phase = Object.values(state.players).some((p) => !p.connected)
    ? "paused" : "active";
}

/**
 * Fixture declarada (testes/dev, não exposta via HTTP): inicia
 * encontro controlado — chefes/compostos ainda inalcançáveis pela
 * campanha. Não é progressão real.
 */
export function startFixtureEncounter(state, { foes, chapter, region } = {}) {
  if (state.world.encounter) return err("encontro já ativo");
  if (!Array.isArray(foes) || !foes.length) return err("fixture sem inimigos");
  const rng = GameRng.deserialize(state.rng);
  const encId = "enc-fixture-" + (state.revision + 1);
  state.world.encounter = {
    id: encId, enemy: foes[0].key, region: region || state.world.region,
    tile: null, triggeredBy: null, fixture: true,
    participants: bySlot(state).map((p) => p.id),
    phase: "PLAN", resolver2P: true, startedRevision: state.revision + 1,
    battle: createCoopBattle({ id: encId, chapter: chapter || state.world.chapter || 1,
      region: region || state.world.region, foes, players: bySlot(state), rng, fixture: true }),
  };
  state.rng = rng.serialize();
  state.phase = "encounter";
  state.revision++;
  return { ok: true, encounterId: encId, revision: state.revision };
}

export function snapshot(state) {
  // RNG e recibos nunca saem do servidor (autoridade Fase 0).
  const { receipts, rng, ...rest } = state;
  const players = {};
  for (const [id, p] of Object.entries(state.players)) {
    const { tokenHash, recoveryHash, ...pub } = p;
    players[id] = pub;
  }
  return { ...rest, players, invite: state.invite ? { used: state.invite.used, expiresAt: state.invite.expiresAt } : null };
}
