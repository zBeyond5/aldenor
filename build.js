const { mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, rmSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');

/* Checkout sem os PNGs (snapshot GitHub só sobe UTF-8): materializa
   atlas/ícones do arquivo de texto antes de qualquer leitura. */
execFileSync(process.execPath, [join(__dirname, 'tools/binarios/materialize-binaries.mjs')], { stdio: 'inherit' });

const src = join(__dirname, 'src');
const game = join(src, 'game');
const dist = join(__dirname, 'dist');
const template = readFileSync(join(src, 'index.template.html'), 'utf8');

/* Manifesto explícito (CORE Fase 2): ordem de carregamento é
   declarada, não alfabética implícita. Arquivo fora do manifesto
   ou manifesto apontando para arquivo ausente quebra o build. */
const manifest = JSON.parse(readFileSync(join(src, 'manifest.json'), 'utf8'));
/* CSS modular: src/styles/ + src/title/, ordem declarada no manifesto;
   concatenação exata preserva a cascata histórica. */
const cssBundle = () => manifest.css.map((f) => readFileSync(join(src, f), 'utf8')).join('');
const titleBundle = () => manifest.title.map((f) => readFileSync(join(src, f), 'utf8')).join('');
const onDisk = readdirSync(game, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.split('\\').join('/')).filter((f) => f !== 'arte/appearance.js').sort(); // appearance entra separado (APPEARANCE_JS)
const listed = [...manifest.game].sort();
if (JSON.stringify(onDisk) !== JSON.stringify(listed)) {
  const missing = onDisk.filter((f) => !manifest.game.includes(f));
  const ghost = manifest.game.filter((f) => !onDisk.includes(f));
  throw new Error(`Manifesto divergente. Fora do manifesto: ${missing.join(', ') || '-'}; inexistentes: ${ghost.join(', ') || '-'}`);
}
if (new Set(manifest.game).size !== manifest.game.length) {
  throw new Error('Manifesto com módulo duplicado');
}

/* Expansão prompt 03: contratos de conteúdo validados no build
   (catálogo antigo adaptado + piloto isolado fora do jogo).
   Conteúdo inválido quebra o build apontando ID e campo. */
execFileSync(process.execPath, [join(__dirname, 'tools', 'expansao', 'validar-conteudo.mjs')],
  { stdio: 'inherit' });

/* Checkpoint C: regras puras do Core entram no bundle a partir da
   fonte única core/rules.js (export removido), sem duplicar fórmula. */
function coreBundle() {
  const rules = ['regras/rules.js', 'regras/loot.js', 'regras/rewards.js', 'regras/rng.js', 'expansao/expansao-save.js', 'expansao/expansao-guia.js', 'expansao/expansao-clima.js', 'expansao/expansao-caramujo.js', 'expansao/expansao-especies.js', 'expansao/expansao-arvore.js', 'regras/ngplus.js', 'regras/classes.js', 'regras/elements.js', 'regras/desafio.js', 'regras/tier2.js', 'expansao/lua-sangrenta.js', 'regras/vila-jornada.js', 'regras/endgame.js', 'contratos/contracts.js', 'contratos/adapter.js', 'regras/combat.js'].map((f) =>
    readFileSync(join(__dirname, 'src', 'shared', f), 'utf8').replace(/^export /gm, '').replace(/^import .*$/gm, '')).join('\n');
  return 'var AldenorCore = (function () {\n' + rules +
    '\nreturn { damage: damage, rollRarity: rollRarity, xpForLevel: xpForLevel, rollLoot: rollLoot, reforgeLevelCostOf: reforgeLevelCostOf, consumableEffectOf: consumableEffectOf, turnosTextOf: turnosTextOf, itemStatsAtLevel: itemStatsAtLevel, computeRewards: computeRewards, applyXp: applyXp, GameRng: GameRng, applyBattleCommand: applyBattleCommand, decideBossIntent: decideBossIntent, ngPlusTierOf: ngPlusTierOf, ngPlusHpFactorOf: ngPlusHpFactorOf, ngPlusDmgFactorOf: ngPlusDmgFactorOf, ngPlusEligibilityOf: ngPlusEligibilityOf, buildNgPlusCandidateOf: buildNgPlusCandidateOf, LocalGameAdapter: LocalGameAdapter, validateCommand: validateCommand, derivedStatsOf: derivedStatsOf, rangeAllowsOf: rangeAllowsOf, basicAttackErrorOf: basicAttackErrorOf, recuarErrorOf: recuarErrorOf, swapErrorOf: swapErrorOf, counterAttackAllowedOf: counterAttackAllowedOf, skillAccessErrorOf: skillAccessErrorOf, elementFactorOf: elementFactorOf, applyStatusEffectOf: applyStatusEffectOf, endPhaseStatusOf: endPhaseStatusOf, desafioConfigOf: desafioConfigOf, openChargeLocksOf: openChargeLocksOf, chargeFactorOf: chargeFactorOf, apertoBonusOf: apertoBonusOf, decideTier2IntentOf: decideTier2IntentOf, decideScriptedBossIntentOf: decideScriptedBossIntentOf, nextBossStepOf: nextBossStepOf, bossTransitionOf: bossTransitionOf, rollTier2LootOf: rollTier2LootOf, grantDecisionOf: grantDecisionOf, claimDecisionOf: claimDecisionOf, tier2RewardsOf: tier2RewardsOf, COSTA_LOOT_OF: COSTA_LOOT_OF, MINAS_LOOT_OF: MINAS_LOOT_OF, luaStatusOf: luaStatusOf, luaAdvance: luaAdvance, luaSanitizeState: luaSanitizeState, luaIsRefuge: luaIsRefuge, mareBaixaOf: mareBaixaOf, tremorOf: tremorOf, luaEncounterOf: luaEncounterOf, luaCostaEncounterOf: luaCostaEncounterOf, luaAvisoTextoOf: luaAvisoTextoOf, vigiaIntentOf: vigiaIntentOf, vigiliaOndaOf: vigiliaOndaOf, vigiliaEstadoOf: vigiliaEstadoOf, luaAvisoAntecipadoOf: luaAvisoAntecipadoOf, luaFaseSocialOf: luaFaseSocialOf, luaFalaNpcOf: luaFalaNpcOf, luaJanelaTextoOf: luaJanelaTextoOf, luaEclipseOf: luaEclipseOf, luaTaxaEncontroOf: luaTaxaEncontroOf, colecionadorFragmentosOf: colecionadorFragmentosOf, colecionadorConfirmacoesOf: colecionadorConfirmacoesOf, tecelaEtapaOf: tecelaEtapaOf, TECELA_ETAPAS: TECELA_ETAPAS, TECELA_RECOMPENSA: TECELA_RECOMPENSA, LUA_COSTA_MOB_FLAG: LUA_COSTA_MOB_FLAG, golemSanguePhaseOf: golemSanguePhaseOf, festivalOf: festivalOf, jornadaDefaults: jornadaDefaults, jornadaSanitize: jornadaSanitize, CANCOES: CANCOES, cancaoPistaOf: cancaoPistaOf, VIZINHOS: VIZINHOS, prefixoSocialOf: prefixoSocialOf, juramentoOf: juramentoOf, marcosDiarioOf: marcosDiarioOf, historiaAteAquiOf: historiaAteAquiOf, CONQUISTAS_JORNADA: CONQUISTAS_JORNADA, conquistasRetroativasOf: conquistasRetroativasOf, REFUGIO_ITENS: REFUGIO_ITENS, refugioRevendaOf: refugioRevendaOf, criancaEstadoOf: criancaEstadoOf, NPC_ESTADOS: NPC_ESTADOS, gateMatrizNpcOf: gateMatrizNpcOf, mascararSegredoOf: mascararSegredoOf, endgameDefaults: endgameDefaults, endgameSanitize: endgameSanitize, ECOS: ECOS, ecosDisponiveisOf: ecosDisponiveisOf, MUTADORES_ARENA: MUTADORES_ARENA, mutadorArenaOf: mutadorArenaOf, aplicarMutadorArenaOf: aplicarMutadorArenaOf, arenaRecompensaOf: arenaRecompensaOf, registrarEcoOf: registrarEcoOf, memoriaBatalhaOf: memoriaBatalhaOf, MUTADORES_NG: MUTADORES_NG, validarMutadoresNgOf: validarMutadoresNgOf, eliteChanceOf: eliteChanceOf, RELIQUIAS_NOVAS: RELIQUIAS_NOVAS, combinacaoReliquiasOf: combinacaoReliquiasOf, ecoDuploOf: ecoDuploOf, armaEcoOf: armaEcoOf, bestiarioCompletoOf: bestiarioCompletoOf, cartaoJornadaOf: cartaoJornadaOf, acumularTempoOf: acumularTempoOf, tempoTextoOf: tempoTextoOf, creditosOf: creditosOf, epilogoOf: epilogoOf, classeAtivaOf: classeAtivaOf, importAvisoOf: importAvisoOf, itemUnicoAvisoOf: itemUnicoAvisoOf, parceiroEstadoOf: parceiroEstadoOf, expansaoDefaults: expansaoDefaults, expansaoSanitize: expansaoSanitize, expansaoValidate: expansaoValidate, migrateExpansaoSave: migrateExpansaoSave, expansaoNgPlusReset: expansaoNgPlusReset, writeSaveWithBackup: writeSaveWithBackup, expansaoCoopCapability: expansaoCoopCapability, EXPANSAO_CAPACIDADE: EXPANSAO_CAPACIDADE, GUIA_LICOES: GUIA_LICOES, guiaEstado: guiaEstado, guiaAtiva: guiaAtiva, guiaDisparar: guiaDisparar, guiaObservar: guiaObservar, guiaFechar: guiaFechar, guiaRever: guiaRever, guiaPularTudo: guiaPularTudo, guiaPerfil: guiaPerfil, guiaTextoCombate: guiaTextoCombate, guiaTreinoDupla: guiaTreinoDupla, guiaPreviaProgressao: guiaPreviaProgressao, climaEstado: climaEstado, climaAvancarPasso: climaAvancarPasso, climaPrevisao: climaPrevisao, climaCongelar: climaCongelar, climaDescongelar: climaDescongelar, climaExpedicaoDisponivel: climaExpedicaoDisponivel, climaIniciarExpedicao: climaIniciarExpedicao, climaTexto: climaTexto, climaTextoRegional: climaTextoRegional, CLIMA_JANELA_PASSOS: CLIMA_JANELA_PASSOS, CARAMUJO: CARAMUJO, CARAMUJO_POS: CARAMUJO_POS, caramujoPresente: caramujoPresente, caramujoIntent: caramujoIntent, caramujoRecompensa: caramujoRecompensa, caramujoResgatarPendente: caramujoResgatarPendente, caramujoForjarSinete: caramujoForjarSinete, caramujoAtalhoDisponivel: caramujoAtalhoDisponivel, ESPECIES_EXPANSAO: ESPECIES_EXPANSAO, especieDe: especieDe, climaRegional: climaRegional, especiePresente: especiePresente, AREAS_SPAWN: AREAS_SPAWN, spawnAreaDe: spawnAreaDe, spawnEspecies: spawnEspecies, spawnSorteio: spawnSorteio, especieIntent: especieIntent, especieDanoRecebido: especieDanoRecebido, especieReflete: especieReflete, especieRecompensa: especieRecompensa, especieResgatarPendente: especieResgatarPendente, especieUsarDrop: especieUsarDrop, pistaRegistrar: pistaRegistrar, liaChuvaFala: liaChuvaFala, rajadaDistancia: rajadaDistancia, especieDefesaQuebra: especieDefesaQuebra, TROFEUS_ANTIGOS: TROFEUS_ANTIGOS, dropsCobertura: dropsCobertura, trofeuPodeVender: trofeuPodeVender, BUSCA_TUBO_POS: BUSCA_TUBO_POS, buscaEstado: buscaEstado, buscaIniciar: buscaIniciar, buscaRevelarTracado: buscaRevelarTracado, buscaColetarTubo: buscaColetarTubo, ESPECS_GLOBAIS: ESPECS_GLOBAIS, arvoreSanear: arvoreSanear, arvoreValidarGlobal: arvoreValidarGlobal, arvorePreviaEspec: arvorePreviaEspec, arvoreEquiparEspec: arvoreEquiparEspec, arvoreDesequiparEspec: arvoreDesequiparEspec, arvorePreviaReembolsoGlobal: arvorePreviaReembolsoGlobal, arvoreReembolsarGlobal: arvoreReembolsarGlobal, MARCOS_CLASSE: MARCOS_CLASSE, arvoreClasseEstado: arvoreClasseEstado, arvoreCreditarMarcos: arvoreCreditarMarcos, arvoreEscolherRamo: arvoreEscolherRamo, arvoreComprarPassiva: arvoreComprarPassiva, arvoreDesequiparPassiva: arvoreDesequiparPassiva, arvoreReembolsarClasse: arvoreReembolsarClasse, arvoreValidarClasse: arvoreValidarClasse, arvoreSanearClasse: arvoreSanearClasse, arvorePreviaClasse: arvorePreviaClasse, arvoreTreinoClasse: arvoreTreinoClasse, ATIVAS_CAVALEIRO: ATIVAS_CAVALEIRO, ATIVAS_CLASSE: ATIVAS_CLASSE, ARVORES_CLASSE: ARVORES_CLASSE, cavaleiroAtivaErro: cavaleiroAtivaErro, classeAtivaErro: classeAtivaErro, ELO_PRIORIDADE: ELO_PRIORIDADE };\n})();\n';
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
try { coopDigest = (readFileSync(join(__dirname,'src','coop','protocolo','world-data.js'),'utf8')
  .match(/WORLD_DATA_DIGEST = "([a-f0-9]{64})"/)||[])[1] || ''; } catch {}
const coopConfig = { environment: coopEnv, endpoint: coopEndpoint,
  protocolVersion: 2, worldDataDigest: coopDigest, capabilities: ['expansao-ordem-v1'],
  transport: coopEnv === 'local' ? 'sse' : 'websocket' };

/* r109 (L19-1): buildId cobre TODAS as entradas — template,
   appearance, manifesto e ícones incluídos. Ambiente/endpoint são
   config, fora do hash de propósito. */
/* Art pipeline: atlases lazy em assets/atlases/ (fora do HTML).
   Par png+json obrigatório; manifesto do atlas entra no hash da
   build — atlas novo nunca é servido com shell velho incompatível. */
const atlasesDir = join(__dirname, 'assets', 'atlases');
const atlasFiles = existsSync(atlasesDir)
  ? readdirSync(atlasesDir).filter((f) => /\.(png|json)$/.test(f)).sort() : [];
for (const f of atlasFiles) {
  const pair = f.endsWith('.png') ? f.replace(/\.png$/, '.json')
                                  : f.replace(/\.json$/, '.png');
  if (!atlasFiles.includes(pair))
    throw new Error('Atlas sem par (png+json): ' + f);
  if (f.endsWith('.json')) {
    const data = JSON.parse(readFileSync(join(atlasesDir, f), 'utf8'));
    if (!data.frames || !Object.keys(data.frames).length)
      throw new Error('Manifesto de atlas sem frames: ' + f);
    const png = readFileSync(join(atlasesDir, pair));
    const iw = png.readUInt32BE(16), ih = png.readUInt32BE(20);
    for (const [name, fr] of Object.entries(data.frames))
      if (!(fr.w > 0 && fr.h > 0 && fr.x >= 0 && fr.y >= 0 &&
            fr.x + fr.w <= iw && fr.y + fr.h <= ih))
        throw new Error('Frame fora do atlas ' + f + ': ' + name);
  }
}
const buildId = createHash('sha256')
  .update(template)
  .update(cssBundle())
  .update(readFileSync(join(src, 'game', 'arte', 'appearance.js'), 'utf8'))
  .update(titleBundle())
  .update(readFileSync(join(src, 'manifest.json'), 'utf8'))
  .update(readFileSync(join(src, 'pwa', 'icon-192.png')))
  .update(readFileSync(join(src, 'pwa', 'icon-512.png')))
  .update(coreBundle())
  .update(manifest.game.map((file) => readFileSync(join(game, file), 'utf8')).join(''))
  .update(atlasFiles.map((f) => f + ':' +
    createHash('sha256').update(readFileSync(join(atlasesDir, f))).digest('hex')).join(''))
  .digest('hex').slice(0, 8);
coopConfig.buildId = buildId;
const parts = {
  CONFIG_JS: 'window.__ALDENOR_BUILD__ = ' + JSON.stringify(coopConfig) + ';',
  CSS: cssBundle(),
  APPEARANCE_JS: readFileSync(join(src, 'game', 'arte', 'appearance.js'), 'utf8'),
  TITLE_JS: titleBundle(),
  GAME_JS: coreBundle() + manifest.game.map((file) => readFileSync(join(game, file), 'utf8')).join(''),
};

const html = template.replace(/\{\{(CSS|CONFIG_JS|APPEARANCE_JS|TITLE_JS|GAME_JS)\}\}/g, (_, name) => parts[name]);
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html, 'utf8');
/* PWA: manifesto + ícones próprios + service worker só do shell.
   Versão do cache = hash da build: build nova nunca serve a velha;
   endpoint coop e /health nunca entram em cache. */
const buildHash = createHash('sha256').update(html).digest('hex').slice(0, 12);
writeFileSync(join(dist, 'manifest.webmanifest'), JSON.stringify({
  id: '/aldenor', lang: 'pt-BR', dir: 'ltr',
  description: 'RPG pixel art de exploração, batalhas por turno e campanha cooperativa para dois.',
  name: 'Aldenor: A Lâmina do Amanhecer', short_name: 'Aldenor',
  start_url: '.', scope: '.', display: 'standalone',
  display_override: ['standalone', 'minimal-ui'], orientation: 'portrait',
  background_color: '#120e0c', theme_color: '#120e0c',
  categories: ['games', 'entertainment'],
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  screenshots: [
    { src: 'screenshot-titulo.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Tela de título do Aldenor' },
  ],
}, null, 2), 'utf8');
for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'logo-128.png', 'screenshot-titulo.png'])
  copyFileSync(join(src, 'pwa', f), join(dist, f));
/* Atlases lazy: dist/assets/atlases/ + manifesto de pacotes com
   hash por arquivo (cache imutável conferível, orçamento por pack). */
rmSync(join(dist, 'assets'), { recursive: true, force: true });
mkdirSync(join(dist, 'assets', 'atlases'), { recursive: true });
const packs = [];
for (const f of atlasFiles) {
  copyFileSync(join(atlasesDir, f), join(dist, 'assets', 'atlases', f));
  if (f.endsWith('.json')) {
    const png = f.replace(/\.json$/, '.png');
    const bytes = (n) => readFileSync(join(atlasesDir, n)).length;
    const sha = (n) => createHash('sha256')
      .update(readFileSync(join(atlasesDir, n))).digest('hex');
    packs.push({ name: f.replace(/\.json$/, ''), biome: 'pedraverde',
      json: 'assets/atlases/' + f, image: 'assets/atlases/' + png,
      bytes: bytes(f) + bytes(png), sha256: { json: sha(f), image: sha(png) } });
  }
}
writeFileSync(join(dist, 'assets', 'manifest.json'), JSON.stringify(
  { version: 1, buildId, packs }, null, 2), 'utf8');
writeFileSync(join(dist, 'sw.js'), `
const CACHE = 'aldenor-shell-${buildHash}';
/* r157 (leva75): documento 1x no precache (era './'+index = 2x,
   3,37MB/versão); item que falha (ícone 404) não mata o offline —
   só o documento é obrigatório. */
const SHELL = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'logo-128.png'];
/* leva177 G1: portal cativo não envenena o shell — só cacheia/serve
   navegação que é o jogo (content-type + marcador do build). */
async function ehJogo(res) {
  if (!res || !res.ok || res.type !== 'basic') return false;
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('text/html')) return false;
  try { const t = await res.clone().text();
    return t.includes('__ALDENOR_BUILD__') && t.includes('Aldenor'); }
  catch { return false; }
}
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const doc = await fetch('index.html');
    if (!(await ehJogo(doc))) throw new Error('shell não validado (portal?)');
    await c.put('index.html', doc);
    await Promise.allSettled(SHELL.slice(1).map((u) => c.add(u)));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => k.startsWith('aldenor-shell-') && k !== CACHE).map((k) => caches.delete(k))
  )).then(() => self.clients.claim()));
});
const OFFLINE_HTML = '<!doctype html><html lang="pt-BR"><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Aldenor — sem conexão</title>' +
  '<body style="background:#171210;color:#f3e9d2;font-family:Georgia,serif;' +
  'display:grid;place-items:center;min-height:100dvh;margin:0;padding:24px;text-align:center">' +
  '<div><h1>Aldenor</h1><p>Você está sem conexão e o jogo ainda não foi ' +
  'guardado neste aparelho. Conecte-se uma vez para jogar offline depois — ' +
  'sua jornada salva não se perde.</p></div></body></html>';
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/health') || url.pathname.includes('/campaigns')) return;
  /* art pipeline: atlas lazy é cache-first em cache próprio estável
     (sobrevive à troca do shell) — offline depois da 1ª visita à
     região, sem precachear arte no install. */
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.open('aldenor-assets-v1').then(async (c) => {
      const limpa = new URL(e.request.url); limpa.search = '';
      const chave = limpa.toString(); // query nunca vira chave de cache
      const hit = await c.match(chave);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        e.waitUntil(c.put(chave, copy).catch(() => {}));
      }
      return res;
    }));
    return;
  }
  const ehDoc = e.request.mode === 'navigate' ||
    url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  const rede = fetch(e.request).then(async (res) => {
    if (res.ok && res.type === 'basic') {
      if (ehDoc && !(await ehJogo(res))) {
        const hit = await caches.match('index.html', { ignoreSearch: true });
        if (hit) return hit; // portal rápido não vence cache bom
        return new Response(OFFLINE_HTML, { status: 504,
          headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
      const copy = res.clone();
      const chave = ehDoc ? 'index.html' : (() => {
        const limpa = new URL(e.request.url); limpa.search = '';
        return limpa.toString(); })();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(chave, copy)).catch(() => {}));
    }
    return res;
  });
  /* r157: rede lenta não sequestra a abertura — navegação espera
     no máximo 2,5s pela rede; com cache completo, abre do cache
     e a rede atualiza atrás. */
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => {
      const hit = await caches.match('index.html', { ignoreSearch: true });
      if (!hit) {
        try { return await rede; }
        catch { return new Response(OFFLINE_HTML, { status: 504,
          headers: { 'content-type': 'text/html; charset=utf-8' } }); }
      }
      return Promise.race([rede.catch(() => hit),
        new Promise((r) => setTimeout(() => r(hit), 2500))]);
    })());
    return;
  }
  e.respondWith(rede.catch(async () => {
    const hit = await caches.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    return new Response(OFFLINE_HTML, { status: 504,
      headers: { 'content-type': 'text/html; charset=utf-8' } });
  }));
});
`, 'utf8');
