    /* Casas de Pedraverde: pedra quente, madeira, telhado de
       terracota, chaminé com fumaça, janelas que acendem ao
       entardecer, floreiras, bandeira e a forja do Borin. */
    /* r156: cor do telhado é fonte única (h.roof) — mundo e minimapa iguais */
    /* r156 (leva74-4): torre partida do Farol na plataforma —
       pedra em faixas, topo quebrado, lanterna (fonte da r154).
       Não tapa caminho/colisão: desenho sobre a escada existente. */
    function drawFarolTower(px, py) {
      var top = py - 44;
      ctx.fillStyle = "#6E7A82"; ctx.fillRect(px + 3, top + 10, 10, 34);
      ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 3, top + 18, 10, 5);
      ctx.fillRect(px + 3, top + 30, 10, 5);
      ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 3, top + 24, 10, 3);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(px + 11, top + 10, 2, 34);
      ctx.fillStyle = "#4B5860"; // topo partido (degraus irregulares)
      ctx.fillRect(px + 3, top + 8, 4, 3); ctx.fillRect(px + 7, top + 6, 3, 5);
      ctx.fillRect(px + 10, top + 9, 3, 2);
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 6, top + 13, 4, 5); // janela
      ctx.fillStyle = darknessAt().a > 0.05 ? "#F2C063" : "#5D6E76";
      ctx.fillRect(px + 7, top + 14, 2, 3);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, top + 2, 2, 4); // lanterna
      ctx.fillStyle = "#FFF3C4"; ctx.fillRect(px + 7, top + 3, 2, 2);
      /* r161 feixe girando soft (pixelfx: cone de luz, rampa âmbar,
         alfa baixo — não clareia a noite; parado c/ Reduzir Movimento) */
      if (!prefReduceMotion && typeof mareBaixa === "function" && mareBaixa().ativa) {
        ctx.fillStyle = "rgba(233,217,182,0.85)"; // r165 gaivotas (silhueta)
        for (var gi = 0; gi < 3; gi++) {
          var gx = px - 70 + ((Date.now() / 60 + gi * 53) % 150);
          var gy = top - 6 + gi * 7 + Math.round(Math.sin(Date.now() / 400 + gi) * 2);
          ctx.fillRect(gx, gy, 5, 1); ctx.fillRect(gx + 2, gy - 1, 1, 1);
        }
      }
      if (darknessAt().a > 0.05 && !prefReduceFlash) {
        var ang = prefReduceMotion ? -0.6 : (Date.now() / 9000) % (Math.PI * 2);
        ctx.save(); ctx.translate(px + 8, top + 4); ctx.rotate(ang);
        var grad = ctx.createLinearGradient(0, 0, 90, 0);
        grad.addColorStop(0, "rgba(255,220,150,0.20)");
        grad.addColorStop(1, "rgba(255,220,150,0)");
        ctx.fillStyle = grad; ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(90, -13); ctx.lineTo(90, 13); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    function drawHouse(h, staticOnly) {
      var px = h.x * TILE, py = h.y * TILE;
      var idx = HOUSES.indexOf(h);
      var roof = h.roof;
      var dark = darknessAt().a;
      drawGroundShadow(px + 24, py + 33, 46);
      // parede de enxaimel sobre base de pedra quente
      ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 1, py + 16, 46, 16);
      ctx.fillStyle = "#D8C69E"; ctx.fillRect(px + 1, py + 26, 46, 6);
      ctx.fillStyle = "#8A7A5E"; ctx.fillRect(px + 1, py + 30, 46, 2);
      ctx.fillStyle = "#6E5F47";
      ctx.fillRect(px + 6, py + 30, 1, 2); ctx.fillRect(px + 18, py + 30, 1, 2); ctx.fillRect(px + 32, py + 30, 1, 2);
      ctx.fillStyle = "#8A6B42";
      ctx.fillRect(px + 1, py + 16, 3, 16); ctx.fillRect(px + 44, py + 16, 3, 16);
      ctx.fillRect(px + 15, py + 16, 2, 14); ctx.fillRect(px + 31, py + 16, 2, 14);
      ctx.fillRect(px + 1, py + 16, 46, 2);
      ctx.fillRect(px + 4, py + 25, 11, 2); ctx.fillRect(px + 33, py + 25, 11, 2);
      // telhado de terracota em degraus com fileiras de telha
      ctx.fillStyle = roof;
      ctx.fillRect(px + 7, py + 1, 34, 5); ctx.fillRect(px + 4, py + 6, 40, 5); ctx.fillRect(px + 1, py + 11, 46, 5);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      for (var tx = 0; tx < 9; tx++) {
        ctx.fillRect(px + 9 + tx * 4, py + 1, 1, 5);
        ctx.fillRect(px + 6 + tx * 4, py + 6, 1, 5);
        ctx.fillRect(px + 3 + tx * 5, py + 11, 1, 5);
      }
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(px + 7, py + 5, 34, 1); ctx.fillRect(px + 4, py + 10, 40, 1); ctx.fillRect(px + 1, py + 15, 46, 1);
      ctx.fillStyle = "rgba(255,235,200,0.35)";
      ctx.fillRect(px + 7, py + 1, 34, 1); ctx.fillRect(px + 4, py + 6, 40, 1);
      ctx.fillStyle = "#7A3B28"; ctx.fillRect(px + 6, py, 36, 2); // cumeeira
      // chaminé de pedra (a fumaça nasce daqui, nas partículas)
      ctx.fillStyle = "#8A7A5E"; ctx.fillRect(px + 35, py - 3, 6, 8);
      ctx.fillStyle = "#6E5F47"; ctx.fillRect(px + 34, py - 4, 8, 2);
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 36, py - 4, 4, 1);
      if (idx === 0) { // bandeira da vila no mastro (pano é overlay animado)
        ctx.fillStyle = "#38291A"; ctx.fillRect(px + 4, py - 7, 1, 9);
        if (!staticOnly) drawHouseFlag(px, py);
      }
      // porta de tábuas com arco, maçaneta dourada e degrau de pedra
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 19, py + 19, 10, 13);
      ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 20, py + 20, 8, 12);
      ctx.fillStyle = "#4A2E14";
      ctx.fillRect(px + 22, py + 20, 1, 12); ctx.fillRect(px + 25, py + 20, 1, 12);
      ctx.fillRect(px + 20, py + 24, 8, 1);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 26, py + 26, 2, 2);
      ctx.fillStyle = "#8B95A5"; ctx.fillRect(px + 18, py + 31, 12, 2);
      // janelas: vidro claro de dia, luz quente à noite + floreiras
      var glass = dark > 0.05 ? "#F2C063" : "#B9D6E8";
      [[6], [37]].forEach(function (w) {
        var wx = px + w[0];
        ctx.fillStyle = "#38291A"; ctx.fillRect(wx - 1, py + 20, 7, 7);
        ctx.fillStyle = glass; ctx.fillRect(wx, py + 21, 5, 5);
        if (dark > 0.05) { ctx.fillStyle = "#FFF3C4"; ctx.fillRect(wx + 1, py + 22, 2, 2); }
        ctx.fillStyle = "#38291A"; ctx.fillRect(wx + 2, py + 21, 1, 5); ctx.fillRect(wx, py + 23, 5, 1);
        ctx.fillStyle = roof; ctx.fillRect(wx - 3, py + 20, 2, 7); ctx.fillRect(wx + 6, py + 20, 2, 7);
        ctx.fillStyle = "#5A3A1A"; ctx.fillRect(wx - 1, py + 27, 7, 2);
        ctx.fillStyle = "#8D4145"; ctx.fillRect(wx, py + 26, 2, 1); ctx.fillRect(wx + 3, py + 26, 2, 1);
        ctx.fillStyle = "#557653"; ctx.fillRect(wx + 1, py + 27, 3, 1);
      });
      if (idx === 1) { // assinatura da casa do meio: janela redonda + trepadeira
        ctx.fillStyle = "#38291A"; ctx.fillRect(px + 21, py + 8, 6, 6);
        ctx.fillStyle = dark > 0.05 ? "#F2C063" : "#B9D6E8"; ctx.fillRect(px + 22, py + 9, 4, 4);
        ctx.fillStyle = "#557653";
        ctx.fillRect(px + 2, py + 16, 2, 10); ctx.fillRect(px + 4, py + 19, 2, 4);
        ctx.fillRect(px + 1, py + 22, 2, 3); ctx.fillStyle = "#8D4145";
        ctx.fillRect(px + 3, py + 18, 1, 1); ctx.fillRect(px + 2, py + 24, 1, 1);
      }
      if (h.shop) { // forja: toldo, placa da bigorna e brilho do fogo
        ctx.fillStyle = "#5E2A2E"; ctx.fillRect(px + 14, py + 17, 20, 3);
        ctx.fillStyle = "#E9D9B6";
        for (var aw = 0; aw < 5; aw++) ctx.fillRect(px + 16 + aw * 4, py + 17, 2, 3);
        ctx.fillStyle = "#38291A"; ctx.fillRect(px + 36, py + 11, 2, 3);
        ctx.fillRect(px + 32, py + 14, 11, 8);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 34, py + 16, 7, 2); ctx.fillRect(px + 36, py + 18, 3, 2);
        if (!staticOnly) drawForgeGlow(px, py);
      }
    }
    function drawHouseFlag(px, py) {
      var wave = prefReduceMotion ? 0 : (tick >> 4) % 2;
      ctx.fillStyle = "#8D4145";
      ctx.fillRect(px + 5, py - 7 + wave, 8, 4);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 8, py - 6 + wave, 2, 2);
    }
    function drawForgeGlow(px, py) {
      ctx.globalAlpha = (prefReduceFlash || (prefPixelLight && prefReduceMotion))
        ? 0.75 : 0.55 + 0.35 * Math.abs(Math.sin(tick / 9));
      ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 21, py + 21, 6, 4);
      ctx.globalAlpha = 1;
    }


    /* Objetos de cenário (decoração; a colisão continua da grade) */
    function drawChest() {
      var px = CHEST.x * TILE, py = CHEST.y * TILE;
      drawGroundShadow(px + 8, py + 15, 13);
      ctx.fillStyle = "#7A4A21"; ctx.fillRect(px + 2, py + 7, 12, 7);
      ctx.fillStyle = "#96602C"; ctx.fillRect(px + 2, py + (S.chestOpen ? 3 : 5), 12, 4);
      ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 2, py + 10, 12, 1);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 5, 2, 9); ctx.fillRect(px + 2, py + 7, 1, 7); ctx.fillRect(px + 13, py + 7, 1, 7);
      ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 7, py + 8, 2, 3);
      if (S.chestOpen) { ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 5, py + 4, 6, 2); }
    }
    function drawMausoleum(staticOnly) {
      var px = CRYPT_DOOR.x * TILE, py = CRYPT_DOOR.y * TILE;
      drawGroundShadow(px + 8, py + 16, 15);
      ctx.fillStyle = "#454261"; ctx.fillRect(px, py + 2, 16, 14);
      ctx.fillStyle = "#55507A"; ctx.fillRect(px + 1, py, 14, 3); ctx.fillRect(px, py + 2, 16, 1);
      ctx.fillStyle = "#35324E"; ctx.fillRect(px + 1, py + 8, 3, 1); ctx.fillRect(px + 12, py + 11, 3, 1);
      ctx.fillStyle = "#4E6E4B"; ctx.fillRect(px + 11, py + 13, 4, 3); // musgo
      // porta escura com moldura, argola dourada e fresta violeta
      ctx.fillStyle = "#2A2840"; ctx.fillRect(px + 4, py + 5, 8, 11);
      ctx.fillStyle = "#14121F"; ctx.fillRect(px + 5, py + 6, 6, 10);
      if (!staticOnly) {
        ctx.globalAlpha = prefReduceFlash ? 0.6 : 0.4 + 0.35 * Math.abs(Math.sin(tick / 24));
        ctx.fillStyle = "#B7A6D9"; ctx.fillRect(px + 7, py + 6, 1, 10);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 3, 2, 2); ctx.fillRect(px + 9, py + 10, 2, 2);
      ctx.fillStyle = "#8B95A5"; ctx.fillRect(px + 3, py + 15, 10, 1);
      // lamparina ao lado da porta
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 14, py + 6, 1, 6);
      if (!staticOnly) drawFlame(px + 14, py + 6, false);
    }
    function drawMushroom(m, staticOnly) {
      var px = m.x * TILE, py = m.y * TILE;
      drawGroundShadow(px + 8, py + 15, 10);
      ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 7, py + 10, 3, 4);
      ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 4, py + 6, 9, 4);
      ctx.fillStyle = "#A34A50"; ctx.fillRect(px + 5, py + 6, 5, 1);
      ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 6, py + 7, 2, 2); ctx.fillRect(px + 10, py + 8, 1, 1);
      if (!staticOnly) {
        var glow = prefReduceFlash ? 0.7 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 16 + m.x));
        ctx.globalAlpha = glow;
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 8, py + 3, 1, 1);
        ctx.fillRect(px + 5, py + 4, 1, 1); ctx.fillRect(px + 11, py + 4, 1, 1);
        ctx.globalAlpha = 1;
      }
    }
    function drawCryptChest() {
      var px = CRYPT_CHEST.x * TILE, py = CRYPT_CHEST.y * TILE;
      drawGroundShadow(px + 8, py + 15, 13);
      ctx.fillStyle = "#4A3421"; ctx.fillRect(px + 2, py + 7, 12, 7);
      ctx.fillStyle = "#6B4A2C"; ctx.fillRect(px + 2, py + (S.cryptChestOpen ? 3 : 5), 12, 4);
      ctx.fillStyle = "#C9971C"; ctx.fillRect(px + 7, py + 5, 2, 9);
      ctx.fillStyle = "#B7A6D9"; ctx.fillRect(px + 7, py + 8, 2, 2); // gema violeta
      if (S.cryptChestOpen) { ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 5, py + 4, 6, 2); }
    }
    function drawWell(x, y, staticOnly) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 16, 14);
      ctx.fillStyle = "#8A7A5E"; ctx.fillRect(px + 2, py + 10, 12, 5);
      ctx.fillStyle = "#6E5F47"; ctx.fillRect(px + 2, py + 12, 12, 1); ctx.fillRect(px + 6, py + 10, 1, 5); ctx.fillRect(px + 10, py + 10, 1, 5);
      ctx.fillStyle = "#1A4250"; ctx.fillRect(px + 4, py + 10, 8, 2); // água lá embaixo
      ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 2, py + 3, 2, 8); ctx.fillRect(px + 12, py + 3, 2, 8);
      ctx.fillStyle = "#A85B3F"; ctx.fillRect(px, py + 1, 16, 3);
      ctx.fillStyle = "#7A3B28"; ctx.fillRect(px, py + 3, 16, 1);
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 7, py + 4, 1, 4);
      ctx.fillStyle = "#96602C"; ctx.fillRect(px + 5, py + 8, 5, 3); // balde
      if (!staticOnly) drawFlame(px + 14, py + 6, false); // lamparina do poço
    }
    function drawSignpost(x, y) {
      var px = x * TILE, py = y * TILE;
      ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 1, py + 5, 2, 10);
      ctx.fillStyle = "#96602C"; ctx.fillRect(px, py + 4, 9, 3); ctx.fillRect(px - 1, py + 8, 8, 3);
      ctx.fillStyle = "#38291A"; ctx.fillRect(px + 2, py + 5, 5, 1); ctx.fillRect(px + 1, py + 9, 4, 1);
    }
    function drawBarrels(x, y) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 16, 14);
      ctx.fillStyle = "#96602C"; ctx.fillRect(px + 1, py + 7, 7, 8);
      ctx.fillStyle = "#7A4A21"; ctx.fillRect(px + 1, py + 9, 7, 1); ctx.fillRect(px + 1, py + 13, 7, 1);
      ctx.fillStyle = "#B07A3E"; ctx.fillRect(px + 8, py + 9, 7, 6);
      ctx.fillStyle = "#7A4A21"; ctx.fillRect(px + 8, py + 11, 7, 1);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 9, py + 6, 5, 3); // caixa
    }
    function drawAnvil(x, y) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 16, 12);
      ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 4, py + 12, 8, 3); // cepo
      ctx.fillStyle = "#59616E"; ctx.fillRect(px + 3, py + 8, 10, 3);
      ctx.fillStyle = "#8B95A5"; ctx.fillRect(px + 3, py + 8, 10, 1); ctx.fillRect(px + 12, py + 9, 3, 2);
      ctx.fillStyle = "#3E5468"; ctx.fillRect(px + 6, py + 11, 4, 1);
    }
    function drawGarden(x, y) {
      var px = x * TILE, py = y * TILE;
      ctx.fillStyle = "#5A4230"; ctx.fillRect(px + 1, py + 3, 14, 11);
      ctx.fillStyle = "#4A3421";
      ctx.fillRect(px + 1, py + 6, 14, 1); ctx.fillRect(px + 1, py + 10, 14, 1);
      ctx.fillStyle = "#6B8A63";
      for (var i = 0; i < 4; i++) {
        ctx.fillRect(px + 3 + i * 3, py + 4, 2, 2);
        ctx.fillRect(px + 3 + i * 3, py + 8, 2, 2);
        ctx.fillRect(px + 3 + i * 3, py + 12, 2, 1);
      }
      ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 6, py + 8, 1, 1); ctx.fillRect(px + 12, py + 4, 1, 1);
    }
    function drawFence(x, y, side) {
      var px = x * TILE, py = y * TILE;
      ctx.fillStyle = "#8A6B42";
      if (side === "r" || side === "l") {
        var fx = side === "r" ? px + 14 : px;
        ctx.fillRect(fx, py + 6, 2, 9);
        ctx.fillRect(fx - (side === "r" ? 1 : 0), py + 8, 3, 2);
        ctx.fillRect(fx - (side === "r" ? 1 : 0), py + 12, 3, 2);
      } else {
        var fy = side === "b" ? py + 13 : py + 2;
        ctx.fillRect(px + 1, fy, 2, 7); ctx.fillRect(px + 13, fy, 2, 7);
        ctx.fillRect(px + 1, fy + 2, 14, 2); ctx.fillRect(px + 1, fy + 5, 14, 2);
      }
    }
    function drawReeds(x, y) {
      var px = x * TILE, py = y * TILE;
      ctx.fillStyle = "#4E8577";
      for (var i = 0; i < 4; i++) {
        var rx = px + 3 + i * 3 + Math.floor(hash2(x, y, i) * 2);
        ctx.fillRect(rx, py + 6 + (i % 2), 1, 9);
      }
      ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 6, py + 4, 2, 4); ctx.fillRect(px + 11, py + 5, 2, 4);
    }
    function drawRock(x, y) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 15, 11);
      ctx.fillStyle = "#59616E"; ctx.fillRect(px + 3, py + 9, 10, 5);
      ctx.fillStyle = "#8B95A5"; ctx.fillRect(px + 4, py + 7, 7, 3);
      ctx.fillStyle = "#454E59"; ctx.fillRect(px + 3, py + 12, 10, 2);
      if (hash2(x, y, 9) > 0.6) { ctx.fillStyle = "#557653"; ctx.fillRect(px + 5, py + 7, 3, 1); }
    }
    function drawBush(x, y) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 15, 12);
      ctx.fillStyle = "#2E4429"; ctx.fillRect(px + 2, py + 8, 12, 6);
      ctx.fillStyle = "#3E5C3B"; ctx.fillRect(px + 3, py + 6, 10, 5);
      ctx.fillStyle = "#557653"; ctx.fillRect(px + 4, py + 7, 4, 2); ctx.fillRect(px + 10, py + 8, 3, 2);
      if (hash2(x, y, 8) > 0.55) { ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 6, py + 9, 1, 1); ctx.fillRect(px + 11, py + 10, 1, 1); }
    }
    function drawLog(x, y) {
      var px = x * TILE, py = y * TILE;
      drawGroundShadow(px + 8, py + 15, 13);
      ctx.fillStyle = "#6B4423"; ctx.fillRect(px + 2, py + 10, 12, 4);
      ctx.fillStyle = "#8A6B42"; ctx.fillRect(px + 2, py + 10, 12, 1);
      ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 2, py + 10, 2, 4);
      ctx.fillStyle = "#557653"; ctx.fillRect(px + 8, py + 9, 4, 1);
    }
    /* Props fixos de Pedraverde (decoração; tiles continuam livres) */
    var VILLAGE_PROPS = [
      { x: 10, y: 14, kind: "well" },
      { x: 13, y: 12, kind: "sign" },
      { x: 20, y: 12, kind: "sign" },
      { x: 14, y: 14, kind: "barrels" },
      { x: 18, y: 17, kind: "barrels" },
      { x: 17, y: 17, kind: "anvil" },
      { x: 19, y: 16, kind: "memorial" }, // r177 pedra+flores soft
      { x: 5, y: 15, kind: "garden" },
      { x: 6, y: 15, kind: "garden" },
      { x: 19, y: 16, kind: "garden" },
      { x: 20, y: 16, kind: "garden" }
    ];


    /* ============================================================
       CAMINHADA COM PESO (só apresentação)
       A posição lógica continua mudando de tile em tile na mesma
       cadência (188 ms/passo, r142), com a mesma colisão/encontros/RNG.
       O que muda é o desenho: o sprite desliza de forma contínua
       do tile anterior ao atual em ~210 ms (168/0,8, r142) com easing quase
       linear (velocidade legível de caminhada, sem o salto inicial
       do ease-out antigo, que fazia 87% do caminho em 62 ms e
       lia como teleporte), pouso com squash leve, e o chão
       responde — poeira e pegada por terreno, grama/vegetação
       dobrando na passagem. A câmera NÃO balança no passo: segue
       a posição visual interpolada, estável (o bob de câmera
       antigo tremia a tela inteira a cada passo). Pools com teto
       reutilizável; "Reduzir movimento" desliga tudo isto e
       volta ao passo instantâneo.
       ============================================================ */
    function terrainKind(x, y) {
      if (S.mapId === "cripta" || S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) return "pedra";
      var t = tileAt(x, y);
      if (t === "#") return "terra";
      if (t === "f") return "grama";
      var b = biomeAt(x, y);
      if (b === "fortaleza") return "pedra";
      if (b === "lago" || b === "costa") return "areia"; // r134: areia/água rasa da Costa
      for (var i = 0; i < VILLAGE_PROPS.length; i++)
        if (VILLAGE_PROPS[i].x === x && VILLAGE_PROPS[i].y === y) return "madeira";
      return "grama";
    }
    var WALK = {
      active: false, fromX: 0, fromY: 0, toX: 0, toY: 0, start: 0, dur: 210, // r142: deslize acompanha a cadência, sem patinar
      mapId: null, foot: 0, prints: [], dust: [], rustles: [],
      printPool: [], dustPool: [], rustlePool: []
    };
    var WALK_VIS = { x: 0, y: 0, t: 1 };
    var WALK_DUST_COLOR = { terra: "#C9A66B", areia: "#D8C69E", grama: "#93A478", pedra: "#9FB4C7", madeira: "#B07A3E" };
    var WALK_PRINT_COLOR = { terra: "90,64,32", areia: "120,96,58", grama: "28,46,26", pedra: "205,220,235", madeira: "70,45,20" };
    function walkVisualTile(now) {
      if (!WALK.active || prefReduceMotion || WALK.mapId !== S.mapId ||
          WALK.toX !== S.px || WALK.toY !== S.py) {
        WALK_VIS.x = S.px; WALK_VIS.y = S.py; WALK_VIS.t = 1;
        return WALK_VIS;
      }
      var t = (now - WALK.start) / WALK.dur;
      if (t >= 1) { WALK_VIS.x = WALK.toX; WALK_VIS.y = WALK.toY; WALK_VIS.t = 1; return WALK_VIS; }
      /* Easing quase linear com pontas suaves (75% linear + 25%
         smoothstep): a velocidade varia só entre 0,75× e 1,13× a
         média, então passos encadeados viram um deslize contínuo
         sem saltos nem pausas entre tiles. */
      var e = 0.75 * t + 0.25 * t * t * (3 - 2 * t);
      WALK_VIS.x = WALK.fromX + (WALK.toX - WALK.fromX) * e;
      WALK_VIS.y = WALK.fromY + (WALK.toY - WALK.fromY) * e;
      WALK_VIS.t = t;
      return WALK_VIS;
    }
    function walkSquash(now) { // >0 amassa ao pousar, <0 estica no meio do passo (leve)
      if (!WALK.active || prefReduceMotion) return 0;
      var el = now - WALK.start;
      if (el < WALK.dur) return -0.02 * Math.sin(Math.PI * el / WALK.dur);
      var lt = (el - WALK.dur) / 90;
      if (lt >= 1) return 0;
      return 0.045 * Math.sin(Math.PI * lt) * (1 - lt * 0.35);
    }
    /* Sem bob de câmera no passo: balançar a câmera a cada tile
       tremia a tela inteira. O peso fica no sprite e no chão. */
    function walkOnStep(fx, fy, tx, ty, dx, dy) {
      if (prefReduceMotion) { WALK.active = false; return; }
      var now = performance.now();
      var cur = walkVisualTile(now);
      WALK.fromX = cur.x; WALK.fromY = cur.y;
      WALK.toX = tx; WALK.toY = ty; WALK.start = now;
      WALK.active = true; WALK.mapId = S.mapId;
      WALK.foot ^= 1;
      walkDirX = dx; walkDirY = dy; lastWalkStepAt = now;
      var kind = terrainKind(tx, ty);
      var cx = tx * TILE + 8, footY = (ty + 1) * TILE;
      // pegada discreta, alternando o pé perpendicular ao rumo
      if (WALK.prints.length < 36) {
        var pr = WALK.printPool.pop() || {};
        pr.x = cx - dx * 2 + (dy !== 0 ? (WALK.foot ? 2.6 : -2.6) : 0);
        pr.y = footY - 2 - dy * 2 + (dx !== 0 ? (WALK.foot ? 1.6 : -1.6) : 0);
        pr.ang = Math.atan2(dy, dx); pr.kind = kind; pr.born = now;
        WALK.prints.push(pr);
      }
      // poeira do pouso, cor e quantidade por terreno
      var nDust = kind === "terra" || kind === "areia" ? 5 : kind === "grama" ? 3 : 2;
      if (lowQuality()) nDust = Math.ceil(nDust / 2);
      for (var i = 0; i < nDust && WALK.dust.length < 42; i++) {
        var du = WALK.dustPool.pop() || {};
        du.x = cx + (vrnd() - 0.5) * 7; du.y = footY - 1 - vrnd() * 2;
        du.vx = -dx * (0.25 + vrnd() * 0.4) + (vrnd() - 0.5) * 0.35;
        du.vy = -0.12 - vrnd() * 0.3;
        du.born = now; du.life = 280 + vrnd() * 220;
        du.color = WALK_DUST_COLOR[kind];
        WALK.dust.push(du);
      }
      // grama/vegetação dobrando na passagem (tile novo e anterior)
      if (kind === "grama" && WALK.rustles.length < 20) {
        var ru = WALK.rustlePool.pop() || {};
        ru.x = tx; ru.y = ty; ru.dx = dx; ru.dy = dy; ru.born = now;
        WALK.rustles.push(ru);
        if (terrainKind(fx, fy) === "grama" && WALK.rustles.length < 20) {
          var ru2 = WALK.rustlePool.pop() || {};
          ru2.x = fx; ru2.y = fy; ru2.dx = dx; ru2.dy = dy; ru2.born = now;
          WALK.rustles.push(ru2);
        }
      }
    }
    /* Pegadas + grama reagindo: sob as entidades, sobre o chão. */
    function drawWalkGround(now) {
      var i, frac;
      for (i = WALK.prints.length - 1; i >= 0; i--) {
        var pr = WALK.prints[i];
        frac = (now - pr.born) / 3600;
        if (frac >= 1) {
          WALK.prints[i] = WALK.prints[WALK.prints.length - 1];
          WALK.prints.pop(); WALK.printPool.push(pr); continue;
        }
        if (!rectVisible(pr.x, pr.y, 6, 4, 8)) continue;
        ctx.globalAlpha = 0.42 * (1 - frac) * Math.min(1, frac * 6 + 0.4);
        ctx.fillStyle = "rgba(" + WALK_PRINT_COLOR[pr.kind] + ",1)";
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, 2.7, 1.5, pr.ang, 0, Math.PI * 2);
        ctx.fill();
      }
      for (i = WALK.rustles.length - 1; i >= 0; i--) {
        var ru = WALK.rustles[i];
        frac = (now - ru.born) / 420;
        if (frac >= 1) {
          WALK.rustles[i] = WALK.rustles[WALK.rustles.length - 1];
          WALK.rustles.pop(); WALK.rustlePool.push(ru); continue;
        }
        var px = ru.x * TILE, py = ru.y * TILE;
        if (!rectVisible(px, py, TILE, TILE, 4)) continue;
        var bend = (1 - frac) * 3.2;
        ctx.globalAlpha = 0.85 * (1 - frac * 0.55);
        for (var b = 0; b < 6; b++) {
          var bx = px + 2 + hash2(ru.x * 7 + b, ru.y, 31) * 12;
          var by = py + 12 + hash2(ru.x, ru.y * 7 + b, 37) * 3;
          ctx.fillStyle = b % 2 ? "#6B8A63" : "#557653";
          ctx.fillRect(Math.round(bx + ru.dx * bend * 0.55), Math.round(by - 4 + Math.abs(ru.dy) * bend * 0.3), 1, 4);
          ctx.fillRect(Math.round(bx + ru.dx * bend), Math.round(by - 5 + Math.abs(ru.dy) * bend * 0.45), 1, 2);
        }
      }
      ctx.globalAlpha = 1;
    }
    /* Poeira do passo: sobre o chão, discreta, some em ~0,4 s. */
    function drawWalkDust(now) {
      for (var i = WALK.dust.length - 1; i >= 0; i--) {
        var du = WALK.dust[i];
        var age = now - du.born, frac = age / du.life;
        if (frac >= 1) {
          WALK.dust[i] = WALK.dust[WALK.dust.length - 1];
          WALK.dust.pop(); WALK.dustPool.push(du); continue;
        }
        var af = age / 16.7, drift = af * (1 - frac * 0.55);
        var x = du.x + du.vx * drift, y = du.y + du.vy * drift + frac * 1.6;
        if (!rectVisible(x, y, 4, 4, 8)) continue;
        ctx.globalAlpha = (prefReduceFlash ? 0.18 : 0.30) * (1 - frac);
        ctx.fillStyle = du.color;
        var r = 1 + frac * 2.2;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* Entidades estáticas pré-computadas e ordenadas pelo pé uma
       única vez por mapa (decoração determinística, props, casas,
       NPCs, baús, Rei). O quadro quente só percorre a lista com
       culling e copia caches — sem closures nem sort por quadro. */
    var STATIC_ENTS = {};
    function decorOccupied(x, y) {
      for (var i = 0; i < HOUSES.length; i++) {
        var h = HOUSES[i];
        if (x >= h.x && x <= h.x + 2 && y >= h.y && y <= h.y + 1) return true;
      }
      if (x === CHEST.x && y === CHEST.y) return true;
      if (x === CRYPT_DOOR.x && y === CRYPT_DOOR.y) return true;
      for (var j = 0; j < NPCS.length; j++) if (NPCS[j].x === x && NPCS[j].y === y) return true;
      for (var m = 0; m < MUSHROOMS.length; m++) if (MUSHROOMS[m].x === x && MUSHROOMS[m].y === y) return true;
      return false;
    }
    function staticEnts(mapId) {
      if (STATIC_ENTS[mapId]) return STATIC_ENTS[mapId];
      var ents = [];
      function add(kind, x, y, footY, ref, side) {
        ents.push({ kind: kind, x: x, y: y, footY: footY, ref: ref === undefined ? null : ref, side: side || null,
                    bx: x * TILE - 2, by: y * TILE - 8, bw: TILE + 4, bh: TILE + 10 });
      }
      if (mapId === "vila") {
        for (var ty = 0; ty < ROWS; ty++) for (var tx = 0; tx < COLS; tx++) {
          var t = MAP[ty][tx], hh = hash2(tx, ty, 21);
          if (decorOccupied(tx, ty)) continue;
          var biome = biomeAt(tx, ty, "vila");
          if (t === "." && biome === "vila" && hh > 0.52) {
            if (MAP[ty][tx + 1] === "#") add("fence", tx, ty, (ty + 1) * TILE, null, "r");
            else if (tx > 0 && MAP[ty][tx - 1] === "#") add("fence", tx, ty, (ty + 1) * TILE, null, "l");
            else if (ty + 1 < ROWS && MAP[ty + 1][tx] === "#") add("fence", tx, ty, (ty + 1) * TILE, null, "b");
          }
          if (t === "." && biome === "lago") {
            var nearW = (ty > 0 && MAP[ty - 1][tx] === "W") || (ty + 1 < ROWS && MAP[ty + 1][tx] === "W") ||
                        (tx > 0 && MAP[ty][tx - 1] === "W") || (tx + 1 < COLS && MAP[ty][tx + 1] === "W");
            if (nearW && hh > 0.82) add("rock", tx, ty, (ty + 1) * TILE);
            else if (nearW && hh > 0.42) add("reeds", tx, ty, (ty + 1) * TILE);
          }
          if (t === "f" && hh > 0.93) add("log", tx, ty, (ty + 1) * TILE);
          else if (t === "f" && hh > 0.86) add("bush", tx, ty, (ty + 1) * TILE);
          else if (t === "f" && hh > 0.8) add("rock", tx, ty, (ty + 1) * TILE);
          if (t === "." && biome === "floresta" && hh > 0.9) add("bush", tx, ty, (ty + 1) * TILE);
        }
        VILLAGE_PROPS.forEach(function (p) { add("prop", p.x, p.y, (p.y + 1) * TILE, p); });
        add("chest", CHEST.x, CHEST.y, (CHEST.y + 1) * TILE);
        add("mausoleum", CRYPT_DOOR.x, CRYPT_DOOR.y, (CRYPT_DOOR.y + 1) * TILE);
        MUSHROOMS.forEach(function (m, i) { add("mushroom", m.x, m.y, (m.y + 1) * TILE, i); });
        HOUSES.forEach(function (h) {
          var e = { kind: "house", x: h.x, y: h.y, footY: (h.y + 2) * TILE, ref: h, side: null,
                    bx: h.x * TILE - 2, by: h.y * TILE - 8, bw: 3 * TILE + 4, bh: 2 * TILE + 10 };
          ents.push(e);
        });
        NPCS.forEach(function (n) { add("npc", n.x, n.y, (n.y + 1) * TILE, n); });
      } else if (mapId === COSTA_MAP_ID) {
        COSTA_NPCS.forEach(function (n) { add("costanpc", n.x, n.y, (n.y + 1) * TILE, n); });
        Object.keys(COSTA_ENCOUNTERS).forEach(function (id) {
          var e = COSTA_ENCOUNTERS[id];
          if ((e.map || COSTA_MAP_ID) !== mapId) return; // r161
          add("costaenemy", e.x, e.y, (e.y + 1) * TILE, id);
        });
        Object.keys(COSTA_POINTS).forEach(function (pid) {
          var pt = COSTA_POINTS[pid];
          add("costapoint", pt.x, pt.y, (pt.y + 1) * TILE, pid);
        });
      } else if (mapId === FAROL_MAP_ID) { // r161 entidades da subárea
        FAROL_NPCS.forEach(function (n) { add("costanpc", n.x, n.y, (n.y + 1) * TILE, n); });
        Object.keys(COSTA_ENCOUNTERS).forEach(function (id) {
          var e = COSTA_ENCOUNTERS[id];
          if (e.map === FAROL_MAP_ID) add("costaenemy", e.x, e.y, (e.y + 1) * TILE, id);
        });
        Object.keys(FAROL_POINTS).forEach(function (pid) {
          var pt = FAROL_POINTS[pid];
          add("costapoint", pt.x, pt.y, (pt.y + 1) * TILE, pid);
        });
      } else if (mapId === GALERIA_MAP_ID) { // r173
        Object.keys(MINAS_ENCOUNTERS).forEach(function (id) {
          var e = MINAS_ENCOUNTERS[id];
          if (e.map === mapId) add("minasenemy", e.x, e.y, (e.y + 1) * TILE, id);
        });
        Object.keys(GALERIA_POINTS).forEach(function (pid) {
          var pt = GALERIA_POINTS[pid];
          add("galeriapoint", pt.x, pt.y, (pt.y + 1) * TILE, pid);
        });
        MARCOS_GALERIA.forEach(function (mk) { add("marco", mk.x, mk.y, (mk.y + 1) * TILE, mk); });
      } else if (mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) {
        if (mapId === MINAS_MAP_ID)
          MINAS_NPCS.forEach(function (n) { add("minasnpc", n.x, n.y, (n.y + 1) * TILE, n); });
        Object.keys(MINAS_ENCOUNTERS).forEach(function (id) {
          var e = MINAS_ENCOUNTERS[id];
          if (e.map !== mapId) return;
          add("minasenemy", e.x, e.y, (e.y + 1) * TILE, id);
          e.foes.forEach(function (f) {
            if (f.x !== undefined) add("minasenemy2", f.x, f.y, (f.y + 1) * TILE, id);
          });
        });
        Object.keys(MINAS_POINTS).forEach(function (pid) {
          var pt = MINAS_POINTS[pid];
          if (pt.map === mapId) add("minaspoint", pt.x, pt.y, (pt.y + 1) * TILE, pid);
        });
        (mapId === MINAS_MAP_ID ? MARCOS_MINAS : MARCOS_CORACAO)
          .forEach(function (mk) { add("marco", mk.x, mk.y, (mk.y + 1) * TILE, mk); }); // r171
      } else {
        MARCOS_CRIPTA.forEach(function (mk) { add("marco", mk.x, mk.y, (mk.y + 1) * TILE, mk); }); // r172
        add("cryptchest", CRYPT_CHEST.x, CRYPT_CHEST.y, (CRYPT_CHEST.y + 1) * TILE);
        add("king", KING_POS.x, KING_POS.y, (KING_POS.y + 1) * TILE);
      }
      ents.sort(function (a, b) { return a.footY - b.footY; });
      STATIC_ENTS[mapId] = ents;
      return ents;
    }
    /* NPCs vivos: pose pelo relógio visual local (tick), assinatura
       própria por NPC (01-animacoes-e-icones.js). Paleta cacheada por
       pessoa — paleta nova a cada quadro derrotaria o WeakMap do
       spriteCanvas e rasterizaria um canvas por quadro. */
    var npcPalCache = {};
    function npcPaleta(n) {
      var key = n.id + "|" + (n.hair || "") + "|" + (n.tunic || "");
      var hit = npcPalCache[key];
      if (!hit) {
        hit = n.id === "lia" ? Object.assign({}, PAL, { A: n.hair })
          : (n.hair || n.tunic) && n.id !== "anciao" && n.id !== "mira" && n.id !== "borin"
            ? Object.assign({}, PAL, { A: n.hair, U: n.tunic }) : PAL;
        npcPalCache[key] = hit;
      }
      return hit;
    }
    /* Gesto ampliado só em quem está no diálogo aberto: solo pelo
       nó atual (who = nome do NPC), coop pelo npcId do diálogo do
       snapshot (hook do 25; desenho continua local, sem protocolo). */
    function npcConversando(n) {
      try {
        var coop = window.__ALDENOR_COOP__;
        if (coop && coop.dialogueNpcId && coop.dialogueNpcId() === n.id) return true;
      } catch (e) {}
      if (S && S.mode === "dialog" && S.dialog) {
        var node = S.dialog.lines && S.dialog.lines[S.dialog.i];
        if (node && node.who === n.name) return true;
      }
      return false;
    }
    function drawNpcLife(n, base) {
      drawGroundShadow(n.x * TILE + 8, (n.y + 1) * TILE, 11);
      var pal = npcPaleta(n);
      if (prefReduceMotion) {
        drawSprite(base, pal, n.x * TILE, n.y * TILE, 1, false);
        return;
      }
      var pose = npcLifePose(n.id, base, tick * 1000 / 60, npcConversando(n));
      drawSprite(pose.map, pal, n.x * TILE, n.y * TILE, 1, false);
      var extra = pose.extra;
      if (!extra) return;
      if (extra.brilho) {
        ctx.globalAlpha = prefReduceFlash ? 0.7
          : extra.forte ? 0.95 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 18));
        ctx.fillStyle = "#F2C063";
        var bs = extra.forte ? 2 : 2;
        ctx.fillRect(n.x * TILE + extra.brilho[0], n.y * TILE + extra.brilho[1], bs, bs);
        ctx.globalAlpha = 1;
      }
      if (extra.fagulha) {
        ctx.fillStyle = "#E8B34B";
        ctx.fillRect(n.x * TILE + extra.fagulha[0], n.y * TILE + extra.fagulha[1], 1, 1);
      }
      if (extra.fagulhas) {
        ctx.fillStyle = "#93A478";
        extra.fagulhas.forEach(function (f, i) {
          if (Math.floor(tick / 13 + i) % 2 === 0)
            ctx.fillRect(n.x * TILE + f[0], n.y * TILE + f[1], 1, 1);
        });
      }
    }
    function drawNpc(n) {
      var base = n.id === "borin" ? BORIN : n.id === "lia" ? LIA_SPR
        : n.id === "mira" ? MIRA_SPR : n.id === "sibila" ? SIBILA_SPR : n.id === "violeta" ? VIOLETA_SPR : n.id === "crianca" ? CRIANCA_SPR : ELDER;
      drawNpcLife(n, base);
    }
    /* r171/r172 marco de câmara/quadrante: forma legível 16×16,
       paleta soft da região, sem colisão (orientação, não obstáculo). */
    function drawMarco(mk, px, py) {
      var k = mk.kind;
      if (k === "vagonete" || k === "vagonete2") {
        ctx.fillStyle = "#4a3421"; ctx.fillRect(px + 2, py + 6, 12, 6);
        ctx.fillStyle = k === "vagonete" ? "#322e32" : "#d66d33";
        ctx.fillRect(px + 4, py + 4, 8, 3);
        ctx.fillStyle = "#89818a"; ctx.fillRect(px + 3, py + 12, 3, 3); ctx.fillRect(px + 10, py + 12, 3, 3);
      } else if (k === "carvao") {
        ctx.fillStyle = "#322e32"; ctx.fillRect(px + 3, py + 10, 10, 4);
        ctx.fillRect(px + 5, py + 7, 6, 4); ctx.fillStyle = "#585556";
        ctx.fillRect(px + 6, py + 8, 2, 1); ctx.fillRect(px + 9, py + 11, 2, 1);
      } else if (k === "molde") {
        ctx.fillStyle = "#585556"; ctx.fillRect(px + 3, py + 8, 10, 6);
        ctx.fillStyle = "#17141a"; ctx.fillRect(px + 6, py + 9, 4, 4);
        ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 7, py + 10, 2, 2);
      } else if (k === "canal") {
        ctx.fillStyle = "#17141a"; ctx.fillRect(px + 1, py + 10, 14, 4);
        ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 2, py + 11, 12, 1);
        ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 6, py + 11, 3, 1);
      } else if (k === "viga") {
        ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 1, 3, 14);
        ctx.fillStyle = "#8A6F42"; ctx.fillRect(px + 3, py + 3, 11, 2);
        ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 8, py + 7, 1, 4);
      } else if (k === "placa_turno" || k === "placa_galeria") {
        ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
        ctx.fillStyle = "#8A6F42"; ctx.fillRect(px + 2, py + 2, 12, 6);
        ctx.fillStyle = "#7FB8C9"; ctx.fillRect(px + 4, py + 5, 8, 1);
        ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 4, py + 3, 5, 1);
      } else if (k === "sarcofago") {
        ctx.fillStyle = "#585556"; ctx.fillRect(px + 2, py + 5, 12, 9);
        ctx.fillStyle = "#17141a"; ctx.fillRect(px + 4, py + 7, 8, 5);
        ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 6, py + 8, 4, 2);
        ctx.fillStyle = "#69547C"; ctx.fillRect(px + 2, py + 3, 7, 3);
      } else if (k === "estatua") {
        ctx.fillStyle = "#89818a"; ctx.fillRect(px + 3, py + 11, 10, 3);
        ctx.fillRect(px + 5, py + 8, 7, 3); ctx.fillRect(px + 11, py + 6, 3, 3);
        ctx.fillStyle = "#585556"; ctx.fillRect(px + 6, py + 9, 4, 1);
      } else if (k === "grade") {
        ctx.fillStyle = "#3E4A52";
        for (var gi = 0; gi < 4; gi++) ctx.fillRect(px + 3 + gi * 3, py + 3, 1, 11);
        ctx.fillRect(px + 2, py + 5, 12, 1); ctx.fillRect(px + 2, py + 11, 12, 1);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 8, 2, 2);
      } else if (k === "velas") {
        ctx.fillStyle = "#E4D6B2";
        ctx.fillRect(px + 3, py + 9, 2, 5); ctx.fillRect(px + 7, py + 7, 2, 7); ctx.fillRect(px + 11, py + 10, 2, 4);
        var vf = prefReduceFlash ? 1 : (Math.floor(tick / 9) % 2);
        ctx.fillStyle = "#F2C063";
        ctx.fillRect(px + 3, py + 7 + vf, 2, 2); ctx.fillRect(px + 7, py + 5, 2, 2); ctx.fillRect(px + 11, py + 8, 2, 2);
      } else if (k === "tapete") {
        ctx.fillStyle = "#5E2A3E"; ctx.fillRect(px, py + 4, 16, 8);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(px, py + 5, 16, 1); ctx.fillRect(px, py + 10, 16, 1);
      }
    }
    function drawEnt(e) {
      var px = e.x * TILE, py = e.y * TILE;
      switch (e.kind) {
        case "fence": cachedEnt("fence" + e.x + "," + e.y + e.side, 20, 20, px - 2, py - 2,
          function () { drawFence(e.x, e.y, e.side); }); break;
        case "reeds": cachedEnt("reeds" + e.x + "," + e.y, 20, 20, px - 2, py - 2,
          function () { drawReeds(e.x, e.y); }); break;
        case "rock": cachedEnt("rock" + e.x + "," + e.y, 20, 20, px - 2, py - 2,
          function () { drawRock(e.x, e.y); }); break;
        case "bush": cachedEnt("bush" + e.x + "," + e.y, 20, 20, px - 2, py - 2,
          function () { drawBush(e.x, e.y); }); break;
        case "log": cachedEnt("log" + e.x + "," + e.y, 20, 20, px - 2, py - 2,
          function () { drawLog(e.x, e.y); }); break;
        case "prop": {
          var p = e.ref;
          cachedEnt("prop" + p.kind + e.x + "," + e.y, 20, 20, px - 2, py - 2, function () {
            if (p.kind === "well") drawWell(p.x, p.y, true);
            else if (p.kind === "sign") drawSignpost(p.x, p.y);
            else if (p.kind === "barrels") drawBarrels(p.x, p.y);
            else if (p.kind === "anvil") drawAnvil(p.x, p.y);
            else if (p.kind === "garden") drawGarden(p.x, p.y);
            else if (p.kind === "memorial") { // r177
              ctx.fillStyle = "#585556"; ctx.fillRect(px + 5, py + 4, 6, 10);
              ctx.fillStyle = "#89818a"; ctx.fillRect(px + 6, py + 5, 4, 2);
              ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 9, 2, 2);
              ctx.fillStyle = "#93A478"; ctx.fillRect(px + 2, py + 13, 12, 2);
              ctx.fillStyle = "#E09AA0"; ctx.fillRect(px + 3, py + 12, 2, 2); ctx.fillRect(px + 11, py + 12, 2, 2);
            }
          });
          if (p.kind === "well") drawFlame(px + 14, py + 6, false);
          break;
        }
        case "chest":
        case "cryptchest": {
          var chestKey = e.kind === "chest"
            ? "chest" + (S.chestOpen ? 1 : 0)
            : "cryptchest" + (S.cryptChestOpen ? 1 : 0);
          var chestDraw = e.kind === "chest" ? drawChest : drawCryptChest;
          var csq = juiceSquashOf("chest:" + e.x + "," + e.y);
          var cfl = juiceFlashOf("chest:" + e.x + "," + e.y);
          ctx.save();
          if (csq > 0) {
            ctx.translate(px + 8, py + 16);
            ctx.scale(1 + csq, 1 - csq);
            ctx.translate(-(px + 8), -(py + 16));
          }
          cachedEnt(chestKey, 20, 20, px - 2, py - 2, chestDraw);
          if (cfl > 0) drawEntFlash(chestKey, 20, 20, px - 2, py - 2, cfl);
          ctx.restore();
          break;
        }
        case "mausoleum":
          cachedEnt("mausoleum", 20, 20, px - 2, py - 2, function () { drawMausoleum(true); });
          drawMausoleumAnim(px, py);
          break;
        case "mushroom": {
          var m = MUSHROOMS[e.ref];
          if (!mushroomAvailable(e.ref)) break;
          cachedEnt("mushroom" + e.ref, 20, 20, px - 2, py - 2, function () { drawMushroom(m, true); });
          var mglow = prefReduceFlash ? 0.7 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 16 + m.x));
          ctx.globalAlpha = mglow;
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 8, py + 3, 1, 1);
          ctx.fillRect(px + 5, py + 4, 1, 1); ctx.fillRect(px + 11, py + 4, 1, 1);
          ctx.globalAlpha = 1;
          break;
        }
        case "house": {
          var h = e.ref, idx = HOUSES.indexOf(h);
          var glass = darknessAt().a > 0.05 ? 1 : 0;
          cachedEnt("house" + idx + "-" + glass, 54, 46, px - 2, py - 8,
            function () { drawHouse(h, true); });
          if (idx === 0) drawHouseFlag(px, py);
          if (h.shop) drawForgeGlow(px, py);
          break;
        }
        case "npc": drawNpc(e.ref); break;
        case "costanpc":
          drawNpcLife(e.ref, e.ref.id === "lucia" ? LUCIA_SPR
            : e.ref.id === "maren" ? MAREN_SPR
            : e.ref.id === "ivo" ? IVO_SPR
            : e.ref.id === "tomas" ? TOMAS_SPR : VILLAGER);
          break;
        case "costaenemy": {
          if (!costaEncounterActive(e.ref)) break;
          var ce = COSTA_ENCOUNTERS[e.ref], cbase = tier2ById(ce.enemy);
          drawGroundShadow(ce.x * TILE + 8, (ce.y + 1) * TILE, 12);
          var cspr = TIER2_SPRITES[ce.enemy] ? TIER2_SPRITES[ce.enemy]() : GOBLIN;
          var cpal2 = TIER2_PALS[ce.enemy] ? Object.assign({}, PAL, TIER2_PALS[ce.enemy]) : PAL;
          var cbob2 = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 13 + ce.x) * 1.5);
          drawSprite(cspr, cpal2, ce.x * TILE, ce.y * TILE + cbob2, 1, false);
          ctx.fillStyle = "#E09AA0";
          ctx.fillRect(ce.x * TILE + 7, ce.y * TILE - 5 + cbob2, 2, 4);
          ctx.fillRect(ce.x * TILE + 7, ce.y * TILE + cbob2, 2, 2);
          break;
        }
        case "costapoint": {
          var cp = COSTA_POINTS[e.ref] || FAROL_POINTS[e.ref]; // r161
          if (e.ref === "bau_casco") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 6, 12, 8);
            ctx.fillStyle = "#75573F"; ctx.fillRect(px + 2, py + 4, 12, 3);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 7, 2, 3);
          } else if (e.ref === "escada" || e.ref === "retorno_topo") {
            if (e.ref === "escada") drawFarolTower(px, py); // r156 silhueta
            ctx.fillStyle = "#4B5860"; ctx.fillRect(px + 2, py + 12, 12, 2);
            ctx.fillRect(px + 4, py + 8, 8, 2); ctx.fillRect(px + 6, py + 4, 4, 2);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 1, 2, 2);
          } else if (e.ref === "placa") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
            ctx.fillStyle = "#8A6F42"; ctx.fillRect(px + 3, py + 3, 10, 5);
          } else if (e.ref === "gelo") {
            if (!costaMark("costa_objetivo_classe") || (S.player && S.player.class !== "mago")) {
              ctx.fillStyle = "#B9D6E8"; ctx.fillRect(px + 2, py + 5, 12, 9);
              ctx.fillStyle = "#E4F2F8"; ctx.fillRect(px + 4, py + 6, 5, 2);
            }
          } else if (e.ref === "cofre") {
            ctx.fillStyle = "#3E4A52"; ctx.fillRect(px + 3, py + 6, 10, 8);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 8, 2, 3);
          } else if (e.ref === "abrigo") {
            ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 2, py + 8, 12, 6);
            ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 2, py + 6, 12, 2);
          } else if (e.ref === "poleiro") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 5, 2, 10);
            ctx.fillRect(px + 3, py + 4, 10, 2);
          } else if (e.ref === "porta_farol") { // r161 porta anunciada
            ctx.fillStyle = "#38291A"; ctx.fillRect(px + 3, py + 2, 10, 14);
            ctx.fillStyle = "#5A3A1A"; ctx.fillRect(px + 4, py + 3, 8, 13);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 10, py + 9, 2, 2);
            ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 6, py + 5, 4, 3);
          } else if (e.ref === "placa_farol") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
            ctx.fillStyle = "#8A6F42"; ctx.fillRect(px + 3, py + 3, 10, 5);
            ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 5, py + 5, 6, 1);
          } else if (e.ref === "lanterna_farol") { // marco único + fonte fixa
            ctx.fillStyle = "#4B5860"; ctx.fillRect(px + 6, py + 8, 4, 8);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 4, py + 2, 8, 7);
            ctx.fillStyle = "#FFF3C4"; ctx.fillRect(px + 6, py + 4, 4, 3);
          } else if (e.ref === "bau_mare") { // r165 só aparece na maré
            if (mareBaixa().ativa) {
              ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 7, 12, 7);
              ctx.fillStyle = "#75573F"; ctx.fillRect(px + 2, py + 5, 12, 3);
              ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 8, 2, 3);
              ctx.fillStyle = "rgba(240,244,238,0.6)"; ctx.fillRect(px + 1, py + 14, 14, 1);
            }
          } else if (e.ref === "rede_mare") { // r168 cordas da rede
            if (mareBaixa().ativa) {
              ctx.fillStyle = "#8A6F42";
              ctx.fillRect(px + 2, py + 4, 1, 10); ctx.fillRect(px + 13, py + 4, 1, 10);
              ctx.fillRect(px + 2, py + 6, 12, 1); ctx.fillRect(px + 2, py + 10, 12, 1);
              ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 6, py + 8, 4, 2);
            }
          } else if (e.ref === "ponte") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 6, 2, 9); ctx.fillRect(px + 12, py + 6, 2, 9);
          }
          break;
        }
        case "minasnpc":
          drawNpcLife(e.ref, e.ref.id === "brann" ? BRANN_SPR : VILLAGER);
          break;
        case "minasenemy":
        case "minasenemy2": {
          if (!minasEncounterActive(e.ref)) break;
          var me = MINAS_ENCOUNTERS[e.ref];
          var mfoe = e.kind === "minasenemy" ? me.foes[0]
            : me.foes.filter(function (f) { return f.x === e.x && f.y === e.y; })[0];
          if (!mfoe) break;
          drawGroundShadow(e.x * TILE + 8, (e.y + 1) * TILE, 12);
          var mspr = TIER2_SPRITES[mfoe.enemy] ? TIER2_SPRITES[mfoe.enemy]() : GOBLIN;
          var mpal2 = TIER2_PALS[mfoe.enemy] ? Object.assign({}, PAL, TIER2_PALS[mfoe.enemy]) : PAL;
          var mbob2 = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 13 + e.x) * 1.5);
          drawSprite(mspr, mpal2, e.x * TILE, e.y * TILE + mbob2, 1, false);
          ctx.fillStyle = "#E09AA0";
          ctx.fillRect(e.x * TILE + 7, e.y * TILE - 5 + mbob2, 2, 4);
          ctx.fillRect(e.x * TILE + 7, e.y * TILE + mbob2, 2, 2);
          break;
        }
        case "minaspoint": {
          if (e.ref === "veio_tremor") { // r179 fissura pixelfx reimplementada
            if (tremorMinas().ativa) {
              var tp = prefReduceMotion ? 0 : Math.floor(tick / 12) % 2;
              ctx.fillStyle = "#17141a"; ctx.fillRect(px + 2, py + 10 + tp, 12, 3);
              ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 4, py + 11 + tp, 8, 1);
              ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 7, py + 8, 2, 3);
              ctx.fillStyle = "rgba(233,217,182,0.5)"; ctx.fillRect(px + 3, py + 5 + tp, 2, 1);
              ctx.fillRect(px + 11, py + 6, 2, 1); // poeira contida
            } else {
              ctx.fillStyle = "#454046"; ctx.fillRect(px + 3, py + 11, 10, 2);
            }
          }
          else if (e.ref === "placa_galeria") { drawMarco({ kind: "placa_galeria" }, px, py); }
          else if (e.ref === "placa_resgate" || e.ref === "placa_guincho") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
            ctx.fillStyle = "#8A6F42"; ctx.fillRect(px + 3, py + 3, 10, 5);
            ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 5, py + 5, 6, 1);
          } else if (e.ref.indexOf("maca") === 0) {
            ctx.fillStyle = "#E4D6B2"; ctx.fillRect(px + 1, py + 8, 14, 5);
            ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 1, py + 6, 14, 2);
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 13, 2, 2); ctx.fillRect(px + 12, py + 13, 2, 2);
          } else if (e.ref === "voz_da_forja") {
            ctx.fillStyle = "#322e32"; ctx.fillRect(px + 3, py + 1, 10, 14);
            ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 7, py + 3, 2, 9);
            ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 7, py + 6, 1, 3);
          } else if (e.ref === "boca_do_poco") {
            ctx.fillStyle = "#17141a"; ctx.fillRect(px + 2, py + 4, 12, 10);
            ctx.fillStyle = "#89818a"; ctx.fillRect(px + 2, py + 4, 12, 2);
            ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 6, py + 10, 4, 2);
          } else if (e.ref === "bau_capataz") {
            ctx.fillStyle = "#4a3421"; ctx.fillRect(px + 2, py + 6, 12, 8);
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 4, 12, 3);
            ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 7, 2, 3);
          } else if (e.ref === "bigorna") {
            ctx.fillStyle = "#585556"; ctx.fillRect(px + 3, py + 8, 10, 3);
            ctx.fillRect(px + 6, py + 11, 4, 3);
            ctx.fillStyle = "#89818a"; ctx.fillRect(px + 3, py + 8, 10, 1);
            ctx.fillStyle = "#17141a"; ctx.fillRect(px + 8, py + 8, 1, 3);
          }
          break;
        }
        case "galeriapoint": {
          if (e.ref === "tocha_galeria") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
            ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 5, py + 2, 6, 6);
            ctx.fillStyle = "#FFF3C4"; ctx.fillRect(px + 7, py + 4, 2, 3);
          } else drawMarco({ kind: "placa_galeria" }, px, py);
          break;
        }
        case "marco": drawMarco(e.ref, px, py); break; // r171/r172
        case "king":
          if (S.kingDead) break;
          drawGroundShadow(KING_POS.x * TILE + 8, (KING_POS.y + 1) * TILE, 13);
          drawSprite(KING, PAL, KING_POS.x * TILE, KING_POS.y * TILE, 1, false);
          var aura = prefReduceFlash ? 0.5 : 0.35 + 0.3 * Math.abs(Math.sin(tick / 22));
          ctx.globalAlpha = aura;
          ctx.strokeStyle = "#B7A6D9"; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(KING_POS.x * TILE + 8, (KING_POS.y + 1) * TILE - 2, 9, 3, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
      }
    }
    function drawMausoleumAnim(px, py) {
      ctx.globalAlpha = prefReduceFlash ? 0.6 : 0.4 + 0.35 * Math.abs(Math.sin(tick / 24));
      ctx.fillStyle = "#B7A6D9"; ctx.fillRect(px + 7, py + 6, 1, 10);
      ctx.globalAlpha = 1;
      drawFlame(px + 14, py + 6, false);
    }
    /* Arma de classe em overlay (Fase 1): desenho simples ao lado do
       sprite base customizado, só depois da cerimônia e com arma
       equipada. (x,y) = centro/pé aproximado; u = unidade (px). */
    function drawClassWeaponOverlay(x, y, u, flip, pose, pubEquip, pubWeaponType) {
      /* Fase 2: na batalha do Capítulo II o overlay é a arma ativa
         do encontro (a troca do Patrulheiro aparece na tela). */
      var it = pubEquip
        ? (pubEquip.espada ? { rarity: pubEquip.espada[0], luaArte: pubEquip.espada[1] } : null)
        : (S.battle && S.battle.chapter === 2)
        ? activeWeaponItem(S.battle) : equippedItemForSlot("espada");
      if (!it) return;
      var type = pubEquip ? (pubWeaponType || "espada") : itemWeaponType(it), dir = flip ? -1 : 1;
      var luaArte = pubEquip ? it.luaArte : luaArteOf(it);
      if (luaArte && LUA_WEAPONS[luaArte]) {
        /* Arma da Lua: mapa próprio empunhado afastado do corpo,
           seguindo a mão que balança; rosto livre. */
        drawSprite(LUA_WEAPONS[luaArte], Object.assign({}, PAL, LUA_PAL),
          x + dir * 6 * u - 8 * u, y - 18 * u + (pose ? Math.round(pose.aR) * u : 0), u, flip);
        return;
      }
      ctx.save();
      /* espada segue a mão que balança (pose do ciclo novo) */
      ctx.translate(x + dir * 7 * u, y - 8 * u + (pose ? Math.round(pose.aR) * u : 0));
      ctx.scale(dir, 1);
      if (type === "arco") {
        ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = Math.max(1, u);
        ctx.beginPath(); ctx.arc(0, 0, 5 * u, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = "#E9D9B6"; ctx.lineWidth = Math.max(1, u * 0.6);
        ctx.beginPath();
        ctx.moveTo(Math.cos(-1.2) * 5 * u, Math.sin(-1.2) * 5 * u);
        ctx.lineTo(Math.cos(1.2) * 5 * u, Math.sin(1.2) * 5 * u); ctx.stroke();
      } else if (type === "cajado") {
        ctx.fillStyle = "#8a5a2b"; ctx.fillRect(0, -6 * u, Math.max(1, u), 12 * u);
        ctx.fillStyle = "#B7A6D9"; ctx.fillRect(-u, -8 * u, 3 * u, 3 * u);
      } else if (type === "maca") {
        ctx.fillStyle = "#8a5a2b"; ctx.fillRect(0, -2 * u, Math.max(1, u), 7 * u);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(-1.5 * u, -6 * u, 4 * u, 4 * u);
      } else if (type === "adaga") {
        ctx.fillStyle = RARITY_GEM[it.rarity] || "#d9e0ea"; ctx.fillRect(0, -4 * u, Math.max(1, u), 5 * u);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(-u, u, 3 * u, Math.max(1, u));
      } else {
        ctx.fillStyle = RARITY_GEM[it.rarity] || "#d9e0ea"; ctx.fillRect(0, -7 * u, Math.max(1, u), 8 * u);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(-1.5 * u, u, 4 * u, Math.max(1, u));
      }
      ctx.restore();
    }
    /* Equipamento visível (Etapa 2C, refeito): camadas de pixels
       alinhadas ao mapa do herói (rosto linhas 4–7 intocado), cada
       peça com rampa de 3 tons do material da raridade — luz, base
       e sombra — e detalhe próprio (emblema, penacho, cravo).
       M = luz, m = base, d = sombra, g = gema. */
    var EQUIP_LAYERS = {
      elmo: [
        "......gggg......",
        ".....MMMMMM.....",
        "....MMMMMMMM....",
        "...MMmmmmmmMM...",
        "...Mm......mM..."],
      armadura: [
        "................","................","................","................",
        "................","................","................","................",
        "...MMmmmmmmMM...",
        "..SMMmggggmMMS..",
        "..SMMmmmmmmMMS..",
        "...dddddddddd..."],
      escudo: [
        "................","................","................","................",
        "................","................","................","................",
        ".MMM............",
        ".Mgm............",
        ".Mmm............",
        ".Mmm............",
        ".Mdd............",
        "..dd............"],
      luvas: [
        "................","................","................","................",
        "................","................","................","................",
        "................",
        "..MM........MM..",
        "..mm........mm.."],
      botas: [
        "................","................","................","................",
        "................","................","................","................",
        "................","................","................","................",
        "................","................",
        "....ddd..ddd....",
        "...MMMM..MMMM..."],
      amuleto: [
        "................","................","................","................",
        "................","................","................","................",
        ".......gg......."],
      anel: [
        "................","................","................","................",
        "................","................","................","................",
        "................","................",
        ".............g.."]
    };
    function rarityRamp(hex) {
      var n = parseInt(hex.slice(1), 16);
      var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      function tone(f, add) {
        var rr = Math.min(255, Math.round(r * f + add));
        var gg = Math.min(255, Math.round(g * f + add));
        var bb = Math.min(255, Math.round(b * f + add));
        return "#" + ((1 << 24) + (rr << 16) + (gg << 8) + bb).toString(16).slice(1);
      }
      return { M: tone(1.0, 36), m: hex, d: tone(0.55, 0), g: tone(1.25, 60) };
    }
    /* Camada derivada da pose do ciclo novo: botas nascem dos pés
       do mapa composto (acompanham o passo), luvas/anel nas mãos
       que balançam. Sem pose, camadas estáticas de sempre. */
    function equipPoseLayer(slot, pose, orient, map) {
      var rows = [];
      for (var i = 0; i < 16; i++) rows.push(new Array(16).fill("."));
      if (slot === "botas" && map) {
        for (var y = 13; y < 16; y++)
          for (var x = 0; x < 16; x++)
            if (map[y][x] === "F") rows[y][x] = y === 15 ? "M" : "m";
      } else if (slot === "luvas" && orient !== "side") {
        var yL = 9 + Math.round(pose.aL), yR = 9 + Math.round(pose.aR);
        rows[yL][2] = "M"; rows[yL][3] = "M";
        rows[yL + 1][2] = "m"; rows[yL + 1][3] = "m";
        rows[yR][12] = "M"; rows[yR][13] = "M";
        rows[yR + 1][12] = "m"; rows[yR + 1][13] = "m";
      } else if (slot === "luvas") {
        var hx = 2 + Math.round(pose.aL);
        rows[9][hx] = "M"; rows[9][hx + 1] = "M";
        rows[10][hx] = "m"; rows[10][hx + 1] = "m";
        /* batalha (idle articulado): luva da mão da arma segue o
           handDy — antes só a de trás existia e a da frente ficava
           na camada estática enquanto a mão subia/descia (r82) */
        if (typeof pose.handDy === "number") {
          var hy = 9 + Math.round(pose.handDy);
          rows[hy][12] = "M"; rows[hy][13] = "M";
          rows[hy + 1][12] = "m"; rows[hy + 1][13] = "m";
        }
      } else if (slot === "anel" && orient === "side" &&
                 typeof pose.handDy === "number") {
        rows[10 + Math.round(pose.handDy)][13] = "g";
      } else if (slot === "anel" && orient !== "side") {
        rows[10 + Math.round(pose.aR)][13] = "g";
      } else return null;
      return rows.map(function (r) { return r.join(""); });
    }
    function drawEquipmentOverlay(x, y, u, flip, pose, orient, map, white, pubEquip) {
      // origem: centro do pé (x,y já trazem sway/bob da pose);
      // mapa 16x16 ocupa x-8u..x+8u, y-16u..y
      var order = ["escudo", "botas", "armadura", "luvas", "amuleto", "anel", "elmo"];
      for (var i = 0; i < order.length; i++) {
        var it = pubEquip
          ? (pubEquip[order[i]] ? { rarity: pubEquip[order[i]][0], luaArte: pubEquip[order[i]][1] } : null)
          : equippedItemForSlot(order[i]);
        if (!it) continue;
        var luaArte = pubEquip ? it.luaArte : luaArteOf(it);
        var pal = white ? { M: "#fff", m: "#fff", d: "#fff", g: "#fff" }
          : luaArte ? Object.assign({}, PAL, LUA_PAL,
            { M: "#ff8a76", m: "#c23b4a", d: "#6e2233", g: "#ff5a6e" })
          : rarityRamp(RARITY_GEM[it.rarity] || "#C7CDD6");
        var layer = pose ? equipPoseLayer(order[i], pose, orient, map) : null;
        /* Camada própria da Lua; botas/luvas/anel em pose seguem
           articulando (layer de pose com rampa carmesim acima). */
        if (!layer && luaArte && LUA_LAYERS[luaArte]) layer = LUA_LAYERS[luaArte];
        /* escudo acompanha o braço esquerdo que balança */
        var dy = pose && order[i] === "escudo" ? Math.round(pose.aL) * u : 0;
        drawSprite(layer || EQUIP_LAYERS[order[i]], pal,
          x - 8 * u, y - 16 * u + dy, u, flip);
      }
      var n = pubEquip
        ? Object.keys(pubEquip).filter(function (k) { return !pubEquip[k][1]; }).length
        : equippedCount();
      if (n >= 6) {
        ctx.save();
        ctx.strokeStyle = n >= 8 ? "rgba(242,192,99,0.9)" : "rgba(242,192,99,0.45)";
        ctx.lineWidth = Math.max(1, u * 0.7);
        ctx.beginPath(); ctx.ellipse(x, y - u, 9 * u, 2.6 * u, 0, 0, Math.PI * 2);
        ctx.stroke(); ctx.restore();
      }
    }

    /* Aura neon esfumaçada (decisão de Christyan): energia emanando,
       só com Lendário (4) ou Mítico (5) equipado; brilho vermelho do
       evento nos dois, Mítico mais intenso. Fumaça em espiral atrás e
       na frente, piscina de luz no chão, sem chamas. */
    function maxEquippedRarity() {
      var best = -1, slots = ["espada","armadura","elmo","botas","luvas","escudo","amuleto","anel"];
      for (var i = 0; i < slots.length; i++) {
        var it = equippedItemForSlot(slots[i]);
        if (it && it.rarity > best) best = it.rarity;
      }
      return best;
    }
    function drawNeonAura(x, footY, rarity, front, u) {
      u = u || 1; // batalha: mesma receita em escala da arena (r82)
      if (rarity < 4) return;
      var mythic = rarity >= 5;
      var inten = mythic ? 1.35 : 0.85;
      var t = prefReduceMotion ? 0 : tick / 60;
      var pulse = prefReduceFlash ? 0.6 : 0.75 + 0.25 * Math.sin(t * 3.1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (!front) {
        // piscina de luz difusa no chão
        var pool = ctx.createRadialGradient(x, footY - u, u, x, footY - u, 13 * u);
        pool.addColorStop(0, "rgba(255,60,60," + (0.30 * inten * pulse) + ")");
        pool.addColorStop(1, "rgba(255,40,60,0)");
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.ellipse(x, footY - u, 13 * u, 4 * u, 0, 0, Math.PI * 2); ctx.fill();
      }
      // nuvens de fumaça neon subindo em espiral
      var n = mythic ? 14 : 9;
      for (var i = 0; i < n; i++) {
        var life = ((t * 0.22 + i / n) % 1 + 1) % 1;
        var side = i % 2 ? 1 : -1;
        var wx = x + (side * (5 + 6 * life) + Math.sin(life * 9 + i * 2.4 + t * 2) * 2.2) * u;
        var wy = footY - (2 + life * 19) * u;
        var r = (2.5 + 5.5 * life) * u;
        var a = (front ? 0.10 : 0.20) * inten * pulse * (1 - life * 0.75);
        var g = ctx.createRadialGradient(wx, wy, 0, wx, wy, r);
        g.addColorStop(0, life < 0.3 ? "rgba(255,110,95," + a + ")" : "rgba(190,30,55," + a + ")");
        g.addColorStop(1, "rgba(140,15,40,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(wx, wy, r, r * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    function drawHeroExplore(now) {
      // Ciclo guiado por manequim: 8 poses em ~583 ms quando
      // andando; parado, quadro base com respiro idle ~233 ms.
      // "Reduzir movimento" desliga o ciclo (moving=false).
      // Origem no pé constante, sem tocar velocidade ou colisão.
      var moving = !prefReduceMotion && (tick - AMB.lastMoveTick) < 20; // r142: janela proporcional
      var orient = S.dir === "up" ? "up" : S.dir === "down" ? "down" : "side";
      var pose = moving ? WALK_POSES[walkPoseIndex(tick)] : null;
      var baseMap = orient === "up" ? KNIGHT_UP
        : orient === "down" ? KNIGHT_DOWN : KNIGHT_SIDE;
      var frameMap = pose ? walkPoseMap(orient, walkPoseIndex(tick)) : baseMap;
      var frameName = pose ? orient + "W" + walkPoseIndex(tick) : orient;
      var bobP = (!moving && !prefReduceMotion && Math.floor(tick / 14) % 2 === 0) ? -1 : 0;
      var v = walkVisualTile(now);
      var cx = v.x * TILE + 8, footY = (v.y + 1) * TILE;
      /* Sobe-e-desce da pose FUNDE com o hop antigo (não empilha):
         o bob da fase de peso substitui o saltinho por tile; o
         squash de pouso continua, é ele que marca o contato. */
      var bob = pose ? pose.bob : 0;
      var sway = pose && orient !== "side" ? pose.sway : 0;
      var sq = walkSquash(now);
      drawGroundShadow(cx, footY, 11 * (1 + sq * 0.8));
      var auraRarity = maxEquippedRarity();
      drawNeonAura(cx + sway, footY + bob + bobP, auraRarity, false);
      var hs = heroSprite(frameName, frameMap, orient);
      var spr = spriteCanvas(hs.map, hs.pal, 1, S.dir === "left");
      /* Squash de celebração (vitória/nível) soma ao do passo, em
         torno do pé; flash local branco sobre a silhueta. */
      var jsq = juiceSquashOf("exploreHero");
      var w = 16 * (1 + sq * 0.7 + jsq), h = 16 * (1 - sq - jsq);
      // spriteCanvas tem 1 célula de margem (contorno): escala junto
      ctx.drawImage(spr, cx + sway - w / 2 - w / 16,
        footY - h - h / 16 + bob + bobP, w * 18 / 16, h * 18 / 16);
      var jfl = juiceFlashOf("exploreHero");
      if (jfl > 0) {
        ctx.globalAlpha = jfl;
        ctx.drawImage(spriteCanvas(hs.map, whitePal(hs.pal), 1, S.dir === "left"),
          cx + sway - w / 2 - w / 16, footY - h - h / 16 + bob + bobP,
          w * 18 / 16, h * 18 / 16);
        ctx.globalAlpha = 1;
      }
      drawEquipmentOverlay(cx + sway, footY + bob + bobP, 1,
        S.dir === "left", pose, orient, frameMap);
      drawClassWeaponOverlay(cx + sway, footY + bob + bobP, 1,
        S.dir === "left", pose);
      drawNeonAura(cx + sway, footY + bob + bobP, auraRarity, true);
    }
