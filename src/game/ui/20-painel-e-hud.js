    /* ---------- Painel / HUD ---------- */
    var panel = document.getElementById("panel");
    function objectiveText() {
      if (doisDeTresDone())
        return FECHAMENTO_CARD_TITLE + " " + FECHAMENTO_HOOK +
          (doisDeTresPending() ? " Bálsamo da Mina guardado com Eldrin." : "");
      if (doisDeTresActive())
        return "Dois de três: volte a Pedraverde e mostre os dois Fragmentos a Eldrin.";
      if (S.bossDead && !ceremonyDone())
        return "Capítulo I concluído: Malachar caiu. Volte a Pedraverde e fale com Eldrin para escolher seu caminho.";
      if (S.bossDead && fragmentProgress("fragmento_da_mare"))
        return "Capítulo II — " + classById(S.player.class).name +
          ": há fumaça sob a Fortaleza Negra. Siga pela estrada das Minas e procure Brann no acampamento de resgate.";
      if (S.bossDead)
        return "Capítulo II — " + classById(S.player.class).name + ": " +
          CLASS_CEREMONY[S.player.class].quest + " " + costaHint();
      if (!S.quest) return "Fale com o Ancião Eldrin, na vila (ao centro da vila).";
      if (S.lvl < 4) return "Prepare-se para Malachar: treine na floresta até o nível 4 (atual " + S.lvl + "), compre com o Borin e descanse com a Mira. A Fortaleza fica ao norte.";
      return "Derrote Malachar na Fortaleza Negra, ao norte. Treine na floresta, compre poções e descanse com a Mira antes da batalha final.";
    }
    /*Fase 2: o layout segue o modo (CSS body[data-mode]) */
    var lastPanelMode = null;
    var modeBeforeChange = null;
    var lastFocusedAct = null, lastFocusedMode = null;
    /* Fase 3: transições curtas (menu 200 ms, combate 320 ms via CSS) e foco inicial/restauração. O painel é */
    function syncLayout() {
      if (document.body.dataset.mode !== S.mode) document.body.dataset.mode = S.mode;
      var mb = document.getElementById("btnMenu");
      if (mb) {
        var mbTxt = mb.querySelector(".menu-txt");
        if (mbTxt) mbTxt.textContent = MENU_MODES[S.mode] ? "FECHAR" : "MENU";
        mb.setAttribute("aria-label", MENU_MODES[S.mode] ? "Fechar menu" : "Menu");
        // MENU só abre/fecha fora de batalha, diálogo e loja
        mb.disabled = !(S.mode === "explore" || MENU_MODES[S.mode]);
      }
      var modeChanged = S.mode !== lastPanelMode;
      if (modeChanged) {
        modeBeforeChange = lastPanelMode;
        clearHeldInput(); // mudar de estado limpa direções e capturas
        toastQueue.length = 0;
        if (S.mode !== "explore") {
          setPortraitPanel("");
          document.body.classList.remove("reveal-open");
          panel.classList.remove("has-reveal");
        }
        panel.scrollTop = 0;
        lastPanelMode = S.mode;
        if (!prefReduceMotion) {
          panel.classList.remove("panel-enter");
          void panel.offsetWidth; // reinicia a animação de abertura
          panel.classList.add("panel-enter");
          if (S.mode === "battle") {
            var fx = document.getElementById("stageFx");
            if (fx) { fx.classList.remove("play"); void fx.offsetWidth; fx.classList.add("play"); }
          }
        }
        if (MENU_MODES[S.mode] && modeBeforeChange === "explore") lastFocusedAct = null;
      }
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(function () {
          var ae = document.activeElement;
          var focusInPanel = ae && panel.contains(ae);
          if (focusInPanel) return;
          if (ae && ae !== document.body) return; // foco legítimo fora do painel (ex.: campo)
          if (MENU_MODES[S.mode]) {
            var target = null;
            if (lastFocusedAct && lastFocusedMode === S.mode)
              target = panel.querySelector('[data-act="' + lastFocusedAct + '"]:not(:disabled)');
            if (!target) target = panel.querySelector(".tab-btn.active") || panel.querySelector("[data-act]");
            if (target) target.focus({ preventScroll: true });
          } else if (S.mode === "dialog") {
            var btn = panel.querySelector(".act-btn:not(:disabled)");
            if (btn) btn.focus({ preventScroll: true });
          } else if (S.mode === "explore" && modeBeforeChange && MENU_MODES[modeBeforeChange]) {
            var mb2 = document.getElementById("btnMenu");
            if (mb2 && !mb2.disabled) mb2.focus({ preventScroll: true });
          } else if (lastFocusedAct && lastFocusedMode === S.mode) {
            var again = panel.querySelector('[data-act="' + lastFocusedAct + '"]:not(:disabled)');
            if (again) again.focus({ preventScroll: true });
          }
        });
      }
      syncActionButton();
      if (S.mode === "explore") tryShowToasts();
    }
    var battleLogCollapsed = true;
    var battleCmdOpen = null; // aba do deck: skills|items|log|null (Ações)
    var shopTab = "comprar", shopTabFor = null; // aba da loja (r5-abas)
    var lastBattleCmdPage = "main";
    var seenLootRef = null, lootRevealOpen = false;
    /*Card resumo pós-batalha (r85, playtest item 5): drop*/
    var postBattleCard = null;
    /* Drop visual do card: mesmo sprite/moldura da mochila. */
    function dropVisualOf(x) {
      if (!x) return null;
      if (x.icon) return x;
      if (x.item) return { icon: luaIconIdOf(x.item), rarity: x.item.rarity || 0,
        name: x.item.name };
      if (x.fragment) return { icon: "fragmento", rarity: x.rarity || 0,
        name: "Fragmento do Amanhecer" };
      var pick = x.pick || x.pendingId || x;
      if (typeof pick === "string" && pick.indexOf("amanhecer:") === 0) {
        var pp = pick.split(":");
        return { icon: pp[1], rarity: Number(pp[2]) || 0,
          name: slotDef(pp[1]).label + " do Amanhecer" };
      }
      var c = typeof catalogItem === "function" ? catalogItem(pick) : null;
      if (c) return { icon: c.slot || (c.category === "consumivel"
          ? (pick === "tonico_salino" ? "essencia" : "pocao") : "material"),
        rarity: c.rarity || 0, name: c.name };
      if (pick === "elixir_mp") return { icon: "essencia", rarity: 0, name: "Elixir de MP" };
      if (pick === "pocao_maior") return { icon: "pocao", rarity: 0, name: "Poção Maior" };
      return null;
    }
    function postBattleCardHtml() {
      if (!postBattleCard) return "";
      var c = postBattleCard;
      var slots = "", drops = "";
      (c.drops || []).forEach(function (d) {
        if (d && typeof d === "object") {
          slots += '<div class="post-drop-slot rar-frame-' + d.rarity + '">' +
            '<canvas width="44" height="44" data-icon="' + d.icon + '" data-rar="' +
            d.rarity + '" aria-hidden="true"></canvas>' +
            '<span class="post-drop-name"></span>' +
            '<span class="post-drop-rar">' + RARITIES[d.rarity].name + '</span></div>';
        } else drops += '<div class="post-drop"></div>';
      });
      return '<div class="post-card" role="dialog" aria-label="Resumo da batalha">' +
        '<div class="post-title">Vitória</div>' +
        '<div class="post-rewards">+' + c.xp + ' XP · +' + c.gold + ' de ouro</div>' +
        (slots ? '<div class="post-drop-slots">' + slots + '</div>' : '') +
        (drops ? '<div class="post-drops">' + drops + '</div>' : '') +
        '<div class="post-xp"><div class="post-xp-head"><span>Nível ' + c.lvlTo +
        (c.lvlTo > c.lvlFrom ? ' (subiu!)' : '') + '</span><span class="post-xp-pct">' + c.pctFrom + '%</span></div>' +
        '<div class="post-xp-bar" role="progressbar" aria-label="Progresso de XP" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + c.pctTo + '"><div class="post-xp-fill" style="--xp-from:' +
        c.pctFrom + '%;--xp-to:' + c.pctTo + '%"></div></div></div>' +
        '<button class="act-btn gold" data-act="post-close" type="button">Continuar</button>' +
        '</div>';
    }
    var postCardFocusedRef = null;
    function fillPostCardDrops() {
      if (!postBattleCard) { postCardFocusedRef = null; return; }
      /*D7 leva11: % conta junto com a barra (0,9s); aria já*/
      if (postCardFocusedRef !== postBattleCard) {
        var pctEl = panel.querySelector(".post-xp-pct");
        if (pctEl) {
          var from = postBattleCard.pctFrom, to = postBattleCard.pctTo;
          if (prefReduceMotion || from === to) pctEl.textContent = to + "%";
          else {
            var t0 = performance.now();
            var stepPct = function (now) {
              var k = Math.min(1, (now - t0) / 900);
              pctEl.textContent = Math.round(from + (to - from) * k) + "%";
              if (k < 1 && pctEl.isConnected) requestAnimationFrame(stepPct);
            };
            requestAnimationFrame(stepPct);
          }
        }
      }
      if (postCardFocusedRef !== postBattleCard) {
        postCardFocusedRef = postBattleCard;
        var cont = panel.querySelector('[data-act="post-close"]');
        if (cont && cont.focus) cont.focus({ preventScroll: true });
      }
      var els = panel.querySelectorAll(".post-drop");
      var texts = (postBattleCard.drops || []).filter(function (d) {
        return typeof d === "string"; });
      texts.forEach(function (d, i) { if (els[i]) els[i].textContent = d; });
      var names = panel.querySelectorAll(".post-drop-name");
      (postBattleCard.drops || []).filter(function (d) {
        return d && typeof d === "object"; })
        .forEach(function (d, i) { if (names[i]) names[i].textContent = d.name; });
      paintPanelIcons();
    }
    /* Expansão 05/06: Guia contextual (registro único no Core).
       Estado individual em expansao.jogador.ajuda; Diário intacto. */
    function guiaAjuda() {
      if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
      return AldenorCore.guiaEstado(S.expansao.jogador.ajuda);
    }
    function guiaObs(acao) { try { AldenorCore.guiaObservar(guiaAjuda(), acao); } catch (e) {} }
    function climaCampanha() {
      if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
      return AldenorCore.climaEstado(S.expansao.campanha.clima);
    }
    function climaExterno() { return S.mapId === "vila" || S.mapId === COSTA_MAP_ID || S.mapId === MINAS_MAP_ID; }
    function climaPasso() { // expansão 07: só passo externo confirmado conta
      var c = climaCampanha();
      if (climaExterno()) c.regiao = S.mapId === "vila" ? "vila" : "costa";
      var r = AldenorCore.climaAvancarPasso(c, { externo: climaExterno(),
        interior: !climaExterno() });
      if (r.mudou) {
        try { for (var kE in STATIC_ENTS) delete STATIC_ENTS[kE]; } catch (e) {}
        S.toast = AldenorCore.climaTexto(c, { lua: luaStatus().ativa,
          movimentoReduzido: !!prefReduceMotion });
        guiaObs("ver_clima");
      }
      climaVisual();
    }
    function climaVisual() { // gotas/poças discretas; reduzido = estático
      var el = document.getElementById("climaChuva");
      if (!el) { el = document.createElement("div"); el.id = "climaChuva";
        el.className = "clima-chuva"; el.setAttribute("aria-hidden", "true");
        document.body.appendChild(el); }
      var regC = S.mapId === COSTA_MAP_ID ? "costa" : S.mapId === MINAS_MAP_ID ? "minas" : "vila";
      var condC = AldenorCore.climaRegional(climaCampanha(), regC);
      if (S.mapId === "vila" && S.py <= 6 &&
          AldenorCore.climaRegional(climaCampanha(), "passo") === "neve")
        condC = "neve"; // expansão 22: passo norte
      var chove = condC !== "ceu_aberto" && climaExterno() &&
        (S.mode === "explore" || S.mode === "battle");
      el.dataset.condicao = condC;
      el.style.display = chove ? "block" : "none";
      el.classList.toggle("reduzida", !!prefReduceMotion);
    }
    function guiaTick() {
      if (S.mode !== "explore" && S.mode !== "battle") return null;
      var a = guiaAjuda();
      if (S.steps > 0) AldenorCore.guiaObservar(a, "andar"); // veterano sem dica redundante
      if (S.capitulo2 || S.capitulo2Concluido) AldenorCore.guiaObservar(a, "falar_lia_pos_lamina");
      if (S.quest || S.bossDead) { AldenorCore.guiaObservar(a, "falar_eldrin");
        AldenorCore.guiaObservar(a, "interagir"); AldenorCore.guiaObservar(a, "falar_lia"); }
      var g = [];
      if (S.mode === "battle") {
        if ((S.kills || 0) === 0) g.push("primeira_batalha");
        if (S.mp <= 0) g.push("mp_zero");
        if (S.hp < S.maxHp) g.push("primeira_perda_hp");
      }
      if (S.mode === "talents") g.push("arvore_disponivel");
      if (S.mode === "explore") {
        if (S.bossDead) g.push("lamina_recuperada");
        if (!S.quest && !S.bossDead) g.push("inicio", "primeiro_passo");
        if (S.mapId === "vila") {
          var perto = NPCS.some(function (n) {
            return Math.abs(n.x - S.px) + Math.abs(n.y - S.py) <= 1; });
          var pertoE = Math.abs(11 - S.px) + Math.abs(16 - S.py) <= 1;
          if (pertoE) g.push("perto_eldrin"); else if (perto) g.push("perto_npc");
        }
        if (S.quest && !S.bossDead) g.push("missao_aceita");
        if (S.mapId === "vila" && Math.abs(12 - S.px) + Math.abs(18 - S.py) <= 2)
          g.push("previsao_disponivel"); // expansão 26: lição de clima acessível
        if (climaCampanha().atual === "chuva") g.push("clima_mudou");
        if (S.expansao.campanha.pistas.busca_iniciada) g.push("busca_iniciada");
      }
      for (var i = 0; i < g.length; i++) {
        var l = AldenorCore.guiaDisparar(a, g[i]);
        if (l) return l;
      }
      return AldenorCore.guiaAtiva(a);
    }
    function guiaOverlay() {
      var el = document.getElementById("guiaOverlay");
      if (!el) {
        el = document.createElement("div"); el.id = "guiaOverlay";
        el.className = "guia-overlay"; document.body.appendChild(el);
        el.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-act]"); if (!btn) return;
          if (btn.dataset.act === "guia-pular") AldenorCore.guiaPularTudo(guiaAjuda());
          else AldenorCore.guiaFechar(guiaAjuda(), btn.dataset.act === "guia-dispensar");
          scheduleAutosave(); renderPanel();
        });
      }
      var html = S.mode === "explore" ? guiaCardHtml() : "";
      if (el._guiaHtml !== html) { el._guiaHtml = html; el.innerHTML = html; } el.style.display = html ? "block" : "none";
    }
    function guiaCardHtml() {
      var l = guiaTick();
      if (!l) return "";
      return '<div class="reveal-card guia-card" role="note" aria-label="Guia">' +
        '<div class="reveal-txt"><div class="reveal-title">Guia · ' + l.titulo + '</div>' +
        (l.id === "combate_intencao" && S.battle
          ? AldenorCore.guiaTextoCombate(S.battle.intent) : l.texto) +
        '<br><span class="item-desc">' + l.toque + ' ' + l.teclado + '</span></div>' +
        '<div class="reveal-actions">' +
        '<button class="act-btn gold" data-act="guia-fechar" type="button">Entendi</button>' +
        '<button class="act-btn" data-act="guia-dispensar" type="button">Dispensar</button>' +
        '<button class="act-btn alt" data-act="guia-pular" type="button">Pular tudo</button>' +
        '</div></div>';
    }
    var prevRenderLvl = null, levelBannerLvl = 0;
    function renderPanel() {
      syncLayout();
      // Índice do menu: a aba ativa nunca fica cortada fora da tela
      requestAnimationFrame(function () {
        var at = panel.querySelector(".tab-btn.active");
        if (at && at.scrollIntoView) at.scrollIntoView({ inline: "center", block: "nearest" });
      });
      updateObjectiveChip();
      if (S.toast) { pushToast(S.toast); S.toast = ""; } // conquista vira toast sobreposto
      guiaOverlay(); // expansão 05/06: cartão sem esconder controles
      climaVisual(); // expansão 07
      if (S.mode === "dialog" && S.dialog) {
        if (S.dialog.ceremony) { renderCeremonyPanel(S.dialog.ceremony); return; }
        if (S.dialog.fechamento) { renderFechamentoPanel(S.dialog.fechamento); return; }
        var line = S.dialog.lines[S.dialog.i];
        var fullText = dialogText(line).replace(/Kael/g, S.name);
        var shownText = S.dialog.typing ? fullText.slice(0, S.dialog.typed) : fullText;
        var hasChoices = !S.dialog.typing && line.choices && line.choices.length;
        var acts = "";
        if (hasChoices) {
          line.choices.forEach(function (c) { acts += '<button class="act-btn gold" data-act="choice-' + c.id + '" type="button">' + c.label + '</button>'; });

        } else {
          acts = '<button class="act-btn gold" data-act="cont" type="button">CONTINUAR ' + icoSvg("chev-dir") + '</button>';
        }
        panel.innerHTML =
          '<div class="dialog-wrap"><div class="portrait-frame">' +
          '<canvas width="54" height="54" aria-hidden="true"></canvas></div>' +
          '<div class="dialog-main"><div class="speaker"></div><div class="log"></div></div></div>' +
          '<div class="actions dialog-actions">' + acts + '</div>';
        panel.querySelector(".speaker").textContent = line.who.replace(/Kael/g, S.name);
        panel.querySelector(".log").textContent = shownText;
        paintPortrait(panel.querySelector(".portrait-frame canvas"), line.who.replace(/Kael/g, S.name));
        return;
      }
      if (S.mode === "battle" && S.battle) {
        var b = S.battle;
        var dis = b.busy ? " disabled" : "";
        var disSkill = (b.busy || (b.chapter === 2 &&
          controlledByStatus(b.heroStatus))) ? " disabled" : "";
        var mpBtn=function(act,label,cost){var low=S.mp<cost;
          return '<button class="act-btn'+(low?" mp-low":"")+'" data-act="'+act+'"'+
            (disSkill||low?" disabled":"")+' type="button"'+(low?' title="MP insuficiente ('+cost+'/'+S.mp+'" aria-label="MP insuficiente"':"")+'>'+
            label+' <span class="mp-cost">'+cost+' MP</span></button>';};
        var skillBtns =
          (S.talents.poder >= 2 ? mpBtn("brutal",icoPro("corte")+"Corte brutal",3) : '') +
          (S.talents.arcano >= 2 ? mpBtn("storm",icoPro("tempestade")+"Tempestade arcana",7) : '') +
          (S.talents.vital >= 2 ? mpBtn("healspell",icoPro("cura")+"LUZ RESTAURADORA · cura 18 HP",5) : '') +
          (S.talents.guarda >= 1 ? mpBtn("stance",icoPro("postura")+"Postura de ferro",2) : '');
        /* Fase 2: só o encontro do Capítulo II ganha distância, arma/alcance, Recuar, troca e motivos — o menu do */
        var ch2 = b.chapter === 2;
        var foeSel = targetFoe(b);
        var atkErr = ch2 && !b.busy ? basicAttackError(b, foeSel) : null;
        var recErr = ch2 && !b.busy ? recuarError(b, foeSel) : null;
        var isPatrulheiro = ceremonyDone() && S.player && S.player.class === "patrulheiro";
        var swErr = ch2 && isPatrulheiro && !b.busy ? swapError(b) : null;
        var swCand = ch2 && isPatrulheiro ? swapCandidate(b) : null;
        var atkLabel = ch2
          ? (activeWeaponType(b)
              ? WEAPON_TYPE_LABELS[activeWeaponType(b)].toUpperCase() + " · " +
                WEAPON_RANGES[activeWeaponType(b)].range[0] + "–" +
                WEAPON_RANGES[activeWeaponType(b)].range[1]
              : "ATACAR")
          : (ceremonyDone() && equippedItemForSlot("espada")
            ? WEAPON_TYPE_LABELS[itemWeaponType(equippedItemForSlot("espada"))].toUpperCase()
            : ceremonyDone() ? "ATACAR" : "ESPADA");
        /*Fase 5: assinatura, incapacidade e Relíquias no menu*/
        var incapacitado = ch2 && controlledByStatus(b.heroStatus);
        var sigSk = ch2 ? signatureSkill() : null;
        var sigErr = ch2 && sigSk && !b.busy && !incapacitado
          ? signatureError(b, foeSel) : null;
        var semPocoes = ch2 && b.desafio && b.desafio.reliquias.semPocoes;
        var semFuga = ch2 && b.desafio && b.desafio.reliquias.semFuga;
        var consLeft = battleConsumablesLeft(b);
        var disPot = (b.busy || semPocoes || incapacitado || consLeft <= 0) ? " disabled" : "";
        var disFlee = (b.busy || semFuga || incapacitado) ? " disabled" : "";
        var disCmd = (b.busy || incapacitado) ? " disabled" : "";
        var ch2Btns = ""; var incapBtn = "";
        if (ch2) {
          if (incapacitado)
            incapBtn += '<button class="act-btn gold" data-act="incapacitado"' +
              (b.busy ? " disabled" : "") +
              ' type="button">Incapacitado — Perder A ação</button>';
          if (sigSk)
            ch2Btns += '<button class="act-btn" data-act="sig"' +
              (b.busy || sigErr || incapacitado ? " disabled" : "") +
              ' type="button" title="' + sigSk.desc + '" aria-label="' +
              sigSk.name + ": " + sigSk.desc + '">' + icoSvg("faisca") + sigSk.name.toUpperCase() + " · " +
              '<span class="mp-cost">' + sigSk.cost.mp + ' MP</span></button>';
          var ramosC = ((S.expansao.jogador.arvore.classe || {}).ramos || []);
          if (ceremonyDone() && S.player && AldenorCore.ARVORES_CLASSE[S.player.class]) {
            AldenorCore.ARVORES_CLASSE[S.player.class].ramos.forEach(function (ramo) {
             (ramo.ativas || [ramo.ativa]).forEach(function (sk) {
              var at = AldenorCore.ATIVAS_CLASSE[sk];
              if (ramosC.indexOf(ramo.id) < 0 || (at.nivel && S.lvl < at.nivel)) return;
              var rec = ((b._recargas || {})[sk] || 0) > 0;
              var semAlvo = (sk === "quebra_guarda" && (!foeSel || foeSel.hp <= 0 || (foeSel.distance || 0) !== 0)) ||
                (sk === "lamina_retorno" && (!foeSel || foeSel.hp <= 0 || (foeSel.distance || 0) > 1));
              ch2Btns += '<button class="act-btn" data-act="' + sk + '"' +
                (b.busy || incapacitado || rec || semAlvo || S.mp < at.mp ? " disabled" : "") +
                ' type="button" title="' + at.aviso + " " + at.consumo + '" aria-label="' +
                at.nome + ": " + at.aviso + '">' + icoSvg(at.icone) + at.nome.toUpperCase() +
                (rec ? " · recarga" : "") + ' <span class="mp-cost">' + at.mp + ' MP</span></button>';
             });
            });
          }
          var recHint = !foeSel ? "" : "Recuar: sai da zona engajada (distância 1), mas " +
            foeName(foeSel) + " acompanha na mesma rodada e volta a engajar" +
            " — vale para escapar da carga/zona engajada e trocar de arma; com Lentidão ele não acompanha.";
          ch2Btns += '<button class="act-btn" data-act="recuar"' +
            (b.busy || recErr || incapacitado ? " disabled" : "") +
            ' type="button" title="' + recHint + '" aria-label="' + recHint + '">' +
            icoSvg("recuar") + 'RECUAR</button>';
          if (isPatrulheiro)
            ch2Btns += '<button class="act-btn" data-act="swap-weapon"' +
              (b.busy || swErr || incapacitado ? " disabled" : "") +
              ' type="button">' + icoSvg("trocar") + 'Trocar' +
              (swCand ? ": " + WEAPON_TYPE_LABELS[itemWeaponType(swCand)].toUpperCase() : " ARMA") +
              '</button>';
        }
        var reasonParts = [];
        if (incapacitado) reasonParts.push("Você está incapacitado e perde esta ação.");
        if (atkErr && !incapacitado) reasonParts.push("Atacar: " + atkErr);
        if (sigErr) reasonParts.push(sigSk.name + ": " + sigErr);
        if (recErr && !incapacitado) reasonParts.push("Recuar: " + recErr);
        if (swErr && !incapacitado) reasonParts.push("Trocar arma: " + swErr);
        var foesPanel = allFoes(b);
        var targetBtns = "";
        if (ch2 && foesPanel.length > 1) {
          targetBtns = '<div class="actions battle-actions">' + foesPanel.map(function (f, fi) {
            return '<button class="act-btn' + (f === foeSel ? " gold" : " alt") +
              '" data-act="target-' + fi + '" type="button"' +
              (b.busy || f.hp <= 0 ? " disabled" : "") + '>Alvo: ' +
              foeName(f).toUpperCase() + ' · HP ' + Math.max(0, f.hp) + '/' + f.maxHp +
              ' · ' + distanceText(f) + '</button>';
          }).join("") + '</div>';
        }
        /*Nome e vida do oponente vivem na cena, sobre a cabeç*/
        /*Deck paginado (r83, playtest item 3): as opções TRAN*/
        var cmdPage = incapBtn ? "main" : (battleCmdOpen || "main");
        var cmdEnter = cmdPage !== lastBattleCmdPage ? " cmd-enter" : "";
        lastBattleCmdPage = cmdPage;
        /*r5-abas (Frente C): o deck vira abas de verdade — Aç*/
        var cmdTabs = function () {
          var cls = function (page) {
            return 'act-btn cmd-tab' + (cmdPage === page ? " active" : "");
          };
          var sel = function (page) { return cmdPage === page; };
          return '<div class="cmd-tabs" role="tablist" aria-label="Comandos de batalha">' +
            '<button class="' + cls("main") + '" data-act="cmd-back" type="button" role="tab" aria-selected="' + sel("main") + '">Ações</button>' +
            '<button class="' + cls("skills") + '" data-act="cmd-skills" type="button" role="tab" aria-selected="' + sel("skills") + '">Habilidades</button>' +
            '<button class="' + cls("items") + '" data-act="cmd-items" type="button" role="tab" aria-selected="' + sel("items") + '">Itens · ' + consLeft + "/" + BATTLE_CONSUMABLE_LIMIT + '</button>' +
            '<button class="' + cls("log") + '" data-act="log-toggle" type="button" role="tab" aria-selected="' + sel("log") + '">Registro</button></div>';
        };
        var deckHtml;
        if (cmdPage === "skills") {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="skills">' +
            cmdTabs() +
            '<div class="cmd-sub" data-cmd="skills">' +
            mpBtn("mag",(icoPro("fogo")||icoSvg("faisca"))+"Bola de fogo",4) +
            skillBtns + ch2Btns + '</div></div>';
        } else if (cmdPage === "items") {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="items">' +
            cmdTabs() +
            '<div class="cmd-sub cmd-items-grid" data-cmd="items">' +
            '<button class="act-btn alt" data-act="pot"' + (disPot || S.potions<=0 ? " disabled" : "") + ' type="button">' + icoPro("pocao") + 'Poção ×' + S.potions + ' · cura ' + AldenorCore.consumableEffectOf("pocao", effMaxHp(), effMaxMp()).hp + ' HP</button>' +
            ((S.potionsMaior || 0) > 0
              ? '<button class="act-btn alt" data-act="potmaior"' + disPot + ' type="button">' + icoPro("pocao") + 'Maior ×' + S.potionsMaior + ' · cura ' + AldenorCore.consumableEffectOf("pocao_maior", effMaxHp(), effMaxMp()).hp + ' HP</button>' : '') +
            '<button class="act-btn alt" data-act="ess"' + (disPot || S.ess<=0 ? " disabled" : "") + ' type="button">' + icoPro("essencia") + 'Essência ×' + S.ess + ' · +' + AldenorCore.consumableEffectOf("essencia", effMaxHp(), effMaxMp()).mp + ' MP</button>' +
            '<button class="act-btn alt" data-act="elixir"' + (disPot || S.elixirs<=0 ? " disabled" : "") + ' type="button">' + icoPro("elixir") + 'Elixir ×' + S.elixirs + ' · HP/MP cheios</button>' +
            (bagCount("tonico_salino") > 0
              ? '<button class="act-btn alt" data-act="tonico"' + disPot + ' type="button">Tônico ×' + bagCount("tonico_salino") + '</button>' : '') +
            (bagCount("infusao_da_mare") > 0
              ? '<button class="act-btn alt" data-act="rum"' + disPot + ' type="button">Rum ×' + bagCount("infusao_da_mare") + '</button>' : '') +
            (bagCount("balsamo_da_mina") > 0
              ? '<button class="act-btn alt" data-act="balsamo"' + disPot + ' type="button">Bálsamo ×' + bagCount("balsamo_da_mina") + '</button>' : '') +
            '</div></div>';
        } else if (cmdPage === "log") {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="log">' +
            cmdTabs() +
            '<div class="cmd-log" tabindex="0" aria-label="Registro completo da batalha"></div></div>';
        } else {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="main">' +
            cmdTabs() +
            (incapBtn ? '<div class="cmd-primary cmd-solo">' + incapBtn + '</div>' :
              '<div class="cmd-primary">' +
              '<button class="act-btn gold" data-act="atk"' +
              (b.busy || atkErr || incapacitado ? " disabled" : "") +
              ' type="button">' + icoSvg("espada") + atkLabel + '</button>' +
              '<button class="act-btn" data-act="defend"' + disCmd + ' type="button">' + icoSvg("escudo") + 'DEFENDER</button>' +
              '</div>') +
            '<div class="cmd-secondary">' +
            '<button class="act-btn alt" data-act="flee"' + disFlee +
            ' type="button" title="Fugir: 60% de chance; se falhar, você perde o turno e o inimigo age." ' +
            'aria-label="Fugir: 60% de chance; se falhar, perde o turno e o inimigo age">Fugir · 60%</button>' +
            '</div></div>';
        }
        /* 337/338 ordem + previsão (só leitura, fórmula existente) */
        var foeF = foeSel || b, defF = foeDef(foeF);
        var rawMin = ch2 && activeWeaponType(b) === "cajado" ? magicAtk() : effAtk();
        var rawMax = rawMin + ((!ch2 || activeWeaponType(b) === "espada") ? 3 : 0);
        var fc = function (raw, el, half, fac) { return ch2
          ? heroImpactDamage(foeF, raw * heroRawFactor(b), el, half, fac)
          : heroDamage(raw, half ? Math.floor(defF/2) : defF); };
        var wpMetaF = ch2 ? weaponElementStatus(activeWeaponItem(b)) : null;
        var fcTxt = "ataque ~" + fc(rawMin, wpMetaF && wpMetaF.element) +
          "–" + fc(rawMax, wpMetaF && wpMetaF.element);
        if (sigSk && sigSk.id !== "cura" && !sigErr)
          fcTxt += " · " + sigSk.name.toLowerCase() + " ~" +
            fc(effAtk() * sigSk.power, wpMetaF && wpMetaF.element, false,
              sigSk.id === "tiro_potente" ? 1 : BOSS_ABILITY_FACTOR);
        else if (S.talents.poder >= 2)
          fcTxt += " · corte brutal ~" + fc(effAtk()+9, null, false, BOSS_ABILITY_FACTOR) +
            "–" + fc(effAtk()+12, null, false, BOSS_ABILITY_FACTOR);
        if (fc(rawMax, wpMetaF && wpMetaF.element) >= foeF.hp)
          fcTxt += " · pode derrubar";
        if (b._finishEnd) fcTxt = "";
        var turnTxt = b._finishEnd ? "…" : "Turno " + (b.turn || 1) + (b.busy ? " · inimigo age…" : " · você age");
        panel.innerHTML = guiaCardHtml() +
          '<div class="deck-meta' + (b.busy ? " foe-turn" : "") + '">' +
          '<span class="turn-strip" aria-label="Ordem do turno"></span>' +
          '<span class="forecast-line"></span></div>' +
          '<div class="enemy-line sr-only"><span class="enemy-name"></span>' +
          '<span class="enemy-hp-num">HP ' + Math.max(0, b.hp) + '/' + b.maxHp + '</span></div>' +
          '<div class="intent-line sr-only" role="status" aria-live="polite"><span class="intent-txt"></span></div>' +
          '<div class="status-line"></div>' +
          targetBtns +
          (reasonParts.length
            ? '<div class="status-line battle-reasons"></div>' : '') +
          deckHtml +
          '';
        /* Foco entra na página nova do deck (r88, L6-1): teclado/AT
           não fica no botão que sumiu. */
        if (cmdEnter) {
          var firstDeckBtn = panel.querySelector(".cmd-tab.active") || panel.querySelector(".cmd-deck button:not([disabled])");
          if (firstDeckBtn && firstDeckBtn.focus)
            firstDeckBtn.focus({ preventScroll: true });
        }
        panel.querySelector(".turn-strip").textContent = turnTxt;
        panel.querySelector(".forecast-line").textContent = fcTxt;
        panel.querySelector(".enemy-name").textContent = ch2
          ? foesPanel.filter(function (f) { return f.hp > 0; }).map(function (f) {
              return foeName(f) + " · " + distanceText(f) +
                (foesPanel.length > 1 ? " · HP " + Math.max(0, f.hp) + "/" + f.maxHp : "");
            }).join("  |  ")
          : b.enemy.name;
        var intentTxt = foesPanel.filter(function (f) { return f.hp > 0 && f.intent; })
          .map(function (f) { return foeName(f) + ": " + intentShortText(f); }).join(" · ");
        panel.querySelector(".intent-txt").textContent = intentTxt;
        if (foesPanel.some(function(f){return f.hp>0&&f.intent&&["heavy","carga","martelo"].indexOf(f.intent.type)>=0;}))
          panel.querySelector(".intent-line").classList.add("danger");
        var reasonsEl = panel.querySelector(".battle-reasons");
        if (reasonsEl) {
          reasonsEl.innerHTML = icoSvg("alerta", "ico-gold");
          reasonsEl.appendChild(document.createTextNode(reasonParts.slice(0, 1).join(" · ")));
        }
        var statusParts = [];
        if (ch2) {
          var relAtivas = [];
          if (b.desafio) {
            if (b.desafio.reliquias.vigor) relAtivas.push("Vigor Inimigo");
            if (b.desafio.reliquias.semPocoes) relAtivas.push("Sem Poções");
            if (b.desafio.reliquias.semFuga) relAtivas.push("Sem Fuga");
            if (relAtivas.length) statusParts.push(relAtivas.join(" · "));
          }
          (b.heroStatus.efeitosOrdem || []).forEach(function (id) {
            if (b.heroStatus.efeitos[id] > 0)
              statusParts.push(STATUS_DEFS[id].label + " " + b.heroStatus.efeitos[id]);
          });
        }
        if (ch2 && b.swapped) statusParts.push("Troca de arma já usada neste turno");
        if (b.heroDefending) statusParts.push("Defendendo −50%");
        if (b.stance) statusParts.push("Postura DEF +" + b.stance);
        if (!ch2 && b.poisonTurns > 0) statusParts.push((b.poisonLabel || "Veneno") + " em você: " + turnosText(b.poisonTurns) + (b.poisonTurns === 1 ? " restante" : " restantes") + ", " + b.poisonDmg + " de dano/turno");
                if (b.key === "bat") statusParts.push("Esquiva do morcego: " + Math.round(b.batDodgeChance * 100) + "%, " + b.batDodgesLeft + "x " + (b.batDodgesLeft===1?"restante":"restantes"));
        panel.querySelector(".status-line").textContent = statusParts.join(" · ");
        if (ch2 && b.aperto && b.aperto.ativo) {
          var clockSpan = document.createElement("span");
          clockSpan.className = "aperto-clock";
          clockSpan.textContent = (statusParts.length ? " · " : "") + apertoClockText(b);
          panel.querySelector(".status-line").appendChild(clockSpan);
        }
        /*349 registro legível: última linha em destaque no co*/
        var logCls = function (t) {
          return /Crítico/.test(t) ? "log-crit" : /desviou|SAÍDA|Não conseguiu/.test(t) ? "log-esquiva"
            : /recuperou|restaura|cheios/.test(t) ? "log-cura"
            : /defendeu|guarda|Defendendo/.test(t) ? "log-defesa"
            : /de dano/.test(t) ? "log-dano" : ""; };
        var blog = panel.querySelector(".battle-log");
        if (blog) { blog.textContent = b.log.length ? b.log[b.log.length - 1] : "";
          blog.className = "log battle-log collapsed " + logCls(blog.textContent); }
        var clog = panel.querySelector(".cmd-log");
        if (clog) { clog.innerHTML = b.log.map(function (t) {
            var d = document.createElement("div");
            d.className = "log-line " + logCls(t); d.textContent = t;
            return d.outerHTML; }).join("");
          clog.scrollTop = clog.scrollHeight; }
        return;
      }
      if (S.mode === "shop") {
        // COMPRAR só aparece ativo com ouro suficiente; sem ouro o
        // botão fica indisponível e a linha diz quanto falta.
        function shopRow(name, desc, price, act, owned, icon, rar, restorative) {
          var afford = S.gold >= price;
          var bagFull = restorative && !restorativeFits(1);
          var state = owned ? "Equipado" : "Comprar";
          var lack = bagFull
            ? ' <span class="lack">Bolsa cheia (' + restorativeCount() + '/' + RESTORATIVE_CAP + ').</span>'
            : (!owned && !afford)
            ? ' <span class="lack">Faltam ' + fmtNum(price - S.gold) + ' de ouro.</span>' : "";
          return '<div class="shop-row">' +
            '<canvas class="shop-icon" width="36" height="36" data-icon="' + icon + '" data-rar="' + rar + '" aria-hidden="true"></canvas>' +
            '<span class="shop-txt"><span class="item-name">' + name + '</span><br>' +
            '<span class="item-desc">' + desc + lack + '</span></span>' +
            '<button class="act-btn gold buy" data-act="' + act + '" type="button"' +
            ((owned || !afford || bagFull) ? " disabled" : "") + '>' + state +
            '<span class="price">' + icoSvg("moeda", "ico-gold") + fmtNum(price) + '</span></button></div>';
        }
        /*Seção de venda (r86): consumíveis + equipamentos da */
        function sellSectionHtml(title, comDesmontar) {
          ensureLootState(); ensureBagState();
          var html = title
            ? '<div class="speaker" style="margin-top:8px">' + title + '</div>' : "";
          var any = false;
          if (lastSoldItem) {
            any = true;
            html += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              lastSoldItem.item.name + '</span><br><span class="item-desc">Última venda nesta visita — recompra pelo mesmo preço.</span></span>' +
              '<button class="act-btn gold buy" data-act="buyback" type="button"' +
              (S.gold < lastSoldItem.price ? " disabled" : "") + '>Recomprar' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + fmtNum(lastSoldItem.price) + '</span></button></div>';
          }
          SELLABLE_CONSUMABLES.forEach(function (c) {
            var n = consumableCount(c.key);
            if (n <= 0) return;
            any = true;
            html += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              (c.label || catalogName(c.key)) + ' ×' + n + '</span></span>' +
              '<button class="act-btn gold buy" data-act="sell-cons-' + c.key + '" type="button">Vender' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") +
              RESTORATIVE_GOLD_VALUE[c.key] + '</span></button></div>';
          });
          S.inventory.forEach(function (it) {
            if (it.catalogId && KIT_ITEMS[it.catalogId]) return;
            any = true;
            var equipped = S.equipped[it.slot] === it.id;
            var confirm = sellConfirmId === it.id;
            html += '<div class="shop-row"><canvas class="shop-icon" width="36" height="36" data-icon="' +
              luaIconIdOf(it) + '" data-rar="' + it.rarity + '" aria-hidden="true"></canvas>' +
              '<span class="shop-txt"><span class="item-name">' + it.name + '</span><br>' +
              '<span class="item-desc">' + RARITIES[it.rarity].name + ' · Nv ' + it.level +
              ' · ' + itemStatsText(it) + (equipped ? ' · equipado' : '') +
              (it.locked ? ' · travado na mochila' : '') + '</span></span>' +
              '<span class="shop-acts"><button class="act-btn gold buy" data-act="sell-item-' + it.id + '" type="button"' +
              (it.locked ? " disabled" : "") + '>' +
              (confirm ? "Confirmar" : "Vender") +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + itemSellPrice(it) +
              '</span></button>' +
              (comDesmontar
                ? '<button class="act-btn gold buy" data-act="dismantle-item-' + it.id + '" type="button"' +
                  (it.locked ? " disabled" : "") + '>' +
                  (dismantleConfirmId === it.id ? "Confirmar" : "Desmontar") +
                  '<span class="price">+' + dismantleFragments(it) + ' FRAG</span></button>'
                : '') + '</span></div>';
          });
          if (!any)
            html += '<div class="list-row">Nada para vender: traga equipamentos ou consumíveis da mochila.</div>';
          return html;
        }
        /*r5-abas (Frente C): a loja era uma rolagem só — comp*/
        function shopShell(headHtml, tabs, sairLabel) {
          if (shopTabFor !== S.shopId) { shopTab = "comprar"; shopTabFor = S.shopId; }
          if (!tabs.some(function (t) { return t.id === shopTab; }))
            shopTab = tabs[0].id;
          var nav = '<div class="shop-tabs" role="tablist" aria-label="Seções da loja">' +
            tabs.map(function (t) {
              var n = (t.html.match(/shop-row/g) || []).length;
              var on = t.id === shopTab;
              return '<button class="act-btn shop-tab' + (on ? " active" : "") +
                '" data-act="shop-tab-' + t.id + '" type="button" role="tab" aria-selected="' +
                on + '">' + t.label +
                (n ? ' <span class="shop-tab-n">' + n + '</span>' : "") + '</button>';
            }).join("") + '</div>';
          var active = tabs.filter(function (t) { return t.id === shopTab; })[0];
          /* etapa 6: cena interior B Pro so no ?art=pro (fora dele,
             string vazia e o painel do modelo fica identico) */
          var cena = typeof artProInteriorSceneHtml === "function"
            ? artProInteriorSceneHtml(S.shopId, active.id) : "";
          panel.innerHTML = cena + '<div class="shop-head">' + headHtml + nav + '</div>' +
            '<div class="shop-page" data-shop-page="' + active.id + '">' + active.html + '</div>' +
            '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">' +
            sairLabel + '</button></div>';
          paintPanelIcons();
          if (typeof artProPaintInteriorScenes === "function")
            artProPaintInteriorScenes(panel);
        }
        if (S.shopId === "ivo") { // r166 banca do vigia
          ensureBagState();
          var ivoComprar = "";
          FAROL_SHOP.forEach(function (o) {
            var c = catalogItem(o.id);
            ivoComprar += shopRow(c.name, o.desc, o.price, "buy-farol-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
          shopShell(
            '<div class="speaker">' + icoSvg("ancora") + 'Banca do Ivo · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>',
            [{ id: "comprar", label: "Comprar", html: ivoComprar },
             { id: "vender", label: "Vender", html: sellSectionHtml("") }],
            "Sair da banca");
          return;
        }
        if (S.shopId === "tomas") {
          ensureBagState();
          var tomasComprar = "";
          COSTA_SHOP.forEach(function (o) {
            var c = catalogItem(o.id);
            tomasComprar += shopRow(c.name, o.desc, o.price, "buy-costa-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
          var tomasVender = '<div class="speaker" style="margin-top:8px">Tomas compra</div>';
          var anySell = false;
          Object.keys(COSTA_SELL).forEach(function (id) {
            if (bagCount(id) <= 0) return;
            anySell = true;
            tomasVender += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              catalogName(id) + ' ×' + bagCount(id) + '</span></span>' +
              '<button class="act-btn gold buy" data-act="sell-costa-' + id + '" type="button">Vender' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + COSTA_SELL[id] + '</span></button></div>';
          });
          if (!anySell)
            tomasVender += '<div class="list-row">Tomas compra Casca Rígida, Fibra Costeira, Pena de Tempestade e Insígnia do Saqueador.</div>';
          tomasVender += sellSectionHtml("Tomas também compra da mochila");
          shopShell(
            '<div class="speaker">' + icoSvg("ancora") + 'Banca do Tomás · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>',
            [{ id: "comprar", label: "Comprar", html: tomasComprar },
             { id: "vender", label: "Vender", html: tomasVender }],
            "Sair da banca");
          return;
        }
        var borinComprar =
          shopRow("Poção", "Cura " + AldenorCore.consumableEffectOf("pocao", effMaxHp(), effMaxMp()).hp + " de HP (35% do HP máx, mín. 16).", 15, "buy-pot", false, "pocao", 0, true) +
          shopRow("Essência de Mana", "Restaura " + AldenorCore.consumableEffectOf("essencia", effMaxHp(), effMaxMp()).mp + " de MP (50% do MP máx, mín. 10).", 12, "buy-ess", false, "essencia", 2, true) +
          shopRow("Espada de Aço", "ATK +3.", 60, "buy-sword", S.sword, "espada", 4) +
          shopRow("Armadura de Couro Batido", "DEF +2.", 45, "buy-armor", S.armor, "armadura", 1);
        if (fragmentProgress("fragmento_da_mare")) {
          ensureLootState(); ensureBagState();
          borinComprar += '<div class="speaker" style="margin-top:8px">Preparação para as Minas</div>';
          BORIN_STOCK.forEach(function (o) {
            var c = catalogItem(o.id);
            borinComprar += shopRow(c.name, o.desc, o.price, "buy-borin-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
        }
        var borinForja = "";
        if (ceremonyDone()) {
          ensureLootState(); ensureBagState();
          borinForja += '<div class="speaker" style="margin-top:8px">Reforço do Borin · fibra costeira ×' +
            bagCount("fibra_costeira") + ' · minério do amanhecer ×' +
            bagCount("minerio_das_minas") + '</div>';
          var eligible = S.inventory.filter(borinUpgradeEligible);
          if (!eligible.length)
            borinForja += '<div class="list-row">Borin: “Traga uma peça da Costa com Fibra Costeira, ou uma peça das Minas com Minério do Amanhecer. Reforço uma vez.”</div>';
          eligible.forEach(function (it) {
            var stat = borinUpgradeStat(it);
            var mat = borinUpgradeMaterial(it);
            borinForja += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              it.name + '</span><br><span class="item-desc">' + itemStatsText(it) +
              ' · reforço: ' + stat.toUpperCase() + ' +1 (uma vez, 1 ' + catalogName(mat) + ').</span></span>' +
              '<button class="act-btn gold buy" data-act="upgrade-costa-' + it.id + '" type="button"' +
              (bagCount(mat) <= 0 ? " disabled" : "") + '>Reforçar' +
              '<span class="price">1 ' + (mat === "fibra_costeira" ? "Fibra" : "Minério") + '</span></button></div>';
          });
        }
        if (fragmentProgress("fragmento_da_mare")) { // r176 receitas
          borinForja += '<div class="speaker" style="margin-top:8px">Receitas da forja</div>';
          FORGE_RECIPES.forEach(function (r) {
            var c = catalogItem(r.result);
            var matsTxt = Object.keys(r.mats).map(function (m) {
              return catalogName(m) + " " + bagCount(m) + "/" + r.mats[m];
            }).join(" · ");
            borinForja += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              c.name + '</span><br><span class="item-desc">' + r.desc + ' (' + matsTxt + ')</span></span>' +
              '<button class="act-btn gold buy" data-act="craft-' + r.id + '" type="button">Forjar' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + forgeRecipeGold(r) + '</span></button></div>';
          });
        }
        if (fragmentProgress("fragmento_da_brasa") || S.quests.o_turno_que_nao_voltou === "done")
          borinForja += '<div class="shop-row"><span class="shop-txt"><span class="item-name">Bênção da Forja</span><br>' +
            '<span class="item-desc">' + (bencaoForjaAtiva()
              ? "Ativa neste ciclo: receitas com 20% de desconto."
              : "Cerimônia do Borin, 1× por ciclo: receitas com 20% de desconto.") +
            '</span></span><button class="act-btn gold buy" data-act="bencao-forja" type="button"' +
            (bencaoForjaAtiva() ? " disabled" : "") + '>Receber</button></div>';
        var borinTabs = [{ id: "comprar", label: "Comprar", html: borinComprar }];
        if (borinForja)
          borinTabs.push({ id: "forja", label: "Forja", html: borinForja });
        borinTabs.push({ id: "vender", label: "Vender",
          html: sellSectionHtml("Borin compra e desmonta" + ((S.fragments||0)>0 ? " · " + S.fragments + " fragmentos" : ""), true) });
        shopShell(
          '<div class="speaker">' + icoSvg("forja") + 'Forja do Borin · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>',
          borinTabs, "Sair da loja");
        return;
      }
      if (MENU_MODES[S.mode]) { renderMenuPanel(); return; }
      // exploração
      // Fase 3: revelação de loot e subida de nível dispensáveis,
      // detectadas na apresentação (loot/nível já resolvidos).
      if (S.lastLoot && S.lastLoot !== seenLootRef) { seenLootRef = S.lastLoot; lootRevealOpen = true; }
      if (prevRenderLvl !== null && S.lvl > prevRenderLvl && modeBeforeChange === "battle")
        levelBannerLvl = S.lvl;
      prevRenderLvl = S.lvl;
      var revealHtml = "";
      if (lootRevealOpen && seenLootRef) {
        if (seenLootRef.fragment) {
          revealHtml = '<div class="reveal-card">' +
            '<canvas width="44" height="44" data-icon="anel" data-rar="4" aria-hidden="true"></canvas>' +
            '<div class="reveal-txt"><div class="reveal-title">Fragmento do amanhecer</div>' +
            'A peça repetida se desfez em 1 Fragmento (total: ' + seenLootRef.total + ').</div>' +
            '<div class="reveal-actions"><button class="act-btn" data-act="reveal-close" type="button">Fechar</button></div></div>';
        } else if (seenLootRef.item) {
          var rit = seenLootRef.item;
          var rsd = slotDef(rit.slot);
          var alreadyEq = S.equipped[rit.slot] === rit.id;
          revealHtml = '<div class="reveal-card rar-frame-' + rit.rarity + '">' +
            '<canvas width="44" height="44" data-icon="' + luaIconIdOf(rit) + '" data-rar="' + rit.rarity + '" aria-hidden="true"></canvas>' +
            '<div class="reveal-txt"><div class="reveal-title">Item encontrado</div>' +
            '<b class="reveal-name"></b><br>' +
            RARITIES[rit.rarity].name + ' · ' + rsd.label + ' · Nv ' + rit.level + ' · ' + itemStatsText(rit) + '</div>' +
            '<div class="reveal-actions">' +
            (alreadyEq ? '' : '<button class="act-btn gold" data-act="reveal-equip" type="button">Equipar agora</button>') +
            '<button class="act-btn" data-act="reveal-close" type="button">Fechar</button></div></div>';
        }
      }
      if (postBattleCard) levelBannerLvl = 0; // D7: card já diz "subiu!"
      var levelHtml = levelBannerLvl
        ? '<div class="level-banner"><span>NÍVEL ' + levelBannerLvl + '! +1 ponto de talento no MENU.</span>' +
          '<button class="act-btn" data-act="level-close" type="button">Fechar</button></div>'
        : "";
      // Retrato: sem painel permanente — a mensagem vira toast temporário
      // e só a revelação de loot/nível aparece como folha inferior.
      var hasReveal = S.mode === "explore" && !!(revealHtml || levelHtml || postBattleCard);
      panel.classList.toggle("has-reveal", hasReveal);
      document.body.classList.toggle("reveal-open", isPortrait() && hasReveal);
      if (isPortrait() && S.mode === "explore" && S.msg) {
        var nowMs = Date.now();
        if (S.msg !== lastMsgToast.text || nowMs - lastMsgToast.at > 3400) {
          lastMsgToast = { text: S.msg, at: nowMs };
          pushToast(S.msg, "info");
        }
      }
      panel.innerHTML =
        postBattleCardHtml() + levelHtml + revealHtml +
        '<div class="log"></div>' +
        '<div class="actions explore-actions">' +
        '<button class="act-btn alt" data-act="use-pot" type="button"' + (S.potions <= 0 || S.hp >= effMaxHp() ? " disabled" : "") + '>Poção ×' + S.potions + '</button>' +
        ((S.potionsMaior || 0) > 0
          ? '<button class="act-btn alt" data-act="use-potmaior" type="button"' + (S.hp >= effMaxHp() ? " disabled" : "") + '>Poção Maior ×' + S.potionsMaior + '</button>' : '') +
        '<button class="act-btn alt" data-act="use-ess" type="button"' + (S.ess <= 0 || S.mp >= effMaxMp() ? " disabled" : "") + '>Essência ×' + S.ess + '</button>' +
        '<button class="act-btn alt" data-act="use-elixir" type="button"' + (S.elixirs <= 0 || (S.hp >= effMaxHp() && S.mp >= effMaxMp()) ? " disabled" : "") + '>Elixir ×' + S.elixirs + '</button>' +
        '</div>';
      fillPostCardDrops();
      var revealName = panel.querySelector(".reveal-name");
      if (revealName && seenLootRef && seenLootRef.item) revealName.textContent = seenLootRef.item.name;
      paintPanelIcons();
      /*Um canal só (r79, L4-3): no retrato a mensagem já é */
      panel.querySelector(".log").textContent =
        isPortrait() && S.mode === "explore" ? "" : S.msg;
    }

    /* HUD: apresentacao (extraido de 22-salvamento.js na
       Reestruturacao 01; assinatura/cache/DOM identicos). */
    var HUD_ELS = null, HUD_LAST = {};
    function hudSet(key, el, value) {
      if (HUD_LAST[key] === value) return;
      HUD_LAST[key] = value;
      el.textContent = value;
    }
    function hudWidth(key, el, pct) {
      var v = Math.round(pct * 10) / 10 + "%";
      if (HUD_LAST[key] === v) return;
      HUD_LAST[key] = v;
      el.style.width = v;
      if (el.setAttribute) el.setAttribute("aria-valuenow",
        String(Math.max(0, Math.min(100, Math.round(pct)))));
    }
    function updateHUD() {
      if (!HUD_ELS) {
        HUD_ELS = {};
        ["hudName", "hudLvl", "hudPhase", "hudHpTxt", "hudHp", "hudMpTxt",
         "hudMp", "hudXpTxt", "hudXpPct", "hudXp", "hudGold"].forEach(function (id) {
          HUD_ELS[id] = document.getElementById(id);
        });
      }
      var E = HUD_ELS, need = xpNeed();
      hudSet("name", E.hudName, (S.name || "Kael").toUpperCase());
      hudSet("lvl", E.hudLvl, String(S.lvl));
      /* r37 (adição): relógio visível no HUD — fase do dia com
         ícone e aviso da Lua no entardecer, para planejar refúgio
         e lobos sem abrir o Bestiário. Derivado do relógio. */
      var luaHud = AldenorCore.luaStatusOf(S.luaSangrenta, clockNow());
      var faseHud = phase();
      var climaHud = (typeof climaCampanha === "function") ? climaCampanha() : null;
      var condHud = climaHud && AldenorCore.climaRegional
        ? AldenorCore.climaRegional(climaHud,
            S.mapId === COSTA_MAP_ID ? "costa" : S.mapId === MINAS_MAP_ID ? "minas" : "vila")
        : null;
      var climaTxt = { ceu_aberto: "Céu aberto", chuva: "☂ Chuva",
        neblina: "Neblina", tempestade: "Tempestade", neve: "Neve",
        cinzas: "Cinzas" }[condHud] || "";
      hudSet("phase", E.hudPhase,
        (climaTxt ? climaTxt + " · " : "") +
        (luaHud.ativa ? "● Lua Sangrenta"
        : luaHud.aviso ? "◐ Lua esta noite"
        : (faseHud === "Dia" ? "☀ " : faseHud === "Entardecer" ? "◐ " : "☾ ") + faseHud));
      if (E.hudPhase) E.hudPhase.classList.toggle("lua", !!(luaHud.ativa || luaHud.aviso));
      var hudMaxHp = effMaxHp(), hudMaxMp = effMaxMp();
      hudSet("hpTxt", E.hudHpTxt, S.hp + "/" + hudMaxHp);
      hudWidth("hpW", E.hudHp, Math.max(0, Math.min(100, 100 * S.hp / hudMaxHp)));
      var low = S.hp / hudMaxHp <= 0.3;
      if (HUD_LAST.hpLow !== low) { HUD_LAST.hpLow = low; E.hudHp.classList.toggle("low", low); var hb = E.hudHp.closest(".bar"); if (hb) hb.classList.toggle("low", low); }
      hudSet("mpTxt", E.hudMpTxt, S.mp + "/" + hudMaxMp);
      hudWidth("mpW", E.hudMp, Math.max(0, Math.min(100, 100 * S.mp / Math.max(1, hudMaxMp))));
      hudSet("xpTxt", E.hudXpTxt, fmtNum(S.xp) + "/" + fmtNum(need));
      hudSet("xpPct", E.hudXpPct,
        Math.max(0, Math.min(100, Math.round(100 * S.xp / need))) + "%");
      hudWidth("xpW", E.hudXp, 100 * S.xp / need);
      hudSet("gold", E.hudGold, fmtNum(S.gold));
      /* r48 acessibilidade: o canvas descreve a cena para leitor
         de tela (região, fase, HP/MP, objetivo) em vez do rótulo
         genérico — só reescreve quando algo muda. */
      var sceneLabel = "Aldenor em " + locLabel(S.mapId, S.px, S.py) + ", " +
        (luaHud.ativa ? "lua sangrenta" : luaHud.aviso ? "entardecer, lua sangrenta esta noite" : faseHud.toLowerCase()) + ". HP " + S.hp + " de " + hudMaxHp +
        ", MP " + S.mp + " de " + hudMaxMp + ". Objetivo: " +
        objectiveTarget().label + ".";
      if (HUD_LAST.sceneLabel !== sceneLabel) {
        HUD_LAST.sceneLabel = sceneLabel;
        var gameCv = document.getElementById("game");
        if (gameCv) gameCv.setAttribute("aria-label", sceneLabel);
      }
      updateObjectiveChip();
      // itens, ATK/DEF e talentos vivem na aba Herói do menu (Fase 2)
    }
