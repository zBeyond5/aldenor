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
    /* Fase 2: o layout segue o modo (CSS body[data-mode]) — batalha e
       loja escondem os controles para as ações caberem sem rolar;
       menus ocupam a área livre. Trocar de tela volta o painel ao
       topo (o diário abre no objetivo atual, não rolado para o fim). */
    var lastPanelMode = null;
    var modeBeforeChange = null;
    var lastFocusedAct = null, lastFocusedMode = null;
    /* Fase 3: transições curtas (menu 200 ms, combate 320 ms via
       CSS) e foco inicial/restauração. O painel é reconstruído a
       cada render; o rAF roda depois da reconstrução e devolve o
       foco ao mesmo botão (data-act) quando ele se perdeu para o
       body — um clique/tecla continua sendo uma ação lógica. */
    function syncLayout() {
      document.body.dataset.mode = S.mode;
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
    var battleCmdOpen = null; // página do deck: skills|items|null (principal)
    var lastBattleCmdPage = "main";
    var seenLootRef = null, lootRevealOpen = false;
    /* Card resumo pós-batalha (r85, playtest item 5): drops, barra
       de XP animando com %, Continuar. Só vitória — fuga/derrota
       seguem o fluxo de sempre, sem card. */
    var postBattleCard = null;
    function postBattleCardHtml() {
      if (!postBattleCard) return "";
      var c = postBattleCard;
      var drops = (c.drops || []).map(function (d) {
        return '<div class="post-drop"></div>';
      }).join("");
      return '<div class="post-card" role="dialog" aria-label="Resumo da batalha">' +
        '<div class="post-title">Vitória</div>' +
        '<div class="post-rewards">+' + c.xp + ' XP · +' + c.gold + ' de ouro</div>' +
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
      /* D7 leva11: % conta junto com a barra (0,9s); aria já está
         no valor final. Reduzir Movimento: % final direto. */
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
      (postBattleCard.drops || []).forEach(function (d, i) {
        if (els[i]) els[i].textContent = d;
      });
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
        var skillBtns =
          (S.talents.poder >= 2 ? '<button class="act-btn" data-act="brutal"' + disSkill + ' type="button">Corte brutal (3 MP)</button>' : '') +
          (S.talents.arcano >= 2 ? '<button class="act-btn" data-act="storm"' + disSkill + ' type="button">Tempestade arcana (7 MP)</button>' : '') +
          (S.talents.vital >= 2 ? '<button class="act-btn" data-act="healspell"' + disSkill + ' type="button">LUZ RESTAURADORA · cura 18 HP (5 MP)</button>' : '') +
          (S.talents.guarda >= 1 ? '<button class="act-btn" data-act="stance"' + disSkill + ' type="button">Postura de ferro (2 MP)</button>' : '');
        /* Fase 2: só o encontro do Capítulo II ganha distância,
           arma/alcance, Recuar, troca e motivos — o menu do
           Capítulo I continua exatamente o legado. Os motivos vêm
           do mesmo validador que aceita a ação. */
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
        /* Fase 5: assinatura, incapacidade e Relíquias no menu —
           motivos do mesmo validador que aceita a ação. */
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
              sigSk.cost.mp + " MP</button>";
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
        else if (ch2 && !incapacitado && foeSel) reasonParts.push(recHint);
        if (swErr && !incapacitado) reasonParts.push("Trocar arma: " + swErr);
        if (semPocoes) reasonParts.push("Relíquia Sem Poções: consumíveis de HP/MP indisponíveis em combate.");
        else if (consLeft < BATTLE_CONSUMABLE_LIMIT) reasonParts.push(consLeft > 0
          ? "Consumíveis nesta batalha: restam " + consLeft + " de " + BATTLE_CONSUMABLE_LIMIT + "."
          : "Limite de 3 consumíveis nesta batalha atingido.");
        if (semFuga) reasonParts.push("Relíquia Sem Fuga: fuga indisponível; Recuar continua possível.");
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
        /* Nome e vida do oponente vivem na cena, sobre a cabeça
           dele (drawBattleHud); na folha fica só a leitura para
           tecnologia assistiva, sem duplicação visual. */
        /* Deck paginado (r83, playtest item 3): as opções TRANSICIONAM
           substituindo a página dentro de altura fixa — abrir
           Habilidades/Itens não expande o painel nem redimensiona a
           arena. Antes: painel 365→415→465px em 390×844. */
        var cmdPage = incapBtn ? "main" : (battleCmdOpen || "main");
        var cmdEnter = cmdPage !== lastBattleCmdPage ? " cmd-enter" : "";
        lastBattleCmdPage = cmdPage;
        var cmdBack = function (title) {
          return '<div class="cmd-page-head"><button class="act-btn cmd-toggle" ' +
            'data-act="cmd-back" type="button">‹ voltar</button>' +
            '<span class="cmd-page-title">' + title + '</span></div>';
        };
        var deckHtml;
        if (cmdPage === "skills") {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="skills">' +
            cmdBack("Habilidades") +
            '<div class="cmd-sub" data-cmd="skills">' +
            '<button class="act-btn" data-act="mag"' + disCmd + ' type="button">' + icoSvg("faisca") + 'BOLA DE FOGO · 4 MP</button>' +
            skillBtns + ch2Btns + '</div><div class="cmd-page-hint">Toque numa habilidade para usar neste turno.</div></div>';
        } else if (cmdPage === "items") {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="items">' +
            cmdBack("ITENS · restam " + consLeft + "/" + BATTLE_CONSUMABLE_LIMIT) +
            '<div class="cmd-sub cmd-items-grid" data-cmd="items">' +
            '<button class="act-btn alt" data-act="pot"' + disPot + ' type="button">Poção ×' + S.potions + ' · cura ' + AldenorCore.consumableEffectOf("pocao", effMaxHp(), effMaxMp()).hp + ' HP</button>' +
            ((S.potionsMaior || 0) > 0
              ? '<button class="act-btn alt" data-act="potmaior"' + disPot + ' type="button">Maior ×' + S.potionsMaior + ' · cura ' + AldenorCore.consumableEffectOf("pocao_maior", effMaxHp(), effMaxMp()).hp + ' HP</button>' : '') +
            '<button class="act-btn alt" data-act="ess"' + disPot + ' type="button">Essência ×' + S.ess + ' · +' + AldenorCore.consumableEffectOf("essencia", effMaxHp(), effMaxMp()).mp + ' MP</button>' +
            '<button class="act-btn alt" data-act="elixir"' + disPot + ' type="button">Elixir ×' + S.elixirs + '</button>' +
            (bagCount("tonico_salino") > 0
              ? '<button class="act-btn alt" data-act="tonico"' + disPot + ' type="button">Tônico ×' + bagCount("tonico_salino") + '</button>' : '') +
            (bagCount("infusao_da_mare") > 0
              ? '<button class="act-btn alt" data-act="rum"' + disPot + ' type="button">Rum ×' + bagCount("infusao_da_mare") + '</button>' : '') +
            (bagCount("balsamo_da_mina") > 0
              ? '<button class="act-btn alt" data-act="balsamo"' + disPot + ' type="button">Bálsamo ×' + bagCount("balsamo_da_mina") + '</button>' : '') +
            '</div><div class="cmd-page-hint">Máximo de 3 consumíveis por batalha.</div></div>';
        } else {
          deckHtml = '<div class="cmd-deck' + cmdEnter + '" data-page="main">' +
            (incapBtn ? '<div class="cmd-primary cmd-solo">' + incapBtn + '</div>' :
              '<div class="cmd-primary">' +
              '<button class="act-btn gold" data-act="atk"' +
              (b.busy || atkErr || incapacitado ? " disabled" : "") +
              ' type="button">' + icoSvg("espada") + atkLabel + '</button>' +
              '<button class="act-btn" data-act="defend"' + disCmd + ' type="button">' + icoSvg("escudo") + 'DEFENDER</button>' +
              '</div>') +
            '<div class="cmd-toggles">' +
            '<button class="act-btn cmd-toggle" data-act="cmd-skills" type="button" aria-expanded="false">' + icoSvg("faisca") + 'HABILIDADES</button>' +
            '<button class="act-btn cmd-toggle" data-act="cmd-items" type="button" aria-expanded="false">' + icoSvg("mochila") + 'Itens · ' + consLeft + '/' + BATTLE_CONSUMABLE_LIMIT + '</button>' +
            '</div>' +
            '<div class="cmd-secondary">' +
            '<button class="act-btn alt" data-act="log-toggle" type="button" aria-expanded="' + (!battleLogCollapsed) + '">Registro</button>' +
            '<button class="act-btn alt" data-act="flee"' + disFlee +
            ' type="button" title="Fugir: 60% de chance; se falhar, você perde o turno e o inimigo age." ' +
            'aria-label="Fugir: 60% de chance; se falhar, perde o turno e o inimigo age">Fugir · 60%</button>' +
            '<button class="act-btn alt" data-act="skip-anim" type="button">Pular animação</button>' +
            '</div></div>';
        }
        panel.innerHTML =
          '<div class="enemy-line sr-only"><span class="enemy-name"></span>' +
          '<span class="enemy-hp-num">HP ' + Math.max(0, b.hp) + '/' + b.maxHp + '</span></div>' +
          '<div class="intent-line">' + icoSvg("alerta", "ico-gold") + '<span class="intent-txt"></span></div>' +
          '<div class="status-line"></div>' +
          '<div class="log battle-log' + (battleLogCollapsed ? " collapsed" : "") + '"></div>' +
          targetBtns +
          (reasonParts.length
            ? '<div class="status-line battle-reasons"></div>' : '') +
          deckHtml +
          '';
        /* Foco entra na página nova do deck (r88, L6-1): teclado/AT
           não fica no botão que sumiu. */
        if (cmdEnter) {
          var firstDeckBtn = panel.querySelector(".cmd-deck button:not([disabled])");
          if (firstDeckBtn && firstDeckBtn.focus)
            firstDeckBtn.focus({ preventScroll: true });
        }
        panel.querySelector(".enemy-name").textContent = ch2
          ? foesPanel.filter(function (f) { return f.hp > 0; }).map(function (f) {
              return foeName(f) + " · " + distanceText(f) +
                (foesPanel.length > 1 ? " · HP " + Math.max(0, f.hp) + "/" + f.maxHp : "");
            }).join("  |  ")
          : b.enemy.name;
        var intentTxt = foesPanel.filter(function (f) { return f.hp > 0 && f.intent; })
          .map(function (f) {
            var t = (foesPanel.length > 1 || f.elite ? foeName(f) + ": " : "") + intentEstText(f);
            if (f.intent.extra) t += " " + f.intent.extra;
            return t;
          }).join(" ");
        panel.querySelector(".intent-txt").textContent = intentTxt;
        /* Telegraph de ataque grande (Fase 3): cadeados 1–3 a partir
           dos metadados publicados pelo resolvedor; sem metadados,
           só a intenção nativa acima. O texto permanece mesmo com
           os cadeados desligados. */
        foesPanel.filter(function (f) { return f.hp > 0 && f.intent && f.intent.carga; })
          .forEach(function (f) {
            var tg = juiceTelegraph(f.intent.carga);
            if (!tg) return;
            var span = document.createElement("span");
            span.className = "intent-telegraph";
            span.innerHTML = " · " + tg.cadeados.map(function (c) {
              return juiceLockSvg(c === "fechado");
            }).join("");
            span.appendChild(document.createTextNode(
              (tg.cadeados.length ? " " : "") + tg.texto));
            panel.querySelector(".intent-txt").appendChild(span);
          });
        var reasonsEl = panel.querySelector(".battle-reasons");
        if (reasonsEl) {
          reasonsEl.innerHTML = icoSvg("alerta", "ico-gold");
          reasonsEl.appendChild(document.createTextNode(reasonParts.slice(0, 2).join(" · ")));
        }
        var statusParts = [];
        if (ch2) {
          var wpTxt = weaponPanelText(b);
          var wpMeta = weaponElementStatus(activeWeaponItem(b));
          if (wpMeta) wpTxt += " · " + ELEMENT_LABELS[wpMeta.element].toLowerCase() +
            " + " + STATUS_DEFS[wpMeta.status].label.toLowerCase() + " no básico";
          statusParts.push(wpTxt);
          var relAtivas = [];
          if (b.desafio) {
            if (b.desafio.reliquias.vigor) relAtivas.push("Vigor Inimigo");
            if (b.desafio.reliquias.semPocoes) relAtivas.push("Sem Poções");
            if (b.desafio.reliquias.semFuga) relAtivas.push("Sem Fuga");
            if (relAtivas.length) statusParts.push(relAtivas.join(" · "));
          }
          foesPanel.filter(function (f) { return f.hp > 0; }).forEach(function (f) {
            (f.efeitosOrdem || []).forEach(function (id) {
              if (f.efeitos[id] > 0)
                statusParts.push(STATUS_DEFS[id].label + " em " + foeName(f) +
                  ": " + turnosText(f.efeitos[id]) + "");
            });
          });
          (b.heroStatus.efeitosOrdem || []).forEach(function (id) {
            if (b.heroStatus.efeitos[id] > 0)
              statusParts.push(STATUS_DEFS[id].label + " em você: " +
                turnosText(b.heroStatus.efeitos[id]) + "");
          });
        }
        if (ch2 && b.swapped) statusParts.push("Troca de arma já usada neste turno");
        if (b.heroDefending) statusParts.push("Defendendo: próximo dano -50% (este turno)");
        if (b.stance) statusParts.push("Postura de Ferro ativa: DEF +" + b.stance + " (batalha toda — mais forte que Defender)");
        if (!ch2 && b.poisonTurns > 0) statusParts.push((b.poisonLabel || "Veneno") + " em você: " + turnosText(b.poisonTurns) + (b.poisonTurns === 1 ? " restante" : " restantes") + ", " + b.poisonDmg + " de dano/turno");
        if (b.enemyGuardTurns > 0) statusParts.push("Guarda inimiga: " + turnosText(b.enemyGuardTurns) + " — seu próximo dano cai pela metade");
        if (b.key === "bat") statusParts.push("Esquiva do morcego: " + Math.round(b.batDodgeChance * 100) + "%, " + b.batDodgesLeft + "x " + (b.batDodgesLeft===1?"restante":"restantes"));
        panel.querySelector(".status-line").textContent = statusParts.join(" · ");
        if (ch2 && b.aperto && b.aperto.ativo) {
          var clockSpan = document.createElement("span");
          clockSpan.className = "aperto-clock";
          clockSpan.textContent = (statusParts.length ? " · " : "") + apertoClockText(b);
          panel.querySelector(".status-line").appendChild(clockSpan);
        }
        var blog = panel.querySelector(".battle-log");
        blog.textContent = b.log.join("\n");
        blog.scrollTop = blog.scrollHeight; // log limitado: a última linha sempre visível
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
        /* Seção de venda (r86): consumíveis + equipamentos da
           mochila, nas duas lojas. Raro+/equipado mostra CONFIRMAR
           no segundo toque (sellConfirmId). */
        function sellSectionHtml(title, comDesmontar) {
          ensureLootState(); ensureBagState();
          var html = '<div class="speaker" style="margin-top:8px">' + title + '</div>';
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
              (c.label || catalogName(c.key)) + ' ×' + n + '</span><br>' +
              '<span class="item-desc">Consumível da bolsa de restauração.</span></span>' +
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
        if (S.shopId === "ivo") { // r166 banca do vigia
          ensureBagState();
          var ivoHtml = '<div class="speaker">' + icoSvg("ancora") + 'Banca do Ivo · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>';
          FAROL_SHOP.forEach(function (o) {
            var c = catalogItem(o.id);
            ivoHtml += shopRow(c.name, o.desc, o.price, "buy-farol-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
          ivoHtml += sellSectionHtml("Ivo também compra da mochila");
          ivoHtml += '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">Sair da banca</button></div>';
          panel.innerHTML = ivoHtml;
          paintPanelIcons();
          return;
        }
        if (S.shopId === "tomas") {
          ensureBagState();
          var tomasHtml = '<div class="speaker">' + icoSvg("ancora") + 'Banca do Tomás · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>';
          COSTA_SHOP.forEach(function (o) {
            var c = catalogItem(o.id);
            tomasHtml += shopRow(c.name, o.desc, o.price, "buy-costa-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
          tomasHtml += '<div class="speaker" style="margin-top:8px">Tomas compra</div>';
          var anySell = false;
          Object.keys(COSTA_SELL).forEach(function (id) {
            if (bagCount(id) <= 0) return;
            anySell = true;
            tomasHtml += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              catalogName(id) + ' ×' + bagCount(id) + '</span><br>' +
              '<span class="item-desc">Material da Costa.</span></span>' +
              '<button class="act-btn gold buy" data-act="sell-costa-' + id + '" type="button">Vender' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + COSTA_SELL[id] + '</span></button></div>';
          });
          if (!anySell)
            tomasHtml += '<div class="list-row">Tomas compra Casca Rígida, Fibra Costeira, Pena de Tempestade e Insígnia do Saqueador.</div>';
          tomasHtml += sellSectionHtml("Tomas também compra da mochila");
          tomasHtml += '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">Sair da banca</button></div>';
          panel.innerHTML = tomasHtml;
          paintPanelIcons();
          return;
        }
        var borinHtml =
          '<div class="speaker">' + icoSvg("forja") + 'Forja do Borin · ' + icoSvg("moeda", "ico-gold") + S.gold + ' de ouro</div>' +
          shopRow("Poção", "Cura " + AldenorCore.consumableEffectOf("pocao", effMaxHp(), effMaxMp()).hp + " de HP (35% do HP máx, mín. 16).", 15, "buy-pot", false, "pocao", 0, true) +
          shopRow("Essência de Mana", "Restaura " + AldenorCore.consumableEffectOf("essencia", effMaxHp(), effMaxMp()).mp + " de MP (50% do MP máx, mín. 10).", 12, "buy-ess", false, "essencia", 2, true) +
          shopRow("Espada de Aço", "ATK +3.", 60, "buy-sword", S.sword, "espada", 4) +
          shopRow("Armadura de Couro Batido", "DEF +2.", 45, "buy-armor", S.armor, "armadura", 1);
        if (fragmentProgress("fragmento_da_mare")) {
          ensureLootState(); ensureBagState();
          borinHtml += '<div class="speaker" style="margin-top:8px">Preparação para as Minas</div>';
          BORIN_STOCK.forEach(function (o) {
            var c = catalogItem(o.id);
            borinHtml += shopRow(c.name, o.desc, o.price, "buy-borin-" + o.id, false,
              c.slot || "pocao", c.rarity, isRestorativeCatalogId(o.id));
          });
        }
        if (ceremonyDone()) {
          ensureLootState(); ensureBagState();
          borinHtml += '<div class="speaker" style="margin-top:8px">Reforço do Borin · fibra costeira ×' +
            bagCount("fibra_costeira") + ' · minério do amanhecer ×' +
            bagCount("minerio_das_minas") + '</div>';
          var eligible = S.inventory.filter(borinUpgradeEligible);
          if (!eligible.length)
            borinHtml += '<div class="list-row">Borin: “Traga uma peça da Costa com Fibra Costeira, ou uma peça das Minas com Minério do Amanhecer. Reforço uma vez.”</div>';
          eligible.forEach(function (it) {
            var stat = borinUpgradeStat(it);
            var mat = borinUpgradeMaterial(it);
            borinHtml += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              it.name + '</span><br><span class="item-desc">' + itemStatsText(it) +
              ' · reforço: ' + stat.toUpperCase() + ' +1 (uma vez, 1 ' + catalogName(mat) + ').</span></span>' +
              '<button class="act-btn gold buy" data-act="upgrade-costa-' + it.id + '" type="button"' +
              (bagCount(mat) <= 0 ? " disabled" : "") + '>Reforçar' +
              '<span class="price">1 ' + (mat === "fibra_costeira" ? "Fibra" : "Minério") + '</span></button></div>';
          });
        }
        if (fragmentProgress("fragmento_da_mare")) { // r176 receitas
          borinHtml += '<div class="speaker" style="margin-top:8px">Receitas da forja</div>';
          FORGE_RECIPES.forEach(function (r) {
            var c = catalogItem(r.result);
            var matsTxt = Object.keys(r.mats).map(function (m) {
              return catalogName(m) + " " + bagCount(m) + "/" + r.mats[m];
            }).join(" · ");
            borinHtml += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              c.name + '</span><br><span class="item-desc">' + r.desc + ' (' + matsTxt + ')</span></span>' +
              '<button class="act-btn gold buy" data-act="craft-' + r.id + '" type="button">Forjar' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + forgeRecipeGold(r) + '</span></button></div>';
          });
        }
        if (fragmentProgress("fragmento_da_brasa") || S.quests.o_turno_que_nao_voltou === "done")
          borinHtml += '<div class="shop-row"><span class="shop-txt"><span class="item-name">Bênção da Forja</span><br>' +
            '<span class="item-desc">' + (bencaoForjaAtiva()
              ? "Ativa neste ciclo: receitas com 20% de desconto."
              : "Cerimônia do Borin, 1× por ciclo: receitas com 20% de desconto.") +
            '</span></span><button class="act-btn gold buy" data-act="bencao-forja" type="button"' +
            (bencaoForjaAtiva() ? " disabled" : "") + '>Receber</button></div>';
        borinHtml += sellSectionHtml("Borin compra e desmonta" + ((S.fragments||0)>0 ? " · " + S.fragments + " fragmentos" : ""), true);
        panel.innerHTML = borinHtml +
          '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">Sair da loja</button></div>';
        paintPanelIcons();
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
      /* Um canal só (r79, L4-3): no retrato a mensagem já é toast;
         repetir na folha duplicava o resumo da vitória. Paisagem
         mantém o log (sem toast). */
      panel.querySelector(".log").textContent =
        isPortrait() && S.mode === "explore" ? "" : S.msg;
    }

