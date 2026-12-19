    /* ---------- Movimento ---------- */
    function tileAt(x, y) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return "T";
      return curMap()[y][x] || "T";
    }
    function isBlocked(x, y) {
      var t = tileAt(x, y);
      if (t === "T" || t === "W" || t === "C") return true;
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID || S.mapId === GALERIA_MAP_ID) {
        if (t === "F" || t === "o" || t === "D") return true;
        if (S.mapId === MINAS_MAP_ID)
          for (var ni = 0; ni < MINAS_NPCS.length; ni++)
            if (MINAS_NPCS[ni].x === x && MINAS_NPCS[ni].y === y) return true;
        if (minasEncounterAt(x, y)) return true;
        for (var mpid in MINAS_POINTS) {
          var mpt = MINAS_POINTS[mpid];
          if (mpt.map === S.mapId && mpt.x === x && mpt.y === y) return true;
        }
        if (S.mapId === GALERIA_MAP_ID)
          for (var gpid in GALERIA_POINTS)
            if (GALERIA_POINTS[gpid].x === x && GALERIA_POINTS[gpid].y === y) return true;
        return false;
      }
      if (S.mapId === "cripta") {
        if (!S.kingDead && x === KING_POS.x && y === KING_POS.y) return true;
        if (x === CRYPT_CHEST.x && y === CRYPT_CHEST.y) return true;
        return false;
      }
      if (S.mapId === FAROL_MAP_ID) { // r161
        for (var fi = 0; fi < FAROL_NPCS.length; fi++)
          if (FAROL_NPCS[fi].x === x && FAROL_NPCS[fi].y === y) return true;
        if (costaEncounterAt(x, y)) return true;
        for (var fpid in FAROL_POINTS)
          if (FAROL_POINTS[fpid].x === x && FAROL_POINTS[fpid].y === y) return true;
        return false;
      }
      if (S.mapId === COSTA_MAP_ID) {
        for (var ci = 0; ci < COSTA_NPCS.length; ci++)
          if (COSTA_NPCS[ci].x === x && COSTA_NPCS[ci].y === y) return true;
        if (costaEncounterAt(x, y)) return true;
        for (var pid in COSTA_POINTS)
          if (COSTA_POINTS[pid].x === x && COSTA_POINTS[pid].y === y) return true;
        return false;
      }
      for (var i = 0; i < HOUSES.length; i++) {
        var h = HOUSES[i];
        if (x >= h.x && x <= h.x + 2 && y >= h.y && y <= h.y + 1) return true;
      }
      if (x === CHEST.x && y === CHEST.y) return true;
      if (x === CRYPT_DOOR.x && y === CRYPT_DOOR.y) return true;
      for (var mi = 0; mi < MUSHROOMS.length; mi++)
        if (mushroomAvailable(mi) && MUSHROOMS[mi].x === x && MUSHROOMS[mi].y === y) return true;
      for (var j = 0; j < NPCS.length; j++)
        if (NPCS[j].x === x && NPCS[j].y === y) return true;
      if (S.mapId === "vila" && typeof climaCampanha === "function" &&
          AldenorCore.caramujoPresente(climaCampanha()) &&
          x === AldenorCore.CARAMUJO_POS.x && y === AldenorCore.CARAMUJO_POS.y)
        return true; // expansão 08
      /* spawn-areas: especie nova nao bloqueia tile; nasce ao andar
         na area de spawn (Core AREAS_SPAWN), como o matagal. */
      return false;
    }
    var lastStepAt = 0;
    function tryMove(dx, dy) {
      if (S.mode !== "explore") return;
      S.dir = dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
      // r137 (L42-3) + r142: cadência mínima global do passo — spam
      // de toque/tecla não anda mais rápido que segurar (PASSO_MS),
      // então relógio/Lua/encontros não aceleram pela mão.
      var nowStep = Date.now();
      if (nowStep - lastStepAt < PASSO_MIN_MS) return;
      var nx = S.px + dx, ny = S.py + dy;
      if (isBlocked(nx, ny)) { /*434 esbarrar: folhas/poeira/ondulacao, com trava*/
        var bt=tileAt(nx,ny),bn=Date.now();
        if(typeof tileFx==="function"&&bn-(tryMove.bumpAt||0)>650){tryMove.bumpAt=bn;
          tileFx(bt==="T"?"leaves":bt==="W"?"ripple":"ember",nx,ny,
            bt==="T"?"#A8C686":bt==="W"?"#8FE3FF":"#C9A66B",false,null);}
        syncActionButton(); return; }
      lastStepAt = nowStep;
      var fromX = S.px, fromY = S.py;
      var wasInVillage = inVillageArea();
      S.px = nx; S.py = ny; S.stepAlt = !S.stepAlt; S.steps++; S.clockSteps = clockNow() + 1;
      (typeof guiaObs === "function" ? guiaObs : function () {})("andar"); if (S.quest) (typeof guiaObs === "function" ? guiaObs : function () {})("seguir_marcador"); (typeof climaPasso === "function" ? climaPasso : function () {})(); // expansão 05/07
      if (typeof advanceLua === "function") advanceLua(); // relógio do evento anda com o passo
      if (wasInVillage && !inVillageArea() && registerVillageExit())
        scheduleAutosave(); // saída de Pedraverde após a cerimônia: classe selada
      walkOnStep(fromX, fromY, nx, ny, dx, dy); // peso visual do passo; regra intacta
      scheduleAutosave(); // r158/L76-1: andar salva (debounce coalesce)
      sfx("step");
      afterStep();
      syncActionButton();
    }
    /* Area de spawn (playtest Christyan): andar na area sorteia
       encontro — comum da regiao ou especie da expansao no clima.
       Vila/Cripta mantem tabelas legadas; demais mapas entram aqui. */
    function spawnPasso() {
      if (typeof climaCampanha !== "function") return false;
      var r = AldenorCore.spawnSorteio(S.mapId, S.px, S.py, tileAt(S.px, S.py),
        climaCampanha(), gameRng("encounters"), gameRng("encounters"));
      if (!r) return false;
      var esp = AldenorCore.especieDe(r.key);
      if (esp) { S.msg = esp.nome + " surge na area de spawn: " + esp.pista;
        guiaObs("localizar_especie"); startBattle(r.key, false); }
      else if (r.tier === 2) {
        var res = startBattleTier2(r.key, { lootPools:
          (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID || S.mapId === GALERIA_MAP_ID)
            ? MINAS_LOOT : COSTA_LOOT,
          markPrefix: (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID || S.mapId === GALERIA_MAP_ID)
            ? "minas_" : "costa_" });
        if (res && !res.ok) { S.msg = res.error; renderPanel(); return false; }
      } else startBattle(r.key, false);
      return true;
    }
    function afterStep() {
      if (S.rumor && S.rumor.map === S.mapId &&
          Math.abs(S.rumor.x - S.px) + Math.abs(S.rumor.y - S.py) <= 1) {
        S.msg = "Rumor confirmado: " + S.rumor.label + ". O marcador some do minimapa.";
        S.rumor = null; scheduleAutosave();
      }
      updateHUD();
      var t = tileAt(S.px, S.py);
      if (t === "G") { onGate(); return; }
      if (t === "X") { exitCrypt(); return; }
      if (S.mapId === "vila" && S.px === 5 && S.py === 18) { enterCosta(); return; }
      if (S.mapId === "vila" && S.px === 13 && S.py === 18) { enterMinas("vila"); return; }
      if (S.mapId === FAROL_MAP_ID && t === "V") { // r161 saída anunciada, pouso a 1 da porta
        S.mapId = COSTA_MAP_ID; S.px = 26; S.py = 13; S.dir = "left"; S.grace = 5;
        snapCamera(); S.msg = "Você saiu do Farol Partido para a Costa do Naufrágio.";
        updateHUD(); renderPanel(); scheduleAutosave(); return; }
      if (S.mapId === FAROL_MAP_ID) { if (S.grace > 0) { S.grace--; return; } spawnPasso(); return; }
      if (S.mapId === COSTA_MAP_ID && t === "V") { exitCosta(); return; }
      if (S.mapId === COSTA_MAP_ID && S.px === 2 && S.py === 8) { enterMinas("costa"); return; }
      if (S.mapId === COSTA_MAP_ID) { if (S.grace > 0) { S.grace--; return; } spawnPasso(); return; }
      if (S.mapId === MINAS_MAP_ID && t === "P") {
        exitMinas(S.py === 3 ? "costa" : "vila"); return;
      }
      if (S.mapId === CORACAO_MAP_ID && t === "P") { exitCoracao(); return; }
      if (S.mapId === GALERIA_MAP_ID && t === "V") { // r173 pouso a 1 da placa
        S.mapId = MINAS_MAP_ID; S.px = 6; S.py = 15; S.dir = "left"; S.grace = 5;
        snapCamera(); S.msg = "Você saiu da Galeria Inundada para as Minas de Brasa.";
        updateHUD(); renderPanel(); scheduleAutosave(); return; }
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID || S.mapId === GALERIA_MAP_ID) {
        if (S.grace > 0) { S.grace--; return; } spawnPasso(); return;
      }
      if (S.grace > 0) { S.grace--; return; }
      if (S.mapId === "cripta") {
        /* encontro so nas alcovas de spawn (proporcao do matagal),
           nao no piso inteiro da Cripta (playtest 2026-12-19) */
        if (AldenorCore.spawnAreaDe("cripta", S.px, S.py, t) &&
            gameRng("encounters") < 0.15) {
          var rk = gameRng("encounters");
          var keyC = rk < 0.38 ? "bat" : rk < 0.72 ? "spider" : "golem";
          startBattle(keyC, false);
        }
        return;
      }
      if (t === "f") {
        var lua = luaExposta();
        var rate = lua ? AldenorCore.luaTaxaEncontroOf(AldenorCore.luaEclipseOf(S.luaSangrenta, clockNow()), false) : isNight() ? 0.24 : 0.16; // r187 eclipse denso
        /* r54: primeira batalha sem seca — 16%/passo tem 12% de
           passar de 12 passos de grama (medido 35 numa corrida da
           r52). Antes da 1ª vitória, o 12º passo garante encontro;
           depois, taxa pura como sempre. Contador transitório. */
        var estreia = S.kills === 0 && !lua;
        if (estreia) { S._gramaEstreia = (S._gramaEstreia || 0) + 1;
          if (S._gramaEstreia >= 12) rate = 1; }
        if (gameRng("encounters") < rate) {
          /* especie da expansao presente no clima: 40% do matagal
             (Lua mantem tabela propria). */
          if (!lua && typeof climaCampanha === "function") {
            var espVila = AldenorCore.spawnEspecies(
              AldenorCore.AREAS_SPAWN[0], climaCampanha());
            var rEsp = gameRng("encounters");
            if (espVila.length && rEsp < 0.4) {
              var espKey = espVila[Math.min(espVila.length - 1,
                Math.floor(rEsp / 0.4 * espVila.length))];
              S.msg = AldenorCore.especieDe(espKey).nome +
                " surge no matagal: " + AldenorCore.especieDe(espKey).pista;
              guiaObs("localizar_especie"); startBattle(espKey, false); return;
            }
          }
          var r = gameRng("encounters");
          var key, bossLua = false;
          if (lua) {
            // Tabela única da lua no Core (solo e coop chamam a mesma).
            var encLua = AldenorCore.luaEncounterOf(r, S.lvl);
            key = encLua.key; bossLua = encLua.boss;
          }
          else if (isNight()) key = r < 0.3 ? "slime" : r < 0.55 ? "goblin" : r < 0.8 ? "wolf" : (S.lvl >= 2 ? "skeleton" : "wolf");
          else key = r < 0.45 ? "slime" : r < 0.82 ? "goblin" : (S.lvl >= 2 ? "skeleton" : "goblin");
          startBattle(key, bossLua);
        }
      }
    }
    function enterCrypt() {
      registerVillageExit(); // deixar Pedraverde também pela Cripta sela a troca
      S.mapId = "cripta"; S.px = 15; S.py = 17; S.dir = "up"; S.grace = 5;
      snapCamera(); // entrada de mapa: câmera já encaixada, sem panorâmica
      ensureDialogState();
      unlock("crypt");
      S.msg = "Você desceu à Cripta Sombria. Morcegos, aranhas e coisas de pedra rondam o escuro — e algo com uma coroa guarda o fundo da cripta.";
      updateHUD(); renderPanel();
      scheduleAutosave(); // transição terminou: pouso seguro dentro da Cripta
    }
    function exitCrypt() {
      // Pouso em (23,9), à esquerda da porta do mausoléu: tile andável com
      // saída para oeste. O tile abaixo da porta, (24,10), é árvore cercada
      // por água/árvores/porta — pousar lá prendia Kael (soft-lock).
      S.mapId = "vila"; S.px = CRYPT_DOOR.x - 1; S.py = CRYPT_DOOR.y; S.dir = "down"; S.grace = 5;
      snapCamera(); // saída da Cripta: câmera já encaixada no pouso
      ensureDialogState();
      S.msg = "Você voltou à luz do dia, junto ao lago. O mausoléu guarda silêncio atrás de você.";
      renderPanel();
      tryAutosave(); // fronteira segura (Etapa 1c): entrou em Pedraverde, transição já terminou
    }
    function onGate() {
      // volta um passo: o portão é o gatilho, não um piso
      S.py = 3;
      if (S.bossDead) return;
      if (!S.quest) {
        startDialog(["portao.sem_missao.1", "portao.sem_missao.2"]);
        return;
      }
      startDialog(["portao.malachar.1", "portao.malachar.2"], function () { startBattle("dragon", true); });
    }

    var held = {};
    var lastHeldMove = 0;
    function handleHeldKeys() {
      if (S.mode !== "explore") return;
      if ((tick - lastHeldMove) * 1000 / 60 < PASSO_MS) return; // r142: 188 ms em tempo de simulação
      var dx = 0, dy = 0;
      if (joy.dx || joy.dy) {
        // Joystick (8 setores): diagonal alterna os eixos na mesma
        // cadência — velocidade, colisão e regras não mudam.
        if (joy.dx && joy.dy) {
          joy.alt = !joy.alt;
          if (joy.alt) dx = joy.dx; else dy = joy.dy;
        } else { dx = joy.dx; dy = joy.dy; }
      }
      else if (held.left && !held.right) dx = -1; // r137: opostas cancelam
      else if (held.right && !held.left) dx = 1;
      else if (held.up && !held.down) dy = -1;
      else if (held.down && !held.up) dy = 1;
      if (dx || dy) {
        /* r142: acumulador fracionário — 188 ms = 11,28 ticks; sem
           ele a quantização do tick arredondava p/ 12 ticks (200 ms,
           medido no navegador). Média exata, sem rajada após pausa. */
        lastHeldMove = Math.max(lastHeldMove + PASSO_MS * 60 / 1000,
          tick - PASSO_MS * 60 / 1000);
        tryMove(dx, dy);
      }
    }

    /* ---------- Diálogos (Etapa 3: data-driven + typewriter) ----------
       startDialog aceita nós de DIALOG_NODES (objetos ou ids) e, por
       compatibilidade, falas soltas {who,text} (viram nó sem id).
       Typewriter: fala nova é digitada; tocar/clicar durante a
       digitação completa a fala na hora; fala já lida (dialogSeen)
       aparece inteira, sem digitação — é o "pular texto já lido".
       Cada fala concluída entra no histórico (máx. 100 linhas). */
    var typeTimer = null;
    function stopTypewriter() { if (typeTimer) { clearInterval(typeTimer); typeTimer = null; } }
    function startDialog(lines, onEnd) {
      stopTypewriter();
      ensureDialogState();
      dialogChangedState = false; // cada diálogo novo começa sem mudança pendente
      var nodes = [];
      (lines || []).forEach(function (ln) {
        if (typeof ln === "string") { var n = dialogNode(ln); if (n && dialogPreOk(n.pre)) nodes.push(n); }
        else if (ln && ln.id && DIALOG_NODES[ln.id]) { if (dialogPreOk(ln.pre)) nodes.push(ln); }
        else if (ln && ln.text) nodes.push({ id: ln.id || null, who: ln.who || "Narrador", text: ln.text, choices: ln.choices || null, pre: null, effects: ln.effects || [] });
      });
      if (!nodes.length) { if (onEnd) onEnd(null); return; }
      S.dialog = { lines: nodes, i: 0, onEnd: onEnd || null, choice: null, typed: 0, typing: false, historyDone: false };
      S.mode = "dialog";
      heroFx("#C9A66B", false); //421 abrir: anel bronze no herói
      beginDialogLine();
      renderPanel();
    }
    function currentDialogNode() { return S.dialog ? S.dialog.lines[S.dialog.i] : null; }
    function beginDialogLine() {
      if (!S.dialog) return;
      var node = currentDialogNode(); if (!node) return;
      S.dialog.historyDone = false;
      var full = dialogText(node);
      // Fala já lida: sem typewriter (pular texto já lido).
      // r53: reduzir movimento também desliga a digitação (era a
      // única animação de texto fora da preferência).
      S.dialog.lineAlreadySeen = !!(node.id && S.dialogSeen[node.id]);
      S.dialog.typed = (S.dialog.lineAlreadySeen ||
        (typeof prefReduceMotion !== "undefined" && prefReduceMotion)) ? full.length : 0;
      S.dialog.typing = S.dialog.typed < full.length;
      stopTypewriter();
      if (S.dialog.typing) {
        typeTimer = setInterval(function () {
          if (!S.dialog || S.mode !== "dialog") { stopTypewriter(); return; }
          S.dialog.typed += 3; // r53: 83 -> 125 chars/s
          var f = dialogText(currentDialogNode());
          if (S.dialog.typed >= f.length) {
            S.dialog.typed = f.length; S.dialog.typing = false; stopTypewriter(); finishDialogLineText();
            renderPanel(); // fala completa: escolhas/hint atualizados
            return;
          }
          // Fase 3: durante a digitação só o texto muda — retrato,
          // botões e foco permanecem (avanço imediato continua igual).
          var logEl = panel.querySelector(".log");
          if (logEl) logEl.textContent = f.replace(/Kael/g, S.name).slice(0, S.dialog.typed);
          else renderPanel();
        }, 24);
      }
    }
    function finishDialogLineText() {
      if (!S.dialog) return;
      var node = currentDialogNode(); if (!node) return;
      if (!S.dialog.historyDone) {
        S.dialog.historyDone = true;
        if (node.id) S.dialogSeen[node.id] = true;
        if (!S.dialog.lineAlreadySeen) pushDialogHistory(node.who.replace(/Kael/g, S.name), dialogText(node).replace(/Kael/g, S.name));
      }
    }
    function advanceDialog(source) {
      if (!S.dialog) return;
      if (S.dialog.ceremony) { ceremonyAdvance(); return; }
      if (S.dialog.fechamento) { fechamentoAdvance(); return; }
      // 1º toque durante a digitação: completa a fala imediatamente.
      if (S.dialog.typing) {
        stopTypewriter();
        var node0 = currentDialogNode();
        S.dialog.typed = dialogText(node0).length;
        S.dialog.typing = false;
        // r136 (L42-5): janela anti-duplo-toque — o 2º toque do
        // duplo acidental não pula a fala recém-completada.
        S.dialog.completedAt = Date.now();
        S.dialog.completedBy = source || "pointer";
        finishDialogLineText();
        renderPanel();
        return;
      }
      // só toque→toque: teclado rápido é pular diálogo intencional
      if (S.dialog.completedAt && S.dialog.completedBy !== "key" &&
          source !== "key" && Date.now() - S.dialog.completedAt < 250) return;
      S.dialog.completedAt = 0;
      finishDialogLineText();
      var node = currentDialogNode();
      // Nó com escolhas só avança por escolha (botões no painel).
      if (node && node.choices && node.choices.length && !S.dialog.choice) { renderPanel(); return; }
      tone(520, .05, "square", .03, 0, "ui");
      if (node && node.effects && node.effects.length && !S.dialog.choice) applyDialogEffects(node.effects);
      S.dialog.i++;
      S.dialog.choice = null;
      if (S.dialog.i >= S.dialog.lines.length) {
        var cb = S.dialog.onEnd;
        var lastChoice = S.dialog.lastChoice || null;
        var dlgChanged = dialogChangedState;
        dialogChangedState = false;
        S.dialog = null;
        S.mode = "explore";
        spawnLuaFx("dissolve", exploreHeroPos().x, exploreHeroPos().y, "explore"); //421 fechar: dissolve
        renderPanel();
        if (cb) cb(lastChoice);
        // Correção Etapa 6: diálogo fechado já em exploração segura — se ele
        // mudou o estado (missão aceita/entregue, recompensa, cura), grava o
        // autosave DEPOIS do onEnd (que aplica a cura da Mira, por exemplo).
        // Se o onEnd abriu batalha/loja, a guarda de tryAutosave barra e a
        // gravação fica para a próxima fronteira segura (fim da batalha /
        // sair da loja).
        if (dlgChanged) tryAutosave();
      } else {
        beginDialogLine();
        renderPanel();
      }
    }
    function chooseDialog(choiceId) {
      if (!S.dialog || S.dialog.ceremony || S.dialog.fechamento) return;
      var node = currentDialogNode(); if (!node || !node.choices) return;
      if (S.dialog.typing) { stopTypewriter(); S.dialog.typed = dialogText(node).length; S.dialog.typing = false; finishDialogLineText(); }
      var ch = null;
      node.choices.forEach(function (c) { if (c.id === choiceId) ch = c; });
      if (!ch) return;
      finishDialogLineText();
      S.dialog.choice = choiceId;
      S.dialog.lastChoice = choiceId;
      applyDialogEffects(ch.effects || []);
      // Avança encerrando o nó da escolha (sem reaplicar effects do nó).
      S.dialog.i++;
      if (S.dialog.i >= S.dialog.lines.length) {
        var cb = S.dialog.onEnd;
        var dlgChanged = dialogChangedState;
        dialogChangedState = false;
        S.dialog = null;
        S.mode = "explore";
        spawnLuaFx("dissolve", exploreHeroPos().x, exploreHeroPos().y, "explore"); //421 fechar: dissolve
        renderPanel();
        if (cb) cb(choiceId);
        // Correção Etapa 6: idem advanceDialog — aceitar a missão numa
        // escolha (ex.: Ancião Eldrin, +2 poções) só vira autosave aqui,
        // com o diálogo já fechado e o estado confirmado.
        if (dlgChanged) tryAutosave();
      } else {
        S.dialog.choice = null;
        beginDialogLine();
        renderPanel();
      }
    }

    function frontTile() {
      var dx = S.dir === "left" ? -1 : S.dir === "right" ? 1 : 0;
      var dy = S.dir === "up" ? -1 : S.dir === "down" ? 1 : 0;
      return { x: S.px + dx, y: S.py + dy };
    }
    /* r119 (L30-3): props da Vila respondem ao examinar — descoberta
       legível sem conteúdo novo nem recompensa (⚖ exploração). */
    var PROP_TEXT = {
      well: ["o poço", "O poço de Pedraverde. A água desce fria e limpa; alguém deixou uma corda nova amarrada na trave."],
      sign: ["a placa", "Placa de madeira gasta: “Pedraverde — floresta ao norte, lago a leste. Volte antes do escuro.”"],
      barrels: ["os barris", "Barris de provisões da vila. Cheiro de maçã seca e fumaça de lenha."],
      anvil: ["a bigorna", "A bigorna do Borin, ainda morna. Marcas de martelo contam mais batalhas que muita espada."],
      garden: ["a horta", "Horta bem cuidada: ervas, abóboras pequenas e terra revirada há pouco."]
    };
    function villagePropAt(f) {
      for (var i = 0; i < VILLAGE_PROPS.length; i++) {
        var p = VILLAGE_PROPS[i];
        if ((p.x === f.x && p.y === f.y) || Math.abs(p.x - S.px) + Math.abs(p.y - S.py) === 1) return p;
      }
      return null;
    }
    function interact() {
      if (S.mode === "dialog") { advanceDialog(); return; }
      if (S.mode !== "explore") return;
      (typeof guiaObs === "function" ? guiaObs : function () {})("interagir"); // expansão 05: domínio por ação observada
      var f = frontTile();
      function adj(o) { return Math.abs(o.x - S.px) + Math.abs(o.y - S.py) === 1 || (o.x === f.x && o.y === f.y); }
      var CANCAO_TILES = { vila: [8, 14], cripta: [15, 10], costa_do_naufragio: [4, 14],
        interior_do_farol: [12, 13], minas_de_brasa: [4, 14], coracao_da_mina: [4, 14] };
      var canDef = AldenorCore.CANCOES.filter(function (c) { return c.map === S.mapId; })[0];
      if (canDef && !ensureJornada().cancoes[canDef.id] && adj({ x: CANCAO_TILES[S.mapId][0], y: CANCAO_TILES[S.mapId][1] })) {
        ensureJornada().cancoes[canDef.id] = true; sfx("coin"); scheduleAutosave();
        S.msg = "Verso encontrado: " + canDef.nome + " (" +
          AldenorCore.CANCOES.filter(function (c) { return ensureJornada().cancoes[c.id]; }).length +
          "/6). Leve à Violeta em Pedraverde."; renderPanel(); return;
      }
      if (S.mapId === "cripta") {
        if (!S.kingDead && adj(KING_POS)) {
          startDialog(["cripta.rei.1", "cripta.rei.2"], function () { startBattle("king", true); });
          return;
        }
        if (adj(CRYPT_CHEST)) {
          if (!S.kingDead) { S.msg = "Um baú antigo, selado pela presença do Rei Esqueleto. Derrote o rei primeiro."; renderPanel(); return; }
          if (S.cryptChestOpen) { S.msg = "O baú da cripta está vazio."; renderPanel(); return; }
          S.cryptChestOpen = true; S.amulet = true; S.atk += 2; S.def += 2; sfx("coin");
          // Etapa 4a: mesma coreografia de baú (recompensa intacta).
          var cryptChestPos = { x: CRYPT_CHEST.x * TILE + 8, y: CRYPT_CHEST.y * TILE + 4 };
          feedback(null, cryptChestPos, { profile: "bau", target: "chest:" + CRYPT_CHEST.x + "," + CRYPT_CHEST.y, colors: ["#C9A66B", "#c9971c", "#E9D9B6"] });
          floatText(cryptChestPos.x, cryptChestPos.y - 10, "BAÚ ABERTO!", "info");
          scheduleAutosave(); // recompensa do baú: grava ao fechar o diálogo (retry na fronteira segura)
          startDialog(["cripta.bau.1"], function () { updateHUD(); renderPanel(); });
          return;
        }
        if(typeof examineFx==="function")examineFx(f.x,f.y,"#B7A6D9"); //436 examinar cripta
        S.msg = "Pedra fria e silêncio. A escada ao sul leva de volta à vila.";
        renderPanel(); return;
      }
      if (S.mapId === COSTA_MAP_ID || S.mapId === FAROL_MAP_ID) { interactCosta(f, adj); return; }
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID || S.mapId === GALERIA_MAP_ID) { interactMinas(f, adj); return; }
      if (adj(CRYPT_DOOR)) {
        startDialog(["cripta.entrada.1", "cripta.entrada.2"], function () { enterCrypt(); });
        return;
      }
      if (S.mapId === "vila" && adj({ x: 19, y: 16 })) { // r177 memorial
        if (S.quests.o_turno_que_nao_voltou === "active") {
          setCostaMark("o_turno_que_nao_voltou", "done");
          S.fragments = (S.fragments || 0) + 1; S.gold += 45; checkRich(); sfx("coin");
          S.msg = "Você deixou uma flor no memorial do turno. Missão completa: O turno que não voltou! Recompensa: 45 de ouro e 1 Fragmento do Amanhecer.";
          updateHUD(); renderPanel(); scheduleAutosave();
        } else {
          if(typeof examineFx==="function")examineFx(19,16,"#E9D9B6"); //436 memorial
          S.msg = "Memorial dos mineiros de Pedraverde: pedra, flores e nomes que a vila não esquece.";
          renderPanel();
        }
        return;
      }
      for (var mi = 0; mi < MUSHROOMS.length; mi++) {
        if (mushroomAvailable(mi) && adj(MUSHROOMS[mi])) {
          if (S.quests.shrooms !== "active") {
            S.msg = S.quests.shrooms === "done"
              ? "Cogumelos brilhantes. A Mira já tem os dela — estes ficam para a floresta."
              : "Cogumelos brilhantes, ingrediente de alguém. Ainda não é hora de colher — fale com a Mira, a curandeira.";
            renderPanel(); return;
          }
          S.mushTaken[mi] = clockNow(); S.shroomsGot++; sfx("coin");
          if (typeof celebrateFx === "function")
            celebrateFx(MUSHROOMS[mi].x * TILE + 8, MUSHROOMS[mi].y * TILE + 14,
              "explore", "#B7A6D9", false);
          S.qprog.shrooms = (S.qprog.shrooms || 0) + 1;
          S.msg = "Você coletou um cogumelo brilhante. Progresso da missão da Mira: " +
            Math.min(S.qprog.shrooms, 3) + "/3." +
            (S.qprog.shrooms < 3 ? " Eles renascem com o tempo." : " Volte à Mira.");
          scheduleAutosave();
          renderPanel(); return;
        }
      }
      if (S.mapId === "vila" && adj(AldenorCore.BUSCA_TUBO_POS) &&
          S.expansao.campanha.pistas.busca_tracado) { // expansão 25: tubo persistido
        var rTubo = AldenorCore.buscaColetarTubo(S.expansao.campanha.pistas);
        guiaObs("seguir_busca"); scheduleAutosave(); updateHUD();
        startDialog([{ id: null, who: "Tubo do mensageiro", text: rTubo.texto },
          { id: null, who: "Kael", text: rTubo.duvida }], function () { renderPanel(); });
        return;
      }
      if (S.mapId === "vila" && adj(AldenorCore.CARAMUJO_POS)) { // expansão 08
        if (AldenorCore.caramujoPresente(climaCampanha())) {
          S.msg = "O Caramujo de Bronze desliza na margem molhada. Recolhido, protege-se; na saída, fica vulnerável.";
          startBattle("caramujo_de_bronze", false);
        } else {
          S.msg = "Rastros brilhantes na margem seca: o Caramujo de Bronze só sai na chuva. Sibila lê a previsão.";
          renderPanel();
        }
        return;
      }
      // NPC à frente (ou adjacente, para facilitar no celular)
      var npc = null;
      for (var i = 0; i < NPCS.length; i++) {
        var n = NPCS[i];
        if (n.x === f.x && n.y === f.y) { npc = n; break; }
      }
      if (!npc) {
        for (var j = 0; j < NPCS.length; j++) {
          var m = NPCS[j];
          if (Math.abs(m.x - S.px) + Math.abs(m.y - S.py) === 1) { npc = m; break; }
        }
      }
      if (npc) { talkTo(npc); return; }
      if (Math.abs(CHEST.x - S.px) + Math.abs(CHEST.y - S.py) === 1 || (CHEST.x === f.x && CHEST.y === f.y)) {
        openChest(); return;
      }
      for (var k = 0; k < HOUSES.length; k++) {
        var h = HOUSES[k];
        if (f.x === h.x + 1 && f.y === h.y + 1) {
          if (h.shop) { openShopIntro(); }
          else startDialog(["casa.trancada.1"]);
          return;
        }
      }
      var prop = villagePropAt(f);
      if (prop && PROP_TEXT[prop.kind]) { if(typeof examineFx==="function")examineFx(prop.x,prop.y); S.msg = PROP_TEXT[prop.kind][1]; renderPanel(); return; } //436 prop
      if(typeof examineFx==="function")examineFx(f.x,f.y,"#9FB4C7"); //436 nada: olhar tambem reage
      S.msg = "Nada por aqui. Fale com os moradores, explore a floresta ao norte ou siga a estrada de terra.";
      renderPanel();
    }

    /* Moradores celebram entre a vitória e a cerimônia; a fala entra
       antes do diálogo normal, sem tirar cura, loja ou missões. */
    function celebrationPrefix(npc) { // r194 resolvedor unico, 1x por estado
      var j = ensureJornada();
      var p = AldenorCore.prefixoSocialOf({ luaAtiva: luaStatus().ativa,
        bossDead: S.bossDead, cerimonia: ceremonyDone(),
        capitulo2Concluido: doisDeTresDone() || S.capitulo2Concluido,
        ngPlusTier: S.ngPlus && S.ngPlus.tier }, npc.id, j.prefixoVisto);
      if (!p) return [];
      j.prefixoVisto[p.chave] = true; scheduleAutosave();
      return [{ id: "prefixo." + p.chave, who: npc.name, text: p.texto }];
    }
    /* r194 Vizinhos: ordem livre, payBoth no coop via recompensa local espelhada */
    function vizinhoTalk(npc) {
      var def = AldenorCore.VIZINHOS.filter(function (v) { return v.giver === npc.id; })[0];
      if (!def) return false;
      var j = ensureJornada(), st = j.vizinhos[def.id];
      if (st === "done") return false;
      if (st === "active") {
        if (def.item && !((S.bag || {})[def.item] > 0)) {
          /* Sem o item, não brick o NPC: loja/cura seguem acessíveis
             e a quest continua ativa (auditoria de quests). */
          S.msg = npc.name + ": ainda preciso de " + (def.itemNome || def.item) + " para " + def.nome + ".";
          return false; }
        if (def.item) S.bag[def.item]--;
        j.vizinhos[def.id] = "done"; S.gold += def.ouro; checkRich(); sfx("coin");
        if (AldenorCore.VIZINHOS.every(function (v) { return j.vizinhos[v.id] === "done"; })) unlock("j_vizinhos");
        S.msg = npc.name + ": obrigado! Missão completa: " + def.nome + " (+" + def.ouro + " de ouro).";
      } else {
        j.vizinhos[def.id] = "active";
        S.msg = npc.name + ": pode me ajudar? " + def.nome + " — volte aqui quando puder (sem pressa).";
      }
      scheduleAutosave(); renderPanel(); return true;
    }
    function talkTo(npc) {
      ensureDialogState();
      (typeof guiaObs === "function" ? guiaObs : function () {})("interagir"); if (npc.id === "anciao") (typeof guiaObs === "function" ? guiaObs : function () {})("falar_eldrin");
      if (npc.id === "lia") (typeof guiaObs === "function" ? guiaObs : function () {})(S.bossDead ? "falar_lia_pos_lamina" : "falar_lia");
      /* r189 tecelã desfeita: etapas fora da noite da Lua. */
      if ((S.luaGolemVitorias || 0) >= 1 && !luaStatus().ativa) {
        var tcEtapa = AldenorCore.tecelaEtapaOf(S.luaTecela);
        var tcDef = AldenorCore.TECELA_ETAPAS[tcEtapa];
        if (tcDef && tcDef.npc === npc.id) {
          S.luaTecela = { etapa: tcEtapa + 1 };
          S.msg = tcDef.texto;
          if (tcEtapa === 2) { grantXpGold(AldenorCore.TECELA_RECOMPENSA.xp, AldenorCore.TECELA_RECOMPENSA.gold); // leva188 nivel sobe
            S.msg += " (+" + AldenorCore.TECELA_RECOMPENSA.xp + " XP, +" + AldenorCore.TECELA_RECOMPENSA.gold + " de ouro)"; }
          scheduleAutosave(); renderPanel(); return;
        }
      }
      /* r185: fala da Lua 1× por fase/noite, sem bloquear o fluxo. */
      var luaFase = AldenorCore.luaFaseSocialOf(S.luaSangrenta, clockNow());
      var luaFala = luaFase && AldenorCore.luaFalaNpcOf(npc.id, luaFase);
      if (luaFala) {
        S.luaFalas = S.luaFalas || {};
        var chaveFala = npc.id + ":" + luaFase + ":" + luaStatus().noite;
        if (!S.luaFalas[chaveFala]) { S.luaFalas[chaveFala] = true; S.msg = luaFala; pushToast(luaFala, "info"); try { anunciar(luaFala); } catch (e) {} }
      }
      S.knownNpcs[npc.id] = true; // flag de conhecido, persistida no save
      festivalProgresso("vizinho", npc.id); // r191
      if (npc.id === "violeta") { // r192/r193
        festivalProgresso("ouviu", npc.id);
        var jv = ensureJornada();
        var faltam = AldenorCore.CANCOES.filter(function (c) { return !jv.cancoes[c.id]; });
        var nCan = 6 - faltam.length;
        sfx("heal");
        startDialog(celebrationPrefix(npc).concat([{ id: null, who: npc.name,
          text: faltam.length ? "Sou Violeta. Toco o que a terra lembra — versos seus: " + nCan + "/6. " +
            AldenorCore.cancaoPistaOf(faltam[0], S.visitedMaps)
            : "Você reuniu os 6 versos. Ouça: a canção inteira de Aldenor, sem pressa." }]),
          function () { if (!faltam.length) { registrarMarco("cancoes"); unlock("j_cancoes"); } renderPanel(); });
        return;
      }
      if (npc.id === "crianca") { // r199
        startDialog(celebrationPrefix(npc).concat([{ id: null, who: npc.name,
          text: AldenorCore.criancaEstadoOf(S).fala }]));
        return;
      }
      if (npc.id === "anciao") {
        /* r183 Vigília: na Lua ativa, Eldrin oferece proteger o refúgio. */
        if (luaStatus().ativa) {
          var vg = AldenorCore.vigiliaEstadoOf(S.luaVigilia, luaStatus().noite);
          S.luaVigilia = vg;
          if (vg.onda < 2) {
            startDialog([{ id: null, who: "Ancião Eldrin",
              text: "Quem fica acordado guarda Pedraverde. Onda " + (vg.onda + 1) + " de 2 se aproxima do círculo de luz — a fuga é sempre permitida.",
              choices: [{ id: "vigilia", label: "PROTEGER O REFÚGIO", effects: [] },
                        { id: "depois", label: "DEPOIS", effects: [] }] }],
              function (choice) {
                if (choice === "vigilia") {
                  var onda = AldenorCore.vigiliaOndaOf(S.luaVigilia.onda);
                  startBattle(onda.key, false);
                  if (S.battle) S.battle.vigiliaOnda = S.luaVigilia.onda;
                } else renderPanel();
              });
            return;
          }
        }
        if (S.bossDead && ceremonyDone() && ceremonyState() === "permanente" && !ensureJornada().juramento) { // r195 so titulo, sem bonus
          var jur = AldenorCore.juramentoOf(S.player && S.player.class, Math.floor(clockNow() / 300));
          if (jur) { startDialog([{ id: null, who: "Ancião Eldrin",
            text: "Antes de seguir: jure pelo seu caminho. É só um título no diário — nenhum poder novo, só a palavra dada.",
            choices: [{ id: "jurar", label: "JURAR: " + jur.titulo.toUpperCase(), effects: [] },
                      { id: "depois", label: "DEPOIS", effects: [] }] }],
            function (choice) {
              if (choice === "jurar") { ensureJornada().juramento = jur; registrarMarco("juramento");
                unlock("j_juramento"); S.msg = "Juramento feito: " + jur.titulo + " (título cosmético, stats intactos).";
                scheduleAutosave(); }
              renderPanel();
            }); return; }
        }
        if (S.bossDead) {
          var cerEstado = ceremonyState();
          if (cerEstado === "escolha" || cerEstado === "troca" || cerEstado === "retorno") { openCeremonyDialog(cerEstado); return; }
          var infoAtual = CLASS_CEREMONY[S.player && S.player.class];
          /* Fechamento (Dois de três): após os fluxos prioritários da
             cerimônia. Concluído → fala pós-capítulo (com resgate do
             bálsamo pendente); ativa → sessão de 5 caixas; retorno
             antecipado → orientação de uma caixa. Sem Fragmento,
             mantém o diálogo vigente abaixo. */
          if (doisDeTresDone()) {
            if (doisDeTresPending()) openFechamentoDialog("resgate");
            else openFechamentoDialog("pos", FECHAMENTO_POST_LINE);
            return;
          }
          if (doisDeTresActive()) { openFechamentoDialog("cinco"); return; }
          var temMare = fragmentProgress("fragmento_da_mare");
          var temBrasa = fragmentProgress("fragmento_da_brasa");
          var entregaBrann = S.quests.o_coracao_da_mina === "done";
          if (temMare && temBrasa && !entregaBrann) {
            openFechamentoDialog("ramo",
              "Você trouxe as duas pedras, Kael. Volte ao acampamento e conte a Brann que o Forjador caiu. Depois, traga os Fragmentos até mim.");
            return;
          }
          if (temMare && !temBrasa) {
            openFechamentoDialog("ramo", entregaBrann
              ? "Você trouxe o Fragmento da Maré, Kael. Traga também o Fragmento da Brasa. Brann pode orientar você nas Minas."
              : "Com o Fragmento da Maré em mãos, siga pela estrada das Minas. Brann montou um posto de resgate na entrada.");
            return;
          }
          if (temBrasa && !temMare) {
            openFechamentoDialog("ramo",
              "Você trouxe o Fragmento da Brasa, Kael. Falta o Fragmento da Maré. Procure Maren no Farol Partido.");
            return;
          }
          if (S.quests.o_coracao_da_mina === "done") {
            startDialog([
              { id: null, who: "Ancião Eldrin", text: "Brann mandou dizer que as forjas se apagaram. As famílias já foram avisadas." },
              { id: null, who: "Ancião Eldrin", text: "Guarde o Fragmento da Brasa com o da Maré, Kael. Ainda há pedras do Amanhecer por Aldenor." }
            ]);
          } else if (fragmentProgress("fragmento_da_brasa")) {
            startDialog([
              { id: null, who: "Ancião Eldrin", text: "O Fragmento da Brasa ainda está quente. Leve-o a Brann, no acampamento de resgate das Minas." }
            ]);
          } else if (fragmentProgress("fragmento_da_mare")) {
            startDialog([
              { id: null, who: "Ancião Eldrin", text: "Há fumaça saindo dos respiradouros sob a Fortaleza Negra." },
              { id: null, who: "Ancião Eldrin", text: "Com o Fragmento da Maré em mãos, siga pela estrada das Minas. Brann montou um posto de resgate na entrada." },
              { id: null, who: "Ancião Eldrin", text: "A estrada das Minas sai de Pedraverde ao sul, junto à forja do Borin — e também da entrada da Costa. Borin tem peças novas para preparar você." }
            ]);
          } else if (S.quests.o_farol_apagado === "active" || S.quests.a_rainha_do_farol === "active") {
            startDialog([
              { id: null, who: "Ancião Eldrin", text: "Maren viu uma luz na torre. Conte a ela o que aconteceu com a Lâmina do Amanhecer." }
            ]);
          } else {
            startDialog([
              { id: null, who: "Ancião Eldrin", text: "A estrada para a Costa está aberta. Procure Maren no Farol Partido." },
              { id: null, who: "Ancião Eldrin", text: (infoAtual ? infoAtual.quest + " " : "") + costaHint() + " Saia de Pedraverde pela estrada ao sul." }
            ]);
          }
          return;
        }
        if (!S.quest) {
          startDialog(["anciao.oferta.1", "anciao.oferta.2", "anciao.oferta.3", "anciao.oferta.4"], function (choice) {
            if (choice === "depois") {
              S.msg = "O Ancião Eldrin continua esperando no centro da vila. Fale com ele de novo quando estiver pronto — a missão não some.";
            }
            updateHUD(); renderPanel();
          });
        } else {
          startDialog(["anciao.lembrete.1"]);
        }
        return;
      }
      if (npc.id === "sibila") { // r178 + expansão 07: previsão e expedição
        var climaS = climaCampanha();
        guiaObs("ver_previsao");
        var escolhas = [{ id: "aceitar", label: "COMPRAR RUMOR (20 OURO)", effects: [] }];
        if (AldenorCore.climaExpedicaoDisponivel(climaS))
          escolhas.push({ id: "expedicao", label: "EXPEDIÇÃO NA CHUVA (SEM ESPERA)", effects: [] });
        if (AldenorCore.caramujoAtalhoDisponivel(S.bag, S.expansao.campanha.pistas))
          escolhas.push({ id: "atalho", label: "ATALHO DA TRILHA (OPCIONAL)", effects: [] });
        var pistasS = S.expansao.campanha.pistas; // expansão 25
        if (doisDeTresDone() && !pistasS.busca_concluida)
          escolhas.push({ id: "busca", label: pistasS.busca_iniciada
            ? "REVELAR TRAÇADO (CHUVA/CARVÃO/ESPIRAL)" : "ORDEM DE BUSCA — ESTRADA ABANDONADA", effects: [] });
        escolhas.push({ id: "depois", label: "DEPOIS", effects: [] });
        startDialog([
          { id: null, who: "Sibila, a cartógrafa",
            text: "Não vejo o caminho, Kael. Ouço onde ele pisa. " +
              AldenorCore.climaTexto(climaS, { lua: luaStatus().ativa }) +
              (AldenorCore.climaExpedicaoDisponivel(climaS)
                ? " A chuva anda fugindo da trilha — posso guiar uma expedição local agora, sem esperar o céu."
                : "") },
          { id: null, who: "Sibila, a cartógrafa",
            text: "Um rumor de região que você já conhece: 20 de ouro, marcado no seu minimapa. Quer que eu desenhe?",
            choices: escolhas }
        ], function (choice) {
          if (choice === "busca") { // expansão 25: convergência + traçado
            var pB = S.expansao.campanha.pistas;
            if (!pB.busca_iniciada) {
              var rI = AldenorCore.buscaIniciar(pB, { cap2Concluido: doisDeTresDone(),
                veterano: !(pB.maren_nevasca && pB.brann_selo_data) });
              S.msg = rI.texto;
            } else {
              var rT = AldenorCore.buscaRevelarTracado(pB, {
                chovendo: climaCampanha().atual === "chuva", copiaCarvao: true,
                temEspiral: bagCount("espiral_de_bronze") > 0 || bagCount("sinete_de_trilha") > 0 });
              S.msg = rT.ok ? rT.texto + " Siga o ◆ até o tubo do mensageiro." : rT.erro;
              guiaObs("seguir_busca");
            }
            scheduleAutosave(); updateHUD();
          }
          if (choice === "aceitar") { S.msg = comprarRumor(); updateHUD(); }
          if (choice === "atalho") { // expansão 08: atalho opcional, rota normal intacta
            S.px = 14; S.py = 6; S.dir = "up"; S.grace = 5; snapCamera();
            S.msg = "Sibila lê o sinete e a trilha se abre: você surge na estrada da floresta. O caminho normal continua lá, para quando quiser.";
            scheduleAutosave(); updateHUD();
          }
          if (choice === "expedicao") {
            AldenorCore.climaIniciarExpedicao(climaCampanha());
            S.msg = "Sibila guia você pela trilha molhada: chuva local, sem espera real. " +
              AldenorCore.climaTexto(climaCampanha(), {});
            scheduleAutosave(); updateHUD();
          }
          renderPanel();
        });
        return;
      }
      if (npc.id === "lia" && !S.bossDead && !S.expansao.campanha.pistas.lia_terra_seca) {
        S.expansao.campanha.pistas.lia_terra_seca = true; scheduleAutosave(); // expansão 25
        startDialog([{ id: null, who: "Lia, a aldeã",
          text: "Olha a plantação, Kael: choveu a noite toda e a terra continua seca, murcha. Por que a terra continua seca?" },
          { id: null, who: "Kael", text: "Algo drena Pedraverde. Vou perguntar a Eldrin." }]);
        return;
      }
      if (npc.id === "lia") { // expansão 19: reação à chuva conforme a Lâmina
        var falaChuva = AldenorCore.liaChuvaFala(!!S.bossDead,
          climaCampanha().atual === "chuva");
        if (falaChuva) { startDialog([{ id: null, who: "Lia, a aldeã",
          text: falaChuva.replace(/^Lia: /, "") }]); return; }
        if (S.quests.slimes === "none") {
          startDialog(celebrationPrefix(npc).concat(["lia.oferta.1", "lia.oferta.2"]), function (choice) {
            if (choice === "depois") S.msg = "A Lia continua na vila. Fale com ela de novo para aceitar a missão dos slimes quando quiser.";
            renderPanel();
          });
          return;
        }
        if (S.quests.slimes === "active") {
          if (S.qprog.slimes >= 4) startDialog(celebrationPrefix(npc).concat(["lia.entrega.1"]));
          else startDialog(celebrationPrefix(npc).concat(["lia.andamento.1"]));
          return;
        }
        startDialog(celebrationPrefix(npc).concat(["lia.feita.1"]));
        return;
      }
      if (npc.id === "mira" && ensureJornada().vizinhos.viz_mira !== "done" && S.quests.shrooms === "done") { if (vizinhoTalk(npc)) return; }
      if (npc.id === "mira" && bagCount("membrana_de_cristal") > 0) { // expansão 19
        startDialog([{ id: null, who: "Mira, a curandeira",
          text: "Membrana de Cristal! Eu a visto num frasco: a cura brilha como vidro molhado, mas cura o mesmo tanto — efeito visual, não força. Use a membrana na mochila." }],
          function () { S.hp = effMaxHp(); S.mp = effMaxMp(); sfx("heal");
            S.msg = "Mira restaurou seu HP e MP. O frasco de cristal é só brilho: cura inalterada.";
            renderPanel(); });
        return;
      }
      if (npc.id === "mira") {
        // Sequência por pré-condições: base (cura) + oferta/entrega/andamento.
        // A entrega (complete_shrooms) é efeito do próprio nó, idempotente.
        var hadShroomReward = S.quests.shrooms === "active" && S.qprog.shrooms >= 3;
        startDialog(celebrationPrefix(npc).concat(["mira.base.1", "mira.oferta.1", "mira.entrega.1", "mira.andamento.1"]), function (choice) {
          S.hp = effMaxHp(); S.mp = effMaxMp(); sfx("heal");
          heroFx("#A8C686", false, "DESCANSO"); //429 cura da Mira
          if (hadShroomReward) {
            // completeQuest já rodou como efeito do nó de entrega e pôs a
            // mensagem da recompensa; prepende a cura, como já era.
            S.msg = "Mira restaurou seu HP e MP. " + S.msg;
          } else if (choice === "aceitar") {
            S.msg = "Mira restaurou seu HP e MP. Missão secundária aceita: Cogumelos da lua — colete 3 cogumelos na floresta.";
          } else if (choice === "depois") {
            S.msg = "Mira restaurou todo o seu HP e MP. A missão dos cogumelos continua disponível: fale com ela de novo quando quiser.";
          } else {
            S.msg = "Mira restaurou todo o seu HP e MP. Você se sente pronto para outra jornada.";
          }
          updateHUD(); renderPanel();
        });
        return;
      }
      if (npc.id === "borin") { // expansão 08: Espiral→sinete / resgate pendente
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        var pendC = S.expansao.jogador.colecao.caramujo &&
          S.expansao.jogador.colecao.caramujo.pendente;
        if (pendC || bagCount("espiral_de_bronze") > 0) {
          startDialog([
            { id: null, who: "Borin, o ferreiro",
              text: pendC ? "Guardei sua Espiral de Bronze enquanto a mochila estava cheia. Quer resgatar?"
                : "Uma Espiral de Bronze! Posso fazer dela um sinete de trilha: Sibila revela um atalho opcional com ele." },
            { id: null, who: "Borin, o ferreiro", text: "O que manda?",
              choices: [
                { id: pendC ? "resgatar" : "sinete",
                  label: pendC ? "RESGATAR ESPIRAL" : "FORJAR SINETE DE TRILHA", effects: [] },
                { id: "loja", label: "VER A LOJA", effects: [] }] }
          ], function (choice) {
            if (choice === "resgatar") {
              var itemC = AldenorCore.caramujoResgatarPendente(S.expansao.jogador.colecao);
              if (itemC) { addBag(itemC, 1); S.msg = "Espiral de Bronze resgatada para a mochila."; }
              scheduleAutosave(); renderPanel();
            } else if (choice === "sinete") {
              var rS = AldenorCore.caramujoForjarSinete(S.bag, S.expansao.campanha.pistas);
              S.msg = rS.ok ? "Borin forjou o Sinete de Trilha. Mostre-o a Sibila para revelar o atalho opcional."
                : rS.erro;
              scheduleAutosave(); renderPanel();
            } else openShopIntro();
          });
          return;
        }
        openShopIntro(); return;
      }
    }


