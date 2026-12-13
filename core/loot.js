// @ts-check
/**
 * Loot do Capítulo I (Missão 02C), fiel a rollLoot() do legado:
 * pity incrementa em toda vitória elegível antes de decidir;
 * 40% comum, chefe garantido, pity força drop e piso de raridade;
 * reset seletivo; duplicata por raridade vira Fragmento.
 */
export const SLOT_DEFS = [
  { id: "espada", label: "Espada", atk: 3, def: 0, hp: 0, mp: 0 },
  { id: "armadura", label: "Armadura", atk: 0, def: 2, hp: 6, mp: 0 },
  { id: "elmo", label: "Elmo", atk: 0, def: 1, hp: 4, mp: 0 },
  { id: "botas", label: "Botas", atk: 0, def: 1, hp: 2, mp: 0 },
  { id: "luvas", label: "Luvas", atk: 1, def: 1, hp: 0, mp: 0 },
  { id: "escudo", label: "Escudo", atk: 0, def: 3, hp: 0, mp: 0 },
  { id: "amuleto", label: "Amuleto", atk: 1, def: 1, hp: 0, mp: 3 },
  { id: "anel", label: "Anel", atk: 2, def: 0, hp: 0, mp: 1 },
];
export const RARITY_MULT = [1.0, 1.2, 1.4, 1.7, 2.0];
const WEIGHTS = [55, 25, 12, 6, 2];

/** @param {any} state jogador com pity/obtained/inventory/fragments/nextItemId/level
 *  @param {boolean} isBoss @param {any} rng */
export function rollLoot(state, isBoss, rng) {
  state.pity = state.pity || { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 };
  state.obtained = state.obtained || {};
  state.inventory = state.inventory || [];
  state.fragments = state.fragments || 0;
  state.nextItemId = state.nextItemId || 1;
  state.level = state.level || 1;
  state.pity.sinceRare++; state.pity.sinceEpic++; state.pity.sinceLegendary++;
  let floor = 0;
  if (state.pity.sinceLegendary >= 75) floor = 4;
  else if (state.pity.sinceEpic >= 40) floor = 3;
  else if (state.pity.sinceRare >= 20) floor = 2;
  const occurs = isBoss || floor > 0 || rng.next("loot") < 0.40;
  if (!occurs) return null;
  let roll = rng.next("loot") * 100, rarity = 0;
  while (rarity < 4 && roll >= WEIGHTS[rarity]) { roll -= WEIGHTS[rarity]; rarity++; }
  if (rarity < floor) rarity = floor;
  if (rarity >= 2) state.pity.sinceRare = 0;
  if (rarity >= 3) state.pity.sinceEpic = 0;
  if (rarity >= 4) state.pity.sinceLegendary = 0;
  const obt = state.obtained[String(rarity)] || (state.obtained[String(rarity)] = []);
  const avail = SLOT_DEFS.filter(sd => !obt.includes(sd.id));
  if (!avail.length) {
    state.fragments++;
    return { fragment: true, rarity, total: state.fragments };
  }
  const sd = avail[Math.floor(rng.next("loot") * avail.length)];
  const mult = RARITY_MULT[rarity];
  const lf = 1 + (Math.max(1, state.level) - 1) * 0.25;
  const sc = (/** @type {number} */ base) => base > 0 ? Math.max(1, Math.round(base * lf * mult)) : 0;
  const item = {
    id: state.nextItemId++, slot: sd.id, rarity, level: Math.max(1, state.level),
    name: sd.label + " do Amanhecer",
    atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp),
  };
  obt.push(sd.id);
  if (state.inventory.length >= 500) {
    const pendId = "amanhecer:" + sd.id + ":" + rarity;
    if (!state.pendingLoot) state.pendingLoot = pendId;
    else (state.pendingLootQueue || (state.pendingLootQueue = [])).push(pendId);
    return { pending: true, pendingId: pendId, rarity };
  }
  state.inventory.push(item);
  return { item };
}
