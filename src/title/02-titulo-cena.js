      function resizeScene() {
        view.vw = window.innerWidth; view.vh = window.innerHeight;
        var aspect = view.vw / Math.max(1, view.vh);
        view.portrait = aspect < 0.9;
        /*centro da câmera interpola ent*/
        var t = (Math.log(aspect) - Math.log(0.462)) / (Math.log(1.6) - Math.log(0.462));
        t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
        view.cx = 790 + (640 - 790) * t;
        view.cy = 540 + (500 - 540) * t;
        view.scale = Math.max(view.vw / WORLD.w, view.vh / WORLD.h); /* cover-fit */
        /*backing nítido: metade do DPR (pixel art*/
        var dpr = Math.min(3, window.devicePixelRatio || 1);
        var pxScale = Math.max(0.5, Math.min(1, dpr / 2));
        scene.width = Math.max(120, Math.round(view.vw * pxScale));
        scene.height = Math.max(120, Math.round(view.vh * pxScale));
        view.pxScale = scene.width / view.vw;
        sctx.imageSmoothingEnabled = false; /* resize reseta o contexto */
        if (settings.reduceMotion) drawScene(sceneStart + 12000);
      }
      window.addEventListener("resize", resizeScene);
      window.addEventListener("pointermove", function (e) {
        if (!active) return;
        if (e.pointerType && e.pointerType !== "mouse") return;
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      });
      function seeded(seed) {
        var s = seed;
        return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
      }
      var stars = [], fireflies = [], midTrees = [], grassNear = [], grassMid = [];
      var farPines = [], slopePines = [], frameLeaves = [];
      (function initPines() {
        var rnd = seeded(777), i;
        for (i = 0; i < 26; i++)
          farPines.push({ x: -60 + rnd() * 1420, y: 452 + rnd() * 22, h: 11 + rnd() * 7 });
        var rndSlope = seeded(9911);
        for (i = 0; i < 16; i++) {
          var sx = 640 + rndSlope() * 460, sy = 520 + rndSlope() * 130;
          if (Math.abs(sx - 870) < 90 && sy < 590) continue;
          slopePines.push({ x: sx, y: sy, h: 17 + rndSlope() * 13 });
        }
        var rndLeaf = seeded(4242);
        for (i = 0; i < 20; i++) {
          var u = rndLeaf();
          frameLeaves.push({ u: u, jy: (rndLeaf() - 0.5) * 0.035, w: 5 + rndLeaf() * 6, h: 3 + rndLeaf() * 4 });
        }
      })();
      var TITLE_HOUSES = [{ x: 196, y: 700, s: 1 }, { x: 282, y: 716, s: 0.82 }, { x: 128, y: 724, s: 0.72 }, { x: 356, y: 700, s: 0.62 }];
      var CASTLE_WINDOWS = [[794, 404], [788, 428], [946, 412], [870, 366], [858, 388], [882, 392], [826, 430], [916, 428]];
      var gradCache = {};
      function cachedGrad(key, make) {
        if (!gradCache[key]) gradCache[key] = make();
        return gradCache[key];
      }
      var fogSprite = null, fireSprite = null;
      function radialSprite(color) {
        var cv = document.createElement("canvas"); cv.width = cv.height = 256;
        var gg = cv.getContext("2d");
        var gr = gg.createRadialGradient(128, 128, 4, 128, 128, 128);
        gr.addColorStop(0, "rgba(" + color + ",1)");
        gr.addColorStop(1, "rgba(" + color + ",0)");
        gg.fillStyle = gr; gg.fillRect(0, 0, 256, 256);
        return cv;
      }
      (function initSceneData() {
        var rnd = seeded(20261211), i;
        for (i = 0; i < 95; i++)
          stars.push({ x: -80 + rnd() * 1440, y: -180 + rnd() * 400, r: rnd() < 0.16 ? 3.4 : 2.2, a: 0.25 + rnd() * 0.65 });
        /*uma só família de partículas: */
        for (i = 0; i < 64; i++) {
          var near = i % 5 >= 3;
          fireflies.push({
            x: i % 2 ? 520 + rnd() * 540 : 60 + rnd() * 1160,
            y: 610 + rnd() * 400, p: rnd() * 6.28, s: 0.35 + rnd() * 0.7,
            near: near, r: near ? 4.6 : 2.8
          });
        }
        for (i = 0; i < 70; i++)
          midTrees.push({ x: -40 + rnd() * 1360, y: 612 + rnd() * 150, h: 30 + rnd() * 24, tone: rnd() });
        for (i = 0; i < 150; i++)
          grassNear.push({ x: -40 + rnd() * 1360, y: 880 + rnd() * 190, h: 7 + rnd() * 7, tone: rnd() });
        for (i = 0; i < 110; i++)
          grassMid.push({ x: -40 + rnd() * 1360, y: 640 + rnd() * 180, tone: rnd() });
      })();
      function rect(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
      function poly(c, pts, color) {
        c.fillStyle = color; c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.closePath(); c.fill();
      }
      /*fita com largura variável ao l*/
      var ribbonCache = {};
      function ribbon(c, pts, w0, w1, color, key) {
        if (key && ribbonCache[key]) { poly(c, ribbonCache[key], color); return; }
        var samples = [], i, j;
        for (i = 0; i < pts.length - 1; i++) {
          var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1],
              p3 = pts[Math.min(pts.length - 1, i + 2)];
          for (j = 0; j < 14; j++) {
            var u = j / 14, u2 = u * u, u3 = u2 * u;
            samples.push([
              0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
              0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
              (i + u) / (pts.length - 1)
            ]);
          }
        }
        samples.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 1]);
        var left = [], right = [];
        for (i = 0; i < samples.length; i++) {
          var a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
          var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
          var w = (w0 + (w1 - w0) * samples[i][2]) / 2;
          left.push([samples[i][0] - dy / len * w, samples[i][1] + dx / len * w]);
          right.push([samples[i][0] + dy / len * w, samples[i][1] - dx / len * w]);
        }
        var shape = left.concat(right.reverse());
        if (key) ribbonCache[key] = shape;
        poly(c, shape, color);
        return samples;
      }
      function pine(c, x, y, h, color, trunk, rim) {
        rect(c, x - h * 0.03, y - h * 0.16, h * 0.06, h * 0.16, trunk);
        for (var i = 0; i < 4; i++) {
          var w = h * (0.52 - i * 0.1), yy = y - h * (0.14 + i * 0.2);
          poly(c, [[x - w / 2, yy], [x + w / 2, yy], [x, yy - h * 0.34]], color);
          if (rim) poly(c, [[x + w * 0.18, yy - h * 0.02], [x + w / 2, yy], [x, yy - h * 0.34]], rim);
        }
      }

      function drawSky(c, t) {
        c.fillStyle = cachedGrad("sky", function () {
          var sky = c.createLinearGradient(0, -240, 0, WORLD.horizon + 16);
          [[0, "#070b22"], [0.3, "#1a2148"], [0.52, "#3d3a63"], [0.7, "#7d5768"],
           [0.86, "#cf8a5f"], [0.96, "#f0b678"], [1, "#f6c98c"]]
            .forEach(function (b) { sky.addColorStop(b[0], b[1]); });
          return sky;
        });
        c.fillRect(-260, -260, 1800, WORLD.horizon + 280);
        stars.forEach(function (st) {
          var fade = Math.max(0, 1 - (st.y + 180) / 430);
          c.fillStyle = "rgba(240,238,255," + (st.a * fade * 0.8) + ")";
          c.fillRect(st.x, st.y, st.r, st.r);
        });
        /* sol baixo à direita — a única direção de luz da cena */
        if (settings.atmosphere) {
          c.fillStyle = cachedGrad("sun", function () {
            var glow = c.createRadialGradient(1005, 438, 8, 1005, 438, 380);
            glow.addColorStop(0, "rgba(255,220,150,.75)");
            glow.addColorStop(0.3, "rgba(255,175,95,.32)");
            glow.addColorStop(1, "rgba(255,155,85,0)");
            return glow;
          });
          c.fillRect(560, 40, 900, 480);
        }
        c.fillStyle = "#ffedbe";
        c.beginPath(); c.arc(1005, 440, 34, Math.PI, 0); c.fill();
        /*ciclo ambiente 1: nuvens plana*/
        for (var ci = 0; ci < 4; ci++) {
          var cxp = ((ci * 397 + 120 + t * (3.1 + ci * 0.7)) % 1750) - 320;
          var cyp = 6 + ci * 74, cw = 210 - ci * 22;
          rect(c, cxp, cyp, cw, 10, "rgba(36,42,78,.26)");
          rect(c, cxp + cw * 0.2, cyp - 8, cw * 0.52, 8, "rgba(36,42,78,.26)");
          rect(c, cxp + cw * 0.12, cyp + 12, cw * 0.7, 4, "rgba(244,175,110,.16)");
        }
      }
      function drawFarRange(c) {
        /*chão do vale atrás de tudo, na*/
        c.fillStyle = cachedGrad("valley", function () {
          var valley = c.createLinearGradient(0, WORLD.horizon, 0, 760);
          valley.addColorStop(0, "#6a6c92"); valley.addColorStop(0.45, "#454e74");
          valley.addColorStop(1, "#2c3a58");
          return valley;
        });
        c.fillRect(-260, WORLD.horizon, 1800, 640);
        /*plano distante: ~80% rumo ao c*/
        poly(c, [[-260, 500], [-140, 392], [-40, 448], [80, 330], [190, 430], [300, 356],
                 [410, 442], [520, 368], [640, 446], [760, 382], [900, 452], [1030, 360],
                 [1150, 440], [1280, 384], [1420, 452], [1540, 500]], "#7e7fa6");
        poly(c, [[80, 330], [190, 430], [128, 438], [96, 386]], "#6d719c");
        poly(c, [[520, 368], [640, 446], [578, 450], [540, 404]], "#6d719c");
        poly(c, [[1030, 360], [1150, 440], [1088, 446], [1050, 398]], "#6d719c");
        [[80, 330], [300, 356], [520, 368], [1030, 360], [1280, 384]].forEach(function (p) {
          poly(c, [[p[0] - 17, p[1] + 26], [p[0], p[1]], [p[0] + 17, p[1] + 26],
                   [p[0] + 5, p[1] + 19], [p[0] - 4, p[1] + 29]], "#ddd8e8");
        });
        /*pinheiros minúsculos no cume: */
        for (var i = 0; i < farPines.length; i++)
          pine(c, farPines[i].x, farPines[i].y, farPines[i].h, "#5d6288", "#5d6288", null);
      }
      function drawCastleMountain(c, t) {
        /*a montanha do castelo: base ro*/
        poly(c, [[520, 680], [620, 548], [700, 492], [770, 456], [972, 456], [1046, 498],
                 [1120, 572], [1200, 680]], "#4a4f74");
        poly(c, [[870, 456], [972, 456], [1046, 498], [1120, 572], [1200, 680], [900, 680],
                 [902, 540]], "#5d5a7c"); /* face direita, banhada pelo sol */
        poly(c, [[700, 492], [770, 456], [830, 456], [800, 560], [720, 620], [620, 548]], "#3e4468");
        /*estratos da rocha + contorno d*/
        poly(c, [[620, 548], [700, 492], [736, 560], [672, 624]], "#424870");
        poly(c, [[1046, 498], [1120, 572], [1040, 620], [990, 540]], "#666284");
        poly(c, [[800, 560], [870, 520], [902, 620], [820, 660]], "#454b72");
        c.strokeStyle = "rgba(30,34,60,.35)"; c.lineWidth = 3;
        [[676, 566, 786, 536], [716, 618, 842, 578], [936, 534, 1036, 572], [924, 600, 1064, 642]]
          .forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
        for (var si = 0; si < slopePines.length; si++)
          pine(c, slopePines[si].x, slopePines[si].y, slopePines[si].h, "#3c4668", "#3c4668", null);
        c.strokeStyle = "rgba(232,164,102,.8)"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(972, 456); c.lineTo(1046, 498); c.lineTo(1120, 572); c.stroke();
        /*sombra projetada da montanha p*/
        poly(c, [[520, 680], [620, 548], [700, 640], [640, 700], [520, 706]], "rgba(24,28,52,.4)");
        /* sombra de contato sob as muralhas */
        poly(c, [[772, 460], [968, 460], [990, 478], [750, 478]], "#333a5e");

        /*Fortaleza Negra assentada no n*/
        var shade = "#363c60", lit = "#5a5678", roof = "#272d4f", rim = "#e0a068";
        function tower(x, topY, w, baseY, spireH) {
          rect(c, x - w / 2, topY, w, baseY - topY, shade);
          rect(c, x + w * 0.08, topY, w * 0.42, baseY - topY, lit);
          rect(c, x + w / 2 - 4, topY, 4, baseY - topY, rim);
          for (var bx = x - w / 2; bx < x + w / 2 - 6; bx += 13) rect(c, bx, topY - 9, 8, 9, shade);
          poly(c, [[x - w / 2 - 7, topY - 8], [x + w / 2 + 7, topY - 8], [x, topY - 8 - spireH]], roof);
          poly(c, [[x, topY - 8 - spireH], [x + w / 2 + 7, topY - 8], [x + 3, topY - 8]], "#39406a");
          rect(c, x - 2, topY - 14 - spireH, 4, 8, rim);
        }
        tower(794, 386, 46, 458, 44);
        tower(946, 394, 42, 458, 38);
        tower(870, 342, 62, 458, 58);
        rect(c, 794, 414, 152, 44, shade);
        rect(c, 870, 414, 76, 44, lit);
        rect(c, 942, 414, 4, 44, rim);
        for (var bx2 = 796; bx2 < 938; bx2 += 15) rect(c, bx2, 405, 9, 9, shade);
        /*portão: arco escuro com o únic*/
        poly(c, [[854, 458], [854, 432], [870, 420], [886, 432], [886, 458]], "#1e2340");
        var gateGlow = 0.72 + Math.sin(t * 1.9) * 0.1;
        rect(c, 863, 434, 14, 24, "rgba(255,172,84," + gateGlow + ")");
        rect(c, 868, 434, 3, 24, "rgba(255,224,160," + gateGlow + ")");
        CASTLE_WINDOWS.forEach(function (wpos, i) {
            var fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.4 + i * 1.9));
            rect(c, wpos[0] - 3, wpos[1], 6, 10, "rgba(255,198,100," + fl + ")");
          });
        /* ciclo ambiente 2: estandartes ao vento */
        [[794, 330], [946, 344]].forEach(function (fp, i) {
          var sway = Math.sin(t * 1.7 + i * 2.1) * 5;
          rect(c, fp[0] - 2, fp[1], 4, 22, "#454c76");
          poly(c, [[fp[0] + 2, fp[1]], [fp[0] + 30 + sway, fp[1] + 7], [fp[0] + 2, fp[1] + 16]], "#74304a");
        });
        /*estrada em zigue-zague descend*/
        ribbon(c, [[870, 458], [806, 490], [908, 516], [818, 552], [922, 590], [884, 640]],
          4, 11, "rgba(178,138,88,.9)", "roadMtn");
      }
      function fogLayer(c, y, t, speed, alpha, phase) {
        if (!settings.atmosphere) return;
        if (!fogSprite) fogSprite = radialSprite("238,220,205");
        var drift = ((t * speed + phase) % 560) - 280;
        c.globalAlpha = alpha;
        for (var i = -1; i < 5; i++) {
          var x = i * 340 + drift, r = 230;
          c.drawImage(fogSprite, x - r, y - r * 0.13, r * 2, r * 0.26);
        }
        c.globalAlpha = 1;
      }
      function drawMidHills(c, t) {
        /*colinas médias (~25% de névoa) sobrepond*/
        poly(c, [[-260, 1120], [-260, 700], [-60, 648], [180, 668], [420, 622], [660, 652],
                 [884, 618], [1100, 656], [1330, 624], [1540, 680], [1540, 1120]], "#2c4750");
        poly(c, [[420, 622], [660, 652], [884, 618], [1100, 656], [980, 700], [700, 706], [520, 676]],
          "#33525a");
        c.strokeStyle = "rgba(240,180,110,.4)"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(660, 652); c.lineTo(884, 618); c.lineTo(1100, 656); c.stroke();
        grassMid.forEach(function (g) {
          if (g.y < 640) return;
          rect(c, g.x, g.y, 5, 3, g.tone < 0.5 ? "#3a5c58" : "#2a4a4c");
        });
        /* pinheiros do plano médio (~1,5×) */
        midTrees.forEach(function (tr) {
          if (Math.abs(tr.x - 884) < 70 && tr.y < 700) return; /* respiro ao redor da estrada */
          pine(c, tr.x, tr.y, tr.h, tr.tone < 0.5 ? "#1f3d44" : "#27494e", "#2c2119",
            tr.tone < 0.3 ? "rgba(240,180,110,.35)" : null);
        });
        /* vila de Pedraverde à esquerda: contrapeso do castelo */
        TITLE_HOUSES.forEach(function (hs, i) {
          var s = hs.s;
          rect(c, hs.x - 34 * s, hs.y - 34 * s, 68 * s, 34 * s, "#3a3040");
          rect(c, hs.x, hs.y - 34 * s, 34 * s, 34 * s, "#463a44");
          poly(c, [[hs.x - 42 * s, hs.y - 34 * s], [hs.x + 42 * s, hs.y - 34 * s], [hs.x, hs.y - 64 * s]], "#5c3540");
          poly(c, [[hs.x, hs.y - 64 * s], [hs.x + 42 * s, hs.y - 34 * s], [hs.x + 4 * s, hs.y - 34 * s]], "#6e4250");
          var fl = 0.68 + 0.32 * Math.sin(t * 2.5 + i * 2.2);
          rect(c, hs.x - 20 * s, hs.y - 24 * s, 11 * s, 13 * s, "rgba(255,198,100," + fl + ")");
          rect(c, hs.x + 10 * s, hs.y - 24 * s, 11 * s, 13 * s, "rgba(255,176,88," + (fl * 0.85) + ")");
          rect(c, hs.x + 18 * s, hs.y - 58 * s, 9 * s, 18 * s, "#2e2634");
          /* ciclo ambiente 3: fumaça das chaminés */
          for (var sm = 0; sm < 3; sm++) {
            var rise = ((t * 9 + sm * 17 + i * 11) % 52);
            c.fillStyle = "rgba(226,222,232," + (0.13 * (1 - rise / 52)) + ")";
            c.beginPath();
            c.arc(hs.x + 22 * s + rise * 0.32, hs.y - 60 * s - rise, 4 + rise * 0.16, 0, 6.29);
            c.fill();
          }
        });
        /* riacho cruzando o vale: segunda linha-guia */
        ribbon(c, [[-260, 856], [180, 820], [520, 848], [838, 806], [1160, 838], [1540, 800]],
          15, 15, "rgba(122,163,184,.5)", "stream");
        ribbon(c, [[-260, 850], [180, 815], [520, 843], [838, 801], [1160, 833], [1540, 795]],
          4, 4, "rgba(220,238,248,.45)", "streamHi");
        /*estrada reaparece atrás da col*/
        ribbon(c, [[884, 640], [782, 706], [872, 782], [726, 872], [560, 972], [452, 1120]],
          13, 92, "#b98f5f", "roadValley");
        ribbon(c, [[884, 640], [782, 706], [872, 782], [726, 872], [560, 972], [452, 1120]],
          6, 46, "#cda671", "roadValleyHi");
        /* ponte de pedra sobre o riacho, onde a estrada cruza */
        poly(c, [[806, 800], [884, 786], [896, 812], [818, 826]], "#4a4a58");
        for (var pl = 0; pl < 5; pl++) rect(c, 816 + pl * 16, 792 - pl * 1.5, 9, 26, "#5d5d6e");
        /* postes-marco encolhendo rumo ao horizonte */
        [[838, 676, 15], [806, 736, 21], [838, 828, 29], [668, 924, 40]].forEach(function (post) {
          rect(c, post[0], post[1] - post[2], post[2] * 0.16, post[2], "#33261a");
          rect(c, post[0] - post[2] * 0.1, post[1] - post[2] - post[2] * 0.22,
            post[2] * 0.36, post[2] * 0.26, "rgba(255,198,100,.9)");
        });
      }
      function drawNearGround(c, t) {
        /* primeiro plano (0% de névoa): o mais escuro e saturado */
        poly(c, [[-260, 1240], [-260, 912], [60, 862], [380, 896], [700, 856], [1020, 892],
                 [1330, 860], [1540, 906], [1540, 1240]], "#14263a");
        c.strokeStyle = "rgba(240,180,110,.28)"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(380, 896); c.lineTo(700, 856); c.lineTo(1020, 892); c.stroke();
        /* trecho final da estrada, largo, saindo pela base */
        ribbon(c, [[726, 872], [560, 972], [452, 1120]], 34, 92, "#b98f5f", "roadNear");
        ribbon(c, [[726, 872], [560, 972], [452, 1120]], 17, 46, "#cda671", "roadNearHi");
        grassNear.forEach(function (g) {
          rect(c, g.x, g.y - g.h, 3, g.h, g.tone < 0.6 ? "#1e4238" : "#2a5546");
          if (g.tone > 0.93) rect(c, g.x - 1, g.y - g.h - 5, 5, 5, "#e8c476");
        });
        /*fogueira embaixo à esquerda: c*/
        var fx = 252, fy = 868;
        var flick = 0.8 + Math.sin(t * 7.3) * 0.12 + Math.sin(t * 13.1) * 0.06;
        if (settings.atmosphere) {
          if (!fireSprite) fireSprite = radialSprite("255,190,100");
          c.globalAlpha = 0.5 * flick;
          c.drawImage(fireSprite, fx - 120, fy - 136, 240, 240);
          c.globalAlpha = 1;
        }
        poly(c, [[fx - 30, fy], [fx + 30, fy], [fx + 16, fy - 10], [fx - 16, fy - 10]], "#241a12");
        poly(c, [[fx - 13, fy - 6], [fx + 13, fy - 6], [fx + 3 * flick, fy - 44 * flick]], "#e8873a");
        poly(c, [[fx - 7, fy - 6], [fx + 8, fy - 6], [fx, fy - 30 * flick]], "#ffc46a");
        rect(c, fx - 44, fy - 4, 22, 8, "#2c2119"); rect(c, fx + 24, fy - 4, 22, 8, "#2c2119");
        /* pinheiros próximos (~3× os do cume distante) */
        pine(c, 92, 966, 150, "#0d1f30", "#1a1218", "rgba(240,180,110,.3)");
        pine(c, 1188, 962, 164, "#0d1f30", "#1a1218", "rgba(240,180,110,.3)");
        pine(c, 1096, 980, 112, "#102636", "#1a1218", null);
      }
      function drawFireflies(c, t) {
        if (!settings.atmosphere) return;
        var count = view.portrait ? 30 : 56;
        for (var i = 0; i < count; i++) {
          var f = fireflies[i];
          var x = f.x + Math.sin(t * f.s + f.p) * (f.near ? 22 : 13);
          var y = f.y + Math.cos(t * f.s * 0.8 + f.p) * (f.near ? 13 : 8);
          var blink = Math.abs(Math.sin(t * 1.15 + f.p * 3));
          var a = (f.near ? 0.85 : 0.4) * blink;
          if (a < 0.05) continue;
          c.fillStyle = "rgba(255,226,140," + a + ")";
          c.fillRect(x, y, f.r, f.r);
          c.fillStyle = "rgba(255,210,110," + (a * 0.16) + ")";
          c.fillRect(x - f.r * 0.7, y - f.r * 0.7, f.r * 2.4, f.r * 2.4);
        }
      }
      /*419 brasas douradas do vale: nascem, sobem, apagam*/
      function drawEmbers(c, t) {
        if (!settings.atmosphere) return;
        for (var i = 0; i < 14; i++) {
          var u = (i * 0.61803) % 1, life = (t * 0.09 + u) % 1;
          var x = 180 + u * 1280 + Math.sin(t * 0.6 + i * 2.1) * 14;
          var y = 700 - life * 240, a = Math.sin(life * Math.PI) * 0.48;
          if (a < 0.04) continue;
          c.fillStyle = "rgba(242,192,99," + a + ")";
          c.fillRect(x, y, 3, 3);
          c.fillStyle = "rgba(255,233,168," + a * 0.8 + ")";
          c.fillRect(x + 1, y + 1, 1, 1);
        }
      }
      /*moldura de primeiro plano: só borda infe*/
      function drawFrame(c) {
        var vw = view.vw, vh = view.vh, dark = "#060d1a";
        var vg = c.createRadialGradient(vw/2, vh*0.42, vh*0.28, vw/2, vh*0.5, vh*0.78);
        vg.addColorStop(0, "rgba(4,6,16,0)"); vg.addColorStop(1, "rgba(4,6,16,.42)");
        c.fillStyle = vg; c.fillRect(0, 0, vw, vh);
        /*zona quieta: véu quente atrás do logo (t*/
        var top = c.createLinearGradient(0, 0, 0, vh * 0.3);
        top.addColorStop(0, "rgba(8,8,18,.38)"); top.addColorStop(1, "rgba(8,8,18,0)");
        c.fillStyle = top; c.fillRect(0, 0, vw, vh * 0.3);
        var bot = c.createLinearGradient(0, vh * 0.52, 0, vh);
        bot.addColorStop(0, "rgba(10,8,10,0)"); bot.addColorStop(0.45, "rgba(10,8,10,.34)");
        bot.addColorStop(1, "rgba(8,6,8,.72)");
        c.fillStyle = bot; c.fillRect(0, vh * 0.52, vw, vh * 0.48);
        poly(c, [[-10, vh + 10], [-10, vh * 0.93], [vw * 0.1, vh * 0.955], [vw * 0.2, vh * 0.975],
                 [vw * 0.3, vh + 10]], dark);
        poly(c, [[vw + 10, vh + 10], [vw + 10, vh * 0.94], [vw * 0.9, vh * 0.96],
                 [vw * 0.8, vh * 0.98], [vw * 0.7, vh + 10]], dark);
        pine(c, vw * 0.035, vh * 1.01, vh * 0.115, dark, dark, null);
        pine(c, vw * 0.965, vh * 1.01, vh * 0.12, dark, dark, null);
        /* galho no canto superior esquerdo */
        c.strokeStyle = dark; c.lineCap = "round";
        c.lineWidth = Math.max(5, vh * 0.009);
        c.beginPath(); c.moveTo(-6, vh * 0.015);
        c.quadraticCurveTo(vw * 0.08, vh * 0.04, vw * 0.15, vh * 0.075); c.stroke();
        c.lineWidth = Math.max(3, vh * 0.005);
        c.beginPath(); c.moveTo(vw * 0.06, vh * 0.035);
        c.quadraticCurveTo(vw * 0.11, vh * 0.025, vw * 0.17, vh * 0.04); c.stroke();
        for (var i = 0; i < frameLeaves.length; i++) {
          var lf = frameLeaves[i];
          rect(c, lf.u * vw * 0.16, vh * (0.012 + lf.u * 0.055 + lf.jy), lf.w, lf.h, dark);
        }
      }

      function drawScene(now) {
        var t = settings.reduceMotion ? 12 : (now - sceneStart) / 1000;
        var c = sctx;
        pointer.x += (pointer.tx - pointer.x) * 0.045;
        pointer.y += (pointer.ty - pointer.y) * 0.045;
        /*parallax 0,05 → 1 de trás para*/
        var amp = view.portrait ? 7 : 14;
        var drift = settings.reduceMotion ? 0 : Math.sin(t * 0.045) * amp * 0.45;
        var offX = settings.reduceMotion ? 0 : (-pointer.x * amp + drift) / view.scale;
        var offY = settings.reduceMotion ? 0 : (-pointer.y * amp * 0.45) / view.scale;
        c.setTransform(view.pxScale, 0, 0, view.pxScale, 0, 0);
        rect(c, 0, 0, view.vw, view.vh, "#14263a");
        c.translate(view.vw / 2 - view.cx * view.scale, view.vh / 2 - view.cy * view.scale);
        c.scale(view.scale, view.scale);
        c.save(); c.translate(offX * 0.05, offY * 0.05); drawSky(c, t); c.restore();
        c.save(); c.translate(offX * 0.2, offY * 0.2); drawFarRange(c); c.restore();
        c.save(); c.translate(offX * 0.45, offY * 0.45);
        c.save(); c.translate(870, 458); c.scale(1.22, 1.22); c.translate(-870, -458);
        drawCastleMountain(c, t); c.restore();
        fogLayer(c, 472, t, 7, 0.16, 60); /* névoa no pé do castelo */
        c.restore();
        c.save(); c.translate(offX * 0.75, offY * 0.75);
        drawMidHills(c, t);
        fogLayer(c, 676, t, -5, 0.14, 300); /* névoa do vale, sentido oposto */
        c.restore();
        c.save(); c.translate(offX, offY);
        drawNearGround(c, t);
        drawFireflies(c, t);
        drawEmbers(c, t);
        c.restore();
        c.setTransform(view.pxScale, 0, 0, view.pxScale, 0, 0);
        drawFrame(c);
        if (titleArtPro()) drawTitleProGrade(c);
      }
      /* Etapa 9 (B Pro, padrão desde 2026-12-19): a cena simples aprovada ganha a
         mesma luz do mundo — grade carvão quente nas bordas,
         clarão de amanhecer contido e dither em cluster (nunca
         quadriculação) sobre céu/colinas. Sem redesenho, sem
         dragão, sem cara de IA: profundidade sutil sobre o modelo. */
      var titleProCache = null;
      function titleArtPro() {
        if (titleProCache !== null) return titleProCache;
        var q = null, stored = null;
        try { q = new URLSearchParams(window.location.search).get("art"); } catch (e) {}
        try { stored = window.localStorage.getItem("aldenor.art"); } catch (e) {}
        var modes = ["baseline", "pro", "hybrid", "signature"];
        titleProCache = (modes.indexOf(q) >= 0 ? q
          : modes.indexOf(stored) >= 0 ? stored : "pro") === "pro";
        return titleProCache;
      }
      function drawTitleProGrade(c) {
        var vw = view.vw, vh = view.vh;
        var vg = c.createRadialGradient(vw * 0.5, vh * 0.42, vh * 0.18,
          vw * 0.5, vh * 0.55, vh * 0.85);
        vg.addColorStop(0, "rgba(232,196,118,0.07)");
        vg.addColorStop(0.55, "rgba(32,27,20,0.05)");
        vg.addColorStop(1, "rgba(18,16,13,0.42)");
        c.fillStyle = vg; c.fillRect(0, 0, vw, vh);
        var bg = c.createLinearGradient(0, vh * 0.62, 0, vh);
        bg.addColorStop(0, "rgba(18,16,13,0)");
        bg.addColorStop(1, "rgba(18,16,13,0.5)");
        c.fillStyle = bg; c.fillRect(0, vh * 0.62, vw, vh * 0.38);
        /* dither determinístico em cluster: pares de pixels, não grade */
        var rnd = seeded(90210);
        c.fillStyle = "rgba(246,236,214,0.05)";
        for (var i = 0; i < 70; i++) {
          var dx = rnd() * vw, dy = rnd() * vh * 0.5;
          c.fillRect(dx, dy, 2, 2);
          if (rnd() < 0.5) c.fillRect(dx + 3, dy + 1, 2, 2);
        }
        c.fillStyle = "rgba(18,16,13,0.16)";
        for (var j = 0; j < 110; j++) {
          var ex = rnd() * vw, ey = vh * 0.45 + rnd() * vh * 0.55;
          c.fillRect(ex, ey, 3, 2);
          if (rnd() < 0.5) c.fillRect(ex + 4, ey + 2, 2, 2);
        }
      }
      var sceneWork = new Float32Array(120), sceneWorkIdx = 0, sceneWorkN = 0;
      function sceneLoop(now) {
        var t0 = performance.now();
        drawScene(now);
        sceneWork[sceneWorkIdx] = performance.now() - t0;
        sceneWorkIdx = (sceneWorkIdx + 1) % 120;
        if (sceneWorkN < 120) sceneWorkN++;
        sceneRaf = requestAnimationFrame(sceneLoop);
      }
      function syncSceneLoop() {
        /*prefers-reduced-motion / ajust*/
        if (!active) {
          if (sceneRaf) cancelAnimationFrame(sceneRaf);
          sceneRaf = null;
          return;
        }
        if (settings.reduceMotion || document.hidden) {
          if (sceneRaf) cancelAnimationFrame(sceneRaf);
          sceneRaf = null;
          drawScene(sceneStart + 12000);
        } else if (!sceneRaf) {
          sceneRaf = requestAnimationFrame(sceneLoop);
        }
      }
      document.addEventListener("visibilitychange", syncSceneLoop);
      if (window.matchMedia) {
        var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
        var onMotionChange = function (e) {
          try {
            if (window.localStorage.getItem("aldenor.a11y.motion") !== null) return;
          } catch (err) {}
          settings.reduceMotion = e.matches;
          var tgl = document.getElementById("atTglMotion");
          if (tgl) tgl.setAttribute("aria-checked", settings.reduceMotion ? "true" : "false");
          syncSceneLoop();
        };
        if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
      }
      resizeScene();
      syncSceneLoop();

      /* ---------- Kael em pixel art ---------- */
      /*Herói detalhado da prévia, desenhado a p*/
