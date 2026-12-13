// @ts-check
import { damage } from "./rules.js";
import { computeRewards, applyXp } from "./rewards.js";
import { rollLoot, SLOT_DEFS } from "./loot.js";
import { tier2RewardsOf, rollTier2LootOf, grantTier2LootOf, scriptedVictoryOf } from "./tier2.js";
import { apertoBonusOf } from "./desafio.js";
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
 * @typedef {{ player:Combatant & {potions:number, essences?:number, elixirs?:number, maxMp:number,
 *   level?:number, xp?:number, gold?:number, equippedPieces?:number,
 *   poison?:{turns:number,dmg:number,fresh:boolean}|null, magicAtk?:number,
 *   arcano?:number, stance?:number}, foes:Combatant[],
 *   turn:number, phase:"player"|"won"|"lost"|"fled", defending:boolean,
 *   defeatedFoes?:Combatant[], ngDmgFactor?:number, chapter?:number,
 *   lootPools?:any, aperto?:any, scriptedBoss?:boolean,
 *   dropsDisabled?:boolean, settled?:boolean }} BattleState
 * Pity tem fonte única: player.pity (formato histórico do save v4).
 */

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
  return { type: "attack", bruto: f.atk + roll(), phase: 1 };
}

/** @param {BattleState} s @param {any} cmd @param {any} rng */
export function applyBattleCommand(s, cmd, rng) {
  const events = [];
  if (s.phase !== "player") return { ok: false, error: "batalha encerrada", events };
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
  if (action === "potion" && (s.player.potions <= 0 || s.player.hp >= s.player.maxHp)) {
    return { ok: false, error: s.player.potions <= 0 ? "sem poções" : "HP já está cheio", events };
  }
  if (action === "essence" && ((s.player.essences || 0) <= 0 || s.player.mp >= s.player.maxMp)) {
    return { ok: false, error: (s.player.essences || 0) <= 0 ? "sem essências" : "MP já está cheio", events };
  }
  if (action === "elixir" && (s.player.elixirs || 0) <= 0) {
    return { ok: false, error: "sem elixires", events };
  }
  if (action === "flee" && s.foes.some(f => f.boss)) {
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
    s.player.potions--;
    const healed = Math.min(16, s.player.maxHp - s.player.hp); 
    s.player.hp += healed;
    events.push({ type: "heal", actorId: cmd.actorId, data: { healed } });
  } else if (action === "essence") {
    s.player.essences--;
    const restored = s.player.maxMp - s.player.mp;
    s.player.mp = s.player.maxMp;
    events.push({ type: "consumable", data: { item: "essence", mpRestored: restored } });
  } else if (action === "elixir") {
    s.player.elixirs--;
    const hpRestored = s.player.maxHp - s.player.hp;
    const mpRestored = s.player.maxMp - s.player.mp;
    s.player.hp = s.player.maxHp; s.player.mp = s.player.maxMp;
    events.push({ type: "consumable", data: { item: "elixir", hpRestored, mpRestored } });
  } else if (action === "flee") {
    if (s.foes.some(f => f.boss)) return { ok: false, error: "não se foge de chefe", events };
    if (rng.chance("combat", 0.6)) {
      s.phase = "fled";
      events.push({ type: "battle.fled" });
      return { ok: true, events };
    }
    events.push({ type: "flee.failed" });
  } else {
    return { ok: false, error: `ação desconhecida: ${action}`, events };
  }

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
        apertoBonusOf(s.aperto), s.player.equippedPieces || 0);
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
      loot = paid.map(f => rollLoot(s.player, !!f.boss, rng)).filter(Boolean);
      rewards = computeRewards(
        paid.map(f => ({ xp: f.xp || 0, gold: f.gold || 0, isBoss: !!f.boss, summon: !!f.summon })),
        { level: s.player.level || 1, equippedPieces: s.player.equippedPieces || 0 });
    }
    s.player.gold = (s.player.gold || 0) + rewards.gold;
    events.push({ type: "rewards", data: { xp: rewards.xp, gold: rewards.gold, paidCount: paid.length } });
    for (const l of loot) events.push({ type: "loot", data: l });
    events.push(...applyXp(s.player, rewards.xp));
    events.push({ type: "battle.won" });
    return { ok: true, events };
  };
  if (victoryReached()) return finishVictory();
  for (const f of s.foes) {
    if (f.boss && f.hp > 0 && f.hp <= f.maxHp / 2 && f.phase !== 2) {
      f.phase = 2;
      events.push({ type: "boss.phase", data: { target: f.id, phase: 2 } });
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
      if (s.defending) { dmg = Math.max(1, Math.floor(dmg / 2)); s.defending = false; }
      s.player.hp = Math.max(0, s.player.hp - dmg);
      events.push({ type: "damage", actorId: f.id, data: { target: s.player.id, dmg, kind } });
    };
    const bruto = intent.bruto ?? (f.atk + rng.int("combat", 0, 2));
    if (intent.type === "prepare") {
      s.defending = false;
      events.push({ type: "intent.prepare", actorId: f.id });
    } else if (intent.type === "interrupted") {
      events.push({ type: "intent.cancelled", actorId: f.id });
    } else if (intent.type === "defend") {
      f.guardTurns = 1;
      events.push({ type: "intent.defend", actorId: f.id });
      if (heroAttackedFoe === f.id) hitHero(bruto, "counter");
      else s.defending = false;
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
