    /* ============================================================
       Capítulo II · Fase 3 do roadmap — JUICE (perfil Hades)
       Camada SÓ de apresentação sobre o feedback(tier, pos) da
       Etapa 4a: consome impactos já resolvidos pelo combate e
       devolve hit-stop, trauma de câmera (só na arena), squash,
       flash local no alvo, partículas, números e som no quadro
       do impacto. NUNCA executa dano, gasto de MP, drops ou XP,
       e nunca chama o RNG de combate — partículas usam ângulos
       uniformes e o pitch usa um RNG exclusivo de apresentação.
       Gate: golpe soca, passo não treme. Na exploração o offset
       de impacto é sempre (0,0); o trauma só existe na arena.
       ============================================================ */
    /* Perfis por evento confirmado (tabela da especificação):
       trauma, hit-stop, squash inicial (100 ms), flash local,
       partículas/vida e janela do shake. Celebrações não têm
       trauma nem pausa. O tier pequeno legado conserva 0,15. */
    var JUICE_PROFILES = {
      basico:     { trauma: 0.40, hitStop: 50,  squash: 0.12, flash: 80,  count: 12, life: 300, window: 200 },
      critico:    { trauma: 0.85, hitStop: 125, squash: 0.20, flash: 100, count: 20, life: 400, window: 300 },
      habilidade: { trauma: 0.40, hitStop: 60,  squash: 0.16, flash: 90,  count: 16, life: 350, window: 200 },
      inimigo:    { trauma: 0.40, hitStop: 50,  squash: 0.14, flash: 80,  count: 12, life: 300, window: 200 },
      derrota:    { trauma: 0.85, hitStop: 125, squash: 0.18, flash: 100, count: 20, life: 400, window: 300 },
      vitoria:    { trauma: 0,    hitStop: 0,   squash: 0.12, flash: 60,  count: 16, life: 350, window: 0 },
      bau:        { trauma: 0,    hitStop: 0,   squash: 0.10, flash: 60,  count: 12, life: 300, window: 0 },
      nivel:      { trauma: 0,    hitStop: 0,   squash: 0.16, flash: 80,  count: 16, life: 350, window: 0 },
      pequeno:    { trauma: 0.15, hitStop: 0,   squash: 0,    flash: 0,   count: 0,  life: 0,   window: 100 }
    };
    /* Tiers legados de feedback(tier, pos): mesma calibração. */
    var FEEDBACK_TIERS = {
      pequeno: { trauma: 0.15, hitStop: 0,   window: 100 },
      small:   { trauma: 0.15, hitStop: 0,   window: 100 },
      medio:   { trauma: 0.40, hitStop: 50,  window: 200 },
      medium:  { trauma: 0.40, hitStop: 50,  window: 200 },
      grande:  { trauma: 0.85, hitStop: 125, window: 300 },
      large:   { trauma: 0.85, hitStop: 125, window: 300 }
    };
    var MAX_PARTICLES = 240, MAX_NUMBERS = 12, MAX_PROJECTILES = 4;
    /* Textos da exploração em alta resolução: o mundo é desenhado
       num offscreen pequeno (vista ~195px) e ampliado sem
       suavização — texto ali sai em baixa resolução (playtest
       2026-12-14). Números/nomes/setas são enfileirados em
       coordenadas de mundo e desenhados DEPOIS do blit, na
       resolução do backing; sprites continuam pixel art. */
    var hiTexts = [];
    var FX = {
      trauma: 0, hitStopStart: 0, hitStopUntil: 0,
      shakeX: 0, shakeY: 0, shakeStart: 0, shakeEnd: 0, shakeGain0: 0,
      particles: [], numbers: [], projectiles: [], lastFrameMs: 0,
      emitBudget: 40, emitSeq: 0, closing: null, pendingCelebration: null,
      /* 3.5 gamefeel: transição de entrada/saída da batalha e
         gramática do golpe (antecipação → impacto → recuperação).
         Só apresentação: nenhum valor de combate depende disto. */
      transition: null, heroImpactAt: 0, enemyImpactAt: 0,
      lastHeroAnimAt: 0, impactSeq: 0,
      squash: new Map(), flash: new Map()
    };
    /* Pool pré-alocado de 240 slots: nenhuma alocação por emissão.
       Ativos limitados a 120 em retrato mobile e 240 nos demais
       perfis; emissão por quadro limitada a 20/40 (ver loop). */
    var FX_PART_POOL = [], FX_NUM_POOL = [], FX_PROJ_POOL = [];
    for (var fxi = 0; fxi < MAX_PARTICLES; fxi++)
      FX_PART_POOL.push({ x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 2,
        color: "#E9D9B6", space: "battle", k: 1, grav: 0 });
    function fxPortraitMobile() {
      return typeof CAM !== "undefined" && !!CAM.portrait;
    }
    function fxParticleCap() { return fxPortraitMobile() ? 120 : 240; }
    function fxEmitCap() { return fxPortraitMobile() ? 20 : 40; }

    /* --- Acessibilidade: reduzir movimento / reduzir flashes.
       Interruptores no MENU do jogo. prefers-reduced-motion do
       sistema é só o padrão inicial: depois que o jogador escolhe
       no interruptor interno, a escolha dele vence a do sistema
       (correção 2026-12-12: desktop com animações do SO desligadas
       prendia o jogo sem animação e o interruptor não desligava).
       As preferências ficam neste navegador; NÃO entram no save. --- */
    var prefReduceMotion = false, prefReduceFlash = false;
    var prefPixelLight = true;
    try {
      prefPixelLight = window.localStorage.getItem("aldenor.luz.aprimorada") !== "0";
    } catch (e) {}
    var prefOneHand = false;
    try { prefOneHand = window.localStorage.getItem("aldenor.controles.uma-mao") === "1"; } catch (e) {}
    function applyOneHand() {
      try { document.body.classList.toggle("one-hand", prefOneHand); } catch (e) {}
    }
    function setOneHand(v) {
      prefOneHand = !!v;
      try { window.localStorage.setItem("aldenor.controles.uma-mao", prefOneHand ? "1" : "0"); } catch (e) {}
      applyOneHand();
    }
    applyOneHand();
    function setPixelLight(v) {
      prefPixelLight = !!v;
      try { window.localStorage.setItem("aldenor.luz.aprimorada", prefPixelLight ? "1" : "0"); } catch (e) {}
    }
    /* Fase 5: desativar o aperto cronometrado (acessibilidade)
       prevalece sobre a opção da campanha e remove cronômetro e
       bônus; religar vale a partir da luta seguinte. */
    var prefSemCronometro = false;
    var userReduceMotion = false, mqReduceMotion = false, userChoseMotion = false;
    (function initA11yPrefs() {
      var storedM = null, storedF = null;
      try {
        storedM = window.localStorage.getItem("aldenor.a11y.motion");
        storedF = window.localStorage.getItem("aldenor.a11y.flash");
        prefSemCronometro = window.localStorage.getItem("aldenor.a11y.aperto") === "1";
      } catch (e) { /* sem armazenamento: vale só a sessão */ }
      try { mqReduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e2) {}
      userChoseMotion = storedM !== null;
      userReduceMotion = userChoseMotion ? storedM === "1" : mqReduceMotion;
      prefReduceMotion = userReduceMotion;
      prefReduceFlash = storedF !== null ? storedF === "1" : mqReduceMotion;
    })();
    function a11yStorePrefs() {
      try {
        window.localStorage.setItem("aldenor.a11y.motion", userReduceMotion ? "1" : "0");
        window.localStorage.setItem("aldenor.a11y.flash", prefReduceFlash ? "1" : "0");
      } catch (e) { /* preferência continua valendo nesta sessão */ }
    }
    function applyReduceMotion() {
      prefReduceMotion = userChoseMotion ? userReduceMotion
        : (userReduceMotion || mqReduceMotion);
      try { document.body.classList.toggle("reduce-motion", prefReduceMotion); } catch (e) {}
      if (prefReduceMotion) { // desligar o movimento é imediato e total
        FX.trauma = 0; FX.shakeX = 0; FX.shakeY = 0; FX.shakeEnd = 0;
        FX.hitStopUntil = 0; FX.projectiles.length = 0;
        FX.squash.clear();
        while (FX.particles.length) FX_PART_POOL.push(FX.particles.pop());
        if (typeof S !== "undefined" && S && S.battle) {
          S.battle.pLunge = 0; S.battle.eLunge = 0;
          S.battle.pLungeT = 0; S.battle.eLungeT = 0;
          S.battle.pAnim = null; S.battle.eAnim = null;
          FX.transition = null; FX.heroImpactAt = 0; FX.enemyImpactAt = 0;
          FX.impactSeq++;
        }
        if (typeof updateCamera === "function") updateCamera(16); // câmera sem deslize
      }
    }
    function setReduceMotion(v) {
      userReduceMotion = !!v;
      userChoseMotion = true;
      applyReduceMotion();
      a11yStorePrefs();
    }
    try {
      var mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      var onMqMotion = function (e) { mqReduceMotion = !!e.matches; if (!userChoseMotion) applyReduceMotion(); };
      if (mqMotion.addEventListener) mqMotion.addEventListener("change", onMqMotion);
      else if (mqMotion.addListener) mqMotion.addListener(onMqMotion);
    } catch (e) {}
    function setReduceFlash(v) {
      prefReduceFlash = !!v;
      if (prefReduceFlash) FX.flash.clear();
      a11yStorePrefs();
    }
    function setSemCronometro(v) {
      prefSemCronometro = !!v;
      try {
        window.localStorage.setItem("aldenor.a11y.aperto", prefSemCronometro ? "1" : "0");
      } catch (e) { /* preferência continua valendo nesta sessão */ }
      /* Desligar no meio da luta remove cronômetro e bônus na hora;
         religar não reativa o aperto em curso. */
      if (prefSemCronometro && typeof S !== "undefined" && S && S.battle &&
          S.battle.aperto) {
        S.battle.aperto.ativo = false;
        S.battle.aperto.elegivel = false;
      }
    }

    /* --- Controles da pilha de juice: 11 individuais + global,
       em Ajustes, persistidos neste navegador (fora do save).
       Desligar qualquer camada limpa seu estado na hora; dano,
       RNG e turnos são idênticos ligados ou desligados. --- */
    var JUICE_LAYERS = ["pausa", "shake", "squash", "flash", "particulas",
      "numeros", "cadeados", "camera", "somImpacto", "somPasso", "pitch"];
    var JUICE_MOTION_LAYERS = { pausa: 1, shake: 1, squash: 1, particulas: 1, camera: 1 };
    var juicePrefs = { global: true, pausa: true, shake: true, squash: true,
      flash: true, particulas: true, numeros: true, cadeados: true,
      camera: true, somImpacto: true, somPasso: true, pitch: true };
    (function initJuicePrefs() {
      try {
        var raw = window.localStorage.getItem("aldenor.juice");
        if (!raw) return;
        var saved = JSON.parse(raw);
        for (var k in juicePrefs)
          if (typeof saved[k] === "boolean") juicePrefs[k] = saved[k];
      } catch (e) { /* sem armazenamento: padrões da sessão */ }
    })();
    function juiceLayerOn(name) {
      if (!juicePrefs.global || !juicePrefs[name]) return false;
      if (prefReduceMotion && JUICE_MOTION_LAYERS[name]) return false;
      if (prefReduceFlash && name === "flash") return false;
      return true;
    }
    function juiceStorePrefs() {
      try { window.localStorage.setItem("aldenor.juice", JSON.stringify(juicePrefs)); }
      catch (e) { /* preferência continua valendo nesta sessão */ }
    }
    function juiceClearParticles() {
      while (FX.particles.length) FX_PART_POOL.push(FX.particles.pop());
    }
    function juiceApplyCleanup() {
      if (!juiceLayerOn("pausa")) FX.hitStopUntil = 0;
      if (!juiceLayerOn("shake")) {
        FX.trauma = 0; FX.shakeX = 0; FX.shakeY = 0; FX.shakeEnd = 0;
      }
      if (!juiceLayerOn("squash")) FX.squash.clear();
      if (!juiceLayerOn("flash")) FX.flash.clear();
      if (!juiceLayerOn("particulas")) juiceClearParticles();
      if (!juiceLayerOn("numeros"))
        FX.numbers = FX.numbers.filter(function (n) {
          return n.kind === "info" || n.kind === "level";
        });
    }
    function setJuicePref(key, v) {
      if (!(key in juicePrefs)) return;
      juicePrefs[key] = !!v;
      juiceStorePrefs();
      juiceApplyCleanup();
      /* Câmera suave: ao religar, sincroniza com a âncora limitada;
         ao desligar, volta à câmera base nativa — snap nos dois. */
      if (key === "camera" || key === "global") {
        if (typeof snapCamera === "function") snapCamera();
        if (typeof battleCamSnap === "function") battleCamSnap();
      }
    }

    var JUICE_LABELS = {
      global: "Efeitos de impacto", pausa: "Pausa de impacto",
      shake: "Tremor da arena", squash: "Amassar no impacto",
      flash: "Clarão no alvo", particulas: "Partículas de impacto",
      numeros: "Números de dano", cadeados: "Cadeados de preparação",
      camera: "Câmera suave", somImpacto: "Som de impacto",
      somPasso: "Som de passos", pitch: "Variação de tom"
    };
    function juiceToggleBtn(key, label) {
      return '<button class="act-btn" data-act="juice-' + key +
        '" type="button" aria-pressed="' + (juicePrefs[key] ? "true" : "false") +
        '">' + label + ": " + (juicePrefs[key] ? "LIGADO" : "DESLIGADO") + "</button>";
    }

    /* Pitch de golpe/passo: playbackRate 0,9–1,1 de um RNG
       exclusivo de apresentação (nunca o RNG de combate). */
    var pitchSeed = 0x51AB3;
    function pitchRnd() {
      pitchSeed = (Math.imul(pitchSeed, 1664525) + 1013904223) >>> 0;
      return pitchSeed / 4294967296;
    }
    function juicePitch() {
      return juiceLayerOn("pitch") ? 0.9 + 0.2 * pitchRnd() : 1;
    }

    function fxNow() { return (window.performance && window.performance.now) ? window.performance.now() : Date.now(); }
    /* Ganho da janela do shake: sobe em 20 ms a partir do ganho
       corrente e volta a zero linearmente nos últimos 50 ms. */
    function juiceShakeGain(now) {
      if (now >= FX.shakeEnd) return 0;
      var up = Math.min(1, Math.max(0, (now - FX.shakeStart) / 20));
      var down = Math.min(1, Math.max(0, (FX.shakeEnd - now) / 50));
      return Math.min(FX.shakeGain0 + (1 - FX.shakeGain0) * up, down);
    }
    /* Deslocamento de impacto em px lógicos: A = T²×12, seno de
       20 Hz com fase contínua, dx = A×janela×seno×0,8 e
       dy = A×janela×seno×0,6. Fora da arena é sempre (0,0). */
    function juiceShakeOffset(now) {
      if (!juiceLayerOn("shake") || FX.trauma <= 0) return [0, 0];
      var g = juiceShakeGain(now);
      if (g <= 0) return [0, 0];
      var d = FX.trauma * FX.trauma * 12 * g *
        Math.sin(2 * Math.PI * 20 * now / 1000);
      return [0.8 * d, 0.6 * d];
    }
    function computeShake() {
      var inArena = typeof S !== "undefined" && S && (S.battle || FX.closing);
      if (!inArena) { FX.shakeX = 0; FX.shakeY = 0; return; } // exploração: (0,0)
      var o = juiceShakeOffset(fxNow());
      FX.shakeX = o[0]; FX.shakeY = o[1];
    }
    function juiceSquashOf(target) {
      var e = FX.squash.get(target);
      if (!e) return 0;
      var t = (fxNow() - e.start) / e.dur;
      return t >= 1 ? 0 : e.s * (1 - t);
    }
    function juiceFlashOf(target) {
      var e = FX.flash.get(target);
      if (!e) return 0;
      var t = (fxNow() - e.start) / e.dur;
      return t >= 1 ? 0 : 0.35 * (1 - t); // branco 35% decaindo a zero
    }
    /* Entrada da camada: feedback(tier, pos, opts). opts.profile
       escolhe o perfil da tabela; opts.target (objeto do alvo ou
       chave) recebe squash/flash locais. Trauma e hit-stop só
       existem no espaço de batalha — celebrações e exploração
       nunca tremem nem pausam. */
    var IMPACT_PROFILES = { basico: 1, critico: 1, habilidade: 1, inimigo: 1, derrota: 1 };
    function feedback(tier, pos, opts) {
      opts = opts || {};
      /* Impacto sincronizado com o fim da antecipação: o golpe já
         foi resolvido pelo combate; partículas/flash/squash/som só
         aparecem quando a pose de execução chega ao alvo. */
      if (!opts._impactNow && opts.profile && IMPACT_PROFILES[opts.profile]) {
        var impactAt = opts.target === "hero" ? FX.enemyImpactAt : FX.heroImpactAt;
        var waitMs = impactAt - fxNow();
        if (waitMs > 16) {
          var seqF = FX.impactSeq, tierF = tier, posF = pos, optsF = opts;
          setTimeout(function () {
            if (seqF !== FX.impactSeq) return; // skip/aba oculta descarta
            optsF._impactNow = true; feedback(tierF, posF, optsF);
          }, waitMs);
          return null;
        }
      }
      if (typeof document !== "undefined" && document.hidden) return null;
      var prof = opts.profile ? JUICE_PROFILES[opts.profile] : null;
      var t = prof || FEEDBACK_TIERS[tier] || FEEDBACK_TIERS.pequeno;
      var p = pos || { x: 240, y: 120 };
      var space = fxSpaceOf(opts);
      var now = fxNow();
      if (space === "battle") {
        if (t.trauma > 0 && !opts.noShake && juiceLayerOn("shake")) {
          FX.shakeGain0 = juiceShakeGain(now); // preserva fase e ganho
          FX.shakeStart = now;
          FX.shakeEnd = Math.max(FX.shakeEnd, now + (t.window || 0));
          // r135: orçamento por evento — trauma não soma entre golpes
          // (básico repetido não vira shake de chefe); vale o maior.
          FX.trauma = Math.min(1, Math.max(FX.trauma, t.trauma));
        }
        if (t.hitStop > 0 && juiceLayerOn("pausa")) {
          var until = now + t.hitStop; // maior prazo em curso vence
          if (until > FX.hitStopUntil) {
            if (now >= FX.hitStopUntil) FX.hitStopStart = now;
            FX.hitStopUntil = until;
          }
        }
      }
      if (opts.target && prof) {
        if (prof.squash > 0 && juiceLayerOn("squash"))
          FX.squash.set(opts.target, { s: prof.squash, start: now, dur: 100 });
        if (prof.flash > 0 && !opts.noFlash && juiceLayerOn("flash"))
          FX.flash.set(opts.target, { start: now, dur: prof.flash });
      }
      spawnParticles(p.x, p.y, opts, prof, t);
      if (opts.sfx) sfx(opts.sfx); // som exatamente no quadro do impacto
      return t;
    }
    /* Cada efeito nasce num espaço — "battle" (lógico 480×320) ou
       "explore" (px de mundo) — e só é desenhado na sua cena; na
       exploração, velocidade/tamanho/texto são corrigidos pelo
       zoom (k = viewW/480) para o tamanho na tela continuar o
       mesmo, sem o HUD flutuante crescer junto com o mundo. */
    function fxSpaceOf(opts) {
      if (opts && opts.space) return opts.space;
      return (typeof S !== "undefined" && S && S.battle) ? "battle" : "explore";
    }
    function fxScaleOf(space) {
      if (space !== "explore" || typeof CAM === "undefined" || !CAM.viewW) return 1;
      return CAM.viewW / 480;
    }
    function spawnParticles(x, y, opts, prof, tierDef) {
      if (!juiceLayerOn("particulas")) return;
      var fromTable = !!(prof && opts.count === undefined);
      var count = opts.count !== undefined ? opts.count
        : prof ? prof.count
        : tierDef && tierDef.trauma >= 0.7 ? 15
        : tierDef && tierDef.trauma >= 0.3 ? 9 : 5;
      if (typeof lowFxMode !== "undefined" && lowFxMode)
        count = Math.max(1, Math.ceil(count / 2)); // aparelho lento corta partículas primeiro
      /* Tetos da especificação: ativos do pool e emissão do quadro.
         Excedente é descartado, sem fila para quadros futuros. */
      count = Math.min(count, FX.emitBudget,
        fxParticleCap() - FX.particles.length, FX_PART_POOL.length);
      if (count <= 0) return;
      FX.emitBudget -= count;
      var colors = opts.colors || ["#C9A66B", "#E9D9B6"];
      var space = fxSpaceOf(opts), fk = fxScaleOf(space);
      /* Ângulos uniformemente espaçados na emissão; a fase gira
         pelo número áureo entre golpes para não repetir o desenho. */
      var phase = (FX.emitSeq++ * 2.399963) % (Math.PI * 2);
      for (var i = 0; i < count; i++) {
        var p = FX_PART_POOL.pop();
        var ang = phase + 2 * Math.PI * i / count;
        p.x = x; p.y = y; p.space = space; p.k = fk; p.age = 0;
        p.color = colors[i % colors.length];
        if (fromTable) {
          /* Perfil da tabela: quadrados de 2 px lógicos, velocidade
             radial de 40 px/s, vida da tabela, fade linear. */
          p.vx = Math.cos(ang) * 40 * fk;
          p.vy = Math.sin(ang) * 40 * fk;
          p.life = prof.life;
          p.size = Math.max(1, Math.round(2 * fk));
          p.grav = 0;
        } else {
          /* Efeito local legado (cura, defesa, veneno…): conserva
             quantidade, cores, subida e gravidade de sempre. */
          var speed = (opts.speed || 2.4) * fk;
          var sp = (0.5 + Math.random() * speed) * 60; // px/quadro → px/s
          p.vx = Math.cos(ang) * sp;
          p.vy = Math.sin(ang) * sp + (opts.up ? -96 * fk : 0);
          p.life = (16 + Math.random() * 14) * 1000 / 60;
          p.size = Math.max(1, Math.round((2 + Math.floor(Math.random() * 3)) * fk));
          p.grav = 216 * fk;
        }
        FX.particles.push(p);
      }
    }
    /* Números flutuantes: o inteiro já contabilizado pelo jogo.
       Físico #FFF1D0, mágico #B8DEFF, recebido #FF9C9C (prioridade),
       cura #9FE8AD com +. Crítico conserva a cor do tipo, ganha
       16 px, peso forte e prefixo CRÍT (o registro diz "Crítico").
       Sobe 24 px; opacidade total nas duas primeiras terças partes
       e fade no terço final. Com movimento reduzido, fica fixo e
       sem fade. Textos informativos (DESVIOU!, NÍVEL!) continuam
       mesmo com os números desligados. */
    var NUMBER_COLORS = { dmg: "#FFF1D0", dmgMagic: "#B8DEFF",
      crit: "#FFF1D0", critMagic: "#B8DEFF", dmgHero: "#FF9C9C",
      heal: "#9FE8AD", mana: "#9FB4C7", poison: "#B7A6D9",
      info: "#E9D9B6", level: "#C9A66B" };
    var NUMBER_KINDS = { dmg: 1, dmgMagic: 1, crit: 1, critMagic: 1,
      dmgHero: 1, heal: 1, mana: 1, poison: 1 };
    function floatText(x, y, text, kind, space, opts) {
      kind = kind || "dmg"; opts = opts || {};
      if (!opts._impactNow && typeof S !== "undefined" && S && S.battle) {
        var fImpactAt = kind === "dmgHero" ? FX.enemyImpactAt
          : (kind === "dmg" || kind === "crit" || kind === "dmgMagic" ||
             kind === "critMagic" || kind === "info") ? FX.heroImpactAt : 0;
        var fWait = fImpactAt - fxNow();
        if (fWait > 16) {
          var seqT = FX.impactSeq;
          setTimeout(function () {
            if (seqT !== FX.impactSeq) return;
            opts._impactNow = true; floatText(x, y, text, kind, space, opts);
          }, fWait);
          return;
        }
      }
      if (typeof document !== "undefined" && document.hidden) return;
      if (NUMBER_KINDS[kind] && !juiceLayerOn("numeros")) return;
      var n;
      if (FX.numbers.length >= MAX_NUMBERS) { // recicla o mais antigo
        n = FX.numbers[0];
        FX.numbers[0] = FX.numbers[FX.numbers.length - 1];
        FX.numbers.pop();
      } else n = FX_NUM_POOL.pop() || {};
      var sp = space || fxSpaceOf(null);
      n.x = x; n.y0 = y; n.text = String(text); n.kind = kind;
      n.space = sp; n.k = fxScaleOf(sp); n.age = 0;
      n.crit = kind === "crit" || kind === "critMagic";
      n.life = opts.life || (n.crit ? 800
        : kind === "level" ? 1500 : kind === "info" ? 900 : 700);
      FX.numbers.push(n);
    }
    function spawnProjectile(kind, from, to) {
      if (prefReduceMotion) return; // sem viagem do projétil: o impacto já foi aplicado
      var pr;
      if (FX.projectiles.length >= MAX_PROJECTILES) {
        pr = FX.projectiles[0];
        FX.projectiles[0] = FX.projectiles[FX.projectiles.length - 1];
        FX.projectiles.pop();
      } else pr = FX_PROJ_POOL.pop() || {};
      pr.kind = kind; pr.x0 = from.x; pr.y0 = from.y;
      pr.x1 = to.x; pr.y1 = to.y; pr.t = 0; pr.dur = 15;
      FX.projectiles.push(pr);
    }
    function battleEnemyPos() {
      var b = S && S.battle;
      /* Fase 2: a distância também se vê — o inimigo do Capítulo II
         fica mais longe conforme 0/1/2 (só apresentação). */
      var dx = b && b.chapter === 2 ? b.distance * 34 : 0;
      return { x: 240 + dx, y: b && b.isBoss ? 92 : 102 };
    }
    function battleHeroPos() { return { x: 72, y: 246 }; }
    function exploreHeroPos() { return { x: S.px * TILE + 8, y: S.py * TILE + 6 }; }
    /* Coreografia de cura (Luz Restauradora, poções): partículas que
       sobem + número de cura em texto. Só apresentação. */
    function presentHeal(amount, isMp) {
      var pos = S.battle ? battleHeroPos() : exploreHeroPos();
      feedback("pequeno", pos, { noShake: true, noFlash: true, colors: ["#93A478", "#C9A66B"], count: 7, up: true });
      if (amount !== null && amount !== undefined)
        floatText(pos.x, pos.y - (S.battle ? 42 : 18), "+" + amount + (isMp ? " MP" : " HP"), isMp ? "mana" : "heal");
      if (S.battle) S.battle.healT = 14;
    }
    /* Relógio de apresentação em primeiro plano: partículas,
       números, squash, flash e trauma avançam também durante o
       hit-stop (a pose e a coreografia é que seguram). */
    function updateFxPresentation(dtMs) {
      var i, p;
      for (i = FX.particles.length - 1; i >= 0; i--) {
        p = FX.particles[i];
        p.age += dtMs;
        if (p.age >= p.life) {
          FX.particles[i] = FX.particles[FX.particles.length - 1];
          FX.particles.pop(); FX_PART_POOL.push(p);
          continue;
        }
        p.x += p.vx * dtMs / 1000;
        p.y += p.vy * dtMs / 1000;
        if (p.grav) {
          p.vy += p.grav * dtMs / 1000;
          p.vx *= Math.pow(0.96, dtMs / 16.667);
        }
      }
      for (i = FX.numbers.length - 1; i >= 0; i--) {
        var n = FX.numbers[i];
        n.age += dtMs;
        if (n.age >= n.life) {
          FX.numbers[i] = FX.numbers[FX.numbers.length - 1];
          FX.numbers.pop(); FX_NUM_POOL.push(n);
        }
      }
      updateLuaFx(dtMs);
      var now = fxNow();
      FX.squash.forEach(function (e, k) { if (now - e.start >= e.dur) FX.squash.delete(k); });
      FX.flash.forEach(function (e, k) { if (now - e.start >= e.dur) FX.flash.delete(k); });
      if (FX.trauma > 0) FX.trauma = Math.max(0, FX.trauma - 1.25 * dtMs / 1000);
      computeShake();
    }
    /* Projéteis são coreografia: avançam no passo fixo da
       simulação, segurados pelo hit-stop junto com a pose. */
    function updateProjectiles() {
      for (var i = FX.projectiles.length - 1; i >= 0; i--) {
        var pr = FX.projectiles[i]; pr.t++;
        if (pr.kind === "fire" && pr.t % 2 === 0) {
          var prg = pr.t / pr.dur;
          spawnParticles(pr.x0 + (pr.x1 - pr.x0) * prg, pr.y0 + (pr.y1 - pr.y0) * prg - Math.sin(prg * Math.PI) * 26,
            { colors: ["#ff9a3c", "#C9A66B"], count: 1 }, null, FEEDBACK_TIERS.pequeno);
        }
        if (pr.t >= pr.dur) { // chegada: só faíscas visuais, nenhum efeito de jogo
          spawnParticles(pr.x1, pr.y1, { colors: ["#ff9a3c", "#C9A66B", "#e33f2e"], count: 5 }, null, FEEDBACK_TIERS.pequeno);
          FX.projectiles[i] = FX.projectiles[FX.projectiles.length - 1];
          FX.projectiles.pop(); FX_PROJ_POOL.push(pr);
        }
      }
    }
    /* Partículas em lote por cor, retângulos simples, sem filtro
       por partícula. Na arena tremem com ela; números não. */
    function drawFxParticles(scene) {
      var colors = [], i, p;
      for (i = 0; i < FX.particles.length; i++) {
        p = FX.particles[i];
        if ((p.space || "battle") !== scene) continue;
        if (colors.indexOf(p.color) < 0) colors.push(p.color);
      }
      for (var c = 0; c < colors.length; c++) {
        ctx.fillStyle = colors[c];
        for (i = 0; i < FX.particles.length; i++) {
          p = FX.particles[i];
          if ((p.space || "battle") !== scene || p.color !== colors[c]) continue;
          if (scene === "explore" && !rectVisible(p.x, p.y, p.size, p.size, 24)) continue;
          ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
          ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;
    }
    function drawFxProjectiles() {
      for (var i = 0; i < FX.projectiles.length; i++) {
        var pr = FX.projectiles[i], t = pr.t / pr.dur;
        var x = pr.x0 + (pr.x1 - pr.x0) * t, y = pr.y0 + (pr.y1 - pr.y0) * t - Math.sin(t * Math.PI) * 26;
        if (pr.kind === "fire") {
          ctx.fillStyle = "#e33f2e"; ctx.fillRect(Math.round(x) - 6, Math.round(y) - 6, 12, 12);
          ctx.fillStyle = "#ff9a3c"; ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        }
      }
    }

    /* ============================================================
       Lua Sangrenta — efeitos PixelFX reimplementados por código
       (aprovado por Christyan em 2026-12-17). O gerador
       PixelGridMaker/pixelfx (MIT) é só referência de paleta,
       seed e timing; nenhum sprite sheet entra no jogo. Receitas:
       shadow/eclipse (coroa carmesim, ~2,2 s), projectiles/flare
       (sinal do entardecer, 1,6 s), weather/fog (névoa baixa no
       pool ambiental, módulo 10), spawn/spawn-portal (fenda,
       0,9 s), spawn/summon-rise (círculo do Golem, 1,4 s),
       arcane/arcane-beam (olhar do Vigia, 0,45 s),
       melee/claw-swipe (garrada, 0,42 s), impacts/ground-slam
       (pesado do Golem, poeira tingida de carmesim, 0,7 s),
       nature/toxic-puddle (poça visual fases 2–3, estática),
       pickups/loot-beam (pilar do drop, 1,2 s),
       weather/god-rays (amanhecer, 2,4 s). Rampa blood corrigida:
       sem verde nem cinza — #2A0E16 #7E1B2A #C1273B #E33F2E
       #FF9A8A, núcleo marfim só sem reduzir flashes.
       Só apresentação local: nenhum dado novo no protocolo coop,
       nenhuma regra/balanceamento muda. Reduzir movimento corta
       os efeitos de movimento; eclipse e raios viram presença
       estática curta. Pool fixo de 24, sem alocação por quadro.
       ============================================================ */
    var LUA_FX_RECIPES = {
      eclipse: 2200, flare: 1600, portal: 900, summon: 1400,
      beam: 450, claw: 420, slam: 700, lootbeam: 1200, godrays: 2400,
      dissolve: 800
    };
    var LUA_FX = [], LUA_FX_POOL = [];
    for (var lfi = 0; lfi < 24; lfi++)
      LUA_FX_POOL.push({ kind: "", x: 0, y: 0, x2: 0, y2: 0, age: 0, life: 1, space: "battle", seed: 0 });
    function spawnLuaFx(kind, x, y, space, x2, y2) {
      var life = LUA_FX_RECIPES[kind];
      if (!life || !juiceLayerOn("particulas")) return;
      if (prefReduceMotion && kind !== "eclipse" && kind !== "godrays") return;
      if (LUA_FX.length >= 24) { var old = LUA_FX.shift(); LUA_FX_POOL.push(old); }
      var e = LUA_FX_POOL.pop();
      e.kind = kind; e.x = x; e.y = y; e.x2 = x2 || x; e.y2 = y2 || y;
      /* r159 matriz: Reduzir Flashes encurta flare/raio/pilar */
      if (prefReduceFlash && (kind === "flare" || kind === "beam" || kind === "lootbeam"))
        life = Math.min(life, 300);
      e.age = 0; e.life = prefReduceMotion ? Math.min(life, 900) : life;
      e.space = space || fxSpaceOf(null); e.seed = (FX.emitSeq++ * 0.61803) % 1;
      LUA_FX.push(e);
    }
    function updateLuaFx(dtMs) {
      for (var i = LUA_FX.length - 1; i >= 0; i--) {
        LUA_FX[i].age += dtMs;
        if (LUA_FX[i].age >= LUA_FX[i].life) {
          var e = LUA_FX[i]; LUA_FX[i] = LUA_FX[LUA_FX.length - 1];
          LUA_FX.pop(); LUA_FX_POOL.push(e);
        }
      }
    }
    function luaFxHash(seed, i) {
      var v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
      return v - Math.floor(v);
    }
    /* Poça de sangue visual (nature/toxic-puddle): presença
       estática sob o Golem nas fases 2–3, bolhas lentas; com
       movimento reduzido, só a poça. Não é zona de dano. */
    function drawLuaPuddle(x, y, w) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#4A1420";
      ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#7E1B2A";
      ctx.beginPath(); ctx.ellipse(x, y - 1, w * 0.72, w * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      if (!prefReduceMotion) {
        ctx.fillStyle = "#C1273B";
        for (var i = 0; i < 5; i++) {
          var bx = x + (luaFxHash(i, 3) - 0.5) * w * 1.3;
          var by = y - 1 - ((tick / 6 + i * 7) % 5);
          ctx.globalAlpha = 0.35 + 0.3 * Math.sin(tick / 9 + i * 2);
          ctx.fillRect(Math.round(bx), Math.round(by), 2, 2);
        }
      }
      ctx.restore();
    }
    function drawLuaFx(scene) {
      for (var n = 0; n < LUA_FX.length; n++) {
        var e = LUA_FX[n];
        if (e.space !== scene) continue;
        var t = Math.min(1, e.age / e.life);
        var fade = Math.min(1, t * 6, (1 - t) * 3);
        if (fade <= 0) continue;
        var flashK = prefReduceFlash ? 0.55 : 1;
        ctx.save();
        /* Exploração: mundo ampliado ~2x na tela; escala o efeito
           para o mesmo tamanho visual da arena (480 lógicos). */
        if (scene === "explore") {
          var ek = fxScaleOf("explore");
          ctx.translate(e.x, e.y); ctx.scale(ek, ek); ctx.translate(-e.x, -e.y);
        }
        if (e.kind === "eclipse") {
          // disco negro com coroa carmesim respirando (energia, não chama)
          var r = (scene === "battle" ? 30 : 27) * (0.7 + 0.3 * Math.min(1, t * 3));
          var pulse = prefReduceMotion ? 0 : Math.sin(tick / 14) * 1.5;
          ctx.globalAlpha = 0.35 * fade * flashK;
          ctx.fillStyle = "#C1273B";
          ctx.beginPath(); ctx.arc(e.x, e.y, r + 5 + pulse, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.8 * fade;
          ctx.fillStyle = "#E33F2E";
          ctx.beginPath(); ctx.arc(e.x, e.y, r + 2, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = fade;
          ctx.fillStyle = "#16060C";
          ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#C1273B";
          ctx.fillRect(Math.round(e.x - 1), Math.round(e.y + r), 2, Math.round(r * 0.5 * t));
        } else if (e.kind === "flare") {
          // sinal vermelho subindo e pairando sobre o herói
          var fy = e.y - 46 * Math.min(1, t * 2.2) + (prefReduceMotion ? 0 : Math.sin(tick / 10) * 1.5);
          ctx.globalAlpha = 0.3 * fade * flashK;
          ctx.fillStyle = "#C1273B";
          ctx.beginPath(); ctx.arc(e.x, fy, 7, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = fade;
          ctx.fillStyle = "#E33F2E"; ctx.fillRect(Math.round(e.x - 2), Math.round(fy - 2), 4, 4);
          ctx.fillStyle = prefReduceFlash ? "#FF9A8A" : "#FFF1D0";
          ctx.fillRect(Math.round(e.x - 1), Math.round(fy - 1), 2, 2);
          ctx.globalAlpha = 0.5 * fade;
          ctx.fillStyle = "#C1273B";
          for (var fi = 0; fi < 4; fi++)
            ctx.fillRect(Math.round(e.x + (luaFxHash(e.seed, fi) - 0.5) * 6),
              Math.round(fy + 4 + ((e.age / 40 + fi * 5) % 14)), 1, 2);
        } else if (e.kind === "portal" || e.kind === "summon") {
          // fenda no chão / círculo de runas: anel que abre, fagulhas sobem
          var big = e.kind === "summon";
          var rw = (big ? 64 : 40) * Math.min(1, t * 2.5);
          ctx.globalAlpha = 0.55 * fade;
          ctx.fillStyle = "#2A0E16";
          ctx.beginPath(); ctx.ellipse(e.x, e.y, rw, rw * 0.26, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 0.9 * fade * flashK;
          ctx.strokeStyle = "#C1273B"; ctx.lineWidth = big ? 3 : 2;
          ctx.beginPath(); ctx.ellipse(e.x, e.y, rw, rw * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
          if (big) { // marcas do círculo, sem glifo de fonte externa
            ctx.fillStyle = "#E33F2E";
            for (var ri = 0; ri < 8; ri++) {
              var ra = ri / 8 * Math.PI * 2 + (prefReduceMotion ? 0 : tick / 90);
              ctx.fillRect(Math.round(e.x + Math.cos(ra) * rw - 1),
                Math.round(e.y + Math.sin(ra) * rw * 0.26 - 1), 3, 3);
            }
          }
          ctx.fillStyle = "#E33F2E";
          for (var pi = 0; pi < (big ? 12 : 8); pi++) {
            var px = e.x + (luaFxHash(e.seed, pi) - 0.5) * rw * 1.6;
            var py = e.y - ((e.age / 9 + pi * 11) % (big ? 64 : 40));
            ctx.globalAlpha = fade * (1 - (e.y - py) / (big ? 70 : 46));
            ctx.fillRect(Math.round(px), Math.round(py), 2, 3);
          }
        } else if (e.kind === "beam") {
          // raio do olhar: núcleo claro dentro de corpo carmesim com halo
          var grow = Math.min(1, t * 4);
          var bx2 = e.x + (e.x2 - e.x) * grow, by2 = e.y + (e.y2 - e.y) * grow;
          ctx.lineCap = "round";
          ctx.globalAlpha = 0.3 * fade * flashK;
          ctx.strokeStyle = "#C1273B"; ctx.lineWidth = 11;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(bx2, by2); ctx.stroke();
          ctx.globalAlpha = 0.9 * fade;
          ctx.strokeStyle = "#E33F2E"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(bx2, by2); ctx.stroke();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = prefReduceFlash ? "#FF9A8A" : "#FFF1D0"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(bx2, by2); ctx.stroke();
        } else if (e.kind === "claw") {
          // três marcas de garra esfriando de claro a carmesim
          for (var ci = 0; ci < 3; ci++) {
            var off = (ci - 1) * 13, len = 44 * Math.min(1, t * 3);
            ctx.globalAlpha = fade * flashK;
            ctx.strokeStyle = t < 0.35 && !prefReduceFlash ? "#FFF1D0" : "#C1273B";
            ctx.lineWidth = 4 - Math.abs(ci - 1);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(e.x + off - len * 0.3, e.y - len * 0.55);
            ctx.lineTo(e.x + off + len * 0.3, e.y + len * 0.55);
            ctx.stroke();
          }
        } else if (e.kind === "slam") {
          // chão rachando + onda de choque + poeira tingida de carmesim
          var sw = 18 + 62 * t;
          ctx.globalAlpha = 0.8 * fade;
          ctx.strokeStyle = "#2A0E16"; ctx.lineWidth = 3;
          for (var si = 0; si < 6; si++) {
            var sa = si / 6 * Math.PI * 2 + e.seed;
            ctx.beginPath(); ctx.moveTo(e.x, e.y);
            ctx.lineTo(e.x + Math.cos(sa) * sw, e.y + Math.sin(sa) * sw * 0.3);
            ctx.stroke();
          }
          ctx.globalAlpha = 0.6 * fade * flashK;
          ctx.strokeStyle = "#C1273B"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(e.x, e.y, sw, sw * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#7E1B2A";
          for (var di = 0; di < 10; di++) {
            var dx = e.x + (luaFxHash(e.seed, di) - 0.5) * sw * 1.7;
            var dy = e.y - Math.sin(Math.min(1, t * 1.6) * Math.PI) * (8 + luaFxHash(e.seed, di + 9) * 20);
            ctx.globalAlpha = 0.5 * fade;
            ctx.beginPath(); ctx.arc(dx, dy, 3 + luaFxHash(e.seed, di + 4) * 4, 0, Math.PI * 2); ctx.fill();
          }
        } else if (e.kind === "lootbeam") {
          // pilar de luz do drop: corpo dourado-carmesim com motes subindo
          var lh = 92 * Math.min(1, t * 2.5);
          ctx.globalAlpha = 0.28 * fade * flashK;
          ctx.fillStyle = "#C1273B"; ctx.fillRect(e.x - 9, e.y - lh, 18, lh);
          ctx.globalAlpha = 0.75 * fade;
          ctx.fillStyle = "#E8C476"; ctx.fillRect(e.x - 3, e.y - lh, 6, lh);
          ctx.fillStyle = "#FFF1D0";
          for (var mi = 0; mi < 6; mi++) {
            var my = e.y - ((e.age / 8 + mi * 15) % Math.max(10, lh));
            ctx.globalAlpha = fade * 0.8;
            ctx.fillRect(Math.round(e.x + (luaFxHash(e.seed, mi) - 0.5) * 14), Math.round(my), 2, 2);
          }
        } else if (e.kind === "dissolve") {
          // SpriteJuice pixel dissolve (referência): o corpo vira
          // quadrados carmesim que sobem e somem, por cima da pose
          for (var qi = 0; qi < 26; qi++) {
            var qx = e.x + (luaFxHash(e.seed, qi) - 0.5) * 72;
            var qy = e.y - luaFxHash(e.seed, qi + 31) * 84 - t * 34;
            ctx.globalAlpha = fade * (1 - t * luaFxHash(e.seed, qi + 7));
            ctx.fillStyle = qi % 3 ? "#C1273B" : "#FF9A8A";
            var qs = 3 + Math.floor(luaFxHash(e.seed, qi + 13) * 4);
            ctx.fillRect(Math.round(qx), Math.round(qy), qs, qs);
          }
        } else if (e.kind === "godrays") {
          // feixes dourados do amanhecer dissolvendo a lua
          var gw = scene === "battle" ? 480 : 220;
          for (var gi = 0; gi < 5; gi++) {
            var gx = e.x - gw / 2 + gi * gw / 4 + (prefReduceMotion ? 0 : Math.sin(tick / 40 + gi) * 3);
            ctx.globalAlpha = 0.13 * fade * flashK;
            ctx.fillStyle = "#F2C063";
            ctx.beginPath();
            ctx.moveTo(gx, e.y - 130); ctx.lineTo(gx + 16, e.y - 130);
            ctx.lineTo(gx + 42, e.y + 30); ctx.lineTo(gx + 8, e.y + 30);
            ctx.closePath(); ctx.fill();
          }
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    /* Números projetados na câmera base, fora da transformação de
       impacto: 12 px lógicos (16 no crítico), contorno escuro. */
    function drawFxNumbers(scene) {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (var i = 0; i < FX.numbers.length; i++) {
        var n = FX.numbers[i];
        if ((n.space || "battle") !== scene) continue;
        if (scene === "explore" && !rectVisible(n.x, n.y0, 1, 1, 48)) continue;
        var prog = Math.min(1, n.age / n.life);
        var nk = n.k || 1;
        var y = n.y0 - (prefReduceMotion ? 0 : 24 * nk * prog);
        var a = prefReduceMotion ? 1 : Math.min(1, 3 * (1 - prog));
        if (n.kind === "info" || n.kind === "level")
          a = Math.min(a, n.age / 100);
        ctx.globalAlpha = Math.max(0, a);
        var size = (n.crit ? 16
          : n.kind === "level" ? 18 : n.kind === "info" ? 14 : 12) * nk;
        if (scene === "explore") {
          hiTexts.push({ txt: n.crit ? "CRÍT " + n.text : n.text, x: n.x, y: y,
            size: size / 2, fill: NUMBER_COLORS[n.kind] || "#FFF1D0",
            alpha: Math.max(0, a), font: "'VT323', monospace" });
          continue;
        }
        ctx.font = "bold " + size + "px 'VT323', monospace";
        ctx.lineWidth = Math.max(1, Math.round(nk));
        ctx.strokeStyle = "rgba(0,0,0,.85)";
        var txt = n.crit ? "CRÍT " + n.text : n.text;
        ctx.strokeText(txt, n.x, y);
        ctx.fillStyle = NUMBER_COLORS[n.kind] || "#FFF1D0";
        ctx.fillText(txt, n.x, y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    }
    /* Telegraph de ataque grande: consome {nomeAtaque, total,
       restante, estado} publicado pelo resolvedor (Fase 5 fornece
       os dados). Sem metadados, só a intenção nativa aparece.
       Contagem e estado avançam só por publicação do resolvedor,
       sem temporizador visual. Com os cadeados desligados, o
       texto permanece. */
    function juiceTelegraph(carga) {
      if (!carga || typeof carga.total !== "number" || !carga.nomeAtaque) return null;
      var total = Math.max(1, Math.min(3, Math.round(carga.total)));
      var restante = Math.max(0, Math.min(total, Math.round(carga.restante || 0)));
      if (carga.estado === "interrompido" || carga.estado === "Interrompido")
        return { texto: "Interrompido: " + carga.nomeAtaque, cadeados: [] };
      var rotulo = (carga.estado === "pronto" || carga.estado === "Pronto") &&
        restante === 0 ? "Pronto" : "Preparando";
      var locks = [];
      if (juiceLayerOn("cadeados"))
        for (var i = 0; i < total; i++) locks.push(i < restante ? "fechado" : "aberto");
      return { texto: rotulo + ": " + carga.nomeAtaque + " · " + restante + "/" + total,
        cadeados: locks };
    }
    function juiceLockSvg(fechado) {
      var cor = fechado ? "#E8C476" : "#8B93A1";
      var arco = fechado
        ? "M3.5 6V4.6a2.5 2.5 0 0 1 5 0V6"
        : "M3.5 6V4.6a2.5 2.5 0 0 1 4.9-.7";
      return '<svg class="lock-ico" viewBox="0 0 12 14" aria-hidden="true">' +
        '<path d="' + arco + '" fill="none" stroke="' + cor + '" stroke-width="1.6"/>' +
        '<rect x="2" y="6" width="8" height="6.4" rx="1.2" fill="' + cor + '"/>' +
        '<circle cx="6" cy="9.2" r="1.1" fill="#101820"/></svg>';
    }
    /* Descarte da apresentação transitória (skip, aba oculta,
       entrada de batalha): nenhum efeito pendente é reproduzido. */
    function fxClearTransient() {
      FX.trauma = 0; FX.shakeX = 0; FX.shakeY = 0; FX.shakeEnd = 0;
      FX.hitStopUntil = 0;
      juiceClearParticles();
      FX.numbers.length = 0; FX.projectiles.length = 0;
      FX.squash.clear(); FX.flash.clear();
      FX.closing = null; FX.pendingCelebration = null;
      FX.transition = null; FX.heroImpactAt = 0; FX.enemyImpactAt = 0;
      FX.impactSeq++; // impactos agendados são descartados
      if (typeof S !== "undefined" && S && S.battle) {
        S.battle.pAnim = null; S.battle.eAnim = null;
        if (S.battle._enterLock) {
          S.battle._enterLock = false;
          if (S.battle._enterTimer) {
            clearTimeout(S.battle._enterTimer); S.battle._enterTimer = null;
          }
          /* busy da trava de entrada cai aqui; se um turno já
             assumiu (busy com _release), quem libera é ele. */
          if (!S.battle._release) S.battle.busy = false;
        }
      }
    }
    /* --- Gramática do golpe: antecipação → execução → impacto →
       reação → recuperação. O atacante recua e carrega (~300 ms,
       r84 playtest item 4: 170 ms era rápido demais para ler o
       telegraph), avança rápido e o impacto (flash/partículas/
       número/som) só dispara no contato; depois volta à posição
       com respiro. O inimigo só começa depois da recuperação do
       herói, para os turnos se lerem em sequência, não
       sobrepostos. Timings em ticks do passo fixo (60 Hz);
       impacto agendado em ms. Reduzir Movimento: sem animação e
       impacto imediato, como antes. */
    var WINDUP_MS = 340, ENEMY_DELAY_MS = 560;
    function heroAttackAnim(amp) {
      var b = S && S.battle; if (!b) return;
      if (prefReduceMotion) { b.pLunge = 0; FX.heroImpactAt = 0; return; }
      b.pAnim = { t: 0, amp: amp || 26 };
      FX.lastHeroAnimAt = fxNow();
      FX.heroImpactAt = FX.lastHeroAnimAt + WINDUP_MS + 80;
    }
    function enemyAttackAnim(amp) {
      var b = S && S.battle; if (!b) return;
      if (prefReduceMotion) { b.eLunge = 0; FX.enemyImpactAt = 0; return; }
      var now = fxNow();
      var delay = Math.max(0, ENEMY_DELAY_MS - (now - FX.lastHeroAnimAt));
      if (now - FX.lastHeroAnimAt > 2000) delay = 0; // sem golpe do herói neste turno
      b.eAnim = { t: -Math.round(delay / (1000 / 60)), amp: amp || -18 };
      FX.enemyImpactAt = now + delay + WINDUP_MS + 80;
    }
    /* Curva da pose: recuo (antecipação) → avanço (execução) →
       retorno (recuperação), com easing em cada trecho. */
    function attackPoseOffset(anim, recoil) {
      if (!anim || anim.t < 0) return 0;
      var t = anim.t, amp = anim.amp;
      function easeOut(x) { return 1 - (1 - x) * (1 - x); }
      function easeIn(x) { return x * x; }
      if (t < 20) return recoil * easeOut(t / 20);              // antecipação 333 ms
      if (t < 25) return recoil + (amp - recoil) * easeIn((t - 20) / 5); // execução
      if (t < 50) return amp * (1 - easeOut((t - 25) / 25));    // recuperação
      return 0;
    }
    function stepAttackAnims(b) {
      if (!b) return;
      if (b.pAnim) {
        b.pAnim.t++;
        b.pLunge = attackPoseOffset(b.pAnim, -8); // recuo curto: herói vive perto da borda em retrato
        if (b.pAnim.t >= 50) { b.pAnim = null; b.pLunge = 0; }
      }
      if (b.eAnim) {
        b.eAnim.t++;
        b.eLunge = attackPoseOffset(b.eAnim, 12);
        if (b.eAnim.t >= 50) { b.eAnim = null; b.eLunge = 0; }
      }
    }
    /* --- Transição de batalha: véu de carvão com faixas de bronze
       (letterbox) e o nome do encontro surgindo em Cinzel, sem
       clarão. Entrada cobre a troca de cena; saída dá respiro
       (vitória/fuga/derrota) antes do mapa reassumir. Reduzir
       Movimento: só fade curto, sem faixas nem deslocamento.
       Skip e aba oculta descartam na hora. */
    function battleTransition(kind, title, sub, dur) {
      if (typeof document !== "undefined" && document.hidden) return;
      FX.transition = { kind: kind, title: title || "", sub: sub || "",
        start: fxNow(), dur: prefReduceMotion ? Math.min(220, dur) : dur };
    }
    function drawBattleTransition() {
      var tr = FX.transition; if (!tr) return;
      var now = fxNow(), p = (now - tr.start) / tr.dur;
      if (p >= 1) { FX.transition = null; return; }
      var W = canvas.width, H = canvas.height;
      function clamp01(x) { return Math.max(0, Math.min(1, x)); }
      function easeOut(x) { x = clamp01(x); return 1 - (1 - x) * (1 - x); }
      var veil, band, titleA;
      if (tr.kind === "enter") {
        veil = 0.94 * (1 - easeOut(p));
        band = (1 - easeOut(p)) * H * 0.16;
        titleA = Math.min(easeOut(p / 0.35), 1 - easeOut((p - 0.62) / 0.38));
      } else if (tr.kind === "derrota") {
        veil = 0.92 * easeOut(p);
        band = easeOut(p) * H * 0.16;
        titleA = easeOut(p / 0.4);
      } else { /* vitoria / fuga: respiro que sobe e dissipa */
        veil = 0.62 * Math.sin(Math.PI * clamp01(p));
        band = Math.sin(Math.PI * clamp01(p)) * H * 0.10;
        titleA = Math.min(easeOut(p / 0.3), 1 - easeOut((p - 0.6) / 0.4));
      }
      if (prefReduceMotion) { band = 0; veil = Math.min(veil, 0.85); }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "rgba(10,11,14," + veil.toFixed(3) + ")";
      ctx.fillRect(0, 0, W, H);
      if (band > 1) {
        ctx.fillStyle = "#0A0B0E";
        ctx.fillRect(0, 0, W, band); ctx.fillRect(0, H - band, W, band);
        ctx.fillStyle = "rgba(201,166,107," + (0.85 * titleA).toFixed(3) + ")";
        ctx.fillRect(0, band - 2, W, 2); ctx.fillRect(0, H - band, W, 2);
      }
      if (tr.title && titleA > 0.01) {
        var rise = prefReduceMotion ? 0 : (1 - easeOut(p / 0.4)) * H * 0.02;
        var cy = H * 0.42 + rise;
        ctx.globalAlpha = clamp01(titleA);
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var size = Math.max(20, Math.min(44, W * 0.062));
        ctx.font = "700 " + size + "px Cinzel, 'Times New Roman', serif";
        ctx.shadowColor = "rgba(0,0,0,.9)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
        ctx.fillStyle = tr.kind === "derrota" ? "#E09AA0" : "#E9D9B6";
        ctx.fillText(tr.title, W / 2, cy, W * 0.92);
        var ruleW = Math.min(W * 0.34, ctx.measureText(tr.title).width * 0.8 + 40);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#C9A66B";
        ctx.fillRect(W / 2 - ruleW / 2, cy + size * 0.72, ruleW, 2);
        ctx.fillRect(W / 2 - 3, cy + size * 0.72 - 2, 6, 6); // losango central
        if (tr.sub) {
          ctx.font = "600 " + Math.max(11, size * 0.36) + "px Cinzel, 'Times New Roman', serif";
          ctx.fillStyle = "#C9A66B";
          ctx.fillText(tr.sub, W / 2, cy + size * 1.25, W * 0.92);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    function juiceEnterBattle() {
      fxClearTransient();
      if (typeof battleCamSnap === "function") battleCamSnap();
      var b = S && S.battle;
      if (!b) return;
      var nome = (typeof foeName === "function" ? foeName(b) : b.enemy.name) || "";
      var dur = b.isBoss ? 1200 : 950;
      battleTransition("enter", nome.toUpperCase(),
        b.isBoss ? "— CHEFE —" : b.elite ? "— ELITE —" : "", dur);
      /* Trava de entrada: comandos e Aperto só começam quando o
         véu já abriu; skip libera na hora (ver skipPresentation). */
      b.busy = true; b._enterLock = true;
      var unlockMs = prefReduceMotion ? 120 : dur - 220;
      b._enterTimer = setTimeout(function () {
        if (S.battle !== b || !b._enterLock) return;
        b._enterLock = false; b.busy = false;
        if (typeof renderPanel === "function") renderPanel();
      }, unlockMs);
    }
    function juiceExitBattle() {
      FX.trauma = 0; FX.shakeX = 0; FX.shakeY = 0; FX.shakeEnd = 0;
      FX.hitStopUntil = 0;
    }
    /* Pular animação (botão e tecla P): conclui a sequência visual
       corrente pelo caminho de skip existente e descarta efeitos
       temporários. Não gasta nem repete ação nenhuma — se o turno
       inimigo só aguardava a pausa visual, ele é concluído uma
       única vez (a liberação é idempotente, ver enemyTurn). */
    function skipPresentation() {
      fxClearTransient();
      if (typeof S !== "undefined" && S && S.battle) {
        var b = S.battle;
        b.pLunge = 0; b.eLunge = 0; b.pLungeT = 0; b.eLungeT = 0;
        b.pAnim = null; b.eAnim = null;
        b.slashT = 0; b.stormT = 0; b.eSquashT = 0; b.pSquashT = 0;
        if (b._enterLock) {
          b._enterLock = false; b.busy = false;
          if (b._enterTimer) { clearTimeout(b._enterTimer); b._enterTimer = null; }
          if (typeof renderPanel === "function") renderPanel();
        }
        if (b.busy && b._release) b._release();
      }
    }
    /* Aba em segundo plano: conclui e descarta a apresentação
       transitória, suprime novas emissões enquanto oculta e, na
       volta, reinicia a amostragem de tempo sem reproduzir
       impactos acumulados. Commits, prazos e a política nativa de
       turnos são preservados. */
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        fxClearTransient();
        if (typeof clearHeldInput === "function") clearHeldInput();
        return;
      }
      FX.lastFrameMs = 0;
      if (typeof simAcc !== "undefined") simAcc = 0;
      if (typeof S !== "undefined" && S && S.battle && S.battle.busy &&
          S.battle._release && Date.now() >= (S.battle._releaseAt || 0))
        S.battle._release();
    });
    try {
      window.__ALDENOR_FX__ = {
        feedback: feedback, fx: FX, tiers: FEEDBACK_TIERS, skip: skipPresentation,
        spawnLuaFx: spawnLuaFx, luaFx: LUA_FX, luaRecipes: LUA_FX_RECIPES,
        setReduceMotion: setReduceMotion, setReduceFlash: setReduceFlash,
        prefs: function () { return { reduceMotion: prefReduceMotion, reduceFlash: prefReduceFlash }; }
      };
      window.__ALDENOR_JUICE__ = {
        profiles: JUICE_PROFILES, layers: JUICE_LAYERS,
        prefs: function () { return Object.assign({}, juicePrefs); },
        setPref: setJuicePref, layerOn: juiceLayerOn,
        shakeOffset: juiceShakeOffset, shakeGain: juiceShakeGain,
        squashOf: juiceSquashOf, flashOf: juiceFlashOf,
        particleCap: fxParticleCap, emitCap: fxEmitCap,
        particleStats: function () {
          return { active: FX.particles.length, free: FX_PART_POOL.length,
            budget: FX.emitBudget, cap: fxParticleCap(), emitCap: fxEmitCap() };
        },
        telegraph: juiceTelegraph, pitch: juicePitch,
        transition: function () { return FX.transition; },
        battleTransition: battleTransition,
        enterBattle: juiceEnterBattle, exitBattle: juiceExitBattle
      };
    } catch (e) {}

