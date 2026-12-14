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
    var battleCmdOpen = null; // painel contextual aberto: skills|items|null
    var seenLootRef = null, lootRevealOpen = false;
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
          (S.talents.poder >= 2 ? '<button class="act-btn" data-act="brutal"' + disSkill + ' type="button">CORTE BRUTAL (3 MP)</button>' : '') +
          (S.talents.arcano >= 2 ? '<button class="act-btn" data-act="storm"' + disSkill + ' type="button">TEMPESTADE ARCANA (7 MP)</button>' : '') +
          (S.talents.vital >= 2 ? '<button class="act-btn" data-act="healspell"' + disSkill + ' type="button">LUZ RESTAURADORA (5 MP)</button>' : '') +
          (S.talents.guarda >= 1 ? '<button class="act-btn" data-act="stance"' + disSkill + ' type="button">POSTURA DE FERRO (2 MP)</button>' : '');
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
        var disPot = (b.busy || semPocoes || incapacitado) ? " disabled" : "";
        var disFlee = (b.busy || semFuga || incapacitado) ? " disabled" : "";
        var disCmd = (b.busy || incapacitado) ? " disabled" : "";
        var ch2Btns = ""; var incapBtn = "";
        if (ch2) {
          if (incapacitado)
            incapBtn += '<button class="act-btn gold" data-act="incapacitado"' +
              (b.busy ? " disabled" : "") +
              ' type="button">INCAPACITADO — PERDER A AÇÃO</button>';
          if (sigSk)
            ch2Btns += '<button class="act-btn" data-act="sig"' +
              (b.busy || sigErr || incapacitado ? " disabled" : "") +
              ' type="button">' + icoSvg("faisca") + sigSk.name.toUpperCase() + " · " +
              sigSk.cost.mp + " MP</button>";
          ch2Btns += '<button class="act-btn" data-act="recuar"' +
            (b.busy || recErr || incapacitado ? " disabled" : "") +
            ' type="button">' + icoSvg("recuar") + 'RECUAR</button>';
          if (isPatrulheiro)
            ch2Btns += '<button class="act-btn" data-act="swap-weapon"' +
              (b.busy || swErr || incapacitado ? " disabled" : "") +
              ' type="button">' + icoSvg("trocar") + 'TROCAR' +
              (swCand ? ": " + WEAPON_TYPE_LABELS[itemWeaponType(swCand)].toUpperCase() : " ARMA") +
              '</button>';
        }
        var reasonParts = [];
        if (incapacitado) reasonParts.push("Você está incapacitado e perde esta ação.");
        if (atkErr && !incapacitado) reasonParts.push("Atacar: " + atkErr);
        if (sigErr) reasonParts.push(sigSk.name + ": " + sigErr);
        if (recErr && !incapacitado) reasonParts.push("Recuar: " + recErr);
        if (swErr && !incapacitado) reasonParts.push("Trocar arma: " + swErr);
        if (semPocoes) reasonParts.push("Relíquia Sem Poções: consumíveis de HP/MP indisponíveis em combate.");
        if (semFuga) reasonParts.push("Relíquia Sem Fuga: fuga indisponível; Recuar continua possível.");
        var foesPanel = allFoes(b);
        var targetBtns = "";
        if (ch2 && foesPanel.length > 1) {
          targetBtns = '<div class="actions battle-actions">' + foesPanel.map(function (f, fi) {
            return '<button class="act-btn' + (f === foeSel ? " gold" : " alt") +
              '" data-act="target-' + fi + '" type="button"' +
              (b.busy || f.hp <= 0 ? " disabled" : "") + '>ALVO: ' +
              foeName(f).toUpperCase() + ' · HP ' + Math.max(0, f.hp) + '/' + f.maxHp +
              ' · ' + distanceText(f) + '</button>';
          }).join("") + '</div>';
        }
        /* Nome e vida do oponente vivem na cena, sobre a cabeça
           dele (drawBattleHud); na folha fica só a leitura para
           tecnologia assistiva, sem duplicação visual. */
        panel.innerHTML =
          '<div class="enemy-line sr-only"><span class="enemy-name"></span>' +
          '<span class="enemy-hp-num">HP ' + Math.max(0, b.hp) + '/' + b.maxHp + '</span></div>' +
          '<div class="intent-line">' + icoSvg("alerta", "ico-gold") + '<span class="intent-txt"></span></div>' +
          '<div class="status-line"></div>' +
          '<div class="log battle-log' + (battleLogCollapsed ? " collapsed" : "") + '"></div>' +
          targetBtns +
          (reasonParts.length
            ? '<div class="status-line battle-reasons"></div>' : '') +
          '<div class="cmd-deck">' +
          (incapBtn ? '<div class="cmd-primary cmd-solo">' + incapBtn + '</div>' :
            '<div class="cmd-primary">' +
            '<button class="act-btn gold" data-act="atk"' +
            (b.busy || atkErr || incapacitado ? " disabled" : "") +
            ' type="button">' + icoSvg("espada") + atkLabel + '</button>' +
            '<button class="act-btn" data-act="defend"' + disCmd + ' type="button">' + icoSvg("escudo") + 'DEFENDER</button>' +
            '</div>') +
          '<div class="cmd-toggles">' +
          '<button class="act-btn cmd-toggle" data-act="cmd-skills" type="button" aria-expanded="' + (battleCmdOpen === "skills") + '">' + icoSvg("faisca") + 'HABILIDADES</button>' +
          '<button class="act-btn cmd-toggle" data-act="cmd-items" type="button" aria-expanded="' + (battleCmdOpen === "items") + '">' + icoSvg("mochila") + 'ITENS</button>' +
          '</div>' +
          '<div class="cmd-sub" data-cmd="skills"' + (battleCmdOpen === "skills" ? "" : " hidden") + '>' +
          '<button class="act-btn" data-act="mag"' + disCmd + ' type="button">' + icoSvg("faisca") + 'BOLA DE FOGO · 4 MP</button>' +
          skillBtns + ch2Btns + '</div>' +
          '<div class="cmd-sub" data-cmd="items"' + (battleCmdOpen === "items" ? "" : " hidden") + '>' +
          '<button class="act-btn alt" data-act="pot"' + disPot + ' type="button">Poção ×' + S.potions + '</button>' +
          '<button class="act-btn alt" data-act="ess"' + disPot + ' type="button">Essência ×' + S.ess + '</button>' +
          '<button class="act-btn alt" data-act="elixir"' + disPot + ' type="button">Elixir ×' + S.elixirs + '</button>' +
          (bagCount("tonico_salino") > 0
            ? '<button class="act-btn alt" data-act="tonico"' + disPot + ' type="button">Tônico ×' + bagCount("tonico_salino") + '</button>' : '') +
          (bagCount("infusao_da_mare") > 0
            ? '<button class="act-btn alt" data-act="rum"' + disPot + ' type="button">Rum ×' + bagCount("infusao_da_mare") + '</button>' : '') +
          (bagCount("balsamo_da_mina") > 0
            ? '<button class="act-btn alt" data-act="balsamo"' + disPot + ' type="button">Bálsamo ×' + bagCount("balsamo_da_mina") + '</button>' : '') +
          '</div>' +
          '<div class="cmd-secondary">' +
          '<button class="act-btn alt" data-act="log-toggle" type="button" aria-expanded="' + (!battleLogCollapsed) + '">REGISTRO</button>' +
          '<button class="act-btn alt" data-act="flee"' + disFlee + ' type="button">FUGIR</button>' +
          '<button class="act-btn alt" data-act="skip-anim" type="button">PULAR ANIMAÇÃO</button>' +
          '</div></div>';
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
          reasonsEl.appendChild(document.createTextNode(reasonParts.join(" · ")));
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
            statusParts.push("Dificuldade: " + DESAFIO_PRESETS[b.desafio.preset].label +
              (relAtivas.length ? " · " + relAtivas.join(" · ") : ""));
          }
          foesPanel.filter(function (f) { return f.hp > 0; }).forEach(function (f) {
            (f.efeitosOrdem || []).forEach(function (id) {
              if (f.efeitos[id] > 0)
                statusParts.push(STATUS_DEFS[id].label + " em " + foeName(f) +
                  ": " + f.efeitos[id] + " turno(s)");
            });
          });
          (b.heroStatus.efeitosOrdem || []).forEach(function (id) {
            if (b.heroStatus.efeitos[id] > 0)
              statusParts.push(STATUS_DEFS[id].label + " em você: " +
                b.heroStatus.efeitos[id] + " turno(s)");
          });
        }
        if (ch2 && b.swapped) statusParts.push("Troca de arma já usada neste turno");
        if (b.heroDefending) statusParts.push("Defendendo: próximo dano -50% (este turno)");
        if (b.stance) statusParts.push("Postura de Ferro ativa: DEF +" + b.stance + " (batalha toda — mais forte que Defender)");
        if (!ch2 && b.poisonTurns > 0) statusParts.push((b.poisonLabel || "Veneno") + " em você: " + b.poisonTurns + " turno(s) restante(s), " + b.poisonDmg + " de dano/turno");
        if (b.enemyGuardTurns > 0) statusParts.push("Guarda inimiga: " + b.enemyGuardTurns + " turno(s) — seu próximo dano cai pela metade");
        if (b.key === "bat") statusParts.push("Esquiva do morcego: " + Math.round(b.batDodgeChance * 100) + "%, " + b.batDodgesLeft + "x restante(s)");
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
        function shopRow(name, desc, price, act, owned, icon, rar) {
          var afford = S.gold >= price;
          var state = owned ? "EQUIPADO" : "COMPRAR";
          var lack = (!owned && !afford)
            ? ' <span class="lack">Faltam ' + (price - S.gold) + ' de ouro.</span>' : "";
          return '<div class="shop-row">' +
            '<canvas class="shop-icon" width="36" height="36" data-icon="' + icon + '" data-rar="' + rar + '" aria-hidden="true"></canvas>' +
            '<span class="shop-txt"><span class="item-name">' + name + '</span><br>' +
            '<span class="item-desc">' + desc + lack + '</span></span>' +
            '<button class="act-btn gold buy" data-act="' + act + '" type="button"' +
            ((owned || !afford) ? " disabled" : "") + '>' + state +
            '<span class="price">' + icoSvg("moeda", "ico-gold") + price + '</span></button></div>';
        }
        if (S.shopId === "tomas") {
          ensureBagState();
          var tomasHtml = '<div class="speaker">' + icoSvg("ancora") + 'BANCA DO TOMAS · ' + icoSvg("moeda", "ico-gold") + S.gold + ' DE OURO</div>';
          COSTA_SHOP.forEach(function (o) {
            var c = catalogItem(o.id);
            tomasHtml += shopRow(c.name, o.desc, o.price, "buy-costa-" + o.id, false,
              c.slot || "pocao", c.rarity);
          });
          tomasHtml += '<div class="speaker" style="margin-top:8px">TOMAS COMPRA</div>';
          var anySell = false;
          Object.keys(COSTA_SELL).forEach(function (id) {
            if (bagCount(id) <= 0) return;
            anySell = true;
            tomasHtml += '<div class="shop-row"><span class="shop-txt"><span class="item-name">' +
              catalogName(id) + ' ×' + bagCount(id) + '</span><br>' +
              '<span class="item-desc">Material da Costa.</span></span>' +
              '<button class="act-btn gold buy" data-act="sell-costa-' + id + '" type="button">VENDER' +
              '<span class="price">' + icoSvg("moeda", "ico-gold") + COSTA_SELL[id] + '</span></button></div>';
          });
          if (!anySell)
            tomasHtml += '<div class="list-row">Tomas compra Casca Rígida, Fibra Costeira, Pena de Tempestade e Insígnia do Saqueador.</div>';
          tomasHtml += '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">SAIR DA BANCA</button></div>';
          panel.innerHTML = tomasHtml;
          paintPanelIcons();
          return;
        }
        var borinHtml =
          '<div class="speaker">' + icoSvg("forja") + 'FORJA DO BORIN · ' + icoSvg("moeda", "ico-gold") + S.gold + ' DE OURO</div>' +
          shopRow("Poção", "Cura 16 de HP.", 15, "buy-pot", false, "pocao", 0) +
          shopRow("Essência de Mana", "Restaura todo o MP.", 12, "buy-ess", false, "essencia", 2) +
          shopRow("Espada de Aço", "ATK +3.", 60, "buy-sword", S.sword, "espada", 4) +
          shopRow("Armadura de Couro Batido", "DEF +2.", 45, "buy-armor", S.armor, "armadura", 1);
        if (fragmentProgress("fragmento_da_mare")) {
          ensureLootState(); ensureBagState();
          borinHtml += '<div class="speaker" style="margin-top:8px">PREPARAÇÃO PARA AS MINAS</div>';
          BORIN_STOCK.forEach(function (o) {
            var c = catalogItem(o.id);
            borinHtml += shopRow(c.name, o.desc, o.price, "buy-borin-" + o.id, false,
              c.slot || "pocao", c.rarity);
          });
        }
        if (ceremonyDone()) {
          ensureLootState(); ensureBagState();
          borinHtml += '<div class="speaker" style="margin-top:8px">REFORÇO DO BORIN · FIBRA COSTEIRA ×' +
            bagCount("fibra_costeira") + ' · MINÉRIO DO AMANHECER ×' +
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
              (bagCount(mat) <= 0 ? " disabled" : "") + '>REFORÇAR' +
              '<span class="price">1 ' + (mat === "fibra_costeira" ? "FIBRA" : "MINÉRIO") + '</span></button></div>';
          });
        }
        panel.innerHTML = borinHtml +
          '<div class="actions dialog-actions"><button class="act-btn" data-act="shop-close" type="button">SAIR DA LOJA</button></div>';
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
            '<div class="reveal-txt"><div class="reveal-title">FRAGMENTO DO AMANHECER</div>' +
            'A peça repetida se desfez em 1 Fragmento (total: ' + seenLootRef.total + ').</div>' +
            '<div class="reveal-actions"><button class="act-btn" data-act="reveal-close" type="button">FECHAR</button></div></div>';
        } else if (seenLootRef.item) {
          var rit = seenLootRef.item;
          var rsd = slotDef(rit.slot);
          var alreadyEq = S.equipped[rit.slot] === rit.id;
          revealHtml = '<div class="reveal-card rar-frame-' + rit.rarity + '">' +
            '<canvas width="44" height="44" data-icon="' + rit.slot + '" data-rar="' + rit.rarity + '" aria-hidden="true"></canvas>' +
            '<div class="reveal-txt"><div class="reveal-title">ITEM ENCONTRADO</div>' +
            '<b class="reveal-name"></b><br>' +
            RARITIES[rit.rarity].name + ' · ' + rsd.label + ' · Nv ' + rit.level + ' · ' + itemStatsText(rit) + '</div>' +
            '<div class="reveal-actions">' +
            (alreadyEq ? '' : '<button class="act-btn gold" data-act="reveal-equip" type="button">EQUIPAR AGORA</button>') +
            '<button class="act-btn" data-act="reveal-close" type="button">FECHAR</button></div></div>';
        }
      }
      var levelHtml = levelBannerLvl
        ? '<div class="level-banner"><span>NÍVEL ' + levelBannerLvl + '! +1 ponto de talento no MENU.</span>' +
          '<button class="act-btn" data-act="level-close" type="button">FECHAR</button></div>'
        : "";
      // Retrato: sem painel permanente — a mensagem vira toast temporário
      // e só a revelação de loot/nível aparece como folha inferior.
      var hasReveal = S.mode === "explore" && !!(revealHtml || levelHtml);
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
        levelHtml + revealHtml +
        '<div class="log"></div>' +
        '<div class="actions explore-actions">' +
        '<button class="act-btn alt" data-act="use-pot" type="button"' + (S.potions <= 0 || S.hp >= effMaxHp() ? " disabled" : "") + '>Poção ×' + S.potions + '</button>' +
        '<button class="act-btn alt" data-act="use-ess" type="button"' + (S.ess <= 0 || S.mp >= effMaxMp() ? " disabled" : "") + '>Essência ×' + S.ess + '</button>' +
        '<button class="act-btn alt" data-act="use-elixir" type="button"' + (S.elixirs <= 0 || (S.hp >= effMaxHp() && S.mp >= effMaxMp()) ? " disabled" : "") + '>Elixir ×' + S.elixirs + '</button>' +
        '</div>';
      var revealName = panel.querySelector(".reveal-name");
      if (revealName && seenLootRef && seenLootRef.item) revealName.textContent = seenLootRef.item.name;
      paintPanelIcons();
      panel.querySelector(".log").textContent = S.msg;
    }

