// @ts-check
import { damage } from "./rules.js";
import { computeRewards, applyXp } from "./rewards.js";
import { rollLoot, rollLuaLoot, LUA_DROP_CATALOG, SLOT_DEFS, consumableEffectOf } from "./loot.js";
import { tier2RewardsOf, rollTier2LootOf, grantTier2LootOf, scriptedVictoryOf } from "./tier2.js";
import { apertoBonusOf, openChargeLocksOf, chargeFactorOf } from "./desafio.js";
import { WEAPON_RANGES, SKILLS, basicAttackErrorOf, recuarErrorOf, swapErrorOf, counterAttackAllowedOf, rangeAllowsOf } from "./classes.js";
import { STATUS_DEFS_OF, WEAPON_ELEMENT_STATUS_OF, elementFactorOf, applyStatusEffectOf, removeStatusEffectOf, hasStatusOf, controlledByStatusOf, endPhaseStatusOf } from "./elements.js";
import { golemSanguePhaseOf } from "./lua-sangrenta.js";
/** Plural sem "(s)" (r88 solo, r99 D2 leva11 no Core). */
export function turnosTextOf(n) { return n + (n === 1 ? " turno" : " turnos"); }
/**
 * Motor de combate do Core (Missão 02). Sem DOM/Canvas/storage.
 * Cliente envia intenções (Command), Core decide e emite eventos.
 * Determinístico: mesmo estado + comandos + RNG = mesmo resultado.
 *
 * @typedef {{ id:string, name:string, hp:number, maxHp:number, mp:number,
 *   atk:number, def:number, maxMp?:number, distance?:number, elite?:boolean, boss?:boolean,
 *   status?:{poison?:number}, summon?:boolean, xp?:number, gold?:number, key?:string,
 *   intent?:{type:string, bruto?:number|null}, guardTurns?:number,
 *   dodgesLeft?:number, dodgeChance?:number, patternStep?:number, phase?:number }} Combatant
 * @typedef {{ player:Combatant & {potions:number, essences?:number, elixirs?:number, consumablesUsed?:number, maxMp:number,
 *   level?:number, xp?:number, gold?:number, equippedPieces?:number,
 *   poison?:{turns:number,dmg:number,fresh:boolean}|null, magicAtk?:number,
 *   arcano?:number, stance?:number}, foes:Combatant[],
 *   turn:number, phase:"player"|"won"|"lost"|"fled", defending:boolean,
 *   defeatedFoes?:Combatant[], ngDmgFactor?:number, ngPlusTier?:number, chapter?:number,
 *   lootPools?:any, aperto?:any, scriptedBoss?:boolean,
 *   dropsDisabled?:boolean, settled?:boolean, tier2Turn?:boolean, desafio?:any,
 *   bossScript?:boolean, bossPhase?:number, bossStep?:string, bossThreshold?:number,
 *   summonTemplate?:any, instanceSeq?:number, encounterId?:string }} BattleState
 * Pity tem fonte única: player.pity (formato histórico do save v4).
 */

/** Playtest 21:59 (r81): no máximo 3 consumíveis por batalha. */
export const BATTLE_CONSUMABLE_LIMIT_OF = 3;
export const BATTLE_CONSUMABLE_ERROR = "Limite de 3 consumíveis nesta batalha atingido.";

/**
 * Intenção dos chefes Cap I (legado decideIntent, king/dragon).
 * Fase 2 quando HP <= 50%. patternStep sob autoridade do Core.
 * @param {{key?:string,atk:number,hp:number,maxHp:number,patternStep?:number}} f
 * @param {any} rng
 */
export function decideBossIntent(f, rng) {
  const step = f.patternStep || 0;
  const phase2 = f.hp <= f.maxHp / 2;
  const roll = () => rng.int("combat", 0, 2);
  if (f.key === "king") {
    if (!phase2) return step % 3 === 2
      ? { type: "defend", bruto: Math.max(1, f.atk - 3) + roll(), phase: 1 }
      : { type: "attack", bruto: f.atk + roll(), phase: 1 };
    return step % 2 === 1
      ? { type: "heavy", bruto: f.atk + 4 + roll(), phase: 2 }
      : { type: "attack", bruto: f.atk + 1 + roll(), phase: 2 };
  }
  if (f.key === "dragon") {
    if (!phase2) return step % 3 === 2
      ? { type: "heavy", bruto: f.atk + 4 + roll(), phase: 1 }
      : { type: "attack", bruto: f.atk + roll(), phase: 1 };
    return step % 3 !== 1
      ? { type: "heavy", bruto: f.atk + 5 + roll(), phase: 2 }
      : { type: "attack", bruto: f.atk + 2 + roll(), phase: 2 };
  }
  if (f.key === "golem_sangue") {
    // Boss da Lua Sangrenta, 3 fases de vida (decisão 2026-12-15):
    // massa espinhenta lenta que se defende; forma com braços, garra
    // pesada telegrafada; crânio de osso, pressão máxima. Fuga dele é
    // permitida (boss opcional do evento) — ver applyBattleCommand.
    const fase = golemSanguePhaseOf(f.hp, f.maxHp);
    if (fase === 1) return step % 3 === 2
      ? { type: "defend", bruto: Math.max(1, f.atk - 3) + roll(), phase: 1 }
      : { type: "attack", bruto: f.atk + roll(), phase: 1 };
    if (fase === 2) return step % 3 === 2
      ? { type: "heavy", bruto: f.atk + 4 + roll(), phase: 2 }
      : { type: "attack", bruto: f.atk + 1 + roll(), phase: 2 };
    return step % 2 === 1
      ? { type: "heavy", bruto: f.atk + 5 + roll(), phase: 3 }
      : { type: "attack", bruto: f.atk + 2 + roll(), phase: 3 };
  }
  return { type: "attack", bruto: f.atk + roll(), phase: 1 };
}

/** @param {BattleState} s @param {any} cmd @param {any} rng */
export function applyBattleCommand(s, cmd, rng) {
  const events = [];
  if (s.phase !== "player") return { ok: false, error: "batalha encerrada", events };
  const victoryReached = () => s.scriptedBoss
    ? scriptedVictoryOf((s.foes.find(f => f.boss) || s.foes[0]).hp)
    : s.foes.every(f => f.hp <= 0);
  const finishVictory = () => {
    // Liquidação idempotente por encontro: settled + phase travam
    // qualquer reaplicação (XP/ouro/loot/level-up uma única vez).
    if (s.settled) return { ok: true, events };
    s.settled = true;
    s.phase = "won";
    const paid = s.foes.concat(s.defeatedFoes || []).filter(f => !f.summon);
    // Ordem do legado: loot usa o nível ANTES do level-up.
    let rewards, loot;
    if (s.chapter === 2) {
      rewards = tier2RewardsOf(
        paid.map(f => ({ xp: f.xp || 0, gold: f.gold || 0, elite: !!f.elite })),
        apertoBonusOf(s.aperto), s.player.equippedPieces || 0, s.ngPlusTier || 0);
      loot = s.dropsDisabled ? [] : paid.map(f => {
        // Legado: sem pool regional p/ o inimigo, cai no loot Cap I.
        if (s.lootPools && s.lootPools[f.key]) {
          const d = rollTier2LootOf(s.player, f.key, !!f.boss, s.lootPools,
            !!f.elite, rng, SLOT_DEFS.map(sd => sd.id));
          return d ? grantTier2LootOf(s.player, d) : null;
        }
        return rollLoot(s.player, !!f.boss, rng);
      }).filter(Boolean);
    } else {
      loot = paid.map(f => LUA_DROP_CATALOG[f.key] ? rollLuaLoot(s.player, f.key, rng) : rollLoot(s.player, !!f.boss, rng)).filter(Boolean);
      rewards = computeRewards(
        paid.map(f => ({ xp: f.xp || 0, gold: f.gold || 0, isBoss: !!f.boss, summon: !!f.summon })),
        { level: s.player.level || 1, equippedPieces: s.player.equippedPieces || 0, ngPlusTier: s.ngPlusTier || 0 });
    }
    s.player.gold = (s.player.gold || 0) + rewards.gold;
    events.push({ type: "rewards", data: { xp: rewards.xp, gold: rewards.gold, paidCount: paid.length } });
    for (const l of loot) events.push({ type: "loot", data: l });
    if ((s.player.equippedPieces || 0) >= 8) {
      const dawnHeal = Math.min(5, s.player.maxHp - s.player.hp);
      if (dawnHeal > 0) { s.player.hp += dawnHeal;
        events.push({ type: "log", data: { text: "Luz do Amanhecer: você recuperou " + dawnHeal + " de HP pela vitória." } }); }
    }
    events.push(...applyXp(s.player, rewards.xp));
    events.push({ type: "battle.won" });
    return { ok: true, events };
  };
  if (s.chapter === 2 && s.tier2Turn)
    return applyTier2Turn(s, cmd, rng, events, finishVictory, victoryReached);
  const action = cmd.payload && cmd.payload.action;
  const foe = s.foes[cmd.payload && cmd.payload.target || 0];
  // Validação integral antes de mutar ou consumir RNG (Missão 02A).
  const reach0 = (cmd.payload && cmd.payload.reach) ?? 0;
  if (["attack","skill","recuar"].includes(action) && (!foe || foe.hp <= 0)) {
    return { ok: false, error: "alvo inválido", events };
  }
  if (action === "attack" && (foe.distance || 0) > reach0) {
    return { ok: false, error: "fora de alcance", events };
  }
  if (["potion","essence","elixir"].includes(action) &&
      (s.player.consumablesUsed || 0) >= BATTLE_CONSUMABLE_LIMIT_OF)
    return { ok: false, error: BATTLE_CONSUMABLE_ERROR, events };
  if (action === "potion" && (s.player.potions <= 0 || s.player.hp >= s.player.maxHp)) {
    return { ok: false, error: s.player.potions <= 0 ? "sem poções" : "HP já está cheio", events };
  }
  if (action === "essence" && ((s.player.essences || 0) <= 0 || s.player.mp >= s.player.maxMp)) {
    return { ok: false, error: (s.player.essences || 0) <= 0 ? "sem essências" : "MP já está cheio", events };
  }
  if (action === "elixir" && (s.player.elixirs || 0) <= 0) {
    return { ok: false, error: "sem elixires", events };
  }
  // Golem de Sangue é boss opcional do evento: fuga permitida dele,
  // proibida dos demais chefes (estreia na 2ª noite, herói fraco).
  if (action === "flee" && s.foes.some(f => f.boss && f.key !== "golem_sangue")) {
    return { ok: false, error: "não se foge de chefe", events };
  }
  if (action === "skill") {
    const cost = { fireball: 4, heal: 5, brutal: 3, storm: 7, mag: 4, healspell: 5, stance: 2 }[cmd.payload.skill];
    if (cost === undefined) return { ok: false, error: `habilidade desconhecida: ${cmd.payload.skill}`, events };
    if (s.player.mp < cost) return { ok: false, error: "MP insuficiente", events };
    if (cmd.payload.skill === "healspell" && s.player.hp >= s.player.maxHp) {
      return { ok: false, error: "HP já está cheio", events };
    }
  }
  if (!["attack","defend","potion","essence","elixir","flee","recuar","skill"].includes(action)) {
    return { ok: false, error: `ação desconhecida: ${action}`, events };
  }
  s.defending = false;
  let heroAttackedFoe = action === "attack" ? foe.id : null;

  const reach = (cmd.payload && cmd.payload.reach) ?? 0; // espada 0, arco 1-2, cajado 0-2
  if (action === "recuar") {
    if (!foe || foe.hp <= 0) return { ok: false, error: "alvo inválido", events };
    foe.distance = Math.min(2, (foe.distance || 0) + 1);
    events.push({ type: "distance", data: { target: foe.id, distance: foe.distance } });
  } else if (action === "skill") {
    // Habilidades Cap I fiéis ao legado (18-turnos-e-desfechos.js).
    const skill = cmd.payload.skill;
    const costs = { brutal: 3, storm: 7, mag: 4, healspell: 5, stance: 2, fireball: 4, heal: 5 };
    s.player.mp -= costs[skill];
    const setBonus = (d) => (s.player.equippedPieces || 0) >= 2
      ? Math.max(1, Math.round(d * 1.05)) : d;
    const hit = (raw, def, crit, kind) => {
      heroAttackedFoe = foe.id;
      if (kind === "phys" && foe.key === "bat" && (foe.dodgesLeft || 0) > 0 &&
          rng.chance("combat", foe.dodgeChance ?? 0.35)) {
        foe.dodgesLeft--;
        events.push({ type: "dodge", actorId: foe.id, data: { target: foe.id, dodgesLeft: foe.dodgesLeft } });
        return;
      }
      let dmg = setBonus(damage(raw, def));
      let guarded = false;
      if ((foe.guardTurns || 0) > 0 && dmg > 0) {
        dmg = Math.max(1, Math.floor(dmg / 2)); foe.guardTurns--; guarded = true;
      }
      foe.hp = Math.max(0, foe.hp - dmg);
      events.push({ type: "damage", actorId: cmd.actorId,
        data: { target: foe.id, dmg, crit, guarded, skill, kind } });
      if (foe.hp === 0) events.push({ type: "foe.defeated", data: { target: foe.id } });
    };
    const magic = s.player.magicAtk ?? s.player.atk;
    if (skill === "brutal") {
      const interrupted = !!(foe.intent && foe.intent.type === "heavy");
      const roll = rng.int("combat", 0, 3);
      hit(s.player.atk + 9 + roll, foe.def, roll === 3, "phys");
      if (interrupted) {
        foe.intent = { type: "interrupted", bruto: null };
        events.push({ type: "intent.interrupted", data: { target: foe.id } });
      }
    } else if (skill === "storm") {
      const roll = rng.int("combat", 0, 5);
      hit(magic + 13 + roll, Math.floor(foe.def / 2), roll === 5, "magic");
    } else if (skill === "mag" || skill === "fireball") {
      const fireBonus = (s.player.equippedPieces || 0) >= 8 ? 4 : 0;
      const roll = rng.int("combat", 0, 3);
      hit(magic + 6 + (s.player.arcano || 0) + fireBonus + roll,
        Math.floor(foe.def / 2), roll === 3, "magic");
    } else if (skill === "healspell" || skill === "heal") {
      const healed = Math.min(18, s.player.maxHp - s.player.hp);
      s.player.hp += healed;
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed, skill } });
    } else if (skill === "stance") {
      s.player.stance = 4;
      events.push({ type: "stance", actorId: cmd.actorId, data: { defBonus: 4 } });
    }
  } else if (action === "attack") {
    if (!foe || foe.hp <= 0) return { ok: false, error: "alvo inválido", events };
    if ((foe.distance || 0) > reach) return { ok: false, error: "fora de alcance", events };
    const roll = rng.int("combat", 0, 3); // espada: ATK+0..3, crítico no 3
    const crit = roll === 3;
    // Esquiva do morcego (legado hitEnemy): 35%, 2x, só físico.
    if (foe.key === "bat" && (foe.dodgesLeft || 0) > 0 &&
        rng.chance("combat", foe.dodgeChance ?? 0.35)) {
      foe.dodgesLeft--;
      events.push({ type: "dodge", actorId: foe.id, data: { target: foe.id, dodgesLeft: foe.dodgesLeft } });
    } else {
      let dmg = damage(s.player.atk + roll, foe.def);
      if ((s.player.equippedPieces || 0) >= 2) dmg = Math.max(1, Math.round(dmg * 1.05));
      let guarded = false;
      if ((foe.guardTurns || 0) > 0 && dmg > 0) {
        dmg = Math.max(1, Math.floor(dmg / 2)); foe.guardTurns--; guarded = true;
      }
      foe.hp = Math.max(0, foe.hp - dmg);
      events.push({ type: "damage", actorId: cmd.actorId, data: { target: foe.id, dmg, crit, guarded } });
    }
    if (foe.hp === 0) events.push({ type: "foe.defeated", data: { target: foe.id } });
    // Cap II: básico aceito com dano devolve 1 MP até o teto.
    if (s.chapter === 2 && foe.hp >= 0 &&
        events.some(e => e.type === "damage" && e.actorId === cmd.actorId && e.data.dmg > 0) &&
        s.player.mp < Math.floor(s.player.maxMp)) {
      s.player.mp++;
      events.push({ type: "mp.regen", actorId: cmd.actorId, data: { mp: s.player.mp } });
    }
  } else if (action === "defend") {
    s.defending = true;
    events.push({ type: "defend", actorId: cmd.actorId });
  } else if (action === "potion") {
    if (s.player.potions <= 0) return { ok: false, error: "sem poções", events };
    s.player.consumablesUsed = (s.player.consumablesUsed || 0) + 1;
    s.player.potions--;
    const healed = Math.min(consumableEffectOf("pocao", s.player.maxHp, s.player.maxMp).hp, s.player.maxHp - s.player.hp); 
    s.player.hp += healed;
    events.push({ type: "heal", actorId: cmd.actorId, data: { healed } });
  } else if (action === "essence") {
    s.player.consumablesUsed = (s.player.consumablesUsed || 0) + 1;
    s.player.essences--;
    const restored = Math.min(consumableEffectOf("essencia", s.player.maxHp, s.player.maxMp).mp, s.player.maxMp - s.player.mp);
    s.player.mp += restored;
    events.push({ type: "consumable", data: { item: "essence", mpRestored: restored } });
  } else if (action === "elixir") {
    s.player.consumablesUsed = (s.player.consumablesUsed || 0) + 1;
    s.player.elixirs--;
    const hpRestored = s.player.maxHp - s.player.hp;
    const mpRestored = s.player.maxMp - s.player.mp;
    s.player.hp = s.player.maxHp; s.player.mp = s.player.maxMp;
    events.push({ type: "consumable", data: { item: "elixir", hpRestored, mpRestored } });
  } else if (action === "flee") {
    if (s.foes.some(f => f.boss && f.key !== "golem_sangue")) return { ok: false, error: "não se foge de chefe", events };
    if (rng.chance("combat", 0.6)) {
      s.phase = "fled";
      events.push({ type: "battle.fled" });
      return { ok: true, events };
    }
    events.push({ type: "flee.failed" });
  } else {
    return { ok: false, error: `ação desconhecida: ${action}`, events };
  }

  if (victoryReached()) return finishVictory();
  for (const f of s.foes) {
    if (f.boss && f.hp > 0) {
      // Golem de Sangue: 3 fases nos terços; demais chefes, na metade.
      const fase = f.key === "golem_sangue"
        ? golemSanguePhaseOf(f.hp, f.maxHp)
        : (f.hp <= f.maxHp / 2 ? 2 : 1);
      if (fase > (f.phase || 1)) {
        f.phase = fase;
        events.push({ type: "boss.phase", data: { target: f.id, phase: fase } });
      }
    }
  }

  // Turno dos inimigos: intenção publicada é o ataque básico.
  for (const f of s.foes) {
    if (f.hp <= 0) continue;
    if (f.status && f.status.poison > 0) {
      f.status.poison--;
      f.hp = Math.max(0, f.hp - 3);
      events.push({ type: "status.tick", data: { target: f.id, status: "poison", dmg: 3 } });
      if (f.hp === 0) { events.push({ type: "foe.defeated", data: { target: f.id } }); continue; }
    }
    // Intenção publicada (legado decideIntent): bruto pré-sorteado.
    const intent = f.intent || { type: "attack" };
    const hitHero = (bruto, kind) => {
      let dmg = damage(bruto * (s.ngDmgFactor || 1), s.player.def + (s.player.stance || 0));
      const wasDefending = s.defending;
      if (s.defending) { dmg = Math.max(1, Math.floor(dmg / 2)); s.defending = false; }
      s.player.hp = Math.max(0, s.player.hp - dmg);
      events.push({ type: "damage", actorId: f.id, data: { target: s.player.id, dmg, kind } });
      // Defender absorve e contra-ataca (metade do básico): sem isso
      // defender era dominado por atacar (simulação 2026-12-17).
      if (wasDefending && kind === "heavy" && s.player.hp > 0 && f.hp > 0) {
        const cd = damage(s.player.atk + rng.int("combat", 0, 3), f.def);
        f.hp = Math.max(0, f.hp - cd);
        events.push({ type: "counter", actorId: s.player.id, data: { target: f.id, dmg: cd } });
        if (f.hp === 0) events.push({ type: "foe.defeated", data: { target: f.id } });
      }
    };
    const bruto = intent.bruto ?? (f.atk + rng.int("combat", 0, 2));
    if (intent.type === "prepare") {
      events.push({ type: "intent.prepare", actorId: f.id });
    } else if (intent.type === "interrupted") {
      events.push({ type: "intent.cancelled", actorId: f.id });
    } else if (intent.type === "defend") {
      f.guardTurns = 1;
      events.push({ type: "intent.defend", actorId: f.id });
      if (heroAttackedFoe === f.id) hitHero(bruto, "counter");
    } else if (intent.type === "poison") {
      hitHero(bruto, "poison");
      s.player.poison = { turns: 3, dmg: 2, fresh: true };
      events.push({ type: "poison.applied", actorId: f.id, data: { turns: 3, dmg: 2 } });
    } else {
      hitHero(bruto, intent.type === "heavy" ? "heavy" : "attack");
    }
    if (s.player.hp === 0) {
      s.phase = "lost";
      events.push({ type: "battle.lost" });
      break;
    }
  }
  if (victoryReached()) return finishVictory();
  // Veneno Cap I: sem tick no turno da aplicação; 2/turno por 3.
  const pz = s.player.poison;
  if (pz && pz.turns > 0 && s.player.hp > 0 && s.phase === "player") {
    if (pz.fresh) pz.fresh = false;
    else {
      const tick = Math.max(1, pz.dmg);
      s.player.hp = Math.max(0, s.player.hp - tick); pz.turns--;
      events.push({ type: "poison.tick", data: { dmg: tick, turnsLeft: pz.turns } });
      if (s.player.hp === 0) { s.phase = "lost"; events.push({ type: "battle.lost" }); }
    }
  }
  s.turn++;
  return { ok: true, events };
}

/**
 * Turno Tier 2 integral (Missão 05.1 fatia 2): armas/distância,
 * habilidades de classe, elementos/status, desafio/relíquias/
 * cargas, IA publicada, compostos e roteiro do Forjador, fiéis
 * a battleAct/hitEnemy/enemyTurn legados. Eventos carregam `log`
 * com o texto legado para a apresentação não recalcular nada.
 * @param {any} s @param {any} cmd @param {any} rng @param {any[]} events
 * @param {() => any} finishVictory @param {() => boolean} victoryReached
 */
function applyTier2Turn(s, cmd, rng, events, finishVictory, victoryReached) {
  const p = s.player;
  const action = cmd.payload && cmd.payload.action;
  const foe = s.foes[cmd.payload && cmd.payload.target || 0];
  const reliquias = (s.desafio && s.desafio.reliquias) || {};
  const presetFactor = s.desafio && typeof s.desafio.factor === "number" ? s.desafio.factor : 1;
  const ngFactor = typeof s.ngDmgFactor === "number" ? s.ngDmgFactor : 1;
  const log = (text) => events.push({ type: "log", data: { text } });
  const foeName = (f) => f.name + (f.elite ? " · Elite" : "");
  const heroStatus = p.heroStatus || (p.heroStatus = { efeitos: {}, efeitosOrdem: [], statusUsados: {} });
  const sigByClass = { cavaleiro: "golpe_giratorio", patrulheiro: "tiro_potente",
    ladino: "golpe_furtivo", clerigo: "cura" };
  const sig = SKILLS.find(k => k.id === sigByClass[p.classId]) || null;
  const weaponMeta = p.weaponCatalogId ? WEAPON_ELEMENT_STATUS_OF[p.weaponCatalogId] || null : null;

  // ---- Validação integral antes de mutar ou consumir RNG ----
  const consumables = ["potion", "potion_maior", "essence", "elixir", "balsamo", "tonico", "rum"];
  if (controlledByStatusOf(heroStatus) && action !== "incapacitado")
    return { ok: false, error: "Você está incapacitado e perde esta ação.", events };
  if (action === "incapacitado" && !controlledByStatusOf(heroStatus))
    return { ok: false, error: "Você não está incapacitado.", events };
  if (consumables.includes(action) && (p.consumablesUsed || 0) >= BATTLE_CONSUMABLE_LIMIT_OF)
    return { ok: false, error: BATTLE_CONSUMABLE_ERROR, events };
  if (reliquias.semPocoes && consumables.includes(action))
    return { ok: false, error: "Relíquia Sem Poções: consumíveis de HP/MP indisponíveis em combate.", events };
  if (action === "flee" && reliquias.semFuga)
    return { ok: false, error: "Relíquia Sem Fuga: não há fuga neste combate. Recuar continua possível.", events };
  if (action === "flee" && s.foes.some(f => f.boss))
    return { ok: false, error: "Não há fuga deste chefe!", events };
  const bagCount = (id) => (p.bag && p.bag[id]) || 0;
  const validations = {
    attack: () => basicAttackErrorOf({ weaponType: p.weaponType,
      allowed: p.allowedWeapons || [], mp: p.mp,
      foeHp: foe && foe.hp, foeDistance: foe && foe.distance }),
    recuar: () => recuarErrorOf({ foeHp: foe && foe.hp, foeDistance: foe && foe.distance }),
    "swap-weapon": () => swapErrorOf({ classId: p.classId, ceremony: !!p.ceremony,
      swapped: !!p.swapped, hasCandidate: !!p.swapCandidate,
      sameWeapon: !!(p.swapCandidate && p.swapCandidate.id === p.weaponId) }),
    potion: () => p.potions <= 0 ? "Você não tem poções!"
      : p.hp >= p.maxHp ? "Seu HP já está cheio." : null,
    essence: () => (p.essences || 0) <= 0 ? "Você não tem essências de mana!"
      : p.mp >= p.maxMp ? "Seu MP já está cheio." : null,
    elixir: () => (p.elixirs || 0) <= 0 ? "Você não tem elixires!" : null,
    balsamo: () => bagCount("balsamo_da_mina") <= 0 ? "Você não tem Bálsamo da Mina."
      : p.hp >= p.maxHp && p.mp >= p.maxMp ? "Seu HP e MP já estão cheios." : null,
    tonico: () => bagCount("tonico_salino") <= 0 ? "Você não tem Tônico Salino."
      : p.mp >= p.maxMp ? "Seu MP já está cheio." : null,
    rum: () => bagCount("infusao_da_mare") <= 0 ? "Você não tem Rum de Cura."
      : p.hp >= p.maxHp && p.mp >= p.maxMp ? "Seu HP e MP já estão cheios." : null,
    sig: () => {
      if (!sig) return "Assinatura indisponível.";
      if ((p.level || 1) < sig.unlockLevel) return `Assinatura desbloqueia no nível ${sig.unlockLevel}.`;
      if (p.mp < sig.mp) return `MP insuficiente para a assinatura (custa ${sig.mp}).`;
      if (sig.id === "golpe_giratorio") {
        if (p.weaponType !== "espada") return "Golpe Giratório exige espada ativa.";
        if (!s.foes.some(f => f.hp > 0 && f.distance === 0))
          return "Golpe Giratório só atinge inimigos engajados (distância 0).";
      } else if (sig.id === "tiro_potente") {
        if (p.weaponType !== "arco") return "Tiro Potente exige arco ativo.";
        if (!foe || foe.hp <= 0 || !rangeAllowsOf(sig.range, foe.distance))
          return "Alvo fora do alcance do Tiro Potente (1–2).";
      } else if (sig.id === "golpe_furtivo") {
        if (p.weaponType !== "adaga") return "Golpe Furtivo exige adaga ativa.";
        if (!foe || foe.hp <= 0 || !rangeAllowsOf(sig.range, foe.distance))
          return "Golpe Furtivo só atinge inimigo engajado (distância 0).";
      } else if (sig.id === "cura" && p.hp >= p.maxHp) return "Seu HP já está cheio.";
      return null;
    },
  };
  const skillCosts = { brutal: 3, storm: 7, mag: 4, healspell: 5, stance: 2 };
  if (action === "skill") {
    const cost = skillCosts[cmd.payload.skill];
    if (cost === undefined) return { ok: false, error: `habilidade desconhecida: ${cmd.payload.skill}`, events };
    if (p.mp < cost) return { ok: false, error: "MP insuficiente", events };
    if (cmd.payload.skill === "healspell" && p.hp >= p.maxHp)
      return { ok: false, error: "Seu HP já está cheio.", events };
    if (["brutal", "storm", "mag"].includes(cmd.payload.skill) && (!foe || foe.hp <= 0))
      return { ok: false, error: "Escolha um inimigo vivo.", events };
  } else if (validations[action]) {
    const err = validations[action]();
    if (err) return { ok: false, error: err, events };
  } else if (!["defend", "flee", "incapacitado"].includes(action)) {
    return { ok: false, error: `ação desconhecida: ${action}`, events };
  }

  // Troca de arma: gratuita, não avança turno nem intenção.
  if (action === "swap-weapon") {
    const cand = p.swapCandidate;
    p.weaponId = cand.id; p.weaponType = cand.type; p.weaponName = cand.name;
    p.weaponCatalogId = cand.catalogId || null; p.swapped = true;
    const wr = WEAPON_RANGES[cand.type];
    log(`Você troca para ${cand.name} (alcance ${wr.range[0]}–${wr.range[1]}). Troca gratuita — ainda é o seu turno.`);
    events.push({ type: "swap", data: { weaponId: cand.id, weaponType: cand.type } });
    return { ok: true, events, freeTurn: true };
  }

  // r122 (L34-1): guarda só cai com golpe; sem golpe, expira aqui,
  // ao comprometer a ação da rodada seguinte (paridade coop).
  s.defending = false;
  let heroAttackedFoe = null;
  let interrupted = false;
  const heroRawFactor = () => hasStatusOf(heroStatus, "enfraquecer") ? 0.75 : 1;
  const foeDef = (f) => Math.max(0, (f.def || 0) - (hasStatusOf(f, "quebrar") ? 2 : 0));
  const heroDamage = (raw, def) => {
    let d = damage(raw, def);
    if ((p.equippedPieces || 0) >= 2) d = Math.max(1, Math.round(d * 1.05));
    else if (p.mareSet || p.minaSet) d = Math.max(1, Math.round(d * 1.03)); // r167/r176 ≤ Amanhecer
    return d;
  };
  const impactDamage = (f, raw, element, halfDef, abilityFactor) => {
    const factor = elementFactorOf(element, f.enemy || f);
    if (factor === 0) return 0;
    let def = foeDef(f);
    if (halfDef) def = Math.floor(def / 2);
    const couraca = f.boss && abilityFactor ? abilityFactor : 1;
    return heroDamage(raw * factor * couraca, def);
  };
  const elementNote = (element, f) => {
    if (!element) return "";
    const factor = elementFactorOf(element, f.enemy || f);
    const label = { fogo: "fogo", gelo: "gelo", luz: "luz", sombra: "sombra" }[element];
    if (factor === 0) return ` (${label}: imune!)`;
    if (factor === 2) return ` (${label}: fraqueza ×2)`;
    if (factor === 0.5) return ` (${label}: resistido ×0,5)`;
    if (factor === 0.85) return ` (${label}: resistido ×0,85)`;
    return ` (${label}: sem efeito elemental)`; // r138 neutro honesto
  };
  // hitEnemy legado: guarda, status, cadeados, derrotado auxiliar.
  const hitEnemy = (f, dmg, text, opts = {}) => {
    heroAttackedFoe = f.id;
    let guarded = false;
    if ((f.guardTurns || 0) > 0 && dmg > 0) {
      dmg = Math.max(1, Math.floor(dmg / 2)); f.guardTurns--; guarded = true;
      text += " (Guarda inimiga: dano reduzido pela metade)";
    }
    f.hp -= dmg;
    if (opts.crit) text += " (Crítico!)";
    log(text);
    events.push({ type: "damage", actorId: cmd.actorId,
      data: { target: f.id, dmg, crit: !!opts.crit, guarded, skill: opts.skill || null, kind: opts.kind || "phys" } });
    if (f.hp > 0 && dmg > 0) {
      if (hasStatusOf(f, "congelar_dormir")) {
        removeStatusEffectOf(f, "congelar_dormir");
        log(`${foeName(f)} acordou com o impacto.`);
      }
      let appliedStatus = null;
      if (opts.statusId) {
        if (applyStatusEffectOf(f, opts.statusId, { isBoss: !!f.boss })) {
          appliedStatus = opts.statusId;
          log(`${STATUS_DEFS_OF[opts.statusId].label} em ${foeName(f)} (${turnosTextOf(f.efeitos[opts.statusId])}).`);
          events.push({ type: "status.applied", data: { target: f.id, status: opts.statusId } });
        } else if (f.boss && f.statusUsados && f.statusUsados[opts.statusId]) {
          log(`${foeName(f)} já sofreu ${STATUS_DEFS_OF[opts.statusId].label.toLowerCase()} nesta luta.`);
        }
      }
      const carga = f.intent && f.intent.carga;
      if (carga && carga.restante > 0) {
        const opened = openChargeLocksOf(carga,
          { dmg, element: opts.element || null, appliedStatus });
        if (opened.length) {
          const names = opened.map(i => {
            const lock = carga.ataque.locks[i];
            return lock.type === "dano" ? `${lock.value}+ de dano`
              : lock.type === "elemento" ? lock.value
              : STATUS_DEFS_OF[lock.value].label;
          });
          if (carga.restante === 0) {
            log(`Cadeados abertos (${names.join(" · ")}): ${carga.nomeAtaque} de ${foeName(f)} foi interrompido!`);
            events.push({ type: "intent.interrupted", data: { target: f.id } });
          } else {
            log(`Cadeado aberto (${names.join(" · ")}): ${carga.nomeAtaque} enfraquece — restam ${carga.restante}/${carga.total}.`);
          }
        }
      }
    }
    if (f.hp <= 0) {
      events.push({ type: "foe.defeated", data: { target: f.id } });
      if (f !== s.foes[0]) {
        log(f.summon ? `${f.name} se desfez nas cinzas.` : `${f.name} caiu! Resta ${s.foes[0].name}.`);
        if (!f.summon) (s.defeatedFoes || (s.defeatedFoes = [])).push(f);
        s.foes = s.foes.filter(x => x !== f);
      }
    }
    return dmg;
  };

  // ---- Ação do jogador ----
  if (action === "incapacitado") {
    log(hasStatusOf(heroStatus, "atordoamento")
      ? "Atordoado: você perde esta ação." : "Congelado/dormindo: você perde esta ação.");
  } else if (action === "recuar") {
    foe.distance = 1; foe.recuou = true;
    log(`Você recua: ${foe.name} fica a distância 1 (Alcance).`);
    events.push({ type: "distance", data: { target: foe.id, distance: 1 } });
  } else if (action === "defend") {
    s.defending = true;
    log("Você ergue a guarda: o próximo dano recebido cai pela metade.");
    events.push({ type: "defend", actorId: cmd.actorId });
  } else if (action === "flee") {
    if (rng.chance("combat", 0.6)) {
      s.phase = "fled";
      events.push({ type: "battle.fled" });
      return { ok: true, events };
    }
    log("Não conseguiu fugir!");
    events.push({ type: "flee.failed" });
  } else if (consumables.includes(action)) {
    p.consumablesUsed = (p.consumablesUsed || 0) + 1;
    const healHp = (n) => { const h = Math.min(n, p.maxHp - p.hp); p.hp += h; return h; };
    const healMp = (n) => { const m = Math.min(n, p.maxMp - p.mp); p.mp += m; return m; };
    if (action === "potion") { p.potions--; const h = healHp(consumableEffectOf("pocao", p.maxHp, p.maxMp).hp);
      log(`Você bebeu uma poção e recuperou ${h} de HP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h } }); }
    else if (action === "potion_maior") { p.potionsMaior = (p.potionsMaior || 0) - 1;
      const h = healHp(consumableEffectOf("pocao_maior", p.maxHp, p.maxMp).hp);
      log(`Você bebeu uma Poção Maior e recuperou ${h} de HP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h } }); }
    else if (action === "essence") { p.essences--;
      const m = healMp(consumableEffectOf("essencia", p.maxHp, p.maxMp).mp);
      log(`A essência restaura ${m} de MP.`);
      events.push({ type: "consumable", data: { item: "essence" } }); }
    else if (action === "elixir") { p.elixirs--; p.hp = p.maxHp; p.mp = p.maxMp;
      log("O Elixir restaura todo o seu HP e MP!");
      events.push({ type: "consumable", data: { item: "elixir" } }); }
    else if (action === "balsamo") { p.bag.balsamo_da_mina--;
      const effB = consumableEffectOf("balsamo_da_mina", p.maxHp, p.maxMp); const h = healHp(effB.hp), m = healMp(effB.mp);
      log(`Você usou um Bálsamo da Mina: +${h} de HP e +${m} de MP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h } }); }
    else if (action === "tonico") { p.bag.tonico_salino--;
      const m = healMp(consumableEffectOf("tonico_salino", p.maxHp, p.maxMp).mp);
      log(`Você bebeu um Tônico Salino e recuperou ${m} de MP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: m, mp: true } }); }
    else { p.bag.infusao_da_mare--;
      const effR = consumableEffectOf("infusao_da_mare", p.maxHp, p.maxMp); const h = healHp(effR.hp), m = healMp(effR.mp);
      log(`Você bebeu um Rum de Cura: +${h} de HP e +${m} de MP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h } }); }
  } else if (action === "sig") {
    p.mp -= sig.mp;
    if (sig.id === "cura") {
      const h = Math.min(18, p.maxHp - p.hp); p.hp += h;
      log(`Cura fecha seus ferimentos: +${h} de HP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h, skill: "cura" } });
    } else {
      const element = weaponMeta ? weaponMeta.element : null;
      const statusId = { golpe_giratorio: "atordoamento", tiro_potente: "lentidao",
        golpe_furtivo: "veneno" }[sig.id];
      const targets = sig.id === "golpe_giratorio"
        ? s.foes.filter(f => f.hp > 0 && f.distance === 0) : [foe];
      const sigNames = { golpe_giratorio: "Golpe Giratório", tiro_potente: "Tiro Potente",
        golpe_furtivo: "Golpe Furtivo" };
      for (const f of targets.slice()) {
        let raw = p.atk * sig.power * heroRawFactor();
        if (sig.id === "tiro_potente" && f.counter && f.counter.id === "voador" &&
            typeof f.counter.rawMult === "number") raw *= f.counter.rawMult;
        if (f.counter && f.counter.id === "blindado") raw *= 0.75;
        if (f.counter && f.counter.id === "anti_assinatura") raw *= 0.6; // r174 spam não domina
        const dmg = impactDamage(f, raw, element, false,
          sig.id === "tiro_potente" ? 1 : 0.6);
        hitEnemy(f, dmg, `${sigNames[sig.id]}! ${dmg} de dano no ${foeName(f)}!${elementNote(element, f)}`,
          { kind: "phys", element, statusId, skill: sig.id });
      }
    }
  } else if (action === "skill") {
    const skill = cmd.payload.skill;
    p.mp -= skillCosts[skill];
    const magic = p.magicAtk ?? p.atk;
    if (skill === "brutal") {
      interrupted = !!(foe.intent && foe.intent.type === "heavy");
      const roll = rng.int("combat", 0, 3);
      const dmg = impactDamage(foe, (p.atk + 9 + roll) * heroRawFactor(), null, false, 0.6);
      hitEnemy(foe, dmg, `Corte Brutal! ${dmg} de dano no ${foeName(foe)}!`,
        { crit: roll === 3, kind: "phys", skill });
      if (interrupted) events.push({ type: "intent.interrupted", data: { target: foe.id } });
    } else if (skill === "storm") {
      const roll = rng.int("combat", 0, 5);
      const dmg = impactDamage(foe, (magic + 13 + roll) * heroRawFactor(), null, true, 0.6);
      hitEnemy(foe, dmg, `A Tempestade Arcana devasta o ${foeName(foe)}: ${dmg} de dano!`,
        { crit: roll === 5, kind: "magic", skill });
    } else if (skill === "mag") {
      const fireBonus = (p.equippedPieces || 0) >= 8 ? 4 : 0;
      const roll = rng.int("combat", 0, 3);
      const raw = magic + 6 + (p.arcano || 0) + fireBonus + roll;
      const dmg = impactDamage(foe, raw * heroRawFactor(), "fogo", true, 0.6);
      hitEnemy(foe, dmg, `Sua Bola de Fogo explode no ${foeName(foe)} causando ${dmg} de dano!${elementNote("fogo", foe)}`,
        { crit: roll === 3, kind: "magic", element: "fogo", statusId: "queimadura", skill });
    } else if (skill === "healspell") {
      const h = Math.min(18, p.maxHp - p.hp); p.hp += h;
      log(`A Luz Restauradora fecha seus ferimentos: +${h} de HP.`);
      events.push({ type: "heal", actorId: cmd.actorId, data: { healed: h, skill } });
    } else if (skill === "stance") {
      p.stance = 4;
      log("Postura de Ferro! Sua DEF aumenta em 4 até o fim da batalha.");
      events.push({ type: "stance", actorId: cmd.actorId, data: { defBonus: 4 } });
    }
  } else if (action === "attack") {
    const type = p.weaponType;
    p.mp -= WEAPON_RANGES[type].mpCost;
    const roll = type === "espada" ? rng.int("combat", 0, 3) : 0;
    let raw = (type === "cajado" ? (p.magicAtk ?? p.atk) : p.atk) + roll;
    if (hasStatusOf(heroStatus, "lentidao")) raw = Math.max(1, raw - 2);
    if (type === "arco" && foe.counter && foe.counter.id === "voador" &&
        typeof foe.counter.rawMult === "number") raw *= foe.counter.rawMult;
    if (foe.counter && foe.counter.id === "blindado" && type !== "cajado") raw *= 0.75;
    raw *= heroRawFactor();
    const element = weaponMeta ? weaponMeta.element : null;
    const dmg = impactDamage(foe, raw, element, false);
    const distLabels = ["Engajado", "Alcance", "Longe"];
    const dealt = hitEnemy(foe, dmg,
      `Você ataca com ${p.weaponName} a distância ${foe.distance} (${distLabels[foe.distance]}): ${dmg} de dano no ${foeName(foe)}!${elementNote(element, foe)}`,
      { crit: type === "espada" && roll === 3, kind: type === "cajado" ? "magic" : "phys",
        element, statusId: weaponMeta ? weaponMeta.status : null });
    if (dealt > 0 && p.mp < Math.floor(p.maxMp)) {
      p.mp++;
      log("Ataque básico: +1 MP.");
      events.push({ type: "mp.regen", actorId: cmd.actorId, data: { mp: p.mp } });
    }
  }
  if (victoryReached()) return finishVictory();

  // ---- Fim da fase de Kael: ticks de status do herói ----
  if (p.hp > 0) {
    endPhaseStatusOf(heroStatus, presetFactor * ngFactor, (dmg, statusId) => {
      p.hp -= dmg;
      log(`${STATUS_DEFS_OF[statusId].label}: você perde ${dmg} de HP.`);
      events.push({ type: "status.tick", data: { target: p.id, status: statusId, dmg } });
      return p.hp > 0;
    });
    if (p.hp <= 0) {
      p.hp = 0; s.phase = "lost";
      events.push({ type: "battle.lost" });
      s.turn++;
      return { ok: true, events };
    }
  }

  // ---- Transição do Forjador ----
  const main = s.foes[0];
  let transitioned = false;
  if (s.bossScript && s.bossPhase === 1 && main.hp > 0 &&
      main.hp <= (typeof s.bossThreshold === "number" ? s.bossThreshold : 68)) {
    transitioned = true;
    s.bossPhase = 2; s.bossStep = "erguer";
    const hadSummon = s.foes.some(f => f.summon && f.hp > 0);
    s.foes = s.foes.filter(f => !f.summon);
    log(hadSummon ? "A bigorna rachou. O Golem se desfez nas cinzas."
      : "A bigorna rachou. O Forjador ergue o martelo.");
    events.push({ type: "boss.phase", data: { target: main.id, phase: 2 } });
  }

  // ---- Turno inimigo na ordem de entrada ----
  const heroDef = () => Math.max(0, p.def + (p.stance || 0) -
    (hasStatusOf(heroStatus, "quebrar") ? 2 : 0));
  const dealToHero = (f, bruto, prefixo, chargeFactor, isHeavy) => {
    let raw = bruto * presetFactor * ngFactor *
      (hasStatusOf(f, "enfraquecer") ? 0.75 : 1) * (chargeFactor || 1);
    let d = damage(raw, heroDef());
    const wasDefending = s.defending;
    if (s.defending) { d = Math.max(1, Math.floor(d / 2)); s.defending = false; }
    p.hp -= d;
    if (d > 0 && hasStatusOf(heroStatus, "congelar_dormir")) {
      removeStatusEffectOf(heroStatus, "congelar_dormir");
      log("Você acordou com o impacto.");
    }
    log(`${prefixo}: você perde ${d} de HP.${wasDefending ? " (Defender: dano reduzido pela metade)" : ""}`);
    events.push({ type: "damage", actorId: f.id, data: { target: p.id, dmg: d } });
    if (wasDefending && isHeavy && p.hp > 0 && f.hp > 0) {
      const cd = damage(p.atk + rng.int("combat", 0, 3), f.def);
      f.hp = Math.max(0, f.hp - cd);
      log(`Contra-ataque da guarda: ${foeName(f)} perde ${cd} de HP.`);
      events.push({ type: "counter", actorId: p.id, data: { target: f.id, dmg: cd } });
      if (f.hp === 0) events.push({ type: "foe.defeated", data: { target: f.id } });
    }
    return d;
  };
  const foesTurn = transitioned ? [] : s.foes.filter(f => f.hp > 0);
  for (const f of foesTurn) {
    if (p.hp <= 0) break;
    if (!s.foes.includes(f)) continue;
    const it = f.intent || { type: "attack", bruto: f.atk + rng.int("combat", 0, 2) };
    if (it.type !== "carga" && controlledByStatusOf(f)) {
      log(`${foeName(f)}${hasStatusOf(f, "atordoamento")
        ? " está atordoado e perde a ação." : " está congelado/dormindo e perde a ação."}`);
    } else if (it.type === "avancar") {
      if (hasStatusOf(f, "lentidao")) log(`Lentidão impede o avanço de ${foeName(f)}.`);
      else {
        if (f.distance > 0) f.distance--;
        log(`${foeName(f)} avança para distância ${f.distance} (${["Engajado", "Alcance", "Longe"][f.distance]}).`);
        events.push({ type: "distance", data: { target: f.id, distance: f.distance } });
      }
    } else if (f.bossScript && it.type === "preparar") {
      log("O Forjador Cego revira as brasas e prepara um molde.");
      s.bossStep = "invocar";
    } else if (f.bossScript && it.type === "invocar") {
      const t = s.summonTemplate;
      if (t) {
        s.instanceSeq = (s.instanceSeq || 0) + 1;
        s.foes.push({ id: `${s.encounterId || "enc"}:summon:${s.instanceSeq}`,
          name: t.name, key: t.key, hp: t.hp, maxHp: t.hp, mp: 0, atk: t.atk,
          def: t.def, xp: 0, gold: 0, boss: false, elite: false, summon: true,
          distance: 2, behavior: t.behavior, counter: t.counter, basicOnly: true,
          efeitos: {}, efeitosOrdem: [], statusUsados: {}, chargeIdx: 0,
          patternStep: 0, guardTurns: 0, intent: null,
          enemy: { id: t.key, name: t.name, tier: 2, boss: false,
            archetype: t.archetype || null, status: t.status, counter: t.counter, def: t.def } });
        events.push({ type: "summon", data: { key: t.key } });
      }
      log("O molde se abre: um Golem de Cinza entra a distância 2 (Longe)!");
      s.bossStep = "atacar";
    } else if (f.bossScript && it.type === "sustentar") {
      const summonAlive = s.foes.some(x => x.summon && x.hp > 0);
      log(summonAlive ? "O Forjador Cego mantém o molde no fogo."
        : "O molde esfriou. O Forjador Cego revira as brasas de novo.");
      s.bossStep = summonAlive ? "sustentar" : "preparar";
    } else if (f.bossScript && it.type === "erguer") {
      log("O Forjador Cego ergue o martelo sobre a zona engajada.");
      s.bossStep = "martelo";
    } else if (f.bossScript && it.type === "martelo") {
      if (f.distance === 0) dealToHero(f, it.bruto, "O martelo em área acerta a zona engajada", null, true);
      else log(`O martelo em área cai na zona engajada vazia — você estava a distância ${f.distance}.`);
      s.bossStep = "erguer";
    } else if (it.type === "carga") {
      const carga = it.carga;
      if (!carga || carga.restante === 0) {
        log(`${carga ? carga.nomeAtaque : "O ataque grande"} de ${foeName(f)} foi cancelado: nenhum cadeado restou fechado.`);
      } else if (f.behavior === "corpo_a_corpo" && f.distance !== 0) {
        log(`${carga.nomeAtaque} de ${foeName(f)} cai fora de alcance — você recuou da zona engajada.`);
      } else {
        const defendia = s.defending;
        const dealt = dealToHero(f, it.bruto,
          `${foeName(f)} usa ${carga.nomeAtaque}${carga.restante < carga.total
            ? ` (enfraquecido: ${carga.restante}/${carga.total} cadeados)` : ""}`,
          chargeFactorOf(carga), true);
        if (dealt > 0 && p.hp > 0 && defendia &&
            (carga.ataque.statusOnHit === "atordoamento" ||
             carga.ataque.statusOnHit === "congelar_dormir"))
          log(`Postura firme: você defendeu e não foi ${STATUS_DEFS_OF[carga.ataque.statusOnHit].label.toLowerCase()}.`);
        else if (dealt > 0 && p.hp > 0 &&
            applyStatusEffectOf(heroStatus, carga.ataque.statusOnHit, { isHero: true }))
          log(`${STATUS_DEFS_OF[carga.ataque.statusOnHit].label} em você (${turnosTextOf(heroStatus.efeitos[carga.ataque.statusOnHit])}).`);
      }
    } else if (f.behavior === "corpo_a_corpo" && f.distance !== 0 && it.type !== "defend") {
      log(`Ataque de ${foeName(f)} fora de alcance.`);
      if (f.bossScript && s.bossPhase === 1 && it.type === "attack") s.bossStep = "sustentar";
    } else if (interrupted && it.type === "heavy" && heroAttackedFoe === f.id) {
      log(`Você interrompeu o golpe pesado de ${f.name} com o Corte Brutal! Ele perde o turno.`);
      interrupted = false;
    } else if (it.type === "defend") {
      f.guardTurns = 1;
      log(`${f.name} se defende (guarda por 1 turno).`);
      events.push({ type: "intent.defend", actorId: f.id });
      if (heroAttackedFoe === f.id && counterAttackAllowedOf({
          chapter: 2, heroHp: p.hp, foeHp: f.hp, foeDistance: f.distance,
          weaponType: p.weaponType }))
        dealToHero(f, it.bruto, `${foeName(f)} contra-ataca`);
      else {
        if (heroAttackedFoe === f.id)
          log(`O contra-ataque de ${f.name} não alcança você.`);
      }
    } else if (it.type === "status") {
      const defendia = s.defending;
      const dealt = dealToHero(f, it.bruto, `${foeName(f)} ataca`);
      if (dealt > 0 && p.hp > 0 && defendia &&
          (it.status === "atordoamento" || it.status === "congelar_dormir"))
        log(`Postura firme: você defendeu e não foi ${STATUS_DEFS_OF[it.status].label.toLowerCase()}.`);
      else if (dealt > 0 && p.hp > 0 &&
          applyStatusEffectOf(heroStatus, it.status, { isHero: true }))
        log(`${STATUS_DEFS_OF[it.status].label} em você (${turnosTextOf(heroStatus.efeitos[it.status])}).`);
    } else {
      dealToHero(f, it.bruto, `${foeName(f)} ataca`);
      if (f.bossScript && s.bossPhase === 1) s.bossStep = "sustentar";
    }
    if (f.recuou && f.distance === 1 && // r61: corpo a corpo também acompanha (kite)
        p.hp > 0 && f.hp > 0 && !interrupted &&
        !hasStatusOf(f, "lentidao") && !controlledByStatusOf(f)) {
      f.distance = 0;
      log(`${foeName(f)} acompanha seu recuo e volta a ficar engajado (distância 0).`);
    }
    f.recuou = false;
    f.patternStep = (f.patternStep || 0) + 1;
    if (f.hp > 0 && p.hp > 0) {
      endPhaseStatusOf(f, 1, (dmg, statusId) => {
        f.hp -= dmg;
        log(`${STATUS_DEFS_OF[statusId].label}: ${foeName(f)} perde ${dmg} de HP.`);
        events.push({ type: "status.tick", data: { target: f.id, status: statusId, dmg } });
        return f.hp > 0;
      });
      if (f.hp <= 0 && f !== s.foes[0]) {
        log(f.summon ? `${foeName(f)} se desfez nas cinzas.`
          : `${foeName(f)} caiu! Resta ${foeName(s.foes[0])}.`);
        if (!f.summon) (s.defeatedFoes || (s.defeatedFoes = [])).push(f);
        s.foes = s.foes.filter(x => x !== f);
      }
    }
  }
  if (p.hp > 0 && victoryReached()) return finishVictory();
  if (p.hp <= 0) {
    p.hp = 0; s.phase = "lost";
    events.push({ type: "battle.lost" });
  }
  s.turn++;
  return { ok: true, events };
}
