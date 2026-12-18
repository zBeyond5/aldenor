const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');

function gameVM(globals = {}) {
  const context = createContext(globals);
  // Mesma injeção do build: regras do Core a partir da fonte única.
  const rules = ['rules.js', 'loot.js', 'rewards.js', 'rng.js', 'ngplus.js', 'classes.js', 'elements.js', 'desafio.js', 'tier2.js', 'lua-sangrenta.js', 'vila-jornada.js', 'endgame.js', 'contracts.js', 'adapter.js', 'combat.js'].map((f) =>
    readFileSync(join(__dirname, '..', '..', 'core', f), 'utf8').replace(/^export /gm, '').replace(/^import .*$/gm, '')).join('\n');
  runInContext('var AldenorCore = (function () {\n' + rules +
    '\nreturn { damage: damage, rollRarity: rollRarity, xpForLevel: xpForLevel, rollLoot: rollLoot, computeRewards: computeRewards, applyXp: applyXp, GameRng: GameRng, applyBattleCommand: applyBattleCommand, decideBossIntent: decideBossIntent, ngPlusTierOf: ngPlusTierOf, ngPlusHpFactorOf: ngPlusHpFactorOf, ngPlusDmgFactorOf: ngPlusDmgFactorOf, ngPlusEligibilityOf: ngPlusEligibilityOf, buildNgPlusCandidateOf: buildNgPlusCandidateOf, LocalGameAdapter: LocalGameAdapter, validateCommand: validateCommand, derivedStatsOf: derivedStatsOf, rangeAllowsOf: rangeAllowsOf, basicAttackErrorOf: basicAttackErrorOf, recuarErrorOf: recuarErrorOf, swapErrorOf: swapErrorOf, counterAttackAllowedOf: counterAttackAllowedOf, skillAccessErrorOf: skillAccessErrorOf, elementFactorOf: elementFactorOf, applyStatusEffectOf: applyStatusEffectOf, endPhaseStatusOf: endPhaseStatusOf, desafioConfigOf: desafioConfigOf, openChargeLocksOf: openChargeLocksOf, chargeFactorOf: chargeFactorOf, apertoBonusOf: apertoBonusOf, decideTier2IntentOf: decideTier2IntentOf, decideScriptedBossIntentOf: decideScriptedBossIntentOf, nextBossStepOf: nextBossStepOf, bossTransitionOf: bossTransitionOf, rollTier2LootOf: rollTier2LootOf, grantDecisionOf: grantDecisionOf, claimDecisionOf: claimDecisionOf, tier2RewardsOf: tier2RewardsOf, COSTA_LOOT_OF: COSTA_LOOT_OF, MINAS_LOOT_OF: MINAS_LOOT_OF, luaStatusOf: luaStatusOf, luaAdvance: luaAdvance, luaSanitizeState: luaSanitizeState, luaIsRefuge: luaIsRefuge, mareBaixaOf: mareBaixaOf, festivalOf: festivalOf, jornadaDefaults: jornadaDefaults, jornadaSanitize: jornadaSanitize, CANCOES: CANCOES, cancaoPistaOf: cancaoPistaOf, VIZINHOS: VIZINHOS, prefixoSocialOf: prefixoSocialOf, juramentoOf: juramentoOf, marcosDiarioOf: marcosDiarioOf, historiaAteAquiOf: historiaAteAquiOf, CONQUISTAS_JORNADA: CONQUISTAS_JORNADA, conquistasRetroativasOf: conquistasRetroativasOf, REFUGIO_ITENS: REFUGIO_ITENS, refugioRevendaOf: refugioRevendaOf, criancaEstadoOf: criancaEstadoOf, NPC_ESTADOS: NPC_ESTADOS, gateMatrizNpcOf: gateMatrizNpcOf, mascararSegredoOf: mascararSegredoOf, endgameDefaults: endgameDefaults, endgameSanitize: endgameSanitize, ECOS: ECOS, ecosDisponiveisOf: ecosDisponiveisOf, MUTADORES_ARENA: MUTADORES_ARENA, mutadorArenaOf: mutadorArenaOf, aplicarMutadorArenaOf: aplicarMutadorArenaOf, arenaRecompensaOf: arenaRecompensaOf, registrarEcoOf: registrarEcoOf, memoriaBatalhaOf: memoriaBatalhaOf, MUTADORES_NG: MUTADORES_NG, validarMutadoresNgOf: validarMutadoresNgOf, eliteChanceOf: eliteChanceOf, RELIQUIAS_NOVAS: RELIQUIAS_NOVAS, combinacaoReliquiasOf: combinacaoReliquiasOf, ecoDuploOf: ecoDuploOf, armaEcoOf: armaEcoOf, bestiarioCompletoOf: bestiarioCompletoOf, cartaoJornadaOf: cartaoJornadaOf, acumularTempoOf: acumularTempoOf, tempoTextoOf: tempoTextoOf, creditosOf: creditosOf, epilogoOf: epilogoOf, classeAtivaOf: classeAtivaOf, importAvisoOf: importAvisoOf, itemUnicoAvisoOf: itemUnicoAvisoOf, parceiroEstadoOf: parceiroEstadoOf };\n})();', context);

  function load(file, from, until) {
    const filename = join(__dirname, '..', '..', 'src', file);
    const source = readFileSync(filename, 'utf8');
    const start = from ? source.indexOf(from) : 0;
    const end = until ? source.indexOf(until, start + 1) : source.length;
    assert.ok(start >= 0 && end > start, `Trecho de ${file} não encontrado: ${from} … ${until}`);
    // Mantém a numeração de linhas do fonte nas pilhas de erro.
    const lineOffset = source.slice(0, start).split('\n').length - 1;
    runInContext(source.slice(start, end), context, { filename, lineOffset, timeout: 1000 });
  }

  function evaluate(source) {
    return runInContext(source, context, { timeout: 1000 });
  }

  return { context, load, evaluate };
}

module.exports = { gameVM };
