// @ts-check
/**
 * Contratos de comando/evento (CORE Fase 3/7).
 * Cliente envia intenções; Core valida e decide. Comando inválido
 * não consome RNG nem muta estado.
 * @typedef {{ id: string, actorId: string, type: string, payload?: object, revision?: number }} Command
 * @typedef {{ type: string, actorId?: string, data?: object }} DomainEvent
 * @typedef {{ ok: boolean, error?: string, events: DomainEvent[], revision: number }} CommandResult
 */
export const COMMAND_TYPES = [
  "move", "interact", "battle.action", "battle.flee",
  "inventory.equip", "inventory.unequip", "inventory.use",
  "shop.buy", "shop.sell", "quest.accept", "dialogue.advance",
];

/** @param {Command} cmd @returns {string|null} erro ou null */
export function validateCommand(cmd) {
  if (!cmd || typeof cmd !== "object") return "comando ausente";
  if (!cmd.id || typeof cmd.id !== "string") return "comando sem id";
  if (!cmd.actorId || typeof cmd.actorId !== "string") return "comando sem actorId";
  if (!COMMAND_TYPES.includes(cmd.type)) return `tipo desconhecido: ${cmd.type}`;
  if (cmd.revision !== undefined && (!Number.isInteger(cmd.revision) || cmd.revision < 0))
    return "revision inválida";
  if (cmd.payload !== undefined && (typeof cmd.payload !== "object" || cmd.payload === null))
    return "payload inválido";
  if (cmd.payload && cmd.payload.target !== undefined &&
      (!Number.isInteger(cmd.payload.target) || cmd.payload.target < 0))
    return "alvo inválido";
  return null;
}

/**
 * Invariantes do estado persistente. Retorna lista de violações.
 * @param {any} s
 * @returns {string[]}
 */
export function checkInvariants(s) {
  const v = [];
  if (!s || typeof s !== "object") return ["estado ausente"];
  if (!(s.level >= 1)) v.push("level < 1");
  if (!(s.hp >= 0)) v.push("hp negativo");
  if (!(s.mp >= 0)) v.push("mp negativo");
  if (!(s.gold >= 0) || !Number.isFinite(s.gold)) v.push("gold negativo");
  if (s.maxHp !== undefined && s.hp > s.maxHp) v.push("hp acima do máximo");
  if (s.maxMp !== undefined && s.mp > s.maxMp) v.push("mp acima do máximo");
  for (const k of ["potions", "essences", "elixirs"])
    if (s[k] !== undefined && !(s[k] >= 0)) v.push(k + " negativo");
  if (s.inventory) {
    const seen = new Set();
    for (const i of s.inventory) { if (seen.has(i.id)) v.push("id duplicado"); seen.add(i.id); }
  }
  if (s.pity && (s.pity.sinceRare < 0 || s.pity.sinceEpic < 0 || s.pity.sinceLegendary < 0)) {
    v.push("pity negativo");
  }
  if (s.equipped && s.inventory) {
    const ids = new Set(s.inventory.map((/** @type {any} */ i) => i.id));
    for (const [slot, id] of Object.entries(s.equipped)) {
      if (id != null && !ids.has(id)) v.push(`equipado ${slot} fora do inventário`);
    }
  }
  return v;
}
