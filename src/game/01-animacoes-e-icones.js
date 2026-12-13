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
      "........HH..........HH..........",
      ".QQ....HHH........HHH......QQ...",
      ".QQQQ...HHHHHHHHHHHH....QQQQ....",
      "..QQQQ..DDDDDDDDDDDD...QQQQ.....",
      "...QQQQ.DDDDDDDDDDDD..QQQQ......",
      "....QQQ.DDRRDDDDRRDD.QQQ........",
      ".........DDKDDDDDDKDD...........",
      ".........DWWDDDDDDWWD...........",
      "..........DDDDDDDDDD............",
      ".........DDDCCCCCCDDD...........",
      "........DDDDCCDDCCDDDD..........",
      ".......DDDDDCCCCCCDDDDD.........",
      ".......DDDD.CCDDCC.DDDD..ZZ.....",
      "......DDDDD.CCCCCC.DDDDD.ZZZ....",
      "......DDDD..CCCCCC..DDDD.ZZZ....",
      ".........DDDCCCCCCDDD....ZZ.....",
      ".........DDDDDDDDDDDD....Z......",
      "........DDDDD..DDDDD............",
      ".......HHHHH....HHHHH..........."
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

