// Campanha cooperativa autoritativa (ALDENOR 4.0 Missão 04).
//
// Fonte canônica: os catálogos e tabelas do jogo solo são EXTRAÍDOS
// dos arquivos src/game/*.js com o mesmo parser de literais dos mapas
// (sem eval, sem cópia divergente) e validados na injeção. Regras que
// no solo vivem em código (recompensas de entrega, custos) são
// constantes declaradas aqui com a origem e conferidas contra o texto
// solo em parseSoloData() — se o solo mudar o número, a extração
// falha alto em vez de divergir em silêncio.
//
// Estado canônico:
// - coletivo (world): região, capítulo, flags de história, quests e
//   progresso, marcas de encontro/fragmento/chave, baús, cogumelos,
//   relógio de fase (steps), graça, travessia/diálogo/encontro, NG+.
// - individual (players[id]): classe/cerimônia, nível/XP/atributos
//   base, HP/MP, ouro, inventário/equipado/bolsa, consumíveis,
//   talentos, pity/obtained, pendingLoot, objetivo/ninho de classe.
// Efeito de missão/diálogo coletivo acontece uma vez na transição e
// paga uma vez por destinatário (os dois), atomicamente: se um
// destinatário não cabe (bolsa de restauração), nada é entregue.
import { CLASSES, classByIdOf } from "../../shared/regras/classes.js";
import { coopHeroStats, setCoopEnemies } from "../../shared/regras/coop-combat.js";
import { applyXp } from "../../shared/regras/rewards.js";
import { SLOT_DEFS, RARITY_MULT, reforgeLevelCostOf, itemStatsAtLevel, consumableEffectOf } from "../../shared/regras/loot.js";
import { luaSanitizeState, LUA_CYCLE_STEPS, LUA_DUSK_AT, LUA_NIGHT_AT } from "../../shared/expansao/lua-sangrenta.js";
import { mareBaixaOf, tremorOf } from "../../shared/regras/rules.js";
import { expansaoCampanhaDefaults, expansaoJogadorDefaults, expansaoSanitize } from "../../shared/expansao/expansao-save.js";

/* ---------- Parser de literais (compartilhado com room.js) ---------- */
export function parseLiteral(src, pos, env, opts = {}) {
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
      // Catálogos solo referenciam sprites (SLIME, DRAGON_PAL...):
      // apresentação, não regra — viram null e a validação de ficha
      // confere todos os campos de regra.
      if (opts.unknownAsNull) return null;
      throw new Error("identificador desconhecido nos dados: " + id[0]);
    }
    throw new Error("literal inesperado em " + i + ": " + src.slice(i, i + 20));
  }
  return value();
}

export function extractVar(src, name, env = {}, opts = {}) {
  const m = new RegExp("\\bvar\\s+" + name + "\\s*=").exec(src);
  if (!m) throw new Error("declaração não encontrada na fonte solo: " + name);
  return parseLiteral(src, m.index + m[0].length, env, opts);
}

/* ---------- Extração + validação dos dados solo ---------- */
let SOLO = null;
export const getSoloData = () => SOLO;
export function setSoloData(data) {
  if (!data || !data.enemies || !data.items) throw new Error("dados solo inválidos (use parseSoloData)");
  SOLO = data;
  setCoopEnemies(data.enemies);
  return SOLO;
}

/**
 * sources: { enemies, missions, ceremony, costa, dialog, state,
 * costaDialog, shop, menu, actions } = textos dos arquivos solo.
 */
export function parseSoloData(sources) {
  const need = ["maps", "enemies", "missions", "ceremony", "costa", "dialog",
    "state", "costaDialog", "shop", "menu", "actions"];
  for (const k of need)
    if (typeof sources?.[k] !== "string" || !sources[k])
      throw new Error("fonte solo ausente para extração: " + k);
  const env = { COSTA_MAP_ID: "costa_do_naufragio", FAROL_MAP_ID: "interior_do_farol", MINAS_MAP_ID: "minas_de_brasa",
    CORACAO_MAP_ID: "coracao_da_mina", GALERIA_MAP_ID: "galeria_inundada" };
  const cap1 = extractVar(sources.enemies, "ENEMIES", env, { unknownAsNull: true });
  const tier2 = extractVar(sources.missions, "ENEMIES_TIER2", env);
  const enemies = {};
  for (const [key, f] of Object.entries(cap1))
    enemies[key] = { name: f.name, hp: f.hp, atk: f.atk, def: f.def,
      xp: f.xp, gold: f.gold, chapter: 1, elite: !!f.elite,
      boss: key === "king" || key === "dragon" || key === "golem_sangue" };
  for (const f of tier2)
    enemies[f.id] = { name: f.name, hp: f.hp, atk: f.atk, def: f.def,
      xp: f.xp || 0, gold: f.gold || 0, chapter: 2, boss: !!f.boss,
      behavior: f.behavior, status: f.status || null,
      counter: f.counter && f.counter.id
        ? { id: f.counter.id, rawMult: f.counter.rawMult ?? null } : null,
      distance: f.distance, archetype: f.archetype || null, elite: !!f.elite,
      bossScript: f.id === "forjador_cego" };
  const data = {
    enemies,
    quests: extractVar(sources.missions, "QUESTS", env),
    items: extractVar(sources.missions, "ITEMS_TIER2", env),
    restorativeBagIds: extractVar(sources.missions, "RESTORATIVE_BAG_IDS", env),
    restorativeCap: extractVar(sources.missions, "RESTORATIVE_CAP", env),
    costaEncounters: extractVar(sources.costa, "COSTA_ENCOUNTERS", env),
    costaClassNest: extractVar(sources.costa, "COSTA_CLASS_NEST", env),
    costaClassLine: extractVar(sources.costa, "COSTA_CLASS_LINE", env),
    costaLoot: extractVar(sources.costa, "COSTA_LOOT", env),
    costaShop: extractVar(sources.costa, "COSTA_SHOP", env),
    farolShop: extractVar(sources.costa, "FAROL_SHOP", env),
    costaSell: extractVar(sources.costa, "COSTA_SELL", env),
    costaEquipment: extractVar(sources.costa, "COSTA_EQUIPMENT", env),
    minasEquipment: extractVar(sources.costa, "MINAS_EQUIPMENT", env),
    recrutaWeapons: extractVar(sources.costa, "RECRUTA_WEAPONS", env),
    minasEncounters: extractVar(sources.costa, "MINAS_ENCOUNTERS", env),
    minasLoot: extractVar(sources.costa, "MINAS_LOOT", env),
    borinStock: extractVar(sources.costa, "BORIN_STOCK", env),
    forgeRecipes: extractVar(sources.costa, "FORGE_RECIPES", env),
    dialogNodes: extractVar(sources.dialog, "DIALOG_NODES", env),
    kitItems: extractVar(sources.ceremony, "KIT_ITEMS", env),
    classCeremony: extractVar(sources.ceremony, "CLASS_CEREMONY", env),
    fechamentoBoxes: extractVar(sources.ceremony, "FECHAMENTO_BOXES", env),
    rarities: extractVar(sources.state, "RARITIES", env),
    dawnSlots: extractVar(sources.state, "DAWN_SLOTS", env),
    talents: extractVar(sources.menu, "TALENTS", env),
    npcsVila: extractVar(sources.maps, "NPCS", env),
    houses: extractVar(sources.maps, "HOUSES", env),
    chest: extractVar(sources.maps, "CHEST", env),
    cryptDoor: extractVar(sources.maps, "CRYPT_DOOR", env),
    kingPos: extractVar(sources.maps, "KING_POS", env),
    cryptChest: extractVar(sources.maps, "CRYPT_CHEST", env),
    mushrooms: extractVar(sources.maps, "MUSHROOMS", env),
    costaNpcs: extractVar(sources.maps, "COSTA_NPCS", env),
    costaPoints: extractVar(sources.maps, "COSTA_POINTS", env),
    farolNpcs: extractVar(sources.maps, "FAROL_NPCS", env),
    farolPoints: extractVar(sources.maps, "FAROL_POINTS", env),
    minasNpcs: extractVar(sources.maps, "MINAS_NPCS", env),
    minasPoints: extractVar(sources.maps, "MINAS_POINTS", env),
    galeriaPoints: extractVar(sources.maps, "GALERIA_POINTS", env),
  };
  // Conferência das regras que vivem em código solo: se o número
  // mudar lá, a extração falha aqui em vez de divergir em silêncio.
  const checks = [
    [sources.costaDialog, /grantXpGold\(113, 135\)/, "entrega Rainha/Forjador 113 XP/135 ouro"],
    [sources.costa, /grantXpGold\(113, 135\)/, "entrega Coração 113 XP/135 ouro"],
    [sources.costa, /S\.gold \+= 60/, "entrega farol/fumaça 60 ouro"],
    [sources.costa, /S\.gold \+= 38/, "entrega secundária 38 ouro"],
    [sources.costaDialog, /S\.gold \+= 38/, "entrega destroços 38 ouro"],
    [sources.costaDialog, /S\.gold \+= 30;\s+var chestPot = grantRestorativeOrGold\("potions", 1\)/, "baú do viajante 30 ouro + 1 poção (excedente vira ouro, r81)"],
    [sources.shop, /S\.gold < 15/, "poção do Borin 15"],
    [sources.shop, /S\.gold < 12/, "essência do Borin 12"],
    [sources.shop, /S\.gold < 60/, "Espada de Aço 60"],
    [sources.shop, /S\.gold < 45/, "Armadura 45"],
    [sources.state, /S\.fragments -= 3/, "reroll 3 Fragmentos"],
    [sources.state, /S\.fragments -= 10/, "raridade 10 Fragmentos"],
  ];
  for (const [src, re, label] of checks)
    if (!re.test(src)) throw new Error("regra solo não conferida na extração: " + label);
  // Validação cruzada de referências.
  const itemIds = new Set(data.items.map((i) => i.id));
  for (const offer of [...data.costaShop, ...data.farolShop, ...data.borinStock])
    if (!itemIds.has(offer.id) || !Number.isFinite(offer.price))
      throw new Error("oferta de loja sem item/preço válido: " + offer.id);
  for (const pool of [data.costaLoot, data.minasLoot])
    for (const [foe, byRarity] of Object.entries(pool)) {
      if (!enemies[foe]) throw new Error("pool de loot de inimigo desconhecido: " + foe);
      for (const ids of Object.values(byRarity))
        for (const id of ids)
          if (!itemIds.has(id) && !["elixir_mp", "pocao_maior"].includes(id))
            throw new Error("loot referencia item desconhecido: " + id);
    }
  for (const [id, e] of Object.entries(data.costaEncounters))
    if (!enemies[e.enemy]) throw new Error("encontro da Costa sem ficha: " + id);
  for (const [id, e] of Object.entries(data.minasEncounters))
    for (const f of e.foes)
      if (!enemies[f.enemy]) throw new Error("encontro das Minas sem ficha: " + id);
  for (const cls of CLASSES) {
    if (!data.costaClassNest[cls.id] || !data.classCeremony[cls.id])
      throw new Error("classe sem ninho/cerimônia extraídos: " + cls.id);
    for (const kitId of data.classCeremony[cls.id].kit)
      if (!data.kitItems[kitId]) throw new Error("kit da cerimônia desconhecido: " + kitId);
  }
  for (const q of data.quests)
    if (!q.id || !Number.isInteger(q.target)) throw new Error("quest solo inválida");
  setCoopEnemies(enemies); // valida fichas obrigatórias
  return data;
}

export const catalogItem = (id) => SOLO?.items.find((i) => i.id === id) || null;
export const lootPools = () => SOLO
  ? { ...SOLO.costaLoot, ...SOLO.minasLoot } : null;

/* ---------- Estado canônico: defaults e migração ---------- */
export function defaultWorld() {
  return {
    region: "vila", chapter: 1, steps: 0, clockSteps: 0, grace: 5,
    flags: { questMain: false, bossDead: false, kingDead: false,
      chestOpen: false, cryptChestOpen: false, mushTaken: [false, false, false],
      shroomsGot: 0, ceremonyComplete: false, capitulo2Concluido: false },
    quests: { slimes: "none", goblins: "none", shrooms: "none",
      o_farol_apagado: "none", a_rainha_do_farol: "none",
      destrocos_de_familia: "none", fumaca_nas_montanhas: "none",
      o_coracao_da_mina: "none", o_bau_do_capataz: "none", a_luz_que_nao_apaga: "none", rede_de_dois: "none", o_turno_que_nao_voltou: "none" },
    qprog: { slimes: 0, goblins: 0, shrooms: 0 },
    marks: {}, fragments: [],
    travel: null, encounter: null, dialogue: null, dialogues: {}, ping: null, questProposal: null,
    ngPlusTier: 0, ngPlusPending: null, doisDeTres: { done: false, balsamoPending: {} },
    // Lua Sangrenta: relógio do evento no mundo compartilhado (estreia 2ª noite)
    luaSangrenta: { proximaNoite: 1, ultimaNoite: -1, avisadaNoite: -1, eventos: 0 },
    // Expansão: clima/pistas são da campanha (mundo compartilhado).
    expansao: expansaoCampanhaDefaults(),
    lastBattle: null,
  };
}

export function defaultPlayerFields() {
  return {
    // Capítulo I: sem classe avançada. cavaleiro é só placeholder
    // interno (sem multiplicador) até a cerimônia de Eldrin.
    classId: "cavaleiro", classChosen: false, ceremonyCycleDone: false,
    ceremonySwapUsed: false, ceremonyLeftVillage: false,
    level: 1, xp: 0, atk: 7, def: 2, baseMaxHp: 32, baseMaxMp: 10,
    hp: 32, maxHp: 32, mp: 10, maxMp: 10, gold: 20,
    potions: 2, potionsMaior: 0, essences: 1, elixirs: 0, talentPts: 0,
    talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 },
    inventory: [], equipped: {}, bag: {}, sword: false, armor: false,
    amulet: false, fragments: 0,
    pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
    obtained: { "0": [], "1": [], "2": [], "3": [], "4": [], "5": [] },
    nextItemId: 1, pendingLoot: null, pendingLootQueue: [],
    kills: 0, killTypes: {}, desafioAperto: false,
    classObjectiveDone: false, classNestDone: false,
    cofreExaminado: false, luciaFeridos: false, tomasProvisao: false,
    equipmentStats: { atk: 0, def: 0, hp: 0, mp: 0 }, equippedPieces: 0,
    weaponType: "espada", weaponCatalogId: null, activeWeaponId: null,
    weapons: [],
    // Expansão: ajuda/coleção/árvore são de cada jogador.
    expansao: expansaoJogadorDefaults(),
  };
}

/** Deriva equipamento/arma/máximos do inventário (fonte única). */
export function refreshPlayer(p, { preserveCurrent = false } = {}) {
  p.inventory = Array.isArray(p.inventory) ? p.inventory : [];
  /* r128 (L35-2): reparo aditivo do kit coop já concedido quebrado
     (atk/rarity indefinidos, DEF/HP/MP zerados) — volta ao stats do
     catálogo solo, sem tocar em item são. */
  for (const it of p.inventory) {
    const k = it && it.catalogId ? SOLO.kitItems[it.catalogId] : null;
    if (!k || !k.stats) continue;
    if (it.rarity === undefined || it.atk === undefined ||
        it.def !== k.stats.def || it.hp !== k.stats.hp || it.mp !== k.stats.mp) {
      it.rarity = 0; it.atk = k.stats.atk; it.def = k.stats.def;
      it.hp = k.stats.hp; it.mp = k.stats.mp;
    }
  }
  p.equipped = p.equipped && typeof p.equipped === "object" ? p.equipped : {};
  const eq = { atk: 0, def: 0, hp: 0, mp: 0 };
  let pieces = 0;
  for (const [slot, itemId] of Object.entries(p.equipped)) {
    const it = p.inventory.find((i) => i.id === itemId && i.slot === slot);
    if (!it) { delete p.equipped[slot]; continue; }
    if (!(it.luaOrigem || it.luaArte)) pieces++; // Lua não é Amanhecer
    for (const k of ["atk", "def", "hp", "mp"]) eq[k] += it[k] || 0;
  }
  if (p.sword) eq.atk += 3;
  if (p.armor) eq.def += 2;
  if (p.amulet) { eq.atk += 2; eq.def += 2; }
  p.equipmentStats = eq;
  p.equippedPieces = pieces;
  // r167 conjunto menor da Maré (anel+manto), público p/ parceiro
  p.mareSet = ["anel", "armadura"].filter((slot) => {
    const it = p.inventory.find((i) => i.id === p.equipped[slot] && i.slot === slot);
    return it && (it.catalogId === "anel_da_mare" || it.catalogId === "manto_da_mare");
  }).length >= 2;
  p.minaSet = ["luvas", "armadura"].filter((slot) => { // r176
    const it = p.inventory.find((i) => i.id === p.equipped[slot] && i.slot === slot);
    return it && (it.catalogId === "luvas_da_mina" || it.catalogId === "couraca_da_mina");
  }).length >= 2;
  const weapon = p.inventory.find((i) => i.id === p.equipped.espada) || null;
  p.activeWeaponId = weapon ? weapon.id : null;
  p.weaponType = weapon ? (weapon.weaponType || "espada")
    : p.classChosen ? { cavaleiro: "espada", patrulheiro: "arco", mago: "cajado",
        ladino: "adaga", clerigo: "maca" }[p.classId] || "espada" : "espada";
  p.weaponCatalogId = weapon ? weapon.catalogId || null : null;
  p.weapons = p.inventory.filter((i) => i.slot === "espada").map((i) => ({
    id: i.id, name: i.name, weaponType: i.weaponType || "espada",
    catalogId: i.catalogId || null,
    atk: i.atk || 0, def: i.def || 0, hp: i.hp || 0, mp: i.mp || 0,
  }));
  const oldMaxHp = p.maxHp, oldMaxMp = p.maxMp;
  const st = coopHeroStats(p);
  p.maxHp = st.maxHp; p.maxMp = st.maxMp;
  if (!preserveCurrent) {
    if (Number.isFinite(oldMaxHp) && p.maxHp > oldMaxHp) p.hp += p.maxHp - oldMaxHp;
    if (Number.isFinite(oldMaxMp) && p.maxMp > oldMaxMp) p.mp += p.maxMp - oldMaxMp;
  }
  p.hp = Math.max(0, Math.min(p.hp ?? p.maxHp, p.maxHp));
  p.mp = Math.max(0, Math.min(p.mp ?? p.maxMp, p.maxMp));
  return p;
}

/**
 * Migração segura de campanhas antigas (Missões 01–03): completa
 * defaults SEM herdar sessão/classe de fixture. Classe avançada só é
 * reconhecida com evidência de cerimônia na própria campanha.
 */
export function normalizeCampaign(state) {
  const w = state.world || (state.world = {});
  const dw = defaultWorld();
  if (w.region === "pedraverde" || !w.region) w.region = "vila";
  for (const k of ["chapter", "steps", "grace", "ngPlusTier"])
    if (!Number.isInteger(w[k])) w[k] = dw[k];
  // r141: campanha legada sem clockSteps deriva steps×2 (mesma fase/Lua).
  if (!Number.isInteger(w.clockSteps) || w.clockSteps < 0) w.clockSteps = w.steps * 2;
  w.flags = { ...dw.flags, ...(w.flags || {}) };
  // Compatibilidade Missão 03: flags soltas antigas.
  if (w.flags.dragonDead) w.flags.bossDead = true;
  if (!Array.isArray(w.flags.mushTaken)) w.flags.mushTaken = [false, false, false];
  w.flags.shroomsGot = Math.max(w.flags.shroomsGot || 0,
    w.flags.mushTaken.filter(Boolean).length);
  w.quests = { ...dw.quests, ...(w.quests || {}) };
  w.qprog = { ...dw.qprog, ...(w.qprog || {}) };
  w.marks = w.marks && typeof w.marks === "object" ? w.marks : {};
  w.fragments = Array.isArray(w.fragments) ? w.fragments : [];
  for (const k of ["travel", "encounter", "dialogue", "ping", "ngPlusPending", "lastBattle"])
    if (!(k in w)) w[k] = null;
  // Campanha antiga sem o evento: agenda a próxima lua sem quebrar nada.
  w.luaSangrenta = luaSanitizeState(w.luaSangrenta, w.clockSteps);
  // Expansão: campanha antiga ganha clima/pistas padrão (idempotente).
  w.expansao = expansaoSanitize({ campanha: w.expansao }).campanha;
  // Missão 07: diálogo é por jogador. Migração de campanha travada:
  // diálogo global antigo só sobrevive para quem o iniciou; sem dono
  // válido, é descartado (nunca reabre modal para a dupla).
  if (!w.dialogues || typeof w.dialogues !== "object") w.dialogues = {};
  for (const [pid, d] of Object.entries(w.dialogues))
    if (!d || d.startedBy !== pid || !state.players?.[pid]) delete w.dialogues[pid];
  if (w.dialogue?.startedBy && state.players?.[w.dialogue.startedBy] &&
      !w.dialogues[w.dialogue.startedBy])
    w.dialogues[w.dialogue.startedBy] = w.dialogue;
  if (w.dialogue && !w.dialogue.startedBy) w.dialogue = null;
  if (w.questProposal && (!w.questProposal.id || !w.questProposal.questId ||
      !state.players?.[w.questProposal.proposedBy])) w.questProposal = null;
  // Pausa do TTL (respondedor desconectado): campo aditivo; valor
  // inválido some sem derrubar a proposta (save antigo não o tem).
  if (w.questProposal && w.questProposal.ttlPausedAt !== undefined &&
      !Number.isFinite(w.questProposal.ttlPausedAt))
    delete w.questProposal.ttlPausedAt;
  // Playtest 2026-12-14: propositor ficava preso no diálogo "Avisei
  // seu companheiro" enquanto a proposta esperava. Campanha já
  // travada recupera: diálogo sem escolhas do propositor some, a
  // proposta continua viva e respondível pelo banner.
  if (w.questProposal) {
    const pd = w.dialogues[w.questProposal.proposedBy];
    if (pd && !(pd.choices && pd.choices.length)) {
      delete w.dialogues[w.questProposal.proposedBy];
      if (w.dialogue?.startedBy === w.questProposal.proposedBy) w.dialogue = null;
    }
  }
  if (!w.doisDeTres || typeof w.doisDeTres !== "object")
    w.doisDeTres = { done: !!w.flags.capitulo2Concluido, balsamoPending: {} };
  if (!w.doisDeTres.balsamoPending) w.doisDeTres.balsamoPending = {};
  const ceremonyEvidence = !!w.flags.ceremonyComplete || w.chapter >= 2 ||
    w.fragments.length > 0;
  Object.values(state.players || {}).forEach((p, i) => {
    const hadClassChosen = typeof p.classChosen === "boolean";
    const dp = defaultPlayerFields();
    for (const [k, v] of Object.entries(dp))
      if (p[k] === undefined) p[k] = structuredClone(v);
    if (!Number.isInteger(p.slot)) p.slot = i;
    if (!hadClassChosen) {
      p.classChosen = ceremonyEvidence && CLASSES.some((c) => c.id === p.classId);
      if (!p.classChosen) p.classId = "cavaleiro"; // não herda classe de sessão/fixture
      p.ceremonyCycleDone = p.classChosen;
    }
    if (!CLASSES.some((c) => c.id === p.classId)) p.classId = "cavaleiro";
    p.expansao = expansaoSanitize({ jogador: p.expansao }).jogador;
    p.talents = { ...dp.talents, ...(p.talents || {}) };
    p.pity = p.pity && p.pity.sinceRare !== undefined ? p.pity : dp.pity;
    p.obtained = p.obtained && typeof p.obtained === "object" ? p.obtained : dp.obtained;
    for (let r = 0; r < 5; r++)
      if (!Array.isArray(p.obtained[String(r)])) p.obtained[String(r)] = [];
    refreshPlayer(p, { preserveCurrent: true });
  });
  if (w.encounter && state.phase === "active") state.phase = "encounter";
  return state;
}

/* ---------- Relógio de fase, fragmentos e portões ---------- */
/** Fase do servidor: relógio coletivo da dupla (r141: ciclo 300). */
export function phaseOf(state) {
  const clock = Number.isInteger(state.world.clockSteps)
    ? state.world.clockSteps : (state.world.steps || 0) * 2;
  const c = clock % LUA_CYCLE_STEPS;
  return c < LUA_DUSK_AT ? "Dia" : c < LUA_NIGHT_AT ? "Entardecer" : "Noite";
}
export const mark = (state, key) => state.world.marks[key] === "done";
export const setMark = (state, key, value = "done") => { state.world.marks[key] = value; };
export const fragmentPossession = (state, id) =>
  state.world.fragments.includes(id === "fragmento_da_mare" ? "mare" : "brasa") ||
  mark(state, id);
export function fragmentProgress(state, id) {
  if ((state.world.ngPlusTier || 0) === 0) return fragmentPossession(state, id);
  return mark(state, id === "fragmento_da_mare" ? "costa_rainha" : "minas_forja_cega");
}
export const playersOf = (state) =>
  Object.values(state.players).sort((a, b) => a.slot - b.slot);
export const ceremonyCompleteBoth = (state) =>
  playersOf(state).length === 2 &&
  playersOf(state).every((p) => p.classChosen && p.ceremonyCycleDone);
export function canEnterRegion(state, regionId, worldData) {
  const isNew = [worldData.costaId, worldData.minasId, worldData.coracaoId].includes(regionId);
  if (!isNew) return null;
  if (!ceremonyCompleteBoth(state))
    return "Costa/Minas só após os dois concluírem a cerimônia de Eldrin";
  if (regionId !== worldData.costaId && !fragmentProgress(state, "fragmento_da_mare"))
    return "As Minas de Brasa pedem o Fragmento da Maré: derrote a Harpia Rainha na Costa";
  if (regionId === worldData.coracaoId && !mark(state, "chave_da_mina"))
    return "O Coração da Mina pede a Chave da Mina (Capataz Possuído, no portão)";
  return null;
}
export const classNestId = (p) => SOLO?.costaClassNest[p.classId] || "ninho_ponte";
export const farolCommonDone = (state) =>
  mark(state, "costa_ninho_destrocos") && mark(state, "costa_ninho_ruinas");
export const farolReadyFor = (state, p) =>
  state.world.quests.o_farol_apagado === "active" && farolCommonDone(state) &&
  p.classNestDone && p.classObjectiveDone;
export const doisDeTresEligible = (state) =>
  state.world.quests.o_coracao_da_mina === "done" &&
  fragmentPossession(state, "fragmento_da_mare") &&
  fragmentPossession(state, "fragmento_da_brasa") &&
  fragmentProgress(state, "fragmento_da_mare") &&
  fragmentProgress(state, "fragmento_da_brasa") &&
  !state.world.doisDeTres.done;

/* ---------- Bolsa de restauração e concessão de itens ---------- */
export function restorativeCount(p) {
  let n = (p.potions || 0) + (p.potionsMaior || 0) + (p.essences || 0) + (p.elixirs || 0);
  for (const id of SOLO?.restorativeBagIds || []) n += (p.bag || {})[id] || 0;
  return n;
}
export const restorativeFits = (p, n = 1) =>
  restorativeCount(p) + n <= (SOLO?.restorativeCap ?? 99);
export const RESTORATIVE_GOLD_VALUE = { potions: 7, potionsMaior: 12, essences: 6, elixirs: 13,
  tonico_salino: 4, infusao_da_mare: 6, balsamo_da_mina: 9 };
/** Recompensa por jogador (r81): cabe até 99; excedente vira ouro
 *  (metade do preço) — missão coletiva nunca trava por um jogador. */
export function grantRestorativeOrGold(p, key, n) {
  const room = Math.max(0, (SOLO?.restorativeCap ?? 99) - restorativeCount(p));
  const given = Math.min(n, room);
  if (given > 0) {
    if (key === "potions" || key === "potionsMaior" || key === "essences" || key === "elixirs") p[key] = (p[key] || 0) + given;
    else p.bag[key] = (p.bag[key] || 0) + given;
  }
  const gold = (n - given) * (RESTORATIVE_GOLD_VALUE[key] || 0);
  if (gold > 0) p.gold += gold;
  return { given, gold };
}
const isRestorativeId = (id) => {
  if (id === "elixir_mp" || id === "pocao_maior") return true;
  const c = catalogItem(id);
  return !!(c && c.category === "consumivel" && c.effect && (c.effect.hp || c.effect.mp));
};
function pendLoot(p, id) {
  if (!p.pendingLoot) p.pendingLoot = id;
  else (p.pendingLootQueue || (p.pendingLootQueue = [])).push(id);
  return { kind: "catalog", pick: id, pending: true };
}
export function makeCatalogEquipment(p, id) {
  const c = catalogItem(id);
  if (!c || !c.slot) return null;
  return { id: p.nextItemId++, slot: c.slot, rarity: c.rarity, level: p.level || 1,
    name: c.name, catalogId: c.id, weaponType: c.weaponType || undefined, grade: 0,
    atk: c.stats.atk || 0, def: c.stats.def || 0, hp: c.stats.hp || 0, mp: c.stats.mp || 0 };
}
/** Concessão do catálogo extraído (solo grantCatalogItem). */
export function grantCatalogItem(p, id) {
  if (isRestorativeId(id) && !restorativeFits(p, 1)) return pendLoot(p, id);
  if (id === "elixir_mp") { p.essences++; return { kind: "catalog", pick: id }; }
  if (id === "pocao_maior") { p.potionsMaior = (p.potionsMaior || 0) + 1; return { kind: "catalog", pick: id }; }
  const c = catalogItem(id);
  if (!c) return { kind: "catalog", pick: id, unknown: true };
  if (c.slot) {
    if (p.inventory.length >= 500) return pendLoot(p, id);
    const item = makeCatalogEquipment(p, id);
    p.inventory.push(item);
    return { kind: "catalog", pick: id, item };
  }
  p.bag[id] = (p.bag[id] || 0) + 1;
  return { kind: "catalog", pick: id, total: p.bag[id] };
}
/** Concessão de decisão de loot Tier 2 com catálogo extraído. */
export function grantLootDecision(p, d) {
  if (d.kind === "fragment") {
    p.fragments = (p.fragments || 0) + 1;
    return { kind: "fragment", fragment: true, rarity: d.rarity, total: p.fragments };
  }
  if (d.kind === "dawn") {
    const sd = SLOT_DEFS.find((x) => x.id === d.slot);
    const lf = 1 + (Math.max(1, p.level || 1) - 1) * 0.25;
    const sc = (base) => base > 0 ? Math.max(1, Math.round(base * lf * RARITY_MULT[d.rarity])) : 0;
    const item = { id: p.nextItemId++, slot: d.slot, rarity: d.rarity,
      level: Math.max(1, p.level || 1), name: sd.label + " do Amanhecer",
      atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp) };
    (p.obtained[String(d.rarity)] || (p.obtained[String(d.rarity)] = [])).push(d.slot);
    if (p.inventory.length >= 500) {
      const pendId = "amanhecer:" + d.slot + ":" + d.rarity;
      if (!p.pendingLoot) p.pendingLoot = pendId;
      else (p.pendingLootQueue || (p.pendingLootQueue = [])).push(pendId);
      return { kind: "dawn", rarity: d.rarity, pending: true, pendingId: pendId };
    }
    p.inventory.push(item);
    return { kind: "dawn", rarity: d.rarity, item };
  }
  return { ...grantCatalogItem(p, d.pick), rarity: d.rarity };
}
/** Resgate de pendingLoot: uma vez, só com espaço (solo claimPendingLoot). */
export function claimPendingLoot(p) {
  if (!p.pendingLoot && p.pendingLootQueue?.length)
    p.pendingLoot = p.pendingLootQueue.shift();
  if (!p.pendingLoot) return { ok: false, error: "nenhum item guardado para resgate" };
  const id = p.pendingLoot;
  if (id.startsWith("kit:")) {
    if (p.inventory.length >= 500) return { ok: false, error: "mochila cheia (500)" };
    const k = SOLO.kitItems[id.slice(4)];
    if (!k) return { ok: false, error: "kit guardado desconhecido" };
    p.pendingLoot = null;
    p.inventory.push({ id: p.nextItemId++, slot: "espada", rarity: 0,
      level: p.level || 1, name: k.name, catalogId: id.slice(4),
      weaponType: k.weaponType, grade: 0, atk: k.stats.atk, def: k.stats.def,
      hp: k.stats.hp, mp: k.stats.mp });
    if (p.pendingLootQueue?.length) p.pendingLoot = p.pendingLootQueue.shift();
    refreshPlayer(p);
    return { ok: true, claimed: id };
  }
  if (id.startsWith("amanhecer:")) {
    if (p.inventory.length >= 500) return { ok: false, error: "mochila cheia (500)" };
    const [, slot, rarity] = id.split(":");
    const d = grantLootDecision(p, { kind: "dawn", slot, rarity: Number(rarity) });
    p.pendingLoot = null;
    if (p.pendingLootQueue?.length) p.pendingLoot = p.pendingLootQueue.shift();
    refreshPlayer(p);
    return { ok: true, claimed: id, loot: d };
  }
  if (isRestorativeId(id) && !restorativeFits(p, 1))
    return { ok: false, error: "bolsa de restauração cheia: use um consumível e volte" };
  const c = catalogItem(id);
  if (c?.slot && p.inventory.length >= 500)
    return { ok: false, error: "mochila cheia (500)" };
  p.pendingLoot = null;
  const g = grantCatalogItem(p, id);
  if (g.pending) return { ok: false, error: "sem espaço para resgatar agora" };
  if (p.pendingLootQueue?.length) p.pendingLoot = p.pendingLootQueue.shift();
  refreshPlayer(p);
  return { ok: true, claimed: id, loot: g };
}
export function grantXpGold(p, xp, gold) {
  p.gold = (p.gold || 0) + gold;
  const host = { level: p.level || 1, xp: p.xp || 0, hp: p.hp, maxHp: p.baseMaxHp,
    mp: p.mp, maxMp: p.baseMaxMp, atk: p.atk, def: p.def, talentPts: p.talentPts || 0 };
  const beforeHp = Math.min(p.baseMaxHp, p.hp), beforeMp = Math.min(p.baseMaxMp, p.mp);
  const events = applyXp(host, xp);
  p.level = host.level; p.xp = host.xp; p.atk = host.atk; p.def = host.def;
  p.baseMaxHp = host.maxHp; p.baseMaxMp = host.maxMp; p.talentPts = host.talentPts;
  refreshPlayer(p, { preserveCurrent: true });
  p.hp = Math.min(p.maxHp, p.hp + Math.max(0, host.hp - beforeHp));
  p.mp = Math.min(p.maxMp, p.mp + Math.max(0, host.mp - beforeMp));
  return events;
}
/** Paga recompensa coletiva uma vez por destinatário (os dois). */
function payBoth(state, events, label, pay) {
  for (const p of playersOf(state)) {
    const detail = pay(p) || {};
    refreshPlayer(p);
    events.push({ type: "quest.reward", quest: label, playerId: p.id, ...detail });
  }
}

/* ---------- Diálogos e missões ---------- */
const line = (who, text) => ({ who, text });
function dialogLines(ids) {
  return ids.map((id) => SOLO.dialogNodes[id])
    .filter(Boolean).map((n) => line(n.who, n.text));
}
function setDialogue(state, npc, actor, lines, choices, stage) {
  // Diálogo individual (Missão 07): só quem interage entra na UI;
  // world.dialogue é espelho de compatibilidade do último diálogo.
  if (!state.world.dialogues) state.world.dialogues = {};
  const dlg = { npcId: npc.id, name: npc.name, region: state.world.region,
    startedBy: actor.id, lines, choices: choices || [], stage: stage || null,
    kind: stage && /cerimonia/.test(stage) ? "classe"
      : choices && choices.length ? "missao" : "informativo" };
  state.world.dialogues[actor.id] = dlg;
  state.world.dialogue = dlg;
  return dlg;
}
export function clearDialogue(state, playerId) {
  if (state.world.dialogues) delete state.world.dialogues[playerId];
  if (state.world.dialogue?.startedBy === playerId) state.world.dialogue = null;
}
export function clearAllDialogues(state) {
  state.world.dialogues = {};
  state.world.dialogue = null;
}
const ACCEPT = [{ id: "aceitar", label: "ACEITAR" }, { id: "depois", label: "DEPOIS" }];

/**
 * Interação com NPC: devolve {dialogue} ou {error}. Efeitos só na
 * transição coletiva (aceite/entrega) e pagam os dois uma vez.
 * choice: "aceitar"|"depois" nas ofertas; classId na cerimônia.
 */

/* ---------- Aceite remoto de quests (Missão 07.1) ----------
 * A interage fisicamente e escolhe aceitar; com dupla, isso cria
 * proposta pendente em vez de ativar. B responde de qualquer posição
 * (quest.respond no room.js). Entregas/recompensas não passam por
 * aqui: só a ATIVAÇÃO coletiva da missão. */
export const QUEST_META = {
  principal: { name: "A Lâmina do Amanhecer", objective: "Ouvir Eldrin e partir de Pedraverde" },
  slimes: { name: "Slimes na floresta", objective: "Derrotar 4 slimes" },
  shrooms: { name: "Cogumelos brilhantes", objective: "Coletar 3 cogumelos" },
  goblins: { name: "Ferramentas do Borin", objective: "Derrotar 3 goblins" },
  o_farol_apagado: { name: "O farol apagado", objective: "Limpar os ninhos dos destroços e das ruínas" },
  a_rainha_do_farol: { name: "A Rainha do farol", objective: "Subir a escada e enfrentar a Harpia Rainha" },
  destrocos_de_familia: { name: "Destroços de família", objective: "Recuperar os pertences de Tomas" },
  fumaca_nas_montanhas: { name: "Fumaça nas montanhas", objective: "Confirmar a boca do poço nas Minas" },
  o_coracao_da_mina: { name: "O Coração da Mina", objective: "Descer até a forja cega" },
  o_bau_do_capataz: { name: "O baú do capataz", objective: "Recuperar a lista do turno" },
  o_turno_que_nao_voltou: { name: "O turno que não voltou", objective: "Memorial de Pedraverde, junto à forja" },
  a_luz_que_nao_apaga: { name: "A luz que não apaga", objective: "Derrotar a Sentinela no interior do Farol" },
  rede_de_dois: { name: "Rede de dois", objective: "Segurar as cordas da rede na Maré Baixa" },
};
export function questIsAvailable(state, questId) {
  const w = state.world;
  if (questId === "principal") return !w.flags.questMain;
  return w.quests[questId] === "none" || w.quests[questId] === undefined; // r164 save aditivo
}
export function activateQuest(state, questId, events) {
  const w = state.world;
  if (!questIsAvailable(state, questId)) return false;
  if (questId === "principal") {
    w.flags.questMain = true;
    payBoth(state, events, "principal", (p) => { const g = grantRestorativeOrGold(p, "potions", 2); return { potions: g.given, gold: g.gold }; });
  } else {
    w.quests[questId] = "active";
    if (questId === "shrooms") w.qprog.shrooms = w.flags.shroomsGot || 0;
    if (questId === "fumaca_nas_montanhas") setMark(state, "mapa_de_brann");
  }
  events.push({ type: "quest.accepted", quest: questId });
  return true;
}
/** Retorna a proposta criada/existente, {error} se já há outra em
 * oferta, ou null se ativa direto (solo). */
export function proposeQuest(state, actor, npc, questId, events) {
  if (playersOf(state).length < 2) return null;
  const cur = state.world.questProposal; // expiração: sweep no room (relógio do comando)
  if (cur && cur.questId === questId) return cur; // mesma missão: idempotente
  if (cur) return { error: "já há uma missão em oferta: “" + cur.name +
    "” (proposta por " + (cur.proposedByName || "seu companheiro") +
    "). Aceitem, recusem ou cancelem essa proposta antes de propor outra." };
  const meta = QUEST_META[questId] || { name: questId, objective: "" };
  const proposal = { id: "qp-" + questId + "-" + (state.revision + 1),
    questId, npcId: npc.id, npcName: npc.name, name: meta.name,
    objective: meta.objective, proposedBy: actor.id,
    proposedByName: actor.name, expiresAt: null };
  state.world.questProposal = proposal;
  events.push({ type: "quest.proposed", proposal: { ...proposal } });
  return proposal;
}
export function respondQuestProposal(state, player, proposalId, accept, events, now) {
  const cur = state.world.questProposal;
  if (!cur || cur.id !== proposalId) return { error: "proposta inexistente ou já encerrada" };
  if (cur.expiresAt && now > cur.expiresAt && !cur.ttlPausedAt) {
    state.world.questProposal = null;
    events.push({ type: "quest.proposal_expired", proposalId });
    return { error: "proposta expirada; falem com o NPC de novo", expired: true };
  }
  if (cur.proposedBy === player.id)
    return { error: "quem propôs não responde: aguardando o companheiro" };
  const clearNpcDialogues = () => {
    for (const [pid, d] of Object.entries(state.world.dialogues || {}))
      if (d && d.npcId === cur.npcId) clearDialogue(state, pid);
  };
  if (!accept) { state.world.questProposal = null; clearNpcDialogues();
    events.push({ type: "quest.proposal_refused", proposalId, quest: cur.questId, by: player.id });
    return { ok: true, refused: true };
  }
  if (!activateQuest(state, cur.questId, events))
    return { error: "missão não está mais disponível" }; // proposta preservada
  state.world.questProposal = null; clearNpcDialogues();
  events.push({ type: "quest.proposal_accepted", proposalId, quest: cur.questId, by: player.id });
  return { ok: true, accepted: true };
}
export function cancelQuestProposal(state, player, events) {
  const cur = state.world.questProposal;
  if (!cur) return { error: "nenhuma proposta pendente" };
  if (cur.proposedBy !== player.id) return { error: "só quem propôs cancela (o parceiro pode recusar)" };
  state.world.questProposal = null;
  for (const [pid, d] of Object.entries(state.world.dialogues || {}))
    if (d && d.npcId === cur.npcId) clearDialogue(state, pid);
  events.push({ type: "quest.proposal_cancelled", proposalId: cur.id, quest: cur.questId });
  return { ok: true };
}

export function interactNpc(state, actor, npc, choice, events) {
  const w = state.world, q = w.quests;
  const dlg = (lines, choices, stage) => ({ dialogue: setDialogue(state, npc, actor, lines, choices, stage) });
  // Resgate automático ao falar com Maren/Tomas/Brann (solo).
  if (["maren", "tomas", "brann"].includes(npc.id) && actor.pendingLoot) {
    const claimed = claimPendingLoot(actor);
    if (claimed.ok) events.push({ type: "loot.claimed", playerId: actor.id, claimed: claimed.claimed });
  }
  if (npc.id === "anciao") {
    if (w.doisDeTres.done) {
      if (w.doisDeTres.balsamoPending[actor.id]) {
        if (!restorativeFits(actor, 1))
          return dlg([line(npc.name, "Seu Bálsamo da Mina espera aqui: use um consumível e volte.")]);
        delete w.doisDeTres.balsamoPending[actor.id];
        actor.bag.balsamo_da_mina = (actor.bag.balsamo_da_mina || 0) + 1;
        events.push({ type: "quest.reward", quest: "dois_de_tres", playerId: actor.id, item: "balsamo_da_mina" });
        return dlg([line(npc.name, "Leve o Bálsamo da Mina. Descanse em Pedraverde.")]);
      }
      return dlg([line(npc.name, "A Rainha caiu e as forjas se calaram. Quanto à terceira pedra, lembre-se do nome de Malachar.")]);
    }
    if (doisDeTresEligible(state)) {
      w.doisDeTres.done = true;
      w.flags.capitulo2Concluido = true;
      payBoth(state, events, "dois_de_tres", (p) => {
        if (restorativeFits(p, 1)) {
          p.bag.balsamo_da_mina = (p.bag.balsamo_da_mina || 0) + 1;
          return { item: "balsamo_da_mina" };
        }
        w.doisDeTres.balsamoPending[p.id] = true;
        return { item: "balsamo_da_mina", pending: true };
      });
      events.push({ type: "quest.completed", quest: "dois_de_tres" });
      return dlg(SOLO.fechamentoBoxes.map((t) => line(npc.name, t)), [], "dois_de_tres");
    }
    /* r129 (L35-1): cerimônia coop com prévia e confirmação — o
       toque numa classe mostra o caminho, só CONFIRMAR sela. */
    const ceremonyPreview = (cid, swap) => {
      const info = SOLO.classCeremony[cid], cls = classByIdOf(cid);
      return dlg([line(npc.name, info.line1 + " " + info.line2),
        line(npc.name, "Arma: " + info.weaponLabel + " · crítico base " +
          Math.round(cls.baseCrit * 100) + "%" +
          (cls.magicPowerFactor ? " · poder mágico ×1,4" : "") +
          ". Incumbência: " + info.quest)],
        [{ id: "confirmar:" + cid, label: (swap ? "CONFIRMAR TROCA: " : "CONFIRMAR: ") + cid.toUpperCase() },
         { id: "voltar", label: "VOLTAR — ver outros caminhos" }], "cerimonia");
    };
    const ceremonyLabel = (c) => c.id.toUpperCase() + " — " +
      SOLO.classCeremony[c.id].line2 + " Arma: " + SOLO.classCeremony[c.id].weaponLabel + ".";
    if (w.flags.bossDead && !actor.ceremonyCycleDone) {
      if (choice && choice.startsWith("confirmar:") &&
          CLASSES.some((c) => c.id === choice.slice(10))) {
        const cid = choice.slice(10);
        const r = chooseCeremony(state, actor, cid, events);
        if (r.error) return r;
        return dlg([line(npc.name, "O caminho está escolhido: " +
          ({cavaleiro:"Cavaleiro",patrulheiro:"Patrulheiro",mago:"Mago",ladino:"Ladino",clerigo:"Clérigo"})[cid] + ". " +
          (ceremonyCompleteBoth(state)
            ? "A estrada da Costa está aberta para a dupla."
            : "Aguarde seu companheiro escolher também."))], [], "cerimonia");
      }
      if (choice && CLASSES.some((c) => c.id === choice) &&
          !(w.ngPlusTier > 0 && actor.classChosen))
        return ceremonyPreview(choice, false);
      const choices = (w.ngPlusTier > 0 && actor.classChosen)
        ? [{ id: "confirmar:" + actor.classId, label: "RETORNAR COMO " + actor.classId.toUpperCase() }]
        : CLASSES.map((c) => ({ id: c.id, label: ceremonyLabel(c) }));
      return dlg([line(npc.name, "Malachar caiu. Toque num caminho para ver a prévia — nada sela antes de confirmar.")], choices, "cerimonia");
    }
    if (w.flags.bossDead && actor.classChosen && !actor.ceremonySwapUsed &&
        !actor.ceremonyLeftVillage && w.ngPlusTier === 0) {
      if (choice && choice.startsWith("confirmar:") &&
          CLASSES.some((c) => c.id === choice.slice(10)) && choice.slice(10) !== actor.classId) {
        const cid = choice.slice(10);
        const r = chooseCeremony(state, actor, cid, events);
        if (r.error) return r;
        return dlg([line(npc.name, "Troca feita e selada: " + ({cavaleiro:"Cavaleiro",patrulheiro:"Patrulheiro",mago:"Mago",ladino:"Ladino",clerigo:"Clérigo"})[cid] + ".")], [], "cerimonia_troca");
      }
      if (choice && CLASSES.some((c) => c.id === choice) && choice !== actor.classId)
        return ceremonyPreview(choice, true);
      return dlg([line(npc.name, "Ainda pode trocar de caminho uma vez, enquanto não deixar Pedraverde. Toque para ver a prévia.")],
        CLASSES.filter((c) => c.id !== actor.classId)
          .map((c) => ({ id: c.id, label: "TROCAR: " + ceremonyLabel(c) })), "cerimonia_troca");
    }
    if (w.flags.bossDead) {
      const hint = fragmentProgress(state, "fragmento_da_brasa") &&
          q.o_coracao_da_mina !== "done"
        ? "O Fragmento da Brasa ainda está quente. Leve-o a Brann, no acampamento das Minas."
        : fragmentProgress(state, "fragmento_da_mare")
          ? "Com o Fragmento da Maré em mãos, siga pela estrada das Minas. Brann montou um posto de resgate na entrada."
          : "A estrada para a Costa está aberta. Procure Maren no Farol Partido.";
      return dlg([line(npc.name, hint)]);
    }
    if (!w.flags.questMain) {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "principal", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "principal", events);
        return dlg(dialogLines(["anciao.oferta.1", "anciao.oferta.2", "anciao.oferta.3", "anciao.oferta.4"]));
      }
      if (choice === "depois")
        return dlg([line(npc.name, "Estarei aqui quando estiverem prontos. A missão não some.")]);
      return dlg(dialogLines(["anciao.oferta.1", "anciao.oferta.2", "anciao.oferta.3", "anciao.oferta.4"]),
        ACCEPT, "oferta_principal");
    }
    return dlg(dialogLines(["anciao.lembrete.1"]));
  }
  if (npc.id === "lia") {
    if (q.slimes === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "slimes", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "slimes", events);
        return dlg(dialogLines(["lia.oferta.1", "lia.oferta.2"]));
      }
      return dlg(dialogLines(["lia.oferta.1", "lia.oferta.2"]), ACCEPT, "oferta_slimes");
    }
    if (q.slimes === "active" && w.qprog.slimes >= 4) {
      q.slimes = "done";
      payBoth(state, events, "slimes", (p) => { p.gold += 25; return { gold: 25 }; });
      events.push({ type: "quest.completed", quest: "slimes" });
      return dlg(dialogLines(["lia.entrega.1"]));
    }
    if (q.slimes === "active")
      return dlg([line(npc.name, "Os slimes continuam na floresta. Vocês já derrotaram " +
        Math.min(w.qprog.slimes, 4) + " de 4.")]);
    return dlg(dialogLines(["lia.feita.1"]));
  }
  if (npc.id === "mira") {
    refreshPlayer(actor, { preserveCurrent: true });
    actor.hp = actor.maxHp; actor.mp = actor.maxMp; // cura da Mira (quem fala)
    events.push({ type: "npc.healed", npcId: "mira", playerId: actor.id });
    if (q.shrooms === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "shrooms", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "shrooms", events);
        return dlg(dialogLines(["mira.base.1", "mira.oferta.1"]));
      }
      return dlg(dialogLines(["mira.base.1", "mira.oferta.1"]), ACCEPT, "oferta_shrooms");
    }
    if (q.shrooms === "active" && w.qprog.shrooms >= 3) {
      q.shrooms = "done";
      payBoth(state, events, "shrooms", (p) => { const g = grantRestorativeOrGold(p, "elixirs", 2); return { elixirs: g.given, gold: g.gold }; });
      events.push({ type: "quest.completed", quest: "shrooms" });
      return dlg(dialogLines(["mira.base.1", "mira.entrega.1"]));
    }
    if (q.shrooms === "active")
      return dlg([line(npc.name, "Vocês têm " + Math.min(w.qprog.shrooms, 3) +
        " de 3 cogumelos brilhantes.")]);
    return dlg(dialogLines(["mira.base.1"]));
  }
  if (npc.id === "sibila") { // r178 rumor por jogador, autoridade servidor
    if (choice === "aceitar") {
      if (actor.rumor) return dlg([line(npc.name, "Você já segue um rumor: " + actor.rumor.label + ".")]);
      if ((actor.gold || 0) < 20) return dlg([line(npc.name, "Um rumor custa 20 de ouro.")]);
      const visited = state.world.marks || {};
      const pois = [
        ...(!state.world.flags.chestOpen
          ? [{ map: "vila", x: 20, y: 14, label: "baú a leste de Pedraverde" }] : []),
        ...(visited["visited:minas_de_brasa"] || fragmentProgress(state, "fragmento_da_mare")
          ? [{ map: "minas_de_brasa", x: 19, y: 3, label: "parede quente nas Minas" }] : []),
      ];
      if (!pois.length) return dlg([line(npc.name, "Você já conhece os lugares que eu desenharia. Não cobro por mapa já lido.")]);
      const poi = pois[pois.length - 1];
      actor.gold -= 20; actor.rumor = poi;
      events.push({ type: "rumor.bought", playerId: actor.id });
      return dlg([line(npc.name, "Rumor marcado: " + poi.label + ". Cada um segue o seu.")]);
    }
    return dlg([line(npc.name, "Não vejo o caminho. Ouço onde ele pisa. Um rumor de região conhecida: 20 de ouro.")],
      ACCEPT, "oferta_rumor");
  }
  if (npc.id === "borin") {
    if (q.goblins === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "goblins", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "goblins", events);
        return dlg(dialogLines(["borin.base.1", "borin.oferta.1"]));
      }
      return dlg(dialogLines(["borin.base.1", "borin.oferta.1"]), ACCEPT, "oferta_goblins");
    }
    if (q.goblins === "active" && w.qprog.goblins >= 3) {
      q.goblins = "done";
      payBoth(state, events, "goblins", (p) => { p.gold += 40; const g = grantRestorativeOrGold(p, "potions", 1); return { gold: 40 + g.gold, potions: g.given }; });
      events.push({ type: "quest.completed", quest: "goblins" });
      return dlg(dialogLines(["borin.entrega.1"]));
    }
    return dlg(dialogLines(["borin.base.1"]));
  }
  if (npc.id === "maren") {
    if (q.a_rainha_do_farol === "active" && mark(state, "costa_rainha") &&
        fragmentPossession(state, "fragmento_da_mare")) {
      q.a_rainha_do_farol = "done";
      payBoth(state, events, "a_rainha_do_farol", (p) => {
        const g = grantRestorativeOrGold(p, "tonico_salino", 1);
        return { xp: 113, gold: 135 + g.gold, item: g.given ? "tonico_salino" : null,
          levelEvents: grantXpGold(p, 113, 135) };
      });
      events.push({ type: "quest.completed", quest: "a_rainha_do_farol" });
      return dlg([line(npc.name, "É o Fragmento da Maré, sim. Guardem-no e contem a Eldrin onde o acharam.")]);
    }
    if (q.a_luz_que_nao_apaga !== "done" && q.o_farol_apagado === "done" && mark(state, "costa_farol_sentinela")) { // leva190 retroativa payBoth
      q.a_luz_que_nao_apaga = "done";
      payBoth(state, events, "a_luz_que_nao_apaga", (p) => {
        const g = grantCatalogItem(p, "anel_da_mare");
        return { xp: 30, gold: 45, item: "anel_da_mare", levelEvents: grantXpGold(p, 30, 45) };
      });
      events.push({ type: "quest.completed", quest: "a_luz_que_nao_apaga" });
      return dlg([line(npc.name, "A Sentinela caiu e a lanterna gira limpa. Tomem o Anel da Maré, um para cada um.")]);
    }
    if (q.o_farol_apagado === "done" && q.a_luz_que_nao_apaga !== "active" && q.a_luz_que_nao_apaga !== "done" &&
        !mark(state, "costa_farol_sentinela")) {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "a_luz_que_nao_apaga", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "a_luz_que_nao_apaga", events);
        return dlg([line(npc.name, "Entrem no Farol Partido e derrotem a Sentinela. Defendam quando o feixe marcar.")]);
      }
      return dlg([line(npc.name, "Algo guarda o salão do farol: uma Sentinela de lanterna erguida. O feixe marca o turno seguinte.")], ACCEPT, "oferta_luz");
    }
    if (q.a_luz_que_nao_apaga === "active")
      return dlg([line(npc.name, "A Sentinela guarda o salão. Defendam firme quando o feixe vier.")]);
    if (q.a_rainha_do_farol === "done")
      return dlg([line(npc.name, "A lanterna está limpa. Contem a Eldrin onde acharam o Fragmento da Maré.")]);
    if (q.o_farol_apagado === "active" && playersOf(state).every((p) => farolReadyFor(state, p))) {
      if (!choice)
        return dlg([line(npc.name, "Já consigo chegar à escada. A Rainha se instalou no alto, junto à lanterna.")],
          ACCEPT, "entrega_farol");
      q.o_farol_apagado = "done";
      payBoth(state, events, "o_farol_apagado", (p) => {
        p.gold += 60; p.bag.fibra_costeira = (p.bag.fibra_costeira || 0) + 1;
        return { gold: 60, item: "fibra_costeira" };
      });
      events.push({ type: "quest.completed", quest: "o_farol_apagado" });
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "a_rainha_do_farol", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "a_rainha_do_farol", events);
      }
      return dlg([line(npc.name, choice === "aceitar"
        ? "Subam a escada e tragam o Fragmento da Maré."
        : "Maren continua no pé do farol para a missão da Rainha.")]);
    }
    if (q.o_farol_apagado === "done" && q.a_rainha_do_farol !== "active") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "a_rainha_do_farol", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "a_rainha_do_farol", events);
        return dlg([line(npc.name, "Subam a escada e tragam o Fragmento da Maré.")]);
      }
      return dlg([line(npc.name, "A escada está livre. A Rainha se instalou no alto.")], ACCEPT, "oferta_rainha");
    }
    if (q.a_rainha_do_farol === "active")
      return dlg([line(npc.name, "A escada está livre. A Rainha guarda a lanterna.")]);
    if (q.o_farol_apagado === "active") {
      if (!farolCommonDone(state))
        return dlg([line(npc.name, "Limpem os dois ninhos comuns (destroços e ruínas) e voltem ao pé da torre.")]);
      const pending = playersOf(state).filter((p) => !farolReadyFor(state, p));
      return dlg([line(npc.name, pending.length
        ? "Falta a incumbência de: " + pending.map((p) => p.name).join(", ") + ". " +
          SOLO.costaClassLine[actor.classId]
        : SOLO.costaClassLine[actor.classId])]);
    }
    if (choice === "aceitar") {
      const _qp = proposeQuest(state, actor, npc, "o_farol_apagado", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "o_farol_apagado", events);
      return dlg([line(npc.name, "Limpem os ninhos dos destroços e das ruínas.")]);
    }
    return dlg([line(npc.name, "Sou Maren, do Farol Partido. Os ninhos tomaram o caminho; limpem os dois primeiros.")],
      ACCEPT, "oferta_farol");
  }
  if (npc.id === "ivo") { // r166
    return dlg([line(npc.name, mark(state, "costa_farol_sentinela")
      ? "Vocês calaram a Sentinela. Guardo tônico e rum pelo mesmo preço do Tomas."
      : "Ivo, vigia aposentado. Defendam firme quando o feixe da Sentinela marcar. Tônico e rum na banca, preço do Tomas.")]);
  }
  if (npc.id === "tomas") {
    if (actor.classId === "mago" && actor.classChosen && !actor.tomasProvisao) {
      actor.tomasProvisao = true;
      const prov = grantRestorativeOrGold(actor, "tonico_salino", 2);
      events.push({ type: "quest.reward", quest: "tomas_provisao_mago", playerId: actor.id, item: "tonico_salino", count: prov.given, gold: prov.gold });
    }
    if (q.destrocos_de_familia === "active" && mark(state, "pertences_de_familia")) {
      q.destrocos_de_familia = "done";
      setMark(state, "pertences_de_familia", "none");
      payBoth(state, events, "destrocos_de_familia", (p) => {
        p.gold += 38; const g = grantRestorativeOrGold(p, "infusao_da_mare", 1);
        return { gold: 38 + g.gold, item: g.given ? "infusao_da_mare" : null };
      });
      events.push({ type: "quest.completed", quest: "destrocos_de_familia" });
      return dlg([line(npc.name, "Obrigado por trazerem os pertences. Levem um rum para o caminho.")]);
    }
    if (q.destrocos_de_familia === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "destrocos_de_familia", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "destrocos_de_familia", events);
        return dlg([line(npc.name, "Meu baú ficou num casco na praia. Procurem os pertences em pano azul.")]);
      }
      return dlg([line(npc.name, "Tomas, sucateiro. Meu baú ficou num casco na praia; tragam os pertences de família.")],
        ACCEPT, "oferta_destrocos");
    }
    return dlg([line(npc.name, q.destrocos_de_familia === "active"
      ? "O baú está num casco na praia, além da passagem do Brigão."
      : "Se a maré trouxe e vocês carregam, eu avalio. Banca aberta.")]);
  }
  if (npc.id === "lucia") {
    refreshPlayer(actor, { preserveCurrent: true });
    actor.hp = actor.maxHp; actor.mp = actor.maxMp;
    events.push({ type: "npc.healed", npcId: "lucia", playerId: actor.id });
    const clerigoStep = actor.classId === "clerigo" && actor.classChosen &&
      q.o_farol_apagado === "active" && farolCommonDone(state) && !actor.classObjectiveDone;
    if (clerigoStep && !actor.luciaFeridos) {
      actor.luciaFeridos = true;
      return dlg([line(npc.name, "Leve as faixas ao abrigo dos feridos, perto do farol, e ajude-me lá. HP e MP restaurados.")]);
    }
    return dlg([line(npc.name, "Sou a Irmã Lúcia. HP e MP restaurados; os feridos agradecem.")]);
  }
  if (npc.id === "brann") {
    if (q.o_coracao_da_mina === "active" && mark(state, "minas_forja_cega") &&
        fragmentPossession(state, "fragmento_da_brasa")) {
      q.o_coracao_da_mina = "done";
      payBoth(state, events, "o_coracao_da_mina", (p) => {
        const g = grantRestorativeOrGold(p, "balsamo_da_mina", 1);
        return { xp: 113, gold: 135 + g.gold, item: g.given ? "balsamo_da_mina" : null,
          levelEvents: grantXpGold(p, 113, 135) };
      });
      events.push({ type: "quest.completed", quest: "o_coracao_da_mina" });
      return dlg([line(npc.name, "O barulho parou. Guardem essa pedra; vou avisar as famílias." +
        (doisDeTresEligible(state) ? " Voltem a Pedraverde e mostrem os dois Fragmentos a Eldrin." : ""))]);
    }
    if (q.fumaca_nas_montanhas === "active" && mark(state, "boca_do_poco_inspecionada")) {
      if (!choice)
        return dlg([line(npc.name, "Então ainda dá para descer. Desçam pelos trilhos e tragam a pedra que mantém a forja acesa.")],
          ACCEPT, "entrega_fumaca");
      q.fumaca_nas_montanhas = "done";
      payBoth(state, events, "fumaca_nas_montanhas", (p) => {
        p.gold += 60; p.bag.minerio_das_minas = (p.bag.minerio_das_minas || 0) + 1;
        return { gold: 60, item: "minerio_das_minas" };
      });
      events.push({ type: "quest.completed", quest: "fumaca_nas_montanhas" });
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "o_coracao_da_mina", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "o_coracao_da_mina", events);
      }
      return dlg([line(npc.name, choice === "aceitar"
        ? "Sigam o mapa: 01→02→03→05→06→07→08→09→10."
        : "Brann continua no acampamento para O Coração da Mina.")]);
    }
    if (q.o_bau_do_capataz === "active" && mark(state, "bau_do_capataz")) {
      q.o_bau_do_capataz = "done";
      setMark(state, "bau_do_capataz", "none");
      payBoth(state, events, "o_bau_do_capataz", (p) => {
        p.gold += 38; p.bag.lasca_de_cristal = (p.bag.lasca_de_cristal || 0) + 1;
        return { gold: 38, item: "lasca_de_cristal" };
      });
      events.push({ type: "quest.completed", quest: "o_bau_do_capataz" });
      return dlg([line(npc.name, "A lista está aqui. Agora tenho os nomes de todos.")]);
    }
    if (q.fumaca_nas_montanhas === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "fumaca_nas_montanhas", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "fumaca_nas_montanhas", events);
        return dlg([line(npc.name, "Levem meu mapa. A galeria da fumaça, a leste, está aberta.")]);
      }
      return dlg([line(npc.name, "Sou Brann. Passe pelo pátio, procurem o capataz no portão e confiram a boca do poço.")],
        ACCEPT, "oferta_fumaca");
    }
    if (q.fumaca_nas_montanhas === "done" && q.o_coracao_da_mina === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "o_coracao_da_mina", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "o_coracao_da_mina", events);
        return dlg([line(npc.name, "Sigam o mapa até a forja cega.")]);
      }
      return dlg([line(npc.name, "Desçam pelos trilhos e tragam a pedra da forja.")], ACCEPT, "oferta_coracao");
    }
    if (mark(state, "minas_galeria_mineira") && q.o_turno_que_nao_voltou === "none") { // r177
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "o_turno_que_nao_voltou", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "o_turno_que_nao_voltou", events);
        return dlg([line(npc.name, "Deixem uma flor por todos eles, no memorial junto à forja.")]);
      }
      return dlg([line(npc.name, "Você viu quem ficou na Galeria. Levem o nome ao memorial de Pedraverde.")],
        ACCEPT, "oferta_turno");
    }
    if ((q.fumaca_nas_montanhas === "active" || q.fumaca_nas_montanhas === "done") &&
        q.o_bau_do_capataz === "none") {
      if (choice === "aceitar") {
        const _qp = proposeQuest(state, actor, npc, "o_bau_do_capataz", events); if (_qp?.error) return { error: _qp.error }; if (_qp) { clearDialogue(state, actor.id); return { dialogue: null, proposed: _qp }; }
        activateQuest(state, "o_bau_do_capataz", events);
        return dlg([line(npc.name, "O baú do capataz está no almoxarifado, ramal 03↔04.")]);
      }
      return dlg([line(npc.name, "Deixamos o baú do capataz no almoxarifado. Dentro está a lista do turno.")],
        ACCEPT, "oferta_bau");
    }
    return dlg([line(npc.name, q.o_coracao_da_mina === "done"
      ? "As forjas apagaram e as famílias foram avisadas. Obrigado."
      : q.o_coracao_da_mina === "active"
        ? "Rota 01→02→03→05→06→07→08→09→10. Quando o martelo subir, saiam de perto."
        : "O mapa marca a galeria da fumaça a leste.")]);
  }
  return { error: "NPC sem diálogo nesta região" };
}

/* ---------- Cerimônia de Eldrin ---------- */
function autoEquipBestWeapon(p) {
  const allowed = p.inventory.filter((i) => i.slot === "espada" &&
    classByIdOf(p.classId)?.weapons?.includes(i.weaponType || "espada"));
  if (!allowed.length) return;
  const best = [...allowed].sort((a, b) => (b.atk || 0) - (a.atk || 0))[0];
  const current = p.inventory.find((i) => i.id === p.equipped.espada);
  if (!current || (best.atk || 0) >= (current.atk || 0))
    p.equipped.espada = best.id;
}
/**
 * Escolha/troca/retorno. Independente por jogador: os dois podem
 * escolher igual; desconexão entre escolhas preserva a primeira e
 * a Costa só abre com os dois (canEnterRegion).
 */
export function chooseCeremony(state, actor, classId, events) {
  const w = state.world;
  if (!w.flags.bossDead) return { error: "a cerimônia só abre após a queda de Malachar" };
  if (w.region !== "vila" || (actor.pos?.y ?? actor.y ?? 0) < 12)
    return { error: "a cerimônia acontece com Eldrin, na vila de Pedraverde" };
  if (!CLASSES.some((c) => c.id === classId)) return { error: "classe desconhecida" };
  if (actor.ceremonyCycleDone) {
    // Troca gratuita única (só ciclo 0, sem sair da vila).
    if (w.ngPlusTier > 0 || actor.ceremonySwapUsed || actor.ceremonyLeftVillage)
      return { error: "a escolha já está selada neste ciclo" };
    if (classId === actor.classId) return { error: "essa já é a sua classe" };
    actor.classId = classId;
    actor.ceremonySwapUsed = true;
    actor.classObjectiveDone = false; actor.classNestDone = false;
    actor.cofreExaminado = false; actor.luciaFeridos = false;
    autoEquipBestWeapon(actor);
    refreshPlayer(actor, { preserveCurrent: true });
    events.push({ type: "ceremony.swapped", playerId: actor.id, classId });
    return { ok: true, swapped: true };
  }
  if (actor.classChosen && w.ngPlusTier > 0 && classId !== actor.classId)
    return { error: "em NG+ o retorno preserva a classe: " + actor.classId };
  const firstChoice = !actor.classChosen;
  actor.classId = classId;
  actor.classChosen = true;
  actor.ceremonyCycleDone = true;
  actor.ceremonySwapUsed = !firstChoice;
  actor.ceremonyLeftVillage = !firstChoice;
  if (firstChoice) {
    actor.ceremonySwapUsed = false; actor.ceremonyLeftVillage = false;
    for (const kitId of SOLO.classCeremony[classId].kit) {
      const k = SOLO.kitItems[kitId];
      if (actor.inventory.length >= 500) {
        if (!actor.pendingLoot) actor.pendingLoot = "kit:" + kitId;
        else (actor.pendingLootQueue ||= []).push("kit:" + kitId);
        continue;
      }
      actor.inventory.push({ id: actor.nextItemId++, slot: "espada",
        rarity: 0, level: actor.level || 1, name: k.name,
        catalogId: kitId, weaponType: k.weaponType, grade: 0,
        atk: k.stats.atk, def: k.stats.def, hp: k.stats.hp, mp: k.stats.mp });
    }
    const consumable = SOLO.classCeremony[classId].consumable;
    /* r128 (L35-2): consumable é {name,counter} como no solo. */
    const counterMap = { ess: "essences", potions: "potions", potionsMaior: "potionsMaior" };
    if (consumable && counterMap[consumable.counter])
      grantRestorativeOrGold(actor, counterMap[consumable.counter], 1);
    autoEquipBestWeapon(actor);
  }
  refreshPlayer(actor, { preserveCurrent: true });
  if (ceremonyCompleteBoth(state)) {
    w.chapter = 2; w.flags.ceremonyComplete = true;
  }
  events.push({ type: "ceremony.chosen", playerId: actor.id, classId,
    bothComplete: ceremonyCompleteBoth(state) });
  return { ok: true };
}

/* ---------- Encontros fixos e pontos do mapa ---------- */
const COSTA_COMMON = ["ninho_destrocos", "ninho_ruinas"];
export function fixedEncounterStatus(state, regionId, encounterId, worldData) {
  const q = state.world.quests;
  if (regionId === worldData.costaId || regionId === worldData.farolId) {
    const enc = SOLO.costaEncounters[encounterId];
    if (!enc || (enc.map || worldData.costaId) !== regionId) return null;
    if (enc.farol || enc.comum) return { active: !mark(state, "costa_" + encounterId) };
    if (encounterId === "entrada_brigao")
      return { active: !mark(state, "costa_entrada_brigao") };
    if (COSTA_COMMON.includes(encounterId))
      return { active: q.o_farol_apagado === "active" &&
        !mark(state, "costa_" + encounterId) };
    if (encounterId === "rainha")
      return { active: q.a_rainha_do_farol === "active" && !mark(state, "costa_rainha") };
    // Ninho de classe: ativo enquanto algum jogador daquela classe
    // ainda precisa dele (combinação não bloqueia: cada um tem o seu).
    const needy = playersOf(state).filter((p) =>
      classNestId(p) === encounterId && !p.classNestDone);
    return { active: q.o_farol_apagado === "active" && farolCommonDone(state) &&
      needy.length > 0, needy: needy.map((p) => p.id) };
  }
  if (regionId === worldData.minasId || regionId === worldData.coracaoId || regionId === worldData.galeriaId) {
    const enc = SOLO.minasEncounters[encounterId];
    if (!enc || enc.map !== regionId) return null;
    let active = !mark(state, "minas_" + encounterId);
    if (encounterId === "forja_cega" && q.o_coracao_da_mina !== "active") active = false;
    if (encounterId === "forja_cega" && mark(state, "minas_forja_cega")) active = false;
    return { active };
  }
  return null;
}
export function fixedEncounterAt(state, regionId, x, y, worldData) {
  if (regionId === "vila" && x === worldData.fortalezaGate.x && y === worldData.fortalezaGate.y)
    return { id: "malachar", x, y };
  if (regionId === "cripta" && x === worldData.king.x && y === worldData.king.y)
    return { id: "rei", x, y };
  const table = (regionId === worldData.costaId || regionId === worldData.farolId) ? SOLO.costaEncounters
    : (regionId === worldData.minasId || regionId === worldData.coracaoId || regionId === worldData.galeriaId)
      ? SOLO.minasEncounters : null;
  if (!table) return null;
  for (const [id, e] of Object.entries(table)) {
    if (e.map && e.map !== regionId) continue;
    if ((regionId === worldData.costaId || regionId === worldData.farolId) && e.x === x && e.y === y) return { id, x, y };
    if (regionId !== worldData.costaId && regionId !== worldData.farolId &&
        (e.x === x && e.y === y || e.foes.some((f) => f.x === x && f.y === y)))
      return { id, x, y };
  }
  return null;
}
/** Especificação real do encontro fixo (sem fixture). */
export function fixedEncounterSpec(state, actor, encounterId, worldData) {
  const regionId = state.world.region;
  if (encounterId === "rei") {
    if (state.world.flags.kingDead) return { error: "o Rei Esqueleto já caiu" };
    return { encounterId, chapter: 1, markPrefix: "cripta",
      foes: [{ key: "king", distance: 0 }] };
  }
  if (encounterId === "malachar") {
    if (!state.world.flags.questMain)
      return { dialogue: { npcId: "portao", name: "Portão da Fortaleza",
        region: regionId, startedBy: actor.id, choices: [], stage: null,
        lines: dialogLines(["portao.sem_missao.1", "portao.sem_missao.2"]) } };
    if (state.world.flags.bossDead) return { error: "Malachar já caiu" };
    return { encounterId, chapter: 1, markPrefix: "vila",
      foes: [{ key: "dragon", distance: 0 }] };
  }
  const status = fixedEncounterStatus(state, regionId, encounterId, worldData);
  if (!status) return { error: "encontro desconhecido nesta região" };
  if (!status.active) return { error: "encontro não está ativo (condição do solo não cumprida)" };
  if (regionId === worldData.costaId || regionId === worldData.farolId) {
    const e = SOLO.costaEncounters[encounterId];
    const isClassNest = !e.farol && !e.comum && !COSTA_COMMON.includes(encounterId) &&
      !["entrada_brigao", "rainha"].includes(encounterId);
    let credit = [];
    if (isClassNest) {
      if (classNestId(actor) !== encounterId)
        return { error: "esse ninho é a incumbência de outra classe; o seu é " +
          classNestId(actor) };
      if (actor.classNestDone) return { error: "seu ninho de classe já foi limpo" };
      if (encounterId === "ninho_cofre") {
        if (!actor.cofreExaminado)
          return { error: "examine o cofre antes de enfrentar o guardião" };
      } else if (!actor.classObjectiveDone) {
        return { error: "cumpra antes a incumbência da sua classe: " +
          SOLO.costaClassLine[actor.classId] };
      }
      credit = playersOf(state).filter((p) => classNestId(p) === encounterId &&
        !p.classNestDone &&
        (encounterId === "ninho_cofre" ? p.cofreExaminado : p.classObjectiveDone))
        .map((p) => p.id);
    }
    return { encounterId, chapter: 2, markPrefix: "costa",
      classNestCredit: credit,
      foes: [{ key: e.enemy, distance: e.distance || 0,
        basicOnly: !!e.basicOnly }] };
  }
  const e = SOLO.minasEncounters[encounterId];
  // Distância inicial por classe (solo): cada herói começa na sua.
  const foes = e.foes.map((f) => {
    const distanceByPlayer = {};
    for (const p of playersOf(state)) {
      let d = f.distance || 0;
      if (f.distanceByClass && f.distanceByClass[p.classId] !== undefined)
        d = f.distanceByClass[p.classId];
      distanceByPlayer[p.id] = d;
    }
    return { key: f.enemy, distance: f.distance || 0, distanceByPlayer,
      scripted: f.enemy === "forjador_cego" };
  });
  return { encounterId, chapter: 2, markPrefix: "minas", foes };
}
/** Marcas coletivas/individuais da vitória real (uma vez). */
export function applyEncounterVictory(state, encounter, events) {
  if (!encounter || encounter.fixture || !encounter.encounterId) return;
  const id = encounter.encounterId;
  if (encounter.markPrefix === "costa") setMark(state, "costa_" + id);
  if (encounter.markPrefix === "minas") setMark(state, "minas_" + id);
  if (id === "capataz_do_portao" && !mark(state, "chave_da_mina")) {
    setMark(state, "chave_da_mina");
    events.push({ type: "campaign.key", item: "chave_da_mina" });
  }
  for (const pid of encounter.classNestCredit || []) {
    const p = state.players[pid];
    if (p && !p.classNestDone) {
      p.classNestDone = true;
      events.push({ type: "campaign.class_nest", playerId: pid, encounterId: id });
    }
  }
  if (id === "rainha")
    events.push({ type: "campaign.fragment", fragment: "mare" });
  if (id === "forja_cega")
    events.push({ type: "campaign.fragment", fragment: "brasa" });
}

/**
 * Interação com ponto/objeto. Devolve {dialogue}|{encounterSpec}|
 * {moveTo}|{error}. Adjacência é validada pelo room (posição real).
 */
export function interactPoint(state, actor, target, events, worldData) {
  const w = state.world, q = w.quests;
  const dlg = (name, lines, choices = [], stage = null) => ({
    dialogue: setDialogue(state, { id: target.id, name }, actor,
      lines.map((t) => line(name, t)), choices, stage) });
  switch (target.id) {
    case "rede_mare": { // r168 dupla segura as cordas; solo coop 1 jogador = 80%
      const mb = mareBaixaOf(state.world.clockSteps || 0);
      if (!mb.ativa) return dlg("Rede encalhada", ["Na Maré Baixa a rede expõe duas cordas — um para cada um."]);
      if (state.world.quests.rede_de_dois === "done")
        return dlg("Rede de dois", ["A rede já foi recolhida."]);
      const duo = playersOf(state).length >= 2;
      if (duo && !mark(state, "rede_corda_" + actor.id)) {
        setMark(state, "rede_corda_" + actor.id);
        const held = playersOf(state).filter((p) => mark(state, "rede_corda_" + p.id));
        if (held.length < 2)
          return dlg("Rede de dois", [actor.name + " segura uma corda. Falta o parceiro segurar a outra — sem pressa, a corda não escapa se alguém cair."]);
      }
      state.world.quests.rede_de_dois = "done";
      const gold = duo ? 50 : 40; // solo = 80% da dupla, sem item exclusivo
      payBoth(state, events, "rede_de_dois", (p) => {
        p.gold += gold; const g = grantRestorativeOrGold(p, "infusao_da_mare", 1);
        return { gold: gold + g.gold, item: g.given ? "infusao_da_mare" : null };
      });
      events.push({ type: "quest.completed", quest: "rede_de_dois" });
      return dlg("Rede de dois", [duo
        ? "As duas cordas juntas recolhem a rede: 50 de ouro e 1 Rum de Cura para cada um."
        : "Você segurou as duas cordas sozinho: 40 de ouro e 1 Rum de Cura."]);
    }
    case "bau_mare": { // r165 sync pelo clockSteps compartilhado
      const mb = mareBaixaOf(state.world.clockSteps || 0);
      if (!mb.ativa) return dlg("Maré Baixa", ["Areia úmida e conchas. Na Maré Baixa, de manhã, o mar recua e expõe o que escondeu."]);
      if (mark(state, "mare_baixa_" + mb.dia))
        return dlg("Baú da maré", ["O baú exposto pela maré já foi aberto hoje."]);
      setMark(state, "mare_baixa_" + mb.dia);
      payBoth(state, events, "bau_mare", (p) => {
        p.gold += 25; p.bag.fibra_costeira = (p.bag.fibra_costeira || 0) + 1;
        return { gold: 25, item: "fibra_costeira" };
      });
      return dlg("Maré Baixa", ["O baú encalhado tinha 25 de ouro e 1 Fibra Costeira para cada um."]);
    }
    case "porta_farol":
      return dlg("Porta do Farol Partido", ["A porta anuncia: interior do Farol Partido. A travessia é coletiva — os dois confirmam."]);
    case "veio_tremor": { // r179 sync clockSteps, payBoth 1×/dia
      const tr = tremorOf(state.world.clockSteps || 0);
      if (!tr.ativa) return dlg("Veio do Tremor", ["Fissura fria. Nos dias de Tremor ela abre um veio."]);
      if (mark(state, "tremor_" + tr.dia)) return dlg("Veio do Tremor", ["O veio deste Tremor já foi recolhido."]);
      setMark(state, "tremor_" + tr.dia);
      payBoth(state, events, "veio_tremor", (p) => {
        p.bag.minerio_das_minas = (p.bag.minerio_das_minas || 0) + 1;
        p.fragments = (p.fragments || 0) + 1;
        return { item: "minerio_das_minas" };
      });
      return dlg("Tremor nas Minas", ["O veio rendeu 1 Minério e 1 Fragmento para cada um. A Bênção não acumula aqui."]);
    }
    case "placa_galeria":
      return dlg("Portão da Galeria Inundada", ["A placa anuncia: Galeria Inundada, Minas profundas. A travessia é coletiva — os dois confirmam."]);
    case "placa_galeria_saida":
      return dlg("Placa", ["Saída ao sul, pelo portal — Minas de Brasa."]);
    case "tocha_galeria":
      return dlg("Tocha da galeria", ["A tocha tremula sobre a água rasa; o reflexo marca o caminho."]);
    case "placa_farol":
      return dlg("Placa", ["Saída ao sul, pelo portal — Costa do Naufrágio. Lanterna ao norte."]);
    case "lanterna_farol":
      return dlg("Lanterna do Farol Partido", ["A lanterna gira devagar, varrendo o salão com um feixe macio."]);
    case "bau_vila": {
      if (w.flags.chestOpen) return dlg("Baú", ["O baú está vazio."]);
      w.flags.chestOpen = true;
      payBoth(state, events, "bau_vila", (p) => { p.gold += 30; const g = grantRestorativeOrGold(p, "potions", 1); return { gold: 30 + g.gold, potions: g.given }; });
      return dlg("Baú do viajante", ["30 de ouro e 1 Poção para cada um."]);
    }
    case "bau_cripta": {
      if (!w.flags.kingDead) return { error: "o Rei Esqueleto guarda o baú da cripta" };
      if (w.flags.cryptChestOpen) return dlg("Baú da cripta", ["O baú está vazio."]);
      w.flags.cryptChestOpen = true;
      payBoth(state, events, "bau_cripta", (p) => { p.amulet = true; return { item: "amuleto_antigo" }; });
      return dlg("Baú da cripta", ["Amuleto Antigo para cada um (ATK +2, DEF +2)."]);
    }
    case "cogumelo": {
      const idx = target.index;
      if (q.shrooms !== "active")
        return dlg("Cogumelo brilhante", [q.shrooms === "done"
          ? "A Mira já tem os dela — estes ficam para a floresta."
          : "Ingrediente de alguém. Ainda não é hora de colher — falem com a Mira."]);
      const takenAt = w.flags.mushTaken[idx];
      const available = !takenAt || takenAt === true ||
        (typeof takenAt === "number" && (w.clockSteps || 0) - takenAt >= 150);
      if (!available) return { error: "o cogumelo ainda está renascendo" };
      w.flags.mushTaken[idx] = w.clockSteps || 0;
      w.flags.shroomsGot++;
      w.qprog.shrooms = (w.qprog.shrooms || 0) + 1;
      events.push({ type: "campaign.mushroom", index: idx, total: w.qprog.shrooms, by: actor.id });
      return dlg("Cogumelo brilhante", ["Cogumelo brilhante coletado (" +
        Math.min(w.qprog.shrooms, 3) + " de 3) para a dupla. Eles renascem com o tempo."]);
    }
    case "placa_costa":
      return dlg("Placa do farol", ["FAROL PARTIDO — a escada sobe à lanterna. Ninhos tomaram o caminho."]);
    case "bau_casco": {
      if (q.destrocos_de_familia !== "active")
        return dlg("Baú do casco", ["Um baú fechado num casco. Tomas saberia de quem é."]);
      if (mark(state, "pertences_de_familia"))
        return dlg("Baú do casco", ["Vocês já pegaram os pertences."]);
      setMark(state, "pertences_de_familia");
      events.push({ type: "campaign.item", item: "pertences_de_familia" });
      return dlg("Baú do casco", ["Pertences de família em pano azul. Levem-nos a Tomas."]);
    }
    case "escada_farol": {
      if (!(q.a_rainha_do_farol === "active" || mark(state, "costa_rainha")))
        return { error: "a escada só abre com a missão da Rainha ativa" };
      return { moveTo: { x: 26, y: 6, dir: "up" } };
    }
    case "retorno_farol":
      return { moveTo: { x: 26, y: 8, dir: "down" } };
    case "ponte": case "poleiro": case "gelo": case "abrigo": {
      const want = { ponte: "cavaleiro", poleiro: "patrulheiro",
        gelo: "mago", abrigo: "clerigo" }[target.id];
      if (actor.classId !== want || !actor.classChosen)
        return dlg("Incumbência", ["Não é a incumbência da sua classe. " +
          SOLO.costaClassLine[actor.classId]]);
      if (q.o_farol_apagado !== "active")
        return dlg("Incumbência", ["Aceitem O Farol Apagado com Maren primeiro."]);
      if (!farolCommonDone(state))
        return dlg("Incumbência", ["Limpem os dois ninhos comuns primeiro."]);
      if (target.id === "abrigo" && !actor.luciaFeridos)
        return dlg("Abrigo dos feridos", ["Fale com a Irmã Lúcia antes de ajudar aqui."]);
      if (!actor.classObjectiveDone) {
        actor.classObjectiveDone = true;
        events.push({ type: "campaign.class_objective", playerId: actor.id, point: target.id });
      }
      return dlg("Incumbência", ["Incumbência cumprida. Agora limpe o seu ninho de classe."]);
    }
    case "cofre": {
      if (actor.classId !== "ladino" || !actor.classChosen)
        return dlg("Cofre", ["Um cofre afundado. Não é a sua incumbência."]);
      if (q.o_farol_apagado !== "active" || !farolCommonDone(state))
        return dlg("Cofre", ["Limpem os ninhos comuns antes do cofre."]);
      if (!actor.cofreExaminado) {
        actor.cofreExaminado = true;
        events.push({ type: "campaign.class_objective", playerId: actor.id, point: "cofre_examinado" });
        return dlg("Cofre", ["Cofre examinado: o Caranguejo Blindado guarda a fechadura."]);
      }
      if (!actor.classNestDone)
        return dlg("Cofre", ["Derrote o Caranguejo Blindado e volte ao cofre."]);
      if (!actor.classObjectiveDone) {
        actor.classObjectiveDone = true;
        events.push({ type: "campaign.class_objective", playerId: actor.id, point: "cofre" });
      }
      return dlg("Cofre", ["Cofre recolhido. Incumbência cumprida."]);
    }
    case "placa_minas":
      return dlg("Placa de resgate", ["POSTO DE RESGATE — rota 01→02→03→05→06→07→08→09→10."]);
    case "maca": {
      refreshPlayer(actor, { preserveCurrent: true });
      actor.hp = actor.maxHp; actor.mp = actor.maxMp;
      events.push({ type: "npc.healed", npcId: "maca", playerId: actor.id });
      return dlg("Maca", ["Descanso na maca: HP e MP restaurados para " + actor.name + "."]);
    }
    case "voz_da_forja":
      return dlg("Voz da Forja", ["A voz no fole não tem boca. \"O terceiro nome ainda não foi dito.\""]);
    case "boca_do_poco": {
      if (q.fumaca_nas_montanhas !== "active")
        return dlg("Boca do poço", ["Um poço de ventilação com trilhos descendo para o escuro quente."]);
      if (!mark(state, "boca_do_poco_inspecionada")) {
        setMark(state, "boca_do_poco_inspecionada");
        events.push({ type: "campaign.mark", mark: "boca_do_poco_inspecionada" });
      }
      return dlg("Boca do poço", ["A boca do poço ainda dá passagem. Brann precisa saber."]);
    }
    case "placa_guincho":
      return dlg("Placa do guincho", ["GUINCHO — 06 e 09 são as macas de descanso."]);
    case "bau_capataz": {
      if (q.o_bau_do_capataz !== "active")
        return dlg("Baú do capataz", ["Um baú trancado. Brann saberia o que há dentro."]);
      if (mark(state, "bau_do_capataz"))
        return dlg("Baú do capataz", ["Vocês já pegaram a lista do turno."]);
      setMark(state, "bau_do_capataz");
      events.push({ type: "campaign.item", item: "lista_do_turno" });
      return dlg("Baú do capataz", ["Lista do turno em mãos. Levem-na a Brann."]);
    }
    case "escada_canal":
      // Aresta declarada no grafo solo (05: enfermaria -> canal das
      // escórias, "escada"), mas a linha 12 do MAP5 desconecta os
      // tiles: o coop implementa a escada como interação para a
      // rota real existir, sem alterar o mapa solo.
      return { moveTo: { x: 28, y: 11, dir: "up" } };
    case "escada_enfermaria":
      return { moveTo: { x: 28, y: 13, dir: "down" } };
    case "bigorna":
      return dlg("Bigorna", ["A bigorna está fria pela primeira vez em anos."]);
    case "portao_interno": {
      if (!(q.o_coracao_da_mina === "active" || q.o_coracao_da_mina === "done"))
        return { error: "o portão interno pede O Coração da Mina ativa (Brann)" };
      return { moveTo: target.moveTo };
    }
    case "memorial_turno": { // r177 payBoth, cada um a sua recompensa
      if (q.o_turno_que_nao_voltou === "active") {
        q.o_turno_que_nao_voltou = "done";
        payBoth(state, events, "o_turno_que_nao_voltou", (p) => {
          p.gold += 45; p.fragments = (p.fragments || 0) + 1;
          return { gold: 45, item: "fragmento_do_amanhecer" };
        });
        events.push({ type: "quest.completed", quest: "o_turno_que_nao_voltou" });
        return dlg("Memorial", ["Uma flor por todos eles. 45 de ouro e 1 Fragmento do Amanhecer para cada um."]);
      }
      return dlg("Memorial", ["Pedra, flores e nomes que a vila não esquece."]);
    }
    case "loja_borin":
      return dlg("Loja do Borin", ["Borin vende poções, essências e equipamento. Use a loja."]);
    case "casa":
      return dlg("Casa", ["Uma casa de Pedraverde. Ninguém atende agora."]);
    default:
      return { error: "ponto sem interação" };
  }
}

/* ---------- Loja, inventário, talentos ---------- */
const BAG_USE = {
  tonico_salino: { label: "Tônico Salino" },
  infusao_da_mare: { label: "Rum de Cura" },
  balsamo_da_mina: { label: "Bálsamo da Mina" },
};
export function shopOffers(state, shopId) {
  if (shopId === "borin") {
    /** @type {Array<{id:string,name?:string,price:number,desc?:string,unique?:string,catalog?:boolean}>} */
    const offers = [
      { id: "pocao", name: "Poção", price: 15, desc: "Cura 35% do HP máx (mín. 16)" },
      { id: "essencia", name: "Essência de Mana", price: 12, desc: "Restaura 50% do MP máx (mín. 10)" },
      { id: "espada_aco", name: "Espada de Aço", price: 60, desc: "ATK +3 (única)", unique: "sword" },
      { id: "armadura_couro", name: "Armadura de Couro Batido", price: 45, desc: "DEF +2 (única)", unique: "armor" },
    ];
    if (fragmentProgress(state, "fragmento_da_brasa") ||
        state.world.quests.o_turno_que_nao_voltou === "done")
      offers.push({ id: "bencao_forja", name: "Bênção da Forja", price: 0,
        desc: "Cerimônia 1×/ciclo: receitas −20%", unique: "bencaoForja" }); // r177
    if (fragmentProgress(state, "fragmento_da_mare"))
      for (const o of SOLO.borinStock) {
        const c = catalogItem(o.id);
        offers.push({ id: o.id, name: c?.name || o.id, price: o.price, catalog: true });
      }
    return offers;
  }
  if (shopId === "tomas")
    return SOLO.costaShop.map((o) => ({ id: o.id,
      name: catalogItem(o.id)?.name || o.id, price: o.price, catalog: true }));
  if (shopId === "ivo") // r166 mesmos preços do Tomas
    return SOLO.farolShop.map((o) => ({ id: o.id,
      name: catalogItem(o.id)?.name || o.id, price: o.price, catalog: true }));
  return null;
}
export function shopBuy(state, actor, shopId, itemId, events) {
  const offers = shopOffers(state, shopId);
  if (!offers) return { error: "loja desconhecida" };
  const offer = offers.find((o) => o.id === itemId);
  if (!offer) return { error: "item fora do estoque desta loja agora" };
  if (offer.unique && actor[offer.unique]) return { error: "já comprado (único)" };
  if ((actor.gold || 0) < offer.price) return { error: "ouro insuficiente" };
  if (itemId === "pocao" && !restorativeFits(actor, 1))
    return { error: "bolsa de restauração cheia" };
  if (itemId === "essencia" && !restorativeFits(actor, 1))
    return { error: "bolsa de restauração cheia" };
  const c = offer.catalog ? catalogItem(itemId) : null;
  if (c && isRestorativeId(itemId) && !restorativeFits(actor, 1))
    return { error: "bolsa de restauração cheia" };
  if (c?.slot && actor.inventory.length >= 500)
    return { error: "mochila cheia (500)" };
  actor.gold -= offer.price;
  let grant = null;
  if (itemId === "pocao") actor.potions++;
  else if (itemId === "essencia") actor.essences++;
  else if (offer.unique) actor[offer.unique] = true;
  else grant = grantCatalogItem(actor, itemId);
  if (grant?.pending) { // não vende para a fila: devolve o ouro
    actor.gold += offer.price;
    return { error: "sem espaço: compra não concluída" };
  }
  refreshPlayer(actor);
  events.push({ type: "shop.bought", shopId, itemId, price: offer.price, playerId: actor.id });
  return { ok: true, grant };
}
/* Preço de venda de equipamento (r86): mesma fórmula do solo,
   round((3+nível) × mult²), mult extraído do solo (SOLO.rarities). */
export function itemSellPriceOf(it) {
  const mult = SOLO?.rarities?.[it.rarity]?.mult ?? 1;
  const preco = Math.max(1, Math.round((3 + (it.level || 1)) * mult * mult));
  return it.catalogId ? Math.min(preco, 30) : preco; // leva122 anti-arbitragem
}
export function shopSell(state, actor, shopId, itemId, events) {
  if (shopId !== "tomas" && shopId !== "borin" && shopId !== "ivo")
    return { error: "loja desconhecida" };
  /* Equipamento da mochila (r86): id numérico. Presente da cerimônia
     não vende; equipado é desequipado pelo servidor. A confirmação
     raro+/equipado é da UI (dois toques), como no descartar. */
  if (Number.isInteger(itemId)) {
    const i = actor.inventory.findIndex((it) => it.id === itemId);
    if (i < 0) return { error: "item não está no seu inventário" };
    const it = actor.inventory[i];
    if (it.locked) return { error: "item travado na mochila: destrave antes de vender" };
    if (it.catalogId && SOLO?.kitItems?.[it.catalogId])
      return { error: "presente da cerimônia não pode ser vendido" };
    const price = itemSellPriceOf(it);
    if (actor.equipped[it.slot] === it.id) delete actor.equipped[it.slot];
    actor.inventory.splice(i, 1);
    actor.gold += price;
    refreshPlayer(actor, { preserveCurrent: true });
    events.push({ type: "shop.sold", shopId, itemId, price, playerId: actor.id });
    return { ok: true, price };
  }
  /* Consumíveis (r86): metade do preço, mesma tabela do excedente. */
  const consKey = { pocao: "potions", pocao_maior: "potionsMaior", essencia: "essences", elixir: "elixirs" }[itemId];
  if (consKey) {
    if (!(actor[consKey] > 0)) return { error: "item não está na sua bolsa" };
    actor[consKey]--;
    const price = RESTORATIVE_GOLD_VALUE[consKey];
    actor.gold += price;
    events.push({ type: "shop.sold", shopId, itemId, price, playerId: actor.id });
    return { ok: true, price };
  }
  if (RESTORATIVE_GOLD_VALUE[itemId] && shopId) {
    if (!((actor.bag || {})[itemId] > 0)) return { error: "item não está na sua bolsa" };
    actor.bag[itemId]--;
    if (actor.bag[itemId] <= 0) delete actor.bag[itemId];
    const price = RESTORATIVE_GOLD_VALUE[itemId];
    actor.gold += price;
    events.push({ type: "shop.sold", shopId, itemId, price, playerId: actor.id });
    return { ok: true, price };
  }
  /* Materiais da Costa: só Tomas, como antes. */
  if (shopId !== "tomas") return { error: "só Tomas compra materiais" };
  const price = SOLO.costaSell[itemId];
  if (!price) return { error: "Tomas não compra esse item" };
  if (!((actor.bag || {})[itemId] > 0)) return { error: "item não está na sua bolsa" };
  actor.bag[itemId]--;
  if (actor.bag[itemId] <= 0) delete actor.bag[itemId];
  actor.gold += price;
  events.push({ type: "shop.sold", shopId, itemId, price, playerId: actor.id });
  return { ok: true, price };
}
export function inventoryEquip(state, actor, itemId, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  if (it.slot === "espada") {
    const wt = it.weaponType || "espada";
    if (!actor.classChosen)
      return { error: "antes da cerimônia o herói luta sem arma de classe" };
    if (!classByIdOf(actor.classId)?.weapons?.includes(wt))
      return { error: "essa arma não é do seu caminho (" + actor.classId + ")" };
  }
  actor.equipped[it.slot] = it.id;
  refreshPlayer(actor, { preserveCurrent: true }); // delta de máximo não cura
  events.push({ type: "inventory.equipped", itemId, slot: it.slot, playerId: actor.id });
  return { ok: true };
}
export function inventoryUnequip(state, actor, slot, events) {
  if (!actor.equipped[slot]) return { error: "nada equipado nesse espaço" };
  delete actor.equipped[slot];
  refreshPlayer(actor, { preserveCurrent: true });
  events.push({ type: "inventory.unequipped", slot, playerId: actor.id });
  return { ok: true };
}
/** Descartar consumível/equipamento: saída para bolsa cheia (auditoria). */
export function inventoryDiscard(state, actor, itemId, events) {
  if (itemId === "pocao" && actor.potions > 0) actor.potions--;
  else if (itemId === "essencia" && actor.essences > 0) actor.essences--;
  else if (itemId === "elixir" && actor.elixirs > 0) actor.elixirs--;
  else if (itemId === "pocao_maior" && (actor.potionsMaior || 0) > 0) actor.potionsMaior--;
  else if (SOLO?.kitItems?.[itemId]) return { error: "presente da cerimônia não pode ser descartado" };
  else if ((actor.bag || {})[itemId] > 0) {
    actor.bag[itemId]--; if (actor.bag[itemId] <= 0) delete actor.bag[itemId];
  } else if (Number.isInteger(itemId)) {
    const i = actor.inventory.findIndex((it) => it.id === itemId);
    if (i < 0) return { error: "item não está no seu inventário" };
    if (actor.inventory[i].locked)
      return { error: "item travado na mochila: destrave antes de descartar" };
    if (actor.equipped[actor.inventory[i].slot] === itemId)
      return { error: "desequipe antes de descartar" };
    if (actor.inventory[i].catalogId && SOLO?.kitItems?.[actor.inventory[i].catalogId])
      return { error: "presente da cerimônia não pode ser descartado" }; // leva164 paridade solo
    if (actor.inventory[i].talismaVigilia)
      return { error: "o Talismã da Vigília é único e não pode ser descartado" };
    const [gone] = actor.inventory.splice(i, 1);
    refreshPlayer(actor, { preserveCurrent: true });
  } else return { error: "nada para descartar" };
  events.push({ type: "inventory.discarded", itemId, playerId: actor.id });
  return { ok: true };
}
/* Desmontar na forja (r87): fragmentos por raridade, mesma tabela
   do solo. Peça da Lua desmonta; kit não; equipado desequipa. */
export const DISMANTLE_FRAGMENTS = [1, 1, 2, 3, 5, 8];
export function inventoryDismantle(state, actor, itemId, events) {
  const i = actor.inventory.findIndex((it) => it.id === itemId);
  if (i < 0) return { error: "item não está no seu inventário" };
  const it = actor.inventory[i];
  if (it.locked) return { error: "item travado na mochila: destrave antes de desmontar" };
  if (it.catalogId && SOLO?.kitItems?.[it.catalogId])
    return { error: "presente da cerimônia não pode ser desmontado" };
  const fragments = DISMANTLE_FRAGMENTS[Math.min(5, it.rarity || 0)];
  if (actor.equipped[it.slot] === it.id) delete actor.equipped[it.slot];
  actor.inventory.splice(i, 1);
  actor.fragments = (actor.fragments || 0) + fragments;
  refreshPlayer(actor, { preserveCurrent: true });
  events.push({ type: "inventory.dismantled", itemId, fragments, playerId: actor.id });
  return { ok: true, fragments };
}
export function inventoryLock(state, actor, itemId, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  it.locked = !it.locked;
  events.push({ type: "inventory.locked", itemId, locked: it.locked, playerId: actor.id });
  return { ok: true, locked: it.locked };
}
export function inventoryUse(state, actor, itemId, events) {
  refreshPlayer(actor, { preserveCurrent: true });
  if (itemId === "pocao") {
    if (actor.potions <= 0) return { error: "sem poções" };
    if (actor.hp >= actor.maxHp) return { error: "HP já está cheio" };
    actor.potions--; actor.hp = Math.min(actor.maxHp, actor.hp + consumableEffectOf("pocao", actor.maxHp, actor.maxMp).hp);
  } else if (itemId === "pocao_maior") {
    if ((actor.potionsMaior || 0) <= 0) return { error: "sem poções maiores" };
    if (actor.hp >= actor.maxHp) return { error: "HP já está cheio" };
    actor.potionsMaior--; actor.hp = Math.min(actor.maxHp, actor.hp + consumableEffectOf("pocao_maior", actor.maxHp, actor.maxMp).hp);
  } else if (itemId === "essencia") {
    if (actor.essences <= 0) return { error: "sem essências" };
    if (actor.mp >= actor.maxMp) return { error: "MP já está cheio" };
    actor.essences--; actor.mp = Math.min(actor.maxMp, actor.mp + consumableEffectOf("essencia", actor.maxHp, actor.maxMp).mp);
  } else if (itemId === "elixir") {
    if (actor.elixirs <= 0) return { error: "sem elixires" };
    if (actor.hp >= actor.maxHp && actor.mp >= actor.maxMp)
      return { error: "HP e MP já estão cheios" };
    actor.elixirs--;
    actor.hp = actor.maxHp; actor.mp = actor.maxMp; // igual ao solo (r26)
  } else if (BAG_USE[itemId]) {
    if (!((actor.bag || {})[itemId] > 0)) return { error: "item não está na bolsa" };
    const u = consumableEffectOf(itemId, actor.maxHp, actor.maxMp);
    if ((!u.hp || actor.hp >= actor.maxHp) && (!u.mp || actor.mp >= actor.maxMp))
      return { error: "nada a restaurar com esse item" };
    actor.bag[itemId]--; if (actor.bag[itemId] <= 0) delete actor.bag[itemId];
    actor.hp = Math.min(actor.maxHp, actor.hp + (u.hp || 0));
    actor.mp = Math.min(actor.maxMp, actor.mp + (u.mp || 0));
  } else return { error: "item não é consumível utilizável" };
  events.push({ type: "inventory.used", itemId, playerId: actor.id });
  return { ok: true };
}
export function inventoryReroll(state, actor, itemId, rng, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  if (it.luaOrigem || it.luaArte) return { error: "peça da Lua Sangrenta não reforja com Fragmentos do Amanhecer" };
  if (it.catalogId) return { error: "item de catálogo não pode ser reforjado" };
  if ((actor.fragments || 0) < 3)
    return { error: "reforjar pede 3 Fragmentos do Amanhecer" };
  const sd = SLOT_DEFS.find((x) => x.id === it.slot);
  if (!sd) return { error: "espaço desconhecido" };
  actor.fragments -= 3;
  const rarity = Math.min(4, rng.next("loot") < 0.12 ? it.rarity + 1 : it.rarity);
  const lf = 1 + (Math.max(1, actor.level || 1) - 1) * 0.25;
  const sc = (base) => base > 0 ? Math.max(1, Math.round(base * lf * RARITY_MULT[rarity])) : 0;
  it.rarity = rarity; it.level = Math.max(1, actor.level || 1);
  it.atk = sc(sd.atk); it.def = sc(sd.def); it.hp = sc(sd.hp); it.mp = sc(sd.mp);
  (actor.obtained[String(rarity)] ||= []).push(it.slot);
  if (actor.equipped[it.slot] === it.id) delete actor.equipped[it.slot];
  refreshPlayer(actor, { preserveCurrent: true });
  events.push({ type: "inventory.rerolled", itemId, rarity, playerId: actor.id });
  return { ok: true, rarity };
}
/* Reforjar nível (r94): servidor valida item/fragmentos/nível;
   cliente não manda custo nem stats. */
export function inventoryReforgeLevel(state, actor, itemId, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  if (it.luaOrigem || it.luaArte) return { error: "peça da Lua Sangrenta não reforja com Fragmentos do Amanhecer" };
  if (it.catalogId) return { error: "item de catálogo não pode ser reforjado" };
  const cost = reforgeLevelCostOf(it.level || 1, actor.level || 1);
  if (cost === null) return { error: "item já está no seu nível ou acima" };
  if ((actor.fragments || 0) < cost)
    return { error: "reforjar nível pede " + cost + " Fragmentos do Amanhecer" };
  const fresh = itemStatsAtLevel(it.slot, it.rarity, actor.level || 1);
  if (!fresh) return { error: "espaço desconhecido" };
  actor.fragments -= cost;
  it.level = actor.level || 1;
  it.atk = fresh.atk; it.def = fresh.def; it.hp = fresh.hp; it.mp = fresh.mp;
  refreshPlayer(actor, { preserveCurrent: true });
  events.push({ type: "inventory.level_reforged", itemId, level: it.level, cost, playerId: actor.id });
  return { ok: true, level: it.level, cost };
}
export function inventoryUpgradeRarity(state, actor, itemId, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  if (it.luaOrigem || it.luaArte) return { error: "peça da Lua Sangrenta não sobe de raridade com Fragmentos" };
  if (it.catalogId) return { error: "item de catálogo não sobe de raridade" };
  if (it.rarity >= 4) return { error: "já é Lendário" };
  if ((actor.fragments || 0) < 10)
    return { error: "subir raridade pede 10 Fragmentos do Amanhecer" };
  actor.fragments -= 10;
  const from = RARITY_MULT[it.rarity];
  it.rarity++;
  const to = RARITY_MULT[it.rarity];
  for (const k of ["atk", "def", "hp", "mp"])
    if (it[k] > 0) it[k] = Math.max(1, Math.round(it[k] * to / from));
  (actor.obtained[String(it.rarity)] ||= []).push(it.slot);
  refreshPlayer(actor);
  events.push({ type: "inventory.rarity_upgraded", itemId, rarity: it.rarity, playerId: actor.id });
  return { ok: true, rarity: it.rarity };
}
export function borinUpgradeInfo(actor, item) {
  const inCosta = SOLO.costaEquipment.includes(item.catalogId);
  const inMinas = SOLO.minasEquipment.includes(item.catalogId);
  const isRecruta = SOLO.recrutaWeapons.includes(item.catalogId);
  const isArcoCurto = item.catalogId === "arco_curto";
  if (!inCosta && !inMinas && !isRecruta && !isArcoCurto) return null;
  if ((item.grade || 0) >= 1) return null;
  const material = (inCosta || isArcoCurto) ? "fibra_costeira" : "minerio_das_minas";
  const stat = isArcoCurto ? "atk" : catalogItem(item.catalogId)?.upgradeStat;
  if (!stat) return null;
  return { material, stat };
}
export function inventoryBorinUpgrade(state, actor, itemId, events) {
  const it = actor.inventory.find((i) => i.id === itemId);
  if (!it) return { error: "item não está no seu inventário" };
  if (!actor.classChosen) return { error: "o reforço do Borin abre após a cerimônia" };
  const info = borinUpgradeInfo(actor, it);
  if (!info) return { error: "esse item não aceita reforço do Borin (ou já está +1)" };
  if (!((actor.bag || {})[info.material] > 0))
    return { error: "reforço pede 1 " + (catalogItem(info.material)?.name || info.material) };
  actor.bag[info.material]--;
  if (actor.bag[info.material] <= 0) delete actor.bag[info.material];
  it.grade = 1;
  it[info.stat] = (it[info.stat] || 0) + 1;
  if (!it.name.endsWith(" +1")) it.name += " +1";
  refreshPlayer(actor);
  events.push({ type: "inventory.borin_upgraded", itemId, stat: info.stat, playerId: actor.id });
  return { ok: true, stat: info.stat };
}
/** r176 receita da forja: autoridade servidor, materiais+ouro. */
export function inventoryCraftRecipe(state, actor, recipeId, events) {
  const r = (SOLO.forgeRecipes || []).find((x) => x.id === recipeId);
  if (!r) return { error: "receita desconhecida" };
  const gold = actor.bencaoForja ? Math.round(r.gold * 0.8) : r.gold; // r177
  for (const [m, n] of Object.entries(r.mats))
    if (((actor.bag || {})[m] || 0) < n)
      return { error: "falta " + (catalogItem(m)?.name || m) };
  if (actor.gold < gold) return { error: "ouro insuficiente para forjar" };
  for (const [m, n] of Object.entries(r.mats)) {
    actor.bag[m] -= n; if (actor.bag[m] <= 0) delete actor.bag[m];
  }
  actor.gold -= gold;
  const g = grantCatalogItem(actor, r.result);
  refreshPlayer(actor);
  events.push({ type: "inventory.crafted", recipeId, gold, playerId: actor.id });
  return { ok: true, gold, item: g.item || r.result };
}
export function talentSpend(state, actor, talentId, events) {
  const t = SOLO.talents.find((x) => x.id === talentId);
  if (!t) return { error: "talento desconhecido" };
  if ((actor.talentPts || 0) <= 0) return { error: "sem pontos de talento" };
  if ((actor.talents[talentId] || 0) >= 3) return { error: "talento já está no máximo" };
  actor.talentPts--;
  actor.talents[talentId]++;
  // Efeitos persistentes (solo 23): Poder/Guarda somam base; Vital/
  // Arcano somam máximos base.
  if (talentId === "poder") actor.atk += 1;
  if (talentId === "guarda") actor.def += 1;
  if (talentId === "vital") actor.baseMaxHp += 4;
  if (talentId === "arcano") actor.baseMaxMp += 2;
  refreshPlayer(actor);
  events.push({ type: "talent.spent", talentId, rank: actor.talents[talentId], playerId: actor.id });
  return { ok: true, rank: actor.talents[talentId] };
}

/* ---------- NG+ cooperativo ---------- */
export function ngPlusBlockers(state) {
  const blockers = [];
  if (!state.world.doisDeTres.done)
    blockers.push("Dois de Três ainda não foi concluído neste ciclo");
  if ((state.world.ngPlusTier || 0) >= 3)
    blockers.push("NG+ já está no tier máximo (3)");
  for (const p of playersOf(state)) {
    if (p.pendingLoot || p.pendingLootQueue?.length)
      blockers.push(p.name + " tem item guardado (pendingLoot) para resgatar");
    if (state.world.doisDeTres.balsamoPending[p.id])
      blockers.push(p.name + " tem o Bálsamo de Dois de Três pendente com Eldrin");
  }
  if (state.world.encounter) blockers.push("há um encontro em andamento");
  if (state.world.travel) blockers.push("há uma travessia aguardando confirmação");
  // Diálogo é a última conversa exibida, não trava modal: não bloqueia.
  return blockers;
}
function sanitizedCheckpoint(state) {
  const copy = structuredClone({ world: state.world, players: state.players,
    revision: state.revision });
  for (const p of Object.values(copy.players)) {
    delete p.tokenHash; delete p.recoveryHash;
    p.connected = false; p.ready = false;
  }
  copy.world.encounter = null; copy.world.travel = null; copy.world.dialogue = null; copy.world.dialogues = {};
  copy.world.ngPlusPending = null; copy.world.questProposal = null;
  return copy;
}
/** Executa NG+ (chamar só após confirmação dos dois). */
export function applyNgPlus(state, worldData, events) {
  state.checkpoint = sanitizedCheckpoint(state);
  const w = state.world;
  const fragments = [...w.fragments];
  const tier = (w.ngPlusTier || 0) + 1;
  const fresh = defaultWorld();
  w.region = "vila"; w.chapter = 1; w.steps = 0; w.clockSteps = 0; w.grace = 5;
  w.flags = fresh.flags; w.quests = fresh.quests; w.qprog = fresh.qprog;
  w.marks = {}; w.fragments = fragments; // posse preservada
  w.travel = null; w.encounter = null; w.dialogue = null; w.dialogues = {}; w.ping = null; w.questProposal = null;
  w.ngPlusTier = tier; w.ngPlusPending = null;
  w.doisDeTres = { done: false, balsamoPending: {} };
  w.luaSangrenta = fresh.luaSangrenta; // novo ciclo, estreia de novo na 2ª noite
  w.lastBattle = null;
  for (const p of playersOf(state)) {
    const spawn = [{ x: 5, y: 17 }, { x: 6, y: 17 }][p.slot] || { x: 5, y: 17 };
    p.pos = { ...spawn }; p.dir = "down"; p.lastMoveAt = null;
    p.ceremonyCycleDone = false; p.ceremonySwapUsed = true;
    p.ceremonyLeftVillage = true;
    p.classObjectiveDone = false; p.classNestDone = false;
    p.cofreExaminado = false; p.luciaFeridos = false; p.tomasProvisao = false;
    refreshPlayer(p, { preserveCurrent: true });
  }
  events.push({ type: "campaign.ngplus", tier });
  return { ok: true, tier };
}
/** Restaura o checkpoint pré-NG+ (confirmação dos dois no room). */
export function restoreCheckpoint(state, events) {
  if (!state.checkpoint) return { error: "nenhum checkpoint de NG+ para restaurar" };
  const cp = state.checkpoint;
  const keep = {};
  for (const p of Object.values(state.players))
    keep[p.id] = { tokenHash: p.tokenHash, recoveryHash: p.recoveryHash,
      connected: p.connected, ready: p.ready, presence: p.presence,
      connectionGeneration: p.connectionGeneration };
  state.world = structuredClone(cp.world);
  state.players = structuredClone(cp.players);
  for (const p of Object.values(state.players)) {
    Object.assign(p, keep[p.id] || {});
    refreshPlayer(p, { preserveCurrent: true });
  }
  state.checkpoint = null; // consumido: restaurar de novo não duplica
  events.push({ type: "campaign.checkpoint_restored" });
  return { ok: true };
}

/* ---------- Rotas reais e registro de alvos ---------- */
/**
 * Travessia coletiva: pedido junto ao portal + confirmação do
 * parceiro; pouso atômico dos dois. Portais de estrada são tiles
 * bloqueados para passo no coop (divergência declarada: no solo
 * pisar teleporta um herói; aqui ninguém viaja sozinho).
 */
export function travelRoutes(state, worldData) {
  const costa = worldData.costaId, minas = worldData.minasId,
    coracao = worldData.coracaoId;
  const gateCosta = () => canEnterRegion(state, costa, worldData);
  const gateMinas = () => canEnterRegion(state, minas, worldData);
  const gateCoracao = () => canEnterRegion(state, coracao, worldData);
  return [
    { from: "vila", to: "cripta", portal: SOLO.cryptDoor,
      spawns: [{ x: 15, y: 17 }, { x: 16, y: 17 }], dir: "up" },
    { from: "cripta", to: "vila", portal: worldData.cryptExit,
      spawns: [{ x: 23, y: 9 }, { x: 22, y: 9 }], dir: "down" },
    { from: "vila", to: "costa", region: costa, portal: { x: 5, y: 18 },
      spawns: [{ x: 2, y: 16 }, { x: 3, y: 16 }], dir: "right", gate: gateCosta },
    { from: costa, to: "farol", region: worldData.farolId, portal: { x: 27, y: 13 },
      spawns: [{ x: 15, y: 17 }, { x: 14, y: 17 }], dir: "up",
      gate: () => (state.world.quests.o_farol_apagado === "done" ||
        ["active", "done"].includes(state.world.quests.a_rainha_do_farol))
        ? { ok: true } : { ok: false, error: "a porta do Farol pede O farol apagado entregue a Maren" } },
    { from: worldData.farolId, to: "costa", region: costa, portal: { x: 15, y: 18 },
      spawns: [{ x: 26, y: 13 }, { x: 26, y: 14 }], dir: "left" },
    { from: costa, to: "vila", portal: { x: 2, y: 18 },
      spawns: [{ x: 5, y: 17 }, { x: 6, y: 17 }], dir: "up" },
    { from: "vila", to: "minas", region: minas, portal: { x: 13, y: 18 },
      spawns: [{ x: 3, y: 6 }, { x: 4, y: 6 }], dir: "right", gate: gateMinas },
    { from: costa, to: "minas", region: minas, portal: { x: 2, y: 8 },
      spawns: [{ x: 3, y: 6 }, { x: 4, y: 6 }], dir: "right", gate: gateMinas },
    { from: minas, to: "costa", region: costa, portal: { x: 1, y: 3 },
      spawns: [{ x: 8, y: 10 }, { x: 7, y: 10 }], dir: "left", gate: gateCosta },
    { from: minas, to: "vila", portal: { x: 1, y: 9 },
      spawns: [{ x: 13, y: 17 }, { x: 12, y: 17 }], dir: "up" },
    { from: minas, to: "coracao", region: coracao, portal: { x: 28, y: 6 },
      spawns: [{ x: 3, y: 16 }, { x: 4, y: 16 }], dir: "right", gate: gateCoracao,
      onArrive: (s) => setMark(s, "minas_portao_aberto") },
    { from: minas, to: "galeria", region: worldData.galeriaId, portal: { x: 7, y: 15 },
      spawns: [{ x: 15, y: 16 }, { x: 14, y: 16 }], dir: "up", gate: gateMinas }, // r173
    { from: worldData.galeriaId, to: "minas", region: minas, portal: { x: 15, y: 17 },
      spawns: [{ x: 6, y: 15 }, { x: 6, y: 14 }], dir: "left" },
    { from: coracao, to: "minas", region: minas, portal: { x: 1, y: 17 },
      spawns: [{ x: 27, y: 6 }, { x: 26, y: 6 }], dir: "left" },
    // Fortaleza: portão norte da vila; confirmação dos dois inicia
    // o encontro real com Malachar (sem missão, só diálogo).
    { from: "vila", to: "fortaleza", portal: worldData.fortalezaGate,
      spawns: null, dir: "up" },
  ];
}
export const routeRegion = (route) => route.region || route.to;

/** NPCs da região (extraídos dos mapas solo). */
export function npcsOfRegion(regionId, worldData) {
  if (regionId === "vila") return SOLO.npcsVila;
  if (regionId === worldData.costaId) return SOLO.costaNpcs;
  if (regionId === worldData.farolId) return SOLO.farolNpcs;
  if (regionId === worldData.minasId) return SOLO.minasNpcs;
  return [];
}
/** Pontos interativos da região com id de comando. */
export function pointsOfRegion(regionId, worldData) {
  const out = [];
  if (regionId === "vila") {
    out.push({ id: "bau_vila", ...SOLO.chest, label: "baú do viajante" });
    out.push({ id: "memorial_turno", x: 19, y: 16, label: "memorial dos mineiros" }); // r177
    SOLO.mushrooms.forEach((m, i) =>
      out.push({ id: "cogumelo", index: i, ...m, label: "cogumelo brilhante" }));
    for (const h of SOLO.houses)
      for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 2; dy++)
        out.push({ id: h.shop ? "loja_borin" : "casa", x: h.x + dx, y: h.y + dy,
          label: h.shop ? "loja do Borin" : "casa" });
  }
  if (regionId === "cripta")
    out.push({ id: "bau_cripta", ...SOLO.cryptChest, label: "baú da cripta" });
  if (regionId === worldData.costaId) {
    const rename = { placa: "placa_costa", escada: "escada_farol",
      retorno_topo: "retorno_farol" };
    for (const [id, pt] of Object.entries(SOLO.costaPoints))
      out.push({ id: rename[id] || id, x: pt.x, y: pt.y, label: pt.label });
  }
  if (regionId === worldData.farolId)
    for (const [id, pt] of Object.entries(SOLO.farolPoints))
      out.push({ id, x: pt.x, y: pt.y, label: pt.label });
  if (regionId === worldData.galeriaId)
    for (const [id, pt] of Object.entries(SOLO.galeriaPoints))
      out.push({ id, x: pt.x, y: pt.y, label: pt.label });
  if (regionId === worldData.minasId || regionId === worldData.coracaoId) {
    const rename = { placa_resgate: "placa_minas", maca_acampamento: "maca",
      maca_06: "maca", maca_09: "maca" };
    for (const [id, pt] of Object.entries(SOLO.minasPoints))
      if (pt.map === regionId)
        out.push({ id: rename[id] || id, x: pt.x, y: pt.y, label: pt.label });
    if (regionId === worldData.minasId)
      out.push({ id: "portao_galeria", x: 8, y: 6, label: "portão da galeria da fumaça" });
    if (regionId === worldData.coracaoId) {
      out.push({ id: "portao_interno", x: 6, y: 15, label: "portão interno" });
      out.push({ id: "escada_canal", x: 28, y: 13, label: "escada ao canal das escórias" });
      out.push({ id: "escada_enfermaria", x: 28, y: 11, label: "escada à enfermaria" });
    }
  }
  return out;
}
/** Portões internos: movem só o ator (como no solo), com condição. */
export function gateInteract(state, actor, target, events) {
  const q = state.world.quests;
  if (target.id === "portao_galeria") {
    if (q.fumaca_nas_montanhas !== "active" && q.fumaca_nas_montanhas !== "done")
      return { error: "a galeria da fumaça está fechada: aceite a missão com Brann" };
    return { moveTo: (actor.pos?.x ?? actor.x) < 8 ? { x: 9, y: 6, dir: "right" }
      : { x: 7, y: 6, dir: "left" } };
  }
  if (target.id === "portao_interno") {
    if (q.o_coracao_da_mina !== "active" && q.o_coracao_da_mina !== "done")
      return { error: "a saída para os trilhos partidos pede O Coração da Mina ativa (Brann)" };
    return { moveTo: (actor.pos?.x ?? actor.x) < 6 ? { x: 7, y: 15, dir: "right" }
      : { x: 5, y: 15, dir: "left" } };
  }
  return null;
}
