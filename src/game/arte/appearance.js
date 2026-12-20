
/* Aldenor — aparência do herói (criação de personagem).
   Só visual: nenhum campo altera atributos, classe ou regras.
   A classe é escolhida depois, com o Ancião; a aparência sobrevive. */
(function () {
  "use strict";
  var HAIR_STYLES = ["Elmo de cavaleiro", "Curto", "Longo", "Rabo de cavalo", "Espetado", "Coque"];
  var HAIR_COLORS = [
    { name: "Preto", main: "#2b2320", shade: "#171210" },
    { name: "Castanho", main: "#4a2f1d", shade: "#33200f" },
    { name: "Loiro", main: "#d9a441", shade: "#a97a26" },
    { name: "Vermelho", main: "#8D4145", shade: "#5E2A2E" },
    { name: "Branco", main: "#e8e4da", shade: "#b9b2a4" },
    { name: "Azul", main: "#3a5f9e", shade: "#27406b" },
    { name: "Verde", main: "#3f7d4e", shade: "#2a5736" },
    { name: "Roxo", main: "#6b4a8a", shade: "#4a3263" }
  ];
  var SKIN_TONES = [
    { name: "Tom I", main: "#ffdfc4", shade: "#eec39e", hi: "#ffe9d2" },
    { name: "Tom II", main: "#f2c894", shade: "#dda87e", hi: "#f7d2ae" },
    { name: "Tom III", main: "#dda06f", shade: "#c4834f", hi: "#eab887" },
    { name: "Tom IV", main: "#c68642", shade: "#a96a30", hi: "#d69a5b" },
    { name: "Tom V", main: "#9c6642", shade: "#7d4e2e", hi: "#b07a4e" },
    { name: "Tom VI", main: "#6f4a2f", shade: "#54371f", hi: "#7d5638" }
  ];
  var EYE_COLORS = [
    { name: "Castanho", main: "#17212B" },
    { name: "Azul", main: "#2f6fd0" },
    { name: "Verde", main: "#1f7a4d" },
    { name: "Cinza", main: "#5a6b7a" }
  ];
  var OUTFITS = ["Armadura", "Túnica", "Manto", "Couro"];
  var OUTFIT_COLORS = [
    { name: "Ardósia", main: "#364B5B", dark: "#24313D", light: "#A9BCC7" }, /* sprites-10 r4: dark=main fundia pernas no torso */
    { name: "Carmesim", main: "#8D4145", dark: "#5E2A2E", light: "#C47A7E" },
    { name: "Floresta", main: "#3f6b4f", dark: "#2a4a36", light: "#8fb996" },
    { name: "Violeta", main: "#69547C", dark: "#473a57", light: "#a892bd" },
    { name: "Marrom", main: "#7a5230", dark: "#54381e", light: "#b98d5f" },
    { name: "Noite", main: "#2b3350", dark: "#1b2138", light: "#7d8db3" }
  ];
  var ACCESSORIES = ["Nenhum", "Faixa", "Capa"];
  /* Padrão = Kael clássico (elmo, pluma vermelha, armadura ardósia):
     saves antigos sem aparência continuam exatamente como eram. */
  var DEFAULT = { skin: 1, hairStyle: 0, hairColor: 3, eyeColor: 0, outfit: 0, outfitColor: 0, accessory: 0 };
  var LIMITS = {
    skin: SKIN_TONES.length, hairStyle: HAIR_STYLES.length, hairColor: HAIR_COLORS.length,
    eyeColor: EYE_COLORS.length, outfit: OUTFITS.length, outfitColor: OUTFIT_COLORS.length,
    accessory: ACCESSORIES.length
  };
  function clampIdx(v, limit, dflt) {
    if (typeof v !== "number" || !isFinite(v)) return dflt;
    v = Math.floor(v);
    return v < 0 ? 0 : (v >= limit ? limit - 1 : v);
  }
  function sanitize(a) {
    var out = {}, k;
    for (k in DEFAULT) out[k] = clampIdx(a && a[k], LIMITS[k], DEFAULT[k]);
    return out;
  }
  function random() {
    var out = {}, k;
    for (k in DEFAULT) out[k] = Math.floor(Math.random() * LIMITS[k]);
    return out;
  }
  function key(a) {
    a = sanitize(a);
    return [a.skin, a.hairStyle, a.hairColor, a.eyeColor, a.outfit, a.outfitColor, a.accessory].join("-");
  }
  function describe(a) {
    a = sanitize(a);
    var hair = HAIR_STYLES[a.hairStyle].toLowerCase() + " " + HAIR_COLORS[a.hairColor].name.toLowerCase();
    var out = OUTFITS[a.outfit].toLowerCase() + " " + OUTFIT_COLORS[a.outfitColor].name.toLowerCase();
    var acc = a.accessory ? " · " + ACCESSORIES[a.accessory].toLowerCase() : "";
    return "Cabelo " + hair + " · " + out + acc;
  }
  /* Paleta do herói: cópia da paleta base com as zonas da aparência.
     h/a = cabelo, x/y = acessório, S = pele, K = olhos, P = pluma,
     B/D/L = traje (principal/escuro/claro). */
  function heroPalette(a, basePal) {
    a = sanitize(a);
    var pal = {}, k;
    for (k in basePal) pal[k] = basePal[k];
    pal.S = SKIN_TONES[a.skin].main;
    pal.K = EYE_COLORS[a.eyeColor].main;
    pal.h = HAIR_COLORS[a.hairColor].main;
    pal.a = HAIR_COLORS[a.hairColor].shade;
    pal.P = HAIR_COLORS[a.hairColor].main;
    pal.B = OUTFIT_COLORS[a.outfitColor].main;
    pal.D = OUTFIT_COLORS[a.outfitColor].dark;
    pal.L = OUTFIT_COLORS[a.outfitColor].light;
    if (a.accessory === 1) { pal.x = "#C9A66B"; pal.y = "#8a6a34"; }
    else { pal.x = "#8D4145"; pal.y = "#5E2A2E"; }
    return pal;
  }
  /* Sobreposições de cabelo por estilo e direção: [linha, padrão],
     h/a pintam, "." mantém a base. O elmo (estilo 0) é a base. */
  var HAIR = {
    down: {
      1: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hh......aa..."], [5, "...h........a..."], [6, "...h........a..."]],
      2: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "..hhh......aaa.."], [5, "..hh........aa.."], [6, "..hh........aa.."],
          [7, "..hh........aa.."], [8, "..hh........aa.."], [9, "..hh........aa.."],
          [10, "..hh........aa.."], [11, "...h........a..."]],
      3: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hh......aCa.."], [5, "...h........aaa."], [6, "...h........aaa."],
          [7, ".............aa."], [8, ".............aa."], [9, ".............aa."],
          [10, ".............a.."]],
      4: [[0, ".....h.h.h......"], [1, "....hhhhhhh....."], [2, "....hhhhhhhh...."],
          [3, "...hhhhhhhhhha.."], [4, "...hh......aa..."], [5, "...h........a..."]],
      5: [[0, "......hhhh......"], [1, ".....hhhhha....."],
          [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hh......aa..."], [5, "...h........a..."]]
    },
    up: {
      1: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hhhhhhhhhha.."], [5, "...hhhhhhhhhha.."], [6, "....hhhhhhha...."]],
      2: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hhhhhhhhhha.."], [5, "...hhhhhhhhhha.."], [6, "....hhhhhhha...."],
          [7, "....hhhhhhha...."], [8, "....hhhhhhha...."], [9, "....hhhhhhha...."],
          [10, "....hhhhhhha...."], [11, ".....hhhhha....."]],
      3: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hhhhhhhhhha.."], [5, "...hhhhhhhhhha.."], [6, "....hhhCChha...."],
          [7, ".......ha......."], [8, ".......ha......."], [9, ".......ha......."],
          [10, ".......ha......."], [11, ".......ha......."], [12, ".......aa......."]],
      4: [[0, ".....h.h.h......"], [1, "....hhhhhhh....."], [2, "....hhhhhhhh...."],
          [3, "...hhhhhhhhhha.."], [4, "...hhhhhhhhhha.."], [5, "...hhhhhhhhhha.."],
          [6, "....hhhhhhha...."]],
      5: [[0, "......hhhh......"], [1, ".....hhhhha....."],
          [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hhhhhhhhhha.."], [5, "...hhhhhhhhhha.."], [6, "....hhhhhhha...."]]
    },
    side: {
      1: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "...hhh.....aa..."], [5, "...hh.......a..."], [6, "...h............"]],
      2: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "...hhhhhhhhhha.."],
          [4, "..hhh......aa..."], [5, "..hh........a..."], [6, "..hh............"],
          [7, "..hh............"], [8, "..hh............"], [9, "..hh............"],
          [10, "..hh............"], [11, "...h............"]],
      3: [[1, ".....hhhhhh....."], [2, "....hhhhhhhh...."], [3, "..Chhhhhhhhhha.."],
          [4, ".aahhh.....aa..."], [5, ".aahh.......a..."], [6, ".aah............"],
          [7, ".aa............."], [8, ".aa............."], [9, ".aa............."],
          [10, "..a............."]],
      4: [[0, "....h.h.h......."], [1, "...hhhhhhh......"], [2, "....hhhhhhhh...."],
          [3, "...hhhhhhhhhha.."], [4, "...hhh.....aa..."], [5, "...hh.......a..."]],
      5: [[0, "...hhh.........."], [1, "...hhahhh......."], [2, "....hhhhhhhh...."],
          [3, "...hhhhhhhhhha.."], [4, "...hhh.....aa..."], [5, "...hh.......a..."]]
    },
    fallen: {
      1: [[11, "...hhh.........."], [12, "..hhhha........."]],
      2: [[11, "...hhh.........."], [12, "..hhhha........."], [13, "hh.............."], [14, "h..............."]],
      3: [[11, "...hhh.........."], [12, "aahhha.........."], [13, "aa.............."]],
      4: [[11, "..h.h.h........."], [12, "..hhhha........."]],
      5: [[11, "..hh............"], [12, "..hhhha........."]]
    }
  };
  /* Caixa do corpo por direção: edições de traje ficam dentro dela
     (espada/escudo/magia fora da caixa nunca são tocados). */
  var BODY_BOX = {
    down: { r0: 8, r1: 14, c0: 1, c1: 14 },
    up: { r0: 8, r1: 14, c0: 1, c1: 14 },
    side: { r0: 8, r1: 14, c0: 1, c1: 11 },
    fallen: { r0: 11, r1: 15, c0: 6, c1: 12 }
  };
  function transform(map, orient, a) {
    a = sanitize(a);
    var g = map.map(function (row) { return row.split(""); });
    var box = BODY_BOX[orient] || BODY_BOX.down;
    var r, c;
    /* --- traje (forma; a cor vem da paleta) --- */
    if (a.outfit !== 0) {
      for (r = box.r0; r <= box.r1 && r < g.length; r++) {
        for (c = box.c0; c <= box.c1 && c < g[r].length; c++) {
          var ch = g[r][c];
          if (a.outfit === 1) { /* túnica: sem placas, fecho no peito */
            if (ch === "L") g[r][c] = "B";
            else if (ch === "C" && r !== 9) g[r][c] = "B";
          } else if (a.outfit === 2) { /* manto: pano longo até os pés */
            if (ch === "L") g[r][c] = "B";
            else if (ch === "F" && r >= 12 && r <= 13) g[r][c] = "B";
            else if (ch === "D" && r >= 13) g[r][c] = "B";
          } else if (a.outfit === 3) { /* couro: placas viram couro, calça escura */
            if (ch === "L") g[r][c] = "A";
            else if (ch === "D" && r >= 13) g[r][c] = "F";
          }
        }
      }
      if (a.outfit === 2 && orient !== "fallen") { /* barra do manto */
        var flare = orient === "side" ? [2, 10] : [2, 13];
        if (g[11] && g[11][flare[0]] === ".") g[11][flare[0]] = "B";
        if (g[11] && g[11][flare[1]] === ".") g[11][flare[1]] = "B";
        for (c = 3; c <= (orient === "side" ? 10 : 12); c++)
          if (g[14] && (g[14][c] === "." || g[14][c] === "D")) g[14][c] = "B";
      }
    }
    /* --- cabelo (substitui elmo e pluma) --- */
    if (a.hairStyle !== 0) {
      for (r = 0; r < g.length; r++)
        for (c = 0; c < g[r].length; c++)
          if (g[r][c] === "H" || g[r][c] === "P") g[r][c] = ".";
      var overlay = (HAIR[orient] || HAIR.down)[a.hairStyle] || [];
      overlay.forEach(function (pair) {
        var row = g[pair[0]], pat = pair[1];
        if (!row) return;
        for (var i = 0; i < pat.length && i < row.length; i++)
          if (pat[i] !== ".") row[i] = pat[i];
      });
    }
    /* --- acessório --- */
    if (a.accessory === 1) { /* faixa na testa */
      if (orient === "fallen") {
        for (c = 2; c <= 5; c++) if (g[12]) g[12][c] = "x";
      } else if (g[4]) {
        for (c = 3; c <= 12; c++) g[4][c] = "x";
        if (orient === "down" && g[4][13] === ".") g[4][13] = "y";
        if (orient === "side" && g[4][2] === ".") g[4][2] = "y";
      }
    } else if (a.accessory === 2 && orient !== "fallen") { /* capa atrás do corpo */
      var cols = orient === "side" ? [1, 2] : [1, 2, 13, 14];
      for (r = orient === "side" ? 7 : 8; r <= 14; r++) {
        if (!g[r]) continue;
        cols.forEach(function (cc) {
          if (g[r][cc] === ".") g[r][cc] = cc < 8 ? "x" : "y";
        });
      }
    }
    return g.map(function (row) { return row.join(""); });
  }
  window.AldenorAppearance = {
    HAIR_STYLES: HAIR_STYLES, HAIR_COLORS: HAIR_COLORS, SKIN_TONES: SKIN_TONES,
    EYE_COLORS: EYE_COLORS, OUTFITS: OUTFITS, OUTFIT_COLORS: OUTFIT_COLORS,
    ACCESSORIES: ACCESSORIES, DEFAULT: DEFAULT, LIMITS: LIMITS,
    sanitize: sanitize, random: random, key: key, describe: describe,
    heroPalette: heroPalette, transform: transform
  };
})();
    