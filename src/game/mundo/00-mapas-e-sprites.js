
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
      "TTTTT#TTTT...#.....TTTTTTTTTTT",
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
    /* sprites-10 r2: costas com a MESMA anatomia da frente
       (cabeca 0-7, torso 8-11, cinto 12, pernas 13-14, pes 15).
       Antes o torso subia 1px e as pernas ganhavam uma linha:
       virar de costas "pulava" e a camada de equipamento
       (desenhada nas linhas da frente) assentava 1px baixa. */
    var KNIGHT_UP = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....HHHHHHHH....",
      "...HHHHHHHHHH...",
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
      "...FFFF..FFFF..."
    ];
    /* sprites-10 r7: sem espada embutida no mapa lateral — a arma
       e overlay do slot equipado; a lamina horizontal antiga
       duplicava arco/cajado/maca/adaga/Lua e aparecia desarmado. */
    var KNIGHT_SIDE = [
      "......PPPP......",
      ".....PPPPPP.....",
      "....VVHHHHHH....",
      "...VVVHHHHHHH...",
      "...VVSSSSSSHH...",
      "...VSSSSSSSSH...",
      "...VSSSSSSKS....",
      "....SSSSSSS.....",
      "...DDBBBBBBB....",
      "..SSDBLLBBBBS...",
      "..SSDBLLBBBBS...",
      "..SDDBLLBBBBS...",
      "...DDBBBBBBB....",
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
    /* NPCs da Costa/Minas com silhueta própria (r76, L3-8): antes
       Maren/Tomas/Brann reusavam VILLAGER e Lúcia a MIRA_SPR, só
       paleta mudava. A=cabelo, U=túnica (npcPaleta); rosto livre. */
    var MAREN_SPR = [ /* faroleira: cabelo longo + lanterna */
      "................",
      ".....AAAAAA.....",
      "....AAAAAAAA....",
      "....SSSSSSSS....",
      "...ASKSSSSKSA...",
      "...A.SSSSSS.A...",
      "...A.UUUUUU.AC..",
      "...AUUUUUUUUACY.",
      "...SUUUUUUUUSCY.",
      "...SUUCCCCUUS.C.",
      "....UUUUUUUU....",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...FFFF..FFFF..."
    ];
    var IVO_SPR = [ /* r166 vigia aposentado: gorro, barba longa, bengala */
      "....WWWWWW......",
      "...WWWWWWWW.....",
      "....SSSSSS......",
      "....SKSSKS......",
      "....WWWWWW......",
      "...WWWWWWWW.....",
      "..UUUWWWWUUU.V..",
      "..SUUUWWUUUS.V..",
      "..SUUUUUUUUS.V..",
      "..SUUCCCCUUS.V..",
      "...UUUUUUUU..V..",
      "...UUUUUUUU..V..",
      "...UUUUUUUU.....",
      "...UUUUUUUU.....",
      "...FFFF..FFFF...",
      "................"
    ];
    var TOMAS_SPR = [ /* sucateiro: boné, saco nas costas, chave */
      "................",
      "....AAAAAAAA....",
      "...AAAAAAAAAA...",
      "....SSSSSSSS....",
      "....SKSSSSKS....",
      ".....SSSSSS.....",
      "..XXUUUUUUUU....",
      ".XXXUUUUUUUUUS..",
      ".XXSUUUUUUUUSV..",
      ".XXSUUFFFFUUS.V.",
      "..X.UUUUUUUU..V.",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "...FFFF..FFFF..."
    ];
    var LUCIA_SPR = [ /* irmã: véu longo, mãos juntas, pingente */
      ".....WWWWWW.....",
      "....WWWWWWWW....",
      "...WWSSSSSSWW...",
      "...WSKSSSSKSW...",
      "...WWSSSSSSWW...",
      "....WWSSSSWW....",
      "...WWUUUUUUWW...",
      "...WUUUUUUUUW...",
      "...SUUUSSUUUS...",
      "...SUUUSCSUUUS..",
      "....UUUCCUUU....",
      "....UUUUUUUU....",
      "...UUUUUUUUUU...",
      "...UUUUUUUUUU...",
      "..UUUUUUUUUUUU..",
      "...FFFF..FFFF..."
    ];
    var BRANN_SPR = [ /* mineiro: capacete c/ lâmpada, barba, picareta */
      "................",
      ".....CCCCCC.....",
      "....CCCYYCCC....",
      "...CCCCCCCCCC...",
      "....SKSSSSKS....",
      "....NNNNNNNN....",
      "...NNNNNNNNNN...",
      "..UUUUUUUUUUUU..",
      "..SUUUUUUUUUUSV.",
      "..SUUUFFFFUUUS.V",
      "..SUUUUUUUUUUSV.",
      "...UUUUUUUUUU...",
      "....DDDDDDDD....",
      "....DDD..DDD....",
      "....DDD..DDD....",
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
    var CARAMUJO_SPR = [
      "................",
      "....NNNN........",
      "...NCCCCN.......",
      "..NCWWCCCN......",
      "..NCNCCNCN..K.K.",
      ".NCCNCCNCCN.KSK.",
      ".NCCCCNCCCN.GGG.",
      ".NCCNNCCCCNGGGG.",
      "..NCCCCCCN.GGGG.",
      "..NNCCCCNN.GGGG.",
      "...NNNNNN.GGGGG.",
      "..GGGGGGGGGGGGG.",
      ".GGGGGGGGGGGGGG.",
      ".GGMGGGGGGGGMGG.",
      "..MMMMMMMMMMMM..",
      "................"
    ];

    /* Expansão 18-23: sprites 16x16 por espécie (mapa+batalha). */
    var BESOURO_SPR = ["................","..K..........K..","...K..NNNN..K...","....NCCCCCCN....","...NCCWWWWCCN...","..NCCWCCCCWCCN..","..NCCCCNNCCCCN..",".KNCCCNCCNCCCNK.",".K.NCCCCCCCCN.K.","....NCCNNCCN....","...NNCCCCCCNN...","..K..NNNNNN..K..",".K....K..K....K.","................","................","................"];
    var GAVIAO_SPR = ["................","................","KK............KK","KNNK........KNNK","KNNNK..WW..KNNNK",".KNNNKWWWWKNNNK.","..KNNNWWWWNNNK..","...KNNWKKWNNK...","....KNNCCNNK....",".....NNNNNN.....","....NNNCCNNN....","...NN.NCCN.NN...","......NCCN......",".....KK..KK.....","....K......K....","................"];
    var RA_SPR = ["................","................","...KK......KK...","..KIIK....KIIK..","..KIKK....KKIK..","...KGGGGGGGGK...","..KGGGGGGGGGGK..",".KGGWWGGGGWWGGK.",".KGGGGGGGGGGGGK.","..KGGGGGGGGGGK..","...KKGGGGGGKK...","..K..K....K..K..",".K....K..K....K.","................","................","................"];
    var CAO_SPR = ["................","................","..KK........KK..",".KVVK......KVVK.",".KVVVK....KVVVK.","..KVVVVVVVVVVK..","...KVWKVVKWVK...","...KVVVVVVVVK...","....KVVKKVVK....",".....KVVVVK.....","....KVVVVVVK....","...K.K....K.K...","..K...K..K...K..","................","................","................"];
    var MARIPOSA_SPR = ["................",".KK..........KK.","KWWK...KK...KWWK","KWWWK.KWWK.KWWWK",".KWWKKWWWWKKWWK.","..KWWKWWWWKWWK..","...KKKWWWWKKK...","......KWWK......","......KWWK......",".....KWWWWK.....","....K.KWWK.K....","...K...KK...K...","................","................","................","................"];
    var CARANGUEJO_SPR = ["................",".KK..........KK.","KRRK........KRRK","KRRRK..KK..KRRRK",".KRRKKRRRRKKRRK.","..KRRRRRRRRRRK..","..KRWKRRRRKWRK..","...KRRRRRRRRK...","....KKRRRRKK....","..K.K.KRRK.K.K..",".K...K....K...K.","................","................","................","................","................"];
    var RAIA_SPR = ["................","................","KK............KK","KLLK........KLLK",".KLLLK....KLLLK.","..KLLLLKKLLLLK..","...KLLLLLLLLK...","....KLWKKWLK....",".....KLLLLK.....","......KLLK......",".......KK.......","......K..K......",".....K....K....","................","................","................"];
    var LOBO_GEADA_SPR = ["................","..KK........KK..",".KIIK......KIIK.",".KIIIK....KIIIK.","..KIIIIIIIIIIK..","...KIWKIIKWIK...","...KIIIIIIIIK...","....KIIKKIIK....",".....KIIIIK.....","....KIIIIIIK....","...K.K....K.K...","..K...K..K...K..","................","................","................","................"];
    var IBEX_SPR = ["................",".KK..........KK.","KIIK........KIIK","KIIK..KKKK..KIIK",".KIK.KIIIIK.KIK.","..K.KIWKKWIK.K..","...KIIIIIIIIK...","....KIIKKIIK....",".....KIIIIK.....","....KIIIIIIK....","...K.K....K.K...","..K...K..K...K..","................","................","................","................"];
    var SALAMANDRA_FULIGEM_SPR = ["................","................","...KK......KK...","..KEEK....KEEK..","..KFFFFFFFFFFK..",".KFFEEFFFFEEFFK.",".KFFFFFFFFFFFFK.","..KFFWWWWWWFFK..","...KWWWWWWWWK...","....KKWWWWKK....","..K.K.K..K.K.K..",".K...K....K...K.","................","................","................","................"];
    var CORVO_SPR = ["................","......KKKK......",".....KJJJJK.....","....KJWKJJJK....","....KJJJJJKKK...","...KJJJJJJJJEK..","..KJJJJJJJJJK...",".KJJJKJJJJK.....","KJJJK.KJJJK.....",".KK...KJJJK.....","......KJJJK.....",".....KK.KK......","....K....K......","................","................","................"];
    var ESPECIES_SPR = { besouro_de_ambar: BESOURO_SPR, gaviao_do_meio_dia: GAVIAO_SPR, ra_de_vidro: RA_SPR, cao_de_cerracao: CAO_SPR, mariposa_do_farol: MARIPOSA_SPR, caranguejo_para_raios: CARANGUEJO_SPR, raia_de_vendaval: RAIA_SPR, lobo_de_geada: LOBO_GEADA_SPR, ibex_de_cristal: IBEX_SPR, salamandra_de_fuligem: SALAMANDRA_FULIGEM_SPR, corvo_da_forja: CORVO_SPR };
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
    /* Vigia Carmesim (elite do evento): olho gigante de íris carmesim e pupila em fenda dentro de anel de osso, sangue escorrendo, costelas de osso e braços finos vermelhos. Família "olho": a pupila procura a presa. */
    var VIGIA_CARMESIM = [
      ".....WWWWWW.....",
      "...WWWWWWWWWW...",
      "..WWRRRRRRRRWW..",
      ".WWRRRRKKRRRRWW.",
      ".WRRRRRKKRRRRRW.",
      ".WRRRRRKKRRRRRW.",
      "..WRRRRKKRRRRW..",
      "..WWZRRRRRRZWW..",
      ".PP.WW.R..R.WWPP",
      ".P...ZZZZZZ...P.",
      "..P.WWWWWWWW.P..",
      "..PP.ZZZZZZ.PP..",
      "...P.WWWWWW.P...",
      "....PP....PP....",
      "...PP......PP...",
      "..WWP......PWW.."
    ];
    /* Tecelã Carmesim (elite de controle): aranha negra de frente, oito olhos vermelhos, presas e articulações de osso, fios de teia carmesim entre as patas. */
    var TECELA_CARMESIM = [
      "WW............WW",
      ".KK..........KK.",
      "..W..........W..",
      "W..K..KKKK..K..W",
      "KK.RKKKKKKKKR.KK",
      "..KKRKRKKRKRKK..",
      "..R.KKKKKKKK.R..",
      "...KRKRKKRKRK...",
      ".KWRKKKKKKKKRWK.",
      "K...KKKKKKKK...K",
      "W..K.WKWWKW.K..W",
      "..WK.W.WW.W.KW..",
      "..K..W....W..K..",
      ".K............K.",
      ".K............K.",
      "WW............WW"
    ];
    /* Golem de Sangue, boss da Lua Sangrenta — fase 1: massa espinhenta escura com rachadura carmesim e ossos presos. */
    var GOLEM_SANGUE_1 = [
      ".......ZZ.......",
      "..Z...ZZZZ...Z..",
      ".ZZZ.ZKZZKZ.ZZZ.",
      "..ZZKKKKKKKKZZ..",
      ".ZZKZKZKKZKZKZZ.",
      ".ZZKKKKRKKKKKZZ.",
      "ZZKZKWWKRKZKZKZ.",
      ".ZKKKKKRKKKKKKZ.",
      ".ZZKKKRRRKZKZZ..",
      ".ZKKKKKRKKKKKKZ.",
      "..ZZKZKWWKZKZZ..",
      ".ZZ.ZKKKKKKZ.ZZ.",
      "ZZ..ZZKZZKZZ..ZZ",
      ".....ZZZZZZ.....",
      "....R.Z..Z.R....",
      "....R.R..R.R...."
    ];
    /* Golem de Sangue — fase 2: forma com braços longos, olhos vermelhos e costelas de osso. */
    var GOLEM_SANGUE_2 = [
      ".....Z.ZZ.Z.....",
      "....ZZKKKKZZ....",
      "...ZKRRKKRRKZ...",
      "...ZKKKKKKKKZ...",
      "..WWKZKRRKZKWW..",
      ".ZKZ.WZZZZW.ZKZ.",
      ".KZK.WWWWWW.KZK.",
      ".KZK.ZZZZZZ.KZK.",
      ".KZK.WWWWWW.KZK.",
      "ZKZK.ZZZZZZ.KZKZ",
      "KZZK..ZZZZ..KZZK",
      ".ZK...ZZZZ...KZ.",
      ".ZZ..KK..KK..ZZ.",
      "....KKK..KKK....",
      "...KWK....KWK...",
      "..KKKK....KKKK.."
    ];
    /* Golem de Sangue — fase 3: crânio de osso, ombros de osso e sangue escorrendo do peito. */
    var GOLEM_SANGUE_3 = [
      "....ZZ.ZZ.ZZ....",
      ".....WWWWWW.....",
      "....WRRWWRRW....",
      "....WWKWWKWW....",
      ".....WWWWWW.....",
      ".WWW.ZRRRRZ.WWW.",
      "ZKZK.ZZZZZZ.KZKZ",
      "KZZK.WWWWWW.KZZK",
      "KZK.ZZZZZZZZ.KZK",
      "KZK.WWWWWWWW.KZK",
      "ZKZ.ZZZZZZZZ.ZKZ",
      "ZZK..ZZZZZZ..KZZ",
      ".ZZ.KWK..KWK.ZZ.",
      "....KK....KK....",
      "...KWK....KWK...",
      "..KKKK....KKKK.."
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
      "DD............................DD",
      "DQQD........................DQQD",
      "DQQQQD....................DQQQQD",
      ".DQQQQQD................DQQQQQD.",
      ".DQQqQQQD...d......d...DQQQqQQD.",
      "..DQQQQQQD.ldDD..DDdl.DQQQQQQD..",
      "..DQQqQQQDDDddddddddDDDQQQqQQD..",
      "...DQQQQDDlDRKDDDDKRDlDDQQQQD...",
      "...DQ.QQD.DDDDDDDDDDDD.DQQ.QD...",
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
    var DRAGON_PAL = { D:"#36485C", d:"#22303F", l:"#52687E", H:"#E9D9B6", R:"#ff5340", K:"#101820", W:"#E9D9B6", B:"#C9A66B", F:"#E9D9B6", Q:"#3D2F52", q:"#2C2140", C:"#A8843F", c:"#7A5C2E", Z:"#5E2A2E", E:"#E07B39" };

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
      { id: "borin",  name: "Borin, o ferreiro",  x: 16, y: 17, hair: "#4a3421", tunic: "#8a5a2b", elder: false },
      { id: "sibila", name: "Sibila, a cartógrafa", x: 12, y: 18, hair: "#E9D9B6", tunic: "#3E4A52", elder: true }, // r178
      { id: "violeta", name: "Violeta, a violeira", x: 5, y: 13, hair: "#4A2E52", tunic: "#69547C", elder: false }, // r192 nome proposto
      { id: "crianca", name: "Criança da Vila", x: 22, y: 17, hair: "#a05a2c", tunic: "#557653", elder: false } // r199 nome proposto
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
    /* r172 Cripta: assinatura por quadrante ancorada nas paredes
       + tapete como eixo central; colisão/encontros 15% intactos.
       Sonda >6 passos: 75,5% (só rei/baú/saída) → ≤30%. */
    var MARCOS_CRIPTA = [
      { x: 4, y: 3, kind: "sarcofago", label: "sarcófago aberto" },
      { x: 25, y: 3, kind: "estatua", label: "estátua caída" },
      { x: 4, y: 16, kind: "grade", label: "grade com correntes" },
      { x: 25, y: 16, kind: "velas", label: "monte de velas" },
      { x: 14, y: 10, kind: "tapete", label: "tapete do eixo" },
      { x: 10, y: 6, kind: "velas", label: "velas do noroeste" },
      { x: 20, y: 13, kind: "sarcofago", label: "sarcófago do sudeste" }
    ];
    /* Só 3 pontos (decisão Christyan 2026-12-18): não-coletáveis
       antes da quest e renascem após meio ciclo — quest nunca trava. */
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
      abrigo:       { x: 26, y: 16, label: "abrigo dos feridos" },
      porta_farol:  { x: 27, y: 13, label: "porta do Farol Partido — interior" },
      bau_mare:     { x: 16, y: 9,  label: "baú exposto pela Maré Baixa" },
      rede_mare:    { x: 18, y: 9,  label: "rede encalhada da Maré Baixa" }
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
    /* r161: Interior do Farol Partido — subárea derivada da Costa
       (sem região nova no ⚖): salão de pedra, lanterna ao norte,
       placa de saída anunciada e portal V ao sul (pouso a 1 da
       porta de volta na Costa). Tiles reusam r/p/C/V da Costa. */
    var FAROL_MAP_ID = "interior_do_farol";
    var MAP6 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CrrrrrrrrrrrrrrprrrrrrrrrrrrrC",
      "CrrrrrrrrrrrrrrprrrrrrrrrrrrrC",
      "CrrrrCrrrrrrrrrprrrrrrrrCrrrrC",
      "CrrrrrrrrrCrrrrprrrrrrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrrrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrrrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrrrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrrrrrrrrrrC",
      "CrrrrrrrrrCrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrrrrrrprrrrCrrrrrrrrC",
      "CrrrrCrrrrrrrrrprrrrCrrrCrrrrC",
      "CrrrrrrrrrrrrrrprrrrCrrrrrrrrC",
      "CrrrrrrrrrrrrrrprrrrrrrrrrrrrC",
      "CppppppppppppppppppppppppppppC",
      "CrrrrrrrrrrrrrrVrrrrrrrrrrrrrC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var FAROL_NPCS = [
      { id: "ivo", name: "Ivo, vigia aposentado", x: 12, y: 14, hair: "#E9D9B6", tunic: "#4B5860", elder: true }
    ];
    var FAROL_POINTS = {
      placa_farol:   { x: 14, y: 17, label: "placa — saída para a Costa do Naufrágio" },
      lanterna_farol:{ x: 15, y: 3,  label: "lanterna do Farol Partido" }
    };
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
      "CCCCCCCCCCCCCmCCCCCCCCCCCCmCCC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CmmmmmCmommmCmmmmmCmmmmmCmmmmC",
      "CnnnnnDnnnnnnnnnnnnnnnnnnnnnnC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CPmmmmCmmmmmCmmmmmCmommmCmmmmC",
      "CmmmmmCmmmmmCmmmmmCmmmmmCmmmmC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    /* r173 Galeria Inundada: subárea das Minas (sem região nova),
       piso m + água rasa a (andável, reflexo de tocha soft),
       saída V anunciada ao sul, pouso a 1 da volta nas Minas.
       Revisita Tier 2 declarada: encontros uma vez, sem escalar. */
    var GALERIA_MAP_ID = "galeria_inundada";
    var MAP7 = [
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmFmmmCaaaaaaCmmommmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaCaaaCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmnnnnDnnnnnnnnnnnnnnnnnnnnDC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmFmmmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaCaaaCC",
      "CCCCmCCCCaaCCCCCCCCmCCCCaaCCCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmommmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmommmCaaaaaaCC",
      "CmmmmmmCaaaaaaCmmmmmmCaaaaaaCC",
      "CmmnnnnnnnnnnnnnnnnnnnnnnnnnCC",
      "CmmmmmmmmmmmmmmmmmmmmmmmmmmmCC",
      "CmmmmmmmmmmmmmmVmmmmmmmmmmmmCC",
      "CmmmmmmmmmmmmmmmmmmmmmmmmmmmCC",
      "CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC"
    ];
    var GALERIA_POINTS = {
      placa_galeria_saida: { x: 14, y: 17, label: "placa — saída para as Minas de Brasa" },
      tocha_galeria: { x: 15, y: 3, label: "tocha da Galeria Inundada" }
    };
    var MARCOS_GALERIA = [
      { x: 4, y: 3, kind: "vagonete", label: "vagonete submerso" },
      { x: 20, y: 3, kind: "canal", label: "canal da galeria" },
      { x: 4, y: 13, kind: "carvao", label: "carvão molhado" },
      { x: 20, y: 13, kind: "molde", label: "molde inundado" },
      { x: 25, y: 16, kind: "viga", label: "viga da saída" }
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
      bigorna:       { x: 16, y: 2,  label: "bigorna rachada", map: CORACAO_MAP_ID },
      placa_galeria: { x: 7,  y: 15, label: "portão da Galeria Inundada — Minas profundas", map: MINAS_MAP_ID },
      veio_tremor: { x: 21, y: 11, label: "veio aberto pelo Tremor", map: MINAS_MAP_ID }
    };
    /* r171 assinatura por câmara: prop único ancorado na parede
       (forma, não só cor), sem colisão/grade/encontro novos.
       Sonda >6 passos de marco: Minas 36,9%→≤25%, Coração→≤20%. */
    var MARCOS_MINAS = [
      { x: 7, y: 2, kind: "vagonete", label: "vagonete da entrada" },
      { x: 5, y: 11, kind: "carvao", label: "monte de carvão" },
      { x: 15, y: 7, kind: "molde", label: "molde da galeria" },
      { x: 15, y: 15, kind: "canal", label: "canal de escória" },
      { x: 24, y: 3, kind: "viga", label: "viga marcada do pátio" },
      { x: 24, y: 11, kind: "vagonete2", label: "vagonete do pátio" },
      { x: 5, y: 18, kind: "placa_turno", label: "placa do turno" },
      { x: 21, y: 16, kind: "molde", label: "molde do pátio sul" }
    ];
    var MARCOS_CORACAO = [
      { x: 6, y: 5, kind: "canal", label: "canal da sala 10" },
      { x: 15, y: 13, kind: "molde", label: "molde do guincho" },
      { x: 20, y: 2, kind: "viga", label: "viga da antecâmara" },
      { x: 25, y: 16, kind: "carvao", label: "carvão da enfermaria" },
      { x: 26, y: 6, kind: "vagonete", label: "vagonete do almoxarifado" },
      { x: 5, y: 16, kind: "placa_turno", label: "placa da boca do poço" }
    ];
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
    var SENTINELA_FAROL = [ /* r162 elite: vigia de capuz, lanterna erguida */
      ".....KKKKK......",
      "....KKKKKKK..C..",
      "....KSSSSSK.CYC.",
      "....SKSSKSK.CYC.",
      "....KSSSSSK..C..",
      ".....KKKKK...S..",
      "..KKKKKKKKKKS...",
      ".KKKKKKKKKKK....",
      ".SKKCCCCCKKS....",
      ".SKKKKKKKKKS....",
      "..KKKKKKKKK.....",
      "..KKKKKKKKK.....",
      "...KKK.KKK......",
      "...KKK.KKK......",
      "..FFFF.FFFF.....",
      "................"
    ];
    var ENGUIA_VIDRO = [ /* r163 serpente translúcida segmentada, faísca na cabeça */
      "................",
      "..Y.............",
      ".YEY............",
      "..EEE...........",
      ".EEKEE..........",
      ".EEEEE....EEE...",
      "..EEEEE..EEEEE..",
      "...EEEEE.EE.EE..",
      "....EEEEEE...E..",
      ".....EEEEE......",
      "......EEEEE.EEE.",
      ".......EEEEE.EE.",
      "........EEEEE...",
      ".........EEE....",
      "................",
      "................"
    ];
    var MINEIRA_AFOGADA = [ /* r174 humanoide frio, picareta afastada, rosto livre */
      ".....KKKKK......",
      "....KKKKKKK.....",
      "....KSSSSSK..E..",
      "....SKSSKSK.EEE.",
      "....KSSSSSK..S..",
      ".....KKKKK..S...",
      "..KKKKKKKKKKS...",
      ".KKKKKKKKKKK....",
      ".SKKWWWWWKK.....",
      ".KKKKKKKKKK.....",
      "..KKKKKKKK......",
      "..KKKKKKKK......",
      "...KKK.KKK......",
      "...KKK.KKK......",
      "..FFFF.FFFF.....",
      "................"
    ];
    var VERME_BRASA = [ /* r175 segmentos articulados, brasa soft sem neon */
      "................",
      "..EE............",
      ".EYYE...........",
      ".EEKEE..........",
      "..EEEE....EEE...",
      "...EEEEE.EEEEE..",
      "....EEEEE.EE....",
      ".....EEEEE......",
      "......EEEEE.EEE.",
      ".......EEEEE....",
      "........EEE.....",
      "................",
      "................",
      "................",
      "................",
      "................"
    ];
    var SIBILA_SPR = [ /* r178 silhueta própria: capuz, faixa nos olhos, cajado com mapa */
      ".....KKKKK......",
      "....KKKKKKK..E..",
      "....KWWWWWK..E..",
      "....KSSSSSK..E..",
      "....SSSSSS...S..",
      ".....KKKK...S...",
      "..KKKKKKKKKKS...",
      ".KKKKKKKKKKK....",
      ".SKKCCCKKKK.....",
      ".KKKKKKKKKK.....",
      "..KKKKKKKK......",
      "..KKKKKKKK......",
      "...KKK.KKK......",
      "...KKK.KKK......",
      "..FFFF.FFFF.....",
      "................"
    ];
    var VIOLETA_SPR = [ /* r192 viola diagonal afastada do rosto, arco articulado na pose */
      ".....AAAA.......","....AAAAAAAA....","....SSSSSSSS....","....SKSSSSKS....",
      ".....SSSSSS.....","....UUUUUUUU....","...UUUUUUUUUU...","..SUUUNNNNUUS...",
      "..SUUNCCCCNUS...","...UUNCCCCNU....","....UUUNNNU.....","....UUUUUUUU....",
      "...UUUUUUUUUU...","...UUUUUUUUUU...","...FFFF..FFFF...","................"];
    var CRIANCA_SPR = [ /* r199 mesma silhueta, altura por marco no desenho */
      "................","................",".....AAAA.......","....SSSSSSSS....",
      "....SKSSSSKS....",".....SSSSSS.....","....OOOOOOOO....","...SOOOOOOOOS...",
      "....OOOOOOOO....","....OOOOOOOO....","...OOOOOOOOOO...","...FFFF..FFFF...",
      "................","................","................","................"];
    var COSTA_PALS = {
      harpia: { T: "#7A5C96", N: "#4A3421" },
      brigao: { O: "#6E4A2F", N: "#3A2A1C", C: "#C9A66B", A: "#8A6F42" },
      arqueiro: null,
      caranguejo: { E: "#A34A50" },
      afogado: { W: "#B9D6CE", V: "#3E6B7A", G: "#4E7A5A", K: "#12262E" },
      rainha: { T: "#69547C", U: "#46305E", L: "#9B7FB8", C: "#C9A66B", Y: "#E8B84B", N: "#3E2A4A" },
      sentinela: { K: "#33505E", C: "#C9A66B", Y: "#FFF3C4" },
      enguia: { E: "#7FB8C9", Y: "#F2C063", K: "#12262E" },
      mineira: { K: "#2E4A56", W: "#7FB8C9", E: "#89818a" },
      verme: { E: "#A34A50", Y: "#F2C063", K: "#2A1E24" }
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
      "................",
      "...BB...........",
      "...BVB.......BB.",
      "..BVVVB.....BVV.",
      "..BVEVV....BVV..",
      ".BBBVVVBBBBVV...",
      "BBBBBBBBBBBBB...",
      ".BBWBBBBBBBBB...",
      "..BLLBBBBBBBB...",
      "....BBBBBBBB....",
      "....BVVBBBVB....",
      "....BB.BB.BBB...",
      "....BB.BB..BB...",
      "...BBB.BBB.BBB..",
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
    /* r68: Morcego de Fumaça com silhueta própria (asas maiores,
       fumaça sob o corpo, olhos de brasa R) — era o único Tier 2
       reusando o BAT da Cripta; paleta MINAS_PALS já existia. */
    var MORCEGO_FUMACA = [
      "................",
      ".KK..........KK.",
      "KQQK........KQQK",
      "KQUUKK....KKUUQK",
      ".KQUUK....KUUQK.",
      "..KQUUKKKKUUQK..",
      "...KQQQQQQQQK...",
      "....KQRQQRQK....",
      "....KQQQQQQK....",
      ".....QWQQWQ.....",
      "....QQQQQQQQ....",
      "...U.QQQQQQ.U...",
      "..U...K..K...U..",
      ".U............U.",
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


