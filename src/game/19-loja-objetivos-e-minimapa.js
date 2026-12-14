    /* ---------- Loja ---------- */
    function buy(item) {
      var bought = false;
      if (item === "pot") {
        if (S.gold < 15) { S.msg = "Ouro insuficiente para a poção (15). Derrote monstros na floresta para juntar mais."; }
        else if (!restorativeFits(1)) { S.msg = restorativeCapText() + " Nada foi cobrado."; }
        else { S.gold -= 15; S.potions++; bought = true; sfx("coin"); S.msg = "Você comprou 1 Poção (cura 16 de HP). Total: " + S.potions + "."; }
      }
      if (item === "ess") {
        if (S.gold < 12) { S.msg = "Ouro insuficiente para a essência (12)."; }
        else if (!restorativeFits(1)) { S.msg = restorativeCapText() + " Nada foi cobrado."; }
        else { S.gold -= 12; S.ess++; bought = true; sfx("coin"); S.msg = "Você comprou 1 Essência de Mana (restaura todo o MP). Total: " + S.ess + "."; }
      }
      if (item === "sword") {
        if (S.sword) { S.msg = "Você já empunha a Espada de Aço de Borin."; }
        else if (S.gold < 60) { S.msg = "A Espada de Aço custa 60 de ouro. Você tem " + S.gold + "."; }
        else { S.gold -= 60; S.sword = true; bought = true; S.atk += 3; sfx("coin"); S.msg = "Espada de Aço equipada! ATK +3 (agora " + effAtkDisp() + ")."; }
      }
      if (item === "armor") {
        if (S.armor) { S.msg = "Você já veste a Armadura de Couro Batido."; }
        else if (S.gold < 45) { S.msg = "A Armadura de Couro Batido custa 45 de ouro. Você tem " + S.gold + "."; }
        else { S.gold -= 45; S.armor = true; bought = true; S.def += 2; sfx("coin"); S.msg = "Armadura equipada! DEF +2 (agora " + effDefDisp() + ")."; }
      }
      updateHUD(); renderPanel(); pushToast(S.msg, bought ? null : "info");
      if (bought) scheduleAutosave(); // compra feita: grava com debounce, ainda na loja
    }


    /* ============================================================
       UI/UX OVERHAUL — objetivo resumido, toasts e MINIMAPA.
       O minimapa é derivado dos mapas/coordenadas reais (MAP/MAP2,
       NPCS, HOUSES, CHEST, CRYPT_DOOR, KING_POS, MUSHROOMS) com
       representação cartográfica medieval em pergaminho — não é o
       cenário em miniatura. Só mostra o que o jogador já conhece:
       moradores após falar (knownNpcs) ou quando são o objetivo,
       mausoléu após entrar na Cripta, baús após abertos, cogumelos
       com a missão da Mira ativa, Rei após entrar na Cripta.
       Inimigos aleatórios/ocultos nunca aparecem.
       ============================================================ */
    function objectiveTarget() {
      if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
        var inCor = S.mapId === CORACAO_MAP_ID;
        if (doisDeTresActive())
          return { map: MINAS_MAP_ID, x: 1, y: 9, label: "Dois de três: volte a Pedraverde e mostre os dois Fragmentos a Eldrin" };
        if (doisDeTresPending())
          return { map: "vila", x: 11, y: 16, label: "Resgate seu Bálsamo da Mina com Eldrin, em Pedraverde" };
        if (S.quests.o_coracao_da_mina === "active" && fragmentProgress("fragmento_da_brasa"))
          return { map: MINAS_MAP_ID, x: 3, y: 15, label: "Volte a Brann com o Fragmento da Brasa" };
        if (S.quests.o_coracao_da_mina === "active") {
          if (!costaMark("minas_golem_dos_trilhos"))
            return { map: CORACAO_MAP_ID, x: 12, y: 15, label: "O Coração da Mina: sala 02 — Golem de Cinza nos trilhos" };
          if (!costaMark("minas_cultista_da_chamine"))
            return { map: CORACAO_MAP_ID, x: 24, y: 15, label: "O Coração da Mina: sala 05 — Cultista e Golem nas chaminés" };
          if (!costaMark("minas_salamandra_do_canal"))
            return { map: CORACAO_MAP_ID, x: 24, y: 3, label: "O Coração da Mina: sala 07 — Salamandra no canal das escórias" };
          if (!costaMark("minas_golem_dos_moldes"))
            return { map: CORACAO_MAP_ID, x: 18, y: 3, label: "O Coração da Mina: sala 08 — Golem na câmara dos moldes" };
          return { map: CORACAO_MAP_ID, x: 5, y: 3, label: "O Coração da Mina: sala 10 — O Forjador Cego guarda o Fragmento da Brasa" };
        }
        if (S.quests.fumaca_nas_montanhas === "active" && costaMark("boca_do_poco_inspecionada"))
          return { map: MINAS_MAP_ID, x: 3, y: 15, label: "Entregue Fumaça nas montanhas a Brann" };
        if (S.quests.fumaca_nas_montanhas === "active") {
          if (!costaMark("minas_vigia_da_galeria"))
            return { map: MINAS_MAP_ID, x: 16, y: 6, label: "Fumaça nas montanhas: Morcego de Fumaça na galeria" };
          if (!costaMark("minas_salamandra_do_patio"))
            return { map: MINAS_MAP_ID, x: 23, y: 6, label: "Fumaça nas montanhas: Salamandra de Brasa no pátio" };
          if (!costaMark("minas_capataz_do_portao"))
            return { map: MINAS_MAP_ID, x: 26, y: 6, label: "Fumaça nas montanhas: Capataz Possuído no portão" };
          return { map: CORACAO_MAP_ID, x: 3, y: 14, label: "Abra o portão com a Chave da Mina e inspecione a boca do poço" };
        }
        if (S.quests.o_bau_do_capataz === "active" && costaMark("bau_do_capataz"))
          return { map: MINAS_MAP_ID, x: 3, y: 15, label: "Leve o baú do capataz a Brann" };
        if (S.quests.o_coracao_da_mina === "done")
          return { map: MINAS_MAP_ID, x: 1, y: 9, label: "Fragmento da Brasa recuperado — volte a Eldrin em Pedraverde" };
        if (S.quests.fumaca_nas_montanhas === "done")
          return { map: MINAS_MAP_ID, x: 3, y: 15, label: "Fale com Brann sobre O Coração da Mina" };
        return { map: MINAS_MAP_ID, x: 3, y: 15, label: "Procure Brann no acampamento de resgate, ao sul" };
      }
      if (S.mapId === COSTA_MAP_ID) {
        if (doisDeTresActive())
          return { map: COSTA_MAP_ID, x: 2, y: 18, label: "Dois de três: volte a Pedraverde e mostre os dois Fragmentos a Eldrin" };
        if (doisDeTresPending())
          return { map: "vila", x: 11, y: 16, label: "Resgate seu Bálsamo da Mina com Eldrin, em Pedraverde" };
        if (!costaMark("costa_entrada_brigao"))
          return { map: COSTA_MAP_ID, x: 10, y: 10, label: "Passe pelo Brigão do Naufrágio — ou prepare-se no acampamento" };
        if (S.quests.a_rainha_do_farol === "active" && costaMark("costa_rainha"))
          return { map: COSTA_MAP_ID, x: 24, y: 14, label: "Volte a Maren com o Fragmento da Maré" };
        if (S.quests.a_rainha_do_farol === "active")
          return { map: COSTA_MAP_ID, x: 27, y: 8, label: "Suba a escada e derrote a Harpia Rainha" };
        if (farolReady())
          return { map: COSTA_MAP_ID, x: 24, y: 14, label: "Entregue O farol apagado a Maren" };
        if (S.quests.o_farol_apagado === "active" && !farolCommonDone())
          return { map: COSTA_MAP_ID, x: costaMark("costa_ninho_destrocos") ? 18 : 16,
            y: costaMark("costa_ninho_destrocos") ? 3 : 11,
            label: "O farol apagado: limpe os ninhos dos destroços e das ruínas" };
        if (S.quests.o_farol_apagado === "active") {
          var nest = COSTA_ENCOUNTERS[classNestId()];
          return { map: COSTA_MAP_ID, x: nest.x, y: nest.y,
            label: CLASS_CEREMONY[S.player.class].questShort + " — incumbência de Maren" };
        }
        if (S.quests.a_rainha_do_farol === "done")
          return { map: COSTA_MAP_ID, x: 2, y: 18, label: "Fragmento da Maré recuperado — volte a Eldrin em Pedraverde" };
        if (S.quests.o_farol_apagado === "done")
          return { map: COSTA_MAP_ID, x: 24, y: 14, label: "Fale com Maren sobre a Rainha do farol" };
        return { map: COSTA_MAP_ID, x: 24, y: 14, label: "Procure Maren no Farol Partido, a leste" };
      }
      if (S.mapId === "cripta") {
        if (!S.kingDead) return { map: "cripta", x: KING_POS.x, y: KING_POS.y, label: "Rei Esqueleto ao norte · saída ao sul" };
        if (!S.cryptChestOpen) return { map: "cripta", x: CRYPT_CHEST.x, y: CRYPT_CHEST.y, label: "Baú da Cripta ao norte · saída ao sul" };
        return { map: "cripta", x: 15, y: 18, label: "Saída da Cripta ao sul" };
      }
      if (S.bossDead && !ceremonyDone())
        return { map: "vila", x: 11, y: 16, label: "Volte a Pedraverde e fale com Eldrin" };
      if (doisDeTresPending())
        return { map: "vila", x: 11, y: 16, label: "Resgate seu Bálsamo da Mina com Eldrin" };
      if (doisDeTresActive())
        return { map: "vila", x: 11, y: 16, label: "Dois de três: mostre os dois Fragmentos a Eldrin" };
      if (doisDeTresDone())
        return { map: "vila", x: 11, y: 16, label: FECHAMENTO_CARD_TITLE };
      if (S.bossDead && S.quests.o_coracao_da_mina === "done")
        return { map: "vila", x: 11, y: 16, label: "Conte a Eldrin que as forjas se apagaram" };
      if (S.bossDead && fragmentProgress("fragmento_da_mare"))
        return { map: "vila", x: 13, y: 18, label: "Minas de Brasa ao sul — procure Brann no acampamento de resgate" };
      if (S.bossDead)
        return { map: "vila", x: 5, y: 18,
          label: CLASS_CEREMONY[S.player.class].questShort + " · Costa do Naufrágio ao sul (Nv " + (S.lvl + 1) + ")" };
      if (!S.quest) return { map: "vila", x: 11, y: 16, label: "Fale com o Ancião Eldrin" };
      return { map: "vila", x: 15, y: 2, label: "Derrote Malachar — Fortaleza ao norte" };
    }
    function sideObjective() {
      // missão secundária pronta para entregar tem prioridade visual
      for (var i = 0; i < QUESTS.length; i++) {
        var q = QUESTS[i];
        if (S.quests[q.id] !== "active") continue;
        var prog = q.type === "shroom" ? S.qprog.shrooms : S.qprog[q.id];
        var giver = null;
        NPCS.forEach(function (n) { if (n.id === q.giver) giver = n; });
        if (prog >= q.target && giver)
          return { map: "vila", x: giver.x, y: giver.y, label: q.name + " — entregue a " + q.giverName, ready: true };
      }
      for (var j = 0; j < QUESTS.length; j++) {
        var q2 = QUESTS[j];
        if (S.quests[q2.id] !== "active") continue;
        var prog2 = q2.type === "shroom" ? S.qprog.shrooms : S.qprog[q2.id];
        if (q2.type === "shroom") {
          var best = null, bd = 1e9;
          MUSHROOMS.forEach(function (m, mi) {
            if (S.mushTaken[mi]) return;
            var d = Math.abs(m.x - S.px) + Math.abs(m.y - S.py);
            if (d < bd) { bd = d; best = m; }
          });
          if (best) return { map: "vila", x: best.x, y: best.y, label: q2.name + " " + prog2 + "/" + q2.target };
        }
        return { map: "vila", x: 11, y: 6, label: q2.name + " " + prog2 + "/" + q2.target + " — floresta" };
      }
      return null;
    }
    var lastObjQuest = null, lastObjBoss = null;
    function updateObjectiveChip() {
      if (!S) return;
      var t = objectiveTarget(), side = S.mapId === "vila" ? sideObjective() : null;
      var txt = document.getElementById("objectiveTxt");
      var sideEl = document.getElementById("objectiveSide");
      if (txt && txt.textContent !== t.label) txt.textContent = t.label;
      if (sideEl) {
        var sl = side ? "◇ " + side.label : "";
        if (sideEl.textContent !== sl) sideEl.textContent = sl;
        sideEl.hidden = !side;
      }
      if (lastObjQuest === false && S.quest) pushToast("◆ Missão aceita: A Lâmina do Amanhecer");
      if (lastObjBoss === false && S.bossDead) pushToast("◆ Capítulo I concluído: volte a Pedraverde e fale com Eldrin.");
      lastObjQuest = !!S.quest; lastObjBoss = !!S.bossDead;
      refreshObjectiveDetail();
    }
    /* Retrato de celular: apresentação própria (minimapa recolhido
       por padrão, objetivo em uma linha tocável, toasts máx. 2).
       Só apresentação — nenhuma regra lê isto. */
    var portraitMq = null;
    try { portraitMq = window.matchMedia("(max-width: 759px) and (orientation: portrait)"); } catch (e) {}
    var lastToastKey = "", lastToastAt = 0;
    function toastDup(text) {
      // Sem notificações duplicadas: mesma mensagem (ou outro
      // "bem-vindo de volta" do mesmo carregamento) em 6s é uma só.
      var key = /bem-vindo de volta/i.test(text) ? "welcome" : text;
      var now = Date.now();
      if (key === lastToastKey && now - lastToastAt < 6000) return true;
      lastToastKey = key; lastToastAt = now; return false;
    }
    function pushToast(text, kind) {
      var box = document.getElementById("toasts");
      if (!box || !text || toastDup(text)) return;
      if (isPortrait()) { portraitToast(text, kind); return; }
      while (box.children.length >= 3) box.removeChild(box.firstChild);
      var el = document.createElement("div");
      el.className = "toast-card" + (kind === "info" ? " info" : "");
      var span = document.createElement("span");
      span.className = "toast-txt";
      span.textContent = text;
      el.appendChild(span);
      box.appendChild(el);
      setTimeout(function () {
        el.classList.add("out");
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, prefReduceMotion ? 0 : 320);
      }, 3600);
    }
    var minimapState = { expanded: false, collapsed: false };
    var mapUserSet = false; // jogador já mexeu no minimapa: não recolher por ele
    var minimapTerrain = {}; // cache do terreno cartográfico por mapa
    var REGION_NAMES = { vila: "PEDRAVERDE", floresta: "FLORESTA", lago: "LAGO", fortaleza: "FORTALEZA NEGRA", cripta: "CRIPTA SOMBRIA", costa: "COSTA DO NAUFRÁGIO", minas: "MINAS DE BRASA", coracao: "CORAÇÃO DA MINA" };
    function buildMinimapTerrain(mapId) {
      var cv = document.createElement("canvas"); cv.width = 300; cv.height = 200;
      var g = cv.getContext("2d"), T = 10, map = mapById(mapId);
      g.fillStyle = mapId === "cripta" ? "#2B2438"
        : (mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) ? "#322e32" : "#D8C69E";
      g.fillRect(0, 0, 300, 200);
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
        var t = map[y][x], px = x * T, py = y * T, h = hash(x, y);
        if (mapId === COSTA_MAP_ID) {
          g.fillStyle = t === "W" ? "#7FA3B8" : t === "C" ? "#5B6B73" : t === "s" ? "#D8C69E"
            : t === "d" ? "#BFA87E" : t === "p" || t === "V" ? "#A9855A" : t === "r" ? "#8B9BA3" : "#BE9A68";
          g.fillRect(px, py, T, T);
          if (t === "W") { g.strokeStyle = "#A9C6D4"; g.lineWidth = 1;
            g.beginPath(); g.moveTo(px + 1, py + 3 + (h % 4)); g.lineTo(px + 6, py + 3 + (h % 4)); g.stroke(); }
          continue;
        }
        if (mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) {
          g.fillStyle = t === "C" ? "#282428" : t === "F" ? "#d66d33" : t === "o" ? "#B0622F"
            : t === "D" ? "#C9A66B" : t === "P" ? "#F2C063" : t === "u" ? "#89818a"
            : t === "n" ? "#6E5A4A" : "#585556";
          g.fillRect(px, py, T, T);
          if (t === "F" || t === "o") { g.fillStyle = "#F2C063"; g.fillRect(px + 3, py + 3, 4, 4); }
          continue;
        }
        if (mapId === "cripta") {
          g.fillStyle = t === "C" ? "#1D1828" : (h % 3 ? "#38304A" : "#332B44");
          g.fillRect(px, py, T, T);
          if (t === "C") { g.fillStyle = "#4A4066"; g.fillRect(px + 1, py + 1, 3, 3); }
          else if (h % 5 === 0) { g.fillStyle = "#463C5E"; g.fillRect(px + 4, py + 4, 2, 2); }
          continue;
        }
        if (t === "T") { // floresta: copas em tinta verde
          g.fillStyle = h % 2 ? "#C9B98F" : "#D2C096"; g.fillRect(px, py, T, T);
          g.fillStyle = h % 3 ? "#4E6B4F" : "#425E45";
          g.beginPath(); g.moveTo(px + 5, py + 1); g.lineTo(px + 9, py + 8); g.lineTo(px + 1, py + 8); g.closePath(); g.fill();
          g.fillStyle = "#5E4630"; g.fillRect(px + 4, py + 8, 2, 2);
        } else if (t === "W") { // lago
          g.fillStyle = "#7FA3B8"; g.fillRect(px, py, T, T);
          g.strokeStyle = "#A9C6D4"; g.lineWidth = 1;
          g.beginPath(); g.moveTo(px + 1, py + 3 + (h % 4)); g.lineTo(px + 6, py + 3 + (h % 4)); g.stroke();
        } else if (t === "f") { // grama alta
          g.fillStyle = "#B7BE8E"; g.fillRect(px, py, T, T);
          g.strokeStyle = "#7E8F5E"; g.beginPath();
          g.moveTo(px + 3, py + 8); g.lineTo(px + 3, py + 3);
          g.moveTo(px + 6, py + 8); g.lineTo(px + 7, py + 3); g.stroke();
        } else if (t === "#") { // caminho de terra
          g.fillStyle = "#BE9A68"; g.fillRect(px, py, T, T);
          if (h % 4 === 0) { g.fillStyle = "#A9855A"; g.fillRect(px + 3, py + 4, 3, 2); }
        } else if (t === "C") { // Fortaleza Negra
          g.fillStyle = "#5B5F6B"; g.fillRect(px, py, T, T);
          g.fillStyle = "#454954"; g.fillRect(px, py, T, 3); g.fillRect(px + 1, py + 5, 3, 3); g.fillRect(px + 6, py + 5, 3, 3);
        } else if (t === "G") { // portão
          g.fillStyle = "#3A3E48"; g.fillRect(px, py, T, T);
          g.fillStyle = "#C9A66B"; g.fillRect(px + 4, py + 1, 2, 8);
        } else {
          g.fillStyle = h % 3 ? "#D8C69E" : "#D0BC92"; g.fillRect(px, py, T, T);
          if (h % 7 === 0) { g.fillStyle = "#B9A678"; g.fillRect(px + 4, py + 5, 2, 1); }
        }
      }
      if (mapId === "vila") {
        HOUSES.forEach(function (hs) { // casas conhecidas da vila
          g.fillStyle = "#E4D6B2"; g.fillRect(hs.x * T + 1, hs.y * T + 6, 28, 13);
          g.fillStyle = hs.roof; g.beginPath();
          g.moveTo(hs.x * T, hs.y * T + 7); g.lineTo(hs.x * T + 15, hs.y * T); g.lineTo(hs.x * T + 30, hs.y * T + 7);
          g.closePath(); g.fill();
          g.strokeStyle = "#6B5636"; g.strokeRect(hs.x * T + 1.5, hs.y * T + 6.5, 27, 12);
        });
      }
      // moldura de carta antiga + rosa dos ventos discreta
      g.strokeStyle = "#8A6F3E"; g.lineWidth = 2; g.strokeRect(1, 1, 298, 198);
      g.fillStyle = "#6B5636"; g.font = "bold 9px Georgia, serif"; g.textAlign = "center";
      g.fillText("N", 290, 13);
      g.beginPath(); g.moveTo(290, 15); g.lineTo(293, 22); g.lineTo(287, 22); g.closePath(); g.fill();
      return cv;
    }
    function mapDiamond(g, cx, cy, r, fill, stroke) {
      g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy); g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.6; g.stroke(); }
    }
    var MINIMAP_ELS = null;
    function drawMinimap() {
      if (!S || minimapState.collapsed) return;
      if (!MINIMAP_ELS) {
        var cv0 = document.getElementById("minimap");
        if (!cv0 || !cv0.getContext) return;
        MINIMAP_ELS = { cv: cv0, g: cv0.getContext("2d"), ui: document.getElementById("gameUI") };
      }
      if (MINIMAP_ELS.ui && MINIMAP_ELS.ui.hidden) return;
      if (!minimapTerrain[S.mapId]) minimapTerrain[S.mapId] = buildMinimapTerrain(S.mapId);
      var g = MINIMAP_ELS.g, T = 10;
      g.clearRect(0, 0, 300, 200);
      g.drawImage(minimapTerrain[S.mapId], 0, 0);
      var pulse = prefReduceMotion ? 0 : Math.sin(tick / 9) * 1.6;
      function knownPoi(x, y, draw) { draw(x * T + 5, y * T + 5); }
      if (S.mapId === "vila") {
        if (S.visitedMaps && S.visitedMaps.cripta) // mausoléu só após descoberto
          knownPoi(CRYPT_DOOR.x, CRYPT_DOOR.y, function (cx, cy) {
            g.fillStyle = "#3A3348"; g.fillRect(cx - 5, cy - 4, 10, 9);
            g.strokeStyle = "#E9D9B6"; g.lineWidth = 1.4;
            g.beginPath(); g.moveTo(cx, cy - 3); g.lineTo(cx, cy + 3); g.moveTo(cx - 2.5, cy - 1); g.lineTo(cx + 2.5, cy - 1); g.stroke();
          });
        if (S.chestOpen) // baú escondido: só depois de aberto/descoberto
          knownPoi(CHEST.x, CHEST.y, function (cx, cy) {
            g.fillStyle = "#8A94A0"; g.fillRect(cx - 4, cy - 3, 8, 6);
            g.fillStyle = "#C9A66B"; g.fillRect(cx - 1, cy - 3, 2, 6);
          });
        if (S.quests.shrooms === "active")
          MUSHROOMS.forEach(function (m, mi) {
            if (S.mushTaken[mi]) return;
            knownPoi(m.x, m.y, function (cx, cy) {
              g.fillStyle = "#2E7D8A"; g.beginPath(); g.arc(cx, cy, 3.4, 0, Math.PI * 2); g.fill();
              g.strokeStyle = "#E9D9B6"; g.lineWidth = 1; g.stroke();
            });
          });
        var side = sideObjective();
        NPCS.forEach(function (n) {
          var isObj = (!S.quest && n.id === "anciao") || (side && side.ready && side.x === n.x && side.y === n.y);
          if (!(S.knownNpcs && S.knownNpcs[n.id]) && !isObj) return;
          knownPoi(n.x, n.y, function (cx, cy) {
            g.fillStyle = n.id === "anciao" ? "#C9A66B" : n.id === "mira" ? "#557653" : n.id === "borin" ? "#B0622F" : "#8D4145";
            g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#FFF6DE"; g.lineWidth = 1.4; g.stroke();
            g.fillStyle = "#FFF6DE"; g.font = "bold 6px Georgia, serif"; g.textAlign = "center";
            g.fillText(n.id === "mira" ? "+" : n.id === "borin" ? "⚒" : "•", cx, cy + 2);
          });
        });
        if (side && side.x !== null && !(side.ready))
          mapDiamond(g, side.x * T + 5, side.y * T + 5, 5, null, "#7A5C22");
      } else if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
        if (S.mapId === MINAS_MAP_ID)
          knownPoi(3, 15, function (cx, cy) { // Brann
            g.fillStyle = "#B0622F"; g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#FFF6DE"; g.lineWidth = 1.4; g.stroke();
            g.fillStyle = "#FFF6DE"; g.font = "bold 6px Georgia, serif"; g.textAlign = "center";
            g.fillText("•", cx, cy + 2);
          });
        knownPoi(S.mapId === MINAS_MAP_ID ? 27 : 1, S.mapId === MINAS_MAP_ID ? 6 : 17, function (cx, cy) {
          g.fillStyle = "#F2C063"; g.fillRect(cx - 3, cy - 3, 6, 6);
        });
      } else if (S.mapId === COSTA_MAP_ID) {
        COSTA_NPCS.forEach(function (n) {
          if (!(S.knownNpcs && S.knownNpcs[n.id])) return;
          knownPoi(n.x, n.y, function (cx, cy) {
            g.fillStyle = n.id === "maren" ? "#2E7D8A" : n.id === "tomas" ? "#B0622F" : "#E4D6B2";
            g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#FFF6DE"; g.lineWidth = 1.4; g.stroke();
            g.fillStyle = "#FFF6DE"; g.font = "bold 6px Georgia, serif"; g.textAlign = "center";
            g.fillText(n.id === "lucia" ? "+" : "•", cx, cy + 2);
          });
        });
        knownPoi(27, 8, function (cx, cy) { // Farol Partido
          g.fillStyle = "#E4D6B2"; g.fillRect(cx - 3, cy - 7, 6, 12);
          g.fillStyle = "#8D4145"; g.fillRect(cx - 3, cy - 2, 6, 3);
          g.fillStyle = "#F2C063"; g.fillRect(cx - 2, cy - 9, 4, 3);
        });
      } else {
        knownPoi(15, 18, function (cx, cy) { // escada de saída (conhecida ao entrar)
          g.fillStyle = "#C9A66B"; g.fillRect(cx - 4, cy - 4, 8, 2); g.fillRect(cx - 4, cy - 1, 8, 2); g.fillRect(cx - 4, cy + 2, 8, 2);
        });
        if (!S.kingDead)
          knownPoi(KING_POS.x, KING_POS.y, function (cx, cy) {
            g.fillStyle = "#7A5AA8"; g.beginPath(); g.arc(cx, cy, 4.4, 0, Math.PI * 2); g.fill();
            g.strokeStyle = "#E9D9B6"; g.lineWidth = 1.3; g.stroke();
            g.fillStyle = "#F2C063"; g.fillRect(cx - 3, cy - 7, 6, 2.4);
          });
        if (S.cryptChestOpen)
          knownPoi(CRYPT_CHEST.x, CRYPT_CHEST.y, function (cx, cy) {
            g.fillStyle = "#8A94A0"; g.fillRect(cx - 4, cy - 3, 8, 6);
            g.fillStyle = "#C9A66B"; g.fillRect(cx - 1, cy - 3, 2, 6);
          });
      }
      var obj = objectiveTarget();
      if (obj.map === S.mapId && obj.x !== null)
        mapDiamond(g, obj.x * T + 5, obj.y * T + 5, 6.5 + pulse, "#F2C063", "#5E4512");
      // jogador: seta na direção real + anel
      var px = S.px * T + 5, py = S.py * T + 5;
      var ang = S.dir === "up" ? -Math.PI / 2 : S.dir === "down" ? Math.PI / 2 : S.dir === "left" ? Math.PI : 0;
      g.strokeStyle = "rgba(255,246,222,.9)"; g.lineWidth = 1.6;
      g.beginPath(); g.arc(px, py, 6.5, 0, Math.PI * 2); g.stroke();
      g.save(); g.translate(px, py); g.rotate(ang);
      g.fillStyle = "#FFF6DE"; g.strokeStyle = "#17212B"; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -4); g.lineTo(-2, 0); g.lineTo(-4, 4); g.closePath();
      g.fill(); g.stroke(); g.restore();
      // coop ?coop=1: marcador do parceiro + ping (no-op sem flag)
      if (window.__ALDENOR_COOP__) window.__ALDENOR_COOP__.drawMinimapMarker(g, T);
      var region = REGION_NAMES[regionAtHero()] || "PEDRAVERDE";
      var rel = document.getElementById("minimapRegion");
      if (rel && rel.textContent !== region) rel.textContent = region;
    }
    try {
      window.__ALDENOR_MINIMAP__ = {
        draw: drawMinimap, target: objectiveTarget, side: sideObjective, state: minimapState,
        player: function () { return { x: S.px, y: S.py, map: S.mapId, dir: S.dir }; }
      };
    } catch (e) {}

