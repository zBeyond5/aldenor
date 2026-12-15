    /* ---------- Ações do painel ---------- */
    panel.addEventListener("focusin", function (e) {
      var b = e.target.closest ? e.target.closest("[data-act]") : null;
      if (b) { lastFocusedAct = b.dataset.act; lastFocusedMode = S.mode; }
    });
    panel.addEventListener("input", function (e) {
      var inp = e.target.closest("[data-vol]");
      if (!inp) return;
      var v = parseInt(inp.value, 10);
      if (isNaN(v)) return;
      setBusVolume(inp.dataset.vol, v / 100);
      var valEl = inp.parentElement ? inp.parentElement.querySelector(".vol-val") : null;
      if (valEl) valEl.textContent = v + "%";
    });
    panel.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-act]");
      if (!btn || btn.disabled) return;
      var act = btn.dataset.act;
      if (act === "cont") advanceDialog();
      else if (act.indexOf("cer-") === 0) ceremonyAction(act);
      else if (act.indexOf("fech-") === 0) fechamentoAction(act);
      else if (act.indexOf("choice-") === 0) chooseDialog(act.slice(7));
      else if (act === "atk") battleAct("atk");
      else if (act === "recuar") battleAct("recuar");
      else if (act === "swap-weapon") battleAct("swap-weapon");
      else if (act === "defend") battleAct("defend");
      else if (act === "mag") battleAct("mag");
      else if (act === "sig") battleAct("sig");
      else if (act === "incapacitado") battleAct("incapacitado");
      else if (act === "brutal") battleAct("brutal");
      else if (act === "storm") battleAct("storm");
      else if (act === "healspell") battleAct("healspell");
      else if (act === "stance") battleAct("stance");
      else if (act === "elixir") battleAct("elixir");
      else if (act === "tonico") battleAct("tonico");
      else if (act === "balsamo") battleAct("balsamo");
      else if (act.indexOf("target-") === 0) battleAct(act);
      else if (act.indexOf("buy-borin-") === 0) buyBorinItem(act.slice(10));
      else if (act === "rum") battleAct("rum");
      else if (act.indexOf("buy-costa-") === 0) buyCostaItem(act.slice(10));
      else if (act.indexOf("sell-costa-") === 0) sellCostaItem(act.slice(11));
      else if (act.indexOf("upgrade-costa-") === 0) borinUpgrade(parseInt(act.slice(14), 10));
      else if (act.indexOf("use-bag-") === 0) useBagItem(act.slice(8));
      else if (act === "pot") battleAct("pot");
      else if (act === "ess") battleAct("ess");
      else if (act === "flee") battleAct("flee");
      else if (act === "skip-anim") skipPresentation();
      else if (act === "log-toggle") { battleLogCollapsed = !battleLogCollapsed; renderPanel(); }
      else if (act === "cmd-skills" || act === "cmd-items") {
        var which = act === "cmd-skills" ? "skills" : "items";
        battleCmdOpen = battleCmdOpen === which ? null : which;
        renderPanel();
      }
      else if (act === "reveal-close") { lootRevealOpen = false; renderPanel(); }
      else if (act === "reveal-equip") {
        if (seenLootRef && seenLootRef.item && equipItem(seenLootRef.item.id)) lootRevealOpen = false;
        renderPanel();
      }
      else if (act === "level-close") { levelBannerLvl = 0; renderPanel(); }
      else if (act === "quality-toggle") {
        setQualityLow(!prefQualityLow);
        S.msg = prefQualityLow
          ? "Qualidade visual BAIXA: partículas decorativas e luzes secundárias desligadas. Indicações funcionais e textos continuam iguais."
          : "Qualidade visual AUTOMÁTICA: efeitos completos, com redução automática em aparelhos lentos.";
        renderPanel();
      }
      else if (act === "perf-toggle") {
        setPerfHud(!prefPerfHud);
        S.msg = prefPerfHud
          ? "Medidor de FPS LIGADO: FPS, tempo de quadro e custo de desenho no canto da tela."
          : "Medidor de FPS DESLIGADO.";
        renderPanel();
      }
      else if (act === "light-toggle") {
        setPixelLight(!prefPixelLight);
        renderPanel();
      }
      else if (act === "hud-toggle") {
        setHudCompact(!prefHudCompact);
        S.msg = prefHudCompact
          ? "HUD COMPACTO: a fileira de XP e fase do dia ficou escondida (o nível continua no topo)."
          : "HUD COMPLETO: XP e fase do dia visíveis de novo.";
        renderPanel();
      }
      else if (act === "guide-toggle") {
        setGuideTrail(!prefGuideTrail);
        S.msg = prefGuideTrail
          ? "Traçado dourado LIGADO: a trilha translúcida no chão guia até o objetivo ◆ (ou até a saída da região)."
          : "Traçado dourado DESLIGADO: o chão fica limpo; o ◆ do minimapa continua marcando o objetivo.";
        renderPanel();
      }
      else if (act.indexOf("save-confirm-") === 0) {
        var sci = parseInt(act.slice(13), 10);
        saveConfirmSlot = -1;
        saveSlots[sci] = { label: saveLabel(), data: snapshot() };
        lastValidSnapshot = snapshot();
        S.msg = "Progresso salvo no slot " + (sci + 1) + " (" + saveSlots[sci].label + "), substituindo o anterior.";
        renderPanel();
        tryAutosave();
      }
      else if (act === "save-cancel") {
        saveConfirmSlot = -1;
        S.msg = "Sobrescrever cancelado: o slot continua como estava.";
        renderPanel();
      }
      else if (act.indexOf("load-confirm-") === 0) {
        var lci = parseInt(act.slice(13), 10);
        loadConfirmSlot = -1;
        if (saveSlots[lci]) {
          var slotVal2 = validatePayload(saveSlots[lci].data);
          if (!slotVal2.ok) { S.msg = "Este slot está corrompido e não foi carregado."; S.mode = "save"; renderPanel(); }
          else {
            try {
              applySave(JSON.parse(JSON.stringify(saveSlots[lci].data)));
              lastValidSnapshot = snapshot();
            } catch (err) { S.msg = "Este slot está corrompido."; S.mode = "save"; renderPanel(); }
          }
        }
      }
      else if (act === "load-cancel") {
        loadConfirmSlot = -1;
        S.msg = "Carregar cancelado: seu progresso atual continua intacto.";
        renderPanel();
      }
      else if (act === "a11y-motion") {
        setReduceMotion(!prefReduceMotion);
        S.msg = prefReduceMotion
          ? "Reduzir movimento LIGADO: tremor de tela, pausas de impacto, projéteis e deslocamentos desligados, e a câmera de exploração encaixa na hora, sem deslize. Números de dano e textos continuam aparecendo normalmente."
          : "Reduzir movimento DESLIGADO: tremor de tela, pausas de impacto e animações de golpe voltaram.";
        renderPanel();
      }
      else if (act === "a11y-flash") {
        setReduceFlash(!prefReduceFlash);
        S.msg = prefReduceFlash
          ? "Reduzir flashes LIGADO: nada de clarão branco no alvo — o impacto aparece pelo contorno dourado, pelo tremor e pelo número de dano."
          : "Reduzir flashes DESLIGADO: o clarão breve no alvo voltou (só no sprite atingido, nunca na tela inteira).";
        renderPanel();
      }
      else if (act === "desafio-preset") {
        ensureDesafioState();
        var ordemPreset = DESAFIO_PRESET_IDS;
        var proxPreset = ordemPreset[(ordemPreset.indexOf(S.desafio.preset) + 1) % ordemPreset.length];
        S.desafio.preset = proxPreset; // toggles individuais são conservados
        S.msg = "Preset de dificuldade: " + DESAFIO_PRESETS[proxPreset].label +
          " (dano inimigo ×" + String(DESAFIO_PRESETS[proxPreset].factor).replace(".", ",") +
          " nos encontros do Capítulo II, a partir da próxima luta).";
        renderPanel(); scheduleAutosave();
      }
      else if (act === "desafio-vigor" || act === "desafio-semPocoes" ||
               act === "desafio-semFuga" || act === "desafio-aperto") {
        ensureDesafioState();
        var relLabels = { vigor: "Vigor Inimigo", semPocoes: "Sem Poções",
          semFuga: "Sem Fuga" };
        if (act === "desafio-aperto") {
          S.desafio.aperto = !S.desafio.aperto;
          S.msg = "Aperto cronometrado: " + (S.desafio.aperto
            ? "LIGADO — vença com até 42s de escolha para +25% de XP e ouro."
            : "DESLIGADO.");
        } else {
          var relKey = act.slice(8);
          S.desafio.reliquias[relKey] = !S.desafio.reliquias[relKey];
          S.msg = "Relíquia " + relLabels[relKey] + ": " +
            (S.desafio.reliquias[relKey] ? "LIGADA" : "DESLIGADA") +
            " (vale da próxima luta do Capítulo II).";
        }
        renderPanel(); scheduleAutosave();
      }
      else if (act === "a11y-aperto") {
        setSemCronometro(!prefSemCronometro);
        S.msg = prefSemCronometro
          ? "Desativar aperto cronometrado LIGADO: sem cronômetro nem bônus, mesmo com o aperto ligado na campanha."
          : "Desativar aperto cronometrado DESLIGADO: o aperto da campanha volta a valer da próxima luta.";
        renderPanel();
      }
      else if (act.indexOf("juice-") === 0) {
        var juiceKey = act.slice(6);
        setJuicePref(juiceKey, !juicePrefs[juiceKey]);
        S.msg = JUICE_LABELS[juiceKey] + ": " +
          (juicePrefs[juiceKey] ? "LIGADO" : "DESLIGADO") + "." +
          (juiceKey === "global" && !juicePrefs.global
            ? " Todas as camadas de impacto desligadas; o jogo segue igual, sem o polimento."
            : " Dano, turnos e resultados não mudam.");
        renderPanel();
      }
      else if (act === "camera-zoom") {
        setCameraMode(CAM.mode === "geral" ? "aproximado" : "geral");
        S.msg = CAM.mode === "geral"
          ? "Zoom GERAL: o mapa inteiro na tela, como antes. A câmera volta a seguir você no zoom aproximado."
          : "Zoom APROXIMADO: a câmera segue você pela vila, floresta, lago e Cripta, com o herói bem maior na tela.";
        renderPanel();
      }
      else if (act === "audio-mute") {
        setSoundOn(!soundOn);
        S.msg = isPortrait()
          ? (soundOn ? "Som LIGADO: música, ambiente, efeitos e interface de volta."
                     : "Som DESLIGADO: música, ambiente, efeitos e interface em silêncio.")
          : soundOn
            ? "Mudo geral DESLIGADO: o som voltou. O botão SOM, nos controles, controla o mesmo mudo."
            : "Mudo geral LIGADO: música, ambiente, efeitos e interface em silêncio.";
        renderPanel();
      }
      else if (act === "input-mode") {
        setInputMode(inputModePref === "dpad" ? "joystick" : "dpad");
        S.msg = inputModePref === "dpad"
          ? "Controle de movimento: DIRECIONAL. As setas voltaram ao canto inferior esquerdo."
          : "Controle de movimento: JOYSTICK. Arraste o círculo translúcido para andar.";
        renderPanel();
      }
      else if (act === "ngplus-open") {
        ngPlusConfirmOpen = true; ngPlusNotice = ""; renderPanel();
      }
      else if (act === "ngplus-cancel") {
        ngPlusConfirmOpen = false; ngPlusNotice = ""; renderPanel();
      }
      else if (act === "ngplus-confirm") {
        var ngRes = commitNgPlus();
        if (ngRes.ok) { ngPlusConfirmOpen = false; ngPlusNotice = ""; }
        else { ngPlusNotice = ngRes.error || "Não foi possível reiniciar. Nada mudou."; renderPanel(); }
      }
      else if (act === "open-menu") { S.mode = "menu"; renderPanel(); }
      else if (act === "menu-close") { S.mode = "explore"; renderPanel(); }
      else if (act === "menu-back") { S.mode = "explore"; renderPanel(); } // VOLTAR fecha em uma ação
      else if (act === "go-menu") { S.mode = "menu"; renderPanel(); }
      else if (act === "go-settings") { S.mode = "settings"; renderPanel(); }
      else if (act === "go-help") { S.mode = "help"; renderPanel(); }
      else if (act === "go-journal") { S.mode = "journal"; renderPanel(); }
      else if (act === "go-talents") { S.mode = "talents"; renderPanel(); }
      else if (act === "go-bag") { S.mode = "bag"; renderPanel(); }
      else if (act === "go-bestiary") { S.mode = "bestiary"; renderPanel(); }
      else if (act === "go-achv") { S.mode = "achv"; renderPanel(); }
      else if (act === "go-save") { S.mode = "save"; autoDeleteConfirm = false; saveConfirmSlot = -1; loadConfirmSlot = -1; renderPanel(); }
      else if (act.indexOf("tal-") === 0) spendTalent(act.slice(4));
      else if (act.indexOf("eq-") === 0) { equipItem(parseInt(act.slice(3), 10)); renderPanel(); }
      else if (act.indexOf("uneq-") === 0) { unequipSlot(act.slice(5)); renderPanel(); }
      else if (act.indexOf("reroll-") === 0) { rerollItem(parseInt(act.slice(7), 10)); renderPanel(); }
      else if (act.indexOf("uprar-") === 0) { upgradeItemRarity(parseInt(act.slice(6), 10)); renderPanel(); }
      else if (act.indexOf("save-") === 0 && act !== "save-export" && act !== "save-download" && act !== "save-import" && act !== "save-restore") {
        var si = parseInt(act.slice(5), 10);
        if (S.battle || S.mode === "battle" || S.mode === "dialog" || S.mode === "shop") {
          // Fronteira segura: slots só gravam fora de combate, diálogo e loja.
          S.msg = "Não é possível salvar agora. Termine o que está fazendo e volte ao painel de save.";
          renderPanel();
        } else if (saveSlots[si]) {
          // Fase 3: sobrescrever slot ocupado pede confirmação inline.
          saveConfirmSlot = si; loadConfirmSlot = -1;
          S.msg = "O slot " + (si + 1) + " já tem progresso guardado. Confirme abaixo para sobrescrever.";
          renderPanel();
        } else {
          saveSlots[si] = { label: saveLabel(), data: snapshot() };
          lastValidSnapshot = snapshot();
          S.msg = "Progresso salvo no slot " + (si + 1) + " (" + saveSlots[si].label + ").";
          renderPanel();
          tryAutosave(); // Correção Etapa 6: salvar num slot manual também atualiza o autosave
        }
      }
      else if (act.indexOf("load-") === 0) {
        var li = parseInt(act.slice(5), 10);
        if (saveSlots[li]) {
          // Fase 3: carregar substitui a sessão — confirmação inline.
          loadConfirmSlot = li; saveConfirmSlot = -1;
          S.msg = "Carregar o slot " + (li + 1) + " substitui seu progresso atual. Confirme abaixo.";
          renderPanel();
        }
      }
      else if (act === "auto-toggle") {
        autosaveEnabled = !autosaveEnabled;
        if (!autosaveEnabled) cancelAutosave(); // desligar cancela o agendado, sem apagar o guardado
        autoDeleteConfirm = false;
        if (lsAvailable) { try { window.localStorage.setItem(AUTOSAVE_ENABLED_KEY, autosaveEnabled ? "1" : "0"); } catch (e) { /* preferência vale só nesta sessão */ } }
        S.msg = autosaveEnabled
          ? "Save automático ligado: o progresso passa a ser salvo neste navegador poucos segundos após cada mudança importante — usar item, equipar, comprar, gastar talento, aceitar ou entregar missão, receber recompensa, curar, fugir ou vencer uma batalha. Confira a hora da última gravação neste painel."
          : "Save automático desligado e gravações agendadas canceladas. O save automático já guardado foi mantido — ele só some se você usar APAGAR SAVE AUTOMÁTICO.";
        renderPanel();
        if (autosaveEnabled) scheduleAutosave(); // ligar já agenda a gravação do progresso atual
      }
      else if (act === "auto-delete") {
        autoDeleteConfirm = true;
        S.msg = "Confirme abaixo para apagar o save automático deste navegador.";
        renderPanel();
      }
      else if (act === "auto-delete-cancel") {
        autoDeleteConfirm = false;
        S.msg = "Apagar cancelado: o save automático continua guardado.";
        renderPanel();
      }
      else if (act === "auto-delete-confirm") {
        deleteAutosave();
        autoDeleteConfirm = false;
        S.msg = "Save automático apagado deste navegador. Seu progresso atual, os slots da sessão e os códigos exportados não foram alterados.";
        renderPanel();
      }
      else if (act === "save-export") {
        var ta = document.getElementById("saveCode");
        ensureChapter2State();
        if (!validatePayload(snapshot()).ok) {
          S.msg = "Não foi possível gerar o código agora: o estado atual não passou na validação do save. Seu progresso continua como estava.";
          renderPanelKeepCode(ta.value);
          return;
        }
        ta.value = encodeSaveV4();
        ta.select();
        lastValidSnapshot = snapshot();
        S.msg = "Código de save v4 gerado na caixa acima (com checksum de integridade). Copie e guarde — ele restaura este progresso em qualquer visita.";
        renderPanelKeepCode(ta.value);
      }
      else if (act === "save-download") {
        ensureChapter2State();
        if (!validatePayload(snapshot()).ok) {
          S.msg = "Não foi possível baixar o save agora: o estado atual não passou na validação do save. Seu progresso continua como estava.";
          renderPanel();
          return;
        }
        var code = encodeSaveV4();
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
        a.download = "aldenor-save.txt";
        document.body.appendChild(a); a.click(); a.remove();
        lastValidSnapshot = snapshot();
        S.msg = "Arquivo de save baixado (aldenor-save.txt, formato v4). Para voltar, cole o conteúdo dele na caixa e use IMPORTAR CÓDIGO.";
        renderPanel();
      }
      else if (act === "save-import") {
        var codeIn = document.getElementById("saveCode").value.trim();
        var res = decodeSave(codeIn); // valida TUDO antes de tocar no estado
        if (!res.ok) {
          S.msg = res.error + " Seu progresso atual não foi alterado.";
          S.mode = "save"; renderPanelKeepCode(codeIn);
        } else {
          try {
            var rescuedImport = applySave(res.payload);
            lastValidSnapshot = snapshot();
            S.msg = (res.fromVersion === 2
              ? "Save antigo (formato v2) detectado, validado e migrado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + "). Ao exportar de novo, o código já sai no formato v4."
              : res.fromVersion === 3
              ? "Save v3 verificado (checksum confere) e migrado para o formato v4. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ")."
              : "Save v4 verificado (checksum confere) e carregado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ").") +
              (rescuedImport ? " " + SAVE_RESCUE_MSG : "");
            renderPanel();
          } catch (err) {
            S.msg = "Save recusado: não foi possível aplicar o código. Seu progresso atual não foi alterado.";
            S.mode = "save"; renderPanelKeepCode(codeIn);
          }
        }
      }
      else if (act === "save-restore") {
        if (!lastValidSnapshot) {
          S.msg = "Ainda não há backup válido nesta sessão para restaurar.";
          S.mode = "save"; renderPanel();
        } else {
          var bkVal = validatePayload(lastValidSnapshot);
          if (!bkVal.ok) {
            S.msg = "O backup guardado está inválido e não foi restaurado.";
            S.mode = "save"; renderPanel();
          } else {
            var rescuedRestore = applySave(JSON.parse(JSON.stringify(lastValidSnapshot)));
            S.msg = "Último backup válido restaurado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ")." +
              (rescuedRestore ? " " + SAVE_RESCUE_MSG : "");
            renderPanel();
          }
        }
      }
      else if (act === "buy-pot") buy("pot");
      else if (act === "buy-ess") buy("ess");
      else if (act === "buy-sword") buy("sword");
      else if (act === "buy-armor") buy("armor");
      else if (act === "shop-close") { S.mode = "explore"; S.msg = S.shopId === "tomas" ? "Tomas: “Se a maré trouxer mais, você sabe onde me achar.”" : "Borin: “Volte sempre, cavaleiro. E traga a cabeça daquele dragão!”"; renderPanel(); tryAutosave(); }
      else if (act === "use-pot" || act === "use-ess" || act === "use-elixir") useConsumable(act);
    });
    /* Uso de consumível: um só fluxo para painel de exploração, mochila
       completa e mochila rápida de retrato (mesmas validações/efeitos). */
    function useConsumable(act) {
      if (act === "use-pot") {
        if (S.potions <= 0) return;
        S.potions--; var h = Math.min(16, effMaxHp() - S.hp); S.hp += h; sfx("heal");
        S.msg = "Você bebeu uma poção e recuperou " + h + " de HP."; updateHUD(); renderPanel();
        scheduleAutosave(); // consumível no mundo: grava com debounce
      } else if (act === "use-ess") {
        if (S.ess <= 0) return;
        S.ess--; S.mp = effMaxMp(); sfx("heal");
        S.msg = "A essência de mana restaura todo o seu MP."; updateHUD(); renderPanel();
        scheduleAutosave();
      } else if (act === "use-elixir") {
        if (S.elixirs <= 0) return;
        S.elixirs--; S.hp = effMaxHp(); S.mp = effMaxMp(); sfx("heal");
        S.msg = "Você bebeu um Elixir: HP e MP totalmente restaurados."; updateHUD(); renderPanel();
        scheduleAutosave();
      }
    }
    function renderPanelKeepCode(code) {
      renderPanel();
      var ta = document.getElementById("saveCode");
      if (ta) { ta.value = code; ta.select(); }
    }
    function spendTalent(id) {
      if (S.talentPts <= 0 || S.talents[id] >= 3) return;
      S.talents[id]++; S.talentPts--;
      if (id === "poder") S.atk += 1;
      if (id === "vital") { S.maxHp += 4; S.hp = Math.min(effMaxHp(), S.hp + 4); }
      if (id === "arcano") S.maxMp += 2;
      if (id === "guarda") S.def += 1;
      sfx("win");
      var tname = id === "poder" ? "Poder" : id === "vital" ? "Vitalidade" : id === "arcano" ? "Arcano" : "Guarda";
      S.msg = "Talento " + tname + " agora está no nível " + S.talents[id] + "." +
        (S.talents[id] === 2 && id !== "guarda" ? " Nova habilidade liberada na batalha!" : "") +
        (S.talents[id] === 1 && id === "guarda" ? " Postura de Ferro liberada na batalha!" : "");
      updateHUD(); renderPanel();
      scheduleAutosave(); // gasto de talento: grava com debounce
    }

    /* ============================================================
       3.0 — Etapa 5: ENTRADA POR AÇÕES E CONTEXTOS
       Teclado e toque NÃO chamam a lógica direto: passam por ações
       nomeadas (mover, interagir, menu, pular, comandos de batalha)
       despachadas conforme o CONTEXTO atual — exploração, batalha,
       diálogo, loja, menu ou nenhum (título/fim). Assim:
       - nenhum comando vaza por cima de um overlay (título, fim de
         jogo, diálogo, loja): fora do contexto, a ação é ignorada;
       - nenhum comando duplica: tecla repetida (e.repeat) não
         reenvia ação discreta; Enter/Espaço sobre um botão focado é
         só do clique nativo daquele botão (um disparo só);
       - o toque usa pointerdown/pointerup/pointercancel — o clique
         sintético que vem depois do toque não tem handler no D-pad,
         então não move duas vezes;
       - tecla ou toque "preso" é impossível: perder o foco da janela
         (blur), ocultar a aba ou pointer-cancel limpa tudo que está
         segurado (clearHeldInput).
       - BUG CORRIGIDO: com o foco num campo de texto (código de save,
         nome do herói), num select ou num slider, NENHUMA tecla vira
         atalho do jogo — digitar no campo de código não anda, não
         abre menu e não fecha o painel de save.
       ============================================================ */
    function isFormFieldTarget(t) {
      if (!t) return false;
      if (t.isContentEditable) return true;
      var tag = t.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    }
    function inputContext() {
      if (!S) return "none";
      if (S.mode === "explore") return "explore";
      if (S.mode === "battle") return "battle";
      if (S.mode === "dialog") return "dialog";
      if (S.mode === "shop") return "shop";
      if (MENU_MODES[S.mode]) return "menu";
      return "none"; // title | end: overlay na tela, jogo não recebe comandos
    }
    var dpadStops = [];
    function clearHeldInput() {
      held = {};
      for (var i = 0; i < dpadStops.length; i++) { try { dpadStops[i](); } catch (e) {} }
      resetJoystick();
    }
    function dispatchAction(name) {
      var c = inputContext();
      if (name === "interact") {
        if (c === "dialog") advanceDialog();
        else if (c === "explore") interact();
      } else if (name === "menu") {
        if (c === "explore") { S.mode = "menu"; renderPanel(); }
        else if (c === "menu") { S.mode = "explore"; renderPanel(); }
      } else if (name === "skip") {
        if (c === "battle") skipPresentation();
      }
      // qualquer outra combinação ação×contexto é ignorada de propósito
    }
    try { window.__ALDENOR_INPUT__ = { context: inputContext, dispatch: dispatchAction, clearHeld: clearHeldInput, isFormField: isFormFieldTarget }; } catch (e) {}

    var KEYMAP = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down" };
    /* CORE Fase 6: trap de foco — com painel aberto, Tab/Shift+Tab
       circulam só dentro dele (botões, links, selects e campos). */
    document.addEventListener("keydown", function (e) {
      if (e.code !== "Tab") return;
      var panel = document.querySelector(".panel:not(.hidden), .overlay:not(.hidden)");
      if (!panel) return;
      var focusables = Array.prototype.slice.call(panel.querySelectorAll(
        "button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
      )).filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("keydown", function (e) {
      // Foco em campo de texto/select/slider: a tecla é do campo, nunca do jogo.
      if (isFormFieldTarget(e.target)) return;
      // Enter/Espaço com um botão focado: só o clique nativo dispara (sem duplicar).
      if ((e.code === "Enter" || e.code === "Space") && e.target && e.target.closest && e.target.closest("button, summary, a")) return;
      if (KEYMAP[e.code]) {
        e.preventDefault();
        if (inputContext() !== "explore") return; // segurar direção fora da exploração não fica preso nem vaza
        held[KEYMAP[e.code]] = true;
        if (!e.repeat) {
          var d = KEYMAP[e.code];
          tryMove(d === "left" ? -1 : d === "right" ? 1 : 0, d === "up" ? -1 : d === "down" ? 1 : 0);
          lastHeldMove = tick;
        }
        return;
      }
      if (e.repeat) return; // ação discreta não repete com a tecla segurada
      var c = inputContext();
      if (e.code === "KeyE" || e.code === "Enter" || e.code === "Space") {
        if (c === "dialog" || c === "explore") { dispatchAction("interact"); e.preventDefault(); }
        return;
      }
      if (e.code === "KeyM" && (c === "explore" || c === "menu")) { dispatchAction("menu"); e.preventDefault(); return; }
      if (e.code === "Escape" && c === "explore" && isPortrait() && portraitPanelOpen) {
        var opener = portraitPanelOpen === "objective" ? document.getElementById("objectiveChip")
          : portraitPanelOpen === "minimap" ? document.getElementById("btnMapToggle")
          : document.getElementById("btnQuick");
        setPortraitPanel("");
        if (opener) opener.focus({ preventScroll: true });
        e.preventDefault(); return;
      }
      // Fase 3: loop de foco no modal (menu/loja/diálogo) — o Tab
      // circula só pelos controles visíveis, sem vazar para a página.
      if (e.code === "Tab" && (c === "menu" || c === "shop" || c === "dialog")) {
        var focusables = Array.prototype.slice.call(
          panel.querySelectorAll("button:not(:disabled), input:not(:disabled), textarea:not(:disabled)"))
          .filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
        var mbTrap = document.getElementById("btnMenu");
        if (c === "menu" && mbTrap && !mbTrap.disabled && mbTrap.offsetParent !== null) focusables.unshift(mbTrap);
        if (focusables.length) {
          e.preventDefault();
          var fidx = focusables.indexOf(document.activeElement);
          var fnext = e.shiftKey
            ? (fidx <= 0 ? focusables.length - 1 : fidx - 1)
            : (fidx === focusables.length - 1 || fidx < 0 ? 0 : fidx + 1);
          focusables[fnext].focus();
        }
        return;
      }
      if (e.code === "Escape" && c === "menu") { S.mode = "explore"; renderPanel(); e.preventDefault(); return; }
      if (e.code === "Escape" && c === "shop") {
        S.mode = "explore";
        S.msg = "Borin: “Volte sempre, cavaleiro. E traga a cabeça daquele dragão!”";
        renderPanel(); tryAutosave(); e.preventDefault(); return;
      }
      if (e.code === "Escape" && c === "dialog") {
        /* Fechamento: Escape fecha e descarta a sessão, sem confirmar. */
        if (S.dialog && S.dialog.fechamento) closeFechamentoDialog();
        else advanceDialog();
        e.preventDefault(); return;
      }
      if (c === "battle") {
        if (e.code === "Digit1") battleAct("atk");
        if (e.code === "Digit2") battleAct("mag");
        if (e.code === "Digit3") battleAct("pot");
        if (e.code === "Digit4") battleAct("ess");
        if (e.code === "Digit5") battleAct("flee");
        if (e.code === "Digit6") battleAct("brutal");
        if (e.code === "Digit7") battleAct("storm");
        if (e.code === "Digit8") battleAct("healspell");
        if (e.code === "Digit9") battleAct("stance");
        if (e.code === "Digit0") battleAct("elixir");
        if (e.code === "KeyG") battleAct("defend");
        if (e.code === "KeyR") battleAct("recuar"); // Fase 2 (Capítulo II)
        if (e.code === "KeyQ" && S.battle) { // alterna o alvo entre inimigos vivos
          var qFoes = allFoes(S.battle), qNext = (S.battle.targetIdx || 0);
          for (var qi = 0; qi < qFoes.length; qi++) {
            qNext = (qNext + 1) % qFoes.length;
            if (qFoes[qNext].hp > 0) break;
          }
          battleAct("target-" + qNext);
        }
        if (e.code === "KeyT") battleAct("swap-weapon"); // Fase 2 (Patrulheiro)
        if (e.code === "KeyF") battleAct("sig"); // Fase 5: assinatura da classe
        if (e.code === "KeyP") dispatchAction("skip"); // Etapa 4a: pular animação pelo teclado
      }
    });
    document.addEventListener("keyup", function (e) {
      if (KEYMAP[e.code]) held[KEYMAP[e.code]] = false;
    });
    window.addEventListener("blur", clearHeldInput); // perdeu o foco: nada fica pressionado

    document.querySelectorAll("[data-move]").forEach(function (btn) {
      var parts = btn.dataset.move.split(",");
      var dx = parseInt(parts[0], 10), dy = parseInt(parts[1], 10);
      var iv = null;
      function start(ev) {
        ev.preventDefault();
        if (inputContext() !== "explore") return; // D-pad não vaza por cima de diálogo/batalha/menu/overlay
        if (isPortrait() && ev.pointerId !== undefined) {
          try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        tryMove(dx, dy);
        stop();
        iv = setInterval(function () { if (inputContext() === "explore") tryMove(dx, dy); }, 150);
      }
      function stop() { if (iv) { clearInterval(iv); iv = null; } }
      dpadStops.push(stop);
      btn.addEventListener("pointerdown", start);
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointerleave", stop);
      btn.addEventListener("pointercancel", stop);
      btn.addEventListener("lostpointercapture", stop);
      btn.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
    });
    document.getElementById("btnInteract").addEventListener("click", function () { dispatchAction("interact"); });
    document.getElementById("btnSound").addEventListener("click", function () {
      setSoundOn(!soundOn);
      if (soundOn) tone(660, .07, "square", .04, 0, "ui");
    });

