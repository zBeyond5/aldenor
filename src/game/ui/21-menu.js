    /* ---------- Menu 2.0: diário, talentos, mochila, bestiário, conquistas, save ---------- */
    function escHtml(v) { return String(v == null ? "" : v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); } // leva179 XSS save importado
    var MENU_MODES = { menu: 1, journal: 1, talents: 1, bag: 1, bestiary: 1, achv: 1, save: 1, help: 1, settings: 1 };
    /* Abas internas (r5): estado só de apresentação, fora do save.
       Uma aba ativa por página; a rolagem de cada aba sobrevive ao
       re-render de um interruptor, e o foco volta para a aba usada. */
    var MENU_INNER = {}, MENU_SCROLL = {}, MENU_FOCUS_TAB = null;
    function menuInnerActive(page, tabs) {
      var cur = MENU_INNER[page];
      if (!tabs.some(function (t) { return t[0] === cur; })) cur = tabs[0][0];
      MENU_INNER[page] = cur;
      return cur;
    }
    function menuTabsHtml(page, tabs, label) {
      var active = menuInnerActive(page, tabs);
      return '<nav class="inner-tabs" role="tablist" aria-label="' + label + '">' +
        tabs.map(function (t) {
          var on = t[0] === active;
          return '<button class="inner-tab' + (on ? " active" : "") + '" type="button" role="tab"' +
            ' id="mt-' + page + '-' + t[0] + '" aria-controls="mp-' + page + '-' + t[0] + '"' +
            ' aria-selected="' + on + '" tabindex="' + (on ? "0" : "-1") + '"' +
            ' data-menu-page="' + page + '" data-menu-tab="' + t[0] + '">' + t[1] + '</button>';
        }).join("") + '</nav>';
    }
    function menuPanelHtml(page, id, content) {
      var on = MENU_INNER[page] === id;
      return '<section class="inner-panel" role="tabpanel" id="mp-' + page + '-' + id + '"' +
        ' aria-labelledby="mt-' + page + '-' + id + '" tabindex="0"' + (on ? "" : " hidden") + '>' +
        content + '</section>';
    }
    /* Fecha a página: cabeçalho, sub-abas e navegação ficam fora da
       área rolável (nada vaza sob a barra inferior) e toda tablist
       ganha setas/Home/End com ativação imediata. */
    function finishMenuPanel() {
      var head = panel.querySelector(".menu-head");
      if (!head || panel.querySelector(".menu-body")) return;
      var body = document.createElement("div");
      body.className = "menu-body";
      var tabsBar = panel.querySelector(".tabs");
      Array.prototype.slice.call(panel.children).forEach(function (el) {
        if (el !== head && el !== tabsBar && !el.classList.contains("subtabs"))
          body.appendChild(el);
      });
      panel.insertBefore(body, tabsBar);
      /* Resumo/recursos e a tablist interna ficam fixos acima da
         rolagem; só o painel da aba rola. */
      var innerTabs = body.querySelector(".inner-tabs");
      if (innerTabs) {
        while (body.firstChild && body.firstChild !== innerTabs) {
          body.firstChild.classList.add("menu-fixed-top");
          panel.insertBefore(body.firstChild, body);
        }
        panel.insertBefore(innerTabs, body);
      }
      var inner = panel.querySelector(".inner-tab.active");
      var key = S.mode + ":" + (inner ? inner.dataset.menuTab : "");
      body.scrollTop = MENU_SCROLL[key] || 0;
      body.addEventListener("scroll", function () { MENU_SCROLL[key] = body.scrollTop; },
        { passive: true });
      panel.querySelectorAll('[role="tablist"]').forEach(function (list) {
        list.addEventListener("keydown", function (e) {
          var items = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
          var i = items.indexOf(document.activeElement);
          if (i < 0) return;
          var next = e.key === "ArrowRight" ? (i + 1) % items.length
            : e.key === "ArrowLeft" ? (i - 1 + items.length) % items.length
            : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
          if (next < 0) return;
          e.preventDefault(); e.stopPropagation(); // seta da aba não é seta do mundo
          MENU_FOCUS_TAB = items[next].id;
          items[next].click();
        });
      });
      panel.querySelectorAll(".inner-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          MENU_INNER[btn.dataset.menuPage] = btn.dataset.menuTab;
          MENU_FOCUS_TAB = btn.id;
          renderMenuPanel();
        });
      });
      if (typeof artMode !== "undefined" && artMode === "pro") {
        /* estado do interruptor por forma (losango cheio/vazado via
           CSS), além da palavra — nunca só cor nem só texto */
        panel.querySelectorAll("button").forEach(function (b) {
          var t = b.textContent || "";
          if (/: (ligado|ligada)/.test(t) && !/desligad/.test(t))
            b.dataset.state = "on";
          else if (/: desligad/.test(t)) b.dataset.state = "off";
        });
      }
      panel.querySelectorAll('[data-act^="juice-"]').forEach(function (b) {
        b.textContent = b.textContent.replace("LIGADO", "ligado").replace("DESLIGADO", "desligado");
      });
      if (MENU_FOCUS_TAB) {
        var target = document.getElementById(MENU_FOCUS_TAB);
        MENU_FOCUS_TAB = null;
        if (target && panel.contains(target)) target.focus({ preventScroll: true });
      }
    }
    function renderMenuPanel() { renderMenuPanelPage(); finishMenuPanel(); }
    var TALENTS = [
      { id: "poder",  name: "Poder",  desc: "+1 de ataque por ponto." },
      { id: "vital",  name: "Vitalidade", desc: "+4 de HP máximo por ponto." },
      { id: "arcano", name: "Arcano", desc: "+2 de MP máximo e +1 de dano de fogo por ponto." },
      { id: "guarda", name: "Guarda", desc: "+1 de defesa por ponto." }
    ];
    function questStatusText(q) {
      var st = S.quests[q.id];
      if (st === "done") return "Recompensa entregue.";
      if (st === "none") return "Fale com " + q.giverName + " na vila.";
      var prog = q.type === "shroom" ? S.qprog.shrooms : S.qprog[q.id];
      if (prog >= q.target) return "Entregue a " + q.giverName + ": " + q.rewardText + ".";
      return prog + "/" + q.target + " · Recompensa: " + q.rewardText + ".";
    }
    /* r56 (origem: auditoria paralela V1): resumo de equipado lê o
       inventário real — antes lia só os booleanos legados do Borin
       e dizia "Espada curta" com Lendário da Lua equipado. */
    function equippedSummary() {
      function slotName(slot, legacy, initial) {
        var it = (typeof equippedItemForSlot === "function") ? equippedItemForSlot(slot) : null;
        if (it && it.name) return String(it.name).replace(/[<>&"]/g, "");
        return legacy || initial;
      }
      return slotName("espada", S.sword ? "Espada de Aço (ATK +3)" : null, "Espada curta") +
        ' · ' + slotName("armadura", S.armor ? "Armadura de Couro (DEF +2)" : null, "Roupas de viagem") +
        (S.amulet ? ' · Amuleto do Amanhecer (ATK +2, DEF +2)' : '');
    }
    /* Expansão 10/11: vista Minha classe. Antes da cerimônia de
       Eldrin, só prévia e treino isolado; depois, assinatura mantida
       + ramos por marco regional. Classe sem catálogo: texto honesto,
       nenhum botão vazio. */
    function habMarcosFeitos() {
      return AldenorCore.MARCOS_CLASSE.filter(function (m) {
        return typeof costaMark === "function" && costaMark(m); });
    }
    function habClasseHtml(arv) {
      var classId = (S.player && S.player.class) || "cavaleiro";
      var cer = typeof ceremonyDone === "function" && ceremonyDone();
      var catalogo = AldenorCore.ARVORES_CLASSE || {};
      var info = (typeof CLASS_CEREMONY !== "undefined" && CLASS_CEREMONY[classId]) || null;
      var h = "";
      if (!cer) {
        h += '<p class="menu-note">A cerimônia de Eldrin ainda não escolheu seu caminho. ' +
          'Aqui é só <b>prévia e treino isolado</b> — nada é gasto nem salvo.</p>';
        Object.keys(typeof CLASS_CEREMONY !== "undefined" ? CLASS_CEREMONY : {}).forEach(function (id) {
          var c = CLASS_CEREMONY[id];
          h += '<div class="list-row"><b>' + c.line1 + '</b> ' + c.line2 +
            ' Assinatura: ' + signatureName(c.signature) + '.</div>';
        });
        h += '<div class="menu-list"><button class="act-btn" data-act="hab-treino" type="button">' +
          'Treinar (simulação isolada)</button></div>';
        return h;
      }
      var ctx = { arvore: arv };
      var cred = AldenorCore.arvoreCreditarMarcos(ctx, habMarcosFeitos());
      if (cred.creditados > 0) scheduleAutosave();
      var cst = AldenorCore.arvoreClasseEstado(ctx);
      h += '<p class="menu-note">' + (info ? info.line1 + " " : "") +
        'Assinatura: <b>' + (info ? signatureName(info.signature) : "—") + '</b> (mantida). ' +
        'Pontos de classe: <b>' + cst.pontos + '</b> · Marcos regionais: <b>' +
        cst.marcos.length + '/2</b> (Fragmento da Maré e da Brasa, em qualquer ordem; ' +
        'cada um credita 1 ponto e libera um ramo). Passivas equipadas: <b>' +
        cst.equipadas.length + '/2</b>.</p>';
      var prev = AldenorCore.arvorePreviaClasse(ctx, classId, catalogo);
      if (!prev.ramos.length) {
        h += '<p class="menu-note">Os ramos desta classe ainda estão em preparação. ' +
          'Ataque, defesa, itens e dupla seguem acessíveis; nenhum botão vazio aqui.</p>';
      }
      var habCores = ["#3fae8a", "#e06a5a", "#c9a227", "#8a7fd6"];
      if (prev.ramos.length) h += '<div class="hab-tree">';
      prev.ramos.forEach(function (r, ri) {
        var det = (catalogo[classId].detalhes || {})[r.id] || {};
        var ramoCat = (catalogo[classId].ramos || []).filter(function (x) { return x.id === r.id; })[0] || r;
        h += '<section class="hab-col" style="--rc:' + habCores[ri % 4] + '">' +
          '<h3>' + (det.nome || r.id) + '</h3>' +
          (r.escolhido ? '<span class="chip done">Ramo ativo</span>'
            : r.desbloqueavel ? '<span class="talent-state">Disponível pelo marco.</span>'
            : '<span class="talent-state">Bloqueado: complete uma conquista regional.</span>') +
          '<p class="tdesc">' + (det.texto || "") + '</p>' +
          (r.escolhido ? "" : '<button class="act-btn gold buy" data-act="ramo-' + r.id +
            '" type="button"' + (r.desbloqueavel ? "" : " disabled") + '>Escolher ramo</button>') +
          '<div class="hab-list">';
        (ramoCat.ativas || [ramoCat.ativa]).slice().sort(function (a, b) {
          return ((AldenorCore.ATIVAS_CLASSE[a] || {}).nivel || 0) -
            ((AldenorCore.ATIVAS_CLASSE[b] || {}).nivel || 0);
        }).forEach(function (sk) {
          var at = AldenorCore.ATIVAS_CLASSE[sk]; if (!at) return;
          var on = r.escolhido && (!at.nivel || S.lvl >= at.nivel);
          var req = on ? "Liberada."
            : "Requisito:" + (!r.escolhido ? " escolher este ramo" : "") +
              (at.nivel && S.lvl < at.nivel ? (!r.escolhido ? " e" : "") + " nível " + at.nivel : "") + ".";
          h += '<details class="hab-card' + (on ? " on" : " off") + '"><summary>' +
            icoSvg(at.icone) + '<b>' + at.nome + '</b> <span class="hab-meta">' +
            (at.nivel ? "nv. " + at.nivel : "marco") + " · " + at.mp + " MP · recarga " +
            at.recarga + '</span><br><span class="tdesc">' + at.aviso + '</span></summary>' +
            '<p class="tdesc">' + at.aviso + " " + (at.consumo || "") + "<br>" + req + '</p></details>';
        });
        r.passivas.forEach(function (pid) {
          var pd = (catalogo[classId].passivas || {})[pid] || {};
          var comprada = cst.passivas.indexOf(pid) >= 0;
          var eq = cst.equipadas.indexOf(pid) >= 0;
          h += '<div class="hab-card' + (r.escolhido ? " on" : " off") + '"><b>' + (pd.nome || pid) +
            '</b> · ' + (pd.texto || "") +
            (eq ? ' <span class="chip done">Equipada</span>'
              : comprada ? ' <span class="talent-state">Comprada.</span>'
              : !r.escolhido ? ' <span class="talent-state">Bloqueada pelo ramo.</span>'
              : cst.pontos < 1 ? ' <span class="talent-state">Custa 1 ponto de classe.</span>'
              : ' <span class="talent-state">Antes: sem efeito.</span>') +
            '<br><button class="act-btn' + (eq ? " alt" : " gold") +
            '" data-act="passiva-' + pid + '" type="button"' +
            ((!eq && (!r.escolhido || (!comprada && cst.pontos < 1))) ? " disabled" : "") + '>' +
            (eq ? "Desequipar" : comprada ? "Equipar" : "Comprar (1)") + '</button></div>';
        });
        h += '</div></section>';
      });
      if (prev.ramos.length) h += '</div>';
      if (cst.passivas.length)
        h += '<button class="act-btn alt" data-act="reembolso-classe" type="button">' +
          'Reembolsar passivas (' + cst.passivas.length + ' ponto(s))</button>';
      h += '<div class="menu-list"><button class="act-btn" data-act="hab-treino" type="button">' +
        'Treinar (simulação isolada)</button></div>';
      return h;
    }
    function renderMenuPanelPage() {
      panel.dataset.mode = S.mode; // escopo visual das páginas internas (10-menu.css)
      // Fase 2: menus com abas/categorias, título e VOLTAR que fecha
      // o menu em uma ação, direto para a exploração.
      /* DESIGN.md: 5 destinos visíveis, um trabalho cada. Modos
         internos seguem os mesmos; agrupamento é só navegação. */
      var GROUPS = [
        ["menu", "Herói", [["menu", "Herói"], ["talents", "Habilidades"]]],
        ["bag", "Mochila", []],
        ["journal", "Diário", []],
        ["bestiary", "Coleção", [["bestiary", "Bestiário"], ["achv", "Conquistas"]]],
        ["save", "Sistema", [["save", "Salvar"], ["settings", "Ajustes"], ["help", "Ajuda"]]]
      ];
      function menuHead(title) {
        var group = GROUPS.filter(function (g) {
          return g[2].some(function (s) { return s[0] === S.mode; }) || g[0] === S.mode;
        })[0] || GROUPS[0];
        var tabs = GROUPS.map(function (g) {
          var on = g === group;
          return '<button class="tab-btn' + (on ? " active" : "") +
            '" data-act="go-' + g[0] + '" type="button" role="tab" id="mt-main-' + g[0] + '"' +
            ' aria-selected="' + on + '" tabindex="' + (on ? "0" : "-1") + '"' +
            (on ? ' aria-current="page"' : "") + '>' + g[1] + '</button>';
        }).join("");
        var subs = group[2].length ? '<nav class="subtabs" role="tablist" aria-label="Subseções">' +
          group[2].map(function (s) {
            var on = S.mode === s[0];
            return '<button class="subtab-btn' + (on ? " active" : "") +
              '" data-act="go-' + s[0] + '"' + (on ? ' aria-current="page"' : "") +
              ' type="button" role="tab" id="mt-sub-' + s[0] + '"' +
              ' aria-selected="' + on + '" tabindex="' + (on ? "0" : "-1") + '">' + s[1] + '</button>';
          }).join("") + '</nav>' : "";
        return '<div class="menu-head"><div class="speaker">' + title + '</div>' +
          '<button class="act-btn back-btn" data-act="menu-close" type="button">' + icoSvg("fechar") + 'Voltar</button></div>' +
          '<nav class="tabs" role="tablist" aria-label="Seções do menu">' + tabs + '</nav>' + subs;
      }
      var back = ''; // um só VOLTAR: o do cabeçalho fixo
      if (S.mode === "menu") {
        function statCard(k, v) {
          return '<div class="stat-card"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>';
        }
        function barRow(tag, cls, val, max) {
          return '<div class="bar"><label><span class="tag-' + cls + '">' + tag + '</span>' +
            '<span class="num">' + val + '/' + max + '</span></label>' +
            '<span class="track"><span class="fill ' + cls + '" style="width:' +
            Math.max(0, Math.min(100, Math.round(100 * val / max))) + '%"></span></span></div>';
        }
        panel.innerHTML =
          menuHead("Herói") +
          '<div class="char-head"><div class="portrait-frame">' +
          '<canvas width="66" height="66" aria-hidden="true"></canvas></div>' +
          '<div><div class="char-title"></div>' +
          '<div class="char-sub">Nível ' + S.lvl + ' · ' + locLabel(S.mapId) + ' · ' + phase() + '</div></div></div>' +
          '<div class="char-bars">' +
          barRow("HP", "hp", S.hp, effMaxHp()) + barRow("MP", "mp", S.mp, effMaxMp()) +
          barRow("XP", "xp", S.xp, xpNeed()) + '</div>' +
          '<div class="stat-grid">' +
          statCard(icoSvg("espada") + "ATK", effAtkDisp()) + statCard(icoSvg("escudo") + "DEF", effDefDisp()) +
          statCard(icoSvg("moeda", "ico-gold") + "Ouro", fmtNum(S.gold)) +
          (minaSetCount() > 0 ? statCard("Mina", minaSetCount() + "/2" + (minaSetActive() ? " ✦ +3% dano" : "")) : "") +
          (mareSetCount() > 0 ? statCard("Maré", mareSetCount() + "/2" + (mareSetActive() ? " ✦ +3% dano" : "")) : "") +
          '</div>' +
          /* Só o que pede ação ou identifica o herói: conjunto,
             fragmentos e consumíveis moram na Mochila; vitórias e
             dias, no Diário/Conquistas. Zero não é informação. */
          (S.talentPts > 0
            ? '<div class="menu-list"><button class="act-btn hero-cta" data-act="go-talents" type="button">' +
              '<span>' + S.talentPts + (S.talentPts === 1 ? " ponto de talento" : " pontos de talento") +
              ' para gastar</span><span aria-hidden="true">›</span></button></div>' : "") +
          '<div class="list-row hero-equipped"><span class="hero-k">Equipado</span>' + equippedSummary() +
          (ensureJornada().juramento ? '<br>Título: <b>' + escHtml(ensureJornada().juramento.titulo) + '</b>' : '') +
          (ceremonyDone()
            ? '<br>Classe: <b>' + classById(S.player.class).name + '</b> · ' + costaHint()
            : S.bossDead ? '<br>Fale com Eldrin em Pedraverde para escolher sua classe.' : '') +
          '</div>' +
          '<div class="list-row hero-objective"><span class="hero-k">Objetivo</span>' +
          escHtml(objectiveText()) + '</div>' +
          ngPlusMenuHtml() +
          back;
        panel.querySelector(".char-title").textContent = S.name;
        paintPortrait(panel.querySelector(".char-head canvas"), S.name);
        return;
      }
      if (S.mode === "settings") {
        ensureDesafioState();
        var dz = S.desafio;
        function relBtn(key, label) {
          return '<button class="act-btn" data-act="desafio-' + key +
            '" type="button" aria-pressed="' + (dz.reliquias[key] ? "true" : "false") +
            '">' + label + ": " + (dz.reliquias[key] ? "ligada" : "desligada") + "</button>";
        }
        var setTabs = [["acesso", "Acessibilidade"], ["audio", "Áudio"], ["tela", "Tela"], ["jornada", "Jornada"]];
        function volRow(id, key, label) {
          var v = Math.round(audioVols[key] * 100);
          return '<div class="vol-row"><label for="' + id + '">' + label + '</label>' +
            '<input type="range" id="' + id + '" data-vol="' + key + '" min="0" max="100" step="1" value="' + v + '">' +
            '<span class="vol-val">' + v + '%</span></div>';
        }
        panel.innerHTML =
          menuHead("Ajustes") +
          menuTabsHtml("settings", setTabs, "Ajustes") +
          menuPanelHtml("settings", "acesso",
            '<div class="menu-list">' +
            '<button class="act-btn" data-act="a11y-motion" type="button" aria-pressed="' + (prefReduceMotion ? "true" : "false") + '">Reduzir movimento: ' + (prefReduceMotion ? "ligado" : "desligado") + '</button>' +
            '<button class="act-btn" data-act="a11y-flash" type="button" aria-pressed="' + (prefReduceFlash ? "true" : "false") + '">Reduzir flashes: ' + (prefReduceFlash ? "ligado" : "desligado") + '</button>' +
            '<button class="act-btn" data-act="a11y-vibracao" type="button" aria-pressed="' + (prefVibracao ? "true" : "false") + '">Vibração de impacto: ' + (prefVibracao ? "ligada" : "desligada") + '</button>' +
            '<button class="act-btn" data-act="one-hand" type="button" aria-pressed="' + (prefOneHand ? "true" : "false") + '">Modo uma mão: ' + (prefOneHand ? "ligado" : "desligado") + '</button>' +
            (isPortrait()
              ? '<button class="act-btn" data-act="input-mode" type="button" aria-pressed="' + (inputModePref === "dpad" ? "true" : "false") + '">Controle de movimento: ' +
                (inputModePref === "dpad" ? "Direcional" : "Joystick") + '</button>'
              : '') +
            '<button class="act-btn" data-act="guide-toggle" type="button" aria-pressed="' + (prefGuideTrail ? "true" : "false") + '">Traçado da missão: ' + (prefGuideTrail ? "ligado" : "desligado") + '</button>' +
            '</div>' +
            '<p class="menu-note">Reduzir movimento desliga tremor, pausas de impacto e deslize da câmera. ' +
            'Reduzir flashes troca o clarão no alvo por um contorno. Nenhuma informação depende só de cor.</p>') +
          menuPanelHtml("settings", "audio",
            volRow("volMaster", "master", "Mestre") + volRow("volMusic", "music", "Música") +
            volRow("volAmbient", "ambient", "Ambiente") + volRow("volSfx", "sfx", "Efeitos") +
            volRow("volUi", "ui", "Interface") +
            '<div class="menu-list">' +
            '<button class="act-btn" data-act="audio-mute" type="button" aria-pressed="' + (soundOn ? "true" : "false") + '">Som: ' + (soundOn ? "ligado" : "desligado") + '</button>' +
            juiceToggleBtn("somImpacto", "Som de impacto") +
            juiceToggleBtn("somPasso", "Som de passos") +
            juiceToggleBtn("pitch", "Variação de tom") +
            '</div>') +
          menuPanelHtml("settings", "tela",
            '<div class="menu-list">' +
            '<button class="act-btn" data-act="camera-zoom" type="button" aria-pressed="' + (CAM.mode === "geral" ? "true" : "false") + '">Zoom da exploração: ' + (CAM.mode === "geral" ? "mapa inteiro" : "aproximado") + '</button>' +
            '<button class="act-btn" data-act="quality-toggle" type="button" aria-pressed="' + (prefQualityLow ? "true" : "false") + '">Qualidade visual: ' + (prefQualityLow ? "baixa" : "automática") + '</button>' +
            '<button class="act-btn" data-act="light-toggle" type="button" aria-pressed="' + (prefPixelLight ? "true" : "false") + '">Luz aprimorada: ' + (prefPixelLight ? "ligada" : "desligada") + '</button>' +
            '<button class="act-btn" data-act="hud-toggle" type="button" aria-pressed="' + (prefHudCompact ? "true" : "false") + '">HUD: ' + (prefHudCompact ? "compacto" : "completo") + '</button>' +
            '</div><div class="toggle-grid">' +
            juiceToggleBtn("global", "Efeitos de impacto") +
            juiceToggleBtn("pausa", "Pausa de impacto") +
            juiceToggleBtn("shake", "Tremor da arena") +
            juiceToggleBtn("squash", "Amassar no impacto") +
            juiceToggleBtn("flash", "Clarão no alvo") +
            juiceToggleBtn("particulas", "Partículas de impacto") +
            juiceToggleBtn("numeros", "Números de dano") +
            juiceToggleBtn("cadeados", "Cadeados de preparação") +
            juiceToggleBtn("camera", "Câmera suave") +
            '</div><div class="menu-list">' +
            (/[?&]dev=1/.test(window.location.search)
              ? '<button class="act-btn" data-act="perf-toggle" type="button" aria-pressed="' + (prefPerfHud ? "true" : "false") + '">Medidor de FPS: ' + (prefPerfHud ? "ligado" : "desligado") + '</button>' : '') +
            '</div>' +
            '<p class="menu-note">Qualidade baixa remove partículas decorativas e luzes secundárias; ' +
            'as indicações de jogo nunca somem.</p>') +
          menuPanelHtml("settings", "jornada",
            '<p class="menu-note">Relíquias de dificuldade do Capítulo II. Mudanças valem a partir da próxima luta.</p>' +
            '<div class="menu-list">' +
            '<button class="act-btn" data-act="desafio-preset" type="button">Dificuldade: ' +
            DESAFIO_PRESETS[dz.preset].label +
            " (dano inimigo ×" + String(DESAFIO_PRESETS[dz.preset].factor).replace(".", ",") +
            ")</button>" +
            relBtn("vigor", "Vigor inimigo (HP ×1,25)") +
            relBtn("semPocoes", "Sem poções em combate") +
            relBtn("semFuga", "Sem fuga em combate") +
            '<button class="act-btn" data-act="reliquia-semMp" type="button" aria-pressed="' + (ensureEndgame().reliquias.semMp ? "true" : "false") + '">Sem consumível de MP: ' + (ensureEndgame().reliquias.semMp ? "ligada" : "desligada") + '</button>' +
            '<button class="act-btn" data-act="reliquia-cargaExtra" type="button" aria-pressed="' + (ensureEndgame().reliquias.cargaExtra ? "true" : "false") + '">Carga extra do chefe: ' + (ensureEndgame().reliquias.cargaExtra ? "ligada" : "desligada") + '</button>' +
            '<button class="act-btn" data-act="desafio-aperto" type="button" aria-pressed="' +
            (dz.aperto ? "true" : "false") + '">Aperto cronometrado (+25% XP e ouro em 42s): ' +
            (dz.aperto ? "ligado" : "desligado") + "</button>" +
            '<button class="act-btn" data-act="a11y-aperto" type="button" aria-pressed="' +
            (prefSemCronometro ? "true" : "false") +
            '">Desativar o cronômetro do aperto: ' +
            (prefSemCronometro ? "ligado" : "desligado") + "</button>" +
            '</div>') +
          back;
        return;
      }
      if (S.mode === "journal") {
        ensureDialogState();
        var h = menuHead("Diário");
        var mainChip = S.bossDead ? '<span class="chip done">Completa</span>'
          : S.quest ? '<span class="chip active">Em andamento</span>' : '';
        h += '<div class="quest-item"><div class="qname">◆ A Lâmina do Amanhecer ' + mainChip + '</div><div>' +
          (S.bossDead ? "Capítulo I concluído: Malachar derrotado e a Lâmina recuperada." :
            S.quest ? "Derrote Malachar na Fortaleza Negra, ao norte." : "Fale com o Ancião Eldrin, na vila.") + '</div></div>';
        if (S.bossDead && !ceremonyDone())
          h += '<div class="quest-item"><div class="qname">◆ A cerimônia de Eldrin ' +
            '</div><div>Volte a Pedraverde e fale com Eldrin para escolher sua classe.</div></div>';
        if (ceremonyDone() && doisDeTresDone())
          h += '<div class="quest-item"><div class="qname">◆ Capítulo II — Os Fragmentos do Amanhecer: concluído ' +
            '<span class="chip done">Completa</span></div><div>' + "Os fragmentos repousam. Algo antigo se move além da Fortaleza — a jornada continua em breve." + '</div></div>';
        else if (ceremonyDone())
          h += '<div class="quest-item"><div class="qname">◆ Capítulo II — Os Fragmentos do Amanhecer ' +
            '<span class="chip active">Em andamento</span></div><div>' +
            classById(S.player.class).name + ': ' + CLASS_CEREMONY[S.player.class].quest +
            ' ' + costaHint() + '</div></div>';
        if (ceremonyDone()) {
          var costaQuests = [
            { id: "o_farol_apagado", name: "O farol apagado",
              desc: farolReady() ? "Volte a Maren para entregar."
                : S.quests.o_farol_apagado === "active" && farolCommonDone()
                ? CLASS_CEREMONY[S.player.class].quest
                : "Limpe os ninhos dos destroços e das ruínas para Maren, no Farol Partido." },
            { id: "a_rainha_do_farol", name: "A rainha do farol",
              desc: costaMark("costa_rainha") && S.quests.a_rainha_do_farol === "active"
                ? "Volte a Maren com o Fragmento da Maré."
                : "Suba a escada do Farol Partido, derrote a Harpia Rainha e recupere o Fragmento da Maré." },
            { id: "destrocos_de_familia", name: "Destroços de família",
              desc: costaMark("pertences_de_familia") && S.quests.destrocos_de_familia === "active"
                ? "Leve os pertences a Tomas, no acampamento."
                : "Recupere os pertences de Tomas no baú do casco, na praia." }
          ];
          if (S.quests.a_luz_que_nao_apaga === "active" || S.quests.a_luz_que_nao_apaga === "done")
            costaQuests.push({ id: "a_luz_que_nao_apaga", name: "A luz que não apaga",
              desc: costaMark("costa_farol_sentinela") && S.quests.a_luz_que_nao_apaga === "active"
                ? "Volte a Maren: a lanterna gira limpa."
                : "Derrote a Sentinela no interior do Farol Partido. Defenda quando o feixe marcar." });
          costaQuests.forEach(function (cq) {
            var cst = S.quests[cq.id];
            var cReady = cst === "active" && /^(Volte|Leve)/.test(cq.desc);
            var cchip = cst === "done" ? '<span class="chip done">Completa</span>'
              : cReady ? '<span class="chip ready">Pronta para entregar</span>'
              : cst === "active" ? '<span class="chip active">Em andamento</span>'
              : '';
            h += '<div class="quest-item"><div class="qname">◆ ' + cq.name + ' ' + cchip +
              '</div><div>' + cq.desc + '</div></div>';
          });
          if (costaMark("fragmento_da_mare"))
            h += '<div class="quest-item"><div class="qname">' + icoSvg("faisca") + 'Fragmento da maré ' +
              '<span class="chip done">Em posse</span></div><div>Recuperado da Harpia Rainha, no topo do Farol Partido.</div></div>';
          if (fragmentProgress("fragmento_da_mare")) {
            var minasQuests = [
              { id: "fumaca_nas_montanhas", name: "Fumaça nas montanhas",
                desc: costaMark("boca_do_poco_inspecionada") && S.quests.fumaca_nas_montanhas === "active"
                  ? "Volte a Brann para entregar."
                  : "Com o mapa de Brann, passe pela galeria e pelo pátio, vença o capataz no portão e inspecione a boca do poço." },
              { id: "o_coracao_da_mina", name: "O coração da mina",
                desc: fragmentProgress("fragmento_da_brasa") && S.quests.o_coracao_da_mina === "active"
                  ? "Volte a Brann com o Fragmento da Brasa."
                  : "Desça pelos trilhos (01→02→03→05→06→07→08→09→10) e derrote O Forjador Cego." },
              { id: "o_turno_que_nao_voltou", name: "O turno que não voltou",
                desc: "Leve o nome da Mineira ao memorial de Pedraverde, junto à forja." },
              { id: "o_bau_do_capataz", name: "O baú do capataz",
                desc: costaMark("bau_do_capataz") && S.quests.o_bau_do_capataz === "active"
                  ? "Leve o baú a Brann, no acampamento."
                  : "Recupere o baú no almoxarifado, ramal 03↔04 do mapa." }
            ];
            minasQuests.forEach(function (mq) {
              var mst = S.quests[mq.id];
              var mReady = mst === "active" && /^(Volte|Leve)/.test(mq.desc);
              var mchip = mst === "done" ? '<span class="chip done">Completa</span>'
                : mReady ? '<span class="chip ready">Pronta para entregar</span>'
                : mst === "active" ? '<span class="chip active">Em andamento</span>'
                : '';
              h += '<div class="quest-item"><div class="qname">◆ ' + mq.name + ' ' + mchip +
                '</div><div>' + mq.desc + '</div></div>';
            });
          }
          if (costaMark("fragmento_da_brasa"))
            h += '<div class="quest-item"><div class="qname">' + icoSvg("faisca") + 'Fragmento da brasa ' +
              '<span class="chip done">Em posse</span></div><div>Recuperado de O Forjador Cego, na forja cega do Coração da Mina.</div></div>';
        }
        if (doisDeTresActive())
          h += '<div class="quest-item"><div class="qname">◆ Dois de três ' +
            '<span class="chip active">Em andamento</span></div><div>' +
            'Volte a Pedraverde e mostre os dois Fragmentos a Eldrin.</div></div>';
        else if (doisDeTresDone())
          h += '<div class="quest-item"><div class="qname">◆ Dois de três — Concluída ' +
            '<span class="chip done">Completa</span></div><div>' + FECHAMENTO_HOOK +
            (doisDeTresPending()
              ? ' Bálsamo da Mina guardado com Eldrin — resgate falando com ele.'
              : '') + '</div></div>';
        QUESTS.forEach(function (q) {
          var st = S.quests[q.id];
          var prog = q.type === "shroom" ? S.qprog.shrooms : S.qprog[q.id];
          var chip = st === "done" ? '<span class="chip done">Completa</span>'
            : st === "active" && prog >= q.target ? '<span class="chip ready">Pronta para entregar</span>'
            : st === "active" ? '<span class="chip active">Em andamento ' + prog + '/' + q.target + '</span>'
            : '';
          h += '<div class="quest-item"><div class="qname"></div><div>' + chip + '</div><div class="qdesc"></div><div class="qstatus"></div></div>';
        });
        /* r196 diario ilustrado anti-spoiler + r198 refugio cosmetico */
        var jj = ensureJornada();
        h += '<div class="objective"><b>História até aqui</b><br>' +
          AldenorCore.historiaAteAquiOf(S).map(function (l) { return "◆ " + escHtml(l); }).join("<br>") + '</div>';
        var marcos = AldenorCore.marcosDiarioOf(S);
        if (marcos.length) h += '<div class="objective"><b>Marcos da jornada</b><br>' +
          marcos.map(function (m) { return "◆ " + m.nome +
            (m.antesDoRegistro ? " (antes do registro)" : " (noite " + m.noite + ")"); }).join("<br>") + '</div>';
        var pessoas = Object.keys(S.knownNpcs || {});
        if (pessoas.length) h += '<div class="objective"><b>Pessoas conhecidas</b>: ' +
          pessoas.map(function (id) { var n = NPCS.concat(COSTA_NPCS, FAROL_NPCS, MINAS_NPCS)
            .filter(function (x) { return x.id === id; })[0]; return n ? n.name : escHtml(id); }).join(" · ") + '</div>';
        var lugares = Object.keys(S.visitedMaps || {});
        h += '<div class="objective"><b>Lugares visitados</b>: ' +
          lugares.map(function (m) { return escHtml(locLabel(m)); }).join(" · ") + '</div>';
        var festA = (typeof festivalAtual === "function") ? festivalAtual() : null;
        if (festA) h += '<div class="objective"><b>Festival da Maré</b>: ' +
          (festA.ativa ? "hoje em Pedraverde — fale com 3 vizinhos, ouça a Violeta e entregue 1 poção (" +
            jj.festival.vizinhos.length + "/3 vizinhos, Violeta " + (jj.festival.ouviu ? "ouvida" : "por ouvir") +
            ", poção " + (jj.festival.entregou ? "entregue" : "por entregar") + ")." +
            ' <button class="act-btn alt" data-act="festival-entregar" type="button">Entregar 1 poção</button>'
            : "em " + festA.emDias + (festA.emDias===1?" dia":" dias") + (festA.aviso ? " — amanhã!" : "") + " (nunca na noite da Lua).") + '</div>';
        h += '<div class="objective"><b>Canções de Aldenor</b>: ' +
          AldenorCore.CANCOES.filter(function (c) { return jj.cancoes[c.id]; }).length + '/6 versos</div>';
        
        /* r201-r209 Endgame no Diário */
        var eg = ensureEndgame();
        var ecos = AldenorCore.ecosDisponiveisOf(S);
        h += '<div class="objective"><b>Arena de Ecos</b> · ' +
          (ecos.length ? "chefes já derrotados, 1 mutador por luta, fuga sem punição, teto de fragmentos"
                       : "derrote um chefe para o primeiro eco aparecer") + '<br>' +
          ecos.map(function (e) { var r = eg.arena[e.id];
            return e.nome + (r ? " — " + r.vitorias + (r.vitorias===1?" vitória, melhor ":" vitórias, melhor ") + r.melhorTurnos + " turnos" : "") +
              ' <button class="act-btn alt" data-act="eco-' + e.id + '" type="button">Lutar (mutador sorteado)</button>'; }).join("<br>") +
          (AldenorCore.ecoDuploOf(S) ? '<br>' + AldenorCore.ecoDuploOf(S).texto +
            ' <button class="act-btn alt" data-act="eco-duplo" type="button">Eco duplo</button>' : '') +
          (eg.duploPendente ? '<br>Segundo eco aguardando. <button class="act-btn alt" data-act="eco-duplo-2" type="button">Lutar segundo eco</button>' : '') +
          (eg.duplo.vitorias ? '<br>Eco duplo: ' + eg.duplo.vitorias + (eg.duplo.vitorias===1?' vitória, melhor ':' vitórias, melhor ') + eg.duplo.melhorTurnos + ' turnos · Título: Eco de Aldenor' : '') +
          (eg.ecoArma ? '<br>Arma de eco (cosmética, mesmos atributos): ' +
            '<button class="act-btn alt" data-act="eco-arma" type="button">' +
            (eg.ecoArmaAtiva ? "Desligar visual eco" : "Ligar visual eco") + '</button>' : '') +
          '</div>';
        var cartao = AldenorCore.cartaoJornadaOf(S, null);
        h += '<div class="objective"><b>Cartão da jornada</b><br>' +
          cartao.linhas.map(function (l) { return "◆ " + l.replace(/[<>&"]/g, ""); }).join("<br>") +
          '<br><button class="act-btn alt" data-act="cartao-baixar" type="button">Baixar cartão (PNG local)</button></div>';
        h += '<div class="objective"><b>Tempo de jogo</b>: ' + AldenorCore.tempoTextoOf(eg) +
          ' · sessões: ' + eg.sessoes +
          '<br><button class="act-btn alt" data-act="creditos" type="button">Créditos</button>' +
          (AldenorCore.epilogoOf(S) ? ' <button class="act-btn alt" data-act="epilogo" type="button">Epílogo da jornada</button>' : '') +
          '</div>';
        h += '<div class="objective"><b>Refúgio decorável</b> (só cosmético, nenhum bônus)<br>' +
          AldenorCore.REFUGIO_ITENS.filter(function (it) { return !it.marco || jj.festivalFeito || jj.festival.recompensa || jj.refugio.indexOf(it.id) >= 0; })
          .map(function (it) { var tem = jj.refugio.indexOf(it.id) >= 0;
            return '<div class="shop-row"><span>' + it.nome + " — " + (tem ? "no refúgio" : it.preco + " ouro") + '</span>' +
              '<button class="act-btn alt" data-act="refugio-' + it.id + '" type="button">' +
              (tem ? "Vender " + AldenorCore.refugioRevendaOf(it.preco) : "Comprar") + '</button></div>'; }).join("") + '</div>';
        h += '<details class="hist"><summary>Conversas anteriores</summary>';
        if (!S.dialogHistory.length) {
          h += '<div class="dialog-history"><div class="hline">Nenhuma fala ainda.</div></div>';
        } else {
          h += '<div class="dialog-history" id="dialogHistory"></div>';
        }
        h += '</details>';
        h += back;
        panel.innerHTML = h;
        var items = panel.querySelectorAll(".quest-item");
        var questOffset = items.length - QUESTS.length;
        QUESTS.forEach(function (q, i) {
          var it = items[i + questOffset];
          it.querySelector(".qname").textContent = q.name;
          it.querySelector(".qdesc").textContent = q.desc;
          it.querySelector(".qstatus").textContent = questStatusText(q);
        });
        /* r118 (L29-4): diário ordenado pelo que pede ação. */
        try {
          var prio = function (el) {
            if (el.querySelector(".chip.ready")) return 0;
            if (el.querySelector(".chip.active")) return 1;
            if (el.querySelector(".chip.done")) return 3;
            return 2;
          };
          var sorted = Array.prototype.slice.call(panel.querySelectorAll(".quest-item"))
            .map(function (el, i) { return [prio(el), i, el]; })
            .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
          var anchor = panel.querySelector(".objective") || panel.querySelector("details.hist");
          sorted.forEach(function (row) { panel.insertBefore(row[2], anchor); });
          /* r123 (A2 122): resumo do que pede ação + concluídas
             recolhidas — diário de fim de campanha não enterra a ativa. */
          var nReady = panel.querySelectorAll(".quest-item .chip.ready").length;
          var nActive = panel.querySelectorAll(".quest-item .chip.active").length;
          var doneItems = Array.prototype.filter.call(
            panel.querySelectorAll(".quest-item"),
            function (el) { return el.querySelector(".chip.done"); });
          var sum = document.createElement("div");
          sum.className = "objective";
          var nPend = panel.querySelectorAll(".quest-item").length - doneItems.length;
          sum.innerHTML = "<b>" + (nReady ? nReady + (nReady===1?" pronta para entregar":" prontas para entregar") :
            nActive ? nActive + " em andamento" :
            nPend ? nPend + (nPend===1?" missão por fazer":" missões por fazer") : "Nenhuma missão pendente") +
            "</b> · " + doneItems.length + (doneItems.length===1?" concluída":" concluídas");
          panel.insertBefore(sum, panel.querySelector(".quest-item"));
          if (doneItems.length) {
            var det = document.createElement("details");
            det.className = "hist";
            det.innerHTML = "<summary>Concluídas (" + doneItems.length + ")</summary>";
            panel.insertBefore(det, panel.querySelector("details.hist"));
            doneItems.forEach(function (el) { det.appendChild(el); });
          }
        } catch (e) {}
        var histEl = panel.querySelector("#dialogHistory");
        if (histEl) {
          S.dialogHistory.forEach(function (line) {
            var div = document.createElement("div");
            div.className = "hline";
            var idx = line.indexOf(": ");
            if (idx > 0) {
              var whoSpan = document.createElement("span");
              whoSpan.className = "hwho";
              whoSpan.textContent = line.slice(0, idx);
              div.appendChild(whoSpan);
              div.appendChild(document.createTextNode(" — " + line.slice(idx + 2)));
            } else div.textContent = line;
            histEl.appendChild(div);
          });
        }
        return;
      }
      if (S.mode === "talents") {
        /* Expansão 09: Talentos vira acesso a Habilidades — vistas
           Global e Minha classe, foco por ramo, prévia reversível. */
        var arv = AldenorCore.arvoreSanear(S.expansao.jogador.arvore, S.talents);
        S.expansao.jogador.arvore = arv;
        var vista = S._habVista === "classe" ? "classe" : "global";
        var th = menuHead("Habilidades") +
          '<nav class="subtabs" role="tablist" aria-label="Árvore">' +
          [["global", "Global"], ["classe", "Minha classe"]].map(function (v) {
            return '<button class="subtab-btn' + (vista === v[0] ? " active" : "") +
              '" data-act="hab-vista-' + v[0] + '" type="button" role="tab" aria-selected="' +
              (vista === v[0]) + '">' + v[1] + '</button>';
          }).join("") + '</nav>';
        if (vista === "classe") {
          th += (typeof habClasseHtml === "function" ? habClasseHtml(arv)
            : '<p class="menu-note">Ramos de classe chegam com os marcos da campanha.</p>');
        } else {
          th += '<p class="menu-note">' + (S.talentPts > 0
            ? "<b>" + S.talentPts + (S.talentPts === 1 ? " ponto global" : " pontos globais") +
              " para gastar</b> · até 3 por raiz."
            : "Nenhum ponto global. Você ganha 1 ao subir de nível.") +
            " Especializações equipadas: <b>" + arv.especs.length + "/2</b> (uma por raiz, sem custo).</p>";
          TALENTS.forEach(function (t) {
            var lvl = S.talents[t.id];
            var NEXT = {
              poder: ["+1 ATK", "+1 ATK e destrava Corte Brutal", "+1 ATK"],
              vital: ["+4 HP máx.", "+4 HP máx. e destrava Luz Restauradora", "+4 HP máx."],
              arcano: ["+2 MP máx. e +1 dano de fogo", "+2 MP máx., +1 fogo e destrava Tempestade Arcana", "+2 MP máx. e +1 dano de fogo"],
              guarda: ["+1 DEF e destrava Postura de Ferro", "+1 DEF", "+1 DEF"] };
            th += '<div class="talent-row"><span>' + (typeof artMode !== "undefined" && artMode === "pro" ? icoPro(t.id) + " " : "") + '<span class="tname">' + t.name + '</span> ' +
              "<span class=\"pips\">" + (typeof artMode !== "undefined" && artMode === "pro"
                ? "◆".repeat(lvl) + "◇".repeat(3 - lvl)
                : "●".repeat(lvl) + "○".repeat(3 - lvl)) + "</span>" +
              (lvl >= 3 ? ' <span class="chip done">Máximo</span>' : "") +
              '<br><span class="tdesc">' + t.desc + '</span>' +
              (lvl < 3 ? '<br><span class="talent-state">Próximo ponto: ' + NEXT[t.id][lvl] + '.</span>' : "") +
              '</span><button class="act-btn gold buy" data-act="tal-' + t.id + '" type="button"' +
              (S.talentPts <= 0 || lvl >= 3 ? " disabled" : "") + '>Investir</button></div>';
            AldenorCore.ESPECS_GLOBAIS.filter(function (e) { return e.raiz === t.id; })
              .forEach(function (e) {
                var eq = arv.especs.indexOf(e.id) >= 0;
                var prev = AldenorCore.arvorePreviaEspec(
                  { talents: S.talents, talentPts: S.talentPts, arvore: arv }, e.id);
                th += '<div class="talent-row"><span><b>' + e.nome + '</b> · ' + e.texto +
                  (lvl < 1 ? ' <span class="talent-state">Bloqueada: invista 1 em ' + t.name + '.</span>'
                    : eq ? ' <span class="chip done">Equipada</span>'
                    : prev.ok ? ' <span class="talent-state">Antes: sem efeito.</span>'
                    : ' <span class="talent-state">' + prev.erro + '.</span>') +
                  '</span><button class="act-btn' + (eq ? " alt" : " gold") +
                  '" data-act="espec-' + e.id + '" type="button"' +
                  (!eq && !prev.ok ? " disabled" : "") + '>' +
                  (eq ? "Desequipar" : "Equipar") + '</button></div>';
              });
            if (lvl > 0) {
              var rp = AldenorCore.arvorePreviaReembolsoGlobal(
                { talents: S.talents, talentPts: S.talentPts, arvore: arv }, t.id);
              th += S._habReembolso === t.id
                ? '<p class="menu-note">' + rp.texto + '</p><div class="menu-list">' +
                  '<button class="act-btn gold" data-act="reembolso-confirm-' + t.id +
                  '" type="button">Confirmar reembolso de ' + t.name + '</button>' +
                  '<button class="act-btn alt" data-act="reembolso-cancel" type="button">Cancelar</button></div>'
                : '<button class="act-btn alt" data-act="reembolso-' + t.id +
                  '" type="button">Reembolsar ' + t.name + ' (' + lvl + ')</button>';
            }
          });
        }
        th += back;
        panel.innerHTML = th;
        return;
      }
      if (S.mode === "bag") {
        ensureLootState();
        var setN = equippedCount();
        var tiers = [
          { n: 2, txt: "+5% de dano" },
          { n: 4, txt: "+1 DEF e +10 HP máx" },
          { n: 6, txt: "+15% de XP" },
          { n: 8, txt: "Luz do Amanhecer: Bola de Fogo +4 e cura 5 HP por vitória" }
        ];
        var nextTier = null;
        for (var ti = 0; ti < tiers.length; ti++) if (setN < tiers[ti].n) { nextTier = tiers[ti]; break; }
        var bh2 = "", bUso = "";
        /* Recursos uma vez só, acima das abas; zero não aparece. */
        var bRes = '<div class="list-row bag-resources"><span>Ouro <b>' + fmtNum(S.gold) + '</b></span>' +
          (S.fragments > 0 ? '<span>Fragmentos <b>' + S.fragments + '</b></span>' : "") + '</div>';
        // Grade dos 8 slots: ícone + silhueta quando vazio, raridade
        // por moldura e texto (nunca só cor)
        bh2 += '<div class="slot-grid">';
        DAWN_SLOTS.forEach(function (sd) {
          var ei = equippedItemForSlot(sd.id);
          if (ei) {
            bh2 += '<div class="slot-cell rar-frame-' + ei.rarity + '">' +
              '<canvas width="36" height="36" data-icon="' + luaIconIdOf(ei) + '" data-rar="' + ei.rarity + '" aria-hidden="true"></canvas>' +
              '<span class="slot-label">' + (sd.id === "espada" ? WEAPON_TYPE_LABELS[itemWeaponType(ei)] : sd.label) + '</span>' +
              '<span class="slot-state">' + RARITIES[ei.rarity].name + ' · Nível ' + ei.level + '</span></div>';
          } else {
            bh2 += '<div class="slot-cell empty">' +
              '<canvas width="36" height="36" data-icon="' + sd.id + '" data-rar="" aria-hidden="true"></canvas>' +
              '<span class="slot-label">' + sd.label + '</span>' +
              '<span class="slot-state">vazio</span></div>';
          }
        });
        bh2 += '</div>';
        bh2 += '<div class="speaker">Conjunto Amanhecer · ' + setN + '/8</div>' +
          '<div class="set-tiers">' + tiers.map(function (t) {
            return '<div class="set-tier' + (setN >= t.n ? " on" : "") + '"><span>' +
              (setN >= t.n ? "◆" : "◇") + " " + t.n + " peças</span><span>" + t.txt + "</span></div>";
          }).join("") + '</div>' +
          (nextTier && setN > 0 ? '<p class="menu-note">Próximo bônus com ' + nextTier.n + ' peças equipadas.</p>' : "");
        ensureBagState();
        var bagIds = Object.keys(S.bag).filter(function (id) { return S.bag[id] > 0; });
        if (bagIds.length || costaMark("fragmento_da_mare") || costaMark("fragmento_da_brasa") ||
            costaMark("chave_da_mina") || costaMark("mapa_de_brann") ||
            (costaMark("bau_do_capataz") && S.quests.o_bau_do_capataz === "active") ||
            costaMark("pertences_de_familia") || S.pendingLoot) {
          bUso += '<div class="speaker">Materiais e missão</div>';
          bagIds.forEach(function (id) {
            var c = catalogItem(id);
            var useBtn = (id === "tonico_salino" || id === "infusao_da_mare" || id === "balsamo_da_mina" ||
              AldenorCore.ESPECIES_EXPANSAO.concat(AldenorCore.TROFEUS_ANTIGOS).some(function (e) { return e.drop === id; }))
              ? ' <button class="act-btn alt" data-act="use-bag-' + id + '" type="button">Usar</button>' : '';
            bUso += '<div class="list-row"><b>' + (c ? c.name : escHtml(catalogName(id))) + ' ×' + S.bag[id] + '</b> · ' +
              (id === "tonico_salino" ? "Restaura 6 de MP."
                : id === "infusao_da_mare" ? "Restaura 10 de HP e 2 de MP."
                : id === "balsamo_da_mina" ? "Restaura 15 de HP e 1 de MP."
                : id === "fibra_costeira" ? "Material: Borin reforça equipamento da Costa com 1 fibra."
                : id === "minerio_das_minas" ? "Material: Borin reforça equipamento das Minas com 1 minério."
                : "Material comerciável com Tomas.") + useBtn + '</div>';
          });
          if (costaMark("pertences_de_familia") && S.quests.destrocos_de_familia === "active")
            bUso += '<div class="list-row"><b>Pertences de família</b> · embrulhados em pano azul. Leve a Tomas.</div>';
          if (costaMark("fragmento_da_mare"))
            bUso += '<div class="list-row"><b>' + icoSvg("faisca") + 'Fragmento da Maré</b> · item-chave do Capítulo II.</div>';
          if (costaMark("fragmento_da_brasa"))
            bUso += '<div class="list-row"><b>' + icoSvg("faisca") + 'Fragmento da Brasa</b> · item-chave do Capítulo II.</div>';
          if (costaMark("chave_da_mina"))
            bUso += '<div class="list-row"><b>Chave da Mina</b> · abre o portão do Coração da Mina.</div>';
          if (costaMark("mapa_de_brann"))
            bUso += '<div class="list-row"><b>Mapa de Brann</b> · rota 01→02→03→05→06→07→08→09→10, ramal do baú 03↔04, descansos nas salas 06 e 09.</div>';
          if (costaMark("bau_do_capataz") && S.quests.o_bau_do_capataz === "active")
            bUso += '<div class="list-row"><b>Baú do capataz</b> · com a lista do pessoal do turno. Leve a Brann.</div>';
          if (S.pendingLoot)
            bUso += '<div class="list-row"><b>' + catalogName(S.pendingLoot) + '</b> · guardado para resgate com Maren, Tomas ou Brann (abra espaço e fale com um deles).</div>';
        }
        var bPecas = (S.fragments > 0
            ? '<p class="menu-note">Fragmentos: 3 rerolam · 10 sobem a raridade</p>' : "") +
          (S.inventory.length ? '<div id="lootList"></div>'
            : '<p class="menu-note">Nenhuma peça ainda. Monstros derrubam itens; chefes, sempre.</p>');
        var bCons = '<div class="menu-list">' +
          '<button class="act-btn" data-act="use-pot" type="button"' + (S.potions <= 0 || S.hp >= effMaxHp() ? " disabled" : "") + '><span>' + icoPro("pocao") + 'Poção de cura</span><span>×' + S.potions + '</span></button>' +
          '<button class="act-btn" data-act="use-ess" type="button"' + (S.ess <= 0 || S.mp >= effMaxMp() ? " disabled" : "") + '><span>' + icoPro("essencia") + 'Essência</span><span>×' + S.ess + '</span></button>' +
          (S.elixirs > 0 ? '<button class="act-btn" data-act="use-elixir" type="button"><span>' + icoPro("elixir") + 'Elixir</span><span>×' + S.elixirs + '</span></button>' : "") +
          '</div>' +
          (restorativeCount() >= RESTORATIVE_CAP
            ? '<p class="menu-note">Consumíveis no limite (' + restorativeCount() + "/" + RESTORATIVE_CAP + "). Use um para abrir espaço.</p>" : "");
        var bagTabs = [["equipado", "Equipado"], ["pecas", "Peças" + (S.inventory.length ? " (" + S.inventory.length + ")" : "")], ["uso", "Uso"]];
        panel.innerHTML = menuHead("Mochila") + bRes +
          menuTabsHtml("bag", bagTabs, "Mochila") +
          menuPanelHtml("bag", "equipado", bh2) +
          menuPanelHtml("bag", "pecas", bPecas) +
          menuPanelHtml("bag", "uso", bCons + bUso) + back;
        var lootList = panel.querySelector("#lootList");
        /* r124 (A2 124): ordem só de exibição (save intacto) —
           equipado, raridade, nível. */
        S.inventory.slice().sort(function (a, b) {
          var ea = S.equipped[a.slot] === a.id ? 0 : 1;
          var eb = S.equipped[b.slot] === b.id ? 0 : 1;
          return ea - eb || b.rarity - a.rarity || (b.level || 0) - (a.level || 0);
        }).forEach(function (it) {
          var sd = slotDef(it.slot);
          var rar = RARITIES[it.rarity];
          var isEq = S.equipped[it.slot] === it.id;
          var eqIt = equippedItemForSlot(it.slot);
          var cmpTxt;
          if (isEq) cmpTxt = "Equipado.";
          else if (!eqIt) cmpTxt = "Slot vazio: equipar soma " + itemStatsText(it) + ".";
          else {
            var diffs = [];
            [["atk", "ATK"], ["def", "DEF"], ["hp", "HP máx"], ["mp", "MP máx"]].forEach(function (pr) {
              var d = (it[pr[0]] || 0) - (eqIt[pr[0]] || 0);
              if (d !== 0) diffs.push(pr[1] + " " + (d > 0 ? "▲+" + d : "▼" + d));
            });
            cmpTxt = "vs. equipado: " + (diffs.length ? diffs.join(" · ") : "atributos iguais") + ".";
          }
          var row = document.createElement("div");
          row.className = "loot-item rar-frame-" + it.rarity;
          var expanded = bagExpandedId === it.id;
          row.innerHTML =
            '<button class="loot-head loot-toggle" data-act="bag-toggle-' + it.id +
            '" type="button" aria-expanded="' + expanded + '" aria-controls="loot-detail-' + it.id + '">' +
            '<canvas width="36" height="36" data-icon="' + luaIconIdOf(it) + '" data-rar="' + it.rarity + '" aria-hidden="true"></canvas>' +
            '<div><div class="lname"></div><div class="lmeta"></div></div>' +
            '<span class="loot-chev" aria-hidden="true">' + (expanded ? "▾" : "▸") + '</span></button>' +
            (expanded
              ? '<div class="loot-detail" id="loot-detail-' + it.id + '"><div class="lmeta lst"></div>' +
                '<div class="loot-flavor"></div>' +
                '<div class="lcmp"></div>' +
                '<div class="lactions">' +
                '<button class="act-btn alt" data-act="lock-' + it.id + '" type="button">' +
                (it.locked ? "Destravar" : "Travar") + '</button>'
              : '<div class="lmeta lst"></div><div class="loot-flavor" hidden></div><div class="lcmp" hidden></div>') +
            (expanded ? (
            (isEq
              ? '<button class="act-btn" data-act="uneq-' + it.slot + '" type="button">Desequipar</button>'
              : '<button class="act-btn gold" data-act="eq-' + it.id + '" type="button"' +
                (weaponAllowedForClass(it) ? "" : " disabled") + '>Equipar</button>') +
            /* Ação que não existe para a peça não nasce desabilitada. */
            (!it.catalogId && !isLuaItem(it)
              ? '<button class="act-btn alt" data-act="reroll-' + it.id + '" type="button"' + (S.fragments < 3 ? " disabled" : "") + '>Trocar por sorteada (3 fragmentos)</button>' +
                (!(it.rarity >= 4) ? '<button class="act-btn alt" data-act="uprar-' + it.id + '" type="button"' + (S.fragments < 10 ? " disabled" : "") + '>Subir raridade (10 fragmentos)</button>' : "") +
                (function () { var rc = reforgeLevelCost(it);
                  return rc === null ? "" : '<button class="act-btn alt" data-act="reforge-' + it.id + '" type="button"' +
                    (S.fragments < rc ? " disabled" : "") + '>' +
                    (reforgeConfirmId === it.id ? "Confirmar reforja" :
                      "Reforjar nível " + (it.level || 1) + "→" + S.lvl + " (" + rc + " fragmentos)") +
                    '</button>'; })()
              : "") +
            (isLuaItem(it) ? '<button class="act-btn alt" data-act="colecionador-' + it.id + '" type="button">Trocar com o Colecionador de Olhos</button>' : '') +
            (!isEq && !it.locked && !(it.catalogId && KIT_ITEMS[it.catalogId])
              ? '<button class="act-btn alt" data-act="discard-' + it.id + '" type="button">' +
                (discardConfirmId === it.id ? "Confirmar descarte" : "Descartar") + '</button>' : "") +
            '</div></div>') : '');
          var nm = row.querySelector(".lname");
          nm.textContent = it.name;
          nm.classList.add("rar-" + it.rarity); // Etapa 5: cor por tema, contraste ≥4,5:1
          row.querySelector(".lmeta").textContent =
            (it.slot === "espada" ? WEAPON_TYPE_LABELS[itemWeaponType(it)] : sd.label) +
            " · " + rar.name + " · nível " + it.level + (isEq ? " · equipado" : "") +
            (it.locked ? " · travado" : "") +
            ((it.grade || 0) > 0 ? " · reforçado +1" : "");
          row.querySelector(".lst").textContent = itemStatsText(it);
          row.querySelector(".loot-flavor").textContent = it.catalogId
            ? (KIT_ITEMS[it.catalogId] ? "Presente de Eldrin na cerimônia do Capítulo II."
              : MINAS_EQUIPMENT.indexOf(it.catalogId) >= 0
              ? "Peça das Minas de Brasa. Borin pode reforçá-la uma vez com Minério do Amanhecer."
              : "Peça da Costa do Naufrágio. Borin pode reforçá-la uma vez com Fibra Costeira.")
            : isLuaItem(it) ? (LUA_FLAVOR[luaArteOf(it)] || "Peça da Lua Sangrenta.")
            : "";
          row.querySelector(".lcmp").textContent = (!weaponAllowedForClass(it)
            ? classById(S.player.class).name + " não usa " +
              WEAPON_TYPE_LABELS[itemWeaponType(it)].toLowerCase() + "."
            : cmpTxt) +
            (!it.catalogId && !isLuaItem(it)
              ? " Trocar sorteia outra peça: " + rerollWorsenChance(it.rarity) +
                "% de sair raridade menor" + (isEq ? ", e desequipa esta" : "") + "."
              : "");
          lootList.appendChild(row);
        });
        paintPanelIcons();
        return;
      }
      if (S.mode === "bestiary") {
        var tier2Ids = ENEMIES_TIER2.filter(function (e2) {
          return COSTA_LOOT[e2.id] || MINAS_LOOT[e2.id];
        }).map(function (e2) { return e2.id; });
        var totalE = Object.keys(ENEMIES).length + tier2Ids.length;
        var seenN = Object.keys(ENEMIES).concat(tier2Ids)
          .filter(function (k) { return S.seen[k]; }).length;
        var bh = "", bLua = "", bCosta = "", bMinas = "";
        /* Registro da Lua Sangrenta (adição r16): o evento tinha
           relógio, mobs e drops, mas nenhum lugar no jogo contava
           quando volta, quantas luas o herói viveu nem quais das 12
           peças já caíram. Tudo derivado do estado existente. */
        var luaSt = AldenorCore.luaStatusOf(S.luaSangrenta, clockNow());
        var luaOwned = {};
        S.inventory.forEach(function (it) { var a = luaArteOf(it); if (a) luaOwned[a] = true; });
        var luaArtes = Object.keys(LUA_ICONS);
        var luaN = luaArtes.filter(function (a) { return luaOwned[a]; }).length;
        var luaQuando = AldenorCore.luaJanelaTextoOf(S.luaSangrenta, clockNow(), !!S.luaTalisma); // r186 faixa, sem revelar sorteio
        var luaConhecida = luaSt.eventos > 0 || (S.luaSangrenta && S.luaSangrenta.avisadaNoite >= 0) || luaN > 0;
        if (luaConhecida) bLua += '<p class="menu-note">' + luaQuando + '<br>' +
          '<span class="talent-state">' +
          (luaSt.eventos ? 'Luas vividas: ' + luaSt.eventos + ' · ' : '') +
          (S.luaGolemVitorias ? 'Golem derrotado: ' + S.luaGolemVitorias + 'x · ' : '') +
          'Peças da Lua: ' + luaN + '/12</span></p>' +
          '<div class="slot-grid">' + luaArtes.map(function (a) {
            return '<div class="slot-cell' + (luaOwned[a] ? "" : " empty") + '">' +
              '<canvas width="36" height="36" data-icon="lua:' + a + '" data-rar="' +
              (luaOwned[a] ? "4" : "") + '" aria-hidden="true"></canvas>' +
              '<span class="slot-label">' + (luaOwned[a] ? LUA_NAME_BY_ARTE[a] : "???") +
              '</span></div>';
          }).join("") + '</div>';
        var bestFim = AldenorCore.bestiarioCompletoOf(S.seen, Object.keys(ENEMIES).concat(tier2Ids));
        if (bestFim.completo) { ensureEndgame().bestiarioTitulo = true;
          bh += '<div class="objective"><b>Página final do Bestiário</b> — ' + bestFim.vistos + '/' + bestFim.total +
            ' criaturas registradas. Título: <b>' + bestFim.titulo + '</b>. ' +
            'Cada nome aqui foi encontrado por você; nenhum foi contado antes da hora.</div>'; }
        var bResumo = '<div class="collect-summary"><span>Descobertos <b>' + seenN + '/' + totalE + '</b></span>' +
          '<span class="prog-track"><span class="prog-fill" style="width:' + Math.round(100 * seenN / totalE) + '%"></span></span></div>';
        /* r41: ordem de progressão — Cap. I primeiro (o que o herói
           novo encontra), depois Costa/Minas; antes o Bestiário abria
           com ??? da Costa e os mobs iniciais ficavam no fim. */
        var BEST_HABITAT = { slime: "Arredores de Pedraverde", goblin: "Floresta de Pedraverde",
          wolf: "Floresta de Pedraverde", skeleton: "Arredores de Pedraverde", bat: "Cripta", spider: "Cripta",
          golem: "Cripta", king: "Cripta", dragon: "Fortaleza Negra",
          caramujo_de_bronze: "Margem do lago, na chuva — recolhido protege; na saída, vulnerável",
          enxame_olhos: "Lua Sangrenta", vigia_carmesim: "Lua Sangrenta",
          tecela_carmesim: "Lua Sangrenta", golem_sangue: "Lua Sangrenta" };
        AldenorCore.ESPECIES_EXPANSAO.forEach(function (e) {
          BEST_HABITAT[e.id] = e.habitat + " — " + e.pista; });
        var HAB_ORD = ["Arredores de Pedraverde", "Floresta de Pedraverde", "Cripta", "Fortaleza Negra", "Lua Sangrenta"];
        Object.keys(ENEMIES).sort(function (a, b) {
          var ha = HAB_ORD.indexOf(BEST_HABITAT[a]), hb = HAB_ORD.indexOf(BEST_HABITAT[b]);
          return ha - hb || ENEMIES[a].hp - ENEMIES[b].hp;
        }).forEach(function (k) {
          var e = ENEMIES[k];
          if (S.seen[k]) {
            bh += '<div class="best-row"><canvas width="44" height="44" data-enemy="' + k + '" aria-hidden="true"></canvas>' +
              '<span><span class="best-name">' + e.name + '</span><br>' +
              '<span class="best-meta">HP ' + e.hp + ' · ATK ' + e.atk + ' · DEF ' + e.def +
              ' · Derrotado: ' + (S.killTypes[k] || 0) + 'x · ' + BEST_HABITAT[k] + '</span></span></div>';
          } else {
            bh += '<div class="best-row"><canvas width="44" height="44" data-enemy="' + k + '" data-unseen="1" aria-hidden="true"></canvas>' +
              '<span><span class="best-name">???</span><br>' +
              '<span class="best-meta">Não encontrado</span></span></div>'; // leva155 anti-spoiler Cap I
          }
        });
        /* r169 habitat vivo + anti-spoiler: região não visitada não
           é nomeada p/ mob não-visto; habitat só p/ quem já viu. */
        var BEST_HABITAT_T2 = { harpia_da_costa: "Poleiro do Farol Partido",
          brigao_do_naufragio: "Destroços e ponte da Costa",
          arqueiro_renegado: "Ruínas submersas da Costa",
          caranguejo_blindado: "Cofre retido da Costa",
          afogado: "Galeria de gelo e abrigo dos feridos",
          sentinela_do_farol: "Salão do Farol Partido",
          enguia_de_vidro: "Poças da praia da Costa",
          harpia_rainha: "Topo do Farol Partido",
          golem_de_cinza: "Galeria das Minas de Brasa",
          salamandra_de_brasa: "Canal de escórias das Minas",
          cultista_da_forja: "Pátio das forjas das Minas",
          morcego_de_fumaca: "Galeria da fumaça das Minas",
          capataz_possuido: "Portão das Minas de Brasa",
          mineira_afogada: "Galeria Inundada das Minas",
          verme_de_brasa: "Canal de escórias do Coração",
          forjador_cego: "Coração da Mina" };
        var visitedCosta = !!(S.visitedMaps && S.visitedMaps[COSTA_MAP_ID]);
        var visitedMinas = !!(S.visitedMaps && S.visitedMaps[MINAS_MAP_ID]);
        ENEMIES_TIER2.filter(function (e2) { return COSTA_LOOT[e2.id] || MINAS_LOOT[e2.id]; })
          .sort(function (a, b) { return ((MINAS_LOOT[a.id] ? 1 : 0) - (MINAS_LOOT[b.id] ? 1 : 0)) || a.hp - b.hp; }).forEach(function (e2) {
          if (S.seen[e2.id]) {
            var chE = challengeOf(e2);
            var elemTxt = chE && chE.affinity
              ? '<br><span class="best-meta">Afinidade ' +
                ELEMENT_LABELS[chE.affinity].toLowerCase() +
                (e2.boss
                  ? " · couraça de chefe: " +
                    ELEMENT_LABELS[ELEMENT_OPPOSITE[chE.affinity]].toLowerCase() +
                    " abre cadeado sem ×2 · resiste a " +
                    ELEMENT_LABELS[chE.affinity].toLowerCase() + " ×0,85"
                  : " · fraco a " +
                    ELEMENT_LABELS[ELEMENT_OPPOSITE[chE.affinity]].toLowerCase() + " ×2" +
                    " · resiste a " + ELEMENT_LABELS[chE.affinity].toLowerCase() + " ×0,5") +
                (chE.immune && chE.immune.length
                  ? " · imune a " + chE.immune.map(function (el) {
                      return ELEMENT_LABELS[el].toLowerCase();
                    }).join(", ")
                  : "") + "</span>"
              : '<br><span class="best-meta">Sem afinidade elemental · nenhum elemento tem vantagem aqui</span>';
            var alvo = MINAS_LOOT[e2.id] ? "minas" : "costa";
            var linha = '<div class="best-row"><canvas width="44" height="44" data-costa-enemy="' + e2.id + '" aria-hidden="true"></canvas>' +
              '<span><span class="best-name">' + e2.name + '</span><br>' +
              '<span class="best-meta">HP ' + e2.hp + ' · ATK ' + e2.atk + ' · DEF ' + e2.def +
              ' · Derrotado: ' + (S.killTypes[e2.id] || 0) + 'x' +
              (BEST_HABITAT_T2[e2.id] ? ' · ' + BEST_HABITAT_T2[e2.id] : '') +
              '</span>' + elemTxt + '</span></div>';
            if (alvo === "minas") bMinas += linha; else bCosta += linha;
          } else {
            var alvo = MINAS_LOOT[e2.id] ? "minas" : "costa";
            var linha = '<div class="best-row"><canvas width="44" height="44" data-enemy="slime" data-unseen="1" aria-hidden="true"></canvas>' +
              '<span><span class="best-name">???</span><br>' +
              '<span class="best-meta">Não encontrado' +
              (MINAS_LOOT[e2.id] ? (visitedMinas ? ' · Minas de Brasa' : '')
                : (visitedCosta ? ' · Costa do Naufrágio' : '')) +
              '</span></span></div>';
            if (alvo === "minas") bMinas += linha; else bCosta += linha;
          }
        });
        /* Região não visitada não ganha nome de aba (anti-spoiler). */
        var bestTabs = [["pedraverde", "Pedraverde"],
          ["costa", visitedCosta ? "Costa" : "Além"]];
        if (visitedMinas) bestTabs.push(["minas", "Minas"]);
        else bCosta += bMinas;
        if (luaConhecida) bestTabs.push(["lua", "Lua"]);
        panel.innerHTML = menuHead("Bestiário") + bResumo +
          menuTabsHtml("bestiary", bestTabs, "Bestiário") +
          menuPanelHtml("bestiary", "pedraverde", bh) +
          menuPanelHtml("bestiary", "costa", bCosta) +
          (visitedMinas ? menuPanelHtml("bestiary", "minas", bMinas) : "") +
          (luaConhecida ? menuPanelHtml("bestiary", "lua", bLua) : "") + back;
        paintPanelIcons();
        panel.querySelectorAll("canvas[data-enemy]").forEach(function (cv) {
          paintEnemyThumb(cv, cv.dataset.enemy, !cv.dataset.unseen);
        });
        panel.querySelectorAll("canvas[data-costa-enemy]").forEach(function (cv) {
          var ce2 = tier2ById(cv.dataset.costaEnemy);
          if (!ce2 || !cv.getContext) return;
          var g2 = cv.getContext("2d");
          g2.imageSmoothingEnabled = false;
          g2.fillStyle = "#1E2C38"; g2.fillRect(0, 0, cv.width, cv.height);
          var spr2 = TIER2_SPRITES[ce2.id] ? TIER2_SPRITES[ce2.id]() : GOBLIN;
          var pal2 = TIER2_PALS[ce2.id] ? Object.assign({}, PAL, TIER2_PALS[ce2.id]) : PAL;
          drawSpriteCtx(g2, spr2, pal2, 6, 6, 2, false);
        });
        return;
      }
      if (S.mode === "achv") {
        AldenorCore.conquistasRetroativasOf(S).forEach(function (id) { S.achv[id] = true; }); // r197 so provadas
        var doneN = ACHIEVEMENTS.filter(function (a) { return S.achv[a.id]; }).length;
        var questsDone = ["slimes", "goblins", "shrooms"].filter(function (q) { return S.quests[q] === "done"; }).length;
        var achvRatio = {
          firstblood: Math.min(S.kills, 1) / 1,
          slayer10: Math.min(S.kills, 10) / 10,
          lvl5: Math.min(S.lvl, 5) / 5,
          rich: Math.min(S.gold, 150) / 150,
          quests3: questsDone / 3
        };
        var achvProg = {
          firstblood: Math.min(S.kills, 1) + "/1",
          slayer10: Math.min(S.kills, 10) + "/10",
          lvl5: Math.min(S.lvl, 5) + "/5",
          rich: Math.min(S.gold, 150) + "/150",
          quests3: questsDone + "/3"
        };
        var aPend = "", aDone = "";
        var aResumo = '<div class="collect-summary"><span>Completas <b>' + doneN + '/' + ACHIEVEMENTS.length + '</b></span>' +
          '<span class="prog-track"><span class="prog-fill" style="width:' + Math.round(100 * doneN / ACHIEVEMENTS.length) + '%"></span></span></div>';
        /* Perto de completar primeiro; mensurável ganha barra. */
        var fixadaId = ensureJornada().fixada;
        ACHIEVEMENTS.slice().sort(function (a, b) {
          if (a.id === fixadaId) return -1; if (b.id === fixadaId) return 1;
          return (achvRatio[b.id] || 0) - (achvRatio[a.id] || 0);
        }).forEach(function (a) {
          var done = !!S.achv[a.id];
          var linha = '<div class="list-row achv-row"><div class="achv-main"><b>' +
            (done ? "◆ " : "◇ ") + a.name + '</b>' +
            '<br><span class="talent-state">' + a.desc +
            (achvProg[a.id] && !done ? ' · ' + achvProg[a.id] : "") + '</span>' +
            (!done && achvRatio[a.id] !== undefined && achvRatio[a.id] > 0
              ? '<span class="prog-track"><span class="prog-fill" style="width:' +
                Math.round(100 * achvRatio[a.id]) + '%"></span></span>' : "") +
            '</div>' +
            (done ? "" : '<button class="act-btn alt" data-act="fixar-' + a.id + '" type="button" aria-pressed="' +
              (fixadaId === a.id) + '">' + (fixadaId === a.id ? "Desfixar" : "Fixar") + '</button>') +
            '</div>';
          if (done) aDone += linha; else aPend += linha;
        });
        var noites = Math.floor(clockNow() / 300);
        var registro = '<p class="menu-note"><b>Registro da jornada</b><br>' +
          'Nível ' + S.lvl + ' · ' + (S.kills || 0) + ' monstros derrotados · ' +
          (S.steps || 0) + ' passos · ' + noites + (noites === 1 ? ' noite' : ' noites') + ' em Aldenor' +
          ((S.luaSangrenta && S.luaSangrenta.eventos)
            ? ' · ' + S.luaSangrenta.eventos + (S.luaSangrenta.eventos === 1 ? ' Lua Sangrenta enfrentada' : ' Luas Sangrentas enfrentadas') : '') +
          ' · ' + questsDone + '/3 missões de Pedraverde</p>';
        var achvTabs = [["pendentes", "Pendentes"], ["completas", "Completas" + (doneN ? " (" + doneN + ")" : "")]];
        panel.innerHTML = menuHead("Conquistas") + aResumo +
          menuTabsHtml("achv", achvTabs, "Conquistas") +
          menuPanelHtml("achv", "pendentes", aPend || '<p class="menu-note">Nenhuma pendente. Todas completas.</p>') +
          menuPanelHtml("achv", "completas", registro + (aDone || '<p class="menu-note">Nenhuma ainda. A primeira vitória conta.</p>')) + back;
        return;
      }
      if (S.mode === "help") {
        /* Ajuda progressiva: Capítulo II só depois de descoberto. */
        var helpTabs = [["comeco", "Começar"], ["batalha", "Batalha"], ["jornada", "Jornada"], ["guia", "Guia"]];
        var hComeco = '<ul class="help-list">' +
          '<li><b>Andar</b> com o joystick ou as setas/WASD. <b>Agir</b> com o botão A, E ou Enter.</li>' +
          '<li>O <b>◆ no minimapa</b> é o objetivo; o <b>traçado dourado</b> no chão guia até ele. Dá para desligar em Ajustes, na aba Acessibilidade.</li>' +
          '<li>Fale com <b>Eldrin</b>, treine na <b>floresta</b> ao norte, compre com <b>Borin</b> e descanse com <b>Mira</b>, que cura de graça.</li>' +
          '<li>Missões com <b>Lia, Borin e Mira</b>. A leste, junto ao lago, a <b>Cripta Sombria</b> guarda um mini-chefe. À noite há lobos.</li>' +
          '<li>Com <b>nível 4</b> ou mais e poções na mochila, siga a estrada até a <b>Fortaleza Negra</b> e enfrente Malachar.</li>' +
          (ceremonyDone()
            ? '<li>A <b>estrada ao sul</b> leva à <b>Costa do Naufrágio</b>: Maren no Farol Partido, Tomas e Irmã Lúcia no acampamento.</li>' : '') +
          (fragmentProgress("fragmento_da_mare")
            ? '<li>Com o <b>Fragmento da Maré</b>, a <b>estrada das Minas</b> leva às <b>Minas de Brasa</b>, onde Brann espera no acampamento de resgate.</li>' : '') +
          '</ul>';
        var hBatalha = '<ul class="help-list">' +
          '<li>Leia a <b>intenção do inimigo</b> antes de agir. <b>Defender</b> vence contra golpe pesado anunciado: corta o dano pela metade e, se absorver golpe pesado ou ataque grande, contra-ataca. <b>Corte Brutal</b> interrompe o golpe pesado.</li>' +
          '<li><b>Postura de Ferro</b> rende em luta longa: +4 de defesa até o fim, e reusar não consome. <b>Recuar</b> sai do alcance corpo a corpo.</li>' +
          (ceremonyDone()
            ? '<li>Leia a <b>distância</b> e o alcance da arma. Nas rodadas 1, 4, 7… o inimigo prepara um <b>ataque grande com cadeados</b>: abra todos com o status, elemento ou dano pedidos para interromper. Encostado, troque para a arma curta.</li>' +
              '<li><b>Elementos</b>: fogo↔gelo e luz↔sombra. O oposto da afinidade causa ×2, o mesmo elemento ×0,5 e <b>imunidade causa 0</b>. Chefes do Capítulo II têm couraça: sem ×2 e resistem ×0,85. Ataque básico que acerta devolve <b>1 de MP</b>.</li>' : '') +
          (fragmentProgress("fragmento_da_mare")
            ? '<li>Com dois inimigos, escolha o <b>alvo</b> (tecla Q) e leia as duas intenções.</li>' : '') +
          '<li>Em batalha, no máximo <b>3 consumíveis</b> de restauração. A mochila guarda até <b>99 consumíveis</b> de restauração; recompensa que não cabe vira ouro.</li>' +
          '</ul>';
        var hJornada = '<ul class="help-list">' +
          '<li><b>Talentos</b>: 1 ponto por nível. Peças do Amanhecer dão bônus com 2, 4, 6 e 8 equipadas.</li>' +
          '<li><b>Fragmentos do Amanhecer</b> (moeda da forja, não os fragmentos da história do Capítulo II): 3 trocam uma peça por outra sorteada (a mochila mostra a chance de piorar) e 10 sobem a raridade com garantia, até Lendário. Peça repetida só vira <b>Fragmento</b> quando o conjunto daquela raridade já está completo. Desmontar na forja do Borin rende fragmentos por raridade.</li>' +
          '<li><b>Borin e Tomas compram da mochila</b>: o que sobra vira ouro; peça rara ou equipada pede confirmação.</li>' +
          (S.bossDead
            ? '<li><b>Relíquias de dificuldade</b> em Ajustes, na aba Jornada: Conto, Aventura ou Desafio, Vigor, Sem Poções, Sem Fuga e o aperto cronometrado. Inimigos <b>Elite</b> têm HP ×1,5 e drop garantido.</li>' : '') +
          (S.capitulo2Concluido
            ? '<li><b>Novo Jogo+</b>: recomece mantendo nível e equipamentos, com inimigos mais fortes e <b>XP e ouro +25% por tier</b>.</li>' : '') +
          ((S.luaSangrenta && (S.luaSangrenta.eventos || S.luaSangrenta.avisadaNoite >= 0))
            ? '<li>Na <b>Lua Sangrenta</b>, Pedraverde é refúgio e o campo fica carmesim: drops só de Raro para cima, e o <b>Golem de Sangue</b> guarda o único Mítico do jogo.</li>' : '') +
          '<li><b>O que sai do aparelho</b>: a jornada solo fica só aqui; as fontes vêm do Google Fonts ao abrir; no cooperativo, a campanha da dupla fica no servidor do jogo. Sem rastreadores nem anúncios.</li>' +
          '</ul>';
        var ga = guiaAjuda();
        var hGuia = '<p class="menu-note"><b>Guia contextual</b> — dicas no momento certo, sem recompensa. Perfil: <b>' +
          ({ completo: "Completo", novidades: "Só novidades", desligado: "Desligado" })[ga.perfil] + '</b></p>' +
          '<div class="actions">' +
          [["completo", "Completo"], ["novidades", "Só novidades"], ["desligado", "Desligado"]].map(function (p) {
            return '<button class="act-btn' + (ga.perfil === p[0] ? " gold" : "") +
              '" data-act="guia-perfil-' + p[0] + '" type="button">' + p[1] + '</button>'; }).join("") +
          '<button class="act-btn alt" data-act="guia-pular" type="button">Pular tudo</button>' +
          '<button class="act-btn" data-act="guia-treino" type="button">Treinar dupla (simulação)</button></div>' +
          AldenorCore.GUIA_LICOES.map(function (l) {
            var est = ga.licoes[l.id] || "disponível";
            return '<div class="shop-row"><span class="shop-txt"><span class="item-name">' + l.titulo +
              '</span> <span class="item-desc">(' + est + ')</span><br><span class="item-desc">' +
              l.texto + ' ' + l.toque + ' ' + l.teclado + '</span></span>' +
              '<button class="act-btn buy" data-act="guia-rever-' + l.id + '" type="button">Rever</button></div>';
          }).join("");
        panel.innerHTML = menuHead("Ajuda") +
          menuTabsHtml("help", helpTabs, "Ajuda") +
          menuPanelHtml("help", "comeco", hComeco) +
          menuPanelHtml("help", "batalha", hBatalha) +
          menuPanelHtml("help", "jornada", hJornada) +
          menuPanelHtml("help", "guia", hGuia) + back;
        return;
      }
      if (S.mode === "save") {
        var backupLabel = lastValidSnapshot
          ? (lastValidSnapshot.name || "Kael") + " · Nível " + lastValidSnapshot.lvl + " · " +
            locLabel(lastValidSnapshot.mapId, lastValidSnapshot.px, lastValidSnapshot.py) + " · " + lastValidSnapshot.gold + " ouro"
          : "";
        var sh = "", shCodigo = "";
        var autoExists = autosaveExists();
        var autoValid = null, autoWhen = "";
        if (autoExists) {
          var raPanel = readAutosave();
          if (raPanel.ok) { autoValid = raPanel.payload; autoWhen = fmtSaveDate(raPanel.savedAt); }
        }
        for (var i = 0; i < 3; i++) {
          var meta = saveSlots[i];
          sh += '<div class="save-row"><span class="slot-label"></span>' +
            '<span><button class="act-btn buy" data-act="save-' + i + '" type="button">Salvar</button> ' +
            '<button class="act-btn buy" data-act="load-' + i + '" type="button"' + (meta ? "" : " disabled") + '>Carregar</button></span></div>';
          if (saveConfirmSlot === i && meta) {
            sh += '<div class="confirm-note">Sobrescrever o slot ' + (i + 1) + '? O progresso guardado nele (' +
              meta.label + ') será substituído pelo atual.</div>' +
              '<div class="confirm-row"><button class="act-btn gold" data-act="save-confirm-' + i + '" type="button">Confirmar sobrescrever</button>' +
              '<button class="act-btn alt" data-act="save-cancel" type="button">Cancelar</button></div>';
          }
          if (loadConfirmSlot === i && meta) {
            sh += '<div class="confirm-note">Carregar o slot ' + (i + 1) + ' (' + meta.label +
              ')? Seu progresso atual da sessão será substituído.</div>' +
              '<div class="confirm-row"><button class="act-btn gold" data-act="load-confirm-' + i + '" type="button">Confirmar carregar</button>' +
              '<button class="act-btn alt" data-act="load-cancel" type="button">Cancelar</button></div>';
          }
        }
        sh += '<p class="menu-note">' +
          (lsAvailable && autosaveEnabled
            ? 'Guardado neste navegador. O save automático grava após mudanças importantes; retome pelo Continuar.'
            : 'Sem save automático neste navegador: exporte o código, na aba Código, antes de fechar.') + '</p>';
        if (!lsAvailable) {
          sh += '<div class="auto-session-note"></div><div class="auto-last-write"></div>';
        } else {
          sh += '<div class="save-row"><span>Save automático: <b>' + (autosaveEnabled ? "Ligado" : "Desligado") + '</b></span>' +
            '<span><button class="act-btn buy" data-act="auto-toggle" type="button" aria-pressed="' + (autosaveEnabled ? "true" : "false") + '">' + (autosaveEnabled ? "Desligar" : "Ligar") + '</button></span></div>' +
            '<div class="save-meta">Save automático guardado: <b class="auto-info">' + (autoExists ? "" : "nenhum ainda") + '</b></div>' +
            '<div class="auto-last-write"></div>' +
            '<div class="auto-session-note"></div>';
          if (autoDeleteConfirm && autoExists) {
            sh += '<div class="confirm-note">Apagar o save automático deste navegador? Seu progresso atual, os slots manuais e os códigos exportados não mudam.</div>' +
              '<div class="actions"><button class="act-btn gold" data-act="auto-delete-confirm" type="button">Confirmar apagar</button>' +
              '<button class="act-btn alt" data-act="auto-delete-cancel" type="button">Cancelar</button></div>';
          } else {
            sh += '<div class="actions"><button class="act-btn alt" data-act="auto-delete" type="button"' + (autoExists ? "" : " disabled") + '>Apagar save automático</button></div>';
          }
        }
        shCodigo += '<p class="menu-note">O código leva a jornada a outro aparelho. Quem tiver o código pode carregá-la: guarde como uma chave.</p>' +
          '<label class="save-code-label" for="saveCode">Código da jornada</label>' +
          '<textarea class="save-code" id="saveCode" placeholder="Exporte, ou cole aqui um código para importar"></textarea>' +
          '<div class="actions">' +
          '<button class="act-btn gold" data-act="save-export" type="button">Exportar código</button>' +
          '<button class="act-btn" data-act="save-download" type="button">Baixar arquivo</button>' +
          '<button class="act-btn" data-act="save-import" type="button">Importar código</button>' +
          (lastValidSnapshot
            ? '<button class="act-btn alt" data-act="save-restore" type="button">Restaurar backup da sessão</button>' +
              '<p class="menu-note">Backup: ' + backupLabel + '</p>' : "") +
          '</div>';
        var saveTabs = [["slots", "Slots"], ["codigo", "Código"]];
        panel.innerHTML = menuHead("Salvar") +
          (S.msg ? '<div class="log" role="status"></div>' : "") +
          menuTabsHtml("save", saveTabs, "Salvar") +
          menuPanelHtml("save", "slots", sh) +
          menuPanelHtml("save", "codigo", shCodigo) + back;
        var logEl = panel.querySelector(".log");
        if (logEl) logEl.textContent = S.msg;
        var slotLabels = panel.querySelectorAll(".slot-label");
        for (var si2 = 0; si2 < 3; si2++)
          slotLabels[si2].textContent = "Slot " + (si2 + 1) + " — " + (saveSlots[si2] ? saveSlots[si2].label : "vazio");
        refreshAutosavePanelNotes();
        var autoInfoEl = panel.querySelector(".auto-info");
        if (autoInfoEl && autoExists)
          autoInfoEl.textContent = autoValid
            ? cleanName(autoValid.name) + " · Nível " + autoValid.lvl + " · " + locLabel(autoValid.mapId) + (autoWhen ? " · " + autoWhen : "")
            : "inválido — ele é ignorado ao abrir o jogo";
        return;
      }
    }

