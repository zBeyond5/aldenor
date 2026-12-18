    /* Paleta-mestre B1. RGB empacotado; opacidade pertence ao compositor. */
    var LIGHT_PALETTE = {
      ambient: {
        dia: 0xE2A96E, poente: 0xCD7C3E, noite: 0x303964, madrugada: 0x343366,
        costaDia: 0xD5B6A0, costaPoente: 0xCA8B76,
        costaNoite: 0x254A68, costaMadrugada: 0x28536E,
        cripta: 0x241D43, minas: 0x34251C, coracao: 0x322029
      },
      warm: {
        fogo: { outer: 0xC64D23, inner: 0xFFAA49, core: 0xFFF1BD },
        ambar: { outer: 0xC57536, inner: 0xFFCE7A, core: 0xFFF5CF }
      },
      carmesim: { outer: 0x7E1B2A, inner: 0xC1273B, core: 0xFF8A7A },
      cool: {
        violeta: { outer: 0x6856C3, inner: 0xAA93FA, core: 0xEBE3FF },
        musgo: { outer: 0x438761, inner: 0x9DDEAC, core: 0xD9FFE2 }
      },
      mask: { sombra: 0x000000 }
    };

    /* Passo, cor, opacidade. O último ponto também é o primeiro do
       ciclo seguinte. Os limites reproduzem os tetos do compositor antigo. */
    /* r141: chaves dobradas com o ciclo de 300 (mesma curva, metade
       do salto de luz por passo — transição suave do playtest). */
    var LIGHT_SURFACE_CYCLE = [
      [0, LIGHT_PALETTE.ambient.dia, 0],
      [110, LIGHT_PALETTE.ambient.poente, 0],
      [160, LIGHT_PALETTE.ambient.poente, 0.17],
      [200, LIGHT_PALETTE.ambient.noite, 0.35],
      [276, LIGHT_PALETTE.ambient.madrugada, 0.42],
      [300, LIGHT_PALETTE.ambient.dia, 0]
    ];
    var LIGHT_COAST_CYCLE = [
      [0, LIGHT_PALETTE.ambient.costaDia, 0],
      [110, LIGHT_PALETTE.ambient.costaPoente, 0],
      [160, LIGHT_PALETTE.ambient.costaPoente, 0.14],
      [200, LIGHT_PALETTE.ambient.costaNoite, 0.30],
      [276, LIGHT_PALETTE.ambient.costaMadrugada, 0.40],
      [300, LIGHT_PALETTE.ambient.costaDia, 0]
    ];
    var LIGHT_AMBIENT_SCRIPT = {
      surface: { cap: 0.44, keys: LIGHT_SURFACE_CYCLE },
      [COSTA_MAP_ID]: { cap: 0.44, keys: LIGHT_COAST_CYCLE },
      cripta: { cap: 0.52, keys: [[0, LIGHT_PALETTE.ambient.cripta, 0.50]] },
      [MINAS_MAP_ID]: { cap: 0.34, keys: [[0, LIGHT_PALETTE.ambient.minas, 0.32]] },
      [CORACAO_MAP_ID]: { cap: 0.46, keys: [[0, LIGHT_PALETTE.ambient.coracao, 0.44]] }
    };

    function lightRed(rgb) { return rgb >>> 16; }
    function lightGreen(rgb) { return (rgb >>> 8) & 255; }
    function lightBlue(rgb) { return rgb & 255; }

    function sampleLightAmbient(script, steps) {
      var keys = script.keys;
      var step = ((steps % 300) + 300) % 300;
      var from = keys[0], to = from, t = 0;
      for (var i = 1; i < keys.length; i++) {
        to = keys[i];
        if (step <= to[0]) {
          t = (step - from[0]) / (to[0] - from[0]);
          break;
        }
        from = to;
      }
      return {
        r: Math.round(lerp(lightRed(from[1]), lightRed(to[1]), t)),
        g: Math.round(lerp(lightGreen(from[1]), lightGreen(to[1]), t)),
        b: Math.round(lerp(lightBlue(from[1]), lightBlue(to[1]), t)),
        a: Math.min(script.cap, lerp(from[2], to[2], t))
      };
    }

    var LIGHT_BAYER = [
      0, 8, 2, 10,
      12, 4, 14, 6,
      3, 11, 1, 9,
      15, 7, 13, 5
    ];
    function quantizeLight(value, bands, x, y) {
      var scaled = Math.max(0, Math.min(1, value)) * bands;
      var threshold = (LIGHT_BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      // Dither restrito à vizinhança da transição, com patamares entre bandas.
      return Math.min(bands, Math.floor(scaled + 0.75 - threshold * 0.5));
    }
