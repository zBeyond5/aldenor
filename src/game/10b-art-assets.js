    /* ============================================================
       Art Pipeline (fases 6–9) — apresentação substituível.
       Contrato de atlas (lazy, fora do HTML):
         assets/atlases/pedraverde-{pro,hybrid}.png
         assets/atlases/pedraverde-{pro,hybrid}.json
         { "version":1, "biome":"pedraverde", "image":"pedraverde-pro.png",
           "frames": { "tile.grass": {"x":0,"y":0,"w":16,"h":16,
             "anchor":{"x":0.5,"y":1}, "layer":"ground",
             "biome":"pedraverde"} },
           "animations": { "npc.anciao.idle":
             {"frames":["npc.anciao.0","npc.anciao.1"],"fps":2,"loop":true} } }
       anchor: fração 0..1 do frame (ou px se >1); padrão base-centro,
       que é a âncora de multi-tile (casa/árvore assentam pelo pé).
       layer: ground|transition|decor|object|canopy|atmosphere (ou nº).
       Modos: ?art=baseline|pro|hybrid|signature (vence e persiste) ou
       localStorage "aldenor.art"; padrão B Pro (decisão Christyan
       2026-12-19: ver o mesmo que ele, sem parâmetro); baseline
       só opt-in explícito (?art=baseline, que persiste).
       B (pro), C (hybrid) e Signature (2.0, frentes D/E/F) só trocam
       desenho de Pedraverde
       ("vila"): grade, colisão, NPCs, Core, save e coop intocados.
       Qualquer falha (404/offline/JSON inválido) = fallback código.
       ============================================================ */
    var ART_MODES = ["baseline", "pro", "hybrid", "signature"];
    var ART_STORAGE_KEY = "aldenor.art";
    var ART_LAYER_RANK = { ground: 0, transition: 1, decor: 2, object: 3, actor: 3, canopy: 4, overhead: 4, atmosphere: 5 };
    var ART_PACKS = {
      pro: { biome: "pedraverde", mapId: "vila",
             json: "assets/atlases/pedraverde-pro.json",
             image: "assets/atlases/pedraverde-pro.png" },
      hybrid: { biome: "pedraverde", mapId: "vila",
             json: "assets/atlases/pedraverde-hybrid.json",
             image: "assets/atlases/pedraverde-hybrid.png" },
      signature: { biome: "pedraverde", mapId: "vila",
             json: "assets/atlases/pedraverde-signature.json",
             image: "assets/atlases/pedraverde-signature.png" }
    };
    function artValidMode(m) { return ART_MODES.indexOf(m) >= 0 ? m : null; }
    /* V01 Art Pipeline 3.0: ?art=pro-remaster&v=a|b|c — rota de
       prova sobre a autoridade B Pro. O motor continua "pro"
       (identidade, atlas, UI e variantes preservados); o tier é
       camada de apresentação só nas 3 cenas prova (Festival da
       Maré, batalha Malachar, Costa do Naufrágio):
       a = B Pro atual sem overlay (comparável na mesma rota),
       b = refinada na densidade atual, c = b + subpixel 2x onde
       há benefício. NÃO persiste e NÃO vira padrão: sem o
       parâmetro, vale o modo guardado como antes. Sem v = b. */
    var ART_REMASTER_TIERS = ["a", "b", "c"];
    function artParseRemaster(search) {
      try {
        var p = new URLSearchParams(search || "");
        if (p.get("art") !== "pro-remaster") return null;
        var v = p.get("v");
        return ART_REMASTER_TIERS.indexOf(v) >= 0 ? v : "b";
      } catch (e) { return null; }
    }
    function artResolveMode(search, stored) {
      var q = null;
      try { q = new URLSearchParams(search || "").get("art"); } catch (e) {}
      if (q === "pro-remaster") return "pro"; /* base B Pro */
      return artValidMode(q) || artValidMode(stored) || "pro";
    }
    var artRemasterTier = null;
    var artMode = (function () {
      var stored = null, search = "";
      try { stored = window.localStorage.getItem(ART_STORAGE_KEY); } catch (e) {}
      try { search = window.location.search; } catch (e) {}
      artRemasterTier = artParseRemaster(search);
      var mode = artResolveMode(search, stored);
      var q = null;
      try { q = new URLSearchParams(search).get("art"); } catch (e) {}
      if (artValidMode(q)) { /* escolha explícita na URL persiste;
         pro-remaster fica fora: prova nunca vira padrão */
        try { window.localStorage.setItem(ART_STORAGE_KEY, mode); } catch (e) {}
      }
      return mode;
    })();
    function artRemasterOn() {
      return artMode === "pro" &&
        (artRemasterTier === "b" || artRemasterTier === "c");
    }
    function artRemasterHi() { return artRemasterOn() && artRemasterTier === "c"; }
    function artSetRemaster(tier) {
      artRemasterTier = ART_REMASTER_TIERS.indexOf(tier) >= 0 ? tier : null;
      artSyncDom();
      return artRemasterTier;
    }
    /* Etapa 9: o modo de arte vira atributo de apresentação no
       <html> — a camada de UI B Pro (18-ui-pro.css) só existe sob
       html[data-art="pro"]; baseline/hybrid/signature intactos. */
    function artSyncDom() {
      try { document.documentElement.dataset.art = artMode;
        if (artRemasterTier)
          document.documentElement.dataset.artRemaster = artRemasterTier;
        else delete document.documentElement.dataset.artRemaster;
      } catch (e) {}
      if (artMode !== "pro" || typeof icoPixelSvg !== "function") return;
      /* Ícones fixos do template (HUD/mapa/mochila/d-pad/dado):
         linha fina vira glifo pixel, mesmo alvo e mesmo rótulo. */
      var swap = [
        ["#btnMenu .menu-ico", "menu"], ["#btnQuick", "mochila"],
        ["#btnMapToggle .map-ico", "mapa"], ["#btnMapExpand", "expandir"],
        ["#atBtnRandom", "dado"]
      ];
      swap.forEach(function (pair) {
        var el = document.querySelector(pair[0]);
        var svg = el && el.querySelector("svg");
        if (svg) svg.outerHTML = icoPixelSvg(pair[1]);
      });
      document.querySelectorAll("[data-move] svg").forEach(function (svg) {
        var mv = svg.parentElement.getAttribute("data-move");
        var name = mv === "0,-1" ? "chev-cima" : mv === "0,1" ? "chev-baixo"
          : mv === "-1,0" ? "chev-dir" : "chev-dir";
        var html = icoPixelSvg(name);
        if (mv === "-1,0") html = html.replace('viewBox="0 0 16 16"',
          'viewBox="0 0 16 16" style="transform:scaleX(-1)"');
        svg.outerHTML = html;
      });
    }
    artSyncDom();
    function artSetMode(mode) {
      if (mode === "pro-remaster") { /* prova: base pro, sem persistir */
        artMode = "pro"; artRemasterTier = artRemasterTier || "b";
        artSyncDom(); artInvalidateCaches(); AssetManager.load("pro");
        return artMode;
      }
      if (!artValidMode(mode)) return artMode;
      artMode = mode; artRemasterTier = null;
      artSyncDom();
      try { window.localStorage.setItem(ART_STORAGE_KEY, mode); } catch (e) {}
      artInvalidateCaches();
      if (mode !== "baseline") AssetManager.load(mode);
      return artMode;
    }
    function artInvalidateCaches() {
      try { for (var k in TILE_LAYER) delete TILE_LAYER[k]; } catch (e) {}
      try { for (var k2 in STATIC_ENTS) delete STATIC_ENTS[k2]; } catch (e) {}
      try { STATIC_LAYER = null; } catch (e) {}
    }
    /* Pré-render da camada de objetos estáticos (12-...): durante a
       construção, culling desligado (a camada é do mapa inteiro) e o
       fade de copa é o conjunto explícito artPrerenderFade (null =
       nenhum; a variante da faixa é chaveada por esse conjunto). */
    var artPrerender = false, artPrerenderFade = null;
    function artActive(mapId) {
      var id = mapId || (typeof S !== "undefined" && S.mapId);
      /* Migracao integral: pro (base aprovada) vale em todos os mapas
         como camada de apresentacao sobre os modelos existentes;
         hybrid/signature seguem piloto de Pedraverde. */
      if (artMode === "pro") return !!id;
      return artMode !== "baseline" && id === "vila";
    }
    function artProMap() {
      return artMode === "pro" && typeof S !== "undefined" ? S.mapId : null;
    }


    /* B Pro melhorada: docs/art/10 */
    function artProTime() {
      try {
        if (typeof luaStatus === "function" && luaStatus().ativa) return 3;
        var ph = typeof phase === "function" ? phase() : "Dia";
        return ph === "Noite" ? 2 : ph === "Entardecer" ? 1 : 0;
      } catch (e) { return 0; }
    }
    /* Fonte unica de verdade da luz (harmonizacao): direcao,
       intensidade e cor por horario alimentam shading, sombra
       projetada e contato de personagens E ambiente em sincronia.
       shadowVec aponta para onde a sombra cai (oposto da fonte);
       comprimento/alpha derivam da altura da fonte. */
    function artLightRig() {
      var t = artProTime();
      var rig = [
        { t: 0, sx: 0.38, sy: 0.30, len: 0.55, inten: 1.0,
          cor: "255,243,196", sombra: 0.42 },   /* dia: sol NW alto */
        { t: 1, sx: 0.95, sy: 0.38, len: 1.25, inten: 0.9,
          cor: "242,160,70", sombra: 0.48 },    /* entardecer: W baixo */
        { t: 2, sx: -0.42, sy: 0.30, len: 0.7, inten: 0.45,
          cor: "170,190,230", sombra: 0.34 },   /* noite: lua NE */
        { t: 3, sx: -0.62, sy: 0.40, len: 0.9, inten: 0.65,
          cor: "230,90,90", sombra: 0.44 }      /* Lua: carmesim NE */
      ][t];
      rig.shadowX = rig.sx * rig.len;
      rig.shadowY = rig.sy * rig.len;
      return rig;
    }
    
    var ART_LIGHT_GLOBAL = {
      bandas: 5,
      sombraMax: 0.34,    
      contatoMax: 0.34,   
      pesoLocal: 2.4,    
      reflexoMax: 0.55,   
      cores: { violeta: "170,130,255", musgo: "150,230,170",
        heroiLua: "255,110,100", forja: "255,140,60",
        fornalha: "255,130,55", brasa: "255,120,60" } };
    function artGlobalLightAt(x, y) {
      var rig = artLightRig(), vx = -rig.sx * rig.inten,
        vy = -rig.sy * rig.inten, cor = rig.cor.split(",").map(Number),
        peso = rig.inten, local = 0, fontes = 0,
        lamp = [0, .55, 1, 1][rig.t],
        srcs = (typeof PIXEL_LIGHT_SOURCES !== "undefined" && S &&
          PIXEL_LIGHT_SOURCES[S.mapId]) || [];
      srcs.forEach(function (s) {
        var prof = LIGHT_PROFILES[s.id], raio = prof ? prof.radius : 30,
          dx = s.x - x, dy = s.y - y, d = Math.hypot(dx, dy);
        if (d > raio || d < .01) return;
        var f = s.strength * (s.gate === "fire" ? .55 + .45 * lamp
          : s.gate ? lamp : 1), fall = 1 - d / raio,
          w = f * fall * fall * ART_LIGHT_GLOBAL.pesoLocal;
        if (w <= .01) return;
        vx += dx / d * w; vy += dy / d * w; local += w; fontes++;
        var c = (ART_LIGHT_GLOBAL.cores[s.id] || "255,200,120")
          .split(",").map(Number);
        cor = cor.map(function (v, k) { return v + c[k] * w; });
        peso += w;
      });
      var mag = Math.hypot(vx, vy) || 1;
      var inten = Math.min(1.25, mag);
      return { t: rig.t, rig: rig, dx: vx / mag, dy: vy / mag,
        shadowX: -vx / mag * rig.len, shadowY: -vy / mag * rig.len,
        len: rig.len, inten: inten, local: Math.min(1, local),
        fontes: fontes,
        cor: cor.map(function (v) {
          return Math.round(v / peso); }).join(",") };
    }
    
    function artShadowFactors(luz) {
      var kx = Math.max(-1.2, Math.min(1.2, luz.shadowX * 0.85));
      var sinal = luz.shadowY < -0.02 ? -1 : 1;
      var ky = sinal * (0.34 + 0.14 * Math.min(1.3, luz.len));
      return { kx: kx, ky: ky };
    }
    var artShadowCache = {};
    function artTintSilhouette(src, sx, sy, sw, sh, flip, tom) {
      var cv = document.createElement("canvas");
      cv.width = sw; cv.height = sh;
      var g = cv.getContext("2d");
      g.imageSmoothingEnabled = false;
      if (flip) { g.translate(sw, 0); g.scale(-1, 1); }
      g.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
      g.globalCompositeOperation = "source-in";
      g.fillStyle = "rgb(" + tom + ")";
      g.fillRect(0, 0, sw, sh);
      return cv;
    }
    function artProjectedShadow(tint, ax, ay, footX, footY, cacheKey) {
      var luz = artGlobalLightAt(footX, footY - ay * 0.4);
      var f = artShadowFactors(luz);
      var dirKey = Math.round(f.kx * 10) + "," + Math.round(f.ky * 20);
      var key = cacheKey + "|" + luz.t + "|" + dirKey;
      var hit = artShadowCache[key];
      if (hit) return { cv: hit.cv, ox: hit.ox, oy: hit.oy, luz: luz };
      var w = tint.width, h = tint.height;
      var pen = 2 + h * 0.06 * luz.len;
      var pts = [[-ax, -ay], [w - ax, -ay], [-ax, h - ay], [w - ax, h - ay]]
        .map(function (p) {
          return [p[0] - p[1] * f.kx, -p[1] * f.ky]; });
      var minX = Math.min.apply(null, pts.map(function (p) { return p[0]; }));
      var maxX = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
      var minY = Math.min.apply(null, pts.map(function (p) { return p[1]; }));
      var maxY = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
      var pad = Math.ceil(pen + 3);
      var cv = document.createElement("canvas");
      cv.width = Math.ceil(maxX - minX) + pad * 2;
      cv.height = Math.ceil(maxY - minY) + pad * 2;
      var g = cv.getContext("2d");
      var ox = pad - minX, oy = pad - minY;
      var bandas = ART_LIGHT_GLOBAL.bandas;
      for (var i = bandas - 1; i >= 0; i--) {
        var sc = 1 + i * (0.02 + pen / Math.max(24, h) * 0.5);
        g.globalAlpha = 0.75 * Math.pow(0.62, i);
        g.setTransform(sc, 0, -f.kx * sc, -f.ky * sc,
          ox + sc * (-ax + f.kx * ay), oy + sc * f.ky * ay);
        g.drawImage(tint, 0, 0);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      var farX = ox + ay * f.kx, farY = oy + ay * f.ky;
      var grad = g.createLinearGradient(ox, oy, farX, farY);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0.55)");
      g.globalAlpha = 1;
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = grad;
      g.fillRect(0, 0, cv.width, cv.height);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 0.5;
      var baseH = Math.min(4, h);
      g.drawImage(tint, 0, h - baseH, w, baseH,
        ox - ax, oy - 1, w, baseH);
      g.globalAlpha = 1;
      if (Object.keys(artShadowCache).length > 240) artShadowCache = {};
      artShadowCache[key] = { cv: cv, ox: ox, oy: oy };
      return { cv: cv, ox: ox, oy: oy, luz: luz };
    }
    function artDrawProjected(tint, ax, ay, footX, footY, cacheKey) {
      if (!tint || typeof ctx === "undefined") return false;
      var sh = artProjectedShadow(tint, ax, ay, footX, footY, cacheKey);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = Math.min(0.9, ART_LIGHT_GLOBAL.sombraMax *
        2.4 * Math.min(1, sh.luz.inten + 0.3));
      ctx.drawImage(sh.cv, Math.round(footX - sh.ox),
        Math.round(footY - sh.oy));
      ctx.restore();
      return true;
    }
    function artFrameShadow(name, footX, footY, flip) {
      if (!artRemasterOn() || !AssetManager.ready()) return false;
      var frameName = artAnimationFrame(name, 0);
      var fr = frameName && SpriteRegistry.get(frameName);
      if (!fr) return false;
      var luz = artGlobalLightAt(footX, footY - fr.h * 0.4);
      var tom = luz.t === 3 ? "40,16,28" : "18,24,36";
      var key = "frame:" + frameName + (flip ? ":f" : "") + ":" + tom +
        ":v" + SpriteRegistry.version;
      var tintKey = key + ":tint";
      if (!artShadowCache[tintKey])
        artShadowCache[tintKey] = { cv: artTintSilhouette(
          SpriteRegistry.image, fr.x, fr.y, fr.w, fr.h, flip, tom),
          ox: 0, oy: 0 };
      var anchor = artAnchorPx(fr);
      return artDrawProjected(artShadowCache[tintKey].cv,
        anchor.x, anchor.y, footX, footY, key);
    }
    var artCanvasShadowIds = new WeakMap(), artCanvasShadowSeq = 0;
    function artCanvasShadow(srcCanvas, footX, footY) {
      if (!artRemasterOn() || !srcCanvas) return false;
      var id = artCanvasShadowIds.get(srcCanvas);
      if (!id) { id = ++artCanvasShadowSeq;
        artCanvasShadowIds.set(srcCanvas, id); }
      var luz = artGlobalLightAt(footX, footY - srcCanvas.height * 0.4);
      var tom = luz.t === 3 ? "40,16,28" : "18,24,36";
      var key = "canvas:" + id + ":" + tom;
      if (!artShadowCache[key + ":tint"])
        artShadowCache[key + ":tint"] = { cv: artTintSilhouette(
          srcCanvas, 0, 0, srcCanvas.width, srcCanvas.height,
          false, tom), ox: 0, oy: 0 };
      return artDrawProjected(artShadowCache[key + ":tint"].cv,
        srcCanvas.width / 2, srcCanvas.height - 1, footX, footY, key);
    }
    function artSoftShadow(footX, footY, w, h) {
      var luz = artGlobalLightAt(footX, footY - h * 0.4);
      var f = artShadowFactors(luz), tom = luz.t === 3 ? "40,16,28" : "18,24,36";
      ctx.save();
      for (var i = 4; i >= 0; i--) {
        ctx.fillStyle = "rgba(" + tom + "," +
          (0.16 * Math.pow(0.62, i) * Math.min(1, luz.inten + 0.25)).toFixed(3) + ")";
        ctx.beginPath();
        for (var k = 0; k < 8; k++) {
          var ang = k / 8 * Math.PI * 2, rr = (1 + i * 0.16) *
            (1 + 0.22 * Math.sin(k * 2.7 + w));
          var px = footX + f.kx * h * 0.4 + Math.cos(ang) * w * 0.5 * rr;
          var py = footY + f.ky * h * 0.4 + Math.sin(ang) * Math.max(3, w * 0.16) * rr;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore(); return luz;
    }
    function artProPx(x, y, w, h, color, alpha) {
      if (alpha !== undefined) ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
      if (alpha !== undefined) ctx.globalAlpha = 1;
    }
    
    function artProCastShadow(footX, footY, w, h) {
      if (artRemasterOn()) 
        return artSoftShadow(footX, footY, w, h || w * 1.5);
      var t = artProTime();
      var off = [8, 16, -6, -8][t], len = [1.15, 1.6, 0.9, 1][t];
      var col = t === 3 ? "rgba(46,16,24,0.42)" : "rgba(12,20,16,0.38)";
      
      artProPx(footX - w * 0.32, footY - 2, Math.round(w * 0.64), 2,
        "rgba(8,12,10,0.42)");
      for (var i = 0; i < 4; i++) {
        var rw = Math.round(w * len * (1 - i * 0.16));
        artProPx(footX - rw / 2 + off + i * 2, footY - 1 + i, rw, 1, col);
      }
    }
    /* Detalhe de chao no centro do tile (bordas intactas p/ emenda):
       clusters, nunca pixel solto; deterministico por hash. */
    function artProGroundDetail(x, y, terrain, grid) {
      if (artMode !== "pro") return;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 431);
      var cx = px + 3 + Math.floor(hash2(x, y, 433) * 9);
      var cy = py + 3 + Math.floor(hash2(x, y, 437) * 9);
      if (terrain === "grass" || terrain === "forest-floor") {
        var dark = terrain === "forest-floor";
        /* profundidade sutil: variacao minima de tom em manchas
           que atravessam tiles — nunca veu retangular por tile */
        if ((x & 1) === 0 && (y & 1) === 0 && hash2(x >> 1, y >> 1, 537) > 0.4) {
          /* mancha organica em degraus, larguras por hash: nenhuma
             aresta reta longa (faixa/quadriculacao e defeito) */
          var mw = 14 + Math.floor(hash2(x >> 1, y >> 1, 539) * 12);
          artProPx(px - 2, py + 4, mw, 3, dark ? "#42592F" : "#68854C", 0.09);
          artProPx(px + 3, py + 7, mw - 5, 3, dark ? "#546F3B" : "#7A9A52", 0.10);
          artProPx(px + 7, py + 10, Math.max(6, mw - 11), 2,
            dark ? "#42592F" : "#68854C", 0.08);
        }
        if (dark) { /* floresta: serapilheira + luz filtrada (dapple)
                       + sombra de copa; tom minimo, cluster >=2px */
          if (h > 0.55) { artProPx(cx - 3, cy + 5, 5, 2, "#6B5638", 0.5);
            artProPx(cx + 1, cy + 7, 4, 1, "#84683F", 0.45);
            artProPx(cx - 1, cy + 4, 2, 1, "#9A7F57", 0.5); }
          if (hash2(x, y, 541) > 0.72) {
            artProPx(cx - 4, cy - 3, 9, 3, "#E9D9B6", 0.07);
            artProPx(cx - 1, cy, 6, 2, "#E9D9B6", 0.06); }
          if (hash2(x, y, 543) > 0.68) {
            artProPx(cx + 2, cy + 2, 10, 3, "#1E2E1C", 0.12);
            artProPx(cx + 5, cy + 5, 6, 2, "#1E2E1C", 0.10); }
          if (h < 0.18) { /* samambaia: leque de laminas */
            artProPx(cx, cy + 2, 1, 4, "#456334"); artProPx(cx - 2, cy + 3, 1, 3, "#456334");
            artProPx(cx + 2, cy + 3, 1, 3, "#5F7F42"); artProPx(cx - 3, cy + 5, 2, 1, "#456334");
            artProPx(cx + 2, cy + 5, 2, 1, "#5F7F42"); }
        }
        /* margem do lago do lado da terra: lama umida irregular
           invadindo a grama + junco esparso (transicao organica) */
        var wdirs = [[0,-1],[1,0],[0,1],[-1,0]];
        for (var wi = 0; wi < 4; wi++) {
          var wnx = x + wdirs[wi][0], wny = y + wdirs[wi][1];
          if (!grid[wny] || grid[wny][wnx] !== "W") continue;
          var wh = hash2(x + wi * 3, y, 547);
          if (wi === 0) { artProPx(px + 2, py, 12, 2, "#665032", 0.5);
            artProPx(px + 5, py + 2, 7, 1, "#4A3826", 0.4); }
          if (wi === 2) { artProPx(px + 3, py + 14, 11, 2, "#665032", 0.5);
            artProPx(px + 6, py + 13, 6, 1, "#4A3826", 0.4); }
          if (wi === 3) { artProPx(px, py + 3, 2, 10, "#665032", 0.5);
            artProPx(px + 2, py + 6, 1, 5, "#4A3826", 0.4); }
          if (wi === 1) { artProPx(px + 14, py + 4, 2, 9, "#665032", 0.5);
            artProPx(px + 13, py + 7, 1, 5, "#4A3826", 0.4); }
          if (wh > 0.78) { /* junco colado na borda da agua, nao
                              pente solto no gramado (rejeicao 1) */
            var jx = wi === 3 ? px + 1 : wi === 1 ? px + 13
              : px + 3 + Math.floor(wh * 9);
            var jy = wi === 0 ? py + 1 : wi === 2 ? py + 9 : py + 6;
            artProPx(jx, jy, 1, 6, "#43736B"); artProPx(jx + 2, jy + 2, 1, 4, "#5F7F42");
            if (wh > 0.9) artProPx(jx, jy - 2, 2, 3, "#7A5C22"); }
        }
        if (h > 0.35) { /* mancha de valor + laminas em cluster */
          artProPx(cx - 2, cy, 7, 3, dark ? "#42592F" : "#546F3B", 0.30);
          artProPx(cx, cy + 3, 5, 2, dark ? "#33482A" : "#4E6B38", 0.4);
          artProPx(cx + 1, cy - 2, 1, 2, dark ? "#5F7F42" : "#7A9A52");
          artProPx(cx + 3, cy - 1, 1, 2, dark ? "#546F3B" : "#93A478");
        }
        if (h > 0.86) artProPx(cx + 6, cy + 4, 2, 1, "#E9D9B6", 0.8);
        if (h < 0.10) { artProPx(cx, cy + 5, 3, 1, "#6B5A3E", 0.6);
          artProPx(cx + 1, cy + 4, 1, 1, "#8A7350", 0.7); }
        /* transicao: tufo invade a borda do caminho (costura organica) */
        var dirs = [[0,-1,7,0],[1,0,14,7],[0,1,7,14],[-1,0,0,7]];
        for (var i = 0; i < 4; i++) {
          var nx = x + dirs[i][0], ny = y + dirs[i][1];
          var nt = grid[ny] && grid[ny][nx];
          if (nt === "#" && hash2(x + i, y, 439) > 0.35)
            artProPx(px + dirs[i][2], py + dirs[i][3], 2, 2, "#5F7F42", 0.85);
        }
      } else if (terrain === "path") {
        /* tom minimo atravessando tiles: caminho continuo sem
           retangulo por tile */
        if ((x & 1) === 0 && (y & 1) === 0 && hash2(x >> 1, y >> 1, 531) > 0.4) {
          artProPx(px - 4, py + 3, 28, 10, "#C9AC74", 0.18);
          artProPx(px + 2, py + 6, 18, 5, "#A98F5E", 0.12);
        }
        if (h > 0.25) { /* pedrinhas e desgaste esparsos */
          artProPx(cx, cy, 3, 2, "#8A7350", 0.85);
          artProPx(cx + 1, cy, 1, 1, "#C9B28A", 0.9);
          artProPx(cx + 4, cy + 3, 2, 1, "#7A6248", 0.7);
          artProPx(cx + 1, cy + 6, 3, 1, "#9A7F57", 0.55);
        }
        if (h > 0.78) artProPx(cx + 7, cy + 1, 1, 2, "#5F7F42", 0.8);
      } else if (terrain === "stone") {
        if (h > 0.4) { artProPx(cx, cy, 5, 1, "#4A4038", 0.5);
          artProPx(cx + 2, cy + 1, 1, 3, "#4A4038", 0.4); }
      }
    }
    /* Identidade por construcao sobre o celeiro B: mesma massa e
       cluster aprovados, leitura medieval e funcao antes da placa.
       idx 0 Lia (jardim), 1 Eldrin (estandarte/lanterna), 2 loja/
       forja do Borin (barraca + brasa). Caixa do segmento: 68px. */
    function artProHouseDetail(idx, footX, footY, shop) {
      if (artMode !== "pro") return;
      var t = artProTime(), lit = t >= 1;
      if (shop) {
        artProPx(footX - 24, footY - 3, 48, 2, "#4A3826", 0.55);
        artProPx(footX - 22, footY - 46, 44, 2, "#8D4145", 0.9);
        artProPx(footX + 16, footY - 34, 2, 6, "#4A3826");
        artProPx(footX + 14, footY - 28, 6, 5, "#C9A66B");
        artProPx(footX + 15, footY - 27, 4, 1, "#4A3826");
        if (lit) artProPx(footX - 3, footY - 14, 6, 4, "#F2C063", 0.85);
        return;
      }
      var dx = footX - 32, dy = footY - 64;
      var trim = idx === 0 ? "#8D4145" : "#69547C";
      /* tinta do telhado por casa (cor historica) em fileiras do
         gambrel: mesma massa B, identidade distinta sem recolore total */
      for (var ry = 0; ry < 34; ry += 2) {
        var inset = ry < 10 ? 14 - ry : ry < 22 ? 4 : 2;
        artProPx(dx + inset, dy + 4 + ry, 64 - inset * 2, 2, trim, 0.16);
      }
      /* parede sul de enxaimel: reboco + vigas sobre a base do
         celeiro — leitura medieval, porta/janela redesenhadas acima */
      artProPx(dx + 4, footY - 21, 56, 17, idx === 0 ? "#D8C6A8" : "#CFC0AC", 0.94);
      artProPx(dx + 4, footY - 21, 56, 2, "#6B4A2E");
      [6, 20, 34, 48, 57].forEach(function (bx) {
        artProPx(dx + bx, footY - 21, 3, 17, "#6B4A2E", 0.95); });
      artProPx(dx + 9, footY - 12, 8, 2, "#6B4A2E", 0.8);
      artProPx(dx + 39, footY - 12, 8, 2, "#6B4A2E", 0.8);
      artProPx(dx + 4, footY - 6, 56, 2, "#8A7350", 0.55);
      /* fundacao de pedra + soleira: assenta a massa no chao */
      artProPx(dx + 3, footY - 4, 58, 3, "#5A5148", 0.9);
      artProPx(dx + 6, footY - 4, 4, 1, "#7A6F60"); artProPx(dx + 24, footY - 3, 5, 1, "#7A6F60");
      artProPx(dx + 44, footY - 4, 4, 1, "#7A6F60");
      /* batente e degrau da porta (buraco escuro ganha moldura) */
      artProPx(dx + 13, footY - 15, 2, 12, "#4A3826"); artProPx(dx + 25, footY - 15, 2, 12, "#4A3826");
      artProPx(dx + 12, footY - 16, 16, 2, "#6B4A2E");
      artProPx(dx + 14, footY - 2, 12, 2, "#8A7350");
      artProPx(dx + 15, footY - 14, 10, 11, "#241A12");
      if (lit) artProPx(dx + 17, footY - 12, 6, 9, "#E8A33C", 0.55);
      /* janelas: caixilho + luz por horario (spawn no entardecer) */
      [[36, -18], [48, -18]].forEach(function (w) {
        artProPx(dx + w[0], footY + w[1], 7, 7, "#4A3826");
        artProPx(dx + w[0] + 1, footY + w[1] + 1, 5, 5,
          lit ? "#F2C063" : "#364B5B", lit ? 0.95 : 0.9);
        artProPx(dx + w[0] + 3, footY + w[1] + 1, 1, 5, "#4A3826");
      });
      /* cumeeira e beiral: um degrau de luz NW, sombra SE */
      artProPx(dx + 18, dy + 2, 22, 2, "#C98A5A", 0.65);
      artProPx(dx + 4, dy + 30, 3, 22, "#7A4A30", 0.45);
      /* chamine de pedra (fumaca dinamica na atmosfera) */
      var chX = idx === 0 ? dx + 44 : dx + 12;
      artProPx(chX, dy + 3, 7, 13, "#5A5148"); artProPx(chX - 1, dy + 1, 9, 3, "#3E362E");
      artProPx(chX + 1, dy + 2, 2, 6, "#8A7A68", 0.8);
      /* estandarte da casa: cor historica do telhado, sem texto */
      artProPx(dx + 30, footY - 34, 2, 12, "#4A3826");
      artProPx(dx + 32, footY - 36, 9, 11, trim);
      artProPx(dx + 35, footY - 33, 3, 3, "#E9D9B6", 0.9);
      artProPx(dx + 32, footY - 25, 3, 2, trim); artProPx(dx + 36, footY - 25, 3, 2, trim);
      if (idx === 0) { /* Lia: floreiras e hera */
        artProPx(dx + 35, footY - 10, 9, 3, "#6B4A2E");
        artProPx(dx + 36, footY - 12, 2, 2, "#C96F6F"); artProPx(dx + 40, footY - 12, 2, 2, "#E9D9B6");
        artProPx(dx + 5, footY - 22, 3, 3, "#4E6B38", 0.9); artProPx(dx + 7, footY - 18, 3, 3, "#5F7F42", 0.9);
        artProPx(dx + 4, footY - 13, 3, 3, "#4E6B38", 0.85);
      } else { /* Eldrin: lanterna de ferro ao lado da porta */
        artProPx(dx + 29, footY - 20, 2, 5, "#2E2A26");
        artProPx(dx + 28, footY - 15, 4, 5, "#2E2A26");
        artProPx(dx + 29, footY - 14, 2, 3, lit ? "#F2C063" : "#8A7350");
      }
    }
    /* Arvore B: massa aprovada + luz NW/sombra SE em cluster e
       acento raro (fruta/flor) deterministico; sem redesenhar copa. */
    function artProTreeDetail(x, y, footX, footY, big, fade) {
      if (artMode !== "pro" || fade) return;
      var h = hash2(x, y, 443), r = big ? 17 : 12, top = footY - (big ? 42 : 28);
      /* posicao/tamanho por hash: quebra o carimbo identico da copa */
      var ox = Math.floor(hash2(x, y, 557) * 7) - 3;
      var oy = Math.floor(hash2(x, y, 559) * 5) - 2;
      artProPx(footX - r + 2 + ox, top + 3 + oy, 10, 4, "#7A9A52", 0.8);
      artProPx(footX - r + 6 + ox, top + 8 + oy, 5, 3, "#93A478", 0.55);
      artProPx(footX + r - 12 - ox, footY - 15, 11, 4, "#3E552C", 0.7);
      artProPx(footX + r - 7 - ox, footY - 10, 5, 2, "#33482A", 0.6);
      /* ventre da copa em sombra + tronco SE + raiz: assenta no chao */
      artProPx(footX - r + 6, footY - 12, r * 2 - 12, 2, "#2F4726", 0.35);
      artProPx(footX + 2, footY - 10, 2, 9, "#4A3826", 0.55);
      artProPx(footX - 5, footY - 2, 4, 2, "#4A3826", 0.7);
      artProPx(footX + 2, footY - 2, 4, 2, "#3A2B1E", 0.7);
      if (h > 0.6 && h <= 0.82) { /* musgo pendente raro */
        artProPx(footX - r + 4 + ox, footY - 14, 2, 5, "#456334", 0.8);
        artProPx(footX + r - 6 - ox, footY - 13, 2, 4, "#456334", 0.7); }
      if (h > 0.82) { var c = h > 0.92 ? "#C96F6F" : "#E9D9B6";
        artProPx(footX - 8, top + 12, 2, 2, c, 0.9);
        artProPx(footX + 5, top + 17, 2, 2, c, 0.85);
        artProPx(footX - 2, top + 22, 2, 2, c, 0.8); }
    }


    /* ---------- Etapa 1 migracao completa: lago de Pedraverde ----------
       Antes: frame water-0/1 inexistente no atlas pro -> fallback
       baseline (piscina azul saturada, moldura clara nos 4 lados,
       tracos em grade). Agora superficie pro continua na rampa
       fluid da paleta fechada: profundidade por vizinhanca, margem
       de lama irregular, espuma quebrada so na margem real, alga/
       pedra submersa, nenufar raro, reflexo da margem norte.
       Componentes do modelo preservados (placa, junco, baus sao
       entidades); grade/colisao intocadas. Estatico no cache de
       tiles; movimento/brilho por horario em drawTileAnim. */
    function artProLakeTile(x, y, grid) {
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 563);
      var nb = 0, land = [];
      var dirs = [[0,-1,"n"],[1,0,"e"],[0,1,"s"],[-1,0,"w"],
                  [1,-1],[1,1],[-1,1],[-1,-1]];
      for (var i = 0; i < 8; i++) {
        var nx = x + dirs[i][0], ny = y + dirs[i][1];
        var nt = grid[ny] ? grid[ny][nx] : null;
        if (nt === "W") nb++;
        else if (i < 4) land.push(dirs[i][2]);
      }
      var shore = land.length > 0;
      /* profundidade: margem rasa clara, centro fundo escuro;
         tom macro 2x2 atravessa tiles (sem quadriculacao) */
      /* base unica + veus alpha: degrau de valor por tile virava
         bloco escuro delimitado no centro (rejeicao interna 1) */
      artProPx(px, py, 16, 16, "#2A4E4C");
      if (shore) artProPx(px, py, 16, 16, "#43736B", 0.22);
      if (nb >= 7) { artProPx(px - 3, py + 3, 22, 5, "#1F3A3A", 0.35);
        artProPx(px, py + 8, 17, 4, "#1F3A3A", 0.30);
        artProPx(px + 3, py + 12, 12, 3, "#1F3A3A", 0.22); }
      if ((x & 1) === 0 && (y & 1) === 0 &&
          hash2(x >> 1, y >> 1, 569) > 0.45) {
        var lw = 16 + Math.floor(hash2(x >> 1, y >> 1, 571) * 12);
        artProPx(px - 3, py + 5, lw, 3, "#43736B", 0.16);
        artProPx(px + 2, py + 8, lw - 7, 3, "#1F3A3A", 0.18);
        artProPx(px + 6, py + 11, Math.max(7, lw - 14), 2, "#43736B", 0.12);
      }
      /* reflexo tremulante da copa da margem norte */
      if (land.indexOf("n") >= 0 || (grid[y - 1] && grid[y - 1][x] === "W" &&
          grid[y - 2] && grid[y - 2][x] !== "W")) {
        if (h > 0.3) { artProPx(px + 3 + Math.floor(h * 7), py + 3, 4, 1, "#5F9487", 0.4);
          artProPx(px + 5 + Math.floor(h * 5), py + 6, 3, 1, "#456334", 0.35);
          artProPx(px + 4 + Math.floor(h * 6), py + 9, 2, 1, "#5F9487", 0.3); }
      }
      /* alga/pedra submersa em cluster, esparsa */
      if (h > 0.62) { var ax = px + 3 + Math.floor(hash2(x, y, 573) * 8);
        artProPx(ax, py + 10, 5, 2, "#2F4726", 0.45);
        artProPx(ax + 1, py + 9, 3, 1, "#456334", 0.4); }
      if (shore && h < 0.3) { artProPx(px + 4 + Math.floor(h * 20), py + 11, 4, 2, "#6E6250", 0.7);
        artProPx(px + 5 + Math.floor(h * 20), py + 11, 2, 1, "#8D7F68", 0.8); }
      /* nenufar raro longe da margem, flor acento rarissimo */
      if (!shore && h > 0.8) {
        var lx = px + 3 + Math.floor(hash2(x, y, 577) * 6), ly = py + 5 + Math.floor(h * 6);
        artProPx(lx + 1, ly, 5, 1, "#456334"); artProPx(lx, ly + 1, 7, 2, "#456334");
        artProPx(lx + 1, ly + 3, 4, 1, "#2F4726");
        artProPx(lx + 1, ly + 1, 3, 1, "#5F7F42", 0.9);
        artProPx(lx + 5, ly + 1, 2, 1, "#1F3A3A"); /* entalhe */
        if (h > 0.93) { artProPx(lx + 2, ly - 1, 2, 2, "#E9D9B6");
          artProPx(lx + 2, ly, 1, 1, "#C96F6F"); }
      }
      /* margem: lama umida irregular + espuma quebrada (nunca
         moldura continua nos 4 lados) */
      land.forEach(function (side, si) {
        var sh = hash2(x + si * 7, y, 581);
        var seg = 6 + Math.floor(sh * 7), off = Math.floor(sh * 5);
        if (side === "n") { artProPx(px + off, py, seg + 4, 2, "#665032", 0.55);
          artProPx(px + off + 2, py + 2, seg, 1, "#8FB8A6", 0.45); }
        if (side === "s") { artProPx(px + off, py + 14, seg + 4, 2, "#665032", 0.55);
          artProPx(px + off + 1, py + 13, seg, 1, "#8FB8A6", 0.4); }
        if (side === "w") { artProPx(px, py + off, 2, seg + 4, "#665032", 0.55);
          artProPx(px + 2, py + off + 2, 1, seg, "#8FB8A6", 0.4); }
        if (side === "e") { artProPx(px + 14, py + off, 2, seg + 4, "#665032", 0.55);
          artProPx(px + 13, py + off + 1, 1, seg, "#8FB8A6", 0.4); }
      });
      /* junco dentro da agua rasa, raro, junto a margem */
      if (shore && h > 0.74) {
        var jx2 = px + 4 + Math.floor(hash2(x, y, 583) * 8);
        artProPx(jx2, py + 4, 1, 9, "#43736B"); artProPx(jx2 + 2, py + 6, 1, 7, "#5F7F42");
        artProPx(jx2 - 2, py + 7, 1, 6, "#456334");
        if (h > 0.88) artProPx(jx2, py + 2, 2, 3, "#7A5C22");
      }
      return true;
    }
    /* Decor semantico pro (etapa 1): cerca era arbusto, tronco era
       pedras, junco era tufo — substituicao sem identidade. Compoe
       sobre frames do atlas (tufo/clump) + cluster de madeira na
       rampa timber; mesmo lugar/pegada, sem colisao nova. */
    function artProDecorDetail(kind, x, y, footX, footY, side) {
      var h = hash2(x, y, 587), px = footX - 8, py = footY - 16;
      if (kind === "fence") {
        if (side === "r" || side === "l") {
          var fx = side === "r" ? px + 13 : px + 1;
          artProPx(fx, py + 5, 2, 10, "#4A3826"); artProPx(fx, py + 5, 1, 10, "#6B5638");
          artProPx(fx - 1, py + 7, 4, 2, "#6B5638"); artProPx(fx - 1, py + 11, 4, 2, "#84683F");
        } else {
          var fy = side === "b" ? py + 12 : py + 3;
          artProPx(px + 1, fy - 2, 2, 8, "#4A3826"); artProPx(px + 13, fy - 2, 2, 8, "#4A3826");
          artProPx(px + 1, fy - 2, 1, 8, "#6B5638"); artProPx(px + 13, fy - 2, 1, 8, "#6B5638");
          artProPx(px + 1, fy, 14, 2, "#6B5638"); artProPx(px + 1, fy + 4, 14, 2, "#84683F");
          artProPx(px + 4, fy, 2, 1, "#8A7350"); artProPx(px + 10, fy + 4, 2, 1, "#6B5638");
        }
        return true;
      }
      if (kind === "log") {
        artProPx(px + 2, py + 10, 12, 4, "#4A3826");
        artProPx(px + 2, py + 10, 12, 1, "#6B5638");
        artProPx(px + 2, py + 13, 12, 1, "#2A1D12", 0.8);
        artProPx(px + 2, py + 10, 3, 4, "#C2A878"); /* topo cortado */
        artProPx(px + 3, py + 11, 1, 2, "#84683F");
        artProPx(px + 8, py + 9, 4, 1, "#456334"); /* musgo */
        if (h > 0.55) { artProPx(px + 11, py + 8, 3, 2, "#C96F6F", 0.9);
          artProPx(px + 12, py + 10, 1, 1, "#E9D9B6"); } /* cogumelo de prateleira */
        return true;
      }
      if (kind === "reeds") {
        for (var i = 0; i < 5; i++) {
          var rx = px + 2 + i * 3 + Math.floor(hash2(x, y, 589 + i) * 2);
          var rh = 8 + Math.floor(hash2(x, y, 599 + i) * 5);
          artProPx(rx, py + 15 - rh, 1, rh, i % 2 ? "#5F7F42" : "#43736B");
        }
        if (h > 0.35) artProPx(px + 5, py + 3, 2, 4, "#7A5C22");
        if (h > 0.7) artProPx(px + 11, py + 5, 2, 3, "#7A5C22");
        return true;
      }
      if (kind === "bush") { /* variacao anti-carimbo sobre o frame */
        var ox2 = Math.floor(hash2(x, y, 601) * 5) - 2;
        artProPx(px + 3 + ox2, py + 7, 5, 2, "#7A9A52", 0.75);
        artProPx(px + 9 - ox2, py + 11, 4, 2, "#2F4726", 0.65);
        if (h > 0.78) { var bc = h > 0.9 ? "#C96F6F" : "#E9D9B6";
          artProPx(px + 5, py + 9, 1, 1, bc); artProPx(px + 11, py + 8, 1, 1, bc);
          artProPx(px + 8, py + 12, 1, 1, bc); }
        return true;
      }
      return false;
    }


    /* Migracao integral + profundidade (Christyan nao aprovou a
       camada sutil): fundo/meio/primeiro plano, AO de contato,
       face sul de parede, agua com profundidade por vizinhanca,
       nevoa atmosferica e paralaxe. So apresentacao ?art=pro;
       modelo/colisao/quests intactos. Estatico entra no cache de
       tiles; dinamico tem teto e respeita reduce-motion. */
    var ART_PRO_BIOME = {
      cripta: ["#453F4D", "#322E38", "#9A90AC", "#C9A66B"],
      costa_do_naufragio: ["#C9B28A", "#8A7350", "#E9D9B6", "#7FB8C9"],
      interior_do_farol: ["#5A5148", "#3E362E", "#C9A66B", "#F2C063"],
      minas_de_brasa: ["#4A3A30", "#322822", "#E07B39", "#C9A66B"],
      coracao_da_mina: ["#4A2E28", "#2E1E1A", "#E07B39", "#F2C063"],
      galeria_inundada: ["#35424A", "#26313A", "#7FB8C9", "#C9A66B"]
    };
    var ART_PRO_DEPTH = {
      vila:          { fog: "190,205,170", far: "#2E4429", fore: "#16241A", accent: "#E9D9B6", kind: "tree" },
      cripta:        { fog: "168,152,128", far: "#232028", fore: "#14121A", accent: "#C9A66B", kind: "arch" },
      costa_do_naufragio: { fog: "170,210,205", far: "#2C4A56", fore: "#14262E", accent: "#E9D9B6", kind: "mast" },
      interior_do_farol:  { fog: "220,190,140", far: "#3A322A", fore: "#1C1610", accent: "#F2C063", kind: "beam" },
      minas_de_brasa:     { fog: "205,155,100", far: "#2A1E16", fore: "#140E0A", accent: "#E07C1E", kind: "beam" },
      coracao_da_mina:    { fog: "190,110,90",  far: "#241418", fore: "#120A0E", accent: "#C04A4A", kind: "crystal" },
      galeria_inundada:   { fog: "130,180,165", far: "#16282A", fore: "#0C1818", accent: "#A4BE96", kind: "gallery" }
    };
    function artProNb(grid, x, y, dx, dy) {
      var nx = x + dx, ny = y + dy;
      if (!grid || ny < 0 || ny >= grid.length || nx < 0 ||
          nx >= grid[ny].length) return null;
      return grid[ny][nx];
    }
    function artProSolid(t) {
      return t === "C" || t === "T" || t === "F" || t === "o" || t === "G";
    }
    /* Profundidade SEM quadriculacao (Christyan 2026-12-18):
       nenhuma borda/bevel/AO por tile. Profundidade vem de luz,
       sombra suave apenas nas bordas REAIS (parede->piso, margem),
       manchas macro que atravessam tiles e efeitos. Superficie
       continua e harmonica; a grade logica nao aparece. */
    function artProDepthTile(mapId, x, y, t, grid) {
      if (artMode !== "pro" || !grid) return;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 471);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      if (artProSolid(t)) {
        /* so a borda real: topo acende onde o norte nao e solido,
           face sul escurece em gradiente onde o sul e andavel */
        if (!artProSolid(n)) {
          artProPx(px, py, 16, 2, "rgba(255,240,210,0.16)");
          artProPx(px, py + 2, 16, 2, "rgba(255,240,210,0.06)");
        }
        if (!artProSolid(s2)) {
          artProPx(px, py + 9, 16, 3, "rgba(0,0,0,0.16)");
          artProPx(px, py + 12, 16, 4, "rgba(0,0,0,0.30)");
        }
        if (h > 0.78) artProPx(px + 3 + Math.floor(h * 8), py + 5, 4, 2,
          "rgba(255,240,210,0.07)");
        return;
      }
      /* sombra de contato suave sob parede ao norte (gradiente) */
      if (artProSolid(n)) {
        artProPx(px, py, 16, 3, "rgba(6,10,10,0.26)");
        artProPx(px, py + 3, 16, 3, "rgba(6,10,10,0.12)");
        artProPx(px, py + 6, 16, 2, "rgba(6,10,10,0.05)");
      }
      if (t === "W" || t === "a") {
        /* espuma irregular so na margem real, em tracos */
        if (n && n !== "W" && n !== "a" && h > 0.25)
          artProPx(px + 2 + Math.floor(h * 5), py + 1, 7, 1, "rgba(240,248,240,0.5)");
        if (s2 && s2 !== "W" && s2 !== "a" && h > 0.35)
          artProPx(px + 3 + Math.floor(h * 4), py + 14, 6, 1, "rgba(240,248,240,0.45)");
        if (w && w !== "W" && w !== "a" && h > 0.45)
          artProPx(px + 1, py + 4 + Math.floor(h * 5), 1, 5, "rgba(240,248,240,0.4)");
        if (e && e !== "W" && e !== "a" && h > 0.55)
          artProPx(px + 14, py + 5 + Math.floor(h * 4), 1, 4, "rgba(240,248,240,0.4)");
        return;
      }
      /* mare umida: mancha suave, nunca o tile inteiro */
      if ((t === "s" || t === "d") && [n, s2, w, e].indexOf("W") >= 0)
        artProPx(px + 1, py + 5, 14, 7, "rgba(90,80,55,0.16)");
    }
    /* Superficie continua ?art=pro para mapas de pedra (cripta,
       minas, coracao, galeria, farol): repinta piso/parede/agua
       rasa sem junta, tijolo ou bevel do desenho base. Detalhe
       macro em celulas de 2 tiles atravessa a grade; objetos
       (fornalha, portao, trilho, portal) seguem no desenho base. */
    var ART_PRO_SURFACE = {
      cripta:           { floor: "#453F4D", floor2: "#5B5468", wall: "#322E38", wall2: "#3A3444", accent: "#9A90AC" },
      minas_de_brasa:   { floor: "#575254", floor2: "#605A5C", wall: "#333034", wall2: "#3B383C", accent: "#E07B39" },
      coracao_da_mina:  { floor: "#5A4B48", floor2: "#64524E", wall: "#372C2E", wall2: "#403436", accent: "#E07B39" },
      galeria_inundada: { floor: "#4E565C", floor2: "#576269", wall: "#2E363C", wall2: "#363F46", accent: "#7FB8C9" },
      interior_do_farol:{ floor: "#948A76", floor2: "#9E9480", wall: "#2C3943", wall2: "#34434E", accent: "#C9A66B" }
    };
    function artProSurfaceTile(mapId, x, y, t, grid) {
      if (artMode !== "pro") return false;
      var pal = ART_PRO_SURFACE[mapId];
      if (!pal || "cmCa".indexOf(t) < 0) return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 503);
      var h2 = hash2(x, y, 3);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      /* CAMADA, nao substituicao: o desenho base ja rodou e todos
         os componentes do modelo estao na tela (tapete, sarcofago,
         vela, pilar, viga, cascalho). Aqui so veu continuo que
         apaga a junta do tile + tom minimo + sombra suave; os
         marcos sao redesenhados por cima para nao sumirem. */
      if (t === "a") { /* agua rasa: veu continuo apaga listra da base */
        artProPx(px, py, 16, 16, "#2A4E5E", 0.38);
        if (h > 0.6) artProPx(px + 2 + Math.floor(h * 7), py + 6, 6, 1,
          "rgba(170,215,220,0.30)");
        if (h > 0.85) artProPx(px + 4, py + 11, 4, 1, "rgba(242,192,99,0.35)");
      } else if (t === "C") { /* parede: veu apaga tijolo, massa fica */
        artProPx(px, py, 16, 16, pal.wall, 0.90);
        if ((x & 1) === 0 && (y & 1) === 0 && hash2(x >> 1, y >> 1, 509) > 0.45)
          artProPx(px - 4, py + 3, 26, 4, pal.wall2, 0.06); artProPx(px - 1, py + 7, 20, 3, pal.wall2, 0.05); /* macro irregular */
        if (mapId === "cripta" && x % 4 === 0) { /* pilar restaurado */
          artProPx(px + 5, py, 6, 16, "#4A4670", 0.85);
          artProPx(px + 4, py + 1, 8, 2, "#5D5890", 0.85);
          artProPx(px + 4, py + 13, 8, 2, "#5D5890", 0.85);
          artProPx(px + 7, py + 3, 1, 10, "#35324E", 0.8);
        }
        if (mapId === "cripta" && typeof isTorchTile === "function" &&
            isTorchTile(x, y)) {
          artProPx(px + 7, py + 9, 2, 5, "#38291A");
          artProPx(px + 6, py + 8, 4, 2, "#7A5C22");
          artProPx(px + 7, py + 5, 2, 3, "#F2C063");
        }
        if (mapId !== "cripta" && mapId !== "interior_do_farol") {
          /* viga de suporte + lanterna das Minas restauradas */
          var abaixo = s2 || "C";
          if ((abaixo === "m" || abaixo === "n" || abaixo === "u") &&
              (x * 3 + y * 5) % 11 === 0) {
            artProPx(px + 1, py, 3, 16, "#4A3628", 0.95);
            artProPx(px + 12, py, 3, 16, "#4A3628", 0.95);
            artProPx(px, py, 16, 3, "#4A3628", 0.95);
            artProPx(px + 1, py, 1, 16, "#61493A", 0.9);
            artProPx(px + 12, py, 1, 16, "#61493A", 0.9);
            artProPx(px + 7, py + 3, 2, 3, "#38291A");
            artProPx(px + 7, py + 6, 2, 3, "#F2C063");
          }
          if (h > 0.86) artProPx(px + 3 + Math.floor(h2 * 8), py + 11, 2, 1,
            "#D66D33", 0.8); /* brasa na parede */
        }
        if (h > 0.82) artProPx(px + 3 + Math.floor(h * 7), py + 6, 3, 2,
          pal.accent, 0.12);
      } else { /* piso c/m: veu continuo, componentes por cima */
        artProPx(px, py, 16, 16, pal.floor, 0.90);
        if ((x & 1) === 0 && (y & 1) === 0 && hash2(x >> 1, y >> 1, 521) > 0.4)
          artProPx(px - 5, py + 2, 28, 5, pal.floor2, 0.06); artProPx(px - 2, py + 7, 22, 4, pal.floor2, 0.05); /* macro irregular */
        if (mapId === "cripta" && t === "c") {
          if (x === 15 && y >= 4 && y <= 17) {
            /* TAPETE violeta ate o trono — restaurado integral */
            artProPx(px + 2, py, 12, 16, "#4A2E52");
            artProPx(px + 2, py, 1, 16, "#7A5C22");
            artProPx(px + 13, py, 1, 16, "#7A5C22");
            artProPx(px + 4, py, 8, 16, "#52335C", 0.55);
            if (h > 0.6) artProPx(px + 5 + Math.floor(h2 * 5), py + 4, 3, 4,
              "#3D2644", 0.8); /* gasto */
            if (y === 4) artProPx(px + 2, py, 12, 2, "#7A5C22", 0.9);
          } else {
            var nearWall = n === "C" || s2 === "C" || w === "C" || e === "C";
            var distKing = (typeof KING_POS !== "undefined")
              ? Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y) : 99;
            if (nearWall && h2 > 0.8 && distKing > 3 && !(x === 15 && y >= 16)) {
              artProPx(px + 2, py + 3, 12, 10, "#454261"); /* sarcofago */
              artProPx(px + 3, py + 4, 10, 8, "#55507A");
              artProPx(px + 7, py + 5, 2, 6, "#35324E");
              artProPx(px + 5, py + 7, 6, 2, "#35324E");
              artProPx(px + 2, py + 3, 12, 1, "#7A5C22");
              artProPx(px + 2, py + 12, 12, 1, "rgba(0,0,0,0.35)");
            }
            if (hash2(x, y, 11) > 0.9) { /* velas no chao */
              artProPx(px + 6, py + 10, 2, 3, "#E9D9B6");
              artProPx(px + 9, py + 11, 2, 2, "#E9D9B6");
            }
            if (h > 0.93) { artProPx(px + 4, py + 12, 3, 1, "#C9BFA5", 0.9);
              artProPx(px + 5, py + 11, 1, 1, "#C9BFA5", 0.9); } /* ossos */
            if (h > 0.84) artProPx(px + 10, py + 11, 4, 3, "#4E6E4B", 0.7);
          }
        }
        if (t === "m") { /* cascalho/fuligem/brasa das Minas */
          if (hash2(x, y, 129) > 0.62) {
            artProPx(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4),
              2, 2, "#3C383E", 0.8);
            artProPx(px + 9 + Math.floor(h2 * 5), py + 3, 1, 1, "#3C383E", 0.8);
          }
          var pertoBrasa = ["F", "o"].indexOf(n) >= 0 ||
            ["F", "o"].indexOf(s2) >= 0 || ["F", "o"].indexOf(w) >= 0 ||
            ["F", "o"].indexOf(e) >= 0;
          if (pertoBrasa) { artProPx(px + 2, py + 4, 12, 4, "rgba(214,109,51,0.10)"); artProPx(px + 4, py + 8, 8, 3, "rgba(214,109,51,0.07)"); }
          if (mapId === "coracao_da_mina" && hash2(x, y, 131) > 0.9) {
            artProPx(px + 3, py + 11, 8, 1, "#2A2124", 0.85);
            artProPx(px + 5 + Math.floor(h * 5), py + 11, 2, 1, "#E07B39");
          }
        }
        if (h > 0.92) artProPx(px + 9, py + 4, 2, 1, pal.accent, 0.45);
      }
      artProDepthTile(mapId, x, y, t, grid);
      return true;
    }
    function artProBiomeDetail(mapId, x, y, t, grid) {
      if (artMode !== "pro" || mapId === "vila") return;
      var pal = ART_PRO_BIOME[mapId] || ART_PRO_BIOME.cripta;
      var px = x * TILE, py = y * TILE;
      /* detalhe MACRO: celula de 2x2 tiles, mancha atravessa a
         grade — nada de cluster repetido tile a tile */
      if (t !== "W" && t !== "a" && (x & 1) === 0 && (y & 1) === 0) {
        var mh = hash2(x >> 1, y >> 1, 461);
        if (mh > 0.42) {
          artProPx(px - 3, py + 6, 30, 4, pal[0], 0.05); artProPx(px, py + 10, 24, 3, pal[0], 0.04);
          artProPx(px + 4, py + 13, 20, 6, pal[1], 0.08);
        }
        if (mh > 0.88) artProPx(px + 12, py + 10, 3, 2, pal[3], 0.5);
      }
      artProDepthTile(mapId, x, y, t, grid);
    }
    /* ---------- Costa + Farol B Pro (etapa 2, ?art=pro) ----------
       Composicao sobre o modelo (desenho base integral primeiro):
       superficies continuas nas rampas fechadas costa/farol, macro
       que atravessa tiles, profundidade so por sombra suave nas
       bordas REAIS e tom minimo. Sem junta/bevel/listra por tile.
       Grade, colisao, quests e posicoes intactos. */
    function artProCostaTile(x, y, t, grid) {
      if (artMode !== "pro") return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 479);
      var h2 = hash2(x, y, 541);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      var waterNb = [n, s2, w, e].filter(function (v) { return v === "W"; }).length;
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 547) > 0.42;
      if (t === "W") {
        var pool = waterNb <= 1 && x >= 0 && y >= 0 && grid && y < grid.length && x < grid[y].length;
        if (pool) {
          /* Poca de mare ORGANICA sobre o piso r (sem buraco/bloco):
             halo molhado irregular + agua em lobos de largura
             variavel por hash (3 silhuetas), cantos livres, sem
             moldura/espuma em quadro. Rampa fluid fechada da Costa. */
          /* etapa 10 coesao: mesma base/alpha/macro do piso r —
             o quadrado do tile da poca nao aparece mais */
          artProPx(px, py, 16, 16, "#978A70");
          if (macro) { artProPx(px - 4, py + 3, 27, 8, "#A89A86", 0.13);
            artProPx(px + 2, py + 11, 19, 5, "#7E786C", 0.11); }
          var ox = h > 0.66 ? 2 : h > 0.33 ? 0 : -1;
          var ww = h > 0.66 ? 8 : h > 0.33 ? 11 : 9;
          artProPx(px + 3 + ox, py + 4, ww - 2, 2, "#625E54", 0.45);
          artProPx(px + 2 + ox, py + 6, ww, 4, "#625E54", 0.38);
          artProPx(px + 4 + ox, py + 10, ww - 3, 2, "#625E54", 0.42);
          artProPx(px + 5 + ox, py + 5, ww - 5, 1, "#3E7E84");
          artProPx(px + 3 + ox, py + 6, ww - 1, 2, "#2C5E66");
          artProPx(px + 4 + ox, py + 8, ww - 3, 2, "#26525C");
          artProPx(px + 6 + ox, py + 10, ww - 6, 1, "#3E7E84", 0.9);
          if (h2 > 0.5) artProPx(px + 2 + ox, py + 7, 2, 2, "#2C5E66", 0.85);
          if (h2 < 0.4) artProPx(px + 3 + ox + ww - 2, py + 8, 2, 2, "#26525C", 0.8);
          artProPx(px + 5 + ox, py + 6, 3, 1, "rgba(220,245,240,0.55)");
          if (h > 0.65) artProPx(px + 8 + ox, py + 9, 2, 1,
            "rgba(220,245,240,0.4)");
          if (h2 > 0.78) { /* estrela/concha na borda da poca */
            artProPx(px + 12, py + 12, 2, 1, "#C98A6B", 0.9);
            artProPx(px + 12, py + 11, 1, 1, "#C98A6B", 0.9); }
          artProPx(px + 2 + ox, py + 12, 9, 1, "rgba(0,0,0,0.16)");
        } else {
          /* Mar continuo: base unica da rampa fluid, profundidade
             so por veu alpha irregular que atravessa tiles (sem
             faixa y%4, sem xadrez), raso claro junto a margem real. */
          artProPx(px, py, 16, 16, "#2C5E66", 0.62);
          if (waterNb === 4 && macro) {
            artProPx(px - 5, py + 2, 28, 6, "#1E4048", 0.20);
            artProPx(px - 1, py + 8, 22, 5, "#1E4048", 0.15);
          }
          if (waterNb <= 2) artProPx(px, py, 16, 16, "#5A9E9E", 0.13);
          if (h > 0.72) artProPx(px + 2 + Math.floor(h * 7), py + 4 + Math.floor(h2 * 8), 6, 1,
            "rgba(132,190,180,0.30)");
          if (h > 0.82) artProPx(px + 4, py + 11, 5, 1,
            "rgba(220,245,240,0.24)");
          /* espuma quebrada em segmentos, so na margem real */
          if (n && n !== "W" && h > 0.2)
            artProPx(px + 1 + Math.floor(h2 * 4), py, 6 + Math.floor(h * 6), 1,
              "rgba(240,248,240,0.5)");
          if (s2 && s2 !== "W" && h2 > 0.25)
            artProPx(px + 2 + Math.floor(h * 4), py + 15, 5 + Math.floor(h2 * 7), 1,
              "rgba(240,248,240,0.45)");
          if (w && w !== "W" && h > 0.35)
            artProPx(px, py + 2 + Math.floor(h2 * 4), 1, 5 + Math.floor(h * 6),
              "rgba(240,248,240,0.4)");
          if (e && e !== "W" && h2 > 0.35)
            artProPx(px + 15, py + 3 + Math.floor(h * 4), 1, 4 + Math.floor(h2 * 6),
              "rgba(240,248,240,0.4)");
        }
        return true;
      }
      if (t === "r") { /* PISO de pedra clara quente (andavel):
           valor alto calcario — nunca o tom da parede. Base unica,
           macro suave atravessando tiles, fissura/alga esparsas;
           nada de mancha repetida tile a tile. */
        artProPx(px, py, 16, 16, "#94876E", 0.94);
        if (macro) { artProPx(px - 4, py + 3, 27, 8, "#A89A86", 0.13);
          artProPx(px + 2, py + 11, 19, 5, "#7E786C", 0.11); }
        if (h > 0.78) { artProPx(px + 3 + Math.floor(h2 * 7), py + 8, 4, 1,
            "#625E54", 0.45);
          artProPx(px + 6 + Math.floor(h2 * 7), py + 9, 1, 2, "#625E54", 0.35); }
        if (waterNb) { /* pedra umida + alga/craca junto a agua */
          artProPx(px + 3, py + 5, 9, 3, "rgba(74,70,64,0.30)");
          if (h2 > 0.45) artProPx(px + 2 + Math.floor(h * 8), py + 12, 4, 2,
            "#50643A", 0.55);
          if (h > 0.7) artProPx(px + 11, py + 3, 2, 1, "#D8CDB4", 0.85);
        }
        if (h > 0.92) artProPx(px + 11, py + 3, 2, 1, "#B8B2A0", 0.9);
        if (n === "C") { artProPx(px, py, 16, 4, "rgba(18,16,13,0.34)");
          artProPx(px, py + 4, 16, 2, "rgba(18,16,13,0.16)"); }
        return true; /* sem bevel do depthTile: grade nao volta */
      } else if (t === "s" || t === "d") {
        /* areia da rampa ground: veu leve preserva concha/estrela/
           capim do modelo; duna e umidade em macro, sem bloco */
        var wet = t === "d" || waterNb > 0;
        artProPx(px, py, 16, 16, wet ? "#A8905E" : "#C2AA74", 0.60);
        if (macro) { artProPx(px - 4, py + 5, 27, 5,
            wet ? "#8A764E" : "#D8C28E", 0.08);
          artProPx(px + 1, py + 11, 21, 4, wet ? "#8A764E" : "#A8905E", 0.10); }
        if (wet && waterNb) artProPx(px + 2, py + 9, 11, 3,
          "rgba(110,90,62,0.28)"); /* faixa umida da mare */
        if (h > 0.9) artProPx(px + 6, py + 6, 2, 1, "#EBD9AC", 0.9);
        if (h < 0.07) { artProPx(px + 7, py + 3, 1, 4, "#6A7F4C", 0.9);
          artProPx(px + 9, py + 5, 1, 3, "#50643A", 0.9); }
      } else if (t === "p") { /* tabuas de destroco continuas:
           veio longo, junta so onde o hash manda (sem listra
           horizontal por tile), prego e corda esparsos */
        artProPx(px, py, 16, 16, "#66503A", 0.80);
        if (macro) artProPx(px - 4, py + 4, 27, 7, "#84684C", 0.28);
        if (h > 0.55) artProPx(px + 1, py + 3 + Math.floor(h2 * 9), 13, 1,
          "rgba(58,42,28,0.32)"); /* veio */
        if (h2 > 0.72) artProPx(px + 4 + Math.floor(h * 8), py, 1, 16,
          "rgba(58,42,28,0.30)"); /* junta de tabua, rara */
        if (h > 0.85) artProPx(px + 6, py + 11, 1, 1, "#2E2A26");
        if (h > 0.7) artProPx(px + 5, py + 6, 6, 1, "#C0A678", 0.75);
        if (waterNb) artProPx(px, py + 13, 16, 3, "rgba(44,94,102,0.40)");
        if (n === "C") artProPx(px, py, 16, 3, "rgba(18,16,13,0.30)");
      } else if (t === "C") { /* PAREDE/penhasco (solido): valor
           baixo carvao quente, vertical — o oposto do piso claro.
           Sem faixa vertical por tile; estrato macro, topo so na
           borda norte, face sul escura le altura, nao chao. */
        artProPx(px, py, 16, 16, "#4A4640", 0.94);
        if (macro) { artProPx(px - 4, py + 5, 27, 6, "#625E54", 0.22);
          artProPx(px - 1, py + 11, 21, 4, "#35312C", 0.25); }
        if (n !== "C") { artProPx(px, py, 16, 3, "#7E786C");
          artProPx(px, py + 3, 16, 1, "#35312C"); }
        if (h > 0.82) artProPx(px + 3 + Math.floor(h2 * 9), py + 6, 1, 5,
          "#35312C", 0.65); /* fissura/escorrido de sal */
        if (s2 !== "C") { /* face sul: parede sobre o piso */
          artProPx(px, py + 10, 16, 6, "#35312C");
          artProPx(px, py + 10, 16, 1, "#8E8270");
          artProPx(px, py + 15, 16, 1, "rgba(0,0,0,0.5)");
        }
        if (waterNb && h > 0.68) { /* alga + cracas na base molhada */
          artProPx(px + 2, py + 13, 6, 2, "#50643A", 0.6);
          artProPx(px + 10, py + 12, 2, 2, "#D8CDB4", 0.55); }
        return true; /* sem depthTile: contraste ja e a leitura */
      } else if (t === "#") { /* estrada de terra batida continua */
        artProPx(px, py, 16, 16, "#A68C62", 0.78);
        if (macro) artProPx(px - 4, py + 4, 27, 7, "#C0A678", 0.22);
        if (h > 0.6) artProPx(px + 3 + Math.floor(h2 * 8), py + 9, 3, 2,
          "#8A7250", 0.8); /* pedra solta */
        if (h2 > 0.85) artProPx(px + 9, py + 4, 4, 1, "#6E5A3E", 0.5);
      } else if (t === "V") { /* portal: arco do modelo preservado,
           so tom minimo e brilho de destino por cima */
        artProPx(px, py, 16, 16, "#8A7250", 0.20);
        artProPx(px + 7, py + 1, 2, 3, "#D9B878", 0.9);
      } else return false;
      artProDepthTile("costa_do_naufragio", x, y, t, grid);
      return true;
    }
    /* Interior do Farol Partido proprio (nao herda a Costa): salao
       de pedra quente da rampa farol, corredor de tabuas com tapete
       bronze continuo, colunas com capitel/base, janelas estreitas
       na parede norte. Componentes do modelo preservados: lanterna
       ao norte, placa de saida, portal V ao sul, Ivo e encontros. */
    function artProFarolTile(x, y, t, grid) {
      if (artMode !== "pro") return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 557);
      var h2 = hash2(x, y, 563);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 569) > 0.42;
      if (t === "r") { /* piso do salao: pedra quente, valor medio-
           alto; laje so em macro, sem fissura em L por tile */
        artProPx(px, py, 16, 16, "#8A7E6E", 0.95);
        if (macro) { artProPx(px - 4, py + 3, 27, 8, "#A89A86", 0.13);
          artProPx(px + 2, py + 11, 19, 5, "#625E54", 0.12); }
        if (h > 0.86) artProPx(px + 4 + Math.floor(h2 * 7), py + 10, 3, 1,
          "#625E54", 0.5); /* desgaste esparso */
        if (h2 > 0.93) artProPx(px + 10, py + 4, 2, 1, "#B8B2A0", 0.8);
        if (n === "C") { artProPx(px, py, 16, 4, "rgba(18,16,13,0.36)");
          artProPx(px, py + 4, 16, 2, "rgba(18,16,13,0.18)"); }
        if (w === "p" || e === "p") /* luz quente vaza do corredor */
          artProPx(w === "p" ? px : px + 13, py + 3, 3, 10,
            "rgba(217,184,120,0.10)");
        return true;
      }
      if (t === "p") { /* corredor: tabua escura + tapete bronze
           continuo (vertical x15, horizontal y17), sem junta */
        artProPx(px, py, 16, 16, "#4A382A", 0.92);
        if (macro) artProPx(px - 4, py + 4, 27, 7, "#66503A", 0.30);
        if (h > 0.6) artProPx(px + 1, py + 3 + Math.floor(h2 * 9), 13, 1,
          "rgba(30,20,14,0.35)");
        var vert = w !== "p" || e !== "p";
        var horiz = n !== "p" || s2 !== "p";
        if (vert && horiz) { /* cruzamento: losango do tapete */
          artProPx(px + 4, py + 4, 8, 8, "#7A3B34");
          artProPx(px + 6, py + 6, 4, 4, "#8D4145");
          artProPx(px + 7, py + 7, 2, 2, "#D9B878");
        } else if (vert) {
          artProPx(px + 5, py, 6, 16, "#7A3B34");
          artProPx(px + 5, py, 1, 16, "#B08D57", 0.85);
          artProPx(px + 10, py, 1, 16, "#B08D57", 0.85);
          if (h > 0.55) artProPx(px + 7, py + 6, 2, 3, "#8D4145", 0.8);
        } else {
          artProPx(px, py + 5, 16, 6, "#7A3B34");
          artProPx(px, py + 5, 16, 1, "#B08D57", 0.85);
          artProPx(px, py + 10, 16, 1, "#B08D57", 0.85);
          if (h > 0.55) artProPx(px + 6, py + 7, 3, 2, "#8D4145", 0.8);
        }
        return true;
      }
      if (t === "C") { /* parede/coluna do salao: carvao quente,
           valor baixo contra o piso; coluna solta ganha capitel */
        var fora = x < 0 || y < 0 || !grid || y >= grid.length || x >= grid[y].length;
        if (fora) { artProPx(px, py, 16, 16, "#35312C"); return true; }
        var solta = n !== "C" && s2 !== "C" && w !== "C" && e !== "C";
        /* coluna = corrida vertical inteira, pontas inclusive: ponta
           fora da deteccao virava bloco escuro de parede empilhado */
        var coluna = !solta && (n === "C" || s2 === "C") && w !== "C" && e !== "C";
        artProPx(px, py, 16, 16, "#3E3A34", 0.96);
        if (macro) artProPx(px - 4, py + 5, 27, 6, "#4A4640", 0.30);
        if (coluna || solta) {
          /* etapa 6: coluna assentada no piso do salao — antes o tile
             inteiro escuro lia nicho/porta no chao (residuo etapa 2) */
          artProPx(px, py, 16, 16, "#8A7E6E", 0.95); /* piso em volta */
          artProPx(px + 6, py + 13, 10, 3, "rgba(18,16,13,0.30)"); /* sombra SE */
          artProPx(px + 4, py, 8, 16, "#7E786C");     /* fuste pedra quente */
          artProPx(px + 4, py, 3, 16, "#9A9484", 0.9); /* luz NW */
          artProPx(px + 10, py, 2, 16, "#4A4640");     /* sombra SE */
          artProPx(px + 7, py, 1, 16, "#B8B2A0", 0.35); /* aresta viva */
          /* capitel/base claros e estreitos: bloco escuro largo lia
             caixa empilhada, nao coluna (rejeicao interna etapa 6) */
          if (n !== "C") { artProPx(px + 2, py, 12, 2, "#9A9484");
            artProPx(px + 2, py + 2, 12, 1, "#B08D57", 0.7); }
          if (s2 !== "C") { artProPx(px + 2, py + 14, 12, 2, "#625E54");
            artProPx(px + 2, py + 13, 12, 1, "#B08D57", 0.55); }
        } else {
          if (n !== "C") { artProPx(px, py, 16, 3, "#625E54");
            artProPx(px, py + 3, 16, 1, "#2E2A26"); }
          if (s2 !== "C") { artProPx(px, py + 10, 16, 6, "#2E2A26");
            artProPx(px, py + 10, 16, 1, "#7E786C"); }
          /* janela estreita so na parede norte do salao */
          if (y === 0 && x % 5 === 2) {
            artProPx(px + 6, py + 4, 4, 9, "#20242A");
            artProPx(px + 7, py + 5, 2, 7, "#7EA4B4", 0.85);
            artProPx(px + 7, py + 8, 2, 1, "#20242A");
          }
          if (h > 0.88) artProPx(px + 4 + Math.floor(h2 * 8), py + 7, 2, 1,
            "#B08D57", 0.35); /* bronze gasto raro */
        }
        return true;
      }
      if (t === "V") { /* arco de saida do modelo + soleira */
        artProPx(px, py, 16, 16, "#625E54", 0.35);
        artProPx(px + 7, py + 1, 2, 3, "#D9B878", 0.95);
        artProPx(px + 2, py + 14, 12, 2, "#9A9484", 0.9);
        return true;
      }
      return false;
    }
    /* ---------- Cripta Sombria B Pro (etapa 3, ?art=pro) ----------
       Composicao sobre o modelo (desenho base integral primeiro):
       superficies continuas na rampa fechada cripta-sombria
       (cinza-violeta dessaturado, osso, bronze, vinho do tapete),
       macro que atravessa tiles, profundidade so por sombra suave
       nas bordas REAIS e tom minimo — sem junta/tijolo/quadricula.
       Chao x parede de relance: piso valor medio, parede carvao.
       Componentes do modelo preservados nos mesmos lugares e
       melhorados: tapete ate o boss, sarcofagos junto as paredes,
       velas, ossos, pilares x%4, tochas, escada de saida, marcos
       de quadrante. Grade/colisao/quests/save intactos. */
    function artProCriptaTile(x, y, t, grid) {
      if (artMode !== "pro") return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 661);
      var h2 = hash2(x, y, 3);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 667) > 0.42;
      var fora = x < 0 || y < 0 || !grid || y >= grid.length ||
        x >= grid[y].length;
      if (t === "C") { /* PAREDE carvao-violeta, valor baixo */
        if (fora) { artProPx(px, py, 16, 16, "#232028"); return true; }
        var solto = n === "c" && s2 === "c" && w === "c" && e === "c";
        if (solto) { /* pilar interno do mapa: coluna assentada */
          artProPx(px, py, 16, 16, "#5B5468", 0.88); /* piso em volta */
          artProPx(px + 2, py + 13, 12, 3, "rgba(18,16,13,0.4)");
          artProPx(px + 4, py + 1, 8, 14, "#4E465C");
          artProPx(px + 4, py + 1, 3, 14, "#655C76", 0.95);
          artProPx(px + 10, py + 1, 2, 14, "#232028", 0.9);
          artProPx(px + 2, py, 12, 3, "#655C76");
          artProPx(px + 2, py + 3, 12, 1, "#C9A66B", 0.6);
          artProPx(px + 2, py + 12, 12, 3, "#322E38");
          artProPx(px + 2, py + 11, 12, 1, "#C9A66B", 0.45);
          return true;
        }
        artProPx(px, py, 16, 16, "#322E38", 0.97);
        if (macro) { artProPx(px - 4, py + 3, 27, 7, "#3A3444", 0.22);
          artProPx(px + 1, py + 11, 21, 4, "#232028", 0.18); }
        if (n !== "C") { /* topo norte acende (luz NW) */
          artProPx(px, py, 16, 3, "#4E465C", 0.9);
          artProPx(px, py + 3, 16, 1, "#232028", 0.8);
        }
        if (s2 !== "C") { /* face sul em sombra suave */
          artProPx(px, py + 10, 16, 6, "#232028", 0.55);
          artProPx(px, py + 10, 16, 1, "#655C76", 0.55);
        }
        if (x % 4 === 0 && (n === "C" || s2 === "C")) {
          /* pilar do modelo, melhorado: fuste com luz NW/sombra SE,
             capitel e base com filete de bronze gasto */
          artProPx(px + 5, py, 6, 16, "#4E465C", 0.95);
          artProPx(px + 5, py, 2, 16, "#655C76", 0.9);
          artProPx(px + 10, py, 1, 16, "#232028", 0.9);
          if (n !== "C") { artProPx(px + 3, py, 10, 3, "#655C76");
            artProPx(px + 3, py + 3, 10, 1, "#C9A66B", 0.6); }
          if (s2 !== "C") { artProPx(px + 3, py + 13, 10, 3, "#232028");
            artProPx(px + 3, py + 12, 10, 1, "#C9A66B", 0.45); }
        }
        if (typeof isTorchTile === "function" && isTorchTile(x, y)) {
          /* tocha do modelo: fuligem, suporte de bronze, nucleo da
             chama estatico (a chama viva e o drawTileAnim) */
          artProPx(px + 5, py + 1, 6, 5, "rgba(18,16,13,0.35)");
          artProPx(px + 7, py + 9, 2, 5, "#38291A");
          artProPx(px + 6, py + 8, 4, 2, "#8A5A1E");
          artProPx(px + 7, py + 5, 2, 3, "#E8B45A");
          artProPx(px + 7, py + 6, 1, 2, "#FFF3C4");
        } else if (h > 0.88) { /* musgo morto raro na base */
          artProPx(px + 3 + Math.floor(h2 * 8), py + 12, 4, 2,
            "#46543A", 0.55);
        }
        return true;
      }
      if (t === "X") { /* escada de saida: luz do dia, degraus */
        artProPx(px, py, 16, 16, "#322E38");
        artProPx(px + 3, py, 10, 16, "#554C40", 0.85);
        artProPx(px + 5, py, 6, 9, "#E8D9AE", 0.55);
        artProPx(px + 3, py + 3, 10, 2, "#756C84");
        artProPx(px + 4, py + 7, 8, 2, "#655C76");
        artProPx(px + 5, py + 11, 6, 2, "#4E465C");
        artProPx(px + 3, py + 3, 10, 1, "#C9A66B", 0.7);
        artProPx(px, py, 3, 16, "#232028"); artProPx(px + 13, py, 3, 16, "#232028");
        return true;
      }
      if (t !== "c") return false;
      /* PISO de pedra funeraria: valor medio contra a parede */
      artProPx(px, py, 16, 16, "#5B5468", 0.88);
      if (macro) { artProPx(px - 5, py + 2, 29, 8, "#756C84", 0.08);
        artProPx(px - 1, py + 11, 23, 5, "#322E38", 0.09); }
      if (n === "C") { /* sombra de contato suave sob a parede */
        artProPx(px, py, 16, 4, "rgba(18,16,13,0.34)");
        artProPx(px, py + 4, 16, 2, "rgba(18,16,13,0.16)");
      }
      var distKing = (typeof KING_POS !== "undefined")
        ? Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y) : 99;
      if (distKing <= 2 && !(x === 15 && y >= 3)) {
        /* estrado do trono: tom elevado + runa bronze discreta */
        artProPx(px, py, 16, 16, "#5B5468", 0.35);
        if (distKing === 2) artProPx(px + 7, py + 7, 2, 2,
          "#C9A66B", 0.5);
      }
      if (x === 15 && y >= 3 && y <= 17) {
        /* TAPETE vinho continuo da escada ATE O BOSS (y=3, sob o
           Rei; antes parava em y=4): bordas de bronze, centro
           gasto, losango raro, franja no fim sul */
        artProPx(px + 2, py, 12, 16, "#5E2A3E");
        artProPx(px + 4, py, 8, 16, "#6E3448", 0.8);
        artProPx(px + 2, py, 1, 16, "#C9A66B", 0.85);
        artProPx(px + 13, py, 1, 16, "#C9A66B", 0.85);
        if (y % 4 === 0) { /* losango do eixo, sem repetir por tile */
          artProPx(px + 7, py + 5, 2, 6, "#C9A66B", 0.55);
          artProPx(px + 5, py + 7, 6, 2, "#C9A66B", 0.55);
          artProPx(px + 7, py + 7, 2, 2, "#E8B45A", 0.7);
        }
        if (h > 0.62) artProPx(px + 5 + Math.floor(h2 * 5), py + 3,
          3, 5, "#4A2233", 0.7); /* gasto */
        if (y === 3) artProPx(px + 2, py, 12, 2, "#C9A66B", 0.8);
        if (y === 17) { artProPx(px + 2, py + 14, 12, 1, "#C9A66B", 0.8);
          artProPx(px + 3, py + 15, 1, 1, "#E9D9B6", 0.8);
          artProPx(px + 7, py + 15, 1, 1, "#E9D9B6", 0.8);
          artProPx(px + 11, py + 15, 1, 1, "#E9D9B6", 0.8); }
        return true;
      }
      var nearWall = n === "C" || s2 === "C" || w === "C" || e === "C";
      if (nearWall && h2 > 0.8 && distKing > 3 && !(x === 15 && y >= 16)) {
        /* sarcofago do modelo no mesmo lugar, melhorado: tampa com
           efigie (cabeca/ombros), filete bronze, sombra SE — sem a
           cruz-caixa do desenho base */
        artProPx(px + 3, py + 13, 12, 2, "rgba(18,16,13,0.4)");
        artProPx(px + 2, py + 3, 12, 10, "#4E465C");
        artProPx(px + 3, py + 4, 10, 8, "#7E7492");
        artProPx(px + 3, py + 4, 10, 2, "#9A90AC", 0.9); /* luz NW */
        artProPx(px + 11, py + 4, 2, 8, "#3A3444", 0.9);  /* sombra SE */
        artProPx(px + 6, py + 5, 4, 3, "#9A90AC");        /* cabeca */
        artProPx(px + 5, py + 8, 6, 2, "#7E7492");        /* ombros */
        artProPx(px + 7, py + 10, 2, 2, "#C9A66B", 0.8);  /* fecho */
        artProPx(px + 2, py + 3, 12, 1, "#C9A66B", 0.65);
        if (h > 0.7) artProPx(px + 4, py + 11, 3, 1, "#322E38", 0.8);
        return true;
      }
      if (hash2(x, y, 11) > 0.9) {
        /* velas do modelo no mesmo lugar: cluster de 3 alturas com
           cera escorrida e poça de cera (chama no drawTileAnim) */
        artProPx(px + 4, py + 13, 9, 2, "#8A7B60", 0.5);
        artProPx(px + 5, py + 9, 2, 5, "#E9D9B6");
        artProPx(px + 8, py + 7, 2, 7, "#E4D6B2");
        artProPx(px + 11, py + 10, 2, 4, "#D8C6A8");
        artProPx(px + 8, py + 9, 1, 3, "#C9BFA5");
        artProPx(px + 5, py + 8, 2, 1, "#F6D98A", 0.9);
        artProPx(px + 8, py + 6, 2, 1, "#F6D98A", 0.95);
        return true;
      }
      if (h > 0.955) { /* ossos raros: cranio + costela */
        artProPx(px + 4, py + 11, 6, 1, "#C9BFA5", 0.75);
        artProPx(px + 4, py + 10, 2, 1, "#C9BFA5", 0.75);
        artProPx(px + 8, py + 12, 2, 1, "#C9BFA5", 0.7);
        artProPx(px + 11, py + 9, 3, 2, "#8A7B60", 0.6);
      } else if (h > 0.86) { /* cascalho/poeira esparso */
        artProPx(px + 3 + Math.floor(h2 * 8), py + 11, 3, 1,
          "#756C84", 0.45);
        artProPx(px + 9, py + 5, 2, 1, "#322E38", 0.5);
      }
      if (h2 > 0.92) artProPx(px + 10, py + 12, 4, 2, "#46543A", 0.5);
      return true;
    }
    /* Marcos de quadrante da Cripta redesenhados (entidade marco):
       mesma posicao/rotulo do modelo, identidade semantica de cada
       um — sarcofago aberto, estatua caida, grade com correntes,
       monte de velas, tapete do eixo ligando ao tapete central. */
    function artProMarcoCripta(mk, px, py) {
      if (artMode !== "pro") return false;
      var k = mk.kind, flick = (typeof prefReduceFlash !== "undefined" &&
        prefReduceFlash) ? 0 : (typeof tick !== "undefined" ?
        Math.floor(tick / 9) % 2 : 0);
      artProPx(px + 2, py + 14, 12, 2, "rgba(18,16,13,0.4)");
      if (k === "sarcofago") { /* aberto: tampa deslocada, interior */
        artProPx(px + 2, py + 5, 12, 9, "#4E465C");
        artProPx(px + 4, py + 7, 8, 5, "#14121A");
        artProPx(px + 5, py + 8, 6, 3, "#E4D6B2", 0.9); /* mortalha */
        artProPx(px + 6, py + 8, 2, 2, "#C9BFA5");
        artProPx(px + 1, py + 2, 8, 4, "#655C76");       /* tampa ajar */
        artProPx(px + 1, py + 2, 8, 1, "#7E7492");
        artProPx(px + 2, py + 5, 12, 1, "#C9A66B", 0.7);
        artProPx(px + 12, py + 8, 2, 4, "#322E38", 0.9);
      } else if (k === "estatua") { /* caida: torso, cabeca, pedestal */
        artProPx(px + 2, py + 12, 12, 3, "#4E465C");
        artProPx(px + 2, py + 12, 12, 1, "#655C76");
        artProPx(px + 4, py + 8, 7, 4, "#7E7492");
        artProPx(px + 4, py + 8, 7, 1, "#9A90AC");
        artProPx(px + 12, py + 9, 3, 3, "#7E7492");       /* cabeca */
        artProPx(px + 13, py + 10, 1, 1, "#322E38");
        artProPx(px + 6, py + 10, 3, 1, "#46543A", 0.7);  /* musgo */
        artProPx(px + 3, py + 6, 2, 2, "#655C76");        /* fragmento */
      } else if (k === "grade") { /* barras + corrente + cadeado */
        artProPx(px + 2, py + 2, 12, 12, "#232028", 0.85);
        for (var gi = 0; gi < 4; gi++) {
          artProPx(px + 3 + gi * 3, py + 3, 1, 11, "#655C76");
          artProPx(px + 3 + gi * 3, py + 3, 1, 2, "#9A90AC", 0.8);
        }
        artProPx(px + 2, py + 5, 12, 1, "#4E465C");
        artProPx(px + 2, py + 11, 12, 1, "#4E465C");
        artProPx(px + 3, py + 6, 2, 1, "#8A7B60");        /* corrente */
        artProPx(px + 6, py + 7, 2, 1, "#8A7B60");
        artProPx(px + 9, py + 8, 2, 1, "#8A7B60");
        artProPx(px + 7, py + 9, 3, 3, "#C9A66B");        /* cadeado */
        artProPx(px + 8, py + 10, 1, 1, "#38291A");
      } else if (k === "velas") { /* monte: 5 alturas, cera, chama */
        artProPx(px + 2, py + 13, 12, 2, "#8A7B60", 0.55);
        artProPx(px + 3, py + 9, 2, 5, "#E9D9B6");
        artProPx(px + 6, py + 6, 2, 8, "#E4D6B2");
        artProPx(px + 9, py + 8, 2, 6, "#E9D9B6");
        artProPx(px + 12, py + 10, 2, 4, "#D8C6A8");
        artProPx(px + 6, py + 8, 1, 4, "#C9BFA5");
        artProPx(px + 3, py + 7 + flick, 2, 2, "#E8B45A");
        artProPx(px + 6, py + 4, 2, 2, "#F6D98A");
        artProPx(px + 9, py + 6 + (1 - flick), 2, 2, "#E8B45A");
        artProPx(px + 12, py + 8 + flick, 2, 2, "#E8B45A");
      } else if (k === "tapete") { /* eixo: liga ao tapete central */
        artProPx(px, py + 4, 16, 8, "#5E2A3E");
        artProPx(px, py + 6, 16, 4, "#6E3448", 0.8);
        artProPx(px, py + 4, 16, 1, "#C9A66B", 0.85);
        artProPx(px, py + 11, 16, 1, "#C9A66B", 0.85);
        artProPx(px + 7, py + 7, 2, 2, "#E8B45A", 0.7);
      } else return false;
      return true;
    }
    /* Bau atras do Rei (estado aberto/fechado preservado) */
    function artProCryptChest(open, px, py) {
      if (artMode !== "pro") return false;
      artProPx(px + 2, py + 14, 12, 2, "rgba(18,16,13,0.45)");
      artProPx(px + 2, py + 7, 12, 7, "#4A3421");
      artProPx(px + 2, py + 7, 12, 2, "#61493A");
      artProPx(px + 2, py + (open ? 2 : 4), 12, 4, "#6B4A2C");
      artProPx(px + 2, py + (open ? 2 : 4), 12, 1, "#8A6F42");
      artProPx(px + 7, py + (open ? 2 : 4), 2, 10, "#C9A66B", 0.9);
      artProPx(px + 7, py + 8, 2, 2, "#8D4145"); /* gema vinho */
      if (open) { artProPx(px + 4, py + 5, 8, 2, "#F2C063");
        artProPx(px + 6, py + 4, 4, 1, "#FFF3C4", 0.9); }
      return true;
    }
    /* ---------- Minas + Coracao + Galeria B Pro (etapa 4) ----------
       Composicao sobre o modelo (desenho base integral primeiro),
       gate B de Pedraverde: superficies continuas nas rampas
       fechadas de cada bioma, macro que atravessa tiles,
       profundidade so por sombra suave nas bordas REAIS e tom
       minimo — sem junta/bevel/listra por tile. Componentes do
       modelo preservados nos mesmos lugares: vigas de escoramento
       com lanterna (mesma regra deterministica), cascalho,
       fuligem perto de brasa, trilho, fornalha, escoria, fumaca,
       portal, portao e cristais/fissuras do Coracao. Galeria tem
       funcao propria (sem heranca das Minas): agua profunda
       continua, pedra molhada, fungo palido raro. Grade, colisao,
       quests, posicoes, save e coop intactos. */
    function artProMinasTile(mapId, x, y, t, grid) {
      if (artMode !== "pro") return false;
      var cor = mapId === "coracao_da_mina";
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 751);
      var h2 = hash2(x, y, 3);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 757) > 0.42;
      var fora = x < 0 || y < 0 || !grid || y >= grid.length ||
        x >= grid[y].length;
      /* rampas fechadas: minas basalto quente x coracao rocha
         quase negra/veio de ouro/cristal-ember (nunca a mesma
         mina mais escura) */
      var P = cor
        ? { floor: "#453A40", floor2: "#55464C", wall: "#1E1A20",
            wall2: "#2E2830", wallTop: "#423A44", wood: "#483642",
            wood2: "#5E4A56", ember: "#C04A4A", ember2: "#E07A6A",
            gold: "#B08D57", soot: "#120E12" }
        : { floor: "#544236", floor2: "#6E5848", wall: "#2A201A",
            wall2: "#3E3026", wallTop: "#544236", wood: "#4A3420",
            wood2: "#66482C", ember: "#E07C1E", ember2: "#F6B04A",
            gold: "#A27C50", soot: "#1E140E" };
      if (t === "C") { /* PAREDE basalto/rocha negra, valor baixo */
        if (fora) { artProPx(px, py, 16, 16, P.wall); return true; }
        artProPx(px, py, 16, 16, P.wall, 0.97);
        if (macro) { artProPx(px - 4, py + 3, 27, 7, P.wall2, 0.35);
          artProPx(px + 1, py + 11, 21, 4, P.soot, 0.30); }
        if (n !== "C") { /* topo norte acende (luz NW) */
          artProPx(px, py, 16, 3, P.wallTop, 0.85);
          artProPx(px, py + 3, 16, 1, P.soot, 0.7);
        }
        if (s2 !== "C") { /* face sul em sombra suave + fuligem */
          artProPx(px, py + 10, 16, 6, P.soot, 0.45);
          artProPx(px, py + 10, 16, 1, P.wallTop, 0.5);
        }
        /* estrato/veio esparso: nunca listra por tile */
        if (h > 0.86) artProPx(px + 2 + Math.floor(h2 * 6), py + 6,
          6, 1, cor ? P.gold : P.wallTop, cor ? 0.55 : 0.4);
        if (cor && h > 0.965) { /* cristal-ember na parede, raro */
          artProPx(px + 6 + Math.floor(h2 * 4), py + 8, 3, 5, "#701E2C");
          artProPx(px + 7 + Math.floor(h2 * 4), py + 6, 2, 3, "#9A2E3A");
          artProPx(px + 7 + Math.floor(h2 * 4), py + 7, 1, 2, P.ember2, 0.9);
        } else if (!cor && h > 0.9) { /* brasa no veio, rara */
          artProPx(px + 3 + Math.floor(h2 * 8), py + 11, 2, 1, P.ember, 0.85);
        }
        /* viga de escoramento + lanterna do modelo, mesmos lugares
           (regra deterministica original), melhoradas: madeira com
           luz NW, travessa, cunha, lanterna de ferro pendurada */
        var abaixo = s2 || "C";
        if ((abaixo === "m" || abaixo === "n" || abaixo === "u") &&
            (x * 3 + y * 5) % 11 === 0) {
          artProPx(px + 1, py, 3, 16, P.wood);
          artProPx(px + 12, py, 3, 16, P.wood);
          artProPx(px + 1, py, 1, 16, P.wood2, 0.95);
          artProPx(px + 12, py, 1, 16, P.wood2, 0.6);
          artProPx(px, py, 16, 3, P.wood);
          artProPx(px, py, 16, 1, P.wood2, 0.9);
          artProPx(px + 4, py + 3, 2, 2, P.wood2, 0.8); /* cunhas */
          artProPx(px + 10, py + 3, 2, 2, P.wood2, 0.8);
          artProPx(px + 7, py + 3, 2, 2, "#38291A");   /* gancho */
          artProPx(px + 6, py + 5, 4, 5, "#2E2A26");   /* gaiola */
          artProPx(px + 7, py + 6, 2, 3, "#F6B04A");   /* nucleo */
          artProPx(px + 7, py + 6, 1, 2, "#FFF3C4");
          artProPx(px + 6, py + 10, 4, 1, "#38291A");
        }
        return true;
      }
      if ("mnuFoPD".indexOf(t) < 0) return false;
      /* PISO de cinza quente: valor medio contra a parede */
      artProPx(px, py, 16, 16, P.floor, 0.92);
      if (macro) { artProPx(px - 5, py + 2, 29, 8, P.floor2, 0.10);
        artProPx(px - 1, py + 11, 23, 5, P.wall, 0.12); }
      if (n === "C") { /* sombra de contato suave sob a parede */
        artProPx(px, py, 16, 4, "rgba(18,14,10,0.34)");
        artProPx(px, py + 4, 16, 2, "rgba(18,14,10,0.16)");
      }
      var pertoBrasa = ["F", "o"].indexOf(n) >= 0 ||
        ["F", "o"].indexOf(s2) >= 0 || ["F", "o"].indexOf(w) >= 0 ||
        ["F", "o"].indexOf(e) >= 0;
      if (pertoBrasa) { /* fuligem + reflexo de brasa irregulares */
        artProPx(px + 2, py + 3, 12, 5, cor
          ? "rgba(192,74,74,0.12)" : "rgba(224,124,30,0.12)");
        artProPx(px + 4 + Math.floor(h * 6), py + 8, 5, 2,
          "rgba(18,14,10,0.30)");
      }
      if (t === "m") {
        if (hash2(x, y, 129) > 0.62) { /* cascalho/carvao do modelo */
          artProPx(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4),
            2, 2, P.soot, 0.75);
          artProPx(px + 9 + Math.floor(h2 * 5), py + 3, 1, 1, P.soot, 0.7);
          artProPx(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4),
            1, 1, P.floor2, 0.8);
        }
        if (cor && hash2(x, y, 131) > 0.9) {
          /* fissura com brasa do modelo + lasca de cristal */
          artProPx(px + 3, py + 11, 8, 1, "#120E12", 0.9);
          artProPx(px + 5 + Math.floor(h * 5), py + 11, 2, 1, P.ember);
          artProPx(px + 10, py + 9, 2, 2, "#9A2E3A", 0.9);
        }
        if (cor && x >= 13 && x <= 17 && y >= 7 && y <= 11) {
          /* veios de ouro convergindo para o cristal do canal */
          if ((x === 13 || x === 17) && h > 0.45)
            artProPx(px + (x === 13 ? 12 : 2), py + 5, 1, 6, P.gold, 0.35);
          if (y === 11 && h > 0.5) artProPx(px + 4, py + 3, 8, 1, P.gold, 0.3);
        }
        if (h > 0.94) artProPx(px + 9, py + 4, 2, 1, P.gold, 0.5);
        return true;
      }
      if (t === "n") { /* trilho assentado: lastro, dormentes gastos
                          irregulares, trilhos continuos com brilho NW */
        artProPx(px, py + 1, 16, 14, P.wall2, 0.55); /* lastro */
        if (hash2(x, y, 133) > 0.35)
          artProPx(px + 1, py + 2, 3, 12, P.wood, 0.95);
        if (hash2(x, y, 135) > 0.3)
          artProPx(px + 11, py + 2, 3, 12, P.wood, 0.95);
        artProPx(px + 2, py + 4, 2, 3, P.wood2, 0.7);
        artProPx(px, py + 3, 16, 2, "#3E3438");
        artProPx(px, py + 11, 16, 2, "#3E3438");
        artProPx(px, py + 3, 16, 1, "#8A767C", 0.9);
        artProPx(px, py + 11, 16, 1, "#8A767C", 0.75);
        if (h > 0.7) artProPx(px + 5 + Math.floor(h2 * 6), py + 7,
          3, 1, P.soot, 0.6); /* graxa/cascalho entre trilhos */
        return true;
      }
      if (t === "u") { /* fumaca: piso + veu suave (deriva no VFX) */
        artProPx(px + 1, py + 4, 12, 4, "rgba(138,118,124,0.28)");
        artProPx(px + 4, py + 9, 10, 3, "rgba(138,118,124,0.22)");
        artProPx(px + 3 + Math.floor(h * 5), py + 2, 6, 2,
          "rgba(168,152,160,0.25)");
        return true;
      }
      if (t === "F") { /* fornalha assentada: corpo, boca, fuligem */
        artProPx(px + 1, py + 13, 14, 3, "rgba(18,14,10,0.45)");
        artProPx(px + 1, py + 2, 14, 12, P.wall);
        artProPx(px + 1, py + 2, 4, 12, P.wall2, 0.9); /* luz NW */
        artProPx(px + 12, py + 2, 3, 12, P.soot, 0.8);   /* sombra SE */
        artProPx(px + 1, py, 14, 3, P.wallTop);          /* coroa */
        artProPx(px + 5, py - 1, 6, 2, P.soot, 0.85);    /* chamine/fuligem */
        artProPx(px + 3, py + 5, 10, 8, "#120E12");      /* boca */
        artProPx(px + 4, py + 7, 8, 5, cor ? "#701E2C" : "#8A3410");
        artProPx(px + 5, py + 8, 6, 4, P.ember);
        artProPx(px + 7, py + 9, 2, 2, P.ember2);
        artProPx(px + 3, py + 5, 10, 1, P.gold, 0.55);   /* aro gasto */
        if (cor) { artProPx(px + 2, py + 4, 2, 3, "#9A2E3A", 0.9);
          artProPx(px + 12, py + 9, 2, 3, "#701E2C", 0.9); }
        return true;
      }
      if (t === "o") { /* escoria: crosta irregular, fissura viva */
        artProPx(px + 1, py + 5, 14, 9, P.wall2, 0.95);
        artProPx(px + 3, py + 4, 9, 3, P.wallTop, 0.7);
        artProPx(px + 2, py + 12, 12, 2, "rgba(18,14,10,0.4)");
        artProPx(px + 3, py + 8, 5, 2, cor ? "#701E2C" : "#8A3410");
        artProPx(px + 9, py + 10, 4, 2, cor ? "#9A2E3A" : "#B85414");
        artProPx(px + 5, py + 8, 2, 1, P.ember2);
        artProPx(px + 10, py + 10, 2, 1, P.ember);
        if (h > 0.6) artProPx(px + 6, py + 6, 4, 1, P.soot, 0.7);
        return true;
      }
      if (t === "P") { /* portal: arco de escoramento + placa destino */
        artProPx(px + 1, py + 2, 3, 14, P.wood);
        artProPx(px + 12, py + 2, 3, 14, P.wood);
        artProPx(px + 1, py + 2, 1, 14, P.wood2, 0.9);
        artProPx(px, py, 16, 3, P.wood);
        artProPx(px, py, 16, 1, P.wood2, 0.9);
        artProPx(px + 4, py + 5, 8, 9, "#E8D9AE", 0.9); /* luz do destino */
        artProPx(px + 5, py + 6, 6, 7, "#F6ECD6", 0.85);
        artProPx(px + 7, py + 7, 2, 1, P.ember);        /* losango brasa */
        artProPx(px + 6, py + 8, 4, 2, P.ember);
        artProPx(px + 7, py + 10, 2, 1, P.ember);
        artProPx(px + 6, py + 13, 4, 2, P.gold, 0.7);   /* soleira */
        return true;
      }
      if (t === "D") { /* portao fechado: grade, travessas, cadeado */
        artProPx(px, py, 16, 16, P.wall, 0.97);
        artProPx(px + 2, py + 1, 2, 14, "#55464C");
        artProPx(px + 7, py + 1, 2, 14, "#55464C");
        artProPx(px + 12, py + 1, 2, 14, "#55464C");
        artProPx(px + 2, py + 1, 1, 14, "#8A767C", 0.8);
        artProPx(px, py + 4, 16, 2, P.wood);
        artProPx(px, py + 11, 16, 2, P.wood);
        artProPx(px + 6, py + 7, 4, 4, P.gold);         /* cadeado */
        artProPx(px + 7, py + 8, 2, 2, P.soot);
        return true;
      }
      return true;
    }
    /* Galeria Inundada propria (sem heranca das Minas): pedra
       molhada verde-profunda, agua continua espelhada, trilho
       submerso, fungo palido raro, escoramento molhado. */
    function artProGaleriaTile(x, y, t, grid) {
      if (artMode !== "pro") return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 761);
      var h2 = hash2(x, y, 3);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 769) > 0.42;
      var fora = x < 0 || y < 0 || !grid || y >= grid.length ||
        x >= grid[y].length;
      if (t === "C") { /* PAREDE pedra molhada, valor baixo */
        if (fora) { artProPx(px, py, 16, 16, "#1E2A2A"); return true; }
        artProPx(px, py, 16, 16, "#1E2A2A", 0.97);
        if (macro) { artProPx(px - 4, py + 3, 27, 7, "#2E3E3C", 0.4);
          artProPx(px + 1, py + 11, 21, 4, "#101E1E", 0.35); }
        if (n !== "C") { artProPx(px, py, 16, 3, "#405452", 0.85);
          artProPx(px, py + 3, 16, 1, "#101E1E", 0.7); }
        if (s2 !== "C") { /* face sul + linha d'agua na base */
          artProPx(px, py + 10, 16, 6, "#101E1E", 0.5);
          artProPx(px, py + 10, 16, 1, "#546A66", 0.55);
          if (s2 === "a") artProPx(px + 2 + Math.floor(h * 6), py + 14,
            7, 1, "rgba(100,164,150,0.55)");
        }
        if (h > 0.9) { /* fungo palido raro, nunca neon */
          artProPx(px + 4 + Math.floor(h2 * 7), py + 11, 3, 2, "#A4BE96", 0.8);
          artProPx(px + 5 + Math.floor(h2 * 7), py + 10, 1, 1, "#EAF0C8", 0.9);
        } else if (h > 0.84) { /* limo escorrido */
          artProPx(px + 3 + Math.floor(h2 * 9), py + 6, 2, 7, "#2E4A42", 0.6);
        }
        var abaixo = s2 || "C";
        if ((abaixo === "m" || abaixo === "n" || abaixo === "u") &&
            (x * 3 + y * 5) % 11 === 0) {
          /* escoramento molhado + lanterna (mesmos lugares) */
          artProPx(px + 1, py, 3, 16, "#3A3026");
          artProPx(px + 12, py, 3, 16, "#3A3026");
          artProPx(px + 1, py, 1, 16, "#524438", 0.95);
          artProPx(px + 1, py + 11, 3, 5, "#2E4A42", 0.7); /* limo na base */
          artProPx(px + 12, py + 11, 3, 5, "#2E4A42", 0.7);
          artProPx(px, py, 16, 3, "#3A3026");
          artProPx(px, py, 16, 1, "#524438", 0.9);
          artProPx(px + 7, py + 3, 2, 2, "#38291A");
          artProPx(px + 6, py + 5, 4, 5, "#2E2A26");
          artProPx(px + 7, py + 6, 2, 3, "#F6B04A");
          artProPx(px + 7, py + 6, 1, 2, "#FFF3C4");
          artProPx(px + 6, py + 10, 4, 1, "#38291A");
        }
        return true;
      }
      if ("manFoDV".indexOf(t) < 0) return false;
      if (t === "a") { /* AGUA rasa profunda continua, sem listra:
                          base unica, fundo so por veu irregular que
                          atravessa tiles, margem molhada organica */
        artProPx(px, py, 16, 16, "#1E4A52");
        var viz = (n === "a") + (s2 === "a") + (w === "a") + (e === "a");
        if (viz >= 3) { artProPx(px - 3, py + 3, 22, 5, "#14323A", 0.35);
          artProPx(px, py + 8, 17, 4, "#14323A", 0.28);
          artProPx(px + 3, py + 12, 12, 3, "#14323A", 0.2); }
        if (macro) { artProPx(px - 4, py + 5, 26, 4, "#2E666A", 0.18);
          artProPx(px + 2, py + 10, 20, 3, "#14323A", 0.16); }
        /* reflexo de tocha quebrado, raro */
        if (h > 0.86) artProPx(px + 4 + Math.floor(h2 * 7), py + 8,
          5, 1, "rgba(246,176,74,0.35)");
        if (h > 0.78) artProPx(px + 2 + Math.floor(h * 8), py + 12,
          4, 1, "rgba(100,164,150,0.4)");
        /* margem: lama molhada + espuma quebrada so na borda real */
        if (n && n !== "a") { artProPx(px, py, 16, 2, "#2E3E3C", 0.8);
          if (h > 0.3) artProPx(px + 2 + Math.floor(h2 * 6), py + 2,
            6, 1, "rgba(234,240,200,0.45)"); }
        if (s2 && s2 !== "a") { artProPx(px, py + 14, 16, 2, "#2E3E3C", 0.8);
          if (h2 > 0.3) artProPx(px + 3 + Math.floor(h * 6), py + 13,
            6, 1, "rgba(234,240,200,0.4)"); }
        if (w && w !== "a") artProPx(px, py, 2, 16, "#2E3E3C", 0.7);
        if (e && e !== "a") artProPx(px + 14, py, 2, 16, "#2E3E3C", 0.7);
        if (h > 0.975) { /* fungo palido na margem, acento rarissimo */
          artProPx(px + 10, py + 4, 3, 2, "#C8D8AE", 0.85);
          artProPx(px + 11, py + 3, 1, 1, "#EAF0C8");
        }
        return true;
      }
      /* PISO pedra molhada: valor medio contra a parede */
      artProPx(px, py, 16, 16, "#405452", 0.92);
      if (macro) { artProPx(px - 5, py + 2, 29, 8, "#546A66", 0.10);
        artProPx(px - 1, py + 11, 23, 5, "#1E2A2A", 0.14); }
      if (n === "C") { artProPx(px, py, 16, 4, "rgba(10,18,18,0.34)");
        artProPx(px, py + 4, 16, 2, "rgba(10,18,18,0.16)"); }
      var pertoAgua = n === "a" || s2 === "a" || w === "a" || e === "a";
      if (pertoAgua) /* piso encharcado junto a agua */
        artProPx(px + 1, py + 6, 14, 7, "rgba(20,50,58,0.35)");
      if (t === "m") {
        if (hash2(x, y, 129) > 0.62) { /* cascalho molhado do modelo */
          artProPx(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4),
            2, 2, "#1E2A2A", 0.8);
          artProPx(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4),
            1, 1, "#6E847E", 0.9); /* brilho molhado */
        }
        if (h > 0.88) artProPx(px + 5 + Math.floor(h2 * 6), py + 5,
          4, 1, "rgba(100,164,150,0.45)"); /* poca espelhada */
        return true;
      }
      if (t === "n") { /* trilho submerso/encharcado */
        artProPx(px, py + 1, 16, 14, "rgba(20,50,58,0.45)");
        if (hash2(x, y, 133) > 0.35)
          artProPx(px + 2, py + 2, 2, 12, "#3A3026", 0.95);
        if (hash2(x, y, 135) > 0.3)
          artProPx(px + 11, py + 2, 2, 12, "#3A3026", 0.95);
        artProPx(px, py + 3, 16, 2, "#2E3E3C");
        artProPx(px, py + 11, 16, 2, "#2E3E3C");
        artProPx(px, py + 3, 16, 1, "#64A496", 0.85); /* reflexo na agua */
        artProPx(px, py + 11, 16, 1, "#44847E", 0.8);
        if (h > 0.65) artProPx(px + 4 + Math.floor(h2 * 7), py + 7,
          5, 1, "rgba(234,240,200,0.4)");
        return true;
      }
      if (t === "F") { /* fornalha apagada/molhada da galeria */
        artProPx(px + 1, py + 13, 14, 3, "rgba(10,18,18,0.45)");
        artProPx(px + 1, py + 2, 14, 12, "#2E3E3C");
        artProPx(px + 1, py + 2, 4, 12, "#405452", 0.8);
        artProPx(px + 1, py, 14, 3, "#405452");
        artProPx(px + 4, py + 6, 8, 7, "#101E1E");
        artProPx(px + 5, py + 9, 6, 3, "#8A3410", 0.85); /* brasa residual */
        artProPx(px + 6, py + 10, 4, 2, "#E07C1E", 0.9);
        artProPx(px + 2, py + 11, 12, 2, "rgba(20,50,58,0.6)"); /* agua na base */
        artProPx(px + 11, py + 4, 3, 2, "#A4BE96", 0.7); /* fungo */
        return true;
      }
      if (t === "o") { /* escoria fria na agua rasa */
        artProPx(px + 1, py + 5, 14, 9, "#2E3E3C", 0.95);
        artProPx(px + 3, py + 4, 9, 3, "#405452", 0.7);
        artProPx(px + 3, py + 8, 5, 2, "#8A3410", 0.8);
        artProPx(px + 5, py + 8, 2, 1, "#F6B04A", 0.9);
        artProPx(px + 1, py + 13, 14, 1, "rgba(100,164,150,0.5)");
        return true;
      }
      if (t === "D") { /* portao enferrujado/molhado */
        artProPx(px, py, 16, 16, "#1E2A2A", 0.97);
        artProPx(px + 2, py + 1, 2, 14, "#405452");
        artProPx(px + 7, py + 1, 2, 14, "#405452");
        artProPx(px + 12, py + 1, 2, 14, "#405452");
        artProPx(px, py + 4, 16, 2, "#3A3026");
        artProPx(px, py + 11, 16, 2, "#3A3026");
        artProPx(px + 6, py + 7, 4, 4, "#88745E");
        artProPx(px + 7, py + 8, 2, 2, "#101E1E");
        artProPx(px + 2, py + 13, 12, 1, "rgba(100,164,150,0.5)");
        return true;
      }
      if (t === "V") { /* saida: arco molhado + luz das Minas */
        artProPx(px + 1, py + 2, 3, 14, "#3A3026");
        artProPx(px + 12, py + 2, 3, 14, "#3A3026");
        artProPx(px, py, 16, 3, "#3A3026");
        artProPx(px, py, 16, 1, "#524438", 0.9);
        artProPx(px + 4, py + 5, 8, 9, "#E8D9AE", 0.9);
        artProPx(px + 5, py + 6, 6, 7, "#F6ECD6", 0.85);
        artProPx(px + 7, py + 7, 2, 1, "#E07C1E");
        artProPx(px + 6, py + 8, 4, 2, "#E07C1E");
        artProPx(px + 7, py + 10, 2, 1, "#E07C1E");
        artProPx(px + 4, py + 14, 8, 1, "rgba(100,164,150,0.6)");
        return true;
      }
      return true;
    }
    /* Landmark do Coracao: cristal-ember grande na parede norte do
       canal (entidade so ?art=pro, sem colisao/logica nova; pe na
       base da parede, transborda para o norte). Pulso lento que
       respeita reduzir flashes/movimento. */
    function artProCoracaoCrystal(px, py) {
      if (artMode !== "pro") return false;
      var t = artProTime();
      var still = (typeof prefReduceMotion !== "undefined" &&
        prefReduceMotion) || (typeof prefReduceFlash !== "undefined" &&
        prefReduceFlash);
      var pulse = still ? 0.5
        : 0.5 + 0.5 * Math.abs(Math.sin((typeof tick !== "undefined"
          ? tick : 0) / 34));
      var cx = px + 8, base = py + 16;
      artProPx(cx - 22, base - 2, 44, 3, "rgba(10,6,8,0.5)");
      /* lascas laterais */
      artProPx(cx - 21, base - 22, 8, 22, "#4A1420");
      artProPx(cx - 19, base - 28, 5, 8, "#701E2C");
      artProPx(cx + 13, base - 18, 8, 18, "#4A1420");
      artProPx(cx + 15, base - 24, 5, 8, "#701E2C");
      /* cristal central facetado: sombra SE, luz NW, nucleo vivo */
      artProPx(cx - 10, base - 44, 20, 44, "#701E2C");
      artProPx(cx - 7, base - 54, 14, 12, "#9A2E3A");
      artProPx(cx - 4, base - 62, 8, 10, "#C04A4A");
      artProPx(cx - 10, base - 44, 7, 44, "#9A2E3A", 0.95);
      artProPx(cx + 5, base - 44, 5, 44, "#4A1420", 0.9);
      artProPx(cx - 3, base - 38, 6, 32, "#C04A4A", 0.55 + 0.35 * pulse);
      artProPx(cx - 1, base - 32, 3, 22, "#E07A6A", 0.5 + 0.45 * pulse);
      artProPx(cx - 1, base - 58, 2, 8, "#F6D98A", 0.7 + 0.3 * pulse);
      /* veios de ouro na base convergindo */
      artProPx(cx - 14, base - 4, 10, 1, "#B08D57", 0.7);
      artProPx(cx + 4, base - 4, 10, 1, "#B08D57", 0.7);
      artProPx(cx - 10, base - 7, 6, 1, "#D9B878", 0.55);
      artProPx(cx + 5, base - 7, 6, 1, "#D9B878", 0.55);
      if (typeof drawGlow === "function")
        drawGlow(cx, base - 30, 64,
          t === 3 ? "224,90,78" : "192,74,74", 0.16 + 0.14 * pulse);
      return true;
    }
    /* Marcos de camara das Minas/Coracao/Galeria redesenhados
       (entidade marco): mesma posicao/rotulo do modelo, identidade
       por mapa — galeria molhada/submersa, coracao com ouro/cristal,
       minas com brasa. */
    function artProMarcoMinas(mk, px, py) {
      if (artMode !== "pro") return false;
      var mapId = typeof S !== "undefined" ? S.mapId : "";
      var wet = mapId === "galeria_inundada";
      var cor = mapId === "coracao_da_mina";
      var k = mk.kind;
      var wood = wet ? "#3A3026" : cor ? "#483642" : "#4A3420";
      var wood2 = wet ? "#524438" : cor ? "#5E4A56" : "#66482C";
      var ember = cor ? "#C04A4A" : "#E07C1E";
      artProPx(px + 2, py + 14, 12, 2, "rgba(10,8,8,0.45)");
      if (k === "vagonete" || k === "vagonete2") {
        artProPx(px + 2, py + 6, 12, 6, wood);
        artProPx(px + 2, py + 6, 12, 1, wood2);
        artProPx(px + 4, py + 4, 8, 3, wet ? "#2E3E3C" : cor ? "#2E2830" : "#322E32");
        artProPx(px + 5, py + 3, 3, 2, wet ? "#405452" : "#454046");
        if (k === "vagonete2") artProPx(px + 9, py + 3, 3, 2, ember, 0.9);
        if (cor) artProPx(px + 11, py + 4, 2, 2, "#9A2E3A");
        artProPx(px + 3, py + 12, 3, 3, "#55464C");
        artProPx(px + 10, py + 12, 3, 3, "#55464C");
        artProPx(px + 4, py + 13, 1, 1, "#8A767C");
        if (wet) artProPx(px + 1, py + 14, 14, 1, "rgba(100,164,150,0.55)");
      } else if (k === "carvao") {
        artProPx(px + 3, py + 10, 10, 4, wet ? "#1E2A2A" : "#2A201A");
        artProPx(px + 5, py + 7, 6, 4, wet ? "#2E3E3C" : "#3E3026");
        artProPx(px + 6, py + 8, 2, 1, wet ? "#64A496" : "#6E5848", 0.9);
        artProPx(px + 9, py + 11, 2, 1, wet ? "#44847E" : ember, 0.8);
        if (wet) artProPx(px + 2, py + 14, 12, 1, "rgba(100,164,150,0.5)");
      } else if (k === "molde") {
        artProPx(px + 3, py + 8, 10, 6, wet ? "#405452" : "#55464C");
        artProPx(px + 3, py + 8, 10, 1, wet ? "#546A66" : "#6E5C62");
        artProPx(px + 6, py + 9, 4, 4, "#120E12");
        artProPx(px + 7, py + 10, 2, 2, wet ? "#44847E" : "#F6B04A");
        if (wet) artProPx(px + 4, py + 13, 8, 1, "rgba(100,164,150,0.55)");
      } else if (k === "canal") {
        artProPx(px + 1, py + 10, 14, 4, "#120E12");
        artProPx(px + 2, py + 11, 12, 1, wet ? "#2E666A" : ember);
        artProPx(px + 6, py + 11, 3, 1, wet ? "#64A496" : "#F6B04A");
        artProPx(px + 1, py + 9, 14, 1, wet ? "#405452" : "#55464C", 0.8);
      } else if (k === "viga") {
        artProPx(px + 7, py + 1, 3, 14, wood);
        artProPx(px + 7, py + 1, 1, 14, wood2);
        artProPx(px + 3, py + 3, 11, 2, wood2);
        artProPx(px + 8, py + 7, 1, 4, cor ? "#D9B878" : "#E4D6B2", 0.9);
        if (wet) artProPx(px + 7, py + 11, 3, 4, "#2E4A42", 0.8);
      } else if (k === "placa_turno" || k === "placa_galeria") {
        artProPx(px + 7, py + 7, 2, 8, wood);
        artProPx(px + 2, py + 2, 12, 6, wood2);
        artProPx(px + 2, py + 2, 12, 1, wet ? "#6C5A48" : "#84603C");
        artProPx(px + 4, py + 5, 8, 1, wet ? "#64A496" : ember, 0.9);
        artProPx(px + 4, py + 3, 5, 1, "#E4D6B2", 0.9);
      } else return false;
      return true;
    }
    /* Pontos das Minas/Coracao/Galeria redesenhados: identidade
       semantica de cada componente, estados preservados (veio do
       Tremor so aceso quando ativo). */
    function artProMinasPoint(ref, px, py) {
      if (artMode !== "pro") return false;
      var mapId = typeof S !== "undefined" ? S.mapId : "";
      var wet = mapId === "galeria_inundada";
      var cor = mapId === "coracao_da_mina";
      var t = artProTime(), lit = t >= 1;
      if (ref === "placa_resgate" || ref === "placa_guincho" ||
          ref === "placa_galeria" || ref === "placa_galeria_saida") {
        artProCastShadow(px + 8, py + 15, 11);
        artProPx(px + 7, py + 7, 2, 8, "#4A3420");
        artProPx(px + 1, py + 1, 14, 7, "#66482C");
        artProPx(px + 1, py + 1, 14, 1, "#84603C");
        artProPx(px + 3, py + 4, 10, 1, "#E4D6B2", 0.9);
        artProPx(px + 5, py + 6, 6, 1, wet ? "#64A496" : "#E07C1E", 0.9);
        if (lit && typeof drawGlow === "function")
          drawGlow(px + 8, py + 5, 16, "255,200,110", 0.2);
        return true;
      }
      if (ref.indexOf("maca") === 0) {
        artProCastShadow(px + 8, py + 15, 15);
        artProPx(px + 1, py + 8, 14, 5, "#E4D6B2");
        artProPx(px + 1, py + 8, 14, 1, "#F6ECD6");
        artProPx(px + 1, py + 6, 14, 2, "#8D4145"); /* cobertor */
        artProPx(px + 2, py + 5, 4, 2, "#E4D6B2");  /* travesseiro */
        artProPx(px + 2, py + 13, 2, 2, "#4A3420");
        artProPx(px + 12, py + 13, 2, 2, "#4A3420");
        return true;
      }
      if (ref === "voz_da_forja") { /* parede quente: fissura viva */
        artProPx(px + 3, py + 1, 10, 14, "#2A201A");
        artProPx(px + 3, py + 1, 3, 14, "#3E3026", 0.9);
        artProPx(px + 7, py + 3, 2, 9, "#E07C1E");
        artProPx(px + 7, py + 6, 1, 3, "#F6B04A");
        artProPx(px + 5, py + 8, 2, 1, "#B85414", 0.9);
        artProPx(px + 9, py + 10, 2, 1, "#B85414", 0.9);
        if (typeof drawGlow === "function")
          drawGlow(px + 8, py + 8, 26, "255,140,60", lit ? 0.3 : 0.2);
        return true;
      }
      if (ref === "boca_do_poco") { /* poco com guincho e corda */
        artProCastShadow(px + 8, py + 15, 15);
        artProPx(px + 2, py + 4, 12, 10, "#120E12");
        artProPx(px + 2, py + 4, 12, 2, "#55464C");
        artProPx(px + 2, py + 12, 12, 2, "#423A44");
        artProPx(px + 6, py + 10, 4, 2, "#C04A4A", 0.9); /* brasa ao fundo */
        artProPx(px + 2, py, 2, 6, "#483642");
        artProPx(px + 12, py, 2, 6, "#483642");
        artProPx(px + 2, py, 12, 2, "#5E4A56");          /* travessa */
        artProPx(px + 7, py + 2, 2, 6, "#B08D57", 0.9);  /* corda */
        artProPx(px + 6, py + 8, 4, 3, "#66482C");       /* balde */
        return true;
      }
      if (ref === "bau_capataz") {
        artProCastShadow(px + 8, py + 15, 15);
        artProPx(px + 2, py + 7, 12, 7, "#4A3420");
        artProPx(px + 2, py + 7, 12, 2, "#66482C");
        artProPx(px + 3, py + 4, 10, 4, "#66482C");
        artProPx(px + 4, py + 3, 8, 2, "#84603C");
        artProPx(px + 7, py + 6, 2, 5, "#B08D57");
        artProPx(px + 7, py + 8, 2, 2, "#9A2E3A"); /* gema ember */
        return true;
      }
      if (ref === "bigorna") { /* bigorna rachada com brasa na fissura */
        artProCastShadow(px + 8, py + 15, 14);
        artProPx(px + 4, py + 12, 8, 3, "#3E3026"); /* cepo */
        artProPx(px + 6, py + 10, 4, 3, "#55464C");
        artProPx(px + 3, py + 7, 10, 3, "#6E5C62");
        artProPx(px + 3, py + 7, 10, 1, "#8A767C");
        artProPx(px + 1, py + 8, 3, 2, "#6E5C62");  /* chifre */
        artProPx(px + 8, py + 7, 1, 3, "#120E12");  /* rachadura */
        artProPx(px + 8, py + 8, 1, 1, "#E07A6A");
        if (typeof drawGlow === "function")
          drawGlow(px + 8, py + 8, 16, "255,140,60", 0.18);
        return true;
      }
      if (ref === "veio_tremor") { /* estado do modelo preservado */
        var ativa = typeof tremorMinas === "function" && tremorMinas().ativa;
        if (!ativa) {
          artProPx(px + 3, py + 11, 10, 2, "#3E3026", 0.9);
          artProPx(px + 5, py + 10, 6, 1, "#544236", 0.8);
          return true;
        }
        var tp = (typeof prefReduceMotion !== "undefined" &&
          prefReduceMotion) ? 0
          : (typeof tick !== "undefined" ? Math.floor(tick / 12) % 2 : 0);
        artProPx(px + 2, py + 10 + tp, 12, 3, "#120E12");
        artProPx(px + 4, py + 11 + tp, 8, 1, "#E07C1E");
        artProPx(px + 7, py + 8, 2, 3, "#F6B04A");
        artProPx(px + 3, py + 5 + tp, 2, 1, "rgba(233,217,182,0.5)");
        artProPx(px + 11, py + 6, 2, 1, "rgba(233,217,182,0.5)");
        if (typeof drawGlow === "function")
          drawGlow(px + 8, py + 10, 22, "255,140,60", 0.25);
        return true;
      }
      if (ref === "tocha_galeria") { /* landmark da galeria */
        artProCastShadow(px + 8, py + 15, 14);
        artProPx(px + 5, py + 12, 6, 4, "#2E3E3C"); /* base de pedra */
        artProPx(px + 7, py + 6, 2, 7, "#3A3026");
        artProPx(px + 5, py + 4, 6, 3, "#524438");  /* cesto */
        artProPx(px + 6, py + 1, 4, 4, "#F6B04A");
        artProPx(px + 7, py + 2, 2, 3, "#FFF3C4");
        if (typeof drawGlow === "function")
          drawGlow(px + 8, py + 4, lit ? 34 : 24, "255,180,90",
            lit ? 0.34 : 0.22);
        artProPx(px + 2, py + 15, 12, 1, "rgba(100,164,150,0.5)");
        return true;
      }
      return false;
    }
    /* Pontos da Costa/Farol redesenhados (entidade costapoint):
       identidade semantica de cada componente do modelo, estados
       preservados (gelo some apos objetivo do mago; bau/rede so na
       Mare Baixa). Torre sem listras: pedra marfim rachada da rampa
       architecture do farol, sombra SE, topo partido, lanterna. */
    /* ---------- Fortaleza Negra B Pro (etapa 5, ?art=pro) ----------
       A Fortaleza nao e mapa proprio: e a faixa norte da vila
       (muro C, portao G, patio '.' em y<=2) + a arena do Malachar.
       No pro ela caia no atlas de Pedraverde: muro virava faixa
       marrom de piso, patio virava grama e as bandeiras sumiam.
       Composicao sobre o modelo (desenho base integral primeiro):
       superficies continuas de basalto quente carvao/bronze/marfim,
       macro que atravessa tiles, profundidade so por sombra suave
       nas bordas REAIS e tom minimo — sem junta de tijolo nem
       quadriculacao. Componentes do modelo preservados nos mesmos
       lugares: faixa de metal com rebites, ouro gasto, bandeiras
       vinho com emblema (y=0, x%5===2), grades/correntes/cadeado/
       brasa do portao, rachadura e brasa do patio. */
    function artProFortalezaTile(x, y, t, grid) {
      if (artMode !== "pro") return false;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 881);
      var h2 = hash2(x, y, 3);
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var macro = (x & 1) === 0 && (y & 1) === 0 &&
        hash2(x >> 1, y >> 1, 887) > 0.42;
      if (t === "C") { /* MURO de basalto quente, valor baixo */
        artProPx(px, py, 16, 16, "#332C28", 0.98);
        if (macro) { artProPx(px - 4, py + 3, 27, 7, "#3E362F", 0.22);
          artProPx(px + 1, py + 11, 21, 4, "#241E1A", 0.20); }
        if (y === 0) { /* ameias do topo: silhueta de fortaleza */
          artProPx(px + 1, py, 5, 4, "#453A32");
          artProPx(px + 10, py, 5, 4, "#453A32");
          artProPx(px + 1, py, 5, 1, "#77644E", 0.9);
          artProPx(px + 10, py, 5, 1, "#77644E", 0.9);
        }
        if (n !== "C") { /* topo do muro acende (luz NW) */
          artProPx(px, py + (y === 0 ? 4 : 0), 16, 3, "#55483C", 0.95);
          artProPx(px, py, 16, 1, "#77644E", 0.9);
          artProPx(px, py + 3, 16, 1, "#241E1A", 0.8);
        }
        if (s2 !== "C" && s2 !== "G") { /* face sul em sombra suave */
          artProPx(px, py + 11, 16, 5, "#241E1A", 0.55);
          artProPx(px, py + 11, 16, 1, "#55483C", 0.5);
        }
        /* faixa de metal do modelo, continua entre tiles: bronze
           gasto com rebites esparsos, nunca listra por tile */
        if (y === 2) {
          artProPx(px, py + 5, 16, 2, "#5E4A30", 0.9);
          artProPx(px, py + 5, 16, 1, "#8A6A42", 0.8);
          if (h > 0.35) artProPx(px + 3 + Math.floor(h2 * 9), py + 6,
            1, 1, "#C9A66B", 0.9); /* rebite */
        }
        if (h > 0.82) /* ouro gasto do modelo, raro */
          artProPx(px + 4 + Math.floor(h2 * 7), py + 12, 2, 1,
            "#A8843F", 0.85);
        if (h2 > 0.86) /* fuligem escorrida, tom minimo */
          artProPx(px + 2 + Math.floor(h * 10), py + 8, 3, 5,
            "rgba(18,14,12,0.30)");
        if (y === 0 && x % 5 === 2) {
          /* bandeira vinho do modelo, mesmos lugares: haste,
             pano com dobra e emblema bronze, ponta em V */
          artProPx(px + 3, py, 10, 1, "#38291A");
          artProPx(px + 4, py + 1, 8, 11, "#5E2A2E");
          artProPx(px + 4, py + 1, 8, 2, "#8D4145");
          artProPx(px + 9, py + 3, 3, 9, "#45202A", 0.9); /* dobra SE */
          artProPx(px + 7, py + 5, 2, 3, "#C9A66B"); /* emblema */
          artProPx(px + 6, py + 6, 4, 1, "#C9A66B", 0.9);
          artProPx(px + 4, py + 12, 3, 2, "#5E2A2E");
          artProPx(px + 9, py + 12, 3, 2, "#45202A");
        }
        if (y === 2 && (x === 14 || x === 17)) {
          /* tocheiro flanqueando o portao: suporte de ferro,
             nucleo estatico (chama viva no drawTileAnim) */
          artProPx(px + 5, py + 2, 6, 5, "rgba(18,14,12,0.35)");
          artProPx(px + 7, py + 10, 2, 5, "#241E1A");
          artProPx(px + 5, py + 9, 6, 2, "#5E4A30");
          artProPx(px + 7, py + 6, 2, 3, "#E8B45A");
          artProPx(px + 7, py + 7, 1, 2, "#FFF3C4");
        }
        return true;
      }
      if (t === "G") { /* PORTAO: grades, correntes e brasas */
        artProPx(px, py, 16, 16, "#1A1512", 0.98); /* breu interior */
        artProPx(px, py, 16, 3, "#3E362F"); /* verga de basalto */
        artProPx(px, py, 16, 1, "#77644E", 0.85);
        artProPx(px, py + 3, 16, 1, "#8A6A42", 0.9); /* filete bronze */
        /* brasa do fundo, contida: o que respira la dentro */
        artProPx(px + 3, py + 12, 10, 3, "rgba(224,123,57,0.16)");
        artProPx(px + 5, py + 13, 6, 2, "rgba(224,123,57,0.22)");
        for (var bx = 2; bx < 16; bx += 4) { /* grades do modelo */
          artProPx(px + bx, py + 4, 2, 12, "#4A423C");
          artProPx(px + bx, py + 4, 1, 12, "#77644E", 0.8);
          artProPx(px + bx - 1, py + 15, 4, 1, "#241E1A", 0.9);
        }
        artProPx(px, py + 9, 16, 2, "#332C28"); /* travessa */
        artProPx(px, py + 9, 16, 1, "#5E4A30", 0.9);
        /* corrente diagonal + cadeado losango no encontro das
           duas folhas (x=15 desce, x=16 sobe) */
        var ci;
        if (x === 15) for (ci = 0; ci < 5; ci++)
          artProPx(px + 11 + ci, py + 5 + ci, 1, 1, "#8A7A68", 0.95);
        if (x === 16) for (ci = 0; ci < 5; ci++)
          artProPx(px + 4 - ci, py + 5 + ci, 1, 1, "#8A7A68", 0.95);
        if (x === 15) { artProPx(px + 14, py + 9, 2, 3, "#C9A66B");
          artProPx(px + 15, py + 10, 1, 1, "#38291A"); }
        return true;
      }
      if (t !== "." || y > 2) return false;
      /* PATIO de basalto: valor medio contra o muro, cinza quente
         com cinza de forja — nunca grama do atlas */
      artProPx(px, py, 16, 16, "#66584A", 0.97);
      if (macro) { artProPx(px - 5, py + 2, 29, 8, "#574C42", 0.10);
        artProPx(px - 1, py + 11, 23, 5, "#332C28", 0.12); }
      if (n === "C") { /* sombra de contato suave sob o muro */
        artProPx(px, py, 16, 4, "rgba(18,14,12,0.34)");
        artProPx(px, py + 4, 16, 2, "rgba(18,14,12,0.16)");
      }
      if (h > 0.72) /* rachadura do patio do modelo, irregular */
        { artProPx(px + 3, py + 6 + Math.floor(h2 * 5), 7, 1,
            "#2A2320", 0.85);
          artProPx(px + 8, py + 7 + Math.floor(h2 * 5), 1, 3,
            "#2A2320", 0.7); }
      if (h2 > 0.82) /* cinza acumulada, mancha suave */
        { artProPx(px + 2 + Math.floor(h * 6), py + 10, 8, 3,
            "rgba(196,184,168,0.14)");
          artProPx(px + 4 + Math.floor(h * 6), py + 9, 5, 2,
            "rgba(196,184,168,0.10)"); }
      if (h > 0.88) /* brasa rara do modelo no patio */
        artProPx(px + 5 + Math.floor(h2 * 6), py + 12, 1, 1,
          "#E07B39", 0.95);
      if (h2 < 0.10) /* osso gasto, rarissimo */
        { artProPx(px + 4, py + 12, 3, 1, "#C9BFA5", 0.8);
          artProPx(px + 5, py + 11, 1, 1, "#C9BFA5", 0.8); }
      return true;
    }
    /* Malachar B Pro (etapa 5): presenca sem borboleta. O sprite
       do modelo e simetrico (asas roxas altas e iguais, corpo
       pequeno no centro) e lia borboleta. Variante SO ?art=pro,
       bancada com rejeicoes registradas: perfil 3/4 plantado no
       chao, cabeca baixa avancada para o heroi, asa principal
       varrida para tras, asa distante menor e escura, cauda
       enrolada no piso, patas plantadas com garras. Modelo,
       variantes e padrao preservados (DRAGON intocado). */
    var DRAGON_PRO = [
      "......................................QQ..",
      "...............q..................QQQDD...",
      ".............qqqq.............QHQDDDDQ....",
      "..............qqqqq..........QDdDQQQqQ....",
      "...............qqqqq.........DDDddqqQ.....",
      ".............HH.qqqqqq......DDDqqqddQ.....",
      "..........H.HH...qqqqqq....DDDqqqqqQddQQQ.",
      ".........HHHH....qqqcqqcq..DDqqqqqqQQQdd..",
      ".......DHHHH.....cqdddddd.cDqdqqqqQQQQ....",
      ".....DDDDDDDD...dddqqqDqqdddqcddqqqQ......",
      "....DlllDDDDD......DDllDDDDDdddqdqqQQ.....",
      "..DllDRRDDDDDD...DDllDDDDDDDDDDDqddqQ.....",
      "..KDDDDDDDDDDDDDDllDlllDDDDDDDDDqQQddQ....",
      "..dddddddDDDlDDllDDDlllDDDDllDDDDQQQQdQ...",
      "..dWddWddDDlllDDDDDDDDDDDDDllDDDD.........",
      "...WdWWdddDDllDDDDDDDDDDDDDDDDDDDD........",
      "...........DlllDDDDDDDDDDDDDDDDDDD........",
      ".............DlCCCDDDDDDDDDDDddDDD........",
      "..............DlccDDDDDDDDlddDDDDDDD......",
      "...............ClDDDDDDDDddDDDDDDDDDDDD...",
      "...............clDDDDDDDdDlDDDDDDDDDDDDDZZ",
      "...............ClDDDDDDDDDlDDDDDDDDDDDDDZZ",
      "................lDDD....D..DDDDDDDDDdddddd",
      "................lDDD.......DDDD..DDDDddddd",
      "..............DDDDDD.......DDDDDD...Dddddd",
      ".............W.W.W.W.......W.W.W.....d..."
    ];
    var DRAGON_PRO_PAL = { D: "#4A4245", d: "#2E282B", l: "#70625A",
      Q: "#4A2A30", q: "#342024", H: "#E9D9B6", C: "#A8843F",
      c: "#7A5C2E", R: "#FF5340", K: "#100E0E", W: "#E9D9B6",
      Z: "#5E2A2E" };
    /* articulacao propria: asa principal (cols>=24, linhas<14)
       bate devagar, pescoco/cabeca (cols<14) responde em
       oposicao; patas e cauda plantadas nao deslizam */
    function artProDragonMap(flap, bob) {
      var g = DRAGON_PRO.map(function (r) { return r.split(""); });
      function shift(c0, c1, r0, r1, dy) {
        if (!dy) return;
        var src = g.map(function (r) { return r.slice(); });
        for (var y = r0; y <= r1; y++)
          for (var x = c0; x <= c1; x++) {
            var sy = y - dy;
            g[y][x] = (sy >= r0 && sy <= r1) ? src[sy][x]
              : (dy > 0 && y === r0 ? "." : src[y][x]);
          }
      }
      shift(24, 41, 0, 13, flap);
      shift(0, 13, 4, 15, bob);
      return g.map(function (r) { return r.join(""); });
    }
    /* Visual-20 r3: anatomia do Malachar remaster sobre o mapa B
       Pro (identidade/pose preservadas, massa redesenhada):
       membrana da asa com dedos e recortes (nao bloco coral),
       espinhos dorsais, chifre varrido, mandibula com dentes,
       placas do ventre segmentadas, cauda com ponta de lanca.
       Edicoes de celula deterministicas sobre a pose articulada. */
    function artRemasterDragonMap(flap, bob) {
      var g = artProDragonMap(flap, bob).map(function (r) {
        return r.split("");
      });
      function set(x, y, ch) {
        if (g[y] && x >= 0 && x < g[y].length) g[y][x] = ch;
      }
      function get(x, y) { return g[y] ? g[y][x] : "."; }
      /* dedos da asa principal: linhas osseas claras radiando do
         ombro (col 27, lin 8) sobre a membrana Q/q */
      [[28,7],[30,6],[32,5],[34,4],[36,3],[38,2]].forEach(function (p) {
        if (get(p[0], p[1]) !== ".") set(p[0], p[1], "l"); });
      [[29,9],[31,9],[33,9],[35,8],[37,7]].forEach(function (p) {
        if (get(p[0], p[1]) !== ".") set(p[0], p[1], "l"); });
      /* recortes da membrana: borda inferior em festao */
      [[31,12],[34,11],[37,10],[39,9]].forEach(function (p) {
        if (get(p[0], p[1]) === "Q" || get(p[0], p[1]) === "q")
          set(p[0], p[1], "."); });
      /* espinhos dorsais ao longo do dorso */
      [[18,7],[21,7],[24,8],[27,9]].forEach(function (p) {
        set(p[0], p[1] - 1, "H"); set(p[0], p[1], "l"); });
      /* chifre varrido para tras + crista da mandibula */
      set(9, 5, "H"); set(10, 5, "H"); set(11, 6, "H");
      /* dentes da mandibula inferior (fileira W sob a boca) */
      [3, 5, 7, 9].forEach(function (x) {
        if (get(x, 14) !== ".") set(x, 14, "W"); });
      /* placas do ventre: segmentacao C/c alternada por linha */
      for (var y = 16; y <= 21; y++)
        for (var x = 14; x <= 18; x++)
          if (get(x, y) === "C" || get(x, y) === "c")
            set(x, y, y % 2 ? "c" : "C");
      /* ponta de lanca da cauda + garra traseira destacada */
      set(41, 19, "H"); set(41, 20, "H"); set(40, 19, "Z");
      return g.map(function (r) { return r.join(""); });
    }
    function artProCostaPoint(ref, px, py) {
      if (artMode !== "pro") return false;
      var t = artProTime(), lit = t >= 1;
      var mare = typeof mareBaixa === "function" && mareBaixa().ativa;
      if (ref === "escada" || ref === "retorno_topo") {
        if (ref === "escada") {
          var bx = px - 10, by = py + 16;
          artProCastShadow(px + 8, by, 32);
          /* corpo marfim gasto, luz NW / sombra SE, sem faixas */
          artProPx(bx, by - 62, 36, 62, "#C6BAA2");
          artProPx(bx, by - 62, 9, 62, "#E0D4BC", 0.95);
          artProPx(bx + 27, by - 62, 9, 62, "#A89A86", 0.95);
          artProPx(bx + 9, by - 62, 1, 62, "#8A7E6E", 0.5);
          /* rachaduras e manchas de sal, nunca listra */
          artProPx(bx + 14, by - 48, 1, 12, "#8A7E6E", 0.8);
          artProPx(bx + 15, by - 38, 3, 1, "#8A7E6E", 0.7);
          artProPx(bx + 22, by - 26, 1, 9, "#8A7E6E", 0.7);
          artProPx(bx + 5, by - 20, 7, 4, "#A89A86", 0.45);
          artProPx(bx + 12, by - 34, 9, 1, "#8A7E6E", 0.45);
          artProPx(bx + 4, by - 14, 8, 1, "#8A7E6E", 0.4);
          artProPx(bx + 24, by - 44, 7, 1, "#8A7E6E", 0.4);
          artProPx(bx, by - 10, 36, 4, "rgba(74,56,42,0.18)");
          artProPx(bx + 20, by - 54, 6, 3, "#E0D4BC", 0.5);
          artProPx(bx - 3, by - 6, 42, 6, "#625E54"); /* base assentada */
          artProPx(bx - 3, by - 6, 42, 2, "#7E786C");
          /* topo partido irregular */
          artProPx(bx + 1, by - 66, 9, 6, "#A89A86");
          artProPx(bx + 12, by - 70, 8, 10, "#C6BAA2");
          artProPx(bx + 22, by - 64, 7, 4, "#A89A86");
          artProPx(bx + 12, by - 70, 3, 10, "#E0D4BC", 0.9);
          /* janela estreita + lanterna bronze no topo */
          artProPx(bx + 15, by - 46, 6, 9, "#38291A");
          artProPx(bx + 16, by - 45, 4, 7, lit ? "#E8C476" : "#42687E");
          artProPx(bx + 15, by - 72, 6, 3, "#7A5C22");
          artProPx(bx + 16, by - 76, 4, 5, lit ? "#F6ECD6" : "#D9B878");
          artProPx(bx + 17, by - 75, 2, 3, "#FFF3C4");
          if (lit && typeof drawGlow === "function")
            drawGlow(bx + 18, by - 74, 36, "255,220,150", 0.35);
          /* gaivotas da mare (componente do modelo, dia) */
          if (mare && t === 0 && typeof prefReduceMotion !== "undefined" &&
              !prefReduceMotion) {
            for (var gi = 0; gi < 3; gi++) {
              var gx = px - 64 + ((Date.now() / 60 + gi * 53) % 140);
              var gy = by - 84 + gi * 7 +
                Math.round(Math.sin(Date.now() / 400 + gi) * 2);
              artProPx(gx, gy, 5, 1, "rgba(233,217,182,0.85)");
              artProPx(gx + 2, gy - 1, 1, 1, "rgba(233,217,182,0.85)");
            }
          }
        }
        /* escada de pedra: degraus com espelho, corrimao, lanterna */
        for (var i = 0; i < 5; i++) {
          var sy = py + 13 - i * 3, sw = 14 - i * 2;
          artProPx(px + 1 + i, sy, sw, 2, "#7E786C");
          artProPx(px + 1 + i, sy - 1, sw, 1, "#B8B2A0");
          artProPx(px + 1 + i, sy + 2, sw, 1, "rgba(0,0,0,0.4)");
        }
        artProPx(px, py + 2, 2, 13, "#4A382A");
        artProPx(px + 14, py + 2, 2, 13, "#4A382A");
        artProPx(px, py + 2, 16, 2, "#66503A");
        artProPx(px + 7, py - 2, 2, 3, lit ? "#E8C476" : "#B08D57");
        if (lit && typeof drawGlow === "function")
          drawGlow(px + 8, py, 18, "255,200,110", 0.25);
        return true;
      }
      if (ref === "porta_farol") {
        /* arco de pedra assentado na parede + porta de tabuas */
        artProCastShadow(px + 8, py + 16, 20);
        artProPx(px - 6, py - 12, 28, 28, "#625E54");
        artProPx(px - 6, py - 12, 28, 4, "#9A9484");
        artProPx(px - 6, py - 12, 4, 28, "#7E786C", 0.9);
        artProPx(px + 18, py - 12, 4, 28, "#4A4640", 0.95);
        artProPx(px - 1, py - 7, 18, 23, "#2E2118");
        artProPx(px + 1, py - 5, 14, 21, "#5A4030");
        artProPx(px + 5, py + 1, 1, 15, "#3E2C1C");
        artProPx(px + 9, py + 1, 1, 15, "#3E2C1C");
        artProPx(px + 3, py + 5, 10, 2, "#2E2A26");
        artProPx(px + 3, py + 12, 10, 2, "#2E2A26");
        artProPx(px + 11, py + 9, 2, 2, "#D9B878");
        artProPx(px + 6, py + 1, 4, 3, lit ? "#E8C476" : "#304E62");
        artProPx(px - 4, py + 15, 24, 2, "#9A9484");
        if (lit && typeof drawGlow === "function")
          drawGlow(px + 8, py + 3, 22, "255,200,110", 0.3);
        return true;
      }
      if (ref === "lanterna_farol") {
        /* landmark do salao: pedestal, gaiola bronze, lente Fresnel
           com feixe contido por horario — o foco do interior */
        artProCastShadow(px + 8, py + 16, 24);
        artProPx(px - 4, py + 11, 24, 5, "#625E54");
        artProPx(px - 4, py + 11, 24, 2, "#9A9484");
        artProPx(px + 3, py + 4, 10, 8, "#4A4640");
        artProPx(px + 3, py + 4, 3, 8, "#625E54", 0.9);
        artProPx(px - 2, py - 12, 20, 16, "#7A5C22");
        artProPx(px, py - 10, 16, 12, lit ? "#F6ECD6" : "#C6BAA2");
        artProPx(px + 2, py - 8, 12, 8, lit ? "#E8C476" : "#A89A86");
        artProPx(px + 6, py - 7, 4, 6, lit ? "#FFF3C4" : "#7EA4B4");
        artProPx(px + 7, py - 10, 2, 12, "#7A5C22", 0.9); /* montante */
        artProPx(px, py - 5, 16, 1, "#7A5C22", 0.7);
        artProPx(px - 3, py - 15, 22, 3, "#4A382A"); /* chapeu */
        artProPx(px + 6, py - 18, 4, 3, "#7A5C22");
        if (typeof drawGlow === "function")
          drawGlow(px + 8, py - 4, lit ? 52 : 30, "255,220,150",
            lit ? 0.42 : 0.18);
        return true;
      }
      if (ref === "bau_casco" || ref === "bau_mare") {
        if (ref === "bau_mare" && !mare) return true; /* so na mare */
        artProCastShadow(px + 8, py + 15, 16);
        if (ref === "bau_mare") { /* areia umida + espuma quebrada */
          artProPx(px, py + 12, 16, 3, "rgba(110,90,62,0.45)");
          artProPx(px + 1, py + 14, 6, 1, "rgba(240,248,240,0.6)");
          artProPx(px + 10, py + 15, 5, 1, "rgba(240,248,240,0.5)");
        }
        artProPx(px + 2, py + 7, 12, 7, "#4A382A");
        artProPx(px + 2, py + 7, 12, 2, "#66503A");
        artProPx(px + 3, py + 4, 10, 4, "#66503A"); /* tampa curva */
        artProPx(px + 4, py + 3, 8, 2, "#84684C");
        artProPx(px + 2, py + 7, 12, 1, "#2E2118");
        artProPx(px + 7, py + 6, 2, 5, "#B08D57"); /* fecho bronze */
        artProPx(px + 7, py + 8, 2, 2, "#7A5C22");
        artProPx(px + 3, py + 12, 3, 2, "#50643A", 0.8); /* alga */
        artProPx(px + 11, py + 11, 2, 1, "#D8CDB4", 0.8); /* craca */
        return true;
      }
      if (ref === "gelo") {
        var oculto = typeof costaMark === "function" &&
          costaMark("costa_objetivo_classe") &&
          typeof S !== "undefined" && S.player && S.player.class === "mago";
        if (oculto) return true; /* estado do modelo preservado */
        artProCastShadow(px + 8, py + 15, 15);
        /* crosta irregular translucida, sem bloco quadrado */
        artProPx(px + 2, py + 9, 12, 5, "#7EA4B4", 0.85);
        artProPx(px + 4, py + 6, 8, 4, "#A8C4D4", 0.9);
        artProPx(px + 6, py + 4, 4, 3, "#D8E8EE", 0.95);
        artProPx(px + 3, py + 7, 3, 1, "#F0F6F8", 0.9);
        artProPx(px + 9, py + 10, 4, 1, "#5A8498", 0.8);
        artProPx(px + 7, py + 8, 1, 4, "#5A8498", 0.7); /* fissura */
        artProPx(px + 1, py + 13, 5, 1, "rgba(240,248,240,0.5)");
        return true;
      }
      if (ref === "cofre") {
        artProCastShadow(px + 8, py + 15, 15);
        artProPx(px + 3, py + 5, 10, 9, "#3E3A34");
        artProPx(px + 3, py + 5, 10, 2, "#625E54");
        artProPx(px + 4, py + 7, 8, 6, "#4A4640");
        artProPx(px + 6, py + 8, 4, 4, "#7A5C22"); /* dial bronze */
        artProPx(px + 7, py + 9, 2, 2, "#D9B878");
        artProPx(px + 3, py + 12, 10, 1, "#2E2A26");
        artProPx(px + 11, py + 6, 3, 5, "#625E54", 0.8); /* corrente */
        artProPx(px + 12, py + 11, 2, 3, "#7E786C", 0.8);
        artProPx(px + 4, py + 13, 3, 1, "#D8CDB4", 0.6); /* sal */
        return true;
      }
      if (ref === "abrigo") {
        artProCastShadow(px + 8, py + 15, 17);
        /* lona marfim sobre postes, maca e bandeira de socorro */
        artProPx(px + 1, py + 4, 2, 11, "#4A382A");
        artProPx(px + 13, py + 4, 2, 11, "#4A382A");
        artProPx(px, py + 3, 16, 3, "#E0D4BC");
        artProPx(px, py + 3, 16, 1, "#F6ECD6");
        artProPx(px + 2, py + 6, 12, 5, "#C6BAA2", 0.9);
        artProPx(px + 5, py + 6, 6, 5, "#4A382A", 0.85); /* abertura */
        artProPx(px + 2, py + 6, 3, 5, "#A89A86", 0.9);
        artProPx(px + 3, py + 11, 10, 3, "#8D4145"); /* maca */
        artProPx(px + 4, py + 10, 4, 2, "#E0D4BC"); /* travesseiro */
        artProPx(px + 13, py, 1, 4, "#4A382A");
        artProPx(px + 14, py, 4, 3, "#8D4145"); /* bandeira */
        artProPx(px + 15, py + 1, 2, 1, "#E0D4BC");
        return true;
      }
      if (ref === "poleiro") {
        artProCastShadow(px + 8, py + 15, 13);
        artProPx(px + 7, py + 5, 2, 10, "#4A382A");
        artProPx(px + 2, py + 4, 12, 2, "#66503A"); /* galho */
        artProPx(px + 11, py + 2, 3, 2, "#66503A");
        artProPx(px + 3, py + 2, 10, 3, "#8A7250"); /* ninho */
        artProPx(px + 4, py + 5, 8, 2, "#6E5A3E");
        artProPx(px + 5, py + 1, 6, 2, "#A68C62");
        artProPx(px + 6, py + 2, 4, 1, "#4A382A");
        artProPx(px + 6, py, 2, 2, "#E0D4BC"); /* ovos */
        artProPx(px + 9, py + 1, 2, 1, "#E0D4BC");
        artProPx(px + 3, py + 13, 3, 1, "#D8CDB4", 0.9); /* ossos */
        artProPx(px + 11, py + 14, 2, 1, "#D8CDB4", 0.8);
        return true;
      }
      if (ref === "rede_mare") {
        if (!mare) return true; /* so na mare, como o modelo */
        artProCastShadow(px + 8, py + 15, 15);
        artProPx(px + 1, py + 3, 2, 12, "#4A382A");
        artProPx(px + 13, py + 3, 2, 12, "#4A382A");
        /* rede com diagonais, boias de cortica e captura */
        for (var ri = 0; ri < 4; ri++) {
          artProPx(px + 3 + ri * 3, py + 5 + (ri % 2), 1, 8,
            "rgba(192,166,120,0.85)");
          artProPx(px + 3, py + 6 + ri * 2, 10, 1,
            "rgba(192,166,120,0.55)");
        }
        artProPx(px + 3, py + 4, 10, 1, "#A68C62");
        artProPx(px + 4, py + 3, 2, 2, "#C98A6B");
        artProPx(px + 10, py + 3, 2, 2, "#C98A6B");
        artProPx(px + 6, py + 9, 4, 2, "#7EA4B4"); /* peixe */
        artProPx(px + 10, py + 9, 2, 1, "#5A8498");
        artProPx(px + 1, py + 14, 6, 1, "rgba(240,248,240,0.55)");
        return true;
      }
      if (ref === "placa" || ref === "placa_farol") {
        artProCastShadow(px + 8, py + 15, 11);
        artProPx(px + 7, py + 6, 2, 9, "#4A382A");
        artProPx(px + 1, py + 1, 14, 7, "#66503A");
        artProPx(px + 1, py + 1, 14, 1, "#84684C");
        artProPx(px + 3, py + 4, 10, 1, "#E0D4BC", 0.9);
        artProPx(px + 5, py + 6, 6, 1, "#E0D4BC", 0.7);
        if (lit && typeof drawGlow === "function")
          drawGlow(px + 8, py + 5, 16, "255,200,110", 0.22);
        return true;
      }
      if (ref === "ponte") { /* boca da ponte: postes + corda */
        artProCastShadow(px + 8, py + 15, 14);
        artProPx(px + 1, py + 3, 3, 12, "#4A382A");
        artProPx(px + 12, py + 3, 3, 12, "#4A382A");
        artProPx(px + 1, py + 3, 3, 2, "#66503A");
        artProPx(px + 12, py + 3, 3, 2, "#66503A");
        artProPx(px + 3, py + 5, 10, 1, "#C0A678");
        artProPx(px + 5, py + 7, 6, 1, "#C0A678", 0.85); /* catenaria */
        artProPx(px + 7, py + 5, 2, 3, lit ? "#E8C476" : "#B08D57");
        return true;
      }
      return false;
    }
    /* ---------- Interiores de servico B Pro (etapa 6, ?art=pro) ----
       Casa/loja/forja nao sao mapa: sao painel DOM sobre o exterior
       (inventario validacao-10 secao 2). A migracao entra como cena
       interior no topo do painel, composicao gate B sobre o modelo:
       parede continua sem quadriculacao (macro irregular, junta
       esparsa), tres planos (janela/horario ao fundo, comerciante e
       props semanticos no meio, balcao em primeiro plano), um foco
       por loja (boca da forja / janela do mar / lanterna Fresnel),
       profundidade por sombra suave e vinheta — nunca grade.
       Componentes preservados: comerciante e o sprite do modelo
       (Borin/Tomas via portraitFor; Ivo = ELDER com a paleta dele),
       abas/precos/acoes do painel intocados. VFX com ciclo
       surgimento->deriva->fim (brasa/mote/faísca da aba Forja);
       reduzir movimento/flashes congela no estado medio. Fora do
       pro nao existe cena: baseline/hybrid/signature/padrao iguais. */
    function artProInteriorSceneHtml(shopId, tabId) {
      if (artMode !== "pro") return "";
      var nome = shopId === "ivo" ? "Interior da banca do Ivo, no Farol Partido"
        : shopId === "tomas" ? "Interior da banca do Tomas, na Costa do Naufragio"
        : "Interior da Forja do Borin, em Pedraverde";
      return '<div class="shop-scene-wrap"><canvas class="shop-scene" ' +
        'width="708" height="208" data-shop="' + shopId + '" data-tab="' +
        (tabId || "comprar") + '" data-time="' + artProTime() +
        '" role="img" aria-label="' + nome + '"></canvas></div>';
    }
    var artProInteriorRaf = 0;
    function artProPaintInteriorScenes(root) {
      if (artMode !== "pro" || !root) return;
      var cv = root.querySelector ? root.querySelector(".shop-scene") : null;
      if (!cv) return;
      if (artProInteriorRaf) cancelAnimationFrame(artProInteriorRaf);
      var still = (typeof prefReduceMotion !== "undefined" && prefReduceMotion) ||
        (typeof prefReduceFlash !== "undefined" && prefReduceFlash);
      var last = 0;
      var frame = function (now) {
        if (!cv.isConnected) { artProInteriorRaf = 0; return; }
        if (now - last >= 33) { last = now; artProDrawInterior(cv, now); }
        if (!still) artProInteriorRaf = requestAnimationFrame(frame);
      };
      if (still) artProDrawInterior(cv, 4200); /* estado medio, sem deriva */
      else artProInteriorRaf = requestAnimationFrame(frame);
    }
    function artProDrawInterior(cv, now) {
      var g = cv.getContext("2d"); if (!g) return;
      var shop = cv.dataset.shop || "borin", tab = cv.dataset.tab || "";
      var t = artProTime(); cv.dataset.time = t;
      g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
      var W = 354, H = 104;
      function R(x, y, w, h, c, a) {
        if (a !== undefined) g.globalAlpha = a;
        g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h);
        if (a !== undefined) g.globalAlpha = 1;
      }
      function P(pts, c, a) {
        if (a !== undefined) g.globalAlpha = a;
        g.fillStyle = c; g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
        g.closePath(); g.fill();
        if (a !== undefined) g.globalAlpha = 1;
      }
      function GLOW(x, y, r, a) {
        var gr = g.createRadialGradient(x, y, 2, x, y, r);
        gr.addColorStop(0, "rgba(242,192,99," + a + ")");
        gr.addColorStop(1, "rgba(242,192,99,0)");
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      var wall = shop === "ivo" ? "#4A4640" : shop === "tomas" ? "#5A4A38" : "#4E4238";
      var wallHi = shop === "ivo" ? "#625E54" : "#6B5638";
      /* plano do fundo: parede continua, macro que atravessa a cena */
      R(0, 0, W, H, wall);
      P([[0, 0], [150, 0], [118, 44], [0, 58]], wallHi, 0.35);
      P([[210, 0], [W, 0], [W, 40], [252, 30]], "#2E2A26", 0.28);
      P([[60, 62], [190, 52], [230, 82], [90, 86]], wallHi, 0.16);
      /* junta de pedra esparsa e irregular — nunca grade/quadricula */
      [[34, 66, 26], [128, 20, 18], [196, 70, 30], [286, 16, 20]].forEach(function (s) {
        R(s[0], s[1], s[2], 1, "#241E1A", 0.35); });
      /* paredes laterais em perspectiva: profundidade sutil */
      P([[0, 0], [26, 10], [26, 84], [0, H]], "#241E1A", 0.42);
      P([[W, 0], [W - 26, 10], [W - 26, 84], [W, H]], "#241E1A", 0.42);
      [88, 238].forEach(function (x) { /* montantes da estrutura */
        R(x, 7, 6, 77, "#3A2C20", 0.85); R(x, 7, 1, 77, "#6B4A2E", 0.7); });
      P([[26, 84], [26, 70], [90, 66], [180, 70], [262, 66], [328, 70], [328, 84]],
        "#241E1A", 0.30); /* faixa baixa: parede recua atras do balcao */
      R(0, 0, W, 7, "#2E241C"); /* viga do teto */
      R(0, 7, W, 1, "#6B4A2E", 0.8);
      /* janela em arco: ceu dos 4 horarios, silhueta do lugar */
      var sky = ["#C8D4C2", "#E0B078", "#2C3438", "#4A1E24"][t];
      var skyHi = ["#E9D9B6", "#F2C063", "#7EA4B4", "#A63A3A"][t];
      R(34, 14, 46, 46, "#241E1A"); R(37, 17, 40, 40, sky);
      P([[37, 24], [48, 14], [66, 14], [77, 24], [77, 17], [37, 17]], "#241E1A");
      R(37, 17, 40, 7, skyHi, t === 2 ? 0.25 : 0.55);
      if (t === 3) { g.fillStyle = "#C0453E"; g.beginPath();
        g.arc(64, 27, 7, 0, 7); g.fill(); R(60, 24, 3, 2, "#8D2E2E", 0.7); }
      else if (t === 2) { R(62, 21, 5, 5, "#E9D9B6", 0.9);
        [[42, 22], [52, 30], [70, 36], [45, 40]].forEach(function (s) {
          R(s[0], s[1], 1, 1, "#E9D9B6", 0.8); }); }
      else R(63, 20, 6, 6, "#F2C063", t === 1 ? 0.95 : 0.8);
      if (shop === "borin") { /* telhados de Pedraverde */
        R(39, 49, 16, 8, "#D8C6A8", 0.85); P([[37, 50], [47, 44], [57, 50]], "#8D4145");
        R(51, 41, 3, 5, "#625E54"); R(43, 52, 4, 5, "#4A3826");
        R(59, 51, 17, 6, "#CFC0AC", 0.8); P([[57, 52], [67, 46], [78, 52]], "#69547C");
      } else { /* mar e horizonte (costa/farol) */
        R(37, 44, 40, 13, t === 3 ? "#5E2A2E" : t === 2 ? "#24343C" : "#4A6B6E");
        R(37, 44, 40, 1, skyHi, 0.8);
        [40, 52, 64].forEach(function (x, i) {
          R(x + (Math.floor(now / 700 + i) % 3), 49 + i * 3, 7, 1, "#E9D9B6", 0.4); });
        if (shop === "tomas") { R(58, 34, 1, 11, "#241E1A");
          P([[59, 35], [68, 42], [59, 42]], "#E4D6B2", 0.9); } /* vela */
      }
      R(55, 17, 2, 40, "#241E1A"); R(37, 36, 40, 2, "#241E1A");
      /* feixe de luz da janela, contido, cor do horario */
      if (t < 2) P([[40, 58], [78, 58], [128, 92], [66, 92]],
        t === 1 ? "#F2C063" : "#E9D9B6", t === 1 ? 0.13 : 0.10);
      if (t === 3) P([[40, 58], [78, 58], [118, 92], [62, 92]], "#A63A3A", 0.10);
      /* props semanticos do meio, por loja (componentes do lugar) */
      if (shop === "borin") {
        R(96, 30, 36, 4, "#3A2C20"); /* suporte de armas */
        [100, 112, 124].forEach(function (x) { /* lamina diagonal, guarda e cabo */
          P([[x, 12], [x + 3, 13], [x + 1, 27], [x - 1, 27]], "#B8C2CC");
          R(x - 3, 27, 8, 2, "#B08D57"); R(x, 29, 2, 5, "#4A3428"); });
        /* bigorna classica: chifre, face, cintura e base no cepo */
        P([[96, 60], [108, 56], [128, 56], [128, 60], [118, 62], [118, 67],
           [126, 67], [126, 71], [102, 71], [102, 67], [110, 67], [110, 62]], "#4A4640");
        R(108, 56, 20, 2, "#9A9484"); R(96, 71, 34, 11, "#4A3428");
        R(96, 71, 34, 2, "#6B4A2E");
        P([[132, 82], [140, 62], [143, 63], [136, 82]], "#6B4A2E"); /* martelo encostado */
        R(137, 58, 9, 6, "#625E54");
      } else if (shop === "tomas") {
        /* rede com caimento (nunca grade), caixotes, ancora e corda */
        g.strokeStyle = "rgba(192,166,120,0.55)"; g.lineWidth = 1;
        for (var i = 0; i < 4; i++) { g.beginPath();
          g.moveTo(96 + i * 9, 14); g.quadraticCurveTo(100 + i * 9, 34, 98 + i * 9, 46);
          g.stroke(); }
        [20, 30, 40].forEach(function (y) { g.beginPath();
          g.moveTo(95, y); g.quadraticCurveTo(112, y + 5, 130, y); g.stroke(); });
        [98, 112, 126].forEach(function (x) { R(x, 12, 3, 3, "#C98A5A"); }); /* boias */
        R(96, 62, 26, 20, "#6B4A2E"); R(96, 62, 26, 3, "#8A6F42");
        R(96, 71, 26, 2, "#4A3428", 0.7);
        g.strokeStyle = "#C0A678"; g.lineWidth = 1.5;
        [0, 3].forEach(function (dy) { g.beginPath();
          g.ellipse(109, 59 - dy, 10 - dy, 2.5, 0, 0, 7); g.stroke(); }); /* corda deitada */
        R(133, 42, 3, 30, "#35312C"); R(126, 48, 17, 3, "#35312C");
        g.strokeStyle = "#35312C"; g.lineWidth = 3; g.beginPath();
        g.arc(134, 62, 11, 0.3, 2.8); g.stroke(); /* bracos curvos da ancora */
        P([[122, 66], [128, 72], [121, 74]], "#35312C");
        P([[146, 66], [140, 72], [147, 74]], "#35312C");
        g.strokeStyle = "#8A7350"; g.lineWidth = 2; g.beginPath();
        g.arc(134, 39, 4, 0, 7); g.stroke(); /* argola */
      } else {
        /* carta nautica pregada + degraus da escada espiral */
        R(94, 18, 34, 26, "#D8C6A8"); R(94, 18, 34, 2, "#B08D57");
        g.strokeStyle = "#8A7350"; g.lineWidth = 1; g.beginPath();
        g.moveTo(97, 40); g.quadraticCurveTo(106, 30, 112, 34);
        g.quadraticCurveTo(118, 38, 125, 27); g.stroke(); /* linha da costa */
        R(119, 21, 3, 3, "#A63A3A", 0.85);
        P([[103, 22], [105, 27], [103, 32], [101, 27]], "#B08D57"); /* rosa dos ventos */
        P([[98, 27], [103, 25], [108, 27], [103, 29]], "#B08D57", 0.8);
        [0, 1, 2, 3].forEach(function (i) { /* escada macica ate o piso */
          R(90 + i * 11, 78 - i * 8, 26, 6 + i * 8, "#2E2A26", 0.9);
          R(90 + i * 11, 78 - i * 8, 26, 2, "#9A9484", 0.85); });
      }
      /* comerciante: sprite do modelo, atras do balcao, respiro sutil */
      var who = shop === "tomas" ? "Tomas, o sucateiro" : "Borin, o ferreiro";
      var p = typeof portraitFor === "function" ? portraitFor(who) : null;
      if (shop === "ivo" && typeof ELDER !== "undefined")
        p = { spr: ELDER, pal: Object.assign({}, PAL, { A: "#E9D9B6", U: "#4B5860" }) };
      var bob = Math.sin(now / 900) > 0.6 ? 1 : 0;
      R(150, 80, 54, 4, "#14100C", 0.4); /* contato */
      if (p && typeof drawSpriteCtx === "function")
        drawSpriteCtx(g, p.spr, p.pal, 153, 34 + bob, 3, false);
      /* foco da loja, a direita: um so elemento mais claro/saturado */
      var flick = 0.82 + 0.18 * Math.sin(now / 130) * Math.sin(now / 47);
      if (shop === "borin") {
        P([[254, 84], [254, 40], [276, 18], [324, 18], [342, 40], [342, 84]], "#453A32");
        P([[254, 40], [276, 18], [324, 18], [342, 40], [334, 44], [318, 28],
           [282, 28], [262, 44]], "#625E54"); /* arco de pedra com luz */
        P([[266, 84], [266, 48], [282, 34], [316, 34], [330, 48], [330, 84]], "#1A120C");
        var fh = (tab === "forja" ? 34 : 27) * flick;
        P([[276, 84], [286, 84 - fh], [296, 62], [304, 84 - fh * 1.18],
           [312, 64], [322, 84]], "#C05A2E", 0.92);
        P([[286, 84], [294, 84 - fh * 0.75], [302, 70], [310, 84]], "#F2C063", 0.95);
        P([[282, 84], [316, 78], [318, 83], [286, 86]], "#3A2418"); /* lenha */
        P([[316, 84], [284, 79], [282, 84], [312, 86]], "#4A2E1E");
        R(280, 81, 38, 3, "#E07B39", 0.9); /* cama de brasa */
        GLOW(299, 62, 54, 0.20 * flick);
        R(296, 8, 10, 10, "#2E2A26"); /* chamine curta */
      } else if (shop === "ivo") {
        R(294, 54, 18, 30, "#35312C"); R(288, 50, 30, 5, "#625E54");
        P([[286, 26], [303, 13], [320, 26]], "#35312C"); /* cupula */
        R(300, 8, 6, 6, "#B08D57");
        R(289, 25, 28, 26, "#8A6F42"); /* moldura bronze da lente */
        R(292, 28, 22, 20, "#F2C063", 0.50 + 0.30 * flick);
        [296, 301, 306, 311].forEach(function (x) {
          R(x, 28, 2, 20, "#FFF3D6", 0.35); }); /* nervuras Fresnel claras */
        R(292, 34, 22, 2, "#8A6F42", 0.55); R(292, 41, 22, 2, "#8A6F42", 0.55);
        R(300, 31, 6, 14, "#FFF3D6", 0.85); /* nucleo vertical da lente */
        /* feixe contido, varredura lenta */
        var sway = Math.sin(now / 2600) * 10;
        P([[290, 31], [212, 20 + sway], [212, 48 + sway], [290, 43]],
          "#F2C063", t === 0 ? 0.05 : 0.11);
        GLOW(303, 36, 46, 0.20 * flick);
      } else {
        /* banca do Tomas: barris, sacos e lamparina quente */
        P([[268, 84], [268, 60], [274, 54], [292, 54], [298, 60], [298, 84]], "#6B4A2E");
        R(268, 62, 30, 3, "#3A2C20"); R(268, 76, 30, 3, "#3A2C20");
        R(274, 54, 3, 30, "#8A6F42", 0.6); /* barril com aros */
        P([[304, 84], [306, 68], [314, 62], [326, 66], [332, 84]], "#8A7350");
        P([[312, 64], [318, 58], [322, 64]], "#6B5638"); /* saco amarrado */
        R(314, 64, 8, 2, "#4A3826");
        R(258, 14, 2, 22, "#241E1A"); /* lamparina pendurada */
        P([[250, 40], [259, 34], [268, 40]], "#35312C");
        R(252, 40, 14, 18, "#B08D57"); R(255, 43, 8, 12, "#F2C063", 0.5 + 0.35 * flick);
        R(252, 48, 14, 2, "#8A6F42"); R(258, 40, 2, 18, "#8A6F42", 0.8);
        GLOW(259, 52, 40, 0.18 * flick);
      }
      /* primeiro plano: balcao continuo, itens do lugar sobre ele */
      R(0, 84, W, 20, "#2E2118"); R(0, 84, W, 3, "#6B4A2E");
      R(0, 87, W, 1, "#B08D57", 0.45);
      P([[0, 104], [70, 90], [150, 104]], "#1A120C", 0.35);
      P([[W, 104], [286, 90], [210, 104]], "#1A120C", 0.35);
      if (shop === "borin") { /* pocao, essencia e lamina sobre o balcao */
        P([[194, 84], [194, 76], [198, 72], [204, 72], [208, 76], [208, 84]], "#8D4145");
        R(198, 68, 5, 4, "#6B4A2E"); R(196, 78, 3, 4, "#E9D9B6", 0.5);
        P([[214, 84], [214, 77], [218, 73], [223, 73], [227, 77], [227, 84]], "#7EA4B4");
        R(218, 69, 5, 4, "#6B4A2E");
        P([[232, 84], [252, 72], [255, 76], [238, 84]], "#B8C2CC"); /* lamina */
        R(228, 82, 7, 3, "#B08D57");
      } else if (shop === "tomas") { /* conchas e estrela do mar */
        R(198, 79, 9, 5, "#E4D6B2"); R(214, 80, 7, 4, "#D8C6A8");
        P([[232, 84], [236, 76], [239, 81], [244, 78], [241, 84]], "#C98A5A");
      } else { /* lata de oleo e chave da lanterna */
        R(200, 72, 10, 12, "#625E54"); R(203, 68, 4, 4, "#B08D57");
        R(220, 78, 12, 2, "#B08D57"); R(228, 74, 5, 6, "#B08D57");
        R(230, 76, 2, 2, "#2E2118");
      }
      /* VFX: particula nasce, deriva e apaga (ciclo por particula) */
      var nP = shop === "borin" ? (tab === "forja" ? 16 : 10) : 9;
      for (var k = 0; k < nP; k++) {
        var cyc = ((now / (shop === "borin" ? 1500 : 3400)) + k / nP) % 1;
        var seed = Math.sin(k * 127.1) * 43758.5, frac = seed - Math.floor(seed);
        var ox = shop === "borin" ? 288 + frac * 24 : 70 + frac * 220;
        var oy = shop === "borin" ? 80 - cyc * 52 : 78 - cyc * 56;
        var drift = Math.sin(now / 600 + k * 2.1) * 4 * cyc;
        var col = t === 3 ? "#E07B6B" : shop === "borin" ? "#F2C063" : "#E9D9B6";
        R(ox + drift, oy, shop === "borin" ? 2 : 1, shop === "borin" ? 2 : 1,
          col, (1 - cyc) * (shop === "borin" ? 0.9 : 0.45));
      }
      /* tinta do horario sobre o interior inteiro, sem apagar leitura */
      if (t === 1) R(0, 0, W, H, "#B06A2E", 0.08);
      if (t === 2) R(0, 0, W, H, "#1E2426", 0.22);
      if (t === 3) { R(0, 0, W, H, "#5E1E24", 0.16);
        P([[0, 0], [90, 0], [0, H]], "#8D2E2E", 0.10); }
      /* vinheta de profundidade: bordas cedem, foco fica */
      P([[0, 0], [44, 0], [0, H]], "#100C08", 0.30);
      P([[W, 0], [W - 44, 0], [W, H]], "#100C08", 0.30);
      R(0, H - 4, W, 4, "#100C08", 0.35);
    }
    /* Fundo distante em paralaxe (0.35x): silhuetas menores e
       dessaturadas no topo da tela + veu atmosferico em faixas.
       Nao tapa gameplay: alpha baixo, so borda norte. */
    function artProDepthBackdrop(now) {
      if (artMode !== "pro" || typeof CAM === "undefined" ||
          typeof S === "undefined") return;
      var cfg = ART_PRO_DEPTH[S.mapId] || ART_PRO_DEPTH.vila;
      var t = artProTime();
      ctx.save(); ctx.imageSmoothingEnabled = false;
      /* visual-20 r15: nevoa de fundo em lobos deslocados, nao
         faixa retangular de largura cheia */
      if (artRemasterOn()) {
        for (var lb = 0; lb < 7; lb++)
          artRemasterLobe(CAM.rx + CAM.viewW * (0.15 + lb * 0.14),
            CAM.ry + 12 + (lb % 3) * 10, 150, 26,
            "rgb(" + cfg.fog + ")", 0.10 - lb * 0.008, lb * 7 + 3);
      } else for (var b = 0; b < 14; b++)
        artProPx(CAM.rx, CAM.ry + b * 3, CAM.viewW, 3,
          "rgba(" + cfg.fog + "," + (0.11 - b * 0.0075) + ")");
      var off = -Math.round((CAM.rx * 0.35) % 72);
      var sway = (typeof prefReduceMotion !== "undefined" && prefReduceMotion)
        ? 0 : Math.round(Math.sin((now || 0) / 1400) * 1);
      for (var x = CAM.rx + off - 72; x < CAM.rx + CAM.viewW + 72; x += 72) {
        var hh = 18 + Math.floor(hash2(Math.floor(x / 72), 3, 487) * 16);
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = cfg.far;
        if (cfg.kind === "tree") {
          ctx.fillRect(x + 30, CAM.ry + 34 - hh, 4, hh);
          ctx.fillRect(x + 16, CAM.ry + 16 - hh, 32, 20);
          ctx.fillRect(x + 22, CAM.ry + 8 - hh, 20, 12);
        } else if (cfg.kind === "arch") {
          ctx.fillRect(x + 8, CAM.ry, 8, 44);
          ctx.fillRect(x + 52, CAM.ry, 8, 44);
          ctx.fillRect(x + 8, CAM.ry, 52, 8);
        } else if (cfg.kind === "mast") {
          ctx.fillRect(x + 34, CAM.ry + 2, 3, 42);
          ctx.fillRect(x + 20, CAM.ry + 12, 30, 2);
          ctx.fillRect(x + 36, CAM.ry + 14, 16, 12);
        } else if (cfg.kind === "beam") {
          ctx.fillRect(x + 10, CAM.ry, 6, 40);
          ctx.fillRect(x + 10, CAM.ry + 6, 52, 5);
          ctx.fillRect(x + 52, CAM.ry, 6, 40);
        } else if (cfg.kind === "crystal") { /* lascas ao fundo */
          ctx.fillRect(x + 26, CAM.ry + 6, 8, 38);
          ctx.fillRect(x + 18, CAM.ry + 20, 6, 24);
          ctx.fillRect(x + 38, CAM.ry + 24, 6, 20);
        } else if (cfg.kind === "gallery") { /* arcos molhados */
          ctx.fillRect(x + 8, CAM.ry, 8, 44);
          ctx.fillRect(x + 52, CAM.ry, 8, 44);
          ctx.fillRect(x + 8, CAM.ry, 52, 8);
          ctx.fillRect(x + 24, CAM.ry + 38, 24, 3);
        } else { /* rock */
          ctx.fillRect(x + 14, CAM.ry + 22, 40, 22);
          ctx.fillRect(x + 24, CAM.ry + 12, 22, 14);
        }
        ctx.globalAlpha = 1;
      }
      /* luz localizada distante: janela/brasa/mastro aceso */
      if (t >= 1 && typeof drawGlow === "function")
        drawGlow(CAM.rx + CAM.viewW * 0.78, CAM.ry + 26, 42,
          S.mapId === "cripta" ? "232,180,90" : "255,200,110", 0.16);
      ctx.restore();
    }
    /* Primeiro plano oclusor (1.18x): silhuetas grandes e escuras
       nos cantos inferiores/laterais, sobre o heroi so na borda —
       escala por distancia sem esconder gameplay/HUD. */
    function artProDepthForeground(now) {
      if (artMode !== "pro" || typeof CAM === "undefined" ||
          typeof S === "undefined") return;
      var cfg = ART_PRO_DEPTH[S.mapId] || ART_PRO_DEPTH.vila;
      var sway = (typeof prefReduceMotion !== "undefined" && prefReduceMotion)
        ? 0 : Math.round(Math.sin((now || 0) / 1000) * 2);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      var off = -Math.round((CAM.rx * 1.18) % 56);
      for (var x = CAM.rx + off - 56; x < CAM.rx + CAM.viewW + 56; x += 56) {
        var edge = Math.min(x - CAM.rx, CAM.rx + CAM.viewW - x);
        if (edge > CAM.viewW * 0.30) continue; /* so cantos */
        var hh = 26 + Math.floor(hash2(Math.floor(x / 56), 5, 491) * 24);
        ctx.globalAlpha = 0.52; ctx.fillStyle = cfg.fore;
        if (cfg.kind === "tree" || cfg.kind === "mast") {
          ctx.fillRect(x + 24 + sway, CAM.ry + CAM.viewH - hh, 4, hh);
          ctx.fillRect(x + 10 + sway, CAM.ry + CAM.viewH - hh - 12, 32, 16);
          ctx.fillRect(x + 16 + sway, CAM.ry + CAM.viewH - hh - 20, 20, 12);
        } else if (cfg.kind === "arch" || cfg.kind === "beam" ||
            cfg.kind === "gallery" || cfg.kind === "crystal") {
          ctx.fillRect(x + 20, CAM.ry + CAM.viewH - hh - 26, 14, hh + 26);
          ctx.fillRect(x + 16, CAM.ry + CAM.viewH - hh - 30, 22, 6);
        } else {
          ctx.fillRect(x + 8, CAM.ry + CAM.viewH - hh, 40, hh);
          ctx.fillRect(x + 18, CAM.ry + CAM.viewH - hh - 10, 22, 12);
        }
        ctx.globalAlpha = 0.5; ctx.fillStyle = cfg.accent;
        ctx.fillRect(x + 18 + sway, CAM.ry + CAM.viewH - hh - 8, 6, 1);
        ctx.globalAlpha = 1;
      }
      /* vinheta de profundidade: sul mais escuro/proximo;
         remaster em lobos nos cantos, sem faixa reta */
      if (artRemasterOn()) {
        artRemasterLobe(CAM.rx + 30, CAM.ry + CAM.viewH - 6, 220, 44,
          "#040808", 0.20, 17);
        artRemasterLobe(CAM.rx + CAM.viewW - 30,
          CAM.ry + CAM.viewH - 6, 220, 44, "#040808", 0.20, 23);
      } else for (var b = 0; b < 16; b++)
        artProPx(CAM.rx, CAM.ry + CAM.viewH - (b + 1) * 3, CAM.viewW, 3,
          "rgba(4,8,8," + (0.15 - b * 0.009) + ")");
      ctx.restore();
    }
    /* ---------- SpriteRegistry: frames + animações validados ---------- */
    function artAnchorPx(frame) {
      /* contrato aceita anchor {x,y} ou [x,y] (atlases pedraverde-*) */
      var a = frame.anchor || { x: 0.5, y: 1 };
      var ax = Array.isArray(a) ? a[0] : a.x;
      var ay = Array.isArray(a) ? a[1] : a.y;
      if (typeof ax !== "number") ax = 0.5;
      if (typeof ay !== "number") ay = 1;
      return { x: ax <= 1 ? ax * frame.w : ax, y: ay <= 1 ? ay * frame.h : ay };
    }
    function artLayerRank(layer) {
      if (typeof layer === "number") return layer;
      return ART_LAYER_RANK[layer] !== undefined ? ART_LAYER_RANK[layer] : 3;
    }
    function artValidateAtlas(data, pack) {
      if (!data || typeof data !== "object" || !data.frames ||
          typeof data.frames !== "object") return "manifesto sem frames";
      var names = Object.keys(data.frames);
      if (!names.length) return "manifesto com frames vazio";
      for (var i = 0; i < names.length; i++) {
        var f = data.frames[names[i]];
        if (!f || !(f.w > 0) || !(f.h > 0) || !(f.x >= 0) || !(f.y >= 0) ||
            Math.round(f.x) !== f.x || Math.round(f.y) !== f.y ||
            Math.round(f.w) !== f.w || Math.round(f.h) !== f.h)
          return "frame inválido: " + names[i];
        if (f.biome && pack && f.biome !== pack.biome && f.biome !== "vila")
          return "frame de outro bioma: " + names[i];
      }
      var anims = data.animations || (data.meta && data.meta.animations) || {};
      for (var a in anims) {
        var an = anims[a];
        if (!an || !Array.isArray(an.frames) || !an.frames.length)
          return "animação inválida: " + a;
        for (var j = 0; j < an.frames.length; j++)
          if (!data.frames[an.frames[j]]) return "animação sem frame: " + a;
      }
      return null;
    }
    var SpriteRegistry = {
      frames: {}, animations: {}, image: null, mode: null, version: 0,
      register: function (mode, data, image) {
        this.frames = data.frames || {};
        this.animations = data.animations || (data.meta && data.meta.animations) || {};
        this.image = image; this.mode = mode; this.version++;
      },
      clear: function () {
        this.frames = {}; this.animations = {}; this.image = null;
        this.mode = null; this.version++;
      },
      get: function (name) { return this.frames[name] || null; },
      has: function (name) { return !!this.frames[name]; },
      firstOf: function (names) {
        for (var i = 0; i < names.length; i++)
          if (this.frames[names[i]]) return names[i];
        return null;
      }
    };
    /* Animation: quadro por relógio visual; reduce-motion congela no 1º. */
    function artAnimationFrame(name, nowMs) {
      var an = SpriteRegistry.animations[name];
      if (!an) return SpriteRegistry.has(name) ? name : null;
      if (typeof prefReduceMotion !== "undefined" && prefReduceMotion)
        return an.frames[0];
      var fps = an.fps > 0 ? an.fps : 4;
      var idx = Math.floor((nowMs || 0) / (1000 / fps));
      idx = an.loop === false ? Math.min(idx, an.frames.length - 1)
                              : idx % an.frames.length;
      return an.frames[idx];
    }

    /* ---------- AssetManager: lazy por pacote, cache, fallback ---------- */
    var AssetManager = {
      state: "idle", /* idle|loading|ready|failed */
      error: null, promise: null, mode: null,
      ready: function () {
        return this.state === "ready" && this.mode === artMode &&
               !!SpriteRegistry.image;
      },
      load: function (mode) {
        mode = artValidMode(mode) || artMode;
        if (mode === "baseline") { this.state = "idle"; return Promise.resolve(false); }
        /* Arquivo local (file://): fetch de atlas é bloqueado pelo
           navegador e polui o console; fallback por código direto,
           sem erro. No staging (https) o atlas carrega normal. */
        try {
          if (window.location.protocol === "file:") {
            this.mode = mode; this.state = "failed";
            this.error = "atlas indisponível em file://";
            return Promise.resolve(false);
          }
        } catch (e) {}
        if (this.promise && this.mode === mode) return this.promise;
        var pack = ART_PACKS[mode], self = this;
        /* Bancada2: tier remaster usa o atlas B refinado sobre os
           proprios assets (mesmos frames/layout, cores vivas);
           B Pro original intacta fora da rota de prova. */
        if (mode === "pro" && artRemasterOn())
          pack = { biome: pack.biome, mapId: pack.mapId,
            json: "assets/atlases/pedraverde-pro-remaster.json",
            image: "assets/atlases/pedraverde-pro-remaster.png" };
        this.mode = mode; this.state = "loading"; this.error = null;
        this.promise = fetch(pack.json, { cache: "default" })
          .then(function (res) {
            if (!res.ok) throw new Error("atlas json " + res.status);
            return res.json();
          })
          .then(function (data) {
            var err = artValidateAtlas(data, pack);
            if (err) throw new Error(err);
            var imageName = data.image || (data.meta && data.meta.image);
            var imgUrl = imageName
              ? pack.json.replace(/[^/]+$/, imageName) : pack.image;
            return artDecodeImage(imgUrl).then(function (img) {
              var iw = img.naturalWidth || img.width;
              var ih = img.naturalHeight || img.height;
              for (var n in data.frames) {
                var f = data.frames[n];
                if (f.x + f.w > iw || f.y + f.h > ih)
                  throw new Error("frame fora do atlas: " + n);
              }
              return { data: data, image: img };
            });
          })
          .then(function (ok) {
            if (self.mode !== mode) return false; /* troca de modo no voo */
            SpriteRegistry.register(mode, ok.data, ok.image);
            self.state = "ready";
            artInvalidateCaches(); /* chão/árvores redesenham do atlas */
            return true;
          })
          .catch(function (err) {
            if (self.mode === mode) {
              self.state = "failed"; self.error = String(err && err.message || err);
              SpriteRegistry.clear(); artInvalidateCaches();
            }
            return false; /* fallback: arte por código, jogo nunca quebra */
          });
        return this.promise;
      }
    };
    function artDecodeImage(url) {
      if (typeof createImageBitmap === "function" && typeof fetch === "function") {
        return fetch(url).then(function (res) {
          if (!res.ok) throw new Error("atlas png " + res.status);
          return res.blob();
        }).then(function (blob) { return createImageBitmap(blob); })
          .catch(function () { return artLoadImageElement(url); });
      }
      return artLoadImageElement(url);
    }
    function artLoadImageElement(url) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { reject(new Error("atlas png ilegível")); };
        img.src = url;
      });
    }
    /* Lazy: só busca quando Pedraverde entra em cena (não no título). */
    function artEnsureForMap(mapId) {
      if (artActive(mapId) && AssetManager.state === "idle")
        AssetManager.load(artMode);
      return AssetManager.ready();
    }

    /* ---------- Desenho: inteiros, smoothing off, culling ---------- */
    function artDrawFrame(name, footX, footY, opts) {
      opts = opts || {};
      if (!AssetManager.ready()) return false;
      var frameName = artAnimationFrame(name, opts.now);
      var f = frameName && SpriteRegistry.get(frameName);
      if (!f) return false;
      var scale = Math.max(1, Math.round(opts.scale || 1));
      var dw = f.w * scale, dh = f.h * scale;
      var anchor = artAnchorPx(f);
      var dx = Math.round(footX - anchor.x * scale);
      var dy = Math.round(footY - anchor.y * scale);
      if (!opts.noCull && !artPrerender && typeof rectVisible === "function" &&
          !rectVisible(dx, dy, dw, dh, TILE)) return true; /* culling */
      /* save/restore só quando há estado para restaurar (alpha/flip);
         no caminho comum basta garantir smoothing off uma vez */
      if (opts.alpha === undefined && !opts.flip) {
        if (ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = false;
        ctx.drawImage(SpriteRegistry.image, f.x, f.y, f.w, f.h, dx, dy, dw, dh);
        return true;
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
      if (opts.flip) {
        ctx.translate(dx + dw, dy); ctx.scale(-1, 1);
        ctx.drawImage(SpriteRegistry.image, f.x, f.y, f.w, f.h, 0, 0, dw, dh);
      } else {
        ctx.drawImage(SpriteRegistry.image, f.x, f.y, f.w, f.h, dx, dy, dw, dh);
      }
      ctx.restore();
      return true;
    }
    /* Y-sort por camada: ground < transition < decor < object (pé) <
       canopy < atmosphere. Empate: pé, depois x — determinístico. */
    function artSortDrawables(list) {
      return list.slice().sort(function (a, b) {
        return artLayerRank(a.layer) - artLayerRank(b.layer) ||
               (a.footY || 0) - (b.footY || 0) || (a.x || 0) - (b.x || 0);
      });
    }

    /* ---------- Autotile bitmask + transições ----------
       Bits: N=1 NE=2 E=4 SE=8 S=16 SW=32 W=64 NW=128 (vizinho igual).
       Índice blob-47: canto só conta com os dois lados adjacentes. */
    var ART_DIRS = [
      { dx: 0, dy: -1, bit: 1, name: "n" }, { dx: 1, dy: -1, bit: 2, name: "ne" },
      { dx: 1, dy: 0, bit: 4, name: "e" }, { dx: 1, dy: 1, bit: 8, name: "se" },
      { dx: 0, dy: 1, bit: 16, name: "s" }, { dx: -1, dy: 1, bit: 32, name: "sw" },
      { dx: -1, dy: 0, bit: 64, name: "w" }, { dx: -1, dy: -1, bit: 128, name: "nw" }
    ];
    function artAutotileMask(grid, x, y, same) {
      var mask = 0;
      for (var i = 0; i < ART_DIRS.length; i++) {
        var d = ART_DIRS[i], nx = x + d.dx, ny = y + d.dy;
        var t = (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[ny].length)
          ? grid[ny][nx] : null;
        if (same(t, nx, ny)) mask |= d.bit;
      }
      return mask;
    }
    function artAutotileIndex47(mask) {
      var m = mask & 85; /* lados N/E/S/W */
      if ((mask & 1) && (mask & 4)) m |= mask & 2;
      if ((mask & 4) && (mask & 16)) m |= mask & 8;
      if ((mask & 16) && (mask & 64)) m |= mask & 32;
      if ((mask & 64) && (mask & 1)) m |= mask & 128;
      return m;
    }
    var ART_TERRAIN = { ".": "grass", "#": "path", f: "forest-floor",
      W: "water", C: "stone", T: "grass" };
    function artTerrainOf(t) { return ART_TERRAIN[t] || null; }
    /* Chão do piloto: frame autotile > variante determinística > base;
       sem frame = false e o chamador desenha por código. Transição:
       overlay transition.<de>-<para>.<dir> nos lados de outro terreno. */
    function artDrawGroundTile(x, y, t, grid) {
      if (!AssetManager.ready() || !grid) return false;
      if (artMode === "signature") return artDrawGroundSignature(x, y, t, grid);
      var terrain = artTerrainOf(t);
      if (!terrain) return false;
      /* etapa 1: lago pro tem superficie propria (sem cair no
         baseline); hybrid/signature preservados */
      if (terrain === "water" && artMode === "pro")
        return artProLakeTile(x, y, grid);
      var mask = artAutotileMask(grid, x, y, function (nt) {
        return artTerrainOf(nt) === terrain;
      });
      var variant = Math.floor(hash2(x, y, 401) * 4);
      var hybrid = artMode === "hybrid";
      /* composicao (validacao visual): grama base unica ponderada —
         variantes de mesmo valor, sem xadrez; caminho de terra unico
         (path-pale criava manchas claras); chao de floresta mais
         escuro que a clareira para a borda ler como fundo. */
      var pedra = {
        grass: ["pedraverde/grass-01", "pedraverde/grass-01",
                "pedraverde/grass-02", "pedraverde/grass-01"],
        "forest-floor": ["pedraverde/grass-03"],
        path: ["pedraverde/dirt-01"],
        water: ["pedraverde/water-0", "pedraverde/water-1"],
        stone: ["pedraverde/stone-floor-01", "pedraverde/stone-floor-02"]
      }[terrain] || [];
      /* caminho de terra: borda/canto pelo lado sem caminho (autotile) */
      if (terrain === "path") {
        var miss = [];
        if (!(mask & 1)) miss.push("n"); if (!(mask & 4)) miss.push("e");
        if (!(mask & 16)) miss.push("s"); if (!(mask & 64)) miss.push("w");
        var edge = miss.length === 1 ? "pedraverde/dirt-edge-" + miss[0]
          : miss.length === 2 ? "pedraverde/dirt-corner-" + miss.join("") : null;
        if (edge) pedra = [edge].concat(pedra);
      }
      var name = SpriteRegistry.firstOf([
        "tile." + terrain + "." + artAutotileIndex47(mask),
        "tile." + terrain + "." + mask,
        "tile." + terrain + "." + variant,
        "tile." + terrain
      ].concat(pedra.length ? [pedra[variant % pedra.length]].concat(pedra) : []));
      if (!name) return false;
      /* tile assenta pelo canto: âncora do frame manda, pé = base */
      if (!artDrawFrame(name, (x + 0.5) * TILE, (y + 1) * TILE, { noCull: true })) return false;
      /* matagal (area de spawn) na B Pro: grama escura de volta —
         o frame grass-03 lia igual a clareira e a demarcacao sumia
         (playtest). Veu verde-escuro com alfa por macro-bloco 2x2:
         tiles vizinhos fundem, borda le como fundo, sem grade. */
      if (terrain === "forest-floor" && artMode === "pro") {
        artProPx(x * TILE, y * TILE, TILE, TILE, "#24371F", 0.34);
      }
      /* detalhe esparso: flower-anim (flor gigante 16px) rejeitada
         como decor de chao — virava quadrado branco; flor so miuda
         e rara no C. Floresta ganha sub-bosque (clump) sobre o chao
         escuro em vez de arvore em todo tile. */
      if (terrain === "grass" || terrain === "forest-floor") {
        var dh = hash2(x, y, 413);
        var decor = terrain === "forest-floor"
          ? (artMode === "pro"
             ? (dh > 0.62 ? "pedraverde/grass-clump-01"
                /* mushroom-01 do atlas e roseta de toco, nao
                   cogumelo (conferido no frame): pedra musgosa */
                : dh > 0.56 ? "pedraverde/stones-01" : null)
             : dh > 0.45 ? "pedraverde/grass-clump-01"
             : dh > 0.38 ? "pedraverde/mushroom-01" : null)
          : dh > 0.985 && hybrid ? "pedraverde/flowers-original"
          : dh > 0.945 ? (hybrid ? "pedraverde/grass-tuft-original"
                                 : "pedraverde/grass-clump-01")
          : dh > 0.925 ? "pedraverde/stones-01" : null;
        if (decor) artDrawFrame(decor, (x + 0.5) * TILE, (y + 1) * TILE,
          { noCull: true });
      }
      artProGroundDetail(x, y, terrain, grid);
      artProDepthTile("vila", x, y, t, grid);
      /* arcos de saida do modelo base, apagados pelo atlas:
         restaurados sobre o caminho (costa/minas) */
      if (artMode === "pro" && t === "#" && y === 18 &&
          (x === 5 || x === 13) && typeof drawExitArch === "function")
        drawExitArch(x * TILE, y * TILE, x === 5 ? "costa" : "minas");
      for (var i = 0; i < ART_DIRS.length; i += 2) { /* só lados */
        var d = ART_DIRS[i], nx = x + d.dx, ny = y + d.dy;
        var nt = (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[ny].length)
          ? grid[ny][nx] : null;
        var other = artTerrainOf(nt);
        if (other && other !== terrain)
          artDrawFrame("transition." + terrain + "-" + other + "." + d.name,
            (x + 0.5) * TILE, (y + 1) * TILE, { noCull: true });
      }
      return true;
    }

    /* ---------- Signature (2.0): chão das frentes E/F ----------
       Mesma grade/colisão; só desenho. Caminho/água usam as bordas e
       cantos autotile da frente E (lado sem vizinho igual); canto NE/SW
       da água é o NW/SE espelhado. Floresta (f/T) assenta em chão
       escuro + sub-bosque esparso; a árvore é objeto Y-sort. */
    function artSignatureMiss(grid, x, y, same) {
      var miss = [];
      var dirs = [["n", 0, -1], ["e", 1, 0], ["s", 0, 1], ["w", -1, 0]];
      for (var i = 0; i < dirs.length; i++) {
        var nx = x + dirs[i][1], ny = y + dirs[i][2];
        var nt = (ny >= 0 && ny < grid.length && nx >= 0 &&
                  nx < grid[ny].length) ? grid[ny][nx] : null;
        if (!same(nt)) miss.push(dirs[i][0]);
      }
      return miss;
    }
    function artDrawGroundSignature(x, y, t, grid) {
      var S_ = "pedraverde/signature/";
      var variant = Math.floor(hash2(x, y, 401) * 4);
      var name = null, flip = false;
      var outside = x < 0 || y < 0 || x >= grid[0].length ||
        y >= grid.length;
      if (outside && (t === "." || t === "f")) t = "T";
      if (t === ".") {
        name = S_ + ["grass-01", "grass-01", "grass-02",
                     variant === 3 ? "grass-04" : "grass-03"][variant];
      } else if (t === "f" || t === "T") {
        name = S_ + "grass-dark-01";
      } else if (t === "#") {
        var missP = artSignatureMiss(grid, x, y, function (nt) {
          return nt === "#";
        });
        var cornerP = { ne: "path-corner-ne", nw: "path-corner-nw",
                        es: "path-corner-se", sw: "path-corner-sw" };
        name = S_ + (missP.length === 1 ? "path-edge-" + missP[0]
          : missP.length === 2 && cornerP[missP.join("")]
            ? cornerP[missP.join("")]
          : missP.length === 3 ? "path-edge-" + missP[0]
          : variant === 3 ? "path-01" : "path-02");
      } else if (t === "W") {
        name = S_ + (variant % 2 ? "water-02" : "water-01");
      } else if (t === "C") {
        name = S_ + "cobble-01";
      } else return false; /* G (portão) e demais: desenho por código */
      if (!artDrawFrame(name, (x + 0.5) * TILE, (y + 1) * TILE,
                        { noCull: true, flip: flip })) return false;
      var dh = hash2(x, y, 413);
      var decor = null;
      if (t === ".") {
        decor = dh > 0.97 ? S_ + (variant % 2 ? "flowers-02" : "flowers-01")
          : dh > 0.93 ? S_ + (variant % 2 ? "grass-tuft-02" : "grass-tuft-01")
          : dh > 0.915 ? S_ + "stones-01" : null;
      } else if (t === "f" || t === "T") {
        decor = dh > 0.88 ? S_ + (variant % 2 ? "grass-tuft-02" : "grass-tuft-01")
          : dh > 0.86 ? S_ + "mushrooms-01"
          : dh > 0.84 ? S_ + "stones-01" : null;
      }
      if (decor) artDrawFrame(decor, (x + 0.5) * TILE, (y + 1) * TILE,
        { noCull: true, flip: hash2(x, y, 415) < 0.5 });
      return true;
    }

    /* ---------- Signature: objetos nos lugares reais ----------
       Casas por índice de HOUSES (Lia/Eldrin/forja do Borin), memorial
       e mausoléu nos props/porta existentes, barraca e props da praça
       como entidades decorativas só deste modo (12-...). Pegada maior
       que a real ancora pelo pé, sem mudar colisão/lógica. Personagem,
       NPC e baú continuam por código (frente F). */
    function artDrawObjectSignature(kind, x, y, ref, now, side) {
      var S_ = "pedraverde/signature/";
      var footX = (x + 0.5) * TILE, footY = (y + 1) * TILE;
      var name = null, shadow = 0, flip = false;
      if (kind === "house") {
        var idx = (typeof HOUSES !== "undefined") ? HOUSES.indexOf(ref) : -1;
        name = S_ + ["house-lia", "house-eldrin", "forge-borin"][idx];
        if (!name || idx < 0) return false;
        footX = (x + 1.5) * TILE; footY = (y + 2) * TILE;
        shadow = idx === 2 ? 44 : 40;
      } else if (kind === "mausoleum") {
        name = S_ + "mausoleum"; shadow = 40;
      } else if (kind === "arttree") {
        var th = hash2(x, y, 403);
        if (th >= 0.55) { /* sub-bosque, não parede de copas */
          if (th < 0.72) artDrawFrame(S_ + (th < 0.60 ? "bush-01"
            : th < 0.65 ? "bush-02"
            : th < 0.69 ? "bush-flower-01" : "bush-berry-01"),
            footX, footY, { flip: hash2(x, y, 405) < 0.5 });
          return true;
        }
        var deep = typeof MAP !== "undefined" && MAP[y - 1] && MAP[y + 1] &&
          MAP[y - 1][x] === "T" && MAP[y + 1][x] === "T" &&
          MAP[y][x - 1] === "T" && MAP[y][x + 1] === "T";
        var h2 = hash2(x, y, 407);
        name = S_ + (deep && h2 < 0.45 ? "tree-pine-01"
          : h2 < 0.65 ? "tree-oak-01"
          : h2 < 0.85 ? "tree-oak-02" : "tree-round-01");
        var fade = artPrerender
          ? !!(artPrerenderFade && artPrerenderFade[x + "," + y])
          : typeof S !== "undefined" && S.mapId === "vila" &&
            y > S.py && y - S.py <= 2 && Math.abs(x - S.px) <= 1;
        if (!SpriteRegistry.has(name)) return false;
        if (typeof drawGroundShadow === "function" && !fade)
          drawGroundShadow(footX, footY, 16);
        return artDrawFrame(name, footX, footY,
          { flip: hash2(x, y, 405) < 0.5, alpha: fade ? 0.35 : undefined });
      } else if (kind === "prop") {
        name = { well: "pedraverde/well-original",
                 sign: S_ + (x < 15 ? "signpost" : "signpost-01"),
                 barrels: S_ + "barrel", anvil: S_ + "anvil",
                 memorial: S_ + "memorial",
                 garden: S_ + ((x + y) % 2 ? "flowers-02" : "flowers-01")
               }[ref.kind];
        shadow = ref.kind === "memorial" ? 26 : ref.kind === "well" ? 22 : 12;
      } else if (kind === "sigprop") {
        if (ref.kind === "stall") {
          name = S_ + "market-stall";
          footX = (x + 1.5) * TILE; shadow = 42;
        } else if (ref.kind === "firewood") {
          name = S_ + "firewood"; footX = (x + 1) * TILE; shadow = 26;
        } else {
          name = { lantern: S_ + "lantern-post", sack: S_ + "grain-sack",
                   crate: "pedraverde/crate-01" }[ref.kind];
          shadow = 12;
        }
      } else if (kind === "fence") {
        name = S_ + (side === "b"
          ? (hash2(x, y, 417) > 0.88 ? "fence-post-01" : "fence-h")
          : "fence-post-01");
      } else if (kind === "rock") {
        name = S_ + (hash2(x, y, 419) > 0.75 ? "rock-big-01" : "rock-01");
        shadow = 12;
      } else if (kind === "bush") {
        var bh = hash2(x, y, 421);
        name = S_ + (bh < 0.4 ? "bush-01" : bh < 0.7 ? "bush-02"
          : bh < 0.85 ? "bush-flower-01" : "bush-berry-01");
        flip = bh < 0.5;
      } else if (kind === "log") {
        name = S_ + (hash2(x, y, 423) > 0.8 ? "stump-01" : "log-01");
        shadow = 14;
      } else if (kind === "reeds") {
        name = S_ + "grass-tuft-02"; flip = hash2(x, y, 425) < 0.5;
      } else if (kind === "mushroom") {
        if (typeof mushroomAvailable === "function" &&
            !mushroomAvailable(ref)) return true; /* coletado: nada */
        name = S_ + "mushrooms-01"; shadow = 10;
      } else return false; /* npc/baú/personagem: código existente */
      if (!name || !SpriteRegistry.has(name)) return false;
      if (shadow && typeof drawGroundShadow === "function")
        drawGroundShadow(footX, footY, shadow);
      var drawn = artDrawFrame(name, footX, footY, { now: now, flip: flip });
      if (drawn && kind === "mushroom" && typeof tick !== "undefined" &&
          typeof ctx !== "undefined") {
        ctx.globalAlpha = (typeof prefReduceFlash !== "undefined" &&
          prefReduceFlash) ? 0.7 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 16 + x));
        ctx.fillStyle = "#C9A66B";
        ctx.fillRect(x * TILE + 8, y * TILE + 3, 1, 1);
        ctx.globalAlpha = 1;
      }
      return drawn;
    }

    /* ---------- Objetos do piloto (mesma lógica, só desenho) ---------- */
    function artDrawObject(kind, x, y, ref, now, side) {
      if (!artActive() || !AssetManager.ready()) return false;
      if (artMode === "signature")
        return artDrawObjectSignature(kind, x, y, ref, now, side);
      var footX = (x + 0.5) * TILE, footY = (y + 1) * TILE, names = null;
      if (kind === "house") {
        var idx = (typeof HOUSES !== "undefined") ? HOUSES.indexOf(ref) : -1;
        /* house-thatch rejeitada (montanha de musgo com buracos);
           B usa house-barn recortada/recolorida, espelhada na 2a casa */
        names = [ref && ref.shop ? "pedraverde/market-stall"
                 : artMode === "hybrid" && idx === 1 ? "pedraverde/house-original-02"
                 : artMode === "hybrid" ? "pedraverde/house-original-01"
                 : "pedraverde/house-barn"];
        footX = (x + 1.5) * TILE; footY = (y + 2) * TILE; /* multi-tile: base */
        var hname = SpriteRegistry.firstOf(names);
        if (!hname) return false;
        if (!artFrameShadow(hname, footX, footY,
              artMode === "pro" && idx === 1)) {
          if (typeof drawGroundShadow === "function")
            drawGroundShadow(footX, footY, 30);
          artProCastShadow(footX, footY, 52);
        }
        var houseDrawn = artDrawFrame(hname, footX, footY,
          { now: now, flip: artMode === "pro" && idx === 1 });
        if (houseDrawn) artProHouseDetail(idx, footX, footY, !!(ref && ref.shop));
        return houseDrawn;
      } else if (kind === "npc") {
        names = ["npc." + ref.id + ".idle", "npc." + ref.id, "npc." + ref.id + ".0", "npc.idle", "npc"];
      } else if (kind === "arttree") {
        /* floresta de borda, nao parede de copas: so ~42% dos tiles T
           ganham arvore (deterministico); o resto e sub-bosque baixo
           sobre chao escuro. Arvore grande so no fundo (vizinhos T);
           perto da clareira, pinheiro/pequena. Espelho quebra a
           repeticao; copa ao sul do heroi esmaece para nao escondelo. */
        var th = hash2(x, y, 403);
        var deep = typeof MAP !== "undefined" && MAP[y - 1] && MAP[y + 1] &&
          MAP[y - 1][x] === "T" && MAP[y + 1][x] === "T" &&
          MAP[y][x - 1] === "T" && MAP[y][x + 1] === "T";
        if (th >= 0.42) {
          if (th < 0.78) artDrawFrame(
            th < 0.60 ? "pedraverde/bush-01" : "pedraverde/bush-02",
            footX, footY, { flip: hash2(x, y, 405) < 0.5 });
          return true;
        }
        var tname = artMode === "hybrid" && th < 0.10 ? "pedraverde/pine-original"
          : th < 0.08 ? "pedraverde/pine-01"
          : deep && th > 0.34 ? (th > 0.38 ? "pedraverde/tree-big-01"
                                           : "pedraverde/tree-big-02")
          : th < 0.27 ? "pedraverde/tree-small-01" : "pedraverde/tree-small-02";
        if (!SpriteRegistry.has(tname)) return false;
        var fade = artPrerender
          ? !!(artPrerenderFade && artPrerenderFade[x + "," + y])
          : typeof S !== "undefined" && S.mapId === "vila" &&
            y > S.py && y - S.py <= 2 && Math.abs(x - S.px) <= 1;
        if (!fade && !artFrameShadow(tname, footX, footY,
              hash2(x, y, 405) < 0.5)) {
          if (typeof drawGroundShadow === "function")
            drawGroundShadow(footX, footY, tname.indexOf("big") >= 0 ? 20 : 13);
          artProCastShadow(footX, footY, tname.indexOf("big") >= 0 ? 34 : 22);
        }
        var treeDrawn = artDrawFrame(tname, footX, footY,
          { flip: hash2(x, y, 405) < 0.5, alpha: fade ? 0.35 : undefined });
        if (treeDrawn) artProTreeDetail(x, y, footX, footY,
          tname.indexOf("big") >= 0, fade);
        return treeDrawn;
      } else if (kind === "prop") {
        /* sem fallback generico: prop sem frame (bigorna/memorial)
           volta ao desenho por codigo em vez de virar poco/caixa */
        names = [{ well: "pedraverde/well-original",
            sign: "pedraverde/signpost-original",
            barrels: "pedraverde/barrel-original",
            garden: "pedraverde/flowers-original" }[ref.kind]];
        if (!names[0]) return false;
      } else if (kind === "chest") {
        names = [(typeof S !== "undefined" && S.chestOpen) ? "chest.open" : "chest.closed",
                 "chest"];
      } else if (kind === "mausoleum") names = ["mausoleum"];
      else if (kind === "proprop") {
        names = [{ crate: "pedraverde/crate-01", pot: "pedraverde/pot-01",
                   barrel: "pedraverde/barrel-original" }[ref.kind]];
        if (!names[0]) return false;
        if (typeof drawGroundShadow === "function")
          drawGroundShadow(footX, footY, 13);
        artProCastShadow(footX, footY, 14);
      } else if (kind === "fence" || kind === "rock" || kind === "bush" ||
               kind === "log" || kind === "reeds" || kind === "mushroom") {
        /* B melhorada: decor do proprio atlas em vez de fallback por
           codigo (cerca B tem chao embutido; tronco gigante rejeitado) */
        if (artMode === "pro" && typeof drawGroundShadow === "function")
          drawGroundShadow(footX, footY, kind === "rock" ? 12 : 14);
        /* etapa 1: cerca/tronco/junco com identidade propria sobre
           tufo do atlas (antes arbusto/pedras/tufo generico) */
        if (artMode === "pro" && kind === "mushroom") {
          /* mushroom-02 do atlas e laje de tronco: cogumelo de
             verdade em cluster sobre tufo, coletavel preservado */
          if (typeof mushroomAvailable === "function" &&
              !mushroomAvailable(ref)) return true;
          artDrawFrame("pedraverde/grass-clump-01", footX, footY,
            { flip: hash2(x, y, 405) < 0.5 });
          var mx = footX - 5, my = footY - 9;
          artProPx(mx, my, 6, 3, "#9A5636"); artProPx(mx + 1, my - 1, 4, 1, "#B87348");
          artProPx(mx + 1, my, 1, 1, "#E9D9B6"); artProPx(mx + 4, my + 1, 1, 1, "#E9D9B6");
          artProPx(mx + 2, my + 3, 2, 4, "#E9D9B6");
          artProPx(mx + 7, my + 3, 4, 2, "#7A3E2A"); artProPx(mx + 8, my + 5, 2, 3, "#D8C6A8");
          return true;
        }
        if (artMode === "pro" &&
            (kind === "fence" || kind === "log" || kind === "reeds")) {
          artDrawFrame("pedraverde/grass-clump-01", footX, footY,
            { flip: hash2(x, y, 405) < 0.5 });
          return artProDecorDetail(kind, x, y, footX, footY, side);
        }
        names = artMode === "pro" ? [{
            rock: "pedraverde/rock-01",
            bush: hash2(x, y, 421) < 0.5 ? "pedraverde/bush-01" : "pedraverde/bush-02",
            }[kind]]
          : ["decor." + kind, kind];
      }
      else return false;
      var name = SpriteRegistry.firstOf(names);
      if (!name && !SpriteRegistry.animations[names[0]]) return false;
      if (kind === "npc" && typeof drawGroundShadow === "function")
        drawGroundShadow(footX, footY, 11);
      var objDrawn = artDrawFrame(name || names[0], footX, footY, { now: now });
      if (objDrawn && artMode === "pro" && kind === "bush")
        artProDecorDetail(kind, x, y, footX, footY, side);
      return objDrawn;
    }
    function artDrawHero(cx, footY, orient, moving, flip, now) {
      if (!artActive() || !AssetManager.ready()) return false;
      var names = moving
        ? ["hero." + orient + ".walk", "hero." + orient, "hero." + orient + ".0", "hero"]
        : ["hero." + orient + ".idle", "hero." + orient, "hero." + orient + ".0", "hero"];
      var name = SpriteRegistry.firstOf(names);
      if (!name && !SpriteRegistry.animations[names[0]]) return false;
      return artDrawFrame(name || names[0], cx, footY, { flip: flip, now: now });
    }

    /* ---------- Atmosfera por qualidade (só piloto, sem regra) ----------
       Partículas determinísticas (hash, sem RNG do jogo), teto por
       qualidade/movimento; névoa em faixas inteiras. Desligada em
       baseline — baseline continua pixel-idêntico ao de hoje. */
    function artAtmosphereCap() {
      if (typeof prefReduceMotion !== "undefined" && prefReduceMotion) return 0;
      if (typeof lowQuality === "function" && lowQuality()) return 10;
      return 28;
    }
    /* ---------- Etapa 10: Festival da Mare + Mare Baixa (so pro) ----------
       Festival: componentes do modelo preservados um a um (fileira de
       bandeirolas sobre a praca, confete, 2 barracas nos mesmos
       ancoradouros 7,18 e 17,18) refeitos como camada B Pro:
       cordas com catenaria entre postes com lanterna, bandeirolas
       triangulares sombreadas balancando, barracas com toldo listrado
       dessaturado/balcao/mercadoria, confete contido e notas da
       Violeta. Sem quadriculacao; profundidade por sombra de contato
       e tom. Fora do pro o desenho historico fica byte-identico. */
    var ART_PRO_FEST_CORES = ["#8D4145", "#C9A66B", "#557653", "#69547C", "#E9D9B6"];
    /* visual-20 r16: cores vivas harmonizadas do remaster — mesma
       familia quente carvao/bronze/marfim, saturacao coordenada
       (analogos 30-45 + acento raro), nunca neon nem troca de
       identidade. Festival/confete/barraca usam esta rampa. */
    var ART_REM_FEST_CORES = ["#C1273B", "#E8A33C", "#4E9A51", "#7A5CA8", "#F6ECD6"];
    function artFestCores() {
      return artRemasterOn() ? ART_REM_FEST_CORES : ART_PRO_FEST_CORES;
    }
    var ART_PRO_FEST_POSTES = [[5, 13], [18.6, 13], [5, 17.4], [18.6, 17.4]];
    function artProFestivalAtivo() {
      return artMode === "pro" && typeof S !== "undefined" && S.mapId === "vila" &&
        typeof festivalAtual === "function" && festivalAtual().ativa;
    }
    function artProFestCorda(x0, y0, x1, y1, sag, seed) {
      var t = artProTime(), reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      ctx.strokeStyle = t >= 2 ? "rgba(20,16,12,0.85)" : "rgba(52,40,26,0.8)";
      ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); ctx.stroke();
      var n = Math.max(4, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 13));
      for (var i = 1; i < n; i++) {
        var u = i / n, v = 1 - u;
        var bx = v * v * x0 + 2 * v * u * ((x0 + x1) / 2) + u * u * x1;
        var by = v * v * y0 + 2 * v * u * (Math.max(y0, y1) + sag) + u * u * y1;
        var sway = reduz ? 0 : Math.sin(tick / 17 + seed + i * 1.3) * 1.6;
        var cor = artFestCores()[(i + seed) % 5];
        ctx.fillStyle = cor; ctx.beginPath();
        ctx.moveTo(bx - 4.5, by); ctx.lineTo(bx + 4.5, by);
        ctx.lineTo(bx + sway, by + 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(20,14,10,0.28)"; ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx + 4.5, by);
        ctx.lineTo(bx + sway, by + 10); ctx.closePath(); ctx.fill();
        artProPx(bx - 4.5, by - 1, 9, 1, "#E9D9B6", t >= 2 ? 0.35 : 0.55);
      }
    }
    function artProFestBarraca(tx, ty, cor) {
      var x = tx * TILE - 2, base = ty * TILE + 14, t = artProTime();
      artProPx(x - 2, base, 38, 3, "#14100C", 0.3); /* contato */
      artProPx(x + 1, base - 24, 2, 24, "#4A3423"); artProPx(x + 31, base - 24, 2, 24, "#4A3423");
      artProPx(x, base - 11, 34, 11, "#6E4E2E"); /* balcao */
      artProPx(x, base - 11, 34, 2, "#8A6540");
      artProPx(x + 3, base - 6, 28, 1, "#543C22", 0.7);
      artProPx(x + 8, base - 9, 1, 8, "#543C22", 0.6); artProPx(x + 24, base - 9, 1, 8, "#543C22", 0.6);
      for (var g = 0; g < 5; g++) /* mercadoria: potes/frutas contidos */
        artProPx(x + 4 + g * 6, base - 15 - (g % 2), 4, 4,
          artFestCores()[(g + (tx > 10 ? 2 : 0)) % 4]);
      for (var s2 = 0; s2 < 6; s2++) { /* toldo listrado dessaturado */
        ctx.fillStyle = s2 % 2 ? "#E9D9B6" : cor; ctx.beginPath();
        var ax = x - 3 + s2 * 7;
        ctx.moveTo(ax, base - 22); ctx.lineTo(ax + 7, base - 22);
        ctx.lineTo(ax + 5, base - 29); ctx.lineTo(ax + 2, base - 29);
        ctx.closePath(); ctx.fill();
        artProPx(ax + 2, base - 22, 3, 2, s2 % 2 ? "#E9D9B6" : cor); /* babado */
      }
      artProPx(x - 3, base - 23, 40, 1, "#3A2A1A", 0.8);
      if (t >= 1) { artProPx(x + 15, base - 20, 4, 5, "#F2C063"); artProPx(x + 16, base - 21, 2, 1, "#8A6540"); }
    }
    function artProFestival(now) {
      if (!artProFestivalAtivo()) return false;
      var t = artProTime(), reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      var P = ART_PRO_FEST_POSTES.map(function (p) { return [p[0] * TILE, p[1] * TILE]; });
      P.forEach(function (p) { /* poste com lanterna */
        artProPx(p[0] - 4, p[1] - 1, 9, 2, "#14100C", 0.3);
        artProPx(p[0] - 1, p[1] - 34, 3, 34, "#4A3423");
        artProPx(p[0] - 1, p[1] - 34, 1, 34, "#6E4E2E");
        artProPx(p[0] - 3, p[1] - 37, 7, 2, "#3A2A1A");
        artProPx(p[0] - 2, p[1] - 33, 5, 6, t >= 1 ? "#F2C063" : "#8A7A5A");
        artProPx(p[0] - 2, p[1] - 33, 5, 1, "#3A2A1A");
      });
      artProFestCorda(P[0][0], P[0][1] - 35, P[1][0], P[1][1] - 35, 13, 0);
      artProFestCorda(P[2][0], P[2][1] - 35, P[3][0], P[3][1] - 35, 13, 2);
      artProFestCorda(P[0][0], P[0][1] - 35, P[3][0], P[3][1] - 35, 16, 1);
      artProFestCorda(P[1][0], P[1][1] - 35, P[2][0], P[2][1] - 35, 16, 3);
      artProFestBarraca(7, 18, "#8D4145"); artProFestBarraca(17, 18, "#557653");
      if (!reduz) { /* confete contido sobre a praca: nasce, deriva, some */
        for (var ci = 0; ci < 18; ci++) {
          var life = ((tick / 260) + hash2(ci, 3, 701)) % 1;
          var cxp = (5.4 + hash2(ci, 5, 703) * 13) * TILE + Math.sin(tick / 21 + ci * 2) * 3;
          var cyp = (12.6 + life * 4.6) * TILE;
          artProPx(cxp, cyp, 2, 3, artFestCores()[ci % 5],
            0.55 * Math.sin(life * Math.PI));
        }
        /* notas da Violeta (5,13): sobem e dissolvem */
        for (var ni = 0; ni < 3; ni++) {
          var nl = ((tick / 190) + ni / 3) % 1;
          var nx = 5.7 * TILE + Math.sin(nl * 5 + ni) * 4, ny = 12.9 * TILE - nl * 22;
          var na = 0.8 * Math.sin(nl * Math.PI);
          artProPx(nx, ny, 3, 2, "#E9D9B6", na); artProPx(nx + 3, ny - 6, 1, 7, "#E9D9B6", na);
          artProPx(nx + 4, ny - 6, 3, 2, "#C9A66B", na);
        }
      }
      if (typeof artRemasterFestival === "function") artRemasterFestival(now);
      return true;
    }
    /* Mare Baixa legivel de relance (so pro, Costa): ativa = faixa
       molhada larga exposta + espuma recuada para dentro do mar +
       brilho nas pocas; inativa = espuma lambendo a areia. A regra
       (bau/rede/gaivotas) nao muda — so a leitura do estado. */
    function artProMare(now) {
      if (artMode !== "pro" || typeof S === "undefined" ||
          S.mapId !== COSTA_MAP_ID || typeof mareBaixa !== "function") return false;
      var ativa = mareBaixa().ativa, t = artProTime();
      var reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      var x0 = 11 * TILE, x1 = 18 * TILE, areia = 13 * TILE;
      var surge = reduz ? 0 : Math.round(Math.sin(tick / 40) * 2);
      if (ativa) {
        for (var sx = x0; sx < x1; sx += 8) { /* faixa molhada irregular */
          var hh = 7 + Math.floor(hash2(sx, 12, 711) * 5);
          artProPx(sx, areia - hh, 8, hh, "#5A4A34", 0.42);
          artProPx(sx + 1, areia - hh, 5, 1, "#E9D9B6", 0.28);
        }
        for (var fx = x0 - 8; fx < x1 + 8; fx += 13) /* espuma recuada */
          if (hash2(fx, 13, 713) > 0.25)
            artProPx(fx + surge, areia + 5 + Math.floor(hash2(fx, 1, 715) * 3),
              8, 1, "#F0F8F0", 0.72);
      } else {
        for (var wx = x0 - 8; wx < x1 + 8; wx += 11) /* espuma na areia */
          if (hash2(wx, 12, 717) > 0.2)
            artProPx(wx, areia - 3 + surge, 7, 1, "#F0F8F0", 0.5);
        artProPx(x0, areia - 3, x1 - x0, 3, "#5A4A34", 0.22);
      }
      /* brilho das pocas do norte: forte na mare, discreto fora dela */
      [[12, 2], [15, 3], [17, 2], [13, 5], [16, 5], [14, 1]].forEach(function (p, i) {
        var tw = reduz ? 0.6 : 0.5 + 0.5 * Math.sin(tick / 23 + i * 2.1);
        artProPx(p[0] * TILE + 4, p[1] * TILE + 8, 7, 1,
          ["#E9D9B6", "#F2C063", "#B8D8D0", "#E07B7B"][t],
          (ativa ? 0.75 : 0.3) * tw);
      });
      if (typeof artRemasterCosta === "function") artRemasterCosta(now);
      return true;
    }
    /* V01 pro-remaster: 3 cenas */
    
    function artRemasterTile(mapId, x, y, t, grid) {
      if (!artRemasterOn() || !grid) return;
      var px = x * TILE, py = y * TILE, h = hash2(x, y, 1201);
      
      var hn = artProNb(grid, x, y, 0, -1);
      var rig = artLightRig();
      if (t === "T") { /* copa: planos de folhagem, nao bola lisa */
        artRemasterLobe(px + 8 - rig.sx * 5, py + 5, 16, 9,
          "rgb(" + rig.cor + ")", 0.34 * rig.inten, x * 3 + y * 7);
        artRemasterLobe(px + 8 + rig.sx * 5, py + 12, 17, 10,
          "#14260F", 0.42, x * 7 + y * 3);
        artProPx(px + 2, py + 2, 5, 2, "rgba(240,255,200,0.4)");
        
        /* sombra copa = silhueta arvore */
      } else if (".f#sdrcmu".indexOf(t) >= 0) {
        if (hn === "T" || hn === "C")
          artProPx(px, py, 16, 2, "rgba(18,24,16,0.20)");
        if (h > 0.62) /* cluster de valor do material do chao */
          artProPx(px + 2 + h * 6, py + 3 + h * 5, 5, 2,
            "rgba(255,243,196,0.16)");
        if (h < 0.38)
          artProPx(px + 7 - h * 6, py + 10 + h * 4, 5, 2,
            "rgba(12,16,8,0.20)");
      }
      var n = artProNb(grid, x, y, 0, -1), s2 = artProNb(grid, x, y, 0, 1);
      var w = artProNb(grid, x, y, -1, 0), e = artProNb(grid, x, y, 1, 0);
      if (mapId === COSTA_MAP_ID) {
        /* r6 Costa sem piscina: a margem reta do retangulo de mar
           quebra com lobos de areia/pedra invadindo a agua e renda
           de espuma em segmentos recuados; profundidade por lobos
           escuros que atravessam tiles, nunca faixa por tile. */
        if (t === "W") {
          var shore = [n, s2, w, e].some(function (v) {
            return v && v !== "W"; });
          if (!shore && h > 0.55)
            artRemasterLobe(px + 8, py + 8, 30, 12, "#173E4A", 0.20,
              x * 7 + y * 13);
          if (n && n !== "W") {
            artRemasterLobe(px + 4 + h * 8, py + 1, 18, 7, "#C2AA74",
              0.85, x * 3 + y);
            artProPx(px + 1 + h * 6, py + 4, 7, 1,
              "rgba(240,248,240,0.75)");
            artProPx(px + 8 - h * 4, py + 6, 5, 1,
              "rgba(240,248,240,0.45)");
          }
          if (s2 && s2 !== "W") {
            artRemasterLobe(px + 12 - h * 8, py + 15, 18, 7, "#A8905E",
              0.85, x * 5 + y);
            artProPx(px + 3 + h * 5, py + 11, 6, 1,
              "rgba(240,248,240,0.65)");
          }
          if (w && w !== "W")
            artRemasterLobe(px + 1, py + 4 + h * 8, 9, 16, "#978A70",
              0.8, x + y * 3);
          if (e && e !== "W")
            artRemasterLobe(px + 15, py + 12 - h * 8, 9, 16, "#978A70",
              0.8, x + y * 5);
          if (h > 0.82) /* brilho de sol em cluster, nao listra */
            artProPx(px + 3 + h * 7, py + 5 + h * 6, 4, 1,
              "rgba(190,235,225,0.55)");
        } else if (t === "s" || t === "d" || t === "r") {
          /* r7: areia/pedra sem retangulo macro nem xadrez — lobos
             grandes de tom atravessam 2-3 tiles (celula macro com
             centro deslocado por hash), duna clara NW e sombra SE;
             componentes (concha/estrela/bau) ficam por cima. */
          /* base continua apaga o xadrez s/d do modelo (mesma cor
             em todo tile = superficie unica, nao retangulo) */
          artProPx(px, py, 16, 16,
            t === "r" ? "#9A8E78" : "#C2AA74",
            t === "r" ? 0.45 : 0.62);
          if ((x & 1) === 0 && (y & 1) === 0) {
            var mh = hash2(x >> 1, y >> 1, 1213);
            artRemasterLobe(px + 6 + mh * 20, py + 8 + mh * 14,
              44, 20, t === "r" ? "#A89A86" : "#D8C28E", 0.20,
              x * 3 + y * 7);
            artRemasterLobe(px + 24 - mh * 16, py + 22 - mh * 10,
              38, 16, t === "r" ? "#7E786C" : "#A8905E", 0.18,
              x * 5 + y * 3);
          }
          if (h > 0.9) { /* concha/estrela viva rara */
            artProPx(px + 4 + h * 8, py + 6, 3, 2, "#E8B4A0", 0.9);
            artProPx(px + 5 + h * 8, py + 5, 1, 1, "#F6E3D4", 0.9);
          }
          if ([n, s2, w, e].indexOf("W") >= 0)
            artRemasterLobe(px + 8, py + (s2 === "W" ? 14 : 2), 26, 8,
              "#6E5A3E", 0.28, x * 11 + y);
        }
        return;
      }
      if (mapId === FAROL_MAP_ID) {
        /* r8 Farol chao x parede de relance: piso pedra quente
           clara com lobos, parede carvao frio vertical com estrato
           e topo aceso so na borda real; tapete/corredor (p) e
           colunas do modelo preservados. */
        if (t === "r") {
          artProPx(px, py, 16, 16, "#A79B84", 0.55);
          if ((x & 1) === 0 && (y & 1) === 0) {
            var fh = hash2(x >> 1, y >> 1, 1223);
            artRemasterLobe(px + 8 + fh * 16, py + 10 + fh * 10,
              42, 18, "#BCAF96", 0.22, x * 3 + y);
            artRemasterLobe(px + 22 - fh * 12, py + 24 - fh * 8,
              34, 14, "#8A7E6E", 0.20, x + y * 7);
          }
          if (n === "C") { /* sombra de contato sob a parede */
            artProPx(px, py, 16, 3, "rgba(18,16,13,0.38)");
            artProPx(px, py + 3, 16, 2, "rgba(18,16,13,0.16)");
          }
        } else if (t === "C") {
          var solta = n !== "C" && s2 !== "C" && w !== "C" && e !== "C";
          var coluna = (n === "C" || s2 === "C") && w !== "C" && e !== "C";
          if (!solta && !coluna) {
            artProPx(px, py, 16, 16, "#2E3138", 0.72);
            if (h > 0.6) /* estrato vertical escorrido */
              artProPx(px + 3 + h * 8, py, 2, 16, "#22262C", 0.55);
            if (n !== "C") { /* topo da parede acende */
              artProPx(px, py, 16, 3, "#6E7680", 0.9);
              artProPx(px, py + 3, 16, 1, "#14171C", 0.85);
            }
            if (s2 !== "C") { /* face sul: altura, nao chao */
              artProPx(px, py + 11, 16, 5, "#1B1E24", 0.8);
              artProPx(px, py + 11, 16, 1, "#7E8894", 0.7);
            }
          } else { /* coluna: fuste claro com sombra SE firme */
            artProPx(px + 10, py, 3, 16, "rgba(18,16,13,0.35)");
            artProPx(px + 4, py, 2, 16, "rgba(255,240,205,0.35)");
          }
        } else if (t === "p") { /* corredor: bronze vivo do tapete */
          artProPx(px, py, 16, 16, "#8D4145", 0.18);
        }
        return;
      }
      if (mapId === "vila" && y <= 2 && x >= 12 && x <= 20) {
        /* r9 Fortaleza sem galpao: torres nas pontas com telhado
           conico e ameias, muro com estrato/basamento, estandartes
           longos, portao com arco e brasa — silhueta de fortaleza,
           nao caixa com telhado reto. Componentes do modelo
           (bandeiras y0, faixa de metal y2, tocheiros) preservados. */
        if (t === "C") {
          artProPx(px, py, 16, 16, "#3A332E", 0.55);
          if (y === 0) { /* ameias altas com luz NW */
            artProPx(px + 1, py - 4, 5, 6, "#55483C");
            artProPx(px + 10, py - 4, 5, 6, "#55483C");
            artProPx(px + 1, py - 4, 5, 1, "#9A8266");
            artProPx(px + 10, py - 4, 5, 1, "#9A8266");
          }
          if (x === 12 || x === 20) { /* torre da ponta */
            artProPx(px + 2, py - (y === 0 ? 14 : 0), 12,
              y === 0 ? 14 : 16, "#453B33");
            artProPx(px + 2, py - (y === 0 ? 14 : 0), 3,
              y === 0 ? 14 : 16, "#6B5A48", 0.9);
            artProPx(px + 11, py - (y === 0 ? 14 : 0), 3,
              y === 0 ? 14 : 16, "#241E1A", 0.9);
            if (y === 0) { /* telhado conico vinho */
              artProPx(px + 5, py - 22, 6, 3, "#5E2A2E");
              artProPx(px + 3, py - 19, 10, 3, "#6E3438");
              artProPx(px + 1, py - 16, 14, 3, "#5E2A2E");
              artProPx(px + 7, py - 25, 2, 3, "#C9A66B");
              artProPx(px + 6, py - 9, 4, 5, "#F2C063", 0.95);
              artProPx(px + 7, py - 8, 2, 3, "#FFF3C4");
            }
          }
          if (y === 1 && (x === 14 || x === 18)) { /* estandarte longo */
            artProPx(px + 5, py, 6, 15, "#6E2430");
            artProPx(px + 5, py, 6, 2, "#8D4145");
            artProPx(px + 7, py + 5, 2, 4, "#C9A66B");
            artProPx(px + 5, py + 15, 3, 2, "#6E2430");
            artProPx(px + 8, py + 15, 3, 2, "#57202A");
          }
          if (s2 !== "C") /* basamento do muro */
            artProPx(px, py + 13, 16, 3, "#241E1A", 0.75);
          /* r10: face do muro com contrafortes, seteiras acesas e
             estrato de pedra em lobos — mata o painel liso de galpao */
          if (y === 2 && x % 2 === 0 && x !== 12 && x !== 20) {
            artProPx(px + 5, py - 18, 6, 34, "#4A4038");
            artProPx(px + 5, py - 18, 2, 34, "#8A7358", 0.95);
            artProPx(px + 9, py - 18, 2, 34, "#1E1814", 0.95);
            artProPx(px + 4, py + 13, 8, 3, "#241E1A");
          }
          if (y === 2 && x % 2 === 1 && x > 12 && x < 20) {
            artProPx(px + 6, py - 12, 4, 8, "#14100C");
            artProPx(px + 7, py - 11, 2, 5, "#F2C063", 0.98);
          }
          if ((x & 1) === 0 && y === 1)
            artRemasterLobe(px + 12, py + 12, 36, 12, "#55483C",
              0.30, x * 7 + y);
        } else if (t === "G") {
          artProPx(px, py, 16, 16, "#120E0C", 0.65);
          artProPx(px + 3, py + 12, 10, 3, "rgba(224,123,57,0.30)");
          if (x === 15) artProPx(px + 13, py, 3, 16, "#6B5A48", 0.9);
          if (x === 16) artProPx(px, py, 3, 16, "#6B5A48", 0.9);
        } else if (t === ".") { /* patio: basalto com lobos */
          artProPx(px, py, 16, 16, "#5E5044", 0.5);
          if ((x & 1) === 0)
            artRemasterLobe(px + 10, py + 10, 34, 14, "#6E5E4E",
              0.25, x * 3 + y);
        }
        return;
      }
      /* Lote 3 (r11-15): exploracao fora de Pedraverde — superficie
         continua por bioma, chao x parede por valor, profundidade
         por sombra/tom, componentes preservados (tapete, trilho,
         sarcofago, pilar, fornalha ficam do modelo/B Pro). */
      var SURF = {
        cripta: { f: "#5B5468", f2: "#6E6580", f3: "#453F4D",
          w: "#2A2632", acc: "#C9A66B" },
        minas_de_brasa: { f: "#655C58", f2: "#776B64", f3: "#4A4240",
          w: "#2E2A2C", acc: "#E07B39" },
        coracao_da_mina: { f: "#6B5650", f2: "#7E665E", f3: "#4A3834",
          w: "#2E2226", acc: "#F08A3C" },
        galeria_inundada: { f: "#5E6A70", f2: "#70808A", f3: "#424E54",
          w: "#263038", acc: "#7FB8C9" }
      }[mapId];
      if (SURF) {
        if (t === "C") { /* parede: valor baixo, face sul escura */
          var solto2 = [n, s2, w, e].every(function (v) {
            return v && v !== "C"; });
          if (!solto2) {
            artProPx(px, py, 16, 16, SURF.w, 0.62);
            if (n !== "C") {
              artProPx(px, py, 16, 3, SURF.f2, 0.75);
              artProPx(px, py + 3, 16, 1, "rgba(0,0,0,0.6)");
            }
            if (s2 !== "C") {
              artProPx(px, py + 11, 16, 5, "rgba(0,0,0,0.45)");
              artProPx(px, py + 11, 16, 1, SURF.acc, 0.35);
            }
            if (h > 0.84) /* acento do bioma raro na parede */
              artProPx(px + 4 + h * 7, py + 6, 2, 2, SURF.acc, 0.7);
          }
        } else if ("cmru".indexOf(t) >= 0) { /* piso continuo */
          artProPx(px, py, 16, 16, SURF.f, 0.52);
          if ((x & 1) === 0 && (y & 1) === 0) {
            var sh = hash2(x >> 1, y >> 1, 1231);
            artRemasterLobe(px + 8 + sh * 16, py + 10 + sh * 10,
              44, 20, SURF.f2, 0.24, x * 3 + y * 5);
            artRemasterLobe(px + 22 - sh * 14, py + 24 - sh * 8,
              36, 15, SURF.f3, 0.26, x * 7 + y);
          }
          if (n === "C") { /* contato sob parede norte */
            artProPx(px, py, 16, 3, "rgba(8,6,10,0.42)");
            artProPx(px, py + 3, 16, 2, "rgba(8,6,10,0.18)");
          }
          if (mapId === "cripta" && x === 15 && y >= 4 && y <= 17) {
            /* tapete ao boss: vinho vivo, nunca apagado */
            artProPx(px + 3, py, 10, 16, "#6E2A52", 0.55);
            artProPx(px + 3, py, 1, 16, "#C9A66B", 0.8);
            artProPx(px + 12, py, 1, 16, "#C9A66B", 0.8);
          }
        } else if (t === "n" && (mapId === MINAS_MAP_ID ||
                   mapId === CORACAO_MAP_ID)) {
          /* r12 trilho das Minas: dormentes + aco com fio de luz,
             continuo entre tiles (componente do modelo reforçado) */
          artProPx(px, py, 16, 16, "#4A3A2E", 0.55);
          if (x % 2 === 0) artProPx(px + 1, py + 2, 3, 12, "#33261C");
          artProPx(px, py + 4, 16, 2, "#6E7680");
          artProPx(px, py + 4, 16, 1, "#C7CDD6", 0.9);
          artProPx(px, py + 10, 16, 2, "#6E7680");
          artProPx(px, py + 10, 16, 1, "#C7CDD6", 0.9);
        } else if (t === "F" || t === "o") {
          /* fornalha/brasa: halo quente em lobo, nucleo vivo */
          artRemasterLobe(px + 8, py + 9, 30, 16, "#E07B39", 0.30,
            x * 5 + y * 3);
          artProPx(px + 5, py + 7, 6, 3, "#F2C063", 0.85);
          artProPx(px + 7, py + 8, 2, 1, "#FFF3C4", 0.95);
        } else if (t === "a" || t === "W") {
          /* r13 Galeria: agua com profundidade em lobos, margem
             organica e reflexo de tocha em filetes verticais —
             nao retangulo azul chapado */
          artProPx(px, py, 16, 16, "#2E6E7E", 0.45);
          if ((x & 1) === 0 && (y & 1) === 0)
            artRemasterLobe(px + 12, py + 12, 42, 20, "#1E4A56",
              0.30, x * 3 + y * 7);
          if (e && e !== "a" && e !== "W")
            artRemasterLobe(px + 15, py + 8, 10, 18, "#5E6A70",
              0.75, x + y * 3);
          if (h > 0.55) artProPx(px + 2 + h * 7, py + 6, 6, 1,
            "rgba(190,235,230,0.55)");
          if (h > 0.8) { /* reflexo quente da tocha */
            artProPx(px + 6 + h * 5, py + 3, 2, 4,
              "rgba(242,192,99,0.45)");
            artProPx(px + 7 + h * 5, py + 9, 1, 3,
              "rgba(242,192,99,0.30)");
          }
        }
        return;
      }
      if (mapId === "vila") {
        /* r14 Pedraverde/floresta: lobos grandes de tom atravessam
           a grade (mata faixa/retangulo macro do chao de floresta
           e da grama), caminho com borda organica, flores vivas
           raras. Atlas B Pro e componentes preservados. */
        if (t === "." || t === "f" || t === "T") {
          if ((x & 1) === 0 && (y & 1) === 0) {
            var vh = hash2(x >> 1, y >> 1, 1249);
            artRemasterLobe(px + 8 + vh * 18, py + 10 + vh * 12,
              46, 22, t === "." ? "#8FBF5E" : "#3E6B34", 0.20,
              x * 3 + y * 7);
            artRemasterLobe(px + 24 - vh * 16, py + 24 - vh * 10,
              38, 16, t === "." ? "#5E8F42" : "#2E5228", 0.20,
              x * 7 + y);
          }
          if (t === "." && h > 0.93) { /* flor viva rara */
            artProPx(px + 4 + h * 8, py + 6, 2, 2,
              h > 0.97 ? "#E87B9A" : "#F2C063", 0.95);
            artProPx(px + 5 + h * 8, py + 8, 1, 3, "#4E7A3A");
          }
        } else if (t === "#") { /* caminho: borda organica */
          if (w !== "#" && w) artRemasterLobe(px + 1, py + 8, 9, 18,
            "#7A9A52", 0.55, x + y * 3);
          if (e !== "#" && e) artRemasterLobe(px + 15, py + 8, 9, 18,
            "#7A9A52", 0.55, x + y * 5);
          if ((x & 1) === 0 && (y & 1) === 0)
            artRemasterLobe(px + 14, py + 14, 36, 16, "#C9A66B",
              0.22, x * 5 + y);
        } else if (t === "W") { /* lago: profundidade + margem */
          if ((x & 1) === 0 && (y & 1) === 0)
            artRemasterLobe(px + 12, py + 12, 42, 20, "#1E4A56",
              0.28, x * 3 + y * 7);
          if (n && n !== "W") artProPx(px + 2 + h * 6, py + 2, 7, 1,
            "rgba(220,245,240,0.7)");
        }
        return;
      }
    }
    function artRemasterMap(map, pal, x, y, cell, mask) {
      for (var r = 0; r < map.length; r++)
        for (var c = 0; c < map[r].length; c++) {
          var col = pal[map[r][c]];
          if (!col) continue;
          if (mask && (!mask[r] || mask[r][c] === ".")) continue;
          artProPx(x + c * cell, y + r * cell, cell, cell, col);
        }
    }
    /* lobo orgânico em degraus: linhas de largura variável por hash,
       nenhuma aresta reta longa (anti-quadriculação) */
    function artRemasterLobe(cx, cy, w, h, color, alpha, seed) {
      var rows = Math.max(2, Math.round(h / 2));
      for (var i = 0; i < rows; i++) {
        var u = rows === 1 ? 0.5 : i / (rows - 1);
        var bulge = Math.pow(Math.sin(u * Math.PI), 0.55);
        var rw = Math.max(4, Math.round(w * (0.45 + 0.55 * bulge) *
          (0.85 + hash2(seed, i, 811) * 0.3)));
        var ox = Math.round((hash2(seed, i, 813) - 0.5) * w * 0.22);
        artProPx(cx - rw / 2 + ox, cy - h / 2 + i * 2, rw, 2, color,
          alpha * (0.55 + 0.45 * bulge));
      }
    }
    function artRemasterVisible(px, py) {
      if (typeof CAM === "undefined") return true;
      return px > CAM.rx - 48 && px < CAM.rx + CAM.viewW + 48 &&
        py > CAM.ry - 48 && py < CAM.ry + CAM.viewH + 48;
    }

    /* --- Cena 1: Pedraverde, Festival da Maré ---
       B: praça ganha vida no chão (confete assentado, sombra das
       bandeirolas, poça de luz das lanternas no entardecer),
       guirlanda+frascos nas barracas e lanterna dos postes como
       mapa pixel. C: núcleo/brilho 1px da lanterna, contas da
       guirlanda e glints do confete. */
    var REM_FEST_LANTERNA = [
      ".KKK.", "KFFFk", "KFWFk", "KFFFk", ".KkK."];
    var REM_FEST_LANTERNA_PAL = { K: "#3A2A1A", F: "#F2C063",
      W: "#FFF3C4", k: "#B57E35" };
    var REM_FEST_GUIRLANDA = [
      "g..g..g..g..g..g", ".rr.yy.gg.pp.rr.", "..g..g..g..g..g."];
    var REM_FEST_GUIRLANDA_PAL = { g: "#557653", r: "#8D4145",
      y: "#C9A66B", p: "#69547C" };
    var REM_FEST_TAPETE = [
      ".rrrrrrrrrrrrrrrrrr.",
      "rrbbbbbbbbbbbbbbbbrr",
      "rb..yy..gg..yy...br",
      "rb.y..y.g..g.y..ybr",
      "rb..yy..gg..yy...br",
      "rrbbbbbbbbbbbbbbbbrr",
      ".rrrrrrrrrrrrrrrrrr."];
    var REM_FEST_TAPETE_PAL = { r: "rgba(141,65,69,0.8)",
      b: "rgba(201,166,107,0.75)", y: "rgba(233,217,182,0.8)",
      g: "rgba(85,118,83,0.8)" };
    function artRemasterFestival(now) {
      if (!artRemasterOn() || !artProFestivalAtivo()) return false;
      var t = artProTime(), hi = artRemasterHi();
      var reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      /* confete assentado na praça (chão, sob personagens): clusters
         esparsos determinísticos, paleta do festival dessaturada */
      for (var i = 0; i < 90; i++) {
        var hx = 5.2 + hash2(i, 17, 821) * 13.6;
        var hy = 13.4 + hash2(i, 19, 823) * 5.2;
        if (!artRemasterVisible(hx * TILE, hy * TILE)) continue;
        artProPx(hx * TILE, hy * TILE, i % 3 ? 3 : 2, 2,
          ART_PRO_FEST_CORES[i % 5], 0.5 + hash2(i, 23, 827) * 0.25);
        if (hi && i % 4 === 0) /* glint subpixel */
          artProPx(hx * TILE + 1, hy * TILE, 1, 1, "#FFF3C4", 0.75);
      }
      /* sombra projetada das cordas no chão (deslocada SE, degraus):
         profundidade sem tocar nas bandeirolas */
      var P = ART_PRO_FEST_POSTES;
      [[0, 1], [2, 3]].forEach(function (par, ci) {
        var x0 = P[par[0]][0] * TILE, y0 = P[par[0]][1] * TILE;
        var x1 = P[par[1]][0] * TILE, y1 = P[par[1]][1] * TILE;
        for (var s = 0; s <= 20; s++) {
          var u = s / 20;
          var sx = x0 + (x1 - x0) * u + 7;
          var sy = y0 + (y1 - y0) * u + 6 + Math.sin(u * Math.PI) * 9;
          if (s % 2 === 0)
            artProPx(sx, sy, 7, 2, "#2A2016", t >= 2 ? 0.20 : 0.13);
        }
      });
      /* poça de luz das lanternas (entardecer/noite): lobo quente
         sob postes e barracas, nasce com a luz do modelo */
      if (t >= 1) {
        var pulse = reduz ? 0.9 : 0.85 + 0.15 * Math.sin((now || 0) / 640);
        P.concat([[7.9, 18.6], [17.9, 18.6]]).forEach(function (p, pi) {
          artRemasterLobe(p[0] * TILE, p[1] * TILE + 3, 52, 14,
            "#F2C063", 0.20 * pulse, 830 + pi);
        });
      }
      /* tapete tecido da praça (mapa pixel, sob personagens):
         elemento memorável do festival, bordas em degrau */
      artProPx(7.6 * TILE + 3, 15.9 * TILE + 22, 57, 3, "#2A2016", 0.25);
      artRemasterMap(REM_FEST_TAPETE, REM_FEST_TAPETE_PAL,
        7.6 * TILE, 15.9 * TILE, 3);
      for (var fr = 0; fr < 10; fr++)
        artProPx(7.6 * TILE + 2 + fr * 6, 15.9 * TILE + 21, 2, 3,
          "#C9A66B", 0.7); /* franja */
      /* postes: lanterna como mapa pixel (moldura, vidro, núcleo) */
      P.forEach(function (p) {
        var lx = p[0] * TILE - 2, ly = p[1] * TILE - 34;
        if (t >= 1) artRemasterMap(REM_FEST_LANTERNA,
          REM_FEST_LANTERNA_PAL, lx, ly, 1);
        if (hi && t >= 1) { /* brilho cruciforme subpixel contido */
          artProPx(lx + 2, ly - 2, 1, 1, "#FFF3C4", 0.8);
          artProPx(lx - 1, ly + 2, 1, 1, "#F2C063", 0.55);
          artProPx(lx + 5, ly + 2, 1, 1, "#F2C063", 0.55);
        }
      });
      /* barracas (mesmos ancoradouros 7,18 e 17,18): guirlanda no
         balcão + frasco com brilho, sem cobrir mercadoria */
      [[7, 18], [17, 18]].forEach(function (b) {
        var bx = b[0] * TILE - 2, base = b[1] * TILE + 14;
        artRemasterMap(REM_FEST_GUIRLANDA, REM_FEST_GUIRLANDA_PAL,
          bx + 1, base - 19, 2);
        if (hi) for (var d = 0; d < 8; d++)
          artProPx(bx + 3 + d * 4, base - 20, 1, 1, "#E9D9B6", 0.8);
      });
      return true;
    }

    /* --- Cena 3: Costa do Naufrágio (sem piscina) ---
       B: mar com profundidade orgânica (lobos que atravessam
       tiles), renda de espuma irregular sobre a margem real,
       brilho em clusters, sombra de rocha submersa; poças de maré
       com halo molhado que quebra o quadrado do tile; areia com
       brilho úmido e conchas; base da parede com estrato/alga
       (parede escura vertical ≠ piso claro). C: segunda renda de
       espuma 1px, glints e ondulação 1px nas poças. */
    var REM_COSTA_CONCHA = [".cc.", "cwwc", ".cc."];
    var REM_COSTA_CONCHA_PAL = { c: "#C98A6B", w: "#E9D9B6" };
    function artRemasterCosta(now) {
      if (!artRemasterOn() || typeof S === "undefined" ||
          S.mapId !== COSTA_MAP_ID || typeof mapById !== "function")
        return false;
      var grid = mapById(COSTA_MAP_ID), hi = artRemasterHi();
      var reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      var surge = reduz ? 0 : Math.round(Math.sin(tick / 40) * 2);
      function tileAt(x, y) {
        return (grid[y] && grid[y][x]) || "C";
      }
      for (var y = 0; y < grid.length; y++)
        for (var x = 0; x < grid[y].length; x++) {
          var px = x * TILE, py = y * TILE;
          if (!artRemasterVisible(px, py)) continue;
          var t = grid[y][x], h = hash2(x, y, 841), h2 = hash2(x, y, 843);
          var n = tileAt(x, y - 1), s = tileAt(x, y + 1);
          var w = tileAt(x - 1, y), e = tileAt(x + 1, y);
          var waterNb = [n, s, w, e].filter(function (v) {
            return v === "W"; }).length;
          if (t === "W" && waterNb >= 2) {
            /* mar: profundidade por lobos macro (centro fundo escuro,
               margem rasa clara) — o retângulo da bacia some */
            if ((x & 1) === 0 && (y & 1) === 0 && h > 0.3)
              artRemasterLobe(px + 8, py + 8, 44 + h * 22, 15,
                waterNb === 4 ? "#0E3A4A" : "#3FA8A0",
                waterNb === 4 ? 0.30 : 0.16, x * 31 + y);
            if (h > 0.86) /* rocha submersa: sombra com crista */
              { artRemasterLobe(px + 8, py + 10, 22, 9, "#14424E", 0.4, x + y * 7);
                artProPx(px + 4, py + 6, 7, 1, "rgba(220,245,240,0.4)"); }
            if (h2 > 0.78) /* brilho do sol em cluster */
              { artProPx(px + 3 + h * 7, py + 4 + h2 * 7, 5, 1,
                  "rgba(255,243,196,0.5)");
                if (hi) artProPx(px + 5 + h * 7, py + 3 + h2 * 7, 1, 1,
                  "#FFF3C4", 0.9); }
            /* renda de espuma na margem real: segmentos com recuo
               variável que invadem areia e mar (sem linha reta) */
            var edges = [[n, 0, -1], [s, 0, 1], [w, -1, 0], [e, 1, 0]];
            edges.forEach(function (ed, ei) {
              if (ed[0] === "W" || ed[0] === "C") return;
              var horiz = ed[2] !== 0;
              for (var seg = 0; seg < 3; seg++) {
                var sh = hash2(x * 3 + seg, y * 5 + ei, 847);
                if (sh < 0.22) continue;
                var off = Math.round((sh - 0.5) * 5) +
                  (horiz ? surge * ed[2] : 0);
                var along = seg * 6 + Math.round(sh * 3) - 2;
                var len = 4 + Math.round(hash2(seg, x + y, 849) * 4);
                if (horiz)
                  artProPx(px + along, py + (ed[2] < 0 ? off : 14 + off),
                    len, 2, "rgba(240,248,240,0.62)");
                else
                  artProPx(px + (ed[1] < 0 ? off : 14 + off), py + along,
                    2, len, "rgba(240,248,240,0.55)");
                if (hi) /* segunda renda subpixel, recuada */
                  if (horiz)
                    artProPx(px + along + 1,
                      py + (ed[2] < 0 ? off + 3 : 11 + off),
                      Math.max(2, len - 2), 1, "rgba(240,248,240,0.4)");
                  else
                    artProPx(px + (ed[1] < 0 ? off + 3 : 11 + off),
                      py + along + 1, 1, Math.max(2, len - 2),
                      "rgba(240,248,240,0.35)");
              }
            });
            /* cantos da bacia: notch de areia/pedra sobre a água
               quebra o ângulo reto (anti-piscina) */
            if (n !== "W" && w !== "W")
              { artProPx(px, py, 7, 3, "#C79A4B", 0.8);
                artProPx(px, py, 3, 7, "#C79A4B", 0.8); }
            if (n !== "W" && e !== "W")
              { artProPx(px + 9, py, 7, 3, "#C79A4B", 0.8);
                artProPx(px + 13, py, 3, 7, "#C79A4B", 0.8); }
            if (s !== "W" && w !== "W")
              { artProPx(px, py + 13, 7, 3, "#625E54", 0.85);
                artProPx(px, py + 9, 3, 7, "#625E54", 0.85); }
            if (s !== "W" && e !== "W")
              { artProPx(px + 9, py + 13, 7, 3, "#625E54", 0.85);
                artProPx(px + 13, py + 9, 3, 7, "#625E54", 0.85); }
          } else if (t === "W") {
            /* poça de maré: halo molhado irregular invade o piso e
               notches de pedra quebram os cantos do quadrado */
            /* halo molhado sutil atravessando o tile (cantos
               opacos liam pilares amarelos — rejeitado no gate) */
            artRemasterLobe(px + 8, py + 8, 36 + h * 8, 18,
              "#625E54", 0.16, x * 13 + y * 3);
            /* só pedra orgânica + brilho: a água da poça já é do
               B Pro; lobo molhado por cima lia "mesa" (rejeitado) */
            artProPx(px + 4 + h * 5, py + 6, 6, 1,
              "rgba(220,245,240,0.55)");
            if (hi) { artProPx(px + 5 + h * 5, py + 9, 4, 1,
                "rgba(220,245,240,0.4)");
              artProPx(px + 10, py + 5, 1, 1, "#FFF3C4", 0.85); }
          } else if ((t === "s" || t === "d") && waterNb > 0) {
            /* areia molhada: brilho espelhado + conchas do modelo
               ganham companhia (mapa pixel), sem cobrir o caminho */
            artRemasterLobe(px + 8, py + 8, 26, 10, "#E9D9B6", 0.14,
              x * 7 + y * 11);
            if (h > 0.72)
              artRemasterMap(REM_COSTA_CONCHA, REM_COSTA_CONCHA_PAL,
                px + 3 + Math.floor(h2 * 7), py + 9, 1);
          } else if (t === "C" && waterNb > 0) {
            /* penhasco sobre o mar: rocha em degraus invade a borda
               reta da bacia + espuma batendo na base */
            if (e === "W") { artRemasterLobe(px + 15, py + 8, 15, 13,
                "#4A4640", 0.85, x * 3 + y * 7);
              artProPx(px + 15, py + 3 + h * 8, 2, 6,
                "rgba(240,248,240,0.55)"); }
            if (w === "W") { artRemasterLobe(px + 1, py + 8, 15, 13,
                "#4A4640", 0.85, x * 5 + y * 3);
              artProPx(px - 1, py + 3 + h2 * 8, 2, 6,
                "rgba(240,248,240,0.55)"); }
            if (n === "W") artProPx(px + 2 + h * 8, py - 1, 7, 2,
              "rgba(240,248,240,0.5)");
            if (s === "W") artProPx(px + 2 + h2 * 8, py + 15, 7, 2,
              "rgba(240,248,240,0.5)");
          } else if (t === "C" && s !== "C") {
            /* base da parede: sombra de contato + estrato + alga —
               parede lê vertical/escura, piso claro lê chão */
            artProPx(px, py + 14, 16, 2, "rgba(10,8,6,0.4)");
            if (h > 0.45) artProPx(px + 2 + h2 * 8, py + 9, 6, 2,
              "#625E54", 0.5);
            if (h2 > 0.6) artProPx(px + 3 + h * 8, py + 12, 4, 2,
              "#50643A", 0.55);
          }
          else if ((t === "r" || t === "s" || t === "d") &&
              (x & 1) === 0 && (y & 1) === 0 && h > 0.35)
            /* macro que atravessa tiles: some o xadrez s/d e o
               campo chapado de pedra do norte */
            artRemasterLobe(px + 8, py + 8, 42 + h2 * 20, 14,
              t === "r" ? "#7E786C" : "#8A764E", 0.20, x * 19 + y * 23);
        }
      /* arcos de quebra de onda na bacia sul: segmentos em degrau
         com falhas, mar em movimento (não superfície de piscina) */
      [14.7, 15.9, 17.2].forEach(function (wy, wi) {
        for (var seg = 0; seg < 12; seg++) {
          var sh = hash2(seg, wi, 883);
          if (sh < 0.3) continue;
          var wx = (11.3 + seg * 0.72) * TILE + (sh - 0.5) * 6;
          var yy = wy * TILE + Math.sin(seg * 1.1 + wi) * 3 +
            (reduz ? 0 : Math.round(Math.sin(tick / 40 + wi) * 1.5));
          artProPx(wx, yy, 7 + sh * 6, 2, "rgba(240,248,240,0.4)");
          if (hi) artProPx(wx + 2, yy + 3, 4, 1,
            "rgba(240,248,240,0.3)");
        }
      });
      return true;
    }

    /* --- Cena 2: batalha Malachar (sem borboleta, nome livre) ---
       B: overlay pixel autoral alinhado à grade do DRAGON_PRO e
       mascarado pela silhueta (nada vaza p/ HUD/nome): escamas em
       arco no flanco, veias e sombra da membrana da asa, placas
       do ventre, chifre sombreado, olho contido. Piso da arena:
       juntas de laje em perspectiva sutil + brasas contidas junto
       às patas. C: meia célula só na borda NW (rim), olho e
       veias — onde a resolução maior paga. */
    var REM_DRAGON_OVERLAY = [
      "..........................................",
      "..................................v.......",
      "...............v..................v..v....",
      "................v................v.m.v....",
      ".................v...............v.mv.....",
      "..............h...v.............v.m.v.....",
      "............h......v............v.mv......",
      "...........h........v..........v.m.v......",
      "..........h..........v.........v.mv.......",
      "..............................v.mv........",
      "..............................v.m.........",
      ".......e........................m.........",
      "....................s............m........",
      "........................s.................",
      "...........................s..............",
      "..............................s...........",
      "....................s....S...s..........",
      "..................b......s...S..........",
      "...................b..S.....s...S........",
      ".................b.....s......S.........",
      ".................b.........s............",
      ".................b........................",
      "..........................................",
      "..........................................",
      "..........................................",
      ".........................................."];
    var REM_DRAGON_PAL = { s: "#5E5450", S: "#38302F", v: "#6E3A42",
      m: "#2A1A1E", h: "#B8A888", e: "#FF7A50", b: "#5E4630" };
    function artRemasterDragon(g, ex, ey, es) {
      if (!artRemasterOn() || !g || !g.dragonPro) return false;
      artRemasterMap(REM_DRAGON_OVERLAY, REM_DRAGON_PAL, ex, ey, es, g.spr);
      /* visual-20 r18 VFX: brasas da boca com ciclo completo
         (nascem pequenas, derivam reagindo ao vento, apagam em
         cinza) + veias da membrana pulsando; reduce-motion/
         flashes congela em brasa estatica contida. */
      var reduz18 = typeof prefReduceMotion !== "undefined" &&
        prefReduceMotion;
      for (var bi = 0; bi < 9; bi++) {
        var life = reduz18 ? 0.4
          : ((tick / 90) + bi / 9) % 1;
        var bx = ex + 6 * es - life * 46 +
          Math.sin(life * 7 + bi * 2.1) * 5;
        var by = ey + 13 * es + life * 16 - Math.sin(life * Math.PI) * 8;
        var ba = Math.sin(life * Math.PI) *
          (typeof prefReduceFlash !== "undefined" && prefReduceFlash
            ? 0.4 : 0.85);
        artProPx(bx, by, life < 0.5 ? 3 : 2, life < 0.5 ? 3 : 2,
          life < 0.35 ? "#F2C063" : life < 0.75 ? "#E07B39" : "#8A7A68",
          ba);
      }
      var pulso = reduz18 ? 0.3 : 0.22 + 0.18 * Math.sin(tick / 26);
      artProPx(ex + 30 * es, ey + 6 * es, 3, 3, "#C1273B", pulso);
      artProPx(ex + 34 * es, ey + 5 * es, 3, 3, "#C1273B", pulso * 0.8);
      artProPx(ex + 27 * es, ey + 9 * es, 3, 3, "#E07B39", pulso * 0.7);
      if (!artRemasterHi()) return true;
      /* C: rim NW em meia célula derivado da silhueta + olho vivo */
      var spr = g.spr, half = Math.max(2, Math.round(es / 2));
      for (var r = 0; r < spr.length; r++)
        for (var c = 0; c < spr[r].length; c++) {
          if (spr[r][c] === ".") continue;
          var nw = (r === 0 || spr[r - 1][c] === ".") &&
            (c === 0 || spr[r][c - 1] === ".");
          if (nw) artProPx(ex + c * es, ey + r * es, half, half,
            "#C9BFA5", 0.55);
        }
      /* olho: núcleo subpixel dentro da célula do olho (col 7, lin 11
         do mapa base aprox. via overlay 'e' mascarado acima) */
      artProPx(ex + 7 * es + half, ey + 11 * es + 1, half, half,
        "#FFF3C4", 0.9);
      return true;
    }
    function artRemasterArenaFloor(b, g) {
      /* visual-20 r20 coesao: piso de arena remaster em toda
         batalha (antes so Malachar; demais arenas ficavam com
         elipses macro do backdrop), tom por bioma do encontro */
      if (!artRemasterOn() || !b) return false;
      var biome20 = typeof battleBiome === "function"
        ? battleBiome() : "vila";
      var tom20 = { costa: "#8A6E4A", farol: "#4A4238",
        cripta: "#3E3850", minas: "#4A3A30", coracao: "#503A34",
        galeria: "#3A4A4E", fortaleza: "#3E342E", lago: "#3E5238",
        floresta: "#425A34", vila: "#4A3E34" }[biome20] || "#4A3E34";
      /* juntas de laje: segmentos em degrau convergindo, alpha baixo
         (profundidade sutil, sem grade quadriculada) */
      for (var i = -3; i <= 3; i++) {
        if (!i) continue;
        for (var s = 0; s < 7; s++) {
          var u = s / 7, yy = 214 + u * 104;
          var xx = 240 + i * (26 + u * 92) + (hash2(i, s, 857) - 0.5) * 6;
          if (hash2(s, i, 859) > 0.25)
            artProPx(xx, yy, 9 + u * 14, 2, "#0E0B0C", 0.30);
        }
      }
      [228, 252, 284].forEach(function (yy, ri) {
        for (var s2 = 0; s2 < 9; s2++) {
          if (hash2(s2, ri, 861) < 0.3) continue;
          artProPx(36 + s2 * 48 + hash2(ri, s2, 863) * 14, yy,
            22 + ri * 7, 2, "#0E0B0C", 0.24);
        }
      });
      /* lajes: lobos de tom quente atravessam o piso inferior e
         abafam os riscos soltos do backdrop (componentes intactos) */
      for (var li = 0; li < 9; li++)
        artRemasterLobe(50 + hash2(li, 7, 871) * 380,
          238 + hash2(li, 9, 873) * 74, 90 + hash2(li, 11, 877) * 70,
          20, li % 2 ? tom20 : "#2E2622", 0.32, 880 + li);
      /* moldura inferior: lajes de primeiro plano em degraus nos
         cantos (profundidade, sem comer herói nem HUD) */
      for (var fi = 0; fi < 6; fi++) {
        artProPx(fi * 13, 316 - fi * 3, 15, 4 + fi * 3, "#171210", 0.55);
        artProPx(480 - 15 - fi * 13, 314 - fi * 3, 15, 6 + fi * 3,
          "#171210", 0.55);
      }
      /* Harmonizacao: ambiente no mesmo acabamento dos
         combatentes — contato parede/piso, piscina de luz NW no
         centro, sombra de contato firme sob heroi e inimigo e
         vinheta de canto; personagem assenta, nao flutua. */
      artProPx(0, 206, 480, 7, "rgba(6,4,4,0.42)");
      artProPx(0, 213, 480, 3, "rgba(255,226,170,0.10)");
      artRemasterLobe(240, 246, 360, 52, "#FFE2AA", 0.10, 991);
      artRemasterLobe(76, 214, 84, 15, "#0A0605", 0.52, 993);
      artRemasterLobe(258, 212, 210, 18, "#0A0605", 0.54, 995);
      artRemasterLobe(24, 318, 150, 30, "#060404", 0.34, 997);
      artRemasterLobe(456, 318, 150, 30, "#060404", 0.34, 999);
      /* brasas contidas junto às patas (nascem, tremem, apagam) */
      var reduz = typeof prefReduceMotion !== "undefined" && prefReduceMotion;
      for (var k = 0; k < 14; k++) {
        var life = reduz ? 0.5 : ((tick / 90) + hash2(k, 3, 867)) % 1;
        var bx = 150 + hash2(k, 5, 869) * 210;
        artProPx(bx, 208 - life * 12, 2, 2,
          k % 3 ? "#E07B39" : "#F2C063",
          0.65 * Math.sin(life * Math.PI));
      }
      return true;
    }
    function artDrawAtmosphere(now) {
      if (!artActive()) return;
      if (artMode !== "pro" && !AssetManager.ready()) return;
      var cap = artAtmosphereCap();
      if (typeof CAM === "undefined") return;
      var pro = artMode === "pro", t = pro ? artProTime() : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      
      if (artRemasterOn() && t >= 1) {
        var grade = ["", "232,140,60", "38,48,72", "160,40,50"][t];
        var ga = [0, 0.10, 0.16, 0.14][t];
        for (var gi = 0; gi < 6; gi++)
          artRemasterLobe(CAM.rx + CAM.viewW * (0.1 + gi * 0.17),
            CAM.ry + CAM.viewH * (0.25 + (gi % 3) * 0.25),
            CAM.viewW * 0.55, CAM.viewH * 0.4,
            "rgb(" + grade + ")", ga, gi * 11 + t);
      }
      if (pro && artRemasterOn() && t >= 1 &&
          typeof PIXEL_LIGHT_SOURCES !== "undefined" && S.mapId) {
        (PIXEL_LIGHT_SOURCES[S.mapId] || []).forEach(function (src) {
          var prof = LIGHT_PROFILES[src.id]; if (!prof) return;
          var c = ART_LIGHT_GLOBAL.cores[src.id] || "255,200,120";
          var gr = ctx.createRadialGradient(src.x, src.y, 2, src.x,
            src.y, prof.radius * 1.15);
          [[0, .2], [.55, .09], [1, 0]].forEach(function (st) {
            gr.addColorStop(st[0], "rgba(" + c + "," + st[1] + ")"); });
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.ellipse(src.x, src.y + 4, prof.radius * 1.15,
            prof.radius * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (pro && artRemasterOn() && artProMap() === "vila" &&
          typeof HOUSES !== "undefined") {
        /* Harmonizacao: casa com o volume do personagem — sombra
           de contato na base, beiral aceso NW, face SE em sombra;
           heroi com contato firme na mesma luz (assenta no chao). */
        HOUSES.forEach(function (hh) {
          var fx = (hh.x + 1.5) * TILE, fy = (hh.y + 2) * TILE;
          /* sombra casa = silhueta frame */
          artProPx(fx - 25, fy - 34, 50, 2, "rgba(255,226,170,0.28)");
          artProPx(fx + 21, fy - 32, 4, 30, "rgba(20,12,8,0.28)");
          artProPx(fx - 25, fy - 32, 3, 30, "rgba(255,243,196,0.16)");
        });
      }
      if (pro && t >= 1 && artProMap() === "vila" && typeof HOUSES !== "undefined") {
        /* brilho de janela/lanterna: nasce no entardecer, fica a
           noite/Lua; estatico com reduce-motion (cap nao apaga luz) */
        HOUSES.forEach(function (hh, idx) {
          var fx = (hh.x + 1.5) * TILE, fy = (hh.y + 2) * TILE;
          var pulse = cap ? 0.75 + 0.25 * Math.sin((now || 0) / 700 + idx * 2) : 0.85;
          artProPx(fx - 14, fy - 2, 28, 2, "#F2C063", 0.16 * pulse);
          artProPx(fx + 2, fy - 20, 16, 10, "#F2C063", 0.10 * pulse);
        });
      }
      if (pro && t >= 1 && t < 3 && artProFestivalAtivo() &&
          typeof glowSprite === "function") {
        /* lanternas do festival: halo quente sobre postes/barracas,
           nasce no entardecer e fica a noite (festival nunca e Lua) */
        var fpulse = cap ? 0.85 + 0.15 * Math.sin((now || 0) / 640) : 0.9;
        ART_PRO_FEST_POSTES.concat([[7.9, 18.4], [17.9, 18.4]]).forEach(function (p) {
          ctx.globalAlpha = 0.09 * fpulse;
          ctx.drawImage(glowSprite("242,192,99"),
            p[0] * TILE - 20, p[1] * TILE - 50, 40, 40);
        });
        ctx.globalAlpha = 1;
      }
      if (!cap) { ctx.restore(); return; }
      /* particulas ambientes com ciclo spawn->reacao->fim (alpha em
         sino): polen dia, motes ambar entardecer, vaga-lumes noite,
         brasas carmesim Lua. Deterministicas, sem RNG do jogo. */
      var pal = [["#E9D9B6", "#93A478"], ["#F2C063", "#E8A33C"],
                 ["#D8E89A", "#F2C063"], ["#E07B39", "#C0392B"]][t];
      var mp = artProMap();
      if (mp && mp !== "vila" && t < 3) pal = mp === "costa_do_naufragio"
        ? ["#E9D9B6", "#7FB8C9"] : mp === "cripta" ? ["#E8D9AE", "#C9A66B"]
        : mp === "galeria_inundada" ? ["#C8D8AE", "#64A496"]
        : mp === "coracao_da_mina" ? ["#E07A6A", "#D9B878"]
        : ["#E8A33C", "#E07C1E"]; /* brasa/poeira subterranea */
      /* nevoa atmosferica em 3 planos (paralaxe por velocidade):
         fundo lento/claro, meio, frente rapida/escura */
      if (pro && typeof glowSprite === "function") {
        var dcfg = ART_PRO_DEPTH[S.mapId] || ART_PRO_DEPTH.vila;
        var bands = lowQuality() ? 1 : 3;
        for (var fb = 0; fb < bands; fb++) {
          var span = CAM.viewW + 340;
          var driftF = (typeof prefReduceMotion !== "undefined" && prefReduceMotion)
            ? (fb * 173) % span : ((now || 0) / (90 - fb * 22) + fb * 173) % span;
          ctx.globalAlpha = (0.05 + fb * 0.025) * (t === 2 || t === 3 ? 1.5 : 1);
          ctx.drawImage(glowSprite(dcfg.fog),
            CAM.rx - 170 + driftF - 180,
            CAM.ry + CAM.viewH * (0.24 + 0.26 * fb) - 22, 360, 44);
        }
        ctx.globalAlpha = 1;
      }
      for (var i = 0; i < cap; i++) {
        var seed = hash2(i, 7, 409), seed2 = hash2(i, 13, 411);
        var life = ((now || 0) / (2600 + seed * 2200) + seed2) % 1;
        var drift = Math.floor((now || 0) / 90 + seed * 480) % 480;
        var px = Math.round(CAM.rx + ((seed * CAM.viewW + drift) % CAM.viewW));
        var py = Math.round(CAM.ry + seed2 * CAM.viewH +
          Math.sin((now || 0) / 900 + i) * 2 - life * (t === 3 ? 14 : 5));
        ctx.globalAlpha = (0.08 + seed * 0.14) * Math.sin(life * Math.PI);
        ctx.fillStyle = pal[i % 2];
        ctx.fillRect(px, py, i % 4 ? 1 : 2, 1);
      }
      ctx.globalAlpha = 1;
      if (pro && artProMap() === "vila" && typeof HOUSES !== "undefined") {
        /* fumaca das chamines: nasce, sobe expandindo, dissolve */
        HOUSES.slice(0, 2).forEach(function (hh, idx) {
          var fx = (hh.x + 1.5) * TILE + (idx === 0 ? 15 : -17);
          var fy = (hh.y + 2) * TILE - 64;
          for (var k = 0; k < 5; k++) {
            var lf = ((now || 0) / 3400 + k / 5 + idx * 0.37) % 1;
            var sx = fx + Math.round(Math.sin(lf * 5 + idx) * 3 + lf * 7);
            var sy = fy - Math.round(lf * 26);
            var sz = 2 + Math.round(lf * 4);
            artProPx(sx, sy, sz, Math.max(1, sz - 2),
              t === 3 ? "#8A6A72" : "#CFC8BC", 0.34 * Math.sin(lf * Math.PI));
          }
        });
        /* faiscas da forja/barraca: sobem e apagam (reacao ao fogo) */
        var gx = (HOUSES[2].x + 1.5) * TILE, gy = (HOUSES[2].y + 2) * TILE - 12;
        for (var j = 0; j < 7; j++) {
          var lf2 = ((now || 0) / 1100 + hash2(j, 3, 449)) % 1;
          artProPx(gx + Math.round((hash2(j, 5, 451) - 0.5) * 16 + lf2 * 4),
            gy - Math.round(lf2 * 20), 1, 1,
            j % 2 ? "#F2C063" : "#E07B39", 0.9 * (1 - lf2));
        }
        /* primeiro plano: tufos escuros nos cantos inferiores,
           balanco leve; profundidade sem esconder gameplay/HUD */
        var sway = Math.round(Math.sin((now || 0) / 1100) * 1);
        for (var f = 0; f < 10; f++) {
          var left = f < 5, bx = CAM.rx + (left ? f * 9 : CAM.viewW - (f - 4) * 9);
          var bh = 6 + Math.floor(hash2(f, 9, 453) * 8);
          artProPx(bx + sway, CAM.ry + CAM.viewH - bh, 3, bh,
            t === 3 ? "#241218" : "#1C2E1E", 0.5);
          artProPx(bx + 3 + sway, CAM.ry + CAM.viewH - bh + 4, 2, bh - 4,
            t === 3 ? "#2E1820" : "#243A26", 0.6);
        }
      }
      ctx.restore();
    }
    if (typeof window !== "undefined") {
      window.__ALDENOR_ART__ = {
        mode: function () { return artMode; },
        setMode: artSetMode,
        remaster: function () { return artRemasterTier; },
        setRemaster: artSetRemaster,
        state: function () { return AssetManager.state; },
        error: function () { return AssetManager.error; },
        frames: function () { return Object.keys(SpriteRegistry.frames).length; },
        staticLayerStats: function () {
          return typeof staticLayerStats === "function" ? staticLayerStats() : null;
        }
      };
    }
