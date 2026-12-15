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
      "....HHHHHHHH....",
      "...BBBBBBBBBB...",
      "..SBBLLCCLLBB...",
      "...BBLLCCLLBBS..",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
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
      "....HHHHHHHH....",
      "...BBBBBBBBBB...",
      "...BBLLCCLLBBS..",
      "..SBBLLCCLLBB...",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      "....DDDDDDDD....",
      ".....DDDDDD.....",
      "....FFFF.FFFF..."
    ];
    var KNIGHT_SIDE_B = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "...BBBLLBBBBS...",
      "..SBBBLLBBBB.C..",
      "..SBBBLLBBBBCLLL",
      "...BBBBBBBBB....",
      "....FFFFFFFF....",
      "...DDD....DDD...",
      "..FFFF....FFFF.."
    ];
    var KNIGHT_SIDE_C = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBB.C..",
      "..SBBBLLBBBBCLLL",
      "...BBBBBBBBB....",
      "....FFFFFFFF....",
      ".....DDDDDD.....",
      "....FFFF.FFFF..."
    ];
    var KNIGHT_ATK = [
      "......PPPP...C..",
      ".....PPPPPP..CL.",
      "....HHHHHHHH.CL.",
      "...HHHHHHHHHHCL.",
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
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSSSSSSKS....",
      "....SSSSSSS.....",
      "...BBBBBBBBB....",
      "..SBBBLLBBBBS...",
      "..SBBBLLBBBB.EE.",
      "..SBBBLLBBBBECCE",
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
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSSSSSSKS....",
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
        torso[2][13] = "."; torso[3][13] = ".";
        torso[3][14] = "."; torso[3][15] = ".";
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
        /* espada do mapa base acompanhando o braço da frente */
        var sx = 12 + Math.round(pose.aR * 0.5);
        map[10][sx + 1] = "C"; map[11][sx] = "C";
        map[11][sx + 1] = "L"; map[11][sx + 2] = "L";
        if (sx + 3 < 16) map[11][sx + 3] = "L";
      }
      hit = map.map(function (r) { return r.join(""); });
      walkPoseCache[k] = hit;
      return hit;
    }
    /* Índice da pose no relógio visual: 8 poses em ~468 ms
       (tick a 60/s; 28 ticks por ciclo). */
    function walkPoseIndex(t) { return Math.floor(t / 3.5) % 8; }
    try {
      window.AldenorWalkCycle = { poses: WALK_POSES, map: walkPoseMap };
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
      "................................",
      "........HH............HH........",
      ".......HHH............HHH.......",
      "......HHHDDDDDDDDDDDDDDHHH......",
      ".....QQDDDDDDDDDDDDDDDDDDQQ.....",
      "....QQQQDDDDDDDDDDDDDDDDQQQQ....",
      "...QQQQQDDDDDDDDDDDDDDDDQQQQQ...",
      "..QQQQQQDDDRRDDDDDDRRDDDQQQQQQ..",
      ".QQQQQQQDDKDDDDDDDDKDDDQQQQQQQ..",
      ".QQQQQQ.DDDDDDDDDDDDDD.QQQQQQ...",
      "..QQQQ...DWWDDDDDDWWD...QQQQ....",
      "...QQ.....DDDDDDDDDD.....QQ.....",
      ".........DDDCCCCCCDDD...........",
      "........DDDDCCCCCCDDDD.....ZZ...",
      ".......DDDDDDCCCCDDDDDD...ZZZZ..",
      ".......DDDDDCCCCCCDDDDD..ZZZZ...",
      ".......DDDDDDCCCCDDDDDD...ZZ....",
      "........DDDCCCCCCDDD............",
      ".......HHHHH....HHHHH...........",
      "................................"
    ];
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
      ]
    };
    var RARITY_GEM = ["#C7CDD6", "#93D69A", "#A9BCFF", "#D6ABFF", "#F2C063"];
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
      ajuda: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.3 2.3c-.6.3-.9.8-.9 1.7"/><path d="M12 16.8h.01"/>'
    };
    function icoSvg(name, cls) {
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
      dragon:   { name: "Malachar, o Dragão Negro", sprite: DRAGON, pal: DRAGON_PAL, hp: 92, atk: 12, def: 3, xp: 120, gold: 250 }
    };
    PAL.V = "#8b95a5";
    /* Fase 3: tons extras de sombreamento dos sprites novos */
    PAL.E = "#E07B39"; PAL.I = "#B9D6E8"; PAL.J = "#101820";
    PAL.M = "#6B8A63"; PAL.Q = "#4A3A63"; PAL.T = "#2E7D8A";
    PAL.X = "#C9BFA5"; PAL.Z = "#5E2A2E";

