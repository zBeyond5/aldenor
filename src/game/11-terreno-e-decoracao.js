    /* ============================================================
       3.1 Fase 3 — ARTE DOS CINCO BIOMAS (só visuais)
       Cada bioma é reconhecível por silhueta e materiais:
       Pedraverde (pedra quente, madeira, terracota), floresta
       (verde profundo, copas em 3 tamanhos), lago (azul-esverdeado,
       margem clara, água animada em 6 quadros), Cripta (pedra fria
       violeta, pilares, sarcófagos, tochas, musgo) e Fortaleza
       Negra (basalto, metal, vermelho escuro, ouro gasto).
       Densidade alta nas margens, silêncio visual nas rotas:
       decoração determinística por coordenada (hash), nunca o RNG
       do jogo. Colisão/interação continuam da grade lógica.
       ============================================================ */
    /* Base de tile sem xadrez: tom único + mancha por bloco 2x2 via
       hash (quebra a grade alternada em área grande, 16-bit). */
    function patchTone(x, y, a, b) {
      return hash2(x >> 1, y >> 1, 7) > 0.58 ? b : a;
    }
    /* Vizinho é água? Fora do mapa da Costa o mar continua (r78,
       L4-1): tileAt devolve "T" fora dos limites e cada tile de
       mar externo desenhava margem bege nos 4 lados — xadrez
       azul/bege ocupando 20–25% da tela no Farol. */
    function aguaVizinho(x, y) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS)
        return S.mapId === COSTA_MAP_ID;
      return tileAt(x, y) === "W";
    }
    /* r155 (leva74-1/2): saída anunciada no chão — arco de postes +
       placa com símbolo do destino (forma, não só cor): casa =
       Pedraverde, onda = Costa, brasa = Minas. */
    function drawExitArch(px, py, destino) {
      ctx.fillStyle = "#5A3A1A";
      ctx.fillRect(px + 1, py + 2, 2, 13); ctx.fillRect(px + 13, py + 2, 2, 13);
      ctx.fillStyle = "#96602C"; ctx.fillRect(px + 1, py + 1, 14, 3);
      ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 5, py + 4, 6, 6);
      ctx.fillStyle = "#38291A";
      if (destino === "vila") { // casa: telhado + corpo
        ctx.fillRect(px + 7, py + 5, 2, 1); ctx.fillRect(px + 6, py + 6, 4, 1);
        ctx.fillRect(px + 6, py + 7, 4, 2);
      } else if (destino === "costa") { // onda
        ctx.fillRect(px + 6, py + 6, 2, 1); ctx.fillRect(px + 8, py + 5, 2, 1);
        ctx.fillRect(px + 6, py + 8, 2, 1); ctx.fillRect(px + 8, py + 7, 2, 1);
      } else { // brasa: losango
        ctx.fillRect(px + 7, py + 5, 2, 1); ctx.fillRect(px + 6, py + 6, 4, 2);
        ctx.fillRect(px + 7, py + 8, 2, 1);
      }
    }
    function drawTile(x, y, t, staticOnly) {
      var px = x * TILE, py = y * TILE, h = hash(x, y), h2 = hash2(x, y, 3);
      var biome = biomeAt(x, y);
      var frame = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6; // água: 6 quadros
      if (biome === "costa" && (t === "s" || t === "d" || t === "p" || t === "r" || t === "V")) {
        if (t === "s" || t === "d") { // areia seca / úmida (r96 densidade)
          ctx.fillStyle = t === "s"
            ? (hash2(Math.floor(x / 3), Math.floor(y / 3), 91) > 0.72 ? "#D2B47E"
              : patchTone(x, y, "#C9AC74", "#C2A36C"))
            : (hash2(Math.floor(x / 3), Math.floor(y / 3), 93) > 0.7 ? "#AC956B" : "#A48D65");
          ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = t === "s" ? "#B3965E" : "#8F7A55";
          if (h > 0.35) ctx.fillRect(px + 3 + Math.floor(h2 * 9), py + 5 + Math.floor(h * 7), 3, 1);
          // ondulação de duna: linha fina deslocada por hash
          if (t === "s" && hash2(x, y, 97) > 0.55) {
            ctx.fillStyle = "rgba(217,190,138,0.8)";
            var dyDuna = 3 + Math.floor(hash2(x, y, 99) * 9);
            ctx.fillRect(px + 1, py + dyDuna, 6, 1);
            ctx.fillRect(px + 8, py + dyDuna + 1, 6, 1);
          }
          // r225 grão hue-shift: sombra avermelhada + luz amarelada
          ctx.fillStyle = "rgba(160,110,70,0.35)";
          ctx.fillRect(px + Math.floor(hash2(x, y, 107) * 13), py + Math.floor(hash2(x, y, 109) * 13), 2, 1);
          ctx.fillStyle = "rgba(240,220,170,0.4)";
          ctx.fillRect(px + Math.floor(hash2(x, y, 113) * 13), py + Math.floor(hash2(x, y, 127) * 13), 2, 1);
          if (hash2(x, y, 131) > 0.8) { ctx.fillStyle = "rgba(150,115,75,0.28)"; ctx.fillRect(px, py + 12, 16, 4); }
          if (h2 > 0.68) { ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 10, py + 11, 2, 1); } // concha
          if (hash2(x, y, 101) > 0.9) { // estrela-do-mar suave
            ctx.fillStyle = "#C98A6B";
            ctx.fillRect(px + 4, py + 9, 3, 1); ctx.fillRect(px + 5, py + 8, 1, 3);
          }
          if (t === "s" && hash2(x, y, 103) > 0.86) { // capim de praia
            ctx.fillStyle = "#7E8F5A";
            ctx.fillRect(px + 12, py + 8, 1, 4); ctx.fillRect(px + 13, py + 9, 1, 3);
            ctx.fillRect(px + 11, py + 10, 1, 2);
          }
          if (t === "s" && S.mapId === COSTA_MAP_ID && mareBaixa().ativa &&
              hash2(x, y, 111) > 0.45) { // r165 faixa úmida/poça da maré
            ctx.fillStyle = "rgba(110,147,168,0.35)";
            ctx.fillRect(px + 2 + Math.floor(h * 6), py + 10, 8, 2);
            ctx.fillStyle = "rgba(240,244,238,0.55)";
            ctx.fillRect(px + 3 + Math.floor(h * 6), py + 10, 5, 1);
          }
          if (t === "d") { // sal e brilho na areia úmida
            if (hash2(x, y, 105) > 0.6) {
              ctx.fillStyle = "rgba(240,244,238,0.5)";
              ctx.fillRect(px + 2 + Math.floor(h * 10), py + 3 + Math.floor(h2 * 9), 3, 1);
            }
            if (aguaVizinho(x, y + 1) || aguaVizinho(x, y - 1) ||
                aguaVizinho(x + 1, y) || aguaVizinho(x - 1, y)) {
              ctx.fillStyle = "rgba(240,244,238,0.65)";
              ctx.fillRect(px + Math.floor(h * 8), py + 13, 7, 1); // espuma fina
            }
          }
        } else if (t === "p" || t === "V") { // tábuas de naufrágio / portal
          ctx.fillStyle = "#61493A"; ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = "#75573F";
          ctx.fillRect(px, py + 1, 16, 3); ctx.fillRect(px, py + 6, 16, 3); ctx.fillRect(px, py + 11, 16, 3);
          ctx.fillStyle = "#4A3628";
          ctx.fillRect(px, py + 4, 16, 1); ctx.fillRect(px, py + 9, 16, 1); ctx.fillRect(px, py + 14, 16, 1);
          if (t === "V") drawExitArch(px, py, S.mapId === FAROL_MAP_ID ? "costa" : "vila"); // leva157 destino real
        } else { // pedra molhada de passagem (r96)
          ctx.fillStyle = hash2(Math.floor(x / 2), Math.floor(y / 2), 107) > 0.75
            ? "#525F68" : patchTone(x, y, "#4B5860", "#44525A");
          ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = "#5D6E76"; ctx.fillRect(px, py, 16, 2);
          ctx.fillStyle = "#39464E"; ctx.fillRect(px, py + 15, 16, 1); ctx.fillRect(px + 15, py, 1, 16);
          if (hash2(x, y, 109) > 0.62) { // fissura fina
            ctx.fillStyle = "#333F47";
            ctx.fillRect(px + 3 + Math.floor(h * 8), py + 4, 1, 5);
            ctx.fillRect(px + 4 + Math.floor(h * 8), py + 8, 3, 1);
          }
          if (h > 0.62) { // poça com reflexo de céu
            ctx.fillStyle = "#6E93A8";
            ctx.fillRect(px + 3 + Math.floor(h2 * 6), py + 9, 6, 2);
            ctx.fillStyle = "#A8C4D4";
            ctx.fillRect(px + 4 + Math.floor(h2 * 6), py + 9, 3, 1);
          }
          if (aguaVizinho(x, y + 1) || aguaVizinho(x + 1, y)) { // alga/cracas
            ctx.fillStyle = "#5F7F6A";
            ctx.fillRect(px + 2, py + 13, 5, 2); ctx.fillRect(px + 10, py + 14, 4, 1);
            ctx.fillStyle = "#D8CDB4";
            ctx.fillRect(px + 3, py + 12, 1, 1); ctx.fillRect(px + 12, py + 13, 1, 1);
          }
        }
        return;
      }
      if (biome === "galeria" && t === "a") { // r173 água rasa, reflexo soft
        ctx.fillStyle = "#2E4A56"; ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#3E6474"; ctx.fillRect(px, py + 3 + frame % 3, 16, 1);
        ctx.fillStyle = "rgba(242,192,99,0.35)";
        ctx.fillRect(px + 5 + (frame % 3), py + 8, 6, 1); // reflexo de tocha
        ctx.fillStyle = "rgba(168,196,212,0.5)"; ctx.fillRect(px + 2, py + 12, 5, 1);
        return;
      }
      if (biome === "minas" || biome === "coracao" || biome === "galeria") {
        // r97: Minas cinza-fria × Coração quente — distinguíveis pelo chão
        var quente = biome === "coracao";
        if (t === "C") { // parede de carvão
          ctx.fillStyle = quente
            ? (hash2(Math.floor(x / 2), Math.floor(y / 2), 121) > 0.72 ? "#3A2E30" : "#342B2E")
            : (hash2(Math.floor(x / 2), Math.floor(y / 2), 121) > 0.72 ? "#363338" : "#322e32");
          ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = quente ? "#2A2124" : "#282428";
          ctx.fillRect(px, py + 7, 16, 1); ctx.fillRect(px, py + 15, 16, 1);
          ctx.fillRect(px + ((y % 2) ? 4 : 10), py, 1, 7);
          ctx.fillStyle = quente ? "#4A3A38" : "#454046"; ctx.fillRect(px, py, 16, 1);
          ctx.fillStyle = quente ? "rgba(122,84,66,0.55)" : "rgba(93,98,110,0.5)"; // estrato
          ctx.fillRect(px, py + 4 + (y % 3), 16, 1);
          if (hash2(x, y, 123) > 0.78) { // bloco claro ocasional
            ctx.fillStyle = quente ? "#443638" : "#3E3B42";
            ctx.fillRect(px + 2 + Math.floor(h * 7), py + 2, 5, 4);
          }
          if (hash2(x, y, 125) > 0.8) { // fissura
            ctx.fillStyle = "#1E1A1E";
            ctx.fillRect(px + 4 + Math.floor(h2 * 8), py + 3, 1, 6);
            ctx.fillRect(px + 5 + Math.floor(h2 * 8), py + 8, 3, 1);
          }
          if (h > (quente ? 0.68 : 0.86)) { ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 3 + Math.floor(h2 * 8), py + 11, 2, 1); }
          // viga de suporte + lanterna determinística (piso abaixo)
          var abaixo = (y + 1 < ROWS) ? tileAt(x, y + 1) : "C";
          if ((abaixo === "m" || abaixo === "n" || abaixo === "u") &&
              (x * 3 + y * 5) % 11 === 0) {
            ctx.fillStyle = "#4A3628"; ctx.fillRect(px + 1, py, 3, 16);
            ctx.fillRect(px + 12, py, 3, 16); ctx.fillRect(px, py, 16, 3);
            ctx.fillStyle = "#61493A"; ctx.fillRect(px + 1, py, 1, 16); ctx.fillRect(px + 12, py, 1, 16);
            ctx.fillStyle = "#38291A"; ctx.fillRect(px + 7, py + 3, 2, 3);
            if (!staticOnly) drawFlame(px + 8, py + 8, true);
            else { ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 7, py + 6, 2, 3); }
          }
          return;
        }
        // piso de cinza (m), trilhos (n), fumaça (u), portal (P), portão (D)
        ctx.fillStyle = quente
          ? (hash2(Math.floor(x / 3), Math.floor(y / 3), 127) > 0.7 ? "#5E4F4C"
            : patchTone(x, y, "#584A48", "#514442"))
          : (hash2(Math.floor(x / 3), Math.floor(y / 3), 127) > 0.7 ? "#5E5B5E"
            : patchTone(x, y, "#585556", "#514e51"));
        ctx.fillRect(px, py, 16, 16);
        if (t === "V") drawExitArch(px, py, "minas"); // leva157 saida da Galeria legivel
        // juntas de placa 2×2
        ctx.fillStyle = quente ? "rgba(42,33,36,0.55)" : "rgba(40,36,40,0.55)";
        if (x % 2 === 1) ctx.fillRect(px + 15, py, 1, 16);
        if (y % 2 === 1) ctx.fillRect(px, py + 15, 16, 1);
        ctx.fillStyle = quente ? "#4A3E3C" : "#484549";
        if (h > 0.4) ctx.fillRect(px + 2 + Math.floor(h2 * 10), py + 4 + Math.floor(h * 8), 3, 1);
        if (hash2(x, y, 129) > 0.62) { // cascalho/carvão
          ctx.fillStyle = quente ? "#3A2E2C" : "#3C383E";
          ctx.fillRect(px + 3 + Math.floor(h * 9), py + 10 + Math.floor(h2 * 4), 2, 2);
          ctx.fillRect(px + 9 + Math.floor(h2 * 5), py + 3, 1, 1);
        }
        // r233 grão hue-shift Minas: sombra fria violácea + cinza quente
        ctx.fillStyle = "rgba(88,76,104,0.32)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 139) * 13), py + Math.floor(hash2(x, y, 141) * 13), 2, 1);
        ctx.fillStyle = quente ? "rgba(232,164,110,0.34)" : "rgba(196,182,168,0.30)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 143) * 13), py + Math.floor(hash2(x, y, 145) * 13), 2, 1);
        if (hash2(x, y, 147) > 0.82) { ctx.fillStyle = "rgba(52,44,58,0.30)"; ctx.fillRect(px, py + 12, 16, 4); }
        // cinza/fuligem e reflexo de brasa perto de fornalha/escória
        var pertoBrasa = ["F", "o"].indexOf(tileAt(x, y - 1)) >= 0 ||
          ["F", "o"].indexOf(tileAt(x, y + 1)) >= 0 ||
          ["F", "o"].indexOf(tileAt(x - 1, y)) >= 0 ||
          ["F", "o"].indexOf(tileAt(x + 1, y)) >= 0;
        if (pertoBrasa) {
          ctx.fillStyle = "rgba(214,109,51,0.20)"; ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = "rgba(30,26,30,0.35)";
          ctx.fillRect(px + 2 + Math.floor(h * 8), py + 6, 5, 2);
        }
        if (quente && hash2(x, y, 131) > 0.9) { // fissura de piso com brasa rara
          ctx.fillStyle = "#2A2124"; ctx.fillRect(px + 3, py + 11, 8, 1);
          ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 5 + Math.floor(h * 5), py + 11, 2, 1);
        }
        if (t === "n") { // trilhos assentados
          ctx.fillStyle = "#3a3438"; ctx.fillRect(px, py + 3, 16, 2); ctx.fillRect(px, py + 11, 16, 2);
          ctx.fillStyle = "#89818a"; ctx.fillRect(px, py + 3, 16, 1); ctx.fillRect(px, py + 11, 16, 1);
          ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 2, 2, 12); ctx.fillRect(px + 11, py + 2, 2, 12);
          ctx.fillStyle = "#75573F"; // dormente gasto variado
          if (hash2(x, y, 133) > 0.5) ctx.fillRect(px + 2, py + 5, 2, 3);
          if (hash2(x, y, 135) > 0.6) ctx.fillRect(px + 11, py + 8, 2, 3);
        } else if (t === "u") { // fumaça em camadas de alfa variado (r97)
          var alfaFum = 0.4 + hash2(x, y, 137) * 0.3;
          ctx.fillStyle = "rgba(137,129,138," + alfaFum.toFixed(2) + ")";
          ctx.fillRect(px + 2, py + 4, 10, 3); ctx.fillRect(px + 5, py + 9, 9, 3);
          ctx.fillStyle = "rgba(160,152,160," + (alfaFum * 0.6).toFixed(2) + ")";
          ctx.fillRect(px + 4 + Math.floor(h * 5), py + 2, 6, 2);
          ctx.fillStyle = "rgba(137,129,138,0.35)"; ctx.fillRect(px + 1, py + 12, 12, 2);
        } else if (t === "F") { // fornalha acesa
          ctx.fillStyle = "#322e32"; ctx.fillRect(px + 1, py + 2, 14, 13);
          ctx.fillStyle = "#d66d33"; ctx.fillRect(px + 4, py + 7, 8, 6);
          ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 6, py + 9, 4, 3);
          ctx.fillStyle = "#454046"; ctx.fillRect(px + 1, py + 2, 14, 2);
          if (!staticOnly) drawFlame(px + 8, py + 7, true);
        } else if (t === "o") { // escória incandescente
          ctx.fillStyle = "#3a3438"; ctx.fillRect(px + 1, py + 4, 14, 10);
          ctx.fillStyle = "#d66d33";
          ctx.fillRect(px + 3, py + 7, 4, 2); ctx.fillRect(px + 9, py + 10, 4, 2);
          ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 5, py + 7, 2, 1); ctx.fillRect(px + 10, py + 10, 2, 1);
        } else if (t === "P") { // portal de saída c/ destino (r155)
          drawExitArch(px, py, S.mapId === CORACAO_MAP_ID ? "minas" : y === 3 ? "costa" : "vila");
        } else if (t === "D") { // portão fechado (estado no overlay animado)
          ctx.fillStyle = "#322e32"; ctx.fillRect(px, py, 16, 16);
          ctx.fillStyle = "#585556";
          ctx.fillRect(px + 2, py + 1, 2, 14); ctx.fillRect(px + 7, py + 1, 2, 14); ctx.fillRect(px + 12, py + 1, 2, 14);
          ctx.fillRect(px, py + 4, 16, 2); ctx.fillRect(px, py + 11, 16, 2);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 6, py + 7, 4, 4);
        }
        return;
      }
      if (t === "W") { // lago/mar: ondulações e brilho
        // r96: profundidade por vizinhança na Costa (raso claro na
        // margem, fundo escuro longe dela), só camada estática
        var vizAgua = (aguaVizinho(x, y - 1) ? 1 : 0) + (aguaVizinho(x, y + 1) ? 1 : 0) +
          (aguaVizinho(x - 1, y) ? 1 : 0) + (aguaVizinho(x + 1, y) ? 1 : 0);
        ctx.fillStyle = biome === "costa"
          ? (vizAgua <= 2 ? "#326076" : vizAgua === 3 ? "#2B5268"
            : hash2(Math.floor(x / 3), Math.floor(y / 3), 111) > 0.7 ? "#224254"
            : patchTone(x, y, "#294C60", "#244456"))
          : patchTone(x, y, "#25606E", "#215664");
        ctx.fillRect(px, py, 16, 16);
        if (h > 0.66) { ctx.fillStyle = biome === "costa" ? "#1E3E50" : "#1A4250"; ctx.fillRect(px + 2, py + 9, 9, 5); }
        if (biome === "costa" && hash2(x, y, 113) > 0.8) { // brilho de sol esparso
          ctx.fillStyle = "rgba(207,232,228,0.55)";
          ctx.fillRect(px + 3 + Math.floor(h2 * 9), py + 4 + Math.floor(h * 8), 3, 1);
        }
        if (!staticOnly) { // ondulação/brilho: overlay animado (drawTileAnim)
          ctx.fillStyle = "#3E8A99";
          var rx1 = px + 1 + ((Math.floor(h * 10) + frame * 2) % 8);
          ctx.fillRect(rx1, py + 4, 5, 1);
          var rx2 = px + 8 - ((Math.floor(h2 * 8) + frame) % 6);
          ctx.fillRect(rx2, py + 11, 5, 1);
          if (hash2(x + frame, y, 5) > 0.93) { ctx.fillStyle = "#CFE8E4"; ctx.fillRect(px + 3 + Math.floor(h * 9), py + 6, 2, 1); }
        }
        // margem clara + espuma onde a água encontra a terra
        ctx.fillStyle = "#D8C69E";
        if (!aguaVizinho(x, y - 1)) ctx.fillRect(px, py, 16, 2);
        if (!aguaVizinho(x, y + 1)) ctx.fillRect(px, py + 14, 16, 2);
        if (!aguaVizinho(x - 1, y)) ctx.fillRect(px, py, 2, 16);
        if (!aguaVizinho(x + 1, y)) ctx.fillRect(px + 14, py, 2, 16);
        if (!staticOnly) {
          ctx.fillStyle = "rgba(233,217,182,0.75)";
          var foam = frame % 2;
          if (!aguaVizinho(x, y - 1)) ctx.fillRect(px + foam, py + 2, 14, 1);
          if (!aguaVizinho(x - 1, y)) ctx.fillRect(px + 2 + foam, py, 1, 16);
        }
        return;
      }
      if (t === "C" && S.mapId === "cripta") { // parede da Cripta: pedra fria violeta
        ctx.fillStyle = "#3A3752"; ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#2E2B44";
        ctx.fillRect(px, py + 7, 16, 1); ctx.fillRect(px, py + 15, 16, 1);
        ctx.fillRect(px + ((y % 2) ? 4 : 10), py, 1, 7);
        ctx.fillRect(px + ((y % 2) ? 11 : 3), py + 8, 1, 7);
        ctx.fillStyle = "#55507A"; ctx.fillRect(px, py, 16, 1);
        if (x % 4 === 0) { // pilar embutido com capitel
          ctx.fillStyle = "#4A4670"; ctx.fillRect(px + 5, py, 6, 16);
          ctx.fillStyle = "#5D5890"; ctx.fillRect(px + 4, py + 1, 8, 2); ctx.fillRect(px + 4, py + 13, 8, 2);
          ctx.fillStyle = "#35324E"; ctx.fillRect(px + 7, py + 3, 1, 10);
        }
        // r243 grão hue-shift Cripta: sombra azul-violeta + luz de vela quente
        ctx.fillStyle = "rgba(38,34,72,0.4)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 149) * 13), py + Math.floor(hash2(x, y, 151) * 13), 2, 1);
        ctx.fillStyle = "rgba(232,197,150,0.28)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 153) * 13), py + Math.floor(hash2(x, y, 155) * 13), 2, 1);
        if (h > 0.78) { ctx.fillStyle = "#557653"; ctx.fillRect(px + 2 + Math.floor(h2 * 9), py + 11, 4, 3); } // musgo
        if (h2 > 0.85) { ctx.fillStyle = "#232038"; ctx.fillRect(px + 3, py + 3, 1, 5); ctx.fillRect(px + 4, py + 7, 3, 1); } // fissura
        if (isTorchTile(x, y)) { // tocha de parede com chama
          ctx.fillStyle = "#38291A"; ctx.fillRect(px + 7, py + 9, 2, 5);
          ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 6, py + 8, 4, 2);
          if (!staticOnly) drawFlame(px + 8, py + 8, true);
        }
        return;
      }
      if (t === "C" && biome === "costa") { // pedra molhada e casco (r96)
        ctx.fillStyle = hash2(Math.floor(x / 2), Math.floor(y / 2), 115) > 0.72 ? "#44525C" : "#3E4A52";
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#4B5860"; ctx.fillRect(px, py, 16, 3);
        ctx.fillStyle = "#323E46";
        ctx.fillRect(px, py + 8, 16, 1); ctx.fillRect(px + ((y % 2) ? 5 : 11), py, 1, 8);
        ctx.fillStyle = "rgba(93,110,118,0.7)"; // estrato horizontal
        ctx.fillRect(px, py + 5 + (y % 3), 16, 1);
        if (h > 0.62) { ctx.fillStyle = "#61493A"; ctx.fillRect(px + 2, py + 10, 9, 3); } // tábua do casco
        if (h2 > 0.78) { ctx.fillStyle = "#7FA3B8"; ctx.fillRect(px + 3, py + 13, 5, 1); }
        if (hash2(x, y, 117) > 0.6) { // alga/musgo na base
          ctx.fillStyle = "#4E6E5A";
          ctx.fillRect(px + 1, py + 14, 6, 2); ctx.fillRect(px + 10, py + 15, 5, 1);
        }
        return;
      }
      if (t === "C") { // muro da Fortaleza Negra: basalto e metal
        ctx.fillStyle = "#262A33"; ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#1B1F27";
        ctx.fillRect(px, py + 7, 16, 1); ctx.fillRect(px, py + 15, 16, 1);
        ctx.fillRect(px + ((y % 2) ? 5 : 11), py, 1, 7);
        ctx.fillStyle = "#3E5468"; ctx.fillRect(px, py + 3, 16, 2); // faixa de metal
        ctx.fillStyle = "#59616E"; ctx.fillRect(px + 3, py + 3, 1, 1); ctx.fillRect(px + 12, py + 3, 1, 1);
        ctx.fillStyle = "#454E59"; ctx.fillRect(px, py, 16, 1);
        if (h > 0.8) { ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 4 + Math.floor(h2 * 7), py + 10, 2, 1); } // ouro gasto
        if (y === 0 && x % 5 === 2) { // bandeira vermelha escura com emblema
          ctx.fillStyle = "#5E2A2E"; ctx.fillRect(px + 5, py + 1, 6, 11);
          ctx.fillStyle = "#8D4145"; ctx.fillRect(px + 5, py + 1, 6, 2);
          ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 5, 2, 3);
          ctx.fillStyle = "#38291A"; ctx.fillRect(px + 4, py, 8, 1);
        }
        return;
      }
      if (t === "G") { // portão da Fortaleza: grades, correntes e brasas
        ctx.fillStyle = "#14161F"; ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#262A33"; ctx.fillRect(px, py, 16, 3);
        ctx.fillStyle = "#7A5C22"; ctx.fillRect(px, py + 3, 16, 1);
        ctx.fillStyle = "#59616E";
        for (var bx = 2; bx < 16; bx += 4) ctx.fillRect(px + bx, py + 3, 2, 13);
        ctx.fillStyle = "#3E5468"; ctx.fillRect(px, py + 8, 16, 2);
        ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 7, py + 8, 2, 2);
        if (!staticOnly) {
          var ember = (prefReduceFlash || prefReduceMotion) ? 0.7 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 14));
          ctx.globalAlpha = ember;
          ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 6, py + 13, 4, 2);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (t === "c") { // piso da Cripta: lajes frias, tapete, sarcófagos
        ctx.fillStyle = patchTone(x, y, "#35324A", "#3B3854");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#2A2840";
        ctx.fillRect(px, py + 15, 16, 1); ctx.fillRect(px + 15, py, 1, 16);
        if (x === 15 && y >= 4 && y <= 17) { // tapete violeta gasto até o trono
          ctx.fillStyle = "#4A2E52"; ctx.fillRect(px + 2, py, 12, 16);
          ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 2, py, 1, 16); ctx.fillRect(px + 13, py, 1, 16);
          if (h > 0.6) { ctx.fillStyle = "#3D2644"; ctx.fillRect(px + 5 + Math.floor(h2 * 5), py + 4, 3, 4); }
        }
        // r243 grão hue-shift no piso: idem parede, alfa menor
        ctx.fillStyle = "rgba(30,28,64,0.35)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 157) * 13), py + Math.floor(hash2(x, y, 159) * 13), 2, 1);
        ctx.fillStyle = "rgba(217,184,120,0.22)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 161) * 13), py + Math.floor(hash2(x, y, 163) * 13), 2, 1);
        if (hash2(x, y, 165) > 0.82) { ctx.fillStyle = "rgba(24,22,48,0.3)"; ctx.fillRect(px, py + 12, 16, 4); }
        if (h2 > 0.86) { ctx.fillStyle = "#232038"; ctx.fillRect(px + 3, py + 5, 6, 1); ctx.fillRect(px + 8, py + 6, 1, 4); } // fissura
        if (h > 0.84) { ctx.fillStyle = "#4E6E4B"; ctx.fillRect(px + 10, py + 11, 4, 3); } // musgo
        if (h > 0.93) { ctx.fillStyle = "#C9BFA5"; ctx.fillRect(px + 4, py + 12, 3, 1); ctx.fillRect(px + 5, py + 11, 1, 1); } // ossos
        var nearWall = tileAt(x, y - 1) === "C" || tileAt(x, y + 1) === "C" || tileAt(x - 1, y) === "C" || tileAt(x + 1, y) === "C";
        var distKing = Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y);
        if (nearWall && h2 > 0.8 && distKing > 3 && !(x === 15 && y >= 16)) { // tampa de sarcófago
          ctx.fillStyle = "#454261"; ctx.fillRect(px + 2, py + 3, 12, 10);
          ctx.fillStyle = "#55507A"; ctx.fillRect(px + 3, py + 4, 10, 8);
          ctx.fillStyle = "#35324E"; ctx.fillRect(px + 7, py + 5, 2, 6); ctx.fillRect(px + 5, py + 7, 6, 2);
          ctx.fillStyle = "#7A5C22"; ctx.fillRect(px + 2, py + 3, 12, 1);
        }
        if (hash2(x, y, 11) > 0.9 && x !== 15) { // velas no chão
          ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 6, py + 10, 2, 3); ctx.fillRect(px + 9, py + 11, 2, 2);
          if (!staticOnly) drawFlame(px + 7, py + 10, false);
        }
        if (!staticOnly && distKing === 2) { // círculo rúnico ao redor do trono
          ctx.globalAlpha = prefReduceFlash ? 0.6 : 0.4 + 0.3 * Math.abs(Math.sin(tick / 20));
          ctx.fillStyle = "#B7A6D9";
          ctx.fillRect(px + 7, py + 7, 2, 2);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (t === "X") { // escada de saída: luz do dia lá em cima
        ctx.fillStyle = "#26233C"; ctx.fillRect(px, py, 16, 16);
        var grad = ctx.createLinearGradient(px, py, px, py + 16);
        grad.addColorStop(0, "rgba(255,230,170,0.55)");
        grad.addColorStop(1, "rgba(255,230,170,0)");
        ctx.fillStyle = grad; ctx.fillRect(px + 2, py, 12, 16);
        ctx.fillStyle = "#8B95A5";
        ctx.fillRect(px + 2, py + 3, 12, 2); ctx.fillRect(px + 4, py + 7, 8, 2); ctx.fillRect(px + 6, py + 11, 4, 2);
        ctx.fillStyle = "#454261"; ctx.fillRect(px, py, 2, 16); ctx.fillRect(px + 14, py, 2, 16);
        return;
      }
      if (t === "#") { // caminho de terra: quente na vila, escuro na floresta
        var forest = biome === "floresta";
        ctx.fillStyle = forest ? (h > .5 ? "#8A6F42" : "#7E653C") : (h > .5 ? "#A98850" : "#9E7F4A");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = forest ? "#6E5426" : "#C9A66B";
        if (h < .6) ctx.fillRect(px + 3 + (x * 7) % 9, py + 4 + (y * 5) % 8, 3, 2);
        if (h > .3) ctx.fillRect(px + 9 - (y * 3) % 6, py + 11 - (x * 2) % 5, 3, 2);
        // sulcos de carroça conforme a direção da estrada
        ctx.fillStyle = "rgba(90,64,32,0.35)";
        if (tileAt(x, y - 1) === "#" || tileAt(x, y + 1) === "#") {
          ctx.fillRect(px + 3, py, 1, 16); ctx.fillRect(px + 12, py, 1, 16);
        } else if (tileAt(x - 1, y) === "#" || tileAt(x + 1, y) === "#") {
          ctx.fillRect(px, py + 3, 16, 1); ctx.fillRect(px, py + 12, 16, 1);
        }
        ctx.fillStyle = forest ? "#57431F" : "#6E5426";
        if (tileAt(x, y - 1) !== "#") ctx.fillRect(px, py, 16, 1);
        if (tileAt(x, y + 1) !== "#") ctx.fillRect(px, py + 15, 16, 1);
        if (tileAt(x - 1, y) !== "#") ctx.fillRect(px, py, 1, 16);
        if (tileAt(x + 1, y) !== "#") ctx.fillRect(px + 15, py, 1, 16);
        // r244 grão hue-shift do caminho: sombra marrom-avermelhada + poeira clara
        ctx.fillStyle = forest ? "rgba(74,52,30,0.35)" : "rgba(122,84,48,0.32)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 167) * 13), py + Math.floor(hash2(x, y, 169) * 13), 2, 1);
        ctx.fillStyle = forest ? "rgba(196,168,116,0.28)" : "rgba(240,220,170,0.34)";
        ctx.fillRect(px + Math.floor(hash2(x, y, 171) * 13), py + Math.floor(hash2(x, y, 173) * 13), 2, 1);
        if (h2 > 0.82) { ctx.fillStyle = "#8B95A5"; ctx.fillRect(px + 2 + Math.floor(h * 11), py + 2, 2, 2); } // pedra da borda
        /* r155: os 3 gatilhos de estrada ganham arco+placa */
        if (S.mapId === "vila" && x === 5 && y === 18) drawExitArch(px, py, "costa");
        else if (S.mapId === "vila" && x === 13 && y === 18) drawExitArch(px, py, "minas");
        else if (S.mapId === COSTA_MAP_ID && x === 2 && y === 8) drawExitArch(px, py, "minas");
        return;
      }
      if (t === "f") { // chão da floresta: verde profundo e serapilheira
        ctx.fillStyle = patchTone(x, y, "#2E4429", "#32492F");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#24371F";
        ctx.fillRect(px + 2 + (x * 5) % 10, py + 3 + (y * 7) % 9, 1, 3);
        ctx.fillRect(px + 12 - (y * 3) % 8, py + 9 - (x * 4) % 6, 1, 3);
        if (h > 0.55) { ctx.fillStyle = "#6B4423"; ctx.fillRect(px + 3 + Math.floor(h2 * 9), py + 10, 2, 1); } // folhas secas
        if (h2 > 0.72) { // samambaia
          ctx.fillStyle = "#557653";
          var fx = px + 4 + Math.floor(h * 7), fy = py + 11;
          ctx.fillRect(fx, fy - 3, 1, 3); ctx.fillRect(fx - 2, fy - 2, 1, 2); ctx.fillRect(fx + 2, fy - 2, 1, 2);
        }
        if (h > 0.88 && !lowQuality()) { // raio de luz entre as copas
          ctx.fillStyle = "rgba(242,192,99,0.10)";
          ctx.beginPath(); ctx.ellipse(px + 8, py + 8, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
        }
        // sombra da copa vizinha (silêncio visual sob as árvores)
        ctx.fillStyle = "rgba(16,26,18,0.35)";
        if (tileAt(x, y - 1) === "T") ctx.fillRect(px, py, 16, 3);
        if (tileAt(x - 1, y) === "T") ctx.fillRect(px, py, 3, 16);
        if (tileAt(x + 1, y) === "T") ctx.fillRect(px + 13, py, 3, 16);
        return;
      }
      // grama e pátios por bioma
      if (biome === "fortaleza") { // pátio de basalto
        ctx.fillStyle = patchTone(x, y, "#2E333F", "#333947");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#22262F"; ctx.fillRect(px, py + 15, 16, 1); ctx.fillRect(px + 15, py, 1, 16);
        if (h > 0.75) { ctx.fillStyle = "#1B1F27"; ctx.fillRect(px + 3, py + 6, 7, 1); }
        if (h2 > 0.85) { ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 5 + Math.floor(h * 6), py + 11, 1, 1); } // brasa
      } else if (biome === "lago") { // margem clara
        var nearWater = tileAt(x, y - 1) === "W" || tileAt(x, y + 1) === "W" || tileAt(x - 1, y) === "W" || tileAt(x + 1, y) === "W";
        ctx.fillStyle = nearWater ? "#CBB98A" : (patchTone(x, y, "#6B8A63", "#62805C"));
        ctx.fillRect(px, py, 16, 16);
        if (nearWater) {
          ctx.fillStyle = "#B39B6B";
          if (h > 0.4) ctx.fillRect(px + 3 + Math.floor(h2 * 9), py + 5, 2, 1);
          if (h2 > 0.6) ctx.fillRect(px + 8, py + 11, 3, 1);
        } else {
          ctx.fillStyle = "#557653";
          ctx.fillRect(px + 3 + (x * 5) % 9, py + 4 + (y * 3) % 8, 1, 3);
          if (h > 0.8) { ctx.fillStyle = "#E9D9B6"; ctx.fillRect(px + 6, py + 7, 2, 2); }
        }
      } else if (biome === "floresta") { // clareira
        ctx.fillStyle = patchTone(x, y, "#3E5C3B", "#38543A");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#2E4429";
        ctx.fillRect(px + 2 + (x * 5) % 10, py + 3 + (y * 7) % 9, 1, 3);
        if (h > 0.7) { ctx.fillStyle = "#557653"; ctx.fillRect(px + 5, py + 10, 3, 2); }
        if (h2 > 0.9) { ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 9, py + 5, 2, 2); }
      } else { // Pedraverde: grama quente com tufos e flores
        /* r31: terceiro tom em mancha 3x3 (hash2) quebra o
           tabuleiro 2x2; tufo extra só onde o hash é esparso. */
        ctx.fillStyle = hash2(x >> 1, y >> 1, 61) > 0.82 ? "#5F7F58"
          : patchTone(x, y, "#557653", "#4E6E4B");
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = "#435F3B";
        if (hash2(x, y, 63) > 0.68) {
          ctx.fillRect(px + 2 + Math.floor(hash2(x, y, 67) * 11), py + 11, 1, 3);
          ctx.fillRect(px + 4 + Math.floor(hash2(x, y, 67) * 11), py + 12, 1, 2);
        }
        ctx.fillRect(px + 2 + (x * 5) % 10, py + 3 + (y * 7) % 9, 1, 3);
        ctx.fillRect(px + 12 - (y * 3) % 8, py + 9 - (x * 4) % 6, 1, 3);
        if (h > .55) { ctx.fillStyle = "#6B8A63"; ctx.fillRect(px + 4 + (x * 7) % 8, py + 10 - (y * 3) % 6, 2, 1); }
        if (h > .82) {
          ctx.fillStyle = h > .93 ? "#C9A66B" : "#E9D9B6";
          ctx.fillRect(px + 4 + (x * 3) % 8, py + 5 + (y * 2) % 7, 2, 2);
        }
        /* r214: rampa com hue-shift (sombra puxa p/ azul-verde, luz
           p/ amarelo-verde) + trevo/pedrinha esparsos por hash —
           quebra o chapado noturno sem sair do 16x16 nem do bioma. */
        if (hash2(x, y, 139) > 0.78) {
          ctx.fillStyle = "#3C5A44";
          ctx.fillRect(px + 1 + Math.floor(hash2(x, y, 141) * 12), py + 12, 3, 2);
        }
        if (hash2(x, y, 143) > 0.86) {
          ctx.fillStyle = "#7FA36B";
          var cx214 = px + 3 + Math.floor(hash2(x, y, 145) * 9), cy214 = py + 3 + Math.floor(hash2(x, y, 147) * 9);
          ctx.fillRect(cx214, cy214, 2, 2); ctx.fillRect(cx214 + 2, cy214 + 1, 1, 1);
        }
        if (hash2(x, y, 149) > 0.94) {
          ctx.fillStyle = "#8B95A5";
          ctx.fillRect(px + 2 + Math.floor(hash2(x, y, 151) * 11), py + 6 + Math.floor(hash2(x, y, 153) * 7), 2, 1);
        }
      }
      if (t === "T") { // árvore: 3 tamanhos, silhueta por bioma
        var size = h < 0.3 ? 0 : (h < 0.72 ? 1 : 2);
        var pal = biome === "lago"
          ? { dark: "#2A4A44", mid: "#35665A", hi: "#4E8577", shine: "#93B8A4" }
          : biome === "floresta"
          ? { dark: "#1E3019", mid: "#2E4429", hi: "#3E5C3B", shine: "#557653" }
          : { dark: "#2E4429", mid: "#3E5C3B", hi: "#557653", shine: "#93A478" };
        /* r31: copa desloca -1/0/+1, acento alterna entre dois
           tons e um entalhe assimétrico recorta a silhueta —
           3 tamanhos x 3 deslocamentos x 2 acentos x 2 entalhes
           = 36 silhuetas por bioma (antes 3), determinístico. */
        var lean = Math.floor(hash2(x, y, 71) * 3) - 1;
        var accent = hash2(x, y, 73) > 0.5 ? pal.shine : pal.hi;
        drawGroundShadow(px + 8 + lean, py + 16, 12);
        ctx.fillStyle = "#4A2E14"; ctx.fillRect(px + 7 + lean, py + 10, 3, 6);
        ctx.fillRect(px + 5 + lean, py + 14, 3, 2); ctx.fillRect(px + 9 + lean, py + 14, 3, 2);
        ctx.fillStyle = "#6B4423"; ctx.fillRect(px + 8 + lean, py + 10, 1, 5);
        var cw = [10, 13, 16][size], chh = [8, 10, 12][size];
        var cx0 = px + Math.round((16 - cw) / 2) + lean, cy0 = py + 13 - chh;
        ctx.fillStyle = pal.dark;
        ctx.fillRect(cx0 + 2, cy0, cw - 4, 3);
        ctx.fillRect(cx0, cy0 + 3, cw, chh - 5);
        ctx.fillRect(cx0 + 2, cy0 + chh - 2, cw - 4, 2);
        ctx.fillStyle = pal.mid;
        ctx.fillRect(cx0 + 3, cy0 + 1, cw - 6, 2);
        ctx.fillRect(cx0 + 1, cy0 + 4, cw - 2, chh - 7);
        ctx.fillStyle = pal.hi;
        ctx.fillRect(cx0 + 3, cy0 + 2, Math.max(3, cw - 9), 3);
        ctx.fillRect(cx0 + cw - 6, cy0 + 5, 4, 2);
        ctx.fillStyle = accent;
        ctx.fillRect(cx0 + 4, cy0 + 2, 2, 1);
        ctx.fillRect(cx0 + cw - 5, cy0 + 5, 2, 1);
        /* entalhe: recorta um canto da copa com o tom do chão */
        ctx.fillStyle = biome === "floresta" ? "#2E4429" : biome === "lago" ? "#62805C" : "#4E6E4B";
        if (hash2(x, y, 79) > 0.5) ctx.fillRect(cx0, cy0 + 3, 2, 2);
        else ctx.fillRect(cx0 + cw - 2, cy0 + 3, 2, 2);
        if (biome === "lago") { // salgueiro: fios pendentes sobre a margem
          ctx.fillStyle = pal.mid;
          for (var wi = 0; wi < 4; wi++) ctx.fillRect(cx0 + 1 + wi * 4, cy0 + chh - 3, 1, 4 + (wi % 2));
        }
        if (h2 > 0.78) { ctx.fillStyle = "#C9A66B"; ctx.fillRect(px + 5 + Math.floor(h * 6), py + 8, 1, 1); } // fruto/pinha
      }
    }


    /* Bits animados do tile, desenhados por cima da camada estática:
       ondulação/espuma da água, chamas, brasa do portão, runa. */
    function drawTileAnim(x, y, t) {
      var px = x * TILE, py = y * TILE, h = hash(x, y), h2 = hash2(x, y, 3);
      var frame = prefReduceMotion ? 0 : Math.floor(tick / 9) % 6;
      if (t === "W" && typeof artMode !== "undefined" && artMode === "pro" &&
          S.mapId === "vila") {
        /* lago pro (etapa 1): ondulacao lenta, brilho pela cor do
           horario (manha marfim, tarde ambar, noite palido, Lua
           carmesim), anel de peixe com surgimento->expansao->fim e
           libelula/vaga-lume raro sobre a agua. Sem moldura de
           espuma do baseline. Reduce-motion: frame 0, sem deriva. */
        var lt = typeof artProTime === "function" ? artProTime() : 0;
        var spark = ["#E9D9B6", "#F2C063", "#B8D8D0", "#E07B7B"][lt];
        ctx.fillStyle = "rgba(95,148,135,0.55)";
        ctx.fillRect(px + 2 + ((Math.floor(h * 9) + frame) % 7), py + 5, 4, 1);
        ctx.fillRect(px + 9 - ((Math.floor(h2 * 7) + frame) % 6), py + 11, 4, 1);
        if (hash2(x + frame, y, 607) > 0.9) {
          ctx.fillStyle = spark;
          ctx.fillRect(px + 3 + Math.floor(h * 9), py + 7, 2, 1);
        }
        if (!prefReduceMotion && hash2(x, y, 609) > 0.82) {
          var ring = (tick / 42 + h * 3) % 3; /* ciclo ~1,9s */
          if (ring < 1) {
            var rr = 1 + Math.floor(ring * 5);
            ctx.globalAlpha = 0.5 * (1 - ring);
            ctx.fillStyle = "#8FB8A6";
            ctx.fillRect(px + 8 - rr, py + 8, rr * 2, 1);
            ctx.fillRect(px + 8 - rr + 1, py + 8 - Math.ceil(rr / 2), rr * 2 - 2, 1);
            ctx.fillRect(px + 8 - rr + 1, py + 8 + Math.ceil(rr / 2), rr * 2 - 2, 1);
            ctx.globalAlpha = 1;
          }
        }
        if (!prefReduceMotion && hash2(x, y, 613) > 0.93) {
          var dxp = px + 4 + Math.round(Math.sin(tick / 23 + x * 2) * 4);
          var dyp = py + 4 + Math.round(Math.cos(tick / 31 + y) * 2);
          ctx.fillStyle = lt >= 2 ? "#D8E89A" : "#8FB8A6";
          ctx.fillRect(dxp, dyp, 2, 1);
          if (lt < 2) { ctx.fillStyle = "rgba(233,217,182,0.7)";
            ctx.fillRect(dxp - 2, dyp - 1, 2, 1); ctx.fillRect(dxp + 2, dyp - 1, 2, 1); }
        }
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          S.mapId === COSTA_MAP_ID && (t === "W" || t === "s" || t === "d")) {
        /* costa pro (etapa 2): mare viva — ondulacao, brilho na cor
           do horario (manha marfim, tarde ambar, noite palido, Lua
           carmesim), espuma da margem que avanca e recua em
           segmentos quebrados (surgimento->fim), poca com reflexo
           tremulante e anel de gota raro. Reduce-motion congela. */
        var ct = typeof artProTime === "function" ? artProTime() : 0;
        var sparkC = ["#E9D9B6", "#F2C063", "#B8D8D0", "#E07B7B"][ct];
        var viz = (aguaVizinho(x, y - 1) ? 1 : 0) + (aguaVizinho(x, y + 1) ? 1 : 0) +
          (aguaVizinho(x - 1, y) ? 1 : 0) + (aguaVizinho(x + 1, y) ? 1 : 0);
        if (t === "W" && viz <= 1) { /* poca de mare */
          ctx.fillStyle = "rgba(132,190,180,0.55)";
          ctx.fillRect(px + 4 + ((Math.floor(h * 5) + frame) % 4), py + 7, 4, 1);
          if (hash2(x + frame, y, 617) > 0.88) {
            ctx.fillStyle = sparkC;
            ctx.fillRect(px + 5 + Math.floor(h * 6), py + 8, 2, 1);
          }
          if (!prefReduceMotion && hash2(x, y, 619) > 0.86) {
            var ringC = (tick / 48 + h * 3) % 3;
            if (ringC < 1) {
              var rrC = 1 + Math.floor(ringC * 4);
              ctx.globalAlpha = 0.45 * (1 - ringC);
              ctx.fillStyle = "#84BEB4";
              ctx.fillRect(px + 8 - rrC, py + 8, rrC * 2, 1);
              ctx.globalAlpha = 1;
            }
          }
          return;
        }
        if (t === "W") { /* mar */
          ctx.fillStyle = "rgba(90,158,158,0.5)";
          ctx.fillRect(px + 1 + ((Math.floor(h * 9) + frame) % 7), py + 5, 5, 1);
          ctx.fillRect(px + 8 - ((Math.floor(h2 * 7) + frame) % 6), py + 11, 5, 1);
          if (hash2(x + frame, y, 631) > 0.9) {
            ctx.fillStyle = sparkC;
            ctx.fillRect(px + 3 + Math.floor(h * 9), py + 8, 2, 1);
          }
          /* espuma viva so na margem real: avanca 0-2px e recua */
          var surge = prefReduceMotion ? 1
            : 1 + Math.round(Math.sin(tick / 26 + x * 1.7 + y) * 1);
          ctx.fillStyle = "rgba(240,248,240,0.55)";
          if (!aguaVizinho(x, y - 1) && h > 0.2)
            ctx.fillRect(px + 2 + Math.floor(h2 * 4), py + surge, 6, 1);
          if (!aguaVizinho(x, y + 1) && h2 > 0.25)
            ctx.fillRect(px + 3 + Math.floor(h * 4), py + 14 - surge, 6, 1);
          if (!aguaVizinho(x - 1, y) && h > 0.35)
            ctx.fillRect(px + surge, py + 3 + Math.floor(h2 * 4), 1, 6);
          if (!aguaVizinho(x + 1, y) && h2 > 0.35)
            ctx.fillRect(px + 14 - surge, py + 4 + Math.floor(h * 4), 1, 5);
          return;
        }
        /* areia molhada: brilho da mare + espuma fina quando ativa */
        if ((t === "d" || viz > 0) && hash2(x + frame, y, 641) > 0.82) {
          ctx.fillStyle = sparkC; ctx.globalAlpha = 0.5;
          ctx.fillRect(px + 3 + Math.floor(h * 9), py + 9, 3, 1);
          ctx.globalAlpha = 1;
        }
        if (typeof mareBaixa === "function" && mareBaixa().ativa &&
            viz > 0 && h > 0.3) {
          var surgeS = prefReduceMotion ? 0 : Math.floor(tick / 18 + x) % 3;
          ctx.fillStyle = "rgba(240,248,240,0.5)";
          ctx.fillRect(px + 2 + surgeS, py + 12, 7, 1);
        }
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          S.mapId === FAROL_MAP_ID && t === "p") {
        /* corredor do farol: motes de poeira na luz da lanterna,
           surgimento->deriva->fim; reduce-motion congela */
        if (hash2(x, y, 643) > 0.55) {
          var lifeF = prefReduceMotion ? 0.5
            : ((tick / 90 + h * 2) % 1);
          ctx.globalAlpha = 0.35 * Math.sin(lifeF * Math.PI);
          ctx.fillStyle = "#E8C476";
          ctx.fillRect(px + 5 + Math.floor(h2 * 6),
            py + 12 - Math.floor(lifeF * 8), 1, 1);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          S.mapId === "vila" && y <= 2 && x >= 12 && x <= 20 &&
          (t === "C" || t === "G" || t === ".")) {
        /* fortaleza pro (etapa 5): fogo com surgimento->reacao->fim
           — tocheiros do portao com chama, halo que respira e
           faisca que sobe e apaga; brasa do portao/patio pulsando;
           cinza derivando sobre o patio. Cor pelo horario (manha
           palido, tarde ambar, noite dourado, Lua carmesim).
           Reduce-motion/flash congela no estado medio. */
        var ft = typeof artProTime === "function" ? artProTime() : 0;
        var flameF = ["#F6B04A", "#F2A65A", "#E8B45A", "#E07B7B"][ft];
        var stillF = prefReduceMotion || prefReduceFlash;
        if (t === "C" && y === 2 && (x === 14 || x === 17)) {
          drawFlame(px + 8, py + 7, true);
          if (typeof drawGlow === "function")
            drawGlow(px + 8, py + 6, 17,
              ft === 3 ? "224,90,78" : "255,150,70",
              stillF ? 0.2
                : 0.17 + 0.07 * Math.abs(Math.sin(tick / 16 + x * 2)));
          if (!stillF) { /* faisca ~0,9s: nasce, sobe, apaga */
            var lifeF = (tick / 54 + h * 2) % 1;
            ctx.globalAlpha = 0.85 * (1 - lifeF);
            ctx.fillStyle = flameF;
            ctx.fillRect(px + 7 + Math.round(Math.sin(lifeF * 5 + x) * 2),
              py + 3 - Math.floor(lifeF * 4), 1, 1);
            ctx.globalAlpha = 1;
          }
        } else if (t === "G") { /* brasa atras das grades respira */
          var emberF = stillF ? 0.55
            : 0.38 + 0.34 * Math.abs(Math.sin(tick / 22 + x));
          ctx.globalAlpha = emberF;
          ctx.fillStyle = ft === 3 ? "#E05A4E" : "#E07B39";
          ctx.fillRect(px + 5, py + 13, 6, 2);
          ctx.globalAlpha = emberF * 0.6;
          ctx.fillRect(px + 7, py + 12, 2, 1);
          ctx.globalAlpha = 1;
        } else if (t === ".") {
          if (h > 0.88) { /* brasa do patio pulsa contida */
            ctx.globalAlpha = stillF ? 0.8
              : 0.5 + 0.45 * Math.abs(Math.sin(tick / 19 + x * 3));
            ctx.fillStyle = flameF;
            ctx.fillRect(px + 5 + Math.floor(h2 * 6), py + 12, 1, 1);
            ctx.globalAlpha = 1;
          }
          if (!stillF && hash2(x, y, 893) > 0.6) {
            var lifeA = (tick / 130 + h * 2) % 1; /* cinza deriva */
            ctx.globalAlpha = 0.35 * Math.sin(lifeA * Math.PI);
            ctx.fillStyle = "#C4B8A8";
            ctx.fillRect(px + 3 + Math.floor(lifeA * 9),
              py + 12 - Math.floor(lifeA * 7), 1, 1);
            ctx.globalAlpha = 1;
          }
        }
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          S.mapId === "cripta" && (t === "C" || t === "c")) {
        /* cripta pro (etapa 3): chama viva com surgimento->reacao->
           fim — tocha com faisca que sobe e apaga, vela com halo
           que respira, runa do trono pulsando; cor pelo horario
           (manha palido, tarde ambar, noite dourado, Lua carmesim).
           Reduce-motion/flash congela no estado medio. */
        var kt = typeof artProTime === "function" ? artProTime() : 0;
        var flameK = ["#F2C063", "#F2A65A", "#E8B45A", "#E07B7B"][kt];
        var still = prefReduceMotion || prefReduceFlash;
        if (t === "C") {
          if (typeof isTorchTile === "function" && isTorchTile(x, y)) {
            drawFlame(px + 8, py + 8, true);
            var halo = still ? 0.20
              : 0.16 + 0.06 * Math.abs(Math.sin(tick / 17 + x * 2 + y));
            if (typeof drawGlow === "function")
              drawGlow(px + 8, py + 6, 15,
                kt === 3 ? "224,90,78" : "255,170,80", halo);
            if (!still && hash2(x, y, 673) > 0.55) {
              var lifeK = (tick / 54 + h * 2) % 1; /* faisca ~0,9s */
              ctx.globalAlpha = 0.85 * (1 - lifeK);
              ctx.fillStyle = flameK;
              ctx.fillRect(px + 7 + Math.round(Math.sin(lifeK * 5 + x) * 2),
                py + 4 - Math.floor(lifeK * 5), 1, 1);
              ctx.globalAlpha = 1;
            }
          }
          return;
        }
        if (hash2(x, y, 11) > 0.9 && x !== 15) { /* cluster de velas */
          drawFlame(px + 6, py + 9, false);
          drawFlame(px + 9, py + 7, false);
          var haloV = still ? 0.18
            : 0.14 + 0.05 * Math.abs(Math.sin(tick / 21 + x + y * 3));
          if (typeof drawGlow === "function")
            drawGlow(px + 8, py + 8, 14,
              kt === 3 ? "224,90,78" : "255,180,90", haloV);
          if (!still && hash2(x, y, 677) > 0.6) {
            var lifeV = (tick / 110 + h2 * 2) % 1; /* mote de poeira */
            ctx.globalAlpha = 0.4 * Math.sin(lifeV * Math.PI);
            ctx.fillStyle = "#E8D9AE";
            ctx.fillRect(px + 5 + Math.floor(h * 6),
              py + 6 - Math.floor(lifeV * 6), 1, 1);
            ctx.globalAlpha = 1;
          }
        }
        if (Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y) === 2) {
          /* runa do trono: pulso contido, carmesim na Lua */
          ctx.globalAlpha = still ? 0.6
            : 0.4 + 0.35 * Math.abs(Math.sin(tick / 20));
          ctx.fillStyle = kt === 3 ? "#E05A4E" : "#C9A66B";
          ctx.fillRect(px + 7, py + 7, 2, 2);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (typeof artMode !== "undefined" && artMode === "pro" &&
          (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID ||
           S.mapId === GALERIA_MAP_ID)) {
        /* minas/coracao/galeria pro (etapa 4): fogo com surgimento->
           reacao->fim — fornalha com faisca que sobe e apaga, escoria
           pulsando, fumaca derivando, lanterna da viga respirando,
           cristal do Coracao pulsando, agua da Galeria com ondulacao,
           reflexo e anel de gota. Cor pelo horario (manha palido,
           tarde ambar, noite dourado, Lua carmesim). Reduce-motion/
           flash congela no estado medio. Estados do modelo (portao
           aberto/fechado) preservados. */
        var mt = typeof artProTime === "function" ? artProTime() : 0;
        var flameM = ["#F6B04A", "#F2A65A", "#E8B45A", "#E07B7B"][mt];
        var stillM = prefReduceMotion || prefReduceFlash;
        var gal = S.mapId === GALERIA_MAP_ID;
        var corM = S.mapId === CORACAO_MAP_ID;
        if (t === "F") {
          drawFlame(px + 8, py + 8, true);
          if (typeof drawGlow === "function")
            drawGlow(px + 8, py + 9, gal ? 18 : 26,
              mt === 3 ? "224,90,78" : "255,140,60",
              stillM ? 0.2 : 0.18 + 0.07 * Math.abs(Math.sin(tick / 15 + x)));
          if (!stillM && !gal && hash2(x, y, 773) > 0.4) {
            var lifeM = (tick / 48 + h * 2) % 1; /* faisca ~0,8s */
            ctx.globalAlpha = 0.9 * (1 - lifeM);
            ctx.fillStyle = flameM;
            ctx.fillRect(px + 7 + Math.round(Math.sin(lifeM * 5 + x) * 2),
              py + 5 - Math.floor(lifeM * 6), 1, 1);
            ctx.globalAlpha = 1;
          }
          return;
        }
        if (t === "o") {
          ctx.globalAlpha = stillM ? 0.55
            : 0.35 + 0.35 * Math.abs(Math.sin(tick / 16 + x + y));
          ctx.fillStyle = corM ? "#E07A6A" : "#F6B04A";
          ctx.fillRect(px + 4, py + 8, 3, 1); ctx.fillRect(px + 10, py + 10, 3, 1);
          ctx.globalAlpha = 1;
          return;
        }
        if (t === "u") {
          if (!stillM) {
            var driftM = Math.floor(tick / 14 + x * 2) % 6;
            ctx.fillStyle = "rgba(168,152,160,0.35)";
            ctx.fillRect(px + 1 + driftM, py + 3, 8, 2);
            ctx.fillRect(px + 8 - driftM, py + 8, 7, 2);
          }
          return;
        }
        if (t === "P" || t === "V") {
          ctx.globalAlpha = stillM ? 0.6
            : 0.45 + 0.4 * Math.abs(Math.sin(tick / 14));
          ctx.fillStyle = mt === 3 ? "#E07B7B" : "#F6B04A";
          ctx.fillRect(px + 6, py + 13, 4, 1);
          ctx.globalAlpha = 1;
          return;
        }
        if (t === "D") {
          var openM = (S.mapId === MINAS_MAP_ID && x === 8 &&
              (S.quests.fumaca_nas_montanhas === "active" ||
               S.quests.fumaca_nas_montanhas === "done")) ||
            (S.mapId === MINAS_MAP_ID && x === 28 && costaMark("chave_da_mina")) ||
            (S.mapId === CORACAO_MAP_ID &&
              (S.quests.o_coracao_da_mina === "active" ||
               S.quests.o_coracao_da_mina === "done"));
          ctx.fillStyle = openM ? "#A4BE96" : "#E09AA0";
          ctx.fillRect(px + 7, py + 2, 2, 2);
          return;
        }
        if (t === "C") { /* lanterna da viga: halo que respira */
          var abaixoM = tileAt(x, y + 1);
          if ((abaixoM === "m" || abaixoM === "n" || abaixoM === "u") &&
              (x * 3 + y * 5) % 11 === 0 &&
              typeof drawGlow === "function")
            drawGlow(px + 8, py + 8, 17,
              mt === 3 ? "224,90,78" : "255,180,90",
              stillM ? 0.18 : 0.15 + 0.06 * Math.abs(Math.sin(tick / 19 + x)));
          return;
        }
        if (gal && t === "a") { /* agua viva: ondulacao, reflexo, gota */
          ctx.fillStyle = "rgba(100,164,150,0.45)";
          if (h > 0.45)
            ctx.fillRect(px + 2 + ((Math.floor(h * 8) + frame) % 6), py + 6, 4, 1);
          if (h2 > 0.55)
            ctx.fillRect(px + 9 - ((Math.floor(h2 * 6) + frame) % 5), py + 11, 3, 1);
          if (hash2(x + frame, y, 787) > 0.9) {
            ctx.fillStyle = ["#EAF0C8", "#F6B04A", "#C8D8AE", "#E07B7B"][mt];
            ctx.fillRect(px + 3 + Math.floor(h * 9), py + 8, 2, 1);
          }
          if (!stillM && hash2(x, y, 797) > 0.88) {
            var ringG = (tick / 52 + h * 3) % 3; /* anel de gota */
            if (ringG < 1) {
              var rrG = 1 + Math.floor(ringG * 4);
              ctx.globalAlpha = 0.45 * (1 - ringG);
              ctx.fillStyle = "#64A496";
              ctx.fillRect(px + 8 - rrG, py + 9, rrG * 2, 1);
              ctx.fillRect(px + 8 - rrG + 1, py + 9 - Math.ceil(rrG / 2),
                rrG * 2 - 2, 1);
              ctx.fillRect(px + 8 - rrG + 1, py + 9 + Math.ceil(rrG / 2),
                rrG * 2 - 2, 1);
              ctx.globalAlpha = 1;
            }
          }
          return;
        }
        if (corM && t === "m" && hash2(x, y, 131) > 0.9) {
          /* fissura de cristal pulsando lento */
          ctx.globalAlpha = stillM ? 0.6
            : 0.4 + 0.4 * Math.abs(Math.sin(tick / 26 + x));
          ctx.fillStyle = mt === 3 ? "#E05A4E" : "#E07A6A";
          ctx.fillRect(px + 5 + Math.floor(h * 5), py + 11, 2, 1);
          ctx.globalAlpha = 1;
          return;
        }
        return;
      }
      if (t === "W") {
        ctx.fillStyle = "#3E8A99";
        ctx.fillRect(px + 1 + ((Math.floor(h * 10) + frame * 2) % 8), py + 4, 5, 1);
        ctx.fillRect(px + 8 - ((Math.floor(h2 * 8) + frame) % 6), py + 11, 5, 1);
        if (hash2(x + frame, y, 5) > 0.93) { ctx.fillStyle = "#CFE8E4"; ctx.fillRect(px + 3 + Math.floor(h * 9), py + 6, 2, 1); }
        if (typeof artMode !== "undefined" && artMode === "pro" &&
            S.mapId === COSTA_MAP_ID) return; /* espuma estatica em crescente */
        ctx.fillStyle = "rgba(233,217,182,0.75)";
        var foam = frame % 2;
        if (!aguaVizinho(x, y - 1)) ctx.fillRect(px + foam, py + 2, 14, 1);
        if (!aguaVizinho(x, y + 1)) ctx.fillRect(px + 1 - foam, py + 13, 14, 1);
        if (!aguaVizinho(x - 1, y)) ctx.fillRect(px + 2 + foam, py, 1, 16);
        if (!aguaVizinho(x + 1, y)) ctx.fillRect(px + 13 - foam, py, 1, 16);
      } else if (t === "G") {
        ctx.globalAlpha = (prefReduceFlash || prefReduceMotion) ? 0.7 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 14));
        ctx.fillStyle = "#E07B39"; ctx.fillRect(px + 6, py + 13, 4, 2);
        ctx.globalAlpha = 1;
      } else if (S.mapId === "cripta" && t === "C") {
        if (isTorchTile(x, y)) drawFlame(px + 8, py + 8, true);
      } else if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
        if (t === "F") drawFlame(px + 8, py + 7, true);
        else if (t === "o" && !prefReduceFlash) {
          ctx.globalAlpha = (prefPixelLight && prefReduceMotion) ? 0.55 : 0.35 + 0.3 * Math.abs(Math.sin(tick / 16 + x));
          ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 4, py + 6, 3, 2); ctx.fillRect(px + 10, py + 11, 3, 2);
          ctx.globalAlpha = 1;
        } else if (t === "u" && !prefReduceMotion) {
          ctx.fillStyle = "rgba(137,129,138,0.4)";
          var drift = Math.floor(tick / 12 + x * 2) % 5;
          ctx.fillRect(px + 1 + drift, py + 2, 8, 2);
        } else if (t === "P" && !prefReduceFlash) {
          ctx.globalAlpha = (prefPixelLight && prefReduceMotion) ? 0.65 : 0.45 + 0.4 * Math.abs(Math.sin(tick / 14));
          ctx.fillStyle = "#F2C063"; ctx.fillRect(px + 6, py + 12, 4, 2);
          ctx.globalAlpha = 1;
        } else if (t === "D") {
          var open = (S.mapId === MINAS_MAP_ID && x === 8 &&
              (S.quests.fumaca_nas_montanhas === "active" || S.quests.fumaca_nas_montanhas === "done")) ||
            (S.mapId === MINAS_MAP_ID && x === 28 && costaMark("chave_da_mina")) ||
            (S.mapId === CORACAO_MAP_ID &&
              (S.quests.o_coracao_da_mina === "active" || S.quests.o_coracao_da_mina === "done"));
          ctx.fillStyle = open ? "#93A478" : "#E09AA0";
          ctx.fillRect(px + 7, py + 2, 2, 2);
        }
      } else if (t === "c") {
        if (hash2(x, y, 11) > 0.9 && x !== 15) drawFlame(px + 7, py + 10, false);
        if (Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y) === 2) {
          ctx.globalAlpha = (prefReduceFlash || (prefPixelLight && prefReduceMotion))
            ? 0.6 : 0.4 + 0.3 * Math.abs(Math.sin(tick / 20));
          ctx.fillStyle = "#B7A6D9"; ctx.fillRect(px + 7, py + 7, 2, 2);
          ctx.globalAlpha = 1;
        }
      }
    }
    /* Objetos da luz B1 em uma camada própria. O cache padrão de terreno
       permanece compartilhado entre as duas opções de iluminação. */
    var PIXEL_CRYPT_ART = (function () {
      var art = document.createElement("canvas");
      art.width = COLS * TILE; art.height = ROWS * TILE;
      var g = art.getContext("2d");
      PIXEL_CRYPT_FIXTURES.torches.forEach(function (t) {
        var x = t.x * TILE + 8, y = t.y * TILE + 8;
        g.fillStyle = "#38291A"; g.fillRect(x - 1, y + 1, 2, 5);
        g.fillStyle = "#7A5C22"; g.fillRect(x - 2, y, 4, 2);
        g.fillStyle = "#E07B39"; g.fillRect(x - 2, y - 6, 4, 6);
        g.fillStyle = "#FFF3C4"; g.fillRect(x - 1, y - 4, 2, 3);
      });
      PIXEL_CRYPT_FIXTURES.candles.forEach(function (t) {
        var x = t.x * TILE + 7, y = t.y * TILE + 10;
        g.fillStyle = "#C9A66B"; g.fillRect(x - 1, y, 3, 3);
        g.fillStyle = "#E07B39"; g.fillRect(x - 1, y - 3, 3, 3);
        g.fillStyle = "#FFF3C4"; g.fillRect(x, y - 2, 1, 2);
      });
      return art;
    })();
    var ANIM_TILES = {};
    function animTiles(mapId) {
      if (ANIM_TILES[mapId]) return ANIM_TILES[mapId];
      var M = mapById(mapId), out = [];
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
        var t = M[y][x];
        if (t === "W" || t === "G") out.push({ x: x, y: y, t: t });
        else if (mapId === COSTA_MAP_ID && (t === "s" || t === "d"))
          out.push({ x: x, y: y, t: t }); /* VFX mare pro; baseline no-op */
        else if (mapId === FAROL_MAP_ID && t === "p")
          out.push({ x: x, y: y, t: t }); /* motes pro; baseline no-op */
        else if ((mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) &&
            (t === "F" || t === "o" || t === "u" || t === "P" || t === "D"))
          out.push({ x: x, y: y, t: t });
        else if (mapId === GALERIA_MAP_ID &&
            (t === "a" || t === "F" || t === "o" || t === "D" || t === "V"))
          out.push({ x: x, y: y, t: t }); /* VFX galeria pro; baseline no-op */
        else if ((mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID ||
            mapId === GALERIA_MAP_ID) && t === "C" &&
            (x * 3 + y * 5) % 11 === 0)
          out.push({ x: x, y: y, t: t }); /* halo lanterna pro; baseline no-op */
        else if (mapId === CORACAO_MAP_ID && t === "m" &&
            hash2(x, y, 131) > 0.9)
          out.push({ x: x, y: y, t: t }); /* fissura cristal pro; baseline no-op */
        else if (mapId === "cripta" && t === "C" && isTorchTile(x, y)) out.push({ x: x, y: y, t: t });
        else if (t === "c" && ((hash2(x, y, 11) > 0.9 && x !== 15) ||
                 Math.abs(x - KING_POS.x) + Math.abs(y - KING_POS.y) === 2))
          out.push({ x: x, y: y, t: t });
      }
      ANIM_TILES[mapId] = out;
      return out;
    }
    /* ============================================================
       MELHORIA DO MAPA — camada de bordas e detalhes (autotile /
       dual-grid adaptado ao Canvas 2D): rasterizada uma vez dentro
       da camada estática de cada mapa, sobre o chão base e abaixo
       de objetos/personagens. Transições completas entre terrenos
       (lados + cantos diagonais, nenhum canto faltando onde caminho
       encontra grama), margens com areia/borda molhada/espuma,
       sombra de contato e face de penhasco nas paredes, centro
       gasto e pedras nas bordas dos caminhos e variação
       determinística por tile (hash) para quebrar a repetição —
       estável entre quadros e reloads. Só visual: layout, colisão,
       spawns, quests e save intactos. Vizinhos lidos do mapa sendo
       rasterizado (mapById), nunca do mapa corrente.
       ============================================================ */
    function polishClass(t) {
      if (t === "W") return "agua";
      if (t === "#") return "caminho";
      if (t === "s") return "areia";
      if (t === "d") return "areiaMolhada";
      if (t === "p" || t === "V") return "tabua";
      if (t === "r") return "pedraMolhada";
      if (t === "." || t === "f" || t === "T") return "grama";
      if (t === "c" || t === "X") return "pisoCripta";
      if (t === "m" || t === "n" || t === "u" || t === "P") return "pisoMina";
      if (t === "C") return "parede";
      if (t === "G" || t === "D") return "portao";
      if (t === "F" || t === "o") return "brasa";
      return "grama";
    }
    function drawMapPolish(mapId) {
      var M = mapById(mapId);
      var fill = mapId === "vila" ? "T" : mapId === COSTA_MAP_ID ? "W" : "C";
      function at(x, y) {
        return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? M[y][x] : fill;
      }
      function clsAt(x, y) { return polishClass(at(x, y)); }
      function strip(px, py, side, w, color) {
        ctx.fillStyle = color;
        if (side === "n") ctx.fillRect(px, py, 16, w);
        else if (side === "s") ctx.fillRect(px, py + 16 - w, 16, w);
        else if (side === "w") ctx.fillRect(px, py, w, 16);
        else ctx.fillRect(px + 16 - w, py, w, 16);
      }
      /* Linha tracejada a `off` px da borda: recorte de recorte
         (scallop) que amacia a transição reta do autotile. */
      function stripDash(px, py, side, off, color, seed) {
        ctx.fillStyle = color;
        var shift = Math.floor(seed * 7);
        for (var i = -7; i < 16; i += 7) {
          var a = i + shift, len = 4;
          if (a < 0) { len += a; a = 0; }
          if (a + len > 16) len = 16 - a;
          if (len <= 0) continue;
          if (side === "n") ctx.fillRect(px + a, py + off, len, 1);
          else if (side === "s") ctx.fillRect(px + a, py + 15 - off, len, 1);
          else if (side === "w") ctx.fillRect(px + off, py + a, 1, len);
          else ctx.fillRect(px + 15 - off, py + a, 1, len);
        }
      }
      /* Canto diagonal em degraus (dual-grid): preenche o canto
         quando só o vizinho diagonal é do outro terreno. */
      function cornerFill(px, py, dirx, diry, size, color) {
        ctx.fillStyle = color;
        for (var i = 0; i < size; i++) {
          var w = size - i;
          var cx = dirx < 0 ? px : px + 16 - w;
          var cy = diry < 0 ? py + i : py + 15 - i;
          ctx.fillRect(cx, cy, w, 1);
        }
      }
      function edgeDots(px, py, side, color, seed, inset) {
        ctx.fillStyle = color;
        for (var i = 0; i < 3; i++) {
          var p = 2 + Math.floor(hash2(seed * 31 + i, side.charCodeAt(0), 53) * 12);
          if (side === "n") ctx.fillRect(px + p, py + inset, 2, 1);
          else if (side === "s") ctx.fillRect(px + p, py + 15 - inset, 2, 1);
          else if (side === "w") ctx.fillRect(px + inset, py + p, 1, 2);
          else ctx.fillRect(px + 15 - inset, py + p, 1, 2);
        }
      }
      var DIRS = [
        { dx: 0, dy: -1, side: "n" }, { dx: 0, dy: 1, side: "s" },
        { dx: -1, dy: 0, side: "w" }, { dx: 1, dy: 0, side: "e" }
      ];
      var DIAGS = [
        { dx: -1, dy: -1 }, { dx: 1, dy: -1 }, { dx: -1, dy: 1 }, { dx: 1, dy: 1 }
      ];
      var wallShade = mapId === "cripta" ? "rgba(20,17,36,0.55)"
        : (mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) ? "rgba(14,11,16,0.55)"
        : mapId === COSTA_MAP_ID ? "rgba(28,38,46,0.5)" : "rgba(12,14,20,0.55)";

      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
        var t = M[y][x], cls = polishClass(t);
        var px = x * TILE, py = y * TILE;
        var h = hash2(x, y, 41), h2 = hash2(x, y, 43), h3 = hash2(x, y, 47);
        var biome = biomeAt(x, y, mapId);
        var i, d, nc;

        /* --- bordas por lado (autotile) --- */
        for (i = 0; i < 4; i++) {
          d = DIRS[i]; nc = clsAt(x + d.dx, y + d.dy);
          if (cls === "grama" && nc === "caminho") {
            var dirt = biome === "floresta" ? "#7E653C" : "#9E7F4A";
            strip(px, py, d.side, 2, dirt);
            stripDash(px, py, d.side, 2, dirt, h + i);
            edgeDots(px, py, d.side, "#6E5426", x * 7 + y + i, 1);
          } else if (cls === "grama" && nc === "agua") {
            strip(px, py, d.side, 4, "#CBB98A");            // faixa de areia
            strip(px, py, d.side, 2, "#A48D65");            // borda molhada
            stripDash(px, py, d.side, 0, "rgba(240,244,238,0.85)", h2 + i); // espuma
          } else if (cls === "caminho" && nc === "grama") {
            var grassEdge = biome === "floresta" ? "#2E4429" : "#4E6E4B";
            stripDash(px, py, d.side, 0, grassEdge, h + i); // grama invade a borda
            stripDash(px, py, d.side, 1, grassEdge, h2 + i * 3);
          } else if (cls === "caminho" && nc === "agua") {
            strip(px, py, d.side, 3, "#CBB98A");
            strip(px, py, d.side, 1, "#A48D65");
          } else if (cls === "areia" && nc === "agua") {
            strip(px, py, d.side, 4, "#A48D65");            // areia molhada
            strip(px, py, d.side, 2, "#8F7A55");
            stripDash(px, py, d.side, 0, "rgba(240,244,238,0.9)", h + i);
            stripDash(px, py, d.side, 1, "rgba(240,244,238,0.55)", h2 + i);
          } else if (cls === "areiaMolhada" && nc === "agua") {
            strip(px, py, d.side, 2, "#8F7A55");
            stripDash(px, py, d.side, 0, "rgba(240,244,238,0.9)", h + i);
          } else if ((cls === "tabua" || cls === "pedraMolhada") && nc === "agua") {
            strip(px, py, d.side, 2, "rgba(24,40,50,0.45)"); // linha d'água
            stripDash(px, py, d.side, 0, "rgba(240,244,238,0.75)", h2 + i);
          } else if (cls === "tabua" && (nc === "areia" || nc === "areiaMolhada")) {
            stripDash(px, py, d.side, 0, "#C2A36C", h + i);  // areia sobre as tábuas
            stripDash(px, py, d.side, 1, "rgba(194,163,108,0.6)", h2 + i);
          } else if (cls === "pedraMolhada" && (nc === "areia" || nc === "areiaMolhada")) {
            stripDash(px, py, d.side, 0, "#C2A36C", h + i);
          } else if (cls === "agua" && nc !== "agua") {
            strip(px, py, d.side, 3, "rgba(127,163,184,0.32)"); // raso claro
            stripDash(px, py, d.side, 1, "rgba(240,244,238,0.8)", h + i); // espuma
            stripDash(px, py, d.side, 3, "rgba(240,244,238,0.4)", h2 + i * 2);
          } else if ((cls === "pisoCripta" || cls === "pisoMina") && nc === "parede") {
            strip(px, py, d.side, 3, "rgba(8,8,16,0.30)");  // sombra de contato
            stripDash(px, py, d.side, 3, "rgba(8,8,16,0.18)", h + i);
          } else if ((cls === "pisoCripta" || cls === "pisoMina") && nc === "brasa") {
            strip(px, py, d.side, 4, "rgba(214,109,51,0.16)"); // luz da fornalha no piso
            stripDash(px, py, d.side, 4, "rgba(214,109,51,0.10)", h2 + i);
          } else if ((cls === "pisoCripta" || cls === "pisoMina") && nc === "portao") {
            strip(px, py, d.side, 2, "rgba(201,166,107,0.20)"); // soleira gasta
          } else if (cls === "parede" && d.side === "s" &&
              (nc === "pisoCripta" || nc === "pisoMina" || nc === "grama" || nc === "caminho")) {
            strip(px, py, "s", 5, wallShade);                // face do penhasco
            strip(px, py, "s", 6, "rgba(255,246,216,0.07)"); // fio de luz no topo da face
            ctx.fillStyle = "rgba(0,0,0,0.35)";              // fissuras verticais da face
            ctx.fillRect(px + 3 + Math.floor(h * 9), py + 12, 1, 4);
            if (h2 > 0.5) ctx.fillRect(px + 2 + Math.floor(h2 * 11), py + 13, 1, 3);
          } else if (cls === "parede" && d.side === "n" &&
              (nc === "pisoCripta" || nc === "pisoMina")) {
            strip(px, py, "n", 2, "rgba(255,246,216,0.10)"); // crista da parede
          } else if (cls === "parede" && nc === "agua") {
            strip(px, py, d.side, 2, "rgba(24,40,50,0.5)");
            stripDash(px, py, d.side, 0, "rgba(240,244,238,0.6)", h + i);
          } else if (cls === "parede" && d.side === "s" &&
              (nc === "areia" || nc === "areiaMolhada" || nc === "tabua" || nc === "pedraMolhada")) {
            strip(px, py, "s", 4, wallShade);                // base assentada na praia
            edgeDots(px, py, "s", "rgba(20,26,32,0.5)", x + y * 3, 1);
          }
        }

        /* --- cantos diagonais: conjunto completo de cantos --- */
        for (i = 0; i < 4; i++) {
          d = DIAGS[i];
          var dc = clsAt(x + d.dx, y + d.dy);
          var oc1 = clsAt(x + d.dx, y), oc2 = clsAt(x, y + d.dy);
          if (cls === "grama" && dc === "caminho" && oc1 !== "caminho" && oc2 !== "caminho")
            cornerFill(px, py, d.dx, d.dy, 5, biome === "floresta" ? "#7E653C" : "#9E7F4A");
          else if (cls === "caminho" && dc === "grama" && oc1 === "caminho" && oc2 === "caminho")
            cornerFill(px, py, d.dx, d.dy, 4, biome === "floresta" ? "#2E4429" : "#4E6E4B");
          else if (cls === "grama" && dc === "agua" && oc1 !== "agua" && oc2 !== "agua")
            cornerFill(px, py, d.dx, d.dy, 5, "#CBB98A");
          else if (cls === "areia" && dc === "agua" && oc1 !== "agua" && oc2 !== "agua")
            cornerFill(px, py, d.dx, d.dy, 5, "#A48D65");
          else if (cls === "agua" && dc !== "agua" && oc1 === "agua" && oc2 === "agua")
            cornerFill(px, py, d.dx, d.dy, 4, "rgba(216,198,158,0.55)");
          else if ((cls === "pisoCripta" || cls === "pisoMina") && dc === "parede" &&
              oc1 !== "parede" && oc2 !== "parede")
            cornerFill(px, py, d.dx, d.dy, 4, "rgba(8,8,16,0.22)");
        }

        /* --- variação e detalhes determinísticos por terreno --- */
        var dx1 = 2 + Math.floor(h * 11), dy1 = 3 + Math.floor(h2 * 10);
        if (t === "." || t === "f") {
          if (biome !== "fortaleza" && h > 0.60) {           // tufo de grama
            ctx.fillStyle = biome === "floresta" ? "#557653" : "#6B8A63";
            ctx.fillRect(px + dx1, py + dy1, 1, 3);
            ctx.fillRect(px + dx1 - 2, py + dy1 + 1, 1, 2);
            ctx.fillRect(px + dx1 + 2, py + dy1 + 1, 1, 2);
          }
          if (biome === "vila" && h2 > 0.84) {               // flores
            ctx.fillStyle = h2 > 0.93 ? "#C9A66B" : "#E9D9B6";
            ctx.fillRect(px + dx1, py + dy1, 2, 2);
            ctx.fillRect(px + dx1 + 3, py + dy1 + 2, 1, 1);
            ctx.fillStyle = "#8D4145";
            ctx.fillRect(px + dx1 + 1, py + dy1 + 3, 1, 1);
          }
          if (t === "f" && h2 > 0.78) {                      // serapilheira
            ctx.fillStyle = "rgba(138,95,52,0.55)";
            ctx.fillRect(px + dx1, py + dy1 + 2, 4, 2);
            ctx.fillRect(px + dx1 + 1, py + dy1 + 4, 2, 1);
          }
          if (h3 > 0.88) {                                   // pedrinhas
            ctx.fillStyle = "#8B95A5";
            ctx.fillRect(px + 3 + Math.floor(h3 * 9), py + 11, 2, 1);
            ctx.fillStyle = "#6E7A86";
            ctx.fillRect(px + 4 + Math.floor(h3 * 9), py + 12, 1, 1);
          }
          if (biome !== "fortaleza" && h < 0.06) {           // mancha de terra gasta
            ctx.fillStyle = "rgba(110,84,38,0.12)";
            ctx.beginPath();
            ctx.ellipse(px + 8, py + 9, 5, 3, h * 3, 0, Math.PI * 2);
            ctx.fill();
          }
          if (biome === "fortaleza" && h > 0.8) {            // rachadura do pátio
            ctx.fillStyle = "#1B1F27";
            ctx.fillRect(px + dx1, py + dy1, 5, 1);
            ctx.fillRect(px + dx1 + 4, py + dy1 + 1, 1, 3);
          }
        } else if (cls === "caminho") {
          /* centro gasto guiando o olho + pedras nas bordas */
          if (h > 0.22) {
            ctx.fillStyle = biome === "floresta"
              ? "rgba(201,166,107,0.06)" : "rgba(233,217,182,0.08)";
            ctx.beginPath();
            ctx.ellipse(px + 6 + h2 * 4, py + 6 + h3 * 4,
              3.5 + h * 2, 2.5 + h2 * 1.5, h * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
          for (i = 0; i < 4; i++) {
            d = DIRS[i];
            if (clsAt(x + d.dx, y + d.dy) !== "caminho")
              edgeDots(px, py, d.side, "#8B95A5", x * 13 + y * 7 + i, 1);
          }
          if (h2 > 0.75) {                                   // cascalho no centro
            ctx.fillStyle = "rgba(90,64,32,0.5)";
            ctx.fillRect(px + dx1, py + dy1, 2, 1);
            ctx.fillRect(px + dx1 + 4, py + dy1 + 3, 1, 1);
          }
        } else if (cls === "areia" || cls === "areiaMolhada") {
          if (h > 0.76) {                                    // concha
            ctx.fillStyle = h > 0.9 ? "#E4B8A2" : "#F0E6D2";
            ctx.fillRect(px + dx1, py + dy1, 2, 2);
            ctx.fillStyle = "#B3965E";
            ctx.fillRect(px + dx1, py + dy1 + 2, 2, 1);
          }
          if (h2 > 0.94 && cls === "areia") {                // estrela-do-mar rara
            ctx.fillStyle = "#D98A5A";
            ctx.fillRect(px + 7, py + 7, 3, 1);
            ctx.fillRect(px + 8, py + 6, 1, 3);
          }
          if (cls === "areiaMolhada" && h2 > 0.45) {         // brilho da areia molhada
            ctx.fillStyle = "rgba(207,232,228,0.28)";
            ctx.fillRect(px + dx1, py + dy1, 5, 1);
          }
          if (cls === "areia" && h3 > 0.9) {                 // capim de duna
            ctx.fillStyle = "#A9A468";
            ctx.fillRect(px + dx1, py + dy1 - 2, 1, 4);
            ctx.fillRect(px + dx1 + 2, py + dy1 - 1, 1, 3);
          }
        } else if (cls === "tabua") {
          ctx.fillStyle = "#38291A";                         // pregos
          ctx.fillRect(px + 2, py + 2, 1, 1); ctx.fillRect(px + 13, py + 2, 1, 1);
          ctx.fillRect(px + 2, py + 13, 1, 1); ctx.fillRect(px + 13, py + 13, 1, 1);
          if (h > 0.6) {                                     // veio da madeira
            ctx.fillStyle = "rgba(56,41,26,0.5)";
            ctx.fillRect(px + dx1, py + 7, 5, 1);
          }
        } else if (cls === "pedraMolhada") {
          if (h > 0.62) {                                    // rachadura
            ctx.fillStyle = "#323E46";
            ctx.fillRect(px + dx1, py + dy1, 5, 1);
            ctx.fillRect(px + dx1 + 4, py + dy1 + 1, 1, 3);
          }
          if (h2 > 0.84) {                                   // cracas
            ctx.fillStyle = "#D8C69E";
            ctx.fillRect(px + dx1, py + 12, 1, 1);
            ctx.fillRect(px + dx1 + 2, py + 13, 1, 1);
          }
        } else if (cls === "pisoCripta" && x !== 15) {
          if (h > 0.8) {                                     // poeira e cascalho
            ctx.fillStyle = "rgba(201,191,165,0.20)";
            ctx.beginPath();
            ctx.ellipse(px + 8, py + 10, 5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (h2 > 0.86) {
            ctx.fillStyle = "#55507A";
            ctx.fillRect(px + dx1, py + dy1, 2, 2);
          }
        } else if (cls === "pisoMina") {
          if (t === "n") {                                   // lastro entre os trilhos
            ctx.fillStyle = "#484549";
            ctx.fillRect(px + dx1, py + 7, 2, 1);
            ctx.fillRect(px + dx1 + 5, py + 8, 1, 1);
          } else if (h > 0.8) {                              // monte de cinza
            ctx.fillStyle = "rgba(137,129,138,0.35)";
            ctx.beginPath();
            ctx.ellipse(px + 8, py + 11, 5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (h2 > 0.87) {                                   // carvão
            ctx.fillStyle = "#1d1a1e";
            ctx.fillRect(px + dx1, py + dy1, 2, 2);
            ctx.fillRect(px + dx1 + 3, py + dy1 + 2, 1, 1);
          }
          if (h3 > 0.85) {                                   // rachadura do piso
            ctx.fillStyle = "#3a3438";
            ctx.fillRect(px + dx1, py + dy1, 6, 1);
            ctx.fillRect(px + dx1 + 5, py + dy1 + 1, 1, 3);
          }
        } else if (cls === "parede" && h > 0.86) {
          ctx.fillStyle = "rgba(255,246,216,0.05)";          // bloco mais claro
          ctx.fillRect(px + 2, py + 2, 6, 5);
        } else if (cls === "portao") {
          ctx.fillStyle = "rgba(0,0,0,0.35)";                // soleira de pedra
          ctx.fillRect(px, py + 14, 16, 2);
          if (h > 0.5) {                                     // ferrugem
            ctx.fillStyle = "rgba(138,95,52,0.6)";
            ctx.fillRect(px + dx1, py + 5, 1, 5);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    /* Camada estática de tiles por mapa (com margem de 16 tiles para
       o retrato ancorado sangrar além das bordas): rasterizada uma
       vez e copiada por quadro com um único drawImage da região
       visível. Antes eram ~350 tiles redesenhados por quadro no
       retrato (milhares de fillRect). Reconstrói só se a qualidade
       visual mudar (raio de luz da floresta). */
    var TILE_LAYER = {}, TILE_MARGIN = 16;
    function tileLayer(mapId) {
      var q = lowQuality() ? 1 : 0, L = TILE_LAYER[mapId];
      /* art pipeline: camada é função do atlas carregado (versão) */
      var artKey = typeof AssetManager !== "undefined"
        ? artMode + ":" + AssetManager.state + ":" + SpriteRegistry.version +
          ":" + (typeof artRemasterTier !== "undefined" ? artRemasterTier : "")
        : "";
      if (L && L.q === q && L.artKey === artKey) return L.cv;
      var cv = document.createElement("canvas");
      cv.width = (COLS + TILE_MARGIN * 2) * TILE;
      cv.height = (ROWS + TILE_MARGIN * 2) * TILE;
      var main = ctx; ctx = cv.getContext("2d");
      try {
        ctx.translate(TILE_MARGIN * TILE, TILE_MARGIN * TILE);
        ctx.fillStyle = mapId === "cripta" ? (typeof artMode !== "undefined" && artMode === "pro" ? "#232028" : "#26233C") : mapId === COSTA_MAP_ID ? "#294C60"
          : mapId === MINAS_MAP_ID ? (typeof artMode !== "undefined" && artMode === "pro" ? "#2A201A" : "#322e32")
          : mapId === CORACAO_MAP_ID ? (typeof artMode !== "undefined" && artMode === "pro" ? "#1E1A20" : "#322e32")
          : mapId === GALERIA_MAP_ID ? (typeof artMode !== "undefined" && artMode === "pro" ? "#1E2A2A" : "#322e32")
          : mapId === FAROL_MAP_ID ? "#2C3943" : "#2E4429";
        ctx.fillRect(-TILE_MARGIN * TILE, -TILE_MARGIN * TILE, cv.width, cv.height);
        var M = mapById(mapId);
        for (var y = -TILE_MARGIN; y < ROWS + TILE_MARGIN; y++)
          for (var x = -TILE_MARGIN; x < COLS + TILE_MARGIN; x++) {
            var inside = x >= 0 && y >= 0 && x < COLS && y < ROWS;
            /* r44: fora da vila não é grade infinita de árvores —
               anel de 1 tile mantém a borda legível; além, blocos
               2x2 alternam copa, chão de floresta e clareira
               (62/23/15), quebrando a repetição do retrato alto. */
            var outside = mapId !== "vila" ? (mapId === COSTA_MAP_ID ? "W" : "C")
              : (x === -1 || y === -1 || x === COLS || y === ROWS) ? "T"
              : (function () { var bh = hash2(x >> 1, y >> 1, 83);
                  /* ?art=pro: floresta externa continua, sem
                     blocos 2x2/faixas — arvore esparsa sobre chao */
                  if (typeof artMode !== "undefined" && artMode === "pro")
                    return bh < 0.16 ? "T" : "f";
                  return bh < 0.62 ? "T" : bh < 0.85 ? "f" : "."; })();
            var t = inside ? M[y][x] : outside;
            /* piloto Pedraverde: chão do atlas (autotile/transição);
               sem frame/atlas, o desenho por código é o fallback */
            if (typeof artMode !== "undefined" && artMode === "pro" &&
                mapId !== "vila") {
              /* ?art=pro e CAMADA sobre o modelo, nunca substituicao:
                 desenho base integral primeiro (tapete, sarcofago,
                 pilar, viga, concha, arco), depois veu/tom/sombra
                 sutil. Substituir apagava componentes (tapete da
                 Cripta) — proibido sem inventario componente a
                 componente. */
              drawTile(x, y, t, true);
              if (mapId === "cripta" &&
                  typeof artProCriptaTile === "function")
                artProCriptaTile(x, y, t, M); /* cripta propria (etapa 3) */
              else if (mapId === FAROL_MAP_ID &&
                  typeof artProFarolTile === "function")
                artProFarolTile(x, y, t, M); /* interior proprio */
              else if (mapId === COSTA_MAP_ID &&
                  typeof artProCostaTile === "function")
                artProCostaTile(x, y, t, M);
              else if ((mapId === MINAS_MAP_ID || mapId === CORACAO_MAP_ID) &&
                  typeof artProMinasTile === "function")
                artProMinasTile(mapId, x, y, t, M); /* minas/coracao (etapa 4) */
              else if (mapId === GALERIA_MAP_ID &&
                  typeof artProGaleriaTile === "function")
                artProGaleriaTile(x, y, t, M); /* galeria propria, sem heranca */
              else if (typeof artProSurfaceTile === "function" &&
                  !artProSurfaceTile(mapId, x, y, t, M) &&
                  typeof artProBiomeDetail === "function")
                artProBiomeDetail(mapId, x, y, t, M);
            } else if (mapId === "vila" &&
                typeof artMode !== "undefined" && artMode === "pro" &&
                inside && y <= 2 && x >= 12 && x <= 20 &&
                (t === "C" || t === "G" || t === ".") &&
                typeof artProFortalezaTile === "function") {
              /* fortaleza pro (etapa 5): muro/portao/patio fora do
                 atlas de Pedraverde (muro virava piso marrom, patio
                 virava grama); modelo integral + composicao B */
              drawTile(x, y, t, true);
              artProFortalezaTile(x, y, t, M);
            } else if (!(mapId === "vila" && typeof artDrawGroundTile === "function" &&
                  artActive("vila") && artDrawGroundTile(x, y, t, M))) {
              drawTile(x, y, t, true);
              if (typeof artProBiomeDetail === "function")
                artProBiomeDetail(mapId, x, y, t, M);
            }
            /* visual-20: camada remaster sobre a B Pro, so tier b/c */
            if (inside && typeof artRemasterTile === "function")
              artRemasterTile(mapId, x, y, t, M);
          }
        /* polish por código só no baseline/fallback total: sobre o
           atlas ele duplicaria bordas que já vêm do autotile */
        /* polish e a profundidade sutil do modelo (transicao,
           sombra de contato, luz de fornalha): volta no ?art=pro,
           exceto Costa, onde redesenhava moldura nas pocas */
        if (!(typeof artMode !== "undefined" && artMode === "pro" &&
              (mapId === COSTA_MAP_ID || mapId === FAROL_MAP_ID ||
                mapId === "cripta" || mapId === MINAS_MAP_ID ||
                mapId === CORACAO_MAP_ID || mapId === GALERIA_MAP_ID)) &&
            !(mapId === "vila" && typeof AssetManager !== "undefined" &&
              artActive("vila") && AssetManager.ready()))
          drawMapPolish(mapId);
      } finally { ctx = main; }
      TILE_LAYER[mapId] = { cv: cv, q: q, artKey: artKey };
      return cv;
    }

