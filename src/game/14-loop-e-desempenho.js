    /* ============================================================
       3.0 — Etapa 5: PERFORMANCE
       - Renderização por requestAnimationFrame (como já era).
       - Simulação visual/exploração em PASSO FIXO de 1/60 s, com
         acumulador e TETO de 5 passos por quadro: se o aparelho não
         acompanha, o atraso excedente é descartado (sem espiral de
         morte) em vez de travar os controles.
       - Aba em segundo plano: ao voltar, acumulador e relógio são
         zerados (ver visibilitychange) — nenhum salto de simulação.
       - Combate NÃO entra no passo fixo: continua por comando
         discreto (battleAct), síncrono, como sempre.
       - Aparelho lento (média de quadro alta por um tempo): o modo
         lowFx reduz partículas/efeitos PRIMEIRO — controles, passo
         fixo e comandos nunca são degradados.
       ============================================================ */
    var STEP_MS = 1000 / 60, MAX_SIM_STEPS = 5, simAcc = 0;
    var perfEmaMs = 16, lowFxMode = false, lowFxStreak = 0;
    /* Medidor de desempenho (Ajustes > Medidor de FPS): anéis de
       intervalos e de trabalho por quadro (últimos 240), médias por
       seção de desenho e leitura p50/p95. Só observa: com o medidor
       desligado, o caminho quente paga um teste booleano por quadro.
       A preferência fica neste navegador, fora do save. */
    var prefPerfHud = false;
    try { prefPerfHud = window.localStorage.getItem("aldenor.perf") === "1"; } catch (e) {}
    var PERF = {
      on: prefPerfHud, idx: 0, count: 0, frames: 0, markT: 0,
      interval: new Float32Array(240), work: new Float32Array(240),
      sec: { tiles: 0, ents: 0, light: 0, amb: 0, battle: 0, minimap: 0 },
      secN: { tiles: 0, ents: 0, light: 0, amb: 0, battle: 0, minimap: 0 },
      ops: { rect: 0, img: 0, grad: 0, arc: 0 }, opsFrames: 0,
      opsFrame: { rect: 0, img: 0, grad: 0, arc: 0 }, opsInstalled: false
    };
    /* Contagem exata de operações de desenho por quadro (só com o
       medidor ligado): comparável entre builds mesmo onde o relógio
       do navegador é grosseiro ou a aba é estrangulada. */
    function perfInstallOps() {
      if (PERF.opsInstalled || typeof CanvasRenderingContext2D === "undefined") return;
      PERF.opsInstalled = true;
      var proto = CanvasRenderingContext2D.prototype;
      [["fillRect", "rect"], ["drawImage", "img"],
       ["createLinearGradient", "grad"], ["createRadialGradient", "grad"],
       ["arc", "arc"], ["ellipse", "arc"]].forEach(function (pair) {
        var orig = proto[pair[0]];
        if (!orig) return;
        proto[pair[0]] = function () {
          if (PERF.on) PERF.opsFrame[pair[1]]++;
          return orig.apply(this, arguments);
        };
      });
    }
    function perfBegin() { if (PERF.on) PERF.markT = performance.now(); }
    function perfMark(name) {
      if (!PERF.on) return;
      var n = performance.now();
      PERF.sec[name] += n - PERF.markT; PERF.secN[name]++;
      PERF.markT = n;
    }
    function perfPct(ring, count, q) {
      if (!count) return 0;
      var a = Array.prototype.slice.call(ring, 0, count).sort(function (x, y) { return x - y; });
      return a[Math.min(count - 1, Math.floor(q * count))];
    }
    function perfStats() {
      var n = PERF.count, i, si = 0, sw = 0, ni = 0;
      for (i = 0; i < n; i++) {
        sw += PERF.work[i];
        if (PERF.interval[i] <= 100) { si += PERF.interval[i]; ni++; } // ignora pausas de aba estrangulada
      }
      var sec = {};
      for (var k in PERF.sec) sec[k] = PERF.secN[k] ? PERF.sec[k] / PERF.secN[k] : 0;
      return {
        frames: n,
        fps: ni && si > 0 ? 1000 / (si / ni) : 0,
        intervalP50: perfPct(PERF.interval, n, 0.5),
        intervalP95: perfPct(PERF.interval, n, 0.95),
        workAvg: n ? sw / n : 0,
        workP95: perfPct(PERF.work, n, 0.95),
        sec: sec, lowFx: lowFxMode,
        ops: {
          rect: PERF.opsFrames ? PERF.ops.rect / PERF.opsFrames : 0,
          img: PERF.opsFrames ? PERF.ops.img / PERF.opsFrames : 0,
          grad: PERF.opsFrames ? PERF.ops.grad / PERF.opsFrames : 0,
          arc: PERF.opsFrames ? PERF.ops.arc / PERF.opsFrames : 0
        }
      };
    }
    function perfFrame(dtMs, workMs) {
      PERF.ops.rect += PERF.opsFrame.rect; PERF.ops.img += PERF.opsFrame.img;
      PERF.ops.grad += PERF.opsFrame.grad; PERF.ops.arc += PERF.opsFrame.arc;
      PERF.opsFrames++;
      PERF.interval[PERF.idx] = dtMs; PERF.work[PERF.idx] = workMs;
      PERF.idx = (PERF.idx + 1) % 240;
      if (PERF.count < 240) PERF.count++;
      if (++PERF.frames % 30 === 0) perfRenderHud();
    }
    function perfRenderHud() {
      var el = document.getElementById("perfHud");
      if (!el || el.hidden) return;
      var st = perfStats();
      function f(v) { return v.toFixed(1); }
      var titleLine = "";
      try {
        if (window.AldenorTitle && window.AldenorTitle.perf && S && S.mode === "title") {
          var tp = window.AldenorTitle.perf();
          if (tp) titleLine = "\ntítulo méd " + f(tp.avg) + " p95 " + f(tp.p95) + " ms";
        }
      } catch (e) {}
      el.textContent =
        "FPS " + f(st.fps) + " · p50 " + f(st.intervalP50) + " p95 " + f(st.intervalP95) +
        "\ntrab " + f(st.workAvg) + "/" + f(st.workP95) + "ms · lowFx " + (st.lowFx ? "sim" : "não") +
        "\nrect " + Math.round(st.ops.rect) + " img " + Math.round(st.ops.img) +
        " grad " + Math.round(st.ops.grad) + " arco " + Math.round(st.ops.arc) + " /quadro" +
        "\ntiles " + f(st.sec.tiles) + " ents " + f(st.sec.ents) + " luz " + f(st.sec.light) +
        " amb " + f(st.sec.amb) + " bat " + f(st.sec.battle) + " mini " + f(st.sec.minimap) +
        "\nbacking " + canvas.width + "×" + canvas.height +
        " vista " + Math.round(CAM.viewW) + "×" + Math.round(CAM.viewH) + titleLine;
    }
    function setPerfHud(v) {
      prefPerfHud = !!v; PERF.on = prefPerfHud;
      if (PERF.on) perfInstallOps();
      PERF.idx = 0; PERF.count = 0; PERF.frames = 0;
      PERF.ops = { rect: 0, img: 0, grad: 0, arc: 0 }; PERF.opsFrames = 0;
      for (var k in PERF.sec) { PERF.sec[k] = 0; PERF.secN[k] = 0; }
      try { window.localStorage.setItem("aldenor.perf", prefPerfHud ? "1" : "0"); } catch (e) {}
      var el = document.getElementById("perfHud");
      if (el) el.hidden = !prefPerfHud;
      if (prefPerfHud) perfRenderHud();
    }
    function perfAdapt(dtMs) {
      if (!(dtMs > 0)) return;
      perfEmaMs = perfEmaMs * 0.95 + Math.min(dtMs, 100) * 0.05;
      if (!lowFxMode) {
        if (perfEmaMs > 26) { lowFxStreak++; if (lowFxStreak >= 45) { lowFxMode = true; lowFxStreak = 0; } }
        else lowFxStreak = 0;
      } else {
        if (perfEmaMs < 19) { lowFxStreak++; if (lowFxStreak >= 120) { lowFxMode = false; lowFxStreak = 0; } }
        else lowFxStreak = 0;
      }
    }
    function stepSim() {
      tick++;
      if (S.battle) {
        if (S.battle.flash > 0) S.battle.flash--;
        if (S.battle.pFlash > 0) S.battle.pFlash--;
        if (S.battle.spark > 0) S.battle.spark--;
        if (S.battle.eSquashT > 0) S.battle.eSquashT--;
        if (S.battle.pSquashT > 0) S.battle.pSquashT--;
        if (S.battle.slashT > 0) S.battle.slashT--;
        if (S.battle.stormT > 0) S.battle.stormT--;
        if (S.battle.healT > 0) S.battle.healT--;
        if (S.battle.shieldT > 0) S.battle.shieldT--;
        /* Avanço/recuo são coreografia: segurados pelo hit-stop
           junto com a pose, sem timer de parede escapando da pausa. */
        if (S.battle.pLungeT > 0 && --S.battle.pLungeT <= 0) S.battle.pLunge = 0;
        if (S.battle.eLungeT > 0 && --S.battle.eLungeT <= 0) S.battle.eLunge = 0;
        stepAttackAnims(S.battle); // antecipação → execução → recuperação
      }
      updateProjectiles(); // coreografia; partículas/números vão no relógio de apresentação
      updateAmbient(); // Fase 3: partículas ambientais (só apresentação)
      if (!FX.closing) handleHeldKeys(); // movimento contínuo da exploração, no passo fixo
    }
    var belowGradCache = { key: "", grad: null };
    var loopErrShown = false;
    function loop() {
      try { loopFrame(); }
      catch (e) { // um quadro ruim nunca mata o jogo: registra e segue
        if (!loopErrShown) {
          loopErrShown = true;
          try {
            canvas.dataset.loopError = String((e && e.stack) || e).slice(0, 400);
            var ph = document.getElementById("perfHud");
            if (ph) { ph.hidden = false; ph.textContent = "ERRO: " + String((e && e.stack) || e).slice(0, 300); }
          } catch (e2) {}
        }
        requestAnimationFrame(loop);
      }
    }
    function loopFrame() {
      var perfT0 = PERF.on ? performance.now() : 0;
      if (PERF.on) PERF.opsFrame = { rect: 0, img: 0, grad: 0, arc: 0 };
      var nowMs = fxNow();
      var prevMs = FX.lastFrameMs;
      var dtMs = prevMs ? Math.min(250, nowMs - prevMs) : 16;
      FX.lastFrameMs = nowMs;
      /* Aperto cronometrado (Fase 5): acumula apenas com batalha
         visível, comandos habilitados e fora da fase inimiga. O
         vencimento dos 42 s só encerra a elegibilidade ao bônus. */
      if (S.mode === "battle" && S.battle && S.battle.chapter === 2 &&
          S.battle.aperto && S.battle.aperto.ativo && !S.battle.busy &&
          !FX.transition && !document.hidden && !prefSemCronometro) {
        var ap = S.battle.aperto;
        ap.tempoMs += dtMs;
        if (nowMs - ap.lastUi > 250) {
          ap.lastUi = nowMs;
          var clockEl = document.querySelector(".aperto-clock");
          if (clockEl) clockEl.textContent = apertoClockText(S.battle);
        }
      }
      FX.emitBudget = fxEmitCap(); // teto de emissão de partículas deste quadro
      perfAdapt(dtMs);
      /* Hit-stop (Fase 3): segura a pose e a progressão da
         coreografia subtraindo do avanço a interseção do quadro
         com o intervalo da pausa — inclusive quando o quadro
         atravessa o fim dela. Callbacks de regras, janela de
         entrada, RNG e prazos de turno seguem separados: turnos,
         dano e saves não dependem deste relógio. */
      var blockedMs = 0;
      if (prevMs && FX.hitStopUntil > prevMs)
        blockedMs = Math.max(0, Math.min(nowMs, FX.hitStopUntil) -
          Math.max(prevMs, FX.hitStopStart));
      simAcc += Math.max(0, dtMs - blockedMs);
      var steps = 0;
      while (simAcc >= STEP_MS && steps < MAX_SIM_STEPS) { stepSim(); steps++; simAcc -= STEP_MS; }
      if (steps >= MAX_SIM_STEPS) simAcc = 0; // descarta o atraso: sem espiral
      /* Shake, flash, squash, partículas e números avançam no
         relógio de apresentação, também durante o hit-stop. */
      updateFxPresentation(dtMs);
      if (FX.closing && nowMs >= FX.closing.until) {
        /* Fim do encerramento da derrota terminal: o trauma zera ao
           sair da batalha e a celebração da vitória entra na
           exploração. */
        FX.closing = null;
        juiceExitBattle();
        var celebrate = FX.pendingCelebration;
        FX.pendingCelebration = null;
        if (celebrate) celebrate();
      }
      /* leva181: gate de desenho — simulação intacta, desenho ≤60/s
         (120Hz não dobra fill) e ≤30/s atrás de folha/menu/diálogo. */
      var folhaAberta = ["menu","journal","talents","bag","bestiary","achv","save","help","settings","dialog","shop"].indexOf(S.mode) >= 0;
      var gateMs = folhaAberta ? 33 : 16;
      if (FX.lastDrawMs && nowMs - FX.lastDrawMs < gateMs) {
        if (PERF.on) perfFrame(dtMs, performance.now() - perfT0);
        requestAnimationFrame(loop); return;
      }
      FX.lastDrawMs = nowMs;
      if (S.mode === "title") { // tela inicial integrada cobre a tela: nada de desenhar o mundo atrás
        if (PERF.on) perfFrame(dtMs, performance.now() - perfT0);
        requestAnimationFrame(loop);
        return;
      }
      resizeCanvas(); // viewport/DPR/backing; snap em resize, também atrás de batalha/menu
      updateCamera(dtMs);
      if (S.battle || FX.closing) updateBattleCam(dtMs);
      setAudioScene(currentAudioScene()); // música adaptativa por cena (Etapa 4b)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#17212B"; ctx.fillRect(0, 0, canvas.width, canvas.height); // margem neutra
      // Retrato: o zoom GERAL é uma cena 3:2 logo abaixo do HUD e a
      // exploração aproximada preenche o viewport inteiro. A batalha
      // em retrato tem composição própria (abaixo): cena ampliada e
      // centrada na zona acima da folha, fundo do bioma contínuo.
      var arenaBattle = S.battle || (FX.closing && FX.closing.battle) || null;
      var portraitBattle = CAM.portrait && arenaBattle && CAM.cssW > 10 && CAM.cssH > 10;
      var sceneRect = (CAM.portrait && !arenaBattle && CAM.mode === "geral") ? sceneRectCss() : null;
      var destY = 0, destH = canvas.height;
      if (sceneRect && CAM.cssH > 0) {
        destY = Math.round(sceneRect.y * canvas.height / CAM.cssH);
        destH = Math.round(sceneRect.h * canvas.height / CAM.cssH);
        // abaixo da cena GERAL, o fundo continua em degradê escuro
        var gradKey = destY + ":" + destH + ":" + canvas.height;
        if (belowGradCache.key !== gradKey) {
          belowGradCache.key = gradKey;
          belowGradCache.grad = ctx.createLinearGradient(0, destY + destH, 0, canvas.height);
          belowGradCache.grad.addColorStop(0, "#1B2A22");
          belowGradCache.grad.addColorStop(1, "#101820");
        }
        ctx.fillStyle = belowGradCache.grad;
        ctx.fillRect(0, destY + destH, canvas.width, canvas.height - destY - destH);
      }
      if (arenaBattle) {
        /* Batalha: espaço lógico 480×320, cabendo no quadro e
           centrada (no desktop 16:9 sobram margens laterais
           escuras; nos demais formatos o encaixe é exato, como
           antes). A arena recebe a câmera base + o deslocamento de
           impacto, arredondado só na transformação final; HUD,
           telegraphs e números são desenhados fora dela, na
           câmera base. No encerramento da derrota terminal a arena
           fica mais um instante para o impacto ser visto. */
        var bk, bX, bY;
        if (portraitBattle) {
          /* Arena dominante em retrato: a cena 480×320 é ampliada
             até o limite em que herói (conteúdo a partir de x=40) e
             aliado (até x=392) continuam inteiros na tela, centrada
             na zona livre acima da folha de comandos (topo medido
             em resizeCanvas). O fundo do bioma preenche o restante
             da zona — sem vão entre cena e folha. */
          var k = canvas.width / CAM.cssW; // backing por px CSS
          var regionH = CAM.battlePanelTop > 10 ? CAM.battlePanelTop : CAM.cssH * 0.62;
          /* r102 (L12-1): reserva o topo p/ o HUD do DOM (68px CSS) e
             corta 24px lógicos de céu vazio — a placa do chefe nasce
             abaixo do HUD mesmo a 320×568, sem encolher além disso. */
          var topReserve = 68, skyCrop = 24;
          var s = Math.min(CAM.cssW / 361, 1.12,
            Math.max(0.3, (regionH - topReserve) / (BATTLE_H - skyCrop)));
          var sceneY = topReserve +
            Math.max(0, (regionH - topReserve - (BATTLE_H - skyCrop) * s) / 2);
          bk = s * k; CAM.battleScale = s;
          bX = ((CAM.cssW - 361 * s) / 2 - 40 * s) * k;
          bY = (sceneY - skyCrop * s) * k;
          drawBattlePortraitFill(battleBiome(), bX, BATTLE_W * bk,
            sceneY * k, (BATTLE_H - skyCrop) * bk, regionH * k);
        } else {
          CAM.battleScale = 1;
          bk = Math.min(canvas.width / BATTLE_W, destH / BATTLE_H);
          bX = (canvas.width - BATTLE_W * bk) / 2;
          bY = destY + (destH - BATTLE_H * bk) / 2;
        }
        var baseDX = BCAM.cx - BATTLE_W / 2, baseDY = BCAM.cy - BATTLE_H / 2;
        ctx.setTransform(bk, 0, 0, bk,
          Math.round(bX + (FX.shakeX - baseDX) * bk),
          Math.round(bY + (FX.shakeY - baseDY) * bk));
        perfBegin();
        drawBattle(arenaBattle); drawLuaFx("battle"); drawFxParticles("battle"); drawFxProjectiles();
        ctx.setTransform(bk, 0, 0, bk,
          Math.round(bX - baseDX * bk), Math.round(bY - baseDY * bk));
        drawBattleHud(arenaBattle); drawFxNumbers("battle");
        perfMark("battle");
      } else {
        /* Exploração: mundo 1:1 no offscreen do tamanho da vista,
           só com translação da câmera (recorte), e ampliação no
           drawImage para o backing inteiro. renderScale é derivado
           da vista NESTE quadro (backing ÷ vista), nunca lido de
           cache. Em APROXIMADO a vista é 168–240 px de mundo e o
           destino é sempre 720×480: Kael sai 2–2,86× maior que em
           GERAL (vista 480×320) no mesmo viewport, por construção. */
        var vw = Math.max(1, Math.round(CAM.viewW)), vh = Math.max(1, Math.round(CAM.viewH));
        /* Offscreen com 1 px de folga em cada lado: o mundo é
           desenhado 1:1 no piso inteiro da câmera (rx/ry) e a
           fração sub-pixel entra no recorte de origem do blit,
           amostrado na resolução do backing. Sem isto a câmera
           avançava em saltos de 1 px de mundo (×3–4 na tela) em
           instantes irregulares — o tremor ao andar. */
        if (worldCanvas.width !== vw + 2 || worldCanvas.height !== vh + 2) {
          worldCanvas.width = vw + 2; worldCanvas.height = vh + 2;
        }
        CAM.renderScale = canvas.width / vw;
        var mainCtx = ctx;
        ctx = worldCtx;
        try {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = "#17212B"; ctx.fillRect(0, 0, vw + 2, vh + 2); // margem neutra fora do mundo
          /* Exploração: offset de impacto sempre (0,0) — passo não treme. */
          ctx.setTransform(1, 0, 0, 1, 1 - CAM.rx, 1 - CAM.ry);
          drawExplore(); drawLuaFx("explore"); drawFxParticles("explore"); drawFxNumbers("explore");
        } finally {
          ctx = mainCtx;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(worldCanvas,
          1 + (CAM.x - CAM.rx), 1 + (CAM.y - CAM.ry), vw, vh,
          0, destY, canvas.width, destH);
        /* Textos/marcadores nítidos sobre o blit (resolução do
           backing, não da grade de pixels do mundo). */
        var hsx = canvas.width / vw, hsy = destH / vh;
        if (hiTexts.length) {
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.lineJoin = "round";
          for (var hi = 0; hi < hiTexts.length; hi++) {
            var ht = hiTexts[hi];
            ctx.globalAlpha = ht.alpha;
            ctx.font = "bold " + Math.round(ht.size * hsx) + "px " + ht.font;
            ctx.lineWidth = Math.max(2, ht.size * hsx / 6);
            ctx.strokeStyle = "rgba(0,0,0,.85)";
            var hx = (ht.x - CAM.x) * hsx, hy = destY + (ht.y - CAM.y) * hsy;
            ctx.strokeText(ht.txt, hx, hy);
            ctx.fillStyle = ht.fill;
            ctx.fillText(ht.txt, hx, hy);
          }
          ctx.globalAlpha = 1;
          hiTexts.length = 0;
        }
        var coopHi = window.__ALDENOR_COOP__;
        if (coopHi && coopHi.drawHiOverlay)
          coopHi.drawHiOverlay(performance.now(), hsx, hsy, destY);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawBattleTransition(); // véu de entrada/saída sobre a cena
      if (tick % 6 === 0) { perfBegin(); drawMinimap(); perfMark("minimap"); } // minimapa a 10 Hz, custo baixo
      if (PERF.on) perfFrame(dtMs, performance.now() - perfT0);
      requestAnimationFrame(loop);
    }
    try {
      window.__ALDENOR_PERF__ = {
        stepMs: STEP_MS, maxSteps: MAX_SIM_STEPS,
        lowFx: function () { return lowFxMode; },
        emaMs: function () { return perfEmaMs; },
        particleCap: fxParticleCap,
        stats: perfStats, setHud: setPerfHud,
        hudOn: function () { return prefPerfHud; }
      };
      if (window.__ALDENOR_FX__) window.__ALDENOR_FX__.lowFx = function () { return lowFxMode; };
    } catch (e) {}

