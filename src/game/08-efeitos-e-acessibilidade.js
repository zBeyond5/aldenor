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
    var FX = {
      trauma: 0, hitStopStart: 0, hitStopUntil: 0,
      shakeX: 0, shakeY: 0, shakeStart: 0, shakeEnd: 0, shakeGain0: 0,
      particles: [], numbers: [], projectiles: [], lastFrameMs: 0,
      emitBudget: 40, emitSeq: 0, closing: null, pendingCelebration: null,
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
    function fxInHitStop() { return fxNow() < FX.hitStopUntil; }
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
    function feedback(tier, pos, opts) {
      opts = opts || {};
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
          FX.trauma = Math.min(1, FX.trauma + t.trauma);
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
      var cor = fechado ? "#C9A66B" : "#8B93A1";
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
    }
    function juiceEnterBattle() {
      fxClearTransient();
      if (typeof battleCamSnap === "function") battleCamSnap();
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
        b.slashT = 0; b.stormT = 0; b.eSquashT = 0; b.pSquashT = 0;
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
        enterBattle: juiceEnterBattle, exitBattle: juiceExitBattle
      };
    } catch (e) {}

