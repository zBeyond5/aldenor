// @ts-check
/**
 * Regras puras extraídas (CORE Fase 3) — mesma fórmula do cliente,
 * sem DOM/Canvas/storage. Paridade coberta por testes.
 */
export const RARITY_WEIGHTS = [55, 25, 12, 6, 2];
export const PITY = { rare: 20, epic: 40, legendary: 75 };

/** dmg = max(1, round(bruto * 8/(8+DEF))) — fórmula única do jogo. */
export function damage(raw, def) {
  const d = Math.max(0, def | 0);
  return Math.max(1, Math.round(raw * 8 / (8 + d)));
}

/**
 * Raridade com pity: força >=Raro aos 20, >=Épico aos 40,
 * Lendário aos 75 sem o tier. roll em [0,1).
 * @param {number} roll
 * @param {{sinceRare:number, sinceEpic:number, sinceLegendary:number}} pity
 */
export function rollRarity(roll, pity) {
  if (pity.sinceLegendary >= PITY.legendary) return 4;
  const total = RARITY_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = roll * total, idx = 0;
  while (idx < RARITY_WEIGHTS.length - 1 && r >= RARITY_WEIGHTS[idx]) {
    r -= RARITY_WEIGHTS[idx]; idx++;
  }
  if (pity.sinceEpic >= PITY.epic) idx = Math.max(idx, 3);
  else if (pity.sinceRare >= PITY.rare) idx = Math.max(idx, 2);
  return idx;
}

/**
 * Maré Baixa (r165): relógio puro sobre o ciclo de 300 — em certas
 * manhãs (dia % 3 === 1, fase Dia) a praia da Costa recua. Mesmo
 * relógio solo/coop (clockSteps compartilhado), sem estado novo.
 * @param {number} clock clockSteps
 */
export function mareBaixaOf(clock) {
  const c = Math.max(0, Math.floor(clock || 0));
  const dia = Math.floor(c / 300), fase = c % 300;
  const ativa = dia % 3 === 1 && fase < 140;
  const proximaEmDias = ativa ? 0 : ((1 - (dia % 3)) + 3) % 3 || 3;
  return { ativa, dia, proximaEmDias };
}

/** Tremor nas Minas (r179): relógio puro modelo Maré Baixa —
 * dia % 4 === 2, fase 140–219 abre veio temporário nas Minas.
 * Sync coop pelo clockSteps compartilhado, sem estado novo. */
export function tremorOf(clock) {
  const c = Math.max(0, Math.floor(clock || 0));
  const dia = Math.floor(c / 300), fase = c % 300;
  const ativa = dia % 4 === 2 && fase >= 140 && fase < 220;
  return { ativa, dia };
}
/** XP alvo por nível: nível × 25 (regra aprovada). */
export function xpForLevel(level) { return level * 25; }
