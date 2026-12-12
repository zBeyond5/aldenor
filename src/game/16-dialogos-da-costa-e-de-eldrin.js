    /* ---------- Costa: NPCs, quests e interação ---------- */
    function costaLine(who, text, choices) {
      return { who: who, text: text, choices: choices || null };
    }
    function talkMaren() {
      ensureDialogState(); ensureBagState();
      S.knownNpcs.maren = true;
      var lines = [];
      var claimed = claimPendingLoot();
      if (claimed) lines.push(costaLine("Maren, a faroleira", "Guardei isto para você: " + claimed));
      var farol = S.quests.o_farol_apagado, rainha = S.quests.a_rainha_do_farol;
      if (rainha === "active" && costaMark("costa_rainha") && costaMark("fragmento_da_mare")) {
        if (!restorativeFits(1)) {
          lines.push(costaLine("Maren, a faroleira",
            "É o Fragmento da Maré, sim. Mas sua bolsa de restauração está cheia (" +
            restorativeCount() + "/" + RESTORATIVE_CAP +
            ") e o tônico da recompensa não cabe. Use um consumível e volte."));
          startDialog(lines);
          return;
        }
        lines.push(costaLine("Maren, a faroleira",
          "É o Fragmento da Maré, sim. Guarde-o e conte a Eldrin onde o achou. Vou limpar a lanterna."));
        startDialog(lines, function () {
          if (S.quests.a_rainha_do_farol !== "active") return;
          setCostaMark("a_rainha_do_farol", "done");
          addBag("tonico_salino", 1);
          var lvlLines = grantXpGold(113, 135);
          S.msg = "Missão completa: A Rainha do farol! Recompensa: 113 XP, 135 de ouro e 1 Tônico Salino. O Fragmento da Maré continua com você." +
            (lvlLines.length ? " " + lvlLines.join(" ") : "");
          sfx("coin"); updateHUD(); renderPanel(); tryAutosave();
        });
        return;
      }
      if (rainha === "done") {
        lines.push(costaLine("Maren, a faroleira",
          "A lanterna está limpa. Quando a luz voltar de vez, Pedraverde vai ver daqui. Conte a Eldrin onde achou o Fragmento da Maré."));
        startDialog(lines);
        return;
      }
      if (farolReady()) {
        lines.push(costaLine("Maren, a faroleira",
          "Já consigo chegar à escada. Pegue esta fibra. Pode servir quando for falar com Borin."));
        lines.push(costaLine("Maren, a faroleira",
          "A escada está livre. A Rainha se instalou no alto, junto à lanterna. Suba e traga o Fragmento da Maré.",
          [{ id: "aceitar", label: "ACEITAR: A RAINHA DO FAROL", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (S.quests.o_farol_apagado === "active") {
            setCostaMark("o_farol_apagado", "done");
            addBag("fibra_costeira", 1);
            S.gold += 60; checkRich();
            S.msg = "Missão completa: O farol apagado! Recompensa: 60 de ouro e 1 Fibra Costeira.";
            sfx("coin");
          }
          if (choice === "aceitar" && S.quests.a_rainha_do_farol !== "done") {
            setCostaMark("a_rainha_do_farol", "active");
            S.msg += " Nova missão: A Rainha do farol — suba a escada e derrote a Harpia Rainha.";
          } else if (choice === "depois") {
            S.msg += " Maren continua no pé do farol. Fale com ela para aceitar a missão da Rainha quando quiser.";
          }
          updateHUD(); renderPanel(); tryAutosave();
        });
        return;
      }
      if (farol === "done" && rainha !== "active") {
        lines.push(costaLine("Maren, a faroleira",
          "A escada está livre. A Rainha se instalou no alto, junto à lanterna. Suba e traga o Fragmento da Maré.",
          [{ id: "aceitar", label: "ACEITAR: A RAINHA DO FAROL", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar") {
            setCostaMark("a_rainha_do_farol", "active");
            S.msg = "Missão aceita: A Rainha do farol — suba a escada e derrote a Harpia Rainha.";
            updateHUD(); renderPanel(); tryAutosave();
          }
        });
        return;
      }
      if (rainha === "active") {
        lines.push(costaLine("Maren, a faroleira",
          "A escada está livre. A Rainha se instalou no alto, junto à lanterna. Suba e traga o Fragmento da Maré."));
        startDialog(lines);
        return;
      }
      if (farol === "active") {
        if (!farolCommonDone()) {
          lines.push(costaLine("Maren, a faroleira",
            "Os ninhos tomaram o caminho. Limpe os dois primeiros e volte ao pé da torre. Vou mostrar o que cabe a você." +
            " (Destroços: " + (costaMark("costa_ninho_destrocos") ? "limpo" : "pendente") +
            " · Ruínas: " + (costaMark("costa_ninho_ruinas") ? "limpo" : "pendente") + ".)"));
        } else {
          lines.push(costaLine("Maren, a faroleira", COSTA_CLASS_LINE[S.player.class]));
        }
        startDialog(lines);
        return;
      }
      lines.push(costaLine("Maren, a faroleira",
        "Sou Maren. Eu cuido do Farol Partido. Antes de a luz apagar, vi uma pedra brilhando dentro da lanterna. Eldrin me falou de estilhaços do Amanhecer. Acho que um deles veio parar aqui."));
      lines.push(costaLine("Maren, a faroleira",
        "Os ninhos tomaram o caminho. Limpe os dois primeiros e volte ao pé da torre. Vou mostrar o que cabe a você.",
        [{ id: "aceitar", label: "ACEITAR: O FAROL APAGADO", effects: [] },
         { id: "depois", label: "DEPOIS", effects: [] }]));
      startDialog(lines, function (choice) {
        if (choice === "aceitar") {
          setCostaMark("o_farol_apagado", "active");
          S.msg = "Missão aceita: O farol apagado — limpe os ninhos dos destroços e das ruínas.";
          updateHUD(); renderPanel(); tryAutosave();
        } else {
          S.msg = "Maren continua no pé do Farol Partido. Fale com ela de novo para aceitar a missão.";
          renderPanel();
        }
      });
    }
    function talkTomas() {
      ensureDialogState(); ensureBagState();
      S.knownNpcs.tomas = true;
      var lines = [];
      var claimed = claimPendingLoot();
      if (claimed) lines.push(costaLine("Tomas, o sucateiro", "Guardei isto para você: " + claimed));
      var provision = false;
      if (S.player && S.player.class === "mago" && ceremonyDone() &&
          !costaMark("tomas_provisao_mago")) {
        if (restorativeFits(2)) {
          provision = true;
          lines.push(costaLine("Tomas, o sucateiro",
            "Leve estes dois tônicos. Beba antes de cruzar a passagem se o cajado estiver sem mana."));
        } else {
          lines.push(costaLine("Tomas, o sucateiro",
            "Tenho dois tônicos para o seu cajado, mas sua bolsa de restauração está cheia (" +
            restorativeCount() + "/" + RESTORATIVE_CAP +
            "). Use um consumível e volte para pegá-los."));
        }
      }
      var destrocos = S.quests.destrocos_de_familia;
      var delivering = destrocos === "active" && costaMark("pertences_de_familia");
      if (delivering) {
        lines.push(costaLine("Tomas, o sucateiro",
          "A fivela era da minha mãe. Obrigado por trazê-la. Leve um rum para o caminho."));
      } else if (destrocos === "active") {
        lines.push(costaLine("Tomas, o sucateiro",
          "Meu baú ficou num casco na praia. Procure os pertences embrulhados em pano azul."));
      } else if (destrocos === "done") {
        lines.push(costaLine("Tomas, o sucateiro",
          "Tomas. Se a maré trouxe e você conseguiu carregar, eu posso avaliar. Tenho remédios e umas peças boas para quem mira com calma."));
      } else {
        lines.push(costaLine("Tomas, o sucateiro",
          "Tomas. Se a maré trouxe e você conseguiu carregar, eu posso avaliar. Tenho remédios e umas peças boas para quem mira com calma."));
        lines.push(costaLine("Tomas, o sucateiro",
          "Meu baú ficou num casco na praia. Procure os pertences embrulhados em pano azul.",
          [{ id: "aceitar", label: "ACEITAR: DESTROÇOS DE FAMÍLIA", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
      }
      startDialog(lines, function (choice) {
        var msgs = [];
        if (provision && !costaMark("tomas_provisao_mago")) {
          addBag("tonico_salino", 2);
          setCostaMark("tomas_provisao_mago", "done");
          msgs.push("Você recebeu 2 Tônicos Salinos de Tomas (use na mochila, MENU).");
        }
        if (delivering && S.quests.destrocos_de_familia === "active" &&
            !restorativeFits(1)) {
          msgs.push(restorativeCapText() +
            " Tomas guarda o Rum de Cura da recompensa até você abrir espaço.");
        } else if (delivering && S.quests.destrocos_de_familia === "active") {
          setCostaMark("destrocos_de_familia", "done");
          setCostaMark("pertences_de_familia", "none");
          addBag("infusao_da_mare", 1);
          S.gold += 38; checkRich();
          msgs.push("Missão completa: Destroços de família! Recompensa: 38 de ouro e 1 Rum de Cura.");
          sfx("coin");
        } else if (choice === "aceitar" && S.quests.destrocos_de_familia !== "done") {
          setCostaMark("destrocos_de_familia", "active");
          msgs.push("Missão aceita: Destroços de família — abra o baú do casco na praia.");
        }
        if (msgs.length) S.msg = msgs.join(" ");
        S.shopId = "tomas";
        S.mode = "shop"; updateHUD(); renderPanel();
        if (msgs.length) tryAutosave();
      });
    }
    function talkLucia() {
      ensureDialogState();
      S.knownNpcs.lucia = true;
      var lines = [costaLine("Irmã Lúcia",
        "Sou irmã Lúcia. Sigo os barcos de resgate pela costa. Alguns feridos ainda estão abrigados perto do farol.")];
      var clerigoStep = S.player && S.player.class === "clerigo" &&
        S.quests.o_farol_apagado === "active" && farolCommonDone() &&
        !costaMark("costa_objetivo_classe");
      if (clerigoStep && !costaMark("costa_lucia_feridos")) {
        lines.push(costaLine("Irmã Lúcia",
          "Traga as faixas até o abrigo e me ajude com os feridos. Fique comigo até conseguirmos retirá-los."));
      } else if (costaMark("costa_objetivo_classe") && S.player && S.player.class === "clerigo") {
        lines.push(costaLine("Irmã Lúcia",
          "O último ferido já consegue andar. Obrigada por ficar até o fim, Kael."));
      }
      startDialog(lines, function () {
        if (clerigoStep && !costaMark("costa_lucia_feridos")) {
          setCostaMark("costa_lucia_feridos", "done");
          S.msg = "Irmã Lúcia restaurou seu HP e MP. Vá ao abrigo dos feridos, perto do farol, e ajude-a lá.";
          scheduleAutosave();
        } else {
          S.msg = "Irmã Lúcia restaurou seu HP e MP.";
        }
        S.hp = effMaxHp(); S.mp = effMaxMp(); sfx("heal");
        updateHUD(); renderPanel();
      });
    }
    function costaObjectiveInteract(pointId) {
      var cls = S.player && S.player.class;
      var farolActive = S.quests.o_farol_apagado === "active";
      if (pointId === "placa") {
        S.msg = "Placa da estrada: “Costa do Naufrágio — nível recomendado: " + (S.lvl + 1) +
          ". Acampamento ao sul; Farol Partido a leste.”";
        renderPanel(); return true;
      }
      if (pointId === "bau_casco") {
        if (!costaMark("costa_entrada_brigao")) {
          S.msg = "O baú está dentro do casco, além da passagem guardada pelo Brigão.";
        } else if (S.quests.destrocos_de_familia === "active" && !costaMark("pertences_de_familia")) {
          setCostaMark("pertences_de_familia", "done");
          S.msg = "Você abriu o baú do casco e pegou os pertences embrulhados em pano azul. Leve-os a Tomas, no acampamento.";
          sfx("coin"); scheduleAutosave();
        } else if (costaMark("pertences_de_familia")) {
          S.msg = "O baú do casco está vazio — os pertences de Tomas já estão com você.";
        } else if (S.quests.destrocos_de_familia === "done") {
          S.msg = "O baú do casco está vazio.";
        } else {
          S.msg = "Um baú preso no casco, com pertences embrulhados em pano azul. Tomas, no acampamento, talvez saiba de quem são.";
        }
        renderPanel(); return true;
      }
      if (pointId === "escada") {
        if (S.quests.a_rainha_do_farol === "active" || costaMark("costa_rainha")) {
          S.px = 26; S.py = 6; S.dir = "up"; S.grace = 5;
          snapCamera();
          S.msg = "Você subiu ao topo do Farol Partido. A lanterna apagada guarda a plataforma.";
          updateHUD(); renderPanel(); scheduleAutosave();
        } else {
          S.msg = "A escada do Farol Partido está bloqueada pelos ninhos. Maren, no pé da torre, sabe o caminho.";
          renderPanel();
        }
        return true;
      }
      if (pointId === "retorno_topo") {
        S.px = 26; S.py = 8; S.dir = "down"; S.grace = 5;
        snapCamera();
        S.msg = "Você desceu ao caminho do farol.";
        updateHUD(); renderPanel(); scheduleAutosave();
        return true;
      }
      if (!farolActive || !farolCommonDone()) {
        var labels = { ponte: "A boca da ponte sobre a água salobra.",
          poleiro: "Um poleiro alto, cheio de penas.",
          gelo: "Uma crosta de gelo bloqueia a galeria.",
          cofre: "Um cofre preso entre as pedras.",
          abrigo: "Um abrigo de feridos do naufrágio." };
        S.msg = labels[pointId] || "Nada por aqui.";
        renderPanel(); return true;
      }
      if (pointId === "ponte" && cls === "cavaleiro") {
        if (!costaMark("costa_objetivo_classe")) {
          setCostaMark("costa_objetivo_classe", "done");
          S.msg = "Você firma os pés na boca da ponte e segura a passagem. O Brigão vem pelo caminho!";
          scheduleAutosave();
        } else S.msg = "Você já segurou a ponte. Volte a Maren quando o ninho estiver limpo.";
        renderPanel(); return true;
      }
      if (pointId === "poleiro" && cls === "patrulheiro") {
        if (!costaMark("costa_objetivo_classe")) {
          setCostaMark("costa_objetivo_classe", "done");
          S.msg = "Você examina o poleiro: a Harpia ronda longe, ao alcance do arco. Mire enquanto ela está longe.";
          scheduleAutosave();
        } else S.msg = "O poleiro está vazio de penas novas.";
        renderPanel(); return true;
      }
      if (pointId === "gelo" && cls === "mago") {
        if (!costaMark("costa_objetivo_classe")) {
          setCostaMark("costa_objetivo_classe", "done");
          S.msg = "Você derrete a crosta de gelo da galeria. Do outro lado, o Afogado espera ao alcance do cajado.";
          sfx("magic"); scheduleAutosave();
        } else S.msg = "A galeria está aberta; só restam poças frias.";
        renderPanel(); return true;
      }
      if (pointId === "cofre" && cls === "ladino") {
        if (costaMark("costa_ninho_cofre") && !costaMark("costa_objetivo_classe")) {
          setCostaMark("costa_objetivo_classe", "done");
          S.msg = "Você recolhe o cofre de Tomas e o guarda para entregar junto aos suprimentos, com Maren.";
          sfx("coin"); scheduleAutosave();
        } else if (!costaMark("costa_cofre_examinado")) {
          setCostaMark("costa_cofre_examinado", "done");
          S.msg = "Você examina o cofre preso: o Caranguejo Blindado guarda a junção da carapaça. Um golpe crítico na brecha abre caminho.";
          scheduleAutosave();
        } else S.msg = "O cofre continua preso até o Caranguejo cair.";
        renderPanel(); return true;
      }
      if (pointId === "abrigo" && cls === "clerigo") {
        if (!costaMark("costa_lucia_feridos")) {
          S.msg = "Os feridos precisam de faixas. Fale com a Irmã Lúcia, no acampamento, primeiro.";
        } else if (!costaMark("costa_objetivo_classe")) {
          setCostaMark("costa_objetivo_classe", "done");
          S.msg = "Você ajuda Lúcia a retirar os feridos do abrigo. O Afogado vem pela saída — acerte em cheio com a maça.";
          sfx("heal"); scheduleAutosave();
        } else S.msg = "O abrigo está vazio; os feridos já foram retirados.";
        renderPanel(); return true;
      }
      S.msg = "Nada para a sua classe aqui. Maren, no pé do farol, orienta a incumbência.";
      renderPanel(); return true;
    }
    function interactCosta(f, adj) {
      for (var i = 0; i < COSTA_NPCS.length; i++) {
        var n = COSTA_NPCS[i];
        if (n.x === f.x && n.y === f.y || adj(n)) {
          if (n.id === "maren") talkMaren();
          else if (n.id === "tomas") talkTomas();
          else talkLucia();
          return;
        }
      }
      for (var id in COSTA_ENCOUNTERS) {
        var e = COSTA_ENCOUNTERS[id];
        if ((e.x === f.x && e.y === f.y || adj(e)) && costaEncounterActive(id)) {
          startCostaEncounter(id);
          return;
        }
      }
      for (var pid in COSTA_POINTS) {
        var pt = COSTA_POINTS[pid];
        if (pt.x === f.x && pt.y === f.y || adj(pt)) {
          costaObjectiveInteract(pid);
          return;
        }
      }
      S.msg = "Areia, sal e destroços. O acampamento fica a sudoeste; o Farol Partido, a leste.";
      renderPanel();
    }

    /* ---------- Cerimônia de Eldrin: diálogo em 5 caixas ----------
       O candidato vive só neste diálogo; nada é gravado antes da
       confirmação, e voltar/cancelar mantém o save intacto. */
    function openCeremonyDialog(mode) {
      stopTypewriter();
      ensureDialogState();
      dialogChangedState = false;
      S.dialog = {
        ceremony: { mode: mode, step: "convite", classId: null, notice: "", kitNames: null, equippedName: null },
        lines: [], i: 0, onEnd: null, choice: null, typed: 0, typing: false
      };
      S.mode = "dialog";
      pushDialogHistory("Ancião Eldrin", mode === "troca"
        ? "Você ainda pode mudar de caminho uma vez, de graça, antes de deixar Pedraverde."
        : mode === "retorno"
        ? "Malachar caiu de novo, Kael. Seu caminho continua o mesmo — a estrada do Capítulo II se abre outra vez."
        : "Malachar caiu, Kael. Pedraverde celebra. Antes de seguir viagem, escolha o caminho que quer trilhar.");
      renderPanel();
    }
    function closeCeremonyDialog() {
      var cer = S.dialog && S.dialog.ceremony;
      var changed = dialogChangedState;
      dialogChangedState = false;
      S.dialog = null;
      S.mode = "explore";
      if (changed && cer && cer.classId) {
        var info = CLASS_CEREMONY[cer.classId];
        S.msg = classById(cer.classId).name + " — " + info.questShort + ". " + costaHint() +
          (ceremonyState() === "troca"
            ? " Você ainda pode trocar de classe uma vez, de graça, falando com Eldrin antes de deixar Pedraverde."
            : cer.mode === "retorno"
            ? " Os Fragmentos seguem com você, mas a Costa e as Minas pedem as vitórias deste ciclo."
            : "");
      }
      updateHUD(); renderPanel();
      if (changed) tryAutosave(); // commit completo já aplicado: grava na fronteira segura
    }
    function ceremonyAdvance() {
      var cer = S.dialog && S.dialog.ceremony;
      if (!cer) return;
      if (cer.step === "convite") {
        if (cer.mode === "retorno") {
          cer.classId = S.player && S.player.class;
          cer.step = "confirmacao";
        } else cer.step = "lista";
        cer.notice = ""; renderPanel();
      }
      else if (cer.step === "despedida") closeCeremonyDialog();
      else renderPanel(); // lista/prévia/confirmação só avançam pelos botões
    }
    function ceremonyAction(act) {
      var cer = S.dialog && S.dialog.ceremony;
      if (!cer) return;
      if (act === "cer-close") {
        if (cer.step === "lista") closeCeremonyDialog();
        return;
      }
      if (act.indexOf("cer-class-") === 0) {
        if (cer.step !== "lista") return;
        var classId = act.slice(10);
        if (CLASS_IDS.indexOf(classId) < 0) { cer.notice = "Este caminho não existe. Escolha um dos cinco."; renderPanel(); return; }
        if (cer.mode === "troca" && S.player && S.player.class === classId) {
          cer.notice = "Este já é o seu caminho."; renderPanel(); return;
        }
        cer.classId = classId; cer.notice = ""; cer.step = "previa";
        renderPanel(); return;
      }
      if (act === "cer-back") {
        if (cer.mode === "retorno") { closeCeremonyDialog(); return; }
        if (cer.step === "previa" || cer.step === "confirmacao") {
          cer.step = "lista"; cer.classId = null; cer.notice = ""; renderPanel();
        }
        return;
      }
      if (act === "cer-next") {
        if (cer.step === "previa" && cer.classId) { cer.step = "confirmacao"; cer.notice = ""; renderPanel(); }
        return;
      }
      if (act === "cer-confirm") {
        if (cer.step !== "confirmacao" || !cer.classId) return; // clique repetido não reaplica
        var res = confirmCeremony(cer.classId, cer.mode);
        if (!res.ok) { cer.notice = res.error; renderPanel(); return; }
        cer.kitNames = res.kitNames; cer.equippedName = res.equippedName;
        cer.notice = ""; cer.step = "despedida";
        dialogChangedState = true;
        sfx("win");
        pushDialogHistory("Ancião Eldrin", CLASS_CEREMONY[cer.classId].quest);
        updateHUD(); renderPanel();
        return;
      }
    }
    function renderCeremonyPanel(cer) {
      var troca = cer.mode === "troca";
      var retorno = cer.mode === "retorno";
      var info = cer.classId ? CLASS_CEREMONY[cer.classId] : null;
      var cls = cer.classId ? classById(cer.classId) : null;
      var text = "", extra = "", acts = "";
      if (cer.step === "convite") {
        text = troca
          ? "Você ainda pode mudar de caminho uma vez, de graça, antes de deixar Pedraverde."
          : retorno
          ? "Malachar caiu de novo, Kael. Seu caminho continua o mesmo — a estrada do Capítulo II se abre outra vez."
          : "Malachar caiu, Kael. Pedraverde celebra. Antes de seguir viagem, escolha o caminho que quer trilhar.";
        acts = '<button class="act-btn gold" data-act="cont" type="button">CONTINUAR ▸</button>';
      } else if (cer.step === "lista") {
        text = troca ? "Qual caminho você quer seguir?" : "Qual caminho você quer conhecer?";
        extra = '<div class="actions dialog-actions">' + CLASSES.map(function (c) {
          var ci = CLASS_CEREMONY[c.id];
          var atual = troca && S.player && S.player.class === c.id;
          return '<button class="act-btn gold cer-class" data-act="cer-class-' + c.id + '" type="button">' +
            '<span class="cer-l1">' + ci.line1 + (atual ? " (seu caminho atual)" : "") + '</span>' +
            '<span class="cer-l2">' + ci.line2 + '</span></button>';
        }).join("") + '</div>';
        acts = '<button class="act-btn alt" data-act="cer-close" type="button">' +
          (troca ? "MANTER MEU CAMINHO" : "AGORA NÃO") + '</button>';
      } else if (cer.step === "previa" && info) {
        text = troca ? "Veja como será seu novo treino." : "Veja como será seu treino.";
        var scale = classPreviewScale(cer.classId);
        var rows = [["HP", scale.hp], ["MP", scale.mp], ["ATK", scale.atk], ["DEF", scale.def]]
          .map(function (r) {
            return '<div class="cer-scale"><span>' + r[0] + '</span>' +
              '<span class="track"><span class="fill" style="width:' + (r[1] * 10) + '%"></span></span>' +
              '<span>' + r[1] + '/10</span></div>';
          }).join("");
        extra = '<div class="cer-preview">' + rows +
          '<div class="cer-meta"><b>' + cls.name + '</b> · Arma inicial: ' + info.weaponLabel +
          '<br>Assinatura de nível 4 · aprendizado posterior: ' + signatureName(info.signature) +
          '<br>Crítico base: ' + Math.round(cls.baseCrit * 100) + '%</div></div>';
        acts = '<button class="act-btn gold" data-act="cer-next" type="button">Continuar</button>' +
          '<button class="act-btn alt" data-act="cer-back" type="button">Voltar</button>';
      } else if (cer.step === "confirmacao" && info) {
        text = troca
          ? "Tem certeza? Este caminho molda seu treino. Esta é sua única troca gratuita."
          : retorno
          ? "Reabrir o Capítulo II como " + cls.name + "? Sem presentes novos e sem troca de caminho — a Costa e as Minas pedem as vitórias deste ciclo."
          : "Tem certeza? Este caminho molda seu treino.";
        extra = '<div class="cer-preview"><div class="cer-meta"><b>' + cls.name + '</b> — ' +
          info.line2 + (retorno ? '' : '<br>Arma inicial: ' + info.weaponLabel) + '</div></div>';
        acts = '<button class="act-btn gold" data-act="cer-confirm" type="button">' +
          (troca ? "Confirmar troca" : retorno ? "Reabrir o Capítulo II" : "Confirmar classe") + '</button>' +
          '<button class="act-btn alt" data-act="cer-back" type="button">' +
          (retorno ? "Agora não" : "Voltar") + '</button>';
      } else if (cer.step === "despedida" && info) {
        text = troca
          ? "Seu novo caminho está firmado. " + costaHint()
          : retorno
          ? "A estrada está aberta de novo, Kael. " + costaHint()
          : "Leve seus presentes, Kael. A estrada está aberta. " + costaHint();
        extra = '<div class="cer-preview"><div class="cer-meta">Incumbência: “' + info.quest + '”' +
          (cer.kitNames && cer.kitNames.length
            ? '<br>Presentes: ' + cer.kitNames.join(", ") + '.'
            : '') +
          (cer.equippedName
            ? '<br>Arma equipada: ' + cer.equippedName + '.'
            : '<br>Nenhuma arma permitida equipada — veja a mochila no MENU.') +
          '</div></div>';
        acts = '<button class="act-btn gold" data-act="cont" type="button">CONTINUAR ▸</button>';
      }
      panel.innerHTML =
        '<div class="dialog-wrap"><div class="portrait-frame">' +
        '<canvas width="54" height="54" aria-hidden="true"></canvas></div>' +
        '<div class="dialog-main"><div class="speaker">Ancião Eldrin</div>' +
        '<div class="log"></div>' +
        (cer.notice ? '<div class="cer-notice" role="status"></div>' : '') +
        '</div></div>' + extra +
        '<div class="actions dialog-actions">' + acts + '</div>';
      panel.querySelector(".log").textContent = text.replace(/Kael/g, S.name);
      if (cer.notice) panel.querySelector(".cer-notice").textContent = cer.notice;
      paintPortrait(panel.querySelector(".portrait-frame canvas"), "Ancião Eldrin");
    }

    /* ---------- Fechamento: sessão de Eldrin em 5 caixas ----------
       A sessão vive só neste diálogo: avançar preserva o save
       inteiro; fechar, sair do alcance, mudar de mapa ou carregar
       uma partida descarta a sessão e uma nova interação elegível
       reabre na caixa 1. Contexto e elegibilidade são revalidados
       a cada avanço e na confirmação. A confirmação e o resgate
       preparam o estado candidato, validam pelo codec v4 e só
       publicam após persistir pelo autosave vigente; falha de
       gravação restaura o estado anterior e mantém a caixa para
       nova tentativa. Confirmações repetidas são bloqueadas. */
    var fechamentoCommitBusy = false;
    function fechamentoContextOk(f) {
      if (!f || !S || S.mode !== "dialog" || !S.dialog || S.dialog.fechamento !== f)
        return false;
      if (S.mapId !== "vila" || !inVillageArea()) return false;
      if (Math.abs(S.px - 11) + Math.abs(S.py - 16) > 1) return false; // alcance nativo de Eldrin
      var cer = ceremonyState();
      if (cer === "escolha" || cer === "troca" || cer === "retorno") return false; // cerimônia tem prioridade
      return true;
    }
    function openFechamentoDialog(kind, text) {
      stopTypewriter();
      ensureDialogState();
      dialogChangedState = false;
      S.dialog = {
        fechamento: { kind: kind, box: kind === "cinco" ? 1 : 0,
          text: text || "", notice: "", pending: false },
        lines: [], i: 0, onEnd: null, choice: null, typed: 0, typing: false
      };
      S.mode = "dialog";
      renderPanel();
    }
    function closeFechamentoDialog(msg) {
      S.dialog = null;
      S.mode = "explore";
      if (msg) S.msg = msg;
      updateHUD(); renderPanel();
    }
    function fechamentoAdvance() {
      var f = S.dialog && S.dialog.fechamento;
      if (!f || fechamentoCommitBusy) return;
      if (f.kind === "cinco") {
        if (!fechamentoContextOk(f) || !doisDeTresActive()) {
          closeFechamentoDialog(); return;
        }
        if (f.box < 5) { f.box++; f.notice = ""; tone(520, .05, "square", .03, 0, "ui"); renderPanel(); }
        else fechamentoConfirm();
        return;
      }
      if (f.kind === "resgate") { renderPanel(); return; } // escolha só pelos botões
      closeFechamentoDialog(f.kind === "card" ? FECHAMENTO_HOOK : null);
    }
    function fechamentoAction(act) {
      var f = S.dialog && S.dialog.fechamento;
      if (!f || fechamentoCommitBusy) return; // duplo acionamento bloqueado
      if (act === "fech-close") {
        closeFechamentoDialog(f.kind === "card" ? FECHAMENTO_HOOK : null);
      } else if (act === "fech-next") {
        fechamentoAdvance();
      } else if (act === "fech-confirm") {
        if (f.kind === "cinco" && f.box === 5) fechamentoConfirm();
      } else if (act === "fech-resgatar") {
        if (f.kind === "resgate") fechamentoResgatar();
      }
    }
    /* Commit atômico do fechamento/resgate: aplica a mutação sobre
       o estado, valida o payload candidato e o codec (checksum),
       persiste pelo autosave vigente quando ele está ligado e só
       então publica. Qualquer falha restaura o estado anterior
       inteiro — nada é concedido duas vezes. Com o autosave
       desligado/indisponível vale o caminho da sessão (código/
       arquivo continua portátil), como no restante do jogo. */
    function fechamentoCommit(mutate) {
      var before = snapshot();
      function rollback() {
        SAVE_KEYS.forEach(function (k) { S[k] = before[k]; });
      }
      mutate();
      var candidate = snapshot();
      var val = validatePayload(candidate);
      if (!val.ok) { rollback(); return { ok: false, error: val.error }; }
      var code;
      try { code = encodeSaveV4(); }
      catch (e) { rollback(); return { ok: false, error: "codec" }; }
      if (!decodeSave(code).ok) { rollback(); return { ok: false, error: "codec" }; }
      if (lsAvailable && autosaveEnabled) {
        try {
          window.localStorage.setItem(AUTOSAVE_KEY, code);
        } catch (e) {
          rollback();
          autosaveWriteFailed = true;
          refreshAutosavePanelNotes();
          return { ok: false, error: "persistencia" };
        }
        if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
        autosavePending = false;
        autosaveWriteFailed = false;
        autosaveLastWriteAt = new Date().toISOString();
        try { window.localStorage.setItem(AUTOSAVE_TIME_KEY, autosaveLastWriteAt); }
        catch (e) { /* save gravado; só a hora pode ficar antiga */ }
        refreshAutosavePanelNotes();
      }
      return { ok: true };
    }
    function fechamentoConfirm() {
      var f = S.dialog && S.dialog.fechamento;
      if (!f || f.kind !== "cinco" || f.box !== 5 || fechamentoCommitBusy) return;
      if (!fechamentoContextOk(f) || !doisDeTresActive()) {
        closeFechamentoDialog(); return;
      }
      fechamentoCommitBusy = true;
      renderPanel(); // botão desativado durante a tentativa
      var pending = false;
      var res = fechamentoCommit(function () {
        ensureChapter2State(); ensureBagState();
        /* 1 Bálsamo da Mina pelo grant nativo da bolsa; sem
           capacidade de restauração, fica pendente com Eldrin. */
        pending = !restorativeFits(1);
        S.quests.dois_de_tres = true;
        S.capitulo2Concluido = true;
        S.quests.dois_de_tres_balsamo_pendente = pending;
        if (!pending) addBag("balsamo_da_mina", 1);
      });
      fechamentoCommitBusy = false;
      if (!res.ok) {
        f.notice = "Não foi possível gravar o fechamento. Nada mudou — tente de novo.";
        renderPanel();
        return; // caixa 5 conservada para nova tentativa
      }
      f.kind = "card"; f.pending = pending; f.notice = "";
      sfx("win");
      updateHUD(); renderPanel();
    }
    function fechamentoResgatar() {
      var f = S.dialog && S.dialog.fechamento;
      if (!f || f.kind !== "resgate" || fechamentoCommitBusy) return;
      if (!fechamentoContextOk(f) || !doisDeTresPending()) {
        closeFechamentoDialog(); return;
      }
      if (!restorativeFits(1)) {
        f.notice = "Abra espaço na mochila para receber o bálsamo.";
        renderPanel();
        return; // pendência conservada
      }
      fechamentoCommitBusy = true;
      renderPanel();
      var res = fechamentoCommit(function () {
        ensureChapter2State(); ensureBagState();
        addBag("balsamo_da_mina", 1);
        S.quests.dois_de_tres_balsamo_pendente = false;
      });
      fechamentoCommitBusy = false;
      if (!res.ok) {
        f.notice = "Não foi possível gravar o resgate. Nada mudou — tente de novo.";
        renderPanel();
        return;
      }
      f.kind = "pos"; f.text = FECHAMENTO_POST_LINE; f.notice = "";
      sfx("coin");
      updateHUD(); renderPanel();
    }
    function renderFechamentoPanel(f) {
      var title = "Ancião Eldrin", text = "", extra = "", acts = "";
      var dis = fechamentoCommitBusy ? " disabled" : "";
      if (f.kind === "cinco") {
        text = FECHAMENTO_BOXES[f.box - 1];
        acts = f.box < 5
          ? '<button class="act-btn gold" data-act="fech-next" type="button"' + dis + '>Continuar</button>'
          : '<button class="act-btn gold" data-act="fech-confirm" type="button"' + dis + '>Encerrar capítulo</button>';
      } else if (f.kind === "resgate") {
        text = "Seu Bálsamo da Mina está aqui, Kael. " + FECHAMENTO_POST_LINE;
        acts = '<button class="act-btn gold" data-act="fech-resgatar" type="button"' + dis + '>Resgatar bálsamo</button>' +
          '<button class="act-btn alt" data-act="fech-close" type="button"' + dis + '>Fechar</button>';
      } else if (f.kind === "card") {
        title = FECHAMENTO_CARD_TITLE;
        text = FECHAMENTO_HOOK;
        if (f.pending)
          extra = '<div class="cer-preview"><div class="cer-meta">Bálsamo da Mina guardado com Eldrin.</div></div>';
        acts = '<button class="act-btn gold" data-act="fech-close" type="button"' + dis + '>Fechar</button>';
      } else {
        text = f.text;
        acts = '<button class="act-btn gold" data-act="fech-close" type="button"' + dis + '>Fechar</button>';
      }
      panel.innerHTML =
        '<div class="dialog-wrap"><div class="portrait-frame">' +
        '<canvas width="54" height="54" aria-hidden="true"></canvas></div>' +
        '<div class="dialog-main"><div class="speaker"></div>' +
        '<div class="log"></div>' +
        (f.notice ? '<div class="cer-notice" role="status"></div>' : '') +
        '</div></div>' + extra +
        '<div class="actions dialog-actions">' + acts + '</div>';
      panel.querySelector(".speaker").textContent = title;
      panel.querySelector(".log").textContent = text.replace(/Kael/g, S.name);
      if (f.notice) panel.querySelector(".cer-notice").textContent = f.notice;
      paintPortrait(panel.querySelector(".portrait-frame canvas"), "Ancião Eldrin");
    }

    function openShopIntro() {
      ensureDialogState();
      S.knownNpcs.borin = true;
      S.shopId = "borin";
      // oferta/entrega entram por pré-condição; a entrega é efeito do nó.
      var borinNpc = NPCS.filter(function (n) { return n.id === "borin"; })[0];
      var borinLines = celebrationPrefix(borinNpc).concat(["borin.base.1", "borin.oferta.1", "borin.entrega.1"]);
      if (fragmentProgress("fragmento_da_mare") && !costaMark("borin_minas_visto")) {
        setCostaMark("borin_minas_visto", "done");
        borinLines.push({ id: null, who: "Borin, o ferreiro",
          text: "Os mineiros me traziam uma liga clara que segurava bem o fio e o rebite." });
        borinLines.push({ id: null, who: "Borin, o ferreiro",
          text: "Traga uma peça das Minas e um Minério do Amanhecer. Reforço a peça uma vez. Para as peças da Costa, ainda uso Fibra Costeira. E separei Cajado de Cristal e Maça da Mina para quem descer." });
      }
      startDialog(borinLines, function (choice) {
        if (choice === "depois") S.msg = "Borin continua na forja. Fale com ele de novo para aceitar a missão dos goblins quando quiser.";
        S.mode = "shop"; renderPanel();
      });
    }
    function completeQuest(id) {
      var q = questById(id); if (!q) return;
      if (S.quests[id] === "done") return; // idempotente: entregar de novo não duplica recompensa
      if (S.quests[id] !== "active") return; // só entrega missão ativa
      var rewardUnits = id === "goblins" ? 1 : id === "shrooms" ? 2 : 0;
      if (rewardUnits && !restorativeFits(rewardUnits)) {
        S.msg = restorativeCapText() + " A recompensa de " + q.giverName +
          " espera você abrir espaço.";
        updateHUD(); renderPanel();
        return;
      }
      S.quests[id] = "done";
      if (id === "slimes") S.gold += 25;
      if (id === "goblins") { S.gold += 40; S.potions += 1; }
      if (id === "shrooms") S.elixirs += 2;
      sfx("coin");
      S.msg = "Missão completa: " + q.name + "! Recompensa: " + q.rewardText + ".";
      if (S.quests.slimes === "done" && S.quests.goblins === "done" && S.quests.shrooms === "done") unlock("quests3");
      checkRich();
      updateHUD();
      tryAutosave(); // fronteira segura (Etapa 1c): missão concluída/entregue, fora de diálogo
    }

    function openChest() {
      if (S.chestOpen) {
        startDialog(["bau.vazio.1"]);
        return;
      }
      if (!restorativeFits(1)) {
        startDialog([{ who: "Narrador",
          text: "O baú guarda ouro e uma poção, mas sua bolsa de restauração está cheia (" +
            restorativeCount() + "/" + RESTORATIVE_CAP +
            "). Use um consumível e volte para abrir." }]);
        return;
      }
      S.chestOpen = true; S.gold += 30; S.potions += 1; sfx("coin"); unlock("chest1"); checkRich();
      // Etapa 4a: abertura do baú com faíscas douradas + selo em texto
      // (a recompensa acima não muda; isto é só a apresentação).
      var chestPos = { x: CHEST.x * TILE + 8, y: CHEST.y * TILE + 4 };
      feedback(null, chestPos, { profile: "bau", target: "chest:" + CHEST.x + "," + CHEST.y, colors: ["#C9A66B", "#E9D9B6"] });
      floatText(chestPos.x, chestPos.y - 10, "BAÚ ABERTO!", "info");
      scheduleAutosave(); // recompensa do baú: grava ao fechar o diálogo (retry na fronteira segura)
      startDialog(["bau.abrir.1"], function () { updateHUD(); renderPanel(); });
    }

