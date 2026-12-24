    /*=========================================================…*/
    (function () {
      /* Missão 06: ambiente/endpoint vêm da build (window.__ALDENOR_BUILD__);
         localhost só é padrão em build local de desenvolvimento. */
      var BUILD = window.__ALDENOR_BUILD__ || { environment: "local", endpoint: "",
        protocolVersion: 2, worldDataDigest: "", transport: "sse" };
      var base = (BUILD.environment !== "local" && BUILD.endpoint ? BUILD.endpoint
        : localStorage.getItem("aldenor.coop.server") ||
          BUILD.endpoint || "http://127.0.0.1:8787").replace(/\/$/, "");
      var KNOWN_KEY = "aldenor.coop.campaigns.v1";
      var LEGACY_SESSION_KEY = "aldenor.coop.session";

      var REGION_TO_MAP = {
        pedraverde: "vila", vila: "vila", cripta: "cripta",
        costa: COSTA_MAP_ID, costa_do_naufragio: COSTA_MAP_ID,
        farol: FAROL_MAP_ID, interior_do_farol: FAROL_MAP_ID,
        minas: MINAS_MAP_ID, minas_de_brasa: MINAS_MAP_ID,
        coracao: CORACAO_MAP_ID, coracao_da_mina: CORACAO_MAP_ID,
        galeria: GALERIA_MAP_ID, galeria_inundada: GALERIA_MAP_ID
      };
      var REGION_LABEL = {
        pedraverde: "Pedraverde", vila: "Pedraverde", cripta: "Cripta Sombria",
        costa: "Costa do Naufrágio", costa_do_naufragio: "Costa do Naufrágio",
        farol: "Interior do Farol Partido", interior_do_farol: "Interior do Farol Partido",
        minas: "Minas de Brasa", minas_de_brasa: "Minas de Brasa",
        coracao: "Coração da Mina", coracao_da_mina: "Coração da Mina",
        galeria: "Galeria Inundada", galeria_inundada: "Galeria Inundada",
        fortaleza: "Fortaleza (Malachar)"
      };
      var TRAVEL_OPTIONS = ["vila", "cripta", "costa", "minas", "coracao", "fortaleza"];
      var PHASE_LABEL = {
        lobby: "lobby — aguardando a dupla",
        active: "aventura em andamento",
        encounter: "em batalha cooperativa",
        paused: "pausado (companheiro desconectado)"
      };
      var CLASS_LABEL = {
        cavaleiro: "Cavaleiro", patrulheiro: "Patrulheiro", mago: "Mago",
        ladino: "Ladino", clerigo: "Bardo"
      };

      /* ---------- estado da sessão ---------- */
      var coop = {
        campaignId: null, playerId: null, token: null, recovery: null,
        invite: null, inviteExpiresAt: null,
        snapshot: null, revision: -1,
        pendingMove: false, queuedMove: null, cmdSeq: 0, moveSeq: 0,
        pendingMoves: [], rttMs: 200, wsReady: false, wsPending: {}, lastKnownAt: 0, syncCache: {},
        partner: null, partnerVis: null, localPing: null,
        sseAbort: null, sseRetryMs: 1500, leaving: false,
        transportGen: 0, ws: null,
        pingSeen: null, lastMoveSentAt: 0, presenceSent: null,
        inGame: false, soloBackup: null, drawerOpen: false,
        status: { msg: "", kind: "" }, busy: false,
        nameDraft: "", inviteDraft: "", recoveryDraft: "",
        revealRecovery: false, forgetArm: null, knownReveal: null,
        battleTargetId: null, battleSel: null, battleTab: "main",
        battleLogOpen: false, present: null, lastEventsRev: -1,
        lastPanelKey: "", arenaKey: ""
      };

      function phase() { return coop.snapshot ? coop.snapshot.phase : null; }
      function joined() { return !!(coop.campaignId && coop.playerId && coop.token); }
      function sessionStarted() {
        return !!(coop.snapshot && (coop.snapshot.sessionStarted ||
          phase() === "active" || phase() === "paused" || phase() === "encounter"));
      }
      function coopActive() {
        var p = phase();
        return joined() && (p === "active" || p === "paused" || p === "encounter");
      }
      function playersSorted(snap) {
        if (!snap || !snap.players) return [];
        return Object.keys(snap.players).map(function (id) { return snap.players[id]; })
          .sort(function (a, b) { return (a.slot || 0) - (b.slot || 0); });
      }
      function me() {
        return coop.snapshot && coop.snapshot.players
          ? coop.snapshot.players[coop.playerId] || null : null;
      }
      function partnerOf(snap) {
        var ps = playersSorted(snap);
        for (var i = 0; i < ps.length; i++)
          if (ps[i].id !== coop.playerId) return ps[i];
        return null;
      }
      function isHost(p) {
        if (!p || !coop.snapshot) return false;
        return coop.snapshot.hostId ? coop.snapshot.hostId === p.id : (p.slot || 0) === 0;
      }
      function dirOf(dx, dy) {
        return dx < 0 ? "left" : dx > 0 ? "right" : dy < 0 ? "up" : "down";
      }
      function validDir(d) {
        return d === "up" || d === "down" || d === "left" || d === "right";
      }
      function esc(v) {
        return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
      }
      function classLabel(p) {
        if (!p) return "";
        return p.classChosen ? (CLASS_LABEL[p.classId] || p.classId || "—")
          : "Sem classe ainda";
      }

      /* ---------- convite único / recuperação (parseáveis) ---------- */
      function parseInviteCode(code) {
        if (typeof code !== "string") return null;
        /* r148 A4: colar do WhatsApp quebra linha e baixa o prefixo;
           whitespace interno some e ALD1 aceita caixa, mas o segredo
           continua case-sensitive (não tocar). */
        var limpo = code.replace(/\s+/g, "");
        var m = limpo.match(/^ALD1\.([A-Za-z0-9-]{1,64})\.([A-Za-z0-9_-]{32,128})$/i);
        return m ? { campaignId: m[1], secret: m[2],
          code: "ALD1." + m[1] + "." + m[2] } : null;
      }
      function inviteFromText(text) {
        if (!text) return "";
        var t = String(text).trim();
        var q = t.match(/[?&]convite=([^&\s]+)/);
        if (q) { try { return decodeURIComponent(q[1]); } catch (e) { return q[1]; } }
        var m = t.replace(/\s+/g, "")
          .match(/ALD1\.[A-Za-z0-9-]{1,64}\.[A-Za-z0-9_-]{32,128}/i);
        return m ? m[0] : t;
      }
      function inviteLink(code) {
        var url = location.origin + location.pathname;
        return url + "?convite=" + encodeURIComponent(code);
      }
      /* Recuperação copiável: ALDR1.<campanha>.<credencial>. Nunca
         viaja no link de convite; só é mostrada sob demanda. */
      function recoveryCode(campaignId, recovery) {
        return "ALDR1." + campaignId + "." + recovery;
      }
      function parseRecoveryCode(text) {
        var t = inviteFromText(text);
        var m = String(t).match(/^ALDR1\.([A-Za-z0-9-]{1,64})\.([A-Za-z0-9_-]{16,128})$/);
        return m ? { campaignId: m[1], recovery: m[2] } : null;
      }
      /* r106 (L19-3): copiar honesto — só diz "copiado" se copiou. */
      function copyText(text, doneMsg) {
        function done() { setStatus(doneMsg || "copiado", "ok"); }
        function fail() {
          setStatus("Não consegui copiar automaticamente. Toque e segure no código para copiar manualmente.", "err");
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () {
            if (fallbackCopy(text)) done(); else fail();
          });
        } else if (fallbackCopy(text)) done(); else fail();
      }
      function fallbackCopy(text) {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) {}
        ta.remove();
        return ok;
      }

      /* ---------- campanhas conhecidas neste dispositivo ---------- */
      function loadKnown() {
        var list = [];
        try { list = JSON.parse(localStorage.getItem(KNOWN_KEY) || "[]"); } catch (e) {}
        if (!Array.isArray(list)) list = [];
        /* migração da sessão única das Missões 02–04 */
        try {
          var legacy = JSON.parse(localStorage.getItem(LEGACY_SESSION_KEY) || "null");
          if (legacy && legacy.campaignId && legacy.recovery &&
              !list.some(function (k) { return k.campaignId === legacy.campaignId; })) {
            list.push({ campaignId: legacy.campaignId, playerId: legacy.playerId || null,
              recovery: legacy.recovery, updatedAt: Date.now() });
            saveKnown(list);
          }
        } catch (e) {}
        /* r151 (leva72): convite expirado não fica guardado no aparelho */
        var podou = false;
        list.forEach(function (k) {
          if (k && k.invite && k.inviteExpiresAt && k.inviteExpiresAt < Date.now()) {
            delete k.invite; delete k.inviteExpiresAt; podou = true;
          }
        });
        if (podou) saveKnown(list.filter(function (k) { return k && k.campaignId && k.recovery; }));
        return list.filter(function (k) {
          if (!k || !k.campaignId || !k.recovery) return false;
          /* credencial só vale no servidor/ambiente onde nasceu;
             registro antigo sem servidor é local, nunca remoto */
          var env = k.environment || "local";
          var srv = k.server || "http://127.0.0.1:8787";
          return env === BUILD.environment && srv === base;
        });
      }
      function saveKnown(list) {
        /* r150/leva72: gravar a lista filtrada apagava campanhas de
           outro ambiente/servidor. Preserva as de fora daqui. */
        var outros = [];
        try {
          var raw = JSON.parse(localStorage.getItem(KNOWN_KEY) || "[]");
          if (Array.isArray(raw)) outros = raw.filter(function (k) {
            if (!k || !k.campaignId) return false;
            var env = k.environment || "local";
            var srv = k.server || "http://127.0.0.1:8787";
            return !(env === BUILD.environment && srv === base);
          });
        } catch (e) {}
        try {
          localStorage.setItem(KNOWN_KEY,
            JSON.stringify(list.slice(0, 8).concat(outros.slice(0, 8))));
        } catch (e) {}
      }
      function rememberKnown(patch) {
        if (!coop.campaignId || !coop.recovery) return;
        var list = loadKnown();
        var entry = null;
        list.forEach(function (k) { if (k.campaignId === coop.campaignId) entry = k; });
        if (!entry) { entry = { campaignId: coop.campaignId }; list.unshift(entry); }
        entry.playerId = coop.playerId;
        entry.recovery = coop.recovery;
        entry.server = base;
        entry.environment = BUILD.environment;
        entry.updatedAt = Date.now();
        if (patch) for (var k in patch) entry[k] = patch[k];
        var mine = me(), partner = coop.partner;
        if (mine) {
          entry.name = mine.name; entry.level = mine.level;
          entry.classId = mine.classId; entry.classChosen = !!mine.classChosen;
        }
        if (partner) entry.partnerName = partner.name;
        if (coop.snapshot) {
          entry.phase = coop.snapshot.phase;
          entry.region = coop.snapshot.world && coop.snapshot.world.region;
          entry.started = sessionStarted();
        }
        /* convite pendente do anfitrião sobrevive a sair/voltar ao
           lobby; some quando a dupla fecha ou a sessão inicia */
        if (coop.invite && !partner && !sessionStarted()) {
          entry.invite = coop.invite;
          entry.inviteExpiresAt = coop.inviteExpiresAt;
        } else { delete entry.invite; delete entry.inviteExpiresAt; }
        list.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
        saveKnown(list);
      }
      function forgetKnown(campaignId) {
        saveKnown(loadKnown().filter(function (k) { return k.campaignId !== campaignId; }));
        try {
          var legacy = JSON.parse(localStorage.getItem(LEGACY_SESSION_KEY) || "null");
          if (legacy && legacy.campaignId === campaignId)
            localStorage.removeItem(LEGACY_SESSION_KEY);
        } catch (e) {}
      }

      /* ---------- transporte ---------- */
      function call(path, opts) {
        opts = opts || {};
        var headers = { "content-type": "application/json" };
        if (coop.token && !opts.noToken) headers["x-token"] = coop.token;
        // r65 (paralelo R1): timeout de 8s — rede que aceita e não
        // responde (portal cativo, troca de rede) não pendura o
        // comando p/ sempre; erro cai no mesmo caminho "rede" e a
        // idempotência por id torna o retry seguro.
        var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
        return fetch(base + path, {
          method: opts.method || "POST",
          headers: headers,
          body: opts.body ? JSON.stringify(opts.body) : undefined,
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          if (timer) clearTimeout(timer);
          return r.json().catch(function () { return {}; }).then(function (data) {
            data._status = r.status;
            /* r115 (A1 117): 429/413 viram espera/ação em pt-BR, nunca
               erro cru — mesmo se um servidor antigo responder seco. */
            if (r.status === 429) data.error = "Muitas tentativas seguidas. Aguarde alguns segundos e tente de novo — nada foi perdido.";
            else if (r.status === 413) data.error = "Pedido grande demais para o servidor. Recarregue o jogo e tente de novo.";
            return data;
          });
        }, function (e) {
          if (timer) clearTimeout(timer);
          throw e;
        });
      }
      function coopNgPlusRequest() {
        var pendingNg = coop.snapshot && coop.snapshot.world &&
          coop.snapshot.world.ngPlusPending;
        return command(pendingNg ? "ngplus.confirm" : "ngplus.request", {});
      }
      function command(type, payload, fixedId) {
        var id = fixedId || "cmd-" + Date.now().toString(36) + "-" + (++coop.cmdSeq) +
          "-" + Math.random().toString(36).slice(2, 8);
        var cmdBody = { id: id, actorId: coop.playerId, type: type,
          payload: payload || {}, revision: coop.revision };
        // Gameplay frequente pelo WebSocket já aberto (Missão 07);
        // HTTP fica para administrativo/fallback. Correlação por id,
        // timeout retransmite o MESMO id via HTTP (idempotente).
        if (coop.ws && coop.wsReady && coop.ws.readyState === 1) {
          return new Promise(function (resolve) {
            var timer = setTimeout(function () {
              delete coop.wsPending[id];
              call("/campaigns/" + coop.campaignId + "/command", { body: cmdBody })
                .then(function (r) {
                  handleEvents(r.events, r.snapshot, r.revision);
                  resolve(r);
                }).catch(function () { resolve({ ok: false, error: "rede" }); });
            }, 4000);
            coop.wsPending[id] = function (r) { clearTimeout(timer); resolve(r); };
            try { coop.ws.send(JSON.stringify({ type: "command", command: cmdBody })); }
            catch (e) {
              clearTimeout(timer); delete coop.wsPending[id];
              call("/campaigns/" + coop.campaignId + "/command", { body: cmdBody })
                .then(function (r) { handleEvents(r.events, r.snapshot, r.revision); resolve(r); })
                .catch(function () { resolve({ ok: false, error: "rede" }); });
            }
          });
        }
        return call("/campaigns/" + coop.campaignId + "/command", {
          body: cmdBody
        }).then(function (r) {
          handleEvents(r.events, r.snapshot, r.revision);
          if (!r.ok && r.error && /revis/i.test(r.error)) refreshSnapshot();
          return r;
        });
      }
      /* Comandos de sessão exigem revisão exata: se o companheiro
         mexeu no lobby entre o snapshot e o clique, busca a revisão
         nova e tenta uma única vez (sem duplicar efeito). */
      function sessionCommand(type, payload) {
        return command(type, payload).then(function (r) {
          if (!r.ok && r.error && /revis/i.test(r.error))
            return refreshSnapshot().then(function () {
              return command(type, payload);
            });
          return r;
        });
      }
      function refreshSnapshot() {
        if (!joined()) return Promise.resolve(null);
        return call("/campaigns/" + coop.campaignId + "/snapshot", { method: "GET" })
          .then(function (r) { if (r.snapshot) applySnapshot(r.snapshot); return r; })
          .catch(function () { return null; });
      }
      /*Transporte unificado (Missão 06): HTTP p/ comandos; event…*/
      function useWebSocket() {
        return BUILD.transport === "websocket" || /^https:/.test(base);
      }
      function scheduleReconnect(gen) {
        if (coop.leaving || !joined() || gen !== coop.transportGen) return;
        coop.reconnectTry = (coop.reconnectTry || 0) + 1;
        var wait = coop.sseRetryMs + Math.random() * 500;
        setStatus("Conexão perdida — tentativa " + coop.reconnectTry +
          " em " + Math.max(1, Math.round(wait / 1000)) +
          " s. Seu progresso está guardado no servidor.", "err");
        coop.sseRetryMs = Math.min(15000, coop.sseRetryMs * 2);
        setTimeout(function () {
          if (gen === coop.transportGen) refreshSnapshot().then(connectEvents);
        }, wait);
      }
      function connectWebSocket(gen) {
        var url = base.replace(/^http/, "ws") +
          "/campaigns/" + coop.campaignId + "/events";
        var ws;
        try { ws = new WebSocket(url); } catch (e) { scheduleReconnect(gen); return; }
        coop.ws = ws;
        var welcomed = false;
        ws.onopen = function () {
          if (gen !== coop.transportGen) { try { ws.close(); } catch (e) {} return; }
          ws.send(JSON.stringify({ type: "hello", token: coop.token,
            buildId: BUILD.buildId || "local" })); // r147/L47-2
        };
        ws.onmessage = function (ev) {
          if (gen !== coop.transportGen) return;
          var msg;
          try { msg = JSON.parse(ev.data); } catch (e) { return; }
          if (!welcomed) {
            if (msg.type === "welcome") {
              welcomed = true; coop.wsReady = true;
              coop.sseRetryMs = 1500; coop.reconnectTry = 0;
              if (msg.snapshot) handleEvents(msg.events, msg.snapshot, msg.revision);
            } else if (msg.type === "error") {
              setStatus("Servidor recusou a conexão: " + (msg.error || "erro"), "err");
            }
            return;
          }
          if (msg.type === "pong") {
            if (coop.pingSentAt) {
              var rtt = performance.now() - coop.pingSentAt;
              coop.pingSentAt = 0;
              coop.rttMs = coop.rttMs ? coop.rttMs * 0.7 + rtt * 0.3 : rtt;
            }
            return;
          }
          if (msg.type === "result" && msg.commandId && coop.wsPending[msg.commandId]) {
            var resolve = coop.wsPending[msg.commandId];
            delete coop.wsPending[msg.commandId];
            handleEvents(msg.events, msg.snapshot, msg.revision);
            resolve(msg);
            return;
          }
          if (msg.snapshot) handleEvents(msg.events, msg.snapshot, msg.revision);
        };
        ws.onclose = function (ev) {
          coop.wsReady = false;
          if (gen !== coop.transportGen) return;
          coop.ws = null;
          if (ev && ev.code === 1008) {
            setStatus("Identidade recusada pelo servidor — recupere a campanha para continuar.", "err");
            return;
          }
          scheduleReconnect(gen);
        };
        ws.onerror = function () { try { ws.close(); } catch (e) {} };
      }
      function connectEvents() {
        if (!joined() || coop.leaving) return;
        var gen = ++coop.transportGen;
        if (coop.ws) { try { coop.ws.close(); } catch (e) {} coop.ws = null; }
        if (useWebSocket()) { connectWebSocket(gen); return; }
        if (coop.sseAbort) { try { coop.sseAbort.abort(); } catch (e) {} }
        var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        coop.sseAbort = ctrl;
        fetch(base + "/campaigns/" + coop.campaignId + "/events", {
          method: "GET",
          headers: { "x-token": coop.token, "accept": "text/event-stream",
            "x-build": BUILD.buildId || "local" },
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) {
          if (!r.ok || !r.body || !r.body.getReader) throw new Error("events " + r.status);
          coop.sseRetryMs = 1500;
          var reader = r.body.getReader();
          var decoder = new TextDecoder();
          var buf = "";
          function pump() {
            return reader.read().then(function (chunk) {
              if (chunk.done) throw new Error("stream encerrado");
              buf += decoder.decode(chunk.value, { stream: true });
              var idx;
              if (gen !== coop.transportGen) throw new Error("conexão antiga");
              while ((idx = buf.indexOf("\n\n")) >= 0) {
                var block = buf.slice(0, idx); buf = buf.slice(idx + 2);
                handleSseBlock(block);
              }
              return pump();
            });
          }
          return pump();
        }).catch(function () { scheduleReconnect(gen); });
      }
      function handleSseBlock(block) {
        var lines = block.split("\n");
        for (var i = 0; i < lines.length; i++) {
          if (lines[i].indexOf("data:") !== 0) continue;
          try {
            var msg = JSON.parse(lines[i].slice(5).trim());
            if (msg && msg.snapshot) handleEvents(msg.events, msg.snapshot, msg.revision);
          } catch (e) { /* bloco parcial/heartbeat: ignora */ }
        }
      }
      /* Eventos do servidor alimentam a apresentação (LOCK→RESOLVE,
         assinaturas de proteção/dupla/resgate/vitória). Resposta do
         comando e SSE entregam os mesmos eventos: dedupe por revisão. */
      var RESOLVE_EVENTS = {
        damage: 1, duo: 1, protect: 1, rescue: 1, heal: 1, "foe.defeated": 1,
        "player.down": 1, "status.tick": 1, "status.applied": 1,
        "flee.failed": 1, summon: 1, "boss.phase": 1, "round.plan": 1,
        "battle.won": 1, "battle.lost": 1, "battle.fled": 1, "battle.settled": 1
      };
      function handleEvents(events, snap, revision) {
        var rev = typeof revision === "number" ? revision
          : snap && typeof snap.revision === "number" ? snap.revision : null;
        var fresh = Array.isArray(events) && events.length &&
          (rev === null || rev > coop.lastEventsRev);
        if (fresh && rev !== null) coop.lastEventsRev = rev;
        if (fresh && snap && currentBattle() && !coop.present &&
            events.some(function (e) { return RESOLVE_EVENTS[e.type]; }) &&
            (typeof snap.revision !== "number" || snap.revision > coop.revision)) {
          startPresentation(events, snap);
          return;
        }
        if (coop.present && snap &&
            typeof snap.revision === "number" && snap.revision > coop.revision) {
          coop.present.pendingSnap = snap; // aplica ao fim da apresentação
          return;
        }
        if (snap) applySnapshot(snap);
        if (fresh) onServerEvents(events);
      }
      function onServerEvents(events) {
        events.forEach(function (e) {
          if (e.type === "session.started")
            setStatus("A aventura começou — boa jornada, Companheiros do Amanhecer.", "ok");
          if (e.type === "quest.proposed" && e.proposal && e.proposal.proposedBy !== coop.playerId)
            setStatus("Seu companheiro propôs uma missão — aceite de onde estiver.", "ok");
          if (e.type === "quest.proposal_refused")
            setStatus("Proposta de missão recusada; nada foi bloqueado.", "");
          if (e.type === "quest.proposal_expired")
            setStatus("Proposta de missão expirou; falem com o NPC de novo.", "");
          if (e.type === "quest.proposal_cancelled")
            setStatus("Proposta de missão cancelada.", "");
          if (e.type === "quest.accepted")
            setStatus("Missão compartilhada aceita pela dupla.", "ok");
          if (e.type === "quest.completed")
            setStatus("Missão compartilhada concluída.", "ok");
          if (e.type === "lua.aviso") {
            sfx("lua_aviso"); // r145/L44-5
            setStatus("A lua nasce vermelha esta noite. Pedraverde e os interiores são refúgio.", "ok");
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("flare", S.px * TILE + 8, S.py * TILE + 6, "explore");
          }
          if (e.type === "lua.inicio") {
            sfx("lua_inicio"); // r145/L44-5
            setStatus("A Lua Sangrenta nasceu. Olhos se abrem na floresta…", "ok");
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("eclipse", S.px * TILE + 60, S.py * TILE - 46, "explore");
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("portal", S.px * TILE + 8, S.py * TILE + 16, "explore");
          }
          if (e.type === "lua.fim") {
            sfx("lua_fim"); // r145/L44-5
            setStatus("O amanhecer dissolve a Lua Sangrenta.", "ok");
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("godrays", S.px * TILE + 8, S.py * TILE + 6, "explore");
          }
          if (e.type === "session.kicked" && e.playerId === coop.playerId) {
            forgetKnown(coop.campaignId);
            leaveSession({ skipServer: true, quiet: true });
            setStatus("O anfitrião removeu você deste lobby.", "err");
          }
          if (e.type === "session.host_transferred")
            setStatus(e.playerId === coop.playerId
              ? "Você é o anfitrião agora. Confirme a prontidão para iniciar."
              : "Anfitrião transferido. Confirme a prontidão de novo.", "ok");
          if (e.type === "session.configured" && e.playerId === coop.playerId && e.readyInvalidated)
            setStatus("Personagem alterado: prontidão desfeita, confirme de novo.", "");
        });
      }

      /* ---------- snapshot → mundo local (servidor manda) ---------- */
      /* Delta de movimento: só posição/relógio/proposta mudam num
         passo comum; mescla sobre o snapshot atual preservando
         inventário, diálogos, banner e campanha. Valores absolutos
         = reaplicar é inofensivo. Sem base, pede snapshot cheio. */
      function mergeMoveDelta(delta) {
        var base = coop.snapshot;
        if (!base || !base.players || !base.world) {
          refreshSnapshot();
          return null;
        }
        var merged = Object.assign({}, base, {
          revision: delta.revision, phase: delta.phase,
          world: Object.assign({}, base.world, delta.world),
          players: Object.assign({}, base.players)
        });
        Object.keys(delta.players || {}).forEach(function (id) {
          if (merged.players[id])
            merged.players[id] = Object.assign({}, merged.players[id],
              delta.players[id]);
        });
        return merged;
      }
      function applySnapshot(snap) {
        if (!snap || typeof snap !== "object") return;
        if (typeof snap.revision === "number" && snap.revision < coop.revision) return;
        if (snap.delta) {
          snap = mergeMoveDelta(snap);
          if (!snap) return;
        }
        if (coop.present) {
          if (typeof snap.revision !== "number" || snap.revision > coop.revision)
            coop.present.pendingSnap = snap;
          return;
        }
        if (snap.light && coop.snapshot && coop.snapshot.campaign)
          snap.campaign = coop.snapshot.campaign;
        var prevDois = !!(coop.snapshot && coop.snapshot.world &&
          coop.snapshot.world.doisDeTres && coop.snapshot.world.doisDeTres.done);
        coop.snapshot = snap;
        if (typeof snap.revision === "number") coop.revision = snap.revision;
        /* r91: transição false→true na sessão mostra a conclusão
           a cada cliente (reconexão com done já true não reabre). */
        var nowDois = !!(snap.world && snap.world.doisDeTres && snap.world.doisDeTres.done);
        if (!prevDois && nowDois && coop.seenDoisDeTres !== true && phase() === "active") {
          coop.seenDoisDeTres = true;
          var mineCap2 = me();
          if (mineCap2 && typeof showEndCap2 === "function") {
            var conjCap2 = 0;
            (mineCap2.inventory || []).forEach(function (it) {
              if (mineCap2.equipped && mineCap2.equipped[it.slot] === it.id &&
                  !it.luaArte && !it.luaOrigem) conjCap2++;
            });
            showEndCap2({ coop: true, tier: snap.world.ngPlusTier || 0,
              pending: !!(snap.world.doisDeTres.balsamoPending &&
                snap.world.doisDeTres.balsamoPending[coop.playerId]),
              blockers: (snap.campaign && snap.campaign.ngPlusBlockers) || [],
              stats: { lvl: mineCap2.level, classe: classLabel(mineCap2),
                kills: mineCap2.kills || 0, conjunto: conjCap2,
                regioes: null, gold: mineCap2.gold,
                ciclo: snap.world.ngPlusTier || 0 } });
          }
        } else if (nowDois) coop.seenDoisDeTres = true;
        try {
          var world = snap.world || {};
          var mine = me();
          coop.partner = partnerOf(snap);
          updatePartnerVis(coop.partner);
          if (coopActive() && mine) syncLocalPlayer(mine, world);
          if (Date.now() - coop.lastKnownAt > 5000) {
            coop.lastKnownAt = Date.now(); rememberKnown();
          }
          if (sessionStarted() && joined() && !coop.inGame) enterGame();
          syncBattleState();
          renderCoopUi();
        } catch (e) {
          setStatus("Erro ao aplicar estado: " + (e && e.message || e), "err");
        }
      }
      function syncLocalPlayer(mine, world) {
        if (typeof mine.hp === "number") S.hp = mine.hp;
        if (typeof mine.maxHp === "number" && mine.maxHp > 0) S.maxHp = mine.maxHp;
        if (typeof mine.mp === "number") S.mp = mine.mp;
        if (typeof mine.maxMp === "number" && mine.maxMp > 0) S.maxMp = mine.maxMp;
        if (typeof mine.gold === "number") S.gold = mine.gold;
        if (typeof mine.level === "number") S.lvl = mine.level;
        if (typeof mine.xp === "number") S.xp = mine.xp;
        if (typeof mine.potions === "number") S.potions = mine.potions;
        if (typeof mine.potionsMaior === "number") S.potionsMaior = mine.potionsMaior;
        if (typeof mine.essences === "number") S.ess = mine.essences;
        if (typeof mine.elixirs === "number") S.elixirs = mine.elixirs;
        if (mine.name) S.name = mine.name;
        if (mine.appearance) S.appearance = window.AldenorAppearance.sanitize(mine.appearance);
        if (mine.classChosen && mine.classId && S.player) S.player.class = mine.classId;
        var syncClone = function (key, val, apply) {
          if (!val) return;
          var j = JSON.stringify(val);
          if (coop.syncCache[key] !== j) { coop.syncCache[key] = j; apply(JSON.parse(j)); }
        };
        syncClone("talents", mine.talents, function (v) { S.talents = v; });
        if (typeof mine.talentPts === "number") S.talentPts = mine.talentPts;
        syncClone("bag", mine.bag, function (v) { S.bag = v; });
        S.rumor = mine.rumor || null; // leva189 rumor coop chega ao minimapa
        syncClone("inventory", mine.inventory, function (v) { S.inventory = v; });
        syncClone("equipped", mine.equipped, function (v) { S.equipped = v; });
        if (typeof mine.fragments === "number") S.fragments = mine.fragments;
        S.sword = !!mine.sword; S.armor = !!mine.armor; S.amulet = !!mine.amulet;
        // Relógio autoritativo do servidor: fase do dia e Lua
        // Sangrenta iguais para os dois, sem relógio local divergente.
        if (typeof world.steps === "number") S.steps = world.steps;
        if (typeof world.clockSteps === "number") S.clockSteps = world.clockSteps;
        if (world.luaSangrenta) S.luaSangrenta = JSON.parse(JSON.stringify(world.luaSangrenta));
        if (world.expansao && world.expansao.clima) { // expansão 07: clima da sessão (servidor)
          if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
          S.expansao.campanha.clima = JSON.parse(JSON.stringify(world.expansao.clima));
        }
        /* leva151 G2: objetivo coop le a campanha da dupla, nao o save solo */
        if (world.quests) S.quests = Object.assign({}, S.quests, JSON.parse(JSON.stringify(world.quests)));
        if (world.qprog) S.qprog = Object.assign({}, S.qprog, JSON.parse(JSON.stringify(world.qprog)));
        if (world.flags) { S.bossDead = !!world.flags.bossDead; S.kingDead = !!world.flags.kingDead;
          S.cryptChestOpen = !!world.flags.cryptChestOpen; S.chestOpen = !!world.flags.chestOpen;
          S.quest = !!world.flags.questMain;
          if (Array.isArray(world.flags.mushTaken)) {
            S.mushTaken = {}; world.flags.mushTaken.forEach(function (t, i) { if (t) S.mushTaken[i] = t; });
          }
          if (typeof world.flags.shroomsGot === "number") S.shroomsGot = world.flags.shroomsGot; }
        /* Marcas coletivas e objetivo individual chegam ao objetivo/
           menu: sem isto o marcador coop nunca sai do gelo. */
        if (world.marks) Object.keys(world.marks).forEach(function (k) {
          if (world.marks[k]) S.quests[k] = "done"; });
        if (mine.classObjectiveDone) S.quests.costa_objetivo_classe = "done";
        if (mine.classNestDone && typeof COSTA_CLASS_NEST !== "undefined" &&
            COSTA_CLASS_NEST[mine.classId])
          S.quests["costa_" + COSTA_CLASS_NEST[mine.classId]] = "done";
        var mapId = world.region ? REGION_TO_MAP[world.region] : null;
        var regionChanged = !!(mapId && mapId !== S.mapId);
        if (regionChanged) S.mapId = mapId;
        if (mine.pos && typeof mine.pos.x === "number" && typeof mine.pos.y === "number") {
          // Reconciliação (Missão 07): confirmado + intenções ainda
          // pendentes = posição prevista; divergência corrige sem
          // voltar atrás a cada confirmação.
          if (regionChanged || phase() === "encounter") coop.pendingMoves = [];
          if (typeof mine.moveSeq === "number") {
            if (coop.moveSeq < mine.moveSeq) coop.moveSeq = mine.moveSeq;
            coop.pendingMoves = coop.pendingMoves.filter(function (m) {
              return m.seq > mine.moveSeq;
            });
          }
          var predX = mine.pos.x, predY = mine.pos.y;
          coop.pendingMoves.forEach(function (m) { predX += m.dx; predY += m.dy; });
          var dx = predX - S.px, dy = predY - S.py;
          if (dx || dy) {
            var fromX = S.px, fromY = S.py;
            S.px = predX; S.py = predY;
            if (Math.abs(dx) + Math.abs(dy) === 1 && !regionChanged && S.mode === "explore" &&
                !coop.pendingMoves.length) {
              S.stepAlt = !S.stepAlt; S.steps++; S.clockSteps = clockNow() + 1;
              walkOnStep(fromX, fromY, S.px, S.py, dx, dy);
              sfx("step");
            } else if (coop.inGame && (regionChanged || Math.abs(dx) + Math.abs(dy) > 2)) {
              snapCamera();
            }
          }
        }
        if (validDir(mine.dir)) S.dir = mine.dir;
        if (coop.inGame) { updateHUD(); syncActionButton(); }
      }

      /* ---------- entrar/sair do jogo (isolamento solo/coop) ---------- */
      function enterGame() {
        if (coop.inGame) return;
        /* guarda o estado solo para restaurar ao sair: nada do coop
           vaza para o save v4 nem para a jornada individual */
        if (!coop.soloBackup) {
          try { coop.soloBackup = JSON.parse(JSON.stringify(S)); } catch (e) {}
        }
        coop.inGame = true;
        if (window.AldenorTitle) window.AldenorTitle.setActive(false);
        document.getElementById("gameUI").hidden = false;
        resizeCanvas(true);
        snapCamera();
        if (S.mode === "title") S.mode = "explore";
        var mine = me();
        if (mine && coop.snapshot) syncLocalPlayer(mine, coop.snapshot.world || {});
        syncBattleState();
        renderPanel();
        updateHUD();
      }
      function backToTitle() {
        coop.inGame = false;
        coop.drawerOpen = false;
        document.getElementById("gameUI").hidden = true;
        if (coop.soloBackup) {
          S = coop.soloBackup;
          coop.soloBackup = null;
        }
        S.mode = "title";
        S.battle = null;
        if (window.AldenorTitle) window.AldenorTitle.setActive(true);
        renderCoopUi();
      }
      function adoptSession(r, opts) {
        opts = opts || {};
        coop.leaving = false;
        coop.campaignId = r.campaignId || coop.campaignId;
        coop.playerId = r.playerId;
        coop.token = r.token;
        if (r.recovery) coop.recovery = r.recovery;
        if (r.invite) coop.invite = r.invite;
        if (r.inviteExpiresAt) coop.inviteExpiresAt = r.inviteExpiresAt;
        coop.revision = -1;
        coop.lastEventsRev = -1;
        coop.battleSel = null;
        coop.battleTargetId = null;
        /* convite usado sai da URL: recarregar não reoferece o código */
        try {
          var url = new URL(location.href);
          if (url.searchParams.has("convite") || url.searchParams.has("invite")) {
            url.searchParams.delete("convite");
            url.searchParams.delete("invite");
            history.replaceState(null, "", url.toString());
          }
        } catch (e) {}
        if (r.snapshot) applySnapshot(r.snapshot);
        rememberKnown();
        renderCoopUi();
        connectEvents();
        coop.presenceSent = null;
      }
      /* Sair sem apagar identidade: avisa o servidor (session.leave
         via /leave), fecha o stream e volta ao título. A campanha
         continua em "continuar" neste dispositivo. */
      function leaveSession(opts) {
        opts = opts || {};
        var wasJoined = joined();
        coop.leaving = true;
        if (coop.present && coop.present.timer) clearTimeout(coop.present.timer);
        coop.present = null;
        var done = function () {
          coop.transportGen++;
          if (coop.ws) { try { coop.ws.close(); } catch (e) {} coop.ws = null; }
          if (coop.sseAbort) { try { coop.sseAbort.abort(); } catch (e) {} }
          coop.campaignId = coop.playerId = coop.token = coop.recovery = null;
          coop.invite = null; coop.inviteExpiresAt = null;
          coop.snapshot = null; coop.revision = -1; coop.lastEventsRev = -1;
          coop.partner = null; coop.partnerVis = null; coop.localPing = null;
          coop.pendingMove = false; coop.queuedMove = null; coop.pendingMoves = []; coop.wsPending = {}; coop.wsReady = false;
          coop.battleSel = null; coop.battleTargetId = null;
          coop.revealRecovery = false; coop.forgetArm = null;
          if (coop.inGame) backToTitle();
          renderCoopUi();
          if (!opts.quiet)
            setStatus("Você saiu. A campanha continua guardada neste dispositivo para continuar depois.", "ok");
        };
        if (wasJoined && !opts.skipServer) {
          call("/campaigns/" + coop.campaignId + "/leave", { body: {} })
            .then(done, done);
        } else done();
      }
      function forgetIdentity(campaignId) {
        var active = coop.campaignId === campaignId && joined();
        forgetKnown(campaignId);
        coop.forgetArm = null;
        coop.knownReveal = null;
        if (active) leaveSession({ quiet: true });
        setStatus("Credencial esquecida neste dispositivo. Sem o código de recuperação, esta identidade não volta aqui.", "ok");
        renderCoopUi();
      }
      function setStatus(msg, kind) {
        coop.status = { msg: msg || "", kind: kind || "" };
        renderStatus();
        if (coop.inGame && joined()) { coop.lastPanelKey = ""; renderCoopUi(); }
      }
      function renderStatus() {
        document.querySelectorAll(".coop-status").forEach(function (n) {
          n.textContent = coop.status.msg;
          n.className = "coop-status" + (coop.status.kind ? " " + coop.status.kind : "");
        });
      }
      function heroNameDraft() {
        var n = (coop.nameDraft || "").trim();
        if (!n) {
          var creator = document.getElementById("atHeroName");
          n = creator && creator.value.trim() ? creator.value.trim() : "Kael";
        }
        return n.slice(0, 24);
      }
      function heroAppearance() {
        if (window.AldenorTitle && window.AldenorTitle.getAppearance)
          return window.AldenorTitle.getAppearance();
        return window.AldenorAppearance.sanitize(S && S.appearance);
      }
      var healthCache = null;
      function checkHealth() {
        if (healthCache && Date.now() - healthCache.at < 30000)
          return Promise.resolve(healthCache.result);
        var ctl = (typeof AbortController !== "undefined") ? new AbortController() : null;
        var teto = ctl ? setTimeout(function () { ctl.abort(); }, 8000) : null; // leva177: health com teto
        return fetch(base + "/health", ctl ? { signal: ctl.signal } : undefined)
          .then(function (r) { if (teto) clearTimeout(teto); return r.json(); })
          .then(function (h) {
            var result = { ok: true };
            if (!h || h.ok !== true) result = { ok: false, error: "Servidor cooperativo não respondeu como esperado." };
            else if (h.protocolVersion !== BUILD.protocolVersion)
              result = { ok: false, error: "Versão incompatível do servidor cooperativo (protocolo " +
                h.protocolVersion + ", esperado " + BUILD.protocolVersion + "). Atualize o jogo." };
            else if (BUILD.environment !== "local" && h.environment &&
                h.environment !== BUILD.environment)
              result = { ok: false, error: "Este servidor é de outro ambiente (" + h.environment + ")." };
            else if (BUILD.worldDataDigest && h.worldDataDigest &&
                h.worldDataDigest !== BUILD.worldDataDigest)
              result = { ok: false, error: "Dados do mundo divergentes entre jogo e servidor. Atualize o jogo." };
            else {
              // Expansão: capacidade dos dois lados antes de habilitar
              // regras novas; par antigo mantém o coop base, sem recusa.
              var cap = AldenorCore.expansaoCoopCapability({
                clientProtocol: BUILD.protocolVersion, serverProtocol: h.protocolVersion,
                clientDigest: BUILD.worldDataDigest, serverDigest: h.worldDataDigest,
                clientCapabilities: BUILD.capabilities, serverCapabilities: h.capabilities });
              result.expansaoHabilitada = cap.enabled;
              result.expansaoMotivo = cap.motivo;
            }
            healthCache = { at: Date.now(), result: result };
            return result;
          }).catch(function () {
            return { ok: false, error: "Servidor cooperativo indisponível. Tente de novo em instantes." };
          });
      }
      function withHealth(fn) {
        return checkHealth().then(function (h) {
          if (!h.ok) { setBusy(false); setStatus(h.error, "err"); return null; }
          return fn();
        });
      }
      function serverDown() {
        // leva177: offline nomeado; nunca citar campo que não existe no staging
        setStatus((typeof navigator !== "undefined" && navigator.onLine === false)
          ? "Você está sem conexão — o cooperativo precisa de rede; a aventura solo funciona offline."
          : "Sem conexão com o cooperativo. Tente de novo em instantes.", "err");
      }

      /* ---------- interceptação de movimento/interação ----------
         Reatribuição dos bindings do mesmo script: 15 fica intacto
         e, sem sessão coop, tudo cai no caminho solo. Sem
         confirmação do servidor, o herói não anda (só vira). */
      var soloTryMove = tryMove;
      /* Previsão local (Missão 07): o herói anda na tela no input;
         o servidor confirma por sequência e reconcilia. Fila
         limitada, até 3 intenções em trânsito, cadência de envio
         >=105ms (regra autoritativa de 100ms no servidor). */
      tryMove = function (dx, dy) {
        if (!coopActive() || S.mode !== "explore") return soloTryMove(dx, dy);
        S.dir = dirOf(dx, dy);
        if (phase() === "paused") {
          setStatus("Pausado: aguardando o companheiro reconectar.", "");
          return;
        }
        if (phase() === "encounter") return;
        if (coop.pendingMoves.length >= Math.min(16, Math.max(6, Math.ceil(coop.rttMs / PASSO_MS) + 5))) return; // backpressure dimensionado por RTT
        var nx = S.px + dx, ny = S.py + dy;
        if (isBlocked(nx, ny)) { syncActionButton(); return; }
        /* r142: a predição coop não tinha a trava de cadência do
           solo (r137) — spam andava mais rápido que segurar e o
           servidor devolvia orçamento. Mesma trava, bloqueado não
           consome. */
        var nowCoopStep = Date.now();
        if (nowCoopStep - (coop.lastStepAt || 0) < PASSO_MIN_MS) return;
        coop.lastStepAt = nowCoopStep;
        var fromX = S.px, fromY = S.py;
        S.px = nx; S.py = ny; S.stepAlt = !S.stepAlt;
        walkOnStep(fromX, fromY, nx, ny, dx, dy);
        sfx("step");
        coop.pendingMoves.push({ seq: ++coop.moveSeq, dx: dx, dy: dy, sent: false });
        pumpMoves();
      };
      function pumpMoves() {
        // Missão 07.1: envia já (sem cadência artificial de 105ms);
        // em trânsito dimensionado pelo RTT medido. O servidor tem
        // orçamento de passos (token bucket) que absorve jitter.
        var cap = Math.min(12, Math.max(4, Math.ceil(coop.rttMs / PASSO_MS) + 3));
        var inFlight = coop.pendingMoves.filter(function (m) { return m.sent; }).length;
        coop.pendingMoves.forEach(function (next) {
          if (next.sent || inFlight >= cap) return;
          inFlight++; next.sent = true;
          var t0 = performance.now();
          command("explore.move", { dx: next.dx, dy: next.dy, seq: next.seq })
            .then(function (r) {
              var dt = performance.now() - t0;
              coop.rttMs = coop.rttMs * 0.8 + dt * 0.2;
              if (r.ok) {
                coop.pendingMoves = coop.pendingMoves.filter(function (m) {
                  return m.seq > next.seq;
                });
              } else if (/orçamento|rápido demais/.test(r.error || "") &&
                  (next.attempts = (next.attempts || 0) + 1) < 20) {
                next.sent = false; // jitter: tenta de novo, sem snap-back
                setTimeout(pumpMoves, 160);
                return;
              } else {
                coop.pendingMoves = coop.pendingMoves.filter(function (m) {
                  return m.seq < next.seq;
                });
                if (r.error) setStatus(r.error, "err");
                refreshSnapshot();
              }
              pumpMoves();
            }).catch(function () {
              next.sent = false;
              setStatus("Servidor cooperativo indisponível.", "err");
            });
        });
      }
      var soloInteract = interact;
      interact = function () {
        if (!coopActive() || S.mode !== "explore") return soloInteract();
        if (phase() !== "active") {
          setStatus(phase() === "paused"
            ? "Pausado: aguardando o companheiro reconectar."
            : "Aguarde o fim da batalha.", "");
          return;
        }
        var npc = npcNearHero();
        // Feedback imediato: o diálogo só abre após o RTT, mas a
        // tela responde no toque (◆ sobre o herói, drawHiOverlay).
        coop.interactPendingAt = performance.now();
        if (npc) {
          command("npc.interact", { npcId: npc.id }).then(function (r) {
            coop.interactPendingAt = 0;
            if (!r.ok && r.error) setStatus(r.error, "err");
          }).catch(function (e) { coop.interactPendingAt = 0; serverDown(e); });
          return;
        }
        var target = targetNearHero();
        if (!target) {
          coop.interactPendingAt = 0;
          setStatus("Nada para interagir aqui.", "");
          return;
        }
        command("explore.interact", target).then(function (r) {
          coop.interactPendingAt = 0;
          if (!r.ok && r.error) setStatus(r.error, "err");
        }).catch(function (e) { coop.interactPendingAt = 0; serverDown(e); });
      };
      function targetNearHero() {
        var f = frontTile();
        var near = function (x, y) {
          return (x === f.x && y === f.y) ||
            Math.abs(x - S.px) + Math.abs(y - S.py) === 1;
        };
        var out = [];
        if (S.mapId === "vila") {
          out.push({ targetId: "bau_vila", x: CHEST.x, y: CHEST.y });
          MUSHROOMS.forEach(function (m, i) {
            out.push({ targetId: "cogumelo", index: i, x: m.x, y: m.y });
          });
          HOUSES.forEach(function (h) {
            for (var dx = 0; dx < 3; dx++) for (var dy = 0; dy < 2; dy++)
              out.push({ targetId: h.shop ? "loja_borin" : "casa",
                x: h.x + dx, y: h.y + dy });
          });
        } else if (S.mapId === "cripta") {
          out.push({ targetId: "rei", x: KING_POS.x, y: KING_POS.y });
          out.push({ targetId: "bau_cripta", x: CRYPT_CHEST.x, y: CRYPT_CHEST.y });
        } else if (S.mapId === COSTA_MAP_ID) {
          var rename = { placa: "placa_costa", escada: "escada_farol",
            retorno_topo: "retorno_farol" };
          for (var pid in COSTA_POINTS)
            out.push({ targetId: rename[pid] || pid,
              x: COSTA_POINTS[pid].x, y: COSTA_POINTS[pid].y });
          for (var eid in COSTA_ENCOUNTERS)
            out.push({ targetId: eid, x: COSTA_ENCOUNTERS[eid].x,
              y: COSTA_ENCOUNTERS[eid].y });
        } else if (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID) {
          var rename2 = { placa_resgate: "placa_minas",
            maca_acampamento: "maca", maca_06: "maca", maca_09: "maca" };
          for (var pid2 in MINAS_POINTS)
            if (MINAS_POINTS[pid2].map === S.mapId)
              out.push({ targetId: rename2[pid2] || pid2,
                x: MINAS_POINTS[pid2].x, y: MINAS_POINTS[pid2].y });
          for (var eid2 in MINAS_ENCOUNTERS) {
            var e = MINAS_ENCOUNTERS[eid2];
            if (e.map !== S.mapId) continue;
            out.push({ targetId: eid2, x: e.x, y: e.y });
            e.foes.forEach(function (foe) {
              if (typeof foe.x === "number")
                out.push({ targetId: eid2, x: foe.x, y: foe.y });
            });
          }
          if (S.mapId === MINAS_MAP_ID)
            out.push({ targetId: "portao_galeria", x: 8, y: 6 });
          else {
            out.push({ targetId: "portao_interno", x: 6, y: 15 });
            out.push({ targetId: "escada_canal", x: 28, y: 13 });
            out.push({ targetId: "escada_enfermaria", x: 28, y: 11 });
          }
        }
        var adj = null;
        for (var i = 0; i < out.length; i++) {
          if (out[i].x === f.x && out[i].y === f.y)
            return { targetId: out[i].targetId, index: out[i].index };
          if (!adj && near(out[i].x, out[i].y)) adj = out[i];
        }
        return adj ? { targetId: adj.targetId, index: adj.index } : null;
      }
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
      /* Presença: menu/aba oculta = "menu" (exploração recusada);
         diálogo coop e batalha contam como presença ativa, senão a
         escolha de diálogo seria recusada pelo servidor. */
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
        if (document.hidden) return "menu";
        if (S.mode === "battle" || S.mode === "dialog") return "explore";
        return (S.mode === "menu" || S.mode === "shop" || S.mode === "title" ||
          MENU_MODES[S.mode]) ? "menu" : "explore";
      }
      setInterval(function () {
        if (joined()) sendPresence(desiredPresence());
      }, 1000);
      /* Heartbeat: mantém o socket quente (NAT/hibernação) para o
         próximo comando não pagar reconexão, e mede o RTT real que
         dimensiona as filas de movimento. */
      setInterval(function () {
        if (coop.ws && coop.wsReady && coop.ws.readyState === 1) {
          coop.pingSentAt = performance.now();
          try { coop.ws.send(JSON.stringify({ type: "ping" })); } catch (e) {}
        }
      }, 15000);
      document.addEventListener("visibilitychange", function () {
        sendPresence(desiredPresence());
      });
      // r65: rede voltou — reconecta já, sem esperar o backoff (15s).
      window.addEventListener("online", function () {
        if (joined() && !coop.leaving && !(coop.ws && coop.wsReady))
          refreshSnapshot().then(connectEvents);
      });

      /* ---------- desenho do companheiro (exploração) ---------- */
      var partnerSpriteCache = {};
      function shadeHex(hex, f, add) {
        var n = parseInt(hex.slice(1), 16);
        function tone(v) { return Math.max(0, Math.min(255, Math.round(v * f + add))); }
        return "#" + ((1 << 24) + (tone((n >> 16) & 255) << 16) +
          (tone((n >> 8) & 255) << 8) + tone(n & 255)).toString(16).slice(1);
      }
      function appearanceSprite(frameName, map, orient, appearance) {
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appearance || null);
        var tunic = appearance && typeof appearance.tunic === "string" &&
          /^#[0-9a-f]{6}$/i.test(appearance.tunic) &&
          !(appearance && typeof appearance.outfitColor === "number")
          ? appearance.tunic : null;
        var k = AP.key(app) + ":" + (tunic || "-") + ":" + frameName;
        var hit = partnerSpriteCache[k];
        if (!hit) {
          if (Object.keys(partnerSpriteCache).length > 160) partnerSpriteCache = {};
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
      /*Interpolação do parceiro com amostras datadas: renderiza…*/
      function updatePartnerVis(p) {
        if (!p || !p.pos || typeof p.pos.x !== "number" || typeof p.pos.y !== "number") {
          coop.partnerVis = null;
          return;
        }
        var now = performance.now();
        var v = coop.partnerVis;
        var dir = validDir(p.dir) ? p.dir : (v ? v.dir : "down");
        if (!v || !v.samples) {
          coop.partnerVis = { dir: dir,
            samples: [{ x: p.pos.x, y: p.pos.y, at: now }] };
          return;
        }
        v.dir = dir;
        var last = v.samples[v.samples.length - 1];
        if (last.x === p.pos.x && last.y === p.pos.y) return;
        if (Math.abs(p.pos.x - last.x) + Math.abs(p.pos.y - last.y) > 3) {
          v.samples = [{ x: p.pos.x, y: p.pos.y, at: now }]; // travessia/teleporte: snap
          return;
        }
        v.samples.push({ x: p.pos.x, y: p.pos.y, at: now });
        while (v.samples.length > 4) v.samples.shift();
      }
      function partnerPosAt(now) {
        var v = coop.partnerVis;
        if (!v || !v.samples || !v.samples.length) return null;
        var sm = v.samples, last = sm[sm.length - 1];
        if (sm.length === 1) return { x: last.x, y: last.y, moving: false };
        var prev = sm[sm.length - 2];
        var span = Math.max(1, last.at - prev.at);
        var renderAt = now - 55; // buffer curto contra jitter
        if (renderAt <= prev.at) {
          var before = sm.length > 2 ? sm[sm.length - 3] : prev;
          var sp0 = Math.max(1, prev.at - before.at);
          var t0 = Math.max(0, Math.min(1, (renderAt - before.at) / sp0));
          return { x: before.x + (prev.x - before.x) * t0,
            y: before.y + (prev.y - before.y) * t0, moving: t0 < 1 };
        }
        var t = (renderAt - prev.at) / span;
        if (t <= 1)
          return { x: prev.x + (last.x - prev.x) * t,
            y: prev.y + (last.y - prev.y) * t, moving: true };
        // extrapolação limitada (+100 ms) com assentamento: se
        // nenhuma amostra nova chega (parceiro parou), volta ao
        // tile confirmado em 180 ms em vez de repousar além dele
        var over = renderAt - last.at;
        var extra = Math.min(100, over);
        if (over > 100) extra = 100 * Math.max(0, 1 - (over - 100) / 180);
        var vx = (last.x - prev.x) / span, vy = (last.y - prev.y) / span;
        var speed = Math.abs(vx) + Math.abs(vy);
        if (speed > 1 / 156) { var k = (1 / 156) / speed; vx *= k; vy *= k; } // r142: teto de extrapolação proporcional
        return { x: last.x + vx * extra, y: last.y + vy * extra,
          moving: over < 100 };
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
          var rev = typeof p.revision === "number" ? p.revision : coop.revision;
          if (!coop.pingSeen || coop.pingSeen.rev !== rev)
            coop.pingSeen = { rev: rev, at: Date.now() };
          if (Date.now() - coop.pingSeen.at < 8000) return { x: p.x, y: p.y };
        }
        if (coop.localPing && Date.now() - coop.localPing.at < 8000) return coop.localPing;
        return null;
      }
      function partnerFootY() {
        if (!partnerVisible()) return null;
        var pos = partnerPosAt(performance.now());
        return pos ? (pos.y + 1) * TILE : null;
      }
      /* r92: sanitiza pubEquip do parceiro (whitelist slot/raridade/
         luaArte); inválido ignora a peça, nunca quebra o quadro. */
      function sanitizePubEquip(pub) {
        var out = {}, slots = ["espada","armadura","elmo","botas","luvas","escudo","amuleto","anel"];
        if (!pub || typeof pub !== "object") return out;
        slots.forEach(function (slot) {
          var v = pub[slot];
          if (!Array.isArray(v)) return;
          var rar = v[0];
          if (!Number.isInteger(rar) || rar < 0 || rar > 5) return;
          var arte = typeof v[1] === "string" &&
            ((typeof LUA_WEAPONS !== "undefined" && LUA_WEAPONS[v[1]]) ||
             (typeof LUA_LAYERS !== "undefined" && LUA_LAYERS[v[1]])) ? v[1] : null;
          out[slot] = arte ? [rar, arte] : [rar];
        });
        return out;
      }
      function drawPartner(now) {
        try {
          if (!partnerVisible()) return;
          var pos = partnerPosAt(now);
          if (!pos) return;
          var p = coop.partner, dir = coop.partnerVis.dir;
          var moving = pos.moving && !prefReduceMotion;
          var orient = dir === "up" ? "up" : dir === "down" ? "down" : "side";
          /* mesmo ciclo guiado por manequim do herói local */
          var pose = moving ? WALK_POSES[walkPoseIndex(tick)] : null;
          var frameMap = pose ? walkPoseMap(orient, walkPoseIndex(tick))
            : orient === "up" ? KNIGHT_UP
            : orient === "down" ? KNIGHT_DOWN : KNIGHT_SIDE;
          var frameName = pose ? orient + "W" + walkPoseIndex(tick) : orient;
          var cx = pos.x * TILE + 8, footY = (pos.y + 1) * TILE;
          var bobP = (!moving && !prefReduceMotion && Math.floor(tick / 14) % 2 === 0) ? -1 : 0;
          var bob = pose ? pose.bob : 0;
          var sway = pose && orient !== "side" ? pose.sway : 0;
          ctx.save();
          if (p.connected === false) ctx.globalAlpha = 0.45;
          drawGroundShadow(cx, footY, 11);
          /* r92: equipamento/aura/arma do parceiro pela projeção
             pública, articulando com a mesma pose de andar. */
          var pubEquip = sanitizePubEquip(p.pubEquip);
          var auraRar = -1;
          Object.keys(pubEquip).forEach(function (k) {
            if (pubEquip[k][0] > auraRar) auraRar = pubEquip[k][0];
          });
          drawNeonAura(cx + sway, footY + bob + bobP, auraRar, false);
          var hs = appearanceSprite(frameName, frameMap, orient, p.appearance);
          var spr = spriteCanvas(hs.map, hs.pal, 1, dir === "left");
          /* sprites-10 r8: arma de costas ATRAS do corpo, igual ao
             heroi local — antes o parceiro desenhava a arma por
             cima das costas (oclusao invertida so no coop). */
          if (orient === "up") drawClassWeaponOverlay(cx + sway,
            footY + bob + bobP, 1, dir === "left", pose, pubEquip,
            p.weaponType, orient);
          ctx.drawImage(spr, cx - 9 + sway, footY - 17 + bob + bobP, 18, 18);
          drawEquipmentOverlay(cx + sway, footY + bob + bobP, 1,
            dir === "left", pose, orient, frameMap, false, pubEquip);
          if (orient !== "up") drawClassWeaponOverlay(cx + sway,
            footY + bob + bobP, 1, dir === "left", pose, pubEquip,
            p.weaponType, orient);
          drawNeonAura(cx + sway, footY + bob + bobP, auraRar, true);
          /* etapa 8 pro: identificação do parceiro por forma — losango
             bronze aos pés (o nome já vai no overlay nítido); parceiro
             nunca lê como NPC/inimigo genérico */
          if (typeof artMode !== "undefined" && artMode === "pro" &&
              p.connected !== false) {
            ctx.fillStyle = "#C9A66B";
            ctx.beginPath();
            ctx.moveTo(cx + sway, footY + 1); ctx.lineTo(cx + sway + 3, footY + 3);
            ctx.lineTo(cx + sway, footY + 5); ctx.lineTo(cx + sway - 3, footY + 3);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#5E4A22"; ctx.fillRect(cx + sway, footY + 3, 1, 1);
          }
          ctx.restore(); // nome: drawHiOverlay (nítido, pós-blit)
        } catch (e) { /* desenho coop nunca quebra o quadro solo */ }
      }
      /*Nome do companheiro, seta off-screen e ping desenhados DE…*/
      function drawHiOverlay(now, hsx, hsy, destY) {
        try {
          if (!coopActive() || S.mode === "battle") return;
          var bx = function (wx) { return (wx - CAM.x) * hsx; };
          var by = function (wy) { return destY + (wy - CAM.y) * hsy; };
          var label = function (txt, x, y, fill) {
            ctx.save();
            ctx.font = "bold " + Math.round(6.5 * hsx) + "px Georgia, serif";
            ctx.textAlign = "center"; ctx.lineJoin = "round";
            ctx.lineWidth = Math.max(2, 1.8 * hsx);
            ctx.strokeStyle = "rgba(16,12,8,0.85)";
            ctx.strokeText(txt, x, y);
            ctx.fillStyle = fill;
            ctx.fillText(txt, x, y);
            ctx.restore();
          };
          var ping = currentPing();
          if (ping) {
            var px = bx(ping.x * TILE + 8), py = by(ping.y * TILE + 8);
            var pulse = prefReduceMotion ? 0 : Math.sin(now / 160) * 1.2 * hsx;
            var r = 5.5 * hsx + pulse;
            ctx.save();
            ctx.strokeStyle = "rgba(232,196,118,0.95)";
            ctx.lineWidth = Math.max(1.5, 1.2 * hsx);
            ctx.beginPath();
            ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.73, py);
            ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.73, py);
            ctx.closePath(); ctx.stroke();
            ctx.fillStyle = "#E8C476";
            ctx.beginPath(); ctx.arc(px, py, 1.6 * hsx, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          if (coop.interactPendingAt && now - coop.interactPendingAt < 2500 &&
              !myDialogue(coop.snapshot)) {
            var bobI = prefReduceMotion ? 0 : Math.sin(now / 140) * 1.5 * hsx;
            label("◆", bx(S.px * TILE + 8), by(S.py * TILE - 4) + bobI,
              "#E8C476");
          }
          if (!partnerVisible()) return;
          var pos = partnerPosAt(now);
          if (!pos) return;
          var tx = pos.x * TILE + 8, ty = pos.y * TILE + 8;
          var vx0 = CAM.x, vy0 = CAM.y, vx1 = CAM.x + CAM.viewW, vy1 = CAM.y + CAM.viewH;
          var name = String(coop.partner.name || "Companheiro").slice(0, 16);
          if (tx >= vx0 && tx <= vx1 && ty >= vy0 && ty <= vy1) {
            var bobP = (!prefReduceMotion && Math.floor(tick / 14) % 2 === 0) ? -1 : 0;
            label(name, bx(tx), by((pos.y + 1) * TILE - 19 + bobP),
              coop.partner.connected === false ? "#B9AE97" : "#F3E7CB");
            return;
          }
          var inset = 12;
          var ax = Math.max(vx0 + inset, Math.min(vx1 - inset, tx));
          var ay = Math.max(vy0 + inset, Math.min(vy1 - inset, ty));
          var ang = Math.atan2(ty - ay, tx - ax);
          if (ax !== tx && ay !== ty)
            ang = Math.atan2(ty - (vy0 + CAM.viewH / 2), tx - (vx0 + CAM.viewW / 2));
          ctx.save();
          ctx.translate(bx(ax), by(ay)); ctx.rotate(ang); ctx.scale(hsx, hsx);
          ctx.fillStyle = "#966F2C"; ctx.strokeStyle = "#FFE9B0"; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(7, 0); ctx.lineTo(-4, -4.5); ctx.lineTo(-1.5, 0); ctx.lineTo(-4, 4.5);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          var ly = ay < vy0 + CAM.viewH / 2 ? ay + 13 : ay - 9;
          label(name.slice(0, 12), bx(ax), by(ly), "#F3E7CB");
        } catch (e) { /* desenho coop nunca quebra o quadro solo */ }
      }
      function drawOverlay(now) { /* substituído por drawHiOverlay */ }
      function drawMinimapMarker(g, T) {
        try {
          if (!coopActive()) return;
          var ping = currentPing();
          if (ping) {
            var qx = ping.x * T + 5, qy = ping.y * T + 5;
            g.strokeStyle = "#966F2C"; g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(qx, qy - 6); g.lineTo(qx + 4.5, qy); g.lineTo(qx, qy + 6); g.lineTo(qx - 4.5, qy);
            g.closePath(); g.stroke();
          }
          if (!partnerVisible()) return;
          var pos = partnerPosAt(performance.now());
          if (!pos) return;
          var cx = pos.x * T + 5, cy = pos.y * T + 5;
          g.fillStyle = coop.partner.connected === false ? "#8A94A0" : "#966F2C";
          g.strokeStyle = "#FFF6DE"; g.lineWidth = 1.6;
          g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = "#FFF6DE";
          g.font = "bold 7px Georgia, serif"; g.textAlign = "center";
          g.fillText(String(coop.partner.name || "?").charAt(0).toUpperCase(), cx, cy + 2.5);
        } catch (e) { /* idem */ }
      }
      function paintHeroCanvas(canvas, player) {
        if (!canvas) return;
        var g = canvas.getContext("2d");
        g.clearRect(0, 0, canvas.width, canvas.height);
        g.imageSmoothingEnabled = false;
        if (!player) {
          g.fillStyle = "rgba(232,196,118,.55)";
          g.font = "28px Georgia, serif"; g.textAlign = "center";
          g.fillText("◆", canvas.width / 2, canvas.height / 2 + 10);
          return;
        }
        var hs = appearanceSprite("down", KNIGHT_DOWN, "down", player.appearance);
        var spr = spriteCanvas(hs.map, hs.pal, 4, false);
        g.drawImage(spr, (canvas.width - spr.width) / 2,
          canvas.height - spr.height - 4);
      }

      /* ---------- folha do título: criar/entrar/continuar/lobby ---------- */
      function fmtWhen(ts) {
        if (!ts) return "";
        try {
          return new Date(ts).toLocaleString("pt-BR",
            { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        } catch (e) { return ""; }
      }
      function heroCardHtml(p, emptyLabel) {
        if (!p) {
          return '<div class="coop-hero empty"><canvas width="72" height="72" ' +
            'data-coop-sprite="empty" aria-hidden="true"></canvas>' +
            '<div class="coop-hero-name">' + esc(emptyLabel || "Aguardando…") + "</div>" +
            '<div class="coop-hero-meta">O segundo herói entra pelo convite.</div></div>';
        }
        /* Polimento soft: uma linha de estado em vez de 4 pílulas.
           "Conectado" é o estado padrão e não precisa ser dito. */
        var estado = [];
        if (isHost(p)) estado.push("Anfitrião");
        if (p.id === coop.playerId) estado.push("você");
        if (p.connected === false) estado.push("desconectado");
        else if (!sessionStarted()) estado.push(p.ready ? "pronto" : "preparando");
        var badges = estado.length
          ? '<span class="coop-badge">' + esc(estado.join(" · ")) + "</span>" : "";
        return '<div class="coop-hero"><canvas width="72" height="72" data-coop-sprite="' +
          esc(p.id) + '" aria-hidden="true"></canvas>' +
          '<div class="coop-hero-name">' + esc(p.name || "Herói") + "</div>" +
          '<div class="coop-hero-meta">' + esc(classLabel(p)) +
          "<br>Nível " + (p.level || 1) + "</div>" +
          '<div class="coop-badges">' + badges + "</div></div>";
      }
      function renderTitle() {
        var body = document.getElementById("atCoopBody");
        if (!body) return;
        if (joined() && !sessionStarted()) return renderLobby(body);
        if (joined() && sessionStarted()) {
          body.innerHTML = '<div class="coop-stack"><div class="coop-card">' +
            "<h3>Aventura em andamento</h3>" +
            '<p class="coop-note">' + esc(PHASE_LABEL[phase()] || phase() || "") +
            (coop.partner ? " · com " + esc(coop.partner.name) : "") + "</p>" +
            '<div class="coop-actions"><button class="coop-btn" type="button" ' +
            'data-coop="enter">Entrar na aventura</button>' +
            '<button class="coop-btn ghost" type="button" data-coop="leave">Sair</button></div>' +
            '<p class="coop-status" role="status"></p></div></div>';
          wireTitle(body);
          renderStatus();
          return;
        }
        var known = loadKnown();
        var knownHtml = "";
        if (known.length) {
          knownHtml = '<div class="coop-card"><h3>Continuar campanha</h3>' +
            "" +
            '<div class="coop-known">' + known.map(function (k) {
              var meta = [k.partnerName ? "com " + k.partnerName : null,
                k.region ? (REGION_LABEL[k.region] || k.region) : null,
                k.level ? "Nível " + k.level : null,
                k.phase === "encounter" ? "em batalha" : k.started ? "em andamento" : "no lobby",
                k.updatedAt ? fmtWhen(k.updatedAt) : null]
                .filter(Boolean).join(" · ");
              var reveal = coop.knownReveal === k.campaignId;
              var arm = coop.forgetArm === k.campaignId;
              return '<div class="coop-known-row"><div class="coop-known-main">' +
                '<div class="coop-known-name">' + esc(k.name || "Herói") + "</div>" +
                '<div class="coop-known-meta">' + esc(meta) + "</div>" +
                (reveal
                  ? '<p class="coop-note">Guarde este código: ele recupera esta ' +
                    "identidade em outro dispositivo. Não o compartilhe.</p>" +
                    '<div class="coop-secret">' +
                    esc(recoveryCode(k.campaignId, k.recovery)) + "</div>"
                  : "") +
                "</div>" +
                '<div class="coop-actions" style="margin-top:0">' +
                '<button class="coop-btn small" type="button" data-coop="continue" ' +
                'data-id="' + esc(k.campaignId) + '">Continuar</button>' +
                (reveal
                  ? '<button class="coop-btn ghost small" type="button" data-coop="copy-recovery" ' +
                    'data-id="' + esc(k.campaignId) + '">Copiar recuperação</button>' +
                    '<button class="coop-btn ghost small" type="button" data-coop="hide-recovery">Ocultar</button>'
                  : '<button class="coop-btn ghost small" type="button" data-coop="show-recovery" ' +
                    'data-id="' + esc(k.campaignId) + '">Recuperação</button>') +
                (arm
                  ? '<button class="coop-btn danger small" type="button" data-coop="forget-confirm" ' +
                    'data-id="' + esc(k.campaignId) + '">Esquecer mesmo</button>' +
                    '<button class="coop-btn ghost small" type="button" data-coop="forget-cancel">Cancelar</button>'
                  : '<button class="coop-btn ghost small" type="button" data-coop="forget" ' +
                    'data-id="' + esc(k.campaignId) + '">Esquecer</button>') +
                "</div></div>";
            }).join("") + "</div></div>";
        }
        var proCoop = typeof artMode !== "undefined" && artMode === "pro";
        body.innerHTML =
          '<div class="coop-stack">' +
          '<p class="coop-status" role="status"></p>' +
          (proCoop
            ? '<div class="coop-duo-pro" aria-hidden="true">' +
              '<canvas width="72" height="72" data-coop-duo="me"></canvas>' +
              '<span class="duo-mark">◆—◆</span>' +
              '<canvas width="72" height="72" data-coop-duo="partner"></canvas></div>'
            : "") +
          knownHtml +
          '<p class="coop-note">Campanha para dois: crie e envie o código de convite ao seu companheiro. ' +
          'O mundo e o progresso são da dupla; nível, ouro e itens são de cada herói.</p>' +
          '<div class="coop-card coop-hero"><div class="coop-field">' +
          '<label for="coopName">Seu herói</label>' +
          '<input class="coop-input" id="coopName" type="text" maxlength="24" ' +
          'autocomplete="off" value="' + esc(coop.nameDraft || heroNameDraft()) + '"></div>' +
          '<div class="coop-actions"><button class="coop-btn" type="button" ' +
          'data-coop="create"' + (coop.busy ? " disabled" : "") +
          ">Criar campanha</button></div></div>" +
          '<details class="coop-more"' + (coop.inviteDraft ? " open" : "") +
          '><summary>Entrar com convite</summary><div class="coop-card">' +
          '<p class="coop-note">Recebeu um código ou link do companheiro? Cole aqui para entrar na campanha dele.</p>' +
          '<div class="coop-field"><label for="coopInvite">Código ou link do convite</label>' +
          '<input class="coop-input mono" id="coopInvite" type="password" autocomplete="off" ' +
          'spellcheck="false" placeholder="ALD1.…" value="' + esc(coop.inviteDraft) + '"></div>' +
          '<div class="coop-actions"><button class="coop-btn" type="button" ' +
          'data-coop="join"' + (coop.busy ? " disabled" : "") +
          ">Entrar</button></div></div></details>" +
          '<details class="coop-more"><summary>Recuperar identidade</summary>' +
          '<div class="coop-card">' +
          '<div class="coop-field"><label for="coopRecovery">Código de recuperação</label>' +
          '<input class="coop-input mono" id="coopRecovery" type="password" autocomplete="off" ' +
          'spellcheck="false" placeholder="ALDR1.…" value="' + esc(coop.recoveryDraft) + '"></div>' +
          '<div class="coop-actions"><button class="coop-btn ghost" type="button" ' +
          'data-coop="recover"' + (coop.busy ? " disabled" : "") +
          ">Recuperar e continuar</button></div></div></details>" +
          (BUILD.environment === "local" && /[?&]dev=1/.test(window.location.search)
            ? '<details class="coop-server"><summary>Servidor cooperativo</summary>' +
              '<div class="coop-field"><label for="coopServer">Endereço do servidor</label>' +
              '<input class="coop-input mono" id="coopServer" type="url" autocomplete="off" ' +
              'spellcheck="false" value="' + esc(base) + '"></div>' +
              '<div class="coop-actions"><button class="coop-btn ghost small" type="button" ' +
              'data-coop="server">Salvar endereço</button></div></details>'
            : "") +
          "</div>";
        if (proCoop) {
          paintHeroCanvas(body.querySelector('[data-coop-duo="me"]'),
            { appearance: (typeof S !== "undefined" && S && S.appearance) || null });
          paintHeroCanvas(body.querySelector('[data-coop-duo="partner"]'), null);
        }
        wireTitle(body);
        renderStatus();
      }
      function renderLobby(body) {
        var ps = playersSorted(coop.snapshot);
        var mine = me(), partner = coop.partner;
        var host = isHost(mine);
        var bothReady = ps.length === 2 && ps.every(function (p) {
          return p.ready && p.connected !== false;
        });
        var inviteHtml = "";
        if (!partner) {
          if (coop.invite) {
            var exp = "";
            if (coop.inviteExpiresAt) {
              var mins = Math.round((coop.inviteExpiresAt - Date.now()) / 60000);
              exp = mins > 0
                ? " Válido por ~" + mins + (mins === 1 ? " minuto" : " minutos") +
                  " (até " + fmtWhen(coop.inviteExpiresAt) + ")."
                : " Este convite expirou — renove para gerar um novo.";
            }
            inviteHtml = '<div class="coop-card"><h3>Convite</h3>' +
              '<p class="coop-note">Uso único.' + esc(exp) + "</p>" +
              '<div class="coop-actions"><button class="coop-btn" type="button" ' +
              'data-coop="share-invite">Convidar</button></div>' +
              '<details class="coop-more"><summary>Código e link</summary>' +
              '<div class="coop-field"><label for="coopInviteCode">Código</label>' +
              '<input class="coop-input mono" id="coopInviteCode" readonly value="' +
              esc(coop.invite) + '"></div>' +
              '<div class="coop-field"><label for="coopInviteLink">Link</label>' +
              '<input class="coop-input mono" id="coopInviteLink" readonly value="' +
              esc(inviteLink(coop.invite)) + '"></div>' +
              '<div class="coop-actions">' +
              '<button class="coop-btn ghost small" type="button" data-coop="copy-invite">Copiar código</button>' +
              '<button class="coop-btn ghost small" type="button" data-coop="copy-link">Copiar link</button>' +
              '<button class="coop-btn ghost small" type="button" data-coop="renew-invite">Renovar</button>' +
              "</div></details></div>";
          } else {
            inviteHtml = '<div class="coop-card"><h3>Convite do companheiro</h3>' +
              '<p class="coop-note">O código anterior não está neste dispositivo ' +
              "(expirado ou criado em outro lugar). Renove para gerar um novo — " +
              "o anterior deixa de valer.</p>" +
              '<div class="coop-actions"><button class="coop-btn small" type="button" ' +
              'data-coop="renew-invite">Gerar novo convite</button></div></div>';
          }
        }
        var startReason = ps.length < 2
          ? "Aguardando o segundo herói entrar pelo convite."
          : ps.some(function (p) { return p.connected === false; })
            ? "Os dois precisam estar conectados para iniciar."
            : !bothReady
              ? "Os dois marcam Pronto para começar."
              : host ? "A dupla está pronta. Inicie quando quiser."
                : "A dupla está pronta — o anfitrião inicia a aventura.";
        var buildWarn = partner && partner.buildId && mine && mine.buildId &&
          partner.buildId !== mine.buildId
          ? '<p class="coop-note">Vocês estão em versões diferentes do jogo. ' +
            "Se algo parecer estranho, atualizem os dois para a mesma versão.</p>" : "";
        var orphanNote = ps.length < 2
          ? '<p class="coop-note">Pode fechar o jogo: esta campanha fica ' +
            "guardada aqui e o convite continua valendo até expirar.</p>" : "";
        body.innerHTML =
          '<div class="coop-stack">' +
          '<p class="coop-status" role="status"></p>' + buildWarn + orphanNote +
          '<div class="coop-duo">' + heroCardHtml(ps[0], "Anfitrião") +
          heroCardHtml(ps[1], "Companheiro") + "</div>" +
          inviteHtml +
          '<div class="coop-card"><h3>Preparação</h3>' +
          '<div class="coop-field"><label for="coopLobbyName">Seu nome</label>' +
          '<input class="coop-input" id="coopLobbyName" type="text" maxlength="24" ' +
          'autocomplete="off" value="' + esc(mine ? mine.name : "") + '"></div>' +
          '<div class="coop-actions">' +
          '<button class="coop-btn ghost small" type="button" data-coop="configure">Salvar nome</button>' +
          (mine && mine.ready
            ? '<button class="coop-btn ghost" type="button" data-coop="ready-off">Desfazer pronto</button>'
            : '<button class="coop-btn" type="button" data-coop="ready-on">Estou pronto</button>') +
          "</div>" +
          '<p class="coop-note">' + esc(startReason) + "</p>" +
          (host
            ? '<div class="coop-actions"><button class="coop-btn" type="button" ' +
              'data-coop="start"' + (bothReady && !coop.busy ? "" : " disabled") +
              ">Iniciar aventura</button></div>"
            : "") +
          (host && partner
            ? '<div class="coop-actions">' +
              '<button class="coop-btn ghost small" type="button" data-coop="transfer-host">Passar anfitrião</button>' +
              '<button class="coop-btn ghost small" type="button" data-coop="kick">Expulsar ' +
              esc(partner.name || "companheiro") + "</button></div>"
            : "") +
          "</div>" +
          recoveryCardHtml() +
          '<div class="coop-actions">' +
          '<button class="coop-btn ghost" type="button" data-coop="leave">Sair do lobby</button>' +
          "</div></div>";
        body.querySelectorAll("[data-coop-sprite]").forEach(function (cv) {
          var p = ps.filter(function (x) { return x.id === cv.dataset.coopSprite; })[0];
          paintHeroCanvas(cv, p || null);
        });
        wireTitle(body);
        renderStatus();
      }
      function recoveryCardHtml() {
        if (!coop.recovery || !coop.campaignId) return "";
        if (!coop.revealRecovery) {
          return '<div class="coop-card"><h3>Recuperação</h3>' +
            '<p class="coop-note">Código para retomar esta identidade em outro ' +
            "dispositivo. Fica oculto até você pedir.</p>" +
            '<div class="coop-actions"><button class="coop-btn ghost small" type="button" ' +
            'data-coop="reveal-recovery">Mostrar código de recuperação</button></div></div>';
        }
        return '<div class="coop-card"><h3>Recuperação</h3>' +
          '<p class="coop-note">Guarde em lugar seguro e não compartilhe: quem tem ' +
          "este código entra como você.</p>" +
          '<div class="coop-secret">' +
          esc(recoveryCode(coop.campaignId, coop.recovery)) + "</div>" +
          '<div class="coop-actions">' +
          '<button class="coop-btn small" type="button" data-coop="copy-my-recovery">Copiar</button>' +
          '<button class="coop-btn ghost small" type="button" data-coop="hide-my-recovery">Ocultar</button>' +
          "</div></div>";
      }
      function wireTitle(body) {
        body.querySelectorAll("[data-coop]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            coopAction(btn.dataset.coop, btn.dataset.id);
          });
        });
        var name = body.querySelector("#coopName");
        if (name) name.addEventListener("input", function () { coop.nameDraft = name.value; });
        var inv = body.querySelector("#coopInvite");
        if (inv) inv.addEventListener("input", function () { coop.inviteDraft = inv.value; });
        var rec = body.querySelector("#coopRecovery");
        if (rec) rec.addEventListener("input", function () { coop.recoveryDraft = rec.value; });
      }
      function setBusy(v) {
        coop.busy = v;
        if (!coop.inGame) renderTitle();
      }
      function coopAction(act, id) {
        if (act === "create") {
          setBusy(true);
          setStatus("Criando campanha…", "");
          withHealth(function () { return call("/campaigns", { noToken: true,
            body: { name: heroNameDraft(), appearance: heroAppearance() } })
            .then(function (r) {
              setBusy(false);
              if (!r.ok) return setStatus(r.error || "Falha ao criar campanha.", "err");
              adoptSession(r);
              setStatus("Campanha criada — envie o convite ao companheiro.", "ok");
            }).catch(function () { setBusy(false); serverDown(); }); });
        } else if (act === "join") {
          var code = inviteFromText(coop.inviteDraft);
          if (!parseInviteCode(code))
            return setStatus("Convite inválido: cole o código ALD1.… ou o link completo.", "err");
          setBusy(true);
          setStatus("Entrando na campanha…", "");
          withHealth(function () { return call("/join", { noToken: true, body: { invite: code,
            name: heroNameDraft(), appearance: heroAppearance() } })
            .then(function (r) {
              setBusy(false);
              if (!r.ok) return setStatus(r.error || "Convite recusado.", "err");
              coop.inviteDraft = "";
              adoptSession(r);
              setStatus("Você entrou — confira seu herói e marque Pronto.", "ok");
            }).catch(function () { setBusy(false); serverDown(); }); });
        } else if (act === "continue") {
          var entry = loadKnown().filter(function (k) { return k.campaignId === id; })[0];
          if (entry) recoverEntry(entry.campaignId, entry.recovery, entry.invite,
            entry.inviteExpiresAt);
        } else if (act === "recover") {
          var parsed = parseRecoveryCode(coop.recoveryDraft);
          if (!parsed)
            return setStatus("Código de recuperação inválido: cole o código ALDR1.… completo.", "err");
          recoverEntry(parsed.campaignId, parsed.recovery, null, null);
        } else if (act === "show-recovery") {
          coop.knownReveal = id; renderTitle();
        } else if (act === "hide-recovery") {
          coop.knownReveal = null; renderTitle();
        } else if (act === "copy-recovery") {
          var e2 = loadKnown().filter(function (k) { return k.campaignId === id; })[0];
          if (e2) copyText(recoveryCode(e2.campaignId, e2.recovery),
            "Código de recuperação copiado.");
        } else if (act === "close-drawer") {
          coop.drawerOpen = false; renderCoopUi();
        } else if (act === "forget") {
          coop.forgetArm = id; renderTitle();
        } else if (act === "forget-cancel") {
          coop.forgetArm = null; renderTitle();
        } else if (act === "forget-confirm") {
          forgetIdentity(id);
        } else if (act === "server") {
          var input = document.getElementById("coopServer");
          var v = input ? input.value.trim().replace(/\/$/, "") : "";
          if (!/^https?:\/\//.test(v))
            return setStatus("Endereço inválido: use http:// ou https://.", "err");
          base = v;
          try { localStorage.setItem("aldenor.coop.server", base); } catch (e) {}
          setStatus("Servidor salvo.", "ok");
        } else if (act === "share-invite") {
          var link = inviteLink(coop.invite || "");
          if (navigator.share) {
            navigator.share({ title: "Aldenor — Cooperativo",
              text: "Entre na minha campanha do Aldenor:", url: link })
              .catch(function () {});
          } else copyText(link, "Link de convite copiado.");
        } else if (act === "copy-invite") {
          copyText(coop.invite || "", "Código de convite copiado.");
        } else if (act === "copy-link") {
          copyText(inviteLink(coop.invite || ""), "Link de convite copiado.");
        } else if (act === "renew-invite") {
          setBusy(true);
          call("/campaigns/" + coop.campaignId + "/invite/renew", { body: {} })
            .then(function (r) {
              setBusy(false);
              if (!r.ok) return setStatus(r.error || "Não foi possível renovar.", "err");
              coop.invite = r.invite;
              coop.inviteExpiresAt = r.inviteExpiresAt;
              if (r.snapshot) applySnapshot(r.snapshot);
              rememberKnown();
              setStatus("Convite renovado — o código anterior não vale mais.", "ok");
              renderTitle();
            }).catch(function () { setBusy(false); serverDown(); });
        } else if (act === "configure") {
          var nameInput = document.getElementById("coopLobbyName");
          var newName = nameInput ? nameInput.value.trim().slice(0, 24) : "";
          if (!newName) return setStatus("Informe um nome.", "err");
          /* leva119: salvar nome NÃO sobrescreve aparência da campanha */
          sessionCommand("session.configure", { name: newName })
            .then(function (r) {
              if (!r.ok) return setStatus(r.error || "Alteração recusada.", "err");
              setStatus("Personagem atualizado. Confirme a prontidão de novo.", "ok");
            }).catch(serverDown);
        } else if (act === "ready-on" || act === "ready-off") {
          var ready = act === "ready-on";
          sessionCommand("session.ready", { ready: ready }).then(function (r) {
            if (!r.ok) return setStatus(r.error || "Prontidão recusada.", "err");
            setStatus(ready ? "Pronto. Prontidão não inicia sozinha — o anfitrião inicia."
              : "Prontidão desfeita.", "ok");
          }).catch(serverDown);
        } else if (act === "start") {
          setBusy(true);
          sessionCommand("session.start", {}).then(function (r) {
            setBusy(false);
            if (!r.ok) return setStatus(r.error || "Início recusado pelo servidor.", "err");
            if (!coop.inGame) enterGame();
          }).catch(function () { setBusy(false); serverDown(); });
        } else if (act === "kick" || act === "transfer-host") {
          var partner = coop.partner;
          if (!partner) return;
          sessionCommand(act === "kick" ? "session.kick" : "session.transfer",
            { playerId: partner.id }).then(function (r) {
            if (!r.ok) return setStatus(r.error || "Ação de lobby recusada.", "err");
            if (act === "kick") { coop.invite = null; coop.inviteExpiresAt = null;
              setStatus("Companheiro expulso. Renove o convite para outra pessoa entrar.", "ok"); }
            else setStatus("Anfitrião transferido. Os dois confirmam a prontidão de novo.", "ok");
            renderTitle();
          }).catch(serverDown);
        } else if (act === "enter") {
          enterGame();
        } else if (act === "leave") {
          leaveSession();
        } else if (act === "reveal-recovery") {
          coop.revealRecovery = true; coop.lastPanelKey = ""; renderCoopUi();
        } else if (act === "hide-my-recovery") {
          coop.revealRecovery = false; coop.lastPanelKey = ""; renderCoopUi();
        } else if (act === "copy-my-recovery") {
          copyText(recoveryCode(coop.campaignId, coop.recovery),
            "Código de recuperação copiado.");
        }
      }
      function recoverEntry(campaignId, recovery, invite, inviteExpiresAt) {
        setBusy(true);
        setStatus("Retomando campanha…", "");
        coop.token = null;
        withHealth(function () { return call("/campaigns/" + encodeURIComponent(campaignId) + "/recover",
          { noToken: true, body: { recovery: recovery } })
          .then(function (r) {
            setBusy(false);
            if (!r.ok) {
              return setStatus(r.error ||
                "Não foi possível retomar: credencial recusada ou campanha inexistente.", "err");
            }
            r.campaignId = campaignId;
            r.recovery = recovery;
            if (invite) { r.invite = invite; r.inviteExpiresAt = inviteExpiresAt; }
            coop.recoveryDraft = "";
            adoptSession(r);
            setStatus(sessionStarted()
              ? "Campanha retomada onde a dupla parou."
              : "Você voltou ao lobby da campanha.", "ok");
          }).catch(function () { setBusy(false); serverDown(); }); });
      }

      /* ---------- em jogo: chip da dupla + gaveta ---------- */
      var ui = { chip: null, drawer: null, quest: null };
      coop.cmdRegistry = [];
      function buildInGameUi() {
        if (ui.chip) return;
        ui.chip = document.createElement("button");
        ui.chip.type = "button";
        ui.chip.className = "coop-chip";
        ui.chip.hidden = true;
        ui.chip.setAttribute("aria-expanded", "false");
        ui.chip.addEventListener("click", function () {
          coop.drawerOpen = !coop.drawerOpen;
          renderCoopUi();
        });
        document.body.appendChild(ui.chip);
        ui.drawer = document.createElement("section");
        ui.drawer.className = "coop-drawer";
        ui.drawer.hidden = true;
        ui.drawer.setAttribute("aria-label", "Companheiros do Amanhecer");
        document.body.appendChild(ui.drawer);
        /*Banner da proposta de missão: FORA do #panel. Em retrato…*/
        ui.quest = document.createElement("section");
        ui.quest.className = "coop-quest-banner";
        ui.quest.hidden = true;
        ui.quest.setAttribute("aria-label", "Proposta de missão da dupla");
        document.body.appendChild(ui.quest);
        ui.quest.addEventListener("click", function (e) {
          var btn = e.target.closest ? e.target.closest("[data-coop]") : null;
          if (!btn || btn.disabled) return;
          coopDrawerAction(btn.dataset.coop, btn);
        });
        ui.drawer.addEventListener("click", function (e) {
          var btn = e.target.closest ? e.target.closest("[data-coop],[data-cmd-idx]") : null;
          if (!btn || btn.disabled) return;
          if (btn.dataset.cmdIdx !== undefined && btn.dataset.cmdIdx !== "") {
            var entry = coop.cmdRegistry[Number(btn.dataset.cmdIdx)];
            if (entry) runCampaignCommand(entry);
            return;
          }
          coopDrawerAction(btn.dataset.coop, btn);
        });
      }
      function presenceLabel(p) {
        if (!p) return "";
        if (p.connected === false) return "desconectado";
        if (p.presence === "menu") return "no menu";
        return "explorando";
      }
      function renderQuestBanner() {
        buildInGameUi();
        var qp = coop.inGame && joined() && coop.snapshot && coop.snapshot.world
          ? coop.snapshot.world.questProposal : null;
        ui.quest.hidden = !qp;
        if (!qp) { ui.quest._key = ""; return; }
        var key = qp.id + ":" + qp.proposedBy + ":" + coop.playerId + ":" +
          (coop.partner ? coop.partner.connected : "");
        if (ui.quest._key !== key) {
          ui.quest._key = key;
          ui.quest.innerHTML = questProposalHtml(coop.snapshot);
        }
      }
      function renderChipDrawer() {
        buildInGameUi();
        renderQuestBanner();
        /* r34: no menu/loja o chip sobrepunha o status do painel;
           a dupla já aparece no cabeçalho do painel. */
        var show = coop.inGame && joined() && S.mode !== "battle" &&
          S.mode !== "menu" && S.mode !== "shop" && !MENU_MODES[S.mode];
        ui.chip.hidden = !show;
        if (!show) { ui.drawer.hidden = true; return; }
        var p = coop.partner;
        var trav = coop.snapshot && coop.snapshot.world && coop.snapshot.world.travel;
        var qp = coop.snapshot && coop.snapshot.world && coop.snapshot.world.questProposal;
        var chipHtml = '<span class="coop-dot' +
          (p && p.connected === false ? " off" : "") + '"></span><span>◆ ' +
          esc(p ? p.name : "Companheiro") + '</span><span class="coop-chip-hp">' +
          (p ? "HP " + p.hp + "/" + p.maxHp + " · " + presenceLabel(p) : "aguardando") +
          (phase() === "paused" ? " · pausado" : "") +
          (qp ? " · ◆ missão" : "") +
          (trav ? " · travessia" : "") + "</span>";
        if (ui.chip._html !== chipHtml) { ui.chip._html = chipHtml; ui.chip.innerHTML = chipHtml; }
        ui.chip.setAttribute("aria-expanded", coop.drawerOpen ? "true" : "false");
        ui.drawer.hidden = !coop.drawerOpen;
        if (coop.drawerOpen) {
          var dk = coop.revision + ":" + coop.status.msg + ":" +
            (coop.snapshot && coop.snapshot.world && coop.snapshot.world.questProposal
              ? coop.snapshot.world.questProposal.id : "");
          if (ui.drawer._key !== dk) { ui.drawer._key = dk; renderDrawer(); }
        }
      }
      function cmdBtnHtml(label, type, payload, disabledReason, opts) {
        var idx = coop.cmdRegistry.length;
        var entry = { label: label, type: type, payload: payload || {} };
        if (opts && opts.confirmSell) entry.confirmSell = true;
        if (opts && opts.confirmDismantle) entry.confirmDismantle = true;
        if (opts && opts.confirmReforge) entry.confirmReforge = true;
        coop.cmdRegistry.push(entry);
        /* Ação que o servidor recusaria nasce desabilitada com o
           motivo no rótulo (r23): sem clique-para-erro. */
        return '<button class="coop-btn ghost" type="button" data-cmd-idx="' +
          idx + '"' + (disabledReason ? ' disabled aria-disabled="true"' : '') +
          '>' + esc(label + (disabledReason ? " · " + disabledReason : "")) + "</button>";
      }
      function bagName(id) {
        var c = typeof catalogItem === "function" ? catalogItem(id) : null;
        return c ? c.name : id;
      }
      function itemStatsLabel(it) {
        var parts = [];
        if (it.atk) parts.push("ATK +" + it.atk);
        if (it.def) parts.push("DEF +" + it.def);
        if (it.hp) parts.push("HP +" + it.hp);
        if (it.mp) parts.push("MP +" + it.mp);
        var rar = (typeof RARITIES !== "undefined" && RARITIES[it.rarity])
          ? RARITIES[it.rarity].name : "";
        return [rar, it.level ? "Nv " + it.level : "", parts.join(" ")]
          .filter(Boolean).join(" · ");
      }
      function runCampaignCommand(entry) {
        /* Descarte coop em dois toques (r75): 1º arma, 2º envia. */
        if (entry.type === "inventory.discard" &&
            coop.discardConfirmId !== entry.payload.itemId) {
          coop.discardConfirmId = entry.payload.itemId;
          setStatus("Toque de novo em Descartar para confirmar.", "ok");
          renderCoopUi();
          return;
        }
        coop.discardConfirmId = null;
        /* Venda raro+/equipado em dois toques (r86). */
        if (entry.type === "shop.sell" && entry.confirmSell &&
            coop.sellConfirmId !== entry.payload.itemId) {
          coop.sellConfirmId = entry.payload.itemId;
          setStatus("Toque de novo em Vender para confirmar.", "ok");
          renderCoopUi();
          return;
        }
        coop.sellConfirmId = null;
        if (entry.type === "inventory.dismantle" && entry.confirmDismantle &&
            coop.dismantleConfirmId !== entry.payload.itemId) {
          coop.dismantleConfirmId = entry.payload.itemId;
          setStatus("Toque de novo em Desmontar para confirmar.", "ok");
          renderCoopUi();
          return;
        }
        coop.dismantleConfirmId = null;
        if (entry.type === "inventory.reforgeLevel" && entry.confirmReforge &&
            coop.reforgeConfirmId !== entry.payload.itemId) {
          coop.reforgeConfirmId = entry.payload.itemId;
          setStatus("Toque de novo em Reforjar nível para confirmar.", "ok");
          renderCoopUi();
          return;
        }
        coop.reforgeConfirmId = null;
        command(entry.type, entry.payload).then(function (r) {
          setStatus(r.ok ? entry.label + " ✓" : (r.error || "Recusado pelo servidor."),
            r.ok ? "ok" : "err");
          renderCoopUi();
        }).catch(serverDown);
      }
      function campaignListHtml(snap, mine) {
        if (!mine || phase() !== "active") return "";
        coop.cmdRegistry = [];
        var world = snap.world || {};
        var camp = snap.campaign || {};
        var html = "<h3>Campanha</h3><p class=\"coop-note\">Você: Nível " + mine.level +
          " · " + fmtNum(mine.gold) + " de ouro · " + esc(classLabel(mine)) +
          (world.dayPhase ? " · " + esc(world.dayPhase) : "") +
          (world.ngPlusTier ? " · NG+" + world.ngPlusTier : "") + "</p>" +
          '<div class="coop-list">';
        /* Loja/bolsa/equipamentos coop no nível de leitura da solo
           (r23): nomes do catálogo (nunca id cru), efeito/stats,
           raridade e ação inválida desabilitada com o motivo. */
        var shops = camp.shops || {};
        html += '<p class="coop-note"><b>Loja</b> · ' + fmtNum(mine.gold) + ' de ouro</p>';
        /* r33: o servidor exige proximidade do lojista; a UI
           desabilita com o motivo em vez de clique-para-erro. */
        function nearShop(shopId) {
          var list = shopId === "borin" ? NPCS : shopId === "ivo" ? FAROL_NPCS : COSTA_NPCS;
          var npc = null;
          for (var i = 0; i < list.length; i++) if (list[i].id === shopId) npc = list[i];
          if (!npc) return false;
          var regionOk = shopId === "borin" ? S.mapId === "vila" : shopId === "ivo" ? S.mapId === FAROL_MAP_ID : S.mapId === COSTA_MAP_ID;
          return regionOk && Math.abs(S.px - npc.x) + Math.abs(S.py - npc.y) <= 1;
        }
        [["borin", "Borin"], ["tomas", "Tomas"], ["ivo", "Ivo"]].forEach(function (sh) {
          (shops[sh[0]] || []).forEach(function (o) {
            var owned = o.unique && mine[o.unique];
            html += cmdBtnHtml("Comprar " + o.name + " — " + fmtNum(o.price) + " de ouro · " + sh[1] +
              (o.desc ? " · " + o.desc : ""),
              "shop.buy", { shopId: sh[0], itemId: o.id },
              owned ? "já comprado" : !nearShop(sh[0]) ? "longe do " + sh[1]
                : mine.gold < o.price ? "faltam " + fmtNum(o.price - mine.gold) + " de ouro" : null);
          });
        });
        var bag = mine.bag || {};
        var bagIds = Object.keys(bag).filter(function (id) { return bag[id] > 0; });
        if (bagIds.length) html += '<p class="coop-note"><b>Bolsa</b></p>';
        bagIds.forEach(function (id) {
          if (camp.sell && camp.sell[id])
            html += cmdBtnHtml("Vender " + bagName(id) + " ×" + bag[id] +
              " — " + fmtNum(camp.sell[id]) + " de ouro · Tomas",
              "shop.sell", { shopId: "tomas", itemId: id },
              nearShop("tomas") ? null : "longe do Tomas");
          if (["tonico_salino", "infusao_da_mare", "balsamo_da_mina"].indexOf(id) >= 0) {
            html += cmdBtnHtml("Usar " + bagName(id) + " ×" + bag[id],
              "inventory.use", { itemId: id });
            var regPrice = { tonico_salino: 4, infusao_da_mare: 6, balsamo_da_mina: 9 }[id];
            var regShop = nearShop("borin") ? "borin" : nearShop("tomas") ? "tomas" : null;
            html += cmdBtnHtml("Vender " + bagName(id) + " ×" + bag[id] +
              " — " + fmtNum(regPrice) + " de ouro",
              "shop.sell", { shopId: regShop || "borin", itemId: id },
              regShop ? null : "longe de um lojista");
          }
        });
        /* Vender consumíveis (r86): metade do preço, perto de um
           lojista; o servidor valida proximidade e saldo. */
        var sellShop = nearShop("borin") ? "borin" : nearShop("tomas") ? "tomas" : null;
        [["pocao", "Poção", mine.potions, 7], ["pocao_maior", "Poção Maior", mine.potionsMaior || 0, 12], ["essencia", "Essência", mine.essences, 6],
         ["elixir", "Elixir", mine.elixirs, 13]].forEach(function (u) {
          if (u[2] > 0)
            html += cmdBtnHtml("Vender " + u[1] + " ×" + u[2] + " — " + fmtNum(u[3]) + " de ouro",
              "shop.sell", { shopId: sellShop || "borin", itemId: u[0] },
              sellShop ? null : "longe de um lojista");
        });
        [["pocao", "Poção", mine.potions, mine.hp >= mine.maxHp ? "HP cheio" : null],
         ["pocao_maior", "Poção Maior", mine.potionsMaior || 0, mine.hp >= mine.maxHp ? "HP cheio" : null],
         ["essencia", "Essência", mine.essences, mine.mp >= mine.maxMp ? "MP cheio" : null],
         ["elixir", "Elixir", mine.elixirs, null]].forEach(function (u) {
          html += cmdBtnHtml("Usar " + u[1] + " ×" + u[2], "inventory.use",
            { itemId: u[0] }, u[2] <= 0 ? "nenhum" : u[3]);
        });
        if ((mine.inventory || []).length)
          html += '<p class="coop-note"><b>Equipamentos</b> · ' +
            (mine.fragments || 0) + ' fragmentos</p>';
        /* r75 (L3-9): ordenado por raridade/nível e rótulo com
           raridade+nível — duplicata distinguível sem abrir nada. */
        (mine.inventory || []).slice().sort(function (a, b) {
          return (b.rarity - a.rarity) || ((b.level || 0) - (a.level || 0));
        }).forEach(function (it) {
          var equipped = mine.equipped && mine.equipped[it.slot] === it.id;
          var stats = itemStatsLabel(it);
          var rarNome = ["Comum", "Incomum", "Raro", "Épico", "Lendário", "Mítico"][it.rarity] || "";
          var eqIt = !equipped && mine.equipped
            ? (mine.inventory || []).find(function (x) { return x.id === mine.equipped[it.slot]; })
            : null;
          var cmp = "";
          if (eqIt) {
            var diffs = [];
            [["atk", "ATK"], ["def", "DEF"], ["hp", "HP"], ["mp", "MP"]].forEach(function (pr) {
              var d = (it[pr[0]] || 0) - (eqIt[pr[0]] || 0);
              if (d) diffs.push(pr[1] + " " + (d > 0 ? "▲+" + d : "▼" + d));
            });
            cmp = " · vs equipado: " + (diffs.length ? diffs.join(" ") : "iguais");
          }
          html += cmdBtnHtml((equipped ? "Desequipar " : "Equipar ") + it.name +
            " · " + rarNome + " Nv " + (it.level || 1) +
            (stats ? " (" + stats + ")" : "") + cmp,
            equipped ? "inventory.unequip" : "inventory.equip",
            equipped ? { slot: it.slot } : { itemId: it.id });
          var lua = !!(it.luaOrigem || it.luaArte);
          html += cmdBtnHtml("Reforjar " + it.name + " (3 fragmentos · nunca piora no coop)", // leva201 regra real
            "inventory.reroll", { itemId: it.id },
            lua ? "peça da Lua" : (mine.fragments || 0) < 3 ? "faltam " + (3 - (mine.fragments || 0)) + " fragmentos" : null);
          var reforgeCost = (lua || it.catalogId || (it.level || 1) >= mine.level)
            ? null : Math.max(2, mine.level - (it.level || 1));
          html += cmdBtnHtml((coop.reforgeConfirmId === it.id
              ? "CONFIRMAR reforja de nível de " : "Reforjar nível " +
                (it.level || 1) + "→" + mine.level + ": ") + it.name +
              (reforgeCost ? " (" + reforgeCost + " fragmentos)" : ""),
            "inventory.reforgeLevel", { itemId: it.id },
            lua ? "peça da Lua" : it.catalogId ? "presente da cerimônia" :
              reforgeCost === null ? "já no seu nível" :
              (mine.fragments || 0) < reforgeCost ? "faltam " + (reforgeCost - (mine.fragments || 0)) + " fragmentos" : null,
            { confirmReforge: true });
          html += cmdBtnHtml("Raridade+ " + it.name + " (10 fragmentos)",
            "inventory.upgradeRarity", { itemId: it.id },
            lua ? "peça da Lua" : it.rarity >= 4 ? "já é Lendário" :
              (mine.fragments || 0) < 10 ? "faltam " + (10 - (mine.fragments || 0)) + " fragmentos" : null);
          var reforcoMat = (typeof MINAS_EQUIPMENT !== "undefined" && MINAS_EQUIPMENT.indexOf(it.catalogId) >= 0)
            ? "minerio_das_minas" : "fibra_costeira"; // leva183 material nomeado
          html += cmdBtnHtml("Reforço do Borin: " + it.name + " (1 " + bagName(reforcoMat) + ")",
            "inventory.borinUpgrade", { itemId: it.id },
            !mine.classChosen ? "após a cerimônia" :
              (it.grade || 0) >= 1 ? "já reforçado" :
              !nearShop("borin") ? "longe do Borin" :
              ((mine.bag || {})[reforcoMat] || 0) < 1 ? "falta 1 " + bagName(reforcoMat) : null);
          html += cmdBtnHtml((it.locked ? "Destravar " : "Travar ") + it.name +
            " · " + rarNome + (it.locked ? " (travado)" : ""),
            "inventory.lock", { itemId: it.id });
          html += cmdBtnHtml((coop.discardConfirmId === it.id
              ? "CONFIRMAR descarte de " : "Descartar ") + it.name + " · " + rarNome,
            "inventory.discard", { itemId: it.id },
            it.locked ? "item travado" : equipped ? "desequipe antes" : null);
          /* Vender equipamento (r86): preço round((3+nv)×mult²),
             igual ao solo/servidor; kit da cerimônia fora. */
          if (!(it.catalogId && typeof KIT_ITEMS !== "undefined" && KIT_ITEMS[it.catalogId])) {
            var sellMult = [1, 1.2, 1.4, 1.7, 2, 2.4][it.rarity] || 1;
            var sellPrice = Math.min(30, Math.max(1, Math.round((3 + (it.level || 1)) * sellMult * sellMult))); // leva198 teto catálogo
            var eqShop = nearShop("borin") ? "borin" : nearShop("tomas") ? "tomas" : null;
            html += cmdBtnHtml((coop.sellConfirmId === it.id
                ? "CONFIRMAR venda de " : "Vender ") + it.name + " · " + rarNome +
              " — " + fmtNum(sellPrice) + " de ouro",
              "shop.sell", { shopId: eqShop || "borin", itemId: it.id },
              eqShop ? null : "longe de um lojista",
              { confirmSell: it.rarity >= 2 || equipped });
            var frag = [1, 1, 2, 3, 5, 8][Math.min(5, it.rarity || 0)];
            html += cmdBtnHtml((coop.dismantleConfirmId === it.id
                ? "CONFIRMAR desmonte de " : "Desmontar na forja: ") + it.name +
              " · " + rarNome + " — +" + frag + " fragmentos",
              "inventory.dismantle", { itemId: it.id },
              nearShop("borin") ? null : "longe do Borin",
              { confirmDismantle: it.rarity >= 4 || equipped });
          }
        });
        if (nearShop("borin")) FORGE_RECIPES.forEach(function (r) { // r176 + leva183 preço/faltam
          var preco = (typeof forgeRecipeGold === "function") ? forgeRecipeGold(r) : r.gold;
          var faltaMat = null;
          Object.keys(r.mats).forEach(function (m) {
            var tem = (mine.bag || {})[m] || 0;
            if (!faltaMat && tem < r.mats[m]) faltaMat = "faltam " + (r.mats[m] - tem) + " " + bagName(m);
          });
          html += cmdBtnHtml("Forjar receita: " + catalogName(r.result) + " — " + r.desc +
            " · " + preco + " de ouro",
            "inventory.craftRecipe", { recipeId: r.id },
            faltaMat || (mine.gold < preco ? "faltam " + (preco - mine.gold) + " de ouro" : null));
        });
        if (mine.talentPts > 0)
          (camp.talents || []).forEach(function (t) {
            html += cmdBtnHtml("Talento: " + t.name + " (" +
              ((mine.talents || {})[t.id] || 0) + "/3)",
              "talent.spend", { talentId: t.id });
          });
        if (mine.pendingLoot)
          html += cmdBtnHtml("Resgatar item guardado: " + bagName(mine.pendingLoot),
            "loot.claim", {});
        html += cmdBtnHtml("Aperto (Cap. II, 42s): " +
          (mine.desafioAperto ? "ligado" : "desligado"),
          "campaign.aperto", { enabled: !mine.desafioAperto });
        var pending = world.ngPlusPending;
        if (pending && (pending.confirmations || []).indexOf(coop.playerId) < 0)
          html += cmdBtnHtml(pending.action === "restore"
            ? "Confirmar restauração"
            : "Confirmar NG+ (a dupla confirma)", "ngplus.confirm", {});
        else if (!pending) {
          html += cmdBtnHtml("Pedir NG+ (a dupla confirma)", "ngplus.request", {});
          if (snap.checkpoint && snap.checkpoint.available)
            html += cmdBtnHtml("Restaurar ponto de retorno (a dupla confirma)",
              "ngplus.restore", {});
        }
        html += "</div>";
        if (camp.ngPlusBlockers && camp.ngPlusBlockers.length)
          html += '<p class="coop-note">NG+: ' +
            esc(camp.ngPlusBlockers.join("; ")) + "</p>";
        return html;
      }
      function travelHtml(snap) {
        var world = snap.world || {};
        var trav = world.travel;
        var html = "";
        if (trav) {
          var to = trav.to || trav.region || trav.destination || "";
          var by = trav.requestedBy || trav.by || trav.requesterId || null;
          html += '<p class="coop-note">' + (by && by === coop.playerId
            ? "Travessia para " + esc(REGION_LABEL[to] || to) +
              ": aguardando o companheiro confirmar."
            : "O companheiro quer viajar para " + esc(REGION_LABEL[to] || to) + ".") +
            "</p>";
          if (!(by && by === coop.playerId))
            html += '<div class="coop-actions"><button class="coop-btn" type="button" ' +
              'data-coop="travel-confirm">Viajar juntos</button></div>';
        }
        if (phase() === "active") {
          html += '<div class="coop-field"><label for="coopTravelSel">Viajar (perto do portal da rota)</label>' +
            '<select class="coop-input" id="coopTravelSel">' +
            TRAVEL_OPTIONS.map(function (r) {
              return '<option value="' + r + '">' + esc(REGION_LABEL[r]) + "</option>";
            }).join("") + "</select></div>" +
            '<div class="coop-actions">' +
            '<button class="coop-btn ghost" type="button" data-coop="travel-request">Pedir travessia</button>' +
            '<button class="coop-btn ghost" type="button" data-coop="ping">Ping aqui ◆</button></div>';
        }
        return html;
      }
      function dialogueKey(d) {
        return d ? d.npcId + ":" + (d.revision || 0) + ":" + (d.stage || "") : "";
      }
      function myDialogue(snap) {
        var w = (snap || coop.snapshot || {}).world || {};
        var d = (w.dialogues && w.dialogues[coop.playerId]) ||
          (w.dialogue && w.dialogue.startedBy === coop.playerId ? w.dialogue : null);
        if (!d) { coop.dismissedDialogue = null; return null; }
        // FECHAR já clicado: este diálogo exato não reabre por
        // snapshot atrasado/recusa silenciosa; um diálogo NOVO
        // (outra revisão) aparece normalmente.
        if (coop.dismissedDialogue && coop.dismissedDialogue === dialogueKey(d))
          return null;
        return d;
      }
      function dialogueHtml(snap) {
        var dlg = myDialogue(snap);
        if (!dlg) return "";
        var html = "<h3>" + esc(dlg.name || "Diálogo") + "</h3>";
        (dlg.lines || []).forEach(function (ln) {
          html += '<p class="coop-note"><b>' + esc(ln.who || "") + "</b> " +
            esc(ln.text || ln) + "</p>";
        });
        html += '<div class="coop-actions">' + (dlg.choices || []).map(function (ch) {
          return '<button class="coop-btn" type="button" data-coop="dialogue-choice" ' +
            'data-choice="' + esc(ch.id) + '">' + esc(ch.label || ch.id) + "</button>";
        }).join("") +
          '<button class="coop-btn ghost" type="button" data-coop="dialogue-close">Fechar</button></div>';
        return html;
      }
      function renderDrawer() {
        var snap = coop.snapshot || {};
        var mine = me(), p = coop.partner;
        var arm = coop.forgetArm === coop.campaignId;
        ui.drawer.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          "<h3>Companheiros do Amanhecer</h3>" +
          '<button class="coop-btn ghost small" type="button" data-coop="close-drawer">Fechar</button></div>' +
          '<p class="coop-note">' + esc(PHASE_LABEL[phase()] || phase() || "") +
          (snap.world && snap.world.region
            ? " · " + esc(REGION_LABEL[snap.world.region] || snap.world.region) : "") +
          "</p>" +
          (p
            ? '<p class="coop-note"><b>' + esc(p.name) + "</b> · " + esc(classLabel(p)) +
              " · Nível " + (p.level || 1) + "<br>HP " + p.hp + "/" + p.maxHp +
              " · MP " + p.mp + "/" + p.maxMp + " · " + esc(presenceLabel(p)) + "</p>"
            : '<p class="coop-note">Aguardando o companheiro.</p>') +
          '<p class="coop-status" role="status"></p>' +
          dialogueHtml(snap) +
          questProposalHtml(snap) +
          travelHtml(snap) +
          campaignListHtml(snap, mine) +
          recoveryCardHtml() +
          '<div class="coop-actions">' +
          '<button class="coop-btn ghost" type="button" data-coop="leave">Sair</button>' +
          (arm
            ? '<button class="coop-btn danger" type="button" data-coop="forget-confirm">Esquecer mesmo</button>' +
              '<button class="coop-btn ghost" type="button" data-coop="forget-cancel">Cancelar</button>'
            : '<button class="coop-btn ghost" type="button" data-coop="forget">Esquecer credencial</button>') +
          "</div>";
        renderStatus();
      }
      function coopDrawerAction(act, btnEl) {
        if (act === "ping") {
          command("explore.ping", { x: S.px, y: S.py }).then(function (r) {
            if (r.ok) {
              coop.localPing = { x: S.px, y: S.py, at: Date.now() };
              setStatus("Ping enviado ao companheiro.", "ok");
            } else if (r.error) setStatus(r.error, "err");
          }).catch(serverDown);
        } else if (act === "travel-request") {
          var sel = document.getElementById("coopTravelSel");
          var to = sel ? sel.value : "vila";
          command("travel.request", { to: to }).then(function (r) {
            setStatus(r.ok ? "Travessia pedida: " + (REGION_LABEL[to] || to) +
              " — aguardando confirmação." : (r.error || "Travessia recusada."),
              r.ok ? "ok" : "err");
          }).catch(serverDown);
        } else if (act === "travel-confirm") {
          command("travel.confirm", {}).then(function (r) {
            setStatus(r.ok ? "Travessia confirmada." : (r.error || "Confirmação recusada."),
              r.ok ? "ok" : "err");
          }).catch(serverDown);
        } else if (act === "quest-accept" || act === "quest-refuse") {
          var qp2 = coop.snapshot && coop.snapshot.world && coop.snapshot.world.questProposal;
          if (qp2) command("quest.respond", { proposalId: qp2.id, accept: act === "quest-accept" })
            .then(function (r) { if (!r.ok && r.error) setStatus(r.error, "err"); })
            .catch(serverDown);
        } else if (act === "quest-cancel") {
          command("quest.cancel", {}).then(function (r) {
            if (!r.ok && r.error) setStatus(r.error, "err");
          }).catch(serverDown);
        } else if (act === "dialogue-close") {
          // Fecha na tela já, sem esperar o RTT: o servidor confirma
          // em seguida (dialogue.close é isento de revisão/presença).
          coop.dismissedDialogue = dialogueKey(myDialogue());
          if (S.mode === "dialog") S.mode = "explore";
          coop.lastPanelKey = ""; renderPanel(); renderCoopUi();
          command("dialogue.close", {}).then(function (r) {
            if (!r.ok && r.error) setStatus(r.error, "err");
          }).catch(serverDown);
        } else if (act === "dialogue-choice") {
          var btn = btnEl;
          var dlg = myDialogue();
          command("npc.interact", { npcId: dlg.npcId,
            choice: btn && btn.dataset ? btn.dataset.choice : undefined })
            .then(function (r) {
              if (!r.ok && r.error) setStatus(r.error, "err");
            }).catch(serverDown);
        } else if (act === "forget") {
          coop.forgetArm = coop.campaignId; renderCoopUi();
        } else if (act === "forget-cancel") {
          coop.forgetArm = null; renderCoopUi();
        } else if (act === "forget-confirm") {
          forgetIdentity(coop.campaignId);
        } else {
          coopAction(act, coop.campaignId);
        }
      }
      function renderCoopUi() {
        if (!coop.inGame) renderTitle();
        renderChipDrawer();
        if (coop.inGame) {
          var key = panelKey();
          if (key !== coop.lastPanelKey) {
            coop.lastPanelKey = key;
            renderPanel();
          }
        }
      }
      function questProposalHtml(snap) {
        var qp = snap && snap.world && snap.world.questProposal;
        if (!qp) return "";
        if (qp.proposedBy === coop.playerId) {
          var partner = partnerOf(snap);
          var waiting = partner && partner.connected === false
            ? ' — companheiro desconectado; a proposta fica guardada até ele voltar. '
            : ' — aguardando seu companheiro aceitar de onde estiver. ';
          return '<div class="log">◆ Missão proposta: <b>' + esc(qp.name) +
            '</b>' + waiting +
            '<button class="act-btn alt" type="button" data-coop="quest-cancel">Cancelar proposta</button></div>';
        }
        return '<div class="log">◆ <b>' + esc(qp.proposedByName || "Companheiro") +
          '</b> propôs: <b>' + esc(qp.name) + '</b> — ' + esc(qp.objective || "") +
          '<div class="actions dialog-actions">' +
          '<button class="act-btn gold" type="button" data-coop="quest-accept">Aceitar missão</button>' +
          '<button class="act-btn alt" type="button" data-coop="quest-refuse">Recusar</button></div></div>';
      }
      function panelKey() {
        var snap = coop.snapshot || {};
        var world = snap.world || {};
        var qpId = world.questProposal ? world.questProposal.id : "";
        if (S.mode === "battle" || currentBattle() || coop.present)
          return "battle:" + coop.revision + ":" + qpId + ":" +
            (coop.present ? "present" : "") + ":" + coop.battleTab + ":" +
            (coop.battleSel ? coop.battleSel.action + (coop.battleSel.skill || "") : "");
        if (myDialogue(snap)) return "dialogue:" + coop.revision + ":" + qpId;
        if (MENU_MODES[S.mode] || S.mode === "dialog" || S.mode === "shop")
          return "menu:" + S.mode + ":" + coop.revision + ":" + qpId;
        return "explore:" + phase() + ":" + coop.status.msg + ":" +
          (postBattleCard ? "postcard:" : "") +
          (world.questProposal ? world.questProposal.id : "") + ":" +
          (world.travel ? "travel" + coop.revision : "") + ":" +
          (coop.partner ? coop.partner.hp + "/" + coop.partner.connected : "");
      }

      /* ---------- painel: coop assume batalha/diálogo/menu/exploração ----------
         Sem sessão, cai no renderPanel solo intacto. Com sessão, o
         painel nunca oferece ações solo (save, bolsa local, loja
         local): tudo é comando autoritativo do servidor. */
      var soloRenderPanel = renderPanel;
      renderPanel = function () {
        if (!joined() || !coop.inGame) {
          panel.classList.remove("coop-panel");
          return soloRenderPanel();
        }
        panel.classList.add("coop-panel");
        syncLayout();
        if (currentBattle() || coop.present || S.mode === "battle") {
          renderBattlePanel();
          return;
        }
        var snap = coop.snapshot || {};
        var world = snap.world || {};
        var myDlg = myDialogue(snap);
        if (myDlg) {
          panel.innerHTML = '<div class="speaker">◆ ' +
            esc(myDlg.name || "Diálogo") + "</div>" +
            (myDlg.lines || []).map(function (ln) {
              return '<div class="log"><b>' + esc(ln.who || "") + "</b> " +
                esc(ln.text || ln) + "</div>";
            }).join("") +
            '<div class="actions dialog-actions">' +
            (myDlg.choices || []).map(function (ch) {
              return '<button class="act-btn gold" type="button" data-coop-panel="choice" ' +
                'data-choice="' + esc(ch.id) + '">' + esc(ch.label || ch.id) + "</button>";
            }).join("") +
            '<button class="act-btn alt" type="button" data-coop-panel="dialogue-close">Fechar</button></div>' +
            '<p class="coop-status" role="status"></p>';
          renderStatus();
          return;
        }
        if (MENU_MODES[S.mode] || S.mode === "shop" || S.mode === "dialog") {
          coop.cmdRegistry = [];
          panel.innerHTML = '<div class="speaker">◆ COMPANHEIROS DO AMANHECER</div>' +
            '<p class="coop-note">' + esc(PHASE_LABEL[phase()] || "") +
            (coop.partner ? " · com " + esc(coop.partner.name) +
              " (HP " + coop.partner.hp + "/" + coop.partner.maxHp + ", " +
              esc(presenceLabel(coop.partner)) + ")" : "") + "</p>" +
            '<p class="coop-status" role="status"></p>' +
            travelHtml(snap) +
            '<div class="coop-list">' +
            campaignListHtml(snap, me()).replace(/^<h3>Campanha<\/h3>/, "") +
            "</div>" +
            recoveryCardHtml() +
            '<div class="actions dialog-actions">' +
            '<button class="act-btn gold" type="button" data-coop-panel="close-menu">Voltar ao mundo</button>' +
            '<button class="act-btn alt" type="button" data-coop-panel="leave">Sair da dupla</button>' +
            "</div>";
          renderStatus();
          return;
        }
        /* exploração coop */
        var mine = me();
        panel.innerHTML = postBattleCardHtml() +
          '<div class="log">' + esc(coop.status.msg ||
            (phase() === "paused"
              ? "Pausado: aguardando o companheiro reconectar."
              : "Explorando " + (REGION_LABEL[world.region] || world.region || "") +
                (coop.partner ? " com " + coop.partner.name + "." : "."))) + "</div>" +
          travelHtml(snap) +
          '<p class="coop-status" role="status"></p>' +
          '<div class="actions explore-actions">' +
          '<button class="act-btn alt" type="button" data-coop-panel="use" data-item="pocao"' +
          (!mine || mine.potions <= 0 || mine.hp >= mine.maxHp ? " disabled" : "") +
          ">Poção ×" + (mine ? mine.potions : 0) + "</button>" +
          '<button class="act-btn alt" type="button" data-coop-panel="use" data-item="essencia"' +
          (!mine || mine.essences <= 0 || mine.mp >= mine.maxMp ? " disabled" : "") +
          ">Essência ×" + (mine ? mine.essences : 0) + "</button>" +
          '<button class="act-btn alt" type="button" data-coop-panel="ping">Ping ◆</button>' +
          "</div>";
        fillPostCardDrops();
      };
      panel.addEventListener("click", function (e) {
        if (!joined() || !coop.inGame) return;
        var cmdBtn = e.target.closest ? e.target.closest("[data-cmd-idx]") : null;
        if (cmdBtn && panel.contains(cmdBtn)) {
          var entry = coop.cmdRegistry[Number(cmdBtn.dataset.cmdIdx)];
          if (entry) runCampaignCommand(entry);
          return;
        }
        var btn = e.target.closest ? e.target.closest("[data-coop-panel],[data-coop]") : null;
        if (!btn || btn.disabled || !panel.contains(btn)) return;
        var act = btn.dataset.coopPanel || btn.dataset.coop;
        if (act === "choice") {
          var dlg = myDialogue();
          command("npc.interact", { npcId: dlg.npcId, choice: btn.dataset.choice })
            .then(function (r) {
              if (!r.ok && r.error) setStatus(r.error, "err");
            }).catch(serverDown);
        } else if (act === "quest-accept" || act === "quest-refuse") {
          var qp = coop.snapshot && coop.snapshot.world && coop.snapshot.world.questProposal;
          if (qp) command("quest.respond", { proposalId: qp.id, accept: act === "quest-accept" })
            .then(function (r) { if (!r.ok && r.error) setStatus(r.error, "err"); })
            .catch(serverDown);
        } else if (act === "quest-cancel") {
          command("quest.cancel", {}).then(function (r) {
            if (!r.ok && r.error) setStatus(r.error, "err");
          }).catch(serverDown);
        } else if (act === "dialogue-close") {
          coopDrawerAction("dialogue-close");
        } else if (act === "close-menu") {
          S.mode = "explore";
          coop.lastPanelKey = "";
          renderPanel();
        } else if (act === "use") {
          command("inventory.use", { itemId: btn.dataset.item }).then(function (r) {
            setStatus(r.ok ? "Consumível usado." : (r.error || "Recusado."),
              r.ok ? "ok" : "err");
          }).catch(serverDown);
        } else if (act === "ping" || act === "travel-request" || act === "travel-confirm") {
          coopDrawerAction(act);
        } else {
          coopAction(act, coop.campaignId);
        }
      });
      var soloAdvanceDialog = advanceDialog;
      advanceDialog = function (source) {
        if (joined() && coop.inGame) return; // diálogo coop é por escolha no painel
        return soloAdvanceDialog(source);
      };
      var soloSkipPresentation = skipPresentation;
      skipPresentation = function () {
        if (coop.present) { finishPresentation(); return; }
        return soloSkipPresentation();
      };

      /*---------- batalha cooperativa na arena Canvas real -----…*/
      function currentBattle() {
        if (coop.present) return coop.present.battle;
        var enc = coop.snapshot && coop.snapshot.world && coop.snapshot.world.encounter;
        return enc && enc.battle ? enc.battle : null;
      }
      function battleMine(b) { return b && b.players ? b.players[coop.playerId] : null; }
      function battlePartner(b) {
        if (!b || !b.players) return null;
        for (var id in b.players) if (id !== coop.playerId) return b.players[id];
        return null;
      }
      function foeSpriteOf(foe) {
        if (ENEMIES[foe.key])
          return { name: foe.name || ENEMIES[foe.key].name,
            sprite: ENEMIES[foe.key].sprite, pal: ENEMIES[foe.key].pal,
            def: foe.def || 0 };
        var base = tier2ById(foe.key);
        return { name: foe.name || (base && base.name) || foe.key,
          sprite: TIER2_SPRITES[foe.key] ? TIER2_SPRITES[foe.key]() : GOBLIN,
          pal: TIER2_PALS[foe.key] || null, def: foe.def || 0 };
      }
      function arenaFoe(foe, mine, prev) {
        var intent = null;
        if (foe.intent && foe.hp > 0) {
          intent = {
            type: foe.intent.type === "carga" ? "heavy" : foe.intent.type,
            label: foe.intent.label || null, extra: foe.intent.extra || null, bruto: foe.intent.bruto,
            targetId: foe.intent.targetId,
            carga: foe.intent.charge ? {
              nomeAtaque: foe.intent.charge.name,
              restante: foe.intent.charge.remaining,
              total: (foe.intent.charge.locks || []).length || 1
            } : null
          };
        }
        return {
          _coopFoeId: foe.id, key: foe.key, enemy: foeSpriteOf(foe),
          hp: foe.hp, maxHp: foe.maxHp, atk: foe.atk, elite: !!foe.elite,
          isBoss: !!foe.boss, chapter: foe.chapter || 1,
          distance: mine && mine.distances ? (mine.distances[foe.id] || 0) : 0,
          intent: intent, efeitos: foe.efeitos || {},
          efeitosOrdem: foe.efeitosOrdem || [],
          _dispHp: prev && prev._dispHp !== undefined ? prev._dispHp : foe.hp,
          _deathAt: prev ? prev._deathAt : 0, _deathFxDone: prev ? prev._deathFxDone : false,
          eSquashT: 0, eSquashMax: 8
        };
      }
      function syncBattleState() {
        var b = currentBattle();
        var world = coop.snapshot && coop.snapshot.world;
        if (!b) {
          if (S.battle && S.battle._coop) {
            S.battle = null;
            if (S.mode === "battle") S.mode = "explore";
            coop.battleSel = null;
            coop.lastPanelKey = "";
          }
          if (coop.inGame && world) {
            if (myDialogue() && S.mode === "explore") S.mode = "dialog";
            else if (!myDialogue() && S.mode === "dialog") S.mode = "explore";
          }
          return;
        }
        var mine = battleMine(b);
        if (!mine) return;
        var alive = b.foes.filter(function (f) { return f.hp > 0; });
        if (!coop.battleTargetId ||
            !alive.some(function (f) { return f.id === coop.battleTargetId; }))
          coop.battleTargetId = alive.length ? alive[0].id : null;
        var prevArena = S.battle && S.battle._coop ? S.battle : null;
        var prevById = {};
        if (prevArena) {
          prevById[prevArena._coopFoeId] = prevArena;
          (prevArena.allies || []).forEach(function (a) { prevById[a._coopFoeId] = a; });
        }
        var mainFoe = b.foes[0];
        if (mainFoe.hp <= 0 && alive.length) mainFoe = alive[0];
        var arena = arenaFoe(mainFoe, mine, prevById[mainFoe.id]);
        arena._coop = true;
        arena.coopBattle = b;
        arena.allies = b.foes.filter(function (f) { return f !== mainFoe; })
          .map(function (f) { return arenaFoe(f, mine, prevById[f.id]); });
        var ordered = [arena].concat(arena.allies);
        arena.targetIdx = Math.max(0, ordered.findIndex(function (f) {
          return f._coopFoeId === coop.battleTargetId;
        }));
        ordered.forEach(function (f) {
          var pv = prevById[f._coopFoeId];
          if (pv && pv.hp > 0 && f.hp <= 0 && !f._deathFxDone &&
              typeof deathFx === "function")
            deathFx(f.key, f === arena ? 240 : 352 + (f.distance || 0) * 30, 206, f);
        });
        arena.busy = !!coop.present;
        arena.turn = b.round;
        arena.heroStatus = mine.heroStatus || { efeitos: {}, efeitosOrdem: [] };
        arena.stance = mine.stance || 0;
        arena.heroDefending = !!(mine.defending ||
          (mine.choice && (mine.choice.action === "defend" ||
            mine.choice.action === "protect")));
        arena.flash = 0; arena.pFlash = 0; arena.spark = 0;
        arena.pLunge = prevArena ? prevArena.pLunge || 0 : 0;
        arena.eLunge = 0; arena.pLungeT = prevArena ? prevArena.pLungeT || 0 : 0;
        arena.eLungeT = 0; arena.eSquashT = 0; arena.eSquashMax = 8;
        arena.pSquashT = 0; arena.pSquashMax = 7;
        arena.slashT = 0; arena.stormT = 0; arena.healT = 0; arena.shieldT = 0;
        arena.log = b.log || [];
        arena.activeWeaponId = mine.activeWeaponId;
        S.battle = arena;
        if (coop.inGame) {
          S.mode = "battle";
          S.hp = mine.hp; S.maxHp = mine.maxHp;
          S.mp = mine.mp; S.maxMp = mine.maxMp;
          updateHUD();
        }
      }
      function startPresentation(events, snap) {
        var prevBattle = currentBattle();
        if (!prevBattle) { applySnapshot(snap); return; }
        var outcome = null;
        events.forEach(function (e) {
          if (e.type === "battle.won") outcome = "won";
          if (e.type === "battle.lost") outcome = "lost";
          if (e.type === "battle.fled") outcome = "fled";
          if (e.type === "battle.settled" && e.outcome) outcome = e.outcome;
        });
        var sigCount = events.filter(function (e) {
          return ["duo", "protect", "rescue", "damage", "heal"].indexOf(e.type) >= 0;
        }).length;
        var dur = prefReduceMotion ? 600
          : Math.min(2800, 1100 + sigCount * 350 + (outcome ? 700 : 0));
        /* Assinatura PixelFX da Lua no coop: derivada dos eventos
           já sincronizados, nenhum dado novo no protocolo. */
        var luaFoe = (prevBattle.foes || [])[0];
        if (luaFoe && ["vigia_carmesim", "tecela_carmesim", "golem_sangue"].indexOf(luaFoe.key) >= 0 &&
            events.some(function (e) { return e.type === "damage" && e.actorId === luaFoe.id; })) {
          var luaHeavy = luaFoe.intent && luaFoe.intent.type === "heavy";
          if (luaFoe.key === "vigia_carmesim" && luaHeavy)
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("beam", 240, 102, "battle", 72, 216);
          else if (luaFoe.key === "golem_sangue" && luaHeavy)
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("slam", 72, 300, "battle");
          else (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("claw", 72, 212, "battle");
        }
        coop.present = {
          events: events, battle: prevBattle, pendingSnap: snap,
          outcome: outcome, startedAt: performance.now(), dur: dur, timer: null
        };
        coop.battleSel = null;
        syncBattleState();
        coop.lastPanelKey = "";
        renderCoopUi();
        coop.present.timer = setTimeout(finishPresentation, dur);
      }
      function finishPresentation() {
        if (!coop.present) return;
        var present = coop.present;
        if (present.timer) clearTimeout(present.timer);
        coop.present = null;
        if (present.outcome === "won")
          setStatus("Vitória da dupla! Recompensas individuais creditadas pelo servidor.", "ok");
        else if (present.outcome === "lost")
          setStatus("A dupla caiu. O servidor definiu o retorno.", "err");
        else if (present.outcome === "fled")
          setStatus("A dupla fugiu do encontro.", "");
        if (present.pendingSnap) applySnapshot(present.pendingSnap);
        /* Card pós-batalha individual (r85): recompensa do próprio
           jogador no evento settled do servidor; fuga/derrota sem
           card, como no solo. */
        if (present.outcome === "won") {
          var settled = (present.events || []).filter(function (e) {
            return e.type === "battle.settled";
          })[0];
          var mineAfter = me();
          var myReward = settled && settled.perPlayer
            ? settled.perPlayer[coop.playerId] : null;
          if (myReward && mineAfter) {
            var lvlTo = mineAfter.level || 1;
            var pctTo = Math.min(100, Math.round(((mineAfter.xp || 0) / (lvlTo * 25)) * 100));
            var leveled = (myReward.levelEvents || []).length > 0;
            postBattleCard = {
              xp: myReward.xp || 0, gold: myReward.gold || 0,
              drops: (myReward.loot || []).map(function (l) {
                return (typeof dropVisualOf === "function" ? dropVisualOf(l) : null) || (l && l.item && l.item.name
                  ? "✦ " + l.item.name : l ? "✦ Item encontrado" : "");
              }).filter(Boolean),
              lvlFrom: leveled ? lvlTo - myReward.levelEvents.length : lvlTo,
              lvlTo: lvlTo,
              pctFrom: leveled ? 0 : Math.max(0, pctTo -
                Math.round(((myReward.xp || 0) / (lvlTo * 25)) * 100)),
              pctTo: pctTo
            };
          }
        }
        coop.lastPanelKey = "";
        renderCoopUi();
      }
      function presentProgress() {
        if (!coop.present) return 1;
        return Math.min(1, (performance.now() - coop.present.startedAt) /
          Math.max(1, coop.present.dur));
      }
      function activeSignature() {
        if (!coop.present) return null;
        var sigs = coop.present.events.filter(function (e) {
          return ["duo", "protect", "rescue", "damage", "heal", "player.down",
            "foe.defeated"].indexOf(e.type) >= 0;
        });
        if (!sigs.length) return null;
        var idx = Math.min(sigs.length - 1,
          Math.floor(presentProgress() * sigs.length));
        return sigs[idx];
      }

      /* ----- desenho coop sobre a arena (companheiro + assinaturas) ----- */
      var soloDrawBattle = drawBattle;
      drawBattle = function (b) {
        soloDrawBattle(b);
        if (b && b._coop) {
          try { drawCoopArena(b); } catch (e) { /* arena coop nunca quebra o quadro */ }
        }
      };
      var soloDrawBattleHud = drawBattleHud;
      drawBattleHud = function (b) {
        soloDrawBattleHud(b);
        if (b && b._coop) {
          try { drawCoopHud(b); } catch (e) { /* idem */ }
        }
      };
      function partnerArenaPose(b, partner) {
        var sig = activeSignature();
        if (partner.hp <= 0) return { map: KNIGHT_FALLEN, name: "fallen", lunge: 0 };
        if (sig && sig.type === "duo") return { map: KNIGHT_ATK, name: "atk", lunge: 34 };
        if (sig && sig.actorId === partner.id &&
            (sig.type === "damage" || sig.type === "rescue"))
          return { map: sig.type === "rescue" ? KNIGHT_CAST : KNIGHT_ATK,
            name: sig.type === "rescue" ? "cast" : "atk", lunge: 26 };
        if (sig && sig.type === "protect" && sig.actorId === partner.id)
          return { map: KNIGHT_DEF, name: "def", lunge: -10 };
        var choice = partner.choice;
        if (choice && (choice.action === "defend" || choice.action === "protect"))
          return { map: KNIGHT_DEF, name: "def", lunge: 0 };
        if (choice && (choice.action === "skill" || choice.action === "sig" ||
            choice.action === "rescue"))
          return { map: KNIGHT_CAST, name: "cast", lunge: 0 };
        if (choice && (choice.action === "attack" || choice.action === "duo"))
          return { map: KNIGHT_ATK, name: "atk", lunge: 0 };
        return { map: KNIGHT_SIDE, name: "side", lunge: 0 };
      }
      function drawCoopArena(b) {
        var battle = b.coopBattle;
        var mine = battleMine(battle), partner = battlePartner(battle);
        if (!mine || !partner) return;
        var sig = activeSignature();
        var partnerCamp = coop.partner;
        var pose = partnerArenaPose(battle, partner);
        /* Idle articulado do parceiro (r21), meio ciclo fora de fase
           com o herói local: a dupla não respira em uníssono. */
        var bob = 0;
        if (pose.name === "side") {
          var pidle = battleIdlePose(tick + 24,
            partnerCamp && partnerCamp.classId, prefReduceMotion);
          pose = { map: pidle.map, name: "idle" + pidle.phase, lunge: 0 };
        }
        var pcx = 148 + pose.lunge, pFoot = 298;
        drawGroundShadow(pcx, pFoot + 2, 52);
        /* etapa 8 pro: mesmo losango bronze de identificação da
           exploração, em escala da arena */
        if (typeof artMode !== "undefined" && artMode === "pro") {
          ctx.fillStyle = "#C9A66B";
          ctx.beginPath();
          ctx.moveTo(pcx, pFoot + 4); ctx.lineTo(pcx + 7, pFoot + 9);
          ctx.lineTo(pcx, pFoot + 14); ctx.lineTo(pcx - 7, pFoot + 9);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#5E4A22"; ctx.fillRect(pcx, pFoot + 9, 2, 2);
        }
        var hs = appearanceSprite("arena-" + pose.name, pose.map,
          pose.name === "fallen" ? "fallen" : "side",
          partnerCamp ? partnerCamp.appearance : null);
        /* r92: mesmo equipamento/aura da exploração na arena (u=4). */
        var pubArena = sanitizePubEquip(partnerCamp && partnerCamp.pubEquip);
        var auraArena = -1;
        Object.keys(pubArena).forEach(function (k) {
          if (pubArena[k][0] > auraArena) auraArena = pubArena[k][0];
        });
        if (pose.name !== "fallen")
          drawNeonAura(pcx, pFoot + bob, auraArena, false, 4);
        drawSprite(hs.map, hs.pal, pcx - 32, pFoot - 64 + bob, 4, false);
        if (pose.name !== "fallen") {
          var idleArena = pose.name.indexOf("idle") === 0
            ? battleIdlePose(tick + 24, partnerCamp && partnerCamp.classId, prefReduceMotion)
            : null;
          var equipPoseArena = idleArena
            ? { aL: idleArena.backDx, aR: idleArena.handDy, handDy: idleArena.handDy } : null;
          drawEquipmentOverlay(pcx, pFoot + bob, 4, false, equipPoseArena,
            "side", pose.map, false, pubArena,
            pose.name === "def" ? "escudo" : null);
          drawClassWeaponOverlay(pcx, pFoot + bob, 4, false, equipPoseArena,
            pubArena, partnerCamp && partnerCamp.weaponType);
          drawNeonAura(pcx, pFoot + bob, auraArena, true, 4);
        }
        /* assinaturas visuais a partir dos eventos do servidor */
        var t = performance.now() / 1000;
        function shieldArc(cx, foot, color) {
          ctx.save();
          ctx.strokeStyle = color; ctx.lineWidth = 2.5;
          ctx.globalAlpha = prefReduceMotion ? 0.85 : 0.65 + 0.3 * Math.sin(t * 5);
          ctx.beginPath();
          ctx.arc(cx, foot - 34, 42, Math.PI * 0.95, Math.PI * 2.05);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, foot - 34, 36, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
          ctx.restore();
        }
        var protectChoice = [mine, partner].filter(function (p) {
          return p.choice && p.choice.action === "protect" && p.hp > 0;
        })[0];
        if (sig && sig.type === "protect") {
          var protectedIsPartner = sig.data && sig.data.target === partner.id;
          shieldArc(protectedIsPartner ? pcx : 72, 298, "#9FB4C7");
          shieldArc(sig.actorId === partner.id ? pcx : 72, 298, "#E8C476");
        } else if (protectChoice) {
          shieldArc(protectChoice.id === partner.id ? 72 : pcx, 298,
            "rgba(159,180,199,.8)");
        }
        var duoBoth = mine.choice && partner.choice &&
          mine.choice.action === "duo" && partner.choice.action === "duo" &&
          mine.choice.targetId === partner.choice.targetId;
        if ((sig && sig.type === "duo") || duoBoth) {
          ctx.save();
          ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 3;
          ctx.globalAlpha = prefReduceMotion ? 0.9 : 0.7 + 0.3 * Math.sin(t * 7);
          ctx.beginPath();
          ctx.moveTo(96, 238); ctx.lineTo(196, 286);
          ctx.moveTo(196, 238); ctx.lineTo(96, 286);
          ctx.stroke();
          ctx.fillStyle = "#FFE9B0";
          ctx.beginPath(); ctx.arc(146, 262, 5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        if (sig && sig.type === "rescue") {
          var rescuedCx = sig.data && sig.data.target === partner.id ? pcx : 72;
          ctx.save();
          var grad = ctx.createLinearGradient(0, 150, 0, 300);
          grad.addColorStop(0, "rgba(255,233,176,0)");
          grad.addColorStop(1, "rgba(255,233,176,.55)");
          ctx.fillStyle = grad;
          ctx.fillRect(rescuedCx - 16, 150, 32, 150);
          ctx.fillStyle = "#FFE9B0";
          for (var i = 0; i < 6; i++) {
            var yy = 300 - ((t * 46 + i * 26) % 130);
            ctx.fillRect(rescuedCx - 12 + (i * 5) % 24, yy, 3, 3);
          }
          /*412 fim do resgate: anel dourado abre e dissolve*/
          var rp = prefReduceMotion ? .5 : presentProgress();
          ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
          ctx.globalAlpha = .8 * (1 - rp);
          ctx.beginPath(); ctx.ellipse(rescuedCx, 300, 14 + 44 * rp,
            (14 + 44 * rp) * .28, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        /*411 caído: anel pulsante + marcador (fim = resgate 412)*/
        [mine, partner].forEach(function (p, pi) { if (p.hp > 0) return;
          var cx = pi ? pcx : 72, pu = prefReduceMotion ? 0 : Math.sin(t * 4) * 3;
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = "#E33F2E"; ctx.lineWidth = 2;
          ctx.globalAlpha = prefReduceFlash ? .55 : .75 + .25 * Math.sin(t * 4);
          ctx.beginPath(); ctx.ellipse(cx, 300, 34 + pu, 9 + pu * .3, 0, 0, Math.PI * 2); ctx.stroke();
          var my = (pi ? 196 : 182) + (prefReduceMotion ? 0 : Math.sin(t * 3) * 4);
          ctx.fillStyle = "#FF9A8A"; ctx.beginPath();
          ctx.moveTo(cx, my - 8); ctx.lineTo(cx + 6, my); ctx.lineTo(cx, my + 8);
          ctx.lineTo(cx - 6, my); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#FFF1D0"; ctx.fillRect(cx - 1, my - 4, 2, 5);
          ctx.fillRect(cx - 1, my + 3, 2, 2); ctx.restore(); });
        if (sig && sig.type === "damage" && sig.data) {
          var dmgTargetPartner = sig.data.target === partner.id;
          var dmgTargetMine = sig.data.target === mine.id;
          var dx2 = dmgTargetPartner ? pcx : dmgTargetMine ? 72 : 240;
          var dy2 = dmgTargetPartner || dmgTargetMine ? 210 : 120;
          ctx.save();
          if (!dmgTargetPartner && !dmgTargetMine) {
            ctx.strokeStyle = "rgba(233,217,182,.95)"; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(196, 108); ctx.lineTo(284, 168); ctx.stroke();
            ctx.strokeStyle = "rgba(201,166,107,.85)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(204, 168); ctx.lineTo(276, 108); ctx.stroke();
          }
          ctx.font = "900 22px Cinzel, serif"; ctx.textAlign = "center";
          ctx.lineWidth = 4; ctx.strokeStyle = "rgba(8,9,11,.9)";
          var dmgTxt = "-" + sig.data.dmg + (sig.data.crit ? "!" : "");
          ctx.strokeText(dmgTxt, dx2, dy2);
          ctx.fillStyle = sig.data.protected ? "#9FB4C7" : "#FFE9B0";
          ctx.fillText(dmgTxt, dx2, dy2);
          ctx.restore();
        }
        if (coop.present && coop.present.outcome === "won") {
          ctx.save();
          ctx.globalAlpha = 0.16 + 0.1 * presentProgress();
          ctx.fillStyle = "#F2C063";
          for (var r = 0; r < 7; r++) {
            ctx.beginPath();
            ctx.moveTo(240, 60);
            ctx.lineTo(40 + r * 66, 320);
            ctx.lineTo(74 + r * 66, 320);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
        if (coop.present && coop.present.outcome === "lost") {
          ctx.save();
          ctx.globalAlpha = 0.28 * presentProgress();
          ctx.fillStyle = "#2A0E12";
          ctx.fillRect(0, 0, 480, 320);
          ctx.restore();
        }
      }
      function heroPlate(cx, headY, player, isPartner) {
        var name = String(player.name || "Herói").slice(0, 14).toUpperCase();
        ctx.save();
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "700 10px Cinzel, 'Times New Roman', serif";
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(8,9,11,.9)";
        ctx.strokeText(name, cx, headY, 110);
        ctx.fillStyle = player.hp <= 0 ? "#E09AA0" : isPartner ? "#F3E7CB" : "#FFE9B0";
        ctx.fillText(name, cx, headY, 110);
        var barW = 62, frac = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
        ctx.fillStyle = "rgba(8,9,11,.55)";
        ctx.fillRect(cx - barW / 2, headY + 7, barW, 4);
        ctx.fillStyle = frac > 0.35 ? "#93A478" : "#C75146";
        ctx.fillRect(cx - barW / 2, headY + 7, barW * frac, 4);
        ctx.strokeStyle = "rgba(8,9,11,.75)"; ctx.lineWidth = 1;
        ctx.strokeRect(cx - barW / 2 - .5, headY + 6.5, barW + 1, 5);
        ctx.restore();
      }
      function drawCoopHud(b) {
        var battle = b.coopBattle;
        var mine = battleMine(battle), partner = battlePartner(battle);
        if (!mine || !partner) return;
        heroPlate(72, 206, mine, false);
        heroPlate(148, 220, partner, true);
        /* alvo da intenção inimiga: marcador sobre o herói mirado */
        battle.foes.forEach(function (foe) {
          if (foe.hp <= 0 || !foe.intent || !foe.intent.targetId) return;
          var cx = foe.intent.targetId === partner.id ? 148 : 72;
          var y = foe.intent.targetId === partner.id ? 204 : 190;
          ctx.save();
          ctx.fillStyle = "#E09AA0";
          ctx.strokeStyle = "rgba(8,9,11,.85)"; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx, y - 6); ctx.lineTo(cx + 5, y); ctx.lineTo(cx, y + 6);
          ctx.lineTo(cx - 5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        });
        /* anel do alvo selecionado (principal ou aliado) */
        var g = battleEnemyGeom(b);
        ctx.save();
        ctx.strokeStyle = "#F2C063"; ctx.lineWidth = 2;
        if (b._coopFoeId === coop.battleTargetId && b.hp > 0) {
          ctx.strokeRect(g.ex - 4, g.ey - 4, g.ew + 8, g.eH + 8);
        }
        (b.allies || []).forEach(function (ally, ai) {
          if (ally.hp <= 0) return;
          var ag = allyGeom(ally, ai, b);
          var aw = ag.aw, ah = ag.ah, acx = ag.acx, aey = ag.aey;
          if (ally._coopFoeId === coop.battleTargetId)
            ctx.strokeRect(acx - aw / 2 - 4, aey - 4, aw + 8, ah + 8);
          if (ally.intent && ally.intent.label) {
            ctx.font = "700 9px 'Alegreya Sans', sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 3; ctx.strokeStyle = "rgba(8,9,11,.9)";
            var label = ally.intent.label;
            ctx.strokeText(label, acx, aey - 26, 150);
            ctx.fillStyle = "#E9D9B6";
            ctx.fillText(label, acx, aey - 26, 150);
          }
        });
        ctx.restore();
      }

      /* ----- ações contextuais (custos/alcance/motivos) ----- */
      var WEAPON_LABEL = { espada: "Espada", adaga: "Adaga", maca: "Alaúde",
        arco: "Arco", cajado: "Cajado" };
      var SKILL_DEFS = [
        { skill: "mag", label: "Bola de Fogo", mp: 4, target: "foe" },
        { skill: "brutal", label: "Corte Brutal", mp: 3, target: "foe",
          gate: ["poder", 2], gateLabel: "talento Poder 2" },
        { skill: "storm", label: "Tempestade Arcana", mp: 7, target: "foe",
          gate: ["arcano", 2], gateLabel: "talento Arcano 2" },
        { skill: "healspell", label: "Luz Restauradora", mp: 5, target: "ally",
          gate: ["vital", 2], gateLabel: "talento Vital 2" },
        { skill: "stance", label: "Postura de Ferro", mp: 2, target: "self",
          gate: ["guarda", 1], gateLabel: "talento Guarda 1" }
      ];
      var SIG_DEFS = {
        cavaleiro: { label: "Golpe Giratório", mp: 4, range: "engajados (0)" },
        patrulheiro: { label: "Tiro Potente", mp: 4, range: "1–2" },
        ladino: { label: "Golpe Furtivo", mp: 4, range: "engajado (0)" },
        clerigo: { label: "Cura", mp: 5, range: "aliado" }
      };
      function statusLabels(holder) {
        if (!holder || !holder.efeitos) return [];
        return Object.keys(holder.efeitos).filter(function (id) {
          return holder.efeitos[id] > 0;
        }).map(function (id) {
          return (STATUS_DEFS[id] ? STATUS_DEFS[id].label : id) +
            " (" + holder.efeitos[id] + ")";
        });
      }
      function actionDefs(b) {
        var mine = battleMine(b), partner = battlePartner(b);
        var target = b.foes.filter(function (f) { return f.id === coop.battleTargetId; })[0] ||
          b.foes.filter(function (f) { return f.hp > 0; })[0] || null;
        var dist = target && mine.distances ? (mine.distances[target.id] || 0) : 0;
        var confirmed = !!(mine.choice && mine.choice.confirmed);
        var baseReason = coop.present ? "resolvendo a rodada…"
          : phase() === "paused" ? "pausado: companheiro desconectado"
          : b.phase !== "PLAN" ? "fora da fase de planejamento"
          : confirmed ? "escolha já confirmada" : null;
        function def(id, label, group, payload, reason, meta) {
          return { id: id, label: label, group: group, payload: payload,
            reason: baseReason || reason || null, meta: meta || "" };
        }
        if (mine.hp <= 0) {
          return [def("wait", "Aguardar resgate", "main", { action: "wait" }, null,
            "caído: o companheiro pode resgatar")];
        }
        if (controlledByStatus(mine.heroStatus)) {
          return [def("incapacitado", "Incapacitado — perder a ação", "main",
            { action: "incapacitado" }, null, statusLabels(mine.heroStatus).join(", "))];
        }
        var wr = WEAPON_RANGES[mine.weaponType] || { range: [0, 0], mpCost: 0 };
        var atkReason = !target ? "sem alvo vivo"
          : !rangeAllows(wr.range, dist)
            ? "alvo a distância " + dist + ", arma alcança " + wr.range[0] + "–" + wr.range[1]
            : mine.mp < wr.mpCost ? "cajado exige " + wr.mpCost + " MP" : null;
        var defs = [
          def("attack", "Atacar · " + (WEAPON_LABEL[mine.weaponType] || mine.weaponType),
            "main", { action: "attack", targetId: target && target.id }, atkReason,
            "alcance " + wr.range[0] + "–" + wr.range[1] +
            (wr.mpCost ? " · " + wr.mpCost + " MP" : "") + " · distância " + dist),
          def("defend", "Defender", "main", { action: "defend" }, null,
            "metade do 1º golpe recebido nesta rodada; contra-ataca golpe pesado"),
          def("protect", "Proteger " + (partner ? partner.name : "companheiro"), "main",
            { action: "protect", allyId: partner && partner.id },
            !partner || partner.hp <= 0 ? "companheiro caído não pode ser protegido" : null,
            "interpõe-se e reduz o dano dele"),
          def("duo", "Golpe em Dupla", "main",
            { action: "duo", targetId: target && target.id },
            b.synchrony < 3 ? "sincronia " + b.synchrony + "/3 necessária"
              : !target ? "sem alvo vivo" : null,
            "3 de sincronia · os dois no mesmo alvo")
        ];
        SKILL_DEFS.forEach(function (sk) {
          var reason = null;
          if (sk.gate && ((mine.talents || {})[sk.gate[0]] || 0) < sk.gate[1])
            reason = "exige " + sk.gateLabel;
          else if (mine.mp < sk.mp) reason = "MP insuficiente (" + sk.mp + ")";
          else if (sk.target === "foe" && !target) reason = "sem alvo vivo";
          else if (sk.target === "ally" &&
              mine.hp >= mine.maxHp && (!partner || partner.hp >= partner.maxHp ||
                partner.hp <= 0))
            reason = "ninguém ferido para curar";
          var payload = { action: "skill", skill: sk.skill };
          if (sk.target === "foe") payload.targetId = target && target.id;
          if (sk.target === "ally")
            payload.allyId = partner && partner.hp > 0 && partner.hp < partner.maxHp
              ? partner.id : mine.id;
          defs.push(def("skill-" + sk.skill, sk.label, "skills", payload, reason,
            sk.mp + " MP"));
        });
        var sig = SIG_DEFS[mine.classId];
        var sigReason = !mine.classChosen ? "assinatura só após a cerimônia de Eldrin"
          : !sig ? "Mago usa Bola de Fogo como assinatura"
          : mine.level < 4 ? "desbloqueia no nível 4"
          : mine.mp < sig.mp ? "MP insuficiente (" + sig.mp + ")"
          : mine.classId === "cavaleiro" &&
              !b.foes.some(function (f) {
                return f.hp > 0 && (mine.distances[f.id] || 0) === 0;
              }) ? "só atinge inimigos engajados"
          : mine.classId === "patrulheiro" && !(dist >= 1 && dist <= 2)
            ? "alvo fora do alcance 1–2 (distância " + dist + ")"
          : mine.classId === "ladino" && dist !== 0 ? "só engajado (distância " + dist + ")"
          : mine.classId === "clerigo" && mine.hp >= mine.maxHp &&
              (!partner || partner.hp >= partner.maxHp || partner.hp <= 0)
            ? "ninguém ferido para curar" : null;
        var sigPayload = { action: "sig" };
        if (mine.classId === "clerigo")
          sigPayload.allyId = partner && partner.hp > 0 && partner.hp < partner.maxHp
            ? partner.id : mine.id;
        else if (mine.classId !== "cavaleiro")
          sigPayload.targetId = target && target.id;
        defs.push(def("sig", "Assinatura" + (sig ? " · " + sig.label : ""), "skills",
          sigPayload, sigReason, sig ? sig.mp + " MP · alcance " + sig.range : ""));
        /* Expansão 11/13-16: ativas novas do ramo desbloqueado. */
        ((AldenorCore.ARVORES_CLASSE[mine.classId] || {}).ramos || []).forEach(function (ramo) {
         (ramo.ativas || [ramo.ativa]).forEach(function (sk) {
          var at = AldenorCore.ATIVAS_CLASSE[sk];
          if ((mine.ramosClasse || []).indexOf(ramo.id) < 0 && !(at.nivel && mine.level >= at.nivel)) return;
          var rec = ((mine.recargas || {})[sk] || 0) > 0;
          var payload = { action: "skill", skill: sk };
          var suporte = ["muralha", "elo_luz", "verso_calmante", "refrao_protetor", "hino_batalha"].indexOf(sk) >= 0;
          if (suporte)
            payload.allyId = partner && partner.hp > 0 &&
              (sk !== "muralha" || partner.hp < mine.hp) ? partner.id : mine.id;
          else if (sk !== "cortina_fumaca")
            payload.targetId = target && target.id;
          var reason = rec ? at.nome + " em recarga"
            : mine.mp < at.mp ? "MP insuficiente (" + at.mp + ")"
            : sk === "quebra_guarda" && dist !== 0 ? "exige contato (distância 0)"
            : sk === "lamina_retorno" && dist > 1 ? "arremesso curto (distância 0–1)"
            : sk === "piada_mortal" && target && !target.marca && !target.selo &&
              !target.vulneravel && !((target.efeitos || {}).enfraquecer > 0)
              ? "exige alvo enfraquecido ou marcado"
            : !target && !suporte && sk !== "cortina_fumaca" ? "sem alvo vivo" : null;
          defs.push(def("skill-" + sk, at.nome, "skills", payload, reason,
            at.mp + " MP · recarga " + at.recarga + " · " + at.aviso));
         });
        });
        defs.push(def("recuar", "Recuar", "skills",
          { action: "recuar", targetId: target && target.id },
          !target ? "sem alvo vivo" : dist !== 0
            ? "só recua de inimigo engajado (distância " + dist + ")" : null,
          "distância 1; corpo a corpo e à distância acompanham na mesma rodada — vale contra carga"));
        if (mine.classId === "patrulheiro" && mine.classChosen) {
          var reserve = (mine.weapons || []).some(function (w) {
            return w.id !== mine.activeWeaponId &&
              (w.weaponType === "arco" || w.weaponType === "adaga") &&
              w.weaponType !== mine.weaponType;
          });
          defs.push({ id: "swap", label: "Trocar arco/adaga", group: "skills",
            payload: null, meta: "grátis, 1× por rodada, antes de confirmar",
            reason: baseReason || (mine.swapped ? "já trocou nesta rodada"
              : !reserve ? "sem arma reserva para trocar" : null) });
        }
        var consLeft = Math.max(0, 3 - (mine.consumablesUsed || 0));
        var consReason = consLeft <= 0 ? "limite de 3 consumíveis nesta batalha" : null;
        defs.push(def("potion", "Poção ×" + mine.potions, "items",
          { action: "potion" },
          consReason || (mine.potions <= 0 ? "sem poções" : mine.hp >= mine.maxHp ? "HP já cheio" : null),
          "cura " + AldenorCore.consumableEffectOf("pocao", mine.maxHp, mine.maxMp).hp + " HP · restam " + consLeft + "/3 na batalha"));
        if ((mine.potionsMaior || 0) > 0)
          defs.push(def("potion_maior", "Poção Maior ×" + mine.potionsMaior, "items",
            { action: "potion_maior" },
            consReason || (mine.hp >= mine.maxHp ? "HP já cheio" : null),
            "cura " + AldenorCore.consumableEffectOf("pocao_maior", mine.maxHp, mine.maxMp).hp + " HP · restam " + consLeft + "/3 na batalha"));
        defs.push(def("essence", "Essência ×" + mine.essences, "items",
          { action: "essence" },
          consReason || (mine.essences <= 0 ? "sem essências" : mine.mp >= mine.maxMp ? "MP já cheio" : null),
          "restaura " + AldenorCore.consumableEffectOf("essencia", mine.maxHp, mine.maxMp).mp + " MP"));
        defs.push(def("elixir", "Elixir ×" + mine.elixirs, "items",
          { action: "elixir" }, consReason || (mine.elixirs <= 0 ? "sem elixires" : null),
          "HP e MP cheios"));
        [["tonico_salino", "Tônico Salino"], ["infusao_da_mare", "Rum de Cura"],
         ["balsamo_da_mina", "Bálsamo da Mina"]].forEach(function (bagItem) {
          var qty = (mine.bag || {})[bagItem[0]] || 0;
          if (!qty) return;
          defs.push(def("bag-" + bagItem[0], bagItem[1] + " ×" + qty, "items",
            { action: "bag", item: bagItem[0] }, consReason, "consumível da bolsa"));
        });
        if (partner && partner.hp <= 0) {
          var rescueItem = mine.potions > 0 ? "potion"
            : mine.elixirs > 0 ? "elixir" : null;
          defs.push(def("rescue", "Resgatar " + partner.name, "items",
            { action: "rescue", item: rescueItem || "potion" },
            consReason || (mine.rescuesUsed >= 1 ? "limite de resgate nesta batalha"
              : !rescueItem ? "sem poção/elixir para resgatar" : null),
            rescueItem === "elixir" ? "elixir: volta com 50% do HP"
              : "poção: volta com 30% do HP"));
        }
        defs.push(def("flee", "Fugir (a dupla)", "items", { action: "flee" },
          /* r36: Golem de Sangue é boss opcional — fuga permitida,
             igual ao solo e ao servidor; só os demais chefes travam. */
          b.foes.some(function (f) {
            return f.boss && f.hp > 0 && f.key !== "golem_sangue";
          }) ? "não se foge de chefe" : null,
          "60% de chance, os dois precisam escolher; se falhar, a rodada é gasta e os inimigos agem"));
        return defs;
      }
      function choiceLabel(choice, b) {
        if (!choice) return "preparando";
        var labels = { attack: "Atacar", defend: "Defender", protect: "Proteger",
          duo: "Golpe em Dupla", recuar: "Recuar", flee: "Fugir", potion: "Poção",
          essence: "Essência", elixir: "Elixir", bag: "Consumível",
          rescue: "Resgatar", wait: "Aguardar resgate",
          incapacitado: "Incapacitado", sig: "Assinatura" };
        var label = choice.action === "skill"
          ? (SKILL_DEFS.filter(function (s) { return s.skill === choice.skill; })[0] || {})
              .label || "Habilidade"
          : labels[choice.action] || choice.action;
        if (choice.targetId && b) {
          var foe = b.foes.filter(function (f) { return f.id === choice.targetId; })[0];
          if (foe) label += " → " + foe.name;
        }
        return label;
      }
      function sendChoice(payload, confirm) {
        var enc = coop.snapshot.world.encounter;
        var b = currentBattle();
        if (!enc || !b) return Promise.resolve(null);
        var body = { battleId: enc.id, roundId: b.round, confirm: !!confirm };
        for (var k in payload) body[k] = payload[k];
        return command("battle.choose", body).then(function (r) {
          if (!r.ok && r.error) {
            setStatus(r.error, "err");
            if (!confirm) coop.battleSel = null;
            coop.lastPanelKey = "";
            renderCoopUi();
          }
          return r;
        }).catch(function () { serverDown(); return null; });
      }
      function selectAction(def) {
        if (def.reason) { setStatus(def.label + ": " + def.reason, "err"); return; }
        if (def.id === "swap") {
          var enc = coop.snapshot.world.encounter;
          var b = currentBattle();
          command("battle.swap", { battleId: enc.id, roundId: b.round })
            .then(function (r) {
              if (!r.ok && r.error) setStatus(r.error, "err");
            }).catch(serverDown);
          return;
        }
        coop.battleSel = def.payload;
        coop.lastPanelKey = "";
        renderCoopUi();
        sendChoice(def.payload, false);
      }
      function heroLineHtml(player, b, isMe) {
        var choice = player.choice;
        var state = (!isMe && player.connected === false) ? "DESCONECTADO — aguardando reconexão" // leva166
          : player.hp <= 0 ? "CAÍDO"
          : choice && choice.confirmed ? "pronto · " + choiceLabel(choice, b)
          : choice ? "preparando · " + choiceLabel(choice, b)
          : "preparando";
        var statuses = statusLabels(player.heroStatus);
        if (player.defending) statuses.push("Defendendo");
        if (player.stance > 0) statuses.push("Postura +" + player.stance);
        var hpFrac = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
        var mpFrac = Math.max(0, Math.min(1, player.mp / Math.max(1, player.maxMp)));
        return '<div class="coop-hero-line"><div class="coop-hero-top"><span>' +
          esc(player.name) + (isMe ? " ✓" : "") +
          '</span><span title="HP / MP">' +
          Math.max(0, player.hp) + "/" + player.maxHp + " · MP " + player.mp +
          "/" + player.maxMp + '</span></div>' +
          '<div class="coop-bar hp"><span style="width:' + Math.round(hpFrac * 100) +
          '%"></span></div><div class="coop-bar mp"><span style="width:' +
          Math.round(mpFrac * 100) + '%"></span></div>' +
          '<div class="coop-choice">' + esc((isMe ? "você · " : "") + state) +
          (statuses.length ? " · " + esc(statuses.join(", ")) : "") + "</div></div>";
      }
      function renderBattlePanel() {
        var b = currentBattle();
        if (!b) { panel.innerHTML = ""; return; }
        var mine = battleMine(b), partner = battlePartner(b);
        var present = coop.present;
        var phaseName = present ? "Resolvendo"
          : mine.choice && mine.choice.confirmed ? "Aguardando" : "Escolhendo";
        var syncPips = "";
        for (var i = 0; i < 5; i++)
          syncPips += '<span class="' + (i < b.synchrony ? "on" : "") + '">◆</span>';
        var banner = "";
        if (present && present.outcome === "won") banner = "Vitória";
        else if (present && present.outcome === "lost") banner = "Derrota";
        else if (present && present.outcome === "fled") banner = "Fuga";
        else if (present) banner = "Resolução";
        var intentLines = b.foes.filter(function (f) { return f.hp > 0 && f.intent; })
          .map(function (f) {
            var st = statusLabels(f);
            return esc(f.name) + ": " + esc(f.intent.label || "vai agir") +
              "" +
              " · " + (mine.distances[f.id] || 0) + " · " +
              DISTANCE_LABELS[mine.distances[f.id] || 0] +
              (st.length ? " · " + esc(st.join(", ")) : "");
          }).join("<br>");
        var defs = actionDefs(b);
        var group = coop.battleTab;
        var visible = defs.filter(function (d) { return d.group === group; });
        var reasons = visible.filter(function (d) { return d.reason; })
          .map(function (d) { return d.label + ": " + d.reason; });
        var logLines = present
          ? present.events.filter(function (e) { return e.type === "log"; })
              .map(function (e) { return e.data && e.data.text; }).filter(Boolean)
          : (b.log || []).slice(-4);
        var selectedDef = coop.battleSel
          ? defs.filter(function (d) {
              return d.payload && d.payload.action === coop.battleSel.action &&
                (d.payload.skill || null) === (coop.battleSel.skill || null) &&
                (d.payload.item || null) === (coop.battleSel.item || null);
            })[0]
          : null;
        var confirmed = !!(mine.choice && mine.choice.confirmed);
        var confirmHtml;
        if (present) {
          confirmHtml = '<button class="act-btn gold coop-confirm" type="button" ' +
            'data-coop-battle="skip">Pular apresentação</button>';
        } else if (confirmed) {
          confirmHtml = '<button class="act-btn coop-confirm" type="button" disabled>' +
            "Aguardando " + esc(partner ? partner.name : "companheiro") + "</button>";
        } else if (selectedDef) {
          // r139 (L41-3): Confirmar nomeia o alvo mirado.
          var selFoe = selectedDef.payload && selectedDef.payload.targetId
            ? b.foes.filter(function (f) { return f.id === selectedDef.payload.targetId; })[0]
            : null;
          confirmHtml = '<button class="act-btn gold coop-confirm" type="button" ' +
            'data-coop-battle="confirm">Confirmar · ' + esc(selectedDef.label) +
            (selFoe ? " → " + esc(selFoe.name) : "") + "</button>";
        } else {
          confirmHtml = '<button class="act-btn coop-confirm" type="button" disabled>' +
            "Escolha sua ação</button>";
        }
        panel.innerHTML =
          (banner ? '<div class="coop-banner">' + esc(banner) + "</div>" : "") +
          '<div class="coop-battle-head"><span>Rodada ' + b.round + "</span>" +
          '<span class="coop-phase ' + phaseName.toLowerCase() + '">' + phaseName + "</span>" +
          '<button class="coop-log-btn" type="button" data-coop-battle="log">' +
          (coop.battleLogOpen ? "Ocultar registro" : "Registro") + "</button>" +
          '<span class="coop-sync" role="img" aria-label="Sincronia ' + b.synchrony +
          ' de 5; sobe ao focar o mesmo alvo, proteger e resgatar, até +2 por rodada" ' +
          'title="Sincronia ' + b.synchrony + '/5">Sincronia ' + b.synchrony + "/5 " +
          syncPips + "</span></div>" +
          '<div class="coop-heroes">' + heroLineHtml(mine, b, true) +
          (partner ? heroLineHtml(partner, b, false) : "") + "</div>" +
          (intentLines ? '<div class="intent-line">' + intentLines + "</div>" : "") +
          '<div class="coop-targets">' + b.foes.map(function (f) {
            return '<button class="act-btn' +
              (f.id === coop.battleTargetId ? " gold" : " alt") +
              '" type="button" data-coop-battle="target" data-target="' + esc(f.id) + '"' +
              (f.hp <= 0 || present ? " disabled" : "") + ">Alvo: " + esc(f.name) +
              (f.elite ? " · Elite" : "") + " · HP " + Math.max(0, f.hp) + "/" + f.maxHp +
              " · " + (mine.distances[f.id] || 0) + " · " +
              DISTANCE_LABELS[mine.distances[f.id] || 0] + "</button>";
          }).join("") + "</div>" +
          '<div class="cmd-deck"><div class="cmd-toggles coop-tabs">' +
          [["main", "AÇÕES"], ["skills", "HABILIDADES"], ["items", "ITENS/DUPLA · " + Math.max(0, 3 - ((mine && mine.consumablesUsed) || 0)) + "/3"]]
            .map(function (tab) {
              return '<button class="act-btn cmd-toggle" type="button" ' +
                'data-coop-battle="tab" data-tab="' + tab[0] + '" aria-expanded="' +
                (group === tab[0]) + '">' + tab[1] + "</button>";
            }).join("") + "</div>" +
          '<div class="cmd-sub">' + visible.map(function (d) {
            var sel = selectedDef === d;
            return '<button class="act-btn' + (sel ? " gold" : "") +
              '" type="button" data-coop-battle="action" data-action-id="' + esc(d.id) + '"' +
              (d.reason ? " disabled" : "") +
              (d.reason ? ' title="' + esc(d.reason) + '"' : "") + ">" +
              esc(d.label) + (d.meta ? '<small>' + esc(d.meta) + "</small>" : "") +
              "</button>";
          }).join("") + "</div></div>" +
          (reasons.length && !present
            ? '<div class="coop-reasons">' + esc(reasons.join(" · ")) + "</div>" : "") +
          (b.aperto && (b.aperto.optIn[coop.playerId] || b.chapter === 2)
            ? '<div class="status-line">Aperto: ' +
              (Math.round(b.aperto.elapsedMs / 100) / 10) + "s / 42s</div>" : "") +
          '<div class="log battle-log' + (coop.battleLogOpen ? "" : " collapsed") + '">' +
          esc(logLines.join("\n")) + "</div>" +
          confirmHtml +
          '<p class="coop-status" role="status"></p>';
        renderStatus();
        panel.querySelectorAll("[data-coop-battle]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var act = btn.dataset.coopBattle;
            if (act === "target") {
              coop.battleTargetId = btn.dataset.target;
              syncBattleState();
              if (coop.battleSel && coop.battleSel.targetId) {
                coop.battleSel = Object.assign({}, coop.battleSel,
                  { targetId: coop.battleTargetId });
                sendChoice(coop.battleSel, false);
              }
              coop.lastPanelKey = "";
              renderCoopUi();
            } else if (act === "tab") {
              coop.battleTab = btn.dataset.tab;
              coop.lastPanelKey = "";
              renderCoopUi();
            } else if (act === "action") {
              var def = actionDefs(currentBattle()).filter(function (d) {
                return d.id === btn.dataset.actionId;
              })[0];
              if (def) selectAction(def);
            } else if (act === "confirm") {
              if (coop.battleSel) sendChoice(coop.battleSel, true);
            } else if (act === "skip") {
              finishPresentation();
            } else if (act === "log") {
              coop.battleLogOpen = !coop.battleLogOpen;
              coop.lastPanelKey = "";
              renderCoopUi();
            }
          });
        });
      }
      var soloBattleAct = battleAct;
      battleAct = function (act) {
        if (!joined() || !currentBattle()) return soloBattleAct(act);
        if (coop.present) { if (act === "skip-anim") finishPresentation(); return; }
        var map = { atk: "attack", mag: "skill-mag", pot: "potion", ess: "essence",
          flee: "flee", brutal: "skill-brutal", storm: "skill-storm",
          healspell: "skill-healspell", stance: "skill-stance", elixir: "elixir",
          defend: "defend", recuar: "recuar", sig: "sig",
          incapacitado: "incapacitado", "swap-weapon": "swap" };
        var id = map[act];
        if (!id) return;
        var def = actionDefs(currentBattle()).filter(function (d) {
          return d.id === id;
        })[0];
        if (def) selectAction(def);
      };

      /* Isolamento: com sessão coop, o autosave solo não grava. */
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
        /* NPC do diálogo aberto deste cliente (gesto ampliado no
           desenho local; nenhum dado novo no protocolo) */
        dialogueNpcId: function () {
          var d = myDialogue();
          return d ? d.npcId : null;
        },
        partnerFootY: partnerFootY,
        drawPartner: drawPartner,
        drawOverlay: drawOverlay,
        drawHiOverlay: drawHiOverlay,
        drawMinimapMarker: drawMinimapMarker,
        applySnapshot: applySnapshot,
        state: function () {
          return {
            joined: joined(), active: coopActive(), phase: phase(),
            revision: coop.revision, campaignId: coop.campaignId,
            playerId: coop.playerId, inGame: coop.inGame,
            host: me() ? isHost(me()) : false,
            battle: !!currentBattle(), presenting: !!coop.present,
            partner: coop.partner ? {
              name: coop.partner.name, pos: coop.partner.pos,
              hp: coop.partner.hp, connected: coop.partner.connected,
              ready: !!coop.partner.ready
            } : null
          };
        }
      };

      /* ---------- início ---------- */

      /* Laboratório de latência (Missão 07.1): ?lab=1, fora do HUD.
       * Mede RTT HTTP/WS até o backend real, jitter, p50/p95/p99,
       * colo e FPS; relatório copiável sem credenciais. */
      function initLatencyLab() {
        if (!/[?&]lab=1/.test(location.search)) return;
        var box = document.createElement("div");
        box.style.cssText = "position:fixed;inset:auto 8px 8px 8px;z-index:9999;background:#14100bcc;color:#f3e9d2;border:1px solid #8a6d3b;border-radius:10px;padding:10px;font:13px monospace";
        box.innerHTML = '<b>Laboratório de latência</b> <button id="labRun" type="button">Medir</button>' +
          '<button id="labCopy" type="button">Copiar relatório</button><pre id="labOut" style="white-space:pre-wrap;max-height:40vh;overflow:auto"></pre>';
        document.body.appendChild(box);
        var pct = function (a, q) { if (!a.length) return null;
          var b = a.slice().sort(function (x, y) { return x - y; });
          return Math.round(b[Math.min(b.length - 1, Math.floor(q * b.length))]); };
        box.querySelector("#labCopy").onclick = function () {
          var t = box.querySelector("#labOut").textContent;
          if (navigator.clipboard) navigator.clipboard.writeText(t);
        };
        box.querySelector("#labRun").onclick = function () {
          var out = box.querySelector("#labOut"); out.textContent = "medindo…";
          var http = [], colo = null, frames = 0, f0 = performance.now();
          var raf = function () { frames++;
            if (performance.now() - f0 < 2000) requestAnimationFrame(raf); };
          requestAnimationFrame(raf);
          var chain = Promise.resolve();
          for (var i = 0; i < 15; i++) chain = chain.then(function () {
            var t = performance.now();
            return fetch(base + "/health").then(function (r) { return r.json(); })
              .then(function (h) { http.push(performance.now() - t); colo = h.colo || colo; })
              .catch(function () {});
          });
          chain.then(function () {
            return new Promise(function (resolve) {
              var wsRtt = [], sent = {}, n = 0, ws;
              try { ws = new WebSocket(base.replace(/^http/, "ws") + "/diag"); }
              catch (e) { return resolve({ wsRtt: wsRtt }); }
              var timer = setTimeout(function () { try { ws.close(); } catch (e) {} resolve({ wsRtt: wsRtt }); }, 8000);
              ws.onopen = function () {
                var send = function () { if (n >= 20) return;
                  sent[n] = performance.now();
                  ws.send(JSON.stringify({ type: "ping", id: n })); n++; };
                send();
                ws.onmessage = function (ev) {
                  var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
                  if (d.type === "pong" && sent[d.id] !== undefined) {
                    wsRtt.push(performance.now() - sent[d.id]);
                    colo = d.colo || colo;
                    if (wsRtt.length >= 20) { clearTimeout(timer); ws.close(); resolve({ wsRtt: wsRtt }); }
                    else send();
                  }
                };
              };
              ws.onerror = function () { clearTimeout(timer); resolve({ wsRtt: wsRtt }); };
            });
          }).then(function (r) {
            var jit = function (a) { if (a.length < 2) return null;
              var d = []; for (var i = 1; i < a.length; i++) d.push(Math.abs(a[i] - a[i-1]));
              return pct(d, 0.95); };
            out.textContent = [
              "Aldenor lab latência " + new Date().toISOString(),
              "ambiente=" + BUILD.environment + " endpoint=" + base + " colo=" + (colo || "?"),
              "HTTP /health n=" + http.length + " p50=" + pct(http,.5) + "ms p95=" + pct(http,.95) + "ms p99=" + pct(http,.99) + "ms jitterP95=" + jit(http) + "ms",
              "WS /diag n=" + r.wsRtt.length + " p50=" + pct(r.wsRtt,.5) + "ms p95=" + pct(r.wsRtt,.95) + "ms p99=" + pct(r.wsRtt,.99) + "ms jitterP95=" + jit(r.wsRtt) + "ms",
              "FPS(2s)=" + Math.round(frames / 2) + " RTTmovimentoEMA=" + Math.round(coop.rttMs) + "ms fila=" + coop.pendingMoves.length,
              "UA=" + navigator.userAgent
            ].join("\n");
          });
        };
      }
      function initCoop() {
        buildInGameUi();
        initLatencyLab();
        var q = new URLSearchParams(location.search);
        var convite = q.get("convite") || q.get("invite");
        if (convite) {
          coop.inviteDraft = inviteFromText(convite);
          /* r150/leva72: segredo sai da URL ao ser lido (histórico,
             cache e referrer não guardam o código). */
          try {
            var limpa = new URL(location.href);
            limpa.searchParams.delete("convite");
            limpa.searchParams.delete("invite");
            history.replaceState(null, "", limpa.toString());
          } catch (e) {}
        }
        else if (q.get("campaign") && q.get("invite"))
          coop.inviteDraft = q.get("invite");
        renderTitle();
        document.addEventListener("aldenor:title:coop", function () {
          renderTitle();
        });
      }
      if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", initCoop);
      else initCoop();
    })();
