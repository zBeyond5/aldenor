const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const src = join(__dirname, 'src');
const game = join(src, 'game');
const dist = join(__dirname, 'dist');
const template = readFileSync(join(src, 'index.template.html'), 'utf8');

/* Manifesto explícito (CORE Fase 2): ordem de carregamento é
   declarada, não alfabética implícita. Arquivo fora do manifesto
   ou manifesto apontando para arquivo ausente quebra o build. */
const manifest = JSON.parse(readFileSync(join(src, 'manifest.json'), 'utf8'));
const onDisk = readdirSync(game).filter((f) => f.endsWith('.js')).sort();
const listed = [...manifest.game].sort();
if (JSON.stringify(onDisk) !== JSON.stringify(listed)) {
  const missing = onDisk.filter((f) => !manifest.game.includes(f));
  const ghost = manifest.game.filter((f) => !onDisk.includes(f));
  throw new Error(`Manifesto divergente. Fora do manifesto: ${missing.join(', ') || '-'}; inexistentes: ${ghost.join(', ') || '-'}`);
}
if (new Set(manifest.game).size !== manifest.game.length) {
  throw new Error('Manifesto com módulo duplicado');
}

/* Checkpoint C: regras puras do Core entram no bundle a partir da
   fonte única core/rules.js (export removido), sem duplicar fórmula. */
function coreBundle() {
  const rules = ['rules.js', 'loot.js', 'rewards.js', 'rng.js', 'ngplus.js', 'classes.js', 'elements.js', 'desafio.js', 'tier2.js', 'lua-sangrenta.js', 'contracts.js', 'adapter.js', 'combat.js'].map((f) =>
    readFileSync(join(__dirname, 'core', f), 'utf8').replace(/^export /gm, '').replace(/^import .*$/gm, '')).join('\n');
  return 'var AldenorCore = (function () {\n' + rules +
    '\nreturn { damage: damage, rollRarity: rollRarity, xpForLevel: xpForLevel, rollLoot: rollLoot, computeRewards: computeRewards, applyXp: applyXp, GameRng: GameRng, applyBattleCommand: applyBattleCommand, decideBossIntent: decideBossIntent, ngPlusTierOf: ngPlusTierOf, ngPlusHpFactorOf: ngPlusHpFactorOf, ngPlusDmgFactorOf: ngPlusDmgFactorOf, ngPlusEligibilityOf: ngPlusEligibilityOf, buildNgPlusCandidateOf: buildNgPlusCandidateOf, LocalGameAdapter: LocalGameAdapter, validateCommand: validateCommand, derivedStatsOf: derivedStatsOf, rangeAllowsOf: rangeAllowsOf, basicAttackErrorOf: basicAttackErrorOf, recuarErrorOf: recuarErrorOf, swapErrorOf: swapErrorOf, counterAttackAllowedOf: counterAttackAllowedOf, skillAccessErrorOf: skillAccessErrorOf, elementFactorOf: elementFactorOf, applyStatusEffectOf: applyStatusEffectOf, endPhaseStatusOf: endPhaseStatusOf, desafioConfigOf: desafioConfigOf, openChargeLocksOf: openChargeLocksOf, chargeFactorOf: chargeFactorOf, apertoBonusOf: apertoBonusOf, decideTier2IntentOf: decideTier2IntentOf, decideScriptedBossIntentOf: decideScriptedBossIntentOf, nextBossStepOf: nextBossStepOf, bossTransitionOf: bossTransitionOf, rollTier2LootOf: rollTier2LootOf, grantDecisionOf: grantDecisionOf, claimDecisionOf: claimDecisionOf, tier2RewardsOf: tier2RewardsOf, COSTA_LOOT_OF: COSTA_LOOT_OF, MINAS_LOOT_OF: MINAS_LOOT_OF, luaStatusOf: luaStatusOf, luaAdvance: luaAdvance, luaSanitizeState: luaSanitizeState, luaIsRefuge: luaIsRefuge };\n})();\n';
}

/* Missão 06: configuração pública por ambiente embutida na build.
   local (padrão, dev) | staging | production. Build pública nunca
   cai em localhost silencioso: staging/produção exigem endpoint
   HTTPS explícito via ALDENOR_COOP_ENDPOINT. */
const coopEnv = process.env.ALDENOR_ENV || 'local';
if (!['local','staging','production'].includes(coopEnv)) throw new Error('ALDENOR_ENV inválido: '+coopEnv);
const coopEndpoint = (process.env.ALDENOR_COOP_ENDPOINT || '').replace(/\/$/,'');
if (coopEnv !== 'local') {
  if (!/^https:\/\//.test(coopEndpoint) || /localhost|127\.0\.0\.1/.test(coopEndpoint))
    throw new Error('Build '+coopEnv+' exige ALDENOR_COOP_ENDPOINT HTTPS público (sem localhost).');
}
let coopDigest = '';
try { coopDigest = (readFileSync(join(__dirname,'server','data','world-data.js'),'utf8')
  .match(/WORLD_DATA_DIGEST = "([a-f0-9]{64})"/)||[])[1] || ''; } catch {}
const coopConfig = { environment: coopEnv, endpoint: coopEndpoint,
  protocolVersion: 2, worldDataDigest: coopDigest,
  transport: coopEnv === 'local' ? 'sse' : 'websocket' };

const parts = {
  CONFIG_JS: 'window.__ALDENOR_BUILD__ = ' + JSON.stringify(coopConfig) + ';',
  CSS: readFileSync(join(src, 'styles.css'), 'utf8'),
  APPEARANCE_JS: readFileSync(join(src, 'appearance.js'), 'utf8'),
  TITLE_JS: readFileSync(join(src, 'title.js'), 'utf8'),
  GAME_JS: coreBundle() + manifest.game.map((file) => readFileSync(join(game, file), 'utf8')).join(''),
};

const html = template.replace(/\{\{(CSS|CONFIG_JS|APPEARANCE_JS|TITLE_JS|GAME_JS)\}\}/g, (_, name) => parts[name]);
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html, 'utf8');
