    /* ---------- Canvas ---------- */
    var canvas = document.getElementById("game");
    /* r107 (L19-2): reset de GPU não vira tela preta permanente —
       preventDefault permite restaurar; na volta, caches de desenho
       caem e o quadro é remedido/redesenhado sem recarregar. */
    (function () {
      var alvos = [canvas, document.getElementById("minimap")];
      alvos.forEach(function (cv) {
        if (!cv || !cv.addEventListener) return;
        cv.addEventListener("contextlost", function (e) {
          e.preventDefault();
          try { pushToast("A tela piscou (contexto gráfico perdido). Restaurando…", "info"); } catch (err) {}
        });
        cv.addEventListener("contextrestored", function () {
          try { BACKDROP_CACHE = {}; } catch (err) {}
          try { minimapTerrain = {}; } catch (err) {}
          try { resizeCanvas(true); } catch (err) {}
          try { pushToast("Tela restaurada. Sua jornada continua.", "info"); } catch (err) {}
        });
      });
    })();
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    /* Canvas offscreen da exploração (correção 2 da Fase 1): o mundo
       é desenhado 1:1 em px de mundo, num bitmap do tamanho exato
       da vista (viewW×viewH), e depois AMPLIADO para o backing
       inteiro via drawImage com retângulo de destino 720×480.
       A ampliação mora no tamanho do destino do drawImage — não
       depende de setTransform de escala, de CSS, do tamanho do
       elemento nem de escala em cache: vista menor que o mundo
       (APROXIMADO) vira, por construção, tiles e Kael maiores na
       tela que na vista do mapa inteiro (GERAL). */
    var worldCanvas = document.createElement("canvas");
    var worldCtx = worldCanvas.getContext("2d");
    var tick = 0;

    /* ---------- Câmera de exploração (3.1 — Fase 1) ----------
       Espaços separados, sem tocar em regra nenhuma:
       - mundo: COLS×ROWS tiles de TILE px = 480×320 px de mundo;
       - vista (viewW×viewH): janela do mundo, em px de mundo;
       - viewport CSS: tamanho do canvas na página;
       - backing FIXO de 720×480 (o do HTML), nunca redimensionado
         por JS: a escala de renderização é backing ÷ vista.
       Correção pós-validação ao vivo da v15: o caminho antigo
       derivava a escala de clientWidth × DPR e redimensionava o
       backing a cada quadro; no link compartilhado o zoom não
       apareceu (mapa inteiro em APROXIMADO e GERAL). O caminho
       novo não depende dessas medições para existir: a vista é
       derivada do MODO a cada quadro (APROXIMADO sempre entre
       168 e 240 px de mundo, GERAL sempre 480), a medição CSS
       só calibra dentro dessa faixa e tem fallbacks, e a
       transformação é backing ÷ vista — sem medição nenhuma, o
       padrão já é a vista aproximada de 180×120.
       Correção 2 (revalidação da v16: recorte ok, ampliação não
       apareceu no link): a ampliação saiu do setTransform de
       escala e virou estrutural — o mundo é desenhado 1:1 num
       offscreen do tamanho da vista e ampliado via drawImage
       para o backing inteiro (ver loop). Escala derivada da
       vista a cada quadro, sem cache.
       A transformação câmera+escala vale SÓ para o mundo da
       exploração: HUD, painel, D-pad e botões são DOM e não
       escalam; a batalha mantém o espaço lógico próprio de
       480×320 (backing = 480 × battleScale inteiro) e não muda.
       Zoom APROXIMADO (padrão): mira escala CSS de 2 px por px de
       mundo — Kael, sprite de 16 px, com ~32 CSS px de altura —
       com a vista quantizada em passos de 12 px de mundo e o zoom
       preso entre 2× e ~2,86× em relação à visão geral. No celular
       (canvas ~362 CSS px) a vista é 180×120 (zoom 2,67×, Kael
       ~32 CSS px, ~11×7,5 tiles de contexto); no desktop (canvas
       ~612 CSS px) a vista abre até 240×160 (zoom 2×, Kael ~41 CSS
       px, mais caminho visível). Zoom GERAL é a visão antiga do
       mapa inteiro, como opção no MENU. Sem zoom pulsante: a vista
       só muda em resize/rotação ou ao alternar a opção, sempre com
       snap. Só apresentação: colisão, spawn, encontros, velocidade,
       save e combate nunca leem a câmera. */
    /* CAMERA-BEGIN (bloco extraível para testes de código) */
    var WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;
    var BATTLE_W = 480, BATTLE_H = 320;
    var BACKING_W = 720, BACKING_H = 480; // backing fixo do canvas (HTML)
    var CAM = {
      x: 0, y: 0, rx: 0, ry: 0, viewW: 180, viewH: 120, deadW: 60, deadH: 90,
      mode: "aproximado", zoom: WORLD_W / 180, cssW: 0, cssH: 0,
      cssScale: 2, heroCssH: 32, renderScale: BACKING_W / 180, battleScale: BACKING_W / BATTLE_W,
      portrait: false, desktop: false, backingW: BACKING_W, backingH: BACKING_H,
      battlePanelTop: 0, // retrato: topo CSS da folha de batalha (arena acima dela)
      snapPending: true, lastMapId: null, lastPx: null, lastPy: null,
      /* Fase 3 (Juice): estado do filtro da câmera base — centro
         contínuo + look-ahead com transição de 500 ms. Separado da
         transformação de impacto, que na exploração é sempre (0,0). */
      cx: 90, cy: 60, laFromX: 0, laFromY: 0, laToX: 0, laToY: 0, laStart: 0
    };
    /* Direção da caminhada confirmada (só para o look-ahead):
       eventos de passo, pose e som ficam fora das entradas da
       câmera — ela lê a trajetória, nunca o passo em si. */
    var walkDirX = 0, walkDirY = 0, lastWalkStepAt = -1e9;
    /* Retrato ≤759px (refinamento mobile): a vista ocupa o viewport
       inteiro com escala CSS 2 (Kael 32px) e Kael fica ancorado em
       x = centro útil, pé em y = topo seguro + 310 +
       max(0, altura útil − 506)/2. A câmera pode passar das bordas
       do mapa; o cenário continua desenhado além delas (só arte).
       Fora do retrato, câmera e backing seguem exatamente como antes. */
    function portraitAnchorTarget(viewW, viewH) {
      var m = measurePortraitMetrics();
      var usefulW = Math.max(1, m.w - m.safeL - m.safeR);
      var usefulH = Math.max(1, m.h - m.safeT - m.safeB);
      var anchorX = m.safeL + usefulW / 2;
      var anchorY = m.safeT + 310 + Math.max(0, usefulH - 506) / 2;
      var scaleX = m.w > 0 ? m.w / viewW : 2;
      var scaleY = m.h > 0 ? m.h / viewH : 2;
      var a = heroAnchor();
      return { x: a.x - anchorX / scaleX, y: a.footY - anchorY / scaleY };
    }
    function portraitCamActive() { return CAM.portrait && CAM.mode !== "geral"; }
    function clampCameraAxis(v, view, world) {
      if (view >= world) return (world - view) / 2; // mundo menor que a vista: centraliza, margem neutra
      return Math.max(0, Math.min(world - view, v));
    }
    function clampCamCenter(v, view, world) {
      if (view >= world) return world / 2; // cena menor que o viewport: centraliza o eixo
      return Math.max(view / 2, Math.min(world - view / 2, v));
    }
    function heroAnchor() { // centro do herói; âncora no pé é a base do sprite (ordenação Y)
      /* Fase 3 (Juice): a câmera segue a trajetória LINEAR entre os
         centros dos segmentos de deslocamento confirmados, com os
         mesmos extremos e a mesma duração de 210 ms do deslize (r142) —
         nunca o tile lógico (salta 16 px por passo) nem o easing
         do sprite, que continua quase linear por conta própria.
         Segmentos confirmados emendam sem parar a câmera em cada
         centro: sem oscilação por tile, sem tremor ao andar. */
      var vx = S.px, vy = S.py;
      if (typeof WALK !== "undefined" && WALK.active && !prefReduceMotion &&
          WALK.mapId === S.mapId && WALK.toX === S.px && WALK.toY === S.py) {
        var t = Math.min(1, Math.max(0,
          (performance.now() - WALK.start) / WALK.dur));
        vx = WALK.fromX + (WALK.toX - WALK.fromX) * t;
        vy = WALK.fromY + (WALK.toY - WALK.fromY) * t;
      }
      return { x: vx * TILE + TILE / 2, y: vy * TILE + TILE / 2, footY: (vy + 1) * TILE };
    }
    function cameraCenterTarget(viewW, viewH) {
      var a = heroAnchor();
      return {
        x: clampCameraAxis(a.x - viewW / 2, viewW, WORLD_W),
        y: clampCameraAxis(a.y - viewH / 2, viewH, WORLD_H)
      };
    }
    /* Filtro da câmera base (Fase 3): deadzone de 60×90 px lógicos
       centrada na câmera, look-ahead de até 80 px na direção
       normalizada da caminhada (transição de 500 ms a partir do
       offset corrente, também ao parar) e avanço por
       1 − exp(−8·dt). Estado: centro contínuo {cx, cy} + look-ahead.
       Função pura sobre o estado — o mesmo passo serve à exploração
       e à arena, e pode ser exercitado fora do jogo. */
    function juiceCamLookAhead(st, now) {
      var t = Math.min(1, Math.max(0, (now - st.laStart) / 500));
      return {
        x: st.laFromX + (st.laToX - st.laFromX) * t,
        y: st.laFromY + (st.laToY - st.laFromY) * t
      };
    }
    function juiceCamStep(st, focus, dir, now, dtMs, viewW, viewH, worldW, worldH) {
      var mag = Math.hypot(dir.x, dir.y);
      var tx = mag ? 80 * dir.x / mag : 0;
      var ty = mag ? 80 * dir.y / mag : 0;
      if (tx !== st.laToX || ty !== st.laToY) {
        var cur = juiceCamLookAhead(st, now - dtMs);
        st.laFromX = cur.x; st.laFromY = cur.y;
        st.laToX = tx; st.laToY = ty; st.laStart = now - dtMs;
      }
      var la = juiceCamLookAhead(st, now);
      var alpha = 1 - Math.exp(-8 * dtMs / 1000);
      var dx = focus.x + la.x - st.cx;
      var dy = focus.y + la.y - st.cy;
      var ex = dx - Math.max(-30, Math.min(30, dx)); // excesso além de 60/2
      var ey = dy - Math.max(-45, Math.min(45, dy)); // excesso além de 90/2
      st.cx = clampCamCenter(st.cx + alpha * ex, viewW, worldW);
      st.cy = clampCamCenter(st.cy + alpha * ey, viewH, worldH);
      return st;
    }
    function juiceCamResetLookAhead(st) {
      st.laFromX = 0; st.laFromY = 0; st.laToX = 0; st.laToY = 0; st.laStart = 0;
    }
    /* Câmera base da arena: âncora do layout do encontro, look-ahead
       0 durante toda a batalha, mesmo filtro e deadzone. O
       deslocamento de impacto entra por cima, só no desenho da
       arena; HUD e telegraphs ficam fora da transformação. */
    var BCAM = { cx: BATTLE_W / 2, cy: BATTLE_H / 2,
      laFromX: 0, laFromY: 0, laToX: 0, laToY: 0, laStart: 0 };
    function battleCamSnap() {
      BCAM.cx = BATTLE_W / 2; BCAM.cy = BATTLE_H / 2;
      juiceCamResetLookAhead(BCAM);
    }
    function updateBattleCam(dtMs) {
      if (!juiceLayerOn("camera")) { battleCamSnap(); return; }
      juiceCamStep(BCAM, { x: BATTLE_W / 2, y: BATTLE_H / 2 }, { x: 0, y: 0 },
        performance.now(), dtMs || 16, BATTLE_W, BATTLE_H, BATTLE_W, BATTLE_H);
    }
    function viewForCssWidth(cssW, mode) {
      if (mode === "geral") return { w: WORLD_W, h: WORLD_H };
      if (!(cssW > 0)) return { w: 180, h: 120 };
      var w = Math.round((cssW / 2) / 12) * 12; // escala CSS alvo 2 (Kael ~32 CSS px)
      w = Math.max(168, Math.min(240, w));      // zoom entre 2× e ~2,86×
      return { w: w, h: w * 2 / 3 };
    }
    /* Desktop 16:9 (janela ≥760px, fora do retrato): o quadro
       preenche o navegador ponta a ponta e a vista acompanha —
       escala CSS alvo ~4,5 (Kael ~72 px) em qualquer tamanho de
       janela, abrindo mais caminho quanto maior a tela. GERAL
       mostra o mapa inteiro em altura, com o cenário além das
       bordas preenchendo as laterais do 16:9. */
    function viewForDesktop(cssW, mode) {
      if (mode === "geral") return { w: WORLD_H * 16 / 9, h: WORLD_H };
      if (!(cssW > 0)) return { w: 320, h: 180 };
      var w = Math.round((cssW / 4.5) / 4) * 4;
      w = Math.max(272, Math.min(448, w));
      return { w: w, h: w * 9 / 16 };
    }
    function snapCamera() { // encaixe imediato: entrada de mapa, load, resize, teleporte
      if (typeof S === "undefined" || !S) return;
      var t = portraitCamActive() ? portraitAnchorTarget(CAM.viewW, CAM.viewH)
        : cameraCenterTarget(CAM.viewW, CAM.viewH);
      CAM.x = t.x; CAM.y = t.y; CAM.rx = Math.floor(t.x); CAM.ry = Math.floor(t.y);
      CAM.cx = t.x + CAM.viewW / 2; CAM.cy = t.y + CAM.viewH / 2;
      juiceCamResetLookAhead(CAM); // snap zera look-ahead e histórico
      CAM.snapPending = false; CAM.lastMapId = S.mapId; CAM.lastPx = S.px; CAM.lastPy = S.py;
    }
    function updateCamera(dtMs) {
      if (typeof S === "undefined" || !S) return;
      // Teleporte ou troca de mapa: snap, sem panorâmica atravessando o cenário.
      if (CAM.lastMapId !== null && (CAM.lastMapId !== S.mapId ||
          Math.abs(S.px - CAM.lastPx) > 2 || Math.abs(S.py - CAM.lastPy) > 2)) CAM.snapPending = true;
      if (CAM.snapPending) { snapCamera(); return; }
      var anchored = portraitCamActive();
      if (anchored) {
        /* Retrato ancorado é a câmera base nativa desse modo: Kael
           fica no ponto de ancoragem do layout (HUD/sheet), seguindo
           a trajetória linear do deslize. Sem bob, sem trauma. */
        var t = portraitAnchorTarget(CAM.viewW, CAM.viewH);
        if (!juiceLayerOn("camera")) { // filtro desligado/reduzir: direto à âncora
          CAM.x = t.x; CAM.y = t.y;
        } else {
          var k = 1 - Math.exp(-(dtMs || 16) / 38);
          CAM.x += (t.x - CAM.x) * k; CAM.y += (t.y - CAM.y) * k;
          if (Math.abs(t.x - CAM.x) < 0.01) CAM.x = t.x;
          if (Math.abs(t.y - CAM.y) < 0.01) CAM.y = t.y;
        }
        CAM.cx = CAM.x + CAM.viewW / 2; CAM.cy = CAM.y + CAM.viewH / 2;
        juiceCamResetLookAhead(CAM);
      } else if (!juiceLayerOn("camera")) {
        /* Filtro desligado (ou reduzir movimento): câmera base
           nativa — centro no herói pela trajetória linear, com o
           caminho de passos estável e sem bob ou trauma. */
        var c = cameraCenterTarget(CAM.viewW, CAM.viewH);
        CAM.x = c.x; CAM.y = c.y;
        CAM.cx = c.x + CAM.viewW / 2; CAM.cy = c.y + CAM.viewH / 2;
        juiceCamResetLookAhead(CAM);
      } else {
        /* Filtro da Fase 3: deadzone 60×90, look-ahead até 80 px na
           direção da caminhada e suavização 1 − exp(−8·dt), sobre a
           trajetória linear de 210 ms. */
        var now = performance.now();
        var moving = now - lastWalkStepAt < 300; // r142 proporcional à cadência
        juiceCamStep(CAM, heroAnchor(),
          moving ? { x: walkDirX, y: walkDirY } : { x: 0, y: 0 },
          now, dtMs || 16, CAM.viewW, CAM.viewH, WORLD_W, WORLD_H);
        CAM.x = CAM.cx - CAM.viewW / 2;
        CAM.y = CAM.cy - CAM.viewH / 2;
      }
      /* rx/ry = piso inteiro p/ renderização 1:1 no offscreen; a
         fração (CAM.x - CAM.rx) entra no recorte do blit final,
         dando câmera sub-pixel sem judder de 1 px de mundo. */
      CAM.rx = Math.floor(CAM.x); CAM.ry = Math.floor(CAM.y);
      CAM.lastMapId = S.mapId; CAM.lastPx = S.px; CAM.lastPy = S.py;
    }
    function visibleTileRange(marginTiles) {
      var m = marginTiles || 0;
      return {
        x0: Math.max(0, Math.floor(CAM.rx / TILE) - m),
        x1: Math.min(COLS - 1, Math.floor((CAM.rx + CAM.viewW - 1) / TILE) + m),
        y0: Math.max(0, Math.floor(CAM.ry / TILE) - m),
        y1: Math.min(ROWS - 1, Math.floor((CAM.ry + CAM.viewH - 1) / TILE) + m)
      };
    }
    function rectVisible(x, y, w, h, margin) {
      var m = margin || 0;
      return x + w + m >= CAM.rx && x - m <= CAM.rx + CAM.viewW &&
             y + h + m >= CAM.ry && y - m <= CAM.ry + CAM.viewH;
    }
    /* Hit-test de toque/clique no canvas (hoje não há interação
       direta no canvas; D-pad e ações seguem no espaço lógico):
       inversa da transformação, a partir do bounding rect. */
    var SCENE_RECT = { x: 0, y: 0, w: 0, h: 0 };
    function sceneRectCss() {
      // Retângulo CSS onde a cena 3:2 (batalha ou zoom GERAL) é desenhada
      // em retrato; nos demais casos, o canvas inteiro.
      var m = measurePortraitMetrics();
      if (!m.portrait) return null;
      SCENE_RECT.x = 0; SCENE_RECT.y = m.safeT + 76;
      SCENE_RECT.w = m.w; SCENE_RECT.h = m.w * 2 / 3;
      return SCENE_RECT;
    }
    function screenToWorld(clientX, clientY) {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      var rect = (CAM.portrait && CAM.mode === "geral") ? sceneRectCss() : null;
      var rx = rect ? rect.x : 0, ry = rect ? rect.y : 0;
      var rw = rect ? rect.w : r.width, rh = rect ? rect.h : r.height;
      var wx = CAM.x + (clientX - r.left - rx) / rw * CAM.viewW;
      var wy = CAM.y + (clientY - r.top - ry) / rh * CAM.viewH;
      return { x: wx, y: wy, tileX: Math.floor(wx / TILE), tileY: Math.floor(wy / TILE),
               inside: wx >= 0 && wy >= 0 && wx < WORLD_W && wy < WORLD_H };
    }
    function worldToScreen(wx, wy) {
      var r = canvas.getBoundingClientRect();
      var rect = (CAM.portrait && CAM.mode === "geral") ? sceneRectCss() : null;
      var rx = rect ? rect.x : 0, ry = rect ? rect.y : 0;
      var rw = rect ? rect.w : r.width, rh = rect ? rect.h : r.height;
      return { x: r.left + rx + (wx - CAM.x) / CAM.viewW * rw,
               y: r.top + ry + (wy - CAM.y) / CAM.viewH * rh };
    }
    /* Largura CSS do palco, com fallbacks: bounding rect, depois
       clientWidth, nunca maior que a janela. 0 = palco oculto
       (título) ou medição indisponível — nesse caso vale a última
       medição boa, ou a vista padrão aproximada de 180×120. A
       medição só calibra a vista dentro da faixa do modo; ela
       nunca decide SE há zoom. */
    function measureStageCssWidth() {
      var w = 0;
      try { w = canvas.getBoundingClientRect().width || 0; } catch (e) { w = 0; }
      if (!(w > 10)) w = canvas.clientWidth || 0;
      var iw = (typeof window !== "undefined" && window.innerWidth) || 0;
      if (w > 10 && iw > 10 && w > iw) w = iw; // medição inflada não alarga a vista
      return w > 10 ? w : 0;
    }
    var resizeMeasureAt = -1e9, resizeMeasuredW = 0, battlePanelMeasureAt = -1e9;
    function resizeCanvas(force) {
      var m = measurePortraitMetrics(); // já em cache por tamanho da janela
      var nowMs = performance.now();
      if (force || nowMs - resizeMeasureAt > 250) {
        resizeMeasuredW = measureStageCssWidth();
        resizeMeasureAt = nowMs;
      }
      /* Retrato em batalha: a arena ocupa a zona acima da folha de
         comandos, cuja altura muda com submenus/registro. Medição
         do topo da folha com throttle (5×/s), só apresentação. */
      if (m.portrait && typeof S !== "undefined" && S && S.mode === "battle" &&
          (force || nowMs - battlePanelMeasureAt > 200)) {
        battlePanelMeasureAt = nowMs;
        try {
          var panelEl = document.getElementById("panel");
          var panelTop = panelEl ? panelEl.getBoundingClientRect().top : 0;
          if (panelTop > 10) CAM.battlePanelTop = panelTop;
        } catch (e) {}
      }
      var measured = resizeMeasuredW;
      var cssW = measured || CAM.cssW || 0; // oculto/sem medição: última boa ou padrão
      var portrait = m.portrait && cssW > 10;
      /* Desktop = janela ≥760px fora do retrato mobile: quadro
         16:9 ponta a ponta (CSS) + vista/backing 16:9 aqui. */
      var desktop = !portrait && m.w >= 760 && cssW > 10;
      var cssH = portrait ? m.h : desktop ? cssW * 9 / 16 : cssW * 2 / 3;
      // Backing: fixo 720×480 na paisagem pequena; em retrato
      // acompanha o viewport com DPR limitado a 2 (área máxima
      // ~1,6 Mpx; texto/marcadores nítidos, playtest 2026-12-14); no desktop acompanha a largura do quadro em
      // 16:9 (960–1920), redimensionando com o navegador.
      var bw = BACKING_W, bh = BACKING_H;
      if (portrait) {
        var dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 3); // r113: DPR 3 com teto de área abaixo
        bw = Math.max(1, Math.round(cssW * dpr));
        bh = Math.max(1, Math.round(cssH * dpr));
        if (bw * bh > 2400000) {
          var shrink = Math.sqrt(2400000 / (bw * bh));
          bw = Math.max(1, Math.floor(bw * shrink));
          bh = Math.max(1, Math.floor(bh * shrink));
        }
      } else if (desktop) {
        bw = Math.max(960, Math.min(1920, Math.round(cssW)));
        bh = Math.round(bw * 9 / 16);
      }
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw; canvas.height = bh;
        ctx.imageSmoothingEnabled = false;
      }
      var view = (portrait && CAM.mode !== "geral")
        ? { w: cssW / 2, h: cssH / 2 } // escala CSS 2: Kael com 32px, vista = viewport
        : desktop ? viewForDesktop(cssW, CAM.mode)
        : viewForCssWidth(cssW, CAM.mode);
      var layoutChanged = view.w !== CAM.viewW || view.h !== CAM.viewH ||
        Math.abs(cssW - CAM.cssW) > 0.5 || Math.abs(cssH - CAM.cssH) > 0.5 ||
        portrait !== CAM.portrait || desktop !== CAM.desktop ||
        bw !== CAM.backingW || bh !== CAM.backingH;
      CAM.portrait = portrait; CAM.desktop = desktop; CAM.backingW = bw; CAM.backingH = bh;
      CAM.cssW = cssW; CAM.cssH = cssH;
      CAM.viewW = view.w; CAM.viewH = view.h;
      CAM.deadW = 60; CAM.deadH = 90; // Fase 3: deadzone fixa de 60×90 px lógicos
      CAM.zoom = WORLD_W / view.w;
      CAM.cssScale = (cssW > 10 ? cssW : view.w * 2) / view.w;
      CAM.heroCssH = TILE * CAM.cssScale;
      CAM.renderScale = bw / view.w;          // vista preenche o backing inteiro
      CAM.battleScale = Math.min(bw / BATTLE_W, bh / BATTLE_H); // batalha 480×320 cabe no backing, centrada
      if (layoutChanged) {
        snapCamera(); // resize/rotação/alternar zoom: snap (vale também atrás de batalha/menu)
        try { // diagnóstico invisível p/ validação ao vivo
          canvas.dataset.camMode = CAM.mode;
          canvas.dataset.camView = Math.round(view.w) + "x" + Math.round(view.h);
          canvas.dataset.camScale = String(Math.round(CAM.renderScale * 100) / 100);
          canvas.dataset.heroCssH = String(Math.round(CAM.heroCssH));
          canvas.dataset.camPortrait = portrait ? "1" : "0";
          canvas.dataset.backing = bw + "x" + bh;
        } catch (e) {}
      }
      return layoutChanged;
    }
    function setCameraMode(mode) {
      CAM.mode = mode === "geral" ? "geral" : "aproximado";
      resizeCanvas(true); snapCamera(); // diferença visual já neste quadro
      return CAM.mode;
    }
    /* CAMERA-END */
    window.addEventListener("resize", function () { resizeCanvas(true); });
    window.addEventListener("orientationchange", function () { resizeCanvas(true); });
    /* r113 (A1 115): barra do navegador/teclado virtual muda o
       visualViewport sem disparar resize da janela em todo aparelho. */
    try { if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { resizeCanvas(true); }); } catch (e) {}
    try {
      window.__ALDENOR_CAMERA__ = {
        cam: CAM, update: updateCamera, snap: snapCamera, setMode: setCameraMode,
        resize: resizeCanvas, screenToWorld: screenToWorld, worldToScreen: worldToScreen,
        visibleTileRange: visibleTileRange, rectVisible: rectVisible,
        viewForCssWidth: viewForCssWidth, clampAxis: clampCameraAxis,
        measureStageCssWidth: measureStageCssWidth, backing: { w: BACKING_W, h: BACKING_H },
        camStep: juiceCamStep, lookAhead: juiceCamLookAhead, battleCam: BCAM
      };
    } catch (e) {}

    /* r31: a mistura final usava >> (sinal): o bit de sinal se
       cancelava e o hash vivia em [0, 0.5) — todo limiar visual
       acima de 0.5 (mancha de tile, copa grande, tocha/vela da
       Cripta, flores, frutos) nunca disparava. >>> restaura
       [0, 1) e a variação desenhada volta a existir. */
    function hash(x, y) {
      var n = (x * 374761393 + y * 668265263) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }

    /* ============================================================
       3.1 Fase 3 — NÚCLEO VISUAL: biomas, iluminação, ambiente
       Tudo aqui é apresentação: os 2 mapas lógicos, colisão,
       spawn, encontros e regras continuam vindo da grade. As
       variantes decorativas são determinísticas por coordenada
       (hash) e as partículas usam um RNG visual próprio (vrnd),
       que nunca toca o RNG de combate nem o Math.random do loot.
       ============================================================ */
    var visualSeed = 0xA17E30;
    function vrnd() {
      visualSeed = (Math.imul(visualSeed, 1664525) + 1013904223) >>> 0;
      return visualSeed / 4294967296;
    }
    function hash2(x, y, salt) { return hash(x * 3 + salt * 97, y * 5 + salt * 57); }

    /* Preferências de apresentação da Fase 3 (qualidade e HUD),
       guardadas neste navegador como áudio/acessibilidade — NÃO
       entram no save do jogo nem mudam o schema. */
    var prefQualityLow = false, prefHudCompact = false;
    /* Traçado dourado da missão: ligado por padrão; preferência
       deste navegador, fora do save, como qualidade/HUD. */
    var prefGuideTrail = true;
    (function initVisualPrefs() {
      try {
        prefQualityLow = window.localStorage.getItem("aldenor.qualidade") === "baixa";
        prefHudCompact = window.localStorage.getItem("aldenor.hud") === "compacto";
        prefGuideTrail = window.localStorage.getItem("aldenor.guia.missao") !== "0";
      } catch (e) { /* sem armazenamento: valem os padrões da sessão */ }
    })();
    function setGuideTrail(v) {
      prefGuideTrail = !!v;
      try { window.localStorage.setItem("aldenor.guia.missao", prefGuideTrail ? "1" : "0"); } catch (e) {}
    }
    function lowQuality() { return lowFxMode || prefQualityLow; }
    function setQualityLow(v) {
      prefQualityLow = !!v;
      try { window.localStorage.setItem("aldenor.qualidade", prefQualityLow ? "baixa" : "auto"); } catch (e) {}
      if (prefQualityLow) AMB.parts.length = 0; // qualidade baixa remove partículas decorativas
    }
    function setHudCompact(v) {
      prefHudCompact = !!v;
      try { window.localStorage.setItem("aldenor.hud", prefHudCompact ? "compacto" : "completo"); } catch (e) {}
      applyHudCompact();
    }
    function applyHudCompact() {
      var hud = document.querySelector(".hud");
      if (hud) hud.classList.toggle("compact", prefHudCompact);
    }

    /* Bioma visual de um tile (só arte/ambiente/áudio regional).
       Pedraverde, floresta, lago, Cripta e Fortaleza são regiões
       dos mesmos 2 mapas lógicos — nenhum tile muda de função. */
    function biomeAt(x, y, mapId) {
      if ((mapId || S.mapId) === "cripta") return "cripta";
      if ((mapId || S.mapId) === COSTA_MAP_ID || (mapId || S.mapId) === FAROL_MAP_ID) return "costa"; // r161 subárea herda bioma/ambiente da Costa
      if ((mapId || S.mapId) === MINAS_MAP_ID) return "minas";
      if ((mapId || S.mapId) === CORACAO_MAP_ID) return "coracao";
      if ((mapId || S.mapId) === GALERIA_MAP_ID) return "galeria"; // r173
      var t = (y >= 0 && y < ROWS && x >= 0 && x < COLS) ? MAP[y][x] : "T";
      if (t === "W") return "lago";
      if (y <= 2) return "fortaleza";
      if (t === "f") return "floresta";
      if (t === "T") {
        if (x >= 19) return "lago";
        return y <= 11 ? "floresta" : "vila";
      }
      if (t === "#") return y <= 11 ? "floresta" : "vila";
      if (x >= 19 && y >= 8) return "lago";
      return y < 12 ? "floresta" : "vila";
    }
    function regionAtHero() { return biomeAt(S.px, S.py); }
    /* r180/leva112 tabela ÚNICA de nome de lugar: todo mapa/subárea
       tem nome próprio (Galeria/Farol não viram Pedraverde/Costa).
       Minimapa, subtítulo do Herói, save e backup leem daqui. */
    function placeNameOf(mapId, px, py) {
      var byMap = {};
      byMap["cripta"] = "Cripta Sombria";
      byMap[COSTA_MAP_ID] = "Costa do Naufrágio";
      byMap[FAROL_MAP_ID] = "Interior do Farol Partido";
      byMap[MINAS_MAP_ID] = "Minas de Brasa";
      byMap[CORACAO_MAP_ID] = "Coração da Mina";
      byMap[GALERIA_MAP_ID] = "Galeria Inundada";
      if (byMap[mapId]) return byMap[mapId];
      if (typeof px === "number" && typeof py === "number") {
        var byBiome = { vila: "Pedraverde", floresta: "Floresta", lago: "Lago",
          fortaleza: "Fortaleza Negra", cripta: "Cripta Sombria",
          costa: "Costa do Naufrágio", minas: "Minas de Brasa",
          coracao: "Coração da Mina", galeria: "Galeria Inundada" };
        return byBiome[biomeAt(px, py, mapId)] || "Pedraverde";
      }
      return "Pedraverde";
    }

