    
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
    GUIDE_EXITS[COSTA_MAP_ID][FAROL_MAP_ID] = { x: 27, y: 13 }; // leva157 porta do Farol
    GUIDE_EXITS[FAROL_MAP_ID] = {}; GUIDE_EXITS[FAROL_MAP_ID][COSTA_MAP_ID] = { x: 15, y: 18 };
    GUIDE_EXITS[MINAS_MAP_ID][GALERIA_MAP_ID] = { x: 7, y: 15 }; // placa/portão (interagir ao lado)
    GUIDE_EXITS[GALERIA_MAP_ID] = {}; GUIDE_EXITS[GALERIA_MAP_ID][MINAS_MAP_ID] = { x: 15, y: 17 };
    var GUIDE_TERMINALS = {
      vila: { "5,18": 1, "13,18": 1, "15,2": 1, "16,2": 1 },
      cripta: { "15,18": 1 }
    };
    GUIDE_TERMINALS[COSTA_MAP_ID] = { "2,18": 1, "2,8": 1 };
    GUIDE_TERMINALS[MINAS_MAP_ID] = { "1,3": 1, "1,9": 1 };
    GUIDE_TERMINALS[CORACAO_MAP_ID] = { "1,17": 1 };
    GUIDE_TERMINALS[FAROL_MAP_ID] = { "15,18": 1 };
    GUIDE_TERMINALS[GALERIA_MAP_ID] = { "15,17": 1 };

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
    var GUIDE_DASH = [0.1, 7], NO_DASH = [];
    var GUIDE = { key: "", path: [], target: null };
    function guidePath() {
      if (!prefGuideTrail || !S || S.mode !== "explore") return [];
      var target = objectiveTarget();
      if (!target) return [];
      var q = S.quests || {};
      var key = S.mapId + "|" + S.px + "|" + S.py + "|" + target.map + "|" + target.x + "|" + target.y + "|" + target.label + "|" +
        (q.fumaca_nas_montanhas || "") + "|" + (q.o_coracao_da_mina || "") + "|" +
        ((typeof costaMark === "function" && costaMark("chave_da_mina")) ? 1 : 0);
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
      
      ctx.setLineDash(GUIDE_DASH);
      ctx.lineDashOffset = still ? 0 : -(tick * 0.55 % 7.1);
      trace();
      ctx.strokeStyle = "rgba(96,66,20,0.6)";
      ctx.lineWidth = 5.4;
      ctx.stroke();
      trace();
      ctx.strokeStyle = "rgba(242,192,99," + (Math.round((0.75 + 0.25 * pulse) * 20) / 20) + ")";
      ctx.lineWidth = 3.4;
      ctx.stroke();
      trace();
      ctx.strokeStyle = "rgba(255,240,196," + (0.6 + 0.4 * pulse) + ")";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.setLineDash(NO_DASH);
      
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
    
    function drawCanopyOverhead() {
      if (S.mapId !== "vila") return;
      /* atlas pronto: copa já é o objeto Y-sort, sem dossel duplicado */
      if (typeof AssetManager !== "undefined" && artActive("vila") &&
          AssetManager.ready()) return;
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
    
    
    var REGION_GRADE_CACHE = null;
    function regionGradeVila() {
      if (REGION_GRADE_CACHE) return REGION_GRADE_CACHE;
      var base = ctx.createLinearGradient(0, 0, 0, ROWS * TILE);
      base.addColorStop(0, "rgba(90,80,140,0.18)");          // Fortaleza
      base.addColorStop(5.5 / ROWS, "rgba(30,90,60,0.16)");  // Floresta
      base.addColorStop(9.5 / ROWS, "rgba(30,90,60,0.16)");
      base.addColorStop(14.5 / ROWS, "rgba(232,180,90,0.10)"); // Pedraverde
      base.addColorStop(1, "rgba(232,180,90,0.10)");
      var lago = ctx.createRadialGradient(
        23 * TILE, 11.5 * TILE, 2 * TILE, 23 * TILE, 11.5 * TILE, 8 * TILE);
      lago.addColorStop(0, "rgba(70,130,180,0.14)");
      lago.addColorStop(1, "rgba(70,130,180,0)");
      REGION_GRADE_CACHE = { base: base, lago: lago };
      return REGION_GRADE_CACHE;
    }
    function drawRegionGrade() {
      var col = S.mapId === COSTA_MAP_ID ? "rgba(120,180,190,0.10)"
        : S.mapId === MINAS_MAP_ID ? "rgba(224,123,57,0.09)"
        : S.mapId === CORACAO_MAP_ID ? "rgba(224,90,40,0.11)" : null;
      ctx.save();
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
      } else if (S.mapId === "vila") {
        var g = regionGradeVila();
        ctx.fillStyle = g.base;
        ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
        ctx.fillStyle = g.lago;
        ctx.fillRect(15 * TILE, 3.5 * TILE, 16 * TILE, 16 * TILE);
      }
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

    
    function luaForca() {
      var lua = luaStatus();
      if (!lua.aviso && !lua.ativa) return 0;
      var c = clockNow() % 300;
      return lua.ativa
        ? Math.min(1, (c - 190) / 20) * (c > 276 ? (300 - c) / 24 : 1)
        : ((c - 140) / 50) * 0.55;
    }
    function drawLuaGround() {
      var forca = luaForca();
      if (!forca || (S.mapId !== "vila" && S.mapId !== COSTA_MAP_ID)) return;
      var x0 = Math.max(0, Math.floor(CAM.rx / TILE)), x1 = Math.min(COLS - 1, Math.ceil((CAM.rx + CAM.viewW) / TILE));
      var y0 = Math.max(0, Math.floor(CAM.ry / TILE)), y1 = Math.min(ROWS - 1, Math.ceil((CAM.ry + CAM.viewH) / TILE));
      var detalhe = !lowQuality();
      for (var y = y0; y <= y1; y++) {
        var expos = S.mapId === "vila" ? Math.max(0.75, Math.min(1, (12 - y) / 6)) : 1; /* refúgio: tintura carmesim perceptível, mais fraca que fora */
        if (!expos) continue;
        for (var x = x0; x <= x1; x++) {
          var t = tileAt(x, y);
          var a = t === "f" ? 0.20 : t === "T" ? 0.22 : t === "#" ? 0.10
            : t === "W" ? 0.08 : t === "s" || t === "d" ? 0.12 : 0.15;
          ctx.fillStyle = "rgba(150,22,38," + Math.min(0.42, a * 1.9 * forca * expos).toFixed(3) + ")";
          ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
          if (!detalhe) continue;
          var h = hash2(x, y, 131);
          if ((t === "f" || t === ".") && h > 0.93) { // poça que reflete a lua
            ctx.fillStyle = "rgba(140,20,36," + (0.5 * forca * expos).toFixed(3) + ")";
            ctx.beginPath();
            ctx.ellipse(x * TILE + 8, y * TILE + 11, 5, 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(255,120,110," + (0.55 * forca * expos).toFixed(3) + ")";
            ctx.fillRect(x * TILE + 5, y * TILE + 10, 4, 1);
          } else if ((t === "f" || t === "#" || t === ".") && h > 0.84) { // veia no chão
            ctx.strokeStyle = "rgba(90,10,24," + (0.55 * forca * expos).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            var vx = x * TILE + 2 + hash2(x, y, 137) * 4, vy = y * TILE + 3;
            ctx.moveTo(vx, vy);
            ctx.lineTo(vx + 4, vy + 4); ctx.lineTo(vx + 2, vy + 8);
            ctx.lineTo(vx + 6, vy + 12);
            ctx.stroke();
          }
          if (t === "W" && h > 0.6) { // filete de reflexo carmesim na água
            ctx.fillStyle = "rgba(227,63,46," + (0.35 * forca * expos).toFixed(3) + ")";
            ctx.fillRect(x * TILE + 3 + Math.floor(h * 6), y * TILE + 7, 5, 1);
          }
        }
      }
    }
    
    function drawLuaFog() {
      var forca = luaForca();
      if (!forca || !luaExposta()) return;
      var spr = glowSprite("166,58,68");
      var bands = lowQuality() ? 1 : 3;
      for (var b = 0; b < bands; b++) {
        var span = CAM.viewW + 420;
        var drift = prefReduceMotion ? (b * 211) % span
          : (tick * (0.10 + b * 0.07) + b * 211) % span;
        var cx = CAM.rx - 210 + drift;
        var cy = CAM.ry + CAM.viewH * (0.30 + 0.24 * b) +
          ((prefReduceMotion || prefReduceFlash) ? 0 : Math.sin(tick / 80 + b * 2.1) * 5);
        var pulso = prefReduceFlash ? 0.8 : 0.85 + 0.15 * Math.sin(tick / 60 + b);
        ctx.globalAlpha = (0.10 - b * 0.02) * forca * pulso;
        ctx.drawImage(spr, cx - 230, cy - 26, 460, 52);
      }
      ctx.globalAlpha = 1;
    }
    
    function drawLuaSky() {
      var forca = luaForca();
      if (!forca || !luaExposta()) return;
      var cx = CAM.rx + CAM.viewW / 2, cy = CAM.ry + CAM.viewH / 2;
      var pulso = (prefReduceMotion || prefReduceFlash)
        ? 1 : 0.88 + 0.12 * Math.sin(tick / 45);
      var ceu = ctx.createRadialGradient(cx, CAM.ry - CAM.viewH * 0.25, 10,
        cx, CAM.ry - CAM.viewH * 0.25, CAM.viewH * 0.95);
      ceu.addColorStop(0, "rgba(193,39,59," + (0.26 * forca * pulso).toFixed(3) + ")");
      ceu.addColorStop(1, "rgba(193,39,59,0)");
      ctx.fillStyle = ceu;
      ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
      var vin = ctx.createRadialGradient(cx, cy, Math.min(CAM.viewW, CAM.viewH) * 0.42,
        cx, cy, Math.max(CAM.viewW, CAM.viewH) * 0.78);
      vin.addColorStop(0, "rgba(26,4,10,0)");
      vin.addColorStop(1, "rgba(26,4,10," + (0.34 * forca).toFixed(3) + ")");
      ctx.fillStyle = vin;
      ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
    }
    function drawExplore() {
      perfBegin();
      if (typeof artEnsureForMap === "function") artEnsureForMap(S.mapId);
      var now = performance.now();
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
      drawLuaGround(); // r144: material/veias/poças sob as entidades
      drawWalkGround(now); // pegadas e grama reagindo, sob as entidades
      drawGuideTrail();
      if (typeof artProDepthBackdrop === "function") artProDepthBackdrop(now);
      if (typeof artProMare === "function") artProMare(now); // etapa 10: mare legivel (so pro)
      var festivalAtivo = S.mapId === "vila" && festivalAtual().ativa;
      if (festivalAtivo &&
          typeof artProFestival === "function" && artProFestival(now)) {
        /* etapa 10: festival B Pro desenhado; baseline abaixo intacto */
      } else if (festivalAtivo) { // r191 bandeirolas+barracas
        var fc = ["#8D4145", "#C9A66B", "#557653", "#69547C"];
        for (var fi = 0; fi < 24; fi++) { ctx.fillStyle = fc[fi % 4];
          var sway = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 20 + fi));
          ctx.fillRect((5 + fi) * TILE / 1.6, 12 * TILE + 4 + (fi % 3) + sway, 4, 5); }
        if (!prefReduceMotion) for (var ci2 = 0; ci2 < 16; ci2++) { //428 confete
          ctx.fillStyle = fc[ci2 % 4]; ctx.globalAlpha = .65;
          ctx.fillRect((5 + (ci2 * 37) % 20) * TILE / 1.4,
            11 * TILE + ((tick + ci2 * 53) % 90), 3, 4); }
        ctx.globalAlpha = 1;
        [[7, 18], [17, 18]].forEach(function (b) { ctx.fillStyle = "#8a5a2b";
          ctx.fillRect(b[0] * TILE, b[1] * TILE + 8, 32, 6); ctx.fillStyle = "#E9D9B6";
          ctx.fillRect(b[0] * TILE - 2, b[1] * TILE + 2, 36, 5); });
      } // traçado dourado: sobre o chão, sob personagens/objetos
      var ents = staticEnts(S.mapId);
      var heroFoot = (S.py + 1) * TILE;
      var coopDraw = window.__ALDENOR_COOP__;
      var partnerFoot = coopDraw ? coopDraw.partnerFootY() : null;
      /* camada de objetos estáticos quando o atlas está pronto;
         mesma sequência Y-sort e intercalação herói/parceiro */
      drawExploreEnts(ents, heroFoot, partnerFoot, coopDraw, now);
      drawCanopyOverhead(); // dossel sobre o herói
      if (typeof artProDepthForeground === "function") artProDepthForeground(now);
      drawWalkDust(now);
      perfMark("ents");
      drawAmbient("under");
      if (prefPixelLight) drawPixelLighting();
      else drawLighting();
      drawDepthFog(); // névoa de profundidade (Cripta/Minas)
      drawLuaFog(); // r144: névoa carmesim parallax (Lua)
      drawRegionGrade(); // 3.5: identidade regional por zona
      drawLuaSky(); // r145: céu carmesim + vinheta (Lua)
      perfMark("light");
      drawAmbient("over");
      if (typeof artDrawAtmosphere === "function") artDrawAtmosphere(now);
      if (coopDraw) coopDraw.drawOverlay(now);
      perfMark("amb");
    }

    
    function battleBiome() {
      if (S.mapId === "cripta") return "cripta";
      if (S.mapId === COSTA_MAP_ID) return "costa";
      /* etapa 2: arena propria do interior do farol so no ?art=pro;
         baseline/padrao preservados (herdam a costa como antes) */
      if (S.mapId === FAROL_MAP_ID && typeof artMode !== "undefined" &&
          artMode === "pro") return "farol";
      /* etapa 4: arenas proprias do Coracao/Galeria so no ?art=pro;
         baseline/padrao preservados (herdam as minas como antes) */
      if (S.mapId === CORACAO_MAP_ID && typeof artMode !== "undefined" &&
          artMode === "pro") return "coracao";
      if (S.mapId === GALERIA_MAP_ID && typeof artMode !== "undefined" &&
          artMode === "pro") return "galeria";
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID ||
          S.mapId === GALERIA_MAP_ID) return "minas";
      if (S.battle && S.battle.key === "dragon") return "fortaleza";
      if (S.battle && S.battle.key === "king") return "cripta";
      return biomeAt(S.px, S.py);
    }
function battleStoneWall(base, dark, light) {
ctx.fillStyle = base; ctx.fillRect(0, 0, 480, 212);
for (var row = 0; row < 6; row++) {
var y = row * 36, off = row % 2 ? -38 : 0;
for (var col = 0; col < 6; col++) {
var x = off + col * 92, v = hash(row * 7 + col, 91);
ctx.fillStyle = v > 0.66 ? light : v < 0.3 ? dark : base;
ctx.fillRect(x + 2, y + 2, 88, 32);
ctx.fillStyle = "rgba(255,235,200,0.05)";
ctx.fillRect(x + 2, y + 2, 88, 3);
if (v > 0.8) { ctx.fillStyle = dark; ctx.fillRect(x + 18 + v * 40, y + 10, 14, 3); }
}
}
var vg = ctx.createLinearGradient(0, 0, 0, 212);
vg.addColorStop(0, "rgba(5,4,10,0.55)");
vg.addColorStop(0.45, "rgba(5,4,10,0.08)");
vg.addColorStop(1, "rgba(5,4,10,0.28)");
ctx.fillStyle = vg; ctx.fillRect(0, 0, 480, 212);
}
function battlePerspF(y){return (y-150)/170;}
function battlePerspectiveFloor(base, dark, light, y0, y1) {
y0 = y0 || 210; y1 = y1 || 320;
ctx.fillStyle = base; ctx.fillRect(0, y0, 480, y1 - y0);
[210,222,238,258,284,320,364,418,484].forEach(function (y, i) {
if (y < y0 || y > y1) return;
ctx.fillStyle = i % 2 ? light : dark;
ctx.fillRect(0, y, 480, y < 240 ? 2 : 3);
});
ctx.strokeStyle = dark; ctx.lineWidth = 3;
for (var i = -4; i <= 4; i++) {
ctx.beginPath();
ctx.moveTo(240 + i * 118 * battlePerspF(y0), y0);
ctx.lineTo(240 + i * 118 * battlePerspF(y1), y1);
ctx.stroke();
}
var fg = ctx.createLinearGradient(0, 210, 0, 430);
fg.addColorStop(0, "rgba(255,230,190,0.07)");
fg.addColorStop(0.28, "rgba(0,0,0,0)");
fg.addColorStop(0.51, "rgba(4,3,8,0.42)");
fg.addColorStop(1, "rgba(4,3,8,0.62)");
ctx.fillStyle = fg; ctx.fillRect(0, y0, 480, y1 - y0);
}
function battleSoftGround(base, dark, light, y0, y1) { y0 = y0 || 210; y1 = y1 || 320; ctx.fillStyle = base; ctx.fillRect(0, y0, 480, y1 - y0); [222,238,258,284,320,364,418].forEach(function (y, i) { if (y < y0 || y > y1) return; ctx.fillStyle = i % 2 ? light : dark; ctx.globalAlpha = .35; ctx.fillRect(0, y, 480, 2); ctx.globalAlpha = 1; }); for (var i = 0; i < 26; i++) { var y = y0 + hash(i, 71) * (y1 - y0); ctx.fillStyle = i % 3 ? dark : light; ctx.fillRect(70 + hash(i, 73) * 340, y, 4 + (y - 210) / 22, 2); } var fg = ctx.createLinearGradient(0, 210, 0, 430); fg.addColorStop(0, "rgba(255,230,190,0.07)"); fg.addColorStop(.51, "rgba(4,3,8,0.42)"); fg.addColorStop(1, "rgba(4,3,8,0.62)"); ctx.fillStyle = fg; ctx.fillRect(0, y0, 480, y1 - y0); } 
function battleCarpet(y0, y1) {
var lx = function (y) { return 240 - 78 * battlePerspF(y); };
var rx = function (y) { return 240 + 78 * battlePerspF(y); };
ctx.fillStyle = "#452A4E";
ctx.beginPath();
ctx.moveTo(lx(y0), y0); ctx.lineTo(rx(y0), y0);
ctx.lineTo(rx(y1), y1); ctx.lineTo(lx(y1), y1);
ctx.closePath(); ctx.fill();
ctx.strokeStyle = "#8A6A2E"; ctx.lineWidth = 3;
ctx.beginPath(); ctx.moveTo(lx(y0), y0); ctx.lineTo(lx(y1), y1);
ctx.moveTo(rx(y0), y0); ctx.lineTo(rx(y1), y1); ctx.stroke();
ctx.fillStyle = "#5A3A63";
[232,262,296,340,396].forEach(function (y, i) {
if (y < y0 || y > y1) return;
var w = 14 + i * 10;
ctx.beginPath();
ctx.moveTo(240, y - 7 - i * 2); ctx.lineTo(240 + w, y);
ctx.lineTo(240, y + 7 + i * 2); ctx.lineTo(240 - w, y);
ctx.closePath(); ctx.fill();
});
}
function battleHorizonFog(rgb, alpha) {
var g = ctx.createLinearGradient(0, 178, 0, 228);
g.addColorStop(0, "rgba(" + rgb + ",0)");
g.addColorStop(0.72, "rgba(" + rgb + "," + alpha + ")");
g.addColorStop(1, "rgba(" + rgb + ",0)");
ctx.fillStyle = g; ctx.fillRect(0, 178, 480, 50);
}
function battleVignette() {
var g = ctx.createRadialGradient(240, 168, 150, 240, 180, 360);
g.addColorStop(0, "rgba(0,0,0,0)");
g.addColorStop(1, "rgba(3,2,6,0.5)");
ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 320);
}
function battleMode(){return luaStatus().ativa?3:phase()==="Noite"?2:phase()==="Entardecer"?1:0;}
function battleFloorPal(biome){var m=battleMode(),T={
cripta:[["#35324E","#2A2840","#454261"],["#3E3249","#30263A","#50405C"],["#27243E","#1D1A2E","#35324A"],["#3E2638","#2E1A2A","#52304A"]],
minas:[["#443C3E","#352E30","#554A4C"],["#4E3A30","#3C2C24","#63483A"],["#2E2A30","#232026","#3E383E"],["#452C30","#332024","#5A383C"]],
coracao:[["#423A44","#1E1A20","#55464C",1],["#453038","#241418","#5E4A56",1],["#2E2830","#16121A","#423A44",1],["#3A2430","#20121A","#4C3040",1]],
galeria:[["#2E4A52","#14323A","#405452",1],["#33484A","#18323A","#44544A",1],["#1E3A42","#10242C","#2E4A52",1],["#2E2A36","#1A1420","#3E363E",1]],
fortaleza:[["#2A2F3A","#20242E","#363E4C"],["#38303A","#2A222C","#4A3E4A"],["#1E222C","#161A22","#2A303E"],["#33222C","#261820","#46303C"]],
costa:[["#C9AC74","#A48D65","#DCC08A",1],["#B98A5E","#96704E","#D2A878",1],["#6B5B45","#544635","#7D6B50",1],["#4A2A30","#382026","#5C3638",1]],
farol:[["#7E786C","#625E54","#9A9484",1],["#7A6A58","#5E5044","#94826A",1],["#4A4640","#35312C","#625E54",1],["#4A3038","#382228","#5C3A40",1]],
vila:[["#3E5C3B","#32492F","#4A6B45",1],["#4E5E34","#3E4A28","#647248",1],["#24382A","#1A2C20","#2E4634",1],["#33202A","#24161E","#422A34",1]],
floresta:[["#3E5C3B","#2A4028","#4A6B45",1],["#42562F","#324224","#546C3E",1],["#1E3320","#16281A","#2A4028",1],["#2E1A22","#20121A","#3E2430",1]]};
return (T[biome]||T.floresta)[m];}
function battleModeTint(){var m=battleMode(),c=["180,210,230","255,160,80","20,30,70","170,35,50"][m],a=[.05,.10,.20,.15][m];
ctx.fillStyle="rgba("+c+","+a+")";ctx.fillRect(0,0,480,320);
if(m<2){ctx.save();ctx.globalAlpha=m?.14:.07;ctx.fillStyle=m?"#FFB060":"#FFF3C4";
ctx.beginPath();ctx.moveTo(330,0);ctx.lineTo(410,0);ctx.lineTo(300,320);ctx.lineTo(170,320);ctx.closePath();ctx.fill();ctx.restore();}}
/*arena profundidade*/;function battleDepth(biome){var m=battleMode(),lua=m===3,ph=phase(),i,x,y,sc;for(i=0;i<64;i++){y=214+hash(i,81)*104;sc=(y-210)/110;ctx.fillStyle=i%3?"rgba(0,0,0,"+(.1+.22*sc)+")":"rgba(255,240,210,"+(.05+.1*sc)+")";ctx.fillRect(hash(i,83)*476,y,2+sc*6,1+sc*2);}for(i=1;i<4;i++){var t=i/4;x=92+148*t;y=298-96*t;sc=1-t*.55;ctx.save();ctx.globalAlpha=.5-.08*i;ctx.fillStyle="rgba(20,14,10,.55)";ctx.strokeStyle="#E9D9B6";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-6*sc);ctx.lineTo(x+9*sc,y);ctx.lineTo(x,y+6*sc);ctx.lineTo(x-9*sc,y);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}var fg={cripta:"#141126",minas:"#171216",fortaleza:"#0D0F16",costa:["#8A7350","#7A5E42","#4A3E30","#38202A"][m],farol:["#4A4640","#453A30","#2E2A26","#2A161E"][m],lago:["#22382E","#2A3A2A","#14241E","#2A1420"][m]}[biome]||["#16281A","#1E2C18","#0E1E12","#1E0E16"][m];ctx.fillStyle=fg;for(i=0;i<9;i++){var bx=i<5?i*11:480-(i-4)*11,bh=14+hash(i,87)*30;ctx.beginPath();ctx.moveTo(bx-8,320);ctx.lineTo(bx,320-bh);ctx.lineTo(bx+8,320);ctx.closePath();ctx.fill();}var R=function(a,b,w,h,c){ctx.fillStyle=c;ctx.fillRect(a,b,w,h);};if(biome==="vila"||biome==="floresta"||biome==="lago"){ctx.fillStyle=["rgba(38,56,34,.5)","rgba(44,42,26,.55)","rgba(14,26,18,.65)","rgba(26,12,20,.7)"][m];
for(i=0;i<14;i++){x=i*36+hash(i,131)*14;var hh=18+hash(i,137)*26;ctx.fillStyle=["rgba(38,56,34,.5)","rgba(44,42,26,.55)","rgba(14,26,18,.65)","rgba(26,12,20,.7)"][m];ctx.beginPath();ctx.moveTo(x,212);ctx.lineTo(x+13,212-hh);ctx.lineTo(x+26,212);ctx.closePath();ctx.fill();
if(m>0&&i%3===0)R(x+10,212-hh*.45,3,4,"#F2C063");}}if(biome==="vila"){for(i=0;i<12;i++)R(58+i*32,196,4,16,"#5E4632");R(52,200,376,3,"#6E5439");R(36,186,20,20,"#7A5C3A");R(424,188,18,18,"#7A5C3A");[70,404].forEach(function(l){R(l,158,3,42,"#38291A");R(l-3,150,9,10,m===0?"#B9D6E8":"#F2C063");});for(i=0;i<7;i++)R(206+hash(i,89)*68,222+i*13,10+i*2,3,"rgba(0,0,0,.18)");}else if(biome==="farol"){/* salao: colunas laterais, velas, tapete losango */
[30,422].forEach(function(cx){R(cx,120,28,92,fg);R(cx-4,112,36,10,fg);R(cx-4,204,36,8,fg);R(cx+4,132,4,64,"rgba(233,217,182,.18)");});
for(i=0;i<8;i++){x=110+i*38;y=238+(i%2)*26;R(x,y,3,7,"#E0D4BC");R(x,y-3,3,3,m===3?"#E07B7B":"#E8C476");}
ctx.save();ctx.globalAlpha=.5;ctx.strokeStyle="#B08D57";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(240,272,120,26,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}else if(biome==="floresta"||lua){for(i=0;i<16;i++){x=24+i*29;y=252+hash(i,91)*58;R(x,y,12,7,fg);R(x+3,y-5,6,6,fg);}for(i=0;i<8;i++){x=60+hash(i,93)*360;y=238+hash(i,95)*66;R(x,y,3,5,"#E9D9B6");R(x-3,y-3,9,4,lua?"#8D2A36":m===2?"#7FD4C8":"#A85B3F");}if(m<2){ctx.save();ctx.globalAlpha=m?.13:.07;ctx.fillStyle=m?"#FFB060":"#FFF3C4";[120,300].forEach(function(sx){ctx.beginPath();ctx.moveTo(sx,60);ctx.lineTo(sx+36,60);ctx.lineTo(sx+96,320);ctx.lineTo(sx+30,320);ctx.closePath();ctx.fill();});ctx.restore();}}else if(biome==="costa"||biome==="lago"){ctx.strokeStyle="rgba(240,248,248,.55)";ctx.lineWidth=2;for(i=0;i<5;i++){ctx.beginPath();ctx.ellipse(70+i*92,208,34,5,0,Math.PI,0);ctx.stroke();}for(i=0;i<10;i++){x=40+hash(i,101)*400;y=228+hash(i,103)*76;var ss=.5+(y-210)/110;R(x,y,5*ss,3*ss,biome==="lago"?"#3E7A5A":i%3?"#E9D9B6":"#C98A7A");R(x+14,y+8,2,7*ss,"#7A8A4A");}R(18,196,34,14,"#5E6A72");R(428,198,36,12,"#5E6A72");if(biome==="lago"){ctx.save();ctx.globalAlpha=.13;ctx.fillStyle="#DFF2EE";[188,202].forEach(function(my){ctx.fillRect(0,my,480,7);});ctx.restore();for(i=0;i<9;i++){x=50+hash(i,105)*380;y=176+hash(i,107)*28;ctx.fillStyle="#3E7A5A";ctx.beginPath();ctx.ellipse(x,y,13,4,0,0,Math.PI*2);ctx.fill();if(i%3===0)R(x-2,y-4,4,4,"#E8A8C8");}}else{ctx.strokeStyle="#3E4A52";[150,210,390].forEach(function(gx){ctx.beginPath();ctx.moveTo(gx-7,58);ctx.quadraticCurveTo(gx,50,gx+1,58);ctx.quadraticCurveTo(gx+4,50,gx+11,58);ctx.stroke();});}}else if(biome==="minas"){[16,436].forEach(function(vx){R(vx,84,12,128,"#4A3423");R(vx-4,78,20,10,"#5E4632");});ctx.strokeStyle="#89818a";ctx.lineWidth=3;[-70,70].forEach(function(o){ctx.beginPath();ctx.moveTo(240+o*2.6*battlePerspF(212),212);ctx.lineTo(240+o*2.6,320);ctx.stroke();});for(i=0;i<8;i++){x=56+hash(i,109)*368;y=226+hash(i,111)*70;ctx.fillStyle=i%2?"#7FD4C8":"#B7A6D9";var cs=.5+(y-210)/110;ctx.beginPath();ctx.moveTo(x,y-9*cs);ctx.lineTo(x+5*cs,y);ctx.lineTo(x,y+3*cs);ctx.lineTo(x-5*cs,y);ctx.closePath();ctx.fill();}for(i=0;i<10;i++)R(40+hash(i,113)*400,246+hash(i,115)*62,9,5,"#241F24");}else if(biome==="cripta"){ctx.strokeStyle="#3A3654";ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(240,128,122,128,0,Math.PI,0);ctx.stroke();[84,368].forEach(function(sx){R(sx,168,30,42,"#454261");R(sx+4,160,22,10,"#55507A");R(sx+12,182,6,16,"#2A2840");});for(i=0;i<10;i++){x=120+i*26;y=300+(i%2)*8;R(x,y,3,7,"#E9D9B6");R(x,y-3,3,3,"#F2C063");}}else if(biome==="fortaleza"){[150,318].forEach(function(wx){R(wx,36,14,74,"#3A2326");R(wx+3,42,8,62,["#B9D6E8","#F2A65A","#2A3A57","#8D2A36"][m]);});[0,452].forEach(function(px){R(px,120,28,200,"#0D0F16");R(px,120,28,10,"#1B1F27");});}}
    /* Etapa 7: arenas externas B Pro (vila/floresta/lago/costa).
       Composicao sobre o modelo: mesmos componentes (casas, cerca,
       caminho, pinheiros, cogumelos, agua, junco, nenuFar, farol,
       mastro, gaivotas), profundidade sutil por valor/atmosfera —
       ceu em degrade continuo (sem faixas), silhuetas distantes
       onduladas, chao continuo sem listra/quadriculacao. Baseline,
       hybrid, signature e padrao abaixo intactos. */
    /* 1o mundo: floresta pixelada em camadas (Miguel) */
    function battlePixelForest(m, base) {
      /* arvores reconheciveis em pixels grossos: copa redonda em
         degraus + tronco fino, camadas longe/meio/perto */
      var P = ["0A2013 E4F0B0 8FC46E 2E6B3A 5E4632",
        "0C2114 F0D9A0 6FA653 26522E 54402C",
        "04140E 7FA88A 2E5C46 122E22 2A2018",
        "0A1810 C98A7A 3E5C3A 16281A 33241C"][m].split(" ")
        .map(function (c) { return "#" + c; }), x;
      var R = function (x, y, w, h, c) { ctx.fillStyle = P[c];
        ctx.fillRect(x, y, w, h); };
      R(0, 0, 480, base, 1);
      /* copa: massa arredondada em degraus de 8px */
      var copa = function (cx, cy, r, c) {
        [.7, 1.25, 1.6, 1.75, 1.55, 1.15, .65].forEach(function (w, i) {
          R(Math.round((cx - w * r / 2) / 8) * 8,
            cy - r + i * Math.max(8, r / 3.5),
            Math.round(w * r / 8) * 8, Math.max(8, r / 3.5) + 1, c);
        });
      };
      var arvore = function (cx, cy, r, c, tronco) {
        R(cx - 4, cy, tronco, base - cy, 4);
        R(cx - 4, cy + r * .4, tronco + 16, 8, 4);
        copa(cx, cy, r, c);
      };
      /* longe: arvorezinhas claras com luz entre elas */
      for (x = 8; x < 480; x += 56)
        arvore(x + Math.floor(hash(x, 419) * 3) * 8,
          80 + Math.floor(hash(x, 421) * 3) * 8, 24, 2, 8);
      /* meio: arvores medias verdes */
      for (x = 32; x < 480; x += 96)
        arvore(x + Math.floor(hash(x, 431) * 3) * 8,
          72 + Math.floor(hash(x, 433) * 3) * 8, 36, 3, 8);
      /* perto: silhuetas escuras grandes nas bordas */
      arvore(16, 64, 48, 0, 16); arvore(464, 56, 56, 0, 16);
      arvore(144, 48, 36, 0, 8); arvore(344, 48, 36, 0, 8);
      /* dossel escuro recortado no topo + arbustos na base */
      for (x = 0; x < 480; x += 64)
        copa(x + 16 + Math.floor(hash(x, 443) * 4) * 8, base - 4, 20, 0);
    }
    function battleProSky(m) {
      var sky = [["#6E93A6", "#A8C4C2", "#E6E1C0"],
        ["#5E4258", "#C97E4A", "#F2BC7E"],
        ["#0C1626", "#1A2C44", "#2E4258"],
        ["#240A12", "#4A1420", "#6E2432"]][m];
      var g = ctx.createLinearGradient(0, 0, 0, 214);
      g.addColorStop(0, sky[0]); g.addColorStop(0.55, sky[1]);
      g.addColorStop(1, sky[2]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 480, 214);
      /* astro fora do HUD (canto superior direito do retrato) */
      if (m === 3) drawLuaEclipse(388, 50, 20, 1, 1);
      else if (m === 2) {
        ctx.fillStyle = "#E9D9B6";
        ctx.beginPath(); ctx.arc(388, 50, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = sky[0];
        ctx.beginPath(); ctx.arc(396, 44, 12, 0, Math.PI * 2); ctx.fill();
      } else {
        var sunY = m === 0 ? 48 : 150, sunX = m === 0 ? 388 : 240;
        var sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 74);
        sg.addColorStop(0, m === 0 ? "rgba(255,243,196,0.55)"
          : "rgba(255,170,90,0.5)");
        sg.addColorStop(1, "rgba(255,190,110,0)");
        ctx.fillStyle = sg; ctx.fillRect(sunX - 80, sunY - 80, 160, 160);
        ctx.fillStyle = m === 0 ? "#FFF3C4" : "#F6B45C";
        ctx.beginPath(); ctx.arc(sunX, sunY, m === 0 ? 15 : 24, 0,
          Math.PI * 2); ctx.fill();
      }
      if (m >= 2) {
        ctx.fillStyle = m === 3 ? "rgba(233,217,182,.45)" : "#E9D9B6";
        for (var si = 0; si < 30; si++)
          ctx.fillRect(Math.floor(hash(si, 7) * 470),
            Math.floor(hash(si, 13) * 96), 2, 2);
      } else { /* nuvens macias, nunca retangulo */
        ctx.fillStyle = m === 0 ? "rgba(246,242,230,0.5)"
          : "rgba(107,66,88,0.45)";
        [[318, 40, 46], [352, 34, 34], [132, 66, 36], [162, 60, 26],
         [228, 30, 30]].forEach(function (cl) {
          ctx.beginPath();
          ctx.ellipse(cl[0], cl[1], cl[2], cl[2] * 0.22, 0, 0,
            Math.PI * 2); ctx.fill();
          ctx.beginPath();
          ctx.ellipse(cl[0] + cl[2] * 0.4, cl[1] - 4, cl[2] * 0.55,
            cl[2] * 0.18, 0, 0, Math.PI * 2); ctx.fill();
        });
      }
    }
    function battleProTreeLine(m, baseY, amp, cor, seed) {
      ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, 214);
      for (var x = 0; x <= 480; x += 24) {
        var h = amp * (0.6 + hash(x / 24, seed) * 0.55);
        ctx.quadraticCurveTo(x + 12, baseY - h * 1.15, x + 24, baseY - h * 0.8);
      }
      ctx.lineTo(480, 214); ctx.closePath(); ctx.fill();
    }
    function battleProPine(x, h, base, cor, corLuz, seed) {
      var q = function (v) { return Math.round(v / 8) * 8; };
      ctx.fillStyle = "#2A1E14";
      ctx.fillRect(q(x) - 4, q(base - h * .3), 8, q(h * .3));
      for (var t = 0; t < 4; t++) {
        var w = q(h * (.58 - t * .115)), yB = q(base - h * (.16 + t * .2));
        ctx.fillStyle = cor;
        ctx.fillRect(q(x - w / 2), yB - 8, w, 8);
        ctx.fillRect(q(x - w * .36), yB - 24, q(w * .72), 16);
        ctx.fillRect(q(x) - 8, yB - q(h * .3), 16, q(h * .3) - 24);
        ctx.fillStyle = corLuz;
        ctx.fillRect(q(x - w / 2), yB - 8, 16, 8);
        ctx.fillRect(q(x - w * .36), yB - 24, 8, 16);
      }
    }
    function battleProGround(biome, m, y0, y1, cont) {
      var pal = battleFloorPal(biome);
      var g = ctx.createLinearGradient(0, y0, 0, y1);
      if (cont) { g.addColorStop(0, pal[1]); g.addColorStop(1, pal[1]); }
      else { g.addColorStop(0, pal[2]); g.addColorStop(0.25, pal[0]);
        g.addColorStop(1, pal[1]); }
      ctx.fillStyle = g; ctx.fillRect(0, y0, 480, y1 - y0);
      for (var i = 0; i < 14; i++) { /* manchas macro que atravessam */
        var y = y0 + hash(i, 71) * (y1 - y0);
        var sc = 0.5 + (y - 210) / 130;
        ctx.fillStyle = i % 3 ? "rgba(0,0,0,0.055)"
          : "rgba(255,240,210,0.04)";
        ctx.beginPath();
        ctx.ellipse(hash(i, 73) * 480, y, (40 + hash(i, 79) * 60) * sc,
          (4 + hash(i, 83) * 5) * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (var s2 = 0; s2 < 46; s2++) { /* textura esparsa, escala persp. */
        var sy = y0 + 4 + hash(s2, 89) * (y1 - y0 - 6);
        var ss = 0.5 + (sy - 210) / 110;
        ctx.fillStyle = s2 % 3 ? "rgba(0,0,0,0.16)"
          : "rgba(255,240,210,0.13)";
        ctx.fillRect(hash(s2, 97) * 476, sy, 3 + ss * 5, 1 + ss * 1.6);
      }
    }
    function battleProTuft(x, y, sc, cor) {
      ctx.save(); ctx.globalAlpha = 0.55;
      ctx.strokeStyle = cor; ctx.lineWidth = Math.max(1.4, sc);
      ctx.lineCap = "round"; ctx.beginPath();
      for (var b = -2; b <= 2; b++) {
        ctx.moveTo(x + b * 2.4 * sc, y);
        ctx.quadraticCurveTo(x + b * 3.4 * sc, y - 7 * sc,
          x + b * 5 * sc, y - (10 - Math.abs(b) * 2) * sc);
      }
      ctx.stroke(); ctx.restore();
    }
    function drawBattleBackdrop(biome, staticOnly) {
      var ph = phase();
      if (biome === "cripta" && typeof artMode !== "undefined" &&
          artMode === "pro") {
        /* Arena da Cripta B Pro (etapa 3): parede continua na rampa
           fechada (sem tijolo/grade), arco do trono ao fundo, nichos
           com sarcofago, pilares com capitel bronze, tochas com
           chama viva, piso suave e tapete vinho contido ate o boss.
           Horarios: manha luz palida da escada, tarde ambar, noite
           velas, Lua carmesim nas runas. Baseline abaixo intacta. */
        var km = battleMode();
        var kwall = ["#453F4D", "#4A3E42", "#322E38", "#3E2A34"][km];
        var kwall2 = ["#5B5468", "#5C4A4A", "#3A3444", "#4C3440"][km];
        ctx.fillStyle = kwall; ctx.fillRect(0, 0, 480, 212);
        var kgrad = ctx.createLinearGradient(0, 0, 0, 212);
        kgrad.addColorStop(0, "rgba(5,4,10,0.5)");
        kgrad.addColorStop(0.5, "rgba(5,4,10,0.06)");
        kgrad.addColorStop(1, "rgba(5,4,10,0.32)");
        ctx.fillStyle = kgrad; ctx.fillRect(0, 0, 480, 212);
        for (var ki = 0; ki < 14; ki++) { /* manchas macro da pedra */
          ctx.fillStyle = ki % 2 ? "rgba(233,217,182,0.045)"
            : "rgba(0,0,0,0.10)";
          ctx.fillRect(hash(ki, 701) * 440, hash(ki, 709) * 180,
            34 + hash(ki, 719) * 56, 9 + hash(ki, 727) * 15);
        }
        if (km === 0) { /* feixe palido da escada de saida */
          ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = "#FFF3C4";
          ctx.beginPath(); ctx.moveTo(330, 0); ctx.lineTo(392, 0);
          ctx.lineTo(300, 212); ctx.lineTo(196, 212); ctx.closePath();
          ctx.fill(); ctx.restore();
        }
        /* arco do trono: fundo escuro + aro bronze + runas */
        ctx.fillStyle = "#1D1A24";
        ctx.beginPath(); ctx.ellipse(240, 130, 96, 116, 0, Math.PI, 0);
        ctx.fill(); ctx.fillRect(144, 130, 192, 82);
        ctx.strokeStyle = kwall2; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.ellipse(240, 130, 96, 116, 0, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = "rgba(201,166,107,0.55)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(240, 130, 88, 108, 0, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = km === 3 ? "#E05A4E" : "#C9A66B";
        ctx.fillRect(237, 18, 6, 10); /* losango do fecho */
        ctx.fillRect(234, 21, 12, 4);
        for (var kr = 0; kr < 7; kr++) { /* runas do arco */
          var kang = Math.PI + (kr + 0.5) * Math.PI / 7;
          ctx.globalAlpha = km === 3 ? 0.85 : 0.45;
          ctx.fillRect(240 + Math.cos(kang) * 92 - 2,
            130 + Math.sin(kang) * 112 - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
        /* nichos laterais com sarcofago de efigie */
        [58, 374].forEach(function (nx) {
          ctx.fillStyle = "#232028"; ctx.fillRect(nx, 62, 48, 150);
          ctx.beginPath(); ctx.ellipse(nx + 24, 62, 24, 30, 0, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = kwall2; ctx.fillRect(nx + 10, 96, 28, 104);
          ctx.fillStyle = "#7E7492"; ctx.fillRect(nx + 13, 100, 22, 96);
          ctx.fillStyle = "#7E7492"; ctx.fillRect(nx + 18, 106, 12, 14);
          ctx.fillRect(nx + 15, 122, 18, 8);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(nx + 21, 140, 6, 6);
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.fillRect(nx + 30, 96, 8, 104);
          ctx.fillStyle = "#46543A"; ctx.fillRect(nx + 12, 186, 9, 12);
        });
        /* pilares com capitel/base bronze, luz NW sombra SE */
        [8, 436].forEach(function (cx2) {
          ctx.fillStyle = kwall2; ctx.fillRect(cx2, 40, 36, 172);
          ctx.fillStyle = "rgba(233,217,182,0.15)";
          ctx.fillRect(cx2 + 4, 40, 7, 172);
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.fillRect(cx2 + 27, 40, 9, 172);
          ctx.fillStyle = "#8A5A1E"; ctx.fillRect(cx2 - 3, 32, 42, 8);
          ctx.fillRect(cx2 - 3, 204, 42, 8);
        });
        /* tochas do modelo, chama viva + halo pelo horario */
        [124, 348].forEach(function (tx2) {
          ctx.fillStyle = "rgba(18,16,13,0.35)";
          ctx.fillRect(tx2 - 6, 58, 16, 26);
          ctx.fillStyle = "#38291A"; ctx.fillRect(tx2, 92, 4, 18);
          ctx.fillStyle = "#8A5A1E"; ctx.fillRect(tx2 - 3, 88, 10, 5);
          if (!staticOnly) {
            drawFlame(tx2 + 2, 88, true);
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            drawGlow(tx2 + 2, 84, 72,
              km === 3 ? "224,90,78" : "255,170,80",
              km === 0 ? 0.13 : 0.22);
            ctx.restore();
          }
        });
        /* piso suave (sem grade em perspectiva) + tapete vinho */
        battleSoftGround(["#453F4D", "#4A3E42", "#322E38", "#3E2A34"][km],
          ["#322E38", "#382E32", "#232028", "#2E1E26"][km],
          ["#5B5468", "#5C4A4A", "#453F4D", "#4C3440"][km]);
        ctx.fillStyle = ["#5E2A3E", "#5C2A36", "#45222E", "#55222A"][km];
        ctx.beginPath();
        ctx.moveTo(240 - 34 * battlePerspF(210), 210);
        ctx.lineTo(240 + 34 * battlePerspF(210), 210);
        ctx.lineTo(240 + 62, 320); ctx.lineTo(240 - 62, 320); /* etapa 7: contido */
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(201,166,107,0.8)"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(240 - 34 * battlePerspF(210), 210);
        ctx.lineTo(178, 320);
        ctx.moveTo(240 + 34 * battlePerspF(210), 210);
        ctx.lineTo(302, 320); ctx.stroke();
        ctx.fillStyle = "rgba(201,166,107,0.5)";
        [240, 272, 308].forEach(function (ry2, ri2) {
          var rw2 = 11 + ri2 * 8;
          ctx.beginPath();
          ctx.moveTo(240, ry2 - 5 - ri2 * 2); ctx.lineTo(240 + rw2, ry2);
          ctx.lineTo(240, ry2 + 5 + ri2 * 2); ctx.lineTo(240 - rw2, ry2);
          ctx.closePath(); ctx.fill();
        });
        /* clusters de velas na base dos nichos (nao fileira) */
        [[104, 232], [114, 244], [358, 234], [368, 246], [138, 258],
         [334, 260]].forEach(function (vc, vi) {
          ctx.fillStyle = "rgba(18,16,13,0.35)";
          ctx.fillRect(vc[0] - 3, vc[1] + 9 + (vi % 3) * 3, 10, 3);
          ctx.fillStyle = "#E4D6B2";
          ctx.fillRect(vc[0], vc[1], 3, 8 + (vi % 3) * 3);
          ctx.fillStyle = km === 3 ? "#E07B7B" : "#E8B45A";
          ctx.fillRect(vc[0], vc[1] - 4, 3, 4);
        });
        battleHorizonFog(["200,190,170", "230,170,110", "150,140,160",
          "200,100,100"][km], 0.13);
        battleModeTint(); battleVignette();
        return;
      }
      if (biome === "cripta") {
        ctx.fillStyle = "#1D1A2E"; ctx.fillRect(0, 0, 480, 320);
        battleStoneWall("#35324A", "#2A2840", "#3E3A55");
        ctx.fillStyle = "#211E33";
        ctx.beginPath(); ctx.ellipse(240, 128, 92, 112, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(148, 128, 184, 84);
        ctx.strokeStyle = "#554E73"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(240, 128, 92, 112, 0, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = "#7A5C22"; ctx.fillRect(236, 14, 8, 14);
        [36, 396].forEach(function (ax) {
          ctx.fillStyle = "#454261"; ctx.fillRect(ax, 30, 48, 180);
          ctx.fillStyle = "#55507A"; ctx.fillRect(ax - 4, 22, 56, 12); ctx.fillRect(ax - 4, 196, 56, 12);
          ctx.fillStyle = "#26233C"; ctx.fillRect(ax + 14, 52, 20, 120);
          ctx.fillStyle = "#4E6E4B"; ctx.fillRect(ax + 4, 170, 10, 14);
        });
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
        battlePerspectiveFloor("#2E2B44", "#232038", "#3A3654");
        battleCarpet(210, 320);
        battleDepth(biome);battleHorizonFog("150,140,190", 0.16);
        battleModeTint();battleVignette();
        return;
      }
      if ((biome === "minas" || biome === "coracao" ||
           biome === "galeria") &&
          typeof artMode !== "undefined" && artMode === "pro") {
        /* Arenas proprias B Pro (etapa 4): minas basalto/vigas/
           fornalhas/trilho, coracao cristal-ember landmark com
           veios de ouro, galeria agua espelhada/trilho submerso/
           fungo palido — parede continua sem tijolo/grade, piso
           suave, profundidade e ambiente proprios, 4 horarios.
           Coracao e Galeria nao herdam mais as Minas no pro;
           baseline abaixo intacta (herda minas como antes). */
        var mm = battleMode();
        var corA = biome === "coracao", galA = biome === "galeria";
        var mwall = corA ? ["#2E2830", "#34262C", "#1E1A20", "#33202A"][mm]
          : galA ? ["#2E3E3C", "#33403A", "#1E2A2A", "#2C2A30"][mm]
          : ["#3E3026", "#463226", "#2A201A", "#3A2622"][mm];
        var mwall2 = corA ? ["#423A44", "#483642", "#2E2830", "#453040"][mm]
          : galA ? ["#405452", "#44544A", "#2E3E3C", "#3E363E"][mm]
          : ["#544236", "#5E4632", "#3E3026", "#4E342C"][mm];
        ctx.fillStyle = mwall; ctx.fillRect(0, 0, 480, 212);
        var mgrad = ctx.createLinearGradient(0, 0, 0, 212);
        mgrad.addColorStop(0, "rgba(5,4,10,0.52)");
        mgrad.addColorStop(0.5, "rgba(5,4,10,0.06)");
        mgrad.addColorStop(1, "rgba(5,4,10,0.32)");
        ctx.fillStyle = mgrad; ctx.fillRect(0, 0, 480, 212);
        for (var mi = 0; mi < 14; mi++) { /* manchas macro da pedra */
          ctx.fillStyle = mi % 2 ? "rgba(233,217,182,0.045)"
            : "rgba(0,0,0,0.11)";
          ctx.fillRect(hash(mi, 811) * 440, hash(mi, 821) * 180,
            34 + hash(mi, 823) * 56, 9 + hash(mi, 827) * 15);
        }
        if (mm === 0 && !corA) { /* feixe palido da boca da mina */
          ctx.save(); ctx.globalAlpha = 0.045; ctx.fillStyle = "#FFF3C4";
          ctx.beginPath(); ctx.moveTo(330, 0); ctx.lineTo(396, 0);
          ctx.lineTo(306, 212); ctx.lineTo(200, 212); ctx.closePath();
          ctx.fill(); ctx.restore();
        }
        if (corA) {
          /* veios de ouro convergindo para o cristal */
          ctx.strokeStyle = "rgba(176,141,87,0.17)"; ctx.lineWidth = 2; /* etapa 7: veio, nao laser */
          [[40, 30], [90, 90], [30, 160], [440, 30], [390, 90],
           [450, 160]].forEach(function (vp) {
            ctx.beginPath(); ctx.moveTo(vp[0], vp[1]);
            ctx.lineTo(240 + (vp[0] < 240 ? -34 : 34), 150); ctx.stroke();
          });
          ctx.strokeStyle = "rgba(217,184,120,0.22)"; ctx.lineWidth = 1;
          [[70, 60], [410, 60]].forEach(function (vp) {
            ctx.beginPath(); ctx.moveTo(vp[0], vp[1]);
            ctx.lineTo(240 + (vp[0] < 240 ? -20 : 20), 130); ctx.stroke();
          });
          /* lascas laterais */
          [86, 374].forEach(function (sx) {
            ctx.fillStyle = "#4A1420"; ctx.fillRect(sx, 150, 20, 62);
            ctx.fillStyle = "#701E2C"; ctx.fillRect(sx + 4, 128, 12, 26);
            ctx.fillStyle = "#9A2E3A"; ctx.fillRect(sx + 7, 112, 6, 18);
            ctx.fillStyle = "rgba(224,122,106,0.8)";
            ctx.fillRect(sx + 8, 120, 2, 30);
          });
          /* cristal-ember landmark central, facetado */
          ctx.fillStyle = "#4A1420";
          ctx.beginPath(); ctx.moveTo(240, 24); ctx.lineTo(306, 120);
          ctx.lineTo(296, 212); ctx.lineTo(184, 212); ctx.lineTo(174, 120);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#701E2C";
          ctx.beginPath(); ctx.moveTo(240, 24); ctx.lineTo(280, 110);
          ctx.lineTo(272, 212); ctx.lineTo(204, 212); ctx.lineTo(196, 110);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#9A2E3A";
          ctx.beginPath(); ctx.moveTo(240, 24); ctx.lineTo(262, 100);
          ctx.lineTo(256, 212); ctx.lineTo(220, 212); ctx.lineTo(216, 100);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = mm === 3 ? "#E05A4E" : "#C04A4A";
          ctx.beginPath(); ctx.moveTo(240, 44); ctx.lineTo(247, 110);
          ctx.lineTo(245, 200); ctx.lineTo(234, 200); ctx.lineTo(233, 110);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#E07A6A"; ctx.fillRect(238, 58, 4, 90);
          ctx.fillStyle = "#F6D98A"; ctx.fillRect(239, 44, 3, 18);
          ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(272, 110, 22, 102);
          if (!staticOnly && typeof drawGlow === "function") {
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            drawGlow(240, 130, 150, mm === 3 ? "224,90,78" : "192,74,74",
              mm === 0 ? 0.16 : 0.26);
            ctx.restore();
          }
        } else if (galA) {
          /* arcos molhados laterais + linha d'agua */
          [84, 344].forEach(function (ax) {
            ctx.fillStyle = "#16282A"; ctx.fillRect(ax, 58, 52, 154);
            ctx.beginPath(); ctx.ellipse(ax + 26, 58, 26, 34, 0, Math.PI, 0);
            ctx.fill();
            ctx.strokeStyle = mwall2; ctx.lineWidth = 8;
            ctx.beginPath(); ctx.ellipse(ax + 26, 58, 26, 34, 0, Math.PI, 0);
            ctx.stroke();
            ctx.fillStyle = "rgba(100,164,150,0.35)";
            ctx.fillRect(ax + 4, 176, 44, 3);
            /* fungo palido na base do arco, acento raro */
            ctx.fillStyle = "#A4BE96";
            ctx.fillRect(ax + 10, 196, 8, 5); ctx.fillRect(ax + 30, 200, 6, 4);
            ctx.fillStyle = "#EAF0C8";
            ctx.fillRect(ax + 12, 193, 3, 3); ctx.fillRect(ax + 32, 197, 2, 3);
          });
          /* tochas do modelo com chama viva */
          [152, 320].forEach(function (tx4) {
            ctx.fillStyle = "rgba(10,18,18,0.35)";
            ctx.fillRect(tx4 - 6, 62, 16, 26);
            ctx.fillStyle = "#3A3026"; ctx.fillRect(tx4, 96, 4, 18);
            ctx.fillStyle = "#524438"; ctx.fillRect(tx4 - 3, 92, 10, 5);
            if (!staticOnly) {
              drawFlame(tx4 + 2, 92, true);
              ctx.save(); ctx.globalCompositeOperation = "lighter";
              drawGlow(tx4 + 2, 88, 66,
                mm === 3 ? "224,90,78" : "255,170,80",
                mm === 0 ? 0.13 : 0.22);
              ctx.restore();
            }
          });
          /* escoramento caido ao fundo */
          ctx.save(); ctx.translate(240, 196); ctx.rotate(-0.06);
          ctx.fillStyle = "#3A3026"; ctx.fillRect(-90, 0, 180, 9);
          ctx.fillStyle = "#524438"; ctx.fillRect(-90, 0, 180, 3);
          ctx.restore();
        } else {
          /* vigas de escoramento + travessa */
          [66, 392].forEach(function (vx) {
            ctx.fillStyle = "#4A3420"; ctx.fillRect(vx, 24, 22, 188);
            ctx.fillStyle = "#66482C"; ctx.fillRect(vx, 24, 6, 188);
            ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(vx + 16, 24, 6, 188);
          });
          ctx.fillStyle = "#4A3420"; ctx.fillRect(24, 16, 432, 14);
          ctx.fillStyle = "#66482C"; ctx.fillRect(24, 16, 432, 4);
          /* fornalhas assentadas laterais, fuligem e boca viva */
          [96, 332].forEach(function (fx) {
            ctx.fillStyle = mwall2; ctx.fillRect(fx, 96, 52, 114);
            ctx.fillStyle = "rgba(233,217,182,0.14)";
            ctx.fillRect(fx + 4, 96, 8, 114);
            ctx.fillStyle = "rgba(0,0,0,0.32)"; ctx.fillRect(fx + 40, 96, 12, 114);
            ctx.fillStyle = mwall2; ctx.fillRect(fx - 4, 88, 60, 10);
            ctx.fillStyle = "#2A201A"; ctx.fillRect(fx + 18, 52, 16, 38);
            ctx.fillStyle = "rgba(18,14,10,0.4)"; ctx.fillRect(fx + 12, 44, 28, 12);
            ctx.fillStyle = "#120E12"; ctx.fillRect(fx + 10, 132, 32, 46);
            ctx.fillStyle = "#8A3410"; ctx.fillRect(fx + 14, 148, 24, 26);
            ctx.fillStyle = "#E07C1E"; ctx.fillRect(fx + 19, 156, 14, 14);
            ctx.fillStyle = "#F6B04A"; ctx.fillRect(fx + 23, 161, 7, 7);
            ctx.fillStyle = "rgba(162,124,80,0.7)"; ctx.fillRect(fx + 8, 128, 36, 3);
            if (!staticOnly) {
              drawFlame(fx + 26, 150, true);
              ctx.save(); ctx.globalCompositeOperation = "lighter";
              drawGlow(fx + 26, 158, 76,
                mm === 3 ? "224,90,78" : "255,140,60",
                mm === 0 ? 0.16 : 0.24);
              ctx.restore();
            }
          });
          /* lanternas penduradas da travessa */
          [168, 304].forEach(function (lx) {
            ctx.fillStyle = "#38291A"; ctx.fillRect(lx + 4, 30, 2, 14);
            ctx.fillStyle = "#2E2A26"; ctx.fillRect(lx, 44, 11, 15);
            ctx.fillStyle = mm === 3 ? "#E07B7B" : "#F6B04A";
            ctx.fillRect(lx + 3, 47, 5, 9);
            if (!staticOnly && typeof drawGlow === "function") {
              ctx.save(); ctx.globalCompositeOperation = "lighter";
              drawGlow(lx + 5, 52, 48, "255,180,90", mm === 0 ? 0.1 : 0.2);
              ctx.restore();
            }
          });
        }
        /* piso suave proprio (sem grade em perspectiva) */
        battleSoftGround(
          corA ? ["#423A44", "#453038", "#2E2830", "#3A2430"][mm]
            : galA ? ["#2E4A52", "#33484A", "#1E3A42", "#2E2A36"][mm]
            : ["#544236", "#5A4232", "#3E3026", "#4A2E2A"][mm],
          corA ? "#1E1A20" : galA ? "#14323A" : "#2A201A",
          mwall2);
        if (galA) {
          /* agua espelhada: reflexos verticais quebrados */
          ctx.fillStyle = "rgba(30,74,82,0.55)"; ctx.fillRect(0, 214, 480, 106);
          for (var gi2 = 0; gi2 < 26; gi2++) {
            var gx2 = 30 + hash(gi2, 831) * 420;
            var gy2 = 222 + hash(gi2, 839) * 84;
            ctx.fillStyle = gi2 % 4 === 0
              ? "rgba(246,176,74,0.4)" : "rgba(100,164,150,0.45)";
            ctx.fillRect(gx2, gy2, 14 + hash(gi2, 853) * 22, 2);
          }
          ctx.fillStyle = "rgba(234,240,200,0.5)";
          ctx.fillRect(0, 212, 480, 2); /* linha d'agua */
        }
        if (!corA) {
          /* trilho em perspectiva ate o fundo (submerso na galeria) */
          ctx.strokeStyle = galA ? "rgba(100,164,150,0.85)" : "#8A767C";
          ctx.lineWidth = 4;
          [-64, 64].forEach(function (off) {
            ctx.beginPath();
            ctx.moveTo(240 + off * battlePerspF(212), 212);
            ctx.lineTo(240 + off * 1.9, 320); ctx.stroke();
          });
          ctx.fillStyle = galA ? "rgba(58,48,38,0.7)" : "rgba(74,52,32,0.85)"; /* etapa 7: dormente contido */
          [226, 244, 266, 294].forEach(function (sy, si2) {
            var sw2 = 30 + si2 * 20;
            ctx.fillRect(240 - sw2, sy, sw2 * 2, 4 + si2);
          });
        } else {
          /* fissura de brasa no piso, convergindo ao cristal */
          ctx.strokeStyle = mm === 3 ? "rgba(224,90,78,0.75)" : "rgba(192,74,74,0.7)";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(240, 214); ctx.lineTo(226, 252);
          ctx.lineTo(244, 282); ctx.lineTo(232, 320); ctx.stroke();
          ctx.strokeStyle = "rgba(176,141,87,0.32)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(238, 230); ctx.lineTo(180, 268);
          ctx.moveTo(242, 240); ctx.lineTo(306, 276); ctx.stroke();
          /* lascas de cristal no piso */
          [[120, 262], [348, 258], [168, 298], [318, 300]].forEach(
            function (sh) {
              ctx.fillStyle = "#701E2C"; ctx.fillRect(sh[0], sh[1], 10, 6);
              ctx.fillStyle = "#C04A4A"; ctx.fillRect(sh[0] + 3, sh[1] - 5, 4, 6);
            });
        }
        /* cascalho/fuligem esparsos no piso */
        for (var ci = 0; ci < 12; ci++) {
          ctx.fillStyle = ci % 3 ? "rgba(10,8,8,0.4)"
            : (galA ? "rgba(164,190,150,0.5)" : "rgba(224,124,30,0.55)");
          ctx.fillRect(36 + hash(ci, 857) * 408, 226 + hash(ci, 863) * 82,
            7, 3);
        }
        battleHorizonFog(corA ? ["200,150,130", "230,150,110", "170,130,150",
            "210,100,100"][mm]
          : galA ? ["180,215,200", "230,190,140", "140,180,175",
            "200,110,110"][mm]
          : ["215,175,130", "240,170,110", "170,150,140",
            "210,105,95"][mm], 0.13);
        battleModeTint(); battleVignette();
        return;
      }
      if (biome === "minas") {
        ctx.fillStyle = "#241f24"; ctx.fillRect(0, 0, 480, 320);
        battleStoneWall("#322e32", "#282428", "#3B363B");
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
        battlePerspectiveFloor("#3a3438", "#2C272B", "#474046");
        ctx.fillStyle = "#61493A";
        for (var tx3 = 8; tx3 < 480; tx3 += 36) ctx.fillRect(tx3, 252, 8, 34);
        ctx.fillStyle = "#89818a"; ctx.fillRect(0, 256, 480, 3); ctx.fillRect(0, 280, 480, 3);
        ctx.fillStyle = "#d66d33";
        for (var ei2 = 0; ei2 < 12; ei2++) ctx.fillRect(20 + ei2 * 40, 226 + (ei2 % 3) * 6, 3, 2);
        battleDepth(biome);battleHorizonFog("190,130,90", 0.13);
        battleModeTint();battleVignette();
        return;
      }
      if (biome === "fortaleza" && typeof artMode !== "undefined" &&
          artMode === "pro") {
        /* Arena da Fortaleza B Pro (etapa 5): salao do dragao em
           basalto quente continuo (sem faixas nem grade de piso),
           portao em arco ao fundo com correntes, janelas estreitas
           com o ceu dos 4 horarios, estandartes inteiros dentro do
           quadro, braseiros de bacia com tripe (nunca cruz), piso
           suave com circulo bronze contido e fissura de brasa.
           Componentes do modelo preservados: estandartes, janelas,
           braseiros, pilares laterais, anel do piso. Baseline
           abaixo intacta. */
        var gm = battleMode();
        var gwall = ["#3E362F", "#45332C", "#2A2422", "#38262A"][gm];
        var gwall2 = ["#55483C", "#5C4438", "#3A322E", "#4C3438"][gm];
        var gsky = ["#7E9AA8", "#D98E56", "#1C2C44", "#7E2430"][gm];
        ctx.fillStyle = gwall; ctx.fillRect(0, 0, 480, 212);
        var ggrad = ctx.createLinearGradient(0, 0, 0, 212);
        ggrad.addColorStop(0, "rgba(8,5,4,0.52)");
        ggrad.addColorStop(0.5, "rgba(8,5,4,0.06)");
        ggrad.addColorStop(1, "rgba(8,5,4,0.34)");
        ctx.fillStyle = ggrad; ctx.fillRect(0, 0, 480, 212);
        for (var gi = 0; gi < 14; gi++) { /* manchas macro da pedra */
          ctx.fillStyle = gi % 2 ? "rgba(233,217,182,0.045)"
            : "rgba(0,0,0,0.11)";
          ctx.fillRect(hash(gi, 901) * 440, hash(gi, 907) * 180,
            34 + hash(gi, 911) * 56, 9 + hash(gi, 919) * 15);
        }
        /* janelas estreitas do modelo: ceu do horario, sem listra */
        [96, 358].forEach(function (wx) {
          ctx.fillStyle = "#1A1512"; ctx.fillRect(wx - 4, 30, 34, 82);
          ctx.beginPath(); ctx.ellipse(wx + 13, 30, 17, 18, 0, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = gsky; ctx.fillRect(wx, 34, 26, 74);
          ctx.beginPath(); ctx.ellipse(wx + 13, 34, 13, 14, 0, Math.PI, 0);
          ctx.fill();
          if (gm === 0) { ctx.fillStyle = "#FFF3C4";
            ctx.beginPath(); ctx.arc(wx + 13, 46, 8, 0, Math.PI * 2);
            ctx.fill(); }
          if (gm === 1) { ctx.fillStyle = "#F6B45C";
            ctx.beginPath(); ctx.arc(wx + 13, 96, 10, 0, Math.PI * 2);
            ctx.fill(); }
          if (gm >= 2) { ctx.fillStyle = gm === 3 ? "#E07B7B" : "#E9D9B6";
            ctx.beginPath(); ctx.arc(wx + 13, 48, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = gsky;
            ctx.beginPath(); ctx.arc(wx + 18, 44, 7, 0, Math.PI * 2);
            ctx.fill(); }
          ctx.fillStyle = "#1A1512"; ctx.fillRect(wx + 11, 22, 4, 86);
          ctx.fillStyle = gwall2; ctx.fillRect(wx - 8, 108, 42, 8);
          if (gm < 2) { /* feixe contido da janela, luz do horario */
            ctx.save(); ctx.globalAlpha = gm === 0 ? 0.07 : 0.11;
            ctx.fillStyle = gm === 0 ? "#FFF3C4" : "#FFB060";
            ctx.beginPath();
            ctx.moveTo(wx, 40); ctx.lineTo(wx + 26, 40);
            ctx.lineTo(wx + (wx < 240 ? 96 : -70), 212);
            ctx.lineTo(wx + (wx < 240 ? 30 : -136), 212);
            ctx.closePath(); ctx.fill(); ctx.restore();
          }
        });
        /* portao em arco ao fundo: breu, aro de basalto, filete
           bronze, correntes e brasa do fundo — o foco atras do boss */
        ctx.fillStyle = "#14100E";
        ctx.beginPath(); ctx.ellipse(240, 118, 92, 104, 0, Math.PI, 0);
        ctx.fill(); ctx.fillRect(148, 118, 184, 94);
        ctx.strokeStyle = gwall2; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.ellipse(240, 118, 92, 104, 0, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = "rgba(201,166,107,0.5)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(240, 118, 84, 96, 0, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = gm === 3 ? "#E05A4E" : "#C9A66B";
        ctx.fillRect(237, 8, 6, 10); /* losango do fecho */
        ctx.fillRect(234, 11, 12, 4);
        ctx.strokeStyle = "rgba(138,122,104,0.5)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(182, 52); ctx.lineTo(208, 88);
        ctx.moveTo(298, 52); ctx.lineTo(272, 88); ctx.stroke();
        ctx.fillStyle = "rgba(224,123,57,0.20)";
        ctx.beginPath(); ctx.ellipse(240, 204, 62, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        /* estandartes do modelo, inteiros no quadro: haste, pano
           vinho com dobra, emblema bronze, ponta em V */
        [52, 388].forEach(function (bx2) {
          ctx.fillStyle = "#38291A"; ctx.fillRect(bx2 - 4, 62, 36, 5);
          ctx.fillStyle = "#5E2A2E"; ctx.fillRect(bx2, 67, 28, 74);
          ctx.fillStyle = "#8D4145"; ctx.fillRect(bx2, 67, 28, 9);
          ctx.fillStyle = "#45202A"; ctx.fillRect(bx2 + 19, 76, 9, 65);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(bx2 + 11, 92, 6, 14);
          ctx.fillRect(bx2 + 7, 97, 14, 4);
          ctx.fillStyle = "#5E2A2E";
          ctx.beginPath(); ctx.moveTo(bx2, 141); ctx.lineTo(bx2 + 11, 141);
          ctx.lineTo(bx2 + 5, 154); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#45202A";
          ctx.beginPath(); ctx.moveTo(bx2 + 17, 141);
          ctx.lineTo(bx2 + 28, 141); ctx.lineTo(bx2 + 23, 154);
          ctx.closePath(); ctx.fill();
        });
        /* pilares laterais com capitel/base bronze, luz NW */
        [4, 440].forEach(function (cx3) {
          ctx.fillStyle = gwall2; ctx.fillRect(cx3, 36, 36, 176);
          ctx.fillStyle = "rgba(233,217,182,0.14)";
          ctx.fillRect(cx3 + 4, 36, 7, 176);
          ctx.fillStyle = "rgba(0,0,0,0.30)";
          ctx.fillRect(cx3 + 27, 36, 9, 176);
          ctx.fillStyle = "#8A5A1E"; ctx.fillRect(cx3 - 3, 28, 42, 8);
          ctx.fillRect(cx3 - 3, 204, 42, 8);
        });
        /* piso suave de basalto (sem grade em perspectiva) */
        battleSoftGround(["#4A423A", "#4E3A30", "#332C2A", "#3E2A2E"][gm],
          ["#332C28", "#382A24", "#241E1E", "#2C1E22"][gm],
          ["#5C5044", "#63483A", "#453A36", "#4E3638"][gm]);
        /* circulo bronze do modelo, contido + fissura de brasa */
        ctx.save(); ctx.globalAlpha = 0.42;
        ctx.strokeStyle = "#A8843F"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(240, 258, 132, 29, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
        ctx.strokeStyle = gm === 3 ? "rgba(224,90,78,0.55)"
          : "rgba(224,123,57,0.45)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(176, 290); ctx.lineTo(208, 281);
        ctx.moveTo(228, 285); ctx.lineTo(258, 289);
        ctx.moveTo(278, 283); ctx.lineTo(308, 276); ctx.stroke();
        /* braseiros de bacia com tripe, chama viva pelo horario */
        [108, 372].forEach(function (brx2) {
          ctx.fillStyle = "rgba(10,7,5,0.4)";
          ctx.beginPath(); ctx.ellipse(brx2, 214, 22, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#241E1A"; ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(brx2 - 4, 196); ctx.lineTo(brx2 - 12, 213);
          ctx.moveTo(brx2 + 4, 196); ctx.lineTo(brx2 + 12, 213);
          ctx.moveTo(brx2, 197); ctx.lineTo(brx2, 213); ctx.stroke();
          ctx.fillStyle = "#332C28";
          ctx.beginPath(); ctx.ellipse(brx2, 193, 23, 9, 0, 0, Math.PI);
          ctx.fill();
          ctx.fillStyle = "#5E4A30"; ctx.fillRect(brx2 - 23, 187, 46, 5);
          ctx.fillStyle = "#E07B39"; ctx.fillRect(brx2 - 14, 184, 28, 4);
          ctx.fillStyle = "#F2C063"; ctx.fillRect(brx2 - 7, 183, 14, 3);
          if (!staticOnly) {
            drawFlame(brx2, 186, true);
            ctx.save(); ctx.globalCompositeOperation = "lighter";
            drawGlow(brx2, 180, 68,
              gm === 3 ? "224,90,78" : "255,140,60",
              gm === 0 ? 0.15 : 0.23);
            ctx.restore();
          }
        });
        battleHorizonFog(["210,190,160", "255,170,110", "150,150,170",
          "200,100,100"][gm], 0.12);
        battleModeTint(); battleVignette();
        return;
      }
      if (biome === "fortaleza") {
        ctx.fillStyle = "#14161F"; ctx.fillRect(0, 0, 480, 320);
        ctx.fillStyle = "#2A1E24"; ctx.fillRect(0, 0, 480, 120);
        ctx.fillStyle = "#3A2326"; ctx.fillRect(0, 60, 480, 60);
        ctx.fillStyle = "#262A33"; ctx.fillRect(0, 96, 480, 114);
        ctx.fillStyle = "#1B1F27";
        for (var wy = 110; wy < 210; wy += 24) ctx.fillRect(0, wy, 480, 2);
        ctx.fillStyle = "#3E5468"; ctx.fillRect(0, 104, 480, 4);
        [70, 382].forEach(function (bxx) {
          ctx.fillStyle = "#5E2A2E"; ctx.fillRect(bxx, 108, 28, 62);
          ctx.fillStyle = "#8D4145"; ctx.fillRect(bxx, 108, 28, 8);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(bxx + 11, 128, 6, 12);
          ctx.fillStyle = "#38291A"; ctx.fillRect(bxx - 3, 104, 34, 4);
        });
        [128, 344].forEach(function (brx) {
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
        battlePerspectiveFloor("#22262F", "#191D25", "#2C323E");
        
        ctx.save(); ctx.globalAlpha = 0.30;
        ctx.strokeStyle = "#7A5C22"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(240, 262, 150, 33, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        battleDepth(biome);battleHorizonFog("190,120,90", 0.12);
        battleModeTint();battleVignette();
        return;
      }
      if (biome === "farol") {
        /* Arena propria do Interior do Farol Partido (etapa 2, pro):
           salao de pedra quente continuo (sem tijolo/listra), janelas
           estreitas com o ceu dos 4 horarios, lanterna bronze ao
           fundo com feixe contido, colunas, tapete do corredor. */
        var fm = battleMode();
        var fsky = ["#7EA4B4", "#F0B878", "#16263E", "#6B1E28"][fm];
        var fwall = ["#7E786C", "#6E5A4A", "#3E3A34", "#453038"][fm];
        var fwall2 = ["#7E786C", "#7A6A58", "#4A4640", "#553A40"][fm];
        ctx.fillStyle = fwall; ctx.fillRect(0, 0, 480, 212);
        var fgrad = ctx.createLinearGradient(0, 0, 0, 212);
        fgrad.addColorStop(0, "rgba(5,4,10,0.45)");
        fgrad.addColorStop(0.5, "rgba(5,4,10,0.05)");
        fgrad.addColorStop(1, "rgba(5,4,10,0.30)");
        ctx.fillStyle = fgrad; ctx.fillRect(0, 0, 480, 212);
        /* manchas macro da pedra, atravessando a parede */
        for (var fi3 = 0; fi3 < 14; fi3++) {
          ctx.fillStyle = fi3 % 2 ? "rgba(233,217,182,0.05)" : "rgba(0,0,0,0.10)";
          ctx.fillRect(hash(fi3, 151) * 440, hash(fi3, 157) * 180,
            30 + hash(fi3, 163) * 50, 8 + hash(fi3, 167) * 14);
        }
        /* janelas estreitas: ceu/mar do horario, sem listra */
        [92, 356].forEach(function (wx) {
          ctx.fillStyle = "#20242A"; ctx.fillRect(wx - 4, 26, 40, 118);
          ctx.fillStyle = fsky; ctx.fillRect(wx, 30, 32, 110);
          ctx.fillStyle = ["#42687E", "#8A4A3A", "#0C1626", "#2A0E16"][fm];
          ctx.fillRect(wx, 108, 32, 32); /* mar ao fundo */
          ctx.fillStyle = "rgba(240,248,240,0.5)";
          ctx.fillRect(wx + 4, 112, 12, 2); ctx.fillRect(wx + 16, 122, 10, 2);
          if (fm === 0) { ctx.fillStyle = "#FFF3C4";
            ctx.beginPath(); ctx.arc(wx + 16, 52, 9, 0, Math.PI * 2); ctx.fill(); }
          if (fm === 1) { ctx.fillStyle = "#F6B45C";
            ctx.beginPath(); ctx.arc(wx + 16, 96, 11, 0, Math.PI * 2); ctx.fill(); }
          if (fm >= 2) { ctx.fillStyle = fm === 3 ? "#E07B7B" : "#E9D9B6";
            ctx.beginPath(); ctx.arc(wx + 16, 52, 8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = fsky;
            ctx.beginPath(); ctx.arc(wx + 21, 48, 7, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = "#20242A"; ctx.fillRect(wx + 14, 30, 4, 110);
          ctx.fillStyle = fwall2; ctx.fillRect(wx - 8, 140, 48, 8);
        });
        /* colunas do salao com capitel bronze */
        [24, 416].forEach(function (cx) {
          ctx.fillStyle = fwall2; ctx.fillRect(cx, 44, 40, 168);
          ctx.fillStyle = "rgba(233,217,182,0.16)"; ctx.fillRect(cx + 4, 44, 8, 168);
          ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(cx + 30, 44, 10, 168);
          ctx.fillStyle = "#7A5C22"; ctx.fillRect(cx - 4, 36, 48, 8);
          ctx.fillRect(cx - 4, 200, 48, 8);
        });
        /* lanterna ao fundo, centro: o foco da arena */
        ctx.fillStyle = "#4A4640"; ctx.fillRect(222, 138, 36, 74);
        ctx.fillStyle = "#625E54"; ctx.fillRect(216, 130, 48, 10);
        ctx.fillStyle = "#7A5C22"; ctx.fillRect(216, 62, 48, 70);
        ctx.fillStyle = fm === 0 ? "#E0D4BC" : "#F6ECD6";
        ctx.fillRect(222, 68, 36, 58);
        ctx.fillStyle = fm === 0 ? "#D9B878" : "#E8C476";
        ctx.fillRect(229, 74, 22, 46);
        ctx.fillStyle = "#FFF3C4"; ctx.fillRect(236, 84, 8, 26);
        ctx.fillStyle = "#7A5C22"; ctx.fillRect(238, 68, 4, 58);
        ctx.fillRect(210, 54, 60, 8); ctx.fillRect(232, 44, 16, 10);
        if (fm >= 1) { /* feixe contido, nasce da lente */
          ctx.save(); ctx.globalAlpha = fm === 3 ? 0.06 : 0.08; /* etapa 7: feixe sem borda dura */
          ctx.fillStyle = fm === 3 ? "#E07B7B" : "#F2C063";
          ctx.beginPath(); ctx.moveTo(224, 108); ctx.lineTo(60, 168);
          ctx.lineTo(96, 204); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(256, 108); ctx.lineTo(420, 168);
          ctx.lineTo(384, 204); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        if (!staticOnly && typeof drawGlow === "function") {
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(240, 97, 90, fm === 3 ? "224,90,78" : "255,220,150",
            fm === 0 ? 0.14 : 0.26);
          ctx.restore();
        }
        var ffp = battleFloorPal(biome);
        battleSoftGround(ffp[0], ffp[1], ffp[2]);
        /* tapete do corredor em perspectiva ate a lanterna */
        ctx.fillStyle = ["#7A3B34", "#74382F", "#4A2A2E", "#55222A"][fm];
        ctx.beginPath();
        ctx.moveTo(240 - 30 * battlePerspF(210), 210);
        ctx.lineTo(240 + 30 * battlePerspF(210), 210);
        ctx.lineTo(240 + 60, 320); ctx.lineTo(240 - 60, 320); /* etapa 7: contido */
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#B08D57"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(240 - 30 * battlePerspF(210), 210); ctx.lineTo(180, 320);
        ctx.moveTo(240 + 30 * battlePerspF(210), 210); ctx.lineTo(300, 320);
        ctx.stroke();
        ctx.fillStyle = "#8D4145";
        [238, 268, 304].forEach(function (ry, ri) {
          var rw = 12 + ri * 9;
          ctx.beginPath();
          ctx.moveTo(240, ry - 6 - ri * 2); ctx.lineTo(240 + rw, ry);
          ctx.lineTo(240, ry + 6 + ri * 2); ctx.lineTo(240 - rw, ry);
          ctx.closePath(); ctx.fill();
        });
        /* etapa 7: velas em clusters junto as colunas, sem fileira */
        [[96, 246], [108, 258], [364, 248], [376, 260], [132, 282],
         [340, 284]].forEach(function (vc2, vi2) {
          ctx.fillStyle = "rgba(18,16,13,0.35)";
          ctx.fillRect(vc2[0] - 3, vc2[1] + 9 + (vi2 % 3) * 3, 10, 3);
          ctx.fillStyle = "#E4D6B2";
          ctx.fillRect(vc2[0], vc2[1], 3, 8 + (vi2 % 3) * 3);
          ctx.fillStyle = fm === 3 ? "#E07B7B" : "#E8B45A";
          ctx.fillRect(vc2[0], vc2[1] - 4, 3, 4);
        });
        battleHorizonFog(["220,200,160", "255,180,120", "140,150,180", "200,100,100"][fm], 0.13);
        battleModeTint(); battleVignette();
        return;
      }
      if ((biome === "vila" || biome === "floresta" || biome === "lago" ||
           biome === "costa") &&
          typeof artMode !== "undefined" && artMode === "pro") {
        /* Arenas externas B Pro (etapa 7): componentes do modelo nos
           mesmos lugares, ceu continuo, tres planos de valor,
           chao continuo e ambiente proprio por bioma/horario. */
        var pm = battleMode();
        var pfar = ["#5E7A5E", "#4E6B3E", "#1C3040", "#2E3A2A"][pm];
        var pmid = ["#3E5C3B", "#36522E", "#16263A", "#22301E"][pm];
        var pnear = ["#2A4429", "#1E3A22", "#0F1E16", "#14241A"][pm];
        var pluz = ["rgba(255,243,196,0.20)", "rgba(255,170,90,0.22)",
          "rgba(185,214,232,0.14)", "rgba(224,90,78,0.16)"][pm];
        battleProSky(pm);
        if (biome === "costa" || biome === "lago") {
          battleProTreeLine(pm, biome === "lago" ? 166 : 160, 17, pfar, 31);
          /* agua continua com reflexo do astro, sem faixa reta */
          var wg = ctx.createLinearGradient(0, 156, 0, 214);
          var wcols = biome === "lago"
            ? [["#3E6E7E", "#2A4E5E"], ["#7A5460", "#4E3A4A"],
               ["#14283E", "#0E1E30"], ["#4A1E2A", "#33141E"]][pm]
            : [["#35627A", "#24485E"], ["#8A5A52", "#5E403E"],
               ["#12263C", "#0C1A2C"], ["#521E2A", "#3A1420"]][pm];
          wg.addColorStop(0, wcols[0]); wg.addColorStop(1, wcols[1]);
          ctx.fillStyle = wg; ctx.fillRect(0, 156, 480, 58);
          ctx.fillStyle = ["rgba(255,243,196,.4)", "rgba(255,170,90,.55)",
            "rgba(233,217,182,.4)", "rgba(224,90,78,.5)"][pm];
          var reflX = pm === 1 ? 240 : 388;
          for (var rf = 0; rf < 7; rf++)
            ctx.fillRect(reflX - 12 - rf * 2 + (rf % 2) * 8, 164 + rf * 7,
              18 + rf * 4, 2);
          ctx.fillStyle = "rgba(240,248,248,0.20)";
          for (var wv = 0; wv < 12; wv++)
            ctx.fillRect(hash(wv, 101) * 450, 164 + hash(wv, 103) * 42,
              14 + hash(wv, 107) * 20, 1.6);
        } else {
          battleProTreeLine(pm, 190, 34, pfar, 37);
          battleProTreeLine(pm, 204, 24, pmid, 41);
        }
        if (biome !== "lago")
          battlePixelForest(pm, biome === "costa" ? 158 : 214);
        if (biome === "vila") {
          /* casas do modelo: parede marfim quente, vigas, telhado
             terracota com cumeeira e beiral, janela acesa a noite */
          [[58, 118], [306, 132]].forEach(function (hse, hi) {
            var hx = hse[0], hw = hse[1], wallY = 210 - hw * 0.52;
            ctx.fillStyle = "rgba(10,8,6,0.28)";
            ctx.beginPath(); ctx.ellipse(hx + hw / 2, 212, hw * 0.56, 6,
              0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = ["#CBB98A", "#C2A078", "#6E6258", "#54363E"][pm];
            ctx.fillRect(hx, wallY, hw, 210 - wallY);
            ctx.fillStyle = "rgba(255,240,210,0.14)";
            ctx.fillRect(hx, wallY, hw * 0.3, 210 - wallY);
            ctx.fillStyle = "rgba(0,0,0,0.20)";
            ctx.fillRect(hx + hw * 0.78, wallY, hw * 0.22, 210 - wallY);
            ctx.fillStyle = "#5E4632"; /* vigas de madeira */
            ctx.fillRect(hx, wallY, hw, 4); ctx.fillRect(hx, 204, hw, 5);
            ctx.fillRect(hx + 3, wallY, 4, 210 - wallY);
            ctx.fillRect(hx + hw - 7, wallY, 4, 210 - wallY);
            ctx.fillRect(hx + hw / 2 - 2, wallY, 4, 210 - wallY);
            ctx.fillStyle = ["#A85B3F", "#9A4E38", "#4E3438", "#45222A"][pm];
            ctx.beginPath();
            ctx.moveTo(hx - 10, wallY + 2); ctx.lineTo(hx + hw / 2, wallY - hw * 0.46);
            ctx.lineTo(hx + hw + 10, wallY + 2);
            ctx.lineTo(hx + hw + 4, wallY + 9); ctx.lineTo(hx - 4, wallY + 9);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = "rgba(255,220,180,0.20)"; /* luz NW do telhado */
            ctx.beginPath();
            ctx.moveTo(hx - 10, wallY + 2); ctx.lineTo(hx + hw / 2, wallY - hw * 0.46);
            ctx.lineTo(hx + hw / 2, wallY + 2); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#38291A";
            ctx.fillRect(hx + hw / 2 - 3, wallY - hw * 0.46 - 3, 6, 5);
            if (hi === 0) { ctx.fillStyle = "#6E6258"; /* chamine */
              ctx.fillRect(hx + hw * 0.72, wallY - hw * 0.42, 12, 26);
              ctx.fillStyle = "#4A423A";
              ctx.fillRect(hx + hw * 0.72 - 2, wallY - hw * 0.42 - 4, 16, 5); }
            ctx.fillStyle = pm === 0 ? "#4A3A2A" : "#F2C063";
            ctx.fillRect(hx + 14, wallY + 22, 13, 16);
            ctx.fillRect(hx + hw - 27, wallY + 22, 13, 16);
            ctx.fillStyle = "#38291A";
            ctx.fillRect(hx + 19, wallY + 22, 3, 16);
            ctx.fillRect(hx + hw - 22, wallY + 22, 3, 16);
            ctx.fillStyle = "#4A3423"; /* porta em arco */
            ctx.beginPath(); ctx.ellipse(hx + hw / 2, wallY + 30, 10, 12,
              0, Math.PI, 0); ctx.fill();
            ctx.fillRect(hx + hw / 2 - 10, wallY + 30, 20, 210 - wallY - 30);
            ctx.fillStyle = "#C9A66B";
            ctx.fillRect(hx + hw / 2 + 5, wallY + 44, 3, 3);
          });
          battleProPine(240, 96, 212, pmid, pluz, 7);
          /* cerca do modelo com postes e travessas, sombra no chao */
          ctx.fillStyle = "rgba(10,8,6,0.22)"; ctx.fillRect(40, 210, 400, 4);
          ctx.fillStyle = "#6E5439"; ctx.fillRect(40, 196, 400, 4);
          ctx.fillRect(40, 205, 400, 3);
          ctx.fillStyle = "#5E4632";
          for (var fp2 = 0; fp2 < 13; fp2++)
            ctx.fillRect(46 + fp2 * 32, 190, 5, 22);
          battleProGround(biome, pm, 210, 320);
          /* caminho de terra contido, bordas irregulares e pedras */
          ctx.fillStyle = ["#9A7E58", "#96785A", "#5E5244", "#54363C"][pm];
          ctx.beginPath();
          ctx.moveTo(206, 210); ctx.lineTo(274, 210);
          ctx.lineTo(292, 268); ctx.lineTo(284, 320); ctx.lineTo(196, 320);
          ctx.lineTo(190, 262); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(255,240,210,0.10)";
          ctx.beginPath(); ctx.moveTo(206, 210); ctx.lineTo(240, 210);
          ctx.lineTo(238, 320); ctx.lineTo(196, 320); ctx.lineTo(190, 262);
          ctx.closePath(); ctx.fill();
          for (var st = 0; st < 16; st++) {
            var sty = 218 + hash(st, 109) * 96, stsc = 0.5 + (sty - 210) / 110;
            ctx.fillStyle = st % 3 ? "rgba(60,44,30,0.35)"
              : "rgba(233,217,182,0.4)";
            ctx.beginPath();
            ctx.ellipse(240 + (hash(st, 113) - 0.5) * 64 * stsc, sty,
              5 * stsc + 2, 2.4 * stsc + 1, 0, 0, Math.PI * 2); ctx.fill();
          }
          /* lamparinas do modelo, acesas do entardecer a Lua */
          [152, 328].forEach(function (lx) {
            ctx.fillStyle = "#38291A"; ctx.fillRect(lx, 164, 4, 48);
            ctx.fillRect(lx - 6, 158, 16, 4);
            ctx.fillStyle = pm === 0 ? "#B9D6E8" : "#F2C063";
            ctx.fillRect(lx - 3, 162, 10, 13);
            ctx.strokeStyle = "#38291A"; ctx.lineWidth = 2;
            ctx.strokeRect(lx - 3, 162, 10, 13);
          });
          for (var gt = 0; gt < 14; gt++) {
            var gy2 = 226 + hash(gt, 127) * 84;
            battleProTuft(52 + hash(gt, 131) * 376, gy2,
              0.7 + (gy2 - 210) / 90, pnear);
          }
        } else if (biome === "floresta") {
          [96, 150, 330, 388].forEach(function (x, i) {
            battleProPine(x, 104 + (i % 2) * 26, 212, pmid, pluz, i + 3);
          });
          battleProGround(biome, pm, 210, 320);
          /* clareira: luz filtrada em manchas, nunca faixa */
          ctx.fillStyle = ["rgba(255,243,196,0.13)", "rgba(255,170,90,0.14)",
            "rgba(185,214,232,0.07)", "rgba(224,90,78,0.09)"][pm];
          [[240, 252, 120, 26], [180, 292, 90, 20], [316, 300, 80, 18]]
            .forEach(function (lp) {
              ctx.beginPath(); ctx.ellipse(lp[0], lp[1], lp[2], lp[3],
                0, 0, Math.PI * 2); ctx.fill();
            });
          [66, 414].forEach(function (x, i) { /* pinheiros proximos */
            battleProPine(x, 168, 244, pnear, pluz, i + 11);
          });
          for (var bu = 0; bu < 12; bu++) { /* arbustos e samambaias */
            var bx3 = 60 + hash(bu, 137) * 360, by3 = 232 + hash(bu, 139) * 76;
            var bsc = 0.6 + (by3 - 210) / 100;
            ctx.fillStyle = pnear; ctx.beginPath();
            ctx.ellipse(bx3, by3, 13 * bsc, 7 * bsc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = pmid; ctx.beginPath();
            ctx.ellipse(bx3 - 4 * bsc, by3 - 3 * bsc, 8 * bsc, 5 * bsc,
              0, 0, Math.PI * 2); ctx.fill();
            if (bu % 4 === 0) battleProTuft(bx3 + 16 * bsc, by3 + 4, bsc, pnear);
          }
          for (var mu = 0; mu < 8; mu++) { /* cogumelos do modelo */
            var mx2 = 84 + hash(mu, 149) * 312, my2 = 238 + hash(mu, 151) * 68;
            var msc = 0.7 + (my2 - 210) / 110;
            ctx.fillStyle = "#E9D9B6"; ctx.fillRect(mx2 - 1.5 * msc, my2, 3 * msc, 6 * msc);
            ctx.fillStyle = pm === 3 ? "#8D2A36" : pm === 2 ? "#5E8A7E" : "#A85B3F";
            ctx.beginPath(); ctx.ellipse(mx2, my2, 7 * msc, 4 * msc, 0,
              Math.PI, 0); ctx.fill();
            ctx.fillStyle = "rgba(233,217,182,0.8)";
            ctx.fillRect(mx2 - 3 * msc, my2 - 3 * msc, 2.4 * msc, 1.8 * msc);
          }
          /* tronco caido a direita, topo cortado e musgo */
          ctx.fillStyle = "rgba(10,8,6,0.3)";
          ctx.beginPath(); ctx.ellipse(340, 306, 52, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.save(); ctx.translate(340, 298); ctx.rotate(-0.05);
          ctx.fillStyle = "#4A3423"; ctx.fillRect(-46, -8, 92, 15);
          ctx.fillStyle = "#66482C"; ctx.fillRect(-46, -8, 92, 5);
          ctx.fillStyle = "#C9A66B";
          ctx.beginPath(); ctx.ellipse(-46, 0, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#8A6A2E";
          ctx.beginPath(); ctx.ellipse(-46, 0, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = pmid; ctx.fillRect(-30, -11, 34, 5);
          ctx.restore();
        } else if (biome === "lago") {
          battleProPine(104, 128, 196, pmid, pluz, 5);
          battleProPine(384, 108, 196, pmid, pluz, 9);
          /* nenuFares e junco do modelo, colados na margem */
          for (var li = 0; li < 9; li++) {
            var lx2 = 56 + hash(li, 157) * 368, ly2 = 176 + hash(li, 163) * 30;
            ctx.fillStyle = ["#3E7A5A", "#4E6B3E", "#24403A", "#4A2A34"][pm];
            ctx.beginPath(); ctx.ellipse(lx2, ly2, 13, 4.4, 0, 0,
              Math.PI * 2); ctx.fill();
            if (li % 3 === 0) { ctx.fillStyle = pm === 3 ? "#C98A9A" : "#E8A8C8";
              ctx.beginPath(); ctx.arc(lx2, ly2 - 4, 3.4, 0, Math.PI * 2);
              ctx.fill(); }
          }
          battleProGround(biome, pm, 210, 320);
          ctx.fillStyle = "rgba(233,240,240,0.35)"; /* espuma da margem */
          for (var fm2 = 0; fm2 < 10; fm2++)
            ctx.fillRect(30 + fm2 * 46 + hash(fm2, 167) * 16, 210,
              18 + hash(fm2, 173) * 16, 2.4);
          [128, 352].forEach(function (rx) { /* junco com taboa */
            for (var rd = 0; rd < 6; rd++) {
              var rdx = rx + (hash(rd, rx) - 0.5) * 30;
              ctx.strokeStyle = ["#4E8577", "#5E7A4A", "#2E4A44", "#54303A"][pm];
              ctx.lineWidth = 2.4; ctx.beginPath();
              ctx.moveTo(rdx, 222); ctx.quadraticCurveTo(rdx + 2, 198,
                rdx + (hash(rd, 179) - 0.5) * 12, 182); ctx.stroke();
              if (rd % 2 === 0) { ctx.fillStyle = "#6E4A2A";
                ctx.fillRect(rdx - 2, 186, 4.4, 13); }
            }
          });
          for (var gt2 = 0; gt2 < 12; gt2++) {
            var gy3 = 234 + hash(gt2, 181) * 76;
            battleProTuft(56 + hash(gt2, 191) * 368, gy3,
              0.7 + (gy3 - 210) / 90, pnear);
          }
          /* poco espelhado no primeiro plano, reflexo do ceu */
          ctx.fillStyle = ["rgba(90,140,150,0.5)", "rgba(160,110,90,0.45)",
            "rgba(40,70,100,0.5)", "rgba(120,50,60,0.45)"][pm];
          ctx.beginPath(); ctx.ellipse(322, 292, 62, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(240,248,248,0.4)";
          ctx.fillRect(292, 288, 34, 2); ctx.fillRect(318, 296, 24, 2);
        } else { /* costa */
          /* farol partido do modelo, inteiro no quadro, sem listras */
          ctx.fillStyle = "rgba(10,8,6,0.3)";
          ctx.beginPath(); ctx.ellipse(352, 214, 34, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ["#C6BAA2", "#BFA888", "#6E6258", "#6E4A4E"][pm];
          ctx.beginPath();
          ctx.moveTo(336, 212); ctx.lineTo(342, 66); ctx.lineTo(362, 66);
          ctx.lineTo(368, 212); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(255,240,210,0.22)";
          ctx.beginPath(); ctx.moveTo(336, 212); ctx.lineTo(342, 66);
          ctx.lineTo(350, 66); ctx.lineTo(348, 212); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.22)";
          ctx.beginPath(); ctx.moveTo(360, 66); ctx.lineTo(362, 66);
          ctx.lineTo(368, 212); ctx.lineTo(358, 212); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(90,78,64,0.75)"; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(352, 92); ctx.lineTo(348, 122);
          ctx.lineTo(354, 146); ctx.stroke(); /* rachadura */
          ctx.fillStyle = "#625E54"; ctx.fillRect(332, 204, 40, 9);
          ctx.fillStyle = "#3E4A52"; ctx.fillRect(334, 52, 36, 7);
          ctx.fillRect(338, 30, 28, 24);
          ctx.fillStyle = pm === 0 ? "#B9D6E8" : "#F2C063";
          ctx.fillRect(345, 35, 14, 14);
          ctx.fillStyle = "#2E3A42";
          ctx.beginPath(); ctx.moveTo(334, 30); ctx.lineTo(352, 16);
          ctx.lineTo(370, 30); ctx.closePath(); ctx.fill();
          if (pm >= 2) { /* feixe contido do farol */
            ctx.save(); ctx.globalAlpha = pm === 3 ? 0.06 : 0.08;
            ctx.fillStyle = "#F2C063"; ctx.beginPath();
            ctx.moveTo(345, 42); ctx.lineTo(150, 104); ctx.lineTo(176, 146);
            ctx.closePath(); ctx.fill(); ctx.restore();
          }
          /* mastro do naufragio com vela rasgada, a esquerda */
          ctx.strokeStyle = "#4A3423"; ctx.lineWidth = 5; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(116, 214); ctx.lineTo(132, 124); ctx.stroke();
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(106, 148); ctx.lineTo(152, 138); ctx.stroke();
          ctx.fillStyle = ["rgba(233,217,182,0.88)", "rgba(226,196,160,0.88)",
            "rgba(160,150,140,0.85)", "rgba(180,140,140,0.85)"][pm];
          ctx.beginPath(); ctx.moveTo(132, 128); ctx.lineTo(154, 140);
          ctx.lineTo(138, 150); ctx.lineTo(146, 168); ctx.lineTo(126, 172);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#3E3026"; /* casco partido na margem */
          ctx.beginPath(); ctx.moveTo(72, 214); ctx.lineTo(168, 214);
          ctx.lineTo(150, 200); ctx.lineTo(92, 202); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ["#3E4A52", "#4A3A3A", "#9FB4C7", "#C98A8A"][pm];
          ctx.lineWidth = 2; /* gaivotas do modelo */
          [170, 232, 300].forEach(function (gx3, gi3) {
            var gy4 = 52 + gi3 * 16;
            ctx.beginPath();
            ctx.moveTo(gx3 - 8, gy4); ctx.quadraticCurveTo(gx3 - 2, gy4 - 6, gx3, gy4);
            ctx.quadraticCurveTo(gx3 + 3, gy4 - 6, gx3 + 10, gy4);
            ctx.stroke();
          });
          battleProGround(biome, pm, 210, 320);
          ctx.fillStyle = "rgba(70,90,100,0.35)"; /* areia molhada */
          ctx.fillRect(0, 210, 480, 16);
          ctx.fillStyle = "rgba(240,248,248,0.5)"; /* espuma quebrada */
          for (var fm3 = 0; fm3 < 10; fm3++)
            ctx.fillRect(24 + fm3 * 47 + hash(fm3, 193) * 14, 211,
              20 + hash(fm3, 197) * 18, 2.6);
          for (var sh = 0; sh < 14; sh++) { /* conchas e estrela */
            var shx = 56 + hash(sh, 199) * 368, shy = 236 + hash(sh, 211) * 74;
            var shs = 0.6 + (shy - 210) / 100;
            ctx.fillStyle = sh % 3 ? "rgba(233,217,182,0.75)" : "rgba(201,138,122,0.8)";
            ctx.beginPath(); ctx.ellipse(shx, shy, 3.6 * shs, 2.4 * shs, 0,
              0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "rgba(185,110,70,0.85)";
          ctx.save(); ctx.translate(330, 292); ctx.rotate(0.4); ctx.scale(0.72, 0.72);
          for (var arm = 0; arm < 5; arm++) {
            ctx.rotate(Math.PI * 2 / 5);
            ctx.beginPath(); ctx.ellipse(0, -9, 3.4, 9, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          [64, 424].forEach(function (rx2) { /* pedras da margem */
            ctx.fillStyle = ["#5E6A72", "#6E5A52", "#3E4A52", "#4A343A"][pm];
            ctx.beginPath(); ctx.ellipse(rx2, 214, 26, 11, 0, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = "rgba(255,240,210,0.18)";
            ctx.beginPath(); ctx.ellipse(rx2 - 7, 208, 12, 5, 0, Math.PI, 0);
            ctx.fill();
          });
        }
        battleHorizonFog(["220,225,205", "255,180,120", "140,170,210",
          "200,100,100"][pm], 0.15);
        battleModeTint(); battleVignette();
        return;
      }
      var m = battleMode(), luaArena = m === 3;
      var sky = [["#7FA8B8","#A8C8CE","#CFE3D8"],["#6B4258","#C97E4A","#F0B878"],
        ["#0C1626","#16263E","#243A57"],["#2A0E16","#4A1420","#6B1E28"]][m];
      ctx.fillStyle = sky[0]; ctx.fillRect(0, 0, 480, 80);
      ctx.fillStyle = sky[1]; ctx.fillRect(0, 80, 480, 60);
      ctx.fillStyle = sky[2]; ctx.fillRect(0, 140, 480, 50);
      if (m >= 2) {
        if (luaArena) drawLuaEclipse(340, 52, 21, 1, 1);
        else { ctx.fillStyle = "#E9D9B6";
          ctx.beginPath(); ctx.arc(340, 52, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = sky[0]; ctx.beginPath(); ctx.arc(348, 46, 13, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = luaArena ? "rgba(233,217,182,.5)" : "#E9D9B6";
        for (var si = 0; si < 26; si++) ctx.fillRect(Math.floor(hash(si, 7) * 470), Math.floor(hash(si, 13) * 90), 2, 2);
      } else if (m === 1) {
        ctx.fillStyle = "rgba(255,170,90,.35)"; ctx.beginPath(); ctx.arc(240, 168, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F6B45C"; ctx.beginPath(); ctx.arc(240, 168, 27, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(107,66,88,.8)"; ctx.fillRect(60, 52, 90, 8); ctx.fillRect(320, 74, 110, 8); ctx.fillRect(150, 96, 70, 6);
      } else {
        ctx.fillStyle = "#FFF3C4"; ctx.beginPath(); ctx.arc(70, 44, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fillRect(300, 36, 64, 10); ctx.fillRect(322, 28, 36, 10); ctx.fillRect(120, 66, 48, 8);
      }
      if (biome === "costa" || biome === "vila" || biome === "floresta")
        battlePixelForest(m, biome === "costa" ? 164 : 214);
/*341 palco por bioma (x80-400)*/
      var far = ["#4A6B4A","#42603A","#16263A","#2E3A2A"][m];
      var near = ["#2E4429","#1E3A22","#101E14","#14241A"][m];
      var pine = function (x, h, c, base) { base = base || 210; ctx.fillStyle = c;
        var q = function (v) { return Math.round(v / 8) * 8; };
        ctx.fillRect(q(x) - 4, q(base - h * .28), 8, q(h * .28));
        for (var t = 0; t < 3; t++) { var w = q(h * (.62 - t * .16)),
          y = q(base - h * (.24 + t * .24));
          ctx.fillRect(q(x - w / 2), y - 8, w, 8);
          ctx.fillRect(q(x - w * .34), y - 24, q(w * .68), 16);
          ctx.fillRect(q(x) - 8, y - q(h * .34), 16, q(h * .34) - 24); } };
      if (biome === "costa" || biome === "lago") {
        ctx.fillStyle = ["#294C60","#5E4A52","#122236","#3A1622"][m];
        ctx.fillRect(0, 164, 480, 46);
        ctx.fillStyle = ["rgba(255,243,196,.25)","rgba(255,170,90,.5)","rgba(233,217,182,.35)","rgba(224,90,78,.45)"][m];
        for (var rfi = 0; rfi < 7; rfi++) ctx.fillRect(228 - rfi * 3 + (rfi % 2) * 8, 168 + rfi * 6, 24 + rfi * 6, 2);
        if (!staticOnly) { ctx.fillStyle = "#7FA3B8";
          var frc = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
          for (var wic = 0; wic < 9; wic++)
            ctx.fillRect(((wic * 57 + frc * 6) % 470), 174 + (wic % 3) * 9, 22, 2); }
if (biome === "costa") {
          /* farol de pedra marfim rachada, sem listras: luz NW,
             sombra SE, rachadura e sal — nunca faixas */
          ctx.fillStyle = "#C6BAA2"; ctx.fillRect(330, 44, 26, 130);
          ctx.fillStyle = "#E0D4BC"; ctx.fillRect(330, 44, 8, 130);
          ctx.fillStyle = "#A89A86"; ctx.fillRect(348, 44, 8, 130);
          ctx.fillStyle = "rgba(138,126,110,.8)";
          ctx.fillRect(340, 70, 2, 26); ctx.fillRect(342, 94, 5, 2);
          ctx.fillRect(336, 132, 2, 18);
          ctx.fillStyle = "rgba(224,212,188,.5)"; ctx.fillRect(333, 108, 7, 5);
          ctx.fillStyle = "#625E54"; ctx.fillRect(326, 166, 34, 8);
          ctx.fillStyle = "#3E4A52"; ctx.fillRect(326, 30, 34, 15);
          ctx.fillStyle = m === 0 ? "#B9D6E8" : "#F2C063"; ctx.fillRect(337, 34, 12, 8);
          if (m >= 2) { ctx.save(); ctx.globalAlpha = .13; ctx.fillStyle = "#F2C063";
            ctx.beginPath(); ctx.moveTo(337, 38); ctx.lineTo(110, 120); ctx.lineTo(140, 168); ctx.closePath(); ctx.fill(); ctx.restore(); }
          ctx.strokeStyle = "#4A3423"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(112, 210); ctx.lineTo(128, 128); ctx.stroke();
          ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(104, 150); ctx.lineTo(146, 142); ctx.stroke();
          ctx.fillStyle = "rgba(233,217,182,.8)";
          ctx.beginPath(); ctx.moveTo(128, 130); ctx.lineTo(146, 144); ctx.lineTo(124, 168); ctx.closePath(); ctx.fill();
        } else { pine(108, 138, far); pine(372, 118, far);
          ctx.fillStyle = "#4E8577";
          [150, 318].forEach(function (rx) {
            for (var ri = 0; ri < 5; ri++) ctx.fillRect(rx + ri * 5, 192 - (ri % 2) * 9, 2, 24); }); }
        var fp=battleFloorPal(biome);battleSoftGround(fp[0],fp[1],fp[2]);
        ctx.fillStyle = "rgba(233,240,240,.75)"; ctx.fillRect(0, 210, 480, 3);
        battleDepth(biome);battleHorizonFog(["200,225,225","255,180,120","140,170,210","200,100,100"][m],.17);battleVignette();return;
      }
      if (biome === "vila") {
        [[64, 122], [282, 142]].forEach(function (hse) {
          ctx.fillStyle = ["#CBB98A","#C2A078","#6E6258","#4A3038"][m]; ctx.fillRect(hse[0], 210 - hse[1] * .55, hse[1], hse[1] * .55);
          ctx.fillStyle = ["#A85B3F","#9A4E38","#4E3438","#3A1E26"][m];
          ctx.beginPath(); ctx.moveTo(hse[0] - 8, 212 - hse[1] * .55);
          ctx.lineTo(hse[0] + hse[1] / 2, 210 - hse[1]);
          ctx.lineTo(hse[0] + hse[1] + 8, 212 - hse[1] * .55); ctx.closePath(); ctx.fill();
          ctx.fillStyle = m === 0 ? "#5E4632" : "#F2C063";
          ctx.fillRect(hse[0] + 12, 186, 10, 12); ctx.fillRect(hse[0] + hse[1] - 22, 186, 10, 12); });
        pine(238, 104, near);
        var fp=battleFloorPal(biome);battleSoftGround(fp[0],fp[1],fp[2]);
        ctx.fillStyle = ["#8A7350","#96785A","#5E5244","#4A3038"][m];
        ctx.beginPath(); ctx.moveTo(240-52*battlePerspF(210), 210); ctx.lineTo(240+52*battlePerspF(210), 210);
        ctx.lineTo(292, 320); ctx.lineTo(188, 320); ctx.closePath(); ctx.fill();
} else {
        [92, 150, 330, 388].forEach(function (x, i) { pine(x, 96 + (i % 2) * 24, far); });
        var fp=battleFloorPal(biome);battleSoftGround(fp[0],fp[1],fp[2]);
        [104, 376].forEach(function (x) { pine(x, 176, near, 238); });
        ctx.fillStyle = ["#557653","#5E6B3E","#2E4634","#5E2A32"][m];
        for (var gi = 0; gi < 22; gi++) {
          var gx = 84 + Math.floor(hash(gi, 41) * 312), gy = 224 + Math.floor(hash(gi, 43) * 86);
          var gs = .5 + (gy - 210) / 110; ctx.fillRect(gx, gy, 2, 6 * gs); ctx.fillRect(gx + 4, gy + 2, 2, 4 * gs); }
        if (luaArena) { ctx.strokeStyle = "#7E1B2A"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(150, 306); ctx.lineTo(210, 282); ctx.lineTo(258, 296);
          ctx.lineTo(330, 272); ctx.stroke(); }
      }
      battleDepth(biome);battleHorizonFog(["255,230,190","255,170,100","140,160,200","190,80,80"][m], 0.17);
      battleVignette();
    }
    var BACKDROP_CACHE = {};
    function battleBackdropCanvas(biome) {
      var key = biome + ":" + battleMode();
      key += ":" + (typeof artMode !== "undefined" ? artMode : "baseline");
      var cv = BACKDROP_CACHE[key];
      if (!cv) {
        cv = document.createElement("canvas"); cv.width = 480; cv.height = 320;
        var main = ctx; ctx = cv.getContext("2d");
        try { drawBattleBackdrop(biome, true); } finally { ctx = main; }
        BACKDROP_CACHE[key] = cv;
      }
      return cv;
    }
    function drawBattlePortraitFill(biome, x, w, sceneY, sceneH, regionBottom) {
      if (sceneY > 0) {
        var m = battleMode(), gt = ctx.createLinearGradient(0, 0, 0, sceneY);
        var proTop = typeof artMode !== "undefined" && artMode === "pro";
        var interiorTop = ["cripta", "minas", "coracao", "galeria",
          "fortaleza", "farol"].indexOf(biome) >= 0;
        if (proTop && interiorTop) { /* etapa 7: topo e parede, nao ceu */
          gt.addColorStop(0, ["#242128", "#2A2220", "#16141A", "#24181E"][m]);
          gt.addColorStop(1, ["#2C2830", "#2E2624", "#1E1C22", "#281C22"][m]);
        } else if (proTop) { /* termina na cor do topo da cena */
          gt.addColorStop(0, ["#5E8296", "#51384E", "#0A1220", "#1E0810"][m]);
          gt.addColorStop(1, ["#6E93A6", "#5E4258", "#0C1626", "#240A12"][m]);
        } else {
          gt.addColorStop(0, ["#7FA8B8","#6B4258","#0C1626","#2A0E16"][m]);
          gt.addColorStop(1, ["#A8C8CE","#C97E4A","#16263E","#4A1420"][m]);
        }
        ctx.fillStyle = gt; ctx.fillRect(0, 0, canvas.width, sceneY);
        if (m >= 2) { ctx.fillStyle = "rgba(233,217,182,.8)";
          for (var ti = 0; ti < 30; ti++) ctx.fillRect(hash(ti,31)*canvas.width, hash(ti,37)*sceneY, 2, 2); }
      }
      var belowY = sceneY + sceneH;
      if (regionBottom > belowY) {
        var bkF = w / 480, gapL = (regionBottom - belowY) / bkF;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, belowY, canvas.width, regionBottom - belowY); ctx.clip();
        var proFill = typeof artMode !== "undefined" && artMode === "pro";
        /* etapa 7: no pro o piso continua exato na borda da cena */
        ctx.setTransform(bkF, 0, 0, bkF, x,
          sceneY - (proFill ? 6 : 24) * bkF);
        var pal = battleFloorPal(biome);
        var criptaPro = biome === "cripta" &&
          typeof artMode !== "undefined" && artMode === "pro";
        if (criptaPro) battleSoftGround(
          ["#453F4D", "#4A3E42", "#322E38", "#3E2A34"][battleMode()],
          "#232028", "#5B5468", 320, 320 + gapL);
        else if (proFill && ["vila", "floresta", "lago", "costa", "farol"]
            .indexOf(biome) >= 0)
          battleProGround(biome, battleMode(), 320, 320 + gapL, true);
        else (pal[3] ? battleSoftGround : battlePerspectiveFloor)(pal[0], pal[1], pal[2], 320, 320 + gapL);
        if (biome === "cripta" && !criptaPro) battleCarpet(320, 320 + gapL);
        if (criptaPro) { ctx.fillStyle =
            ["#5E2A3E", "#5C2A36", "#45222E", "#55222A"][battleMode()];
          ctx.beginPath(); ctx.moveTo(178, 320); ctx.lineTo(302, 320);
          ctx.lineTo(302 + 26 * gapL / 110, 320 + gapL);
          ctx.lineTo(178 - 26 * gapL / 110, 320 + gapL);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(201,166,107,.7)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(178, 320);
          ctx.lineTo(178 - 26 * gapL / 110, 320 + gapL);
          ctx.moveTo(302, 320);
          ctx.lineTo(302 + 26 * gapL / 110, 320 + gapL); ctx.stroke();
          ctx.fillStyle = "rgba(201,166,107,.4)";
          [352, 398, 452].forEach(function (dy3, di3) {
            if (dy3 > 320 + gapL) return;
            var dw3 = 17 + di3 * 9;
            ctx.beginPath();
            ctx.moveTo(240, dy3 - 7 - di3 * 3); ctx.lineTo(240 + dw3, dy3);
            ctx.lineTo(240, dy3 + 7 + di3 * 3); ctx.lineTo(240 - dw3, dy3);
            ctx.closePath(); ctx.fill(); }); }
        if ((biome === "minas" || biome === "coracao" || biome === "galeria") &&
            typeof artMode !== "undefined" && artMode === "pro") {
          /* etapa 4: piso continua abaixo da cena (trilho/fissura/agua) */
          ctx.fillStyle = biome === "coracao" ? "#2E2830"
            : biome === "galeria" ? "#1E4A52" : "#3E3026";
          ctx.fillRect(0, 320, 480, gapL);
          if (biome === "coracao") {
            ctx.strokeStyle = battleMode() === 3
              ? "rgba(224,90,78,0.65)" : "rgba(192,74,74,0.6)";
            ctx.lineWidth = 2; ctx.beginPath();
            ctx.moveTo(232, 320); ctx.lineTo(246, 320 + gapL * 0.5);
            ctx.lineTo(234, 320 + gapL); ctx.stroke();
          } else {
            ctx.strokeStyle = biome === "galeria"
              ? "rgba(100,164,150,0.85)" : "#8A767C";
            ctx.lineWidth = 4;
            [-122, 122].forEach(function (off2) {
              ctx.beginPath(); ctx.moveTo(240 + off2, 320);
              ctx.lineTo(240 + off2 * (1 + gapL / 220), 320 + gapL);
              ctx.stroke();
            });
            ctx.fillStyle = biome === "galeria" ? "rgba(46,38,32,0.8)" : "rgba(36,26,18,0.85)";
            [352, 398, 452].forEach(function (dy4, di4) {
              if (dy4 > 320 + gapL) return;
              var dw4 = 116 + di4 * 20;
              ctx.fillRect(240 - dw4, dy4, dw4 * 2, 5 + di4 * 2);
            });
            if (biome === "galeria") {
              ctx.fillStyle = "rgba(100,164,150,0.4)";
              [340, 380, 428].forEach(function (wy2, wi2) {
                if (wy2 > 320 + gapL) return;
                ctx.fillRect(90 + wi2 * 90, wy2, 44, 2);
                ctx.fillRect(300 - wi2 * 40, wy2 + 16, 36, 2);
              });
            }
          }
        }
        if (biome === "fortaleza" &&
            typeof artMode !== "undefined" && artMode === "pro") {
          /* etapa 5: piso continua abaixo da cena, sem grade */
          ctx.fillStyle = ["#3E362F", "#42322A", "#2A2422", "#33242A"][battleMode()];
          ctx.fillRect(0, 320, 480, gapL);
          ctx.save(); ctx.globalAlpha = 0.35;
          ctx.strokeStyle = "#A8843F"; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(240, 258, 132 + gapL * 0.5, 29 + gapL * 0.42,
            0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          ctx.strokeStyle = battleMode() === 3
            ? "rgba(224,90,78,0.35)" : "rgba(224,123,57,0.30)";
          ctx.lineWidth = 2; ctx.beginPath();
          ctx.moveTo(206, 336); ctx.lineTo(238, 348);
          ctx.moveTo(262, 372); ctx.lineTo(296, 362);
          if (gapL > 90) { ctx.moveTo(196, 412); ctx.lineTo(232, 424); }
          ctx.stroke();
        }
        if (biome === "farol") { ctx.fillStyle = ["#7A3B34","#74382F","#4A2A2E","#55222A"][battleMode()];
          /* etapa 7: tapete continua na mesma largura da arena */
          ctx.beginPath(); ctx.moveTo(180, 320); ctx.lineTo(300, 320);
          ctx.lineTo(300 + 26 * gapL / 110, 320 + gapL);
          ctx.lineTo(180 - 26 * gapL / 110, 320 + gapL);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(176,141,87,.7)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(180, 320);
          ctx.lineTo(180 - 26 * gapL / 110, 320 + gapL);
          ctx.moveTo(300, 320);
          ctx.lineTo(300 + 26 * gapL / 110, 320 + gapL); ctx.stroke();
          ctx.fillStyle = "rgba(201,166,107,.4)";
          [356, 404, 460].forEach(function (dy5, di5) {
            if (dy5 > 320 + gapL) return;
            var dw5 = 20 + di5 * 10;
            ctx.beginPath();
            ctx.moveTo(240, dy5 - 8 - di5 * 3); ctx.lineTo(240 + dw5, dy5);
            ctx.lineTo(240, dy5 + 8 + di5 * 3); ctx.lineTo(240 - dw5, dy5);
            ctx.closePath(); ctx.fill(); }); }
        if (biome === "vila" && proFill) {
          /* etapa 7: caminho continua contido, com pedras */
          ctx.fillStyle = ["#9A7E58", "#96785A", "#5E5244", "#54363C"][battleMode()];
          ctx.beginPath(); ctx.moveTo(196, 320); ctx.lineTo(284, 320);
          ctx.lineTo(284 + 34 * gapL / 110, 320 + gapL);
          ctx.lineTo(196 - 34 * gapL / 110, 320 + gapL);
          ctx.closePath(); ctx.fill();
          for (var vs = 0; vs < 12; vs++) {
            var vy = 332 + hash(vs, 229) * Math.max(8, gapL - 16);
            ctx.fillStyle = vs % 3 ? "rgba(60,44,30,0.35)"
              : "rgba(233,217,182,0.4)";
            ctx.beginPath();
            ctx.ellipse(240 + (hash(vs, 233) - 0.5) * 110, vy,
              7 + hash(vs, 239) * 6, 3 + hash(vs, 241) * 2, 0, 0,
              Math.PI * 2); ctx.fill();
          }
        } else if (biome === "vila") { ctx.fillStyle = ["#8A7350","#96785A","#5E5244","#4A3038"][battleMode()];
          ctx.beginPath(); ctx.moveTo(188, 320); ctx.lineTo(292, 320);
          ctx.lineTo(292 + 36 * gapL / 110, 320 + gapL);
          ctx.lineTo(188 - 36 * gapL / 110, 320 + gapL);
          ctx.closePath(); ctx.fill(); }
        if (proFill) {
          /* etapa 7: inferior preenchida — macro, textura e bordas
             vivas em todos os biomas, sem quadriculacao */
          var pm5 = battleMode();
          for (var mi5 = 0; mi5 < 16; mi5++) {
            var my5 = 326 + hash(mi5, 251) * Math.max(10, gapL - 12);
            ctx.fillStyle = mi5 % 3 ? "rgba(0,0,0,0.06)"
              : "rgba(255,240,210,0.04)";
            ctx.beginPath();
            ctx.ellipse(hash(mi5, 257) * 480, my5,
              34 + hash(mi5, 263) * 52, 7 + hash(mi5, 269) * 9, 0, 0,
              Math.PI * 2); ctx.fill();
          }
          for (var si5 = 0; si5 < 30; si5++) {
            ctx.fillStyle = si5 % 3 ? "rgba(0,0,0,0.18)"
              : "rgba(255,240,210,0.13)";
            ctx.fillRect(hash(si5, 271) * 476,
              328 + hash(si5, 277) * Math.max(8, gapL - 14),
              5 + hash(si5, 281) * 8, 2.4);
          }
          if (["vila", "floresta", "lago"].indexOf(biome) >= 0) {
            var tcor = ["#16281A", "#1E2E16", "#0E1E12", "#1C0E16"][pm5];
            for (var ti5 = 0; ti5 < 6; ti5++)
              battleProTuft(48 + hash(ti5, 283) * 384,
                336 + hash(ti5, 293) * Math.max(10, gapL - 20),
                1.1 + hash(ti5, 307) * 0.7, tcor);
          }
          if (biome === "lago" || biome === "costa") {
            ctx.fillStyle = ["rgba(90,140,150,0.45)", "rgba(160,110,90,0.4)",
              "rgba(40,70,100,0.45)", "rgba(120,50,60,0.4)"][pm5];
            ctx.beginPath();
            ctx.ellipse(150, 320 + gapL * 0.55, 74, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(240,248,248,0.4)";
            ctx.fillRect(116, 320 + gapL * 0.55 - 4, 42, 2.4);
            ctx.fillRect(140, 320 + gapL * 0.55 + 5, 30, 2.4);
          }
          if (["cripta", "minas", "coracao", "fortaleza"].indexOf(biome) >= 0) {
            for (var ei5 = 0; ei5 < 10; ei5++) { /* brasa/vela esparsa */
              ctx.fillStyle = pm5 === 3 ? "rgba(224,90,78,0.55)"
                : "rgba(242,192,99,0.5)";
              ctx.fillRect(60 + hash(ei5, 311) * 360,
                334 + hash(ei5, 313) * Math.max(8, gapL - 20), 3.4, 3.4);
            }
          }
        }
        ctx.restore();
      }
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
      if (biome === "minas" && typeof artMode !== "undefined" &&
          artMode === "pro") {
        [122, 358].forEach(function (fx2) { /* fornalhas etapa 4 */
          drawFlame(fx2, 150, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(fx2, 158, 76, "255,140,60", 0.20);
          ctx.restore();
        });
      } else if (biome === "coracao") { /* pulso do cristal */
        var pulsoC = (prefReduceMotion || prefReduceFlash) ? 0.2
          : 0.18 + 0.08 * Math.abs(Math.sin(tick / 34));
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        drawGlow(240, 130, 150, battleMode() === 3
          ? "224,90,78" : "192,74,74", pulsoC);
        ctx.restore();
      } else if (biome === "galeria") { /* tochas etapa 4 */
        [154, 322].forEach(function (tx5) {
          drawFlame(tx5, 92, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(tx5, 88, 66, "255,170,80", 0.18);
          ctx.restore();
        });
      } else if (biome === "minas") {
        [78, 402].forEach(function (fx2) {
          drawFlame(fx2, 148, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(fx2, 156, 74, "255,130,50", 0.20);
          ctx.restore();
        });
      } else if (biome === "cripta") {
        (typeof artMode !== "undefined" && artMode === "pro"
          ? [124, 348] : [110, 362]).forEach(function (tx) {
          drawFlame(tx + 2, 88, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(tx + 2, 84, 70, "255,150,60", 0.20);
          ctx.restore();
        });
      } else if (biome === "fortaleza" &&
          typeof artMode !== "undefined" && artMode === "pro") {
        [108, 372].forEach(function (brx) { /* braseiros etapa 5 */
          drawFlame(brx, 186, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(brx, 180, 68, battleMode() === 3
            ? "224,90,78" : "255,140,60", 0.22);
          ctx.restore();
        });
      } else if (biome === "fortaleza") {
        [128, 344].forEach(function (brx) {
          drawFlame(brx, 188, true);
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(brx, 182, 66, "255,120,50", 0.22);
          ctx.restore();
        });
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          !prefReduceMotion) {
        /* etapa 7: vida da arena — surgimento, deriva e fim */
        var vm = battleMode(), vi, vlife;
        if (biome === "farol") { /* lanterna respira, feixe varre */
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          drawGlow(240, 97, 92, vm === 3 ? "224,90,78" : "255,220,150",
            (vm === 0 ? 0.12 : 0.24) +
              (prefReduceFlash ? 0 : 0.05 * Math.sin(tick / 38)));
          ctx.restore();
        } else if (biome === "vila") { /* fumaca da chamine sobe e some */
          for (vi = 0; vi < 5; vi++) {
            vlife = (tick / 150 + vi / 5) % 1;
            ctx.globalAlpha = 0.30 * (1 - vlife);
            ctx.fillStyle = vm >= 2 ? "#8A94A6" : "#E6E1D4";
            ctx.beginPath();
            ctx.ellipse(149 + vlife * 26 + Math.sin(tick / 30 + vi) * 3,
              96 - vlife * 52, 5 + vlife * 11, 4 + vlife * 7, 0, 0,
              Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          if (vm >= 1) { ctx.save();
            ctx.globalCompositeOperation = "lighter";
            [154, 330].forEach(function (lx3) {
              drawGlow(lx3, 168, 44, vm === 3 ? "224,90,78" : "255,190,100",
                0.20); });
            ctx.restore(); }
        } else if (biome === "floresta") { /* folhas caem / vaga-lumes */
          for (vi = 0; vi < 9; vi++) {
            vlife = (tick / 210 + vi / 9) % 1;
            ctx.globalAlpha = vm === 2 ? 0.75 : 0.55 * (1 - vlife * 0.4);
            ctx.fillStyle = vm === 3 ? "#E05A4E" : vm === 2 ? "#F2E39A"
              : vi % 3 ? "#7A9A52" : "#C9A66B";
            ctx.fillRect(Math.round(70 + hash(vi, 317) * 340 +
              Math.sin(tick / 24 + vi * 2) * 14),
              Math.round(60 + vlife * 210), 4, 3);
          }
          ctx.globalAlpha = 1;
        } else if (biome === "lago") { /* anel de peixe + brilho */
          vlife = (tick / 170) % 1;
          ctx.save(); ctx.globalAlpha = 0.5 * (1 - vlife);
          ctx.strokeStyle = "#DFF2EE"; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(316, 194, 6 + vlife * 30, 2 + vlife * 7, 0, 0,
            Math.PI * 2); ctx.stroke(); ctx.restore();
          ctx.fillStyle = ["rgba(255,243,196,.6)", "rgba(255,170,90,.65)",
            "rgba(233,217,182,.55)", "rgba(224,90,78,.6)"][vm];
          for (vi = 0; vi < 7; vi++)
            ctx.fillRect(60 + ((vi * 61 + Math.floor(tick / 7) * 5) % 370),
              168 + (vi % 3) * 13, 16, 2);
        } else if (biome === "costa") { /* espuma avanca e recua */
          var avanco = Math.sin(tick / 55) * 5;
          /* etapa 10 (so pro): Mare Baixa recua a espuma e expoe a
             faixa molhada; fora do pro a arena fica como estava */
          var mareArena = typeof artMode !== "undefined" && artMode === "pro" &&
            typeof mareBaixa === "function" && mareBaixa().ativa;
          if (mareArena) {
            ctx.fillStyle = "rgba(90,74,52,0.5)";
            ctx.fillRect(0, 196, 480, 18);
            ctx.fillStyle = "rgba(233,217,182,0.3)";
            for (vi = 0; vi < 7; vi++)
              ctx.fillRect(30 + vi * 66 + hash(vi, 341) * 18, 204 + (vi % 3) * 4, 26, 1.6);
          }
          ctx.fillStyle = "rgba(240,248,248,0.55)";
          for (vi = 0; vi < 9; vi++)
            ctx.fillRect(36 + vi * 48 + hash(vi, 331) * 12,
              (mareArena ? 196 : 212) + avanco, 22 + hash(vi, 337) * 16, 2.6);
          ctx.fillStyle = ["rgba(255,243,196,.55)", "rgba(255,170,90,.6)",
            "rgba(233,217,182,.5)", "rgba(224,90,78,.55)"][vm];
          for (vi = 0; vi < 7; vi++)
            ctx.fillRect(50 + ((vi * 67 + Math.floor(tick / 8) * 6) % 380),
              166 + (vi % 3) * 14, 18, 2);
          if (vm >= 2) { ctx.save();
            ctx.globalCompositeOperation = "lighter";
            drawGlow(352, 42, 54, vm === 3 ? "224,90,78" : "255,220,150",
              0.22); ctx.restore(); }
        }
      }
      if (battleMode()===3 && biome !== "cripta" && biome !== "minas" && biome !== "coracao" && biome !== "galeria" && biome !== "fortaleza") {
        var pulso = (prefReduceMotion || prefReduceFlash)
          ? 0.16 : 0.16 + 0.05 * Math.sin(tick / 45);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawGlow(typeof artMode !== "undefined" && artMode === "pro" &&
          ["vila", "floresta", "lago", "costa"].indexOf(biome) >= 0
          ? 388 : 340, 52, 86, "193,39,59", pulso);
        ctx.restore();
        var spr = glowSprite("166,58,68");
        for (var b = 0; b < (lowQuality() ? 1 : 2); b++) {
          var span = 900;
          var drift = prefReduceMotion ? b * 300 : (tick * (0.25 + b * 0.15) + b * 300) % span;
          ctx.globalAlpha = 0.10 - b * 0.03;
          ctx.drawImage(spr, -210 + drift, 176 + b * 44, 460, 40);
        }
        ctx.globalAlpha = 1;
      } else if (biome === "lago") {
        ctx.fillStyle = "#3E8A99";
        var fr = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
        for (var wi = 0; wi < 9; wi++)
          ctx.fillRect(((wi * 57 + fr * 6) % 470), 186 + (wi % 3) * 8, 22, 2);
      }
    }
    function drawBattleAmbient(biome) {
      if (prefReduceMotion || lowQuality()) return;
      var m = battleMode();
      var n = 20;
      for (var i = 0; i < n; i++) {
        var speed = 0.25 + hash(i, 51) * 0.5;
        var x, y;
        if (biome === "fortaleza" || biome === "cripta" || biome === "minas" || biome === "coracao" || biome === "galeria" || biome === "farol") {
          x = (hash(i, 53) * 480 + Math.sin(tick / 30 + i) * 8 + 480) % 480;
          y = 320 - ((tick * speed + hash(i, 57) * 320) % 320);
          ctx.globalAlpha = 0.35 + hash(i, 59) * 0.4;
          ctx.fillStyle = m===3?"#E05A4E":biome==="galeria"?"#C8D8AE":biome==="coracao"?"#E07A6A":m===2?(biome==="cripta"?"#B7A6D9":"#9FB6D9"):m===1?"#F2A65A":biome==="cripta"?"#B7A6D9":"#E07B39";
          ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        } else {
          x = (hash(i, 53) * 480 + tick * speed * 0.6) % 480;
          y = (tick * speed + hash(i, 57) * 320) % 320;
          if (m===3) { /* brasas carmesim sobem */
            y = 320 - ((tick * speed * 1.6 + hash(i, 57) * 320) % 320);
            ctx.globalAlpha = .35 + .4 * Math.abs(Math.sin(tick / 18 + i));
            ctx.fillStyle = i % 3 ? "#E05A4E" : "#F2C063";
            ctx.fillRect(Math.round(x + Math.sin(tick / 22 + i) * 6), Math.round(y), 3, 3);
          } else if (m===2) {
            ctx.globalAlpha = prefReduceFlash ? 0.7 : 0.3 + 0.6 * Math.abs(Math.sin(tick / 24 + i * 2));
            ctx.fillStyle = "#F2E39A";
            ctx.fillRect(Math.round(x), Math.round(y * 0.7 + 60), 2, 2);
          } else {
            /*playtest: particula por bioma (areia/maresia/polen/folha)*/
            ctx.globalAlpha = m===1?.7:.55;
            ctx.fillStyle = m===1?(i%3?"#F2A65A":"#F2E39A"):biome === "costa" ? "#E9D9B6" : biome === "lago" ? "#9FD8CE"
              : biome === "vila" ? "#F2C063" : i % 3 ? "#557653" : "#C9A66B";
            var sway = Math.sin(tick / 20 + i * 2) * (biome === "floresta" ? 9 : 3);
            ctx.fillRect(Math.round(x + sway), Math.round(y),
              biome === "costa" ? 5 : 3, 2);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    var INTENT_BADGE = {
      attack: "ATAQUE", heavy: "PESADO!", defend: "DEFESA",
      poison: "VENENO", prepare: "PREPARANDO", avancar: "AVANÇANDO", status: "STATUS", carga: "CARGA",
      preparar: "MOLDANDO", invocar: "INVOCANDO", sustentar: "FORJA ACESA",
      erguer: "MARTELO!", martelo: "MARTELO!", heal: "CURA", cura: "CURA",
      buff: "FORTALECER", flee: "FUGIR", fuga: "FUGIR", especial: "ESPECIAL",
      special: "ESPECIAL", charge: "CARGA"
    };
    function mobSpriteOf(foe) {
      if (foe.key === "golem_sangue" && typeof AldenorCore !== "undefined" &&
          AldenorCore.golemSanguePhaseOf)
        return [GOLEM_SANGUE_1, GOLEM_SANGUE_2, GOLEM_SANGUE_3]
          [AldenorCore.golemSanguePhaseOf(foe.hp, foe.maxHp) - 1];
      return foe.enemy.sprite;
    }
    function mobPoseOf(foe, animT, faseExtra) {
      var prof = mobProfile(foe.key);
      var boss = !!foe.isBoss || !!prof.boss;
      if (prefReduceMotion)
        return { map: mobSpriteOf(foe), dx: 0, dy: 0, sx: 1, sy: 1,
          glow: false, aura: boss ? prof.aura : null,
          auraTipo: prof.auraTipo || null, sombra: boss ? 1.3 : foe.elite ? 1.12 : 1,
          poeira: false, fam: prof.fam, boss: boss, elite: !!foe.elite };
      var tipo = foe.intent && foe.intent.type;
      return mobLifePose(foe.key, mobSpriteOf(foe), tick * 1000 / 60,
        mobEstadoVisual(foe, animT),
        { elite: !!foe.elite, boss: boss, faseExtra: faseExtra || 0,
          pesado: tipo === "heavy" || tipo === "carga" || tipo === "martelo" });
    }
    function mobBossFx(foe, pose) {
      var fx = { dx: 0, dy: 0, intensidade: 1, poeira: false };
      if (!pose.boss) return fx;
      if (foe._mobBorn === undefined) foe._mobBorn = tick;
      var idade = tick - foe._mobBorn;
      if (!prefReduceMotion && idade < 54) {
        var p = idade / 54, ease = 1 - (1 - p) * (1 - p);
        if (pose.fam === "voador" || pose.fam === "dragao")
          fx.dy = -Math.round(34 * (1 - ease));
        else fx.dx = Math.round(30 * (1 - ease));
        fx.poeira = idade > 34;
        fx.intensidade = 0.5 + ease;
      }
      var faseAtual = foe.key === "golem_sangue" &&
          typeof AldenorCore !== "undefined" && AldenorCore.golemSanguePhaseOf
        ? AldenorCore.golemSanguePhaseOf(foe.hp, foe.maxHp)
        : (foe.maxHp > 0 && foe.hp <= foe.maxHp / 2 ? 2 : 1);
      if (foe._mobPhase === undefined) foe._mobPhase = faseAtual;
      if (faseAtual > foe._mobPhase) { foe._mobPhase = faseAtual; foe._mobPhaseFx = tick; }
      var fase2 = faseAtual > 1;
      if (fase2) fx.intensidade = 1.45;
      if (!prefReduceMotion && foe._mobPhaseFx !== undefined &&
          tick - foe._mobPhaseFx < 70) {
        var q = (tick - foe._mobPhaseFx) / 70;
        fx.intensidade = 1.45 + Math.sin(q * Math.PI) * 1.1;
        fx.poeira = true;
        fx.dy -= Math.round(Math.sin(q * Math.PI) * 4);
      }
      return fx;
    }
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
      var boss = b.key === "harpia_rainha" || b.key === "forjador_cego";
      var es = b.key === "dragon" ? 5 : b.key === "king" ? 7 : b.key === "bat" ? 5
        : b.key === "golem_sangue" ? 7 : boss ? 8 : b.elite ? 7 : 5;
      var pose = mobPoseOf(b, b.eAnim ? b.eAnim.t : null);
      var spr = pose.map;
      /* etapa 5: Malachar pro plantado, sem borboleta (sprite e
         paleta proprios so no ?art=pro; modelo preservado) */
      var dragonPro = b.key === "dragon" &&
        typeof artMode !== "undefined" && artMode === "pro" &&
        typeof artProDragonMap === "function";
      if (dragonPro) {
        var flapD = prefReduceMotion ? 0
          : [0, -1, -1, 0, 1, 1, 0, -1][Math.floor(tick / 11) % 8];
        spr = (typeof artRemasterOn === "function" && artRemasterOn() &&
               typeof artRemasterDragonMap === "function")
          ? artRemasterDragonMap(flapD, flapD ? -flapD : 0)
          : artProDragonMap(flapD, flapD ? -flapD : 0);
      }
      var ew = spr[0].length * es, eH = spr.length * es;
      var ecx = 240 + (b.chapter === 2 ? b.distance * 34 : 0) - ((b.allies||[]).length > 1 ? 34 : (b.allies||[]).length ? 12 : 0);
      var anchor = spriteAnchorY(dragonPro ? spr : b.enemy.sprite);
      var hover = dragonPro ? 0
        : pose.fam === "voador" ? (pose.boss ? 12 : 26) : b.key === "dragon" ? 10 : 0;
      
      while (es > 5 && 202 - (anchor + 1) * es - hover < 62) es--;
      ew = spr[0].length * es; eH = spr.length * es;
      var fx = mobBossFx(b, pose);
      return { es: es, spr: spr, ew: ew, eH: eH, ecx: ecx, pose: pose, fx: fx,
        pal: dragonPro && typeof DRAGON_PRO_PAL !== "undefined"
          ? DRAGON_PRO_PAL : null, dragonPro: dragonPro,
        ex: ecx - ew / 2 + (b.eLunge || 0) + pose.dx + fx.dx,
        ey: 202 - (anchor + 1) * es - hover + pose.dy + fx.dy };
    }
function battleContactShadow(cx, footY, w, strength) { cx += [10,0,-8,-8][battleMode()];
ctx.fillStyle = "rgba(4,3,8," + (0.42 * strength) + ")";
ctx.beginPath(); ctx.ellipse(cx, footY, w * 0.34, Math.max(3, w * 0.055), 0, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = "rgba(4,3,8," + (0.24 * strength) + ")";
ctx.beginPath(); ctx.ellipse(cx, footY, w * 0.52, Math.max(4, w * 0.085), 0, 0, Math.PI * 2); ctx.fill();
}
function battleBacklight(cx, cy, r, rgb, alpha) {
if (prefReduceFlash) alpha *= 0.6;
var g = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
g.addColorStop(1, "rgba(" + rgb + ",0)");
ctx.fillStyle = g;
ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 1.18, 0, 0, Math.PI * 2); ctx.fill();
}
    /*321-330*/
    function battleRim(map, pal, x, y, scale) {
      if (prefReduceFlash) return;
      if (typeof artRemasterOn === "function" && artRemasterOn()) return;
      /* etapa 8 pro: rim do lado da luz (NW); baseline projetava
         a silhueta branca para SE, contra a luz canônica */
      var pro = typeof artMode !== "undefined" && artMode === "pro";
      ctx.save(); ctx.globalAlpha = pro ? 0.08 : 0.10;
      drawSprite(map, whitePal(pal),
        x + (pro ? -1 : 1) * Math.max(2, scale * 0.45), y - 2, scale, false);
      ctx.restore();
    }
    function allyGeom(ally, i, b) {
      var n = ((b || S.battle).allies || []).length, aes = n > 1 ? 3 : 4;
      var spr = ally.enemy.sprite;
      return { aes: aes, aw: spr[0].length * aes, ah: spr.length * aes,
        acx: n > 1 ? 290 + i * 66 : 352 + ally.distance * 30,
        aey: 202 - (spriteAnchorY(spr) + 1) * aes };
    }
    function battleForeground(biome){
      if (typeof artMode !== "undefined" && artMode === "pro") {
        /* etapa 7: primeiro plano organico e baixo — emoldura sem
           comer os pes do heroi (x 44-140 livre acima de y306) */
        var fm4 = battleMode();
        var fcor = { cripta: "#17131F", minas: "#1C130C", coracao: "#180D12",
          galeria: "#10201E", fortaleza: "#100D10",
          costa: ["#7A6244", "#6E5034", "#3E3226", "#331C24"][fm4],
          farol: ["#403A32", "#3E3226", "#241E1A", "#26121A"][fm4],
          lago: ["#1E3628", "#263A22", "#12241C", "#26121E"][fm4] }[biome]
          || ["#16281A", "#1E2E16", "#0E1E12", "#1C0E16"][fm4];
        var exteriorFg = ["vila", "floresta", "lago", "costa"]
          .indexOf(biome) >= 0;
        for (var fi4 = 0; exteriorFg && fi4 < 26; fi4++) {
          var fx4 = fi4 * 19 + hash(fi4, 223) * 10;
          if (fx4 > 40 && fx4 < 146) continue; /* heroi inteiro */
          if (fx4 >= 146 && fx4 <= 410 && fi4 % 3 !== 0) continue;
          var fh = 8 + hash(fi4, 227) * 14 +
            (fx4 < 70 || fx4 > 410 ? 12 : 0);
          battleProTuft(fx4, 322, fh / 11, fcor);
        }
        ctx.fillStyle = fcor; /* silhuetas baixas dos cantos */
        [[38, 30], [442, 34]].forEach(function (cn) {
          ctx.beginPath(); ctx.ellipse(cn[0], 324, cn[1], 17, 0,
            Math.PI, 0); ctx.fill();
        });
        return;
      }
      var m=battleMode();ctx.fillStyle={cripta:"#0E0C1C",minas:"#140E0A",coracao:"#120A0E",galeria:"#0C1818",fortaleza:"#080A10",costa:["#6E5A3E","#5E4630","#33291E","#2A161E"][m],farol:["#35312C","#33291E","#1C1814","#1E0E14"][m],lago:["#182A20","#1E2A1C","#0E1C16","#1E0E18"][m]}[biome]||["#101E12","#16220F","#0A160C","#160A12"][m];for(var i=0;i<14;i++){var bx=i<7?i*13:480-(i-6)*13,bh=20+hash(i,141)*34;ctx.beginPath();ctx.moveTo(bx-11,320);ctx.lineTo(bx,320-bh);ctx.lineTo(bx+11,320);ctx.closePath();ctx.fill();}}
    function drawBattle(b) {
      b = b || S.battle; if (!b) return;
      var biome = battleBiome();
      drawBattleBackdropCached(biome);
      var g = battleEnemyGeom(b);
      var es = g.es, spr = g.spr, ew = g.ew, eH = g.eH, ecx = g.ecx, ex = g.ex, ey = g.ey;
      var pal = g.pal || b.enemy.pal || PAL;
      battleBacklight(ecx + (b.eLunge || 0), ey + eH * 0.52,
        Math.max(70, ew * 0.85), biome === "cripta" ? "150,130,210" : "255,205,140", 0.20);
      battleContactShadow(ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 207,
        Math.min(190, ew * 0.95 * g.pose.sombra), 1);
      if (typeof artRemasterArenaFloor === "function")
        artRemasterArenaFloor(b, g); /* V01 pro-remaster: piso Malachar */
      /*poça*/
      if (b.key === "golem_sangue" && typeof AldenorCore !== "undefined" &&
          AldenorCore.golemSanguePhaseOf &&
          AldenorCore.golemSanguePhaseOf(b.hp, b.maxHp) >= 2)
        drawLuaPuddle(ecx + (b.eLunge || 0), 208, Math.min(86, ew * 0.55));
      drawMobAura(g.pose, ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 206,
        ew, eH, g.fx.intensidade);
      
      if ((b.key === "golem_sangue" || b.key === "vigia_carmesim") &&
          b.intent && b.intent.type === "heavy" && !prefReduceMotion) {
        ctx.save();
        for (var cai = 0; cai < 3; cai++) {
          var cprog = ((tick / 26) + cai / 3) % 1;
          ctx.globalAlpha = (prefReduceFlash ? 0.25 : 0.5) * cprog;
          ctx.strokeStyle = "#C1273B"; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(ecx, 206, ew * (0.85 - 0.4 * cprog),
            16 * (1 - 0.5 * cprog), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (b.key === "verme_de_brasa" && b.intent && /*telegraph de chão*/
          (b.intent.type === "heavy" || b.intent.type === "charge")) {
        ctx.save();
        ctx.globalAlpha = prefReduceFlash ? 0.35 : 0.55;
        ctx.fillStyle = "#A34A50"; ctx.fillRect(ecx - ew * 0.7, 204, ew * 1.4, 3);
        ctx.fillStyle = "#F2C063"; ctx.fillRect(ecx - ew * 0.7, 205, ew * 1.4, 1);
        ctx.restore();
      }
      if ((b.isBoss || b.elite) && b.intent && ["heavy","carga","martelo"].indexOf(b.intent.type)>=0) {
        var tp=prefReduceMotion?.65:.45+.3*Math.abs(Math.sin(tick/9));
        ctx.save();ctx.globalAlpha=tp;ctx.strokeStyle="#E09AA0";ctx.lineWidth=3;
        ctx.beginPath();ctx.ellipse(ecx,207,Math.min(118,ew*.62),13,0,0,Math.PI*2);ctx.stroke();
ctx.restore(); }
      if (g.dragonPro && b.intent &&
          (b.intent.type === "heavy" || b.intent.type === "carga") &&
          !prefReduceMotion) {
        /* bafo contido: brasa nasce na boca, deriva e apaga */
        for (var dbi = 0; dbi < 7; dbi++) {
          var dlife = (tick / 40 + dbi / 7) % 1;
          ctx.globalAlpha = (1 - dlife) *
            (prefReduceFlash ? 0.35 : 0.75);
          ctx.fillStyle = dbi % 3 ? "#E07B39" : "#F2C063";
          ctx.fillRect(Math.round(ex + 8 - dlife * 34),
            Math.round(ey + 66 + Math.sin(dlife * 6 + dbi) * 5 +
              dlife * 8), 3, 3);
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        drawGlow(ex + 10, ey + 68, 44, "255,130,50",
          prefReduceFlash ? 0.12 : 0.22);
        ctx.restore();
      }
      if (g.pose.poeira || g.fx.poeira)
        drawMobDust(ecx + (b.eLunge || 0) + g.pose.dx + g.fx.dx, 206, ew);
      
      var squashE = juiceSquashOf(b);
      ctx.save();
      if (squashE > 0 || g.pose.sx !== 1 || g.pose.sy !== 1) {
        ctx.translate(ex + ew / 2, ey + eH);
        ctx.scale(g.pose.sx + squashE, g.pose.sy - squashE);
        ctx.translate(-(ex + ew / 2), -(ey + eH));
      }
      if (foeVisible(b)) { battleRim(spr, pal, ex, ey, es);
      drawSprite(spr, pal, ex, ey, es, false);
      if (typeof artRemasterDragon === "function")
        artRemasterDragon(g, ex, ey, es); /* V01: overlay mascarado */ }
      else if (foeGhost(b) > 0) { ctx.globalAlpha = foeGhost(b);
        drawSprite(spr, pal, ex, ey, es, false); ctx.globalAlpha = 1; }
      if (b.elite && foeVisible(b)) {
        var crestY = ey - es * 0.9;
        if (typeof artMode !== "undefined" && artMode === "pro") {
          /* etapa 8: selo de elite em losangos bronze (cor+forma,
             mesma leitura, sem coroa cartoon amarela) */
          [-1, 0, 1].forEach(function (i) {
            var cxp = ecx + (b.eLunge || 0) + g.pose.dx + i * es * 1.5;
            var cy = crestY + (i === 0 ? -es * 0.25 : es * 0.15), s = es * 0.42;
            ctx.fillStyle = "#C9A66B";
            ctx.beginPath();
            ctx.moveTo(cxp, cy - s); ctx.lineTo(cxp + s * 0.7, cy);
            ctx.lineTo(cxp, cy + s); ctx.lineTo(cxp - s * 0.7, cy);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#8A6A34";
            ctx.fillRect(cxp, cy, Math.max(1, s * 0.35), Math.max(1, s * 0.5));
          });
        } else {
          ctx.fillStyle = "#F2C063";
          [-1, 0, 1].forEach(function (i) {
            var cxp = ecx + (b.eLunge || 0) + g.pose.dx + i * es * 1.6;
            ctx.beginPath();
            ctx.moveTo(cxp - es * 0.55, crestY + es * 0.8);
            ctx.lineTo(cxp, crestY - (i === 0 ? es * 0.5 : 0));
            ctx.lineTo(cxp + es * 0.55, crestY + es * 0.8);
            ctx.closePath(); ctx.fill();
          });
        }
      }
      var flashE = foeVisible(b) ? juiceFlashOf(b) : 0;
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
      (b.allies || []).concat(b._dying || []).forEach(function (ally, ai) {
        if (!foeVisible(ally) && foeGhost(ally) <= 0) return;
        var apose = mobPoseOf(ally, null, (ai + 1) * 613);
        var aspr = apose.map, ag = allyGeom(ally, ai, b);
        var aes = ag.aes, aw = ag.aw, ah = ag.ah, acx = ag.acx,
          aey = ag.aey - (apose.fam === "voador" ? 20 : 0) + apose.dy;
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
        battleRim(aspr, apal, acx - aw / 2 + apose.dx, aey, aes);
        if (foeGhost(ally) > 0) ctx.globalAlpha = foeGhost(ally);
        drawSprite(aspr, apal, acx - aw / 2 + apose.dx, aey, aes, false); ctx.globalAlpha = 1;
        var flashA = juiceFlashOf(ally);
        if (flashA > 0) {
          ctx.globalAlpha = flashA;
          drawSprite(aspr, whitePal(apal), acx - aw / 2 + apose.dx, aey, aes, false);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      });
      if (b.intent && b.intent.type === "martelo") {
        ctx.save();
        ctx.globalAlpha = prefReduceFlash ? 0.5 : 0.35 + 0.25 * Math.abs(Math.sin(tick / 10));
        ctx.fillStyle = "#d66d33";
        ctx.beginPath(); ctx.ellipse(ecx, 262, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ecx, 262, 86, 30, 0, 0, Math.PI * 2); ctx.stroke();
      }
if (b.spark > 0 && (!b.pAnim || b.pAnim.t >= 25)) {
var prog = 1 - b.spark / 6, sx = ecx, sy = ey + eH * 0.46;
for (var fi = 0; fi < 10; fi++) {
var ang = -0.9 + fi * 0.36, dist = 12 + prog * (34 + (fi % 3) * 12);
var fx2 = sx + Math.cos(ang) * dist;
var fy2 = sy + Math.sin(ang) * dist * 0.7 + prog * prog * 16;
ctx.globalAlpha = (1 - prog) * (prefReduceFlash ? 0.55 : 0.95);
ctx.fillStyle = fi % 3 ? "#E8C476" : "#FFF3C4";
ctx.fillRect(Math.round(fx2), Math.round(fy2), fi % 3 ? 3 : 4, 2);
}
ctx.globalAlpha = (1 - prog) * 0.35;
ctx.strokeStyle = "#B9A98C"; ctx.lineWidth = 2;
ctx.beginPath();
ctx.ellipse(ecx, 207, 24 + prog * 58, 5 + prog * 7, 0, 0, Math.PI * 2);
ctx.stroke();
ctx.globalAlpha = 1;
}
if (b.critT > 0 && !prefReduceFlash) {
var cp = 1 - b.critT / 10, ccx = ecx, ccy = ey + eH * 0.42;
ctx.save();
ctx.globalAlpha = (1 - cp) * 0.95;
ctx.fillStyle = "#FFF1D0";
for (var ci = 0; ci < 4; ci++) {
ctx.save(); ctx.translate(ccx, ccy); ctx.rotate(ci * Math.PI / 4 + cp * 0.5);
var len = 26 + cp * 44;
ctx.beginPath();
ctx.moveTo(0, -3); ctx.lineTo(len, 0); ctx.lineTo(0, 3); ctx.lineTo(-len * 0.55, 0);
ctx.closePath(); ctx.fill(); ctx.restore();
}
ctx.restore();
}
if (b.slashT > 0 && (!b.pAnim || b.pAnim.t >= 25)) {
var sp = 1 - b.slashT / 7;
ctx.save();
ctx.translate(ecx, ey + eH / 2);
ctx.rotate(-0.85 + sp * 0.75);
ctx.globalAlpha = (1 - sp) * 0.9;
ctx.fillStyle = "#F4E6C2";
ctx.beginPath();
ctx.moveTo(-66, 0); ctx.quadraticCurveTo(0, -13, 70, -3);
ctx.quadraticCurveTo(0, 3, -66, 5);
ctx.closePath(); ctx.fill();
ctx.globalAlpha = (1 - sp) * 0.55;
ctx.fillStyle = "#C9A66B";
ctx.beginPath();
ctx.moveTo(-52, 7); ctx.quadraticCurveTo(0, -2, 56, 4);
ctx.quadraticCurveTo(0, 9, -52, 11);
ctx.closePath(); ctx.fill();
ctx.restore();
}
      if (b.stormT > 0) {
        ctx.fillStyle = "#B7A6D9";
        for (var bi = 0; bi < 3; bi++) {
          var bx0 = 192 + bi * 48 + ((tick * 7 + bi * 13) % 9) - 4, byy = 26;
          for (var seg = 0; seg < 5; seg++) { ctx.fillRect(bx0 + ((seg % 2) ? 5 : -3), byy, 4, 13); byy += 13; }
        }
      }
      drawBattleAmbient(biome);
      var heroSpr = KNIGHT_SIDE, heroPose = "side";
      if (S.hp <= 0) { heroSpr = KNIGHT_FALLEN; heroPose = "fallen"; }
      else if (b.pSquashT > 0 || b.pFlash > 0) { heroSpr = KNIGHT_HURT; heroPose = "hurt"; }
      else if (b.stormT > 0 || FX.projectiles.length) { heroSpr = KNIGHT_CAST; heroPose = "cast"; }
      else if (b.pAnim && b.pAnim.t < 20) { heroSpr = KNIGHT_DEF; heroPose = "def"; }
      else if (b.pAnim && b.pAnim.t < 32) { heroSpr = KNIGHT_ATK; heroPose = "atk"; }
      else if (b.pAnim && b.pAnim.t >= 44) { heroSpr = KNIGHT_DEF; heroPose = "def"; } /* r386: recuperação à guarda */
      else if ((b.pLunge || 0) > 0) { heroSpr = KNIGHT_ATK; heroPose = "atk"; }
      else if (b.heroDefending || b.stance > 0 || (b.shieldT || 0) > 0) { heroSpr = KNIGHT_DEF; heroPose = "def"; }
      
      var idle = heroPose === "side"
        ? battleIdlePose(tick, S.player && S.player.class, prefReduceMotion) : null;
      if (idle) { heroSpr = idle.map; heroPose = "idle" + idle.phase; }
      var heroBob = 0;
      battleBacklight(92 + (b.pLunge || 0), 258, 64, "255,205,140", 0.16);
      battleContactShadow(92 + (b.pLunge || 0), 300, 78, 1);
      
      var anticSquash = (!prefReduceMotion && b.pAnim && b.pAnim.t < 20)
        ? 0.045 * Math.sin(Math.PI * b.pAnim.t / 20) : 0;
      var squashP = juiceSquashOf("hero") + anticSquash;
      var heroAuraRarity = maxEquippedRarity();
      if (heroPose !== "fallen")
        drawNeonAura(90 + (b.pLunge || 0), 298 + heroBob, heroAuraRarity, false, 5);
      ctx.save();
      if (squashP > 0) {
        ctx.translate(92 + (b.pLunge || 0), 298);
        ctx.scale(1 + squashP, 1 - squashP);
        ctx.translate(-(92 + (b.pLunge || 0)), -298);
      }
      var hsBattle = heroSprite(heroPose, heroSpr, heroPose === "fallen" ? "fallen" : "side");
      battleRim(hsBattle.map, hsBattle.pal, 50 + (b.pLunge || 0), 218 + heroBob, 5);
      drawSprite(hsBattle.map, hsBattle.pal, 50 + (b.pLunge || 0), 218 + heroBob, 5, false);
      
      var equipPose = idle ? { aL: idle.backDx, aR: idle.handDy, handDy: idle.handDy }
        : { aL: 0, aR: 0, handDy: 0 };
      if (heroPose !== "fallen") {
        ctx.save();
        if (squashP > 0) {
          ctx.translate(92 + (b.pLunge || 0), 298);
          ctx.scale(1 / (1 + squashP), 1 / (1 - squashP));
          ctx.translate(-(92 + (b.pLunge || 0)), -298);
        }
        drawEquipmentOverlay(90 + (b.pLunge || 0), 298 + heroBob, 5, false,
          equipPose, "side", heroSpr, false, null,
          heroPose === "def" ? "escudo" : null);
        drawClassWeaponOverlay(90 + (b.pLunge || 0), 298 + heroBob, 5, false,
          idle ? { aR: idle.handDy } : null);
        ctx.restore();
      }
      var flashP = juiceFlashOf("hero");
      if (flashP > 0) {
        ctx.globalAlpha = flashP;
        drawSprite(hsBattle.map, whitePal(hsBattle.pal), 50 + (b.pLunge || 0), 218 + heroBob, 5, false);
        if (heroPose !== "fallen")
          drawEquipmentOverlay(90 + (b.pLunge || 0), 298 + heroBob, 5, false,
            equipPose, "side", heroSpr, true, null,
            heroPose === "def" ? "escudo" : null);
        ctx.globalAlpha = 1;
      }
      if (heroPose !== "fallen")
        drawNeonAura(90 + (b.pLunge || 0), 298 + heroBob, heroAuraRarity, true, 5);
      ctx.restore();
battleForeground(biome);
if (b.healT > 0) {
var hp2 = 1 - b.healT / 14, hcx = 92 + (b.pLunge || 0);
ctx.save();
ctx.globalAlpha = (1 - hp2) * 0.5;
ctx.strokeStyle = "#A8C686"; ctx.lineWidth = 2;
ctx.beginPath();
ctx.ellipse(hcx, 299, 20 + hp2 * 34, 5 + hp2 * 6, 0, 0, Math.PI * 2);
ctx.stroke();
for (var mi = 0; mi < 12; mi++) {
var mx = hcx - 30 + hash(mi, 61) * 60;
var my = 298 - ((hp2 * 90 + hash(mi, 67) * 46) % 92);
ctx.globalAlpha = (1 - hp2) * (prefReduceFlash ? 0.5 : 0.9);
ctx.fillStyle = mi % 3 ? "#A8C686" : "#E4F0C8";
ctx.fillRect(Math.round(mx + Math.sin(tick / 9 + mi) * 3), Math.round(my), 3, 3);
}
ctx.restore();
}
      
      var barOn = b.stance > 0 || b.heroDefending || (b.shieldT || 0) > 0;
      if (!b._bar) b._bar = { on: false, t0: -99, hit: -99, kind: "", end: -99 };
      var bar = b._bar;
      if (barOn && !bar.on) { bar.t0 = tick; bar.hit = -99; }
      if (!barOn && bar.on) bar.end = tick;
      if ((b.pFlash > 0 || b.pSquashT > 0) && (barOn || tick - bar.end < 8) && tick - bar.hit > 20) {
        bar.hit = tick; bar.kind = b.intent ? b.intent.type : "attack";
      }
      bar.on = barOn;
      var barAge = tick - bar.t0, barEndAge = tick - bar.end;
      if (barOn || barEndAge < 44) {
        var shX = 92 + (b.pLunge || 0), dying = !barOn;
        var spawn = prefReduceMotion ? 1 : Math.min(1, barAge / 12);
        var fade = dying ? Math.max(0, 1 - barEndAge / 44) : 1;
        var hitAge = tick - bar.hit, hitP = hitAge < 18 ? 1 - hitAge / 18 : 0;
        var heavy = bar.kind === "heavy" || bar.kind === "martelo" || bar.kind === "erguer";
        var venom = bar.kind === "poison" || bar.kind === "status";
        var R = (30 + 18 * (1 - Math.pow(1 - spawn, 3))) * (1 + hitP * (heavy ? .1 : .04));
        ctx.save();
        ctx.globalAlpha = .10 * spawn * fade + hitP * .18;
        ctx.fillStyle = venom && hitP ? "#7FB069" : "#4D96FF";
        ctx.beginPath(); ctx.ellipse(shX, 258, R, R * 1.18, 0, 0, Math.PI * 2); ctx.fill();
        for (var bi2 = 0; bi2 < 12; bi2++) {
          var a0 = bi2 / 12 * Math.PI * 2, segIn = Math.min(1, Math.max(0, spawn * 1.6 - bi2 / 18));
          if (segIn <= 0) continue;
          var drift = dying ? barEndAge * (1 + hash(bi2, 7) * 1.6) : 0;
          var cx2 = shX + Math.cos(a0) * (R + drift), cy2 = 258 + Math.sin(a0) * (R * 1.18 + drift) - (dying ? barEndAge * .7 : 0);
          ctx.globalAlpha = (.42 + .28 * Math.sin(tick / 9 + bi2)) * segIn * fade + hitP * .4;
          ctx.strokeStyle = hitP && venom ? "#A8C686" : (bi2 % 3 ? "#6FB7FF" : "#D6F0FF");
          ctx.lineWidth = bi2 % 3 ? 2.5 : 3.5;
          ctx.beginPath();
          ctx.arc(cx2 - Math.cos(a0) * R, cy2 - Math.sin(a0) * R * 1.18, R, a0, a0 + .42 * segIn);
          ctx.stroke();
          if (!prefReduceMotion && !dying && bi2 % 3 === 0) {
            ctx.globalAlpha = .5 * spawn * fade;
            ctx.fillStyle = "#BFE6FF";
            ctx.fillRect(Math.round(shX - R + hash(bi2, 31) * R * 2),
              Math.round(300 - ((tick * 1.4 + bi2 * 17) % 92)), 3, 3);
          }
        }
        if (hitP > 0) {
          ctx.globalAlpha = hitP * .85; ctx.lineWidth = heavy ? 4 : 2.5;
          ctx.strokeStyle = venom ? "#A8C686" : "#EAF7FF";
          ctx.beginPath();
          ctx.ellipse(shX + R * .55, 246, 10 + (1 - hitP) * (heavy ? 44 : 26),
            14 + (1 - hitP) * (heavy ? 52 : 30), 0, -1.2, 1.2);
          ctx.stroke();
          if (heavy) for (var ci = 0; ci < 5; ci++) {
            ctx.globalAlpha = hitP * .9; ctx.lineWidth = 2; ctx.beginPath();
            ctx.moveTo(shX + R * .8, 246);
            ctx.lineTo(shX + R * .8 - 12 - ci * 7, 246 + (ci - 2) * 15); ctx.stroke();
          }
          for (var si = 0; si < 8; si++) {
            ctx.globalAlpha = hitP; ctx.fillStyle = venom ? "#A8C686" : "#D6F0FF";
            ctx.fillRect(Math.round(shX + R * .8 + (1 - hitP) * (18 + hash(si, 3) * 30)),
              Math.round(246 + (hash(si, 9) - .5) * 70 * (1 - hitP * .5)), 3, 3);
          }
        }
        ctx.restore();
        if (barOn) drawIntentMark("escudo", shX + 44, 214, "#6FB7FF");
      }
      
      if (!b._gbar) b._gbar = { on: false, t0: -99, end: -99 };
      var gb = b._gbar, gOn = b.enemyGuardTurns > 0;
      if (gOn && !gb.on) gb.t0 = tick;
      if (!gOn && gb.on) gb.end = tick;
      gb.on = gOn;
      if (gOn || tick - gb.end < 44) {
        var gSpawn = prefReduceMotion ? 1 : Math.min(1, (tick - gb.t0) / 16);
        var gFade = gOn ? 1 : Math.max(0, 1 - (tick - gb.end) / 44);
        var gHit = (b.eSquashT > 0 || b.spark > 0) ? .5 : 0;
        var gR = eH * .52 * (.6 + .4 * gSpawn) * (1 + gHit * .12);
        ctx.save();
        ctx.globalAlpha = .14 * gSpawn * gFade + gHit * .2; ctx.fillStyle = "#4D96FF";
        ctx.beginPath(); ctx.ellipse(ecx, ey + eH / 2, gR, gR * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        for (var gi = 0; gi < 10; gi++) {
          var ga = gi / 10 * Math.PI * 2, gDrift = gOn ? 0 : (tick - gb.end) * 1.2;
          ctx.globalAlpha = (.5 + .3 * Math.sin(tick / 9 + gi)) * gSpawn * gFade + gHit * .4;
          ctx.strokeStyle = gi % 3 ? "#6FB7FF" : "#D6F0FF"; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ecx + Math.cos(ga) * gDrift, ey + eH / 2 + Math.sin(ga) * gDrift - (gOn ? 0 : (tick - gb.end) * .6),
            gR, ga, ga + .5);
          ctx.stroke();
        }
        ctx.restore();
        if (gOn) drawIntentMark("escudo", ecx - ew * .52, ey + 8, "#6FB7FF");
      }
      if ((b.dodgeT || 0) > 0 && !prefReduceMotion) {
        var dp = 1 - b.dodgeT / 10;
        ctx.save(); ctx.globalAlpha = .45 * (1 - dp);
        drawSprite(spr, whitePal(pal), ex - 26 - dp * 22, ey, es, false);
        ctx.strokeStyle = "#E9D9B6"; ctx.lineWidth = 2;
        for (var wi2 = 0; wi2 < 3; wi2++) {
          ctx.beginPath(); ctx.moveTo(ex - 8 - dp * 30, ey + eH * (.3 + wi2 * .2));
          ctx.lineTo(ex + 16 - dp * 30, ey + eH * (.3 + wi2 * .2)); ctx.stroke(); }
        ctx.restore();
      }
    }
    function foePlateColors(foe) {
      if (foe.isBoss) return { name: "#F0B7BC", bar: "#C14B54" };
      if (foe.elite) return { name: "#F2C063", bar: "#D9A441" };
      return { name: "#E9D9B6", bar: "#A34A50" };
    }
    function floatingText(txt, x, y, fill, maxW) {
      ctx.save();
      ctx.lineJoin = "round"; ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(8,9,11,.9)";
      ctx.strokeText(txt, x, y, maxW);
      ctx.fillStyle = fill;
      ctx.fillText(txt, x, y, maxW);
      ctx.restore();
    }
    function drawFoePlate(foe, cx, headY, small) {
      
      var fs = Math.min(1.9, Math.max(1, 1 / (CAM.battleScale || 1)));
      var col = foePlateColors(foe);
      var name = foeName(foe).toUpperCase() + (foe.isBoss && foe.hp <= foe.maxHp / 2
        ? (foe.key === "golem_sangue" && foe.hp <= foe.maxHp / 3 ? " · III" : " · II") : "");
      if (foe._dispHp === undefined) { foe._dispHp = foe.maxHp; foe._ghostHp = foe.maxHp; }
      if (fxNow() >= FX.heroImpactAt) {
        var dispDiff = foe.hp - foe._dispHp;
        foe._dispHp += Math.abs(dispDiff) < 0.6 ? dispDiff : dispDiff * 0.22;
        /*321-330*/
        if (foe._ghostHp < foe._dispHp) foe._ghostHp = foe._dispHp;
        else foe._ghostHp += (foe._dispHp - foe._ghostHp) * 0.045;
      }
      var hpTxt = Math.max(0, Math.round(foe._dispHp)) + "/" + foe.maxHp;
      ctx.font = "700 " + ((small ? 10 : 11) * fs) + "px Cinzel, 'Times New Roman', serif";
      var nameW = ctx.measureText(name).width;
      ctx.font = "700 " + (9 * fs) + "px 'Alegreya Sans', sans-serif";
      var hpW = ctx.measureText(hpTxt).width;
      var pw = Math.min(196, Math.max(small ? 84 : 104, nameW + 6, hpW + 58));
      var px = Math.max(4, Math.min(480 - pw - 4, cx - pw / 2));
      var nameY = Math.max(12 * fs, headY - 14 * fs);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "700 " + ((small ? 10 : 11) * fs) + "px Cinzel, 'Times New Roman', serif";
      floatingText(name, px + pw / 2, nameY, col.name, pw);
      var barW = pw - hpW - 8, barX = px, barY = nameY + 8 * fs;
      ctx.save();
      ctx.fillStyle = "rgba(8,9,11,.55)";
      ctx.fillRect(barX, barY, barW, 4);
      ctx.fillStyle = "rgba(240,220,190,0.75)";
      ctx.fillRect(barX, barY,
        Math.max(0, barW * Math.min(1, Math.max(0, foe._ghostHp) / foe.maxHp)), 4);
      ctx.fillStyle = col.bar;
      ctx.fillRect(barX, barY,
        Math.max(0, barW * Math.min(1, Math.max(0, foe._dispHp) / foe.maxHp)), 4);
      ctx.restore();
      
      var limiares = foe.key === "golem_sangue" ? [1/3, 2/3]
        : foe.isBoss ? [.5] : [];
      ctx.fillStyle = "#FFF1D0";
      limiares.forEach(function (f) { ctx.fillRect(barX + barW * f - 1, barY - 2, 2, 8); });
      ctx.strokeStyle = "rgba(8,9,11,.75)"; ctx.lineWidth = 1;
      ctx.strokeRect(barX - .5, barY - .5, barW + 1, 5);
      ctx.font = "700 " + (9 * fs) + "px 'Alegreya Sans', sans-serif";
      ctx.textAlign = "left";
      floatingText(hpTxt, barX + barW + 6, barY + 2, "#E9D9B6");
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      return nameY - 8;
    }
    
    var INTENT_STYLE = {
      attack:{cor:"#FF7A6B",marca:"corte"}, heavy:{cor:"#FF4D42",marca:"impacto"},
      defend:{cor:"#5EA8FF",marca:"escudo"}, heal:{cor:"#6FE08A",marca:"cruz"},
      cura:{cor:"#6FE08A",marca:"cruz"}, poison:{cor:"#A6E22E",marca:"gota"},
      buff:{cor:"#F2C063",marca:"sobe"}, flee:{cor:"#8FC7BC",marca:"seta"},
      fuga:{cor:"#8FC7BC",marca:"seta"}, especial:{cor:"#C792FF",marca:"faisca"},
      special:{cor:"#C792FF",marca:"faisca"}, prepare:{cor:"#C792FF",marca:"faisca"},
      avancar:{cor:"#FFB35C",marca:"seta"}, status:{cor:"#C792FF",marca:"espiral"},
      preparar:{cor:"#FFB35C",marca:"faisca"}, invocar:{cor:"#C792FF",marca:"portal"},
      sustentar:{cor:"#FF8A3D",marca:"chama"}, erguer:{cor:"#FF4D42",marca:"impacto"},
      martelo:{cor:"#FF4D42",marca:"impacto"}, carga:{cor:"#FF4D42",marca:"impacto"},
      charge:{cor:"#FF4D42",marca:"impacto"} };
    function drawIntentMark(marca, x, y, cor) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = 1.6;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      if (marca === "corte") {           
        ctx.moveTo(-4, 4); ctx.lineTo(3, -4);
        ctx.moveTo(-1, 5); ctx.lineTo(-4, 2);
      } else if (marca === "impacto") {  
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
      } else if (marca === "cruz") {
        ctx.moveTo(-1.5, -5); ctx.lineTo(1.5, -5); ctx.lineTo(1.5, -1.5);
        ctx.lineTo(5, -1.5); ctx.lineTo(5, 1.5); ctx.lineTo(1.5, 1.5);
        ctx.lineTo(1.5, 5); ctx.lineTo(-1.5, 5); ctx.lineTo(-1.5, 1.5);
        ctx.lineTo(-5, 1.5); ctx.lineTo(-5, -1.5); ctx.lineTo(-1.5, -1.5);
        ctx.closePath();
      } else if (marca === "sobe") {
        ctx.moveTo(-4, 1); ctx.lineTo(0, -3); ctx.lineTo(4, 1);
        ctx.moveTo(-4, 5); ctx.lineTo(0, 1); ctx.lineTo(4, 5);
      } else if (marca === "seta") {     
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
      } else {                           
        ctx.moveTo(0, -5); ctx.lineTo(1, -1); ctx.lineTo(5, 0);
        ctx.lineTo(1, 1); ctx.lineTo(0, 5); ctx.lineTo(-1, 1);
        ctx.lineTo(-5, 0); ctx.lineTo(-1, -1); ctx.closePath();
      }
      if (marca === "faisca" || marca === "chama" || marca === "gota" || marca === "cruz") ctx.fill();
      else ctx.stroke();
      ctx.restore();
    }
    function intentShortText(b) {
      var it = b.intent, label;
      if (it.carga) label = it.carga.restante === 0 ? "INTERROMPIDO"
        : (it.carga.nomeAtaque || "CARGA").toUpperCase();
      else label = INTENT_BADGE[it.type] || (it.label || "AGIR")
        .replace(/^Vai (usar |se |causar )?/i, "").toUpperCase();
      var m = /\(~(\d+) de dano\)/.exec(intentEstText(b));
      if (m) label += " ~" + m[1];
      if (it.carga && it.carga.restante > 0)
        label += " · cadeados " + it.carga.restante + "/" + it.carga.total;
      return label;
    }
    function drawIntentBadge(b, cx, y) {
      var st = INTENT_STYLE[b.intent.type] || INTENT_STYLE.attack;
      var label = intentShortText(b);
      var fs2 = Math.min(1.9, Math.max(1, 1 / (CAM.battleScale || 1)));
      ctx.font = "800 " + (11.5 * fs2) + "px 'Alegreya Sans', sans-serif";
      var tw = ctx.measureText(label).width;
      var total = 22 + tw, bh = 17 * fs2;
      var x = Math.max(4, Math.min(480 - total - 4, cx - total / 2));
      ctx.save();
      ctx.fillStyle = "rgba(10,8,12,.72)";
      ctx.beginPath(); ctx.roundRect(x, y - bh / 2, total, bh, bh / 2); ctx.fill();
      ctx.fillStyle = st.cor; ctx.fillRect(x, y - bh / 2 + 2, 3, bh - 4);
      ctx.restore();
      drawIntentMark(st.marca, x + 11, y, st.cor);
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      floatingText(label, x + 19, y + .5, st.cor);
      ctx.textBaseline = "alphabetic";
    }
    /*321-330*/
    var STATUS_PIP = {
      sangramento: ["#C14B54", "gota"], queimadura: ["#E07B39", "chama"],
      veneno: ["#9DBE8C", "gota"], lentidao: ["#8FC7BC", "espiral"],
      atordoamento: ["#F2C063", "faisca"], enfraquecer: ["#B7A6D9", "seta"],
      quebrar: ["#E0A458", "impacto"], congelar_dormir: ["#9FB4C7", "faisca"]
    };

    var PIP_FX = {};
    function drawStatusPips(list, cx, y, key) {
      var fs3 = Math.min(1.9, Math.max(1, 1 / (CAM.battleScale || 1)));
      var wEach = 22 * fs3, x = cx - (list.length * wEach) / 2, seen = {};
      list.forEach(function (it) {
        var st = STATUS_PIP[it.id] || ["#E9D9B6", "faisca"], cor = it.cor || st[0];
        var pk = (key || "?") + ":" + it.id, rec = PIP_FX[pk];
        if (!rec) rec = PIP_FX[pk] = { born: tick, turnos: it.turnos, pulse: -99, gone: 0 };
        if (it.turnos < rec.turnos) rec.pulse = tick; /* tick do status */
        if (it.turnos > rec.turnos) rec.born = tick; /* reaplicado */
        rec.turnos = it.turnos; rec.gone = 0; rec.x = x + 9 * fs3; rec.y = y;
        rec.cor = cor; rec.marca = it.marca || st[1]; seen[pk] = 1;
        var age = tick - rec.born, pop = prefReduceMotion ? 1
          : 1 + .55 * Math.max(0, 1 - age / 14);
        var pulse = tick - rec.pulse < 16 ? 1 - (tick - rec.pulse) / 16 : 0;
        if ((age < 20 || pulse > 0) && !prefReduceMotion) {
          ctx.save(); ctx.globalAlpha = Math.max(age < 20 ? .8 * (1 - age / 20) : 0, pulse * .8);
          ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.beginPath();
          ctx.arc(rec.x, y, (8 + (age < 20 ? age * .7 : (1 - pulse) * 10)) * fs3, 0, Math.PI * 2);
          ctx.stroke(); ctx.restore();
        }
        ctx.save(); ctx.translate(rec.x, y); ctx.scale(pop, pop); ctx.translate(-rec.x, -y);
        drawIntentMark(rec.marca, x + 6 * fs3, y, cor);
        ctx.font = "700 " + (9 * fs3) + "px 'Alegreya Sans', sans-serif";
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        floatingText(String(it.turnos), x + 12 * fs3, y + .5, pulse > 0 ? cor : "#E9D9B6");
        ctx.restore(); x += wEach;
      });
      Object.keys(PIP_FX).forEach(function (pk) {
        if (key && pk.indexOf(key + ":") !== 0) return;
        var rec = PIP_FX[pk]; if (seen[pk]) return;
        if (!rec.gone) rec.gone = tick;
        var ga = tick - rec.gone;
        if (ga > 30 || prefReduceMotion) { delete PIP_FX[pk]; return; }
        ctx.save(); ctx.globalAlpha = .85 * (1 - ga / 30);
        drawIntentMark(rec.marca, rec.x - 3 * fs3, rec.y - ga * .8, rec.cor);
        ctx.fillStyle = rec.cor;
        for (var gi2 = 0; gi2 < 5; gi2++)
          ctx.fillRect(Math.round(rec.x + (hash(gi2, 5) - .5) * 22),
            Math.round(rec.y - ga * (0.6 + hash(gi2, 9))), 2, 2);
        ctx.restore();
      });
      ctx.textBaseline = "alphabetic";
    }
    function drawStatusBody(list, cx, footY, w, h) {
      if (!list.length || prefReduceMotion) return;
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      list.forEach(function (it, li) {
        var st = STATUS_PIP[it.id]; if (!st) return;
        for (var i = 0; i < 6; i++) {
          var cyc = ((tick * (it.id === "queimadura" ? 2.6 : 1.5) + i * 31 + li * 47) % 84) / 84;
          var px = cx + (hash(i + li * 13, 3) - .5) * w * .9;
          var py = footY - cyc * h * .92, cor = st[0];
          ctx.globalAlpha = (1 - cyc) * .45 * (prefReduceFlash ? .5 : 1);
          ctx.fillStyle = i % 5 ? cor : "#FFF1D0";
          if (it.id === "veneno" || it.id === "sangramento") { /* bolha/gota sobe e estoura */
            ctx.beginPath(); ctx.arc(px, py, 2 + cyc * 3, 0, Math.PI * 2); ctx.fill();
          } else if (it.id === "queimadura") { /* chama afila */
            ctx.beginPath(); ctx.moveTo(px, py - 9 * (1 - cyc));
            ctx.lineTo(px + 3, py); ctx.lineTo(px - 3, py); ctx.closePath(); ctx.fill();
          } else if (it.id === "congelar_dormir") { /* cristal fixo cintila */
            var fy = footY - hash(i, 7) * h * .8;
            ctx.save(); ctx.translate(px, fy); ctx.rotate(Math.PI / 4);
            ctx.globalAlpha *= .5 + .5 * Math.abs(Math.sin(tick / 11 + i));
            ctx.fillRect(-3, -3, 6, 6); ctx.restore();
          } else if (it.id === "atordoamento") { /* estrelas orbitam a cabeça */
            var oa = tick / 16 + i / 9 * Math.PI * 2;
            ctx.fillRect(Math.round(cx + Math.cos(oa) * w * .34),
              Math.round(footY - h - 6 + Math.sin(oa) * 5), 3, 3);
          } else if (it.id === "enfraquecer" || it.id === "lentidao") { /* chevrons descem */
            var dy2 = footY - h + cyc * h * .8;
            ctx.fillRect(Math.round(px), Math.round(dy2), 7, 2);
            ctx.fillRect(Math.round(px + 2), Math.round(dy2 + 3), 3, 2);
          } else { /* quebrar: lascas caem */
            ctx.fillRect(Math.round(px), Math.round(footY - h * .7 + cyc * h * .7), 3, 3);
          }
        }
      });
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function statusListOf(holder) {
      var out = [];
      ((holder && holder.efeitosOrdem) || []).forEach(function (id) {
        if (holder.efeitos && holder.efeitos[id] > 0)
          out.push({ id: id, turnos: holder.efeitos[id] });
      });
      return out;
    }
    function drawBattleHud(b) {
      b = b || S.battle; if (!b) return;
      var g = battleEnemyGeom(b);
      
      var hasBadge = foeVisible(b) && b.intent && INTENT_BADGE[b.intent.type];
      var plateHeadY = g.ey - (hasBadge ? 18 : 0);
      if (foeVisible(b)) drawFoePlate(b, g.ecx + (b.eLunge || 0), plateHeadY, false);
      if (hasBadge) drawIntentBadge(b, g.ecx + (b.eLunge || 0), Math.max(30, g.ey - 9));
      if (foeVisible(b)) drawStatusBody(statusListOf(b), g.ecx + (b.eLunge || 0), 206, g.ew, g.eH);
      var foePips = foeVisible(b) ? statusListOf(b) : [];
      if (foeVisible(b) && b.enemyGuardTurns > 0) foePips.push({ id: "guarda", turnos: b.enemyGuardTurns,
        cor: "#9FB4C7", marca: "escudo" });
      drawStatusPips(foePips, g.ecx + (b.eLunge || 0), 220, "foe");
      var heroPips = statusListOf(b.heroStatus);
      if (b.stance > 0 || b.heroDefending || (b.shieldT || 0) > 0)
        heroPips.push({ id: "postura", turnos: Math.max(1, b.stance || 1),
          cor: "#C9A66B", marca: "escudo" });
      drawStatusBody(statusListOf(b.heroStatus), 92 + (b.pLunge || 0), 300, 76, 82);
      if (S.hp > 0 && S.hp <= effMaxHp() * .25 && !prefReduceMotion) {
        ctx.save(); ctx.globalAlpha = (prefReduceFlash ? .18 : .32) *
          (.6 + .4 * Math.sin(tick / 9)); ctx.strokeStyle = "#C1273B"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(92 + (b.pLunge || 0), 258, 52, 60, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
      drawStatusPips(heroPips, 92 + (b.pLunge || 0), 208, "hero");
      var targetMark = function (cx, y) {
        ctx.fillStyle = "#F2C063"; ctx.beginPath();
        ctx.moveTo(cx, y - 7); ctx.lineTo(cx + 6, y); ctx.lineTo(cx, y + 7);
        ctx.lineTo(cx - 6, y); ctx.closePath(); ctx.fill(); };
      (b.allies || []).forEach(function (ally, ai) {
        if (ally.hp <= 0) return;
        var ag = allyGeom(ally, ai, b);
        var hasB = ally.intent && INTENT_BADGE[ally.intent.type];
        drawFoePlate(ally, ag.acx, ag.aey - (hasB ? 16 : 0) - ai % 2 * 20, true);
        if (hasB) drawIntentBadge(ally, ag.acx, Math.max(30, ag.aey - 8));
        drawStatusBody(statusListOf(ally), ag.acx, 206, ag.aw, ag.ah);
        var allyPips = statusListOf(ally); if (ally.enemyGuardTurns > 0) allyPips.push({id:"guarda",turnos:ally.enemyGuardTurns,cor:"#9FB4C7",marca:"escudo"}); drawStatusPips(allyPips, ag.acx, 220, "ally" + ai);
        if (targetFoe(b) === ally) targetMark(ag.acx, 226);
      });
      if (targetFoe(b) === b && (b.allies || []).length)
        targetMark(g.ecx + (b.eLunge || 0), 226);
    }

