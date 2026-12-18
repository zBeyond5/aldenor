      function drawKael(canvas, t, appRaw) {
        if (!canvas) return;
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appRaw);
        var skin = AP.SKIN_TONES[app.skin], hair = AP.HAIR_COLORS[app.hairColor];
        var outfit = AP.OUTFIT_COLORS[app.outfitColor];
        var eye = AP.EYE_COLORS[app.eyeColor].main;
        var c = canvas.getContext("2d");
        var bob = settings.reduceMotion ? 0 : Math.round(Math.sin(t * 2.2) * 0.8);
        var capeSway = settings.reduceMotion ? 0 : Math.round(Math.sin(t * 2.2 + 0.6) * 1.2);
        c.clearRect(0, 0, 48, 64);
        function r(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y + bob, w, h); }
        c.fillStyle = "rgba(0,0,0,.4)";
        c.beginPath(); c.ellipse(24, 61, 13, 3, 0, 0, 6.29); c.fill();
        if (app.accessory === 2) { /* capa */
          r(13 + capeSway, 20, 5, 30, "#6e2233");
          r(30 - capeSway, 20, 5, 28, "#5e1c2b");
          r(15 + capeSway, 46, 4, 6, "#571826");
          r(29 - capeSway, 44, 4, 6, "#4c1420");
        }
        if (app.hairStyle === 3) { /* rabo de cavalo atrás do ombro */
          r(31, 7, 4, 20, hair.shade);
          r(32, 25, 3, 6, hair.shade);
          r(29, 5, 5, 3, "#C9A66B");
        }
        /* pernas e botas (o manto cobre até perto dos pés) */
        r(18, 42, 5, 12, outfit.dark); r(26, 42, 5, 12, outfit.main);
        r(17, 53, 7, 5, "#3a2a1c"); r(25, 53, 7, 5, "#33251a");
        r(17, 53, 7, 2, "#57402a"); r(25, 53, 7, 2, "#4c3824");
        if (app.outfit === 2) {
          r(15, 38, 18, 15, outfit.main);
          r(16, 50, 16, 4, outfit.dark);
          r(23, 38, 2, 15, outfit.light);
        }
        /* torso por traje */
        r(16, 22, 16, 16, outfit.main);
        r(16, 22, 16, 3, outfit.light);
        r(16, 22, 3, 16, outfit.light);
        r(29, 22, 3, 16, outfit.dark);
        if (app.outfit === 0) { /* armadura: placa clara e emblema */
          r(20, 25, 8, 10, outfit.light);
          r(22, 25, 4, 9, "#e8c476");
          r(23, 27, 2, 5, "#fff0c0");
        } else if (app.outfit === 1) { /* túnica: fecho no peito */
          r(22, 24, 4, 3, "#e8c476");
          r(23, 27, 2, 8, outfit.dark);
        } else if (app.outfit === 2) { /* manto: faixa central clara */
          r(23, 22, 2, 16, outfit.light);
          r(21, 24, 6, 2, "#e8c476");
        } else { /* couro: peitoral de couro e alça */
          r(19, 25, 10, 10, "#8a5a2b");
          r(19, 25, 3, 3, "#3a2a1c"); r(22, 28, 3, 3, "#3a2a1c"); r(25, 31, 3, 3, "#3a2a1c");
          r(22, 25, 4, 3, "#e8c476");
        }
        if (app.outfit !== 2) { /* cinto (o manto não usa) */
          r(16, 36, 16, 4, "#4a3421");
          r(22, 36, 5, 4, "#e8c476");
        }
        /* ombros: dragonas só na armadura */
        if (app.outfit === 0) {
          r(12, 20, 7, 6, outfit.light); r(29, 20, 7, 6, outfit.main);
          r(12, 20, 7, 2, "#d7e3f2"); r(29, 20, 7, 2, outfit.light);
        } else {
          r(13, 21, 6, 5, outfit.main); r(29, 21, 6, 5, outfit.dark);
        }
        r(11, 26, 5, 10, outfit.main);
        r(4, 27, 10, 15, "#31456e");
        r(5, 28, 8, 13, "#3d568a");
        r(8, 30, 2, 7, "#e8c476"); r(6, 32, 6, 2, "#e8c476");
        r(4, 40, 10, 3, "#26365a");
        r(32, 26, 5, 10, outfit.main);
        r(33, 35, 4, 4, skin.main);
        c.save();
        c.translate(36, 36 + bob); c.rotate(-0.62);
        c.fillStyle = "#dfe9f5"; c.fillRect(-1, -24, 3, 22);
        c.fillStyle = "#ffffff"; c.fillRect(0, -24, 1, 22);
        c.fillStyle = "#e8c476"; c.fillRect(-4, -3, 9, 3);
        c.fillStyle = "#4a3421"; c.fillRect(-1, 0, 3, 5);
        c.fillStyle = "#b03a4b"; c.fillRect(-1, 5, 3, 3);
        var glint = settings.reduceMotion ? 0.5 : 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7));
        c.fillStyle = "rgba(255,246,200," + glint + ")";
        c.fillRect(-3, -21, 7, 1.6); c.fillRect(-0.2, -24, 1.6, 7);
        c.restore();
        /* rosto */
        r(18, 8, 12, 12, skin.main);
        r(18, 8, 12, 2, skin.hi);
        r(18, 17, 12, 3, skin.shade);
        var blink = !settings.reduceMotion && (t % 4.2) > 4.05;
        if (blink) { r(20, 14, 3, 1, eye); r(26, 14, 3, 1, eye); }
        else { r(21, 13, 2, 3, eye); r(27, 13, 2, 3, eye); }
        r(23, 18, 3, 1, skin.shade);
        /* cabelo / elmo */
        if (app.hairStyle === 0) {
          r(21, 0, 6, 4, hair.main); r(19, 1, 10, 3, hair.main); r(26, 1, 3, 3, hair.shade);
          r(17, 4, 14, 6, "#d9e0ea");
          r(17, 4, 14, 2, "#f2f6fb");
          r(17, 9, 3, 8, "#d9e0ea"); r(28, 9, 3, 8, "#a9bcc7");
          r(17, 9, 14, 1, "#a9bcc7");
        } else {
          if (app.hairStyle === 4) { /* espetado */
            r(17, 1, 3, 5, hair.main); r(21, 0, 3, 6, hair.main); r(25, 1, 3, 5, hair.shade);
            r(17, 5, 14, 5, hair.main);
          } else if (app.hairStyle === 5) { /* coque */
            c.fillStyle = hair.main;
            c.beginPath(); c.ellipse(24, 3 + bob, 5, 4, 0, 0, 6.29); c.fill();
            r(26, 1, 3, 4, hair.shade);
            r(17, 5, 14, 5, hair.main);
          } else {
            r(17, 4, 14, 6, hair.main);
            r(20, 4, 5, 2, hair.shade);
          }
          r(17, 9, 3, 6, hair.main); r(28, 9, 3, 5, hair.shade);
          if (app.hairStyle === 2) { /* longo: mechas sobre os ombros */
            r(15, 8, 4, 19, hair.main);
            r(29, 8, 4, 19, hair.shade);
            r(16, 25, 3, 4, hair.main); r(29, 25, 3, 4, hair.shade);
          }
        }
        if (app.accessory === 1) { /* faixa */
          r(17, 9, 14, 3, "#C9A66B");
          r(17, 11, 14, 1, "#8a6a34");
          r(31, 10, 3, 7, "#8a6a34");
        }
        r(19, 20, 10, 3, "#c9a24d");
        r(27, 22, 3, 6, "#b08a38");
      }
      /* Mini prévia com o sprite real do jogo (frente animada, lado, costas),
         transformado pelas mesmas camadas da exploração. */
      var MINI_PAL = {
        H: "#d9e0ea", P: "#8D4145", S: "#f2c894", K: "#17212B", B: "#364B5B",
        D: "#364B5B", F: "#2a2118", A: "#8a5a2b", U: "#69547C", G: "#93A478",
        W: "#E9D9B6", R: "#e33f2e", Y: "#E9D9B6", O: "#557653", N: "#7a4a21",
        V: "#8b95a5", C: "#C9A66B", L: "#A9BCC7", E: "#E07B39", M: "#6B8A63",
        Q: "#4A3A63", T: "#2E7D8A", X: "#C9BFA5", Z: "#5E2A2E"
      };
      function drawMiniPreview(t, appRaw) {
        var cv = document.getElementById("atMiniCanvas");
        var frames = window.AldenorHeroFrames;
        if (!cv || !frames) return;
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appRaw);
        var pal = AP.heroPalette(app, MINI_PAL);
        var g = cv.getContext("2d");
        g.clearRect(0, 0, cv.width, cv.height);
        g.imageSmoothingEnabled = false;
        var seq = [0, 1, 0, 2];
        var fi = settings.reduceMotion ? 0 : seq[Math.floor(t * 6) % 4];
        var views = [
          [frames.down[fi], "down", 0],
          [frames.side, "side", 48],
          [frames.up, "up", 96]
        ];
        views.forEach(function (v) {
          var map = AP.transform(v[0], v[1], app);
          for (var row = 0; row < map.length; row++)
            for (var col = 0; col < map[row].length; col++) {
              var color = pal[map[row][col]];
              if (!color) continue;
              g.fillStyle = color;
              g.fillRect(v[2] + col * 3, row * 3, 3, 3);
            }
        });
      }
      var atKaelCanvas = document.getElementById("atKaelCanvas");
      (function animateKael() {
        var open = active && document.getElementById("atSheet-new").classList.contains("open");
        if (open) {
          var tNow = settings.reduceMotion ? 1.2 : performance.now() / 1000;
          drawKael(atKaelCanvas, tNow, appearance);
          drawMiniPreview(tNow, appearance);
        }
        if (open && !settings.reduceMotion) requestAnimationFrame(animateKael);
        else setTimeout(animateKael, 350);
      })();

      /* ---------- Painéis ---------- */
      var openSheet = null, lastFocus = null;
      function showSheet(name) {
        closeSheet(true);
        var el = document.getElementById("atSheet-" + name);
        if (!el) return;
        lastFocus = document.activeElement;
        el.hidden = false;
        requestAnimationFrame(function () { el.classList.add("open"); });
        root.dataset.panel = name;
        openSheet = name;
        if (name === "new") {
          /* r151 (leva72/64): Nova aventura nomeia a jornada que o
             autosave guarda — começar substitui o autosave. */
          var nota = document.getElementById("atNewSaveNote");
          var ra = readAutosave();
          nota.hidden = !ra.ok;
          if (ra.ok) nota.textContent = "Jornada guardada: " +
            saveSummary(ra.payload, ra.savedAt) +
            ". Começar substitui esse autosave — ao iniciar, oferecemos guardá-la num slot livre.";
          updateCreator();
        }
        var first = name === "new"
          ? document.getElementById("atNewTitle")
          : (el.querySelector("input, textarea, button:not([data-close])") || el.querySelector("button"));
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 320);
      }
      function closeSheet(instant) {
        if (!openSheet) return;
        var el = document.getElementById("atSheet-" + openSheet);
        el.classList.remove("open");
        delete root.dataset.panel;
        openSheet = null;
        if (instant) el.hidden = true;
        else setTimeout(function () { if (!el.classList.contains("open")) el.hidden = true; }, 460);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }

      /* R2: barra superior quieta em cada folha (voltar + título),
         no lugar do cabeçalho centrado com filete. O botão chama o
         mesmo fechamento das ações data-close existentes. */
      root.querySelectorAll(".sheet").forEach(function (sheet) {
        if (sheet.querySelector(".at-topbar")) return;
        var h = sheet.querySelector("h2");
        var bar = document.createElement("div");
        bar.className = "at-topbar";
        bar.innerHTML = '<button class="at-back" type="button" aria-label="Voltar">‹</button>' +
          '<span class="at-topbar-title"></span>';
        bar.querySelector(".at-topbar-title").textContent = h ? h.textContent : "";
        bar.querySelector(".at-back").addEventListener("click", function () {
          sfx.back(); closeSheet();
        });
        sheet.insertBefore(bar, sheet.firstChild);
      });
      /* R2: seções das Configurações nomeadas, sem despejo contínuo. */
      (function settingsSections() {
        var sheet = document.getElementById("atSheet-settings");
        if (!sheet) return;
        var marks = { "Música": "Som e cena", "Efeitos de impacto": "Impacto em batalha",
          "Relíquias de dificuldade · Capítulo II": "Dificuldade", "Carregar jogo": "Jornada" };
        sheet.querySelectorAll(".setting-row .s-name, .field-label").forEach(function (el) {
          var label = marks[el.textContent.trim()];
          if (!label) return;
          var host = el.closest(".setting-row") || el;
          var h = document.createElement("h3");
          h.className = "at-section"; h.textContent = label;
          host.parentNode.insertBefore(h, host);
        });
      })();

      var atMenuCursor = document.getElementById("atMenuCursor");
      function moveMenuCursor(btn) {
        if (!atMenuCursor || !btn) return;
        var y = btn.offsetTop + btn.offsetHeight / 2;
        atMenuCursor.style.transform = "translateY(" + y + "px) translateY(-50%)";
      }
      function setMenuActive(btn) {
        root.querySelectorAll(".menu-btn").forEach(function (b) {
          b.classList.toggle("at-active", b === btn);
        });
        moveMenuCursor(btn);
      }
      root.querySelectorAll("[data-open]").forEach(function (btn) {
        btn.addEventListener("mouseenter", function () { ensureAudio(); sfx.hover(); setMenuActive(btn); });
        btn.addEventListener("focus", function () { setMenuActive(btn); });
        btn.addEventListener("click", function () {
          ensureAudio(); sfx.select();
          btn.classList.add("pending");
          setTimeout(function () { btn.classList.remove("pending"); }, 420);
          var name = btn.dataset.open;
          if (name === "continue") renderContinue();
          if (name === "coop") emit("coop", {}); // cliente coop relê campanhas conhecidas
          showSheet(name);
        });
      });
      /* cursor inicial: Continuar se há save, senão Nova aventura.
         Link de convite (?convite=…) ou a flag legada ?coop=1 abrem
         direto a folha do Cooperativo, com o código já preenchido
         pelo cliente coop. */
      /* r98 (L7-5): título honesto — Continuar sem save válido
         nasce desabilitado com o motivo; build visível p/ playtest
         citável (hash curto do conteúdo, injetado pela build). */
      (function honestTitle() {
        var contBtn = root.querySelector('[data-open="continue"]');
        var saveOk = false;
        try { saveOk = readAutosave().ok; } catch (e) {}
        if (contBtn && !saveOk) {
          contBtn.disabled = true;
          contBtn.setAttribute("aria-disabled", "true");
          contBtn.innerHTML = "Continuar<small>sem jornada guardada</small>";
        }
        var buildEl = document.getElementById("atBuild");
        if (buildEl) {
          var b = window.__ALDENOR_BUILD__ || {};
          buildEl.textContent = "Aldenor · build " + (b.buildId || "dev") +
            (b.environment && b.environment !== "local" ? " · " + b.environment : "");
        }
      })();
      var coopDeepLink = /[?&](convite|coop)=/.test(window.location.search);
      var initialBtn = root.querySelector(
        '[data-open="' + (coopDeepLink ? "coop"
          : readAutosave().ok ? "continue" : "new") + '"]');
      setMenuActive(initialBtn);
      /* r105 (L12-7): foco real acompanha o cursor visual — teclado
         e leitor de tela começam onde o olho começa. */
      if (initialBtn && !coopDeepLink) {
        try { initialBtn.focus({ preventScroll: true }); } catch (e) {}
      }
      if (coopDeepLink) setTimeout(function () { showSheet("coop"); }, 420);
      window.addEventListener("resize", function () {
        moveMenuCursor(root.querySelector(".menu-btn.at-active"));
      });
      if (document.fonts && document.fonts.ready)
        document.fonts.ready.then(function () {
          moveMenuCursor(root.querySelector(".menu-btn.at-active"));
        });
      root.querySelectorAll("[data-close]").forEach(function (btn) {
        btn.addEventListener("click", function () { sfx.back(); closeSheet(); });
      });
      document.getElementById("atBackdrop").addEventListener("click", function () { sfx.back(); closeSheet(); });
      document.addEventListener("keydown", function (e) {
        if (!active) return; // setas/Escape voltam a ser só do jogo
        if (e.key === "Escape" && openSheet) { sfx.back(); closeSheet(); }
        if (!openSheet && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          var btns = Array.prototype.slice.call(root.querySelectorAll(".menu-btn"));
          var idx = btns.indexOf(document.activeElement);
          var next = e.key === "ArrowDown"
            ? btns[(idx + 1) % btns.length]
            : btns[(idx - 1 + btns.length) % btns.length];
          next.focus(); e.preventDefault();
        }
      });

      /* ---------- Transição cinematográfica ---------- */
      function cinematic(eyebrow, title, text, action) {
        if (document.activeElement && document.activeElement.classList)
          document.activeElement.classList.add("pending");
        sfx.fanfare();
        closeSheet();
        var veil = document.getElementById("atFadeVeil");
        var chapter = document.getElementById("atChapter");
        veil.classList.add("on");
        setTimeout(function () {
          var handled = false;
          try { handled = action && action() === true; } catch (err) { handled = false; }
          if (handled) { veil.classList.remove("on"); return; }
          document.getElementById("atChapterEyebrow").textContent = eyebrow;
          document.getElementById("atChapterTitle").textContent = title;
          document.getElementById("atChapterText").textContent = text;
          chapter.hidden = false;
          requestAnimationFrame(function () { chapter.classList.add("on"); });
        }, 950);
      }
      document.getElementById("atBtnChapterBack").addEventListener("click", function () {
        sfx.back();
        var chapter = document.getElementById("atChapter");
        chapter.classList.remove("on");
        setTimeout(function () { chapter.hidden = true; }, 1150);
        setTimeout(function () { document.getElementById("atFadeVeil").classList.remove("on"); }, 350);
        root.querySelectorAll(".pending").forEach(function (b) { b.classList.remove("pending"); });
      });

      /* ---------- Continuar ---------- */
      var currentSave = null;
      function renderContinue() {
        var body = document.getElementById("atContinueBody");
        var atBtnResume = document.getElementById("atBtnResume");
        var atBtnGoNew = document.getElementById("atBtnGoNew");
        var r = readAutosave();
        currentSave = r.ok ? r : null;
        atBtnResume.hidden = !r.ok;
        atBtnGoNew.hidden = !!r.ok;
        if (r.ok) {
          var p = r.payload;
          body.innerHTML =
            '<div class="save-card">' +
              '<canvas id="atContinueKael" width="48" height="64" aria-hidden="true"></canvas>' +
              '<dl class="save-grid">' +
                "<dt>Herói</dt><dd></dd>" +
                "<dt>Nível</dt><dd></dd>" +
                "<dt>Região</dt><dd></dd>" +
                "<dt>Ouro</dt><dd></dd>" +
                (r.savedAt ? "<dt>Salvo em</dt><dd></dd>" : "") +
              "</dl></div>";
          var dds = body.querySelectorAll("dd");
          dds[0].textContent = cleanName(p.name);
          dds[1].textContent = p.lvl;
          dds[2].textContent = regionLabel(p);
          dds[3].textContent = p.gold;
          if (r.savedAt) dds[4].textContent = fmtSaveDate(r.savedAt);
          drawKael(document.getElementById("atContinueKael"), 1.2, p.appearance);
        } else if (r.empty) {
          body.innerHTML =
            '<div class="empty-sigil" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 17.5 6.5"/><path d="m14 4 6 6"/><path d="m5 15-2 4 4-2"/></svg></div>' +
            '<p class="center">Nenhuma jornada guardada neste navegador ainda.<br />A Lâmina do Amanhecer aguarda um herói.</p>';
        } else {
          body.innerHTML =
            '<div class="empty-sigil" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 17.5 6.5"/><path d="m14 4 6 6"/><path d="m5 15-2 4 4-2"/></svg></div>' +
            '<p class="center"></p>';
          body.querySelector("p").textContent = r.error;
        }
      }
      document.getElementById("atBtnGoNew").addEventListener("click", function () {
        sfx.select(); showSheet("new");
      });
      document.getElementById("atBtnResume").addEventListener("click", function () {
        if (!currentSave) return;
        var payload = JSON.parse(JSON.stringify(currentSave.payload));
        var meta = { savedAt: currentSave.savedAt, summary: saveSummary(payload, currentSave.savedAt) };
        emit("continue", { payload: payload, meta: meta });
        cinematic("A JORNADA CONTINUA", regionLabel(payload),
          cleanName(payload.name) + ", nível " + payload.lvl + " — o reino lembra dos seus feitos.",
          function () { return handlers.onContinue && handlers.onContinue(payload, meta); });
      });

      /* ---------- Criação de personagem (aparência) ----------
         Fundamento: aparência é o eixo de identificação do herói e
         fica separada da classe (escolhida depois, com o Ancião) e
         de qualquer atributo. Poucas opções por linha, prévia ao
         vivo grande + sprite real do jogo, aleatório como saída
         rápida e o visual clássico como padrão reversível. Só os
         índices são guardados no save. */
      var AP = window.AldenorAppearance;
      var appearance = AP.sanitize(null);
      var CREATOR_ROWS = [
        { key: "hairStyle", label: "Cabelo", options: AP.HAIR_STYLES },
        { key: "hairColor", label: "Cor do cabelo", colors: AP.HAIR_COLORS },
        { key: "skin", label: "Pele", colors: AP.SKIN_TONES },
        { key: "outfit", label: "Traje", options: AP.OUTFITS },
        { key: "outfitColor", label: "Cor do traje", colors: AP.OUTFIT_COLORS },
        { key: "eyeColor", label: "Olhos", colors: AP.EYE_COLORS },
        { key: "accessory", label: "Acessório", options: AP.ACCESSORIES }
      ];
      var appearanceRowsEl = document.getElementById("atAppearanceRows");
      CREATOR_ROWS.forEach(function (row) {
        var div = document.createElement("div");
        div.className = "app-row";
        var html = '<span class="app-label" id="atAppLabel-' + row.key + '">' + row.label + "</span>";
        if (row.options) {
          html += '<div class="app-cycle" role="group" aria-labelledby="atAppLabel-' + row.key + '">' +
            '<button class="cyc-btn" type="button" data-key="' + row.key + '" data-dir="-1" aria-label="' + row.label + ' anterior">◀</button>' +
            '<span class="cyc-val" data-val="' + row.key + '"></span>' +
            '<button class="cyc-btn" type="button" data-key="' + row.key + '" data-dir="1" aria-label="' + row.label + ' seguinte">▶</button></div>';
        } else {
          html += '<div class="app-swatches" role="group" aria-labelledby="atAppLabel-' + row.key + '">' +
            row.colors.map(function (color, idx) {
              return '<button class="swatch" type="button" data-key="' + row.key + '" data-idx="' + idx +
                '" style="background:' + color.main + '" aria-label="' + row.label + ": " + color.name +
                '" aria-pressed="false" title="' + color.name + '"></button>';
            }).join("") + "</div>";
        }
        div.innerHTML = html;
        appearanceRowsEl.appendChild(div);
      });
      function updateCreator() {
        appearance = AP.sanitize(appearance);
        CREATOR_ROWS.forEach(function (row) {
          if (row.options) {
            var val = appearanceRowsEl.querySelector('[data-val="' + row.key + '"]');
            if (val) val.textContent = row.options[appearance[row.key]];
          }
        });
        appearanceRowsEl.querySelectorAll(".swatch").forEach(function (btn) {
          var selected = appearance[btn.dataset.key] === parseInt(btn.dataset.idx, 10);
          btn.classList.toggle("selected", selected);
          btn.setAttribute("aria-pressed", selected ? "true" : "false");
        });
        document.getElementById("atLookSummary").textContent = AP.describe(appearance);
        var tNow = performance.now() / 1000;
        drawKael(atKaelCanvas, tNow, appearance);
        drawMiniPreview(tNow, appearance);
      }
      appearanceRowsEl.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("button") : null;
        if (!btn || !btn.dataset.key) return;
        ensureAudio(); sfx.hover();
        if (btn.dataset.dir) {
          var limit = AP.LIMITS[btn.dataset.key];
          appearance[btn.dataset.key] =
            (appearance[btn.dataset.key] + parseInt(btn.dataset.dir, 10) + limit) % limit;
        } else {
          appearance[btn.dataset.key] = parseInt(btn.dataset.idx, 10);
        }
        updateCreator();
      });
      document.getElementById("atBtnRandom").addEventListener("click", function () {
        ensureAudio(); sfx.select();
        appearance = AP.random(); /* só a aparência: nome e dificuldade ficam */
        updateCreator();
      });
      document.getElementById("atBtnClassic").addEventListener("click", function () {
        ensureAudio(); sfx.select();
        appearance = AP.sanitize(null);
        updateCreator();
      });
      updateCreator();

      /* ---------- Nova aventura ---------- */
      var DIFF_DESC = {
        facil: "Fácil — para a primeira lenda: monstros mais fracos, a história no seu ritmo.",
        normal: "Normal — como Aldenor pede: monstros na força prevista para cada nível.",
        dificil: "Difícil — monstros mais fortes e golpes mais pesados. Traga poções."
      };
      function syncDiff() {
        var checked = root.querySelector('input[name="at-diff"]:checked');
        document.getElementById("atDiffDesc").textContent = DIFF_DESC[checked ? checked.value : "normal"];
      }
      root.querySelectorAll('input[name="at-diff"]').forEach(function (radio) {
        radio.addEventListener("change", function () { sfx.hover(); syncDiff(); });
      });
      syncDiff();
      /* Relíquias de dificuldade (Fase 5): seleção compartilhada
         entre Nova aventura e Configurações; entra na campanha nova
         e pode ser mudada em Ajustes durante o jogo. */
      var desafioSel = { preset: "aventura",
        reliquias: { vigor: false, semPocoes: false, semFuga: false }, aperto: false };
      function syncDesafioControls() {
        root.querySelectorAll('input[name^="at-preset-"]').forEach(function (radio) {
          radio.checked = radio.value === desafioSel.preset;
        });
        root.querySelectorAll("[data-rel]").forEach(function (btn) {
          var key = btn.getAttribute("data-rel");
          var on = key === "aperto" ? desafioSel.aperto : desafioSel.reliquias[key];
          btn.setAttribute("aria-checked", on ? "true" : "false");
        });
      }
      root.querySelectorAll('input[name^="at-preset-"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
          desafioSel.preset = radio.value; // toggles individuais conservados
          sfx.hover(); syncDesafioControls();
        });
      });
      root.querySelectorAll("[data-rel]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-rel");
          if (key === "aperto") desafioSel.aperto = !desafioSel.aperto;
          else desafioSel.reliquias[key] = !desafioSel.reliquias[key];
          ensureAudio(); sfx.select(); syncDesafioControls();
        });
      });
      syncDesafioControls();
      document.getElementById("atBtnStartNew").addEventListener("click", function () {
        /* r151: com autosave, confirma nomeando herói/nível/data;
           slot livre guarda a jornada antiga (mesmo envelope v4);
           sem slot, avisa a substituição. Cancelar não grava nada. */
        var ra151 = readAutosave();
        if (ra151.ok) {
          var livre = -1;
          try { for (var i151 = 0; i151 < 3; i151++)
            if (!window.localStorage.getItem("aldenor.slot." + (i151 + 1))) { livre = i151; break; } } catch (e) {}
          var msg151 = "Começar uma nova aventura? A jornada de " +
            saveSummary(ra151.payload, ra151.savedAt) + " " +
            (livre >= 0 ? "será guardada no slot " + (livre + 1) + " antes de o autosave ser substituído."
                        : "será substituída no autosave (os 3 slots estão ocupados).");
          if (!window.confirm(msg151)) return;
          if (livre >= 0) { try {
            window.localStorage.setItem("aldenor.slot." + (livre + 1),
              window.localStorage.getItem("aldenor.autosave.v3"));
          } catch (e) {} }
        }
        var name = cleanName(document.getElementById("atHeroName").value);
        var checked = root.querySelector('input[name="at-diff"]:checked');
        var difficulty = checked ? checked.value : "normal";
        var detail = { name: name, difficulty: difficulty, appearance: AP.sanitize(appearance),
          desafio: JSON.parse(JSON.stringify(desafioSel)) };
        emit("new-game", detail);
        cinematic("CAPÍTULO I", "Pedraverde",
          "O dragão negro Malachar roubou a Lâmina do Amanhecer. " + name +
          ", cavaleiro de Pedraverde, é a única esperança do reino.",
          function () { return handlers.onNewGame && handlers.onNewGame(detail); });
      });

      /* ---------- Carregar jogo ---------- */
      var loadState = { ok: false };
      var codeInput = document.getElementById("atSaveCode");
      var atLoadStatus = document.getElementById("atLoadStatus");
      var atBtnLoadConfirm = document.getElementById("atBtnLoadConfirm");
      function validateLoadInput() {
        var code = codeInput.value.trim();
        if (!code) {
          loadState = { ok: false };
          atLoadStatus.textContent = "";
          atLoadStatus.className = "load-status";
          atBtnLoadConfirm.disabled = true;
          return;
        }
        var res = decodeSave(code);
        if (res.ok) {
          loadState = res;
          atLoadStatus.textContent = (res.fromVersion === 2 ? "Save antigo (v2) válido — será migrado. "
            : res.fromVersion === 3 ? "Save v3 válido, checksum confere — será migrado para v4. "
            : "Save v4 válido, checksum confere. ") +
            saveSummary(res.payload);
          atLoadStatus.className = "load-status ok";
          atBtnLoadConfirm.disabled = false;
        } else {
          loadState = { ok: false };
          atLoadStatus.textContent = res.error;
          atLoadStatus.className = "load-status err";
          atBtnLoadConfirm.disabled = true;
        }
      }
      var loadDebounce = null;
      codeInput.addEventListener("input", function () {
        clearTimeout(loadDebounce);
        loadDebounce = setTimeout(validateLoadInput, 220);
      });
      document.getElementById("atSaveFile").addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          codeInput.value = String(reader.result || "").trim();
          validateLoadInput();
          if (loadState.ok) sfx.select(); else sfx.error();
        };
        reader.onerror = function () {
          atLoadStatus.textContent = "Não foi possível ler o arquivo. Tente colar o código diretamente.";
          atLoadStatus.className = "load-status err";
          sfx.error();
        };
        reader.readAsText(file);
        e.target.value = "";
      });
      atBtnLoadConfirm.addEventListener("click", function () {
        if (!loadState.ok) { sfx.error(); return; }
        var payload = JSON.parse(JSON.stringify(loadState.payload));
        var meta = { migrated: !!loadState.migrated, fromVersion: loadState.fromVersion || 4, summary: saveSummary(payload) };
        emit("load-game", { payload: payload, meta: meta });
        cinematic("A JORNADA CONTINUA", regionLabel(payload),
          cleanName(payload.name) + ", nível " + payload.lvl + " — bem-vindo de volta a Aldenor.",
          function () { return handlers.onLoadGame && handlers.onLoadGame(payload, meta); });
      });

      /* ---------- Configurações ---------- */
      function applySettings() {
        syncSceneLoop();
        if (musicGain) musicGain.gain.value = settings.musicVolume * 0.5;
        if (sfxGain) sfxGain.gain.value = settings.sfxVolume * 0.6;
        if (settings.musicVolume > 0 && AC && !musicTimer) startMusic();
        emit("settings", Object.assign({}, settings));
        if (handlers.onSettings) handlers.onSettings(Object.assign({}, settings));
      }
      var atVolMusic = document.getElementById("atVolMusic");
      var atVolSfx = document.getElementById("atVolSfx");
      atVolMusic.addEventListener("input", function () {
        settings.musicVolume = atVolMusic.value / 100;
        ensureAudio(); applySettings();
      });
      atVolSfx.addEventListener("input", function () {
        settings.sfxVolume = atVolSfx.value / 100;
        ensureAudio(); applySettings();
      });
      atVolSfx.addEventListener("change", function () { sfx.select(); });
      function bindToggle(id, key) {
        var el = document.getElementById(id);
        el.setAttribute("aria-checked", settings[key] ? "true" : "false");
        el.addEventListener("click", function () {
          settings[key] = !settings[key];
          el.setAttribute("aria-checked", settings[key] ? "true" : "false");
          if (key === "reduceMotion") {
            try {
              window.localStorage.setItem("aldenor.a11y.motion",
                settings.reduceMotion ? "1" : "0");
            } catch (e) {}
            syncSceneLoop();
          }
          ensureAudio(); sfx.select(); applySettings();
        });
      }
      bindToggle("atTglMotion", "reduceMotion");
      bindToggle("atTglAtmos", "atmosphere");
      /* Desativar aperto cronometrado: preferência de
         acessibilidade neste navegador, fora do save. */
      try {
        settings.semCronometro =
          window.localStorage.getItem("aldenor.a11y.aperto") === "1";
      } catch (e) { settings.semCronometro = false; }
      var atTglAperto = document.getElementById("atTglAperto");
      if (atTglAperto) {
        atTglAperto.setAttribute("aria-checked",
          settings.semCronometro ? "true" : "false");
        atTglAperto.addEventListener("click", function () {
          settings.semCronometro = !settings.semCronometro;
          atTglAperto.setAttribute("aria-checked",
            settings.semCronometro ? "true" : "false");
          try {
            window.localStorage.setItem("aldenor.a11y.aperto",
              settings.semCronometro ? "1" : "0");
          } catch (e) {}
          ensureAudio(); sfx.select(); applySettings();
        });
      }

      /* ---------- API pública de integração ---------- */
      function syncSettingsControls() {
        document.getElementById("atVolMusic").value = Math.round(settings.musicVolume * 100);
        document.getElementById("atVolSfx").value = Math.round(settings.sfxVolume * 100);
        document.getElementById("atTglMotion").setAttribute("aria-checked", settings.reduceMotion ? "true" : "false");
        document.getElementById("atTglAtmos").setAttribute("aria-checked", settings.atmosphere ? "true" : "false");
      }
      function setActive(v) {
        active = !!v;
        root.hidden = !active;
        /* r34: tela inicial inativa fora da ordem de Tab e sem
           foco preso em botão invisível (auditoria de foco). */
        try { root.inert = !active; } catch (e) {}
        if (!active && root.contains(document.activeElement))
          document.activeElement.blur();
        if (!active) {
          closeSheet(true);
          syncSceneLoop(); // cancela o rAF do cenário
          if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
          if (AC && musicGain) { // a fanfarra respira e o tema cede à trilha do jogo
            try {
              var t = AC.currentTime;
              musicGain.gain.cancelScheduledValues(t);
              musicGain.gain.setValueAtTime(musicGain.gain.value, t);
              musicGain.gain.linearRampToValueAtTime(0.0001, t + 0.8);
            } catch (e) {}
            setTimeout(function () { if (!active && AC) AC.suspend(); }, 950);
          }
        } else {
          if (AC && musicGain) {
            musicGain.gain.cancelScheduledValues(AC.currentTime);
            musicGain.gain.setValueAtTime(settings.musicVolume * 0.5, AC.currentTime);
            if (settings.musicVolume > 0) startMusic();
          }
          resizeScene();
          syncSceneLoop();
          moveMenuCursor(root.querySelector(".menu-btn.at-active"));
        }
      }
      window.AldenorTitle = {
        version: "1.1.0",
        configure: function (opts) {
          handlers = opts || {};
          if (handlers.settings) { // valores reais do jogo, sem emitir de volta
            var s0 = handlers.settings;
            if (typeof s0.musicVolume === "number") settings.musicVolume = Math.max(0, Math.min(1, s0.musicVolume));
            if (typeof s0.sfxVolume === "number") settings.sfxVolume = Math.max(0, Math.min(1, s0.sfxVolume));
            if (typeof s0.reduceMotion === "boolean") settings.reduceMotion = s0.reduceMotion;
            if (typeof s0.atmosphere === "boolean") settings.atmosphere = s0.atmosphere;
            syncSettingsControls();
            syncSceneLoop();
          }
        },
        open: showSheet,
        close: function () { closeSheet(); },
        setActive: setActive,
        isActive: function () { return active; },
        getSettings: function () { return Object.assign({}, settings); },
        getAppearance: function () { return AP.sanitize(appearance); },
        readAutosave: readAutosave,
        decodeSave: decodeSave,
        perf: function () {
          if (!sceneWorkN) return null;
          var a = Array.prototype.slice.call(sceneWork, 0, sceneWorkN)
            .sort(function (x, y) { return x - y; });
          var sum = 0; for (var i = 0; i < sceneWorkN; i++) sum += a[i];
          return { avg: sum / sceneWorkN, p95: a[Math.min(sceneWorkN - 1, Math.floor(0.95 * sceneWorkN))] };
        }
      };
    
    })();
    