// @ts-check
/**
 * Inventário e equipamentos no Core: equipar/desequipar validados,
 * bônus de conjunto Amanhecer (2/4/6/8 peças).
 */
export const DAWN_SLOTS = ["espada","armadura","elmo","botas","luvas","escudo","amuleto","anel"];

/** @param {any} state @param {number} itemId */
export function equip(state, itemId) {
  const item = state.inventory.find((/** @type {any} */ i) => i.id === itemId);
  if (!item) return { ok: false, error: "item fora do inventário", events: [] };
  if (!DAWN_SLOTS.includes(item.slot)) return { ok: false, error: "slot inválido", events: [] };
  state.equipped[item.slot] = item.id;
  return { ok: true, events: [{ type: "inventory.equipped", data: { slot: item.slot, itemId } }] };
}

/** @param {any} state @param {string} slot */
export function unequip(state, slot) {
  if (!state.equipped[slot]) return { ok: false, error: "slot vazio", events: [] };
  delete state.equipped[slot];
  return { ok: true, events: [{ type: "inventory.unequipped", data: { slot } }] };
}

/** Bônus do conjunto por peças equipadas. @param {any} state */
export function setBonus(state) {
  const n = DAWN_SLOTS.filter(s => state.equipped[s] != null).length;
  return {
    pieces: n,
    damageMult: n >= 2 ? 1.05 : 1,
    def: n >= 4 ? 1 : 0,
    maxHp: n >= 4 ? 10 : 0,
    xpMult: n >= 6 ? 1.15 : 1,
    dawnLight: n >= 8,
  };
}
