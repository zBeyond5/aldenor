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
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          typeof artProCryptChest === "function" &&
          artProCryptChest(S.cryptChestOpen, px, py)) return;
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


    /* ============================================================ */
    function terrainKind(x, y) {
      if (S.mapId === "cripta" || S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) return "pedra";
      var t = tileAt(x, y);
      if (t === "a") return "agua";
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
    var WALK_DUST_COLOR = { terra: "#C9A66B", areia: "#D8C69E", grama: "#93A478", pedra: "#9FB4C7", madeira: "#B07A3E", agua: "#8FE3FF" };
    var WALK_PRINT_COLOR = { terra: "90,64,32", areia: "120,96,58", grama: "28,46,26", pedra: "205,220,235", madeira: "70,45,20", agua: "40,90,110" };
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
/*432/433*/
      if(typeof spawnLuaFx==="function"&&(kind==="agua"||tileAt(tx+dx,ty+dy)==="W"||tileAt(tx-dy,ty+dx)==="W"||tileAt(tx+dy,ty-dx)==="W"))
        spawnLuaFx("ripple",cx,footY-4,"explore");
      if(typeof spawnLuaFx==="function"&&typeof isTorchTile==="function"&&
        (isTorchTile(tx+1,ty)||isTorchTile(tx-1,ty)||isTorchTile(tx,ty+1)||isTorchTile(tx,ty-1))&&now-(WALK.emberAt||0)>900){
        WALK.emberAt=now;spawnLuaFx("ember",cx,footY-12,"explore");
        var ee=typeof LUA_FX!=="undefined"&&LUA_FX[LUA_FX.length-1];if(ee)ee.color="#FF9A3C";}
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
          /* matagal demarcado tambem por arbusto (playtest B Pro) */
          if (t === "f" && hh > 0.94) add("log", tx, ty, (ty + 1) * TILE);
          else if (t === "f" && hh > 0.76) add("bush", tx, ty, (ty + 1) * TILE);
          else if (t === "f" && hh > 0.71) add("rock", tx, ty, (ty + 1) * TILE);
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
        if (typeof climaCampanha === "function" &&
            AldenorCore.caramujoPresente(climaCampanha()))
          add("caramujo", AldenorCore.CARAMUJO_POS.x, AldenorCore.CARAMUJO_POS.y,
            (AldenorCore.CARAMUJO_POS.y + 1) * TILE); // expansão 08
        /* Signature 2.0: barraca da praca + props das frentes D/F como
           decoracao deste modo (tiles livres, sem colisao/logica nova);
           nos demais modos nada disso existe. */
        if (typeof artMode !== "undefined" && artMode === "signature") {
          ents.push({ kind: "sigprop", x: 16, y: 13, footY: 14 * TILE,
            ref: { kind: "stall" }, side: null,
            bx: 16 * TILE - 2, by: 13 * TILE - 8, bw: 3 * TILE + 4,
            bh: TILE + 10 });
          add("sigprop", 14, 13, 14 * TILE, { kind: "lantern" });
          add("sigprop", 5, 14, 15 * TILE, { kind: "lantern" });
          add("sigprop", 15, 14, 15 * TILE, { kind: "sack" });
          add("sigprop", 19, 14, 15 * TILE, { kind: "crate" });
          add("sigprop", 14, 16, 17 * TILE, { kind: "firewood" });
        }
        /* B Pro melhorada: props narrativos do proprio atlas pro
           (caixa/pote/barril) nos lugares de uso; sem colisao nova */
        if (typeof artMode !== "undefined" && artMode === "pro") {
          add("proprop", 5, 14, 15 * TILE, { kind: "pot" });
          add("proprop", 14, 13, 14 * TILE, { kind: "pot" });
          add("proprop", 14, 15, 16 * TILE, { kind: "crate" });
          add("proprop", 18, 16, 17 * TILE, { kind: "barrel" });
          add("proprop", 20, 15, 16 * TILE, { kind: "crate" });
        }
        /* art pipeline: árvore vira objeto Y-sort (multi-tile, pé na
           base) só nos modos pro/hybrid; baseline não muda nada */
        if (typeof artActive === "function" && artActive("vila")) {
          for (var ay = 0; ay < ROWS; ay++) for (var ax = 0; ax < COLS; ax++)
            if (MAP[ay][ax] === "T") ents.push({ kind: "arttree", x: ax, y: ay,
              footY: (ay + 1) * TILE, ref: null, side: null,
              bx: ax * TILE - 8, by: ay * TILE - 16, bw: 32, bh: 34 });
        }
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
        /* etapa 4: cristal-ember landmark do canal, so ?art=pro,
           sem colisao/logica nova (pe na parede norte do canal) */
        if (mapId === CORACAO_MAP_ID &&
            typeof artMode !== "undefined" && artMode === "pro")
          add("coracaocrystal", 15, 6, 7 * TILE);
      } else {
        MARCOS_CRIPTA.forEach(function (mk) { add("marco", mk.x, mk.y, (mk.y + 1) * TILE, mk); }); // r172
        add("cryptchest", CRYPT_CHEST.x, CRYPT_CHEST.y, (CRYPT_CHEST.y + 1) * TILE);
        add("king", KING_POS.x, KING_POS.y, (KING_POS.y + 1) * TILE);
      }
      /* spawn-areas: sem especie fisica no mapa; demarcacao sutil
         dos BOLSOES de spawn (proporcao do matagal, nunca o mapa
         inteiro — playtest 2026-12-19). Variacao organica por hash,
         material da estrutura do mapa: grama escura/arbusto no
         matagal, musgo/osso na Cripta, alga/concha na praia,
         penas/poeira/teia nos cantos da torre (sem mato no Farol),
         cinza/brasa nas Minas, alga submersa na Galeria. */
      var mapaSpawn = mapById(mapId);
      for (var sy = 0; sy < ROWS; sy++) for (var sx = 0; sx < COLS; sx++) {
        if (!AldenorCore.spawnAreaDe(mapId, sx, sy, mapaSpawn[sy][sx])) continue;
        var sh = ((sx * 73856093) ^ (sy * 19349663)) >>> 0;
        if (sh % 100 < 38) add("spawnmark", sx, sy, (sy + 1) * TILE, mapId);
      }
      /* Y-sort da camada object (ground/transition vivem na camada
         estática; canopy/atmosfera desenham depois das entidades) */
      ents = typeof artSortDrawables === "function"
        ? artSortDrawables(ents.map(function (e) {
            e.layer = e.layer || "object"; return e; }))
        : ents.sort(function (a, b) { return a.footY - b.footY; });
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
      /* etapa 8 pro: sombra projetada por horário assenta o NPC
         (antes só elipse de contato, igual em qualquer luz) */
      var npcPose = prefReduceMotion ? null
        : npcLifePose(n.id, base, tick * 1000 / 60, npcConversando(n));
      var npcMap = npcPose ? npcPose.map : base;
      var npcShadow = typeof artCanvasShadow === "function" &&
        typeof spriteCanvas === "function" &&
        artCanvasShadow(spriteCanvas(npcMap, npcPaleta(n), 1, false),
          n.x * TILE + 8, (n.y + 1) * TILE);
      if (!npcShadow) {
        if (typeof artMode !== "undefined" && artMode === "pro" &&
            typeof artProCastShadow === "function")
          artProCastShadow(n.x * TILE + 8, (n.y + 1) * TILE - 1, 12);
        drawGroundShadow(n.x * TILE + 8, (n.y + 1) * TILE, 11);
      }
      var pal = npcPaleta(n);
      if (prefReduceMotion) {
        drawSprite(base, pal, n.x * TILE, n.y * TILE, 1, false);
        return;
      }
      var pose = npcPose;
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
      /* etapa 3: marcos da Cripta redesenhados so no ?art=pro */
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          typeof S !== "undefined" && S.mapId === "cripta" &&
          typeof artProMarcoCripta === "function" &&
          artProMarcoCripta(mk, px, py)) return;
      /* etapa 4: marcos minas/coracao/galeria redesenhados no pro */
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          typeof S !== "undefined" &&
          (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID ||
           S.mapId === GALERIA_MAP_ID) &&
          typeof artProMarcoMinas === "function" &&
          artProMarcoMinas(mk, px, py)) return;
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
    /* Marcador de encontro no mapa: baseline "!" rosa; pro (etapa 8)
       losango carmesim com núcleo marfim — cor+forma, sem glifo
       cartoon, mesma posição/leitura. */
    function drawEncounterMark(cx, topY) {
      if (typeof artMode !== "undefined" && artMode === "pro") {
        ctx.fillStyle = "#8D2A35";
        ctx.beginPath();
        ctx.moveTo(cx, topY - 6); ctx.lineTo(cx + 3, topY - 2);
        ctx.lineTo(cx, topY + 2); ctx.lineTo(cx - 3, topY - 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#F3E7CB"; ctx.fillRect(cx - 1, topY - 3, 2, 2);
        return;
      }
      ctx.fillStyle = "#E09AA0";
      ctx.fillRect(cx - 1, topY - 5, 2, 4);
      ctx.fillRect(cx - 1, topY, 2, 2);
    }
    function drawEnt(e) {
      var px = e.x * TILE, py = e.y * TILE;
      /* piloto B/C: atlas primeiro; sem frame, cai no desenho por
         código abaixo (mesma entidade, mesma colisão/lógica) */
      if (typeof artDrawObject === "function" &&
          artDrawObject(e.kind, e.x, e.y, e.ref, performance.now(), e.side)) {
        if (!artPrerender) drawEntOverlay(e); /* animado: fora da camada */
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          typeof S !== "undefined" && S.mapId !== "vila" &&
          typeof artProCastShadow === "function" && !artPrerender)
        artProCastShadow(px + 8, py + 15, 18);
      if (e.kind === "arttree") {
        /* atlas pronto mas sem frame de árvore: código desenha a
           árvore sobre o chão do atlas; carregando/falhou, a camada
           estática já a desenhou (sem duplicar) */
        if (typeof AssetManager !== "undefined" && AssetManager.ready())
          drawTile(e.x, e.y, "T", true);
        return;
      }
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
          if (p.kind === "well" && !artPrerender) drawFlame(px + 14, py + 6, false);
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
          if (!artPrerender) drawMausoleumAnim(px, py);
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
          if (!artPrerender) {
            if (idx === 0) drawHouseFlag(px, py);
            if (h.shop) drawForgeGlow(px, py);
          }
          break;
        }
        case "npc": drawNpc(e.ref); break;
        case "caramujo": { // expansão 08: sprite no mapa, repouso/locomoção lenta
          drawGroundShadow(px + 8, py + 16, 11);
          var cbob = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 22) * 1);
          drawSprite(CARAMUJO_SPR, PAL, px, py + cbob, 1, false);
          drawEncounterMark(px + 8, py + cbob);
          break;
        }
        case "spawnmark": { /* demarcacao do bolsao de spawn pelo
             material da estrutura, posicao/tamanho por hash (sem
             grade): matagal = grama escura + arbusto baixo; cripta =
             musgo e osso; farol = penas/poeira/teia; costa/galeria =
             alga e concha; minas/coracao = cinza e brasa */
          var smh = ((e.x * 73856093) ^ (e.y * 19349663)) >>> 0;
          var smx = px + 2 + (smh % 7), smy = py + 8 + ((smh >> 3) % 5);
          if (e.ref === "vila") {
            ctx.fillStyle = "rgba(30,48,28,0.55)";
            ctx.fillRect(smx, smy + 3, 9, 3); ctx.fillRect(smx + 2, smy + 1, 6, 3);
            ctx.fillStyle = "#33482A";
            ctx.fillRect(smx + 1, smy, 3, 4); ctx.fillRect(smx + 5, smy - 1, 3, 5);
            ctx.fillStyle = "#557653";
            ctx.fillRect(smx + 2, smy, 1, 2); ctx.fillRect(smx + 6, smy - 1, 1, 2);
            ctx.fillRect(smx + 8, smy + 2, 1, 2);
          } else if (e.ref === "cripta") {
            ctx.fillStyle = "rgba(24,22,48,0.5)";
            ctx.fillRect(smx, smy + 3, 9, 3);
            ctx.fillStyle = "#4E6E4B";
            ctx.fillRect(smx + 1, smy + 1, 4, 3); ctx.fillRect(smx + 6, smy + 2, 3, 2);
            ctx.fillStyle = "#C9BFA5";
            ctx.fillRect(smx + 3, smy + 5, 3, 1);
          } else if (e.ref === "interior_do_farol") {
            /* torre: ninho — poeira, penas e teia, nunca mato */
            ctx.fillStyle = "rgba(58,52,46,0.45)";
            ctx.fillRect(smx, smy + 3, 9, 3); ctx.fillRect(smx + 2, smy + 1, 5, 3);
            ctx.fillStyle = "#D8CFBB";
            ctx.fillRect(smx + 1, smy + 2, 3, 1); ctx.fillRect(smx + 6, smy + 4, 3, 1);
            ctx.fillStyle = "rgba(216,207,187,0.6)";
            ctx.fillRect(smx + 4, smy - 1, 1, 3); ctx.fillRect(smx + 7, smy, 1, 2);
          } else if (e.ref === "costa_do_naufragio" ||
                     e.ref === "galeria_inundada") {
            /* praia/agua rasa: alga e concha */
            ctx.fillStyle = "rgba(52,64,58,0.45)";
            ctx.fillRect(smx, smy + 3, 9, 3);
            ctx.fillStyle = "#5F7F6A";
            ctx.fillRect(smx + 1, smy, 1, 5); ctx.fillRect(smx + 4, smy + 1, 1, 4);
            ctx.fillRect(smx + 7, smy, 1, 5);
            ctx.fillStyle = "#E9D9B6";
            ctx.fillRect(smx + 5, smy + 5, 2, 1);
          } else { /* minas/coracao: cinza e brasa */
            ctx.fillStyle = "rgba(30,26,30,0.55)";
            ctx.fillRect(smx, smy + 3, 9, 3); ctx.fillRect(smx + 2, smy + 1, 5, 3);
            ctx.fillStyle = "#89818A";
            ctx.fillRect(smx + 2, smy + 2, 2, 1); ctx.fillRect(smx + 6, smy + 4, 2, 1);
            if (smh % 3 === 0) { ctx.fillStyle = "#E07B39";
              ctx.fillRect(smx + 4, smy + 3, 1, 1); }
          }
          break;
        }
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
          var cpal2 = tierPal(ce.enemy);
          var cbob2 = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 13 + ce.x) * 1.5);
          drawSprite(cspr, cpal2, ce.x * TILE, ce.y * TILE + cbob2, 1, false);
          drawEncounterMark(ce.x * TILE + 8, ce.y * TILE + cbob2);
          break;
        }
        case "costapoint": {
          var cp = COSTA_POINTS[e.ref] || FAROL_POINTS[e.ref]; // r161
          if (typeof artProCostaPoint === "function" &&
              artProCostaPoint(e.ref, px, py)) break;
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
          var mpal2 = tierPal(mfoe.enemy);
          var mbob2 = prefReduceMotion ? 0 : Math.round(Math.sin(tick / 13 + e.x) * 1.5);
          drawSprite(mspr, mpal2, e.x * TILE, e.y * TILE + mbob2, 1, false);
          drawEncounterMark(e.x * TILE + 8, e.y * TILE + mbob2);
          break;
        }
        case "minaspoint": {
          if (typeof artProMinasPoint === "function" &&
              artProMinasPoint(e.ref, px, py)) break;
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
          if (typeof artProMinasPoint === "function" &&
              artProMinasPoint(e.ref, px, py)) break;
          if (e.ref === "tocha_galeria") {
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 7, py + 7, 2, 8);
            ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 5, py + 2, 6, 6);
            ctx.fillStyle = "#FFF3C4"; ctx.fillRect(px + 7, py + 4, 2, 3);
          } else drawMarco({ kind: "placa_galeria" }, px, py);
          break;
        }
        case "marco": drawMarco(e.ref, px, py); break; // r171/r172
        case "coracaocrystal":
          if (typeof artProCoracaoCrystal === "function")
            artProCoracaoCrystal(px, py);
          break;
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
    /* Overlay animado de entidade estática (bandeira/brilho da forja,
       chama do poço, véu do mausoléu): desenhado por quadro, na mesma
       posição da sequência Y-sort em que drawEnt o desenharia. */
    function drawEntOverlay(e) {
      var px = e.x * TILE, py = e.y * TILE;
      if (e.kind === "house" && typeof artMode !== "undefined" &&
          artMode === "signature" && typeof AssetManager !== "undefined" &&
          AssetManager.ready()) {
        /* fumaca (pecas da frente D) na chamine de cada construcao +
           brasa pulsante na boca da fornalha; sem bandeira (sem mastro
           no sprite) nem brilho fora do lugar do desenho por codigo */
        var sidx = HOUSES.indexOf(e.ref);
        var chimney = [[132, 194], [213, 194], [242, 242]][sidx];
        if (chimney && typeof artDrawFrame === "function") {
          var rise = prefReduceMotion ? 0 : (tick % 24) / 3;
          artDrawFrame("pedraverde/signature/smoke-" +
            (prefReduceMotion ? 0 : (tick >> 4) % 2),
            chimney[0] + rise / 2, chimney[1] - rise,
            { alpha: 0.55 - rise / 24 });
        }
        if (e.ref.shop) {
          ctx.globalAlpha = (prefReduceFlash ||
            (prefPixelLight && prefReduceMotion))
            ? 0.75 : 0.55 + 0.35 * Math.abs(Math.sin(tick / 9));
          ctx.fillStyle = "#E07B39"; ctx.fillRect(244, 276, 10, 5);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (e.kind === "house") {
        if (HOUSES.indexOf(e.ref) === 0) drawHouseFlag(px, py);
        if (e.ref.shop) drawForgeGlow(px, py);
      } else if (e.kind === "prop" && e.ref.kind === "well")
        drawFlame(px + 14, py + 6, false);
      else if (e.kind === "mausoleum") drawMausoleumAnim(px, py);
    }
    function entHasOverlay(e) {
      return e.kind === "house" || e.kind === "mausoleum" ||
        (e.kind === "prop" && e.ref.kind === "well");
    }

    /* ---------- Camada de objetos estáticos + sombras (frente G) ----------
       Só Pedraverde com atlas pronto (pro/hybrid): baseline (opt-in)
       e os demais mapas seguem o caminho antigo, entidade a entidade.
       Objetos sem estado/animação (árvores do atlas, casas, props,
       cerca/rocha/arbusto/tronco/junco, mausoléu) e suas sombras de
       contato são pré-renderizados em segmentos por faixa de footY,
       cortados também onde um dinâmico/overlay entra na sequência —
       assim a ordem Y-sort contra NPC/baú/cogumelo/herói/parceiro
       coop é a mesma da lista original, item a item. Dinâmicos
       (NPC, baú com estado/juice, cogumelo coletável) e overlays
       animados continuam por quadro. O fade de copa ao sul do herói
       vira variante do segmento, chaveada pelo conjunto de árvores
       esmaecidas (LRU pequeno); sem fade, 1 blit por segmento visível
       em vez de ~10 drawImage + ~10 pares de elipse por faixa.
       Invalidação: troca de modo/atlas (artInvalidateCaches) ou chave
       artMode:versão do registro divergente. Iluminação, atmosfera e
       dossel desenham depois, como antes. */
    var STATIC_LAYER = null;
    var STATIC_KINDS = { fence: 1, reeds: 1, rock: 1, bush: 1, log: 1,
      prop: 1, mausoleum: 1, house: 1, arttree: 1, sigprop: 1, proprop: 1 };
    function staticEntBox(e) {
      /* caixa generosa: maior frame do piloto é 64×64 assentado pelo
         pé (casa/pinheiro); sombra de contato passa ~3px do pé */
      /* caixa inclui a sombra projetada da silhueta (docs/art/24):
         entardecer alonga p/ leste, noite/Lua p/ oeste, sempre sul */
      if (e.kind === "house")
        return { x: e.x * TILE - 34, y: e.footY - 72, w: 116, h: 96 };
      if (e.kind === "arttree")
        return { x: e.x * TILE - 42, y: e.footY - 72, w: 100, h: 92 };
      if (e.kind === "prop")
        return { x: e.x * TILE - 10, y: e.footY - 40, w: 36, h: 44 };
      if (typeof artMode !== "undefined" && artMode === "signature") {
        /* frames Signature maiores que o tile (mausoleu 48x48, cerca/
           tronco/rocha 32 de largura, barraca 48x32): caixa generosa
           p/ nao cortar no segmento pre-renderizado */
        if (e.kind === "mausoleum")
          return { x: e.x * TILE - 18, y: e.footY - 56, w: 52, h: 60 };
        if (e.kind === "sigprop" && e.ref.kind === "stall")
          return { x: e.x * TILE - 4, y: e.footY - 40, w: 56, h: 44 };
        return { x: e.x * TILE - 10, y: e.footY - 40, w: 36, h: 44 };
      }
      return { x: e.x * TILE - 4, y: e.y * TILE - 4, w: 24, h: 24 };
    }
    function buildStaticSegment(seg, fadeSet) {
      var cv = document.createElement("canvas");
      cv.width = seg.box.w; cv.height = seg.box.h;
      var main = ctx; ctx = cv.getContext("2d");
      artPrerender = true; artPrerenderFade = fadeSet;
      try {
        ctx.imageSmoothingEnabled = false;
        ctx.translate(-seg.box.x, -seg.box.y);
        for (var i = 0; i < seg.ents.length; i++) drawEnt(seg.ents[i]);
      } finally {
        artPrerender = false; artPrerenderFade = null; ctx = main;
      }
      return cv;
    }
    function staticLayer(ents) {
      var key = artMode + ":" + SpriteRegistry.version +
        (typeof artRemasterOn === "function" && artRemasterOn()
          ? ":remaster:" + artProTime() : "");
      if (STATIC_LAYER && STATIC_LAYER.key === key &&
          STATIC_LAYER.ents === ents) return STATIC_LAYER;
      var items = [], seg = null;
      function flush() { if (seg) { items.push(seg); seg = null; } }
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (!STATIC_KINDS[e.kind]) {
          flush();
          items.push({ footY: e.footY, ent: e });
          continue;
        }
        if (!seg || seg.footY !== e.footY) {
          flush();
          seg = { footY: e.footY, ents: [], box: null, cv: null, trees: [] };
        }
        seg.ents.push(e);
        if (e.kind === "arttree") seg.trees.push(e);
        var b = staticEntBox(e);
        if (!seg.box) seg.box = { x: b.x, y: b.y, w: b.w, h: b.h };
        else {
          var x2 = Math.max(seg.box.x + seg.box.w, b.x + b.w);
          var y2 = Math.max(seg.box.y + seg.box.h, b.y + b.h);
          seg.box.x = Math.min(seg.box.x, b.x);
          seg.box.y = Math.min(seg.box.y, b.y);
          seg.box.w = x2 - seg.box.x; seg.box.h = y2 - seg.box.y;
        }
        if (entHasOverlay(e)) {
          flush();
          items.push({ footY: e.footY, overlay: e });
        }
      }
      flush();
      STATIC_LAYER = { key: key, ents: ents, items: items,
        variants: new Map(), builds: 0, variantBuilds: 0 };
      for (var j = 0; j < items.length; j++)
        if (items[j].ents) items[j].id = j;
      /* construção preguiçosa por segmento visível: o custo único se
         espalha pelos primeiros quadros em vez de travar o quadro em
         que o atlas fica pronto (junto da reconstrução do terreno) */
      return STATIC_LAYER;
    }
    /* Conjunto de copas esmaecidas agora (mesma regra de artDrawObject:
       árvore de verdade, não sub-bosque, ao sul do herói). */
    function currentFadeSet() {
      var set = null;
      for (var y = S.py + 1; y <= S.py + 2; y++)
        for (var x = S.px - 1; x <= S.px + 1; x++)
          if (MAP[y] && MAP[y][x] === "T" && hash2(x, y, 403) <
              (typeof artMode !== "undefined" &&
               artMode === "signature" ? 0.55 : 0.42)) {
            if (!set) set = {};
            set[x + "," + y] = 1;
          }
      return set;
    }
    function drawStaticSegment(layer, seg, fadeSet) {
      var b = seg.box;
      var x0 = Math.max(b.x, CAM.rx), y0 = Math.max(b.y, CAM.ry);
      var x1 = Math.min(b.x + b.w, CAM.rx + CAM.viewW);
      var y1 = Math.min(b.y + b.h, CAM.ry + CAM.viewH);
      if (x1 <= x0 || y1 <= y0) return;
      var cv = seg.cv;
      if (fadeSet && seg.trees.length) {
        var keys = [];
        for (var i = 0; i < seg.trees.length; i++) {
          var t = seg.trees[i], k = t.x + "," + t.y;
          if (fadeSet[k]) keys.push(k);
        }
        if (keys.length) {
          var vk = seg.id + "|" + keys.join(";");
          cv = layer.variants.get(vk);
          if (cv) { layer.variants.delete(vk); layer.variants.set(vk, cv); }
          else {
            cv = buildStaticSegment(seg, fadeSet);
            layer.variantBuilds++;
            layer.variants.set(vk, cv);
            if (layer.variants.size > 16)
              layer.variants.delete(layer.variants.keys().next().value);
          }
        }
      }
      if (!cv) { cv = seg.cv = buildStaticSegment(seg, null); layer.builds++; }
      ctx.drawImage(cv, x0 - b.x, y0 - b.y, x1 - x0, y1 - y0,
        x0, y0, x1 - x0, y1 - y0);
    }
    function staticLayerStats() {
      if (!STATIC_LAYER) return null;
      var bytes = 0, segs = 0, built = 0, statics = 0;
      STATIC_LAYER.items.forEach(function (it) {
        if (it.ents) { segs++; statics += it.ents.length; }
        if (it.cv) { built++; bytes += it.cv.width * it.cv.height * 4; }
      });
      var vbytes = 0;
      STATIC_LAYER.variants.forEach(function (cv) {
        vbytes += cv.width * cv.height * 4;
      });
      return { segments: segs, builtSegments: built, staticEnts: statics,
        items: STATIC_LAYER.items.length,
        builds: STATIC_LAYER.builds,
        variants: STATIC_LAYER.variants.size,
        variantBuilds: STATIC_LAYER.variantBuilds,
        bytes: bytes, variantBytes: vbytes };
    }
    /* Sequência de entidades da exploração com herói/parceiro
       intercalados pelo pé. Com atlas pronto na vila usa a camada
       estática; fora disso, o laço original entidade a entidade. */
    function drawExploreEnts(ents, heroFoot, partnerFoot, coopDraw, now) {
      var layered = S.mapId === "vila" &&
        typeof artActive === "function" && artActive("vila") &&
        typeof AssetManager !== "undefined" && AssetManager.ready();
      var items = layered ? staticLayer(ents).items : ents;
      var fadeSet = layered ? currentFadeSet() : null;
      var heroDrawn = false, partnerDrawn = partnerFoot === null;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!partnerDrawn && partnerFoot <= heroFoot && it.footY > partnerFoot) {
          coopDraw.drawPartner(now); partnerDrawn = true;
        }
        if (!heroDrawn && it.footY > heroFoot) { drawHeroExplore(now); heroDrawn = true; }
        if (!partnerDrawn && partnerFoot > heroFoot && it.footY > partnerFoot) {
          coopDraw.drawPartner(now); partnerDrawn = true;
        }
        if (!layered) {
          if (rectVisible(it.bx, it.by, it.bw, it.bh, TILE)) drawEnt(it);
        } else if (it.ents) drawStaticSegment(STATIC_LAYER, it, fadeSet);
        else if (it.overlay) {
          if (rectVisible(it.overlay.bx, it.overlay.by,
              it.overlay.bw, it.overlay.bh, TILE)) drawEntOverlay(it.overlay);
        } else if (rectVisible(it.ent.bx, it.ent.by, it.ent.bw, it.ent.bh, TILE))
          drawEnt(it.ent);
      }
      if (!partnerDrawn && partnerFoot <= heroFoot) coopDraw.drawPartner(now);
      if (!heroDrawn) drawHeroExplore(now);
      if (!partnerDrawn && partnerFoot > heroFoot) coopDraw.drawPartner(now);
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
    function drawClassWeaponOverlay(x, y, u, flip, pose, pubEquip, pubWeaponType, orient) {
      /* Fase 2: na batalha do Capítulo II o overlay é a arma ativa
         do encontro (a troca do Patrulheiro aparece na tela). */
      var it = pubEquip
        ? (pubEquip.espada ? { rarity: pubEquip.espada[0], luaArte: pubEquip.espada[1] } : null)
        : (S.battle && S.battle.chapter === 2)
        ? activeWeaponItem(S.battle) : equippedItemForSlot("espada");
      /* visual-20 r5: classe visivel na batalha remaster — faixa de
         acento + emblema no torso e arma 1.5x com contorno firme
         (antes arma de 1 celula sumia no corpo, classe invisivel) */
      var rem5 = typeof artRemasterOn === "function" && artRemasterOn();
      if (rem5 && orient !== "up" && !pubEquip && typeof CLASS_POSE !== "undefined") {
        var spec5 = CLASS_POSE[S.player && S.player.class] ||
          CLASS_POSE.cavaleiro;
        ctx.fillStyle = spec5.accent;
        ctx.fillRect(x - 3 * u, y - 7 * u, 6 * u, Math.max(2, u - 1));
        ctx.fillStyle = "#201B14";
        ctx.beginPath();
        ctx.moveTo(x, y - 7 * u - 2); ctx.lineTo(x + u * 0.6, y - 6.5 * u);
        ctx.lineTo(x, y - 6 * u + 2); ctx.lineTo(x - u * 0.6, y - 6.5 * u);
        ctx.closePath(); ctx.fill();
      }
      if (!it) return;
      /* de costas a mao da arma troca de lado na tela (frente: mao
         esquerda a direita do observador; costas: a esquerda) */
      var flipE = orient === "up" ? !flip : flip;
      var type = pubEquip ? (pubWeaponType || "espada") : itemWeaponType(it), dir = flipE ? -1 : 1;
      var luaArte = pubEquip ? it.luaArte : luaArteOf(it);
      if (luaArte && LUA_WEAPONS[luaArte]) {
        /* Arma da Lua: mapa próprio empunhado afastado do corpo,
           seguindo a mão que balança; rosto livre. */
        var luaW = (orient === "up" && LUA_WEAPONS_UP[luaArte]) ||
          (orient === "side" && LUA_WEAPONS_SIDE[luaArte]) || LUA_WEAPONS[luaArte];
        var luaPal = Object.assign({}, PAL, LUA_PAL,
          { J: "#2a1620", U: "#8e2f3e", Q: "#4a2432", r: "#ff6a55", w: "#e8dcc0" });
        var luaDy = y - 18 * u + (pose ? Math.max(-1, Math.min(1, Math.round(pose.aR || 0))) * u : 0);
        /* garra: grip x12 -> mao estendida x14 (origem +2);
           presas duplas ja nascem nas duas luvas */
        var luaOx = -8;
        if (u >= 2)
          drawSprite32(weaponMap32Cached(luaW, luaPal, "lua:" + luaArte, flipE),
            luaPal, x + luaOx * u, luaDy, u, flipE);
        else
          drawSprite(luaW, luaPal, x + luaOx * u, luaDy, u, flipE);
        return;
      }
      var wmap = WEAPON_MAPS[type] || WEAPON_MAPS.espada;
      var wpal = Object.assign({}, PAL, {
        W: "#D7DEE6", V: "#7F8FA0", a: "#B08D57",
        t: "#5E3A22", N: "#7A4A21", d: "#4A2E18", q: "#9A86C8",
        g: RARITY_GEM[it.rarity] || "#C7CDD6" });
      var wDy = y - 16 * u + (pose ? Math.max(-1, Math.min(1, Math.round(pose.aR || 0))) * u : 0);
      /* cabo x14 dentro da luva estendida (x13-15): mesma origem
         do corpo, mao envolve o cabo em vez de flutuar ao lado */
      if (u >= 2)
        drawSprite32(weaponMap32Cached(wmap, wpal, type, flipE), wpal,
          x - 8 * u, wDy, u, flipE);
      else
        drawSprite(wmap, wpal, x - 8 * u, wDy, u, flipE);
    }
    /* Equipamento visível (Etapa 2C, refeito): camadas de pixels
       alinhadas ao mapa do herói (rosto linhas 4–7 intocado), cada
       peça com rampa de 3 tons do material da raridade — luz, base
       e sombra — e detalhe próprio (emblema, penacho, cravo).
       M = luz, m = base, d = sombra, g = gema. */
    var EQ_ = "................";
    /* Frente simplificada (100exec): clusters grandes alinhados aos
       marcos do corpo, so M/m/d e um acento g (amuleto/anel). */
    /* Overflow (Christyan 2026-12-19): equipamento pode expandir
       alem da caixa 16 do corpo — chifres do capacete e braco
       estendido (manga+luva) vivem numa grade 20x18 com margem
       de 2 celulas; corpo intocado, peca e adicao. Capacete
       cobre TODA a area do cabelo (uniao dos estilos de
       appearance.js: topo y1, laterais x2-3/x12-13, longo ate
       y11, rabo x13-14) sem tocar olhos (y6) nem rosto. */
    var EQ20 = "....................";
    var EQUIP_LAYERS = {
      elmo: [".dd..............dd.",
        "..dd............dd..",
        "...dd..........dd...",
        "......MMMMMMMM......",
        ".....MMmmmmmmMM.....",
        ".....mmmmmmmmmm.....",
        "....mm........mm....",
        "....mm........mmm...",
        "....mm........mmm...",
        "....mm........mmm...",
        "....mm........mmm...",
        "....mm.........mm...",
        "....mm.........mm...",
        "....mm.........mm...",
        EQ20, EQ20, EQ20, EQ20],
      armadura: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..mmmmmmmmmmmm..",
        "....mmmmmmmm....",
        "....mmmmmmmm....",
        "....dddddddd....",
        EQ_,
        EQ_, EQ_, EQ_],
      escudo: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        ".dd.............",
        "dMd.............",
        "dmd.............",
        "dmd.............",
        ".dd.............",
        ".d..............",
        EQ_, EQ_],
      /* Braco estendido: ombro (x3/x12,y8, pauldron da armadura)
         -> cotovelo (x2/x13,y9, mao original do corpo) -> pulso
         (x1/x14,y10) -> luva alem do corpo (x0/x15,y10-11).
         Mao afastada da espaco a arma: cabo em x14, lamina
         x14-15 vertical longe da cabeca (x3-12). */
      luvas: [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....mm........mm....",
        "...mmd........dmm...",
        "..dd............dd..",
        EQ20, EQ20, EQ20, EQ20],
      botas: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "....mmm..mmm....",
        "....ddd..ddd...."],
      amuleto: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "......dddd......",
        ".......g........",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      anel: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............gg",
        "..............dd",
        EQ_, EQ_, EQ_, EQ_]
    };
    /* Costas/lado (playtest 2026-12-19): antes EQUIP_LAYERS (frente)
       era reusada em toda orientacao — gema do peito, pingente e
       abertura do elmo apareciam de costas. Cada slot ganha mapa
       proprio de costas (up: placa dorsal, nuca fechada, corrente
       sem pingente, verso do escudo com correias, calcanhar) e de
       lado (side: perfil, escudo de perfil, pingente na borda do
       peito). Personagem antigo intacto; so a camada muda. */
    /* Costas simplificadas (100exec): nuca fechada, placa dorsal
       unica, zero acento frontal. */
    var EQUIP_LAYERS_UP = {
      /* costas: nuca e cabelo longo/rabo cobertos ate y12 */
      elmo: [".dd..............dd.",
        "..dd............dd..",
        "...dd..........dd...",
        "......MMMMMMMM......",
        ".....MMmmmmmmMM.....",
        ".....mmmmmmmmmm.....",
        ".....mmmmmmmmmm.....",
        ".....mmmmmmmmmm.....",
        ".....mmmmmmmmmm.....",
        ".....mmmmmmmmmm.....",
        "....mm.mmmmmm.mm....",
        "....mm...mm...mm....",
        "....mm...mm...mm....",
        "....mm...mm...mm....",
        ".........mm.........",
        EQ20, EQ20, EQ20],
      armadura: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..mmmmmmmmmmmm..",
        "....mmmddmmm....",
        "....mmmddmmm....",
        "....dddddddd....",
        EQ_,
        EQ_, EQ_, EQ_],
      escudo: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        ".dd.............",
        "dmd.............",
        "ddd.............",
        "dmd.............",
        ".dd.............",
        ".d..............",
        EQ_, EQ_],
      luvas: [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....mm........mm....",
        "...mmd........dmm...",
        "..dd............dd..",
        EQ20, EQ20, EQ20, EQ20],
      botas: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "....mmm..mmm....",
        "....ddd..ddd...."],
      amuleto: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "......dddd......",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      anel: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............gg",
        "..............dd",
        EQ_, EQ_, EQ_, EQ_]
    };
    /* Lateral simplificada (100exec): perfil estreito, um ombro,
       escudo como faixa, mao da arma na frente. */
    var EQUIP_LAYERS_SIDE = {
      /* lado: chifre traseiro em overflow, guarda traseira cobre
         cabelo longo/rabo (x1-4), olho (x10,y6) livre */
      elmo: ["..dd................",
        "...ddd..............",
        "....dd.MMMMM........",
        ".....MMmmmmmm.......",
        "....Mmmmmmmmmmm.....",
        "....mmmmmmmmmmm.....",
        "....dmm.............",
        "...dmm..............",
        "...dmm..............",
        "...dmm..............",
        "...dmm..............",
        "....mm..............",
        "....mm..............",
        "....m...............",
        EQ20, EQ20, EQ20, EQ20],
      armadura: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..mmmmmmmmmmm...",
        "....mmmmmmm.....",
        "....mmmmmmm.....",
        "....ddddddd.....",
        EQ_,
        EQ_, EQ_, EQ_],
      escudo: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..dd............",
        "..dm............",
        "..dm............",
        "..dm............",
        "..dd............",
        EQ_, EQ_, EQ_],
      /* lado: braco de tras ombro x3->cotovelo x2->luva x0;
         braco da arma ombro x11->cotovelo x12->luva x15 */
      luvas: [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....mm.......mm.....",
        "...mmd........dmm...",
        "..dd............dd..",
        EQ20, EQ20, EQ20, EQ20],
      botas: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...mmm..mmm.....",
        "...ddd..ddd....."],
      amuleto: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "........dd......",
        ".........g......",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      anel: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............gg",
        "..............dd",
        EQ_, EQ_, EQ_, EQ_]
    };
    /* Pecas da Lua: mesmo principio — olho/coracao sao pingente de
       peito (de costas so a corrente), elmo/veu fecham a nuca,
       manto de costas cobre o torso, escudo mostra o verso. */
    /* Lua costas simplificada (100exec): painel unico, sem acento frontal. */
    var LUA_LAYERS_UP = {
      "iris": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "......JJJJ......",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      "elmo_vigia": ["JJ................JJ",
        ".JJ..............JJ.",
        "..JJJJ........JJJJ..",
        "......UUUUUUUU......",
        ".....UUQQQQQQUU.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        "....QQ.JJJJJJ.QQ....",
        "....QQ...JJ...QQ....",
        "....QQ...JJ...QQ....",
        "....QQ...JJ...QQ....",
        ".........JJ.........",
        EQ20, EQ20, EQ20],
      "anel": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............rJ",
        "..............JJ",
        EQ_, EQ_, EQ_, EQ_],
      "luvas": [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....UU........UU....",
        "...UUJ........JUU...",
        "..JJ............JJ..",
        EQ20, EQ20, EQ20, EQ20],
      "botas": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "....UUU..UUU....",
        "....JJJ..JJJ....",
        "...JJJJ..JJJJ..."],
      "manto": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...JJJJJJJJJJ...",
        "...UUUUUUUUUU...",
        "...UUUUrrUUUU...",
        "...UUUUUUUUUU...",
        "...QQQQQQQQQQ...",
        "....QQQQQQQQ....",
        "....JJJJJJJJ....",
        EQ_],
      "veu": [EQ20, EQ20,
        "......UUUUUUUU......",
        ".....UUQQQQQQUU.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        ".....QQQQQQQQQQ.....",
        "....QQ.JJJJJJ.QQ....",
        "....QQ...JJ...QQ....",
        "....QQ...JJ...QQ....",
        "....QQ...JJ...QQ....",
        ".........JJ.........",
        EQ20, EQ20, EQ20],
      "coracao": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "......JJJJ......",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      "couraca": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...UUQQQQQQUU...",
        "...UUUUJJUUUU...",
        "....UUUJJUUU....",
        "....QQQQQQQQ....",
        ".....JJJJJJ.....",
        EQ_, EQ_, EQ_],
      "escudo": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        ".JJ.............",
        "JUJ.............",
        "JJJ.............",
        "JUJ.............",
        ".JJ.............",
        ".J..............",
        EQ_, EQ_]
    };
    /* Lua lateral simplificada (100exec): perfil estreito. */
    var LUA_LAYERS_SIDE = {
      "iris": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "........JJ......",
        ".........rr.....",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      "elmo_vigia": ["..JJ................",
        "...JJJ..............",
        "....JJ.UUUUU........",
        ".....UUQQQQrr.......",
        "....UQQQQQQQQQQ.....",
        "....QQQQQQQQQQQ.....",
        "....JQQ.............",
        "...JQQ..............",
        "...JQQ..............",
        "...JQQ..............",
        "...JQQ..............",
        "....QQ..............",
        "....QQ..............",
        "....Q...............",
        EQ20, EQ20, EQ20, EQ20],
      "anel": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............rJ",
        "..............JJ",
        EQ_, EQ_, EQ_, EQ_],
      "luvas": [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....UU.......UU.....",
        "...UUJ........JUU...",
        "..JJ............JJ..",
        EQ20, EQ20, EQ20, EQ20],
      "botas": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...UUU..UUU.....",
        "...QQQ..QQQ.....",
        "...JJJJ.JJJJ...."],
      "manto": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...JJJJJJJJ.....",
        "...UUUU.........",
        "...UUUU.........",
        "...QQQQ.........",
        "...QQQQ.........",
        "...QQQ..........",
        "...JJJ..........",
        EQ_],
      "veu": [EQ20, EQ20,
        ".......UUUUU........",
        ".....UUQQQQrr.......",
        "....UQQQQQQQQQQ.....",
        "....QQQQQQQQQQQ.....",
        "....JQQ.............",
        "...JQQ..............",
        "...JQQ..............",
        "...JQQ..............",
        "...JQQ..............",
        "....QQ..............",
        "....QQ..............",
        "....Q...............",
        EQ20, EQ20, EQ20, EQ20],
      "coracao": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "........JJ......",
        ".........rr.....",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_],
      "couraca": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "....UUUUUUU.....",
        "....UUUUUUU.....",
        "....UUUUUUU.....",
        "....QQQQQQQ.....",
        ".....JJJJJ......",
        EQ_, EQ_, EQ_],
      "escudo": [EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        EQ_,
        "...J............",
        "...U............",
        "...U............",
        "...U............",
        "...J............",
        EQ_, EQ_, EQ_]
    };
    /* Armas da Lua de costas/lado: menores e sem o branco chapado
       da frente (validacao: garra lia como clava desproporcional);
       de costas so o dorso da garra/presas, sem fio nem olho. */
    /* Armas Lua de costas (100exec): mesma garra, presas sem acento. */
    var LUA_WEAPONS_UP = {
      "garra": ["..............ww",
        "..............ww",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        ".............JJJ",
        "..............J.",
        "..............J.",
        EQ_, EQ_, EQ_, EQ_, EQ_],
      "presas": ["ww............ww",
        "ww............ww",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "JJJ..........JJJ",
        ".J............J.",
        ".J............J.",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_]
    };
    /* Armas Lua laterais (100exec): perfil curto, grip na mao. */
    var LUA_WEAPONS_SIDE = {
      "garra": ["..............ww",
        "..............ww",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        "..............wJ",
        ".............JJJ",
        "..............J.",
        "..............J.",
        EQ_, EQ_, EQ_, EQ_, EQ_],
      "presas": ["ww............ww",
        "ww............ww",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "JJJ..........JJJ",
        ".J............J.",
        ".J............J.",
        EQ_, EQ_, EQ_, EQ_, EQ_, EQ_]
    };
    var RAMP_CACHE = {}, WHITE_PAL = { M: "#fff", m: "#fff", d: "#fff", g: "#fff", e: "#fff", s: "#fff", a: "#fff", t: "#fff", J: "#fff", U: "#fff", Q: "#fff", r: "#fff", w: "#fff", W: "#fff", V: "#fff", N: "#fff", q: "#fff" }, LUA_EQUIP_PAL = null, TIER_PAL_CACHE = {};
    function tierPal(id) { if (!TIER2_PALS[id]) return PAL; if (!TIER_PAL_CACHE[id]) TIER_PAL_CACHE[id] = Object.assign({}, PAL, TIER2_PALS[id]); return TIER_PAL_CACHE[id]; }
    function rarityRamp(hex) {
      if (RAMP_CACHE[hex]) return RAMP_CACHE[hex];
      var n = parseInt(hex.slice(1), 16);
      var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      function tone(f, add) {
        var rr = Math.min(255, Math.round(r * f + add));
        var gg = Math.min(255, Math.round(g * f + add));
        var bb = Math.min(255, Math.round(b * f + add));
        return "#" + ((1 << 24) + (rr << 16) + (gg << 8) + bb).toString(16).slice(1);
      }
      return RAMP_CACHE[hex] = { M: tone(1.0, 36), m: hex, d: tone(0.55, 0), g: tone(1.25, 60),
        e: tone(1.35, 90), s: tone(0.34, 0), a: "#C9A66B", t: "#7A5C2E" };
    }
    /* Etapa 8 pro: equipamento veste material, raridade é acento.
       A rampa histórica pinta o corpo inteiro na cor da gema (set
       mítico = mancha rosa, rosto/arma somem — gate 04). No pro a
       base mistura a gema com bronze gasto/carvão e só a gema (g)
       mantém a cor viva da raridade. */
    /* sprites-10 r4/r6 (valor+material): a rampa unica bege fazia
       elmo/armadura/escudo/luvas lerem uma massa so a 32px. Cada
       familia de slot veste seu material — aco frio (elmo,
       armadura, escudo), couro quente (luvas, botas), ouro
       (amuleto, anel) — com salto de valor M>m>d maior que o
       historico; a raridade segue na gema viva (g) e no tingimento.
       Metal salta, couro fica no meio, ouro brilha: material le
       por valor mesmo em cinza/noite. */
    /* equipamentos-100 r11-20: hue shifting por material — luz
       aquece (marfim), sombra esfria (violeta/azul); rampa reta
       lia pedra/plastico. e=especular, s=sombra profunda,
       a=trim bronze, t=trim escuro/couro. */
    var SLOT_MATERIAL_PRO = {
      elmo:     [[184,194,204],[102,120,138],[46,56,72]],
      armadura: [[172,184,198],[88,106,126],[38,48,64]],
      escudo:   [[190,198,208],[112,128,146],[48,58,74]],
      luvas:    [[158,116,76],[116,80,48],[58,40,28]],
      botas:    [[150,108,68],[104,72,44],[50,34,24]],
      amuleto:  [[224,192,128],[172,134,76],[96,68,34]],
      anel:     [[224,192,128],[172,134,76],[96,68,34]]
    };
    function rarityRampPro(hex, slot) {
      var mat = SLOT_MATERIAL_PRO[slot] || SLOT_MATERIAL_PRO.armadura;
      var key = "pro" + hex + (slot || "");
      if (RAMP_CACHE[key]) return RAMP_CACHE[key];
      var n = parseInt(hex.slice(1), 16);
      var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      function mix(base, f) {
        var rr = Math.round(r * f + base[0] * (1 - f));
        var gg = Math.round(g * f + base[1] * (1 - f));
        var bbb = Math.round(b * f + base[2] * (1 - f));
        return "#" + ((1 << 24) + (rr << 16) + (gg << 8) + bbb).toString(16).slice(1);
      }
      /* tint baixo: rar5 fundia material (validacao sprites-10);
         raridade vive na gema/trim/forma, nao na massa */
      return RAMP_CACHE[key] = {
        M: mix(mat[0], 0.08), m: mix(mat[1], 0.10),
        d: mix(mat[2], 0.08), g: hex,
        e: mix([250,244,226], 0.10), s: mix([22,24,38], 0.10),
        a: mix([201,166,107], 0.35), t: mix([96,64,36], 0.25)
      };
    }
    /* Camada derivada da pose do ciclo novo: botas nascem dos pés
       do mapa composto (acompanham o passo), luvas/anel nas mãos
       que balançam. Sem pose, camadas estáticas de sempre. */
    function equipPoseLayer(slot, pose, orient, map) {
      /* grade 20 com margem: braco estendido acompanha o balanco
         (ombro fixo, cotovelo/pulso/luva descem com a pose) */
      var rows = [];
      for (var i = 0; i < 16; i++) rows.push(new Array(20).fill("."));
      function clampY(y) { return Math.max(0, Math.min(14, y)); }
      function put(x, y, ch) { /* x em coords do corpo 16 */
        if (y >= 0 && y < 16 && x >= -2 && x < 18) rows[y][x + 2] = ch;
      }
      if (slot === "botas" && map) {
        for (var y = 14; y < 16; y++)
          for (var x = 0; x < 16; x++)
            if (map[y][x] === "F") put(x, y, y === 15 ? "d" : "m");
      } else if (slot === "luvas" && orient !== "side") {
        var dL = Math.round(pose.aL || 0), dR = Math.round(pose.aR || 0);
        /* manga ombro->cotovelo, luva alem do corpo */
        put(2, 9 + dL, "m"); put(3, 9, "m");
        put(1, 10 + dL, "m"); put(2, 10 + dL, "m"); put(3, 10 + dL, "d");
        put(0, 11 + dL, "d"); put(1, 11 + dL, "d");
        put(12, 9, "m"); put(13, 9 + dR, "m");
        put(12, 10 + dR, "d"); put(13, 10 + dR, "m"); put(14, 10 + dR, "m");
        put(14, 11 + dR, "d"); put(15, 11 + dR, "d");
      } else if (slot === "luvas") {
        var dB = Math.round(pose.aL || 0);
        var dF = Math.round(typeof pose.handDy === "number"
          ? pose.handDy : pose.aR || 0);
        put(2, 9 + dB, "m"); put(3, 9, "m");
        put(1, 10 + dB, "m"); put(2, 10 + dB, "m"); put(3, 10 + dB, "d");
        put(0, 11 + dB, "d"); put(1, 11 + dB, "d");
        put(11, 9, "m"); put(12, 9 + dF, "m");
        put(12, 10 + dF, "d"); put(13, 10 + dF, "m"); put(14, 10 + dF, "m");
        put(14, 11 + dF, "d"); put(15, 11 + dF, "d");
      } else if (slot === "anel") {
        var ay = clampY(10 + Math.round(orient === "side" &&
          typeof pose.handDy === "number" ? pose.handDy : pose.aR || 0));
        put(14, ay, "g"); put(15, ay, "g");
        put(14, ay + 1, "d"); put(15, ay + 1, "d");
      } else return null;
      return rows.map(function (r) { return r.join(""); });
    }
    /* equipamentos-100 r51-60: armas como mapa de pixels com
       geometria propria (lamina diagonal com fio/sombra, guarda,
       grip na mao, pomo) — retangulo escalado em batalha (u=5)
       era o bloco estranho do playtest. Mao ancora em (12,10). */
    /* Armas simplificadas (100exec): silhueta propria, grip em
       (12,10) na mao, fora da caixa do rosto, um acento g. */
    var WEAPON_MAPS = {
      espada: ["..............W.",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        ".............aaa",
        "..............t.",
        "..............t.",
        "..............a.",
        EQ_, EQ_, EQ_],
      adaga: [EQ_,
        EQ_,
        EQ_,
        EQ_,
        "..............W.",
        "..............WV",
        "..............WV",
        "..............WV",
        "..............WV",
        ".............aaa",
        "..............t.",
        "..............a.",
        EQ_, EQ_, EQ_, EQ_],
      arco: [EQ_,
        EQ_,
        EQ_,
        "..............a.",
        ".............dNN",
        ".............dNN",
        ".............d.N",
        ".............dNN",
        ".............dNN",
        ".............t.N",
        "............tt.N",
        ".............d.N",
        ".............dNN",
        "..............a.",
        EQ_, EQ_],
      cajado: [EQ_,
        "............qqq.",
        "............qgq.",
        ".............a..",
        ".............N..",
        ".............N..",
        ".............N..",
        ".............N..",
        ".............N..",
        "............tt..",
        "............tt..",
        ".............N..",
        ".............a..",
        EQ_, EQ_, EQ_],
      /* alaude: braco fino pra cima, corpo redondo embaixo */
      maca: [EQ_,
        ".............dd.",
        ".............t..",
        ".............t..",
        ".............t..",
        ".............t..",
        "............tt..",
        "...........aaa..",
        "..........aWaa..",
        "..........aaad..",
        "..........a.da..",
        "..........aaa...",
        "...........a....",
        EQ_, EQ_, EQ_]
    };
    /* equipamentos-100exec: o equipamento e UMA silhueta composta
       antes do drawSprite. Antes cada slot era um sprite separado e
       ganhava contorno/luz proprios — o conjunto lia como blocos
       deslocados. Aqui as camadas so decidem a cor final de cada
       celula da grade 16x16; contorno e luz acontecem uma vez, na
       uniao. Acento unico: gema so em amuleto/anel/arma. */
    var EQUIP_COMPOSITE_CACHE = {}, EQUIP_COMPOSITE_KEYS = [];
    var EQUIP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    function equipComposite(entries, orient, white) {
      var sig = orient + (white ? "|w" : "") + entries.map(function (e) {
        return e.slot + ":" + e.it.rarity + ":" + (e.luaArte || "") + ":" +
          e.dy + ":" + e.layer.join("/");
      }).join("|");
      var hit = EQUIP_COMPOSITE_CACHE[sig];
      if (hit) return hit;
      /* grade 20x18: margem de overflow (chifres/braco) em volta
         da caixa 16 do corpo, que fica em (2,2) */
      var rows = [], pal = {}, byColor = {}, next = 0;
      for (var y = 0; y < 18; y++) rows.push(new Array(20).fill("."));
      entries.forEach(function (e) {
        var ox = (16 - (e.layer[0] || EQ_).length) / 2;
        var oy = e.layer.length > 16 ? 16 - e.layer.length : 0;
        for (var ry = 0; ry < e.layer.length; ry++) {
          var ty = ry + oy + e.dy + 2;
          if (ty < 0 || ty > 17) continue;
          var row = e.layer[ry] || EQ_;
          for (var rx = 0; rx < row.length; rx++) {
            var tx = rx + ox + 2;
            if (tx < 0 || tx > 19) continue;
            var col = e.pal[row[rx]];
            if (!col) continue;
            var ch = byColor[col];
            if (!ch) {
              ch = EQUIP_CHARS[next++];
              byColor[col] = ch; pal[ch] = col;
            }
            rows[ty][tx] = ch;
          }
        }
      });
      var out = { map: rows.map(function (r) { return r.join(""); }), pal: pal };
      EQUIP_COMPOSITE_CACHE[sig] = out;
      EQUIP_COMPOSITE_KEYS.push(sig);
      if (EQUIP_COMPOSITE_KEYS.length > 96)
        delete EQUIP_COMPOSITE_CACHE[EQUIP_COMPOSITE_KEYS.shift()];
      return out;
    }
    /* Equipamento 32x32 com LOD (decisao Christyan 2026-12-19,
       bancada equip-densidade 6,5/10): grade do equipamento dobra
       (celula = metade da do corpo 16, corpo intocado) onde a peca
       e vista grande — batalha/arena (u>=2). Na exploracao (u=1)
       o detalhe fino colapsaria em ruido: LOD simplificado = mapas
       16 de sempre. Nao e upscale: a silhueta 16 vira base e o
       desenho 32 nasce nela — luz NW e sombra SE so na borda da
       silhueta (nunca grade no torso), detalhe contido por slot
       (rebite, costura central, emblema, biqueira, fio da lamina),
       um acento por peca e contorno fechado de 1 celula da grade
       nova. Equipamento segue adicao: nao expande sobre rosto,
       bracos, maos, peito, pernas ou pes alem do contorno. */
    var EQUIP32_CACHE = {}, EQUIP32_KEYS = [];
    function equip32Char(byColor, pal, col, nextRef) {
      var ch = byColor[col];
      if (!ch) {
        ch = EQUIP_CHARS[nextRef.n++];
        byColor[col] = ch; pal[ch] = col;
      }
      return ch;
    }
    function equipComposite32(entries, orient, white) {
      var sig = "32|" + orient + (white ? "|w" : "") + entries.map(function (e) {
        return e.slot + ":" + e.it.rarity + ":" + (e.luaArte || "") + ":" +
          e.dy + ":" + e.layer.join("/");
      }).join("|");
      var hit = EQUIP32_CACHE[sig];
      if (hit) return hit;
      var pal = {}, byColor = {}, nextRef = { n: 0 };
      var grid = []; /* 40x36: overflow x2, corpo em (4,4) */
      for (var y = 0; y < 36; y++) grid.push(new Array(40).fill(null));
      entries.forEach(function (e) {
        var ox = (16 - (e.layer[0] || EQ_).length) / 2;
        var oy = e.layer.length > 16 ? 16 - e.layer.length : 0;
        for (var ry = 0; ry < e.layer.length; ry++) {
          var ty = ry + oy + e.dy + 2;
          if (ty < 0 || ty > 17) continue;
          var row = e.layer[ry] || EQ_;
          for (var rx = 0; rx < row.length; rx++) {
            var tx = rx + ox + 2;
            if (tx < 0 || tx > 19) continue;
            var col = e.pal[row[rx]];
            if (!col) continue;
            var ch = equip32Char(byColor, pal, col, nextRef);
            for (var sy = 0; sy < 2; sy++) for (var sx = 0; sx < 2; sx++)
              grid[ty * 2 + sy][tx * 2 + sx] =
                { ch: ch, slot: e.slot, src: row[rx], pal: e.pal, lua: !!e.luaArte };
          }
        }
      });
      function recolor(cell, key) {
        if (!cell || !cell.pal[key]) return;
        cell.ch = equip32Char(byColor, pal, cell.pal[key], nextRef);
        cell.src = key;
      }
      var LIGHT = { M: "e", m: "M", d: "m", U: "w", Q: "U", J: "Q" };
      var DARK = { M: "m", m: "d", d: "s", U: "Q", Q: "J", J: "J" };
      var yy, xx, cell;
      for (yy = 0; yy < 36; yy++) for (xx = 0; xx < 40; xx++) {
        cell = grid[yy][xx];
        if (!cell) continue;
        var above = yy > 0 ? grid[yy - 1][xx] : null;
        var below = yy < 35 ? grid[yy + 1][xx] : null;
        var right = xx < 39 ? grid[yy][xx + 1] : null;
        /* volume na borda da silhueta, nao por celula: topo acende,
           base e lado SE escurecem — torso sem grade/janela */
        if ((!above || above.slot !== cell.slot) && LIGHT[cell.src])
          recolor(cell, LIGHT[cell.src]);
        else if ((!below || below.slot !== cell.slot) && DARK[cell.src])
          recolor(cell, DARK[cell.src]);
        else if ((!right || right.slot !== cell.slot) && xx % 2 === 1 &&
            DARK[cell.src] && cell.slot !== "amuleto" && cell.slot !== "anel")
          recolor(cell, DARK[cell.src]);
      }
      /* detalhe autoral por slot, esparso (1 acento): coordenadas
         da grade 32 sobre os marcos do corpo; so pinta onde a peca
         ja existe, nunca cria massa nova sobre o corpo */
      function detail(slot, x, y, keyLua, keyGen) {
        if (x < 0 || x > 39 || y < 0 || y > 35) return;
        var c = grid[y][x];
        if (c && c.slot === slot) recolor(c, c.lua ? keyLua : keyGen);
      }
      var i;
      for (yy = 0; yy < 36; yy++) for (xx = 0; xx < 40; xx++) {
        cell = grid[yy][xx];
        if (cell && cell.slot === "escudo" && cell.src === "d" &&
            xx > 6 && xx < 13 && yy > 20 && yy < 31)
          recolor(cell, cell.lua ? "U" : "m");
      }
      if (orient !== "side")
        for (i = 0; i < 4; i++) /* rebites da faixa do elmo */
          detail("elmo", 14 + i * 4, 13, "w", "a");
      for (yy = 21; yy <= 26; yy++) /* costura central da couraca */
        detail("armadura", 20, yy, "J", "s");
      detail("armadura", 13, 27, "w", "a");
      detail("armadura", 26, 27, "w", "a");
      if (orient !== "up") { /* emblema do escudo: losango unico */
        detail("escudo", 7, 22, "w", "a");
        detail("escudo", 6, 24, "w", "a");
        detail("escudo", 8, 24, "w", "a");
        detail("escudo", 7, 26, "w", "a");
        detail("escudo", 7, 24, "w", "a");
      } else { /* verso: correia diagonal */
        detail("escudo", 7, 22, "J", "s");
        detail("escudo", 8, 24, "J", "s");
        detail("escudo", 9, 26, "J", "s");
      }
      detail("luvas", 6, 24, "w", "a");
      detail("luvas", 34, 24, "w", "a");
      detail("botas", 15, 34, "w", "a"); /* biqueira */
      detail("botas", 27, 34, "w", "a");
      for (yy = 0; yy < 36; yy++) for (xx = 0; xx < 40; xx++) {
        cell = grid[yy][xx];
        if (cell && cell.slot === "anel" && (cell.src === "g" || cell.src === "r"))
          recolor(cell, cell.lua ? "J" : "d"); /* anel metal, sem foco rosa */
      }
      /* contorno fechado de 1 celula da grade nova, tom escuro da
         propria peca; nasce so no vazio vizinho da silhueta */
      var outline = [];
      for (yy = 0; yy < 36; yy++) for (xx = 0; xx < 40; xx++) {
        if (grid[yy][xx]) continue;
        var nb = (yy > 0 && grid[yy - 1][xx]) || (yy < 35 && grid[yy + 1][xx]) ||
          (xx > 0 && grid[yy][xx - 1]) || (xx < 39 && grid[yy][xx + 1]);
        if (nb) outline.push([xx, yy, nb]);
      }
      outline.forEach(function (o) {
        var src = o[2], key = src.lua ? "J" : "s";
        var col = src.pal[key] || src.pal.d || "#1c1410";
        grid[o[1]][o[0]] = { ch: equip32Char(byColor, pal, col, nextRef),
          slot: "contorno", src: key, pal: src.pal, lua: src.lua };
      });
      var out = { map: grid.map(function (r) {
        return r.map(function (c) { return c ? c.ch : "."; }).join("");
      }), pal: pal };
      EQUIP32_CACHE[sig] = out;
      EQUIP32_KEYS.push(sig);
      if (EQUIP32_KEYS.length > 96)
        delete EQUIP32_CACHE[EQUIP32_KEYS.shift()];
      return out;
    }
    /* Arma na grade 32: mesma silhueta, fio/fuller na lamina,
       guarda acesa, enrolamento do cabo, corda do arco, brilho da
       gema do cajado — detalhe que a grade 16 nao tinha onde por */
    function weaponMap32(map, pal, type) {
      var grid = [], yy, xx;
      for (yy = 0; yy < 32; yy++) {
        var row = [];
        for (xx = 0; xx < 32; xx++) {
          var src = map[yy >> 1] ? map[yy >> 1][xx >> 1] : ".";
          row.push(pal[src] ? src : ".");
        }
        grid.push(row);
      }
      for (yy = 0; yy < 32; yy++) for (xx = 0; xx < 32; xx++) {
        var c = grid[yy][xx];
        if (c === "W" && xx % 2 === 1 && pal.V) grid[yy][xx] = "V";
        if (c === "a" && yy % 2 === 0 && pal.g && type !== "arco")
          grid[yy][xx] = "a";
        if ((c === "t" || c === "N") && yy % 4 === 2 && pal.d)
          grid[yy][xx] = "d"; /* enrolamento do cabo */
        if (c === "q" && xx % 2 === 0 && yy % 2 === 0 && pal.g)
          grid[yy][xx] = "g";
        
      }
      if (type === "arco") /* corda reta entre as pontas */
        for (yy = 7; yy <= 26; yy++)
          if (grid[yy][29] === ".") grid[yy][29] = "N";
      var outline = [];
      for (yy = 0; yy < 32; yy++) for (xx = 0; xx < 32; xx++) {
        if (grid[yy][xx] !== ".") continue;
        if ((yy > 0 && grid[yy - 1][xx] !== ".") ||
            (yy < 31 && grid[yy + 1][xx] !== ".") ||
            (xx > 0 && grid[yy][xx - 1] !== ".") ||
            (xx < 31 && grid[yy][xx + 1] !== "."))
          outline.push([xx, yy]);
      }
      outline.forEach(function (o) {
        var bladeSide = (type === "espada" || type === "adaga") &&
          o[1] < 18 && o[0] >= 26;
        if (!bladeSide) grid[o[1]][o[0]] = pal.J ? "J" : "d";
      });
      if (type === "espada" || type === "adaga") {
        /* lamina estreita: fio+fuller em 2 subcelulas, ponta afilada,
           guarda curta — cutelo era a largura de 2 celulas do corpo */
        for (yy = 0; yy < 20; yy++) for (xx = 26; xx < 32; xx++) {
          var bc = grid[yy][xx];
          if ((bc === "W" || bc === "V") && xx !== 29 && xx !== 30)
            grid[yy][xx] = ".";
          if (bc === "a" && (xx < 26 || xx > 31)) grid[yy][xx] = ".";
        }
        grid[0][30] = "."; grid[1][29] = "W";
      }
      return grid.map(function (r) { return r.join(""); });
    }
    var WEAPON32_CACHE = {};
    function weaponMap32Cached(map, pal, type, flip) {
      var key = type + "|" + map.join("/");
      if (!WEAPON32_CACHE[key]) WEAPON32_CACHE[key] = weaponMap32(map, pal, type);
      return WEAPON32_CACHE[key];
    }
    /* Blit da grade 32 no mesmo tamanho de tela da caixa 16:
       canvas nativo 34px (mapa+contorno) ampliado nearest, origem
       inteira — pixel chapado, sem bevel/gradiente/emborrachado */
    function drawSprite32(map, pal, dx, dy, u, flip) {
      var cv = spriteCanvas(map, pal, 1, flip);
      var w = Math.round((map[0].length / 2 + 1) * u);
      var h = Math.round((map.length / 2 + 1) * u);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, Math.round(dx - u / 2), Math.round(dy - u / 2), w, h);
      ctx.restore();
    }
    function drawEquipmentOverlay(x, y, u, flip, pose, orient, map, white, pubEquip, skipSlot) {
      /* Ordem de oclusao por vista; frente/lado o escudo cobre a luva
         do braco que o segura, costas ele fica atras da placa. */
      /* elmo (veu lateral) sob o braco estendido; escudo sobre a
         luva esquerda; anel sobre a luva direita */
      var order = orient === "up"
        ? ["escudo", "botas", "armadura", "elmo", "luvas", "amuleto", "anel"]
        : ["botas", "armadura", "elmo", "luvas", "escudo", "amuleto", "anel"];
      var entries = [];
      for (var i = 0; i < order.length; i++) {
        if (order[i] === skipSlot) continue;
        var it = pubEquip
          ? (pubEquip[order[i]] ? { rarity: pubEquip[order[i]][0], luaArte: pubEquip[order[i]][1] } : null)
          : equippedItemForSlot(order[i]);
        if (!it) continue;
        var luaArte = pubEquip ? it.luaArte : luaArteOf(it);
        var pal = white ? WHITE_PAL
          : luaArte ? (LUA_EQUIP_PAL || (LUA_EQUIP_PAL = Object.assign({}, PAL, LUA_PAL,
            { J: "#2a1620", U: "#8e2f3e", Q: "#4a2432", r: "#ff6a55", w: "#e8dcc0", M: "#ff8a76", m: "#c23b4a", d: "#6e2233", g: "#ff5a6e" })))
          : (typeof artMode !== "undefined" && artMode === "pro")
            ? rarityRampPro(RARITY_GEM[it.rarity] || "#C7CDD6", order[i])
            : rarityRamp(RARITY_GEM[it.rarity] || "#C7CDD6");
        var layer = pose ? equipPoseLayer(order[i], pose, orient, map) : null;
        if (layer && luaArte && !white)
          layer = layer.map(function (r) {
            return r.replace(/M/g, "U").replace(/m/g, "Q")
              .replace(/d/g, "J").replace(/g/g, "r");
          });
        if (!layer && luaArte && LUA_LAYERS[luaArte])
          layer = (orient === "up" && LUA_LAYERS_UP[luaArte]) ||
            (orient === "side" && LUA_LAYERS_SIDE[luaArte]) ||
            LUA_LAYERS[luaArte];
        if (!layer && orient === "up") layer = EQUIP_LAYERS_UP[order[i]];
        if (!layer && orient === "side") layer = EQUIP_LAYERS_SIDE[order[i]];
        entries.push({ slot: order[i], it: it, luaArte: luaArte, pal: pal,
          layer: layer || EQUIP_LAYERS[order[i]],
          dy: pose && order[i] === "escudo"
            ? Math.max(-1, Math.min(1, Math.round(pose.aL || 0))) : 0 });
      }
      if (entries.length) {
        if (u >= 2) { /* grade 32 onde a peca e vista grande */
          var comp32 = equipComposite32(entries, orient, white);
          drawSprite32(comp32.map, comp32.pal, x - 10 * u, y - 18 * u, u,
            orient === "up" ? !flip : flip);
        } else { /* LOD exploracao: mapa 16 simplificado */
          var comp = equipComposite(entries, orient, white);
          drawSprite(comp.map, comp.pal, x - 10 * u, y - 18 * u, u,
            orient === "up" ? !flip : flip);
        }
      }
      var n = pubEquip
        ? Object.keys(pubEquip).filter(function (k) { return !pubEquip[k][1]; }).length
        : equippedCount();
      if (n >= 6 && !white) {
        /* Anel do conjunto contido: fio fino no chao, sem atravessar
           o sprite nem ler como objeto caido. */
        ctx.save();
        ctx.strokeStyle = n >= 8 ? "rgba(217,184,120,0.38)" : "rgba(217,184,120,0.22)";
        ctx.lineWidth = Math.max(1, u * 0.35);
        ctx.beginPath(); ctx.ellipse(x, y - u * 0.5, 8 * u, 2 * u, 0, 0, Math.PI * 2);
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
      /* etapa 8 pro: aura presente (decisão dele), véu menor sobre
         o sprite — acento ≤ corpo, rosto/arma legíveis */
      var inten = (mythic ? 1.35 : 0.85) *
        ((typeof artMode !== "undefined" && artMode === "pro") ? 0.45 : 0.7);
      var t = prefReduceMotion ? 0 : tick / 60;
      var pulse = prefReduceFlash ? 0.6 : 0.75 + 0.25 * Math.sin(t * 3.1);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      if (!front) {
        // piscina de luz difusa no chão
        var pool = ctx.createRadialGradient(x, footY - u, u, x, footY - u, 13 * u);
        pool.addColorStop(0, "rgba(255,60,60," + (0.18 * inten * pulse) + ")");
        pool.addColorStop(1, "rgba(255,40,60,0)");
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.ellipse(x, footY - u, 13 * u, 4 * u, 0, 0, Math.PI * 2); ctx.fill();
      }
      // nuvens de fumaça neon subindo em espiral
      var n = mythic ? 8 : 6;
      for (var i = 0; i < n; i++) {
        var life = ((t * 0.22 + i / n) % 1 + 1) % 1;
        var side = i % 2 ? 1 : -1;
        var wx = x + (side * (5 + 6 * life) + Math.sin(life * 9 + i * 2.4 + t * 2) * 2.2) * u;
        var wy = footY - (2 + life * 19) * u;
        var r = (2.5 + 5.5 * life) * u;
        var a = (front ? 0.05 : 0.13) * inten * pulse * (1 - life * 0.75);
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
      var heroRemaster = typeof artRemasterOn === "function" &&
        artRemasterOn();
      if (!heroRemaster) drawGroundShadow(cx, footY, 11 * (1 + sq * 0.8));
      var auraRarity = maxEquippedRarity();
      drawNeonAura(cx + sway, footY + bob + bobP, auraRarity, false);
      /* de costas a arma fica atras do corpo (oclusao): desenha
         antes do sprite, so a ponta/guarda escapam da silhueta */
      if (orient === "up") drawClassWeaponOverlay(cx + sway,
        footY + bob + bobP, 1, S.dir === "left", pose, null, null, orient);
      /* piloto B (pro): herói do atlas se houver frame; hybrid mantém
         herói+equipamento por código (identidade) sobre o mundo novo */
      if (heroRemaster && typeof artFrameShadow === "function")
        artFrameShadow("hero." + orient, cx + sway, footY + bob + bobP,
          S.dir === "left");
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          typeof artDrawHero === "function" &&
          artDrawHero(cx + sway, footY + bob + bobP, orient, moving,
                      S.dir === "left", now)) {
        drawNeonAura(cx + sway, footY + bob + bobP, auraRarity, true);
        return;
      }
      var hs = heroSprite(frameName, frameMap, orient);
      var spr = spriteCanvas(hs.map, hs.pal, 1, S.dir === "left");
      if (heroRemaster && typeof artCanvasShadow === "function")
        artCanvasShadow(spr, cx + sway, footY);
      /* Squash de celebração (vitória/nível) soma ao do passo, em
         torno do pé; flash local branco sobre a silhueta. */
      var jsq = juiceSquashOf("exploreHero");
      /* sprites-10 r1 (grade): destino em px inteiro do mundo —
         escala fracionaria com smoothing desligado fazia colunas
         de largura desigual ("pixel respirando") andando. */
      var w = Math.max(14, Math.round(16 * (1 + sq * 0.7 + jsq))),
          h = Math.max(14, Math.round(16 * (1 - sq - jsq)));
      // spriteCanvas tem 1 célula de margem (contorno): escala junto
      ctx.drawImage(spr, Math.round(cx + sway - w / 2 - w / 16),
        Math.round(footY - h - h / 16 + bob + bobP),
        Math.round(w * 18 / 16), Math.round(h * 18 / 16));
      var jfl = juiceFlashOf("exploreHero");
      if (jfl > 0) {
        ctx.globalAlpha = jfl;
        ctx.drawImage(spriteCanvas(hs.map, whitePal(hs.pal), 1, S.dir === "left"),
          Math.round(cx + sway - w / 2 - w / 16),
          Math.round(footY - h - h / 16 + bob + bobP),
          Math.round(w * 18 / 16), Math.round(h * 18 / 16));
        ctx.globalAlpha = 1;
      }
      /* sprites-10 r1: equipamento/arma vestem o MESMO squash do
         corpo (antes so o corpo achatava e a camada flutuava 1px
         fora do torso no pouso/celebracao). */
      ctx.save();
      if (w !== 16 || h !== 16) {
        ctx.translate(cx + sway, footY + bob + bobP);
        ctx.scale(w / 16, h / 16);
        ctx.translate(-(cx + sway), -(footY + bob + bobP));
      }
      drawEquipmentOverlay(cx + sway, footY + bob + bobP, 1,
        S.dir === "left", pose, orient, frameMap);
      if (orient !== "up") drawClassWeaponOverlay(cx + sway, footY + bob + bobP, 1,
        S.dir === "left", pose, null, null, orient);
      ctx.restore();
      drawNeonAura(cx + sway, footY + bob + bobP, auraRarity, true);
    }
