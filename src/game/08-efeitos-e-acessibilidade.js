    /*Capítulo II · Fase 3 do roadmap — JUICE (perfil Hade*/
    /*Perfis por evento confirmado (tabela da especificaçã*/
    var JUICE_PROFILES = {
      basico:     { trauma: 0.40, hitStop: 50,  squash: 0.12, flash: 80,  count: 12, life: 300, window: 200 },
      critico:    { trauma: 0.70, hitStop: 110, squash: 0.20, flash: 100, count: 20, life: 400, window: 300 },
      habilidade: { trauma: 0.40, hitStop: 60,  squash: 0.16, flash: 90,  count: 16, life: 350, window: 200 },
      inimigo:    { trauma: 0.40, hitStop: 50,  squash: 0.14, flash: 80,  count: 12, life: 300, window: 200 },
      derrota:    { trauma: 0.70, hitStop: 110, squash: 0.18, flash: 100, count: 20, life: 400, window: 300 },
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
      grande:  { trauma: 0.75, hitStop: 110, window: 300 },
      large:   { trauma: 0.75, hitStop: 110, window: 300 }
    };
    var MAX_PARTICLES = 240, MAX_NUMBERS = 12, MAX_PROJECTILES = 4;
    /*Textos da exploração em alta resolução: o mundo é de*/
    var hiTexts = [];
    var FX = {
      trauma: 0, hitStopStart: 0, hitStopUntil: 0,
      shakeX: 0, shakeY: 0, shakeStart: 0, shakeEnd: 0, shakeGain0: 0,
      particles: [], numbers: [], projectiles: [], lastFrameMs: 0,
      emitBudget: 40, emitSeq: 0, closing: null, pendingCelebration: null,
      /* 3.5 gamefeel: transição de entrada/saída da batalha e gramática do golpe (antecipação → impacto → */
      transition: null, heroImpactAt: 0, enemyImpactAt: 0,
      lastHeroAnimAt: 0, impactSeq: 0,
      squash: new Map(), flash: new Map()
    };
    /*Pool pré-alocado de 240 slots: nenhuma alocação por */
    var FX_PART_POOL = [], FX_NUM_POOL = [], FX_PROJ_POOL = [];
    for (var fxi = 0; fxi < MAX_PARTICLES; fxi++)
      FX_PART_POOL.push({ x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 2,
        color: "#E9D9B6", space: "battle", k: 1, grav: 0 });
    function fxPortraitMobile() {
      return typeof CAM !== "undefined" && !!CAM.portrait;
    }
    function fxParticleCap() { return fxPortraitMobile() ? 120 : 240; }
    function fxEmitCap() { return fxPortraitMobile() ? 20 : 40; }

    /*--- Acessibilidade: reduzir movimento / reduzir flas*/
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
    var prefVibracao = true;
    try { prefVibracao = window.localStorage.getItem("aldenor.a11y.vibracao") !== "0"; } catch (e) {}
    function setVibracao(v) {
      prefVibracao = !!v;
      try { window.localStorage.setItem("aldenor.a11y.vibracao", prefVibracao ? "1" : "0"); } catch (e) {}
    }
    var HAPTIC_PATTERNS = { basico: 10, habilidade: 14, critico: [18, 40, 24], inimigo: 28, derrota: [30, 60, 30] };
    function hapticImpact(profile) {
      if (!prefVibracao || prefReduceMotion || !HAPTIC_PATTERNS[profile]) return;
      try { navigator.vibrate(HAPTIC_PATTERNS[profile]); } catch (e) {}
    }
    function setPixelLight(v) {
      prefPixelLight = !!v;
      try { window.localStorage.setItem("aldenor.luz.aprimorada", prefPixelLight ? "1" : "0"); } catch (e) {}
    }
    /* Fase 5: desativar o aperto cronometrado (acessibilidade) prevalece sobre a opção da campanha e remove */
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
      try { document.body.classList.toggle("reduce-flash", prefReduceFlash); } catch (e) {}
      if (prefReduceFlash) FX.flash.clear();
      a11yStorePrefs();
    }
    function setSemCronometro(v) {
      prefSemCronometro = !!v;
      try {
        window.localStorage.setItem("aldenor.a11y.aperto", prefSemCronometro ? "1" : "0");
      } catch (e) { /* preferência continua valendo nesta sessão */ }
      /*Desligar no meio da luta remove cronômetro e bônus n*/
      if (prefSemCronometro && typeof S !== "undefined" && S && S.battle &&
          S.battle.aperto) {
        S.battle.aperto.ativo = false;
        S.battle.aperto.elegivel = false;
      }
    }

    /*--- Controles da pilha de juice: 11 individuais + gl*/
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
      /*Câmera suave: ao religar, sincroniza com a âncora li*/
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

    /*Pitch de golpe/passo: playbackRate 0,9–1,1 de um RNG*/
    var pitchSeed = 0x51AB3;
    function pitchRnd() {
      pitchSeed = (Math.imul(pitchSeed, 1664525) + 1013904223) >>> 0;
      return pitchSeed / 4294967296;
    }
    function juicePitch() {
      return juiceLayerOn("pitch") ? 0.9 + 0.2 * pitchRnd() : 1;
    }

    function fxNow() { return (window.performance && window.performance.now) ? window.performance.now() : Date.now(); }
    /*Ganho da janela do shake: sobe em 20 ms a partir do */
    function juiceShakeGain(now) {
      if (now >= FX.shakeEnd) return 0;
      var up = Math.min(1, Math.max(0, (now - FX.shakeStart) / 20));
      var down = Math.min(1, Math.max(0, (FX.shakeEnd - now) / 50));
      return Math.min(FX.shakeGain0 + (1 - FX.shakeGain0) * up, down);
    }
    /*Deslocamento de impacto em px lógicos: A = T²×12, se*/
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
    /*Entrada da camada: feedback(tier, pos, opts). opts.p*/
    var IMPACT_PROFILES = { basico: 1, critico: 1, habilidade: 1, inimigo: 1, derrota: 1 };
    function feedback(tier, pos, opts) {
      opts = opts || {};
      /* Impacto sincronizado com o fim da antecipação: o golpe já foi resolvido pelo combate; */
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
      if (opts.profile) hapticImpact(opts.profile);
      return t;
    }
    /*Cada efeito nasce num espaço — "battle" (lógico 480×*/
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
      /*Tetos da especificação: ativos do pool e emissão do */
      count = Math.min(count, FX.emitBudget,
        fxParticleCap() - FX.particles.length, FX_PART_POOL.length);
      if (count <= 0) return;
      FX.emitBudget -= count;
      var colors = opts.colors || ["#C9A66B", "#E9D9B6"];
      var space = fxSpaceOf(opts), fk = fxScaleOf(space);
      /*Ângulos uniformemente espaçados na emissão; a fase g*/
      var phase = (FX.emitSeq++ * 2.399963) % (Math.PI * 2);
      for (var i = 0; i < count; i++) {
        var p = FX_PART_POOL.pop();
        var ang = phase + 2 * Math.PI * i / count;
        p.x = x; p.y = y; p.space = space; p.k = fk; p.age = 0;
        p.color = colors[i % colors.length];
        if (fromTable) {
          /*Perfil da tabela: quadrados de 2 px lógicos, velocid*/
          p.vx = Math.cos(ang) * 40 * fk;
          p.vy = Math.sin(ang) * 40 * fk;
          p.life = prof.life;
          p.size = Math.max(1, Math.round(2 * fk));
          p.grav = 0;
        } else {
          /*Efeito local legado (cura, defesa, veneno…): conserv*/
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
    /*Números flutuantes: o inteiro já contabilizado pelo */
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
      n.crit = kind === "crit" || kind === "critMagic"; n.color = opts.color; n.big = opts.big;
      n.life = opts.life || (n.crit ? 800
        : kind === "level" ? 1500 : kind === "info" ? 900 : 700);
      FX.numbers.push(n);
    }
    /*414 projétil por elemento: rampa escuro→claro→núcleo*/
    var PROJ_FX = { fire: ["#e33f2e", "#ff9a3c", "#C9A66B"],
      gelo: ["#5FB8D9", "#8FE3FF", "#FFF1D0"], luz: ["#E8C476", "#FFE9A8", "#FFF1D0"],
      sombra: ["#7A4FD0", "#9B6BFF", "#E9D9B6"], flecha: ["#8B93A1", "#C9A66B", "#FFF1D0"] };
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
      /*Fase 2: a distância também se vê — o inimigo do Capí*/
      var dx = b && b.chapter === 2 ? b.distance * 34 : 0;
      return { x: 240 + dx, y: b && b.isBoss ? 92 : 102 };
    }
    function battleHeroPos() { return { x: 72, y: 246 }; }
    function exploreHeroPos() { return { x: S.px * TILE + 8, y: S.py * TILE + 6 }; }
    /*Coreografia de cura (Luz Restauradora, poções): part*/
    function presentHeal(amount, isMp) {
      var pos = S.battle ? battleHeroPos() : exploreHeroPos();
      feedback("pequeno", pos, { noShake: true, noFlash: true, colors: ["#93A478", "#C9A66B"], count: 7, up: true });
      if (amount !== null && amount !== undefined)
        floatText(pos.x, pos.y - (S.battle ? 42 : 18), "+" + amount + (isMp ? " MP" : " HP"), isMp ? "mana" : "heal");
      if (S.battle) S.battle.healT = 14;
    }
    /*Relógio de apresentação em primeiro plano: partícula*/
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
      for (var sq of FX.squash) if (now - sq[1].start >= sq[1].dur) FX.squash.delete(sq[0]);
      for (var fl of FX.flash) if (now - fl[1].start >= fl[1].dur) FX.flash.delete(fl[0]);
      if (FX.trauma > 0) FX.trauma = Math.max(0, FX.trauma - 1.25 * dtMs / 1000);
      computeShake();
    }
    /*Projéteis são coreografia: avançam no passo fixo da */
    function updateProjectiles() {
      for (var i = FX.projectiles.length - 1; i >= 0; i--) {
        var pr = FX.projectiles[i]; pr.t++;
        var pc = PROJ_FX[pr.kind] || PROJ_FX.fire;
        if (pr.t % 2 === 0) {
          var prg = pr.t / pr.dur;
          spawnParticles(pr.x0 + (pr.x1 - pr.x0) * prg, pr.y0 + (pr.y1 - pr.y0) * prg - Math.sin(prg * Math.PI) * 26,
            { colors: [pc[1], pc[2]], count: 1 }, null, FEEDBACK_TIERS.pequeno);
        }
        if (pr.t >= pr.dur) { // chegada: só faíscas visuais, nenhum efeito de jogo
          spawnParticles(pr.x1, pr.y1, { colors: pc, count: 5 }, null, FEEDBACK_TIERS.pequeno);
          FX.projectiles[i] = FX.projectiles[FX.projectiles.length - 1];
          FX.projectiles.pop(); FX_PROJ_POOL.push(pr);
        }
      }
    }
    /*Partículas em lote por cor, retângulos simples, sem */
    function drawFxParticles(scene) { //471 passe unico, sem alocacao
      var last = null;
      for (var i = 0; i < FX.particles.length; i++) {
        var p = FX.particles[i];
        if ((p.space || "battle") !== scene) continue;
        if (scene === "explore" && !rectVisible(p.x, p.y, p.size, p.size, 24)) continue;
        if (p.color !== last) { ctx.fillStyle = p.color; last = p.color; }
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      }
      ctx.globalAlpha = 1;
    }
    function drawFxProjectiles() {
      for (var i = 0; i < FX.projectiles.length; i++) {
        var pr = FX.projectiles[i], t = pr.t / pr.dur;
        var x = pr.x0 + (pr.x1 - pr.x0) * t, y = pr.y0 + (pr.y1 - pr.y0) * t - Math.sin(t * Math.PI) * 26;
        var pc2 = PROJ_FX[pr.kind] || PROJ_FX.fire;
        ctx.globalCompositeOperation = "lighter";
        if (pr.kind === "flecha") { /* haste + ponta, sem glow de magia*/
          ctx.fillStyle = pc2[1]; ctx.fillRect(Math.round(x) - 8, Math.round(y) - 1, 13, 3);
          ctx.fillStyle = pc2[2]; ctx.fillRect(Math.round(x) + 5, Math.round(y) - 2, 4, 5);
          ctx.fillStyle = pc2[0]; ctx.fillRect(Math.round(x) - 11, Math.round(y) - 3, 4, 7);
        } else if (pr.kind === "gelo") { /* losango de cristal*/
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = pc2[0]; ctx.fillRect(-6, -6, 12, 12);
          ctx.fillStyle = pc2[1]; ctx.fillRect(-4, -4, 8, 8);
          ctx.fillStyle = pc2[2]; ctx.fillRect(-2, -2, 4, 4); ctx.restore();
        } else { /* orbe smoky neon: halo + corpo + núcleo*/
          ctx.globalAlpha = .35; ctx.fillStyle = pc2[0];
          ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1; ctx.fillStyle = pc2[0];
          ctx.fillRect(Math.round(x) - 6, Math.round(y) - 6, 12, 12);
          ctx.fillStyle = pc2[1]; ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
          ctx.fillStyle = pc2[2]; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        }
        ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      }
    }

    /*shadow/eclipse projectiles/flare weather/fog spawn/s*/
    /* shadow/eclipse projectiles/flare weather/fog spawn/spawn-portal spawn/summon-rise arcane/arcane-beam melee/claw-swipe impacts/ground-slam pickups/loot-beam weather/god-rays pixelfx smoky neon */
    var LUA_FX_RECIPES = {
      eclipse: 2200, flare: 1600, portal: 900, summon: 1400,
      beam: 450, claw: 420, slam: 700, lootbeam: 1200, godrays: 2400,
      dissolve: 1000, sk_arc: 520, sk_line: 420, sk_burst: 520,
      sk_slash: 440, sk_column: 600, ringfx: 580, riser: 880,
      ripple: 640, ember: 760, leaves: 980
    };
/*401 celebração pixelfx*/
    /*413 morte por tipo; playtest: desintegração SAO ~1s, só no
       contato (não no clique), corpo some e vira fragmentos. */
    function deathFx(key, x, y, foe) {
      if (foe && foe._deathFxDone) return;
      if (foe && S.battle === foe) // centro real do sprite (distancia/aliados)
        x = 240 + (foe.chapter === 2 ? (foe.distance || 0) * 34 : 0) -
          ((foe.allies || []).length > 1 ? 34 : (foe.allies || []).length ? 12 : 0);
      if (foe) foe._deathFxDone = true;
      var wait = FX.heroImpactAt - fxNow();
      if (foe) foe._deathAt = wait > 16 ? FX.heroImpactAt : fxNow();
      if (wait > 16) { var q = FX.impactSeq;
        setTimeout(function () { if (q === FX.impactSeq) deathFxSpawn(key, x, y, foe); }, wait);
        return; }
      deathFxSpawn(key, x, y, foe);
    }
    function deathFxSpawn(key, x, y, foe) {
      var col = { amorfo: "#7FB069", aracnideo: "#9B6BFF", constructo: "#8B93A1",
        dragao: "#E33F2E", rei: "#E9D9B6", olho: "#E33F2E", voador: "#B7A6D9",
        quadrupede: "#9FB4C7", afogado: "#3FE0C5", crustaceo: "#FF7A2E",
        conjurador: "#9B6BFF", forjador: "#FF7A2E" }
        [(typeof mobProfile === "function" ? mobProfile(key || "") : {}).fam] || "#C9A66B";
      var fxAntes = LUA_FX.length;
      spawnLuaFx("dissolve", x, y, "battle");
      var e = LUA_FX.length > fxAntes ? LUA_FX[LUA_FX.length - 1] : null;
      if (e) { e.color = col;
        var fam = (typeof mobProfile === "function" ? mobProfile(key || "") : {}).fam;
        var wide = ["amorfo", "crustaceo", "quadrupede"].indexOf(fam) >= 0;
        e.w = foe && foe.isBoss ? 88 : wide ? 78 : 58;
        e.h = foe && foe.isBoss ? 96 : wide ? 46 : 82; }
      feedback(null, { x: x, y: y - 34 }, { noShake: true, noFlash: true,
        colors: [col, col], count: 6, up: true, space: "battle" });
      hapticImpact("derrota"); sfx("morte");
    }
    function foeVisible(foe) {
      return foe.hp > 0 || fxNow() < (foe._deathAt || 0);
    }
    /* Silhueta fantasma: corpo esmaece ~260ms enquanto os
       fragmentos nascem dentro dele (leitura SAO, nao confete). */
    function foeGhost(foe) {
      if (foe.hp > 0 || !foe._deathAt || prefReduceMotion) return 0;
      var age = fxNow() - foe._deathAt;
      return age >= 0 && age < 260 ? .5 * (1 - age / 260) : 0;
    }
    function celebrateFx(x, y, space, color, strong) {
      var ck=Math.round(x/8)+":"+Math.round(y/8)+color,cn=fxNow();
      if(FX.celKey===ck&&cn-FX.celAt<400)return;FX.celKey=ck;FX.celAt=cn;
      spawnLuaFx("ringfx", x, y, space); var e = LUA_FX[LUA_FX.length - 1];
      if (e) { e.color = color; e.small = strong ? 0 : 1; }
      spawnLuaFx("riser", x, y, space); e = LUA_FX[LUA_FX.length - 1];
      if (e) { e.color = color; e.small = strong ? 0 : 1; }
      feedback(null, { x: x, y: y - 18 }, { noShake: true, noFlash: true,
        colors: [color, "#FFF1D0"], count: strong ? 12 : 5, up: true, space: space });
    }
    /*421-429 atalhos: herói (anel+motes+rótulo) e painel (brilho)*/
    function heroFx(c, strong, label, dy) { var p = exploreHeroPos();
      celebrateFx(p.x, p.y + 8, "explore", c, strong);
      if (label) floatText(p.x, p.y - 22 - (dy || 0), label, "level", "explore", { color: c, big: strong }); }
/*431-439 ambiente*/
    function tileFx(kind,x,y,c,strong,label){var px=x*TILE+8,py=y*TILE+10;
      if(kind)spawnLuaFx(kind,px,py,"explore");
      var e=LUA_FX[LUA_FX.length-1];if(e&&c)e.color=c;
      if(strong)celebrateFx(px,py+2,"explore",c||"#E8C476",false);
      if(label)floatText(px,py-14,label,"info","explore",{color:c});}
    function examineFx(x,y,c){tileFx("ringfx",x,y,c||"#E8C476",false,"◆");}
    function panelFx(c, el, weak) { if (prefReduceMotion || prefReduceFlash) return;
      el = el || document.getElementById("panel"); if (!el) return;
      el.style.setProperty("--fxc", c || "#E8C476");
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.classList.remove("fxshine"); void el.offsetWidth;
      el.classList.toggle("fxweak", !!weak); el.classList.add("fxshine");
      setTimeout(function () { el.classList.remove("fxshine"); }, 570); }
    /*332 forma+cor por habilidade/elemento: silhueta dist*/
    var SKILL_FX = {
      golpe_giratorio:["sk_arc","#E8A33C"], tiro_potente:["sk_line","#9FD66B"],
      bola_de_fogo:["sk_burst","#FF7A2E"], mag:["sk_burst","#FF7A2E"],
      golpe_furtivo:["sk_slash","#3FE0C5"], cura:["sk_column","#FFE9A8"],
      healspell:["sk_column","#FFE9A8"], brutal:["sk_slash","#E8C476"],
      storm:["sk_column","#AA93FA"], stance:["sk_arc","#9FB4C7"],
      item:["sk_column","#A8C686"], fogo:["sk_burst","#FF7A2E"],
      gelo:["sk_burst","#8FE3FF"], luz:["sk_column","#FFE9A8"],
      sombra:["sk_burst","#9B6BFF"],
      muralha:["sk_arc","#C9A66B"], quebra_guarda:["sk_slash","#E8C476"],
      passo_recuado:["sk_line","#7FB069"], marca_caca:["sk_line","#E9D9B6"],
      cortina_fumaca:["sk_burst","#9FB4C7"], lamina_retorno:["sk_arc","#3FE0C5"],
      laco_gelo:["sk_burst","#8FE3FF"], descarga_arcana:["sk_burst","#AA93FA"],
      elo_luz:["sk_column","#FFE9A8"], selo_aurora:["sk_column","#FFF5CF"] };
    function spawnSkillFx(skill, element, pos, from) {
      var cfg = SKILL_FX[skill]; if (!cfg || !pos) return;
      var at = FX.heroImpactAt - fxNow();
      if (at > 16) { var q = FX.impactSeq;
        setTimeout(function(){ if (q===FX.impactSeq)
          spawnSkillFx(skill, element, pos, from); }, at); return; }
      var oy = ["cura","healspell","stance","item"].indexOf(skill) >= 0 ? 0 : 48;
      spawnLuaFx(cfg[0], pos.x, pos.y + oy, "battle",
        from ? from.x : pos.x, from ? from.y : pos.y);
      var e = LUA_FX[LUA_FX.length-1]; if (e) e.color = cfg[1];
      if (element && SKILL_FX[element] && element !== skill &&
          cfg[0]!==SKILL_FX[element][0]) {
        spawnLuaFx(SKILL_FX[element][0], pos.x, pos.y+oy-14, "battle", pos.x, pos.y+oy);
        e = LUA_FX[LUA_FX.length-1]; if (e) { e.color = SKILL_FX[element][1]; e.small = 1; }
      }
    }
    var LUA_FX = [], LUA_FX_POOL = [];
    for (var lfi = 0; lfi < 24; lfi++)
      LUA_FX_POOL.push({ kind: "", x: 0, y: 0, x2: 0, y2: 0, age: 0, life: 1, space: "battle", seed: 0 });
    function spawnLuaFx(kind, x, y, space, x2, y2) {
      var life = LUA_FX_RECIPES[kind];
      if (!life || !juiceLayerOn("particulas")) return;
      if(/ripple|ember|leaves/.test(kind)){if(typeof lowFxMode!=="undefined"&&lowFxMode)return;var ak=kind+Math.round(x/16)+":"+Math.round(y/16),an=fxNow();
        if(FX.ambKey===ak&&an-FX.ambAt<300)return;FX.ambKey=ak;FX.ambAt=an;}
      if (prefReduceMotion && kind !== "eclipse" && kind !== "godrays") return;
      if (LUA_FX.length >= 24) { var old = LUA_FX.shift(); LUA_FX_POOL.push(old); }
      var e = LUA_FX_POOL.pop();
      e.kind = kind; e.x = x; e.y = y; e.x2 = x2 || x; e.y2 = y2 || y;
      /* r159 matriz: Reduzir Flashes encurta flare/raio/pilar */
      if (prefReduceFlash && (kind === "flare" || kind === "beam" || kind === "lootbeam"))
        life = Math.min(life, 300);
      e.age = 0; e.life = prefReduceMotion ? Math.min(life, 900) : life;
      e.space = space || fxSpaceOf(null); e.seed = (FX.emitSeq++ * 0.61803) % 1;
      e.color = null; e.small = 0; e.w = 0; e.h = 0; //462 pool não herda cor/escala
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
    /*Poça de sangue visual (nature/toxic-puddle): presenç*/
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
    function drawLuaEclipse(x, y, r, fade, t) {
      var flashK = prefReduceFlash ? 0.55 : 1;
      var pulse = prefReduceMotion ? 0 : Math.sin(tick / 14) * 1.5;
      ctx.globalAlpha = 0.35 * fade * flashK; ctx.fillStyle = "#C1273B";
      ctx.beginPath(); ctx.arc(x, y, r + 5 + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.8 * fade; ctx.fillStyle = "#E33F2E";
      ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = fade; ctx.fillStyle = "#16060C";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#C1273B";
      ctx.fillRect(Math.round(x - 1), Math.round(y + r), 2, Math.round(r * 0.5 * t));
      ctx.globalAlpha = 1;
    }
    function drawLuaFx(scene) {
      for (var n = 0; n < LUA_FX.length; n++) {
        var e = LUA_FX[n];
        if (e.space !== scene) continue;
        var t = Math.min(1, e.age / e.life);
        var fade = Math.min(1, t * 8) * (t < .55 ? 1 : 1 - (t - .55) / .45);
        if (fade <= 0) continue;
        var flashK = prefReduceFlash ? 0.55 : 1;
        ctx.save();
        /*Exploração: mundo ampliado ~2x na tela; escala o efe*/
        if (scene === "explore") {
          var ek = fxScaleOf("explore");
          ctx.translate(e.x, e.y); ctx.scale(ek, ek); ctx.translate(-e.x, -e.y);
        }
        if (e.kind.indexOf("sk_") === 0) {
          var col = e.color || "#E8C476", R = (e.small ? 30 : 66) * (0.35 + 0.65 * t);
          ctx.globalCompositeOperation = "lighter";
          for (var wi = 0; wi < 7; wi++) { /* fumaça neon */
            var wa = wi / 7 * Math.PI * 2 + e.seed * 6 + t * 1.6;
            var wx = e.x + Math.cos(wa) * R * .55, wy = e.y + Math.sin(wa) * R * .34 - t * 16;
            var wg = ctx.createRadialGradient(wx, wy, 0, wx, wy, R * .42);
            wg.addColorStop(0, col); wg.addColorStop(1, "rgba(0,0,0,0)");
            ctx.globalAlpha = .16 * fade * flashK; ctx.fillStyle = wg;
            ctx.beginPath(); ctx.ellipse(wx, wy, R*.42, R*.30, 0, 0, Math.PI*2); ctx.fill();
          }
          ctx.globalAlpha = .95 * fade; ctx.strokeStyle = col; ctx.fillStyle = col;
          ctx.lineCap = "round";
          if (e.kind === "sk_arc") { ctx.lineWidth = 5;
            ctx.beginPath(); ctx.ellipse(e.x, e.y+18, R, R*.30, 0, Math.PI*(1.05-t*.2), Math.PI*(2.15+t*.35)); ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = "#FFF1D0";
            ctx.beginPath(); ctx.ellipse(e.x, e.y+18, R*.82, R*.24, 0, Math.PI*1.2, Math.PI*2); ctx.stroke();
          } else if (e.kind === "sk_line") { ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(e.x2, e.y2-24); ctx.lineTo(e.x, e.y-18); ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = "#FFF1D0";
            ctx.beginPath(); ctx.moveTo(e.x2, e.y2-24); ctx.lineTo(e.x, e.y-18); ctx.stroke();
            ctx.fillStyle="#FFF1D0";ctx.beginPath();ctx.moveTo(e.x+8,e.y-18);ctx.lineTo(e.x-4,e.y-25);ctx.lineTo(e.x-2,e.y-18);ctx.lineTo(e.x-4,e.y-11);ctx.closePath();ctx.fill();
          } else if (e.kind === "sk_slash") { ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(e.x-R*.8, e.y-R*.7); ctx.lineTo(e.x+R*.8, e.y+R*.45); ctx.stroke();
            ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x-R*.55, e.y+R*.55); ctx.lineTo(e.x+R*.7, e.y-R*.6); ctx.stroke();
            ctx.lineWidth=2;ctx.strokeStyle="#FFF1D0";ctx.beginPath();ctx.moveTo(e.x-R*.72,e.y-R*.62);ctx.lineTo(e.x+R*.72,e.y+R*.38);ctx.stroke();
          } else if (e.kind === "sk_column") {
            for (var cii = 0; cii < 12; cii++) {
              var cx2 = e.x + (luaFxHash(e.seed, cii)-.5) * R * 1.15;
              var cy2 = e.y + 26 - ((t * 95 + cii * 13) % 96);
              ctx.globalAlpha = fade * (cii % 3 ? .75 : .4);
              if(cii%3){ctx.fillRect(Math.round(cx2),Math.round(cy2),3,3);}else{ctx.save();ctx.translate(cx2,cy2);ctx.rotate(Math.PI/4);ctx.fillRect(-3,-3,6,6);ctx.restore();}
            }
            ctx.globalAlpha = .5 * fade; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(e.x, e.y+28, R*.72, R*.18, 0, 0, Math.PI*2); ctx.stroke();
          } else { /* burst: núcleo + estilhaços radiais */
            ctx.globalAlpha = .85 * fade; ctx.beginPath();
            ctx.arc(e.x, e.y-12, R*.24*(1-t*.45), 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = "#FFF1D0"; ctx.beginPath();
            ctx.arc(e.x, e.y-12, R*.09*(1-t*.4), 0, Math.PI*2); ctx.fill();
            ctx.strokeStyle = col; ctx.lineWidth = 3;
            for (var bi2 = 0; bi2 < 8; bi2++) { var ba = bi2/8*Math.PI*2 + e.seed*4;
              ctx.globalAlpha = fade * .8; ctx.beginPath();
              ctx.moveTo(e.x+Math.cos(ba)*R*.28, e.y-12+Math.sin(ba)*R*.28);
              ctx.lineTo(e.x+Math.cos(ba)*R*.78, e.y-12+Math.sin(ba)*R*.62); ctx.stroke();
              ctx.fillStyle=col;ctx.fillRect(Math.round(e.x+Math.cos(ba)*R*.86),Math.round(e.y-12+Math.sin(ba)*R*.7),4,4); }
          }
          ctx.globalCompositeOperation = "source-over";
        } else if (e.kind === "ringfx" || e.kind === "riser") {
          var cc = e.color || "#E8C476", RR = e.small ? 20 : 52;
          ctx.globalCompositeOperation = "lighter";
          if (e.kind === "ringfx") { /* anel facetado que abre e dissolve */
            for (var rgi = 0; rgi < 14; rgi++) {
              var ra2 = rgi / 14 * Math.PI * 2 + e.seed * 6;
              var rr2 = RR * (0.25 + 0.95 * (1 - Math.pow(1 - t, 3)));
              ctx.globalAlpha = fade * (rgi % 3 ? .8 : .45) * flashK;
              ctx.fillStyle = rgi % 5 ? cc : "#FFF1D0";
              var rs = Math.max(2, Math.round(5 * (1 - t) + 2));
              ctx.fillRect(Math.round(e.x + Math.cos(ra2) * rr2 - rs / 2),
                Math.round(e.y + Math.sin(ra2) * rr2 * .30 - rs / 2), rs, rs);
            }
            ctx.globalAlpha = .5 * fade; ctx.strokeStyle = cc; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(e.x, e.y, RR * (0.25 + t), RR * .30 * (0.25 + t), 0, 0, Math.PI * 2); ctx.stroke();
          } else { /* motes + fumaça neon subindo, losangos raros */
            for (var rmi = 0; rmi < (e.small ? 8 : 16); rmi++) {
              var mx2 = e.x + (luaFxHash(e.seed, rmi) - .5) * RR * 1.5;
              var my2 = e.y - ((t * 110 + rmi * 17) % 112);
              ctx.globalAlpha = fade * (rmi % 4 ? .85 : .4) * flashK;
              ctx.fillStyle = rmi % 5 ? cc : "#FFF1D0";
              if (rmi % 5 === 0) { ctx.save(); ctx.translate(mx2, my2); ctx.rotate(Math.PI / 4);
                ctx.fillRect(-3, -3, 6, 6); ctx.restore(); }
              else ctx.fillRect(Math.round(mx2), Math.round(my2), 3, 3);
            }
          }
          ctx.globalCompositeOperation = "source-over";
        } else if (e.kind==="ripple"||e.kind==="ember"||e.kind==="leaves") {
          var ec=e.color||"#8FE3FF";ctx.globalCompositeOperation="lighter";
          if(e.kind==="ripple"){for(var ri=0;ri<3;ri++){var rt=Math.max(0,t-ri*.22);
            if(rt<=0)continue;ctx.globalAlpha=fade*(.75-ri*.2)*flashK;ctx.strokeStyle=ri?"#DFF6FF":ec;ctx.lineWidth=2;
            ctx.beginPath();ctx.ellipse(e.x,e.y+6,(6+rt*26),(6+rt*26)*.32,0,0,Math.PI*2);ctx.stroke();}}
          else for(var pi=0;pi<10;pi++){var ph=luaFxHash(e.seed,pi);
            var px2=e.x+(ph-.5)*(e.kind==="leaves"?34:16)+Math.sin(t*7+pi)*3*(e.kind==="ember"?1:2);
            var py2=e.kind==="ember"?e.y-4-((t*46+pi*9)%48):e.y-26+((t*54+pi*11)%56);
            ctx.globalAlpha=fade*(pi%3?.75:.4)*flashK;ctx.fillStyle=pi%6?ec:"#FFF1D0";
            if(e.kind==="leaves"){ctx.save();ctx.translate(px2,py2);ctx.rotate(t*5+pi);ctx.fillRect(-4,-2,8,4);ctx.restore();}
            else ctx.fillRect(Math.round(px2),Math.round(py2),pi%3?3:4,pi%3?3:4);}
          ctx.globalCompositeOperation="source-over";
        } else if (e.kind === "eclipse") {
          drawLuaEclipse(e.x, e.y, (scene === "battle" ? 30 : 27) * (0.7 + 0.3 * Math.min(1, t * 3)), fade, t);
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
          /* SAO: o corpo estilhaça em fragmentos pixel na cor da
             família, que sobem acelerando, encolhem e somem em ~1s. */
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = .32 * fade; ctx.strokeStyle = e.color || "#C1273B";
          ctx.lineWidth = 2; ctx.beginPath();
          ctx.ellipse(e.x, e.y + 2, 12 + t * 40, (12 + t * 40) * .26, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (var qi = 0; qi < ((e.h || 0) > 90 ? 130 : 90); qi++) {
            var qh = luaFxHash(e.seed, qi + 31);
            var qDelay = qh * .22, qt = Math.max(0, (t - qDelay) / (1 - qDelay));
            var qx = e.x + (luaFxHash(e.seed, qi) - 0.5) * (e.w || 62) +
              (luaFxHash(e.seed, qi + 17) - .5) * 34 * qt;
            var qy = e.y - qh * (e.h || 88) - qt * qt * 54 - qt * 18;
            ctx.globalAlpha = Math.min(1, fade * 1.8) * (1 - qt * .72) *
              (qi % 4 ? .95 : .55) * flashK;
            ctx.fillStyle = qi % 5 ? (e.color || "#C1273B") : "#FFF1D0";
            var qs = Math.max(2, Math.round((5 + Math.floor(luaFxHash(e.seed, qi + 13) * 3)) *
              (1 - qt * .45)));
            ctx.fillRect(Math.round(qx), Math.round(qy), qs, qs);
          }
          ctx.globalCompositeOperation = "source-over";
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

    /*Números projetados na câmera base, fora da transform*/
    function drawFxNumbers(scene) {
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (var i = 0; i < FX.numbers.length; i++) {
        var n = FX.numbers[i];
        if ((n.space || "battle") !== scene) continue;
        if (scene === "explore" && !rectVisible(n.x, n.y0, 1, 1, 48)) continue;
        var prog = Math.min(1, n.age / n.life);
        var nk = n.k || 1;
        /*307: subida com ease-out e pop de escala no nascimen*/
        var ease = 1 - Math.pow(1 - prog, 3);
        var y = n.y0 - (prefReduceMotion ? 0 : 26 * nk * ease);
        var a = prefReduceMotion ? 1 : Math.min(1, 3 * (1 - prog));
        if (n.kind === "info" || n.kind === "level")
          a = Math.min(a, n.age / 100);
        ctx.globalAlpha = Math.max(0, a);
        var pop = prefReduceMotion ? 1
          : 1 + (n.crit ? 0.55 : 0.3) * Math.max(0, 1 - n.age / 140);
        var size = (n.crit ? 17
          : n.kind === "level" ? 18 : n.kind === "info" ? 14 : 12.5) * nk * pop;
        if (scene === "explore") {
          hiTexts.push({ txt: n.crit ? "CRÍT " + n.text : n.text, x: n.x, y: y,
            size: n.kind === "level" ? (n.big ? 11 : 10) : n.kind === "info" ? 9 : size / 2, fill: n.color || NUMBER_COLORS[n.kind] || "#FFF1D0",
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
    /*Telegraph de ataque grande: consome {nomeAtaque, tot*/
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
    /*Descarte da apresentação transitória (skip, aba ocul*/
    function fxClearTransient() {
      FX.trauma = 0; FX.shakeX = 0; FX.shakeY = 0; FX.shakeEnd = 0;
      FX.hitStopUntil = 0;
      juiceClearParticles();
      FX.numbers.length = 0; FX.projectiles.length = 0;
      FX.squash.clear(); FX.flash.clear();
      FX.closing = null; FX.pendingCelebration = null;
      FX.transition = null; FX.heroImpactAt = 0; FX.enemyImpactAt = 0;
      FX.impactSeq++; // impactos agendados são descartados
      /* Pular/aba oculta conclui o encerramento adiado, sem travar. */
      if (typeof S !== "undefined" && S && S.battle && S.battle._finishEnd) {
        var fin = S.battle._finishEnd; S.battle._finishEnd = null; fin();
      }
      if (typeof S !== "undefined" && S && S.battle) {
        S.battle.pAnim = null; S.battle.eAnim = null;
        if (S.battle._enterLock) {
          S.battle._enterLock = false;
          if (S.battle._enterTimer) {
            clearTimeout(S.battle._enterTimer); S.battle._enterTimer = null;
          }
          /*busy da trava de entrada cai aqui; se um turno já as*/
          if (!S.battle._release) S.battle.busy = false;
        }
      }
    }
    /*--- Gramática do golpe: antecipação → execução → imp*/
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
    /*Curva da pose: recuo (antecipação) → avanço (execuçã*/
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
    /*--- Transição de batalha: véu de carvão com faixas d*/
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
        ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,9,11,.9)";
        ctx.strokeText(tr.title, W / 2, cy, W * 0.92);
        ctx.fillStyle = tr.kind === "derrota" ? "#E09AA0" : "#E9D9B6";
        ctx.fillText(tr.title, W / 2, cy, W * 0.92);
        var ruleW = Math.min(W * 0.34, ctx.measureText(tr.title).width * 0.8 + 40);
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
      if (!prefReduceMotion && titleA > .01) {
        ctx.globalAlpha = titleA * .8; ctx.strokeStyle = "#E8C476";
        ctx.lineWidth = 3; ctx.beginPath();
        if (tr.kind === "enter") { var sx = W * (.08 + .84 * easeOut(p));
          ctx.moveTo(sx - W*.14, H*.345); ctx.lineTo(sx, H*.395); }
        else if (tr.kind === "vitoria") { for (var vi=0;vi<14;vi++){
          ctx.fillStyle = vi%3 ? "#E8C476" : "#FFF1D0";
          ctx.fillRect(W*(.14+.72*luaFxHash(vi,3)), H*(.62-.34*((p+vi/14)%1)), 3, 3); } }
        else if (tr.kind === "derrota") { ctx.strokeStyle = "#7E1B2A";
          ctx.lineWidth = 14; ctx.strokeRect(7, 7, W-14, H-14); }
        ctx.stroke(); ctx.globalAlpha = 1;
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
        b.isBoss ? "— CHEFE —" : b.elite ? "— ELITE —" : "— TURNO 1 · VOCÊ AGE —", dur);
      /*Trava de entrada: comandos e Aperto só começam quand*/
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
    /*Pular animação (botão e tecla P): conclui a sequênci*/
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
    /*Aba em segundo plano: conclui e descarta a apresenta*/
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

