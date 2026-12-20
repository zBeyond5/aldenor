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

/** Lua Sangrenta fatia (c): drops próprios por mob, só Raro para cima;
 * Mítico (índice 5) com chance mínima só no Boss; lendário garantido
 * só na primeira vitória contra o Golem (decisões de Christyan). */
export const LUA_DROP_CATALOG = {
  vigia_carmesim: [
    { slot: "espada", name: "Garra do Vigia", arte: "garra" },
    { slot: "amuleto", name: "Íris do Vigia", arte: "iris" },
    { slot: "elmo", name: "Elmo do Olho que Não Dorme", arte: "elmo_vigia" },
  ],
  enxame_olhos: [
    { slot: "anel", name: "Anel dos Mil Olhares", arte: "anel" },
    { slot: "luvas", name: "Luvas do Enxame", arte: "luvas" },
    { slot: "botas", name: "Botas do Passo Cego", arte: "botas" },
  ],
  tecela_carmesim: [
    { slot: "espada", name: "Presas da Tecelã", arte: "presas" },
    { slot: "armadura", name: "Manto da Teia Carmesim", arte: "manto" },
    { slot: "elmo", name: "Véu da Tecelã", arte: "veu" },
  ],
  golem_sangue: [
    { slot: "amuleto", name: "Coração do Golem", arte: "coracao" },
    { slot: "armadura", name: "Couraça do Golem de Sangue", arte: "couraca" },
    { slot: "escudo", name: "Escudo Crânio do Golem", arte: "escudo" },
  ],
};
export const LUA_RARITY_MULT = [1.0, 1.2, 1.4, 1.7, 2.0, 2.4];
/** @param {string} key @param {number} r 0–1 @param {boolean} primeiraVitoriaGolem */
export function luaRarityOf(key, r, primeiraVitoriaGolem) {
  const x = Math.min(0.999999, Math.max(0, r || 0));
  if (key === "golem_sangue") {
    if (x < 0.01) return 5; // Mítico 1%, só no Boss
    if (primeiraVitoriaGolem) return 4; // lendário garantido 1ª vitória
    if (x < 0.20) return 4;
    if (x < 0.55) return 3;
    return 2;
  }
  if (x < 0.08) return 4;
  if (x < 0.30) return 3;
  return 2;
}
/** @param {any} state @param {string} key @param {any} rng */
export function rollLuaLoot(state, key, rng) {
  const catalog = LUA_DROP_CATALOG[key];
  if (!catalog) return null;
  state.inventory = state.inventory || [];
  state.nextItemId = state.nextItemId || 1;
  state.level = state.level || 1;
  const primeira = key === "golem_sangue" && !(state.luaGolemVitorias > 0);
  if (key === "golem_sangue") state.luaGolemVitorias = (state.luaGolemVitorias || 0) + 1;
  const rarity = luaRarityOf(key, rng.next("loot"), primeira);
  const pick = primeira
    ? catalog[0] // Coração do Golem é o lendário garantido
    : catalog[Math.floor(rng.next("loot") * catalog.length)];
  const sd = SLOT_DEFS.find(s => s.id === pick.slot) || SLOT_DEFS[0];
  const mult = LUA_RARITY_MULT[rarity];
  const lf = 1 + (Math.max(1, state.level) - 1) * 0.25;
  const sc = (/** @type {number} */ base) => base > 0 ? Math.max(1, Math.round(base * lf * mult)) : 0;
  const item = {
    id: state.nextItemId++, slot: sd.id, rarity, level: Math.max(1, state.level),
    name: pick.name, luaOrigem: key, luaArte: pick.arte,
    atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp),
  };
  if (state.inventory.length >= 500) return { pending: true, rarity, item };
  state.inventory.push(item);
  return { item };
}

/** r94 (L5-2): reforjar nível — custo e stats puros, solo/servidor.
 * Custo max(2, alvo-atual): entre reroll (3) e upgrade (10). */
export function reforgeLevelCostOf(itemLevel, targetLevel) {
  if (!Number.isInteger(itemLevel) || !Number.isInteger(targetLevel)) return null;
  if (targetLevel <= itemLevel) return null;
  return Math.max(2, targetLevel - itemLevel);
}
/** @param {string} slot @param {number} rarity @param {number} level */
export function itemStatsAtLevel(slot, rarity, level) {
  const sd = SLOT_DEFS.find((x) => x.id === slot);
  if (!sd || !Number.isInteger(rarity) || rarity < 0 || rarity > 5) return null;
  const mult = rarity <= 4 ? RARITY_MULT[rarity] : LUA_RARITY_MULT[5];
  const lf = 1 + (Math.max(1, level) - 1) * 0.25;
  const sc = (/** @type {number} */ base) => base > 0 ? Math.max(1, Math.round(base * lf * mult)) : 0;
  return { atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp) };
}

/** r95 (L4-2): consumíveis escalam em % com piso = valor histórico
 * (Cap. I não muda). Fonte única solo/Core/coop/servidor/textos.
 * Nenhum comprável dominado (simulação leva8). */
export function consumableEffectOf(id, maxHp, maxMp) {
  const hp = Math.max(1, Math.floor(maxHp || 1));
  const mp = Math.max(1, Math.floor(maxMp || 1));
  const pct = (/** @type {number} */ base, /** @type {number} */ f, /** @type {number} */ floor) =>
    Math.max(floor, Math.round(base * f));
  switch (id) {
    case "pocao": case "potion": case "pot": return { hp: pct(hp, 0.35, 16), mp: 0 };
    case "pocao_maior": case "potion_maior": case "potmaior": return { hp: pct(hp, 0.55, 24), mp: 0 };
    case "balsamo_da_mina": case "balsamo": return { hp: pct(hp, 0.30, 15), mp: pct(mp, 0.10, 1) };
    case "infusao_da_mare": case "rum": return { hp: pct(hp, 0.20, 10), mp: pct(mp, 0.15, 2) };
    case "tonico_salino": case "tonico": return { hp: 0, mp: pct(mp, 0.25, 6) };
    case "essencia": case "essence": case "ess": return { hp: 0, mp: pct(mp, 0.50, 10) };
    case "elixir": return { hp, mp };
    default: return null;
  }
}
