// Expansão 17: equilíbrio das cinco classes solo e 15 duplas.
// Simulação com o resolvedor real (Core solo Tier 2 + coop), política
// determinística que gasta MP com critério, defende golpe anunciado e
// explora a 2ª/3ª ativa. Base = mesmas condições sem ramos/passivas.
// Uso: node tools/expansao/equilibrio.mjs [--json]
import { readFileSync } from "node:fs";
import { applyBattleCommand } from "../../src/shared/regras/combat.js";
import { createCoopBattle, chooseCoopAction, resolveCoopRound,
  validateCoopChoice, swapCoopWeapon } from "../../src/shared/regras/coop-combat.js";
import { GameRng } from "../../src/shared/regras/rng.js";
import { decideTier2IntentOf, decideScriptedBossIntentOf } from "../../src/shared/regras/tier2.js";
import { ARVORES_CLASSE, ATIVAS_CLASSE } from "../../src/shared/expansao/expansao-arvore.js";
import { derivedStatsOf } from "../../src/shared/regras/classes.js";
import { parseSoloData, setSoloData } from "../../src/coop/servidor/campaign.js";

const src = (f) => readFileSync(new URL("../../src/game/" + (JSON.parse(readFileSync(new URL("../../src/manifest.json",import.meta.url),"utf8")).game.find(e=>e.endsWith("/"+f))||f), import.meta.url), "utf8");
export const solo = setSoloData(parseSoloData({
  maps: src("00-mapas-e-sprites.js"), enemies: src("01-animacoes-e-icones.js"),
  missions: src("02-missoes-classes-e-combate.js"),
  ceremony: src("03-progressao-e-cerimonia.js"), costa: src("04-costa-e-minas.js"),
  dialog: src("05-grafo-e-dialogos.js"), state: src("06-estado-e-equipamentos.js"),
  costaDialog: src("16-dialogos-da-costa-e-de-eldrin.js"),
  shop: src("19-loja-objetivos-e-minimapa.js"), menu: src("21-menu.js"),
  actions: src("23-acoes-e-controles.js"),
}));

export const CLASSES = ["cavaleiro", "patrulheiro", "ladino", "mago", "clerigo"];
export const EQUIPAMENTOS = {
  comum: { atk: 3, def: 2, hp: 0, mp: 0, pecas: 2 },
  avancado: { atk: 7, def: 5, hp: 10, mp: 4, pecas: 6 },
};
export const CENARIOS = {
  comum: { foe: "harpia_da_costa", nivel: 6, distancia: 0 },
  chefe_mare: { foe: "harpia_rainha", nivel: 8, distancia: 1 },
  chefe_brasa: { foe: "forjador_cego", nivel: 8, distancia: 0 },
  lua: { foe: "golem_sangue", nivel: 8, distancia: 0 },
};
export const SEMENTES = Array.from({ length: 20 }, (_, i) => 1700 + i * 37);
const ARMA = { cavaleiro: "espada", patrulheiro: "arco", ladino: "adaga",
  mago: "cajado", clerigo: "maca" };
const SIG_CUSTO = { cavaleiro: 4, patrulheiro: 4, ladino: 4, mago: 4, clerigo: 5 };

function kit(classId, equip, novo) {
  const arv = ARVORES_CLASSE[classId];
  return {
    ramosClasse: novo ? arv.ramos.map(r => r.id) : [],
    passivasClasse: novo ? arv.ramos.map(r => r.passivas[0]) : [],
    equipmentStats: { atk: equip.atk, def: equip.def, hp: equip.hp, mp: equip.mp },
    equippedPieces: equip.pecas,
  };
}
function baseStats(nivel) {
  return { atk: 7 + (nivel - 1) * 2, def: 2 + (nivel - 1),
    maxHp: 32 + (nivel - 1) * 6, maxMp: 10 + (nivel - 1) * 3 };
}

/** Política: devolve {action, skill?, ally?} a partir da vista. */
export function politica(v) {
  const hpPct = v.hp / v.maxHp;
  const allyPct = v.allyHp != null ? v.allyHp / v.allyMaxHp : 1;
  const pode = (sk) => v.ramos.includes(sk) && !(v.recargas[sk] > 0) &&
    v.mp >= ATIVAS_CLASSE[sk].mp;
  if (v.incapacitado) return { action: "incapacitado" };
  if (v.classId === "patrulheiro" && v.weaponType) {
    if (v.dist === 0 && v.weaponType === "arco" && !v.ramos.includes("passo_recuado"))
      return { action: "swap-weapon" };
    if (v.dist >= 1 && v.weaponType === "adaga") return { action: "swap-weapon" };
  }
  if (hpPct <= 0.3 && v.potions > 0) return { action: "potion" };
  if (v.classId === "clerigo" && v.mp >= 5 && (hpPct <= 0.55 || allyPct <= 0.45))
    return { action: "sig", ally: allyPct < hpPct };
  const anunciado = ["heavy", "carga", "martelo"].includes(v.intentType);
  if (anunciado && (hpPct <= 0.85 || allyPct <= 0.85)) {
    if (pode("muralha")) return { action: "skill", skill: "muralha" };
    if (pode("elo_luz")) return { action: "skill", skill: "elo_luz" };
    if (pode("cortina_fumaca")) return { action: "skill", skill: "cortina_fumaca" };
    return { action: "defend" };
  }
  // Explora 2ª/3ª ativa com critério de MP (reserva p/ assinatura).
  const reserva = v.mp >= 6;
  if (reserva || v.foeHpPct <= 0.35) {
    switch (v.classId) {
      case "cavaleiro":
        if (pode("quebra_guarda") && v.dist === 0 && !v.foeVulneravel)
          return { action: "skill", skill: "quebra_guarda" };
        if (pode("muralha") && v.intentType === "attack" && (hpPct <= 0.75 || allyPct <= 0.6))
          return { action: "skill", skill: "muralha" };
        break;
      case "patrulheiro":
        if (pode("marca_caca") && !v.foeMarca)
          return { action: "skill", skill: "marca_caca" };
        if (pode("passo_recuado") && v.dist === 0)
          return { action: "skill", skill: "passo_recuado" };
        break;
      case "ladino":
        if (pode("cortina_fumaca") && !v.abordagem && v.turn % 3 === 1)
          return { action: "skill", skill: "cortina_fumaca" };
        if (pode("lamina_retorno") && v.dist <= 1 &&
            (v.foeVeneno || v.turn % 2 === 0))
          return { action: "skill", skill: "lamina_retorno" };
        break;
      case "mago":
        if (pode("descarga_arcana") && v.foeQueimaduraAutor === v.id)
          return { action: "skill", skill: "descarga_arcana" };
        if (pode("laco_gelo") && v.turn % 3 === 1)
          return { action: "skill", skill: "laco_gelo" };
        break;
      case "clerigo":
        if (pode("selo_aurora") && !v.foeSelo)
          return { action: "skill", skill: "selo_aurora" };
        if (pode("elo_luz") && (v.temStatus || allyPct <= 0.6))
          return { action: "skill", skill: "elo_luz", ally: allyPct < hpPct };
        break;
    }
  }
  // Assinatura com critério.
  if (v.mp >= SIG_CUSTO[v.classId] && v.foeHpPct > 0.15) {
    if (v.classId === "mago") return { action: "skill", skill: "mag" };
    if (v.classId === "clerigo") { /* cura já tratada acima */ }
    else if (v.classId === "cavaleiro" && v.dist === 0) return { action: "sig" };
    else if (v.classId === "patrulheiro" && v.dist >= 1) return { action: "sig" };
    else if (v.classId === "ladino" && v.dist === 0 && !v.foeVeneno)
      return { action: "sig" };
  }
  // Básico / reposição / espera sem MP.
  if (v.classId === "patrulheiro" && v.dist === 0 && v.weaponType === "arco")
    return { action: "swap-weapon" };
  const alcance = { espada: [0, 0], adaga: [0, 0], maca: [0, 0],
    arco: [1, 2], cajado: [0, 2] }[v.weaponType || ARMA[v.classId]];
  if (v.dist >= alcance[0] && v.dist <= alcance[1] &&
      !(v.classId === "mago" && v.mp < 2))
    return { action: "attack" };
  return { action: "defend" };
}

function foeSolo(cenario) {
  const f = solo.enemies[cenario.foe];
  return { id: "f1", key: cenario.foe, name: f.name, hp: f.hp, maxHp: f.hp,
    atk: f.atk, def: f.def, xp: f.xp, gold: f.gold, boss: !!f.boss,
    elite: false, distance: cenario.distancia,
    behavior: f.behavior || "corpo_a_corpo", counter: f.counter || null,
    archetype: f.archetype || null, bossScript: cenario.foe === "forjador_cego",
    efeitos: {}, efeitosOrdem: [], statusUsados: {}, patternStep: 0,
    chargeIdx: 0, guardTurns: 0,
    enemy: { id: cenario.foe, name: f.name, tier: 2, boss: !!f.boss,
      archetype: f.archetype || null, status: f.status || null,
      counter: f.counter || null, def: f.def },
    intent: null };
}

export function simSolo(classId, equipNome, cenarioNome, seed, novo = true,
    mpInicial = null) {
  const equip = EQUIPAMENTOS[equipNome], cenario = CENARIOS[cenarioNome];
  const base = baseStats(cenario.nivel);
  const st = derivedStatsOf(classId, base,
    { atk: equip.atk, def: equip.def, hp: equip.hp, mp: equip.mp }, false);
  const k = kit(classId, equip, novo);
  const foe = foeSolo(cenario);
  const s = { turn: 1, phase: "player", defending: false, chapter: 2,
    tier2Turn: true, bossScript: foe.bossScript, bossPhase: 1,
    bossStep: "preparar", bossThreshold: 68, instanceSeq: 0,
    encounterId: "sim17",
    player: { id: "kael", hp: Math.round(st.maxHp), maxHp: Math.round(st.maxHp),
      mp: mpInicial ?? Math.round(st.maxMp), maxMp: Math.round(st.maxMp),
      atk: st.atk, def: st.def, magicAtk: st.magic ?? st.atk,
      potions: 2, essences: 1, level: cenario.nivel, xp: 0, gold: 0,
      classId, ceremony: true, weaponType: ARMA[classId],
      weaponName: ARMA[classId], allowedWeapons: [ARMA[classId], "adaga"],
      equippedPieces: equip.pecas, ramosClasse: k.ramosClasse,
      weaponId: "arma1",
      swapCandidate: classId === "patrulheiro"
        ? { id: "arma2", type: "adaga", name: "Adaga de Caçador" } : null,
      passivasClasse: k.passivasClasse, recargas: {}, arvoreUso: {},
      heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} } },
    foes: [foe] };
  const rng = new GameRng(seed);
  const uso = {}, acoes = [];
  let invalidas = 0, cura = 0;
  for (let t = 0; t < 80 && s.phase === "player"; t++) {
    const f = s.foes.find(x => x.hp > 0) || s.foes[0];
    if (f.bossScript) {
      f.intent = decideScriptedBossIntentOf(
        { atk: f.atk, distance: f.distance, bossPhase: s.bossPhase,
          bossStep: s.bossStep }, rng);
      if (f.intent.type === "avancar") { /* distância publicada */ }
    } else {
      const d = decideTier2IntentOf({ atk: f.atk, behavior: f.behavior,
        distance: f.distance, basicOnly: !!f.summon,
        patternStep: f.patternStep || 0, chargeIdx: f.chargeIdx || 0,
        enemy: f.enemy }, s.turn, rng);
      f.chargeIdx = d.chargeIdx;
      f.intent = { type: d.type, bruto: d.bruto, status: d.status || null,
        carga: d.charge ? { nomeAtaque: d.charge.name, ataque: d.charge,
          total: d.charge.locks.length, restante: d.charge.locks.length,
          abertos: {} } : null };
    }
    const p = s.player;
    const escolha = politica({ id: p.id, classId, weaponType: p.weaponType,
      hp: p.hp, maxHp: p.maxHp,
      mp: p.mp, potions: p.potions, turn: s.turn, dist: f.distance || 0,
      intentType: f.intent.type, ramos: p.ramosClasse,
      recargas: p.recargas || {}, foeHpPct: f.hp / f.maxHp,
      foeMarca: !!f.marca, foeSelo: !!f.selo, foeVulneravel: !!f.vulneravel,
      foeVeneno: (f.efeitos?.veneno || 0) > 0,
      foeQueimaduraAutor: f.queimaduraAutor || null,
      abordagem: !!p.abordagem,
      temStatus: Object.keys(p.heroStatus.efeitos).length > 0,
      incapacitado: !!(p.heroStatus.efeitos.atordoamento ||
        p.heroStatus.efeitos.congelar_dormir) });
    const cmd = { actorId: "kael", payload: {
      action: escolha.action, target: s.foes.indexOf(f), skill: escolha.skill } };
    let r = applyBattleCommand(s, cmd, rng);
    if (r.ok && r.freeTurn) {
      uso["swap-weapon"] = (uso["swap-weapon"] || 0) + 1;
      p.swapCandidate = { id: p.weaponId === "arma1" ? "arma2" : "arma1",
        type: p.weaponType === "arco" ? "adaga" : "arco",
        name: p.weaponType === "arco" ? "Adaga de Caçador" : "Arco Curto" };
      p.swapped = false;
      t--; continue;
    }
    if (!r.ok) {
      invalidas++;
      (uso.__erros = uso.__erros || []).push(escolha.action + "/" +
        (escolha.skill || "") + ": " + r.error);
      r = applyBattleCommand(s, { actorId: "kael", payload: {
        action: escolha.action === "defend" ? "attack" : "defend",
        target: s.foes.indexOf(f) } }, rng);
      if (!r.ok) break;
    } else {
      const chave = escolha.skill || escolha.action;
      uso[chave] = (uso[chave] || 0) + 1;
      acoes.push(chave);
    }
    for (const e of r.events || [])
      if (e.type === "heal") cura += e.data.healed || 0;
  }
  return { vitoria: s.phase === "won", fase: s.phase, turnos: s.turn,
    hpFinal: Math.max(0, s.player.hp), mpFinal: s.player.mp,
    dano: foe.maxHp - Math.max(0, (s.foes[0] || foe).hp) +
      (s.defeatedFoes || []).reduce((a, f) => a + f.maxHp, 0),
    invalidas, cura, uso, acoes, seed };
}

export function simCoop(classes, equipNome, cenarioNome, seed, novo = true,
    invertida = false) {
  const equip = EQUIPAMENTOS[equipNome], cenario = CENARIOS[cenarioNome];
  const base = baseStats(cenario.nivel);
  const ordem = invertida ? [...classes].reverse() : classes;
  const players = ordem.map((classId, i) => {
    const k = kit(classId, equip, novo);
    return { id: "p" + i, slot: i, name: classId + i, classId,
      classChosen: true, level: cenario.nivel, hp: 999, mp: 999,
      atk: base.atk, def: base.def, baseMaxHp: base.maxHp,
      baseMaxMp: base.maxMp, weaponType: ARMA[classId],
      equipmentStats: k.equipmentStats, equippedPieces: equip.pecas,
      ramosClasse: k.ramosClasse, passivasClasse: k.passivasClasse,
      potions: 2, essences: 1,
      weapons: classId === "patrulheiro" ? [
        { id: "arco1", weaponType: "arco" }, { id: "adaga1", weaponType: "adaga" }] : [],
      activeWeaponId: classId === "patrulheiro" ? "arco1" : null,
      talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 } };
  });
  const b = createCoopBattle({ id: "sim17", chapter: 2, players,
    foes: [{ key: cenario.foe, distance: cenario.distancia }],
    rng: new GameRng(seed) });
  const foeMax = b.foes[0].maxHp;
  const uso = {}, acoes = [];
  let invalidas = 0, cura = 0;
  for (let t = 0; t < 80 && b.phase === "PLAN"; t++) {
    const foe = b.foes.find(f => f.hp > 0) || b.foes[0];
    for (const p of Object.values(b.players)) {
      const ally = Object.values(b.players).find(x => x.id !== p.id);
      let escolha;
      if (p.hp <= 0) escolha = { action: "wait" };
      else escolha = politica({ id: p.id, classId: p.classId,
        weaponType: p.weaponType, hp: p.hp,
        maxHp: p.maxHp, mp: p.mp, potions: p.potions, turn: b.round,
        dist: p.distances[foe.id] ?? 0, intentType: foe.intent?.type,
        ramos: p.ramosClasse || [], recargas: p.recargas || {},
        foeHpPct: foe.hp / foe.maxHp, foeMarca: !!foe.marca,
        foeSelo: !!foe.selo, foeVulneravel: !!foe.vulneravel,
        foeVeneno: (foe.efeitos?.veneno || 0) > 0,
        foeQueimaduraAutor: foe.queimaduraAutor || null,
        abordagem: !!p.abordagem, allyHp: ally.hp, allyMaxHp: ally.maxHp,
        temStatus: Object.keys(p.heroStatus.efeitos).length > 0,
        incapacitado: !!(p.heroStatus.efeitos.atordoamento ||
          p.heroStatus.efeitos.congelar_dormir) });
      if (escolha.action === "swap-weapon") {
        const sw = swapCoopWeapon(b, p.id);
        if (sw.ok) uso["swap-weapon"] = (uso["swap-weapon"] || 0) + 1;
        else invalidas++;
        escolha = politica({ id: p.id, classId: p.classId,
          weaponType: p.weaponType, hp: p.hp, maxHp: p.maxHp, mp: p.mp,
          potions: p.potions, turn: b.round, dist: p.distances[foe.id] ?? 0,
          intentType: foe.intent?.type, ramos: p.ramosClasse || [],
          recargas: p.recargas || {}, foeHpPct: foe.hp / foe.maxHp,
          foeMarca: !!foe.marca, foeSelo: !!foe.selo,
          foeVulneravel: !!foe.vulneravel,
          foeVeneno: (foe.efeitos?.veneno || 0) > 0,
          foeQueimaduraAutor: foe.queimaduraAutor || null,
          abordagem: !!p.abordagem, allyHp: ally.hp, allyMaxHp: ally.maxHp,
          temStatus: false, incapacitado: false });
        if (escolha.action === "swap-weapon") escolha = { action: "attack" };
      }
      const payload = { action: escolha.action, confirm: true };
      if (escolha.skill) payload.skill = escolha.skill;
      if (["attack", "recuar", "sig"].includes(escolha.action) ||
          (escolha.action === "skill" &&
           !["muralha", "elo_luz", "cortina_fumaca"].includes(escolha.skill)))
        payload.targetId = foe.id;
      if (escolha.action === "sig" && p.classId === "clerigo")
        payload.allyId = escolha.ally ? ally.id : p.id;
      if (["muralha", "elo_luz"].includes(escolha.skill))
        payload.allyId = escolha.ally || ally.hp < p.hp ? ally.id : p.id;
      let erro = validateCoopChoice(b, p.id, payload);
      if (erro) {
        invalidas++;
        const fb = validateCoopChoice(b, p.id,
          { action: "defend", confirm: true }) ? { action: "wait", confirm: true }
          : { action: "defend", confirm: true };
        chooseCoopAction(b, p.id, fb);
      } else {
        chooseCoopAction(b, p.id, payload);
        const chave = escolha.skill || escolha.action;
        uso[chave] = (uso[chave] || 0) + 1;
        acoes.push(p.id + ":" + chave);
      }
    }
    const r = resolveCoopRound(b, new GameRng(seed + t * 131));
    if (!r.ok) { invalidas++; break; }
    for (const e of r.events || [])
      if (e.type === "heal") cura += e.data.healed || 0;
  }
  const ps = Object.values(b.players);
  return { vitoria: b.phase === "won", fase: b.phase, turnos: b.round,
    hpFinal: ps.reduce((a, p) => a + Math.max(0, p.hp), 0),
    mpFinal: ps.reduce((a, p) => a + p.mp, 0),
    dano: foeMax - Math.max(0, b.foes[0].hp), invalidas, cura, uso, acoes, seed };
}

function agregar(resultados) {
  const n = resultados.length;
  const uso = {};
  for (const r of resultados)
    for (const [k, v] of Object.entries(r.uso)) uso[k] = (uso[k] || 0) + v;
  const falhas = resultados.filter(r => !r.vitoria)
    .map(r => ({ seed: r.seed, fase: r.fase, acoes: r.acoes.slice(0, 40) }));
  return { n, vitorias: resultados.filter(r => r.vitoria).length,
    taxa: +(resultados.filter(r => r.vitoria).length / n).toFixed(3),
    turnosMedios: +(resultados.reduce((a, r) => a + r.turnos, 0) / n).toFixed(1),
    mpFinalMedio: +(resultados.reduce((a, r) => a + r.mpFinal, 0) / n).toFixed(1),
    hpFinalMedio: +(resultados.reduce((a, r) => a + r.hpFinal, 0) / n).toFixed(1),
    invalidas: resultados.reduce((a, r) => a + r.invalidas, 0),
    curaMedia: +(resultados.reduce((a, r) => a + r.cura, 0) / n).toFixed(1),
    danoMedio: Math.round(resultados.reduce((a, r) => a + r.dano, 0) / n),
    travadas: resultados.filter(r => r.fase === "player" || r.fase === "PLAN").length,
    uso, falhas: falhas.slice(0, 3) };
}

export function rodarMatriz() {
  const rel = { solo: {}, coop: {}, invertida: {} };
  for (const classId of CLASSES) for (const equip of Object.keys(EQUIPAMENTOS))
    for (const cenario of Object.keys(CENARIOS)) {
      const chave = [classId, equip, cenario].join("/");
      rel.solo[chave] = {
        novo: agregar(SEMENTES.map(sd => simSolo(classId, equip, cenario, sd, true))),
        base: agregar(SEMENTES.map(sd => simSolo(classId, equip, cenario, sd, false))),
      };
    }
  const duplas = [];
  for (let i = 0; i < CLASSES.length; i++)
    for (let j = i; j < CLASSES.length; j++) duplas.push([CLASSES[i], CLASSES[j]]);
  for (const dupla of duplas) for (const equip of Object.keys(EQUIPAMENTOS))
    for (const cenario of Object.keys(CENARIOS)) {
      const chave = [dupla.join("+"), equip, cenario].join("/");
      rel.coop[chave] = {
        novo: agregar(SEMENTES.map(sd => simCoop(dupla, equip, cenario, sd, true))),
        base: agregar(SEMENTES.map(sd => simCoop(dupla, equip, cenario, sd, false))),
      };
    }
  // Amostra com ordem dos jogadores invertida (equip comum, chefe da Maré).
  for (const dupla of duplas) {
    const chave = dupla.join("+");
    rel.invertida[chave] = agregar(SEMENTES.slice(0, 5)
      .map(sd => simCoop(dupla, "comum", "chefe_mare", sd, true, true)));
  }
  return rel;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rel = rodarMatriz();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(rel, null, 1));
  } else {
    for (const [grupo, dados] of Object.entries(rel))
      for (const [chave, v] of Object.entries(dados)) {
        if (grupo === "invertida") {
          console.log(grupo, chave, "taxa", v.taxa, "turnos", v.turnosMedios);
        } else {
          console.log(grupo, chave, "novo", v.novo.taxa, "base", v.base.taxa,
            "turnos", v.novo.turnosMedios, "mp", v.novo.mpFinalMedio,
            "inv", v.novo.invalidas, "uso", JSON.stringify(v.novo.uso));
        }
      }
  }
}
