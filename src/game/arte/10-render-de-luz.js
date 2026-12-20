    /* A luz B1 trabalha em células de mundo. Cada perfil tem duas máscaras
       rasterizadas na inicialização (recorte e, se houver, emissão). */
    var LIGHT_PROFILES = {
      tocha:    { radius: 44, ramp: LIGHT_PALETTE.warm.fogo, core: 1.6, flame: true },
      vela:     { radius: 20, ramp: LIGHT_PALETTE.warm.ambar, core: 0 },
      forja:    { radius: 36, ramp: LIGHT_PALETTE.warm.fogo, core: 2, flame: true },
      fornalha: { radius: 46, ramp: LIGHT_PALETTE.warm.fogo, core: 2.2, flame: true },
      brasa:    { radius: 26, ramp: LIGHT_PALETTE.warm.fogo, core: 1.4 },
      portao:   { radius: 40, ramp: LIGHT_PALETTE.warm.fogo, core: 1.6 },
      portal:   { radius: 30, ramp: LIGHT_PALETTE.warm.ambar, core: 2 },
      janela:   { radius: 30, ramp: LIGHT_PALETTE.warm.ambar, core: 0 },
      ambar:    { radius: 24, ramp: LIGHT_PALETTE.warm.ambar, core: 0 },
      escada:   { radius: 34, ramp: LIGHT_PALETTE.warm.ambar, core: 0 },
      violeta:  { radius: 30, ramp: LIGHT_PALETTE.cool.violeta, core: 0 },
      musgo:    { radius: 18, ramp: LIGHT_PALETTE.cool.musgo, core: 0 },
      heroi:    { radius: 34 },
      heroiLua: { radius: 42, ramp: LIGHT_PALETTE.carmesim, core: 1.6 },
      heroiFundo: { radius: 40 }
    };

    function writeLightTexel(data, index, rgb, alpha) {
      data[index] = lightRed(rgb);
      data[index + 1] = lightGreen(rgb);
      data[index + 2] = lightBlue(rgb);
      data[index + 3] = alpha * 255;
    }

    function makeLightStamp(profile, cell, bands, emissive) {
      var radius = profile.radius * (emissive ? 0.75 : 1);
      var half = Math.ceil(radius / cell);
      var size = half * 2 + 1;
      var canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      var g = canvas.getContext("2d");
      var image = g.createImageData(size, size);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var dx = x - half, dy = y - half;
        var distance = Math.hypot(dx, dy) * cell;
        var falloff = Math.max(0, 1 - distance / radius);
        var level = quantizeLight(falloff, bands, dx, dy) / bands;
        var index = (y * size + x) * 4;
        if (!emissive) {
          writeLightTexel(image.data, index, LIGHT_PALETTE.mask.sombra, level);
        } else if (profile.core && distance <= profile.core) {
          writeLightTexel(image.data, index, profile.ramp.core, 1);
        } else {
          var color = level >= 0.6 ? profile.ramp.inner : profile.ramp.outer;
          writeLightTexel(image.data, index, color, level * level * (profile.core ? 0.55 : 0.30));
        }
      }
      g.putImageData(image, 0, 0);
      return { canvas: canvas, half: half };
    }

    function makeLightQuality(cell, bands, cap, low) {
      var stamps = {}, cuts = {};
      for (var id in LIGHT_PROFILES) {
        var profile = LIGHT_PROFILES[id];
        var cut = cuts[profile.radius];
        if (!cut) cut = cuts[profile.radius] = makeLightStamp(profile, cell, bands, false);
        stamps[id] = {
          cut: cut,
          glow: profile.ramp && (!low || profile.core) ? makeLightStamp(profile, cell, bands, true) : null
        };
      }
      return { cell: cell, cap: cap, stamps: stamps, low: low };
    }

    var PIXEL_LIGHT = (function () {
      var ambient = {};
      for (var region in LIGHT_AMBIENT_SCRIPT) {
        var script = LIGHT_AMBIENT_SCRIPT[region];
        var count = script.keys.length > 1 ? 300 : 1;
        var frames = new Array(count);
        for (var step = 0; step < count; step++) {
          var sample = sampleLightAmbient(script, step);
          sample.css = "rgb(" + sample.r + "," + sample.g + "," + sample.b + ")";
          frames[step] = sample;
        }
        ambient[region] = frames;
      }
      var shadow = document.createElement("canvas"), emission = document.createElement("canvas");
      return {
        ambient: ambient,
        normal: makeLightQuality(2, 5, 16, false),
        low: makeLightQuality(4, 3, 6, true),
        shadow: shadow, shadowCtx: shadow.getContext("2d"),
        emission: emission, emissionCtx: emission.getContext("2d"),
        visible: new Array(16),
        hero: { id: "heroi", x: 0, y: 0, strength: 0.75 }
      };
    })();

    var PIXEL_CRYPT_FIXTURES = (function () {
      var torches = [], candles = [];
      // r31: hash corrigido para [0,1); sem compensação x2 aqui.
      for (var y = 0; y < ROWS; y++) for (var x = 1; x < COLS - 1; x++) {
        var tile = MAP2[y][x];
        if (tile === "c" && x !== 15 && hash2(x, y, 11) > 0.9) {
          candles.push({ x: x, y: y });
        } else if (tile === "C" && y < ROWS - 1 && MAP2[y + 1][x] === "c" &&
            hash2(x, y, 7) >= 0.62 &&
            !torches.some(function (t) { return Math.abs(t.x - x) + Math.abs(t.y - y) < 5; })) {
          torches.push({ x: x, y: y });
        }
      }
      return { torches: torches, candles: candles };
    })();

    /* Só fontes fixas realmente desenhadas no mapa em questão. O catálogo
       é montado uma vez; as condições de visibilidade são avaliadas por quadro. */
    var PIXEL_LIGHT_SOURCES = (function () {
      var village = [], crypt = [], mines = [], heart = [], costa = [];
      function add(out, id, x, y, strength, gate, index) {
        out.push({ id: id, x: x, y: y, strength: strength, gate: gate, index: index });
      }
      HOUSES.forEach(function (h) {
        var x = h.x * TILE, y = h.y * TILE;
        add(village, "janela", x + 9, y + 23, 0.80, "night");
        add(village, "janela", x + 40, y + 23, 0.80, "night");
        if (h.shop) add(village, "forja", x + 24, y + 23, 0.52, "fire");
      });
      add(village, "violeta", CRYPT_DOOR.x * TILE + 8, CRYPT_DOOR.y * TILE + 8, 0.55, "night");
      add(village, "ambar", 10 * TILE + 8, 14 * TILE + 4, 0.60, "night");
      add(village, "ambar", 14 * TILE + 8, 13 * TILE - 6, 0.65, "signature");
      add(village, "ambar", 5 * TILE + 8, 14 * TILE - 6, 0.65, "signature");
      NPCS.forEach(function (n) {
        if (n.id === "anciao") add(village, "ambar", n.x * TILE + 14, n.y * TILE + 6, 0.55, "night");
      });
      MUSHROOMS.forEach(function (m, i) {
        add(village, "musgo", m.x * TILE + 8, m.y * TILE + 8, 0.50, "mushroom", i);
      });
      add(village, "portao", 15 * TILE + 8, 2 * TILE + 14, 0.44, "fire");
      PIXEL_CRYPT_FIXTURES.torches.forEach(function (t) {
        add(crypt, "tocha", t.x * TILE + 8, t.y * TILE + 6, 0.96);
      });
      PIXEL_CRYPT_FIXTURES.candles.forEach(function (t) {
        add(crypt, "vela", t.x * TILE + 7, t.y * TILE + 9, 0.56);
      });
      add(crypt, "violeta", KING_POS.x * TILE + 8, KING_POS.y * TILE + 8, 0.50, "king");
      add(crypt, "ambar", CRYPT_CHEST.x * TILE + 8, CRYPT_CHEST.y * TILE + 8, 0.45);
      add(crypt, "escada", 15 * TILE + 8, 18 * TILE + 4, 0.70);
      function addMineLights(map, out) {
        for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
          var tile = map[y][x];
          if (tile === "F") add(out, "fornalha", x * TILE + 8, y * TILE + 5, 0.92);
          else if (tile === "o") add(out, "brasa", x * TILE + 5, y * TILE + 7, 0.62);
          else if (tile === "P") add(out, "portal", x * TILE + 8, y * TILE + 8, 0.70);
        }
      }
      /* r154 (leva74-3): Costa acende à noite — fogueira do
         acampamento, lanterna da Maren, escada do Farol, portal V
         e placa. Marco pontual, não clarear a noite. */
      add(costa, "forja", 5 * TILE + 8, 16 * TILE + 8, 0.62, "fire");
      add(costa, "ambar", 24 * TILE + 14, 14 * TILE + 6, 0.55, "night");
      add(costa, "escada", COSTA_POINTS.escada.x * TILE + 8, COSTA_POINTS.escada.y * TILE + 4, 0.60, "night");
      add(costa, "portal", 2 * TILE + 8, 18 * TILE + 8, 0.55, "night");
      add(costa, "ambar", COSTA_POINTS.placa.x * TILE + 8, COSTA_POINTS.placa.y * TILE + 4, 0.45, "night");
      addMineLights(mapById(MINAS_MAP_ID), mines);
      addMineLights(mapById(CORACAO_MAP_ID), heart);
      return { vila: village, cripta: crypt, [COSTA_MAP_ID]: costa, [MINAS_MAP_ID]: mines, [CORACAO_MAP_ID]: heart };
    })();

    function lightStrength(source, lamp) {
      if (source.gate === "king") return S.kingDead ? 0 : source.strength;
      if (source.gate === "fire") return source.strength + 0.40 * lamp;
      if (source.gate === "mushroom" && !mushroomAvailable(source.index)) return 0;
      if (source.gate === "signature" &&
          !(typeof artMode !== "undefined" && artMode === "signature" &&
            typeof AssetManager !== "undefined" && AssetManager.ready()))
        return 0; /* lanternas da praca so existem no modo Signature */
      if (source.gate) return lamp > 0.03 ? source.strength * lamp : 0;
      return source.strength;
    }

    function lightDistance(source, x, y) {
      var dx = source.x - x, dy = source.y - y;
      return dx * dx + dy * dy;
    }

    function selectPixelLights(quality, dark, lamp) {
      var out = PIXEL_LIGHT.visible;
      var sources = PIXEL_LIGHT_SOURCES[S.mapId] || PIXEL_LIGHT_SOURCES.vila;
      var cx = CAM.rx + CAM.viewW / 2, cy = CAM.ry + CAM.viewH / 2;
      var count = 0;
      // Reserva a luz de leitura do herói antes da seleção por distância.
      var hasHero = dark.a > 0.06;
      var limit = quality.cap - (hasHero ? 1 : 0);
      for (var i = 0; i < sources.length; i++) {
        var source = sources[i];
        var radius = LIGHT_PROFILES[source.id].radius + quality.cell;
        if (!rectVisible(source.x, source.y, 1, 1, radius) || !lightStrength(source, lamp)) continue;
        var distance = lightDistance(source, cx, cy);
        var pos = count;
        while (pos > 0 && lightDistance(out[pos - 1], cx, cy) > distance) {
          if (pos < limit) out[pos] = out[pos - 1];
          pos--;
        }
        if (pos < limit) {
          out[pos] = source;
          if (count < limit) count++;
        }
      }
      if (hasHero) {
        var hero = PIXEL_LIGHT.hero;
        hero.x = S.px * TILE + 8; hero.y = S.py * TILE + 8;
        hero.id = (S.mapId === "cripta" || S.mapId === CORACAO_MAP_ID) ? "heroiFundo"
          : (typeof luaExposta === "function" && luaExposta()) ? "heroiLua" // r145: luz pontual avermelhada
          : "heroi";
        out[count++] = hero;
      }
      return count;
    }

    function drawPixelLighting() {
      var light = PIXEL_LIGHT;
      var frames = light.ambient[S.mapId] || light.ambient.surface;
      var dark = frames[(typeof clockNow === "function" ? clockNow() : (S.steps || 0) * 2) % frames.length];
      var luaMix = (S.mapId === "vila" || S.mapId === COSTA_MAP_ID)
        ? luaTintMix((typeof clockNow === "function" ? clockNow() : (S.steps || 0) * 2) % 300) : null;
      if (luaMix) {
        var lr = Math.round(lerp(dark.r, luaMix.alvo.r, luaMix.mistura));
        var lg = Math.round(lerp(dark.g, luaMix.alvo.g, luaMix.mistura));
        var lb = Math.round(lerp(dark.b, luaMix.alvo.b, luaMix.mistura));
        dark = { r: lr, g: lg, b: lb,
          a: lerp(dark.a, luaMix.alvo.a, luaMix.mistura),
          css: "rgb(" + lr + "," + lg + "," + lb + ")" };
      }
      var lamp = Math.min(1, dark.a / 0.3);
      var quality = lowQuality() ? light.low : light.normal;
      var count = selectPixelLights(quality, dark, lamp);
      if (!count && !dark.a) return;

      var cell = quality.cell;
      var left = Math.floor(CAM.rx / cell), top = Math.floor(CAM.ry / cell);
      // Uma célula de margem mantém a grade estável e cobre a fração da câmera.
      var w = Math.ceil((Math.round(CAM.viewW) + 1) / cell) + 1;
      var h = Math.ceil((Math.round(CAM.viewH) + 1) / cell) + 1;
      if (light.shadow.width !== w || light.shadow.height !== h) {
        light.shadow.width = light.emission.width = w;
        light.shadow.height = light.emission.height = h;
      }
      var shadow = light.shadowCtx, emission = light.emissionCtx;
      if (dark.a) {
        shadow.globalCompositeOperation = "source-over";
        shadow.globalAlpha = 1;
        shadow.clearRect(0, 0, w, h);
        shadow.fillStyle = dark.css;
        shadow.globalAlpha = dark.a;
        shadow.fillRect(0, 0, w, h);
        shadow.globalCompositeOperation = "destination-out";
      }
      var hasGlow = false;
      var steady = prefReduceMotion || prefReduceFlash || quality.low;
      // Distantes primeiro, para que os núcleos próximos fiquem legíveis.
      for (var i = count - 1; i >= 0; i--) {
        var source = light.visible[i];
        var stamps = quality.stamps[source.id];
        var x = Math.floor(source.x / cell) - left;
        var y = Math.floor(source.y / cell) - top;
        var strength = lightStrength(source, lamp);
        if (!steady && LIGHT_PROFILES[source.id].flame)
          strength *= 0.96 + 0.04 * Math.sin(tick / 9 + source.x * 0.13 + source.y * 0.17);
        if (dark.a) {
          shadow.globalAlpha = strength;
          shadow.drawImage(stamps.cut.canvas, x - stamps.cut.half, y - stamps.cut.half);
        }
        if (stamps.glow) {
          if (!hasGlow) emission.clearRect(0, 0, w, h);
          hasGlow = true;
          emission.globalAlpha = strength;
          emission.drawImage(stamps.glow.canvas, x - stamps.glow.half, y - stamps.glow.half);
        }
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (dark.a) ctx.drawImage(light.shadow, left * cell, top * cell, w * cell, h * cell);
      if (hasGlow) {
        // A soma final é única e limitada, mesmo quando vários halos se cruzam.
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = prefReduceFlash ? 0.16 : (quality.low ? 0.38 : 0.56);
        ctx.drawImage(light.emission, left * cell, top * cell, w * cell, h * cell);
      }
      ctx.restore();
    }
