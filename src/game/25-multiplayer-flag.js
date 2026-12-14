    /* ============================================================
       ALDENOR 4.0 — cliente coop atrás de feature flag
       (?coop=1 ou localStorage aldenor.coop=1). Sem flag, este
       arquivo retorna antes de definir qualquer coisa: solo
       intacto (hooks em 13/19 viram no-op sem __ALDENOR_COOP__).

       Servidor autoritativo local (http://127.0.0.1:8787):
       POST /campaigns, /campaigns/:id/join|ready|command|recover,
       GET  /campaigns/:id/snapshot, GET /campaigns/:id/events
       (SSE com header x-token — EventSource não manda header,
       então o stream é lido via fetch + ReadableStream).
       Comandos: explore.move, travel.request, travel.confirm,
       npc.interact, explore.ping, presence.set.
       Snapshot: players[id]={name,pos,dir,hp,maxHp,connected,
       presence,appearance}, world={region,encounter,dialogue,
       ping,travel}, phase, revision.

       Regras do cliente:
       - servidor manda: posição local só muda a partir do
         snapshot (reconciliação), nunca antes da confirmação;
       - tryMove/interact são interceptados por reatribuição
         neste arquivo (15 não é tocado) só com sessão ativa;
       - câmera continua individual (nada aqui lê/escreve CAM,
         exceto snapCamera em teleporte/troca de região);
       - parceiro entra na ordenação por profundidade do
         drawExplore (hook mínimo em 13) e no minimapa (19).
       ============================================================ */
    (function () {
      var on = /[?&]coop=1/.test(location.search) || localStorage.getItem("aldenor.coop") === "1";
      if (!on) return;
      var base = (localStorage.getItem("aldenor.coop.server") || "http://127.0.0.1:8787").replace(/\/$/, "");
      var SESSION_KEY = "aldenor.coop.session";

      var REGION_TO_MAP = {
        pedraverde: "vila", vila: "vila", cripta: "cripta",
        costa: COSTA_MAP_ID, costa_do_naufragio: COSTA_MAP_ID,
        minas: MINAS_MAP_ID, minas_de_brasa: MINAS_MAP_ID,
        coracao: CORACAO_MAP_ID, coracao_da_mina: CORACAO_MAP_ID
      };
      var REGION_LABEL = {
        pedraverde: "Pedraverde", vila: "Pedraverde", cripta: "Cripta Sombria",
        costa: "Costa do Naufrágio", costa_do_naufragio: "Costa do Naufrágio",
        minas: "Minas de Brasa", minas_de_brasa: "Minas de Brasa",
        coracao: "Coração da Mina", coracao_da_mina: "Coração da Mina"
      };
      /* servidor atual: travessia só vila <-> cripta, perto do portal */
      var TRAVEL_OPTIONS = ["vila", "cripta"];
      var PHASE_LABEL = {
        lobby: "aguardando a dupla ficar pronta",
        active: "ativo",
        encounter: "em batalha cooperativa",
        paused: "pausado (parceiro desconectado)"
      };

      /* ---------- estado da sessão ---------- */
      var coop = {
        campaignId: null, playerId: null, token: null, recovery: null,
        invite: null, snapshot: null, revision: -1,
        pendingMove: false, queuedMove: null, cmdSeq: 0,
        partner: null,        // projeção do parceiro (snapshot)
        partnerVis: null,     // interpolação visual do parceiro
        localPing: null,      // fallback visual se o snapshot não trouxer ping
        sseAbort: null, sseRetryMs: 1500, leaving: false,
        pingSeen: null, lastMoveSentAt: 0, presenceSent: null
      };

      function phase() { return coop.snapshot ? coop.snapshot.phase : null; }
      function joined() { return !!(coop.campaignId && coop.playerId && coop.token); }
      /* "Coop ativo": sessão em andamento (ativo ou pausado). No lobby
         o herói ainda se move localmente; ao ativar, o snapshot
         reconcilia posição/região (servidor manda). */
      function coopActive() {
        var p = phase();
        return joined() && (p === "active" || p === "paused" || p === "encounter");
      }
      function me() {
        return coop.snapshot && coop.snapshot.players
          ? coop.snapshot.players[coop.playerId] || null : null;
      }
      function partnerOf(snap) {
        if (!snap || !snap.players) return null;
        for (var id in snap.players)
          if (id !== coop.playerId) return snap.players[id];
        return null;
      }
      function dirOf(dx, dy) {
        return dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
      }
      function validDir(d) {
        return d === "up" || d === "down" || d === "left" || d === "right";
      }

      /* ---------- transporte ---------- */
      function call(path, opts) {
        opts = opts || {};
        var headers = { "content-type": "application/json" };
        if (coop.token) headers["x-token"] = coop.token;
        return fetch(base + path, {
          method: opts.method || "POST",
          headers: headers,
          body: opts.body ? JSON.stringify(opts.body) : undefined
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) {
            data._status = r.status;
            return data;
          });
        });
      }
      function command(type, payload) {
        var id = "cmd-" + Date.now().toString(36) + "-" + (++coop.cmdSeq) +
          "-" + Math.random().toString(36).slice(2, 8);
        return call("/campaigns/" + coop.campaignId + "/command", {
          body: {
            id: id, actorId: coop.playerId, type: type,
            payload: payload || {}, revision: coop.revision
          }
        }).then(function (r) {
          if (r.snapshot) applySnapshot(r.snapshot);
          if (!r.ok && r.error && /revis/i.test(r.error)) refreshSnapshot();
          return r;
        });
      }
      function refreshSnapshot() {
        if (!joined()) return Promise.resolve(null);
        return call("/campaigns/" + coop.campaignId + "/snapshot", { method: "GET" })
          .then(function (r) { if (r.snapshot) applySnapshot(r.snapshot); return r; })
          .catch(function () { return null; });
      }

      /* SSE com x-token via fetch streaming + reconexão com backoff. */
      function connectEvents() {
        if (!joined() || coop.leaving) return;
        if (coop.sseAbort) { try { coop.sseAbort.abort(); } catch (e) {} }
        var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        coop.sseAbort = ctrl;
        fetch(base + "/campaigns/" + coop.campaignId + "/events", {
          method: "GET",
          headers: { "x-token": coop.token, "accept": "text/event-stream" },
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          if (!r.ok || !r.body || !r.body.getReader) throw new Error("events " + r.status);
          coop.sseRetryMs = 1500;
          setStatus("conectado ao servidor local");
          var reader = r.body.getReader();
          var decoder = new TextDecoder();
          var buf = "";
          function pump() {
            return reader.read().then(function (chunk) {
              if (chunk.done) throw new Error("stream encerrado");
              buf += decoder.decode(chunk.value, { stream: true });
              var idx;
              while ((idx = buf.indexOf("\n\n")) >= 0) {
                var block = buf.slice(0, idx); buf = buf.slice(idx + 2);
                handleSseBlock(block);
              }
              return pump();
            });
          }
          return pump();
        }).catch(function () {
          if (coop.leaving || !joined()) return;
          setStatus("conexão perdida — reconectando…");
          var wait = coop.sseRetryMs;
          coop.sseRetryMs = Math.min(8000, coop.sseRetryMs * 2);
          setTimeout(function () {
            refreshSnapshot().then(connectEvents);
          }, wait);
        });
      }
      function handleSseBlock(block) {
        var lines = block.split("\n");
        for (var i = 0; i < lines.length; i++) {
          if (lines[i].indexOf("data:") !== 0) continue;
          try {
            var msg = JSON.parse(lines[i].slice(5).trim());
            if (msg && msg.snapshot) applySnapshot(msg.snapshot);
          } catch (e) { /* bloco parcial/heartbeat: ignora */ }
        }
      }

      /* ---------- snapshot → mundo local (servidor manda) ---------- */
      function applySnapshot(snap) {
        if (!snap || typeof snap !== "object") return;
        if (typeof snap.revision === "number" && snap.revision < coop.revision) return;
        coop.snapshot = snap;
        if (typeof snap.revision === "number") coop.revision = snap.revision;
        try {
          var world = snap.world || {};
          var mine = me();
          coop.partner = partnerOf(snap);
          updatePartnerVis(coop.partner);
          if (coopActive() && mine) syncLocalPlayer(mine, world);
          renderCoopUi();
        } catch (e) {
          setStatus("erro ao aplicar snapshot: " + (e && e.message || e));
        }
      }
      function syncLocalPlayer(mine, world) {
        if (typeof mine.hp === "number") S.hp = mine.hp;
        if (typeof mine.maxHp === "number" && mine.maxHp > 0) S.maxHp = mine.maxHp;
        var mapId = world.region ? REGION_TO_MAP[world.region] : null;
        var regionChanged = !!(mapId && mapId !== S.mapId);
        if (regionChanged) S.mapId = mapId;
        if (mine.pos && typeof mine.pos.x === "number" && typeof mine.pos.y === "number") {
          var dx = mine.pos.x - S.px, dy = mine.pos.y - S.py;
          if (dx || dy) {
            var fromX = S.px, fromY = S.py;
            S.px = mine.pos.x; S.py = mine.pos.y;
            if (Math.abs(dx) + Math.abs(dy) === 1 && !regionChanged && S.mode === "explore") {
              /* passo confirmado: mesmo deslize/peso do solo, sem
                 afterStep local (encontro/gate são do servidor). */
              S.stepAlt = !S.stepAlt; S.steps++;
              walkOnStep(fromX, fromY, S.px, S.py, dx, dy);
              sfx("step");
            } else {
              snapCamera(); // teleporte/travessia: câmera individual encaixa
            }
          }
        }
        if (validDir(mine.dir)) S.dir = mine.dir;
        updateHUD();
        syncActionButton();
        if (regionChanged) renderPanel();
      }
      function updatePartnerVis(p) {
        if (!p || !p.pos || typeof p.pos.x !== "number" || typeof p.pos.y !== "number") {
          coop.partnerVis = null;
          return;
        }
        var now = performance.now();
        var cur = partnerPosAt(now);
        var dist = cur ? Math.abs(p.pos.x - cur.x) + Math.abs(p.pos.y - cur.y) : 99;
        var dir = validDir(p.dir) ? p.dir
          : cur && dist > 0 ? dirOf(Math.sign(p.pos.x - cur.x), Math.sign(p.pos.y - cur.y))
          : (coop.partnerVis ? coop.partnerVis.dir : "down");
        if (!cur || dist > 2 || prefReduceMotion) {
          coop.partnerVis = {
            fx: p.pos.x, fy: p.pos.y, tx: p.pos.x, ty: p.pos.y,
            start: now, dur: 0, dir: dir
          };
        } else if (dist > 0) {
          coop.partnerVis = {
            fx: cur.x, fy: cur.y, tx: p.pos.x, ty: p.pos.y,
            start: now, dur: 168 * Math.max(1, dist), dir: dir
          };
        } else if (coop.partnerVis) {
          coop.partnerVis.dir = dir;
        }
      }
      function partnerPosAt(now) {
        var v = coop.partnerVis;
        if (!v) return null;
        if (!v.dur || now >= v.start + v.dur) return { x: v.tx, y: v.ty, moving: false };
        var t = Math.max(0, (now - v.start) / v.dur);
        var e = 0.75 * t + 0.25 * t * t * (3 - 2 * t); // mesmo easing do deslize solo
        return {
          x: v.fx + (v.tx - v.fx) * e,
          y: v.fy + (v.ty - v.fy) * e,
          moving: true
        };
      }
      function partnerVisible() {
        if (!coopActive() || !coop.partner || !coop.partnerVis) return false;
        var pr = coop.partner.region;
        if (pr && REGION_TO_MAP[pr] && REGION_TO_MAP[pr] !== S.mapId) return false;
        return true;
      }
      function currentPing() {
        var w = coop.snapshot && coop.snapshot.world;
        var p = w && w.ping;
        if (p && typeof p.x === "number" && typeof p.y === "number") {
          /* servidor marca ping por revisão, sem relógio: expira
             8 s depois de visto pela primeira vez neste cliente */
          var rev = typeof p.revision === "number" ? p.revision : coop.revision;
          if (!coop.pingSeen || coop.pingSeen.rev !== rev)
            coop.pingSeen = { rev: rev, at: Date.now() };
          if (Date.now() - coop.pingSeen.at < 8000) return { x: p.x, y: p.y };
        }
        if (coop.localPing && Date.now() - coop.localPing.at < 8000) return coop.localPing;
        return null;
      }

      /* ---------- interceptação de movimento/interação ----------
         Reatribuição dos bindings do mesmo script: 15 fica intacto
         e, sem flag, nada disto existe. Sem confirmação do
         servidor, o herói não anda (só vira para a direção). */
      var soloTryMove = tryMove;
      tryMove = function (dx, dy) {
        if (!coopActive() || S.mode !== "explore") return soloTryMove(dx, dy);
        S.dir = dirOf(dx, dy);
        if (phase() === "paused") {
          setStatus("pausado: aguardando o parceiro reconectar");
          return;
        }
        if (phase() === "encounter") {
          setStatus("em batalha cooperativa: escolha sua ação no painel coop");
          return;
        }
        if (coop.pendingMove) { coop.queuedMove = { dx: dx, dy: dy }; return; }
        sendMove(dx, dy);
      };
      function sendMove(dx, dy, retried) {
        coop.pendingMove = true;
        coop.lastMoveSentAt = Date.now();
        command("explore.move", { dx: dx, dy: dy }).then(function (r) {
          coop.pendingMove = false;
          if (!r.ok && r.error && /revis/i.test(r.error) && !retried &&
              coopActive() && phase() === "active") {
            /* parceiro moveu entre o snapshot e o comando: busca a
               revisão nova e tenta o mesmo passo uma única vez */
            refreshSnapshot().then(function () {
              if (coopActive() && phase() === "active" && S.mode === "explore" && !coop.pendingMove)
                sendMove(dx, dy, true);
            });
            return;
          }
          if (!r.ok && r.error && !/revis/i.test(r.error)) setStatus(r.error);
          var q = coop.queuedMove; coop.queuedMove = null;
          if (q && coopActive() && phase() === "active" && S.mode === "explore") {
            /* servidor aceita 1 passo/120 ms: espaça o passo enfileirado */
            var wait = Math.max(0, 130 - (Date.now() - coop.lastMoveSentAt));
            if (wait) setTimeout(function () {
              if (coopActive() && phase() === "active" && !coop.pendingMove) sendMove(q.dx, q.dy);
            }, wait);
            else sendMove(q.dx, q.dy);
          }
        }).catch(function () {
          coop.pendingMove = false; coop.queuedMove = null;
          setStatus("servidor local indisponível");
        });
      }

      var soloInteract = interact;
      interact = function () {
        if (!coopActive() || S.mode !== "explore") return soloInteract();
        var npc = npcNearHero();
        if (!npc) return soloInteract(); // baú/porta etc.: fronteira atual é só NPC
        command("npc.interact", { npcId: npc.id }).then(function (r) {
          if (!r.ok && r.error) setStatus(r.error);
        }).catch(function () { setStatus("servidor local indisponível"); });
      };
      function npcNearHero() {
        var list = S.mapId === COSTA_MAP_ID ? COSTA_NPCS
          : (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) ? MINAS_NPCS
          : S.mapId === "vila" ? NPCS : [];
        var f = frontTile();
        var adj = null;
        for (var i = 0; i < list.length; i++) {
          var n = list[i];
          if (n.x === f.x && n.y === f.y) return n;
          if (Math.abs(n.x - S.px) + Math.abs(n.y - S.py) === 1) adj = n;
        }
        return adj;
      }

      /* ---------- desenho do parceiro (hook em 13) ---------- */
      var partnerSpriteCache = {};
      function shadeHex(hex, f, add) {
        var n = parseInt(hex.slice(1), 16);
        function tone(v) { return Math.max(0, Math.min(255, Math.round(v * f + add))); }
        return "#" + ((1 << 24) + (tone((n >> 16) & 255) << 16) +
          (tone((n >> 8) & 255) << 8) + tone(n & 255)).toString(16).slice(1);
      }
      function partnerSprite(frameName, map, orient, appearance) {
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appearance || null);
        /* servidor atual manda appearance={tunic:"#hex"} (placeholder
           por slot); aparência completa do solo também é aceita */
        var tunic = appearance && typeof appearance.tunic === "string" &&
          /^#[0-9a-f]{6}$/i.test(appearance.tunic) ? appearance.tunic : null;
        var k = AP.key(app) + ":" + (tunic || "-") + ":" + frameName;
        var hit = partnerSpriteCache[k];
        if (!hit) {
          if (Object.keys(partnerSpriteCache).length > 64) partnerSpriteCache = {};
          var pal = AP.heroPalette(app, PAL);
          if (tunic) {
            pal.B = tunic;
            pal.D = shadeHex(tunic, 0.62, 0);
            pal.L = shadeHex(tunic, 1.25, 24);
          }
          hit = { map: AP.transform(map, orient, app), pal: pal };
          partnerSpriteCache[k] = hit;
        }
        return hit;
      }
      function partnerFootY() {
        if (!partnerVisible()) return null;
        var pos = partnerPosAt(performance.now());
        return pos ? (pos.y + 1) * TILE : null;
      }
      function drawPartner(now) {
        try {
          if (!partnerVisible()) return;
          var pos = partnerPosAt(now);
          if (!pos) return;
          var p = coop.partner, dir = coop.partnerVis.dir;
          var moving = pos.moving && !prefReduceMotion;
          var seq = [0, 1, 0, 2];
          var fi = moving ? seq[Math.floor(tick / 7) % 4] : 0;
          var frames = dir === "up" ? [KNIGHT_UP, KNIGHT_UP_B, KNIGHT_UP_C]
            : dir === "down" ? [KNIGHT_DOWN, KNIGHT_DOWN_B, KNIGHT_DOWN_C]
            : [KNIGHT_SIDE, KNIGHT_SIDE_B, KNIGHT_SIDE_C];
          var frameNames = dir === "up" ? ["up", "upB", "upC"]
            : dir === "down" ? ["down", "downB", "downC"] : ["side", "sideB", "sideC"];
          var orient = dir === "up" ? "up" : dir === "down" ? "down" : "side";
          var cx = pos.x * TILE + 8, footY = (pos.y + 1) * TILE;
          var bobP = (!moving && !prefReduceMotion && Math.floor(tick / 14) % 2 === 0) ? -1 : 0;
          ctx.save();
          if (p.connected === false) ctx.globalAlpha = 0.45;
          drawGroundShadow(cx, footY, 11);
          var hs = partnerSprite(frameNames[fi], frames[fi], orient, p.appearance);
          var spr = spriteCanvas(hs.map, hs.pal, 1, dir === "left");
          ctx.drawImage(spr, cx - 9, footY - 17 + bobP, 18, 18);
          /* nome discreto sobre a cabeça, com contorno p/ leitura */
          var label = String(p.name || "Parceiro").slice(0, 16);
          ctx.font = "bold 6.5px Georgia, serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = "rgba(16,12,8,0.8)";
          ctx.strokeText(label, cx, footY - 19 + bobP);
          ctx.fillStyle = p.connected === false ? "#B9AE97" : "#DFF3EE";
          ctx.fillText(label, cx, footY - 19 + bobP);
          ctx.restore();
        } catch (e) { /* desenho coop nunca quebra o quadro solo */ }
      }
      /* Sobre a luz (hook em 13): marcador de ping + seta do
         parceiro fora da câmera, em coordenadas de mundo
         recortadas à vista atual (CAM.rx/ry/viewW/viewH). */
      function drawOverlay(now) {
        try {
          if (!coopActive() || S.mode === "battle") return;
          var ping = currentPing();
          if (ping) {
            var px = ping.x * TILE + 8, py = ping.y * TILE + 8;
            var pulse = prefReduceMotion ? 0 : Math.sin(now / 160) * 1.2;
            ctx.save();
            ctx.strokeStyle = "rgba(127,212,193,0.9)"; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(px, py - 5.5 - pulse); ctx.lineTo(px + 4 + pulse, py);
            ctx.lineTo(px, py + 5.5 + pulse); ctx.lineTo(px - 4 - pulse, py);
            ctx.closePath(); ctx.stroke();
            ctx.fillStyle = "#7FD4C1";
            ctx.beginPath(); ctx.arc(px, py, 1.6, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          if (!partnerVisible()) return;
          var pos = partnerPosAt(now);
          if (!pos) return;
          var tx = pos.x * TILE + 8, ty = pos.y * TILE + 8;
          var vx0 = CAM.rx, vy0 = CAM.ry, vx1 = CAM.rx + CAM.viewW, vy1 = CAM.ry + CAM.viewH;
          if (tx >= vx0 && tx <= vx1 && ty >= vy0 && ty <= vy1) return;
          var inset = 12;
          var ax = Math.max(vx0 + inset, Math.min(vx1 - inset, tx));
          var ay = Math.max(vy0 + inset, Math.min(vy1 - inset, ty));
          var ang = Math.atan2(ty - ay, tx - ax);
          if (ax !== tx && ay !== ty)
            ang = Math.atan2(ty - (vy0 + CAM.viewH / 2), tx - (vx0 + CAM.viewW / 2));
          ctx.save();
          ctx.translate(ax, ay); ctx.rotate(ang);
          ctx.fillStyle = "#2E7D8A"; ctx.strokeStyle = "#DFF3EE"; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(7, 0); ctx.lineTo(-4, -4.5); ctx.lineTo(-1.5, 0); ctx.lineTo(-4, 4.5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          var label = String(coop.partner.name || "Parceiro").slice(0, 12);
          ctx.save();
          ctx.font = "bold 6.5px Georgia, serif"; ctx.textAlign = "center";
          ctx.lineWidth = 2.4; ctx.strokeStyle = "rgba(16,12,8,0.85)";
          var ly = ay < vy0 + CAM.viewH / 2 ? ay + 13 : ay - 9;
          ctx.strokeText(label, ax, ly);
          ctx.fillStyle = "#DFF3EE"; ctx.fillText(label, ax, ly);
          ctx.restore();
        } catch (e) { /* idem */ }
      }
      /* Marcador no minimapa (hook em 19): parceiro + ping. */
      function drawMinimapMarker(g, T) {
        try {
          if (!coopActive()) return;
          var ping = currentPing();
          if (ping) {
            var qx = ping.x * T + 5, qy = ping.y * T + 5;
            g.strokeStyle = "#2E7D8A"; g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(qx, qy - 6); g.lineTo(qx + 4.5, qy); g.lineTo(qx, qy + 6); g.lineTo(qx - 4.5, qy);
            g.closePath(); g.stroke();
          }
          if (!partnerVisible()) return;
          var pos = partnerPosAt(performance.now());
          if (!pos) return;
          var cx = pos.x * T + 5, cy = pos.y * T + 5;
          g.fillStyle = coop.partner.connected === false ? "#8A94A0" : "#2E7D8A";
          g.strokeStyle = "#FFF6DE"; g.lineWidth = 1.6;
          g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = "#FFF6DE";
          g.font = "bold 7px Georgia, serif"; g.textAlign = "center";
          g.fillText(String(coop.partner.name || "?").charAt(0).toUpperCase(), cx, cy + 2.5);
        } catch (e) { /* idem */ }
      }

      /* ---------- UI coop discreta ---------- */
      var ui = {};
      function el(tag, text, css) {
        var n = document.createElement(tag);
        if (text) n.textContent = text;
        if (css) n.style.cssText = css;
        return n;
      }
      var BTN = "background:#3A2E1E;color:#E8DCC0;border:1px solid #8A6D3B;" +
        "border-radius:6px;padding:4px 8px;font:12px sans-serif;cursor:pointer";
      var INPUT = "background:#171310;color:#E8DCC0;border:1px solid #5E4A2A;" +
        "border-radius:6px;padding:4px 6px;font:12px sans-serif;width:100%;box-sizing:border-box";
      function buildUi() {
        var box = el("div", null,
          "position:fixed;left:8px;top:112px;z-index:99;background:rgba(20,16,12,.93);" +
          "color:#E8DCC0;border:1px solid #8A6D3B;border-radius:10px;padding:8px 10px;" +
          "font:12px sans-serif;width:240px;max-width:calc(100vw - 16px);box-sizing:border-box");
        box.id = "coop-box";
        var head = el("div", null, "display:flex;justify-content:space-between;align-items:center;gap:8px");
        head.appendChild(el("b", "Coop · experimental"));
        ui.toggle = el("button", "–", BTN + ";padding:0 7px");
        ui.toggle.title = "Recolher/expandir";
        head.appendChild(ui.toggle);
        box.appendChild(head);
        ui.body = el("div");
        box.appendChild(ui.body);

        /* --- formulário (sem sessão) --- */
        ui.form = el("div", null, "display:grid;gap:6px;margin-top:6px");
        ui.name = el("input", null, INPUT);
        ui.name.placeholder = "Seu nome";
        ui.name.maxLength = 24;
        ui.classSel = el("select", null, INPUT);
        [["cavaleiro","Cavaleiro"],["patrulheiro","Patrulheiro"],["mago","Mago"],
         ["ladino","Ladino"],["clerigo","Clérigo"]].forEach(function (c) {
          var o = el("option", c[1]); o.value = c[0]; ui.classSel.appendChild(o);
        });
        ui.create = el("button", "Criar campanha", BTN);
        ui.campaignIn = el("input", null, INPUT);
        ui.campaignIn.placeholder = "ID da campanha";
        ui.inviteIn = el("input", null, INPUT);
        ui.inviteIn.placeholder = "Código de convite";
        ui.join = el("button", "Entrar com convite", BTN);
        ui.form.appendChild(ui.name);
        ui.form.appendChild(ui.classSel);
        ui.form.appendChild(ui.create);
        ui.form.appendChild(el("div", "— ou entre na campanha do parceiro —",
          "text-align:center;opacity:.75"));
        ui.form.appendChild(ui.campaignIn);
        ui.form.appendChild(ui.inviteIn);
        ui.form.appendChild(ui.join);
        ui.body.appendChild(ui.form);

        /* --- sessão --- */
        ui.session = el("div", null, "display:none;gap:6px;margin-top:6px");
        ui.phaseLine = el("div");
        ui.inviteLine = el("div", null, "display:none;gap:4px");
        ui.inviteOut = el("input", null, INPUT);
        ui.inviteOut.readOnly = true;
        ui.copyInvite = el("button", "Copiar convite", BTN);
        ui.inviteLine.appendChild(el("div", "Envie ao parceiro (ID + convite):"));
        ui.inviteLine.appendChild(ui.inviteOut);
        ui.inviteLine.appendChild(ui.copyInvite);
        ui.partnerLine = el("div");
        ui.hpBarWrap = el("div", null,
          "height:6px;background:#2A2118;border:1px solid #5E4A2A;border-radius:3px;overflow:hidden");
        ui.hpBar = el("div", null, "height:100%;width:0;background:#7FB069");
        ui.hpBarWrap.appendChild(ui.hpBar);
        ui.encounterLine = el("div", null,
          "display:none;background:rgba(122,90,168,.25);border:1px solid #7A5AA8;" +
          "border-radius:6px;padding:5px 7px");
        ui.battleBox = el("div", null, "display:none;gap:5px");
        ui.dialogueLine = el("div", null, "display:none;font-style:italic;opacity:.92");
        ui.travelLine = el("div", null, "display:none;gap:4px");
        ui.travelText = el("div");
        ui.confirmTravel = el("button", "Confirmar travessia", BTN);
        ui.travelLine.appendChild(ui.travelText);
        ui.travelLine.appendChild(ui.confirmTravel);
        var row = el("div", null, "display:flex;gap:6px;flex-wrap:wrap");
        ui.ready = el("button", "Pronto", BTN);
        ui.ping = el("button", "Ping aqui", BTN);
        ui.leave = el("button", "Sair", BTN);
        row.appendChild(ui.ready); row.appendChild(ui.ping); row.appendChild(ui.leave);
        var travelRow = el("div", null, "display:flex;gap:6px");
        ui.travelSel = el("select", null, INPUT + ";flex:1");
        TRAVEL_OPTIONS.forEach(function (r) {
          var o = el("option", REGION_LABEL[r]);
          o.value = r;
          ui.travelSel.appendChild(o);
        });
        ui.travelReq = el("button", "Viajar", BTN);
        ui.travelReq.title = "Perto do mausoléu (vila) ou da saída (cripta); parceiro confirma";
        travelRow.appendChild(ui.travelSel);
        travelRow.appendChild(ui.travelReq);
        ui.session.appendChild(ui.phaseLine);
        ui.session.appendChild(ui.inviteLine);
        ui.session.appendChild(ui.partnerLine);
        ui.session.appendChild(ui.hpBarWrap);
        ui.session.appendChild(ui.encounterLine);
        ui.session.appendChild(ui.battleBox);
        ui.session.appendChild(ui.dialogueLine);
        ui.session.appendChild(ui.travelLine);
        ui.session.appendChild(row);
        ui.session.appendChild(travelRow);
        ui.body.appendChild(ui.session);

        ui.status = el("div", "servidor: " + base, "margin-top:6px;opacity:.85;min-height:14px");
        ui.body.appendChild(ui.status);
        document.body.appendChild(box);
        ui.box = box;
        wireUi();
        /* pré-preenche convite vindo da URL (?coop=1&campaign=…&invite=…) */
        var q = new URLSearchParams(location.search);
        if (q.get("campaign")) ui.campaignIn.value = q.get("campaign");
        if (q.get("invite")) ui.inviteIn.value = q.get("invite");
        if (S && S.name) ui.name.value = S.name;
      }
      function setStatus(msg) {
        if (ui.status) ui.status.textContent = msg;
      }
      function heroName() {
        var n = (ui.name && ui.name.value.trim()) || (S && S.name) || "Kael";
        return n.slice(0, 24);
      }
      function wireUi() {
        ui.toggle.addEventListener("click", function () {
          var hidden = ui.body.style.display === "none";
          ui.body.style.display = hidden ? "" : "none";
          ui.toggle.textContent = hidden ? "–" : "+";
        });
        ui.create.addEventListener("click", function () {
          setStatus("criando campanha…");
          call("/campaigns", { body: { name: heroName(), classId: ui.classSel.value, appearance: S.appearance } })
            .then(function (r) {
              if (!r.ok) return setStatus(r.error || "falha ao criar campanha");
              adoptSession(r);
              setStatus("campanha criada — envie o convite ao parceiro");
            })
            .catch(function () { setStatus("servidor local indisponível em " + base); });
        });
        ui.join.addEventListener("click", function () {
          var cid = ui.campaignIn.value.trim(), inv = ui.inviteIn.value.trim();
          if (!cid || !inv) return setStatus("informe ID da campanha e convite");
          setStatus("entrando…");
          call("/campaigns/" + encodeURIComponent(cid) + "/join", {
            body: { invite: inv, name: heroName(), classId: ui.classSel.value, appearance: S.appearance }
          }).then(function (r) {
            if (!r.ok) return setStatus(r.error || "convite recusado");
            r.campaignId = cid;
            adoptSession(r);
            setStatus("você entrou — marque Pronto");
          }).catch(function () { setStatus("servidor local indisponível em " + base); });
        });
        ui.copyInvite.addEventListener("click", function () {
          ui.inviteOut.select();
          var done = function () { setStatus("convite copiado"); };
          if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(ui.inviteOut.value).then(done, function () {
              document.execCommand("copy"); done();
            });
          else { document.execCommand("copy"); done(); }
        });
        ui.ready.addEventListener("click", function () {
          call("/campaigns/" + coop.campaignId + "/ready", { body: {} }).then(function (r) {
            if (r.snapshot) applySnapshot(r.snapshot);
            if (!r.ok && r.error) setStatus(r.error);
          }).catch(function () { setStatus("servidor local indisponível"); });
        });
        ui.ping.addEventListener("click", function () {
          command("explore.ping", { x: S.px, y: S.py }).then(function (r) {
            if (r.ok) {
              coop.localPing = { x: S.px, y: S.py, at: Date.now() };
              setStatus("ping enviado");
            } else if (r.error) setStatus(r.error);
          }).catch(function () { setStatus("servidor local indisponível"); });
        });
        ui.travelReq.addEventListener("click", function () {
          var to = ui.travelSel.value;
          command("travel.request", { to: to }).then(function (r) {
            setStatus(r.ok ? "travessia pedida: " + (REGION_LABEL[to] || to) +
              " — aguardando confirmação" : (r.error || "travessia recusada"));
          }).catch(function () { setStatus("servidor local indisponível"); });
        });
        ui.confirmTravel.addEventListener("click", function () {
          command("travel.confirm", {}).then(function (r) {
            setStatus(r.ok ? "travessia confirmada" : (r.error || "confirmação recusada"));
          }).catch(function () { setStatus("servidor local indisponível"); });
        });
        ui.leave.addEventListener("click", leaveSession);
      }
      function adoptSession(r) {
        coop.leaving = false;
        coop.campaignId = r.campaignId || coop.campaignId;
        coop.playerId = r.playerId;
        coop.token = r.token;
        if (r.recovery) coop.recovery = r.recovery;
        if (r.invite) coop.invite = r.invite;
        /* persiste só campanha + recuperação (token é efêmero:
           na volta, /recover emite um novo). */
        try {
          localStorage.setItem(SESSION_KEY, JSON.stringify({
            campaignId: coop.campaignId, recovery: coop.recovery, playerId: coop.playerId
          }));
        } catch (e) {}
        if (r.snapshot) applySnapshot(r.snapshot);
        renderCoopUi();
        connectEvents();
        coop.presenceSent = null;
      }
      function leaveSession() {
        coop.leaving = true;
        if (coop.sseAbort) { try { coop.sseAbort.abort(); } catch (e) {} }
        coop.campaignId = coop.playerId = coop.token = coop.recovery = null;
        coop.invite = null; coop.snapshot = null; coop.revision = -1;
        coop.partner = null; coop.partnerVis = null; coop.localPing = null;
        coop.pendingMove = false; coop.queuedMove = null;
        try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
        renderCoopUi();
        setStatus("você saiu (sessão local encerrada; parceiro vê pausa)");
      }
      function restoreSession() {
        var raw = null;
        try { raw = localStorage.getItem(SESSION_KEY); } catch (e) {}
        if (!raw) return;
        var saved;
        try { saved = JSON.parse(raw); } catch (e) { return; }
        if (!saved || !saved.campaignId || !saved.recovery) return;
        setStatus("reconetando à campanha…");
        coop.campaignId = saved.campaignId;
        call("/campaigns/" + encodeURIComponent(saved.campaignId) + "/recover", {
          body: { recovery: saved.recovery }
        }).then(function (r) {
          if (!r.ok) {
            coop.campaignId = null;
            try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
            return setStatus("sessão anterior não pôde ser retomada");
          }
          r.campaignId = saved.campaignId;
          r.recovery = saved.recovery;
          adoptSession(r);
          setStatus("sessão retomada");
        }).catch(function () {
          coop.campaignId = null;
          setStatus("servidor local indisponível em " + base);
        });
      }
      /* presence do servidor: "explore" (pode agir) x "menu"
         (em menu/aba oculta; comandos de exploração são recusados).
         Só é aceita com a sessão ativa/em encontro. */
      function sendPresence(presence) {
        if (!joined() || coop.presenceSent === presence) return;
        var p = phase();
        if (p !== "active" && p !== "encounter") return;
        coop.presenceSent = presence;
        command("presence.set", { presence: presence }).then(function (r) {
          if (!r.ok) coop.presenceSent = null;
        }).catch(function () { coop.presenceSent = null; });
      }
      function desiredPresence() {
        return (document.hidden || S.mode === "menu" || S.mode === "shop" ||
          S.mode === "dialog" || S.mode === "title") ? "menu" : "explore";
      }
      setInterval(function () {
        if (joined()) sendPresence(desiredPresence());
      }, 1000);
      document.addEventListener("visibilitychange", function () {
        sendPresence(desiredPresence());
      });

      function presenceLabel(p) {
        if (!p) return "";
        if (p.connected === false) return "desconectado";
        if (p.presence === "menu") return "no menu";
        return "explorando";
      }
      function renderCoopUi() {
        if (!ui.box) return;
        var has = joined();
        ui.form.style.display = has ? "none" : "grid";
        ui.session.style.display = has ? "grid" : "none";
        if (!has) return;
        var snap = coop.snapshot || {};
        var world = snap.world || {};
        var mine = me(), p = coop.partner;
        ui.phaseLine.textContent = "Fase: " + (PHASE_LABEL[snap.phase] || snap.phase || "—") +
          (world.region ? " · " + (REGION_LABEL[world.region] || world.region) : "");
        if (coop.invite && !p) {
          ui.inviteLine.style.display = "grid";
          ui.inviteOut.value = coop.campaignId + " " + coop.invite;
        } else ui.inviteLine.style.display = "none";
        if (p) {
          ui.partnerLine.textContent = "Parceiro: " + (p.name || "—") +
            " · HP " + (typeof p.hp === "number" ? p.hp : "?") + "/" +
            (typeof p.maxHp === "number" ? p.maxHp : "?") +
            " · " + presenceLabel(p) +
            (snap.phase === "lobby" ? (p.ready ? " · pronto" : " · aguardando pronto") : "");
          var frac = (typeof p.hp === "number" && p.maxHp > 0)
            ? Math.max(0, Math.min(1, p.hp / p.maxHp)) : 0;
          ui.hpBar.style.width = Math.round(frac * 100) + "%";
          ui.hpBar.style.background = frac > 0.35 ? "#7FB069" : "#C75146";
        } else {
          ui.partnerLine.textContent = "Parceiro: aguardando o segundo jogador…";
          ui.hpBar.style.width = "0";
        }
        var inBattle = !!(world.encounter && world.encounter.battle);
        ui.ready.style.display = inBattle ? "none" : "";
        ui.ping.style.display = inBattle ? "none" : "";
        ui.travelSel.style.display = inBattle ? "none" : "";
        ui.travelReq.style.display = inBattle ? "none" : "";
        ui.ready.disabled = !!(mine && mine.ready);
        ui.ready.textContent = mine && mine.ready ? "Pronto ✓" : "Pronto";
        ui.ready.style.opacity = ui.ready.disabled ? ".55" : "1";
        /* fronteira de encontro: fase PLAN (combate coop ainda não
           resolve no cliente; nenhum combate local é iniciado). */
        var enc = world.encounter;
        if (enc && enc.battle) {
          ui.encounterLine.style.display = "none";
          renderBattle(enc);
        } else if (enc) {
          ui.encounterLine.style.display = "";
          ui.encounterLine.textContent = "Encontro em andamento…";
          ui.battleBox.style.display = "none";
        } else {
          ui.encounterLine.style.display = "none";
          ui.battleBox.style.display = "none";
        }
        var dlg = world.dialogue;
        if (dlg) {
          /* servidor atual: {npcId,name,startedBy} sem texto ainda;
             se um dia vier text/lines, mostra a fala */
          var line = dlg.text || dlg.line ||
            (dlg.lines && dlg.lines.length ? dlg.lines[dlg.lines.length - 1] : null);
          if (line && typeof line === "object") line = line.text || "";
          var who = dlg.name || dlg.speaker || dlg.who || dlg.npcName || "NPC";
          ui.dialogueLine.style.display = "";
          ui.dialogueLine.textContent = line ? who + ": " + line
            : "Conversando com " + who +
              (dlg.startedBy === coop.playerId ? " (você iniciou)" : " (parceiro iniciou)");
        } else ui.dialogueLine.style.display = "none";
        var trav = world.travel;
        if (trav) {
          var to = trav.to || trav.region || trav.destination || "";
          var by = trav.requestedBy || trav.by || trav.requesterId || null;
          ui.travelLine.style.display = "grid";
          if (by && by === coop.playerId) {
            ui.travelText.textContent = "Travessia para " +
              (REGION_LABEL[to] || to) + ": aguardando o parceiro confirmar.";
            ui.confirmTravel.style.display = "none";
          } else {
            ui.travelText.textContent = "O parceiro quer viajar para " +
              (REGION_LABEL[to] || to) + ".";
            ui.confirmTravel.style.display = "";
          }
        } else ui.travelLine.style.display = "none";
      }


      /* ---------- batalha cooperativa (Missão 03) ----------
         Arena na linguagem bronze/marfim: dois heróis, intenção+
         alvo, escolha do parceiro, pronto/preparando, sincronia.
         Cliente só envia battle.choose; servidor resolve. */
      var battleTargetId = null;
      function battleChoice(action, extra) {
        var enc = coop.snapshot && coop.snapshot.world.encounter;
        if (!enc || !enc.battle) return;
        var payload = { battleId: enc.id, roundId: enc.battle.round,
          action: action, confirm: true };
        if (extra) for (var k in extra) payload[k] = extra[k];
        if (["attack", "recuar", "duo"].indexOf(action) >= 0)
          payload.targetId = battleTargetId;
        command("battle.choose", payload).then(function (r) {
          if (!r.ok && r.error) setStatus(r.error);
        }).catch(function () { setStatus("servidor local indisponível"); });
      }
      function renderBattle(enc) {
        var b = enc.battle, mine = b.players[coop.playerId];
        var partner = null;
        for (var id in b.players) if (id !== coop.playerId) partner = b.players[id];
        if (!mine) { ui.battleBox.style.display = "none"; return; }
        ui.battleBox.style.display = "grid";
        ui.battleBox.innerHTML = "";
        var foesAlive = b.foes.filter(function (f) { return f.hp > 0; });
        if (!battleTargetId || !foesAlive.some(function (f) { return f.id === battleTargetId; }))
          battleTargetId = foesAlive.length ? foesAlive[0].id : null;
        ui.battleBox.appendChild(el("div",
          "⚔ Rodada " + b.round + " · " + b.phase +
          " · Sincronia " + b.synchrony + "/5" +
          (b.phase === "PLAN"
            ? (mine.choice && mine.choice.confirmed ? " · você: pronto"
              : " · você: preparando") +
              (partner && partner.choice && partner.choice.confirmed
                ? " · parceiro: pronto (" + partner.choice.action + ")"
                : " · parceiro: preparando")
            : ""),
          "font-weight:bold"));
        b.foes.forEach(function (f) {
          var row = el("button",
            (f.id === battleTargetId ? "▸ " : "") + f.name +
            (f.elite ? " · Elite" : "") + " — HP " + f.hp + "/" + f.maxHp +
            (f.intent ? " · " + f.intent.label : ""),
            BTN + ";text-align:left;opacity:" + (f.hp > 0 ? "1" : ".45"));
          row.disabled = f.hp <= 0;
          row.addEventListener("click", function () {
            battleTargetId = f.id; renderCoopUi();
          });
          ui.battleBox.appendChild(row);
        });
        [mine, partner].forEach(function (pl) {
          if (!pl) return;
          ui.battleBox.appendChild(el("div",
            (pl.id === coop.playerId ? "Você" : "Parceiro") + ": " + pl.name +
            " (" + pl.classId + ") HP " + pl.hp + "/" + pl.maxHp +
            " · MP " + pl.mp + "/" + pl.maxMp +
            (pl.hp <= 0 ? " · CAÍDO" : "") +
            " · Poções " + pl.potions + " · Essências " + pl.essences + " · Elixires " + pl.elixirs));
        });
        var canAct = b.phase === "PLAN" && !(mine.choice && mine.choice.confirmed) &&
          phase() === "encounter";
        var actions = mine.hp <= 0 ? [["wait", "Aguardar resgate"]]
          : [["attack", "Atacar"], ["defend", "Defender"], ["protect", "Proteger aliado"],
             ["skill", "Habilidade"], ["sig", "Assinatura"], ["potion", "Poção"],
             ["essence", "Essência"], ["elixir", "Elixir"], ["recuar", "Recuar"],
             ["duo", "Golpe em Dupla (3)"], ["rescue", "Resgatar"], ["flee", "Fugir (dupla)"]];
        var grid = el("div", null, "display:grid;grid-template-columns:1fr 1fr;gap:5px");
        actions.forEach(function (a) {
          var btn = el("button", a[1], BTN);
          btn.disabled = !canAct;
          btn.style.opacity = canAct ? "1" : ".5";
          btn.addEventListener("click", function () {
            if (a[0] === "skill") {
              var sk = mine.classId === "mago" ? "mag"
                : mine.classId === "clerigo" ? "healspell" : "brutal";
              var extra = { skill: sk };
              if (sk === "healspell") extra.allyId = partner && partner.hp < partner.maxHp
                ? partner.id : mine.id;
              else extra.targetId = battleTargetId;
              battleChoice("skill", extra);
            } else if (a[0] === "rescue") battleChoice("rescue", { item: "potion" });
            else battleChoice(a[0]);
          });
          grid.appendChild(btn);
        });
        ui.battleBox.appendChild(grid);
        var logLines = (b.log || []).slice(-4);
        if (logLines.length)
          ui.battleBox.appendChild(el("div", logLines.join("\n"),
            "white-space:pre-line;opacity:.9;font-size:11px"));
      }

      /* Isolamento solo/coop: com sessão coop, o autosave solo não
         grava (estado do servidor nunca vaza para o save v4). */
      var soloScheduleAutosave = scheduleAutosave;
      scheduleAutosave = function () {
        if (joined()) return;
        return soloScheduleAutosave();
      };
      var soloFlushAutosave = flushAutosave;
      flushAutosave = function () {
        if (joined()) return;
        return soloFlushAutosave();
      };

      /* ---------- exposição p/ hooks (13/19) e depuração ---------- */
      window.__ALDENOR_COOP__ = {
        partnerFootY: partnerFootY,
        drawPartner: drawPartner,
        drawOverlay: drawOverlay,
        drawMinimapMarker: drawMinimapMarker,
        state: function () {
          return {
            joined: joined(), active: coopActive(), phase: phase(),
            revision: coop.revision, campaignId: coop.campaignId,
            playerId: coop.playerId,
            partner: coop.partner ? {
              name: coop.partner.name, pos: coop.partner.pos,
              hp: coop.partner.hp, connected: coop.partner.connected
            } : null
          };
        }
      };

      if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", function () { buildUi(); restoreSession(); });
      else { buildUi(); restoreSession(); }
    })();
