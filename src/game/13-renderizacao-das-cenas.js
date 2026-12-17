    /* ============================================================
       TRAÇADO DOURADO DA MISSÃO — trilha translúcida no chão até
       o objetivo ativo (o alvo do ◆, objectiveTarget). BFS na
       grade de tiles usando a colisão/andabilidade reais
       (isBlocked); portões D abertos são atravessáveis, tiles de
       transição são terminais (pisar neles troca de mapa) e, se o
       objetivo estiver em outra região, a trilha guia até a saída
       que leva a ele (grafo de regiões). Recalcula só ao mudar de
       tile/objetivo/estado de portão — nunca por quadro. Some ao
       chegar, fora da exploração (batalha/diálogo/menus) e com o
       interruptor desligado. Não toca save nem lógica de quests.
       ============================================================ */
    var GUIDE_EXITS = { vila: {}, cripta: { vila: { x: 15, y: 18 } } };
    GUIDE_EXITS.vila[COSTA_MAP_ID] = { x: 5, y: 18 };
    GUIDE_EXITS.vila[MINAS_MAP_ID] = { x: 13, y: 18 };
    GUIDE_EXITS.vila.cripta = { x: 24, y: 9 }; // mausoléu (interagir ao lado)
    GUIDE_EXITS[COSTA_MAP_ID] = { vila: { x: 2, y: 18 } };
    GUIDE_EXITS[COSTA_MAP_ID][MINAS_MAP_ID] = { x: 2, y: 8 };
    GUIDE_EXITS[MINAS_MAP_ID] = { vila: { x: 1, y: 9 } };
    GUIDE_EXITS[MINAS_MAP_ID][COSTA_MAP_ID] = { x: 1, y: 3 };
    GUIDE_EXITS[MINAS_MAP_ID][CORACAO_MAP_ID] = { x: 28, y: 6 }; // portão (interagir ao lado)
    GUIDE_EXITS[CORACAO_MAP_ID] = {};
    GUIDE_EXITS[CORACAO_MAP_ID][MINAS_MAP_ID] = { x: 1, y: 17 };
    var GUIDE_TERMINALS = {
      vila: { "5,18": 1, "13,18": 1, "15,2": 1, "16,2": 1 },
      cripta: { "15,18": 1 }
    };
    GUIDE_TERMINALS[COSTA_MAP_ID] = { "2,18": 1, "2,8": 1 };
    GUIDE_TERMINALS[MINAS_MAP_ID] = { "1,3": 1, "1,9": 1 };
    GUIDE_TERMINALS[CORACAO_MAP_ID] = { "1,17": 1 };

    function guideExitTile(from, to) {
      if (!from || !to || from === to) return null;
      var prev = {}, queue = [from], seen = {};
      seen[from] = true;
      while (queue.length) {
        var cur = queue.shift(), edges = GUIDE_EXITS[cur] || {};
        for (var nxt in edges) {
          if (seen[nxt]) continue;
          seen[nxt] = true;
          prev[nxt] = { from: cur, exit: edges[nxt] };
          if (nxt === to) {
            var hop = nxt;
            while (prev[hop].from !== from) hop = prev[hop].from;
            return prev[hop].exit;
          }
          queue.push(nxt);
        }
      }
      return null;
    }
    function guideGateOpen(x, y) {
      var q = S.quests || {};
      if (S.mapId === MINAS_MAP_ID && x === 8 && y === 6)
        return q.fumaca_nas_montanhas === "active" || q.fumaca_nas_montanhas === "done";
      if (S.mapId === MINAS_MAP_ID && x === 28 && y === 6)
        return typeof costaMark === "function" && !!costaMark("chave_da_mina");
      if (S.mapId === CORACAO_MAP_ID && x === 6 && y === 15)
        return q.o_coracao_da_mina === "active" || q.o_coracao_da_mina === "done";
      return false;
    }
    function guideBlocked(x, y, relaxed) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
      var t = curMap()[y][x];
      if (t === "D") return !guideGateOpen(x, y);
      if (t === "T" || t === "W" || t === "C" || t === "F" || t === "o") return true;
      if (relaxed) return false; // só terreno sólido: guia mesmo com NPC/encontro no corredor
      return isBlocked(x, y);
    }
    function guideGoalTiles(target) {
      var gx = target.x, gy = target.y;
      if (target.map !== S.mapId) {
        var exit = guideExitTile(S.mapId, target.map);
        if (!exit) return [];
        gx = exit.x; gy = exit.y;
      }
      /* Objetivo sólido (NPC, encontro, baú, mausoléu, portão):
         a chegada é o tile vizinho andável. */
      if (!isBlocked(gx, gy)) return [{ x: gx, y: gy }];
      var goals = [], dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      for (var i = 0; i < 4; i++) {
        var nx = gx + dirs[i][0], ny = gy + dirs[i][1];
        if (!guideBlocked(nx, ny, true)) goals.push({ x: nx, y: ny });
      }
      return goals.length ? goals : [{ x: gx, y: gy }];
    }
    function guideBfs(goals, relaxed) {
      var goalSet = {}, gi;
      for (gi = 0; gi < goals.length; gi++) goalSet[goals[gi].y * COLS + goals[gi].x] = goals[gi];
      var start = { x: S.px, y: S.py };
      var prev = {}, dist = {}, queue = [start], head = 0;
      dist[start.y * COLS + start.x] = 0;
      var terminals = GUIDE_TERMINALS[S.mapId] || {};
      var dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      while (head < queue.length) {
        var cur = queue[head++];
        var ck = cur.y * COLS + cur.x;
        if (!(cur.x === start.x && cur.y === start.y) && terminals[cur.x + "," + cur.y])
          continue; // transição: destino possível, nunca atalho
        for (var i = 0; i < 4; i++) {
          var nx = cur.x + dirs[i][0], ny = cur.y + dirs[i][1];
          var nk = ny * COLS + nx;
          if (dist[nk] !== undefined) continue;
          if (guideBlocked(nx, ny, relaxed) && !goalSet[nk]) continue;
          dist[nk] = dist[ck] + 1;
          prev[nk] = cur;
          queue.push({ x: nx, y: ny });
        }
      }
      var best = null, bestScore = Infinity, reached = false;
      for (var k in dist) {
        var tx = k % COLS, ty = Math.floor(k / COLS);
        var isGoal = !!goalSet[k];
        var md = Infinity;
        for (gi = 0; gi < goals.length; gi++)
          md = Math.min(md, Math.abs(goals[gi].x - tx) + Math.abs(goals[gi].y - ty));
        var score = isGoal ? dist[k] : 10000 + md * 100 + dist[k];
        if (score < bestScore) { bestScore = score; best = { x: tx, y: ty }; reached = isGoal; }
      }
      if (!best) return { path: [start], reached: false };
      var path = [best], node = best;
      while (!(node.x === start.x && node.y === start.y)) {
        node = prev[node.y * COLS + node.x];
        if (!node) break;
        path.unshift(node);
      }
      return { path: path, reached: reached };
    }
    var GUIDE = { key: "", path: [], target: null };
    function guidePath() {
      if (!prefGuideTrail || !S || S.mode !== "explore") return [];
      var target = objectiveTarget();
      if (!target) return [];
      var q = S.quests || {};
      var key = [S.mapId, S.px, S.py, target.map, target.x, target.y, target.label,
        q.fumaca_nas_montanhas || "", q.o_coracao_da_mina || "",
        (typeof costaMark === "function" && costaMark("chave_da_mina")) ? 1 : 0].join("|");
      if (GUIDE.key === key) return GUIDE.path;
      var goals = guideGoalTiles(target);
      var res = goals.length ? guideBfs(goals, false) : { path: [], reached: false };
      if (!res.reached && goals.length) {
        var relaxed = guideBfs(goals, true);
        if (relaxed.reached || relaxed.path.length > res.path.length) res = relaxed;
      }
      GUIDE = { key: key, path: res.path, target: target };
      return GUIDE.path;
    }
    function drawGuideTrail() {
      if (!prefGuideTrail || S.mode !== "explore") return;
      var path = guidePath();
      if (!path || path.length < 2) return; // chegou (ou sem rota): some
      var still = prefReduceMotion || prefReduceFlash;
      var pulse = still ? 0.65 : 0.55 + 0.25 * Math.sin(tick / 9);
      ctx.save();
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      function trace() {
        ctx.beginPath();
        ctx.moveTo(path[0].x * TILE + 8, path[0].y * TILE + 8);
        for (var i = 1; i < path.length; i++)
          ctx.lineTo(path[i].x * TILE + 8, path[i].y * TILE + 8);
      }
      if (!lowQuality()) { // halo dourado suave sobre o chão
        trace();
        ctx.strokeStyle = "rgba(242,192,99,0.22)";
        ctx.lineWidth = 7;
        ctx.stroke();
      }
      /* pontos do traçado fluindo rumo ao objetivo, com contorno
         escuro para ler também sobre caminho de terra bege */
      ctx.setLineDash([0.1, 7]);
      ctx.lineDashOffset = still ? 0 : -(tick * 0.55 % 7.1);
      trace();
      ctx.strokeStyle = "rgba(96,66,20,0.6)";
      ctx.lineWidth = 5.4;
      ctx.stroke();
      trace();
      ctx.strokeStyle = "rgba(242,192,99," + (0.75 + 0.25 * pulse) + ")";
      ctx.lineWidth = 3.4;
      ctx.stroke();
      trace();
      ctx.strokeStyle = "rgba(255,240,196," + (0.6 + 0.4 * pulse) + ")";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.setLineDash([]);
      /* chevrons de direção a cada 3 tiles */
      for (var ci = 2; ci < path.length - 1; ci += 3) {
        var a = path[ci], b = path[ci + 1];
        var cx = a.x * TILE + 8, cy = a.y * TILE + 8;
        if (!rectVisible(cx - 6, cy - 6, 12, 12, 0)) continue;
        var ang = Math.atan2(b.y - a.y, b.x - a.x);
        for (var pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass === 0 ? "rgba(96,66,20,0.6)"
            : "rgba(255,224,162," + (0.55 + 0.35 * pulse) + ")";
          ctx.lineWidth = pass === 0 ? 3 : 1.7;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang + 2.5) * 4, cy + Math.sin(ang + 2.5) * 4);
          ctx.lineTo(cx + Math.cos(ang) * 4.5, cy + Math.sin(ang) * 4.5);
          ctx.lineTo(cx + Math.cos(ang - 2.5) * 4, cy + Math.sin(ang - 2.5) * 4);
          ctx.stroke();
        }
      }
      /* ◆ de chegada no fim do traçado */
      var end = path[path.length - 1];
      var ex = end.x * TILE + 8, ey = end.y * TILE + 8;
      var r = still ? 4 : 3.6 + 0.9 * Math.sin(tick / 9);
      ctx.beginPath();
      ctx.moveTo(ex, ey - r); ctx.lineTo(ex + r, ey);
      ctx.lineTo(ex, ey + r); ctx.lineTo(ex - r, ey);
      ctx.closePath();
      ctx.fillStyle = "rgba(242,192,99," + (0.45 + 0.3 * pulse) + ")";
      ctx.fill();
      ctx.strokeStyle = "rgba(96,66,20,0.75)";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,196,0.95)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    /* Dossel: franja da copa das árvores logo ao sul do herói,
       sobre ele — camada overhead disciplinada (só apresentação). */
    function drawCanopyOverhead() {
      if (S.mapId !== "vila") return;
      var ty = S.py + 1;
      if (ty >= ROWS) return;
      for (var dx = -1; dx <= 1; dx++) {
        var tx = S.px + dx;
        if (tx < 0 || tx >= COLS || MAP[ty][tx] !== "T") continue;
        var biome = biomeAt(tx, ty, "vila");
        var dark = biome === "lago" ? "#2A4A44" : biome === "floresta" ? "#1E3019" : "#2E4429";
        var mid = biome === "lago" ? "#35665A" : biome === "floresta" ? "#2E4429" : "#3E5C3B";
        var px = tx * TILE, py = ty * TILE;
        for (var i = 0; i < 8; i++) {
          var len = 3 + Math.floor(hash2(tx * 8 + i, ty, 61) * 4);
          ctx.fillStyle = i % 2 ? mid : dark;
          ctx.fillRect(px + i * 2, py - len + 3, 2, len);
          if (hash2(tx + i, ty, 67) > 0.8) {
            ctx.fillStyle = "#557653";
            ctx.fillRect(px + i * 2, py - len + 3, 1, 1);
          }
        }
      }
    }
    /* Névoa de profundidade (luz calculada em Canvas 2D): faixas
       translúcidas lentas na Cripta e nas Minas; estática com
       Reduzir Movimento, sem pulso com Reduzir Flashes. */
    function drawDepthFog() {
      var col = null, base = 0;
      if (S.mapId === "cripta") { col = "183,166,217"; base = 0.075; }
      else if (S.mapId === MINAS_MAP_ID) { col = "201,166,107"; base = 0.05; }
      else if (S.mapId === CORACAO_MAP_ID) { col = "224,123,57"; base = 0.055; }
      else return;
      var bands = lowQuality() ? 1 : 3;
      var spr = glowSprite(col);
      for (var b = 0; b < bands; b++) {
        var span = CAM.viewW + 340;
        var drift = prefReduceMotion ? (b * 173) % span
          : (tick * 0.12 * (b + 1) + b * 173) % span;
        var cx = CAM.rx - 170 + drift;
        var cy = CAM.ry + CAM.viewH * (0.22 + 0.27 * b) +
          ((prefReduceMotion || prefReduceFlash) ? 0 : Math.sin(tick / 70 + b * 2) * 4);
        ctx.globalAlpha = base * (prefReduceFlash ? 0.8 : 1);
        ctx.drawImage(spr, cx - 180, cy - 22, 360, 44);
      }
      ctx.globalAlpha = 1;
    }
    /* 3.5 fatia 4 — color script regional (princípio Sea of Stars):
       véu translúcido por zona sobre a luz existente, sem trocar o
       renderizador. Pedraverde dourada, Floresta verde profunda,
       Lago azul, Fortaleza ardósia-violeta, Costa salgada, Minas
       brasa; Cripta já tem violeta próprio no ambient. Só
       apresentação: nenhum estado, RNG ou colisão muda. */
    function regionGrade() {
      if (S.mapId === COSTA_MAP_ID) return "rgba(120,180,190,0.10)";
      if (S.mapId === MINAS_MAP_ID) return "rgba(224,123,57,0.09)";
      if (S.mapId === CORACAO_MAP_ID) return "rgba(224,90,40,0.11)";
      if (S.mapId !== "vila") return null;
      if (S.py <= 4) return "rgba(90,80,140,0.18)";            // Fortaleza
      if (S.px >= 18 && S.py >= 9 && S.py <= 14)
        return "rgba(70,130,180,0.14)";                        // Lago
      if (S.py < 12) return "rgba(30,90,60,0.16)";             // Floresta
      return "rgba(232,180,90,0.10)";                          // Pedraverde
    }
    function drawRegionGrade() {
      var col = regionGrade();
      if (!col) return;
      ctx.save();
      ctx.fillStyle = col;
      ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
      ctx.restore();
    }
    try {
      window.__ALDENOR_GUIDE__ = {
        path: function () { return guidePath().slice(); },
        target: function () { return objectiveTarget(); },
        pref: function () { return prefGuideTrail; },
        setPref: setGuideTrail,
        exitTile: guideExitTile
      };
    } catch (e) {}

    function drawExplore() {
      perfBegin();
      var now = performance.now();
      // chão: camada estática em cache, um drawImage da região visível
      ctx.drawImage(tileLayer(S.mapId),
        CAM.rx + TILE_MARGIN * TILE, CAM.ry + TILE_MARGIN * TILE, CAM.viewW, CAM.viewH,
        CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
      var anims = animTiles(S.mapId);
      for (var ai = 0; ai < anims.length; ai++) {
        var a = anims[ai];
        if (rectVisible(a.x * TILE, a.y * TILE, TILE, TILE, 0)) drawTileAnim(a.x, a.y, a.t);
      }
      if (prefPixelLight && S.mapId === "cripta") ctx.drawImage(PIXEL_CRYPT_ART, 0, 0);
      perfMark("tiles");
      drawWalkGround(now); // pegadas e grama reagindo, sob as entidades
      drawGuideTrail(); // traçado dourado: sobre o chão, sob personagens/objetos
      // entidades ordenadas pelo pé; herói entra na sua altura
      // (coop ?coop=1: parceiro entra na mesma ordenação por
      // profundidade; sem flag __ALDENOR_COOP__ não existe e o
      // caminho solo é exatamente o de antes)
      var ents = staticEnts(S.mapId);
      var heroFoot = (S.py + 1) * TILE, heroDrawn = false;
      var coopDraw = window.__ALDENOR_COOP__;
      var partnerFoot = coopDraw ? coopDraw.partnerFootY() : null;
      var partnerDrawn = partnerFoot === null;
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (!partnerDrawn && partnerFoot <= heroFoot && e.footY > partnerFoot) {
          coopDraw.drawPartner(now); partnerDrawn = true;
        }
        if (!heroDrawn && e.footY > heroFoot) { drawHeroExplore(now); heroDrawn = true; }
        if (!partnerDrawn && partnerFoot > heroFoot && e.footY > partnerFoot) {
          coopDraw.drawPartner(now); partnerDrawn = true;
        }
        if (rectVisible(e.bx, e.by, e.bw, e.bh, TILE)) drawEnt(e);
      }
      if (!partnerDrawn && partnerFoot <= heroFoot) coopDraw.drawPartner(now);
      if (!heroDrawn) drawHeroExplore(now);
      if (!partnerDrawn && partnerFoot > heroFoot) coopDraw.drawPartner(now);
      drawCanopyOverhead(); // dossel sobre o herói
      drawWalkDust(now);
      perfMark("ents");
      // ambiente sob a luz, compositor de iluminação, brilhos sobre
      drawAmbient("under");
      if (prefPixelLight) drawPixelLighting();
      else drawLighting();
      drawDepthFog(); // névoa de profundidade (Cripta/Minas)
      drawRegionGrade(); // 3.5: identidade regional por zona
      perfMark("light");
      drawAmbient("over");
      // coop ?coop=1: ping + seta do parceiro fora da câmera
      if (coopDraw) coopDraw.drawOverlay(now);
      perfMark("amb");
    }


    /* Fundo de batalha por bioma (Fase 3): a arena dominante é o
       lugar onde o encontro aconteceu — floresta, margem do lago,
       Cripta ou arena da Fortaleza — com a fase do dia na superfície. */
    function battleBiome() {
      if (S.mapId === "cripta") return "cripta";
      if (S.mapId === COSTA_MAP_ID) return "costa";
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) return "minas";
      if (S.battle && S.battle.key === "dragon") return "fortaleza";
      if (S.battle && S.battle.key === "king") return "cripta";
      return biomeAt(S.px, S.py);
    }
    function drawBattleBackdrop(biome, staticOnly) {
      var ph = phase();
      if (biome === "cripta") {
        ctx.fillStyle = "#26233C"; ctx.fillRect(0, 0, 480, 320);
        ctx.fillStyle = "#35324A"; ctx.fillRect(0, 0, 480, 210);
        ctx.fillStyle = "#2A2840";
        for (var by = 0; by < 210; by += 26) ctx.fillRect(0, by, 480, 2);
        for (var bx = 0; bx < 480; bx += 52) ctx.fillRect(bx + ((by / 26) % 2) * 20, 0, 2, 210);
        // arcos e pilares
        [36, 396].forEach(function (ax) {
          ctx.fillStyle = "#454261"; ctx.fillRect(ax, 30, 48, 180);
          ctx.fillStyle = "#55507A"; ctx.fillRect(ax - 4, 22, 56, 12); ctx.fillRect(ax - 4, 196, 56, 12);
          ctx.fillStyle = "#26233C"; ctx.fillRect(ax + 14, 52, 20, 120);
          ctx.fillStyle = "#4E6E4B"; ctx.fillRect(ax + 4, 170, 10, 14);
        });
        // tochas
        [110, 362].forEach(function (tx) {
          ctx.fillStyle = "#38291A"; ctx.fillRect(tx, 92, 4, 18);
          ctx.fillStyle = "#7A5C22"; ctx.fillRect(tx - 3, 88, 10, 5);
          if (!staticOnly) {
            drawFlame(tx + 2, 88, true);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            drawGlow(tx + 2, 84, 70, "255,150,60", 0.20);
            ctx.restore();
          }
        });
        ctx.fillStyle = "#2E2B44"; ctx.fillRect(0, 210, 480, 110);
        ctx.fillStyle = "#4A2E52"; ctx.fillRect(196, 210, 88, 110); // tapete do trono
        ctx.fillStyle = "#7A5C22"; ctx.fillRect(196, 210, 3, 110); ctx.fillRect(281, 210, 3, 110);
        return;
      }
      if (biome === "minas") {
        ctx.fillStyle = "#241f24"; ctx.fillRect(0, 0, 480, 320);
        ctx.fillStyle = "#322e32"; ctx.fillRect(0, 0, 480, 210);
        ctx.fillStyle = "#282428";
        for (var my = 0; my < 210; my += 26) ctx.fillRect(0, my, 480, 2);
        for (var mx = 0; mx < 480; mx += 52) ctx.fillRect(mx + ((my / 26) % 2) * 20, 0, 2, 210);
        // fornalhas laterais com boca de brasa
        [52, 376].forEach(function (fx) {
          ctx.fillStyle = "#454046"; ctx.fillRect(fx, 96, 52, 114);
          ctx.fillStyle = "#17141a"; ctx.fillRect(fx + 10, 132, 32, 44);
          ctx.fillStyle = "#d66d33"; ctx.fillRect(fx + 14, 148, 24, 24);
          ctx.fillStyle = "#F2C063"; ctx.fillRect(fx + 20, 156, 12, 10);
          ctx.fillStyle = "#322e32"; ctx.fillRect(fx + 18, 60, 16, 36);
          if (!staticOnly) {
            drawFlame(fx + 26, 148, true);
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            drawGlow(fx + 26, 156, 74, "255,130,50", 0.22);
            ctx.restore();
          }
        });
        // trilhos no chão da arena
        ctx.fillStyle = "#3a3438"; ctx.fillRect(0, 210, 480, 110);
        ctx.fillStyle = "#61493A";
        for (var tx3 = 8; tx3 < 480; tx3 += 36) ctx.fillRect(tx3, 252, 8, 34);
        ctx.fillStyle = "#89818a"; ctx.fillRect(0, 256, 480, 3); ctx.fillRect(0, 280, 480, 3);
        ctx.fillStyle = "#d66d33";
        for (var ei2 = 0; ei2 < 12; ei2++) ctx.fillRect(20 + ei2 * 40, 226 + (ei2 % 3) * 6, 3, 2);
        return;
      }
      if (biome === "fortaleza") {
        ctx.fillStyle = "#14161F"; ctx.fillRect(0, 0, 480, 320);
        ctx.fillStyle = "#2A1E24"; ctx.fillRect(0, 0, 480, 120); // céu de brasas
        ctx.fillStyle = "#3A2326"; ctx.fillRect(0, 60, 480, 60);
        ctx.fillStyle = "#262A33"; ctx.fillRect(0, 96, 480, 114); // muralha de basalto
        ctx.fillStyle = "#1B1F27";
        for (var wy = 110; wy < 210; wy += 24) ctx.fillRect(0, wy, 480, 2);
        ctx.fillStyle = "#3E5468"; ctx.fillRect(0, 104, 480, 4);
        [70, 382].forEach(function (bxx) { // bandeiras
          ctx.fillStyle = "#5E2A2E"; ctx.fillRect(bxx, 108, 28, 62);
          ctx.fillStyle = "#8D4145"; ctx.fillRect(bxx, 108, 28, 8);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(bxx + 11, 128, 6, 12);
          ctx.fillStyle = "#38291A"; ctx.fillRect(bxx - 3, 104, 34, 4);
        });
        [128, 344].forEach(function (brx) { // braseiros
          ctx.fillStyle = "#3E5468"; ctx.fillRect(brx - 12, 188, 24, 8);
          ctx.fillRect(brx - 3, 196, 6, 16);
          if (!staticOnly) {
            drawFlame(brx, 188, true);
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            drawGlow(brx, 182, 66, "255,120,50", 0.22);
            ctx.restore();
          }
        });
        ctx.fillStyle = "#22262F"; ctx.fillRect(0, 210, 480, 110); // arena
        ctx.strokeStyle = "#7A5C22"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(240, 262, 170, 38, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#5E2A2E";
        ctx.beginPath(); ctx.ellipse(240, 262, 132, 28, 0, 0, Math.PI * 2); ctx.stroke();
        return;
      }
      // superfície: céu por fase do dia; na Lua Sangrenta fora do
      // refúgio, céu carmesim e disco de sangue no lugar da lua
      var luaArena = AldenorCore.luaStatusOf(S.luaSangrenta, S.steps).ativa &&
        !AldenorCore.luaIsRefuge(S.mapId, S.py);
      var sky = luaArena ? ["#2A0E16", "#4A1420", "#6B1E28"]
        : ph === "Noite" ? ["#101C30", "#1B2C47", "#243A57"]
        : ph === "Entardecer" ? ["#7A4A52", "#C97E4A", "#E8B06B"]
        : ["#7FA8B8", "#A8C8CE", "#CFE3D8"];
      ctx.fillStyle = sky[0]; ctx.fillRect(0, 0, 480, 80);
      ctx.fillStyle = sky[1]; ctx.fillRect(0, 80, 480, 60);
      ctx.fillStyle = sky[2]; ctx.fillRect(0, 140, 480, 50);
      if (ph === "Noite") {
        ctx.fillStyle = luaArena ? "#C1273B" : "#E9D9B6";
        ctx.beginPath(); ctx.arc(416, 44, luaArena ? 19 : 15, 0, Math.PI * 2); ctx.fill();
        if (luaArena) { // crateras e filete escorrendo do disco
          ctx.fillStyle = "#7E1B2A";
          ctx.beginPath(); ctx.arc(408, 38, 4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(424, 50, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#C1273B"; ctx.fillRect(414, 62, 3, 12);
        } else {
          ctx.fillStyle = sky[0]; ctx.beginPath(); ctx.arc(424, 38, 13, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#E9D9B6";
        for (var si = 0; si < 26; si++) ctx.fillRect(Math.floor(hash(si, 7) * 470), Math.floor(hash(si, 13) * 90), 2, 2);
      } else if (ph === "Entardecer") {
        ctx.fillStyle = "#F2C063"; ctx.beginPath(); ctx.arc(240, 150, 26, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#FFF3C4"; ctx.beginPath(); ctx.arc(70, 44, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fillRect(300, 36, 64, 10); ctx.fillRect(322, 28, 36, 10); ctx.fillRect(120, 66, 48, 8);
      }
      // silhuetas de copas em duas camadas
      var far = ph === "Noite" ? "#16263A" : "#3E5C3B";
      var near = ph === "Noite" ? "#101E14" : "#2E4429";
      ctx.fillStyle = far;
      for (var i = 0; i < 8; i++) {
        var tx = i * 64 - 10;
        ctx.fillRect(tx + 24, 132, 8, 58);
        ctx.beginPath(); ctx.arc(tx + 28, 118, 34, 0, Math.PI * 2); ctx.fill();
      }
      if (biome === "costa") { // mar, areia e Farol Partido ao fundo
        ctx.fillStyle = ph === "Noite" ? "#16283A" : "#294C60";
        ctx.fillRect(0, 168, 480, 42);
        if (!staticOnly) {
          ctx.fillStyle = "#7FA3B8";
          var frc = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
          for (var wic = 0; wic < 9; wic++)
            ctx.fillRect(((wic * 57 + frc * 6) % 470), 178 + (wic % 3) * 9, 22, 2);
        }
        ctx.fillStyle = "#E4D6B2"; ctx.fillRect(398, 62, 30, 118); // torre do farol
        ctx.fillStyle = "#8D4145"; ctx.fillRect(398, 92, 30, 14); ctx.fillRect(398, 132, 30, 14);
        ctx.fillStyle = "#3E4A52"; ctx.fillRect(394, 48, 38, 16);
        ctx.fillStyle = ph === "Dia" ? "#B9D6E8" : "#F2C063"; ctx.fillRect(406, 52, 14, 9);
        ctx.fillStyle = "#C9AC74"; ctx.fillRect(0, 210, 480, 110);
        ctx.fillStyle = "#A48D65"; ctx.fillRect(0, 210, 480, 6);
        for (var pic = 0; pic < 14; pic++) ctx.fillRect(Math.floor(hash(pic, 21) * 460), 222 + Math.floor(hash(pic, 31) * 84), 5, 2);
        return;
      }
      if (biome === "lago") { // faixa de água atrás da margem
        ctx.fillStyle = ph === "Noite" ? "#1A3A4A" : "#25606E";
        ctx.fillRect(0, 176, 480, 34);
        if (!staticOnly) {
          ctx.fillStyle = "#3E8A99";
          var fr = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
          for (var wi = 0; wi < 9; wi++)
            ctx.fillRect(((wi * 57 + fr * 6) % 470), 186 + (wi % 3) * 8, 22, 2);
        }
        ctx.fillStyle = "#CBB98A"; ctx.fillRect(0, 210, 480, 110);
        ctx.fillStyle = "#B39B6B";
        for (var pi = 0; pi < 14; pi++) ctx.fillRect(Math.floor(hash(pi, 21) * 460), 222 + Math.floor(hash(pi, 31) * 84), 5, 2);
        ctx.fillStyle = "#4E8577";
        [24, 440].forEach(function (rx) {
          for (var ri = 0; ri < 5; ri++) ctx.fillRect(rx + ri * 5, 196 - (ri % 2) * 8, 2, 26);
        });
        return;
      }
      ctx.fillStyle = near;
      [6, 424].forEach(function (tx2) {
        ctx.fillRect(tx2 + 18, 140, 10, 72);
        ctx.beginPath(); ctx.arc(tx2 + 23, 122, 40, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = ph === "Noite" ? "#1E3320" : "#3E5C3B";
      ctx.fillRect(0, 210, 480, 110);
      ctx.fillStyle = ph === "Noite" ? "#16281A" : "#32492F";
      ctx.fillRect(0, 210, 480, 6);
      ctx.fillStyle = ph === "Noite" ? "#2E4429" : "#557653";
      for (var gi = 0; gi < 22; gi++) {
        var gx = Math.floor(hash(gi, 41) * 466), gy = 224 + Math.floor(hash(gi, 43) * 86);
        ctx.fillRect(gx, gy, 2, 6); ctx.fillRect(gx + 4, gy + 2, 2, 4);
      }
      if (biome === "vila") { // telhados de terracota ao fundo
        [150, 292].forEach(function (hx) {
          ctx.fillStyle = "#E9D9B6"; ctx.fillRect(hx, 168, 52, 42);
          ctx.fillStyle = "#A85B3F";
          ctx.beginPath(); ctx.moveTo(hx - 6, 170); ctx.lineTo(hx + 26, 142); ctx.lineTo(hx + 58, 170); ctx.closePath(); ctx.fill();
          ctx.fillStyle = ph === "Dia" ? "#B9D6E8" : "#F2C063";
          ctx.fillRect(hx + 10, 182, 9, 11); ctx.fillRect(hx + 34, 182, 9, 11);
        });
      }
    }
    /* Backdrop em cache por bioma+fase: o quadro copia a base e só
       redesenha chamas/brilhos/ondulação (overlay animado). */
    var BACKDROP_CACHE = {};
    function battleBackdropCanvas(biome) {
      var key = biome + ":" + phase();
      var cv = BACKDROP_CACHE[key];
      if (!cv) {
        cv = document.createElement("canvas"); cv.width = 480; cv.height = 320;
        var main = ctx; ctx = cv.getContext("2d");
        try { drawBattleBackdrop(biome, true); } finally { ctx = main; }
        BACKDROP_CACHE[key] = cv;
      }
      return cv;
    }
    /* Retrato: a arena é uma cena 480×320 ampliada e centrada na
       zona acima da folha de comandos; o fundo do bioma continua
       acima e abaixo dela (faixas da borda do backdrop esticadas:
       parede/céu em cima, chão/tapete embaixo) para não sobrar
       vão vazio entre a cena e a folha. Coordenadas em px do
       backing; só apresentação. */
    function drawBattlePortraitFill(biome, x, w, sceneY, sceneH, regionBottom) {
      var cv = battleBackdropCanvas(biome);
      if (sceneY > 0) ctx.drawImage(cv, 0, 0, 480, 28, x, 0, w, sceneY);
      var belowY = sceneY + sceneH;
      if (regionBottom > belowY)
        ctx.drawImage(cv, 0, 292, 480, 28, x, belowY, w, regionBottom - belowY);
      // scrim de leitura: escurece o pé da arena até a folha
      var scrimH = Math.min(90, regionBottom);
      var grad = ctx.createLinearGradient(0, regionBottom - scrimH, 0, regionBottom);
      grad.addColorStop(0, "rgba(10,12,14,0)");
      grad.addColorStop(1, "rgba(10,12,14,0.5)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, regionBottom - scrimH, canvas.width, scrimH);
    }
    function drawBattleBackdropCached(biome) {
      var cv = battleBackdropCanvas(biome);
      ctx.drawImage(cv, 0, 0);
      if (biome === "minas") {
        [78, 402].forEach(function (fx2) {
          drawFlame(fx2, 148, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(fx2, 156, 74, "255,130,50", 0.20);
          ctx.restore();
        });
      } else if (biome === "cripta") {
        [110, 362].forEach(function (tx) {
          drawFlame(tx + 2, 88, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(tx + 2, 84, 70, "255,150,60", 0.20);
          ctx.restore();
        });
      } else if (biome === "fortaleza") {
        [128, 344].forEach(function (brx) {
          drawFlame(brx, 188, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(brx, 182, 66, "255,120,50", 0.22);
          ctx.restore();
        });
      } else if (biome === "lago") {
        ctx.fillStyle = "#3E8A99";
        var fr = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
        for (var wi = 0; wi < 9; wi++)
          ctx.fillRect(((wi * 57 + fr * 6) % 470), 186 + (wi % 3) * 8, 22, 2);
      }
    }
    /* Ambiente da arena: folhas/brasas/poeira determinísticos pelo
       relógio visual (sem estado, sem RNG do jogo). */
    function drawBattleAmbient(biome) {
      if (prefReduceMotion || lowQuality()) return;
      var n = 20;
      for (var i = 0; i < n; i++) {
        var speed = 0.25 + hash(i, 51) * 0.5;
        var x, y;
        if (biome === "fortaleza" || biome === "cripta" || biome === "minas") { // brasas/poeira subindo
          x = (hash(i, 53) * 480 + Math.sin(tick / 30 + i) * 8 + 480) % 480;
          y = 320 - ((tick * speed + hash(i, 57) * 320) % 320);
          ctx.globalAlpha = 0.35 + hash(i, 59) * 0.4;
          ctx.fillStyle = biome === "cripta" ? "#B7A6D9" : "#E07B39";
          ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        } else { // folhas caindo / vaga-lumes à noite
          x = (hash(i, 53) * 480 + tick * speed * 0.6) % 480;
          y = (tick * speed + hash(i, 57) * 320) % 320;
          if (phase() === "Noite") {
            ctx.globalAlpha = prefReduceFlash ? 0.7 : 0.3 + 0.6 * Math.abs(Math.sin(tick / 24 + i * 2));
            ctx.fillStyle = "#F2E39A";
            ctx.fillRect(Math.round(x), Math.round(y * 0.7 + 60), 2, 2);
          } else {
            ctx.globalAlpha = 0.6;
            ctx.fillStyle = i % 3 ? "#557653" : "#C9A66B";
            ctx.fillRect(Math.round(x), Math.round(y), 3, 2);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    var INTENT_BADGE = {
      attack: "ATAQUE", heavy: "PESADO!", defend: "DEFESA",
      poison: "VENENO", prepare: "PREPARANDO", avancar: "AVANÇANDO", status: "STATUS",
      preparar: "MOLDANDO", invocar: "INVOCANDO", sustentar: "FORJA ACESA",
      erguer: "MARTELO!", martelo: "MARTELO!"
    };
    /* Geometria do inimigo principal na arena (compartilhada pelo
       desenho da arena e pelo HUD fora da transformação). */
    /* Pose viva do monstro (ciclo por anatomia + telegraph
       sustentado na intenção). Só apresentação; reduzir
       movimento congela no mapa base, com aura estática tênue
       nos bosses para a patente continuar legível. */
    function mobPoseOf(foe, animT) {
      var prof = mobProfile(foe.key);
      var boss = !!foe.isBoss || !!prof.boss;
      if (prefReduceMotion)
        return { map: foe.enemy.sprite, dx: 0, dy: 0, sx: 1, sy: 1,
          glow: false, aura: boss ? prof.aura : null,
          auraTipo: prof.auraTipo || null, sombra: boss ? 1.3 : foe.elite ? 1.12 : 1,
          poeira: false, fam: prof.fam, boss: boss, elite: !!foe.elite };
      var tipo = foe.intent && foe.intent.type;
      return mobLifePose(foe.key, foe.enemy.sprite, tick * 1000 / 60,
        mobEstadoVisual(foe, animT),
        { elite: !!foe.elite, boss: boss,
          pesado: tipo === "heavy" || tipo === "carga" || tipo === "martelo" });
    }
    /* Entrada e transição de fase do boss: presença com
       preparação, sem clarão. Estado só de apresentação, no
       próprio objeto do encontro; coop desenha localmente. */
    function mobBossFx(foe, pose) {
      var fx = { dx: 0, dy: 0, intensidade: 1, poeira: false };
      if (!pose.boss) return fx;
      if (foe._mobBorn === undefined) foe._mobBorn = tick;
      var idade = tick - foe._mobBorn;
      if (!prefReduceMotion && idade < 54) {
        var p = idade / 54, ease = 1 - (1 - p) * (1 - p);
        if (pose.fam === "voador" || pose.fam === "dragao")
          fx.dy = -Math.round(34 * (1 - ease)); // desce sobre a arena
        else fx.dx = Math.round(30 * (1 - ease)); // entra pisando pesado
        fx.poeira = idade > 34;
        fx.intensidade = 0.5 + ease;
      }
      var fase2 = foe.maxHp > 0 && foe.hp <= foe.maxHp / 2;
      if (fase2 && !foe._mobPhase2) { foe._mobPhase2 = true; foe._mobPhaseFx = tick; }
      if (fase2) fx.intensidade = 1.45;
      if (!prefReduceMotion && foe._mobPhaseFx !== undefined &&
          tick - foe._mobPhaseFx < 70) {
        var q = (tick - foe._mobPhaseFx) / 70;
        fx.intensidade = 1.45 + Math.sin(q * Math.PI) * 1.1;
        fx.poeira = true;
        fx.dy -= Math.round(Math.sin(q * Math.PI) * 4); // ergue-se na virada
      }
      return fx;
    }
    /* Aura contida por identidade do boss (brasa, névoa, pena,
       poeira): partículas determinísticas do relógio visual,
       sem clarão; flashes reduzidos baixam o alfa, movimento
       reduzido vira anel estático tênue no chão. */
    function drawMobAura(pose, cx, footY, ew, eH, intensidade) {
      if (!pose.aura) return;
      ctx.save();
      if (prefReduceMotion) {
        ctx.globalAlpha = 0.20;
        ctx.strokeStyle = pose.aura; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, footY - 1, ew * 0.46, 8, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore(); return;
      }
      var n = pose.boss ? 22 : 9;
      for (var i = 0; i < n; i++) {
        var cyc = ((tick * 1.6 + i * 37) % 96) / 96;
        var sway = Math.sin(i * 2.39 + tick / 34) * ew * 0.40;
        var x = cx + sway, y, tam = 3 + (i % 3);
        if (pose.auraTipo === "poeira") y = footY - 2 - cyc * 16;
        else if (pose.auraTipo === "nevoa") y = footY - 6 - cyc * eH * 0.45;
        else y = footY - 4 - cyc * eH * 0.92;
        if (pose.auraTipo === "pena") x += Math.sin(tick / 22 + i) * 7;
        ctx.globalAlpha = (1 - cyc) * 0.62 * intensidade *
          (prefReduceFlash ? 0.45 : 1);
        ctx.fillStyle = pose.aura;
        if (pose.auraTipo === "nevoa") {
          ctx.beginPath();
          ctx.ellipse(x, y, 13 + (i % 4) * 4, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else ctx.fillRect(x, y, tam, tam);
      }
      ctx.restore();
    }
    function drawMobDust(cx, footY, ew) {
      if (prefReduceMotion) return;
      ctx.save();
      for (var i = 0; i < 7; i++) {
        var cyc = ((tick * 2.2 + i * 29) % 60) / 60;
        var dir = i % 2 ? 1 : -1;
        ctx.globalAlpha = (1 - cyc) * 0.30 * (prefReduceFlash ? 0.5 : 1);
        ctx.fillStyle = "#B9A98C";
        ctx.beginPath();
        ctx.ellipse(cx + dir * (ew * 0.22 + cyc * ew * 0.30),
          footY - 2 - cyc * 9, 7 + cyc * 10, 3 + cyc * 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    function battleEnemyGeom(b) {
      // Patente visual (Etapa 2A): chefe Tier 2 e elite leem pelo
      // tamanho antes do nome; comum continua 7 (rei/morcego 6,
      // dragão 5 pelo mapa maior).
      var boss = b.key === "harpia_rainha" || b.key === "forjador_cego";
      var es = b.key === "dragon" ? 5 : b.key === "king" ? 7 : b.key === "bat" ? 6
        : boss ? 9 : b.elite ? 8 : 7;
      var pose = mobPoseOf(b, b.eAnim ? b.eAnim.t : null);
      var spr = pose.map;
      var ew = spr[0].length * es, eH = spr.length * es;
      var ecx = 240 + (b.chapter === 2 ? b.distance * 34 : 0); // Fase 2: distância visível
      // Âncora na última linha de conteúdo: ninguém flutua sobre a
      // sombra; voadores mantêm altura de voo explícita e menor.
      var anchor = spriteAnchorY(b.enemy.sprite);
      var hover = pose.fam === "voador" ? (pose.boss ? 12 : 26) : b.key === "dragon" ? 10 : 0;
      var fx = mobBossFx(b, pose);
      return { es: es, spr: spr, ew: ew, eH: eH, ecx: ecx, pose: pose, fx: fx,
        ex: ecx - ew / 2 + (b.eLunge || 0) + pose.dx + fx.dx,
        ey: 202 - (anchor + 1) * es - hover + pose.dy + fx.dy };
    }
    function drawBattle(b) {
      b = b || S.battle; if (!b) return;
      var biome = battleBiome();
      drawBattleBackdropCached(biome);
      var g = battleEnemyGeom(b);
      var es = g.es, spr = g.spr, ew = g.ew, eH = g.eH, ecx = g.ecx, ex = g.ex, ey = g.ey;
      var pal = b.enemy.pal || PAL;
      drawGroundShadow(ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 206,
        Math.min(170, ew * 0.8 * g.pose.sombra));
      drawMobAura(g.pose, ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 206,
        ew, eH, g.fx.intensidade);
      if (g.pose.poeira || g.fx.poeira)
        drawMobDust(ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 206, ew);
      if (b.elite) { // anel dourado: elite se lê sem ler o nome
        ctx.save();
        ctx.strokeStyle = "rgba(242,192,99,0.85)"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ecx + (b.eLunge || 0) + g.pose.dx, 206, ew * 0.42, 7, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
      /* Squash do perfil (scaleX = 1+s, scaleY = 1−s em torno do pé,
         s decaindo linearmente em 100 ms) e flash local: branco a
         35% sobre a silhueta, decaindo — sem clarão de tela. Com
         flashes reduzidos, o impacto aparece pelo squash e por um
         contorno dourado. */
      var squashE = juiceSquashOf(b);
      ctx.save();
      if (squashE > 0 || g.pose.sx !== 1 || g.pose.sy !== 1) {
        ctx.translate(ex + ew / 2, ey + eH);
        ctx.scale(g.pose.sx + squashE, g.pose.sy - squashE);
        ctx.translate(-(ex + ew / 2), -(ey + eH));
      }
      drawSprite(spr, pal, ex, ey, es, false);
      if (b.elite) { // crista de patente: elite se lê pela silhueta, não só pela cor
        ctx.fillStyle = "#F2C063";
        var crestY = ey - es * 0.9;
        [-1, 0, 1].forEach(function (i) {
          var cxp = ecx + (b.eLunge || 0) + g.pose.dx + i * es * 1.6;
          ctx.beginPath();
          ctx.moveTo(cxp - es * 0.55, crestY + es * 0.8);
          ctx.lineTo(cxp, crestY - (i === 0 ? es * 0.5 : 0));
          ctx.lineTo(cxp + es * 0.55, crestY + es * 0.8);
          ctx.closePath(); ctx.fill();
        });
      }
      var flashE = juiceFlashOf(b);
      if (flashE > 0) {
        ctx.globalAlpha = flashE;
        drawSprite(spr, whitePal(pal), ex, ey, es, false);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (prefReduceFlash && b.eSquashT > 0) {
        ctx.strokeStyle = "#C9A66B"; ctx.lineWidth = 2;
        ctx.strokeRect(ex - 3, ey - 3, ew + 6, eH + 6);
      }
      /* Aliado do encontro (dupla/golem invocado): menor, atrás do
         principal, com a própria distância, squash e flash. */
      (b.allies || []).forEach(function (ally) {
        if (ally.hp <= 0) return;
        var apose = mobPoseOf(ally, null);
        var aspr = apose.map, aes = 5;
        var aw = aspr[0].length * aes, ah = aspr.length * aes;
        var acx = 352 + ally.distance * 30,
          aey = 202 - (spriteAnchorY(ally.enemy.sprite) + 1) * aes
            - (apose.fam === "voador" ? 20 : 0) + apose.dy;
        drawGroundShadow(acx + apose.dx, 206, Math.min(130, aw * 0.8 * apose.sombra));
        drawMobAura(apose, acx + apose.dx, 206, aw, ah, 1);
        if (apose.poeira) drawMobDust(acx + apose.dx, 206, aw);
        var apal = ally.enemy.pal || PAL;
        var squashA = juiceSquashOf(ally);
        ctx.save();
        if (squashA > 0 || apose.sx !== 1 || apose.sy !== 1) {
          ctx.translate(acx + apose.dx, 202);
          ctx.scale(apose.sx + squashA, apose.sy - squashA);
          ctx.translate(-(acx + apose.dx), -202);
        }
        drawSprite(aspr, apal, acx - aw / 2 + apose.dx, aey, aes, false);
        var flashA = juiceFlashOf(ally);
        if (flashA > 0) {
          ctx.globalAlpha = flashA;
          drawSprite(aspr, whitePal(apal), acx - aw / 2 + apose.dx, aey, aes, false);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      });
      /* Zona de impacto do martelo: visível no chão da arena
         enquanto a intenção publicada é o impacto. */
      if (b.intent && b.intent.type === "martelo") {
        ctx.save();
        ctx.globalAlpha = prefReduceFlash ? 0.5 : 0.35 + 0.25 * Math.abs(Math.sin(tick / 10));
        ctx.fillStyle = "#d66d33";
        ctx.beginPath(); ctx.ellipse(ecx, 262, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ecx, 262, 86, 30, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // faísca do golpe
      if (b.spark > 0 && (!b.pAnim || b.pAnim.t >= 10)) {
        ctx.fillStyle = "#C9A66B";
        var sx = ecx, sy = ey + eH / 2, d = (6 - b.spark) * 3;
        ctx.fillRect(sx - d, sy, 3, 3); ctx.fillRect(sx + d, sy, 3, 3);
        ctx.fillRect(sx, sy - d, 3, 3); ctx.fillRect(sx, sy + d, 3, 3);
      }
      // rastro do corte (Espada / Corte Brutal) — só apresentação
      if (b.slashT > 0 && (!b.pAnim || b.pAnim.t >= 10)) {
        ctx.save();
        ctx.translate(ecx, ey + eH / 2); ctx.rotate(-0.45);
        ctx.fillStyle = "rgba(233,217,182,.9)"; ctx.fillRect(-58, -2, 116, 4);
        ctx.fillStyle = "rgba(201,166,107,.8)"; ctx.fillRect(-46, 6, 92, 2);
        ctx.restore();
      }
      // raios da Tempestade Arcana — só apresentação
      if (b.stormT > 0) {
        ctx.fillStyle = "#B7A6D9";
        for (var bi = 0; bi < 3; bi++) {
          var bx0 = 192 + bi * 48 + ((tick * 7 + bi * 13) % 9) - 4, byy = 26;
          for (var seg = 0; seg < 5; seg++) { ctx.fillRect(bx0 + ((seg % 2) ? 5 : -3), byy, 4, 13); byy += 13; }
        }
      }
      drawBattleAmbient(biome);
      // herói: pose conforme a ação (ataque/magia/defesa/reação/derrota)
      var heroSpr = KNIGHT_SIDE, heroPose = "side";
      if (S.hp <= 0) { heroSpr = KNIGHT_FALLEN; heroPose = "fallen"; }
      else if (b.pSquashT > 0 || b.pFlash > 0) { heroSpr = KNIGHT_HURT; heroPose = "hurt"; }
      else if (b.stormT > 0 || FX.projectiles.length) { heroSpr = KNIGHT_CAST; heroPose = "cast"; }
      else if ((b.pLunge || 0) > 0) { heroSpr = KNIGHT_ATK; heroPose = "atk"; }
      else if (b.heroDefending || b.stance > 0 || (b.shieldT || 0) > 0) { heroSpr = KNIGHT_DEF; heroPose = "def"; }
      var heroBob = (!prefReduceMotion && heroSpr === KNIGHT_SIDE && Math.floor(tick / 14) % 2 === 0) ? -2 : 0;
      drawGroundShadow(72 + (b.pLunge || 0), 300, 62);
      /* Squash e flash do herói sobre o sprite final composto,
         incluindo o overlay de equipamento da cerimônia. */
      var squashP = juiceSquashOf("hero");
      ctx.save();
      if (squashP > 0) {
        ctx.translate(72 + (b.pLunge || 0), 298);
        ctx.scale(1 + squashP, 1 - squashP);
        ctx.translate(-(72 + (b.pLunge || 0)), -298);
      }
      var hsBattle = heroSprite(heroPose, heroSpr, heroPose === "fallen" ? "fallen" : "side");
      drawSprite(hsBattle.map, hsBattle.pal, 30 + (b.pLunge || 0), 218 + heroBob, 5, false);
      if (heroPose !== "fallen")
        drawEquipmentOverlay(70 + (b.pLunge || 0), 298 + heroBob, 5, false);
        drawClassWeaponOverlay(70 + (b.pLunge || 0), 298 + heroBob, 4, false);
      var flashP = juiceFlashOf("hero");
      if (flashP > 0) {
        ctx.globalAlpha = flashP;
        drawSprite(hsBattle.map, whitePal(hsBattle.pal), 30 + (b.pLunge || 0), 218 + heroBob, 5, false);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (b.healT > 0 && !prefReduceFlash) { ctx.fillStyle = "rgba(147,164,120,.16)"; ctx.fillRect(26 + (b.pLunge || 0), 210, 88, 92); }
      // Escudo visível de Defender / Postura de Ferro: o contorno vem
      // acompanhado do texto de status no painel — nunca só a cor.
      if (b.stance > 0 || b.heroDefending || (b.shieldT || 0) > 0) {
        ctx.strokeStyle = b.heroDefending ? "#9FB4C7" : "#C9A66B"; ctx.lineWidth = 2;
        ctx.strokeRect(24 + (b.pLunge || 0), 212, 88, 88);
        ctx.fillStyle = b.heroDefending ? "#9FB4C7" : "#C9A66B";
        ctx.fillRect(58 + (b.pLunge || 0), 204, 20, 6); ctx.fillRect(65 + (b.pLunge || 0), 201, 6, 12);
      }
    }
    /* HUD da arena, fora da transformação de impacto: selo de
       intenção (telegraph), barras de HP e selos de alvo ficam
       estáveis enquanto a arena treme. */
    /* Nome e vida flutuando sobre a cabeça do oponente, SEM
       container: só texto e barra fina, com contorno/sombra
       escura para legibilidade sobre qualquer fundo. A patente
       lê pela cor sutil — comum marfim, elite dourado, chefe
       carmesim claro — e também pelo texto (· Elite no nome),
       nunca só pela cor. Fonte visual única de nome e vida; a
       folha de comandos não duplica. */
    function foePlateColors(foe) {
      if (foe.isBoss) return { name: "#F0B7BC", bar: "#C14B54" };
      if (foe.elite) return { name: "#F2C063", bar: "#D9A441" };
      return { name: "#E9D9B6", bar: "#A34A50" };
    }
    /* Texto flutuante legível: contorno escuro + sombra suave,
       sem caixa atrás. */
    function floatingText(txt, x, y, fill, maxW) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.85)"; ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.lineJoin = "round"; ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(8,9,11,.9)";
      ctx.strokeText(txt, x, y, maxW);
      ctx.fillStyle = fill;
      ctx.fillText(txt, x, y, maxW);
      ctx.restore();
    }
    function drawFoePlate(foe, cx, headY, small) {
      var col = foePlateColors(foe);
      var name = foeName(foe).toUpperCase();
      /* Vida exibida segura até o contato do golpe e só então
         desce — a placa não antecipa o impacto. */
      if (foe._dispHp === undefined) foe._dispHp = foe.maxHp;
      if (fxNow() >= FX.heroImpactAt) {
        var dispDiff = foe.hp - foe._dispHp;
        foe._dispHp += Math.abs(dispDiff) < 0.6 ? dispDiff : dispDiff * 0.22;
      }
      var hpTxt = Math.max(0, Math.round(foe._dispHp)) + "/" + foe.maxHp;
      ctx.font = "700 " + (small ? 10 : 11) + "px Cinzel, 'Times New Roman', serif";
      var nameW = ctx.measureText(name).width;
      ctx.font = "700 9px 'Alegreya Sans', sans-serif";
      var hpW = ctx.measureText(hpTxt).width;
      var pw = Math.min(196, Math.max(small ? 84 : 104, nameW + 6, hpW + 58));
      var px = Math.max(4, Math.min(480 - pw - 4, cx - pw / 2));
      var nameY = Math.max(12, headY - 14);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "700 " + (small ? 10 : 11) + "px Cinzel, 'Times New Roman', serif";
      floatingText(name, px + pw / 2, nameY, col.name, pw);
      /* Barra fina flutuante: trilho escuro translúcido com fio
         de contorno, preenchimento na cor da patente. */
      var barW = pw - hpW - 8, barX = px, barY = nameY + 8;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.7)"; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
      ctx.fillStyle = "rgba(8,9,11,.55)";
      ctx.fillRect(barX, barY, barW, 4);
      ctx.fillStyle = col.bar;
      ctx.fillRect(barX, barY,
        Math.max(0, barW * Math.min(1, Math.max(0, foe._dispHp) / foe.maxHp)), 4);
      ctx.restore();
      ctx.strokeStyle = "rgba(8,9,11,.75)"; ctx.lineWidth = 1;
      ctx.strokeRect(barX - .5, barY - .5, barW + 1, 5);
      ctx.font = "700 9px 'Alegreya Sans', sans-serif";
      ctx.textAlign = "left";
      floatingText(hpTxt, barX + barW + 6, barY + 2, "#E9D9B6");
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      return nameY - 8;
    }
    /* Intenção refeita: marca desenhada + rótulo curto flutuando,
       sem caixa. Forma e cor sutis por tipo — o texto completo e
       o dano estimado continuam na folha (nunca só o ícone). */
    var INTENT_STYLE = {
      attack:   { cor: "#E9D9B6", marca: "corte" },
      heavy:    { cor: "#E09AA0", marca: "impacto" },
      defend:   { cor: "#9FB4C7", marca: "escudo" },
      poison:   { cor: "#9DBE8C", marca: "gota" },
      prepare:  { cor: "#B7A6D9", marca: "faisca" },
      avancar:  { cor: "#8FC7BC", marca: "seta" },
      status:   { cor: "#B7A6D9", marca: "espiral" },
      preparar: { cor: "#E0A458", marca: "faisca" },
      invocar:  { cor: "#B7A6D9", marca: "portal" },
      sustentar:{ cor: "#E07B39", marca: "chama" },
      erguer:   { cor: "#E09AA0", marca: "impacto" },
      martelo:  { cor: "#E09AA0", marca: "impacto" }
    };
    function drawIntentMark(marca, x, y, cor) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = 1.6;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.shadowColor = "rgba(0,0,0,.85)"; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
      ctx.beginPath();
      if (marca === "corte") {           /* lâmina diagonal */
        ctx.moveTo(-4, 4); ctx.lineTo(3, -4);
        ctx.moveTo(-1, 5); ctx.lineTo(-4, 2);
      } else if (marca === "impacto") {  /* chevrons de peso */
        ctx.moveTo(-4, -3); ctx.lineTo(0, 1); ctx.lineTo(4, -3);
        ctx.moveTo(-4, 1); ctx.lineTo(0, 5); ctx.lineTo(4, 1);
      } else if (marca === "escudo") {
        ctx.moveTo(0, -5); ctx.lineTo(4, -3); ctx.lineTo(4, 1);
        ctx.quadraticCurveTo(4, 4, 0, 5);
        ctx.quadraticCurveTo(-4, 4, -4, 1); ctx.lineTo(-4, -3);
        ctx.closePath();
      } else if (marca === "gota") {
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(4, 0, 3, 2);
        ctx.quadraticCurveTo(2, 5, 0, 5);
        ctx.quadraticCurveTo(-2, 5, -3, 2);
        ctx.quadraticCurveTo(-4, 0, 0, -5);
      } else if (marca === "seta") {     /* avanço para o herói */
        ctx.moveTo(4, 0); ctx.lineTo(-3, 0);
        ctx.moveTo(0, -3); ctx.lineTo(-4, 0); ctx.lineTo(0, 3);
      } else if (marca === "portal") {
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.moveTo(2, 0); ctx.arc(0, 0, 2, 0, Math.PI * 2);
      } else if (marca === "chama") {
        ctx.moveTo(0, -5);
        ctx.quadraticCurveTo(4, -1, 3, 2);
        ctx.quadraticCurveTo(2, 5, 0, 5);
        ctx.quadraticCurveTo(-3, 5, -3, 1);
        ctx.quadraticCurveTo(-3, -2, 0, -5);
      } else if (marca === "espiral") {
        ctx.arc(0, 0, 4, Math.PI * .2, Math.PI * 1.7);
        ctx.arc(0, 0, 2, Math.PI * 1.7, Math.PI * .4, true);
      } else {                           /* faisca: estrela de 4 pontas */
        ctx.moveTo(0, -5); ctx.lineTo(1, -1); ctx.lineTo(5, 0);
        ctx.lineTo(1, 1); ctx.lineTo(0, 5); ctx.lineTo(-1, 1);
        ctx.lineTo(-5, 0); ctx.lineTo(-1, -1); ctx.closePath();
      }
      if (marca === "faisca" || marca === "chama" || marca === "gota") ctx.fill();
      else ctx.stroke();
      ctx.restore();
    }
    function drawIntentBadge(b, cx, y) {
      var st = INTENT_STYLE[b.intent.type] || INTENT_STYLE.attack;
      var label = INTENT_BADGE[b.intent.type];
      ctx.font = "700 11px Cinzel, 'Times New Roman', serif";
      var tw = ctx.measureText(label).width;
      var total = 14 + tw;
      var x = Math.max(6, Math.min(480 - total - 6, cx - total / 2));
      drawIntentMark(st.marca, x + 5, y, st.cor);
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      floatingText(label, x + 14, y + .5, st.cor);
      ctx.textBaseline = "alphabetic";
    }
    function drawBattleHud(b) {
      b = b || S.battle; if (!b) return;
      var g = battleEnemyGeom(b);
      /* Pilha sobre a cabeça do principal: placa (nome/vida) e,
         abaixo dela, o selo de intenção — sem sobrepor o sprite
         nem sair do quadro, mesmo no chefe maior. */
      var hasBadge = b.intent && INTENT_BADGE[b.intent.type];
      var plateHeadY = g.ey - (hasBadge ? 18 : 0);
      if (b.hp > 0) drawFoePlate(b, g.ecx + (b.eLunge || 0), plateHeadY, false);
      // intenção flutuando entre a placa e a cabeça (o texto
      // completo e o dano estimado continuam no painel)
      if (hasBadge) drawIntentBadge(b, g.ecx + (b.eLunge || 0), Math.max(30, g.ey - 9));
      (b.allies || []).forEach(function (ally) {
        if (ally.hp <= 0) return;
        var aspr = ally.enemy.sprite, aes = 5;
        var aw = aspr[0].length * aes, ah = aspr.length * aes;
        var acx = 352 + ally.distance * 30,
          aey = 202 - (spriteAnchorY(aspr) + 1) * aes;
        if (targetFoe(b) === ally) {
          ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
          ctx.strokeRect(acx - aw / 2 - 4, aey - 4, aw + 8, ah + 8);
        }
        drawFoePlate(ally, acx, aey, true);
      });
      if (targetFoe(b) === b && (b.allies || []).length) {
        ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
        ctx.strokeRect(g.ex - 4, g.ey - 4, g.ew + 8, g.eH + 8);
      }
    }

