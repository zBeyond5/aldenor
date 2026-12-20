// @ts-check
/**
 * Classes, armas, distância e habilidades (Missão 05 Fases 3-5),
 * fiéis aos catálogos legados de 02-missoes-classes-e-combate.js.
 * Extração + paridade; delegação de batalhas Cap II vem depois.
 */
export const CLASSES = [
  { id: "cavaleiro", mult: { hp: 1.25, mp: 0.70, atk: 0.95, def: 1.30 }, weapons: ["espada"], baseCrit: 0.05, magicPowerFactor: null },
  { id: "patrulheiro", mult: { hp: 0.85, mp: 0.90, atk: 1.05, def: 0.85 }, weapons: ["arco", "adaga"], baseCrit: 0.25, magicPowerFactor: null },
  { id: "mago", mult: { hp: 0.75, mp: 1.50, atk: 0.85, def: 0.75 }, weapons: ["cajado"], baseCrit: 0.05, magicPowerFactor: 1.4 },
  { id: "ladino", mult: { hp: 0.85, mp: 0.90, atk: 1.15, def: 0.80 }, weapons: ["adaga"], baseCrit: 0.15, magicPowerFactor: null },
  { id: "clerigo", mult: { hp: 1.00, mp: 1.30, atk: 0.85, def: 1.10 }, weapons: ["maca"], baseCrit: 0.05, magicPowerFactor: null },
];
export const WEAPON_RANGES = {
  espada: { range: [0, 0], mpCost: 0, counter: true },
  adaga: { range: [0, 0], mpCost: 0, counter: true },
  maca: { range: [0, 0], mpCost: 0, counter: false },
  arco: { range: [1, 2], mpCost: 0, counter: false },
  cajado: { range: [0, 2], mpCost: 2, counter: false },
};
export const SKILLS = [
  { id: "ataque", class: null, type: "arma", mp: 0, target: "inimigo", range: [0, 2], power: 1.0, unlockLevel: 1 },
  { id: "golpe_giratorio", class: "cavaleiro", type: "fisico", mp: 4, target: "inimigos", range: [0, 0], power: 1.2, unlockLevel: 4 },
  { id: "tiro_potente", class: "patrulheiro", type: "fisico", mp: 4, target: "inimigo", range: [1, 2], power: 1.8, unlockLevel: 4 },
  { id: "bola_de_fogo", class: "mago", type: "magico", mp: 4, target: "inimigo", range: [0, 2], power: 1.0, unlockLevel: 4 },
  { id: "golpe_furtivo", class: "ladino", type: "fisico", mp: 4, target: "inimigo", range: [0, 0], power: 1.6, unlockLevel: 4 },
  { id: "cura", class: "clerigo", type: "cura", mp: 5, target: "usuario", range: [0, 0], power: 1.0, unlockLevel: 4 },
];

/** @param {string} id */
export function classByIdOf(id) {
  return CLASSES.find(c => c.id === id) || CLASSES[0];
}

/**
 * Atributos efetivos: multiplicador só sobre a base (persistido −
 * equipamento − conjunto); equipamento/conjunto somam depois.
 * @param {string} classId
 * @param {{atk:number,def:number,maxHp:number,maxMp:number}} persisted
 * @param {{atk:number,def:number,hp:number,mp:number}} eq
 * @param {boolean} setTier4
 */
export function derivedStatsOf(classId, persisted, eq, setTier4) {
  const cls = classByIdOf(classId);
  const setHp = setTier4 ? 10 : 0, setDef = setTier4 ? 1 : 0;
  const atkBase = (persisted.atk - eq.atk) * cls.mult.atk;
  return {
    maxHp: (persisted.maxHp - eq.hp - setHp) * cls.mult.hp + eq.hp + setHp,
    maxMp: (persisted.maxMp - eq.mp) * cls.mult.mp + eq.mp,
    atk: atkBase + eq.atk,
    def: (persisted.def - eq.def - setDef) * cls.mult.def + eq.def + setDef,
    crit: cls.baseCrit,
    magic: cls.magicPowerFactor ? atkBase * cls.magicPowerFactor + eq.atk : null,
  };
}

/** @param {number[]} range @param {number} distance */
export function rangeAllowsOf(range, distance) {
  return !!range && (distance === 0 || distance === 1 || distance === 2) &&
    distance >= range[0] && distance <= range[1];
}

/**
 * @param {{weaponType:string|null, allowed:string[], mp:number,
 *          foeHp:number, foeDistance:number}} ctx
 * @returns {string|null}
 */
export function basicAttackErrorOf(ctx) {
  if (!(ctx.foeHp > 0)) return "Escolha um inimigo vivo.";
  if (!ctx.weaponType || !ctx.allowed.includes(ctx.weaponType))
    return "Equipe uma arma permitida para atacar.";
  if (!rangeAllowsOf(WEAPON_RANGES[ctx.weaponType].range, ctx.foeDistance))
    return "Alvo fora do alcance da arma equipada.";
  if (ctx.mp < WEAPON_RANGES[ctx.weaponType].mpCost)
    return "O ataque básico do cajado exige 2 MP.";
  return null;
}

/** @param {{foeHp:number, foeDistance:number}} ctx */
export function recuarErrorOf(ctx) {
  if (!(ctx.foeHp > 0)) return "Escolha um inimigo vivo.";
  return ctx.foeDistance === 0 ? null : "Só é possível recuar de um inimigo engajado.";
}

/** @param {{classId:string, ceremony:boolean, swapped:boolean, hasCandidate:boolean, sameWeapon:boolean}} ctx */
export function swapErrorOf(ctx) {
  if (ctx.classId !== "patrulheiro" || !ctx.ceremony)
    return "A troca em batalha é exclusiva do Patrulheiro.";
  if (ctx.swapped) return "Você já trocou de arma neste turno.";
  if (!ctx.hasCandidate) return "Esta arma não está disponível.";
  if (ctx.sameWeapon) return "Esta arma já está equipada.";
  return null;
}

/** @param {{chapter:number, heroHp:number, foeHp:number, foeDistance:number, weaponType:string|null}} ctx */
export function counterAttackAllowedOf(ctx) {
  if (ctx.chapter !== 2) return true;
  return ctx.heroHp > 0 && ctx.foeHp > 0 && ctx.foeDistance === 0 &&
    !!ctx.weaponType && WEAPON_RANGES[ctx.weaponType].counter === true;
}

/**
 * Acesso a habilidade de classe: classe, nível, MP, alvo e distância.
 * @param {string} skillId
 * @param {{classId:string, level:number, mp:number, foeHp?:number, foeDistance?:number}} ctx
 * @returns {string|null}
 */
export function skillAccessErrorOf(skillId, ctx) {
  const sk = SKILLS.find(s => s.id === skillId);
  if (!sk) return "Habilidade desconhecida.";
  if (sk.class && sk.class !== ctx.classId) return "Habilidade de outra classe.";
  if (ctx.level < sk.unlockLevel) return "Nível insuficiente.";
  if (ctx.mp < sk.mp) return "MP insuficiente.";
  if (sk.target !== "usuario") {
    if (!((ctx.foeHp || 0) > 0)) return "Escolha um inimigo vivo.";
    if (!rangeAllowsOf(sk.range, ctx.foeDistance ?? 0)) return "Alvo fora do alcance.";
  }
  return null;
}
