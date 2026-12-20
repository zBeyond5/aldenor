    /* ---------- Costa: NPCs, quests e interação ---------- */
    function costaLine(who, text, choices) {
      return { who: who, text: text, choices: choices || null };
    }
    function talkMaren() {
      ensureDialogState(); ensureBagState();
      /* leva138: etapa 2 da Tecelã + fala da Lua chegam na Maren. */
      if ((S.luaGolemVitorias || 0) >= 1 && !luaStatus().ativa &&
          AldenorCore.tecelaEtapaOf(S.luaTecela) === 1) {
        S.luaTecela = { etapa: 2 };
        startDialog([costaLine("Maren, a faroleira",
          "Achei fios carmesins na areia, Kael. Apontam para o mar e somem na espuma. Ela não tece para nós.")]);
        scheduleAutosave(); return;
      }
      var faseMaren = AldenorCore.luaFaseSocialOf(S.luaSangrenta, clockNow());
      if (faseMaren) { S.luaFalas = S.luaFalas || {};
        var chaveM = "maren:" + faseMaren + ":" + luaStatus().noite;
        if (!S.luaFalas[chaveM]) { S.luaFalas[chaveM] = true;
          S.msg = AldenorCore.luaFalaNpcOf("maren", faseMaren); } }
      S.knownNpcs.maren = true;
      /* Expansão 20: após a cerimônia, o livro revela nevasca anterior
         ao roubo; pista independente, recuperável no retorno, sem
         revelar a terceira pedra. */
      if (S.capitulo2 && !(S.expansao && S.expansao.campanha.pistas.maren_nevasca)) {
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        AldenorCore.pistaRegistrar(S.expansao.campanha.pistas, "maren_nevasca");
        startDialog([costaLine("Maren, a faroleira",
          "Depois da sua cerimônia reli o livro do Farol: houve uma nevasca na costa na véspera do roubo da Lâmina — neve aqui, Kael, antes de qualquer sinal. Anotei a data. Não sei ainda o que ela liga.")]);
        scheduleAutosave(); return;
      }
      var lines = [];
      var claimed = claimPendingLoot();
      if (claimed) lines.push(costaLine("Maren, a faroleira", "Guardei isto para você: " + claimed));
      var farol = S.quests.o_farol_apagado, rainha = S.quests.a_rainha_do_farol;
      if (rainha === "active" && costaMark("costa_rainha") && costaMark("fragmento_da_mare")) {
        lines.push(costaLine("Maren, a faroleira",
          "É o Fragmento da Maré, sim. Guarde-o e conte a Eldrin onde o achou. Vou limpar a lanterna."));
        startDialog(lines, function () {
          if (S.quests.a_rainha_do_farol !== "active") return;
          setCostaMark("a_rainha_do_farol", "done");
          var ton = grantRestorativeOrGold("tonico_salino", 1);
          var lvlLines = grantXpGold(113, 135);
          S.msg = "Missão completa: A Rainha do farol! Recompensa: 113 XP, 135 de ouro e " +
            (ton.given ? "1 Tônico Salino" : ton.gold + " de ouro pelo tônico (bolsa cheia)") +
            ". O Fragmento da Maré continua com você." +
            (lvlLines.length ? " " + lvlLines.join(" ") : "");
          sfx("coin"); updateHUD(); renderPanel(); tryAutosave();
        });
        return;
      }
      /* r164 A luz que não apaga: só após O farol apagado (porta
         aberta); diário só nomeia depois de conhecer (anti-spoiler). */
      if (S.quests.a_luz_que_nao_apaga !== "done" && costaMark("costa_farol_sentinela") && farol === "done") { // leva190 retroativa
        lines.push(costaLine("Maren, a faroleira",
          "A Sentinela caiu e a lanterna gira limpa outra vez. A luz não apaga enquanto houver quem a guarde — tome o Anel da Maré."));
        startDialog(lines, function () {
          if (S.quests.a_luz_que_nao_apaga === "done") return;
          setCostaMark("a_luz_que_nao_apaga", "done");
          var ring = grantCatalogItem("anel_da_mare");
          var lvlLines = grantXpGold(30, 45);
          S.msg = "Missão completa: A luz que não apaga! Recompensa: 30 XP, 45 de ouro e Anel da Maré (Incomum garantido)." +
            (ring.ok ? "" : " " + ring.line) + (lvlLines.length ? " " + lvlLines.join(" ") : "");
          sfx("coin"); updateHUD(); renderPanel(); tryAutosave();
        });
        return;
      }
      if (farol === "done" && S.quests.a_luz_que_nao_apaga !== "active" &&
          S.quests.a_luz_que_nao_apaga !== "done" &&
          (rainha === "active" || rainha === "done")) {
        lines.push(costaLine("Maren, a faroleira",
          "A porta do farol abriu, mas algo guarda o salão: uma Sentinela de lanterna erguida. O feixe dela marca o turno seguinte — defenda firme quando ele vier.",
          [{ id: "aceitar", label: "ACEITAR: A LUZ QUE NÃO APAGA", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar") {
            setCostaMark("a_luz_que_nao_apaga", "active");
            S.msg = "Missão aceita: A luz que não apaga — entre no Farol Partido e derrote a Sentinela.";
            updateHUD(); renderPanel(); tryAutosave();
          }
        });
        return;
      }
      if (S.quests.a_luz_que_nao_apaga === "active") {
        lines.push(costaLine("Maren, a faroleira",
          "A Sentinela guarda o salão do farol. Quando o feixe marcar você, defenda — a lanterna dela não perdoa quem só ataca."));
        startDialog(lines);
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
    function talkIvo() { // r166 vigia aposentado: lore + banca
      ensureDialogState(); ensureBagState();
      S.knownNpcs.ivo = true;
      var lines = [costaLine("Ivo, vigia aposentado",
        costaMark("costa_farol_sentinela")
          ? "Você calou a Sentinela. Eu vigiei esta lanterna por quarenta anos; ela só queria ser olhada de volta."
          : "Ivo, vigia aposentado. A Sentinela do salão era meu turno — agora ela não larga a lanterna. Defenda firme quando o feixe marcar você."),
        costaLine("Ivo, vigia aposentado",
          "Guardo tônico e rum para quem sobe. Mesmo preço do Tomas, sem pechincha: o mar não negocia.")];
      startDialog(lines, function () {
        S.shopId = "ivo"; S.mode = "shop"; renderPanel();
      });
    }
    function talkTomas() {
      ensureDialogState(); ensureBagState();
      if (ensureJornada().vizinhos.viz_tomas !== "done" && S.quests.destrocos_de_familia === "done" && vizinhoTalk({ id: "tomas", name: "Tomas, o sucateiro" })) return;
      S.knownNpcs.tomas = true;
      var lines = [];
      var claimed = claimPendingLoot();
      if (claimed) lines.push(costaLine("Tomas, o sucateiro", "Guardei isto para você: " + claimed));
      var provision = false;
      if (S.player && S.player.class === "mago" && ceremonyDone() &&
          !costaMark("tomas_provisao_mago")) {
        provision = true;
        lines.push(costaLine("Tomas, o sucateiro",
          "Leve estes dois tônicos. Beba antes de cruzar a passagem se o cajado estiver sem mana."));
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
          var prov = grantRestorativeOrGold("tonico_salino", 2);
          setCostaMark("tomas_provisao_mago", "done");
          msgs.push(prov.given === 2
            ? "Você recebeu 2 Tônicos Salinos de Tomas (use na mochila, MENU)."
            : "Tomas entregou " + prov.given + (prov.given===1?" tônico":" tônicos") + " e " + prov.gold +
              " de ouro pelo que não coube na bolsa cheia.");
        }
        if (delivering && S.quests.destrocos_de_familia === "active") {
          setCostaMark("destrocos_de_familia", "done");
          setCostaMark("pertences_de_familia", "none");
          var rum = grantRestorativeOrGold("infusao_da_mare", 1);
          S.gold += 38; checkRich();
          msgs.push("Missão completa: Destroços de família! Recompensa: 38 de ouro e " +
            (rum.given ? "1 Rum de Cura" : rum.gold + " de ouro pelo rum (bolsa cheia)") + ".");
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
      if (ensureJornada().vizinhos.viz_lucia !== "done" && costaMark("costa_objetivo_classe") && vizinhoTalk({ id: "lucia", name: "Irmã Lúcia" })) return;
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
        if(typeof examineFx==="function")examineFx(3,9); //436 placa
        S.msg = "Placa da estrada: “" + costaHint() +
          " Acampamento ao sul; Farol Partido a leste.”";
        renderPanel(); return true;
      }
      if (pointId === "bau_casco") {
        if (!costaMark("costa_entrada_brigao")) {
          S.msg = "O baú está dentro do casco, além da passagem guardada pelo Brigão.";
        } else if (S.quests.destrocos_de_familia === "active" && !costaMark("pertences_de_familia")) {
          setCostaMark("pertences_de_familia", "done");
          if(typeof tileFx==="function")tileFx(null,13,9,"#E8C476",true,"BAÚ ABERTO!"); //437 bau casco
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
      if (pointId === "rede_mare") { // r168 Rede de dois (solo = 80%)
        var mb2 = mareBaixa();
        if (!mb2.ativa) {
          S.msg = "Uma rede encalhada entre as poças. Na Maré Baixa ela expõe duas cordas — em dupla rende mais, sozinho também dá.";
        } else if (S.quests.rede_de_dois === "done") {
          S.msg = "A rede já foi recolhida. O mar guarda as cordas até a próxima maré.";
        } else {
          setCostaMark("rede_de_dois", "done");
          if(typeof tileFx==="function")tileFx("ripple",18,9,"#3FE0C5",true,"REDE RECOLHIDA!"); //437 rede
          S.gold += 40; checkRich();
          var rum = grantRestorativeOrGold("infusao_da_mare", 1);
          S.msg = "Rede de dois: você segurou as duas cordas sozinho e recolheu a rede — 40 de ouro (80% do que a dupla tiraria) e " +
            (rum.given ? "1 Rum de Cura" : rum.gold + " de ouro pelo rum") + ".";
          sfx("coin"); scheduleAutosave();
        }
        renderPanel(); return true;
      }
      if (pointId === "bau_mare") { // r165 1x por manhã de maré
        var mb = mareBaixa();
        if (!mb.ativa) {
          S.msg = "Areia úmida e conchas. Na Maré Baixa, de manhã, o mar recua e expõe o que escondeu.";
        } else if (costaMark("mare_baixa_" + mb.dia)) {
          S.msg = "O baú exposto pela maré já foi aberto hoje. A próxima Maré Baixa traz outro.";
        } else {
          setCostaMark("mare_baixa_" + mb.dia, "done");
          if(typeof tileFx==="function")tileFx("ripple",16,9,"#E8C476",true,"BAÚ ABERTO!"); //437 bau mare
          S.gold += 25; checkRich(); addBag("fibra_costeira", 1);
          S.msg = "Maré Baixa! O baú encalhado tinha 25 de ouro e 1 Fibra Costeira.";
          sfx("coin"); scheduleAutosave();
        }
        renderPanel(); return true;
      }
      if (pointId === "porta_farol") { // r161 entrada anunciada da subárea
        if (S.quests.o_farol_apagado === "done" || S.quests.a_rainha_do_farol === "active" ||
            S.quests.a_rainha_do_farol === "done") {
          S.mapId = FAROL_MAP_ID; S.px = 15; S.py = 17; S.dir = "up"; S.grace = 5;
          snapCamera();
          if (!S.visitedMaps) S.visitedMaps = {};
          S.visitedMaps[FAROL_MAP_ID] = true;
          S.msg = "Interior do Farol Partido. A placa ao sul anuncia a saída para a Costa; a lanterna guarda o salão ao norte.";
          updateHUD(); renderPanel(); scheduleAutosave();
        } else {
          S.msg = "A porta do Farol Partido está trancada pelos ninhos. Maren, no pé da torre, sabe o caminho.";
          renderPanel();
        }
        return true;
      }
      if (pointId === "placa_farol") {
        S.msg = "Placa: “Saída ao sul, pelo portal — Costa do Naufrágio. Lanterna ao norte.”";
        renderPanel(); return true;
      }
      if (pointId === "lanterna_farol") {
        if(typeof tileFx==="function")tileFx("ember",15,3,"#FFE9A8",false,"◆"); //436 lanterna
        S.msg = "A lanterna do Farol Partido gira devagar, varrendo o salão com um feixe macio.";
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
          S.msg = "Você examina o cofre preso: o Caranguejo Blindado guarda a junção da carapaça. Examine de perto outra vez quando o caminho estiver livre — é o exame que solta o cofre.";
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
      var npcList = S.mapId === FAROL_MAP_ID ? FAROL_NPCS : COSTA_NPCS; // r161
      var pointList = S.mapId === FAROL_MAP_ID ? FAROL_POINTS : COSTA_POINTS;
      /* Prioridade (bug Mago/Rainha): o ponto de incumbência de
         classe fica na diagonal do ninho; adjacente aos dois, o
         encontro roubava a interação e mandava cumprir a
         incumbência em loop. Tile da frente exato vence; depois o
         ponto de classe pendente; depois NPC, encontro e ponto. */
      var CLASS_POINT = { cavaleiro: "ponte", patrulheiro: "poleiro",
        mago: "gelo", ladino: "cofre", clerigo: "abrigo" };
      var classPoint = S.mapId === COSTA_MAP_ID &&
        S.quests.o_farol_apagado === "active" && farolCommonDone() &&
        !costaMark("costa_objetivo_classe")
        ? CLASS_POINT[S.player && S.player.class] : null;
      function tryNpc(exactOnly) {
        for (var i = 0; i < npcList.length; i++) {
          var n = npcList[i];
          if (n.x === f.x && n.y === f.y || (!exactOnly && adj(n))) {
            if (n.id === "maren") talkMaren();
            else if (n.id === "tomas") talkTomas();
            else if (n.id === "ivo") talkIvo();
            else talkLucia();
            return true;
          }
        }
        return false;
      }
      function tryEncounter(exactOnly) {
        for (var id in COSTA_ENCOUNTERS) {
          var e = COSTA_ENCOUNTERS[id];
          if ((e.map || COSTA_MAP_ID) !== S.mapId) continue;
          if ((e.x === f.x && e.y === f.y || (!exactOnly && adj(e))) &&
              costaEncounterActive(id)) {
            startCostaEncounter(id);
            return true;
          }
        }
        return false;
      }
      function tryPoint(exactOnly, onlyId) {
        for (var pid in pointList) {
          if (onlyId && pid !== onlyId) continue;
          var pt = pointList[pid];
          if (pt.x === f.x && pt.y === f.y || (!exactOnly && adj(pt))) {
            costaObjectiveInteract(pid);
            return true;
          }
        }
        return false;
      }
      if (tryNpc(true) || tryPoint(true) || tryEncounter(true)) return;
      if (classPoint && tryPoint(false, classPoint)) return;
      if (tryNpc(false) || tryEncounter(false) || tryPoint(false)) return;
      if(typeof examineFx==="function")examineFx(f.x,f.y,"#D8C69E"); //436 costa nada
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
        acts = '<button class="act-btn gold" data-act="cont" type="button">Continuar ▸</button>';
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
          (troca ? "Manter meu caminho" : "Agora não") + '</button>';
      } else if (cer.step === "previa" && info) {
        text = troca ? "Veja como será seu novo treino." : "Veja como será seu treino.";
        var scale = classPreviewScale(cer.classId);
        var rows = [["HP", scale.hp], ["MP", scale.mp], ["ATK", scale.atk], ["DEF", scale.def]]
          .map(function (r) {
            return '<div class="cer-scale"><span>' + r[0] + '</span>' +
              '<span class="track"><span class="fill" style="width:' + (r[1] * 10) + '%"></span></span>' +
              '<span>' + r[1] + '/10</span></div>';
          }).join("");
        extra = '<div class="cer-preview"><div class="cer-pose-row">' +
          '<canvas class="cer-pose" width="96" height="72" role="img" aria-label="Pose do ' + cls.name + '"></canvas>' +
          '<div class="cer-scales">' + rows + '</div></div>' +
          '<div class="cer-meta"><b>' + cls.name + '</b> · Arma inicial: ' + info.weaponLabel +
          '<br>Assinatura de nível 4 · aprendizado posterior: ' + signatureName(info.signature) +
          '<br>Crítico: acontece no dado máximo do ataque.</div></div>';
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
        acts = '<button class="act-btn gold" data-act="cont" type="button">Continuar ▸</button>';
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
      var poseCv = panel.querySelector(".cer-pose");
      if (poseCv && cer.classId) paintClassPose(poseCv, cer.classId);
    }

    /* ---------- Fechamento: sessão de Eldrin em 5 caixas ---------- */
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
      sfx("win");
      /* r91: em vez do card, fecha o diálogo e abre a tela de
         conclusão (só na transição; save concluído não reabre). */
      S.dialog = null; S.mode = "explore"; S.grace = 5;
      updateHUD();
      showEndCap2({ pending: pending });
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
      S.quests[id] = "done";
      var excessGold = 0;
      if (id === "slimes") S.gold += 25;
      if (id === "goblins") { S.gold += 40; excessGold = grantRestorativeOrGold("potions", 1).gold; }
      if (id === "shrooms") excessGold = grantRestorativeOrGold("elixirs", 2).gold;
      sfx("coin");
      if (typeof celebrateFx === "function") { var qp = exploreHeroPos();
        celebrateFx(qp.x, qp.y + 8, "explore", "#E8C476", true);
        floatText(qp.x, qp.y - 22, "MISSÃO COMPLETA!", "level", "explore"); }
      S.msg = "Missão completa: " + q.name + "! Recompensa: " + q.rewardText + "." +
        (excessGold ? " Bolsa cheia: o excedente virou " + excessGold + " de ouro." : "");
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
      S.chestOpen = true; S.gold += 30;
      var chestPot = grantRestorativeOrGold("potions", 1);
      if (chestPot.gold) S.msg = "Bolsa cheia: a poção do baú virou " + chestPot.gold + " de ouro.";
      sfx("coin"); unlock("chest1"); checkRich();
      // Etapa 4a: abertura do baú com faíscas douradas + selo em texto
      // (a recompensa acima não muda; isto é só a apresentação).
      var chestPos = { x: CHEST.x * TILE + 8, y: CHEST.y * TILE + 4 };
      feedback(null, chestPos, { profile: "bau", target: "chest:" + CHEST.x + "," + CHEST.y, colors: ["#C9A66B", "#E9D9B6"] });
      if (typeof celebrateFx === "function")
        celebrateFx(chestPos.x, chestPos.y + 6, "explore", "#E8C476", false);
      floatText(chestPos.x, chestPos.y - 10, "BAÚ ABERTO!", "info");
      scheduleAutosave(); // recompensa do baú: grava ao fechar o diálogo (retry na fronteira segura)
      startDialog(["bau.abrir.1"], function () { updateHUD(); renderPanel(); });
    }

