    /* ---------- Iluminação (compositor Canvas 2D, sem WebGL) ----------
       Reutiliza o ciclo dia/entardecer/noite existente (S.steps),
       com curvas interpoladas de cor e intensidade. As luzes de
       janela/tocha/objeto furam a tintura (destination-out) e
       somam um brilho quente (lighter). A sombra nunca bloqueia a
       leitura: teto de escuridão na superfície e uma luz discreta
       acompanha o herói à noite e na Cripta. HUD é DOM: sem tintura.
       Limite de 8–16 luzes visíveis (6 na qualidade baixa). */
    var lightCanvas = document.createElement("canvas");
    var lightCtx = lightCanvas.getContext("2d");
    function lerp(a, b, t) { return a + (b - a) * t; }
    var DARK_CACHE = { key: "", val: null };
    function darknessAt() {
      var dkey = S.mapId + ":" + (typeof clockNow === "function" ? clockNow() : (S.steps || 0) * 2) + ":" + S.py;
      if (DARK_CACHE.key === dkey) return DARK_CACHE.val;
      var val = darknessCompute();
      DARK_CACHE.key = dkey; DARK_CACHE.val = val;
      return val;
    }
    /* Mistura carmesim da Lua Sangrenta sobre a tintura do momento.
       Fora do refúgio a noite vira vermelha sem apagar a leitura —
       mesmo teto de escuridão da noite comum, luzes e trilha dourada
       por cima. No entardecer do evento o céu já avermelha (aviso
       visual). O fator cai ao entrar na faixa da vila. Devolve null
       quando não há evento ou o herói está em refúgio pleno. */
    function luaTintMix(c) {
      var lua = AldenorCore.luaStatusOf(S.luaSangrenta, (typeof clockNow === "function" ? clockNow() : (S.steps || 0) * 2));
      if (!lua.aviso && !lua.ativa) return null;
      /* r143: exposição ao sair do refúgio em 6 tiles (era 3: cada
         passo mudava 1/3 do vermelho — fundo instável andando). */
      var exposicao = (S.mapId === FAROL_MAP_ID || S.mapId === GALERIA_MAP_ID) ? 0.12
        : S.mapId === "vila"
        ? Math.max(0, Math.min(1, (12 - S.py) / 6))
        : (S.mapId === "costa_do_naufragio" && S.py >= 14)
          ? Math.max(0, Math.min(1, (S.px - 3) / 6)) : 1; // r181 acampamento refúgio, saída gradual
      var forca = lua.ativa
        ? Math.min(1, (c - 190) / 20) * (c > 276 ? (300 - c) / 24 : 1)
        : ((c - 140) / 50) * 0.9;
      var mistura = Math.max(0, Math.min(1, exposicao * forca));
      if (mistura <= 0) return null;
      return { mistura: mistura,
        alvo: lua.ativa ? { a: 0.42, r: 138, g: 16, b: 28 }
                        : { a: 0.26, r: 160, g: 44, b: 36 } };
    }
    function darknessCompute() {
      if (S.mapId === "cripta") return { a: 0.52, r: 26, g: 22, b: 54 };
      if (S.mapId === MINAS_MAP_ID) return { a: 0.34, r: 40, g: 26, b: 24 };
      if (S.mapId === CORACAO_MAP_ID) return { a: 0.46, r: 36, g: 24, b: 26 };
      if (S.mapId === FAROL_MAP_ID) return { a: 0.18, r: 60, g: 44, b: 30 }; // leva194 interior refúgio
      if (S.mapId === GALERIA_MAP_ID) return { a: 0.30, r: 24, g: 44, b: 52 };
      var c = (typeof clockNow === "function" ? clockNow() : (S.steps || 0) * 2) % 300; // mesmo ciclo de phase(): Dia<140, Entardecer<190, Noite (r141)
      var a, r, g, b;
      if (c < 110) { a = 0; r = 201; g = 120; b = 60; }
      else if (c < 160) { var t1 = (c - 110) / 50; a = lerp(0, 0.17, t1); r = 201; g = 120; b = 60; }
      else if (c < 200) { var t2 = (c - 160) / 40; a = lerp(0.17, 0.35, t2); r = lerp(201, 36, t2); g = lerp(120, 48, t2); b = lerp(60, 92, t2); }
      else if (c < 276) { var t3 = (c - 200) / 76; a = lerp(0.35, 0.44, t3); r = 30; g = 42; b = 88; }
      else { var t4 = (c - 276) / 24; a = lerp(0.44, 0.05, t4); r = lerp(30, 201, t4); g = lerp(42, 140, t4); b = lerp(88, 80, t4); }
      var luaMix = luaTintMix(c);
      if (luaMix) {
        a = lerp(a, luaMix.alvo.a, luaMix.mistura);
        r = lerp(r, luaMix.alvo.r, luaMix.mistura);
        g = lerp(g, luaMix.alvo.g, luaMix.mistura);
        b = lerp(b, luaMix.alvo.b, luaMix.mistura);
      }
      return { a: a, r: Math.round(r), g: Math.round(g), b: Math.round(b) };
    }
    /* Tochas da Cripta: parede com piso abaixo, espaçadas e
       determinísticas por coordenada (mesma regra no desenho). */
    var TORCH_TILES = (function () {
      var out = [];
      for (var y = 0; y < ROWS - 1; y++) for (var x = 1; x < COLS - 1; x++) {
        if (MAP2[y][x] !== "C" || MAP2[y + 1][x] !== "c") continue;
        if (hash2(x, y, 7) < 0.62) continue;
        var ok = true;
        for (var i = 0; i < out.length; i++)
          if (Math.abs(out[i].x - x) + Math.abs(out[i].y - y) < 5) { ok = false; break; }
        if (ok) out.push({ x: x, y: y });
      }
      return out;
    })();
    function isTorchTile(x, y) {
      for (var i = 0; i < TORCH_TILES.length; i++)
        if (TORCH_TILES[i].x === x && TORCH_TILES[i].y === y) return true;
      return false;
    }
    function chimneyPos(h) { return { x: h.x * TILE + 38, y: h.y * TILE - 2 }; }
    /* Brilho radial pré-renderizado por cor: a iluminação copia o
       sprite em vez de criar gradientes por luz, por quadro. */
    var GLOW_SPRITES = {}, CUT_SPRITE = null;
    function glowSprite(color) {
      var cv = GLOW_SPRITES[color];
      if (cv) return cv;
      cv = document.createElement("canvas"); cv.width = cv.height = 128;
      var gg = cv.getContext("2d");
      var gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(" + color + ",1)");
      gr.addColorStop(1, "rgba(" + color + ",0)");
      gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
      GLOW_SPRITES[color] = cv;
      return cv;
    }
    function cutSprite() { // recorte destination-out com a mesma curva de antes
      if (CUT_SPRITE) return CUT_SPRITE;
      var cv = document.createElement("canvas"); cv.width = cv.height = 128;
      var gg = cv.getContext("2d");
      var gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(0,0,0,1)");
      gr.addColorStop(0.55, "rgba(0,0,0,0.45)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128);
      CUT_SPRITE = cv;
      return cv;
    }
    function drawGlow(x, y, r, color, alpha) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
    }
    var CANDLE_TILES = (function () {
      var out = [];
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++)
        if (MAP2[y][x] === "c" && hash2(x, y, 11) > 0.9) out.push({ x: x, y: y });
      return out;
    })();
    var LIGHT_POOL = [], LIGHTS_OUT = [];
    function collectLights(dark) {
      var lights = LIGHTS_OUT;
      lights.length = 0;
      function add(x, y, r, color, intensity) {
        if (!rectVisible(x, y, 1, 1, r)) return;
        var L = LIGHT_POOL[lights.length] || (LIGHT_POOL[lights.length] = {});
        L.x = x; L.y = y; L.r = r; L.color = color; L.i = intensity;
        lights.push(L);
      }
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
        var MM = curMap();
        for (var ly = 0; ly < ROWS; ly++) for (var lx = 0; lx < COLS; lx++) {
          var lt = MM[ly][lx];
          if (lt === "F") add(lx * TILE + 8, ly * TILE + 8, 46, "255,130,50", 0.9);
          else if (lt === "o") add(lx * TILE + 8, ly * TILE + 10, 26, "255,110,50", 0.55);
          else if (lt === "P") add(lx * TILE + 8, ly * TILE + 8, 30, "255,200,110", 0.6);
        }
      } else if (S.mapId === "cripta") {
        TORCH_TILES.forEach(function (t) {
          add(t.x * TILE + 8, t.y * TILE + 12, 44, "255,150,60", 0.95);
        });
        CANDLE_TILES.forEach(function (ct) {
          add(ct.x * TILE + 8, ct.y * TILE + 10, 20, "255,190,90", 0.55);
        });
        if (!S.kingDead) add(KING_POS.x * TILE + 8, KING_POS.y * TILE + 8, 30, "150,120,255", 0.5);
        add(CRYPT_CHEST.x * TILE + 8, CRYPT_CHEST.y * TILE + 8, 22, "255,200,100", 0.45);
        add(15 * TILE + 8, 18 * TILE + 4, 34, "255,220,160", 0.7); // luz da escada
      } else if (S.mapId === FAROL_MAP_ID) { // r161 fonte fixa: lanterna
        add(FAROL_POINTS.lanterna_farol.x * TILE + 8, FAROL_POINTS.lanterna_farol.y * TILE + 6, 42, "255,220,150", 0.75);
        add(15 * TILE + 8, 18 * TILE + 4, 26, "255,200,110", 0.5);
      } else if (S.mapId === GALERIA_MAP_ID) { // r173 fonte fixa: tocha
        add(GALERIA_POINTS.tocha_galeria.x * TILE + 8, GALERIA_POINTS.tocha_galeria.y * TILE + 6, 40, "255,190,110", 0.7);
        add(15 * TILE + 8, 18 * TILE + 4, 26, "255,200,110", 0.5);
      } else if (S.mapId === COSTA_MAP_ID) {
        /* r154: legado não vaza luz das casas da Vila p/ a Costa */
        var lampC = Math.max(0, Math.min(1, dark.a / 0.3));
        if (lampC > 0.03) {
          add(5 * TILE + 8, 16 * TILE + 8, 36, "255,130,50", 0.35 + 0.55 * lampC);
          add(24 * TILE + 14, 14 * TILE + 6, 24, "255,200,110", 0.55 * lampC);
          add(COSTA_POINTS.escada.x * TILE + 8, COSTA_POINTS.escada.y * TILE + 4, 30, "255,220,160", 0.6 * lampC);
          add(2 * TILE + 8, 18 * TILE + 8, 30, "255,200,110", 0.55 * lampC);
          add(COSTA_POINTS.placa.x * TILE + 8, COSTA_POINTS.placa.y * TILE + 4, 22, "255,200,110", 0.45 * lampC);
        }
      } else {
        var lamp = Math.max(0, Math.min(1, dark.a / 0.3)); // janelas acendem com a escuridão
        HOUSES.forEach(function (h) {
          if (lamp > 0.03) {
            add(h.x * TILE + 8, h.y * TILE + 23, 30, "255,190,90", 0.8 * lamp);
            add(h.x * TILE + 39, h.y * TILE + 23, 30, "255,190,90", 0.8 * lamp);
          }
          if (h.shop) add(h.x * TILE + 24, h.y * TILE + 22, 36, "255,130,50", 0.35 + 0.55 * lamp); // forja
        });
        if (lamp > 0.03) {
          add(CRYPT_DOOR.x * TILE + 8, CRYPT_DOOR.y * TILE + 8, 26, "170,150,255", 0.55 * lamp);
          add(10 * TILE + 8, 14 * TILE + 4, 24, "255,200,110", 0.6 * lamp); // lamparina do poço
          NPCS.forEach(function (n) {
            if (n.id === "anciao") add(n.x * TILE + 14, n.y * TILE + 6, 22, "255,210,130", 0.55 * lamp);
          });
          MUSHROOMS.forEach(function (m, i) {
            if (!S.mushTaken[i]) add(m.x * TILE + 8, m.y * TILE + 8, 18, "150,220,170", 0.5 * lamp);
          });
        }
        add(15 * TILE + 8, 2 * TILE + 12, 40, "255,110,50", 0.3 + 0.6 * lamp); // brasas do portão
      }
      if (dark.a > 0.06) add(S.px * TILE + 8, S.py * TILE + 8, (S.mapId === "cripta" || S.mapId === CORACAO_MAP_ID) ? 40 : 34, "255,215,150", 0.75);
      var cap = lowQuality() ? 6 : 16;
      if (lights.length > cap) {
        var cx = CAM.rx + CAM.viewW / 2, cy = CAM.ry + CAM.viewH / 2;
        lights.sort(function (p, q) {
          return ((p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy)) -
                 ((q.x - cx) * (q.x - cx) + (q.y - cy) * (q.y - cy));
        });
        lights.length = cap;
      }
      return lights;
    }
    function drawLighting() {
      var dark = darknessAt();
      if (dark.a <= 0.012) return;
      var vw = Math.max(1, Math.round(CAM.viewW)), vh = Math.max(1, Math.round(CAM.viewH));
      var lights = collectLights(dark);
      try {
        if (lightCanvas.width !== vw || lightCanvas.height !== vh) {
          lightCanvas.width = vw; lightCanvas.height = vh;
        }
        var g = lightCtx;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = "source-over";
        g.clearRect(0, 0, vw, vh);
        g.fillStyle = "rgba(" + dark.r + "," + dark.g + "," + dark.b + "," + dark.a + ")";
        g.fillRect(0, 0, vw, vh);
        g.globalCompositeOperation = "destination-out";
        var cut = cutSprite();
        for (var li = 0; li < lights.length; li++) {
          var L = lights[li];
          g.globalAlpha = Math.min(1, L.i);
          g.drawImage(cut, L.x - CAM.rx - L.r, L.y - CAM.ry - L.r, L.r * 2, L.r * 2);
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
        ctx.drawImage(lightCanvas, CAM.rx, CAM.ry);
        if (!lowQuality()) { // brilho quente aditivo (luzes secundárias)
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (var gi = 0; gi < lights.length; gi++) {
            var GL = lights[gi];
            drawGlow(GL.x, GL.y, GL.r * 0.8, GL.color, 0.13 * GL.i);
          }
          ctx.restore();
        }
      } catch (e) { // fallback: tintura + círculos simples
        ctx.fillStyle = "rgba(" + dark.r + "," + dark.g + "," + dark.b + "," + dark.a + ")";
        ctx.fillRect(CAM.rx, CAM.ry, CAM.viewW, CAM.viewH);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        lights.forEach(function (L) {
          ctx.fillStyle = "rgba(" + L.color + ",0.10)";
          ctx.beginPath(); ctx.arc(L.x, L.y, L.r * 0.7, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      }
    }

    /* ---------- Partículas ambientais (pool simples) ----------
       Folhas, fumaça, poeira, vaga-lumes, brasas, névoa e
       gotejamento por região. Limites: 48 visíveis no mobile,
       96 no desktop; qualidade baixa e Reduzir Movimento removem
       as decorativas. Nenhuma nasce fora da câmera. */
    var AMB = { parts: [], pool: [], lastPx: null, lastPy: null, lastMoveTick: -999, lastMapId: null };
    function ambientCap() {
      if (prefReduceMotion || lowQuality()) return 0;
      return (CAM.cssW && CAM.cssW < 700) ? 48 : 96;
    }
    function ambSpawn(type, x, y) {
      if (AMB.parts.length >= ambientCap()) return;
      var p = AMB.pool.pop() || {};
      p.type = type; p.x = x; p.y = y; p.vx = 0; p.vy = 0;
      p.life = 0; p.maxLife = 240; p.seed = vrnd() * 10;
      if (type === "folha") { p.vx = 0.12 + vrnd() * 0.2; p.vy = 0.22 + vrnd() * 0.2; p.maxLife = 300; }
      if (type === "fumaca") { p.vx = 0.05 + vrnd() * 0.08; p.vy = -0.28 - vrnd() * 0.15; p.maxLife = 150; }
      if (type === "poeira") { p.vx = 0.06 + vrnd() * 0.1; p.vy = -0.02 + vrnd() * 0.05; p.maxLife = 360; }
      if (type === "vagalume") { p.vx = (vrnd() - 0.5) * 0.16; p.vy = (vrnd() - 0.5) * 0.12; p.maxLife = 420; }
      if (type === "brasa") { p.vx = (vrnd() - 0.5) * 0.14; p.vy = -0.3 - vrnd() * 0.3; p.maxLife = 130; }
      if (type === "brasa_carmesim") { p.vx = (vrnd() - 0.5) * 0.1; p.vy = -0.22 - vrnd() * 0.22; p.maxLife = 190; }
      if (type === "nevoa") { p.vx = 0.05 + vrnd() * 0.06; p.vy = 0; p.maxLife = 520; }
      if (type === "nevoa_carmesim") { p.vx = 0.04 + vrnd() * 0.05; p.vy = 0; p.maxLife = 560; }
      if (type === "gota") { p.vy = 1.6; p.maxLife = 26; }
      AMB.parts.push(p);
    }
    var AMB_POS = { x: 0, y: 0 };
    function ambRandomInView() {
      AMB_POS.x = CAM.rx + vrnd() * CAM.viewW;
      AMB_POS.y = CAM.ry + vrnd() * CAM.viewH;
      return AMB_POS;
    }
    function updateAmbient() {
      // movimento do herói (só observação visual: quadro de caminhada
      // e grama reagindo à passagem; a lógica de andar não muda)
      if (AMB.lastPx !== S.px || AMB.lastPy !== S.py || AMB.lastMapId !== S.mapId) {
        var teleported = AMB.lastMapId !== S.mapId ||
          Math.abs(S.px - (AMB.lastPx || 0)) > 2 || Math.abs(S.py - (AMB.lastPy || 0)) > 2;
        AMB.lastPx = S.px; AMB.lastPy = S.py; AMB.lastMapId = S.mapId;
        if (!teleported && S.mode === "explore") {
          AMB.lastMoveTick = tick;
          var t = tileAt(S.px, S.py);
          if ((t === "f" || t === ".") && ambientCap() > 0)
            for (var gi = 0; gi < 3; gi++)
              ambSpawn("folha", S.px * TILE + 3 + vrnd() * 10, S.py * TILE + 12 + vrnd() * 3);
        }
      }
      if (S.battle) return; // ambiente da exploração pausa na batalha
      var cap = ambientCap();
      var i, p;
      for (i = AMB.parts.length - 1; i >= 0; i--) {
        p = AMB.parts[i]; p.life++;
        p.x += p.vx + Math.sin((tick + p.seed * 40) / 22) * (p.type === "folha" ? 0.22 : 0.03);
        p.y += p.vy;
        if (p.type === "vagalume") p.y += Math.sin((tick + p.seed * 60) / 30) * 0.08;
        if (p.life >= p.maxLife || !rectVisible(p.x, p.y, 2, 2, 40)) {
          AMB.parts[i] = AMB.parts[AMB.parts.length - 1];
          AMB.parts.pop(); AMB.pool.push(p);
        }
      }
      if (!cap || S.mode === "title" || S.mode === "end") return;
      var region = biomeAt(
        Math.max(0, Math.min(COLS - 1, Math.floor((CAM.rx + CAM.viewW / 2) / TILE))),
        Math.max(0, Math.min(ROWS - 1, Math.floor((CAM.ry + CAM.viewH / 2) / TILE))));
      var dark = darknessAt().a;
      var pos;
      if (region === "floresta") {
        if (vrnd() < 0.10) { pos = ambRandomInView(); ambSpawn("folha", pos.x, CAM.ry - 2); }
        if (dark > 0.12 && vrnd() < 0.06) { pos = ambRandomInView(); ambSpawn("vagalume", pos.x, pos.y); }
      } else if (region === "vila") {
        if (dark < 0.2 && vrnd() < 0.05) { pos = ambRandomInView(); ambSpawn("poeira", pos.x, pos.y); }
        HOUSES.forEach(function (h) {
          var cp = chimneyPos(h);
          if (rectVisible(cp.x, cp.y, 4, 4, 8) && tick % 16 === 0) ambSpawn("fumaca", cp.x, cp.y);
        });
      } else if (region === "lago") {
        if (dark > 0.1 && vrnd() < 0.07) { pos = ambRandomInView(); ambSpawn("vagalume", pos.x, pos.y); }
        if (vrnd() < 0.012) { pos = ambRandomInView(); ambSpawn("nevoa", CAM.rx - 20, pos.y); }
      } else if (region === "fortaleza") {
        if (vrnd() < 0.16) ambSpawn("brasa", 15 * TILE + vrnd() * 32, 3 * TILE + vrnd() * 8);
      } else if (region === "minas" || region === "coracao" || region === "galeria") {
        // r173 tabela ambiente região×fase: Minas poeira/brasa rara,
        // Coração brasa/névoa quente contida, Galeria gota/névoa fria.
        // Cap 48/96 intacto (ambSpawn), Lua não dobra (guarda abaixo).
        if (!luaExposta()) {
          var ambTab = { minas: ["poeira", 0.05, "brasa", 0.012],
            coracao: ["brasa", 0.07, "nevoa", 0.010],
            galeria: ["gota", 0.06, "nevoa", 0.012] }[region];
          if (vrnd() < ambTab[1]) { pos = ambRandomInView(); ambSpawn(ambTab[0], pos.x, pos.y); }
          if (vrnd() < ambTab[3]) { pos = ambRandomInView(); ambSpawn(ambTab[2], pos.x, pos.y); }
        }
      } else if (region === "cripta") {
        if (vrnd() < 0.014) { pos = ambRandomInView(); ambSpawn("nevoa", CAM.rx - 20, pos.y); }
        if (vrnd() < 0.05) { pos = ambRandomInView(); ambSpawn("gota", pos.x, pos.y - 14); }
      }
      if (luaExposta() && vrnd() < 0.20) { // r144: brasas subindo mais presentes
        pos = ambRandomInView(); ambSpawn("brasa_carmesim", pos.x, CAM.ry + CAM.viewH - 2);
      }
      // weather/fog da seleção PixelFX: névoa baixa avermelhada,
      // só fora do refúgio (luaExposta) e rala para não esconder tile/trilha
      if (luaExposta() && vrnd() < 0.016) {
        pos = ambRandomInView(); ambSpawn("nevoa_carmesim", CAM.rx - 24, pos.y);
      }
      // forja: brasas discretas perto do Borin quando visível
      if (S.mapId === "vila" && rectVisible(17 * TILE, 17 * TILE, 16, 16, 8) && vrnd() < 0.05)
        ambSpawn("brasa", 17 * TILE + 6 + vrnd() * 6, 17 * TILE + 8);
    }
    function drawAmbient(layer) {
      if (!AMB.parts.length) return;
      for (var i = 0; i < AMB.parts.length; i++) {
        var p = AMB.parts[i];
        var over = p.type === "vagalume" || p.type === "brasa" || p.type === "brasa_carmesim" || p.type === "nevoa" || p.type === "nevoa_carmesim";
        if ((layer === "over") !== over) continue;
        if (!rectVisible(p.x, p.y, 4, 4, 48)) continue;
        var fade = Math.min(1, p.life / 30, (p.maxLife - p.life) / 40);
        if (fade <= 0) continue;
        if (p.type === "folha") {
          ctx.globalAlpha = 0.75 * fade;
          ctx.fillStyle = p.seed > 6 ? "#93A478" : (p.seed > 3 ? "#557653" : "#C9A66B");
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
        } else if (p.type === "fumaca") {
          ctx.globalAlpha = 0.16 * fade;
          ctx.fillStyle = "#C7CDD6";
          var r = 2 + p.life / 28;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === "poeira") {
          ctx.globalAlpha = 0.5 * fade;
          ctx.fillStyle = "#E9D9B6";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        } else if (p.type === "vagalume") {
          var pulse = prefReduceFlash ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin((tick + p.seed * 80) / 26));
          ctx.globalAlpha = pulse * fade;
          ctx.fillStyle = "#F2E39A";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
          ctx.globalAlpha = 0.18 * pulse * fade;
          ctx.beginPath(); ctx.arc(p.x + 1, p.y + 1, 4, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === "brasa") {
          ctx.globalAlpha = (prefReduceFlash ? 0.8 : 0.55 + 0.45 * Math.sin(tick / 3 + p.seed * 9)) * fade;
          ctx.fillStyle = p.seed > 5 ? "#E07B39" : "#F2C063";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2);
        } else if (p.type === "brasa_carmesim") {
          ctx.globalAlpha = (prefReduceFlash ? 0.75 : 0.5 + 0.4 * Math.sin(tick / 4 + p.seed * 9)) * fade;
          ctx.fillStyle = p.seed > 5 ? "#C1273B" : "#E33F2E";
          if (p.seed > 8) { // brasa maior com halo (profundidade)
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
            ctx.globalAlpha *= 0.25;
            ctx.beginPath(); ctx.arc(p.x + 1, p.y + 1, 4, 0, Math.PI * 2); ctx.fill();
          } else ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 2);
        } else if (p.type === "nevoa_carmesim") {
          ctx.globalAlpha = 0.07 * fade;
          ctx.fillStyle = "#A63A44";
          ctx.beginPath(); ctx.ellipse(p.x, p.y, 38, 6, 0, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === "nevoa") {
          ctx.globalAlpha = 0.055 * fade;
          ctx.fillStyle = S.mapId === "cripta" ? "#B7A6D9" : "#D8E4E8";
          ctx.beginPath(); ctx.ellipse(p.x, p.y, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === "gota") {
          ctx.globalAlpha = 0.7 * fade;
          ctx.fillStyle = "#9FB4C7";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 3);
        }
      }
      ctx.globalAlpha = 1;
    }
    try {
      window.__ALDENOR_VISUAL__ = {
        biomeAt: biomeAt, darknessAt: darknessAt, collectLights: collectLights,
        ambient: AMB, ambientCap: ambientCap, lowQuality: lowQuality,
        torches: TORCH_TILES.length
      };
    } catch (e) {}

    function drawSpriteCtx(g, map, pal, dx, dy, scale, flip) {
      for (var r = 0; r < map.length; r++) {
        var row = map[r];
        for (var c = 0; c < row.length; c++) {
          var col = pal[row[c]];
          if (!col) continue;
          var xx = flip ? dx + (row.length - 1 - c) * scale : dx + c * scale;
          g.fillStyle = col;
          g.fillRect(xx, dy + r * scale, scale, scale);
        }
      }
    }
    /* Cache de sprites: cada mapa+paleta+escala+flip é rasterizado
       uma única vez num offscreen; o quadro quente só faz drawImage.
       Antes: ~150 fillRect por sprite, por quadro (herói, NPCs e,
       na batalha, inimigo em escala 5–7). */
    /* Contorno sel-out (Etapa 2A): cada célula de borda projeta, nas
       casas vazias vizinhas, o tom escuro e frio do próprio material
       — nunca preto puro. Só atores passam por spriteCanvas (herói,
       NPCs, inimigos); cenário não ganha contorno e o olho acha quem
       importa. O canvas ganha 1 célula de margem por lado. */
    var OUTLINE_CACHE = {};
    function outlineColor(col) {
      var hit = OUTLINE_CACHE[col];
      if (hit) return hit;
      var m = /^#([0-9a-f]{6})$/i.exec(col || "");
      if (!m) return (OUTLINE_CACHE[col] = "#1c2430");
      var n = parseInt(m[1], 16);
      var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      // escurece 62% e gira o matiz para o frio (sombra recebe o céu)
      r = Math.round(r * 0.38); g = Math.round(g * 0.40);
      b = Math.round(Math.min(255, b * 0.48 + 14));
      var out = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
      return (OUTLINE_CACHE[col] = out);
    }
    function drawSpriteOutline(g, map, pal, scale, flip) {
      var H = map.length, W = map[0].length;
      for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) {
        var col = pal[map[r][c]];
        if (!col) continue;
        var oc = outlineColor(col);
        var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        for (var d = 0; d < 4; d++) {
          var nr = r + dirs[d][1], nc = c + dirs[d][0];
          var filled = nr >= 0 && nr < H && nc >= 0 && nc < W && pal[map[nr][nc]];
          if (filled) continue;
          var cc = flip ? (W - 1 - nc) : nc;
          g.fillStyle = oc;
          g.fillRect((cc + 1) * scale, (nr + 1) * scale, scale, scale);
        }
      }
    }
    var spriteCache = new WeakMap();
    function spriteCanvas(map, pal, scale, flip) {
      var byPal = spriteCache.get(map);
      if (!byPal) { byPal = new WeakMap(); spriteCache.set(map, byPal); }
      var byKey = byPal.get(pal);
      if (!byKey) { byKey = {}; byPal.set(pal, byKey); }
      var key = scale + (flip ? "f" : "n");
      var cv = byKey[key];
      if (!cv) {
        cv = document.createElement("canvas");
        cv.width = (map[0].length + 2) * scale;
        cv.height = (map.length + 2) * scale;
        var g = cv.getContext("2d");
        drawSpriteOutline(g, map, pal, scale, flip);
        drawSpriteCtx(g, map, pal, scale, scale, scale, flip);
        byKey[key] = cv;
      }
      return cv;
    }
    function drawSprite(map, pal, dx, dy, scale, flip) {
      ctx.drawImage(spriteCanvas(map, pal, scale, flip), dx - scale, dy - scale);
    }
    /* Última linha com conteúdo: âncora no chão por sprite, para
       aranha/salamandra/caranguejo não flutuarem sobre a sombra. */
    var anchorCache = new WeakMap();
    function spriteAnchorY(map) {
      var hit = anchorCache.get(map);
      if (hit !== undefined) return hit;
      var last = map.length - 1;
      while (last > 0 && !/[A-Za-z]/.test(map[last])) last--;
      anchorCache.set(map, last);
      return last;
    }
    /* Sprite do herói com a aparência escolhida: camadas (cabelo,
       traje, acessório) + paleta (pele, olhos, cores) aplicadas uma
       vez por combinação e reutilizadas — o quadro quente continua
       sendo um único drawImage, como nos demais sprites. */
    var heroSpriteCache = {};
    function heroSprite(name, map, orient) {
      var AP = window.AldenorAppearance;
      var app = AP.sanitize(S && S.appearance);
      var k = AP.key(app) + ":" + name;
      var hit = heroSpriteCache[k];
      if (!hit) {
        /* aparência × (3 orientações × 8 poses + batalha) */
        if (Object.keys(heroSpriteCache).length > 160) heroSpriteCache = {};
        hit = { map: AP.transform(map, orient, app), pal: AP.heroPalette(app, PAL) };
        heroSpriteCache[k] = hit;
      }
      return hit;
    }
    var whitePalCache = new WeakMap();
    function whitePal(pal) { // clarão de impacto sem alocar paleta por quadro
      var wp = whitePalCache.get(pal);
      if (!wp) {
        wp = {}; Object.keys(pal).forEach(function (k) { wp[k] = "#ffffff"; });
        whitePalCache.set(pal, wp);
      }
      return wp;
    }
    /* Cache genérico de entidade estática (casa, prop, decoração):
       desenha uma vez no offscreen e copia por quadro. Bits animados
       (chama, brilho, bandeira) ficam fora, desenhados por cima. */
    var entCache = new Map();
    function cachedEnt(key, w, h, ox, oy, drawFn) {
      var cv = entCache.get(key);
      if (!cv) {
        if (entCache.size > 320) entCache.clear();
        cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        var main = ctx; ctx = cv.getContext("2d");
        try { ctx.translate(-ox, -oy); drawFn(); } finally { ctx = main; }
        entCache.set(key, cv);
      }
      ctx.drawImage(cv, ox, oy);
    }
    /* Flash local sobre entidade em cache: cópia branca recortada
       pela silhueta (source-in), com a opacidade do perfil. */
    var entFlashCanvas = null;
    function drawEntFlash(key, w, h, ox, oy, alpha) {
      var cv = entCache.get(key);
      if (!cv) return;
      if (!entFlashCanvas) entFlashCanvas = document.createElement("canvas");
      if (entFlashCanvas.width !== w || entFlashCanvas.height !== h) {
        entFlashCanvas.width = w; entFlashCanvas.height = h;
      }
      var g = entFlashCanvas.getContext("2d");
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, w, h);
      g.drawImage(cv, 0, 0);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
      ctx.globalAlpha = alpha;
      ctx.drawImage(entFlashCanvas, ox, oy);
      ctx.globalAlpha = 1;
    }
    /* Ícone de slot/consumível num canvas DOM. rarityIdx null =
       silhueta de slot vazio (forma legível, sem cor de item). */
    function paintIcon(cv, iconId, rarityIdx) {
      if (!cv || !cv.getContext) return;
      var g = cv.getContext("2d");
      var luaKey = typeof iconId === "string" && iconId.indexOf("lua:") === 0
        ? iconId.slice(4) : null;
      var map = (luaKey && LUA_ICONS[luaKey]) || SLOT_ICONS[iconId] || SLOT_ICONS.espada;
      var dim = map[0].length;
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = false;
      var scale = Math.max(1, Math.floor(Math.min(cv.width, cv.height) / dim));
      var ox = Math.round((cv.width - dim * scale) / 2), oy = Math.round((cv.height - dim * scale) / 2);
      var pal;
      if (rarityIdx === null || rarityIdx === undefined) {
        pal = {};
        Object.keys(PAL).forEach(function (k) { pal[k] = "#3E5468"; });
      } else if (luaKey) {
        pal = Object.assign({}, PAL, LUA_PAL);
      } else {
        pal = Object.assign({}, PAL, { T: RARITY_GEM[rarityIdx] || PAL.T });
      }
      drawSpriteCtx(g, map, pal, ox, oy, scale, false);
    }
    /* Retrato de diálogo a partir do sprite real do personagem. */
    function portraitFor(who) {
      if (who === "Ancião Eldrin") return { spr: ELDER, pal: PAL };
      if (who === "Lia, a aldeã") return { spr: LIA_SPR, pal: Object.assign({}, PAL, { A: "#a05a2c" }) };
      if (who === "Mira, a curandeira") return { spr: MIRA_SPR, pal: PAL };
      if (who === "Borin, o ferreiro") return { spr: BORIN, pal: PAL };
      if (who === "Maren, a faroleira") return { spr: VILLAGER, pal: Object.assign({}, PAL, { A: "#2E7D8A", U: "#294C60" }) };
      if (who === "Tomas, o sucateiro") return { spr: VILLAGER, pal: Object.assign({}, PAL, { A: "#61493A", U: "#8A6F42" }) };
      if (who === "Irmã Lúcia") return { spr: MIRA_SPR, pal: Object.assign({}, PAL, { U: "#E4D6B2" }) };
      if (who === "Malachar") return { spr: DRAGON, pal: DRAGON_PAL };
      if (who === "Rei Esqueleto") return { spr: KING, pal: PAL };
      if (who === "Narrador") return { spr: SCROLL_SPR, pal: PAL };
      var hs = heroSprite("down", KNIGHT_DOWN, "down");
      return { spr: hs.map, pal: hs.pal }; // herói (nome e aparência editáveis)
    }
    function paintPortrait(cv, who) {
      if (!cv || !cv.getContext) return;
      var g = cv.getContext("2d");
      var p = portraitFor(who);
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#201B14"; /* DESIGN.md: retrato em carvão, sem azul órfão */ g.fillRect(0, 0, cv.width, cv.height);
      var w = p.spr[0].length, h = p.spr.length;
      var scale = Math.max(1, Math.floor(Math.min(cv.width / w, cv.height / h)));
      var ox = Math.round((cv.width - w * scale) / 2), oy = Math.round((cv.height - h * scale) / 2);
      drawSpriteCtx(g, p.spr, p.pal, ox, oy, scale, false);
    }
    /* Pinta todos os ícones declarados no painel (data-icon/data-rar) */
    function paintPanelIcons() {
      panel.querySelectorAll("canvas[data-icon]").forEach(function (cv) {
        var rar = cv.dataset.rar;
        paintIcon(cv, cv.dataset.icon, rar === "" || rar === undefined ? null : parseInt(rar, 10));
      });
    }
    /* Pose da classe na cerimônia de Eldrin (r32): o herói real
       (aparência do jogador) na pose de idle de batalha, com a
       arma da classe empunhada afastada do corpo e rosto livre.
       Fase e acento por classe; só apresentação. */
    var CLASS_POSE = {
      cavaleiro:   { phase: 0, weapon: "espada", accent: "#C9A66B" },
      patrulheiro: { phase: 1, weapon: "arco",   accent: "#93A478" },
      mago:        { phase: 2, weapon: "cajado", accent: "#B7A6D9" },
      ladino:      { phase: 3, weapon: "adaga",  accent: "#E09AA0" },
      clerigo:     { phase: 1, weapon: "maca",   accent: "#F2C063" }
    };
    function paintClassPose(cv, classId) {
      if (!cv || !cv.getContext) return;
      var spec = CLASS_POSE[classId] || CLASS_POSE.cavaleiro;
      var g = cv.getContext("2d");
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#201B14"; /* DESIGN.md: retrato em carvão, sem azul órfão */ g.fillRect(0, 0, cv.width, cv.height);
      /* halo soft do acento atrás do herói (energia, não chama) */
      g.globalAlpha = 0.16; g.fillStyle = spec.accent;
      g.beginPath(); g.ellipse(cv.width / 2, cv.height / 2, 30, 26, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.10;
      g.beginPath(); g.ellipse(cv.width / 2, cv.height / 2, 38, 32, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      var idle = battleIdleMap(spec.phase);
      var hs = heroSprite("cerimonia" + spec.phase, idle.map, "side");
      var scale = 4, ox = Math.round(cv.width / 2 - 8 * scale) - 8;
      var oy = Math.round(cv.height / 2 - 8 * scale);
      /* sombra de contato */
      g.fillStyle = "rgba(10,16,22,0.4)";
      g.beginPath(); g.ellipse(cv.width / 2 - 6, oy + 16 * scale - 2, 18, 4, 0, 0, Math.PI * 2); g.fill();
      drawSpriteCtx(g, hs.map, hs.pal, ox, oy, scale, false);
      /* arma afastada, na mão da frente (x≈13, y≈10+handDy) */
      var hx = ox + 14 * scale, hy = oy + (10 + idle.handDy) * scale;
      g.fillStyle = "#8B95A5";
      if (spec.weapon === "espada") {
        g.fillRect(hx, hy - 14, 3, 16); g.fillStyle = "#C9A66B"; g.fillRect(hx - 3, hy + 1, 9, 3);
      } else if (spec.weapon === "adaga") {
        g.fillRect(hx, hy - 7, 3, 9); g.fillStyle = "#C9A66B"; g.fillRect(hx - 2, hy + 1, 7, 2);
      } else if (spec.weapon === "maca") {
        g.fillStyle = "#61493A"; g.fillRect(hx + 1, hy - 8, 3, 12);
        g.fillStyle = "#C9A66B"; g.fillRect(hx - 2, hy - 15, 9, 8);
        g.fillStyle = "#F2C063"; g.fillRect(hx, hy - 13, 5, 4);
      } else if (spec.weapon === "cajado") {
        g.fillStyle = "#61493A"; g.fillRect(hx + 2, hy - 18, 3, 24);
        g.globalAlpha = 0.35; g.fillStyle = spec.accent;
        g.beginPath(); g.ellipse(hx + 3, hy - 20, 8, 8, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1; g.fillStyle = "#E6DCFF"; g.fillRect(hx, hy - 23, 6, 6);
      } else { /* arco */
        g.strokeStyle = "#8A6F42"; g.lineWidth = 3;
        g.beginPath(); g.arc(hx + 2, hy - 2, 13, -1.25, 1.25); g.stroke();
        g.strokeStyle = "#E9D9B6"; g.lineWidth = 1;
        g.beginPath();
        g.moveTo(hx + 2 + 13 * Math.cos(-1.25), hy - 2 + 13 * Math.sin(-1.25));
        g.lineTo(hx + 2 + 13 * Math.cos(1.25), hy - 2 + 13 * Math.sin(1.25));
        g.stroke();
      }
    }
    /* Miniatura do bestiário: sprite real se descoberto; "?" sem
       spoiler se ainda não encontrado. */
    function paintEnemyThumb(cv, key, seen) {
      if (!cv || !cv.getContext) return;
      var g = cv.getContext("2d");
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = false;
      g.fillStyle = "#201B14"; /* DESIGN.md: retrato em carvão, sem azul órfão */ g.fillRect(0, 0, cv.width, cv.height);
      if (!seen) {
        g.fillStyle = "#A9BCC7";
        g.font = "20px 'Press Start 2P', monospace";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("?", cv.width / 2, cv.height / 2 + 1);
        return;
      }
      var e = ENEMIES[key];
      var w = e.sprite[0].length, h = e.sprite.length;
      var scale = Math.max(1, Math.floor(Math.min(cv.width / w, cv.height / h)));
      var ox = Math.round((cv.width - w * scale) / 2), oy = Math.round((cv.height - h * scale) / 2);
      drawSpriteCtx(g, e.sprite, e.pal || PAL, ox, oy, scale, false);
    }

    /* Chama discreta de tocha/vela/lamparina (quadro visual; com
       Reduzir Movimento/Flashes fica estável, sem tremular). */
    function drawFlame(x, y, big) {
      var f = (prefReduceMotion || prefReduceFlash) ? 0 : (tick >> 3) % 2;
      var w = big ? 4 : 3, hgt = big ? 6 : 4;
      ctx.fillStyle = "#E07B39";
      ctx.fillRect(x - w / 2, y - hgt + f, w, hgt - f);
      ctx.fillStyle = "#F2C063";
      ctx.fillRect(x - 1, y - hgt + 2 + f, 2, hgt - 2 - f);
      ctx.fillStyle = "#FFF3C4";
      ctx.fillRect(x, y - 2, 1, 2);
    }
    function drawGroundShadow(cx, footY, w) {
      // Sombra de contato proporcional: chefe grande assenta no chão,
      // ator pequeno não ganha mancha. Núcleo mais escuro no centro.
      ctx.fillStyle = "rgba(10,16,22,0.28)";
      ctx.beginPath(); ctx.ellipse(cx, footY - 1, w / 2, Math.max(2.5, w * 0.07), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(10,16,22,0.22)";
      ctx.beginPath(); ctx.ellipse(cx, footY - 1, w * 0.32, Math.max(1.8, w * 0.045), 0, 0, Math.PI * 2); ctx.fill();
    }

