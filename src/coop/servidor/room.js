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
import { GameRng } from "../../shared/regras/rng.js";
import { climaEstado, climaAvancarPasso } from "../../shared/expansao/expansao-clima.js";
import { luaAdvance, luaStatusOf, luaIsRefuge, luaEncounterOf, luaEclipseOf, luaTaxaEncontroOf, LUA_CYCLE_STEPS } from "../../shared/expansao/lua-sangrenta.js";
import { createCoopBattle, chooseCoopAction, coopReadyToResolve,
  resolveCoopRound, settleCoopBattle, swapCoopWeapon, COOP_ACTIONS }
  from "../../shared/regras/coop-combat.js";
import {
  extractVar, getSoloData, defaultWorld, defaultPlayerFields,
  normalizeCampaign, refreshPlayer, phaseOf, interactNpc, interactPoint,
  gateInteract, fixedEncounterAt, fixedEncounterStatus, fixedEncounterSpec,
  applyEncounterVictory, travelRoutes, routeRegion, npcsOfRegion,
  pointsOfRegion, shopBuy, shopSell, shopOffers, inventoryEquip,
  inventoryUnequip, inventoryUse, inventoryDiscard, inventoryDismantle, inventoryLock, inventoryReroll, inventoryUpgradeRarity, inventoryReforgeLevel,
  inventoryBorinUpgrade, inventoryCraftRecipe, talentSpend, claimPendingLoot, chooseCeremony,
  ngPlusBlockers, applyNgPlus, restoreCheckpoint, lootPools,
  grantLootDecision, mark, clearDialogue, clearAllDialogues,
  respondQuestProposal, cancelQuestProposal,
} from "./campaign.js";

export const PROTOCOL_VERSION = 2; // v2 (Missão 05): convite único + session.*
// Orçamento de movimento (Missão 07.1): token bucket por jogador.
// Recarga na cadência canônica do solo (~188ms/passo, r142) com rajada
// limitada: jitter que comprime chegadas consome tokens acumulados
// em vez de rejeitar; velocidade média nunca passa da canônica.
export const MOVE_RATE_MS = 181; // 145/0,8 (r142 −20%)
export const MOVE_BURST = 5;
// r146/L54-3: teto de comandos autenticados que não são movimento.
// Rajada legítima de menu/batalha/loja cabe (20), sustentado 5/s —
// spam de 200 no mesmo instante para no teto em vez de inflar
// revisão/recibos e forçar escrita+broadcast por comando.
export const CMD_RATE_MS = 200;
export const CMD_BURST = 20;
export const QUEST_PROPOSAL_TTL_MS = 10 * 60 * 1000;
export const INVITE_TTL_MS = 15 * 60 * 1000;
export const INVITE_MAX_ATTEMPTS = 5;      // tentativas erradas por janela
export const INVITE_WINDOW_MS = 10 * 60 * 1000;
export const INVITE_LOCK_MS = 10 * 60 * 1000;
export const RECOVERY_MAX_ATTEMPTS = 5;
export const RECOVERY_WINDOW_MS = 10 * 60 * 1000;
export const RECOVERY_LOCK_MS = 10 * 60 * 1000;
// Retenção segura de recibos: mantém a UNIÃO de (últimos 7 dias) e
// (últimos 500 comandos). Fora da janela, um retry cai na checagem de
// revisão/batalha obsoleta e é recusado sem reaplicar (ver DEPLOY.md).
export const RECEIPT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const RECEIPT_MIN_KEEP = 500;

/* ---------- Convite único (Missão 05) ----------
 * Formato parseável: ALD1.<campaignId>.<segredo>
 * O código carrega SÓ campanha + segredo do convite (uso único, com
 * expiração). Nunca carrega token de sessão nem credencial de
 * recuperação — quem tem o link entra como o segundo jogador uma vez;
 * não recupera identidade de ninguém. O servidor guarda só o hash. */
export const INVITE_PREFIX = "ALD1";
const INVITE_SECRET_RE = /^[A-Za-z0-9_-]{32,128}$/;
const CAMPAIGN_ID_RE = /^[A-Za-z0-9-]{1,64}$/;
export const isValidCampaignId = (id) => CAMPAIGN_ID_RE.test(String(id || "")); // r153
export function formatInviteCode(campaignId, secret) {
  if (!CAMPAIGN_ID_RE.test(String(campaignId || "")) ||
      !INVITE_SECRET_RE.test(String(secret || "")))
    throw new Error("convite: campaignId/segredo fora do formato");
  return INVITE_PREFIX + "." + campaignId + "." + secret;
}
export function parseInviteCode(code) {
  if (typeof code !== "string" || code.length > 256) return null;
  const parts = code.trim().split(".");
  if (parts.length !== 3 || parts[0] !== INVITE_PREFIX) return null;
  if (!CAMPAIGN_ID_RE.test(parts[1]) || !INVITE_SECRET_RE.test(parts[2]))
    return null;
  return { campaignId: parts[1], secret: parts[2] };
}

/** Extrai e valida os dados reais de mundo do texto de 00-mapas-e-sprites.js. */
export function parseWorldData(src) {
  if (typeof src !== "string" || !src) throw new Error("fonte de mapas vazia");
  const colsM = /\bCOLS\s*=\s*(\d+)/.exec(src), rowsM = /\bROWS\s*=\s*(\d+)/.exec(src);
  if (!colsM || !rowsM) throw new Error("COLS/ROWS não encontrados no arquivo de mapas");
  const cols = Number(colsM[1]), rows = Number(rowsM[1]);
  const env = {};
  for (const name of ["COSTA_MAP_ID", "FAROL_MAP_ID", "MINAS_MAP_ID", "CORACAO_MAP_ID", "GALERIA_MAP_ID"])
    env[name] = extractVar(src, name, env);
  const data = { cols, rows };
  for (const name of ["MAP", "MAP2", "MAP3", "MAP4", "MAP5", "MAP6", "MAP7", "HOUSES", "NPCS", "CHEST",
    "CRYPT_DOOR", "KING_POS", "CRYPT_CHEST", "MUSHROOMS", "COSTA_NPCS", "COSTA_POINTS", "FAROL_NPCS", "FAROL_POINTS",
    "MINAS_NPCS", "MINAS_POINTS", "GALERIA_POINTS"]) data[name] = extractVar(src, name, env);
  for (const name of ["MAP", "MAP2", "MAP3", "MAP4", "MAP5", "MAP6", "MAP7"]) {
    const map = data[name];
    if (!Array.isArray(map) || map.length !== rows ||
        map.some((r) => typeof r !== "string" || r.length > cols))
      throw new Error(name + " não é uma grade " + cols + "x" + rows);
    // Normalização declarada: a linha 12 do MAP5 tem 28 chars no arquivo
    // solo; o servidor completa com parede sólida ("T") em vez de tratar
    // o vazio como andável. Nenhuma outra linha diverge de 30.
    data[name] = map.map((r) => r.padEnd(cols, "T"));
  }
  for (const name of ["NPCS", "COSTA_NPCS", "FAROL_NPCS", "MINAS_NPCS"])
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
    [env.FAROL_MAP_ID]: { id: env.FAROL_MAP_ID, map: data.MAP6, npcs: data.FAROL_NPCS },
    [env.MINAS_MAP_ID]: { id: env.MINAS_MAP_ID, map: data.MAP4, npcs: data.MINAS_NPCS },
    [env.CORACAO_MAP_ID]: { id: env.CORACAO_MAP_ID, map: data.MAP5, npcs: [] },
    [env.GALERIA_MAP_ID]: { id: env.GALERIA_MAP_ID, map: data.MAP7, npcs: [] }, // r173
  };
  data.costaId = env.COSTA_MAP_ID; data.farolId = env.FAROL_MAP_ID; data.minasId = env.MINAS_MAP_ID;
  data.coracaoId = env.CORACAO_MAP_ID; data.galeriaId = env.GALERIA_MAP_ID;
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
  if (regionId === WORLD.minasId || regionId === WORLD.coracaoId || regionId === WORLD.galeriaId) {
    if (t === "F" || t === "o" || t === "D") return true;
    if (regionId === WORLD.minasId)
      for (const n of WORLD.MINAS_NPCS) if (n.x === x && n.y === y) return true;
    for (const pt of Object.values(WORLD.MINAS_POINTS))
      if (pt.map === regionId && pt.x === x && pt.y === y) return true;
    if (regionId === WORLD.galeriaId)
      for (const pt of Object.values(WORLD.GALERIA_POINTS))
        if (pt.x === x && pt.y === y) return true;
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
  if (regionId === WORLD.farolId) { // r161
    for (const n of WORLD.FAROL_NPCS) if (n.x === x && n.y === y) return true;
    for (const pt of Object.values(WORLD.FAROL_POINTS)) if (pt.x === x && pt.y === y) return true;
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

function canonical(v, prof = 0) {
  if (prof > 64) throw new Error("profundidade"); // leva179 antes do schema
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => canonical(x, prof + 1)).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k], prof + 1)).join(",") + "}";
}
export function cleanCoopName(v) { // leva179: equivalente solo, teto 24 mantido (12 é decisão dele)
  const n = Array.from(String(v || "Herói").normalize("NFC")
    .replace(/[<>&"'`\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .trim()).slice(0, 24).join("");
  return n || "Herói";
}
export const fingerprintOf = (cmd) => canonical([cmd.actorId, cmd.type, cmd.payload || null]);

/* Aparência é só visual (índices de src/appearance.js + tunic legado);
 * o servidor aceita apenas chaves/valores conhecidos — nada de objeto
 * arbitrário persistido nem de campo que altere regra. */
const APPEARANCE_INDEX_KEYS = ["skin", "hairStyle", "hairColor", "eyeColor",
  "outfit", "outfitColor", "accessory"];
export function sanitizeAppearance(appearance, slot = 0) {
  const out = { tunic: TUNICS[slot] || TUNICS[0] };
  if (!appearance || typeof appearance !== "object" || Array.isArray(appearance))
    return out;
  for (const k of APPEARANCE_INDEX_KEYS)
    if (Number.isInteger(appearance[k]) && appearance[k] >= 0 && appearance[k] <= 15)
      out[k] = appearance[k];
  if (typeof appearance.tunic === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(appearance.tunic)) out.tunic = appearance.tunic;
  return out;
}
export function isValidAppearance(appearance) {
  if (!appearance || typeof appearance !== "object" || Array.isArray(appearance))
    return false;
  const keys = Object.keys(appearance);
  if (!keys.length || keys.length > APPEARANCE_INDEX_KEYS.length + 1) return false;
  return keys.every((k) => k === "tunic"
    ? typeof appearance.tunic === "string" && /^#[0-9A-Fa-f]{6}$/.test(appearance.tunic)
    : APPEARANCE_INDEX_KEYS.includes(k) && Number.isInteger(appearance[k]) &&
      appearance[k] >= 0 && appearance[k] <= 15);
}
/** Personagem/config que a prontidão congela (nome + aparência). */
export const configFingerprint = (player) =>
  canonical({ name: player.name, appearance: player.appearance });
export const isHost = (state, playerId) =>
  !!playerId && (state.hostId ? state.hostId === playerId
    : Object.values(state.players).find((p) => p.slot === 0)?.id === playerId);
/** Prune de recibos pela janela documentada (união idade × contagem). */
export function pruneReceipts(state, now = Date.now()) {
  const entries = Object.entries(state.receipts || {});
  if (entries.length <= RECEIPT_MIN_KEEP) return 0;
  const byAge = entries.filter(([, r]) =>
    Number.isFinite(r.createdAt) && now - r.createdAt <= RECEIPT_RETENTION_MS);
  const keep = new Set(byAge.map(([id]) => id));
  entries.slice(-RECEIPT_MIN_KEEP).forEach(([id]) => keep.add(id));
  let removed = 0;
  for (const [id] of entries)
    if (!keep.has(id)) { delete state.receipts[id]; removed++; }
  return removed;
}

export function newCampaign(id, seed) {
  return {
    coopVersion: 1, id, revision: 0, phase: "lobby",
    hostId: null, sessionStarted: false, startedAt: null,
    world: defaultWorld(),
    players: {}, invite: null, receipts: {}, checkpoint: null,
    recoveryGuard: { attempts: 0, windowStartedAt: null, lockedUntil: null },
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
  // Migração Missão 05: campanha antiga já fora do lobby conta como
  // iniciada (continuidade); lobby antigo exige session.start do
  // anfitrião (slot 0). Identidade/presença nunca são apagadas aqui.
  const ordered = Object.values(state.players || {}).sort((a, b) => a.slot - b.slot);
  if (!state.hostId) state.hostId = ordered[0]?.id || null;
  if (typeof state.sessionStarted !== "boolean")
    state.sessionStarted = state.phase !== "lobby" || !!state.world?.encounter;
  if (!("startedAt" in state)) state.startedAt = null;
  if (state.invite && typeof state.invite === "object") {
    if (!Number.isInteger(state.invite.attempts)) state.invite.attempts = 0;
    if (!("windowStartedAt" in state.invite)) state.invite.windowStartedAt = null;
    if (!("lockedUntil" in state.invite)) state.invite.lockedUntil = null;
    if (!Number.isInteger(state.invite.generation)) state.invite.generation = 1;
  }
  if (!state.recoveryGuard || typeof state.recoveryGuard !== "object")
    state.recoveryGuard = { attempts: 0, windowStartedAt: null, lockedUntil: null };
  for (const p of ordered) {
    if (!("readyConfig" in p)) p.readyConfig = p.ready ? configFingerprint(p) : null;
    if (!("readyAt" in p)) p.readyAt = null;
    if (!Number.isInteger(p.connectionGeneration)) p.connectionGeneration = 0;
  }
  normalizeCampaign(state);
  // leva192 G3: posicao cercada apos update de mapa nao soft-locka
  for (const p of Object.values(state.players || {})) {
    if (!p.pos) continue;
    const region = state.world.region || "vila";
    const cercado = [[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy]) =>
      isBlockedIn(region, p.pos.x + dx, p.pos.y + dy, state.world.flags || {}));
    if (cercado || isBlockedIn(region, p.pos.x, p.pos.y, state.world.flags || {})) {
      // tile livre mais proximo (BFS curto) na mesma regiao
      const seen = new Set([p.pos.x + "," + p.pos.y]);
      let fila = [{ ...p.pos }], destino = null;
      while (fila.length && !destino) {
        const prox = [];
        for (const c of fila) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = c.x + dx, ny = c.y + dy, k = nx + "," + ny;
          if (seen.has(k)) continue; seen.add(k);
          if (!isBlockedIn(region, nx, ny, state.world.flags || {})) { destino = { x: nx, y: ny }; break; }
          prox.push({ x: nx, y: ny });
        }
        fila = prox.slice(0, 400);
      }
      if (destino) { p.pos = destino; p.resgatado = true; }
    }
  }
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
export function addPlayer(state, { playerId, name, tokenHash, recoveryHash, appearance, connected = true }) {
  if (playerCount(state) >= 2) return err("campanha cheia (dupla privada)");
  if (state.players[playerId]) return err("jogador já existe");
  const slot = playerCount(state);
  const spawn = SPAWNS.vila[slot];
  state.players[playerId] = {
    id: playerId, slot, name: cleanCoopName(name),
    ready: false, readyAt: null, readyConfig: null,
    connected: !!connected, connectionGeneration: 0, tokenHash, recoveryHash,
    pos: { x: spawn.x, y: spawn.y }, dir: spawn.dir,
    appearance: sanitizeAppearance(appearance, slot),
    presence: "explore", lastMoveAt: null,
    ...defaultPlayerFields(),
  };
  if (slot === 0) state.hostId = playerId;
  else {
    // A dupla mudou: prontidão dada sem parceiro não vale para iniciar.
    const host = state.players[state.hostId];
    if (host && !state.sessionStarted) {
      host.ready = false; host.readyAt = null; host.readyConfig = null;
    }
  }
  refreshPlayer(state.players[playerId], { preserveCurrent: true });
  state.revision++;
  return { ok: true, revision: state.revision };
}

export function setInvite(state, inviteHash, expiresAt) {
  const generation = (state.invite?.generation || 0) + 1;
  state.invite = { hash: inviteHash, expiresAt, used: false,
    attempts: 0, windowStartedAt: null, lockedUntil: null, generation };
  return { ok: true, generation, expiresAt };
}
/**
 * Renovação pelo anfitrião: invalida o convite anterior (hash novo,
 * geração+1, tentativas zeradas). Só antes de a dupla fechar/iniciar —
 * depois disso convite não tem função e renovar só criaria superfície.
 */
export function renewInvite(state, actorId, inviteHash, expiresAt, now = Date.now()) {
  if (!isHost(state, actorId)) return err("só o anfitrião renova o convite");
  if (state.sessionStarted) return err("sessão já iniciada; convite encerrado");
  if (playerCount(state) >= 2) return err("dupla já formada; convite encerrado");
  if (!Number.isFinite(expiresAt) || expiresAt <= now)
    return err("expiração do convite inválida");
  const r = setInvite(state, inviteHash, expiresAt);
  state.revision++;
  return { ...r, revision: state.revision };
}
function guardFailure(guard, now, max, windowMs, lockMs) {
  if (!guard.windowStartedAt || now - guard.windowStartedAt > windowMs) {
    guard.windowStartedAt = now; guard.attempts = 0;
  }
  guard.attempts = (guard.attempts || 0) + 1;
  if (guard.attempts >= max) guard.lockedUntil = now + lockMs;
  // persistAttempt: o hospedeiro persiste o contador mesmo recusando —
  // sem isso, reiniciar/repetir apagaria o rate-limit.
  return { persistAttempt: true, attempts: guard.attempts,
    lockedUntil: guard.lockedUntil || null };
}
export function joinWithInvite(state, inviteHash, now, player) {
  const inv = state.invite;
  if (!inv) return err("convite inválido ou já usado");
  if (inv.lockedUntil && now < inv.lockedUntil)
    return { ...err("convite bloqueado por tentativas; aguarde ou peça renovação ao anfitrião"),
      lockedUntil: inv.lockedUntil };
  if (inv.used) return err("convite inválido ou já usado");
  if (now > inv.expiresAt) return err("convite expirado");
  if (inv.hash !== inviteHash)
    return { ...err("convite inválido"),
      ...guardFailure(inv, now, INVITE_MAX_ATTEMPTS, INVITE_WINDOW_MS, INVITE_LOCK_MS) };
  const r = addPlayer(state, player);
  if (r.ok) { inv.used = true; inv.attempts = 0; inv.lockedUntil = null; }
  return r;
}
export function authenticate(state, tokenHash) {
  if (!tokenHash) return null;
  return Object.values(state.players).find((p) => p.tokenHash === tokenHash) || null;
}
/**
 * Recuperação de identidade: rotaciona o token, mantém jogador,
 * posição, presença, inventário e batalha. Rate-limit próprio; a
 * credencial de recuperação NUNCA viaja no convite/link.
 */
export function recover(state, recoveryHash, newTokenHash, now = Date.now()) {
  if (!state.recoveryGuard)
    state.recoveryGuard = { attempts: 0, windowStartedAt: null, lockedUntil: null };
  const guard = state.recoveryGuard;
  if (guard.lockedUntil && now < guard.lockedUntil)
    return { ...err("recuperação bloqueada por tentativas; aguarde"),
      lockedUntil: guard.lockedUntil };
  const p = Object.values(state.players).find((x) => x.recoveryHash === recoveryHash);
  if (!p)
    return { ...err("credencial de recuperação inválida"),
      ...guardFailure(guard, now, RECOVERY_MAX_ATTEMPTS,
        RECOVERY_WINDOW_MS, RECOVERY_LOCK_MS) };
  guard.attempts = 0; guard.lockedUntil = null;
  // Presença fantasma: recuperar rotaciona o token e revoga o socket
  // antigo (geração+1), mas conectado só volta com hello/SSE novo.
  p.tokenHash = newTokenHash; p.connected = false;
  if (!state.sessionStarted) { p.ready = false; p.readyAt = null; p.readyConfig = null; }
  p.connectionGeneration = (p.connectionGeneration || 0) + 1;
  refreshPhase(state);
  return { ok: true, playerId: p.id, phase: state.phase };
}
function refreshPhase(state) {
  const ps = Object.values(state.players);
  // Missão 05: prontidão NÃO inicia. Sem session.start do anfitrião a
  // fase é lobby, mesmo com os dois prontos/conectados. Encontro de
  // fixture declarada é a única exceção (não é fluxo de campanha).
  if (!state.sessionStarted && !state.world.encounter) {
    state.phase = "lobby";
    return;
  }
  state.phase = ps.some((p) => !p.connected) ? "paused"
    : state.world.encounter ? "encounter" : "active";
}
/**
 * Prontidão congela personagem/config (readyConfig). Mudança posterior
 * via session.configure — ou desconexão no lobby — invalida.
 */
export function setReady(state, playerId, ready = true, now = Date.now()) {
  const p = state.players[playerId];
  if (!p) return err("jogador desconhecido");
  if (state.sessionStarted) return err("sessão já iniciada");
  if (ready && !p.connected) return err("jogador desconectado");
  if (p.ready === !!ready && (!ready || p.readyConfig === configFingerprint(p)))
    return { ok: true, noop: true, revision: state.revision, phase: state.phase, ready: p.ready }; // r146
  p.ready = !!ready;
  p.readyAt = ready ? now : null;
  p.readyConfig = ready ? configFingerprint(p) : null;
  state.revision++; refreshPhase(state);
  return { ok: true, revision: state.revision, phase: state.phase, ready: p.ready };
}
/**
 * Validação atômica do início (chamada dentro da transação/clone do
 * hospedeiro): 2 jogadores, ambos conectados e prontos com a config
 * atual, mundo em estado válido e sem pendências de lobby.
 */
export function validateSessionStart(state, actorId) {
  if (!isHost(state, actorId)) return err("só o anfitrião inicia a sessão");
  if (state.sessionStarted) return err("sessão já iniciada");
  if (state.phase !== "lobby") return err("sessão não está no lobby (" + state.phase + ")");
  const ps = bySlot(state);
  if (ps.length !== 2) return err("início exige exatamente 2 jogadores");
  if (ps.some((p) => !p.connected)) return err("início exige os 2 conectados");
  if (ps.some((p) => !p.ready)) return err("início exige os 2 prontos");
  if (ps.some((p) => p.readyConfig !== configFingerprint(p)))
    return err("personagem/config mudou após o pronto; confirme a prontidão");
  const w = state.world;
  if (!w || typeof w.region !== "string" || !w.region)
    return err("estado do mundo inválido");
  if (WORLD && !WORLD.regions[w.region]) return err("região inválida: " + w.region);
  if (w.encounter || w.travel || w.ngPlusPending)
    return err("estado pendente impede o início (encontro/travessia/NG+)");
  if (ps.some((p) => !Number.isInteger(p.pos?.x) || !Number.isInteger(p.pos?.y) ||
      (WORLD && (p.pos.x < 0 || p.pos.y < 0 || p.pos.x >= WORLD.cols || p.pos.y >= WORLD.rows))))
    return err("posição de jogador inválida");
  if (ps.some((p) => !(p.hp > 0))) return err("jogador sem HP válido para iniciar");
  return { ok: true };
}
export function startSession(state, actorId, now = Date.now()) {
  const v = validateSessionStart(state, actorId);
  if (!v.ok) return v;
  state.sessionStarted = true;
  state.startedAt = now;
  state.phase = state.world.encounter ? "encounter" : "active";
  return { ok: true, phase: state.phase, startedAt: now };
}
/**
 * Conexão/desconexão pausa a sessão e o relógio do Aperto: o tempo
 * desconectado não conta no PLAN (regra declarada do Aperto).
 * Sair/voltar NUNCA apaga identidade, posição, presença (explore/menu)
 * nem inventário; no lobby, desconectar invalida a prontidão.
 */
export function setConnected(state, playerId, connected, now = Date.now(), buildId = null) {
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
  // Proposta de missão: o TTL pausa enquanto quem deve responder
  // (o parceiro de quem propôs) está desconectado — pausa segura,
  // coerente com a sessão pausada. Reconectar devolve exatamente o
  // tempo que restava; desconectar de novo não reinicia a pausa.
  const qp = state.world.questProposal;
  if (qp && qp.proposedBy !== playerId && qp.expiresAt) {
    if (!connected && !qp.ttlPausedAt) qp.ttlPausedAt = now;
    else if (connected && qp.ttlPausedAt) {
      qp.expiresAt += Math.max(0, now - qp.ttlPausedAt);
      delete qp.ttlPausedAt;
    } else if (connected && !p.connected && now > qp.expiresAt)
      qp.expiresAt = now + QUEST_PROPOSAL_TTL_MS; // legado: caiu antes da pausa existir
  }
  p.connected = connected;
  // r147/L47-2: build de cada aparelho viaja no snapshot p/ o lobby
  // avisar versões diferentes (protocolo incompatível já é barrado).
  if (connected && typeof buildId === "string" && buildId)
    p.buildId = buildId.slice(0, 32);
  if (connected) p.connectionGeneration = (p.connectionGeneration || 0) + 1;
  if (!connected && !state.sessionStarted) {
    p.ready = false; p.readyAt = null; p.readyConfig = null;
  }
  refreshPhase(state);
  return { ok: true, phase: state.phase,
    connectionGeneration: p.connectionGeneration };
}
/** Saída explícita: desconecta sem apagar identidade (voltar = token/recovery). */
export function leaveSession(state, playerId, now = Date.now()) {
  const r = setConnected(state, playerId, false, now);
  if (!r.ok) return r;
  state.revision++;
  return { ...r, revision: state.revision };
}

/* ---------- Comandos ---------- */
const exactKeys = (pl, keys) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
  Object.keys(pl).length === keys.length && keys.every((k) => k in pl);
const optKeys = (pl, keys) => !!pl && typeof pl === "object" && !Array.isArray(pl) &&
  Object.keys(pl).every((k) => keys.includes(k));
const str = (v, max = 60) => typeof v === "string" && v.length >= 1 && v.length <= max;
const SCHEMAS = {
  "session.start": (pl) => pl === undefined || exactKeys(pl, []),
  "session.ready": (pl) => exactKeys(pl, ["ready"]) && typeof pl.ready === "boolean",
  "session.configure": (pl) => optKeys(pl, ["name", "appearance"]) &&
    (pl.name !== undefined || pl.appearance !== undefined) &&
    (pl.name === undefined || (str(pl.name, 24) && pl.name.trim().length >= 1)) &&
    (pl.appearance === undefined || isValidAppearance(pl.appearance)),
  "session.leave": (pl) => pl === undefined || exactKeys(pl, []),
  "session.kick": (pl) => exactKeys(pl, ["playerId"]) && str(pl.playerId, 80),
  "session.transfer": (pl) => exactKeys(pl, ["playerId"]) && str(pl.playerId, 80),
  "explore.move": (pl) => optKeys(pl, ["dx", "dy", "seq"]) && Number.isInteger(pl.dx) &&
    Number.isInteger(pl.dy) && Math.abs(pl.dx) + Math.abs(pl.dy) === 1 &&
    (pl.seq === undefined || (Number.isInteger(pl.seq) && pl.seq >= 1)),
  "dialogue.close": (pl) => pl === undefined || exactKeys(pl, []),
  "quest.propose": (pl) => exactKeys(pl, ["npcId"]) && str(pl.npcId, 40),
  "quest.respond": (pl) => exactKeys(pl, ["proposalId", "accept"]) &&
    str(pl.proposalId, 80) && typeof pl.accept === "boolean",
  "quest.cancel": (pl) => pl === undefined || exactKeys(pl, []),
  "travel.request": (pl) => exactKeys(pl, ["to"]) &&
    ["vila", "cripta", "costa", "minas", "coracao", "fortaleza"].includes(pl.to),
  "travel.confirm": (pl) => pl === undefined || exactKeys(pl, []),
  "travel.cancel": (pl) => pl === undefined || exactKeys(pl, []),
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
  "shop.sell": (pl) => exactKeys(pl, ["shopId", "itemId"]) && str(pl.shopId, 20) && (str(pl.itemId) || Number.isInteger(pl.itemId)),
  "inventory.equip": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.unequip": (pl) => exactKeys(pl, ["slot"]) && str(pl.slot, 20),
  "inventory.use": (pl) => exactKeys(pl, ["itemId"]) && str(pl.itemId),
  "inventory.discard": (pl) => exactKeys(pl, ["itemId"]) && (str(pl.itemId) || Number.isInteger(pl.itemId)),
  "inventory.reroll": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.upgradeRarity": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.borinUpgrade": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.craftRecipe": (pl) => exactKeys(pl, ["recipeId"]) && str(pl.recipeId, 30),
  "inventory.dismantle": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.reforgeLevel": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "inventory.lock": (pl) => exactKeys(pl, ["itemId"]) && Number.isInteger(pl.itemId),
  "talent.spend": (pl) => exactKeys(pl, ["talentId"]) && str(pl.talentId, 20),
  "loot.claim": (pl) => pl === undefined || exactKeys(pl, []),
  "ceremony.choose": (pl) => exactKeys(pl, ["classId"]) && str(pl.classId, 20),
  "campaign.aperto": (pl) => exactKeys(pl, ["enabled"]) && typeof pl.enabled === "boolean",
  "ngplus.request": (pl) => pl === undefined || exactKeys(pl, []),
  "ngplus.restore": (pl) => pl === undefined || exactKeys(pl, []),
  "ngplus.confirm": (pl) => pl === undefined || exactKeys(pl, []),
  "ngplus.cancel": (pl) => pl === undefined || exactKeys(pl, []),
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
const EXPLORE_COMMANDS = new Set(["explore.move", "travel.request", "travel.confirm", "travel.cancel",
  "npc.interact", "quest.propose", "explore.interact", "shop.buy", "shop.sell", "inventory.equip",
  "inventory.unequip", "inventory.use", "inventory.discard", "inventory.reroll",
  "inventory.upgradeRarity", "inventory.borinUpgrade", "inventory.craftRecipe", "inventory.dismantle", "inventory.reforgeLevel", "inventory.lock", "talent.spend",
  "loot.claim", "ceremony.choose", "campaign.aperto", "ngplus.request",
  "ngplus.restore", "ngplus.confirm", "ngplus.cancel"]);
const NEEDS_WORLD = new Set([...EXPLORE_COMMANDS, "explore.ping", "battle.choose", "battle.swap", "quest.respond", "quest.cancel"]);
// Comandos de sessão (Missão 05): válidos no lobby; leave/presence
// também em pausa (sair/voltar sem apagar identidade).
const SESSION_COMMANDS = new Set(["session.start", "session.ready",
  "session.configure", "session.leave", "session.kick", "session.transfer"]);
/* r33: só ação de mundo exige presença "explore". Loja, reforço,
   resgate e cerimônia vivem no menu (presence "menu") — exigi-los
   em "explore" tornava a loja coop impossível de usar. */
const NEEDS_PRESENCE_EXPLORE = new Set(["explore.move", "travel.request",
  "travel.confirm", "npc.interact", "explore.interact"]);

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
  world.travel = null; clearAllDialogues(state);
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
  // Ids reservados quebrariam o mapa de recibos (prototype pollution
  // / recibo fantasma): recusar antes de qualquer leitura.
  if (["__proto__", "constructor", "prototype"].includes(cmd.id) ||
      ["__proto__", "constructor", "prototype"].includes(cmd.actorId))
    return err("id reservado");
  let fp; try { fp = fingerprintOf(cmd); } catch { return err("payload aninhado demais"); }
  const prior = Object.hasOwn(state.receipts, cmd.id) ? state.receipts[cmd.id] : null;
  if (prior) {
    if (prior.fingerprint !== fp) return err("id reutilizado com payload diferente");
    return { ...prior.result, duplicate: true };
  }
  // Expiração proativa, sem esperar clique — mas nunca enquanto quem
  // deve responder está desconectado (TTL pausado, ver setConnected).
  const _qp = state.world.questProposal;
  if (_qp?.expiresAt && now > _qp.expiresAt && !_qp.ttlPausedAt &&
      cmd.type !== "quest.respond" &&
      Object.values(state.players).every((p) => p.id === _qp.proposedBy || p.connected))
    state.world.questProposal = null;
  const player = typeof cmd.actorId === "string" && Object.hasOwn(state.players, cmd.actorId) ? state.players[cmd.actorId] : null;
  if (!player) return err("ator desconhecido");
  if (!Object.hasOwn(SCHEMAS, cmd.type) || !SCHEMAS[cmd.type](cmd.payload)) return err("schema inválido");
  const battleCtxOk = (cmd.type === "battle.choose" || cmd.type === "battle.swap") &&
    state.world.encounter?.battle &&
    cmd.payload.battleId === state.world.encounter.id &&
    cmd.payload.roundId === state.world.encounter.battle.round &&
    state.world.encounter.battle.phase === "PLAN";
  // Missão 07: movimento sequenciado por jogador não depende da
  // revisão global — passos independentes da dupla não se invalidam.
  // A sequência por jogador (moveSeq) é a precondição autoritativa.
  const moveCtxOk = cmd.type === "explore.move" &&
    Number.isInteger(cmd.payload?.seq);
  // Auditoria 07.2: responder proposta é decisão sobre um id
  // estável; parceiro andando sobe a revisão e não pode invalidar
  // o clique. proposalId divergente continua recusado abaixo.
  const ctxOk = ["npc.interact", "explore.interact", "explore.ping",
    "presence.set", "dialogue.close", "travel.cancel", // leva195 inventory.use exige revisão (duplo-toque)
    "ngplus.cancel"].includes(cmd.type);
  const questCtxOk = (cmd.type === "quest.respond" || cmd.type === "quest.cancel") &&
    !!state.world.questProposal &&
    (cmd.type === "quest.cancel" || cmd.payload?.proposalId === state.world.questProposal.id);
  if (moveCtxOk && cmd.payload.seq > (player.moveSeq || 0) + 64)
    return err("seq de movimento fora da janela; ressincronize");
  if (moveCtxOk && cmd.payload.seq <= (player.moveSeq || 0))
    return { ok: true, duplicate: true, commandId: cmd.id,
      revision: state.revision, events: [] };
  if (!Number.isInteger(cmd.revision) ||
      (cmd.revision !== state.revision && !battleCtxOk && !moveCtxOk && !questCtxOk && !ctxOk))
    return err("revisão obsoleta: " + state.revision);
  if (!player.connected) return err("jogador desconectado");
  if (cmd.type === "session.start" || cmd.type === "session.ready" ||
      cmd.type === "session.configure" || cmd.type === "session.kick" ||
      cmd.type === "session.transfer") {
    if (state.sessionStarted || state.phase !== "lobby")
      return err("comando de lobby após o início da sessão");
  } else if (cmd.type === "session.leave" || cmd.type === "presence.set" ||
      cmd.type === "dialogue.close" || cmd.type === "quest.respond" ||
      cmd.type === "quest.cancel") {
    // Decisão de quest também em pausa: não é ação de mundo e o
    // TTL não pode vencer enquanto o parceiro está desconectado.
    // Sair/presença em qualquer fase (lobby, ativa, encontro, pausa).
  } else if (EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active")
    return err(state.phase === "encounter"
      ? "encontro ativo: campanha aguarda o fim da batalha"
      : state.phase === "lobby"
        ? "sessão não iniciada: aguardando session.start do anfitrião"
        : "sessão não ativa (" + state.phase + ")");
  else if (!EXPLORE_COMMANDS.has(cmd.type) && state.phase !== "active" && state.phase !== "encounter")
    return err("sessão não ativa (" + state.phase + ")");
  if (NEEDS_WORLD.has(cmd.type) && (!WORLD || !getSoloData()))
    return err("dados de mundo/campanha não carregados no servidor");
  if (NEEDS_PRESENCE_EXPLORE.has(cmd.type) && player.presence !== "explore")
    return err("jogador no menu (presence.set explore para agir)");

  const pl = cmd.payload || {};
  /* r146/L54-3: no-op declarado não sobe revisão, não grava recibo,
     não persiste nem broadcast (hospedeiro honra result.noop) — e
     não consome o teto de comandos abaixo. */
  const noop = () => ({ ok: true, noop: true, commandId: cmd.id,
    revision: state.revision, events: [] });
  if (cmd.type === "presence.set" && player.presence === pl.presence) return noop();
  if (cmd.type === "session.ready" && player.ready === pl.ready &&
      (!pl.ready || player.readyConfig === configFingerprint(player))) return noop();
  if (cmd.type === "session.configure" && !player.ready &&
      (pl.name === undefined || pl.name.trim().slice(0, 24) === player.name) &&
      (pl.appearance === undefined || JSON.stringify(sanitizeAppearance(
        { ...player.appearance, ...pl.appearance }, player.slot)) ===
        JSON.stringify(player.appearance))) return noop();
  // Teto conferido sem mutar: comando recusado não muda estado
  // nenhum (contrato "falha sem mutação"); o token só é gasto no
  // sucesso, em finish() — spam que só erra não infla nada.
  let cmdBucket = null;
  if (cmd.type !== "explore.move") {
    const prev = player.cmdBucket || { tokens: CMD_BURST, at: now };
    const tokens = Math.min(CMD_BURST,
      prev.tokens + Math.max(0, now - prev.at) / CMD_RATE_MS);
    if (tokens < 1)
      return err("comandos rápidos demais; aguarde um instante e tente de novo");
    cmdBucket = { tokens: tokens - 1, at: now };
  }
  const world = state.world;
  const events = [];
  const nextRevision = state.revision + 1;
  const rng = GameRng.deserialize(state.rng);
  let rngUsed = false;
  const finish = () => {
    if (cmdBucket) player.cmdBucket = cmdBucket;
    if (rngUsed) state.rng = rng.serialize();
    state.revision = nextRevision;
    const result = { ok: true, commandId: cmd.id, revision: state.revision, events };
    // Movimento sequenciado: moveSeq é a chave de idempotência;
    // não acumula recibo por passo (crescimento do estado, M07).
    if (cmd.type !== "explore.move" || !Number.isInteger(pl.seq)) {
      state.receipts[cmd.id] = { fingerprint: fp, result, createdAt: now };
      pruneReceipts(state, now);
    }
    return result;
  };

  if (SESSION_COMMANDS.has(cmd.type)) {
    if (cmd.type === "session.configure") {
      if (pl.name !== undefined) player.name = cleanCoopName(pl.name);
      if (pl.appearance !== undefined)
        player.appearance = sanitizeAppearance(
          { ...player.appearance, ...pl.appearance }, player.slot);
      // Mudança de personagem/config invalida a prontidão (a própria).
      const wasReady = player.ready;
      player.ready = false; player.readyAt = null; player.readyConfig = null;
      events.push({ type: "session.configured", playerId: player.id,
        name: player.name, appearance: { ...player.appearance },
        readyInvalidated: wasReady });
      return finish();
    }
    if (cmd.type === "session.ready") {
      player.ready = pl.ready;
      player.readyAt = pl.ready ? now : null;
      player.readyConfig = pl.ready ? configFingerprint(player) : null;
      events.push({ type: "session.ready", playerId: player.id, ready: pl.ready,
        phase: state.phase }); // pronto NÃO inicia (Missão 05)
      return finish();
    }
    if (cmd.type === "session.start") {
      const r = startSession(state, player.id, now);
      if (!r.ok) return err(r.error);
      events.push({ type: "session.started", by: player.id,
        startedAt: r.startedAt, phase: state.phase });
      return finish();
    }
    if (cmd.type === "session.kick" || cmd.type === "session.transfer") {
      // Lobby (backlog 3): só anfitrião, só antes do início. Expulsar
      // apaga a identidade do convidado e libera a vaga (convite novo
      // via renovação); transferir troca quem inicia e desfaz prontidões.
      if (!isHost(state, player.id)) return err("só o anfitrião faz isso no lobby");
      const target = state.players[pl.playerId];
      if (!target || target.id === player.id) return err("jogador inválido para o lobby");
      if (cmd.type === "session.kick") {
        delete state.players[target.id];
        if (state.world.dialogues) delete state.world.dialogues[target.id];
        player.ready = false; player.readyAt = null; player.readyConfig = null;
        events.push({ type: "session.kicked", playerId: target.id, by: player.id });
      } else {
        state.hostId = target.id;
        for (const p of Object.values(state.players)) {
          p.ready = false; p.readyAt = null; p.readyConfig = null;
        }
        events.push({ type: "session.host_transferred", playerId: target.id, by: player.id });
      }
      refreshPhase(state);
      return finish();
    }
    // session.leave: desconecta preservando identidade/presença/batalha.
    const r = setConnected(state, player.id, false, now);
    if (!r.ok) return err(r.error);
    events.push({ type: "session.left", playerId: player.id, phase: state.phase });
    return finish();
  }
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
  if (cmd.type === "quest.propose") {
    const npc = npcsOfRegion(world.region, WORLD).find((n) => n.id === pl.npcId);
    if (!npc) return err("NPC inexistente nesta região");
    if (manhattan(player.pos, npc) > 1) return err("longe demais do NPC");
    const r = interactNpc(state, player, npc, "aceitar", events);
    if (r.error) return err(r.error);
    if (!world.questProposal) return err("nenhuma missão coletiva em oferta neste NPC agora");
    if (!world.questProposal.expiresAt)
      world.questProposal.expiresAt = now + QUEST_PROPOSAL_TTL_MS;
    const own = world.dialogues?.[player.id];
    if (own) own.revision = nextRevision;
    return finish();
  }
  if (cmd.type === "quest.respond") {
    const r = respondQuestProposal(state, player, pl.proposalId, pl.accept, events, now);
    if (r.error && !r.expired) return err(r.error);
    return finish();
  }
  if (cmd.type === "quest.cancel") {
    const r = cancelQuestProposal(state, player, events);
    if (r.error) return err(r.error);
    return finish();
  }
  if (cmd.type === "dialogue.close") {
    clearDialogue(state, player.id);
    events.push({ type: "npc.dialogue.closed", playerId: player.id });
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
    if (world.questProposal && !world.questProposal.expiresAt)
      world.questProposal.expiresAt = now + QUEST_PROPOSAL_TTL_MS;
    const own = world.dialogues?.[player.id];
    if (own) own.revision = nextRevision;
    events.push({ type: "npc.dialogue", playerId: player.id,
      dialogue: own ? structuredClone(own) : null });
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
        world.dialogues = world.dialogues || {};
        world.dialogues[player.id] = { ...spec.dialogue, startedBy: player.id, revision: nextRevision };
        world.dialogue = world.dialogues[player.id];
        events.push({ type: "npc.dialogue", playerId: player.id, dialogue: structuredClone(world.dialogue) });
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
      const own = world.dialogues?.[player.id];
      if (own) own.revision = nextRevision;
      events.push({ type: "npc.dialogue", playerId: player.id,
        dialogue: own ? structuredClone(own) : null });
    }
    return finish();
  }
  if (cmd.type === "travel.cancel") {
    if (!world.travel) return err("nenhuma travessia aguardando confirmação");
    world.travel = null;
    events.push({ type: "travel.cancelled", by: player.id });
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
        world.dialogues = world.dialogues || {};
        world.dialogues[player.id] = { ...spec.dialogue, startedBy: player.id, revision: nextRevision };
        world.dialogue = world.dialogues[player.id];
        events.push({ type: "npc.dialogue", playerId: player.id, dialogue: structuredClone(world.dialogue) });
        return finish();
      }
      rngUsed = true;
      startEncounter(state, spec, requester.id, events, nextRevision, now, rng);
      return finish();
    }
    const from = world.region;
    world.region = travel.region;
    clearAllDialogues(state); world.ping = null; world.grace = GRACE_STEPS;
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
    const bucket = player.moveBucket || { tokens: MOVE_BURST, at: now };
    bucket.tokens = Math.min(MOVE_BURST,
      bucket.tokens + Math.max(0, now - bucket.at) / MOVE_RATE_MS);
    bucket.at = now;
    if (bucket.tokens < 1)
      return err("movimento rápido demais (orçamento de passos)");
    bucket.tokens -= 1;
    player.moveBucket = bucket;
    if (Number.isInteger(pl.seq)) player.moveSeq = pl.seq;
    player.pos = { x: nx, y: ny };
    if (player.rumor && player.rumor.map === world.region &&
        Math.abs(player.rumor.x - nx) + Math.abs(player.rumor.y - ny) <= 1)
      player.rumor = null; // leva189 visitar confirma e libera nova compra
    player.dir = pl.dx < 0 ? "left" : pl.dx > 0 ? "right" : pl.dy < 0 ? "up" : "down";
    player.lastMoveAt = now;
    world.steps = (world.steps || 0) + 1;
    { // expansão 07: servidor controla o clima da sessão (trilha externa)
      if (!world.expansao) world.expansao = { clima: { atual: null }, pistas: {} };
      const clima = climaEstado(world.expansao.clima);
      const externo = world.region === "vila" || world.region === "costa_do_naufragio";
      if (externo) clima.regiao = world.region === "vila" ? "vila" : "costa";
      const r = climaAvancarPasso(clima, { externo, interior: !externo });
      world.expansao.clima = clima;
      if (r.mudou) events.push({ type: "clima.mudou", atual: r.atual });
    }
    world.clockSteps = (Number.isInteger(world.clockSteps)
      ? world.clockSteps : world.steps * 2 - 2) + 1; // r141: relógio 2x autoritativo
    // Lua Sangrenta: mesmo relógio coletivo para os dois; o sorteio da
    // próxima lua só consome RNG do servidor no amanhecer do evento.
    {
      const lua = world.luaSangrenta;
      const noite = Math.floor(world.clockSteps / LUA_CYCLE_STEPS);
      const sorteio = (lua && lua.ultimaNoite === lua.proximaNoite &&
        noite === lua.proximaNoite + 1) ? rng.next("encounters") : 0;
      if (sorteio) rngUsed = true;
      const av = luaAdvance(lua, world.clockSteps, sorteio);
      world.luaSangrenta = av.state;
      for (const ev of av.eventos) events.push({ type: "lua." + ev });
    }
    if (world.region === "vila" && ny < 12) player.ceremonyLeftVillage = true;
    const tile = tileAt(world.region, nx, ny);
    events.push({ type: "player.moved", playerId: player.id, seq: pl.seq || null,
      pos: { ...player.pos }, dir: player.dir, tile, dayPhase: phaseOf(state) });
    // Frequência da dupla sem dobrar: taxa por passo = metade da solo
    // (dois heróis andando geram, em expectativa, o ritmo de um solo).
    // Vila grama f: Dia/Entardecer 16%→8%, Noite 24%→12%; Cripta c 15%→7,5%.
    if (world.grace > 0) world.grace--;
    else if ((world.region === "vila" && tile === "f") ||
             (world.region === "cripta" && tile === "c")) {
      rngUsed = true;
      const luaAtiva = world.region === "vila" &&
        luaStatusOf(world.luaSangrenta, world.clockSteps).ativa &&
        !luaIsRefuge(world.region, ny);
      const rate = world.region === "cripta" ? 0.075
        : luaAtiva ? luaTaxaEncontroOf(luaEclipseOf(world.luaSangrenta, world.clockSteps), true)
        : phaseOf(state) === "Noite" ? 0.12 : 0.08;
      if (rng.next("encounters") < rate) {
        const r = rng.next("encounters");
        const enemy = world.region === "cripta"
          ? (r < 0.38 ? "bat" : r < 0.72 ? "spider" : "golem")
          : luaAtiva
            ? luaEncounterOf(r, player.level).key // tabela única da lua (Core)
          /* r46 coesão: mesma tabela da solo (dia/noite); só a
             taxa por passo é metade. Antes a noite coop não tinha
             slime e o dia nível 1 caía em lobo em vez de goblin. */
          : phaseOf(state) === "Noite"
            ? (r < 0.3 ? "slime" : r < 0.55 ? "goblin" : r < 0.8 ? "wolf"
              : (player.level >= 2 ? "skeleton" : "wolf"))
            : (r < 0.45 ? "slime" : r < 0.82 ? "goblin"
              : (player.level >= 2 ? "skeleton" : "goblin"));
        startEncounter(state, { chapter: 1, foes: [{ key: enemy }] },
          player.id, events, nextRevision, now, rng);
      }
    }
    return finish();
  }
  if (cmd.type === "shop.buy" || cmd.type === "shop.sell") {
    const npcId = ["borin","tomas","ivo"].includes(pl.shopId) ? pl.shopId : null;
    if (!npcId) return err("loja desconhecida");
    if (pl.shopId === "borin" && world.region !== "vila")
      return err("a loja do Borin fica em Pedraverde");
    if (pl.shopId === "tomas" && world.region !== WORLD.costaId)
      return err("a banca do Tomas fica na Costa");
    if (pl.shopId === "ivo" && world.region !== WORLD.farolId)
      return err("a banca do Ivo fica no interior do Farol");
    if (!nearNpc(state, player, npcId)) return err("longe demais do lojista");
    const r = cmd.type === "shop.buy"
      ? shopBuy(state, player, pl.shopId, pl.itemId, events)
      : shopSell(state, player, pl.shopId, pl.itemId, events);
    if (r.error) return err(r.error);
    return finish();
  }
  if (cmd.type === "inventory.equip" || cmd.type === "inventory.unequip" ||
      cmd.type === "inventory.use" || cmd.type === "inventory.discard" || cmd.type === "inventory.reroll" ||
      cmd.type === "inventory.upgradeRarity" || cmd.type === "inventory.borinUpgrade" || cmd.type === "inventory.craftRecipe" ||
      cmd.type === "inventory.dismantle" || cmd.type === "inventory.reforgeLevel" || cmd.type === "inventory.lock" ||
      cmd.type === "talent.spend" || cmd.type === "loot.claim" ||
      cmd.type === "ceremony.choose" || cmd.type === "campaign.aperto") {
    let r;
    if (cmd.type === "inventory.equip") r = inventoryEquip(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.unequip") r = inventoryUnequip(state, player, pl.slot, events);
    else if (cmd.type === "inventory.use") r = inventoryUse(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.discard") r = inventoryDiscard(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.lock") r = inventoryLock(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.reroll") { rngUsed = true; r = inventoryReroll(state, player, pl.itemId, rng, events); }
    else if (cmd.type === "inventory.upgradeRarity") r = inventoryUpgradeRarity(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.reforgeLevel") r = inventoryReforgeLevel(state, player, pl.itemId, events);
    else if (cmd.type === "inventory.borinUpgrade") {
      if (world.region !== "vila" || !nearNpc(state, player, "borin"))
        return err("o reforço é com Borin, em Pedraverde");
      r = inventoryBorinUpgrade(state, player, pl.itemId, events);
    } else if (cmd.type === "inventory.craftRecipe") {
      if (world.region !== "vila" || !nearNpc(state, player, "borin"))
        return err("forjar receita é com Borin, em Pedraverde");
      r = inventoryCraftRecipe(state, player, pl.recipeId, events);
    } else if (cmd.type === "inventory.dismantle") {
      if (world.region !== "vila" || !nearNpc(state, player, "borin"))
        return err("desmontar é na forja do Borin, em Pedraverde");
      r = inventoryDismantle(state, player, pl.itemId, events);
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
  if (cmd.type === "ngplus.cancel") {
    if (!world.ngPlusPending) return err("nenhum NG+ aguardando confirmação");
    world.ngPlusPending = null;
    events.push({ type: "campaign.ngplus_cancelled", by: player.id });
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
        world.ngPlusPending = null; clearAllDialogues(state);
        const r = applyNgPlus(state, WORLD, events);
        if (r.error) return err(r.error);
      } else {
        world.ngPlusPending = null; clearAllDialogues(state);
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
/** @param {any} state @param {{foes?:any,chapter?:any,region?:any}} [opts] */
export function startFixtureEncounter(state, { foes, chapter, region } = {}) {
  if (state.world.encounter) return err("encontro já ativo");
  state.sessionStarted = true; // fixture declarada, não fluxo de lobby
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

/* r152 (leva72-2, GRAVE): projeção do parceiro por ALLOWLIST
   derivada do consumo real em 25 — campo novo (Fase B) não viaja
   até ser declarado aqui. buildId fica: lobby compara versão. */
const PARTNER_FIELDS = ["id", "slot", "name", "appearance", "classId",
  "classChosen", "level", "hp", "maxHp", "mp", "maxMp", "pos", "dir",
  "region", "connected", "presence", "ready", "choice", "weaponType",
  "buildId", "ceremonyLeftVillage", "mareSet", "minaSet"]; // r167/r176 campos públicos declarados
const WORLD_FIELDS = ["region", "chapter", "steps", "clockSteps", "grace",
  "flags", "quests", "qprog", "marks", "fragments", "travel", "encounter",
  "dialogue", "dialogues", "ping", "questProposal", "ngPlusTier",
  "ngPlusPending", "doisDeTres", "luaSangrenta", "lastBattle"];
export function snapshot(state, opts = {}) {
  const players = {};
  for (const [id, p] of Object.entries(state.players)) {
    if (opts.forPlayer && id !== opts.forPlayer) {
      const pub = {};
      for (const k of PARTNER_FIELDS) if (k in p) pub[k] = p[k];
      const pubEquip = {};
      for (const [slot, itemId] of Object.entries(p.equipped || {})) {
        const it = (p.inventory || []).find((i) => i.id === itemId && i.slot === slot);
        if (!it) continue;
        pubEquip[slot] = it.luaArte ? [it.rarity || 0, it.luaArte] : [it.rarity || 0];
      }
      pub.pubEquip = pubEquip;
      players[id] = pub;
    } else {
      const { tokenHash, recoveryHash, readyConfig, moveBucket, cmdBucket, ...pub } = p;
      players[id] = pub;
    }
  }
  const world = { dayPhase: phaseOf(state) };
  for (const k of WORLD_FIELDS) if (k in state.world) world[k] = state.world[k];
  const checkpoint = state.checkpoint;
  return { coopVersion: state.coopVersion, id: state.id,
    revision: state.revision, phase: state.phase, hostId: state.hostId,
    sessionStarted: state.sessionStarted, startedAt: state.startedAt ?? null,
    world, players,
    checkpoint: checkpoint
      ? { available: true, tier: checkpoint.world?.ngPlusTier ?? null,
          revision: checkpoint.revision ?? null }
      : { available: false },
    light: !!opts.light,
    campaign: opts.light ? null : getSoloData() ? {
      shops: { borin: shopOffers(state, "borin"), tomas: shopOffers(state, "tomas"), ivo: shopOffers(state, "ivo") },
      sell: getSoloData().costaSell, talents: getSoloData().talents,
      ngPlusBlockers: ngPlusBlockers(state),
    } : null,
    invite: state.invite
      ? { used: state.invite.used, expiresAt: state.invite.expiresAt,
          generation: state.invite.generation || 1,
          locked: !!(state.invite.lockedUntil && Date.now() < state.invite.lockedUntil) }
      : null };
}
/**
 * Delta de movimento (aperto de latência 2026-12-14): passo comum
 * não muda inventário, quests nem diálogos — mandar o snapshot
 * leve inteiro (3,2 KB) a cada passo, para os dois, é serialização
 * e fila de rede à toa. O delta carrega só o que um passo pode
 * mudar (posição/dir/moveSeq, relógio do mundo, proposta que pode
 * expirar no comando) em valores absolutos: mesclar é idempotente
 * e o cliente preserva o resto do snapshot que já tem. Qualquer
 * evento além de player.moved (encontro!) volta ao snapshot leve.
 */
export function moveDelta(state, actorId = null) {
  const players = {};
  /* r47: só quem moveu viaja no delta — o parceiro não muda num
     passo comum e o cliente mescla por jogador presente. */
  for (const [id, p] of Object.entries(state.players)) {
    if (actorId && id !== actorId) continue;
    players[id] = { pos: { ...p.pos }, dir: p.dir,
      moveSeq: p.moveSeq || 0, connected: p.connected,
      presence: p.presence, hp: p.hp, mp: p.mp,
      ceremonyLeftVillage: !!p.ceremonyLeftVillage };
  }
  return { delta: true, revision: state.revision, phase: state.phase,
    world: { region: state.world.region, steps: state.world.steps || 0,
      clockSteps: state.world.clockSteps || 0,
      grace: state.world.grace || 0, dayPhase: phaseOf(state),
      luaSangrenta: state.world.luaSangrenta || null,
      questProposal: state.world.questProposal || null },
    players };
}

/** Snapshot certo para a resposta/broadcast de um comando. */
export function snapshotForCommand(state, type, result, forPlayer = null) {
  if (type === "explore.move" && result?.ok && !result.duplicate &&
      state.phase === "active" && !state.world.encounter &&
      (result.events || []).every((e) => e.type === "player.moved"))
    return moveDelta(state,
      (result.events.find((e) => e.type === "player.moved") || {}).playerId || null);
  // Snapshot leve (sem bloco campaign, que o cliente preserva):
  // batalha/presença/diálogo não mudam loja/talentos.
  const light = type === "explore.move" || type.startsWith("battle.") ||
    ["presence.set", "dialogue.close", "explore.ping"].includes(type);
  return snapshot(state, { light, forPlayer });
}
export { mark };
