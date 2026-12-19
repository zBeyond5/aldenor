    /* ============================================================
       3.0 — Etapa 3: GRAFO DO MUNDO (dados) + DIÁLOGOS DATA-DRIVEN
       O grafo formaliza mapas, zonas, entradas/saídas, NPCs, missões,
       itens-chave, condições e rotas de retorno à vila/cura. Ele NÃO
       move nada: reflete exatamente os mapas, posições e recompensas
       já existentes (vila em MAP, Cripta em MAP2, portão G no norte).
       A Cripta continua desvio opcional a leste (mausoléu junto ao
       lago), com Rei Esqueleto e Amuleto do Amanhecer atrás dele.
       Nota registrada, SEM correção nesta etapa: o balanceamento da
       Cripta já conhecido (encontros/Golem) permanece como está.
       ============================================================ */
    var WORLD_GRAPH = {
      startZone: "vila_spawn",
      healZone: "mira",
      villageZone: "vila_spawn",
      maps: [
        { id: "vila", name: "Pedraverde e arredores", tilemap: "MAP", spawn: { x: 5, y: 17 } },
        { id: "cripta", name: "Cripta Sombria", tilemap: "MAP2", spawn: { x: 15, y: 17 } },
        { id: "costa_do_naufragio", name: "Costa do Naufrágio", tilemap: "MAP3", spawn: { x: 2, y: 16 } },
        { id: "minas_de_brasa", name: "Minas de Brasa", tilemap: "MAP4", spawn: { x: 3, y: 6 } },
        { id: "coracao_da_mina", name: "Coração da Mina", tilemap: "MAP5", spawn: { x: 3, y: 16 } }
      ],
      zones: [
        { id: "vila_spawn", map: "vila", name: "Entrada de Pedraverde", pos: { x: 5, y: 17 } },
        { id: "anciao", map: "vila", name: "Ancião Eldrin", npc: "anciao", pos: { x: 11, y: 16 } },
        { id: "lia", map: "vila", name: "Lia, a aldeã", npc: "lia", pos: { x: 9, y: 14 } },
        { id: "mira", map: "vila", name: "Mira, a curandeira (cura)", npc: "mira", pos: { x: 14, y: 17 }, heal: true },
        { id: "borin", map: "vila", name: "Borin, o ferreiro (loja)", npc: "borin", pos: { x: 16, y: 17 }, shop: true },
        { id: "bau_lago", map: "vila", name: "Baú junto ao lago", pos: { x: 20, y: 14 }, keyItem: "tesouro_lago" },
        { id: "cogumelos", map: "vila", name: "Cogumelos brilhantes", pos: { x: 7, y: 6 } },
        { id: "floresta", map: "vila", name: "Floresta ao norte", pos: { x: 11, y: 6 } },
        { id: "mausoleu", map: "vila", name: "Mausoléu / entrada da Cripta", pos: { x: 24, y: 9 } },
        { id: "fortaleza_portao", map: "vila", name: "Portão da Fortaleza Negra", pos: { x: 13, y: 2 }, objective: "principal" },
        { id: "cripta_entrada", map: "cripta", name: "Entrada da Cripta", pos: { x: 15, y: 17 } },
        { id: "cripta_saida", map: "cripta", name: "Escada de saída da Cripta", pos: { x: 15, y: 18 } },
        { id: "cripta_rei", map: "cripta", name: "Rei Esqueleto", pos: { x: 15, y: 3 }, objective: "cripta" },
        { id: "cripta_bau", map: "cripta", name: "Baú da Cripta (Amuleto)", pos: { x: 15, y: 2 }, keyItem: "amuleto_amanhecer" },
        { id: "estrada_da_costa", map: "costa_do_naufragio", name: "Estrada da Costa", pos: { x: 2, y: 10 } },
        { id: "entrada_da_costa", map: "costa_do_naufragio", name: "Entrada da Costa (Brigão)", pos: { x: 9, y: 10 } },
        { id: "acampamento_da_costa", map: "costa_do_naufragio", name: "Acampamento (Tomas e Irmã Lúcia)", pos: { x: 5, y: 15 } },
        { id: "praia_dos_destrocos", map: "costa_do_naufragio", name: "Praia dos Destroços", pos: { x: 14, y: 11 } },
        { id: "ruinas_submersas", map: "costa_do_naufragio", name: "Ruínas Submersas", pos: { x: 15, y: 3 } },
        { id: "caminho_do_farol", map: "costa_do_naufragio", name: "Caminho do Farol (Maren)", pos: { x: 24, y: 13 } },
        { id: "topo_do_farol", map: "costa_do_naufragio", name: "Topo do Farol Partido (Harpia Rainha)", pos: { x: 25, y: 4 } },
        { id: "entrada_das_minas", map: "minas_de_brasa", name: "Entrada das Minas", pos: { x: 3, y: 6 } },
        { id: "acampamento_de_resgate", map: "minas_de_brasa", name: "Acampamento de resgate (Brann)", pos: { x: 3, y: 15 } },
        { id: "galeria_da_fumaca", map: "minas_de_brasa", name: "Galeria da fumaça", pos: { x: 12, y: 6 } },
        { id: "patio_das_forjas", map: "minas_de_brasa", name: "Pátio das forjas (A Voz da Forja)", pos: { x: 19, y: 6 } },
        { id: "portao_da_mina", map: "minas_de_brasa", name: "Portão da mina (Capataz Possuído)", pos: { x: 26, y: 6 } },
        { id: "boca_do_poco", map: "coracao_da_mina", name: "Sala 01 — Boca do poço", pos: { x: 3, y: 15 } },
        { id: "trilhos_partidos", map: "coracao_da_mina", name: "Sala 02 — Trilhos partidos", pos: { x: 9, y: 15 } },
        { id: "cruzamento_do_guincho", map: "coracao_da_mina", name: "Sala 03 — Cruzamento do guincho", pos: { x: 15, y: 15 } },
        { id: "almoxarifado", map: "coracao_da_mina", name: "Sala 04 — Almoxarifado (baú do capataz)", pos: { x: 15, y: 9 } },
        { id: "galeria_das_chamines", map: "coracao_da_mina", name: "Sala 05 — Galeria das chaminés", pos: { x: 21, y: 15 } },
        { id: "enfermaria", map: "coracao_da_mina", name: "Sala 06 — Enfermaria (descanso)", pos: { x: 27, y: 15 } },
        { id: "canal_das_escoria", map: "coracao_da_mina", name: "Sala 07 — Canal das escórias", pos: { x: 27, y: 9 } },
        { id: "camara_dos_moldes", map: "coracao_da_mina", name: "Sala 08 — Câmara dos moldes", pos: { x: 21, y: 3 } },
        { id: "antecamara", map: "coracao_da_mina", name: "Sala 09 — Antecâmara (descanso)", pos: { x: 14, y: 3 } },
        { id: "forja_cega", map: "coracao_da_mina", name: "Sala 10 — Forja cega (O Forjador Cego)", pos: { x: 5, y: 3 }, objective: "minas" }
      ],
      // Arestas dirigidas; condition:null = sempre aberta. "quest" só
      // fica satisfazível falando com o Ancião (que está na zona inicial),
      // portanto não cria soft-lock: o portão avisa e devolve o jogador.
      edges: [
        { from: "vila_spawn", to: "anciao", via: "ruas da vila", condition: null },
        { from: "vila_spawn", to: "lia", via: "ruas da vila", condition: null },
        { from: "vila_spawn", to: "mira", via: "ruas da vila", condition: null },
        { from: "vila_spawn", to: "borin", via: "ruas da vila", condition: null },
        { from: "anciao", to: "vila_spawn", via: "ruas da vila", condition: null },
        { from: "lia", to: "vila_spawn", via: "ruas da vila", condition: null },
        { from: "mira", to: "vila_spawn", via: "ruas da vila", condition: null },
        { from: "borin", to: "vila_spawn", via: "ruas da vila", condition: null },
        { from: "vila_spawn", to: "floresta", via: "estrada de terra ao norte", condition: null },
        { from: "floresta", to: "vila_spawn", via: "estrada de terra ao sul", condition: null },
        { from: "floresta", to: "cogumelos", via: "grama alta da floresta", condition: null },
        { from: "cogumelos", to: "floresta", via: "grama alta da floresta", condition: null },
        { from: "vila_spawn", to: "bau_lago", via: "margem do lago a leste", condition: null },
        { from: "bau_lago", to: "vila_spawn", via: "margem do lago", condition: null },
        { from: "vila_spawn", to: "mausoleu", via: "junto ao lago, a leste", condition: null },
        { from: "mausoleu", to: "vila_spawn", via: "junto ao lago", condition: null },
        { from: "floresta", to: "fortaleza_portao", via: "fim da estrada de terra", condition: null },
        { from: "fortaleza_portao", to: "floresta", via: "estrada de terra ao sul", condition: null },
        { from: "fortaleza_portao", to: "vila_spawn", via: "retorno pela estrada até Pedraverde (cura com a Mira)", condition: "quest" },
        { from: "mausoleu", to: "cripta_entrada", via: "porta de pedra do mausoléu", condition: null },
        { from: "cripta_entrada", to: "cripta_saida", via: "corredor da cripta", condition: null },
        { from: "cripta_entrada", to: "cripta_rei", via: "corredores da cripta", condition: null },
        { from: "cripta_rei", to: "cripta_entrada", via: "corredores da cripta", condition: null },
        { from: "cripta_rei", to: "cripta_bau", via: "atrás do trono do Rei Esqueleto", condition: "kingDead" },
        { from: "cripta_bau", to: "cripta_rei", via: "trono do Rei Esqueleto", condition: null },
        { from: "cripta_saida", to: "vila_spawn", via: "escada ao sul — volta à luz do dia junto ao lago", condition: null },
        { from: "vila_spawn", to: "estrada_da_costa", via: "estrada ao sul de Pedraverde", condition: "cerimonia" },
        { from: "estrada_da_costa", to: "vila_spawn", via: "portal da estrada de volta a Pedraverde", condition: null },
        { from: "estrada_da_costa", to: "entrada_da_costa", via: "trilha da entrada", condition: null },
        { from: "entrada_da_costa", to: "estrada_da_costa", via: "trilha da entrada", condition: null },
        { from: "entrada_da_costa", to: "acampamento_da_costa", via: "trilha livre do acampamento", condition: null },
        { from: "acampamento_da_costa", to: "entrada_da_costa", via: "trilha livre do acampamento", condition: null },
        { from: "entrada_da_costa", to: "praia_dos_destrocos", via: "passagem pelo casco (Brigão)", condition: "entrada_brigao" },
        { from: "praia_dos_destrocos", to: "entrada_da_costa", via: "passagem pelo casco", condition: null },
        { from: "praia_dos_destrocos", to: "ruinas_submersas", via: "passagem de pedra ao norte", condition: null },
        { from: "ruinas_submersas", to: "praia_dos_destrocos", via: "passagem de pedra ao sul", condition: null },
        { from: "praia_dos_destrocos", to: "caminho_do_farol", via: "ponte a leste", condition: null },
        { from: "caminho_do_farol", to: "praia_dos_destrocos", via: "ponte a oeste", condition: null },
        { from: "caminho_do_farol", to: "topo_do_farol", via: "escada do Farol Partido", condition: "a_rainha_do_farol" },
        { from: "topo_do_farol", to: "caminho_do_farol", via: "escada de descida", condition: null },
        { from: "vila_spawn", to: "entrada_das_minas", via: "estrada das Minas ao sul de Pedraverde", condition: "fragmento_da_mare" },
        { from: "estrada_da_costa", to: "entrada_das_minas", via: "estrada das Minas a partir da entrada da Costa", condition: "fragmento_da_mare" },
        { from: "entrada_das_minas", to: "vila_spawn", via: "portal da estrada de volta a Pedraverde", condition: null },
        { from: "entrada_das_minas", to: "estrada_da_costa", via: "portal da estrada de volta à Costa", condition: null },
        { from: "entrada_das_minas", to: "acampamento_de_resgate", via: "trilha do acampamento", condition: null },
        { from: "acampamento_de_resgate", to: "entrada_das_minas", via: "trilha do acampamento", condition: null },
        { from: "entrada_das_minas", to: "galeria_da_fumaca", via: "portão interno (aceitar Fumaça nas montanhas)", condition: "fumaca_nas_montanhas" },
        { from: "galeria_da_fumaca", to: "entrada_das_minas", via: "portão interno", condition: null },
        { from: "galeria_da_fumaca", to: "patio_das_forjas", via: "passagem do Morcego de Fumaça", condition: "minas_vigia_da_galeria" },
        { from: "patio_das_forjas", to: "galeria_da_fumaca", via: "passagem do Morcego de Fumaça", condition: null },
        { from: "patio_das_forjas", to: "portao_da_mina", via: "passagem da Salamandra de Brasa", condition: "minas_salamandra_do_patio" },
        { from: "portao_da_mina", to: "patio_das_forjas", via: "passagem da Salamandra de Brasa", condition: null },
        { from: "portao_da_mina", to: "boca_do_poco", via: "portão externo com a Chave da Mina", condition: "chave_da_mina" },
        { from: "boca_do_poco", to: "portao_da_mina", via: "portal de subida ao portão da mina", condition: null },
        { from: "boca_do_poco", to: "trilhos_partidos", via: "portão da sala 02 (aceitar O Coração da Mina)", condition: "o_coracao_da_mina" },
        { from: "trilhos_partidos", to: "boca_do_poco", via: "portão da sala 02", condition: null },
        { from: "trilhos_partidos", to: "cruzamento_do_guincho", via: "passagem do Golem dos trilhos", condition: "minas_golem_dos_trilhos" },
        { from: "cruzamento_do_guincho", to: "trilhos_partidos", via: "passagem do Golem dos trilhos", condition: null },
        { from: "cruzamento_do_guincho", to: "almoxarifado", via: "ramal do almoxarifado", condition: null },
        { from: "almoxarifado", to: "cruzamento_do_guincho", via: "ramal do almoxarifado", condition: null },
        { from: "cruzamento_do_guincho", to: "galeria_das_chamines", via: "galeria das chaminés", condition: null },
        { from: "galeria_das_chamines", to: "cruzamento_do_guincho", via: "galeria das chaminés", condition: null },
        { from: "galeria_das_chamines", to: "enfermaria", via: "passagem da dupla das chaminés", condition: "minas_cultista_da_chamine" },
        { from: "enfermaria", to: "galeria_das_chamines", via: "passagem da dupla das chaminés", condition: null },
        { from: "enfermaria", to: "canal_das_escoria", via: "escada ao canal das escórias", condition: null },
        { from: "canal_das_escoria", to: "enfermaria", via: "escada à enfermaria", condition: null },
        { from: "canal_das_escoria", to: "camara_dos_moldes", via: "passagem da Salamandra do canal", condition: "minas_salamandra_do_canal" },
        { from: "camara_dos_moldes", to: "canal_das_escoria", via: "passagem da Salamandra do canal", condition: null },
        { from: "camara_dos_moldes", to: "antecamara", via: "passagem do Golem dos moldes", condition: "minas_golem_dos_moldes" },
        { from: "antecamara", to: "camara_dos_moldes", via: "passagem do Golem dos moldes", condition: null },
        { from: "antecamara", to: "forja_cega", via: "corredor da forja cega", condition: null },
        { from: "forja_cega", to: "antecamara", via: "corredor da forja cega", condition: null }
      ],
      quests: [
        { id: "principal", giverZone: "anciao", objectiveZone: "fortaleza_portao", keyItem: "lamina_amanhecer" },
        { id: "slimes", giverZone: "lia", objectiveZone: "floresta" },
        { id: "goblins", giverZone: "borin", objectiveZone: "floresta" },
        { id: "shrooms", giverZone: "mira", objectiveZone: "cogumelos" },
        { id: "o_farol_apagado", giverZone: "caminho_do_farol", objectiveZone: "praia_dos_destrocos" },
        { id: "a_rainha_do_farol", giverZone: "caminho_do_farol", objectiveZone: "topo_do_farol", keyItem: "fragmento_da_mare" },
        { id: "destrocos_de_familia", giverZone: "acampamento_da_costa", objectiveZone: "praia_dos_destrocos" },
        { id: "fumaca_nas_montanhas", giverZone: "acampamento_de_resgate", objectiveZone: "boca_do_poco", keyItem: "chave_da_mina" },
        { id: "o_coracao_da_mina", giverZone: "acampamento_de_resgate", objectiveZone: "forja_cega", keyItem: "fragmento_da_brasa" },
        { id: "o_bau_do_capataz", giverZone: "acampamento_de_resgate", objectiveZone: "almoxarifado" }
      ],
      keyItems: [
        { id: "lamina_amanhecer", name: "Lâmina do Amanhecer", zone: "fortaleza_portao", behind: "Malachar" },
        { id: "amuleto_amanhecer", name: "Amuleto do Amanhecer", zone: "cripta_bau", behind: "Rei Esqueleto" },
        { id: "tesouro_lago", name: "Tesouro do viajante (baú do lago)", zone: "bau_lago", behind: null },
        { id: "fragmento_da_mare", name: "Fragmento da Maré", zone: "topo_do_farol", behind: "Harpia Rainha" },
        { id: "chave_da_mina", name: "Chave da Mina", zone: "portao_da_mina", behind: "Capataz Possuído" },
        { id: "fragmento_da_brasa", name: "Fragmento da Brasa", zone: "forja_cega", behind: "O Forjador Cego" }
      ],
      knownIssues: [
        { id: "cripta_balanceamento", text: "Balanceamento da Cripta já conhecido — registrado sem correção nesta etapa, conforme a Etapa 3.", fixed: false }
      ]
    };
    function bfsZones(startId, ignoreConditions) {
      var seen = {}, queue = [startId]; seen[startId] = true;
      while (queue.length) {
        var cur = queue.shift();
        WORLD_GRAPH.edges.forEach(function (e) {
          if (e.from !== cur) return;
          if (!ignoreConditions && e.condition) return; // aresta condicional não conta na 1ª passada
          if (!seen[e.to]) { seen[e.to] = true; queue.push(e.to); }
        });
      }
      return seen;
    }
    // BFS em grade de um mapa: devolve o conjunto "x,y" alcançável a
    // partir de (sx,sy) sem atravessar tiles sólidos. NPCs/casas/baús
    // contam como sólidos — o alvo é uma casa adjacente alcançável.
    function bfsTiles(mapArr, sx, sy) {
      function solid(x, y) {
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
        var t = mapArr[y][x];
        return t === "T" || t === "W" || t === "C";
      }
      var seen = {}, q = [[sx, sy]]; seen[sx + "," + sy] = true;
      while (q.length) {
        var c = q.shift(), cx = c[0], cy = c[1];
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
          var nx = cx + d[0], ny = cy + d[1], k = nx + "," + ny;
          if (seen[k] || solid(nx, ny)) return;
          // casas (3x2), baús, mausoléu, NPCs, cogumelos, Rei: sólidos no jogo
          seen[k] = true; q.push([nx, ny]);
        });
      }
      return seen;
    }
    function tileReachableOrAdjacent(seen, x, y) {
      if (seen[x + "," + y]) return true;
      return !!(seen[(x+1)+","+y] || seen[(x-1)+","+y] || seen[x+","+(y+1)] || seen[x+","+(y-1)]);
    }
    /* Validação por busca (Etapa 3): grafo de zonas (com e sem
       condições) + BFS de grade nos dois mapas reais. Confere: todos
       os mapas/NPCs/objetivos da missão principal alcançáveis, retorno
       a Pedraverde a partir de cada mapa e nenhum soft-lock novo —
       toda zona alcançável também alcança a vila de volta. */
    function validateWorldGraph() {
      var errors = [];
      var free = bfsZones(WORLD_GRAPH.startZone, false);
      var full = bfsZones(WORLD_GRAPH.startZone, true);
      WORLD_GRAPH.zones.forEach(function (z) {
        if (!full[z.id]) errors.push("Zona inalcançável no grafo: " + z.id);
      });
      // retorno à vila: BFS reverso a partir de cada zona (grafo completo)
      WORLD_GRAPH.zones.forEach(function (z) {
        var seen = {}, queue = [z.id]; seen[z.id] = true;
        while (queue.length) {
          var cur = queue.shift();
          WORLD_GRAPH.edges.forEach(function (e) { if (e.from === cur && !seen[e.to]) { seen[e.to] = true; queue.push(e.to); } });
        }
        if (!seen[WORLD_GRAPH.villageZone]) errors.push("Sem retorno à vila a partir de: " + z.id);
        if (!seen[WORLD_GRAPH.healZone]) errors.push("Sem rota de cura (Mira) a partir de: " + z.id);
      });
      // objetivos da missão principal e NPCs no grafo completo
      WORLD_GRAPH.quests.forEach(function (q) {
        if (!full[q.giverZone]) errors.push("Doador de missão inalcançável: " + q.id);
        if (!full[q.objectiveZone]) errors.push("Objetivo de missão inalcançável: " + q.id);
      });
      // BFS de grade: vila (spawn 5,17) e cripta (spawn 15,17)
      try {
        var vilaSeen = bfsTiles(MAP, 5, 17);
        NPCS.forEach(function (n) { if (!tileReachableOrAdjacent(vilaSeen, n.x, n.y)) errors.push("NPC inalcançável na grade da vila: " + n.id); });
        if (!tileReachableOrAdjacent(vilaSeen, CHEST.x, CHEST.y)) errors.push("Baú do lago inalcançável na grade.");
        if (!tileReachableOrAdjacent(vilaSeen, CRYPT_DOOR.x, CRYPT_DOOR.y)) errors.push("Mausoléu inalcançável na grade.");
        MUSHROOMS.forEach(function (m, i) { if (!tileReachableOrAdjacent(vilaSeen, m.x, m.y)) errors.push("Cogumelo " + i + " inalcançável na grade."); });
        if (!vilaSeen["13,2"] && !vilaSeen["14,2"] && !tileReachableOrAdjacent(vilaSeen, 13, 2)) errors.push("Portão da Fortaleza inalcançável na grade.");
        var cryptSeen = bfsTiles(MAP2, 15, 17);
        if (!tileReachableOrAdjacent(cryptSeen, KING_POS.x, KING_POS.y)) errors.push("Rei Esqueleto inalcançável na grade da cripta.");
        if (!tileReachableOrAdjacent(cryptSeen, CRYPT_CHEST.x, CRYPT_CHEST.y)) errors.push("Baú da cripta inalcançável na grade.");
        if (!cryptSeen["15,18"]) errors.push("Escada de saída da cripta inalcançável na grade.");
        var costaSeen = bfsTiles(MAP3, 2, 16);
        /* Topo do Farol Partido é plataforma isolada por desenho:
           chega-se pela escada (teleporte 27,8 → 26,6), não andando.
           Sem esta aresta a validação acusava erro falso silencioso
           a cada boot (rodada 22; auditoria em tools/auditoria-mapas.mjs). */
        var topoSeen = bfsTiles(MAP3, 26, 6);
        Object.keys(topoSeen).forEach(function (k) { costaSeen[k] = true; });
        COSTA_NPCS.forEach(function (n) { if (!tileReachableOrAdjacent(costaSeen, n.x, n.y)) errors.push("NPC inalcançável na grade da Costa: " + n.id); });
        if (!costaSeen["2,18"]) errors.push("Portal de volta da Costa inalcançável na grade.");
        if (!tileReachableOrAdjacent(costaSeen, 25, 3)) errors.push("Topo do farol inalcançável na grade da Costa.");
        var minasSeen = bfsTiles(MAP4, 3, 6);
        if (!tileReachableOrAdjacent(minasSeen, 3, 15)) errors.push("Brann inalcançável na grade das Minas.");
        if (!minasSeen["1,3"] || !minasSeen["1,9"]) errors.push("Portais de saída das Minas inalcançáveis na grade.");
        if (!tileReachableOrAdjacent(minasSeen, 28, 6)) errors.push("Portão da mina inalcançável na grade.");
        var corSeen = bfsTiles(MAP5, 3, 16);
        if (!tileReachableOrAdjacent(corSeen, 5, 3)) errors.push("Forja cega inalcançável na grade do Coração.");
        if (!tileReachableOrAdjacent(corSeen, 15, 8)) errors.push("Baú do capataz inalcançável na grade do Coração.");
        if (!corSeen["1,17"]) errors.push("Portal de subida do Coração inalcançável na grade.");
      } catch (e) { errors.push("BFS de grade falhou: " + (e && e.message)); }
      var result = { ok: errors.length === 0, errors: errors, zones: WORLD_GRAPH.zones.length, edges: WORLD_GRAPH.edges.length };
      try { window.__ALDENOR_WORLD_VALIDATION__ = result; } catch (e2) {}
      if (!result.ok) { try { console.warn("[Aldenor] Validação do grafo:", errors); } catch (e3) {} }
      return result;
    }

    /* ---------- Diálogos data-driven (Etapa 3) ----------
       Cada fala é um nó: { id estável, who, text, choices, pre, effects }.
       - text pode trazer {prog} / {name}, substituídos na exibição.
       - pre: id de pré-condição avaliado por dialogPreOk() — nó com
         pré-condição falsa é pulado na sequência.
       - effects: ids aplicados por applyDialogEffects(), SEMPRE
         idempotentes (aceitar de novo não duplica recompensa; recusar
         não trava: a missão continua "none" e pode ser retomada).
       - choices: [{ id, label, effects }] — escolha cosmética ou de
         aceite nunca torna a missão irreversivelmente indisponível.
       Todos os textos abaixo são os textos que já existiam no jogo. */
    var DIALOG_NODES = {
      "intro.1": { id: "intro.1", who: "Narrador", text: "Há muito tempo, o reino de Aldenor florescia sob a luz da Lâmina do Amanhecer — até o dragão Malachar roubá-la e se trancar na Fortaleza Negra, ao norte.", choices: null, pre: null, effects: [] },
      "intro.2": { id: "intro.2", who: "Narrador", text: "Você é Kael, cavaleiro de Pedraverde. O Ancião Eldrin espera por você no centro da vila. Fale com ele para começar a missão. O botão MENU guarda suas missões, talentos, mochila e o save.", choices: null, pre: null, effects: [] },
      "portao.sem_missao.1": { id: "portao.sem_missao.1", who: "Narrador", text: "A Fortaleza Negra exala uma aura sombria. Uma voz ecoa lá dentro: “Volte quando um ancião lhe confiar a lâmina, pequeno cavaleiro…”", choices: null, pre: null, effects: [] },
      "portao.sem_missao.2": { id: "portao.sem_missao.2", who: "Narrador", text: "Melhor falar com o Ancião Eldrin, na vila ao sul, antes de enfrentar o que vive aqui.", choices: null, pre: null, effects: [] },
      "portao.malachar.1": { id: "portao.malachar.1", who: "Malachar", text: "“Então o ratinho de Pedraverde veio buscar a Lâmina do Amanhecer… Venha, Kael. Vou pendurar sua armadura na minha caverna.”", choices: null, pre: null, effects: [] },
      "portao.malachar.2": { id: "portao.malachar.2", who: "Kael", text: "A lâmina pertence a Aldenor, dragão. E hoje eu a levo de volta!", choices: null, pre: null, effects: [] },
      "cripta.rei.1": { id: "cripta.rei.1", who: "Rei Esqueleto", text: "“Quem ousa pisar na minha cripta? Eu fui rei antes de Pedraverde ter nome. O amuleto é meu — e agora você também é.”", choices: null, pre: null, effects: [] },
      "cripta.rei.2": { id: "cripta.rei.2", who: "Kael", text: "Reis mortos não guardam tesouros. Levante-se e lute, majestade.", choices: null, pre: null, effects: [] },
      "cripta.bau.1": { id: "cripta.bau.1", who: "Narrador", text: "Dentro do baú: o Amuleto do Amanhecer! Ele pulsa com luz morna. ATK +2 e DEF +2 enquanto você o carrega.", choices: null, pre: null, effects: [] },
      "cripta.entrada.1": { id: "cripta.entrada.1", who: "Narrador", text: "Um mausoléu de pedra junto ao lago: a Cripta Sombria. Dizem que um rei antigo guarda um amuleto lá embaixo… e que nem tudo lá dentro está morto.", choices: null, pre: null, effects: [] },
      "cripta.entrada.2": { id: "cripta.entrada.2", who: "Narrador", text: "Você empurra a porta de pedra e desce as escadas.", choices: null, pre: null, effects: [] },
      "anciao.oferta.1": { id: "anciao.oferta.1", who: "Ancião Eldrin", text: "Kael… então você veio. Há sete noites, o dragão Malachar desceu das montanhas, tomou a Lâmina do Amanhecer e se trancou na Fortaleza Negra.", choices: null, pre: null, effects: [] },
      "anciao.oferta.2": { id: "anciao.oferta.2", who: "Ancião Eldrin", text: "Sem a lâmina, a colheita murcha e os monstros rondam a floresta. Você é o último cavaleiro da vila. Traga a lâmina de volta.", choices: null, pre: null, effects: [] },
      "anciao.oferta.3": { id: "anciao.oferta.3", who: "Kael", text: "Eu vou, ancião. Nem que precise atravessar a floresta inteira no escuro.", choices: null, pre: null, effects: [] },
      "anciao.oferta.4": { id: "anciao.oferta.4", who: "Ancião Eldrin", text: "Leve estas poções. Treine na floresta, compre uma espada melhor com o Borin e descanse com a Mira. Enfrente o dragão com nível 4 ou mais — e volte vivo.", choices: [{ id: "aceitar", label: "ACEITAR A MISSÃO", effects: ["accept_main"] }, { id: "depois", label: "AINDA NÃO", effects: [] }], pre: null, effects: [] },
      "anciao.lembrete.1": { id: "anciao.lembrete.1", who: "Ancião Eldrin", text: "A fortaleza fica ao norte, no fim da estrada de terra. Treine na floresta escura, junte ouro e não poupe poções contra o dragão.", choices: null, pre: null, effects: [] },
      "lia.oferta.1": { id: "lia.oferta.1", who: "Lia, a aldeã", text: "Você viu o lago, a leste? Dizem que um viajante escondeu um baú com ouro perto da margem, antes de fugir do dragão…", choices: null, pre: null, effects: [] },
      "lia.oferta.2": { id: "lia.oferta.2", who: "Lia, a aldeã", text: "E tem um favor: os slimes da floresta estão devorando minha horta! Derrote 4 Slimes Verdes para mim e te pago 25 de ouro. (Missão registrada no diário, no MENU.)", choices: [{ id: "aceitar", label: "ACEITAR", effects: ["accept_slimes"] }, { id: "depois", label: "DEPOIS", effects: [] }], pre: null, effects: [] },
      "lia.entrega.1": { id: "lia.entrega.1", who: "Lia, a aldeã", text: "Minha horta respira de novo! Você é o orgulho de Pedraverde. Toma, como prometido: 25 de ouro.", choices: null, pre: null, effects: ["complete_slimes"] },
      "lia.andamento.1": { id: "lia.andamento.1", who: "Lia, a aldeã", text: "Os slimes continuam na floresta, na grama alta ao norte. Você já derrotou {prog} de 4. E cuidado: à noite, lobos rondam por lá.", choices: null, pre: null, effects: [] },
      "lia.feita.1": { id: "lia.feita.1", who: "Lia, a aldeã", text: "A leste, junto ao lago, tem um mausoléu antigo — a Cripta Sombria. Dizem que um rei morto guarda um amuleto lá. Eu não chegaria perto… mas você é o cavaleiro, né?", choices: null, pre: null, effects: [] },
      "mira.base.1": { id: "mira.base.1", who: "Mira, a curandeira", text: "Sente-se um pouco, cavaleiro. Minhas ervas e um chá quente vão fechar esses ferimentos.", choices: null, pre: null, effects: ["heal_mira"] },
      "mira.oferta.1": { id: "mira.oferta.1", who: "Mira, a curandeira", text: "Antes de ir: preciso de cogumelos brilhantes para minhas poções — crescem na grama alta da floresta, com a tampa vermelha. Traga 3 e te dou 2 Elixires, que restauram HP e MP por completo.", choices: [{ id: "aceitar", label: "ACEITAR", effects: ["accept_shrooms"] }, { id: "depois", label: "DEPOIS", effects: [] }], pre: "shrooms_none", effects: [] },
      "mira.entrega.1": { id: "mira.entrega.1", who: "Mira, a curandeira", text: "Esses cogumelos… perfeitos, ainda brilhando! Como prometido: 2 Elixires, um para cada mão.", choices: null, pre: "shrooms_ready", effects: ["complete_shrooms"] },
      "mira.andamento.1": { id: "mira.andamento.1", who: "Mira, a curandeira", text: "Os cogumelos brilham na grama alta da floresta. Você tem {prog} de 3 — chegue perto e aperte A para colher.", choices: null, pre: "shrooms_active", effects: [] },
      "borin.base.1": { id: "borin.base.1", who: "Borin, o ferreiro", text: "Ora, Kael! Minha forja ainda faz a melhor espada de Pedraverde. Dá uma olhada — dragão não se enfrenta de mãos vazias.", choices: null, pre: null, effects: [] },
      "borin.oferta.1": { id: "borin.oferta.1", who: "Borin, o ferreiro", text: "E ouve: goblins da floresta roubaram minhas ferramentas. Derrote 3 Goblins Saqueadores e te pago 40 de ouro e uma poção. Negócio fechado?", choices: [{ id: "aceitar", label: "ACEITAR", effects: ["accept_goblins"] }, { id: "depois", label: "DEPOIS", effects: [] }], pre: "goblins_none", effects: [] },
      "borin.entrega.1": { id: "borin.entrega.1", who: "Borin, o ferreiro", text: "Hah! Os goblins fugiram de você! Minhas ferramentas voltaram. Toma: 40 de ouro e uma poção, como prometido.", choices: null, pre: "goblins_ready", effects: ["complete_goblins"] },
      "casa.trancada.1": { id: "casa.trancada.1", who: "Narrador", text: "A porta está trancada. Os moradores de Pedraverde andam com medo desde que Malachar despertou.", choices: null, pre: null, effects: [] },
      "bau.vazio.1": { id: "bau.vazio.1", who: "Narrador", text: "O baú está vazio. O viajante que o escondeu ficaria orgulhoso do novo dono do tesouro.", choices: null, pre: null, effects: [] },
      "bau.abrir.1": { id: "bau.abrir.1", who: "Narrador", text: "Você abriu o baú do viajante! Encontrou 30 moedas de ouro e 1 poção.", choices: null, pre: null, effects: [] }
    };
    function dialogNode(id) { return DIALOG_NODES[id] || null; }
    function dialogPreOk(pre) {
      if (!pre) return true;
      /* Save legado: colheu antes de aceitar e qprog ficou atrás. */
      if (S.quests.shrooms === "active")
        S.qprog.shrooms = Math.max(S.qprog.shrooms || 0, S.shroomsGot || 0);
      if (pre === "shrooms_none") return S.quests.shrooms === "none";
      if (pre === "shrooms_ready") return S.quests.shrooms === "active" && S.qprog.shrooms >= 3;
      if (pre === "shrooms_active") return S.quests.shrooms === "active" && S.qprog.shrooms < 3;
      if (pre === "goblins_none") return S.quests.goblins === "none";
      if (pre === "goblins_ready") return S.quests.goblins === "active" && S.qprog.goblins >= 3;
      return true;
    }
    function dialogText(node) {
      var prog = "";
      if (node.id && node.id.indexOf("lia.") === 0) prog = String(S.qprog.slimes);
      if (node.id && node.id.indexOf("mira.") === 0) prog = String(S.qprog.shrooms);
      return String(node.text).replace(/\{prog\}/g, prog).replace(/\{name\}/g, S.name || "Kael");
    }
    /* Efeitos de diálogo — todos idempotentes por construção:
       aceitar só age em "none"; entregar só age em "active" pronta
       (completeQuest também guarda); recusar não escreve nada, logo
       falar de novo reoferece a mesma missão. */
    /* Correção Etapa 6: efeitos de diálogo rodam com o diálogo AINDA aberto,
       então um tryAutosave() chamado ali dentro é barrado pela guarda de
       segurança (nunca gravar durante diálogo). Por isso cada efeito que
       REALMENTE muda o estado marca esta flag, e o autosave acontece no
       fechamento do diálogo (advanceDialog/chooseDialog), já de volta à
       exploração — nunca um ponto anterior a uma mudança já confirmada. */
    var dialogChangedState = false;
    function applyDialogEffects(effects) {
      if (!effects) return;
      effects.forEach(function (ef) {
        var antesFx = dialogChangedState;
        if (ef === "accept_main") {
          if (!S.quest) { S.quest = true; var pot2 = grantRestorativeOrGold("potions", 2); sfx("coin"); S.msg = "Missão aceita: derrote Malachar na Fortaleza Negra, ao norte. Você recebeu " + (pot2.given ? pot2.given + (pot2.given===1?" poção do ancião":" poções do ancião") : "ouro do ancião") + (pot2.gold ? " e " + pot2.gold + " de ouro pelo que não coube na bolsa cheia" : "") + "."; dialogChangedState = true; }
        } else if (ef === "accept_slimes") {
          if (S.quests.slimes === "none") { S.quests.slimes = "active"; S.msg = "Missão secundária aceita: Slimes demais! Derrote 4 slimes e volte para a Lia."; dialogChangedState = true; }
        } else if (ef === "accept_goblins") {
          if (S.quests.goblins === "none") { S.quests.goblins = "active"; S.msg = "Missão secundária aceita: Ferramentas roubadas — derrote 3 goblins e volte para o Borin."; dialogChangedState = true; }
        } else if (ef === "accept_shrooms") {
          if (S.quests.shrooms === "none") { S.quests.shrooms = "active"; S.qprog.shrooms = Math.max(S.qprog.shrooms || 0, S.shroomsGot || 0); S.msg = "Mira restaurou seu HP e MP. Missão secundária aceita: Cogumelos da lua — colete 3 cogumelos na floresta." + (S.qprog.shrooms ? " Os " + Math.min(S.qprog.shrooms, 3) + " que você já colheu contam." : ""); dialogChangedState = true; }
        } else if (ef === "complete_slimes") { if (S.quests.slimes === "active") dialogChangedState = true; completeQuest("slimes"); }
        else if (ef === "complete_goblins") { if (S.quests.goblins === "active") dialogChangedState = true; completeQuest("goblins"); }
        else if (ef === "complete_shrooms") { if (S.quests.shrooms === "active") dialogChangedState = true; completeQuest("shrooms"); }
        else if (ef === "heal_mira") { /* cura aplicada no fim do diálogo da Mira, como já era */ dialogChangedState = true; }
        /*424 aceitar missão nasce em verde-dourado (entrega já é 406)*/
        if (!antesFx && dialogChangedState && ef.indexOf("accept_") === 0)
          typeof heroFx==="function"&&heroFx("#A8C686", false, "MISSÃO ACEITA!");
      });
    }
    function ensureDialogState() {
      if (!S) return;
      if (!S.dialogSeen || typeof S.dialogSeen !== "object" || Array.isArray(S.dialogSeen)) S.dialogSeen = {};
      if (!S.knownNpcs || typeof S.knownNpcs !== "object" || Array.isArray(S.knownNpcs)) S.knownNpcs = {};
      if (!S.visitedMaps || typeof S.visitedMaps !== "object" || Array.isArray(S.visitedMaps)) S.visitedMaps = {};
      if (!Array.isArray(S.dialogHistory)) S.dialogHistory = [];
      if (S.dialogHistory.length > 100) S.dialogHistory = S.dialogHistory.slice(S.dialogHistory.length - 100);
      var novoMapa = !S.visitedMaps[S.mapId || "vila"];
      S.visitedMaps[S.mapId || "vila"] = true;
      /*423 descoberta: primeira entrada numa região celebra (vila é o lar)*/
      if (novoMapa && S.mapId && S.mapId !== "vila" && S.mode === "explore" &&
          typeof heroFx === "function") typeof heroFx==="function"&&heroFx("#7FB8C9", true, "NOVO LUGAR!");
    }
    function pushDialogHistory(who, text) {
      ensureDialogState();
      var line = who + ": " + text;
      if (S.dialogHistory[S.dialogHistory.length - 1] === line) return; // sem duplicar a mesma fala seguida
      S.dialogHistory.push(line);
      if (S.dialogHistory.length > 100) S.dialogHistory.splice(0, S.dialogHistory.length - 100);
    }

