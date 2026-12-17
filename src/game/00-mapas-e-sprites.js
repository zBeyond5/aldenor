
    "use strict";
    /* ============================================================
       ALDENOR — A Lâmina do Amanhecer
       RPG pixel art: exploração em grade + batalhas por turno.
       Todo o estado vive em memória durante a sessão.
       ============================================================ */

    var TILE = 16, COLS = 30, ROWS = 20;

    var MAP = [
      "TTTTTTTTTTTTCCCCCCCCCTTTTTTTTT",
      "TTTTTTTTTTTTC......CCTTTTTTTTT",
      "TTTTTTTTTTTTCCCGGCCCTTTTTTTTTT",
      "TTTTTTTTT.....##.....TTTTTTTTT",
      "TTTTTT........##........TTTTTT",
      "TTTTTffff.....##.....ffffTTTTT",
      "TTTTffffff....##....ffffffTTTT",
      "TTTfffffff....##....fffffffTTT",
      "TTTfffffff....##.....TTTTTTTTT",
      "TT...fff......##..........TTTT",
      "TT............##....WWWWTTTTTT",
      "TT............##....WWWWWWTTTT",
      "TT..################..WWWWTTTT",
      "TT..#..............#..WWWWTTTT",
      "TT..#..............#....TTTTTT",
      "TT..#....#####.....#....TTTTTT",
      "TT..######...#..........TTTTTT",
      "TT..######...#..........TTTTTT",
      "TTTTT#TTTT...#....TTTTTTTTTTTT",
      "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT"
    ];

    /* ---------- Sprites (mapas de pixels) ---------- */
    /* Paleta dos sprites alinhada à direção de arte da Etapa 4b:
       ardósia #364B5B (armadura), vermelho #8D4145 (pluma), roxo
       #69547C (túnicas), sálvia #93A478 (slime), verde #557653
       (goblin), pergaminho #E9D9B6 (detalhes claros). */
    var PAL = {
      H:"#d9e0ea", P:"#8D4145", S:"#f2c894", K:"#17212B", B:"#364B5B",
      D:"#364B5B", F:"#2a2118", A:"#8a5a2b", U:"#69547C", G:"#93A478",
      W:"#E9D9B6", R:"#e33f2e", Y:"#E9D9B6", O:"#557653", N:"#7a4a21",
      V:"#7C8B99", C:"#C9A66B", L:"#A9BCC7", Q:"#4A3A63", X:"#8A7A5C"
    };

    /* Fase 2 (slice Pedraverde): Kael, Eldrin e Borin redesenhados
       no mesmo tile de 16px — contorno, sombreamento e um detalhe
       de leitura por personagem (pluma/emblema, barba/cajado,
       avental/martelo). */
    var KNIGHT_DOWN = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHSSSSSSHH...",
      "...HSSSSSSSSH...",
      "...HSKSSSSKSH...",
      "....SSSSSSSS....",
      "...BBBBBBBBBB...",
      "..SBBLLCCLLBBS..",
      "..SBBLLCCLLBBS..",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "...FFFF..FFFF..."
    ];
    var KNIGHT_UP = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "...HHHHHHHHHH...",
      "....HHHHHHHH....",
      "...BBBBBBBBBB...",
      "..SBBLLCCLLBBS..",
      "..SBBLLCCLLBBS..",
      "...BBBBBBBBBB...",
      "....FFFFFFFF....",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...FFFF..FFFF..."
    ];
    var KNIGHT_SIDE = [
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
      "....DDD.DDD.....",
      "...FFFF.FFFF...."
    ];
    var VILLAGER = [
      "................",
      ".....AAAAAA.....",
      "....AAAAAAAA....",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      ".....SSSSSS.....",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...SUUUUUUUUS...",
      "...SUUFFFFUUS...",
      "....UUUUUUUU....",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...FFFF..FFFF..."
    ];
    var ELDER = [
      "................",
      ".....WWWWWW.....",
      "....WWWWWWWW....",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      "....WWSSSSWW....",
      ".....WWWWWW.....",
      "....UUUUUUUU..N.",
      "...UUUCCCCUUU.N.",
      "...SUUUUUUUUS.N.",
      "...SUUUUUUUUS.N.",
      "....UUUUUUUU..N.",
      "....UUUUUUUU..N.",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...FFFF..FFFF..."
    ];
    var BORIN = [
      "................",
      "....SSSSSSSS....",
      "...SSSSSSSSSS...",
      "...SSSSSSSSSS...",
      "...SKSSSSSSKS...",
      "....NNNNNNNN....",
      "...NNNNNNNNNN...",
      "..AAAAAAAAAAAA..",
      "..SAFFFFFFFFAS..",
      "..SAFFFFFFFFASV.",
      "..SAFFFFFFFFASV.",
      "...AFFFFFFFFA.N.",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "....DDD..DDD....",
      "...FFFF..FFFF..."
    ];
    var SLIME = [
      "................",
      "................",
      "................",
      "................",
      "......GGGG......",
      "....GGGGGGGG....",
      "...GGWWGGGGGG...",
      "..GWWGGGGGGGGG..",
      "..GGGGGGGGGGGG..",
      ".GGGGKGGGGKGGGG.",
      ".GGPGGGGGGGPGGG.",
      ".GGGGGGKKGGGGGG.",
      "GGGGGGGGGGGGGGGG",
      "GGMGGGGGGGGGGMGG",
      ".MMMMMMMMMMMMMM.",
      "................"
    ];
    /* Enxame de Olhos (Lua Sangrenta, sprite aprovado como conceito
       em 2026-12-15; desenho por código no padrão 16×16 do jogo):
       massa negra coberta de olhos de osso e íris carmesim, sangue
       escorrendo embaixo. Família amorfo: onda interna e piscadas
       fora de sincronia vêm da articulação existente. */
    var ENXAME_OLHOS = [
      "................",
      ".....KKKKKK.....",
      "...KKKKKKKKKK...",
      "..KKWWKKKKKKKK..",
      ".KKWRRWKKKWWKKK.",
      ".KKKRRKKKKWRRWK.",
      "KKKKKKKKKKKRRKKK",
      "KKWWKKKKKKKKKKKK",
      "KWRRWKKKKWWKKKKK",
      "KKRRKKKKKWRRWKKK",
      "KKKKKKKKKKRRKKKK",
      ".KKKKWWKKKKKKKK.",
      ".KKKKWRRWKKZKKK.",
      "..KKKKRRKKZZKK..",
      "...KKKKKKKKKK...",
      "....Z..KK..Z...."
    ];
    var GOBLIN = [
      "................",
      "..O..........O..",
      ".OOO........OOO.",
      "..OOOOOOOOOOOO..",
      "...OOOOOOOOOO...",
      "...OKOOOOOOKO...",
      "....OOOMMOOO....",
      "....OWKWWKWO....",
      ".....OOOOOO.....",
      "....NNNNNNNN....",
      "..O.NNCCCCNN.O..",
      "..O.NNNNNNNN.V..",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "...FFFF..FFFF...",
      "...FFFF..FFFF..."
    ];
    var SKELETON = [
      "................",
      ".....WWWWWW.....",
      "....WWWWWWWW....",
      "....WKKWWKKW....",
      "....WWWWWWWW....",
      ".....WKWKWK.....",
      "......WWWW......",
      "....WWWWWWWW....",
      "..W.WXWWWWXW.W..",
      "..W.WWWWWWWW.V..",
      "..W.WXWWWWXW.V..",
      "....WWWWWWWW.V..",
      "....WWW..WWW....",
      "....WWW..WWW....",
      "...WWWW..WWWW...",
      "...WWWW..WWWW..."
    ];
    var DRAGON = [
      "QQ............................QQ",
      "QQQQ........................QQQQ",
      ".QQQQQ....................QQQQQ.",
      "..QQQQQ.HH............HH.QQQQQ..",
      "...QQQQHHH............HHHQQQQ...",
      "....QQQHHDDDDDDDDDDDDDDHHQQQ....",
      ".....QQDDDDDDDDDDDDDDDDDDQQ.....",
      "......QDDDDDDDDDDDDDDDDDDQ......",
      ".......DDDRRDDDDDDRRDDDDD.......",
      "........DDKDDDDDDDDKDDD.........",
      "........DDDDDDDDDDDDDD..........",
      ".........DWWDDDDDDWWD...........",
      "..........DDDDDDDDDD............",
      ".........DDDCCCCCCDDD...........",
      "........DDDDCCCCCCDDDD.....ZZ...",
      ".......DDDDDDCCCCDDDDDD...ZZZZ..",
      ".......DDDDDCCCCCCDDDDD..ZZZZ...",
      ".......DDDDDDCCCCDDDDDD...ZZ....",
      "........DDDCCCCCCDDD............",
      ".......HHHHH....HHHHH..........."
    ];
    var DRAGON_PAL = { D:"#2E3D4D", H:"#E9D9B6", R:"#ff5340", K:"#101820", W:"#E9D9B6", B:"#C9A66B", F:"#E9D9B6", Q:"#4A3A63", C:"#C9A66B", Z:"#5E2A2E", E:"#E07B39" };

    /* ---------- Mundo: casas, NPCs, baú ---------- */
    var HOUSES = [
      { x: 6,  y: 13, roof: "#8D4145", shop: false },
      { x: 11, y: 13, roof: "#69547C", shop: false },
      { x: 15, y: 15, roof: "#5a4632", shop: true }
    ];
    var NPCS = [
      { id: "anciao", name: "Ancião Eldrin",      x: 11, y: 16, hair: "#e8e8e8", tunic: "#69547C", elder: true },
      { id: "lia",    name: "Lia, a aldeã",       x: 9,  y: 14, hair: "#a05a2c", tunic: "#8D4145", elder: false },
      { id: "mira",   name: "Mira, a curandeira", x: 14, y: 17, hair: "#364B5B", tunic: "#557653", elder: false },
      { id: "borin",  name: "Borin, o ferreiro",  x: 16, y: 17, hair: "#4a3421", tunic: "#8a5a2b", elder: false }
    ];
    var CHEST = { x: 20, y: 14 };

    /* ---------- Atualização 2.0: Cripta Sombria (segundo mapa) ---------- */
    var MAP2 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CccccccccccccccccccccccccccccC",
      "CccccccCcccccccccccccCcccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccccccccCccccccccCccccccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccCccccccccccccccccccccccCccC",
      "CccccccccccccccccccccccccccccC",
      "CcccccccccccCccccCcccccccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccccCccccccccccccccccccCccccC",
      "CccccccccccccccccccccccccccccC",
      "CccccccccCccccccccCccccccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccCccccccccccccccccccccccCccC",
      "CccccccccccccccccccccccccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccccccccccccccccccccccccccccC",
      "CccccccccccccccXcccccccccccccC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var CRYPT_DOOR = { x: 24, y: 9 };           // mausoléu no mapa da vila
    var KING_POS = { x: 15, y: 3 };             // mini-chefe da cripta
    var CRYPT_CHEST = { x: 15, y: 2 };          // baú atrás do Rei Esqueleto
    var MUSHROOMS = [ { x: 7, y: 6 }, { x: 24, y: 6 }, { x: 6, y: 8 } ];

    /* ---------- Capítulo II · Fase 3: Costa do Naufrágio ----------
       Terceiro mapa (30x20, mesma grade): estrada e entrada a oeste,
       acampamento seguro ao sul, praia dos destroços e ruínas
       submersas no centro, caminho e topo do Farol Partido a leste.
       Tiles: s areia seca, d areia úmida, p tábuas de naufrágio,
       r pedra molhada de passagem, W mar, C pedra/casco (sólido),
       # estrada, V portal de volta a Pedraverde. Encontros são
       pontos fixos (entidades), não encontros aleatórios. */
    var COSTA_MAP_ID = "costa_do_naufragio";
    var MAP3 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CWWWWWWWWCCrrrrWrrrCCrrrrrrrrC",
      "CWWWWWWWWCCrWrrrrWrrCCrrWrrrrC",
      "CWWWWWWWWCCrrWrrWrrrCCrrrrWrrC",
      "CWWWWWWWWCCrrrWrrrrrCCrWrrrrrC",
      "CWWWWWWWWCCrWrrrWrrrCCrrrrrWrC",
      "CWWWWWWWWCCrrrrWrrrrCCrrrrrrrC",
      "CWWWWWWWWCCCCCpCCCCCCCCCCCCCCC",
      "C####sssssCssssssssCCrrrrrrrrC",
      "C####sssssCssddsssdsspprrrrrrC",
      "C####ssssspsddsssdssppprrrrrrC",
      "C####sssssCssddsssdsspprrrrrrC",
      "C####sssssCssssssssCCrrrrrrrrC",
      "CpppppppppCWWWWWWWWWCCrrrrrrCC",
      "CpssssssspCWWWWWWWWWCCrrrrrrCC",
      "CpssssssspCWWWWWWWWWCCrrrrrrCC",
      "CpssssssspCWWWWWWWWWCCrrrrrrCC",
      "CpssssssspCWWWWWWWWWCCrrrrrrCC",
      "CpVsssssspCWWWWWWWWWCCrrrrrrCC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var COSTA_NPCS = [
      { id: "maren", name: "Maren, a faroleira", x: 24, y: 14, hair: "#2E7D8A", tunic: "#294C60", elder: false },
      { id: "tomas", name: "Tomas, o sucateiro", x: 4, y: 15, hair: "#61493A", tunic: "#8A6F42", elder: false },
      { id: "lucia", name: "Irmã Lúcia", x: 7, y: 15, hair: "#E9D9B6", tunic: "#E4D6B2", elder: false }
    ];
    /* Pontos de interação fixos da Costa (objetivos, baú, escada). */
    var COSTA_POINTS = {
      placa:        { x: 3,  y: 9,  label: "placa da estrada" },
      bau_casco:    { x: 13, y: 9,  label: "baú do casco" },
      escada:       { x: 27, y: 8,  label: "escada do Farol Partido" },
      retorno_topo: { x: 27, y: 6,  label: "escada de descida" },
      ponte:        { x: 20, y: 10, label: "boca da ponte" },
      poleiro:      { x: 26, y: 9,  label: "poleiro da Harpia" },
      gelo:         { x: 24, y: 9,  label: "crosta de gelo" },
      cofre:        { x: 22, y: 16, label: "cofre retido" },
      abrigo:       { x: 26, y: 16, label: "abrigo dos feridos" }
    };
    /* ---------- Capítulo II · Minas de Brasa + Coração da Mina ----------
       Quarto e quinto mapas (30x20). Minas: entrada e acampamento a
       oeste, galeria da fumaça, pátio das forjas e portão a leste.
       Coração: 10 salas — rota 01→02→03→05→06→07→08→09→10 com o
       ramal 03↔04 do baú e descansos nas salas 06 e 09.
       Tiles: m piso de cinza, n trilhos, u fumaça (visual, andável),
       F fornalha e o escória incandescente (sólidos), C parede de
       carvão, P portal, D portão fechado (interagir). Encontros são
       pontos fixos nas passagens, como na Costa. */
    var MINAS_MAP_ID = "minas_de_brasa";
    var CORACAO_MAP_ID = "coracao_da_mina";
    var MAP4 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CmmmmmmmCmmmmmmmCmmmmmmCmmmmmC",
      "CmmmmommCmmmmmmmCmmmmmmCmmmmmC",
      "CPmmmmmmCmmmmmmmCmmmmmmCmmmmmC",
      "CmmmmmmmCmumummmCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmmmumCmmmmmmCmmmmmC",
      "CmnnnnnnDnnnnnnnnnnnnnnnnnnnDC",
      "CmmmmmmmCmmummmmCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmmummCmmmmmmCmmmmmC",
      "CPmmmmmmCmummmmmCmFmmFmCmmmmmC",
      "CmmmmmmmCmmommmmCmmmmmmCmFmmmC",
      "CmmmmmmmCmmmmmumCmmmmmmCmmmmmC",
      "CCCCmCCCCmmmmmmmCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmummmCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmmmmmCmFmmFmCmmmFmC",
      "CmmmmmmmCmmmmommCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmmmmmCmmmommCmmommC",
      "CmmmmmmmCmmmmmmmCmmmmmmCmmmmmC",
      "CmmmmmmmCmmmmmmmCmmmmmmCmmmmmC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var MAP5 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CmFmmmmmFmCmmmmmmmCmFmmmCmmmmC",
      "CmmmmmmmmmCmmmmmmmCmmmmmCmmmmC",
      "CnnnnnnnnnnnnnnnnnnnnnnnnnnnnC",
      "CmmmommmmmCmmmmummCmmmmmCmmmmC",
      "CmmmmmmmmmCmmmmmmmCmmmFmCmmomC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCmCCC",
      "CCCCCCCCCCCCCmmmmmCCCCCCCmmmmC",
      "CCCCCCCCCCCCCmmmmmCCCCCCCommmC",
      "CCCCCCCCCCCCCmmmmmCCCCCCCmmmmC",
      "CCCCCCCCCCCCCmmmmmCCCCCCCmFmmC",
      "CCCCCCCCCCCCCmmmmmCCCCCCCmmmmC",
      "CCCCCCCCCCCCCmCCCCCCCCCCmCCC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CmmmmmCmommmCmmmmmCmmmmmCmmmmC",
      "CnnnnnDnnnnnnnnnnnnnnnnnnnnnnC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CPmmmmCmmmmmCmmmmmCmommmCmmmmC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var MINAS_NPCS = [
      { id: "brann", name: "Brann, o mineiro", x: 3, y: 15, hair: "#322e32", tunic: "#d66d33", elder: false }
    ];
    var MINAS_POINTS = {
      placa_resgate: { x: 6,  y: 3,  label: "placa de resgate", map: MINAS_MAP_ID },
      maca_acampamento: { x: 5, y: 15, label: "maca de resgate", map: MINAS_MAP_ID },
      voz_da_forja:  { x: 19, y: 3,  label: "parede quente da Voz da Forja", map: MINAS_MAP_ID },
      boca_do_poco:  { x: 3,  y: 14, label: "boca do poço", map: CORACAO_MAP_ID },
      placa_guincho: { x: 14, y: 14, label: "placa do guincho", map: CORACAO_MAP_ID },
      bau_capataz:   { x: 15, y: 8,  label: "baú do capataz", map: CORACAO_MAP_ID },
      maca_06:       { x: 27, y: 17, label: "maca da enfermaria", map: CORACAO_MAP_ID },
      maca_09:       { x: 12, y: 2,  label: "maca da antecâmara", map: CORACAO_MAP_ID },
      bigorna:       { x: 16, y: 2,  label: "bigorna rachada", map: CORACAO_MAP_ID }
    };
    var HARPIA = [
      ".....NNNNNN.....",
      "....NNNNNNNN....",
      "....NSSSSSSN....",
      "....SKSSSSKS....",
      ".....SSSSSS.....",
      "TT....SSSS....TT",
      "TTT..TTTTTT..TTT",
      "TTTTTTTTTTTTTTTT",
      ".TT.TTTTTTTT.TT.",
      "..T.TTTTTTTT.T..",
      "...TTTTTTTTTT...",
      "....TTTTTTTT....",
      ".....TT..TT.....",
      ".....TT..TT.....",
      "....KKK..KKK....",
      "................"
    ];
    var ARQUEIRO = [
      "................",
      ".....NNNN.......",
      "....NNNNNN......",
      "....SSSSSS......",
      "....SKSSKS......",
      ".....SSSS.......",
      "....OOOOOO..NN..",
      "...OOOOOOOO.NN..",
      "...SOOOOOOOS.N..".replace(" ", "O"),
      "...SOFFFFOS.N...",
      "....OOOOOO..NN..",
      "....OOOOOO......",
      "....DDD.DDD.....",
      "....DDD.DDD.....",
      "...FFFF.FFFF....",
      "................"
    ];
    var CARANGUEJO = [
      "................",
      "EEE..........EEE",
      "EEEE........EEEE",
      "EEE.E..K..K.EEE.",
      ".EEEE..K..K.EEEE",
      "..EEEEEEEEEEEE..",
      ".EEEEEEEEEEEEEE.",
      ".EEKEEEEEEEEKEE.",
      "..EEEEEEEEEEEE..",
      ".EE.EEEEEEEE.EE.",
      "EE..EEEEEEEE..EE",
      "E....EE..EE....E",
      "................",
      "................",
      "................",
      "................"
    ];
    var RAINHA = [
      ".C...C....C...C.",
      ".CC..CC..CC..CC.",
      "..CCCCCCCCCCCC..",
      "...NNNNNNNNNN...",
      "..NNSSSSSSSSNN..",
      "..NSKSSSSSSKSN..",
      "U....SSYYSS....U",
      "UU....SSSS....UU",
      "UUU.TTTTTTTT.UUU",
      "UTUTTTTTTTTTTUTU",
      ".UTTLLTTTTLLTTU.",
      "..UTTTTTTTTTU...",
      "...TTUTTTUTT....",
      "....TTTTTTTT....",
      "....YY....YY....",
      "...YY......YY..."
    ];
    var BRIGAO = [
      "................",
      ".....NNNNNN.....",
      "....NNNNNNNN....",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      ".....SSSSSS..A..",
      "..OOOOOOOOOO.AA.",
      ".OOOOOOOOOOOOA..",
      ".SOOOCCCCOOOSA..",
      ".SOOOOOOOOOOS...",
      "..OOOOOOOOOO....",
      "..OOOOOOOOOO....",
      "..DDD....DDD....",
      "..DDD....DDD....",
      ".FFFF....FFFF...",
      "................"
    ];
    var AFOGADO = [
      ".....GGGGGG.....",
      "....GGGGGGGG....",
      "....WWWWWWWW....",
      "....WKWWWWKW....",
      ".....WWWWWW.....",
      "..VVVVVVVVVV....",
      ".VVVWWWWWWVVV...",
      ".WVVW.W..W.VVW..",
      ".WVVVVVVVVVVW...",
      "..VVVVVVVVVV....",
      "..VVVVVVVVVV....",
      "..VVV....VVV....",
      "..VV......VV....",
      ".WWW......WWW...",
      "................",
      "................"
    ];
    var COSTA_PALS = {
      harpia: { T: "#7A5C96", N: "#4A3421" },
      brigao: { O: "#6E4A2F", N: "#3A2A1C", C: "#C9A66B", A: "#8A6F42" },
      arqueiro: null,
      caranguejo: { E: "#A34A50" },
      afogado: { W: "#B9D6CE", V: "#3E6B7A", G: "#4E7A5A", K: "#12262E" },
      rainha: { T: "#69547C", U: "#46305E", L: "#9B7FB8", C: "#C9A66B", Y: "#E8B84B", N: "#3E2A4A" }
    };
    /* Minas de Brasa: silhuetas próprias na paleta da região
       (cinza #585556, carvão #322e32, laranja #d66d33, fumaça
       #89818a) — golem de cinza, salamandra, cultista, capataz e
       o Forjador Cego de martelo erguido. */
    var GOLEM_CINZA = [
      "................",".....VVVVVV.....","....VVVVVVVV....","....VEEVVEEV....",
      "....VVVVVVVV....",".....VVVVVV.....","...VVVVVVVVVV...","..VVVEEEEEEVVV..",
      ".VVV.VEEEEE.VVV.",".VVV.VVVVVV.VVV.",".VVV.VVVVVV.VVV.","..VV.VVVVVV.VV..",
      "....VVVVVVVV....","....VVV..VVV....","...VVVV..VVVV...","...VVVV..VVVV..."
    ];
    var SALAMANDRA = [
      "................",
      "....Y..Y..Y.....",
      "...YEYEYEYE.....",
      "..EEEEEEEEEE....",
      ".EEKEEEEEEEE....",
      "EEEEEEEEEEEEE...",
      ".YYYYYYYYYYYEE..",
      "..EEEEEEEEEEE.EE",
      "...EE.....EE..E.",
      "...EE.....EE....",
      "..EEE....EEE....",
      "................",
      "................",
      "................",
      "................",
      "................"
    ];
    var CULTISTA = [
      "................",".....KKKKKK.....","....KKKKKKKK....","....KSSSSSSK....",
      "....SKSSSSKS....","....KSSSSSSK....","...KKKKKKKKKK.E.","..KKKKEEKKKKK.E.",
      "..SKKKEEKKKKS.E.","..SKKKKKKKKKS...","....KKKKKKKK....","....KKKKKKKK....",
      "....KKK..KKK....","....KKK..KKK....","...FFFF..FFFF...","................"
    ];
    var CAPATAZ = [
      "................","....NNNNNNNN....","...NNNNNNNNNN...","....SSSSSSSS....",
      "....SKSSSSKS....","....SSSSSSSS....","...OOOOOOOOOO...","..OOOOOOOOOOOO..",
      "..SOOOCCCCOOOS..","..SOOOOOOOOOOS..","....OOOOOOOO....","....OOOOOOOO....",
      "....DDD..DDD....","....DDD..DDD....","...FFFF..FFFF...","................"
    ];
    var FORJADOR = [
      "...........VVCCC",
      "....KKKKKK.VVCCC",
      "...KSSSSSSKVVCCC",
      "...KEKKKKEK.NN..",
      "...KCCCCCCK.NN..",
      "....CCCCCC..N...",
      "..KKKKKKKKKKS...",
      ".KKKNNNNNNKKK...",
      ".KKNEENYENNKK...",
      ".SKNENNNENNKS...",
      "..KNNNNNNNNK....",
      "...KKKKKKKK.....",
      "...KKK..KKK.....",
      "...KKK..KKK.....",
      "..FFFF..FFFF....",
      "................"
    ];
    var MINAS_PALS = {
      golem_de_cinza: { V: "#585556", E: "#d66d33", L: "#89818a" },
      salamandra_de_brasa: { E: "#d66d33", Y: "#F2C063" },
      cultista_da_forja: { K: "#322e32", E: "#d66d33" },
      morcego_de_fumaca: { U: "#585556", Q: "#89818a", R: "#d66d33" },
      capataz_possuido: { O: "#585556", N: "#322e32", C: "#d66d33" },
      forjador_cego: { K: "#322e32", E: "#d66d33", Y: "#F2C063", C: "#89818a", V: "#B9B0B8", N: "#61493A" }
    };

    var WOLF = [
      "................",
      "..BB......BB....",
      "..BVB....BVB....",
      "..BVVBBBBVVB....",
      "...VVVVVVVV.....",
      "...VKVVVVKV.....",
      "...VVLLLLVV.....",
      "....VLKKLV......",
      ".....LLLL.......",
      "..BVVVVVVVVB....",
      ".BVVVLLLLVVVB...",
      ".BVVLLLLLLVVB...",
      "..VVVLLLLVVV....",
      "..VVV....VVV....",
      ".BBBB....BBBB...",
      "................"
    ];
    var SPIDER = [
      "................",
      "KK....KKKK....KK",
      ".KK..KQQQQK..KK.",
      "..KKKQQQQQQKKK..",
      ".KK.KQRQQRQK.KK.",
      "KK..KQQQQQQK..KK",
      "K....KKKKKK....K",
      "KK..K.KKKK.K..KK",
      ".KK.K..KK..K.KK.",
      "..KK...KK...KK..",
      ".KK..........KK.",
      "KK............KK",
      "K..............K",
      "................",
      "................",
      "................"
    ];
    var BAT = [
      ".KK..........KK.",
      ".KUUUK....KUUUK.",
      "..KUUUKKKKKUUUK.",
      "...KUUQQQQQQUK..",
      "....KQRQQQRQK...",
      ".....QQQQQQ.....",
      ".....QWQQWQ.....",
      "......QQQQ......",
      "......K..K......",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ];
    var GOLEM = [
      "................",
      ".....VVVVVV.....",
      "....VVLVVVVV....",
      "....VEEVVEEV....",
      "....VVVVVVVV....",
      ".....VVVVVV.....",
      "...VVVVVVVVVV...",
      "..VVVVVEEVVVVV..",
      ".VVV.VVEEVV.VVV.",
      ".VVV.VVVVVV.VVV.",
      ".VVV.VVVVVV.VVV.",
      "..VV.VVVVVV.VV..",
      "....VVVVVVVV....",
      "....VVV..VVV....",
      "...VVVV..VVVV...",
      "...VVVV..VVVV..."
    ];
    var KING = [
      "...C.C.C.C......",
      "...CCCCCCC...V..",
      "...CRCCCRC...V..",
      "....WWWWWW...V..",
      "...WWWWWWWW..V..",
      "...WRRWWRRW..V..",
      "...WWWWWWWW..V..",
      "....WKWKWK...V..",
      "..QQWWWWWWQQS...",
      ".QQQWXWWXWQQV...",
      ".QQQWWWWWWQQV...",
      ".QQQWXWWXWQQ....",
      "..QQWWWWWWQQ....",
      "..QQWWW..WWWQ...",
      "..QQWW....WWQ...",
      "..QQW......WQ..."
    ];


