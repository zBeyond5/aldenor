// Lógica autoritativa da campanha cooperativa (pura, sem DOM/transporte).
// Usada pelo servidor Node local e pelo Durable Object (worker.js).
import { GameRng } from "../core/rng.js";

export const PROTOCOL_VERSION = 1;
const GRID = 32; // fatia discreta de Pedraverde (movimento validado)

function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
}
export const fingerprintOf = (cmd) => canonical([cmd.actorId, cmd.type, cmd.payload || null]);

export function newCampaign(id, seed) {
  return {
    coopVersion: 1, id, revision: 0, phase: "lobby",
    world: { region: "pedraverde", flags: {}, fragments: [] },
    players: {}, invite: null, receipts: {},
    rng: new GameRng(seed >>> 0).serialize(),
  };
}

const err = (error) => ({ ok: false, error });
const playerCount = (s) => Object.keys(s.players).length;

export function addPlayer(state, { playerId, name, tokenHash, recoveryHash }) {
  if (playerCount(state) >= 2) return err("campanha cheia (dupla privada)");
  if (state.players[playerId]) return err("jogador já existe");
  state.players[playerId] = {
    id: playerId, name: String(name || "Herói").slice(0, 24), ready: false, connected: true,
    tokenHash, recoveryHash, pos: { x: 5 + playerCount(state), y: 5 },
    level: 1, hp: 32, maxHp: 32, mp: 10, maxMp: 10, gold: 0, inventory: [], pity: {},
  };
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
  if (state.phase === "lobby" && ps.length === 2 && ps.every((p) => p.ready)) state.phase = "active";
  else if (state.phase === "active" && ps.some((p) => !p.connected)) state.phase = "paused";
  else if (state.phase === "paused" && ps.every((p) => p.connected)) state.phase = "active";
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

const SCHEMAS = {
  "explore.move": (pl) => pl && Number.isInteger(pl.dx) && Number.isInteger(pl.dy) &&
    Math.abs(pl.dx) + Math.abs(pl.dy) === 1,
};

/** Aplica comando autoritativo. Rejeição não muta nem consome RNG. */
export function applyCommand(state, cmd) {
  if (!cmd || typeof cmd.id !== "string" || !cmd.id) return err("comando sem id");
  const fp = fingerprintOf(cmd);
  const prior = state.receipts[cmd.id];
  if (prior) {
    if (prior.fingerprint !== fp) return err("id reutilizado com payload diferente");
    return { ...prior.result, duplicate: true };
  }
  const player = state.players[cmd.actorId];
  if (!player) return err("ator desconhecido");
  if (!SCHEMAS[cmd.type] || !SCHEMAS[cmd.type](cmd.payload)) return err("schema inválido");
  if (cmd.revision !== state.revision) return err("revisão obsoleta: " + state.revision);
  if (state.phase !== "active") return err("sessão não ativa (" + state.phase + ")");
  if (!player.connected) return err("jogador desconectado");

  const rng = GameRng.deserialize(state.rng);
  const events = [];
  if (cmd.type === "explore.move") {
    const nx = player.pos.x + cmd.payload.dx, ny = player.pos.y + cmd.payload.dy;
    if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) return err("fora da área");
    player.pos = { x: nx, y: ny };
    const roll = rng.next("encounters"); // RNG do servidor, só em comando aceito
    events.push({ type: "player.moved", playerId: player.id, pos: { ...player.pos }, encounterRoll: roll });
  }
  state.rng = rng.serialize();
  state.revision++;
  const result = { ok: true, commandId: cmd.id, revision: state.revision, events };
  state.receipts[cmd.id] = { fingerprint: fp, result };
  return result;
}

export function snapshot(state) {
  const { receipts, ...rest } = state;
  const players = {};
  for (const [id, p] of Object.entries(state.players)) {
    const { tokenHash, recoveryHash, ...pub } = p;
    players[id] = pub;
  }
  return { ...rest, players, invite: state.invite ? { used: state.invite.used, expiresAt: state.invite.expiresAt } : null };
}
