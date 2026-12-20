// @ts-check
/**
 * Recompensas e progressão (Missão 02B), fiéis a checkBattleEnd()
 * do legado. Loot completo é Missão 02C — não declarado aqui.
 */
import { ngPlusRewardFactorOf } from "./ngplus.js";
/**
 * @param {Array<{xp:number,gold:number,isBoss?:boolean,summon?:boolean}>} foes
 * @param {{level:number, equippedPieces:number, ngPlusTier?:number}} ctx
 */
export function computeRewards(foes, ctx) {
  let xp = 0, gold = 0;
  const paid = foes.filter(f => !f.summon);
  for (const f of paid) {
    xp += f.xp;
    gold += f.gold + (f.isBoss ? 0 : (ctx.level - 1) * 2);
  }
  if (ctx.equippedPieces >= 6) xp = Math.round(xp * 1.15);
  const ngF = ngPlusRewardFactorOf(ctx.ngPlusTier || 0);
  if (ngF !== 1) { xp = Math.round(xp * ngF); gold = Math.round(gold * ngF); }
  return { xp, gold, paidCount: paid.length };
}

/**
 * Aplica XP com múltiplos níveis. Por nível: +6 HP máx, +3 MP máx,
 * +2 ATK, +1 DEF, +1 talento; recupera +12 HP e +4 MP por nível.
 * @param {any} p jogador {level,xp,hp,maxHp,mp,maxMp,atk,def,talentPts}
 * @param {number} gained
 */
export function applyXp(p, gained) {
  const events = [];
  p.xp += gained;
  while (p.xp >= p.level * 25) {
    p.xp -= p.level * 25;
    p.level++;
    p.maxHp += 6; p.maxMp += 3; p.atk += 2; p.def += 1; p.talentPts = (p.talentPts || 0) + 1;
    p.hp = Math.min(p.maxHp, p.hp + 12);
    p.mp = Math.min(p.maxMp, p.mp + 4);
    events.push({ type: "level.up", data: { level: p.level, atk: p.atk, def: p.def, maxHp: p.maxHp, maxMp: p.maxMp } });
  }
  return events;
}
