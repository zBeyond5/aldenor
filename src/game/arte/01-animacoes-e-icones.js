    /* ============================================================
       3.1 Fase 3 — quadros de animação e poses (só apresentação).
       Caminhada: 3 quadros por direção (passo/pouso/passo), origem
       no pé constante (mesma caixa 16×16). Batalha: ataque, magia,
       reação, defesa e derrota. NPCs com sprite próprio e quadro
       de trabalho. Animação nunca altera velocidade, colisão,
       turnos ou RNG — quem decide o ritmo é o relógio visual.
       ============================================================ */
    var KNIGHT_DOWN_B = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSKSSSSKSH...",
      "....SSSSSSSS....",
      "...BBBBBBBBBB...",
      "..SBBLLCCLLBB...",
      "...BBLLCCLLBBS..",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_DOWN_C = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSKSSSSKSH...",
      "....SSSSSSSS....",
      "...BBBBBBBBBB...",
      "...BBLLCCLLBBS..",
      "..SBBLLCCLLBB...",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      ".....DDDDDD.....",
      "....FFFF.FFFF..."
    ];
    var KNIGHT_UP_B = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "....HHHHHHHH....",
      "...BBBBBBBBBB...",
      "..SBBLLCCLLBB...",
      "...BBLLCCLLBBS..",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_UP_C = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "....HHHHHHHH....",
      "...BBBBBBBBBB...",
      "...BBLLCCLLBBS..",
      "..SBBLLCCLLBB...",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      ".....DDDDDD.....",
      "....FFFF.FFFF..."
    ];
    var KNIGHT_SIDE_B = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....VVHHHHHH....",
      "...VVVHHHHHHH...",
      "...VVSSSSSSHH...",
      "...VSSSSSSSSH...",
      "...VSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "...BBBLLBBBBS...",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBBS...",
      "...BBBBBBBBB....",
      "....FFFFFFFF....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_SIDE_C = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....VVHHHHHH....",
      "...VVVHHHHHHH...",
      "...VVSSSSSSHH...",
      "...VSSSSSSSSH...",
      "...VSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBBS...",
      "...BBBBBBBBB....",
      "....FFFFFFFF....",
      ".....DDDDDD.....",
      "....FFFF.FFFF..."
    ];
    /* sprites-10 r7: braco erguido sem lamina embutida — quem
       desenha a arma e o overlay (tipo/raridade/Lua corretos);
       antes espada do mapa + arma do overlay = duas armas. */
    var KNIGHT_ATK = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHHS..",
      "...HSSSSSSSSH...",
      "...HSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "..SBBBLLBBBB....",
      "..SBBBLLBBBB....",
      "...BBBBBBBBB....",
      "....FFFFFFFF....",
      "....DDD.DDD.....",
      "...DDD...DDD....",
      "..FFFF...FFFF..."
    ];
    var KNIGHT_CAST = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....VVHHHHHH....",
      "...VVVHHHHHHH...",
      "...VVSSSSSSHH...",
      "...VSSSSSSSSH...",
      "...VSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBB.EE.",
      "..SBBBLLBBBBEEE.",
      "...BBBBBBBBB.EE.",
      "....FFFFFFFF....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_HURT = [
      ".....PPPP.......",
      "....PPPPPP......",
      "...HHHHHHHH.....",
      "..HHHHHHHHHH....",
      "..HHSSSSSSHH....",
      "..HSSSSSSSSH....",
      "..HSSSSSSKS.....",
      "...SSSSSSS......",
      "..BBBBBBBBB.....",
      ".SBBBLLBBBBS....",
      ".SBBBLLBBBB.....",
      "..BBBBBBBBB.....",
      "...FFFFFFFF.....",
      "...DDD..DDD.....",
      "..DDD....DDD....",
      ".FFFF....FFFF..."
    ];
    var KNIGHT_DEF = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....VVHHHHHH....",
      "...VVVHHHHHHH...",
      "...VVSSSSSSHH...",
      "...VSSSSSSSSH...",
      "...VSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBVVV..",
      "..SBBBLLBBVVVVV.",
      "..SBBBLLBBVCCVV.",
      "..SBBBLLBBVVVVV.",
      "...BBBBBBB.VVV..",
      "....FFFFFF.V....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_FALLEN = [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "....PP..........",
      "..PPPP...BBBB...",
      ".SSSSSSBBBBBBCLL",
      ".SKSSSSBBBBDDDD.",
      "..FFFF..FFFF...."
    ];
    /* ============================================================
       CICLO DE ANDAR GUIADO POR MANEQUIM (protótipo B aprovado
       em 2026-12-15; método do nb3-pixel-character-craft adaptado,
       nenhum asset externo). 8 poses compostas por código sobre o
       mapa base — contato, descida, passagem e impulso × 2 pernas,
       braços em oposição às pernas, sobe-e-desce e transferência
       lateral de peso. Ciclo de ~468 ms (o mesmo do ciclo antigo:
       8 poses × ~58 ms a 60 fps), só apresentação. A inclinação de
       cabeça do protótipo no lado ficou de fora: o transform de
       aparência desenha cabelo/acessório em coordenadas absolutas
       e desalinharia 1 px. bob/sway já arredondados a px inteiro
       do mundo (desenho fracionário borraria o pixel art).
       ============================================================ */
    var WALK_LEGS_FRONT = {
      contato:  ["....FFFFFFFF....","....DDD..DDD....","...DDD...FFFF...","..FFFF.........."],
      descida:  ["....FFFFFFFF....","....DDDDDDDD....","....DDD...DD....","...FFFF...FF...."],
      passagem: ["....FFFFFFFF....","....DDDDDDDD....",".....DDDDDD.....","....FFFF.FF....."],
      impulso:  ["....FFFFFFFF....","....DDDDDDDD....","....DD....DDD...",".....FF....FFFF."]
    };
    var WALK_LEGS_SIDE = {
      contato:  ["...BBBBBBBBB....","....FFFFFFFF....","...DDD....DDD...","..FFFF.....FFFF."],
      descida:  ["...BBBBBBBBB....","....FFFFFFFF....","....DDD...DD....","...FFFF....FFF.."],
      passagem: ["...BBBBBBBBB....","....FFFFFFFF....",".....DDDD.......","....FFFF.FF....."],
      impulso:  ["...BBBBBBBBB....","....FFFFFFFF....","....DD.....DDD..","...FF.......FFFF"]
    };
    /* aL/aR: balanço do braço (-1 atrás/mão alta, +1 à frente/mão
       baixa), sempre oposto à perna do mesmo lado. */
    var WALK_POSES = [
      { f: "contato",  lado: "E", bob: 0,  sway: -1, aL: -1,   aR: 1 },
      { f: "descida",  lado: "E", bob: 1,  sway: -1, aL: -0.5, aR: 0.5 },
      { f: "passagem", lado: "E", bob: -1, sway: 0,  aL: 0,    aR: 0 },
      { f: "impulso",  lado: "E", bob: 0,  sway: 0,  aL: 0.5,  aR: -0.5 },
      { f: "contato",  lado: "D", bob: 0,  sway: 1,  aL: 1,    aR: -1 },
      { f: "descida",  lado: "D", bob: 1,  sway: 1,  aL: 0.5,  aR: -0.5 },
      { f: "passagem", lado: "D", bob: -1, sway: 0,  aL: 0,    aR: 0 },
      { f: "impulso",  lado: "D", bob: 0,  sway: 0,  aL: -0.5, aR: 0.5 }
    ];
    function walkMirrorRows(rows) {
      return rows.map(function (r) { return r.split("").reverse().join(""); });
    }
    var walkPoseCache = {};
    /* Mapa 16×16 da pose: cabeça intacta, tronco sem as mãos
       originais, mãos na posição do balanço, pernas da fase.
       O transform de aparência roda depois, sobre este mapa. */
    function walkPoseMap(orient, poseIdx) {
      var k = orient + ":" + poseIdx;
      var hit = walkPoseCache[k];
      if (hit) return hit;
      var base = orient === "up" ? KNIGHT_UP
        : orient === "side" ? KNIGHT_SIDE : KNIGHT_DOWN;
      var pose = WALK_POSES[poseIdx];
      var map = [];
      for (var i = 0; i < 16; i++) map.push(new Array(16).fill("."));
      function put(rows, y0) {
        for (var y = 0; y < rows.length; y++) {
          var r = rows[y] || "";
          for (var x = 0; x < r.length && x < 16; x++)
            if (r[x] !== ".") map[y0 + y][x] = r[x];
        }
      }
      put(base.slice(0, 8), 0);
      var torso = base.slice(8, 12).map(function (r) { return r.split(""); });
      if (orient !== "side") {
        torso[1][2] = "."; torso[2][2] = ".";
        torso[1][13] = "."; torso[2][13] = ".";
      } else {
        torso[1][2] = "."; torso[2][2] = "."; torso[3][2] = ".";
        torso[1][12] = "."; torso[2][12] = "."; torso[3][12] = ".";
      }
      put(torso.map(function (r) { return r.join(""); }), 8);
      var legs = orient === "side" ? WALK_LEGS_SIDE[pose.f]
        : pose.lado === "E" ? WALK_LEGS_FRONT[pose.f]
        : walkMirrorRows(WALK_LEGS_FRONT[pose.f]);
      put(legs, 12);
      if (orient !== "side") {
        var yL = 9 + Math.round(pose.aL), yR = 9 + Math.round(pose.aR);
        map[yL][2] = "S"; map[yL + 1][2] = "S";
        map[yR][13] = "S"; map[yR + 1][13] = "S";
      } else {
        var hx = 2 + Math.round(pose.aL); // braço visível balança
        map[9][hx] = "S"; map[10][hx] = "S";
        /* sprites-10 r9: mao da frente (a da arma) balanca em
           oposicao e existe mesmo desarmado — antes so a lamina
           embutida marcava essa mao e ela sumia sem espada. */
        var fy = 9 + Math.round(pose.aR);
        map[fy][12] = "S"; map[fy + 1][12] = "S";
      }
      hit = map.map(function (r) { return r.join(""); });
      walkPoseCache[k] = hit;
      return hit;
    }
    /* Índice da pose no relógio visual: 8 poses em ~468 ms
       (tick a 60/s; 28 ticks por ciclo). */
    function walkPoseIndex(t) { return Math.floor(t / 4.375) % 8; } // r142: pose a cada 72,9 ms, ciclo 583 ms = 3,1 passos como antes
    try {
      window.AldenorWalkCycle = { poses: WALK_POSES, map: walkPoseMap };
    } catch (e) {}
    /* Idle de batalha do herói (rodada 21): no estado em que o
       jogador passa o tempo — escolhendo a ação — o herói respira
       com membros articulando, não só balanço do corpo inteiro.
       4 poses compostas sobre KNIGHT_SIDE: mão da espada sobe/desce
       (a arma em overlay acompanha via handDy), braço de trás
       balança em oposição, joelhos flexionam alternando o peso e o
       penacho segue a respiração. Cabeça/rosto (linhas 0–7) e
       tronco ficam intactos para o overlay de equipamento seguir
       alinhado. Ritmo por classe: Ladino rápido e leve, Mago lento
       e fundo, Cavaleiro firme. Só apresentação. */
    var BATTLE_IDLE_PERIOD = { cavaleiro: 56, patrulheiro: 40, mago: 68,
      ladino: 32, clerigo: 52 };
    var battleIdleCache = {};
    function battleIdleMap(phase) {
      var hit = battleIdleCache[phase];
      if (hit) return hit;
      var map = KNIGHT_SIDE.map(function (r) { return r.split(""); });
      /* pernas: fase 1 flexiona o joelho da frente (peso à frente),
         fase 3 o de trás; fases 0/2 neutras com pés plantados */
      if (phase === 1) {
        map[14] = "....DDD..DDD....".split("");
        map[15] = "...FFFF...FFFF..".split("");
      } else if (phase === 3) {
        map[14] = ".....DDDDDD.....".split("");
        map[15] = "....FFFF.FFFF...".split("");
      }
      /* braço de trás (x=2) balança em oposição à espada */
      map[9][2] = "."; map[10][2] = ".";
      var backX = phase === 1 ? 1 : phase === 3 ? 3 : 2;
      map[9][backX] = "S"; map[10][backX] = "S";
      /* mão da espada: sobe 1 px na inspiração (fase 1), desce na
         expiração (fase 3); a lâmina do mapa acompanha a mão */
      var handDy = phase === 1 ? -1 : phase === 3 ? 1 : 0;
      if (handDy !== 0) {
        map[9][12] = "."; map[10][12] = "."; map[11][12] = ".";
        map[9 + handDy][12] = "S"; map[10 + handDy][12] = "S";
      }
      /* penacho segue a respiração com 1 px de atraso visual */
      if (phase === 2) { map[0][6] = "."; map[0][10] = "P"; }
      hit = { map: map.map(function (r) { return r.join(""); }), handDy: handDy,
        backDx: backX - 2, phase: phase };
      battleIdleCache[phase] = hit;
      return hit;
    }
    function battleIdlePose(t, classId, reduceMotion) {
      if (reduceMotion) return battleIdleMap(0);
      var period = BATTLE_IDLE_PERIOD[classId] || 48;
      var phase = Math.floor((t % period) / (period / 4)) % 4;
      return battleIdleMap(phase);
    }
    try {
      window.AldenorBattleIdle = { pose: battleIdlePose, map: battleIdleMap,
        period: BATTLE_IDLE_PERIOD };
    } catch (e) {}
    /* Quadros-base do herói para a mini prévia do criador (tela inicial):
       a mesma transformação em camadas da exploração é aplicada lá. */
    try {
      window.AldenorHeroFrames = {
        down: [KNIGHT_DOWN, KNIGHT_DOWN_B, KNIGHT_DOWN_C],
        side: KNIGHT_SIDE, up: KNIGHT_UP
      };
    } catch (e) {}
    var LIA_SPR = [
      "................",
      ".....AAAA.......",
      "....AAAAAAAA....",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      ".....SSSSSS.....",
      "....PPPPPPPP....",
      "...PPPPPPPPPP...",
      "...SPPPPPPPPS...",
      "...SPPWWWWPPS...",
      "....PPPPPPPP.NN.",
      "....PPPPPPPP.NCN",
      "...PPPPPPPPPP.NN",
      "...PPPPPPPPPP...",
      "...PPPPPPPPPP...",
      "...FFFF..FFFF..."
    ];
    var MIRA_SPR = [
      "................",
      ".....OOOOOO.....",
      "....OOOOOOOO....",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      ".....SSSSSS..M..",
      "....OOOOOOOO.M..",
      "...OOOOOOOOOOS..",
      "...SOOOOOOOO....",
      "...SOONNNNOOS...",
      "....OOOOOOOO....",
      "....OOOOOOOO....",
      "...OOOOOOOOOO...",
      "...OOOOOOOOOO...",
      "...OOOOOOOOOO...",
      "...FFFF..FFFF..."
    ];
    var BORIN_B = [
      "................",
      "....SSSSSSSS....",
      "...SSSSSSSSSS...",
      "...SSSSSSSSSS...",
      "...SKSSSSSSKS...",
      "....NNNNNNNN....",
      "...NNNNNNNNNN...",
      "..AAAAAAAAAAASV.",
      "..SAFFFFFFFFA.V.",
      "..SAFFFFFFFFAS..",
      "..SAFFFFFFFFAS..",
      "...AFFFFFFFFA...",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...FFFF..FFFF..."
    ];
    /* NPCS VIVOS (protótipo revisado aprovado em 2026-12-15; */
    function npcGrade(map) { return map.map(function (r) { return r.split(""); }); }
    function npcPoe(g, x, y, ch) { if (y >= 0 && y < 16 && x >= 0 && x < 16) g[y][x] = ch; }
    /* desloca as linhas [r0..r1] de dy/dx, esticando a borda inferior
       do bloco ao subir para não abrir buraco na junção ancorada */
    function npcDesloca(g, r0, r1, dy, dx) {
      if (!dy && !dx) return;
      var bloco = [], r, c, i;
      for (r = r0; r <= r1; r++) bloco.push(g[r].slice());
      for (r = r0; r <= r1; r++) for (c = 0; c < 16; c++) g[r][c] = ".";
      for (i = 0; i < bloco.length; i++)
        for (c = 0; c < 16; c++)
          if (bloco[i][c] !== ".") npcPoe(g, c + (dx || 0), r0 + i + dy, bloco[i][c]);
      if (dy < 0) {
        var fonte = bloco[bloco.length - 1];
        for (c = 0; c < 16; c++)
          if (fonte[c] !== "." && g[r1][c] === ".") g[r1][c] = fonte[c];
      }
    }
    function npcRoteiro(t, tempos) {
      var total = 0, i;
      for (i = 0; i < tempos.length; i++) total += tempos[i][0];
      var tt = ((t % total) + total) % total;
      for (i = 0; i < tempos.length; i++) {
        if (tt < tempos[i][0]) return { nome: tempos[i][1], p: tt / tempos[i][0] };
        tt -= tempos[i][0];
      }
      return { nome: tempos[0][1], p: 0 };
    }
    /* piscar: intervalos irregulares próprios; pisca nos últimos
       140 ms de cada intervalo da lista */
    function npcPisca(g, intervalos, t) {
      var total = 0, i;
      for (i = 0; i < intervalos.length; i++) total += intervalos[i];
      var tt = ((t % total) + total) % total, pisca = false;
      for (i = 0; i < intervalos.length; i++) {
        if (tt < intervalos[i]) { pisca = intervalos[i] - tt <= 140; break; }
        tt -= intervalos[i];
      }
      if (!pisca) return;
      for (var r = 0; r < 7; r++) for (var c = 0; c < 16; c++)
        if (g[r][c] === "K") g[r][c] = "S";
    }
    /* olhar: desloca os olhos 1px se o destino for pele */
    function npcOlhar(g, dx) {
      if (!dx) return;
      var olhos = [], r, c;
      for (r = 0; r < 7; r++) for (c = 0; c < 16; c++)
        if (g[r][c] === "K") olhos.push([c, r]);
      olhos.forEach(function (o) {
        if (g[o[1]][o[0] + dx] === "S") { g[o[1]][o[0]] = "S"; g[o[1]][o[0] + dx] = "K"; }
      });
    }
    /* respiração parametrizada: período, janela do ciclo com o tronco
       erguido e se a cabeça acompanha. Saia/pernas ancoradas. */
    function npcRespira(g, t, periodo, inicio, fim, cabecaAcompanha) {
      var p = (((t / periodo) % 1) + 1) % 1;
      npcDesloca(g, 6, 11, (p > inicio && p < fim) ? -1 : 0, 0);
      if (cabecaAcompanha)
        npcDesloca(g, 0, 5, (p > inicio + 0.12 && p < fim + 0.08) ? -1 : 0, 0);
    }
    function npcHashId(id) {
      var h = 0;
      for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
      return h;
    }
    /* Aldeão genérico (Costa/Minas e futuros): assinatura por pessoa.
       Maren firme olhando o mar, Tomas inquieto inspecionando,
       Lúcia contemplativa de mãos juntas, Brann pesado limpando a
       testa; qualquer outro cai num dos três moldes com fase própria
       derivada do id — nunca dois em coro. */
    function npcPoseGenerica(base, id, t, conversando) {
      var g = npcGrade(base), r;
      var molde = id === "maren" ? 0 : id === "tomas" ? 1
        : id === "lucia" ? 2 : id === "brann" ? 3 : npcHashId(id) % 3;
      var fase = (npcHashId(id) % 17) * 137;
      t += fase;
      if (molde === 0) { /* firme e espaçado (~9,5 s) */
        npcRespira(g, t, 4600, 0.36, 0.64, false);
        r = npcRoteiro(t, [[3800, "repouso"], [1200, "olhar"], [2600, "repouso"], [900, "testa"], [1000, "repouso"]]);
        if (r.nome === "olhar") { npcOlhar(g, 1); npcDesloca(g, 0, 5, 0, 1); }
        else if (r.nome === "testa") { npcPoe(g, 12, 8, "U"); npcPoe(g, 13, 5, "S"); npcPoe(g, 12, 6, "S"); }
        npcPisca(g, [4200, 5800, 3400], t);
      } else if (molde === 1) { /* inquieto, gestos curtos (~5,1 s) */
        npcRespira(g, t, 2100, 0.24, 0.66, true);
        r = npcRoteiro(t, [[700, "gesto"], [900, "inspeciona"], [600, "peso"], [1100, "pausa"], [800, "olhar"], [1000, "gesto"]]);
        if (r.nome === "gesto") { npcPoe(g, 3, 8, "U"); npcPoe(g, 2, 7, "S"); }
        else if (r.nome === "inspeciona") npcDesloca(g, 0, 6, 1, 0);
        else if (r.nome === "peso") npcDesloca(g, 0, 11, 0, 1);
        else if (r.nome === "olhar") npcOlhar(g, -1);
        npcPisca(g, [1900, 1500, 2600, 1300], t);
      } else if (molde === 2) { /* contemplativo, pausas longas (~10,4 s) */
        npcRespira(g, t, 4300, 0.34, 0.68, true);
        r = npcRoteiro(t, [[4200, "repouso"], [1600, "maos"], [3300, "repouso"], [1300, "olhar"]]);
        if (r.nome === "maos") { npcPoe(g, 7, 9, "S"); npcPoe(g, 8, 9, "S"); npcDesloca(g, 0, 5, 1, 0); }
        else if (r.nome === "olhar") npcOlhar(g, 1);
        npcPisca(g, [3900, 5400, 3000], t);
      } else { /* pesado: respiração funda, ombros, testa (~7,9 s) */
        npcRespira(g, t, 3200, 0.28, 0.72, true);
        r = npcRoteiro(t, [[1500, "ombros"], [2300, "repouso"], [900, "testa"], [1900, "olhar"], [1300, "peso"]]);
        if (r.nome === "ombros") npcDesloca(g, 6, 11, r.p < 0.5 ? -1 : 0, 0);
        else if (r.nome === "testa") { npcPoe(g, 12, 8, "U"); npcPoe(g, 11, 4, "S"); npcPoe(g, 12, 5, "S"); }
        else if (r.nome === "olhar") npcOlhar(g, -1);
        else if (r.nome === "peso") npcDesloca(g, 0, 11, 0, -1);
        npcPisca(g, [3000, 4400, 2400], t);
      }
      if (conversando) {
        var fala = npcRoteiro(t, molde === 1
          ? [[580, "gesto"], [460, "pausa"], [580, "gesto2"], [680, "pausa"]]
          : [[2300, "ouve"], [900, "acena"]]);
        if (fala.nome === "gesto") { npcPoe(g, 3, 8, "U"); npcPoe(g, 2, 7, "S"); }
        else if (fala.nome === "gesto2") { npcPoe(g, 12, 8, "U"); npcPoe(g, 13, 7, "S"); }
        else if (fala.nome === "acena") npcDesloca(g, 0, 6, 1, 0);
      }
      return { map: g.map(function (row) { return row.join(""); }), extra: null };
    }
    var npcPoseCache = {}, npcPoseCacheN = 0, npcPoseMemo = {};
    /* Pose viva do NPC no instante t (ms do relógio visual local).
       conversando amplia o gesto de quem está no diálogo aberto.
       Retorna objeto cacheado {map, extra}; extra descreve brilho/
       fagulha para o desenho aplicar sem entrar no mapa. */
    function npcLifePose(id, base, t, conversando) {
      /* r35: memo por balde de 83ms (~12Hz) — antes a grade e a
         chave eram recalculadas a cada quadro mesmo com cache. */
      var memoKey = id + "|" + (conversando ? 1 : 0) + "|" + Math.floor(t / 83);
      var memo = npcPoseMemo[memoKey];
      if (memo) return memo;
      var g = npcGrade(base), extra = null, r;
      if (id === "anciao") {
        /* lento e mínimo: respiração de 5,4 s só no tronco, roteiro
           de 10,7 s dominado por repouso; cajado acende 1×/roteiro */
        npcRespira(g, t, 5400, 0.38, 0.62, false);
        r = npcRoteiro(t, [[4300, "repouso"], [1100, "olhar"], [3600, "repouso"], [900, "inclina"], [800, "cajado"]]);
        if (r.nome === "olhar") npcOlhar(g, 1);
        else if (r.nome === "inclina") npcDesloca(g, 0, 6, 1, 0);
        else if (r.nome === "cajado")
          extra = { brilho: [14, 5], forte: r.p > 0.25 && r.p < 0.75 };
        if (conversando) {
          var aceno = npcRoteiro(t, [[2400, "ouve"], [1000, "acena"]]);
          if (aceno.nome === "acena") npcDesloca(g, 0, 6, 1, 0);
        }
        npcPisca(g, [4600, 6300, 3900], t);
      } else if (id === "lia") {
        /* inquieta: respiração curta de 1,9 s com cabeça, roteiro de
           6,3 s de gestos curtos, olhares e trocas de peso */
        npcRespira(g, t, 1900, 0.25, 0.68, true);
        r = npcRoteiro(t, [[850, "gesto"], [650, "olha-esq"], [1050, "cesta"], [550, "peso"], [750, "gesto"], [1450, "pausa"], [1000, "olha-dir"]]);
        if (r.nome === "gesto") {
          npcPoe(g, 3, 8, "P"); npcPoe(g, 3, 9, "P"); npcPoe(g, 2, 7, "S"); npcPoe(g, 3, 7, "P");
        } else if (r.nome === "olha-esq") npcOlhar(g, -1);
        else if (r.nome === "olha-dir") { npcOlhar(g, 1); npcDesloca(g, 0, 5, 0, 1); }
        else if (r.nome === "peso") npcDesloca(g, 0, 11, 0, 1);
        else if (r.nome === "cesta") {
          var cesta = [], rr, cc;
          for (rr = 10; rr <= 12; rr++) for (cc = 13; cc < 16; cc++)
            if (g[rr][cc] !== ".") { cesta.push([cc, rr, g[rr][cc]]); g[rr][cc] = "."; }
          var balanco = r.p < 0.5 ? -1 : 0;
          cesta.forEach(function (px) { npcPoe(g, px[0] + balanco, px[1], px[2]); });
        }
        if (conversando) {
          var fala = npcRoteiro(t, [[620, "esq"], [480, "pausa"], [620, "dir"], [700, "pausa"]]);
          if (fala.nome === "esq") { npcPoe(g, 3, 8, "P"); npcPoe(g, 2, 7, "S"); }
          else if (fala.nome === "dir") { npcPoe(g, 12, 8, "P"); npcPoe(g, 13, 7, "S"); }
        }
        npcPisca(g, [2100, 1600, 2800, 1400], t);
      } else if (id === "mira") {
        /* serena: respiração de 3,9 s, roteiro de 9,5 s com pausas
           longas; as ervas sobem uma vez, sem pressa de descer */
        npcRespira(g, t, 3900, 0.32, 0.70, true);
        r = npcRoteiro(t, [[3300, "repouso"], [1900, "ervas"], [2900, "repouso"], [900, "olhar"], [500, "gesto"]]);
        if (r.nome === "ervas") {
          npcPoe(g, 13, 5, "."); npcPoe(g, 13, 6, "."); npcPoe(g, 12, 7, "O");
          npcPoe(g, 13, 4, "M"); npcPoe(g, 14, 5, "M"); npcPoe(g, 13, 6, "S");
          npcDesloca(g, 0, 5, 1, 0);
          extra = { fagulhas: [[12, 7], [14, 8], [13, 9]] };
        } else if (r.nome === "olhar") npcOlhar(g, -1);
        else if (r.nome === "gesto") { npcPoe(g, 3, 8, "O"); npcPoe(g, 2, 7, "S"); }
        if (conversando) {
          var falaM = npcRoteiro(t, [[2600, "ouve"], [1100, "gesto"]]);
          if (falaM.nome === "gesto") { npcPoe(g, 3, 8, "O"); npcPoe(g, 2, 7, "S"); }
        }
        npcPisca(g, [3600, 5100, 2700], t);
      } else if (id === "borin") {
        /* rajadas: três marteladas, pausa longa apoiado respirando
           fundo, olhada para a vila, e volta. Roteiro de 8,9 s. */
        npcPoe(g, 14, 9, "."); npcPoe(g, 14, 10, "."); npcPoe(g, 13, 11, ".");
        if (conversando) {
          npcRespira(g, t, 2600, 0.30, 0.66, true);
          npcPoe(g, 13, 9, "S"); npcPoe(g, 14, 9, "V"); npcPoe(g, 14, 10, "V"); npcPoe(g, 13, 11, "N");
          var acenoB = npcRoteiro(t, [[1700, "ouve"], [800, "acena"]]);
          if (acenoB.nome === "acena") npcDesloca(g, 0, 6, 1, 0);
        } else {
          r = npcRoteiro(t, [[1200, "martela"], [1150, "martela"], [1250, "martela"], [2700, "descansa"], [900, "olhar"], [700, "prepara"]]);
          if (r.nome === "martela") {
            if (r.p < 0.36) {
              npcDesloca(g, 6, 11, -1, 0); npcDesloca(g, 0, 5, -1, 0);
              npcPoe(g, 13, 7, "S"); npcPoe(g, 14, 6, "V"); npcPoe(g, 14, 7, "V"); npcPoe(g, 13, 8, "N");
            } else if (r.p < 0.56) {
              npcDesloca(g, 0, 5, -1, 0);
              npcPoe(g, 13, 6, "S"); npcPoe(g, 14, 5, "V"); npcPoe(g, 14, 6, "V"); npcPoe(g, 13, 7, "N");
            } else if (r.p < 0.80) {
              npcDesloca(g, 0, 5, 1, 0);
              npcPoe(g, 13, 10, "S"); npcPoe(g, 14, 10, "V"); npcPoe(g, 14, 11, "V"); npcPoe(g, 13, 9, "N");
              extra = { fagulha: [15, 12] };
            } else {
              npcPoe(g, 13, 9, "S"); npcPoe(g, 14, 9, "V"); npcPoe(g, 14, 10, "V"); npcPoe(g, 13, 11, "N");
            }
          } else if (r.nome === "descansa") {
            npcRespira(g, t, 3400, 0.28, 0.72, true);
            npcPoe(g, 13, 10, "S"); npcPoe(g, 14, 10, "V"); npcPoe(g, 14, 11, "V");
            npcPoe(g, 14, 12, "N"); npcPoe(g, 13, 11, "N");
          } else if (r.nome === "olhar") {
            npcRespira(g, t, 3400, 0.28, 0.72, true);
            npcPoe(g, 13, 9, "S"); npcPoe(g, 14, 9, "V"); npcPoe(g, 14, 10, "V"); npcPoe(g, 13, 11, "N");
            npcOlhar(g, -1);
          } else {
            npcDesloca(g, 6, 11, -1, 0); npcDesloca(g, 0, 5, -1, 0);
            npcPoe(g, 13, 7, "S"); npcPoe(g, 14, 6, "V"); npcPoe(g, 14, 7, "V"); npcPoe(g, 13, 8, "N");
          }
        }
        npcPisca(g, [2700, 4100, 2200], t);
      } else if (id === "violeta") { // r192 arco vai-e-vem, viola fixa, rosto livre
        npcRespira(g, t, 3200, 0.3, 0.7, false);
        var arco = Math.floor(t / 420) % 3 - 1;
        npcPoe(g, 13 + arco, 6, "S"); npcPoe(g, 14 + arco, 7, "W"); npcPoe(g, 13 + arco, 8, "W");
        npcPisca(g, [2900, 3800], t);
      } else {
        var gen = npcPoseGenerica(base, id, t, conversando);
        g = npcGrade(gen.map); extra = gen.extra;
      }
      var map = g.map(function (row) { return row.join(""); });
      var extraKey = extra ? JSON.stringify(extra) : "";
      var key = id + "|" + (conversando ? 1 : 0) + "|" + extraKey + "|" + map.join("/");
      var hit = npcPoseCache[key];
      if (hit) { npcPoseMemo[memoKey] = hit; return hit; }
      if (npcPoseCacheN > 320) { npcPoseCache = {}; npcPoseCacheN = 0; }
      hit = { map: map, extra: extra };
      npcPoseCache[key] = hit; npcPoseCacheN++;
      if (Object.keys(npcPoseMemo).length > 600) npcPoseMemo = {};
      npcPoseMemo[memoKey] = hit;
      return hit;
    }
    try {
      window.AldenorNpcLife = {
        pose: npcLifePose,
        cacheSize: function () { return npcPoseCacheN; }
      };
    } catch (e) {}
    var BAT_B = [
      "................",
      "......KKKK......",
      ".....KQQQQK.....",
      "....KQRQQQRQK...",
      ".KKK.QQQQQQ.KKK.",
      ".KUUUKQQQQKUUUK.",
      "..KUUUKKKUUUK...",
      "...KK.QWQW.KK...",
      "......K..K......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ];
    var DRAGON_B = [
      "DQQD........................DQQD",
      "DQQQQD....................DQQQQD",
      ".DQQQQQD................DQQQQQD.",
      ".DQQqQQQD..............DQQQqQQD.",
      "..DQQQQQQD..d......d..DQQQQQQD..",
      "..DQQqQQQDDddDD..DDddDDQQQqQQD..",
      "...DQQQQDDlDddddddddDlDDQQQQD...",
      "...DQ.QQD.DDKKDDDDKKDD.DQQ.QD...",
      "...........DDDDDDDDDD...........",
      "....D..QD.DlDDKDDKDDlD.DQ..D....",
      "........D.DDWK....KWDD.D........",
      "......DDDDDDDDCCCCDDDDDDDD......",
      ".....DDDDDDDDDccccDDDDDDDDD.....",
      "....DlDDDD.DDDCCCCDDD.DDDDlD....",
      "...DDDDDDD.DDDccccDDD.DDDDDDD...",
      "...DDDDDD..DDDCCCCDDD..DDDDDZ...",
      "..DlDDDDd..DDDccccDDD..dDDDDDZ..",
      "..DDDDDD...DDDCCCCDDD...DDDDdD..",
      "..DDD......DDD....DDD....DdDDD..",
      ".dddH......Hddd..dddH......Hddd."
    ];
    /* MONSTROS COM CICLO E TELEGRAPH (protótipo aprovado em */
    var MOB_PROFILES = {
      slime:             { fam: "amorfo",     periodo: 1750 },
      enxame_olhos:      { fam: "amorfo",     periodo: 1580 },
      vigia_carmesim:    { fam: "olho",       periodo: 1980 },
      tecela_carmesim:   { fam: "aracnideo",  periodo: 1720 },
      golem_sangue:      { fam: "constructo", periodo: 2980, boss: 1, aura: "#C14B54", auraTipo: "brasa" },
      goblin:            { fam: "humanoide",  periodo: 1500, arma: 1 },
      skeleton:          { fam: "humanoide",  periodo: 2150, arma: 1, lento: 1 },
      wolf:              { fam: "quadrupede", periodo: 1250 },
      bat:               { fam: "voador",     periodo: 1100 },
      spider:            { fam: "aracnideo",  periodo: 1600 },
      golem:             { fam: "constructo", periodo: 2650 },
      king:              { fam: "rei",        periodo: 3050, boss: 1, aura: "#9B7FB8", auraTipo: "nevoa" },
      dragon:            { fam: "dragao",     periodo: 3450, boss: 1, aura: "#E07B39", auraTipo: "brasa" },
      saqueador_da_costa:{ fam: "humanoide",  periodo: 1450, arma: 1 },
      batedor_alado:     { fam: "voador",     periodo: 1150 },
      brutamontes_da_mina:{ fam: "constructo", periodo: 2550 },
      conjurador_da_costa:{ fam: "conjurador", periodo: 2200 },
      guardiao_da_mina:  { fam: "rei",        periodo: 3150, boss: 1, aura: "#C9A66B", auraTipo: "poeira" },
      harpia_da_costa:   { fam: "voador",     periodo: 1320 },
      brigao_do_naufragio:{ fam: "humanoide", periodo: 1920, arma: 1, pesado: 1 },
      arqueiro_renegado: { fam: "humanoide",  periodo: 1720, arco: 1 },
      caranguejo_blindado:{ fam: "crustaceo", periodo: 2050 },
      afogado:           { fam: "afogado",    periodo: 2450 },
      harpia_rainha:     { fam: "voador",     periodo: 2850, boss: 1, aura: "#9B7FB8", auraTipo: "pena" },
      sentinela_do_farol:{ fam: "humanoide",  periodo: 2100, arma: 1, pesado: 1 },
      enguia_de_vidro:  { fam: "quadrupede", periodo: 1180, reptil: 1 },
      golem_de_cinza:    { fam: "constructo", periodo: 2750 },
      salamandra_de_brasa:{ fam: "quadrupede", periodo: 1420, reptil: 1 },
      cultista_da_forja: { fam: "conjurador", periodo: 2280 },
      morcego_de_fumaca: { fam: "voador",     periodo: 1060 },
      capataz_possuido:  { fam: "humanoide",  periodo: 2020, pesado: 1 },
      mineira_afogada:   { fam: "humanoide", periodo: 1980, arma: 1, pesado: 1 },
      verme_de_brasa:    { fam: "quadrupede", periodo: 1520, reptil: 1 },
      forjador_cego:     { fam: "forjador",   periodo: 3250, boss: 1, aura: "#d66d33", auraTipo: "brasa" },
      besouro_de_ambar:{fam:"besouro",periodo:1650}
    };
    function mobProfile(key) {
      return MOB_PROFILES[key] || { fam: "humanoide", periodo: 1700 };
    }
    function mobHash(key) {
      var h = 0;
      for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
      return h;
    }
    /* desloca o bloco [r0..r1]×[c0..c1] de dy/dx (px de sprite),
       esticando a borda inferior ao subir para não abrir buraco */
    function mobShift(g, r0, r1, c0, c1, dy, dx, semEsticar) {
      if (!dy && !dx) return;
      var H = g.length, W = g[0].length, bloco = [], r, c, i, j;
      r0 = Math.max(0, r0); r1 = Math.min(H - 1, r1);
      c0 = Math.max(0, c0); c1 = Math.min(W - 1, c1);
      for (r = r0; r <= r1; r++) bloco.push(g[r].slice(c0, c1 + 1));
      for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) g[r][c] = ".";
      for (i = 0; i < bloco.length; i++)
        for (j = 0; j < bloco[i].length; j++) {
          var ch = bloco[i][j];
          if (ch === ".") continue;
          var y = r0 + i + dy, x = c0 + j + dx;
          if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = ch;
        }
      if (dy < 0 && !semEsticar) {
        var fonte = bloco[bloco.length - 1];
        for (j = 0; j < fonte.length; j++)
          if (fonte[j] !== "." && g[r1][c0 + j] === ".") g[r1][c0 + j] = fonte[j];
      }
    }
    /* Articulação de verdade (correção 2026-12-15, playtest: */
    function mobArticula(g, fam, passo, estado, prof, boss, d) {
      if (estado === "golpe") return; // golpe já tem pose+lunge
      var H = d.H, W = d.W, cabeca = d.cabeca, pernas = d.pernas;
      var meio = d.meio, terco = d.terco;
      var tel = estado === "telegraph" || estado === "preparo";
      var cap = (estado === "defesa" || estado === "recupera") ? 1 : 2;
      var aw = Math.max(3, Math.round(W * 0.19)); // largura do braço
      var liftL = [0, 1, 2, 2, 1, 0, 0, 0][passo];
      var liftR = [0, 0, 0, 0, 1, 2, 2, 1][passo];
      /* telegraph mantém o ciclo completo de pernas: troca de
         peso agachado, pé saindo do chão como quem se prepara
         para saltar — conter a amplitude foi o que fez a luta
         ler como balanço em vez de movimento. */
      liftL = Math.min(liftL, cap); liftR = Math.min(liftR, cap);
      var armL = [0, 0, 0, 0, -1, -2, -2, -1][passo]; // oposição à perna
      var armR = [0, -1, -2, -2, -1, 0, 0, 0][passo];
      var pump = [0, 1, 2, 2, 1, 0, 1, 2][passo];     // arma carrega no tel
      var head = tel ? [1, 1, 0, 0, 1, 1, 0, 0][passo]
                     : [0, 1, 1, 0, 0, -1, -1, 0][passo];
      var flap = tel ? [-1, -2, -2, -1, 0, 1, 1, 0][passo]
                     : [0, -1, -2, -2, -1, 0, 1, 1][passo];
      function pernasAlt() {
        if (pernas + 1 > H - 1) return;
        mobShift(g, pernas + 1, H - 1, 0, meio - 1, -liftL, 0, true);
        mobShift(g, pernas + 1, H - 1, meio, W - 1, -liftR, 0, true);
      }
      function bracos(dyL, dyR) {
        mobShift(g, cabeca, pernas - 1, 0, aw - 1, dyL, 0, true);
        mobShift(g, cabeca, pernas - 1, W - aw, W - 1, dyR, 0, true);
      }
      function cabecaBob() {
        if (head) mobShift(g, 0, cabeca - 1, 0, W - 1, head, 0, true);
      }
      if (fam === "olho") {
        /* Vigia: a pupila (K cercado de íris R) procura a presa de
           um lado ao outro; no telegraph ela fixa no centro e os
           braços finos sobem — o olhar aperta antes do golpe. */
        var olhar = tel ? 0 : [0, 1, 1, 0, 0, -1, -1, 0][passo];
        if (olhar) {
          var pupila = [];
          for (var pr = 0; pr < H; pr++)
            for (var pc = 1; pc < W - 1; pc++)
              if (g[pr][pc] === "K" &&
                  (g[pr][pc - 1] === "R" || g[pr][pc + 1] === "R"))
                pupila.push([pr, pc]);
          pupila.forEach(function (q) { g[q[0]][q[1]] = "R"; });
          pupila.forEach(function (q) {
            var nc = q[1] + olhar;
            if (nc >= 0 && nc < W) g[q[0]][nc] = "K";
          });
        }
        mobShift(g, cabeca + 1, pernas, 0, 2,
          tel ? -Math.min(pump, 1) : Math.max(armL, -1), 0, true);
        mobShift(g, cabeca + 1, pernas, W - 3, W - 1,
          tel ? -Math.min(pump, 1) : Math.max(armR, -1), 0, true);
        mobShift(g, pernas + 1, H - 1, 2, meio - 1, -Math.min(liftL, 1), 0, true);
        mobShift(g, pernas + 1, H - 1, meio, W - 3, -Math.min(liftR, 1), 0, true);
      } else if (fam === "amorfo") {
        var a = [0, 1, 1, 0, 0, -1, -1, 0][passo];
        mobShift(g, 0, cabeca + 1, 0, W - 1, 0, a, true);        // topo ondula
        mobShift(g, cabeca + 2, pernas - 1, 0, W - 1, 0, -a, true); // olhos vão junto
        mobShift(g, pernas, H - 1, 0, W - 1, 0, a, true);        // base responde
      } else if (fam === "voador" || fam === "dragao") {
        mobShift(g, 0, cabeca, 0, terco - 1, flap, 0, true);     // asa esq bate
        mobShift(g, 0, cabeca, W - terco, W - 1, flap, 0, true); // asa dir bate
        if (fam === "dragao") {
          mobShift(g, pernas, H - 1, W - terco, W - 1, 0,
            [0, 1, 1, 0, 0, -1, -1, 0][passo], true);            // cauda balança
          pernasAlt();
        }
      } else if (fam === "quadrupede") {
        pernasAlt(); cabecaBob(); // patas em fases, cabeça fareja/nod
      } else if (fam === "aracnideo") {
        var pataL = [0, -1, -2, -1, 0, 1, 1, 0][passo];
        mobShift(g, cabeca, H - 1, 0, terco - 1, pataL, 0, true);
        mobShift(g, cabeca, H - 1, W - terco, W - 1, -pataL, 0, true);
        if (tel) { // dianteiras bombeiam erguidas
          mobShift(g, 0, cabeca - 1, 0, terco - 1, -pump, 0, true);
          mobShift(g, 0, cabeca - 1, W - terco, W - 1, -pump, 0, true);
        }
      } else if (fam === "crustaceo") {
        mobShift(g, 0, cabeca, 0, terco - 1, -liftL, 0, true);   // garra esq
        mobShift(g, 0, cabeca, W - terco, W - 1, -liftR, 0, true); // garra dir
        pernasAlt();
      } else if (fam === "conjurador" || fam === "afogado") {
        bracos(tel ? -pump : armL, tel ? -pump : armR);          // conjura
        mobShift(g, pernas, H - 1, 0, W - 1, 0,
          [0, 1, 1, 0, 0, -1, -1, 0][passo], true);              // barra ondula
        cabecaBob();
      } else if (fam === "constructo" || fam === "forjador" || fam === "rei") {
        /* pesado: peso troca devagar, arma/braços bombeiam com força */
        mobShift(g, pernas + 1, H - 1, 0, meio - 1, -Math.min(liftL, 1), 0, true);
        mobShift(g, pernas + 1, H - 1, meio, W - 1, -Math.min(liftR, 1), 0, true);
        bracos(tel ? -Math.min(pump, 1) : Math.max(armL, -1),
               tel ? -pump : armR);
        cabecaBob();
      } else { /* humanoide */
        pernasAlt();
        if (tel && (prof.arma || prof.arco))
          bracos(armL, -pump);          // adaga/arco bombeia erguido
        else bracos(armL, armR);        // braços em oposição às pernas
        cabecaBob();
      }
    }
    var mobPoseCache = {}, mobPoseCacheN = 0; var mobPoseMemo = {};
    /* Pose do monstro no instante t (ms do relógio visual local).
       estado: idle | telegraph | defesa | preparo | avanco |
       golpe | recupera. opts: {elite, boss, pesado, fase2}.
       Retorna objeto cacheado {map, dx, dy, sx, sy, glow, aura,
       auraTipo, sombra, poeira} — dx/dy em px do mundo, sx/sy
       escala em torno do pé, aura cor ou null. */
    function mobLifePose(key, base, t, estado, opts) {
      opts = opts || {};
      var prof = mobProfile(key), fam = prof.fam;
      var elite = !!opts.elite, boss = !!opts.boss || !!prof.boss;
      var periodo = prof.periodo * (elite ? 0.84 : 1);
      /* r385: faseExtra dessincroniza instâncias da mesma espécie */
      var fase = (mobHash(key) % 23) * 173 + (opts.faseExtra || 0);
      var tt = t + fase;
      var passo = Math.floor((tt % periodo) / periodo * 8); // 0..7
      /* r35: memo por passo/estado — grade não recalcula por quadro */
      var memoKey = key + "|" + estado + "|" + passo + "|" +
        (elite ? 1 : 0) + (boss ? 1 : 0) + (opts.pesado ? 1 : 0) +
        "|" + (opts.faseExtra || 0);
      var memo = mobPoseMemo[memoKey];
      if (memo) return memo;
      if (fam === "besouro")
        return mobPoseMemo[memoKey] = { map: base, dx: 0,
          dy: [0,-3,-3,0][passo%4], sx: 1, sy: 1, aura: null,
          sombra: elite ? 1.12 : 1, fam: fam, boss: boss, elite: elite };
      var amp = elite ? 1.35 : 1;
      var H = base.length, W = base[0].length;
      /* Faixas pelo CONTEÚDO, não pela grade: sprite com linhas
         vazias embaixo (salamandra ocupa 1..10 de 16) tinha a
         faixa de pernas no vazio e não articulava nada. */
      var topo = 0, fundo = H - 1;
      while (topo < H && !/[^.]/.test(base[topo])) topo++;
      while (fundo > topo && !/[^.]/.test(base[fundo])) fundo--;
      var Hc = fundo - topo + 1;
      var cabeca = topo + Math.max(2, Math.round(Hc * 0.42));
      var pernas = topo + Math.round(Hc * 0.74);
      var meio = Math.floor(W / 2), terco = Math.max(2, Math.round(W / 3));
      var g = base.map(function (r) { return r.split(""); });
      var dx = 0, dy = 0, sx = 1, sy = 1, glow = false, poeira = false;
      var aura = boss ? prof.aura : null;
      var tel = estado === "telegraph", golpe = estado === "golpe";
      if (tel && (opts.pesado || elite || boss)) glow = true;
      if (golpe && (opts.pesado || elite || boss)) glow = true;
      if (estado === "preparo" && (boss || elite || fam === "conjurador")) {
        aura = aura || (fam === "conjurador" ? "#B7A6D9" : "#F2C063");
        glow = boss || elite;
      }
      var par = passo % 2 === 0, sobe = (passo === 1 || passo === 5);
      if (estado === "idle" || estado === "avanco") {
        var rapido = estado === "avanco";
        if (rapido) { passo = (passo * 2) % 8; par = passo % 2 === 0; dx = -3; }
        if (fam === "amorfo") {
          if (passo === 2 || passo === 6) { sy = 1.14; sx = 0.92; dy = -4; }
          else if (passo === 3 || passo === 7) { sy = 0.90; sx = 1.09; }
          else { sy = 1 + (par ? 0.03 : -0.02); sx = 1 - (par ? 0.02 : -0.01); }
        } else if (fam === "voador") {
          /* batida das asas: mobArticula */
          dy = [0, -3, -5, -3, 0, 3, 4, 2][passo] * (boss ? 0.6 : 1);
          dx = passo === 6 ? 2 : passo === 2 ? -2 : 0;
        } else if (fam === "quadrupede") {
          /* patas em fases: mobArticula */
          if (sobe) mobShift(g, cabeca, pernas - 1, 0, W - 1, -1, 0);
          if (passo >= 6) mobShift(g, 0, cabeca - 1, 0, W - 1, 1, 0); // fareja
          if (prof.reptil) dx = par ? 1 : -1; // ondula o corpo
        } else if (fam === "aracnideo") {
          /* patas laterais alternando: mobArticula */
          if (sobe) mobShift(g, 0, cabeca - 1, terco, W - terco - 1, -1, 0);
        } else if (fam === "crustaceo") {
          /* garras alternando: mobArticula */
          dx = par ? 2 : -2; // anda de lado, como caranguejo
          if (passo === 4) mobShift(g, 0, cabeca - 1, terco, W - terco - 1, -1, 0);
        } else if (fam === "constructo" || fam === "forjador") {
          if (passo >= 2 && passo <= 5) mobShift(g, cabeca, pernas - 1, 0, W - 1, -1, 0);
          if (passo === 6) dx = 1; else if (passo === 2) dx = -1; // peso troca devagar
          poeira = boss && passo === 6;
        } else if (fam === "rei") {
          if (passo >= 2 && passo <= 5) mobShift(g, cabeca, pernas - 1, 0, W - 1, -1, 0);
          mobShift(g, cabeca, H - 1, 0, 2, par ? 0 : 1, 0); // capa ondula
          if (passo === 7) mobShift(g, 0, cabeca - 1, 0, W - 1, 0, 1); // olha a presa
        } else if (fam === "dragao") {
          /* asas batendo: mobArticula */
          if (passo >= 2 && passo <= 5) mobShift(g, cabeca, pernas - 1, terco, W - terco - 1, -1, 0);
          mobShift(g, pernas, H - 1, W - terco, W - 1, par ? -1 : 0, 0); // cauda
          dy = passo < 4 ? -2 : 1;
        } else if (fam === "conjurador" || fam === "afogado") {
          dy = [0, -2, -3, -2, 0, 2, 3, 1][passo]; // flutua, não pisa
          /* braços conjurando: mobArticula */
          if (passo === 4) mobShift(g, 0, cabeca - 1, 0, W - 1, 0, -1);
        } else if (fam === "olho") {
          dy = [0, -2, -3, -2, 0, 2, 3, 1][passo]; // paira, pupila procura
        } else { /* humanoide: pernas/braços em oposição = mobArticula */
          if (sobe) mobShift(g, cabeca, pernas - 1, 0, W - 1, -1, 0);
          dx = par ? 1 : -1;
        }
      } else if (tel || estado === "preparo") {
        var k = amp * (boss ? 1.25 : 1);
        dx = Math.round(4 * k); // recua e carrega, sustentado na intenção
        if (fam === "amorfo") { sy = 1 - 0.26 * k; sx = 1 + 0.18 * k; }
        else if (fam === "voador") {
          dy = -Math.round(7 * k);
          mobShift(g, 0, cabeca, 0, terco - 1, -1, 0);   // recolhe as asas
          mobShift(g, 0, cabeca, W - terco, W - 1, -1, 0);
          mobShift(g, 0, cabeca - 1, terco, W - terco - 1, 1, 0);
        } else if (fam === "quadrupede") {
          sy = 1 - 0.08 * k;
          mobShift(g, 0, cabeca - 1, 0, W - 1, 1, 0);    // cabeça baixa, dentes
          mobShift(g, pernas, H - 1, 0, meio - 1, -1, 0);
        } else if (fam === "aracnideo") {
          mobShift(g, 0, cabeca, 0, terco - 1, -2, 0);   // patas dianteiras erguidas
          mobShift(g, 0, cabeca, W - terco, W - 1, -2, 0);
          sy = 1 - 0.06 * k;
        } else if (fam === "crustaceo") {
          mobShift(g, 0, cabeca, 0, terco - 1, -2, 0);   // garras abertas no alto
          mobShift(g, 0, cabeca, W - terco, W - 1, -2, 0);
          sx = 1 + 0.06 * k;
        } else if (fam === "dragao") {
          mobShift(g, 0, cabeca, 0, terco, -2, 0);       // asas abrem enormes
          mobShift(g, 0, cabeca, W - terco - 1, W - 1, -2, 0);
          mobShift(g, 0, cabeca - 1, terco, W - terco - 1, 1, 0); // pescoço recua
          sy = 1 + 0.04 * k; poeira = true;
        } else if (fam === "forjador") {
          mobShift(g, 0, cabeca, W - 5, W - 1, -2, 0);   // martelo erguido
          mobShift(g, 0, cabeca - 1, 0, W - 6, 1, 0);
          sy = 1 - 0.05 * k; poeira = true;
        } else if (fam === "rei") {
          mobShift(g, 0, pernas - 1, W - 4, W - 1, -2, 0); // espada erguida
          mobShift(g, 0, cabeca - 1, 0, W - 5, 1, 0);
          sy = 1 - 0.04 * k;
        } else if (fam === "constructo") {
          mobShift(g, cabeca, pernas - 1, 0, 2, -2, 0); // braços de pedra sobem
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, -2, 0);
          sy = 1 - 0.06 * k; poeira = boss;
        } else if (fam === "conjurador" || fam === "afogado") {
          dy = -Math.round(5 * k);
          mobShift(g, cabeca, pernas - 1, 0, 2, -2, 0);
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, -2, 0);
        } else if (fam === "olho") {
          sy = 1 - 0.10 * k; sx = 1 + 0.05 * k; // pálpebra aperta o olhar
        } else { /* humanoide */
          sy = 1 - 0.07 * k;
          mobShift(g, 0, cabeca - 1, 0, W - 1, 1, 0);    // agacha, olhar na presa
          if (prof.arma || prof.arco)
            mobShift(g, cabeca, pernas - 1, W - 3, W - 1, -2, 0); // arma erguida
          else mobShift(g, cabeca, pernas - 1, W - 3, W - 1, -1, 0);
        }
        if (estado === "preparo") { dx = Math.round(dx / 2); dy -= boss ? 3 : 1; }
      } else if (golpe) {
        sx = 1 + 0.07 * amp; sy = 1 - 0.03 * amp;
        if (fam === "amorfo") { sy = 1.20; sx = 0.88; dy = -8; }
        else if (fam === "voador") {
          dy = 6; mobShift(g, 0, cabeca, 0, terco - 1, 2, 0);
          mobShift(g, 0, cabeca, W - terco, W - 1, 2, 0);
        } else if (fam === "quadrupede") {
          dy = -6; mobShift(g, pernas, H - 1, 0, W - 1, -1, 0); // salto, patas fora do chão
          mobShift(g, 0, cabeca - 1, 0, W - 1, 1, -1);
        } else if (fam === "aracnideo" || fam === "crustaceo") {
          mobShift(g, 0, cabeca, 0, terco - 1, 1, -1);
          mobShift(g, 0, cabeca, W - terco, W - 1, 1, 1);
          dy = -3;
        } else if (fam === "dragao") {
          mobShift(g, 0, cabeca, 0, terco, 2, 0);
          mobShift(g, 0, cabeca, W - terco - 1, W - 1, 2, 0);
          mobShift(g, 0, cabeca - 1, terco, W - terco - 1, 1, -2); // pescoço avança
          poeira = true;
        } else if (fam === "forjador" || fam === "rei") {
          mobShift(g, 0, pernas - 1, W - 5, W - 1, 2, -1); // arma desce
          mobShift(g, 0, cabeca - 1, 0, W - 6, 1, -1);
          poeira = true;
        } else if (fam === "constructo") {
          mobShift(g, cabeca, pernas - 1, 0, 2, 2, 0);
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, 2, 0);
          poeira = true;
        } else if (fam === "conjurador" || fam === "afogado") {
          mobShift(g, cabeca, pernas - 1, 0, 2, 1, -1);
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, 1, -1);
        } else if (fam === "olho") {
          dy = -5; sy = 1.08; // o olho inteiro avança sobre a presa
          mobShift(g, cabeca + 1, pernas, 0, 2, 1, -1);
          mobShift(g, cabeca + 1, pernas, W - 3, W - 1, 1, 1);
        } else {
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, 2, -1);
          mobShift(g, 0, cabeca - 1, 0, W - 1, 1, -1);
        }
      } else if (estado === "defesa") {
        sy = 1 - 0.05 * amp; dx = -2;
        if (fam === "voador") {
          mobShift(g, 0, cabeca, 0, terco - 1, 1, 2);    // asas como escudo
          mobShift(g, 0, cabeca, W - terco, W - 1, 1, -2);
        } else if (fam === "crustaceo" || fam === "aracnideo") {
          mobShift(g, 0, cabeca, 0, terco - 1, 0, 1);
          mobShift(g, 0, cabeca, W - terco, W - 1, 0, -1);
        } else if (fam === "amorfo") { sy = 0.92; sx = 1.07; }
        else if (fam === "olho") { sy = 0.94; sx = 1.04; } // semicerra
        else {
          mobShift(g, cabeca, pernas - 1, 0, 2, 0, 1);
          mobShift(g, cabeca, pernas - 1, W - 3, W - 1, 0, -1);
          mobShift(g, 0, cabeca - 1, 0, W - 1, 1, 0);
        }
      } else if (estado === "recupera") {
        sy = 1 - 0.04; dx = 2;
        mobShift(g, 0, cabeca - 1, 0, W - 1, 1, 0); // fôlego depois do golpe
        if (fam === "amorfo") { sy = 0.88; sx = 1.11; }
        if (fam === "voador") dy = 3;
      }
      /* Movimento sustentado dentro de cada estado (correção
         2026-12-15, playtest solo: "não vi essa movimentação
         dentro da luta"). Na batalha a intenção está quase
         sempre publicada, então o monstro vive em telegraph
         durante a escolha do jogador — pose estática lia como
         congelado, e o ciclo idle quase nunca aparecia. Agora
         todo estado respira/carrega com o passo: idle ganha
         sobe-e-desce do corpo inteiro, telegraph oscila o
         recuo e a compressão como quem carrega o golpe, defesa
         pulsa a guarda. Amplitude em px do mundo, legível em
         escala de celular sem virar agitação. */
      /* Articulação primeiro: membros alternam em todo estado.
         O balanço do corpo inteiro fica contido (metade do que
         era) para a leitura ser do membro, não da translação —
         era exatamente a queixa do playtest. */
      mobArticula(g, fam, passo, estado, prof, boss,
        { H: H, W: W, cabeca: cabeca, pernas: pernas, meio: meio, terco: terco });
      var osc = [0, 1, 2, 1, 0, -1, -2, -1][passo];
      if (estado === "idle" || estado === "avanco") {
        if (fam !== "voador" && fam !== "conjurador" &&
            fam !== "afogado" && fam !== "amorfo")
          dy -= osc;
        /* r385: respiração no tronco das famílias plantadas */
        if (fam !== "amorfo" && fam !== "voador" && fam !== "olho")
          sy += osc * 0.008;
      } else if (tel || estado === "preparo") {
        dx += [0, 1, 1, 2, 1, 1, 0, 0][passo];        // carrega e alivia
        dy += [0, 0, -1, -1, 0, 0, 1, 0][passo];
        sy += osc * 0.010; sx -= osc * 0.006;          // compressão viva
        if (opts.pesado || elite || boss)
          dx += passo % 2 ? 1 : 0;                     // tremor de força
      } else if (estado === "defesa") {
        dy += [0, 1, 1, 0, 0, -1, -1, 0][passo]; sy += osc * 0.010;
      } else if (estado === "recupera") {
        dy += [0, 1, 1, 0, 0, -1, 0, 0][passo];       // fôlego visível
        sy += osc * 0.008;
      }
      if (glow) { /* olhos acesos: só pesado/elite/boss, e só o
         K isolado de olho — capuz/cabelo em bloco não acende */
        for (var r = 0; r < cabeca + 2 && r < H; r++)
          for (var c = terco - 1; c < W - terco + 1; c++)
            if (g[r][c] === "K" && g[r][c - 1] !== "K" && g[r][c + 1] !== "K" &&
                g[r][c - 1] !== "R" && g[r][c + 1] !== "R")
              g[r][c] = "R";
      }
      var map = g.map(function (row) { return row.join(""); });
      var sombra = boss ? 1.3 : elite ? 1.12 : 1;
      var key2 = key + "|" + estado + "|" + passo + "|" + (elite ? 1 : 0) +
        (boss ? 1 : 0) + (glow ? 1 : 0) + "|" + map.join("/");
      var hit = mobPoseCache[key2];
      if (hit) { mobPoseMemo[memoKey] = hit; return hit; }
      if (mobPoseCacheN > 420) { mobPoseCache = {}; mobPoseCacheN = 0; }
      hit = { map: map, dx: dx, dy: dy, sx: sx, sy: sy, glow: glow,
        aura: aura, auraTipo: prof.auraTipo || null, sombra: sombra,
        poeira: poeira, fam: fam, boss: boss, elite: elite };
      mobPoseCache[key2] = hit; mobPoseCacheN++;
      if (Object.keys(mobPoseMemo).length > 600) mobPoseMemo = {};
      mobPoseMemo[memoKey] = hit;
      return hit;
    }
    /* Estado visual a partir da intenção publicada e da animação
       do golpe já existente (eAnim): telegraph sustentado enquanto
       o jogador escolhe; golpe/recuperação nos tempos do jogo. */
    function mobEstadoVisual(foe, animT) {
      if (animT !== null && animT !== undefined && animT >= 0) {
        /* r386: alinhado à curva attackPoseOffset (antecip. <20, golpe 20–28) */
        if (animT < 20) return "telegraph";
        if (animT < 28) return "golpe";
        if (animT < 50) return "recupera";
      }
      var tipo = foe && foe.intent && foe.intent.type;
      if (!tipo) return "idle";
      if (tipo === "attack" || tipo === "heavy" || tipo === "poison" ||
          tipo === "status" || tipo === "martelo" || tipo === "carga")
        return "telegraph";
      if (tipo === "defend") return "defesa";
      if (tipo === "avancar") return "avanco";
      if (tipo === "prepare" || tipo === "preparar" || tipo === "invocar" ||
          tipo === "sustentar" || tipo === "erguer") return "preparo";
      return "idle";
    }
    try {
      window.AldenorMobLife = {
        pose: mobLifePose, estado: mobEstadoVisual,
        profiles: MOB_PROFILES,
        cacheSize: function () { return mobPoseCacheN; }
      };
    } catch (e) {}
    var SCROLL_SPR = [
      "................",
      "...NNNNNNNNNN...",
      "..NWWWWWWWWWWN..",
      "..NWKKKKKKKWWN..",
      "..NWWWWWWWWWWN..",
      "..NWKKKKKWWWWN..",
      "..NWWWWWWWWWWN..",
      "..NWKKKKKKKWWN..",
      "..NWWWWWWWWWWN..",
      "..NWKKKKWWWWWN..",
      "..NWWWWWWWWWWN..",
      "..NWWWWWWWWWWN..",
      "...NNNNNNNNNN...",
      "................",
      "................",
      "................"
    ];

    /* Ícones 12×12 dos 8 slots Amanhecer + consumíveis da loja.
       Distinguíveis em tamanho real (36–48 CSS px); a raridade vai
       na moldura e no texto, e a gema do ícone assume a cor dela. */
    var SLOT_ICONS = {
      espada: [
        "..........LL",
        ".........LLL",
        "........LLL.",
        ".......LLL..",
        "......LLL...",
        ".C...LLL....",
        "..C.LLL.....",
        "...CLL......",
        "..CCC.......",
        ".NN.C.......",
        "NN..........",
        "N..........."
      ],
      armadura: [
        ".VV......VV.",
        ".VVVVVVVVVV.",
        "..VVVVVVVV..",
        "..VVVCCVVV..",
        "..VVCCCCVV..",
        "..VVVCCVVV..",
        "...VVVVVV...",
        "...VVVVVV...",
        "....VVVV....",
        "....CCCC....",
        "............",
        "............"
      ],
      elmo: [
        ".....PP.....",
        "....PPPP....",
        "...HHHHHH...",
        "..HHHHHHHH..",
        "..HHSSSSHH..",
        "..HSSSSSSH..",
        "..HHSSSSHH..",
        "...HHHHHH...",
        "...H....H...",
        "..VV....VV..",
        "............",
        "............"
      ],
      botas: [
        "..NN....NN..",
        "..NN....NN..",
        "..NN....NN..",
        "..NN....NN..",
        "..NN....NN..",
        "..NN....NN..",
        "..NNN...NNN.",
        "..NNNN..NNNN",
        ".FFFFF.FFFFF",
        "............",
        "............",
        "............"
      ],
      luvas: [
        "....VVVV....",
        "...VVVVVV...",
        "...V.VVVV...",
        "...VVVVVV...",
        "..VVVVVVVV..",
        "..VVVCCVVV..",
        "..VVVVVVVV..",
        "...VVVVVV...",
        "...CCCCCC...",
        "...CCCCCC...",
        "............",
        "............"
      ],
      escudo: [
        ".VVVVVVVVVV.",
        ".VVVVVVVVVV.",
        ".VVVCCCCVVV.",
        ".VVVCCCCVVV.",
        ".VVVVCCVVVV.",
        "..VVVCCVVV..",
        "..VVVVVVVV..",
        "...VVVVVV...",
        "....VVVV....",
        ".....VV.....",
        "............",
        "............"
      ],
      amuleto: [
        ".C........C.",
        "..C......C..",
        "...C....C...",
        "....CCCC....",
        ".....CC.....",
        "....TTTT....",
        "...TTTTTT...",
        "...TTWWTT...",
        "...TTTTTT...",
        "....TTTT....",
        ".....TT.....",
        "............"
      ],
      anel: [
        ".....TT.....",
        "....TTTT....",
        "....TWW T...".replace(" ",""),
        ".....TT.....",
        "...CCCCCC...",
        "..CC....CC..",
        "..C......C..",
        "..C......C..",
        "..CC....CC..",
        "...CCCCCC...",
        "............",
        "............"
      ],
      pocao: [
        ".....NN.....",
        ".....NN.....",
        "....WWWW....",
        "...WRRRRW...",
        "..WRRRRRRW..",
        "..WRWRRRRW..",
        "..WRRRRRRW..",
        "..WRRRRRRW..",
        "...WRRRRW...",
        "....WWWW....",
        "............",
        "............"
      ],
      essencia: [
        ".....NN.....",
        ".....NN.....",
        "....WWWW....",
        "...WTTTTW...",
        "..WTTTTTTW..",
        "..WTWTTTTW..",
        "..WTTTTTTW..",
        "..WTTTTTTW..",
        "...WTTTTW...",
        "....WWWW....",
        "............",
        "............"
      ],
      fragmento: [
        ".....TT.....",
        "....TWWT....",
        "....TWWTT...",
        "...TTWWTT...",
        "...TWWTTT...",
        "..TTWTTTT...",
        "..TTTTTT....",
        "...TTTT.....",
        "....TT......",
        "............",
        "............",
        "............"
      ],
      material: [
        "....NNNN....",
        "...NAAAAN...",
        "....NCCN....",
        "...AAAAAA...",
        "..AAWWAAAA..",
        "..AWAAAAAA..",
        "..AAAAAAAA..",
        "..AAAAAAAA..",
        "...AAAAAA...",
        "....AAAA....",
        "............",
        "............"
      ]
    };
    // Lua Sangrenta - icones 16x16 e camadas 16x16 refinados (mapa de caracteres, paleta do jogo)
    var LUA_PAL = { w:"#fff6e0", r:"#ff6a55", q:"#8a74a8" };
    var LUA_ICONS = {
      "garra": [
        ".............JJ.",
        "............JwwJ",
        "...........JwWXJ",
        "..........JwWXJ.",
        ".........JWXXJ..",
        "........JWXXJ...",
        ".......JWXXJ....",
        "......JWXXJ.....",
        ".....JWXXJ......",
        "....JJXXJ.......",
        "...JrrJJ........",
        "..JrKrJ.........",
        "...JJJ..........",
        "..JZJ...........",
        ".JZJ............",
        "JJ.............."
      ],
      "iris": [
        ".C............C.",
        "..C..........C..",
        "...C........C...",
        "....C......C....",
        ".....JJJJJJ.....",
        "....JwwwwwwJ....",
        "...JwWWWWWWXJ...",
        "...JWWrrrrWWJ...",
        "..JWWrRRRRrWXJ..",
        "..JWWRRKKRRWXJ..",
        "...JWWrRRrWXJ...",
        "...JXWWrrWWXJ...",
        "....JXXXXXXJ....",
        ".....JJrrJJ.....",
        ".......rr.......",
        ".......r........"
      ],
      "elmo_vigia": [
        ".......JJ.......",
        "......JrrJ......",
        ".....JwwwwJ.....",
        "....JwWWWWXJ....",
        "...JwWWWWWWXJ...",
        "..JWWWWWWWWXXJ..",
        "..JWWJJrrJJXXJ..",
        "..JWJrRKKRrJXJ..",
        "..JWJJrrrrJJXJ..",
        "..JXJJJJJJJJXJ..",
        "..JXXJ....JXXJ..",
        "..JXXJ....JXXJ..",
        "...JJ......JJ...",
        "..rr........rr..",
        "................",
        "................"
      ],
      "anel": [
        "......JJJJ......",
        ".....JrrrrJ.....",
        "....JrRKKRrJ....",
        ".....JrrrrJ.....",
        "...JJJJJJJJJJ...",
        "..JqqUUUUUUQQJ..",
        ".JqUUJ....JQQJ..",
        ".JUUJ......JQQJ.",
        "JrUJ........JQrJ",
        ".JUJ........JQQJ",
        ".JqUJ......JQQJ.",
        "..JqUUJ..JQQQJ..",
        "...JqqUUUQQQJ...",
        "....JJJJJJJJ....",
        ".......rr.......",
        ".......r........"
      ],
      "luvas": [
        ".J.J.J....J.J.J.",
        "JqJqJqJ..JqJqJqJ",
        "JqUqUqJ..JqUqUqJ",
        "JUUUUUJ..JUUUUUJ",
        "JUUUUUJ..JUUUUUJ",
        "JqUUUUJJJUUUUqJ.",
        ".JUUUUUJUUUUUJ..",
        ".JURRUJJURRUJ...",
        ".JURKRJJURKRJ...",
        ".JUUUUJJUUUUJ...",
        ".JQQQQJJQQQQJ...",
        ".JQQQQJJQQQQJ...",
        "..JJJJ..JJJJ....",
        "................",
        "................",
        "................"
      ],
      "botas": [
        "..JJJJ....JJJJ..",
        ".JqqUUJ..JqqUUJ.",
        ".JqUUUJ..JqUUUJ.",
        ".JUUUUJ..JUUUUJ.",
        ".JURRUJ..JURRUJ.",
        ".JUUUUJ..JUUUUJ.",
        ".JQQQQJ..JQQQQJ.",
        ".JUUUUJ..JUUUUJ.",
        ".JUUUUJ..JUUUUJ.",
        ".JUUUUJJ.JUUUUJJ",
        ".JUUUUUUUJUUUUUU",
        "JQQQQQQQQJQQQQQQ",
        "JrrrrrrrJJrrrrrr",
        "JJJJJJJJJJJJJJJJ",
        "................",
        "................"
      ],
      "presas": [
        "JJ............JJ",
        "JwwJ........JwwJ",
        "JwWXJ......JXWwJ",
        ".JWXXJ....JXXWJ.",
        "..JWXXJ..JXXWJ..",
        "...JWXXJJXXWJ...",
        "....JWXrrXWJ....",
        ".....JXrrXJ.....",
        "....JXXJJXXJ....",
        "...JXXJ..JXXJ...",
        "..JXXJ....JXXJ..",
        ".JZJ........JZJ.",
        "JZJ..........JZJ",
        "JJ............JJ",
        "r..............r",
        "................"
      ],
      "manto": [
        "...JJJJJJJJJJ...",
        "..JqqUUUUUUQQJ..",
        ".JqUUJJJJJJUUQJ.",
        ".JUUJrrrrrrJUQJ.",
        ".JUURrUUUUrRUQJ.",
        ".JUUUrUUUUrUUQJ.",
        "..JUURrRrRUUQJ..",
        "..JUUUrrUUUQJ...",
        "..JUURUUURUQJ...",
        "..JUUUUUUUUQJ...",
        "..JqUUrrUUQQJ...",
        "...JUUUUUUQJ....",
        "...JqUJ..JQJ....",
        "....JJ....JJ....",
        "................",
        "................"
      ],
      "veu": [
        ".......JJ.......",
        "......JqqJ......",
        ".....JqUUQJ.....",
        "....JqUUUUQJ....",
        "...JqUUUUUUQJ...",
        "..JqUUUUUUUUQJ..",
        "..JUJrrrrrrJQJ..",
        "..JUJrRrRrRJQJ..",
        "..JQJJJJJJJJQJ..",
        "..JQJ......JQJ..",
        "..JQJ......JQJ..",
        "..JRJ......JRJ..",
        "..JrJ......JrJ..",
        "...J........J...",
        "................",
        "................"
      ],
      "coracao": [
        ".C............C.",
        "..C...JJJJ...C..",
        "...CJwwwwwwJC...",
        "....JwWWWWXJ....",
        "...JWWJrrJWWJ...",
        "..JWWJrrrrJWWJ..",
        "..JWJrRRRRrWXJ..",
        "..JJrRRKKRRrJJ..",
        "...JrRRRRRRrJ...",
        "...JrRRrRRRrJ...",
        "....JrRRRRrJ....",
        ".....JrRRrJ.....",
        "......JrRJ......",
        ".......JJ.......",
        ".......rr.......",
        ".......r........"
      ],
      "couraca": [
        "JJ............JJ",
        "JLLJ.JJJJJJ.JLLJ",
        ".JLLJJLLLLJJLLJ.",
        "..JLLLLLLLLLLJ..",
        "..JLVVVrrVVVLJ..",
        "..JVWVVrrVVWVJ..",
        "..JVVWWrrWWVVJ..",
        "...JVVVrrVVVJ...",
        "...JVWVrrVWVJ...",
        "...JVVWrrWVVJ...",
        "....JVVrrVVJ....",
        "....JBVrrVBJ....",
        ".....JBBBBJ.....",
        "......JJJJ......",
        "................",
        "................"
      ],
      "escudo": [
        "..J..JJJJJJ..J..",
        ".JJJJwwwwwwJJJJ.",
        ".JwWWWWWWWWWWXJ.",
        ".JWWJJJJJJJJWWJ.",
        ".JWJrrJ..JrrJXJ.",
        ".JWJrKRJ.JrKRXJ.",
        ".JWWJrrJ.JrrWXJ.",
        ".JXWWJJJJJJWWXJ.",
        "..JXWWWKKWWWXJ..",
        "..JXWWWWWWWWXJ..",
        "...JXWJWWJWXJ...",
        "...JXXJWWJXXJ...",
        "....JXXXXXXJ....",
        ".....JJXXJJ.....",
        "....rr....rr....",
        "................"
      ]
    };
    /* Lua frente simplificada (100exec): J/U/Q/r/w, um acento.
       EQ_ local: este arquivo carrega antes do 12. */
    var EQ_ = "................";
    var EQ20 = "....................";
    var LUA_LAYERS = {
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
        "..............r.",
        "................", "................", "................", "................", "................"],
      "presas": ["ww............ww",
        "ww............ww",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "Jw............wJ",
        "JJJ..........JJJ",
        ".J............J.",
        ".r............r.",
        "................", "................", "................", "................", "................", "................"],
      "iris": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "......JJJJ......",
        ".......rr.......",
        "................", "................", "................", "................", "................", "................"],
      /* chifres em overflow + cobertura total do cabelo */
      "elmo_vigia": ["JJ................JJ",
        ".JJ..............JJ.",
        "..JJJJ........JJJJ..",
        "......UUUUUUUU......",
        ".....UUQQQQQQUU.....",
        ".....QQQQrrQQQQ.....",
        "....QQ........QQ....",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ.........QQ...",
        "....QQ.........QQ...",
        "....QQ.........QQ...",
        EQ20, EQ20, EQ20, EQ20],
      "anel": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..............rJ",
        "..............JJ",
        "................", "................", "................", "................"],
      "luvas": [EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20, EQ20,
        "....UU........UU....",
        "...UUJ........JUU...",
        "..JJ............JJ..",
        EQ20, EQ20, EQ20, EQ20],
      "botas": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....UUU..UUU....",
        "....JJJ..JJJ...."],
      "manto": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "...JJJJJJJJJJ...",
        "...UU......UU...",
        "...UU......UU...",
        "...QQ......QQ...",
        "...QQ......QQ...",
        "................", "................", "................"],
      "veu": [EQ20, EQ20, EQ20,
        "......UUUUUUUU......",
        ".....UUQQQQQQUU.....",
        ".....QQQQrrQQQQ.....",
        "....QQ........QQ....",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ........QQQ...",
        "....QQ.........QQ...",
        "....QQ.........QQ...",
        "....QQ.........QQ...",
        EQ20, EQ20, EQ20, EQ20],
      "coracao": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "......JJJJ......",
        ".......rr.......",
        "................", "................", "................", "................", "................", "................"],
      "couraca": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....UUUUUUUU....",
        "....UUUUUUUU....",
        "....UUUUUUUU....",
        "....QQQQQQQQ....",
        "................",
        "................", "................", "................"],
      "escudo": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..JJJ...........",
        ".JwwJ...........",
        ".JJwJ...........",
        ".JUUJ...........",
        "..JJJ...........",
        "...J............",
        "................", "................"]
    };
    /* Armas Lua simplificadas (100exec): garra curta na mao, presas como duas adagas. */
    var LUA_WEAPONS = {
      "garra": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..............ww",
        ".............wwJ",
        "............JJr.",
        "............J...",
        "............r...",
        "................", "................", "................", "................"],
      "presas": ["................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "ww............ww",
        ".ww..........ww.",
        "..JJ........JJ..",
        "..J.........J...",
        "..r.........r...",
        "................", "................", "................", "................"]
    };

    /* Rodada 11: arte própria por item da Lua (mapas refinados
       aprovados, 16x16). Item legado sem luaArte resolve pelo nome;
       nome final ainda aguarda aprovação, então o mapa nome->arte
       acompanha o catálogo proposto. */
    var LUA_ITEM_ART = { "Garra do Vigia":"garra", "Íris do Vigia":"iris",
      "Elmo do Olho que Não Dorme":"elmo_vigia", "Anel dos Mil Olhares":"anel",
      "Luvas do Enxame":"luvas", "Botas do Passo Cego":"botas",
      "Presas da Tecelã":"presas", "Manto da Teia Carmesim":"manto",
      "Véu da Tecelã":"veu", "Coração do Golem":"coracao",
      "Couraça do Golem de Sangue":"couraca", "Escudo Crânio do Golem":"escudo" };
    function luaArteOf(it) {
      if (!it) return null;
      var k = it.luaArte || LUA_ITEM_ART[it.name];
      return k && LUA_ICONS[k] ? k : null;
    }
    function luaIconIdOf(it) { var k = luaArteOf(it); return k ? "lua:" + k : (it && it.slot); }
    /* Peça da Lua não é do Amanhecer (decisão de Christyan): não
       conta no conjunto, não rerola/sobe com Fragmentos do Amanhecer. */
    function isLuaItem(it) { return !!it && (!!it.luaOrigem || !!luaArteOf(it)); }
    var LUA_NAME_BY_ARTE = {};
    Object.keys(LUA_ITEM_ART).forEach(function (n) { LUA_NAME_BY_ARTE[LUA_ITEM_ART[n]] = n; });
    var LUA_FLAVOR = {
      garra: "A garra ainda procura o que o Vigia via.", iris: "Um olho que não pisca, pendurado no peito.",
      elmo_vigia: "Quem veste ouve a noite inteira.", anel: "Mil olhares num círculo só.",
      luvas: "Dedos demais para duas mãos.", botas: "Passos que não precisam de luz.",
      presas: "A Tecelã morde duas vezes.", manto: "Teia carmesim que não rasga.",
      veu: "O rosto fica; o resto some.", coracao: "Bate no ritmo da lua cheia de sangue.",
      couraca: "Sangue endurecido em placa.", escudo: "O crânio do Golem ainda guarda a porta." };
    var RARITY_GEM = ["#C7CDD6", "#93D69A", "#A9BCFF", "#D6ABFF", "#F2C063", "#FF5A6E"];
    /* Sistema único de ícones de interface (3.5 fatia 2): SVG
       inline próprio, grade 24, traço 1.7 arredondado,
       currentColor — mesmo peso em batalha e painéis. Ouro só
       como acento raro via .ico-gold (moeda, intenção). Ícone
       nunca carrega informação sozinho: sempre ao lado do texto.
       Marcadores ◆/◇ (raridade/objetivo) e ●/○ (nível de
       talento) são um sistema de marcas à parte, intencional. */
    var ICO_PATHS = {
      espada: '<path d="M5 19 17.5 6.5"/><path d="m14 4 6 6"/><path d="m5 15-2 4 4-2"/>',
      escudo: '<path d="M12 3l7 2.5V11c0 4.5-3 8-7 10-4-2-7-5.5-7-10V5.5z"/><path d="M12 8v6"/>',
      faisca: '<path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9z"/>',
      alerta: '<path d="M12 4 21 20H3z"/><path d="M12 10v4.5"/><path d="M12 17.2h.01"/>',
      recuar: '<path d="M9 5 4 10l5 5"/><path d="M4 10h10a6 6 0 0 1 0 12h-3"/>',
      trocar: '<path d="M4 8h13"/><path d="m13 4 4 4-4 4"/><path d="M20 16H7"/><path d="m11 12-4 4 4 4"/>',
      "chev-baixo": '<path d="m6 9 6 6 6-6"/>',
      "chev-cima": '<path d="m6 15 6-6 6 6"/>',
      "chev-dir": '<path d="m9 6 6 6-6 6"/>',
      moeda: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>',
      ancora: '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21"/><path d="M8.5 11h7"/><path d="M4 15c0 3.5 3.5 6 8 6s8-2.5 8-6"/><path d="M4 15l-1-3M4 15l3-1M20 15l1-3M20 15l-3-1"/>',
      forja: '<path d="m13.5 4.5 6 6"/><path d="m10.5 7.5 6 6-2.5 2.5-6-6z"/><path d="m9.5 14.5-6 6"/>',
      fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
      elmo: '<path d="M5 20v-6a7 7 0 0 1 14 0v6"/><path d="M5 16.5h14"/><path d="M9.5 12.5h5"/>',
      livro: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
      mochila: '<path d="M6 21V9a6 6 0 0 1 12 0v12z"/><path d="M9.5 21v-5h5v5"/><path d="M9 9.5h6"/>',
      torre: '<path d="M7 21V8M17 21V8"/><path d="M7 8V4h3v2.5h4V4h3v4"/><path d="M10 21v-4.5a2 2 0 0 1 4 0V21"/>',
      estrela: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
      pergaminho: '<path d="M8 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8"/><path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z"/><path d="M8 4v16"/>',
      ajustes: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
      ajuda: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.3 2.3c-.6.3-.9.8-.9 1.7"/><path d="M12 16.8h.01"/>',
      passo: '<path d="M15 4c-4 1-7 5-7 10l-3 6"/><path d="M15 4c1 4-1 8-5 10"/><path d="M5 20h14"/>',
      pena: '<path d="M20 4c-6 0-12 6-13 13l-2 3"/><path d="M20 4c1 6-3 12-10 13"/><path d="M7 17 17 7"/>',
      fumaca: '<path d="M4 18h13a4 4 0 0 0 0-8 6 6 0 0 0-11 2"/><path d="M3 21h18"/>',
      lamina: '<path d="M4 20 16 8"/><path d="m13 4 7 7-4 1-4-4z"/><path d="M4 20l-1 1"/>',
      gelo: '<path d="M12 3v18M5 7l14 10M19 7L5 17"/><path d="m9 5 3 3 3-3M9 19l3-3 3 3"/>',
      anel: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
      elo: '<path d="M12 3v18"/><path d="M7 8c2 2 8 2 10 0M7 16c2-2 8-2 10 0"/>',
      selo: '<circle cx="12" cy="12" r="8"/><path d="M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5z"/>'
    };
    /* Etapa 9 (só ?art=pro): glifo pixel único por função, grade
       16x16, traço de 2px, cantos retos (DESIGN.md §1.4) — a linha
       fina arredondada acima é o modelo baseline, preservado.
       Cada retângulo é [x,y,largura,altura] na grade. */
    var ICO_PIXEL = {
      espada: [[11,1,2,2],[9,3,2,2],[7,5,2,2],[5,7,2,2],[3,9,2,2],[2,12,4,2],[5,11,2,2],[1,14,2,2]],
      escudo: [[3,2,10,2],[3,4,2,6],[11,4,2,6],[5,10,2,2],[9,10,2,2],[7,12,2,2],[7,5,2,5]],
      faisca: [[7,1,2,4],[7,11,2,4],[1,7,4,2],[11,7,4,2],[5,5,2,2],[9,5,2,2],[5,9,2,2],[9,9,2,2],[7,7,2,2]],
      fogo: [[9,1,2,3],[6,3,3,4],[11,4,2,5],[4,7,3,5],[7,8,6,4],[5,12,6,3]],
      corte: [[2,3,3,2],[5,5,3,2],[8,7,3,2],[11,9,3,2],[2,8,3,2],[5,10,3,2],[8,12,3,2]],
      tempestade: [[4,2,8,3],[3,4,10,3],[9,7,4,3],[6,10,4,3],[5,13,3,3]],
      cura: [[7,3,2,10],[3,7,10,2]],
      postura: [[7,2,2,9],[4,11,8,2],[3,13,10,2]],
      pocao: [[6,2,4,2],[7,4,2,2],[5,6,6,2],[4,8,8,5],[6,13,4,1]],
      essencia: [[7,2,2,3],[5,5,6,2],[4,7,8,4],[6,11,4,3]],
      elixir: [[6,1,4,2],[6,3,4,9],[4,12,8,2],[7,5,2,2]],
      fugir: [[9,3,2,10],[3,7,7,2],[5,5,2,2],[5,9,2,2]],
      poder: [[7,1,2,8],[4,9,8,2],[7,11,2,3]],
      vital: [[3,4,4,3],[9,4,4,3],[3,6,10,3],[5,9,6,2],[7,11,2,3]],
      arcano: [[6,2,4,2],[4,4,8,2],[4,10,8,2],[6,12,4,2],[3,6,2,4],[11,6,2,4],[7,7,2,2]],
      guarda: [[4,2,8,2],[4,4,2,6],[10,4,2,6],[6,10,4,2],[7,12,2,2],[7,6,2,2]],
      moeda: [[5,2,6,2],[3,4,2,8],[11,4,2,8],[5,12,6,2],[7,6,2,4]],
      fechar: [[3,3,3,3],[10,3,3,3],[6,6,4,4],[3,10,3,3],[10,10,3,3]],
      "chev-dir": [[5,3,3,3],[8,6,3,4],[5,10,3,3]],
      "chev-baixo": [[3,5,3,3],[6,8,4,3],[10,5,3,3]],
      "chev-cima": [[3,8,3,3],[6,5,4,3],[10,8,3,3]],
      menu: [[3,3,10,2],[3,7,10,2],[3,11,10,2]],
      mapa: [[2,3,12,2],[2,11,12,2],[2,5,2,6],[12,5,2,6],[6,5,1,6],[10,5,1,6],[7,7,2,2]],
      mochila: [[6,1,4,2],[4,3,8,2],[3,5,2,9],[11,5,2,9],[3,12,10,2],[6,8,4,2],[6,10,2,2],[8,10,2,2]],
      expandir: [[2,2,5,2],[2,2,2,5],[9,2,5,2],[12,2,2,5],[2,12,2,2],[2,12,5,2],[9,12,5,2],[12,9,2,5]],
      dado: [[3,3,10,2],[3,11,10,2],[3,5,2,6],[11,5,2,6],[5,5,2,2],[9,9,2,2],[7,7,2,2]],
      ajustes: [[2,4,7,2],[11,3,3,4],[2,10,3,2],[7,9,3,4],[12,10,2,2]],
      ajuda: [[5,3,6,2],[9,5,2,3],[6,8,4,2],[7,10,2,2],[7,13,2,2]],
      livro: [[4,2,9,2],[4,4,2,10],[6,12,7,2],[11,4,2,8]],
      pergaminho: [[4,3,9,2],[4,11,9,2],[4,5,2,6],[11,5,2,6],[6,7,5,2]],
      torre: [[3,3,3,3],[10,3,3,3],[3,6,10,2],[4,8,2,6],[10,8,2,6],[7,11,2,3]],
      estrela: [[7,2,2,4],[3,6,10,2],[5,8,2,4],[9,8,2,4],[7,6,2,4]],
      ancora: [[6,2,4,2],[7,4,2,8],[4,6,8,2],[3,10,2,3],[11,10,2,3],[5,13,6,2]],
      forja: [[9,2,5,4],[7,5,3,3],[4,9,3,3],[2,12,3,3]],
      elmo: [[7,1,2,3],[4,4,8,2],[3,6,10,3],[3,9,3,4],[10,9,3,4],[7,9,2,4]],
      alerta: [[7,2,2,3],[5,5,6,2],[3,9,10,4],[7,7,2,3],[7,11,2,2]],
      recuar: [[6,3,3,3],[3,6,3,4],[6,10,3,3],[9,7,5,2]],
      trocar: [[3,4,9,2],[10,2,3,3],[10,6,3,3],[4,11,9,2],[3,9,3,3],[3,13,3,3]],
      passo: [[9,1,3,3],[6,4,3,3],[4,7,3,3],[2,10,3,3],[2,13,12,2]],
      pena: [[10,1,4,3],[7,4,4,3],[4,7,4,3],[2,11,3,3],[1,14,2,2]],
      fumaca: [[5,4,8,3],[3,7,12,3],[2,11,13,3],[2,14,13,2]],
      lamina: [[11,1,4,4],[8,5,3,3],[5,8,3,3],[2,11,3,3],[1,14,2,2]],
      gelo: [[7,1,2,14],[2,4,12,2],[2,10,12,2],[4,2,2,2],[10,12,2,2]],
      anel: [[5,2,6,2],[3,4,2,8],[11,4,2,8],[5,12,6,2],[7,7,2,2]],
      elo: [[7,1,2,14],[4,4,8,2],[4,10,8,2]],
      selo: [[5,2,6,2],[3,4,2,8],[11,4,2,8],[5,12,6,2],[7,5,2,6],[5,7,6,2]]
    };
    function icoPixelSvg(name, cls) {
      var rects = ICO_PIXEL[name];
      if (!rects) return null;
      return '<svg class="ico ico-pixel' + (cls ? " " + cls : "") +
        '" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
        rects.map(function (r) {
          return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] +
            '" height="' + r[3] + '"/>';
        }).join("") + "</svg>";
    }
    /* Ícone que só existe na camada pro (baseline byte a byte). */
    function icoPro(name, cls) {
      return (typeof artMode !== "undefined" && artMode === "pro")
        ? icoSvg(name, cls) : "";
    }
    function icoSvg(name, cls) {
      if (typeof artMode !== "undefined" && artMode === "pro") {
        var px = icoPixelSvg(name, cls);
        if (px) return px;
      }
      return '<svg class="ico' + (cls ? " " + cls : "") +
        '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ' +
        'aria-hidden="true">' + (ICO_PATHS[name] || "") + "</svg>";
    }

    /* Texto de sabor por slot (lore, não mecânica): o efeito real
       continua sendo os atributos + bônus do conjunto. */
    var SLOT_FLAVOR = {
      espada: "A lâmina guarda o primeiro clarão do amanhecer.",
      armadura: "Placas temperadas na forja de Pedraverde.",
      elmo: "A pluma vermelha, marca dos cavaleiros da vila.",
      botas: "Feitas para a estrada de terra e a grama alta.",
      luvas: "Couro e aço para segurar a lâmina sem tremer.",
      escudo: "O brasão gasto de Aldenor ainda brilha.",
      amuleto: "Pulsa com luz morna, como o da Cripta.",
      anel: "Um círculo de ouro gasto, quente ao toque."
    };

    var ENEMIES = {
      slime:    { name: "Slime Verde",        sprite: SLIME,    pal: null,       hp: 14, atk: 4,  def: 0, xp: 9,   gold: 7 },
      goblin:   { name: "Goblin Saqueador",   sprite: GOBLIN,   pal: null,       hp: 20, atk: 6,  def: 1, xp: 15,  gold: 13 },
      skeleton: { name: "Esqueleto Errante",  sprite: SKELETON, pal: null,       hp: 26, atk: 8,  def: 2, xp: 24,  gold: 19 },
      wolf:     { name: "Lobo Cinzento",      sprite: WOLF,     pal: null,       hp: 22, atk: 7,  def: 1, xp: 18,  gold: 10 },
      bat:      { name: "Morcego da Cripta",  sprite: BAT,      pal: null,       hp: 16, atk: 6,  def: 0, xp: 14,  gold: 9 },
      spider:   { name: "Aranha Tecelã",      sprite: SPIDER,   pal: null,       hp: 24, atk: 8,  def: 1, xp: 21,  gold: 14 },
      golem:    { name: "Golem de Pedra",     sprite: GOLEM,    pal: null,       hp: 40, atk: 9,  def: 4, xp: 34,  gold: 26 },
      king:     { name: "Rei Esqueleto",      sprite: KING,     pal: null,       hp: 58, atk: 10, def: 2, xp: 75,  gold: 90 },
      dragon:   { name: "Malachar, o Dragão Negro", sprite: DRAGON, pal: DRAGON_PAL, hp: 92, atk: 12, def: 3, xp: 120, gold: 250 },
      /* Lua Sangrenta: comum do evento, só aparece na noite da lua
         fora do refúgio. Ficha entre lobo e esqueleto: a estreia é
         na segunda noite, com o herói ainda fraco — ameaça legível,
         não parede. XP/ouro acima da noite comum pagam o risco. */
      enxame_olhos: { name: "Enxame de Olhos", sprite: ENXAME_OLHOS, pal: null, hp: 24, atk: 7, def: 1, xp: 26, gold: 16 },
      /* Elites do evento (ficha já é de elite; o selo visual vem de
         elite:true) e o boss opcional de 3 fases. Estreia na segunda
         noite: vencíveis com custo, fuga do Golem permitida. */
      vigia_carmesim: { name: "Vigia Carmesim", sprite: VIGIA_CARMESIM, pal: null, hp: 34, atk: 9, def: 2, xp: 44, gold: 30, elite: true },
      tecela_carmesim: { name: "Tecelã Carmesim", sprite: TECELA_CARMESIM, pal: null, hp: 30, atk: 8, def: 1, xp: 38, gold: 26, elite: true },
      golem_sangue: { name: "Golem de Sangue", sprite: GOLEM_SANGUE_1, pal: null, hp: 50, atk: 8, def: 2, xp: 90, gold: 110 },
      /* Expansão 08: só na chuva, margem do lago fora da rota. */
      caramujo_de_bronze: { name: "Caramujo de Bronze", sprite: CARAMUJO_SPR, pal: null, hp: 30, atk: 7, def: 3, xp: 22, gold: 18 },
      besouro_de_ambar: { name: "Besouro de Âmbar", sprite: BESOURO_SPR, pal: null, hp: 34, atk: 8, def: 4, xp: 26, gold: 20 },
      gaviao_do_meio_dia: { name: "Gavião do Meio-Dia", sprite: GAVIAO_SPR, pal: null, hp: 28, atk: 9, def: 2, xp: 28, gold: 18 },
      ra_de_vidro: { name: "Rã de Vidro", sprite: RA_SPR, pal: null, hp: 26, atk: 8, def: 2, xp: 24, gold: 16 },
      cao_de_cerracao: { name: "Cão de Cerração", sprite: CAO_SPR, pal: null, hp: 36, atk: 10, def: 3, xp: 34, gold: 22 },
      mariposa_do_farol: { name: "Mariposa do Farol", sprite: MARIPOSA_SPR, pal: null, hp: 30, atk: 9, def: 2, xp: 32, gold: 20 },
      caranguejo_para_raios: { name: "Caranguejo Para-Raios", sprite: CARANGUEJO_SPR, pal: null, hp: 40, atk: 10, def: 5, xp: 36, gold: 24 },
      raia_de_vendaval: { name: "Raia de Vendaval", sprite: RAIA_SPR, pal: null, hp: 34, atk: 9, def: 3, xp: 34, gold: 22 },
      lobo_de_geada: { name: "Lobo de Geada", sprite: LOBO_GEADA_SPR, pal: null, hp: 38, atk: 10, def: 3, xp: 36, gold: 20 },
      ibex_de_cristal: { name: "Íbex de Cristal", sprite: IBEX_SPR, pal: null, hp: 42, atk: 9, def: 4, xp: 38, gold: 24 },
      salamandra_de_fuligem: { name: "Salamandra de Fuligem", sprite: SALAMANDRA_FULIGEM_SPR, pal: null, hp: 40, atk: 10, def: 4, xp: 38, gold: 24 },
      corvo_da_forja: { name: "Corvo da Forja", sprite: CORVO_SPR, pal: null, hp: 32, atk: 9, def: 3, xp: 36, gold: 22 }
    };
    PAL.V = "#8b95a5";
    /* Fase 3: tons extras de sombreamento dos sprites novos */
    PAL.E = "#E07B39"; PAL.I = "#B9D6E8"; PAL.J = "#101820";
    PAL.M = "#6B8A63"; PAL.Q = "#4A3A63"; PAL.T = "#2E7D8A";
    PAL.X = "#C9BFA5"; PAL.Z = "#5E2A2E";

