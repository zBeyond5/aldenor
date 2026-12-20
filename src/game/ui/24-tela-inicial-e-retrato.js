    /* ---------- Início / fim: tela inicial integrada ----------
       O módulo da tela inicial (window.AldenorTitle) só apresenta e
       valida; quem entra no jogo é este bloco, pelos mecanismos de
       sempre: Continuar relê e revalida o autosave real
       (aldenor.autosave.v3) antes de aplicar; Nova aventura usa
       nome/dificuldade escolhidos; Carregar aplica o payload já
       validado (v4/v3 com CRC32 ou legado v2, com a validação completa
       do jogo via validateSave); Configurações escreve nas
       preferências reais (volumes e reduzir movimento). */
    function enterGameFromTitle() {
      if (window.AldenorTitle) window.AldenorTitle.setActive(false);
      document.getElementById("gameUI").hidden = false;
      resizeCanvas(true); snapCamera(); // palco recém-aberto: layout + câmera encaixada
    }
    function backToTitle() {
      document.getElementById("gameUI").hidden = true;
      S.mode = "title";
      if (window.AldenorTitle) window.AldenorTitle.setActive(true);
    }
    if (window.AldenorTitle) {
      window.AldenorTitle.configure({
        settings: {
          musicVolume: soundOn ? audioVols.music * audioVols.master : 0, // leva154 titulo nao fura mudo/master
          sfxVolume: soundOn ? audioVols.sfx * audioVols.master : 0,
          reduceMotion: prefReduceMotion,
          atmosphere: true
        },
        validateSave: validatePayload,
        regionLabel: function (p) { return locLabel(p.mapId, p.px, p.py); },
        onContinue: function (payload, meta) {
          var r = readAutosave(); // valida de novo, na hora, o autosave real
          if (!r.ok) return false;
          enterGameFromTitle();
          try {
            var rescuedAuto = applySave(JSON.parse(JSON.stringify(r.payload)));
            lastValidSnapshot = snapshot();
            S.msg = "Save automático carregado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ")." +
              (rescuedAuto ? " " + SAVE_RESCUE_MSG : "");
            try { /* r158/L76-2: rollback avisado, não silencioso */
              var rb = window.localStorage.getItem("aldenor.rollback.aviso");
              if (rb) { window.localStorage.removeItem("aldenor.rollback.aviso");
                S.msg += " A sessão anterior fechou no meio de " +
                  (rb === "batalha" ? "uma batalha" : "uma conversa") +
                  ": você voltou ao último ponto seguro, e o que foi gasto nela foi devolvido."; }
            } catch (e) {}
            updateHUD(); renderPanel();
          } catch (err) {
            backToTitle(); // nada foi apagado do progresso guardado
          }
          return true;
        },
        onNewGame: function (detail) {
          newGame();
          S.name = cleanName(detail && detail.name);
          S.diff = detail && ["facil", "normal", "dificil"].indexOf(detail.difficulty) >= 0
            ? detail.difficulty : "normal";
          if (detail && detail.desafio && typeof detail.desafio === "object")
            S.desafio = JSON.parse(JSON.stringify(detail.desafio));
          ensureDesafioState();
          S.appearance = window.AldenorAppearance.sanitize(detail && detail.appearance);
          enterGameFromTitle();
          S.mode = "explore";
          snapCamera();
          startDialog(["intro.1", "intro.2"]);
          updateHUD();
          scheduleAutosave(); // personagem criado grava ao fim da intro (fronteira segura)
          return true;
        },
        onLoadGame: function (payload, meta) {
          var val = validatePayload(payload); // defesa em profundidade
          if (!val.ok) return false;
          enterGameFromTitle();
          try {
            var rescuedTitle = applySave(JSON.parse(JSON.stringify(payload)));
            lastValidSnapshot = snapshot();
            S.msg = (meta && meta.fromVersion === 2
              ? "Save antigo (formato v2) detectado, validado e migrado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + "). Ao exportar de novo, o código já sai no formato v4."
              : meta && meta.fromVersion === 3
              ? "Save v3 verificado (checksum confere) e migrado para o formato v4. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ")."
              : "Save v4 verificado (checksum confere) e carregado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ").") +
              (rescuedTitle ? " " + SAVE_RESCUE_MSG : "");
            updateHUD(); renderPanel();
          } catch (err) {
            backToTitle();
          }
          return true;
        },
        onSettings: function (s) {
          if (!s) return;
          if (typeof s.musicVolume === "number") setBusVolume("music", s.musicVolume);
          if (typeof s.sfxVolume === "number") {
            setBusVolume("sfx", s.sfxVolume);
            setBusVolume("ui", s.sfxVolume);
          }
          if (typeof s.reduceMotion === "boolean" && s.reduceMotion !== prefReduceMotion)
            setReduceMotion(s.reduceMotion);
          if (typeof s.semCronometro === "boolean" &&
              s.semCronometro !== prefSemCronometro)
            setSemCronometro(s.semCronometro);
        }
      });
    }
    /* Fase 3: os 12 interruptores de impacto também vivem em
       Configurações da tela inicial, ligados às mesmas preferências
       dos Ajustes do jogo. */
    (function bindTitleJuiceToggles() {
      var btns = document.querySelectorAll("[data-juice]");
      function refresh() {
        btns.forEach(function (btn) {
          btn.setAttribute("aria-checked",
            juicePrefs[btn.getAttribute("data-juice")] ? "true" : "false");
        });
      }
      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-juice");
          setJuicePref(key, !juicePrefs[key]);
          refresh();
        });
      });
      var openBtn = document.querySelector('[data-open="settings"]');
      if (openBtn) openBtn.addEventListener("click", refresh);
      refresh();
    })();
    /* Traçado dourado também em Configurações da tela inicial,
       ligado à mesma preferência dos Ajustes do jogo. */
    (function bindTitleGuideToggle() {
      var btn = document.getElementById("atTglGuide");
      if (!btn) return;
      function refreshGuide() {
        btn.setAttribute("aria-checked", prefGuideTrail ? "true" : "false");
      }
      btn.addEventListener("click", function () {
        setGuideTrail(!prefGuideTrail);
        refreshGuide();
      });
      var openBtn = document.querySelector('[data-open="settings"]');
      if (openBtn) openBtn.addEventListener("click", refreshGuide);
      refreshGuide();
    })();
    (function bindTitlePixelLight() {
      var btn = document.getElementById("atTglPixelLight");
      if (!btn) return;
      function refresh() {
        btn.setAttribute("aria-checked", prefPixelLight ? "true" : "false");
      }
      btn.addEventListener("click", function () {
        setPixelLight(!prefPixelLight);
        refresh();
      });
      var openBtn = document.querySelector('[data-open="settings"]');
      if (openBtn) openBtn.addEventListener("click", refresh);
      refresh();
    })();
    document.getElementById("btnMenu").addEventListener("click", function () { dispatchAction("menu"); });
    document.getElementById("btnMapExpand").addEventListener("click", function () {
      mapUserSet = true;
      minimapState.expanded = !minimapState.expanded;
      if (minimapState.expanded) minimapState.collapsed = false;
      var w = document.getElementById("minimapWrap");
      w.classList.toggle("expanded", minimapState.expanded);
      w.classList.toggle("collapsed", minimapState.collapsed);
      this.setAttribute("aria-pressed", minimapState.expanded ? "true" : "false");
      document.getElementById("btnMapToggle").setAttribute("aria-expanded", minimapState.collapsed ? "false" : "true");
      var arrow = document.querySelector("#btnMapToggle .map-arrow");
      if (arrow) arrow.textContent = minimapState.collapsed ? "▸" : "▾";
      if (!minimapState.collapsed) panelFx("#7FB8C9", w.querySelector(".minimap-card") || w, true); //422 abrir mapa
      drawMinimap();
    });
    document.getElementById("btnMapToggle").addEventListener("click", function () {
      mapUserSet = true;
      if (isPortrait()) {
        setPortraitPanel(portraitPanelOpen === "minimap" ? "" : "minimap");
        return;
      }
      minimapState.collapsed = !minimapState.collapsed;
      var w = document.getElementById("minimapWrap");
      w.classList.toggle("collapsed", minimapState.collapsed);
      this.setAttribute("aria-expanded", minimapState.collapsed ? "false" : "true");
      var arrow2 = this.querySelector(".map-arrow");
      if (arrow2) arrow2.textContent = minimapState.collapsed ? "▸" : "▾";
      if (!minimapState.collapsed) { panelFx("#7FB8C9", w.querySelector(".minimap-card") || w, true); drawMinimap(); }
    });
    document.getElementById("btnContinue").addEventListener("click", function () {
      var kindCont = document.getElementById("endScreen").dataset.kind;
      document.getElementById("endScreen").hidden = true;
      if (kindCont === "cap2") {
        document.getElementById("panel").style.display = "";
        document.getElementById("controls").style.display = "";
        S.mode = "explore"; S.grace = 5; S.msg = FECHAMENTO_HOOK;
        updateHUD(); renderPanel(); scheduleAutosave();
        return;
      }
      document.getElementById("panel").style.display = "";
      document.getElementById("controls").style.display = "";
      S.mode = "explore"; S.grace = 5;
      S.msg = ceremonyDone()
        ? "Aldenor está a salvo — " + CLASS_CEREMONY[S.player.class].questShort + ". " + costaHint()
        : "Malachar caiu! Volte a Pedraverde e fale com Eldrin — a estrada ao sul leva à vila.";
      updateHUD(); renderPanel();
      scheduleAutosave();
    });
    document.getElementById("btnEnd").addEventListener("click", function () {
      var kind = document.getElementById("endScreen").dataset.kind;
      if (kind === "cap2") {
        var btnNg = document.getElementById("btnEnd");
        if (!endCap2.confirm) {
          endCap2.confirm = true;
          btnNg.textContent = "Confirmar novo jogo+";
          return;
        }
        if (endCap2.coop) {
          btnNg.disabled = true;
          btnNg.textContent = "AGUARDANDO SEU COMPANHEIRO CONFIRMAR…";
          if (typeof coopNgPlusRequest === "function") coopNgPlusRequest();
          return;
        }
        var ngResCap2 = commitNgPlus();
        if (!ngResCap2.ok) {
          endCap2.confirm = false;
          btnNg.textContent = "Novo jogo+ — tier " + (ngPlusTier() + 1);
          document.getElementById("endText").textContent += " " +
            (ngResCap2.error || "Não foi possível iniciar o Novo Jogo+.");
          return;
        }
        document.getElementById("endScreen").hidden = true;
        document.getElementById("panel").style.display = "";
        document.getElementById("controls").style.display = "";
        updateHUD(); renderPanel();
        return;
      }
      document.getElementById("endScreen").hidden = true;
      document.getElementById("panel").style.display = "";
      document.getElementById("controls").style.display = "";
      if (kind === "vitoria") {
        /* Fase 7: o reinício legado pós-Malachar saiu — o Novo
           Jogo+ em tiers vive no menu de campanha, após Dois de
           três, preservando o personagem. Aqui só se continua. */
        S.mode = "explore"; S.grace = 5;
        S.msg = ceremonyDone()
          ? "Aldenor está a salvo — " + CLASS_CEREMONY[S.player.class].questShort + ". " + costaHint()
          : "Malachar caiu! Volte a Pedraverde e fale com Eldrin — a estrada ao sul leva à vila.";
        snapCamera();
        scheduleAutosave();
      } else {
        S.gold = Math.max(0, S.gold - 10);
        S.hp = effMaxHp(); S.mp = effMaxMp();
        S.mapId = "vila";
        S.px = 5; S.py = 17; S.dir = "up"; // r155 S.grace = 5;
        S.mode = "explore";
        snapCamera(); // renascimento: câmera encaixada na vila, sem panorâmica
        S.msg = "Você acordou na vila, cuidado pela Mira. HP e MP restaurados — a floresta continua lá fora.";
        tryAutosave(); // fronteira segura (Etapa 1c): entrou em Pedraverde ao renascer
      }
      updateHUD(); renderPanel();
    });

    /* Retrato: minimapa recolhido por padrão (botão discreto expande)
       e objetivo em uma linha que expande ao toque, sem empurrar nada. */
    function syncPortraitMinimapDefault() {
      if (!(portraitMq && portraitMq.matches) || mapUserSet || minimapState.collapsed) return;
      minimapState.collapsed = true;
      var w = document.getElementById("minimapWrap");
      if (w) w.classList.add("collapsed");
      var t = document.getElementById("btnMapToggle");
      if (t) {
        t.setAttribute("aria-expanded", "false");
        var arrow3 = t.querySelector(".map-arrow");
        if (arrow3) arrow3.textContent = "▸";
      }
    }
    syncPortraitMinimapDefault();
    try { window.addEventListener("resize", syncPortraitMinimapDefault); } catch (e) {}
    var objChip = document.getElementById("objectiveChip");
    if (objChip) {
      var toggleObjChip = function () {
        if (!isPortrait()) return;
        setPortraitPanel(portraitPanelOpen === "objective" ? "" : "objective");
      };
      objChip.addEventListener("click", toggleObjChip);
      objChip.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleObjChip(); }
      });
    }

    /* ============================================================
       REFINAMENTO MOBILE EM RETRATO — camada de apresentação
       Só retrato ≤759px. Painéis opcionais (detalhe do objetivo,
       minimapa, mochila rápida) mutuamente exclusivos; mensagens
       viram toasts temporários (máx. 2, saída após 3,2 s, fila
       quando não cabem sem tocar a caixa protegida de Kael);
       joystick translúcido de 8 setores ou direcional (escolha em
       Configurações, guardada neste navegador como as demais
       preferências de apresentação); ação contextual derivada do
       mesmo resolvedor de interações do botão A. Nenhuma regra,
       sistema, história ou conteúdo muda aqui.
       ============================================================ */
    var portraitPanelOpen = ""; // "" | "objective" | "minimap" | "quick"
    var inputModePref = "joystick";
    try {
      if (window.localStorage.getItem("aldenor.entrada") === "dpad") inputModePref = "dpad";
    } catch (e) { /* sem armazenamento: joystick nesta sessão */ }
    var joy = { pointerId: null, dx: 0, dy: 0, alt: false };
    var lastMsgToast = { text: "", at: 0 };
    var toastQueue = [];
    var portraitMetricsCache = { w: 0, h: 0, safeT: 0, safeR: 0, safeB: 0, safeL: 0, portrait: false };
    function isPortrait() { return !!(portraitMq && portraitMq.matches); }
    function measurePortraitMetrics() {
      var w = (typeof window !== "undefined" && window.innerWidth) || 0;
      var h = (typeof window !== "undefined" && window.innerHeight) || 0;
      if (portraitMetricsCache.w === w && portraitMetricsCache.h === h) return portraitMetricsCache;
      var probe = document.getElementById("safeProbe");
      var st = probe ? window.getComputedStyle(probe) : null;
      function px(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
      portraitMetricsCache = {
        w: w, h: h, portrait: isPortrait(),
        safeT: st ? px(st.paddingTop) : 0, safeR: st ? px(st.paddingRight) : 0,
        safeB: st ? px(st.paddingBottom) : 0, safeL: st ? px(st.paddingLeft) : 0
      };
      return portraitMetricsCache;
    }
    function portraitAnchorCss() {
      var m = measurePortraitMetrics();
      var usefulW = Math.max(1, m.w - m.safeL - m.safeR);
      var usefulH = Math.max(1, m.h - m.safeT - m.safeB);
      return {
        x: m.safeL + usefulW / 2,
        y: m.safeT + 310 + Math.max(0, usefulH - 506) / 2,
        usefulW: usefulW, usefulH: usefulH
      };
    }
    function kaelBoxCss() { // caixa protegida de 48×48 ao redor do sprite
      var a = portraitAnchorCss();
      return { left: a.x - 24, right: a.x + 24, top: a.y - 40, bottom: a.y + 8 };
    }
    function refreshObjectiveDetail() {
      if (typeof S === "undefined" || !S) return;
      var chip = document.getElementById("objectiveChip");
      var detail = document.getElementById("objectiveDetail");
      if (!chip || !detail) return;
      var label = objectiveTarget().label;
      chip.setAttribute("aria-label", "Objetivo atual: " + label + ". Toque para ver detalhes");
      var side = S.mapId === "vila" ? sideObjective() : null;
      var key = objectiveText() + "|" + (side ? side.label : "") + "|" + objectiveWhere();
      if (detail.dataset.key !== key) {
        detail.dataset.key = key;
        detail.textContent = objectiveText() + " " + objectiveWhere();
        if (side) {
          var span = document.createElement("span");
          span.className = "obj-side-line";
          span.textContent = "◇ " + side.label;
          detail.appendChild(span);
        }
        if (portraitPanelOpen === "objective") updateToastTop();
      }
    }
    function updateToastTop() {
      var top = 142; /* 09-hud: objetivo termina em 132 */
      if (portraitPanelOpen === "objective") {
        var detail = document.getElementById("objectiveDetail");
        if (detail && !detail.hidden) top = 144 + detail.offsetHeight;
      }
      document.documentElement.style.setProperty("--toast-top", top + "px");
    }
    function setPortraitPanel(name) {
      portraitPanelOpen = name || "";
      document.body.dataset.panel = portraitPanelOpen;
      var chip = document.getElementById("objectiveChip");
      var detail = document.getElementById("objectiveDetail");
      var wrap = document.getElementById("minimapWrap");
      var toggle = document.getElementById("btnMapToggle");
      var quick = document.getElementById("quickBag");
      var btnQuick = document.getElementById("btnQuick");
      if (chip) {
        chip.classList.toggle("obj-open", portraitPanelOpen === "objective");
        chip.setAttribute("aria-expanded", portraitPanelOpen === "objective" ? "true" : "false");
      }
      if (detail) detail.hidden = portraitPanelOpen !== "objective";
      if (portraitPanelOpen === "objective") refreshObjectiveDetail();
      if (isPortrait()) minimapState.collapsed = portraitPanelOpen !== "minimap";
      else if (portraitPanelOpen === "minimap") minimapState.collapsed = false;
      if (wrap) wrap.classList.toggle("collapsed", minimapState.collapsed);
      if (toggle) {
        toggle.setAttribute("aria-expanded", minimapState.collapsed ? "false" : "true");
        var arrow = toggle.querySelector(".map-arrow");
        if (arrow) arrow.textContent = minimapState.collapsed ? "▸" : "▾";
      }
      if (portraitPanelOpen === "minimap") drawMinimap();
      if (quick) quick.hidden = portraitPanelOpen !== "quick";
      if (btnQuick) btnQuick.setAttribute("aria-expanded", portraitPanelOpen === "quick" ? "true" : "false");
      if (portraitPanelOpen === "quick") buildQuickBag();
      updateToastTop();
      tryShowToasts();
    }
    /* Toasts de retrato: máx. 2 visíveis, terceiro substitui o mais
       antigo; quando o espaço até a caixa de Kael não comporta outro,
       a mensagem espera na fila (máx. 3) e entra ao liberar espaço. */
    function toastTopCss() {
      var top = 142; /* 09-hud: objetivo termina em 132 */
      if (portraitPanelOpen === "objective") {
        var detail = document.getElementById("objectiveDetail");
        if (detail && !detail.hidden) top = 144 + detail.offsetHeight;
      }
      return measurePortraitMetrics().safeT + top;
    }
    function toastFitCount() {
      if (typeof S === "undefined" || !S || S.mode !== "explore") return 2;
      var avail = kaelBoxCss().top - 4 - toastTopCss();
      return avail >= 82 ? 2 : avail >= 38 ? 1 : 0;
    }
    function removeToast(el) {
      if (el._timer) { clearTimeout(el._timer); el._timer = null; }
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    function dismissToast(el) {
      if (!el.parentNode) return;
      el.classList.add("out");
      setTimeout(function () { removeToast(el); tryShowToasts(); }, prefReduceMotion ? 0 : 160);
    }
    function portraitToast(text, kind) {
      var box = document.getElementById("toasts");
      if (!box) return;
      if (box.children.length >= 2 && toastFitCount() >= 2) removeToast(box.firstChild);
      toastQueue.push({ text: text, kind: kind });
      while (toastQueue.length > 6) toastQueue.shift();
      tryShowToasts();
    }
    function tryShowToasts() {
      if (!isPortrait() || S.mode !== "explore") return;
      var box = document.getElementById("toasts");
      if (!box) return;
      while (toastQueue.length && box.children.length < 2 &&
             box.children.length < toastFitCount()) {
        var item = toastQueue.shift();
        var el = document.createElement("div");
        el.className = "toast-card" + (item.kind === "info" ? " info" : "");
        var span = document.createElement("span");
        span.className = "toast-txt";
        span.textContent = item.text;
        el.appendChild(span);
        box.appendChild(el);
        if (typeof S !== "undefined" && S && S.mode === "explore" &&
            box.children.length > 1 &&
            el.getBoundingClientRect().bottom > kaelBoxCss().top - 4) {
          box.removeChild(el);
          toastQueue.unshift(item);
          break;
        }
        (function (toastEl) {
          toastEl._timer = setTimeout(function () { dismissToast(toastEl); }, toastDurationMs(item.text));
        })(el);
      }
    }
    /* Ação contextual: mesma ordem de prioridade de interact(),
       só leitura — o toque continua despachando interact(). */
    function interactTarget() {
      if (typeof S === "undefined" || !S || S.mode !== "explore") return null;
      var f = frontTile();
      function adj(o) { return Math.abs(o.x - S.px) + Math.abs(o.y - S.py) === 1 || (o.x === f.x && o.y === f.y); }
      if (S.mapId === "cripta") {
        if (!S.kingDead && adj(KING_POS)) return { verb: "Falar", label: "Falar com o Rei Esqueleto" };
        if (adj(CRYPT_CHEST)) return { verb: "Examinar", label: "Examinar o baú da cripta" };
        return null;
      }
      if (S.mapId === COSTA_MAP_ID) {
        for (var ci2 = 0; ci2 < COSTA_NPCS.length; ci2++) {
          var cn2 = COSTA_NPCS[ci2];
          if (cn2.x === f.x && cn2.y === f.y || adj(cn2))
            return { verb: "Falar", label: "Falar com " + cn2.name };
        }
        for (var eid in COSTA_ENCOUNTERS) {
          var ee = COSTA_ENCOUNTERS[eid];
          if ((ee.x === f.x && ee.y === f.y || adj(ee)) && costaEncounterActive(eid))
            return { verb: "Lutar", label: "Enfrentar " + tier2ById(ee.enemy).name };
        }
        for (var pid2 in COSTA_POINTS) {
          var pp = COSTA_POINTS[pid2];
          if (pp.x === f.x && pp.y === f.y || adj(pp))
            return { verb: "Examinar", label: "Examinar " + pp.label };
        }
        return null;
      }
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
        if (S.mapId === MINAS_MAP_ID)
          for (var ni2 = 0; ni2 < MINAS_NPCS.length; ni2++) {
            var mn2 = MINAS_NPCS[ni2];
            if (mn2.x === f.x && mn2.y === f.y || adj(mn2))
              return { verb: "Falar", label: "Falar com " + mn2.name };
          }
        for (var mid in MINAS_ENCOUNTERS) {
          var me2 = MINAS_ENCOUNTERS[mid];
          if (me2.map !== S.mapId || !minasEncounterActive(mid)) continue;
          var near2 = (me2.x === f.x && me2.y === f.y || adj(me2));
          if (!near2) for (var fj = 0; fj < me2.foes.length; fj++) {
            var fe2 = me2.foes[fj];
            if (fe2.x !== undefined && (fe2.x === f.x && fe2.y === f.y || adj(fe2))) near2 = true;
          }
          if (near2) return { verb: "Lutar", label: "Enfrentar " + tier2ById(me2.foes[0].enemy).name };
        }
        for (var mpid2 in MINAS_POINTS) {
          var mpt2 = MINAS_POINTS[mpid2];
          if (mpt2.map === S.mapId && (mpt2.x === f.x && mpt2.y === f.y || adj(mpt2)))
            return { verb: mpid2.indexOf("maca") === 0 ? "Descansar" : "Examinar",
                     label: (mpid2.indexOf("maca") === 0 ? "Descansar na " : "Examinar ") + mpt2.label };
        }
        if (tileAt(f.x, f.y) === "D") return { verb: "Abrir", label: "Abrir o portão" };
        return null;
      }
      if (adj(CRYPT_DOOR)) return { verb: "Examinar", label: "Examinar o mausoléu" };
      for (var mi = 0; mi < MUSHROOMS.length; mi++)
        if (!S.mushTaken[mi] && adj(MUSHROOMS[mi]))
          return { verb: "Coletar", label: "Coletar cogumelo brilhante" };
      var npc = null;
      for (var i = 0; i < NPCS.length; i++)
        if (NPCS[i].x === f.x && NPCS[i].y === f.y) { npc = NPCS[i]; break; }
      if (!npc)
        for (var j = 0; j < NPCS.length; j++)
          if (Math.abs(NPCS[j].x - S.px) + Math.abs(NPCS[j].y - S.py) === 1) { npc = NPCS[j]; break; }
      if (npc) return { verb: "Falar", label: "Falar com " + npc.name };
      if (adj(CHEST))
        return S.chestOpen ? { verb: "Examinar", label: "Examinar o baú" }
                           : { verb: "Abrir", label: "Abrir o baú" };
      for (var k = 0; k < HOUSES.length; k++) {
        var h = HOUSES[k];
        if (f.x === h.x + 1 && f.y === h.y + 1)
          return h.shop ? { verb: "Entrar", label: "Entrar na forja do Borin" }
                        : { verb: "Examinar", label: "Examinar a casa" };
      }
      var prop = villagePropAt(f); // r119 (L30-3): rótulo = despacho
      if (prop && PROP_TEXT[prop.kind])
        return { verb: "Examinar", label: "Examinar " + PROP_TEXT[prop.kind][0] };
      return null;
    }
    function syncActionButton() {
      var btn = document.getElementById("btnInteract");
      if (!btn) return;
      if (!isPortrait()) {
        btn.hidden = false;
        btn.removeAttribute("aria-label");
        return;
      }
      var t = interactTarget();
      if (t) {
        btn.hidden = false;
        var verb = document.getElementById("actVerb");
        if (verb && verb.textContent !== t.verb) verb.textContent = t.verb;
        btn.setAttribute("aria-label", t.label);
      } else {
        if (document.activeElement === btn) {
          var q = document.getElementById("btnQuick");
          if (q) q.focus({ preventScroll: true });
        }
        btn.hidden = true;
      }
    }
    /* Joystick fixo translúcido: alcance visual 30px, zona morta
       10px, 8 setores de 45°; captura do ponteiro e limpeza em
       liberação/cancelamento/perda de captura/blur/aba oculta. */
    function resetJoystick() {
      var el = document.getElementById("joystick");
      if (el && joy.pointerId !== null) {
        try { if (el.hasPointerCapture(joy.pointerId)) el.releasePointerCapture(joy.pointerId); } catch (e) {}
      }
      joy.pointerId = null; joy.dx = 0; joy.dy = 0;
      if (el) {
        el.removeAttribute("data-held");
        el.style.removeProperty("--stick-x");
        el.style.removeProperty("--stick-y");
      }
    }
    function setInputMode(mode) {
      inputModePref = mode === "dpad" ? "dpad" : "joystick";
      document.body.dataset.input = inputModePref;
      try { window.localStorage.setItem("aldenor.entrada", inputModePref); } catch (e) {}
      clearHeldInput();
    }
    (function initJoystick() {
      var el = document.getElementById("joystick");
      if (!el) return;
      function update(ev) {
        var r = el.getBoundingClientRect();
        var x = ev.clientX - r.left - r.width / 2;
        var y = ev.clientY - r.top - r.height / 2;
        var dist = Math.hypot(x, y);
        var scale = dist > 30 ? 30 / dist : 1;
        el.style.setProperty("--stick-x", (x * scale) + "px");
        el.style.setProperty("--stick-y", (y * scale) + "px");
        if (dist >= 10) {
          var sector = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
          joy.dx = Math.round(Math.cos(sector));
          joy.dy = Math.round(Math.sin(sector));
        } else { joy.dx = 0; joy.dy = 0; }
      }
      el.addEventListener("pointerdown", function (ev) {
        if (!isPortrait() || inputContext() !== "explore" || joy.pointerId !== null) return;
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        ev.preventDefault();
        joy.pointerId = ev.pointerId;
        try { el.setPointerCapture(joy.pointerId); } catch (e) {}
        el.setAttribute("data-held", "");
        update(ev);
        if (joy.dx || joy.dy) { // passo imediato, como no direcional
          joy.alt = !!joy.dx;
          tryMove(joy.dx, joy.dx ? 0 : joy.dy);
          lastHeldMove = tick;
        }
      });
      el.addEventListener("pointermove", function (ev) {
        if (ev.pointerId === joy.pointerId) update(ev);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) {
        el.addEventListener(name, function (ev) {
          if (ev.pointerId === joy.pointerId) resetJoystick();
        });
      });
      el.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    })();
    /* Mochila rápida: consumíveis usáveis agora, pelo mesmo fluxo
       de uso do painel/mochila completa. */
    function buildQuickBag() {
      var rows = document.getElementById("quickRows");
      if (!rows || typeof S === "undefined" || !S) return;
      var items = [
        ["use-pot", "Poção", S.potions, S.potions <= 0 || S.hp >= effMaxHp()],
        ["use-ess", "Essência de Mana", S.ess, S.ess <= 0 || S.mp >= effMaxMp()],
        ["use-elixir", "Elixir", S.elixirs, S.elixirs <= 0 || (S.hp >= effMaxHp() && S.mp >= effMaxMp())]
      ];
      rows.innerHTML = "";
      items.forEach(function (it) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quick-row";
        btn.dataset.quick = it[0];
        btn.disabled = it[3];
        var name = document.createElement("span");
        name.textContent = it[1];
        var qty = document.createElement("span");
        qty.className = "q-qty";
        qty.textContent = "×" + it[2];
        btn.appendChild(name);
        btn.appendChild(qty);
        rows.appendChild(btn);
      });
    }
    (function initQuickBag() {
      var btnQuick = document.getElementById("btnQuick");
      var quick = document.getElementById("quickBag");
      if (btnQuick) btnQuick.addEventListener("click", function () {
        if (!isPortrait()) return;
        setPortraitPanel(portraitPanelOpen === "quick" ? "" : "quick");
      });
      if (quick) quick.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("[data-quick]") : null;
        if (!btn || btn.disabled) return;
        var act = btn.dataset.quick;
        setPortraitPanel("");
        useConsumable(act);
        if (btnQuick) btnQuick.focus({ preventScroll: true });
      });
    })();
    function syncPortraitUI() {
      portraitMetricsCache.w = 0; // remediar insets/viewport
      if (!isPortrait()) {
        setPortraitPanel("");
        resetJoystick();
        if (!mapUserSet) {
          minimapState.collapsed = false;
          var wrap = document.getElementById("minimapWrap");
          if (wrap) wrap.classList.remove("collapsed");
          var toggle = document.getElementById("btnMapToggle");
          if (toggle) {
            toggle.setAttribute("aria-expanded", "true");
            var arrow = toggle.querySelector(".map-arrow");
            if (arrow) arrow.textContent = "▾";
          }
        }
      }
      resizeCanvas();
      snapCamera();
      if (typeof S !== "undefined" && S) {
        updateHUD();
        if (MENU_MODES[S.mode]) renderPanel();
      }
      syncActionButton();
      updateToastTop();
      tryShowToasts();
    }
    var lastPortraitState = isPortrait();
    function onViewportChange() {
      var p = isPortrait();
      portraitMetricsCache.w = 0;
      if (p !== lastPortraitState) { lastPortraitState = p; syncPortraitUI(); }
      else { updateToastTop(); syncActionButton(); tryShowToasts(); }
    }
    try {
      window.addEventListener("resize", onViewportChange);
      window.addEventListener("orientationchange", onViewportChange);
      if (portraitMq && portraitMq.addEventListener) portraitMq.addEventListener("change", onViewportChange);
      else if (portraitMq && portraitMq.addListener) portraitMq.addListener(onViewportChange);
    } catch (e) {}
    document.body.dataset.input = inputModePref;
    document.body.dataset.panel = "";
    /* leva182: canal anunciador único + descoberta do direcional.
       Provisório: Tab/teclado de navegação liga o direcional (padrão
       para todos é decisão dele); dica 1x no primeiro uso retrato. */
    function anunciar(texto) { if (window.__anunciar) window.__anunciar(texto); }
    window.__anunciar = function (texto) {
      var el = document.getElementById("anunciador");
      if (el) { el.textContent = ""; setTimeout(function () { el.textContent = String(texto || ""); }, 30); }
    };
    try {
      window.addEventListener("keydown", function (e) {
        if ((e.key === "Tab" || e.key.indexOf("Arrow") === 0) && inputModePref !== "dpad" && isPortrait()) {
          setInputMode("dpad");
          if (S) { S.msg = "Direcional ligado para navegação por teclado/foco. Volte ao joystick em MENU → Ajustes → Controle de Movimento."; renderPanel(); }
          anunciar("Direcional ligado. Use as setas do direcional para andar, um passo por toque.");
        }
      });
      if (isPortrait() && inputModePref !== "dpad" &&
          !window.localStorage.getItem("aldenor.dicaDirecional")) {
        window.localStorage.setItem("aldenor.dicaDirecional", "1");
        setTimeout(function () { if (S && S.mode === "explore") {
          S.msg = "Dica: em MENU → Ajustes → Controle de Movimento há um direcional de um passo por toque, melhor para leitor de tela e teclado.";
          renderPanel(); } }, 4000);
      }
    } catch (e) {}
    try {
      window.__ALDENOR_PORTRAIT__ = {
        isPortrait: isPortrait, anchor: portraitAnchorCss, kaelBox: kaelBoxCss,
        panel: function () { return portraitPanelOpen; }, setPanel: setPortraitPanel,
        inputMode: function () { return inputModePref; }, setInputMode: setInputMode,
        joy: joy, target: interactTarget, metrics: measurePortraitMetrics,
        toastQueue: function () { return toastQueue.length; }
      };
    } catch (e) {}

    newGame();
    validateWorldGraph(); // Etapa 3: BFS do grafo + grade (resultado em window.__ALDENOR_WORLD_VALIDATION__)
    updateHUD();
    renderPanel();
    applyHudCompact();
    setPerfHud(prefPerfHud);
    try { document.body.classList.toggle("reduce-motion", prefReduceMotion);
      document.body.classList.toggle("reduce-flash", prefReduceFlash); } catch (e) {}
    requestAnimationFrame(loop);
    