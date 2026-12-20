    /* Áudio 3.0 — Etapa 4b (chiptune preservado, motor novo) - O AudioContext só nasce/retoma DEPOIS de um gesto do usuário (toque, clique ou tecla); sem */
    var audioCtx = null, soundOn = true;
    try { soundOn = window.localStorage.getItem("aldenor.audio.mudo") !== "1"; } catch (e) {} // leva154
    var audioGestured = false, audioFailed = false;
    var BUS = null; // { master, music, musicFade, ambient, sfx, ui, comp }
    var audioVols = { master: 1, music: 0.55, ambient: 0.5, sfx: 1, ui: 1 };
    (function initAudioPrefs() {
      try {
        var raw = window.localStorage.getItem("aldenor.audio.vol");
        if (raw) {
          var p = JSON.parse(raw);
          ["master", "music", "ambient", "sfx", "ui"].forEach(function (k) {
            if (typeof p[k] === "number" && isFinite(p[k])) audioVols[k] = Math.max(0, Math.min(1, p[k]));
          });
        }
      } catch (e) { /* sem armazenamento: valem os padrões da sessão */ }
    })();
    function audioStorePrefs() {
      try { window.localStorage.setItem("aldenor.audio.vol", JSON.stringify(audioVols)); } catch (e) {}
    }
    var voicePool = [];
    var MAX_VOICES = 16;
    function poolAdd(osc) {
      var v = { osc: osc };
      voicePool.push(v);
      osc.onended = function () {
        var i = voicePool.indexOf(v);
        if (i >= 0) voicePool.splice(i, 1);
      };
    }
    function busFor(name) {
      if (!BUS) return null;
      if (name === "ui") return BUS.ui;
      if (name === "ambiente" || name === "ambient") return BUS.ambient;
      if (name === "musica" || name === "music") return BUS.music;
      return BUS.sfx;
    }
    function applyVolumes() {
      if (!audioCtx || !BUS) return;
      var t = audioCtx.currentTime;
      try {
        BUS.master.gain.setTargetAtTime(soundOn ? audioVols.master : 0, t, 0.03);
        BUS.music.gain.setTargetAtTime(audioVols.music, t, 0.03);
        BUS.ambient.gain.setTargetAtTime(audioVols.ambient, t, 0.03);
        BUS.sfx.gain.setTargetAtTime(audioVols.sfx, t, 0.03);
        BUS.ui.gain.setTargetAtTime(audioVols.ui, t, 0.03);
      } catch (e) {}
    }
    function setBusVolume(key, v) {
      if (!(key in audioVols)) return;
      audioVols[key] = Math.max(0, Math.min(1, v));
      audioStorePrefs();
      applyVolumes();
    }
    function ensureAudio() {
      audioGestured = true;
      if (audioFailed) return false;
      if (!audioCtx) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) { audioFailed = true; return false; }
          audioCtx = new AC();
          var comp = audioCtx.createDynamicsCompressor();
          comp.threshold.value = -14; comp.knee.value = 24; comp.ratio.value = 12;
          comp.attack.value = 0.003; comp.release.value = 0.25;
          comp.connect(audioCtx.destination);
          var master = audioCtx.createGain(); master.connect(comp);
          var musicDuck = audioCtx.createGain(); musicDuck.connect(master);
          var musicFade = audioCtx.createGain(); musicFade.connect(musicDuck);
          var music = audioCtx.createGain(); music.connect(musicFade);
          var ambient = audioCtx.createGain(); ambient.connect(master);
          var sfxB = audioCtx.createGain(); sfxB.connect(master);
          var ui = audioCtx.createGain(); ui.connect(master);
          BUS = { master: master, music: music, musicFade: musicFade, musicDuck: musicDuck, ambient: ambient, sfx: sfxB, ui: ui, comp: comp };
          applyVolumes();
          startAmbience();
          startMusicScheduler();
          setAudioScene(currentAudioScene());
        } catch (e) { audioFailed = true; audioCtx = null; BUS = null; return false; }
      }
      if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
        try { audioCtx.resume(); } catch (e) {}
      }
      return true;
    }
    ["pointerdown", "keydown", "touchstart", "click"].forEach(function (ev) {
      document.addEventListener(ev, function () { ensureAudio(); }, { capture: true, passive: true });
    });
    document.addEventListener("visibilitychange", function () {
      if (!audioCtx) return;
      if (document.hidden) {
        try { audioCtx.suspend(); } catch (e) {}
        // vozes agendadas não estouram juntas na volta
        voicePool.forEach(function (v) { try { v.osc.stop(); } catch (e) {} });
        voicePool.length = 0;
      }
      else if (audioGestured && soundOn && audioCtx.state === "suspended") { try { audioCtx.resume(); } catch (e) {} }
    });
    function setSoundOn(on) {
      soundOn = !!on;
      try { window.localStorage.setItem("aldenor.audio.mudo", soundOn ? "0" : "1"); } catch (e) {}
      var btn = document.getElementById("btnSound");
      if (btn) { btn.textContent = soundOn ? "♪" : "♪̸"; btn.setAttribute("aria-label", soundOn ? "Som ligado" : "Som desligado"); btn.setAttribute("aria-pressed", soundOn ? "true" : "false"); }
      if (soundOn) ensureAudio();
      applyVolumes();
    }
    function tone(freq, dur, type, vol, delay, busName) {
      if (!soundOn || !audioGestured || audioFailed || !audioCtx || !BUS) return;
      if (audioCtx.state !== "running") return;
      try {
        if (voicePool.length >= MAX_VOICES) {
          var old = voicePool.shift();
          try { old.osc.stop(); } catch (e) {}
        }
        var t = audioCtx.currentTime + (delay || 0);
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type || "square"; o.frequency.value = freq;
        g.gain.setValueAtTime(vol || 0.04, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.09));
        o.connect(g); g.connect(busFor(busName));
        poolAdd(o);
        o.start(t); o.stop(t + (dur || 0.09) + 0.02);
      } catch (e) { /* sem áudio, sem problema */ }
    }
    var stepNoiseBuf = null, stepFoot = 0;
    function stepNoise(kind, foot, rate) {
      if (!audioCtx || !BUS || !soundOn || audioCtx.state !== "running") return;
      try {
        if (!stepNoiseBuf) {
          var len = Math.floor(audioCtx.sampleRate * 0.12);
          stepNoiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
          var d = stepNoiseBuf.getChannelData(0);
          for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        var cfg = { grama: [700, "lowpass", 0.018], terra: [480, "lowpass", 0.026],
                    areia: [900, "bandpass", 0.020], pedra: [1900, "highpass", 0.014],
                    madeira: [650, "bandpass", 0.024] }[kind] || [600, "lowpass", 0.018];
        var src = audioCtx.createBufferSource(); src.buffer = stepNoiseBuf;
        src.playbackRate.value = rate || 1; // variação de tom do passo (Fase 3)
        var f = audioCtx.createBiquadFilter();
        f.type = cfg[1]; f.frequency.value = cfg[0] * (foot ? 1.07 : 0.94);
        var gn = audioCtx.createGain(); gn.gain.value = cfg[2];
        src.connect(f); f.connect(gn); gn.connect(BUS.sfx);
        src.start();
      } catch (e) { /* passo sem ruído continua tendo o baque */ }
    }
    /* 334 impacto por habilidade: ruído filtrado + tom, no contato. */
    function sfxSkill(skill) {
      if (!juiceLayerOn("somImpacto")) return;
      var at = (typeof FX !== "undefined" && FX) ? FX.heroImpactAt -
        ((window.performance && performance.now) ? performance.now() : Date.now()) : 0;
      if (at > 16) { var q = FX.impactSeq;
        setTimeout(function(){ if (q===FX.impactSeq) sfxSkill(skill); }, at); return; }
      var cfg = { golpe_giratorio:[900,"bandpass",196], tiro_potente:[2400,"highpass",880],
        bola_de_fogo:[420,"lowpass",98], mag:[420,"lowpass",98],
        golpe_furtivo:[1800,"bandpass",330], brutal:[520,"lowpass",82],
        storm:[1500,"highpass",1175], cura:[0,"",784], healspell:[0,"",784],
        stance:[700,"bandpass",147], item:[0,"",659] }[skill];
      if (!cfg) return;
      if (cfg[0] && audioCtx && BUS && soundOn && audioCtx.state === "running") {
        try { if (!stepNoiseBuf) stepNoise("pedra", 0, 1);
          var src = audioCtx.createBufferSource(); src.buffer = stepNoiseBuf;
          var f = audioCtx.createBiquadFilter(); f.type = cfg[1]; f.frequency.value = cfg[0];
          var g = audioCtx.createGain(); g.gain.value = .055;
          src.connect(f); f.connect(g); g.connect(BUS.sfx); src.start();
        } catch (e) {}
      }
      tone(cfg[2] * juicePitch(), .13, skill==="storm"||skill==="tiro_potente" ? "square" : "triangle", .045);
      if (skill==="cura"||skill==="healspell"||skill==="item") tone(cfg[2]*1.335, .16, "sine", .04, .09);
    }
    function sfx(name) {
      /* Som do golpe só no contato, depois da antecipação. */
      if ((name === "hit" || name === "hurt") &&
          typeof FX !== "undefined" && FX) {
        var sfxAt = name === "hit" ? FX.heroImpactAt : FX.enemyImpactAt;
        var sfxWait = sfxAt - ((window.performance && window.performance.now)
          ? window.performance.now() : Date.now());
        if (sfxWait > 16) {
          var sfxSeq = FX.impactSeq;
          setTimeout(function () { if (sfxSeq === FX.impactSeq) sfx(name); }, sfxWait);
          return;
        }
      }
      /* Fase 3: som de golpe e de passo têm controles próprios e variação de tom 0,9–1,1 (RNG exclusivo de */
      if (name === "hit" || name === "hurt" || name === "magic") {
        if (!juiceLayerOn("somImpacto")) return;
        var rate = juicePitch();
        if (name === "hit")   { tone(220 * rate, .07, "square", .05); tone(140 * rate, .09, "square", .04, .05); }
        if (name === "hurt")  { tone(110 * rate, .12, "sawtooth", .05); }
        if (name === "magic") { tone(660 * rate, .08, "square", .04); tone(880 * rate, .1, "square", .04, .07); tone(520 * rate, .12, "square", .04, .14); }
        return;
      }
      if (name === "morte") { if (!juiceLayerOn("somImpacto")) return;
        [880, 1175, 1568, 2093].forEach(function (f, i) { tone(f, .34, "sine", .032, i * .09); });
        tone(196, .4, "triangle", .04); }
      if (name === "coin")  { tone(990, .06, "square", .04); tone(1320, .1, "square", .04, .06); }
      if (name === "heal")  { tone(523, .09, "sine", .05); tone(659, .09, "sine", .05, .08); tone(784, .12, "sine", .05, .16); }
      if (name === "win")   { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, .12, "square", .045, i * .11); }); }
      if (name === "lose")  { [392, 330, 262, 196].forEach(function (f, i) { tone(f, .14, "sawtooth", .04, i * .13); }); }
      if (name === "step")  {
        if (!juiceLayerOn("somPasso")) return;
        // Passo por terreno (terra/pedra/madeira/grama/areia): ruído
        // filtrado curto + baque grave discreto, alternando o pé.
        // Volume sempre abaixo da trilha e dos efeitos de combate.
        var kind = (typeof S !== "undefined" && S) ? terrainKind(S.px, S.py) : "grama";
        stepFoot ^= 1;
        var stepRate = juicePitch();
        stepNoise(kind, stepFoot, stepRate);
        var pf = (stepFoot ? 1.06 : 0.95) * stepRate;
        if (kind === "pedra") { tone(150 * pf, .035, "triangle", .018); tone(96 * pf, .03, "square", .010, .012); }
        else if (kind === "madeira") tone(172 * pf, .045, "triangle", .020);
        else if (kind === "terra") tone(84 * pf, .04, "sine", .018);
        else if (kind === "areia") tone(58 * pf, .045, "sine", .014);
        else tone(64 * pf, .045, "sine", .016);
      }
      if (name === "ui")    { tone(660, .05, "square", .03, 0, "ui"); }
      /* r145/L44-5: a Lua soa nos três tempos, igual solo×coop — sino grave no aviso, subida escura no nascimento, */
      if (name === "lua_aviso")  { tone(196, .5, "sine", .05); tone(147, .7, "sine", .04, .18); }
      if (name === "lua_inicio") { tone(98, .8, "sawtooth", .035); tone(147, .8, "sine", .05, .1); tone(196, .9, "sine", .045, .25); }
      if (name === "lua_fim")    { tone(392, .3, "sine", .04); tone(523, .4, "sine", .04, .14); tone(659, .5, "sine", .035, .3); }
    }

    /* ---------- Música adaptativa + ambiente (Etapa 4b) ---------- */
    function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    var MUSIC = {
      scene: null, step: 0, nextTime: 0, timer: null,
      tracks: {
        titulo: { stepDur: .21, bassWave: "triangle", leadWave: "triangle", bassVol: .05, leadVol: .04,
          bass: [45,0,0,0, 41,0,0,0, 43,0,0,0, 41,0,0,0],
          lead: [69,0,0,0, 72,0,0,0, 71,0,0,0, 69,0,0,0] },
        vila: { stepDur: .21, bassWave: "triangle", leadWave: "triangle", bassVol: .055, leadVol: .045,
          bass: [45,0,0,0, 41,0,0,0, 43,0,0,0, 41,0,0,0],
          lead: [69,0,72,0, 76,0,72,0, 74,0,71,0, 69,0,0,0] },
        cripta: { stepDur: .26, bassWave: "sine", leadWave: "triangle", bassVol: .06, leadVol: .035,
          bass: [33,0,0,0, 0,0,0,0, 31,0,0,0, 0,0,0,0],
          lead: [57,0,0,0, 0,60,0,0, 55,0,0,0, 0,0,0,0] },
        batalha: { stepDur: .155, bassWave: "square", leadWave: "square", bassVol: .04, leadVol: .032,
          bass: [45,0,45,0, 45,0,48,0, 43,0,43,0, 43,0,50,0],
          lead: [69,72,76,72, 74,76,79,76, 81,79,76,74, 72,74,71,0] },
        /* r187: noite/Lua derivados do motivo da Vila (sem tema novo ⚖):
           noite = vila lenta/esparsa; lua = motivo transposto -4, sine. */
        noite: { stepDur: .30, bassWave: "sine", leadWave: "triangle", bassVol: .04, leadVol: .03,
          bass: [45,0,0,0, 41,0,0,0, 43,0,0,0, 41,0,0,0],
          lead: [69,0,0,0, 0,0,72,0, 71,0,0,0, 69,0,0,0] },
        lua: { stepDur: .28, bassWave: "sine", leadWave: "sine", bassVol: .05, leadVol: .035,
          bass: [41,0,0,0, 37,0,0,0, 39,0,0,0, 37,0,0,0],
          lead: [65,0,68,0, 72,0,68,0, 70,0,67,0, 65,0,0,0] },
        chefe: { stepDur: .14, bassWave: "square", leadWave: "sawtooth", bassVol: .045, leadVol: .026,
          bass: [45,45,0,45, 44,44,0,44, 43,43,0,43, 50,0,49,0],
          lead: [76,0,75,0, 76,0,79,0, 81,0,79,0, 76,74,71,0] }
      }
    };
    function musicNote(freq, t, dur, type, vol) {
      if (voicePool.length >= MAX_VOICES) return; // a música cede a voz aos efeitos
      try {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(BUS.music);
        poolAdd(o);
        o.start(t); o.stop(t + dur + 0.02);
      } catch (e) {}
    }
    function musicTick() {
      if (!audioCtx || !BUS) return;
      if (MUSIC.scene === "titulo") { // abertura: tema do módulo da tela inicial, sem dobrar
        MUSIC.nextTime = Math.max(MUSIC.nextTime, audioCtx.currentTime + 0.05);
        return;
      }
      if (audioCtx.state !== "running" || document.hidden) {
        MUSIC.nextTime = Math.max(MUSIC.nextTime, audioCtx.currentTime + 0.05);
        return;
      }
      var tr = MUSIC.tracks[MUSIC.scene] || MUSIC.tracks.vila;
      /* r116 (A1 118): volta de aba oculta longa — scheduler estrangulado
         não pode disparar rajada de notas atrasadas de uma vez. */
      if (MUSIC.nextTime < audioCtx.currentTime - 0.25)
        MUSIC.nextTime = audioCtx.currentTime + 0.06;
      while (MUSIC.nextTime < audioCtx.currentTime + 0.22) {
        var st = MUSIC.step, t = MUSIC.nextTime;
        if (tr.bass[st]) musicNote(mtof(tr.bass[st]), t, tr.stepDur * 1.8, tr.bassWave, tr.bassVol);
        if (tr.lead[st]) musicNote(mtof(tr.lead[st]), t, tr.stepDur * 1.6, tr.leadWave, tr.leadVol);
        MUSIC.nextTime += tr.stepDur;
        MUSIC.step = (MUSIC.step + 1) % 16;
      }
    }
    function startMusicScheduler() {
      if (MUSIC.timer || !audioCtx) return;
      MUSIC.nextTime = audioCtx.currentTime + 0.06;
      MUSIC.timer = setInterval(musicTick, 90);
    }
    var titleElCache = null;
    function currentAudioScene() {
      if (!titleElCache || !titleElCache.isConnected) titleElCache = document.getElementById("aldenorTitle");
      var titleEl = titleElCache;
      if (titleEl && !titleEl.hidden) return "titulo";
      if (typeof S !== "undefined" && S) {
        if (S.battle) return S.battle.isBoss ? "chefe" : "batalha";
        if (S.mapId === "cripta" || S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) return "cripta";
        if (typeof luaExposta === "function" && luaExposta()) return "lua"; // r187 fora do refúgio
        if (typeof phase === "function" && phase() === "Noite") return "noite";
        return "vila";
      }
      return "titulo";
    }
    /* Fase 3: ambiente por região nos barramentos existentes — vila, floresta, lago, Cripta e Fortaleza têm filtro, ganho e eventos próprios (pássaros, */
    var ambNodes = null, ambRegion = null, ambEventTimer = null;
    var AMB_REGION = {
      titulo:    { f: 420, g: 0, drone: 0 }, // vento do título vem do módulo da tela inicial
      vila:      { f: 420, g: 0.045, drone: 0 },
      floresta:  { f: 300, g: 0.055, drone: 0 },
      lago:      { f: 540, g: 0.060, drone: 0 },
      costa:     { f: 620, g: 0.065, drone: 0 }, // r67: mar, não vento de vila
      fortaleza: { f: 240, g: 0.050, drone: 0.012 },
      cripta:    { f: 160, g: 0.035, drone: 0.028 },
      minas:     { f: 200, g: 0.040, drone: 0.020 },
      coracao:   { f: 150, g: 0.035, drone: 0.030 },
      batalha:   { f: 300, g: 0.040, drone: 0 },
      chefe:     { f: 220, g: 0.045, drone: 0.015 }
    };
    var duckTarget = 1;
    function applyDucking() {
      // r134 (A3): ducking — música abaixa em diálogo (0,45) e no
      // telegraph pesado/carga de chefe (0,6), volta suave (tau 0,25).
      var want = 1;
      if (typeof S !== "undefined" && S) {
        if (S.mode === "dialog") want = 0.45;
        else if (S.battle && S.battle.isBoss && S.battle.intent &&
                 (S.battle.intent.type === "heavy" || S.battle.intent.type === "carga"))
          want = 0.6;
      }
      if (Math.abs(want - duckTarget) < 0.01) return;
      duckTarget = want;
      if (audioCtx && BUS && BUS.musicDuck) {
        try { BUS.musicDuck.gain.setTargetAtTime(want, audioCtx.currentTime, 0.25); }
        catch (e) {}
      }
    }
    function setAudioScene(scene) {
      applyDucking();
      // r67: Minas/Coração usam o ambiente próprio (entradas
      // minas/coracao eram mortas: cena "cripta" virava região).
      var region = (scene === "vila" || scene === "cripta") ? regionAtHero() : scene;
      if (MUSIC.scene === scene && ambRegion === region) return;
      var sceneChanged = MUSIC.scene !== scene;
      MUSIC.scene = scene;
      ambRegion = region;
      if (sceneChanged) {
        MUSIC.step = 0;
        if (audioCtx && BUS) {
          var t = audioCtx.currentTime;
          try {
            BUS.musicFade.gain.cancelScheduledValues(t);
            BUS.musicFade.gain.setValueAtTime(BUS.musicFade.gain.value, t);
            BUS.musicFade.gain.linearRampToValueAtTime(0.0001, t + 0.16);
            BUS.musicFade.gain.linearRampToValueAtTime(1, t + 0.55);
            MUSIC.nextTime = Math.max(MUSIC.nextTime, t + 0.17);
          } catch (e) {}
        }
      }
      updateAmbience();
    }
    function startAmbience() {
      if (!audioCtx || !BUS || ambNodes) return;
      try {
        var len = 2 * audioCtx.sampleRate;
        var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        var d = buf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
        var src = audioCtx.createBufferSource(); src.buffer = buf; src.loop = true;
        var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
        var g = audioCtx.createGain(); g.gain.value = 0.05;
        src.connect(f); f.connect(g); g.connect(BUS.ambient);
        var drone = audioCtx.createOscillator(); drone.type = "sine"; drone.frequency.value = 55;
        var dg = audioCtx.createGain(); dg.gain.value = 0;
        drone.connect(dg); dg.connect(BUS.ambient);
        src.start(); drone.start();
        ambNodes = { filter: f, gain: g, droneGain: dg };
        updateAmbience();
        if (!ambEventTimer) ambEventTimer = setInterval(ambienceEvent, 1100);
      } catch (e) { ambNodes = null; }
    }
    function updateAmbience() {
      if (!ambNodes || !audioCtx) return;
      var p = AMB_REGION[ambRegion] || AMB_REGION.vila;
      var t = audioCtx.currentTime;
      try {
        // crossfade de ~0,5–1,5 s entre regiões (tau 0,45)
        ambNodes.filter.frequency.setTargetAtTime(p.f, t, 0.45);
        ambNodes.gain.gain.setTargetAtTime(p.g, t, 0.45);
        ambNodes.droneGain.gain.setTargetAtTime(p.drone, t, 0.45);
      } catch (e) {}
    }
    function ambienceEvent() {
      if (!audioCtx || !BUS || !soundOn || document.hidden) return;
      if (audioCtx.state !== "running") return;
      var r = Math.random();
      if ((ambRegion === "vila" || ambRegion === "floresta") && phase() === "Dia" && r < 0.30) {
        // pássaros discretos de dia
        var base = 2200 + Math.random() * 700;
        tone(base, .07, "sine", .010, 0, "ambiente");
        tone(base * 1.25, .06, "sine", .008, .09, "ambiente");
      } else if (ambRegion === "costa" && r < 0.50) {
        tone(120 + Math.random() * 30, 1.4, "sine", .012, 0, "ambiente"); // onda quebrando
        tone(300 + Math.random() * 60, .8, "sine", .006, .35, "ambiente"); // espuma
      } else if ((ambRegion === "minas" || ambRegion === "coracao") && r < 0.30) {
        tone(1400 + Math.random() * 600, .03, "square", .004, 0, "ambiente"); // estalo de brasa
      } else if (ambRegion === "lago" && r < 0.45) {
        tone(170 + Math.random() * 40, .7, "sine", .010, 0, "ambiente"); // água suave
      } else if (ambRegion === "cripta" && r < 0.35) {
        tone(880, .05, "sine", .012, 0, "ambiente"); // gotejamento
        tone(520, .09, "sine", .010, .07, "ambiente");
      } else if (ambRegion === "fortaleza" && r < 0.35) {
        tone(88, 1.1, "sawtooth", .006, 0, "ambiente"); // vento nas muralhas
      } else if (ambRegion === "floresta" && phase() === "Noite" && r < 0.22) {
        tone(1175, .12, "sine", .008, 0, "ambiente"); // coruja distante
        tone(988, .16, "sine", .007, .18, "ambiente");
      }
    }
    try {
      window.__ALDENOR_AUDIO__ = {
        vols: function () { return Object.assign({}, audioVols); },
        setVolume: setBusVolume,
        scene: function () { return MUSIC.scene; },
        region: function () { return ambRegion; },
        state: function () { return audioCtx ? audioCtx.state : "sem-contexto"; },
        voices: function () { return voicePool.length; },
        duck: function () { return duckTarget; },
        ensure: ensureAudio
      };
    } catch (e) {}

