
    /* ============================================================
       TELA INICIAL INTEGRADA — módulo do artefato isolado
       aldenor-tela-inicial, encapsulado em IIFE dentro de
       #aldenorTitle. Contrato: window.AldenorTitle.configure({
       onContinue(payload, meta), onNewGame({name, difficulty, appearance}),
       onLoadGame(payload, meta), onSettings(settings),
       settings (valores iniciais reais), validateSave(payload),
       regionLabel(payload) }) + CustomEvents aldenor:title:*.
       Handler devolvendo true assume a transição (entrar no jogo);
       setActive(false) para cenário, teclas e tema de abertura.
       ============================================================ */
    (function () {

      "use strict";
      /* ============================================================
         ALDENOR — Tela inicial (módulo isolado)
         Integração: window.AldenorTitle.configure({
           onContinue(payload, meta), onNewGame({name, difficulty, appearance}),
           onLoadGame(payload, meta), onSettings(settings)
         }) — se um handler devolver true, ele assume a transição;
         sem handler, a tela mostra o cartão de capítulo.
         Também emite CustomEvents "aldenor:title:*" no document.
         Save: lê (nunca escreve) o autosave existente
         "aldenor.autosave.v3" (a chave não muda; o conteúdo já sai
         em v4) e valida códigos v4/v3 (checksum CRC32) e legados
         v2, nos mesmos formatos do jogo principal. Saves v3/v2 são
         migrados em memória com os padrões do Capítulo II.
         ============================================================ */
      var root = document.getElementById("aldenorTitle");
      var handlers = {};
      var active = true; // falso depois de entrar no jogo: sem loop, sem teclas, sem áudio do título
      var settings = {
        musicVolume: 0.7, sfxVolume: 0.8,
        /* Escolha explícita do jogador (mesma chave do jogo) vence
           o prefers-reduced-motion do sistema, que é só o padrão
           inicial (correção 2026-12-12). */
        reduceMotion: (function () {
          try {
            var stored = window.localStorage.getItem("aldenor.a11y.motion");
            if (stored !== null) return stored === "1";
          } catch (e) {}
          return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        })(),
        atmosphere: true
      };
      function emit(name, detail) {
        document.dispatchEvent(new CustomEvent("aldenor:title:" + name, { detail: detail }));
      }
      function cleanName(v) {
        if (typeof v !== "string") return "Kael";
        /* r106 (L14-1): Unicode íntegro — NFC, sem controle/bidi/
         zero-width, corte por code point (não parte emoji/acento). */
      var n = Array.from(v.normalize("NFC")
        .replace(/[<>&"'`\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
        .trim()).slice(0, 12).join("");
        return n || "Kael";
      }

      /* ---------- Cooperativo (ALDENOR 4.0, Missão 05) ----------
         O menu principal ganha "Cooperativo — Companheiros do
         Amanhecer" sem depender de ?coop=1 (a flag continua
         aceita). Botão e folha são injetados aqui porque o
         template não muda; o conteúdo da folha (criar/entrar/
         continuar/recuperar e o lobby da dupla) é renderizado
         pelo cliente coop (25-multiplayer-flag.js) em #atCoopBody,
         na mesma identidade bronze/marfim das outras folhas. */
      (function injectCoopMenu() {
        var nav = root.querySelector("nav.menu");
        if (!nav || nav.querySelector('[data-open="coop"]')) return;
        var btn = document.createElement("button");
        btn.className = "menu-btn menu-btn-coop";
        btn.type = "button";
        btn.dataset.open = "coop";
        btn.innerHTML = "Cooperativo<small>Companheiros do Amanhecer</small>";
        nav.insertBefore(btn, nav.querySelector('[data-open="settings"]'));
        var sheet = document.createElement("section");
        sheet.className = "sheet sheet-coop";
        sheet.id = "atSheet-coop";
        sheet.setAttribute("role", "dialog");
        sheet.setAttribute("aria-modal", "true");
        sheet.setAttribute("aria-labelledby", "atCoopTitle");
        sheet.hidden = true;
        sheet.innerHTML =
          '<h2 id="atCoopTitle">Cooperativo</h2>' +
          '<div class="sheet-rule"></div>' +
          '<p class="coop-subtitle">Companheiros do Amanhecer</p>' +
          '<div id="atCoopBody"></div>' +
          '<div class="btn-row"><button class="at-act-btn ghost" type="button" ' +
          "data-close>Voltar</button></div>";
        root.insertBefore(sheet, document.getElementById("atFadeVeil"));
      })();

      /* ---------- Save: decodificação e validação (formatos do jogo) ---------- */
      var CRC32_TABLE = (function () {
        var t = [];
        for (var n = 0; n < 256; n++) {
          var c = n;
          for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
          t[n] = c >>> 0;
        }
        return t;
      })();
      function crc32(str) {
        var bytes = unescape(encodeURIComponent(str));
        var crc = 0xFFFFFFFF;
        for (var i = 0; i < bytes.length; i++)
          crc = CRC32_TABLE[(crc ^ bytes.charCodeAt(i)) & 0xFF] ^ (crc >>> 8);
        return (crc ^ 0xFFFFFFFF) >>> 0;
      }
      function canonicalJSON(v, prof) {
        if ((prof || 0) > 64) throw new Error("profundidade"); // leva179
        if (v === null || typeof v !== "object") return JSON.stringify(v);
        if (Array.isArray(v)) {
          var parts = [];
          for (var i = 0; i < v.length; i++) parts.push(canonicalJSON(v[i], (prof || 0) + 1));
          return "[" + parts.join(",") + "]";
        }
        var keys = Object.keys(v).sort(), out = [];
        for (var j = 0; j < keys.length; j++)
          out.push(JSON.stringify(keys[j]) + ":" + canonicalJSON(v[keys[j]], (prof || 0) + 1));
        return "{" + out.join(",") + "}";
      }
      function b64Decode(code) { return decodeURIComponent(escape(atob(code.replace(/\s+/g, "")))); }
      function validateCore(p) {
        function bad(msg) { return { ok: false, error: msg }; }
        if (!p || typeof p !== "object" || Array.isArray(p))
          return bad("Save recusado: o conteúdo não é um save válido de Aldenor.");
        var nums = {
          px: [0, 29], py: [0, 19], hp: [0, 9999], maxHp: [1, 9999],
          mp: [0, 9999], maxMp: [0, 9999], lvl: [1, 99], gold: [0, 99999999]
        };
        for (var key in nums) {
          var v = p[key];
          if (typeof v !== "number" || !isFinite(v) || v < nums[key][0] || v > nums[key][1])
            return bad("Save recusado: o campo “" + key + "” está ausente ou fora do intervalo válido.");
        }
        /* Com a cerimônia concluída (duas marcas), HP/MP correntes podem
           passar dos máximos persistidos até o máximo derivado da classe;
           o teto exato é conferido pela validação completa do jogo. */
        var cerDoneTitle = !!(p.quests && typeof p.quests === "object" &&
          p.quests.cerimonia_eldrin === "done" && p.capitulo2 === true);
        if (!cerDoneTitle && typeof p.hp === "number" && typeof p.maxHp === "number" && p.hp > p.maxHp)
          return bad("Save recusado: o campo “hp” está acima de “maxHp”.");
        if (!cerDoneTitle && typeof p.mp === "number" && typeof p.maxMp === "number" && p.mp > p.maxMp)
          return bad("Save recusado: o campo “mp” está acima de “maxMp”.");
        if (p.mapId !== undefined && p.mapId !== "vila" && p.mapId !== "cripta") {
          /* Regiões do Capítulo II: a trava é a cerimônia de Eldrin com
             as DUAS marcas (quests.cerimonia_eldrin === "done" E
             capitulo2 === true); classe padrão ou qualquer marca
             isolada não liberam a entrada. A Costa (Fase 3) já existe;
             Minas/Coração seguem indisponíveis nesta versão. */
          var newRegions = ["costa_do_naufragio", "minas_de_brasa", "coracao_da_mina"];
          if (newRegions.indexOf(p.mapId) >= 0) {
            var cer = p.quests && typeof p.quests === "object" ? p.quests.cerimonia_eldrin : undefined;
            if (cer !== "done" || p.capitulo2 !== true)
              return bad("Save recusado: conclua a cerimônia de Eldrin para acessar esta região.");
            if (p.mapId !== "costa_do_naufragio") {
              /* Minas/Coração (Fase 6): além da cerimônia, o Fragmento
                 da Maré; guardas de posição iguais às do jogo. */
              var mq = p.quests || {};
              /* Fase 7: nos tiers 1–3 a posse antiga da Maré não
                 abre as Minas — vale a vitória da Rainha do ciclo. */
              var tierT = p.ngPlus && typeof p.ngPlus === "object" &&
                typeof p.ngPlus.tier === "number" ? p.ngPlus.tier : 0;
              var mareOk = tierT > 0 ? mq.costa_rainha === "done"
                : mq.fragmento_da_mare === "done";
              if (!mareOk)
                return bad("Save recusado: as Minas de Brasa pedem o Fragmento da Maré (Harpia Rainha, na Costa).");
              var mpx = typeof p.px === "number" ? p.px : 0;
              var mpy = typeof p.py === "number" ? p.py : 0;
              if (p.mapId === "minas_de_brasa") {
                if (mpx >= 9 && mq.fumaca_nas_montanhas !== "active" && mq.fumaca_nas_montanhas !== "done")
                  return bad("Save recusado: posição na galeria da fumaça sem aceitar Fumaça nas montanhas com Brann.");
                if (mpx >= 17 && mq.minas_vigia_da_galeria !== "done")
                  return bad("Save recusado: posição no pátio das forjas sem vencer o Morcego de Fumaça.");
                if (mpx >= 24 && mq.minas_salamandra_do_patio !== "done")
                  return bad("Save recusado: posição no portão da mina sem vencer a Salamandra de Brasa.");
              } else {
                if (mpx >= 7 && mq.o_coracao_da_mina !== "active" && mq.o_coracao_da_mina !== "done")
                  return bad("Save recusado: posição além da boca do poço sem aceitar O Coração da Mina com Brann.");
                if (mpy >= 13 && mpx >= 19 && mq.minas_golem_dos_trilhos !== "done")
                  return bad("Save recusado: posição nas salas 05/06 sem vencer o Golem dos trilhos.");
                if (mpy <= 11 && mpx >= 25 && mq.minas_cultista_da_chamine !== "done")
                  return bad("Save recusado: posição na sala 07 sem vencer a dupla das chaminés.");
                if (mpy <= 5 && mpx <= 23 && mq.minas_salamandra_do_canal !== "done")
                  return bad("Save recusado: posição nas salas 08–10 sem vencer a Salamandra do canal.");
                if (mpy <= 5 && mpx <= 17 && mq.minas_golem_dos_moldes !== "done")
                  return bad("Save recusado: posição nas salas 09/10 sem vencer o Golem dos moldes.");
              }
            }
            /* Guardas de progresso da Costa: ninguém salta a passagem
               do Brigão nem a escada do farol por destino direto. */
            var q = p.quests || {};
            if (typeof p.px === "number" && p.px > 10 && q.costa_entrada_brigao !== "done")
              return bad("Save recusado: posição além da passagem da Costa sem vencer o Brigão da entrada.");
            if (typeof p.px === "number" && typeof p.py === "number" &&
                p.px >= 21 && p.py <= 6 &&
                q.a_rainha_do_farol !== "active" && q.costa_rainha !== "done")
              return bad("Save recusado: posição no topo do Farol Partido sem a missão da Rainha.");
          } else {
            return bad("Save recusado: mapa desconhecido no save.");
          }
        }
        if (p.player !== undefined) {
          if (!p.player || typeof p.player !== "object" || Array.isArray(p.player))
            return bad("Save recusado: o campo “player” está inválido.");
          if (p.player.class !== undefined &&
              ["cavaleiro", "patrulheiro", "mago", "ladino", "clerigo"].indexOf(p.player.class) < 0)
            return bad("Save recusado: a classe “" + String(p.player.class) + "” não existe.");
        }
        if (p.capitulo2 !== undefined && typeof p.capitulo2 !== "boolean")
          return bad("Save recusado: o campo “capitulo2” deveria ser verdadeiro ou falso.");
        /* Fechamento (Dois de três): marcas booleanas validadas como
           vieram, antes dos defaults; as duas marcas de conclusão
           devem coincidir e a pendência exige ambas verdadeiras. */
        if (p.capitulo2Concluido !== undefined && typeof p.capitulo2Concluido !== "boolean")
          return bad("Save recusado: o campo “capitulo2Concluido” deveria ser verdadeiro ou falso.");
        var fqT = (p.quests && typeof p.quests === "object" && !Array.isArray(p.quests)) ? p.quests : {};
        var fKeysT = ["dois_de_tres", "dois_de_tres_balsamo_pendente"];
        for (var fkt = 0; fkt < fKeysT.length; fkt++)
          if (fqT[fKeysT[fkt]] !== undefined && typeof fqT[fKeysT[fkt]] !== "boolean")
            return bad("Save recusado: o campo “quests." + fKeysT[fkt] + "” deveria ser verdadeiro ou falso.");
        var fDoisT = fqT.dois_de_tres === undefined ? false : fqT.dois_de_tres;
        var fConclT = p.capitulo2Concluido === undefined ? false : p.capitulo2Concluido;
        var fPendT = fqT.dois_de_tres_balsamo_pendente === undefined ? false : fqT.dois_de_tres_balsamo_pendente;
        if (fDoisT !== fConclT)
          return bad("Save recusado: as marcas de conclusão do Capítulo II não coincidem.");
        if (fPendT && !(fDoisT && fConclT))
          return bad("Save recusado: há um Bálsamo da Mina pendente sem o Capítulo II concluído.");
        if (p.skillPoints !== undefined &&
            (typeof p.skillPoints !== "number" || Math.floor(p.skillPoints) !== p.skillPoints ||
             p.skillPoints < 0 || p.skillPoints > 1000000))
          return bad("Save recusado: o campo “skillPoints” tem valor inválido.");
        /* Fase 7: extensão ngPlus — tier inteiro 0–3 quando presente. */
        if (p.ngPlus !== undefined) {
          if (!p.ngPlus || typeof p.ngPlus !== "object" || Array.isArray(p.ngPlus))
            return bad("Save recusado: o campo “ngPlus” está inválido.");
          if (p.ngPlus.tier !== undefined &&
              (typeof p.ngPlus.tier !== "number" || Math.floor(p.ngPlus.tier) !== p.ngPlus.tier ||
               p.ngPlus.tier < 0 || p.ngPlus.tier > 3))
            return bad("Save recusado: o tier de Novo Jogo+ “" +
              String(p.ngPlus.tier) + "” é inválido (0 a 3).");
        }
        /* Fase 5: extensão desafio — tipos conhecidos validados,
           campos desconhecidos preservados. */
        if (p.desafio !== undefined) {
          if (!p.desafio || typeof p.desafio !== "object" || Array.isArray(p.desafio))
            return bad("Save recusado: o campo “desafio” está inválido.");
          if (p.desafio.preset !== undefined &&
              ["conto", "aventura", "desafio"].indexOf(p.desafio.preset) < 0)
            return bad("Save recusado: o preset de dificuldade “" +
              String(p.desafio.preset) + "” não existe.");
          if (p.desafio.reliquias !== undefined) {
            if (!p.desafio.reliquias || typeof p.desafio.reliquias !== "object" ||
                Array.isArray(p.desafio.reliquias))
              return bad("Save recusado: o campo “desafio.reliquias” está inválido.");
            var relKeysT = ["vigor", "semPocoes", "semFuga"];
            for (var rkt = 0; rkt < relKeysT.length; rkt++) {
              var rvt = p.desafio.reliquias[relKeysT[rkt]];
              if (rvt !== undefined && typeof rvt !== "boolean")
                return bad("Save recusado: a relíquia “" + relKeysT[rkt] +
                  "” deveria ser verdadeira ou falsa.");
            }
          }
          if (p.desafio.aperto !== undefined && typeof p.desafio.aperto !== "boolean")
            return bad("Save recusado: o campo “desafio.aperto” deveria ser verdadeiro ou falso.");
        }
        return { ok: true };
      }
      /* Migração v3→v4 (e v2→v3→v4): padrões do Capítulo II sem
         tocar em nenhum campo antigo. Classe padrão Cavaleiro não
         altera atributos gravados — multiplicadores só valem quando
         o cálculo de classe for ativado, numa fase futura. */
      function applyV4Defaults(p) {
        if (!p.player || typeof p.player !== "object" || Array.isArray(p.player)) p.player = {};
        if (p.player.class === undefined) p.player.class = "cavaleiro";
        if (p.capitulo2 === undefined) p.capitulo2 = false;
        if (p.capitulo2Concluido === undefined) p.capitulo2Concluido = false;
        if (!p.quests || typeof p.quests !== "object" || Array.isArray(p.quests)) p.quests = {};
        if (p.quests.dois_de_tres === undefined) p.quests.dois_de_tres = false;
        if (p.quests.dois_de_tres_balsamo_pendente === undefined)
          p.quests.dois_de_tres_balsamo_pendente = false;
        if (p.skillPoints === undefined) p.skillPoints = 0;
        /* Fase 5: defaults da extensão desafio após o checksum. */
        if (!p.desafio || typeof p.desafio !== "object" || Array.isArray(p.desafio))
          p.desafio = { preset: "aventura",
            reliquias: { vigor: false, semPocoes: false, semFuga: false }, aperto: false };
        if (p.desafio.preset === undefined) p.desafio.preset = "aventura";
        if (!p.desafio.reliquias || typeof p.desafio.reliquias !== "object" ||
            Array.isArray(p.desafio.reliquias)) p.desafio.reliquias = {};
        ["vigor", "semPocoes", "semFuga"].forEach(function (k) {
          if (p.desafio.reliquias[k] === undefined) p.desafio.reliquias[k] = false;
        });
        if (p.desafio.aperto === undefined) p.desafio.aperto = false;
        /* Fase 7: defaults de NG+ após o checksum — legado sem o
           campo (mesmo com o Capítulo II concluído) começa no tier 0,
           preservando chaves desconhecidas da extensão. */
        if (!p.ngPlus || typeof p.ngPlus !== "object" || Array.isArray(p.ngPlus))
          p.ngPlus = { tier: 0 };
        if (p.ngPlus.tier === undefined) p.ngPlus.tier = 0;
        return p;
      }
      function decodeSave(code) {
        function bad(msg) { return { ok: false, error: msg }; }
        if (code && String(code).length > 512 * 1024) return bad("Código grande demais (limite 512 KB)."); // leva179 teto titulo
        if (!code || !String(code).trim())
          return bad("Nenhum código informado. Cole um código de save e tente de novo.");
        var text;
        try { text = b64Decode(String(code).trim()); }
        catch (e) { return bad("Código inválido: não foi possível decodificar o texto. Confira se copiou o código inteiro, sem cortes."); }
        var obj;
        try { obj = JSON.parse(text); }
        catch (e) { return bad("Código inválido: o conteúdo decodificado não é um save reconhecível (JSON inválido ou código truncado)."); }
        if (!obj || typeof obj !== "object" || Array.isArray(obj))
          return bad("Código inválido: o conteúdo não é um save de Aldenor.");
        var isEnvelope = obj.schemaVersion !== undefined || obj.checksum !== undefined || obj.meta !== undefined;
        if (isEnvelope) {
          if (typeof obj.schemaVersion !== "number" || !isFinite(obj.schemaVersion))
            return bad("Save recusado: o campo “schemaVersion” está ausente ou inválido.");
          if (obj.schemaVersion > 4)
            return bad("Save recusado: este código é da versão " + obj.schemaVersion + " do save, mais nova que a suportada (versão 4).");
          if (obj.schemaVersion < 3)
            return bad("Save recusado: envelope de save em formato antigo (versão " + obj.schemaVersion + ") não é aceito. Exporte o save de novo no jogo.");
          if (obj.meta && obj.meta.game !== undefined && obj.meta.game !== "aldenor")
            return bad("Save recusado: este código não pertence ao jogo Aldenor.");
          if (obj.meta && obj.meta.version !== undefined &&
              obj.meta.version !== (obj.schemaVersion === 4 ? "4.0" : "3.0"))
            return bad("Save recusado: a versão declarada no envelope não confere com o formato do save.");
          if (!obj.payload || typeof obj.payload !== "object" || Array.isArray(obj.payload))
            return bad("Save recusado: o envelope não traz um payload válido.");
          if (typeof obj.checksum !== "number" || !isFinite(obj.checksum))
            return bad("Save recusado: o envelope não traz um checksum válido.");
          var sumT; try { sumT = crc32(canonicalJSON(obj.payload)); } catch (e) { return bad("Save recusado: conteúdo aninhado demais."); }
          if (sumT !== (obj.checksum >>> 0))
            return bad("Save recusado: o checksum não confere — o código está corrompido ou foi alterado.");
          var valE = validateCore(obj.payload);
          if (!valE.ok) return valE;
          if (handlers.validateSave) { var gvE = handlers.validateSave(obj.payload); if (!gvE.ok) return gvE; }
          applyV4Defaults(obj.payload); // só depois do checksum e da validação
          return { ok: true, payload: obj.payload, migrated: obj.schemaVersion < 4, fromVersion: obj.schemaVersion };
        }
        var valL = validateCore(obj);
        if (!valL.ok) return valL;
        if (handlers.validateSave) { var gvL = handlers.validateSave(obj); if (!gvL.ok) return gvL; }
        applyV4Defaults(obj);
        return { ok: true, payload: obj, migrated: true, fromVersion: 2 };
      }
      /* Região a partir da posição, espelhando as faixas do biomeAt do jogo. */
      function regionLabel(p) {
        if (handlers.regionLabel && p) {
          try { return handlers.regionLabel(p); } catch (e) { /* cai no rótulo local */ }
        }
        if (!p) return "Pedraverde";
        if (p.mapId === "cripta") return "Cripta Sombria";
        if (p.mapId === "costa_do_naufragio") return "Costa do Naufrágio";
        if (p.mapId === "minas_de_brasa") return "Minas de Brasa";
        if (p.mapId === "coracao_da_mina") return "Coração da Mina";
        var x = p.px, y = p.py;
        if (typeof x !== "number" || typeof y !== "number") return "Pedraverde";
        if (y <= 2) return "Fortaleza Negra";
        if (x >= 19 && y >= 8) return "Lago";
        return y < 12 ? "Floresta" : "Pedraverde";
      }
      function fmtSaveDate(iso) {
        if (!iso) return "";
        var d = new Date(iso);
        if (isNaN(d.getTime())) return "";
        return d.toLocaleDateString("pt-BR") + " às " +
          d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      }
      function readAutosave() {
        var raw = null, when = null;
        try {
          raw = window.localStorage.getItem("aldenor.autosave.v3");
          when = window.localStorage.getItem("aldenor.autosave.time");
        } catch (e) {
          return { ok: false, unavailable: true, error: "Save automático indisponível neste navegador ou modo de navegação. O save por código continua funcionando." };
        }
        var res = raw ? decodeSave(raw) : { ok: false, empty: true };
        if (!res.ok) { // leva192: anel .bak1..3 como fallback do Continuar
          for (var bi = 1; bi <= 3; bi++) {
            var bak = null;
            try { bak = window.localStorage.getItem("aldenor.autosave.v3.bak" + bi); } catch (e) {}
            if (!bak) continue;
            var rb = decodeSave(bak);
            if (rb.ok) return { ok: true, payload: rb.payload, savedAt: when, recovered: true, backup: bi };
          }
          if (!raw) return { ok: false, empty: true };
          return { ok: false, error: "Save automático ignorado: " + res.error + " Nada foi apagado do seu progresso." };
        }
        return { ok: true, payload: res.payload, savedAt: when };
      }
      function saveSummary(p, savedAt) {
        return cleanName(p.name) + " · Nv " + p.lvl + " · " + regionLabel(p) +
          (savedAt ? " · salvo em " + fmtSaveDate(savedAt) : "");
      }

      /* ---------- Áudio: tema procedural + efeitos (só após interação) ---------- */
      var AC = null, musicGain = null, sfxGain = null, musicTimer = null, chordIdx = 0, noiseStarted = false;
      function ensureAudio() {
        if (AC) { if (AC.state === "suspended") AC.resume(); return true; }
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return false;
        AC = new Ctx();
        var master = AC.createDynamicsCompressor();
        master.connect(AC.destination);
        musicGain = AC.createGain(); musicGain.gain.value = settings.musicVolume * 0.5; musicGain.connect(master);
        sfxGain = AC.createGain(); sfxGain.gain.value = settings.sfxVolume * 0.6; sfxGain.connect(master);
        startWind();
        return true;
      }
      function startWind() {
        if (noiseStarted || !AC) return;
        noiseStarted = true;
        var len = AC.sampleRate * 2;
        var buf = AC.createBuffer(1, len, AC.sampleRate);
        var data = buf.getChannelData(0), last = 0;
        for (var i = 0; i < len; i++) {
          var white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.2;
        }
        var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        var filt = AC.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 420;
        var g = AC.createGain(); g.gain.value = 0.05;
        var lfo = AC.createOscillator(); lfo.frequency.value = 0.07;
        var lfoG = AC.createGain(); lfoG.gain.value = 0.025;
        lfo.connect(lfoG); lfoG.connect(g.gain);
        src.connect(filt); filt.connect(g); g.connect(musicGain);
        src.start(); lfo.start();
      }
      var CHORDS = [
        [146.83, 220.0, 293.66, 349.23],
        [116.54, 174.61, 233.08, 293.66],
        [174.61, 261.63, 349.23, 440.0],
        [110.0, 164.81, 220.0, 329.63]
      ];
      var MELODY = [587.33, 523.25, 466.16, 440.0, 349.23, 440.0, 523.25, 587.33, 698.46, 587.33, 523.25, 440.0];
      function padChord(freqs, when, dur) {
        freqs.forEach(function (f, i) {
          [-4, 4].forEach(function (cents) {
            var o = AC.createOscillator(); o.type = i === 0 ? "sine" : "triangle";
            o.frequency.value = f; o.detune.value = cents;
            var flt = AC.createBiquadFilter(); flt.type = "lowpass"; flt.frequency.value = 900;
            var g = AC.createGain();
            g.gain.setValueAtTime(0, when);
            g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.055, when + dur * 0.35);
            g.gain.linearRampToValueAtTime(0, when + dur);
            o.connect(flt); flt.connect(g); g.connect(musicGain);
            o.start(when); o.stop(when + dur + 0.1);
          });
        });
      }
      function pluck(freq, when, vol) {
        var o = AC.createOscillator(); o.type = "triangle"; o.frequency.value = freq;
        var o2 = AC.createOscillator(); o2.type = "sine"; o2.frequency.value = freq * 2;
        var g = AC.createGain(), g2 = AC.createGain();
        g.gain.setValueAtTime(vol, when);
        g.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
        g2.gain.setValueAtTime(vol * 0.35, when);
        g2.gain.exponentialRampToValueAtTime(0.0001, when + 1.1);
        var delay = AC.createDelay(1); delay.delayTime.value = 0.42;
        var fb = AC.createGain(); fb.gain.value = 0.32;
        var wet = AC.createGain(); wet.gain.value = 0.35;
        o.connect(g); o2.connect(g2); g.connect(musicGain); g2.connect(musicGain);
        g.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(musicGain);
        o.start(when); o.stop(when + 2.6); o2.start(when); o2.stop(when + 1.3);
      }
      function scheduleMusic() {
        if (!AC || settings.musicVolume <= 0) return;
        var now = AC.currentTime + 0.06;
        padChord(CHORDS[chordIdx % CHORDS.length], now, 9);
        var notes = 2 + Math.floor(Math.random() * 3);
        for (var i = 0; i < notes; i++) {
          if (Math.random() < 0.82)
            pluck(MELODY[Math.floor(Math.random() * MELODY.length)], now + 0.8 + i * 2.1 + Math.random() * 0.7, 0.075);
        }
        chordIdx++;
      }
      function startMusic() {
        if (!ensureAudio() || musicTimer) return;
        scheduleMusic();
        musicTimer = setInterval(scheduleMusic, 8000);
      }
      function tone(freq, dur, type, vol, delaySec) {
        if (!AC || settings.sfxVolume <= 0) return;
        var t = AC.currentTime + (delaySec || 0);
        var o = AC.createOscillator(); o.type = type || "triangle"; o.frequency.value = freq;
        var g = AC.createGain();
        g.gain.setValueAtTime(vol || 0.08, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(sfxGain);
        o.start(t); o.stop(t + dur + 0.05);
      }
      var sfx = {
        hover: function () { tone(880, 0.07, "sine", 0.028); },
        select: function () { tone(659.25, 0.16, "triangle", 0.09); tone(987.77, 0.24, "triangle", 0.07, 0.07); },
        back: function () { tone(523.25, 0.14, "triangle", 0.07); tone(392, 0.2, "triangle", 0.06, 0.06); },
        error: function () { tone(196, 0.28, "sawtooth", 0.045); },
        fanfare: function () {
          [293.66, 440, 587.33, 880].forEach(function (f, i) { tone(f, 0.5, "triangle", 0.1, i * 0.13); });
          tone(1174.66, 0.9, "sine", 0.06, 0.55);
        }
      };
      document.addEventListener("visibilitychange", function () {
        if (!AC) return;
        if (document.hidden) AC.suspend();
        else if (active && settings.musicVolume > 0) AC.resume();
      });
      ["pointerdown", "keydown"].forEach(function (ev) {
        document.addEventListener(ev, function () {
          if (!active) return; // dentro do jogo, quem toca é a trilha do jogo
          if (settings.musicVolume > 0) startMusic();
          else ensureAudio();
        });
      });

      /* ---------- Cenário: um mundo largo, dois enquadramentos ----------
         Mundo interno único de 1280×1080 unidades; a câmera faz cover-fit
         e desloca o centro conforme o aspecto (desktop largo × retrato
         estreito). O núcleo seguro (castelo + estrada) fica no centro-
         direita; laterais, topo e base são cenário descartável.
         Horizonte a 430/1080 = 40% do mundo. Sol baixo à direita: faces
         direitas quentes, sombras frias à esquerda, em todos os planos.
         Perspectiva atmosférica (mistura rumo à cor do céu do horizonte):
         longe ~80%, montanha do castelo ~50%, colinas médias ~25%,
         primeiro plano 0%. Castelo distante: claro, frio, sem preto. */
      var scene = document.getElementById("atScene");
      var sctx = scene.getContext("2d");
      var WORLD = { w: 1280, h: 1080, horizon: 430 };
      var view = { vw: 390, vh: 844, scale: 1, cx: 790, cy: 540, portrait: true };
      var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      var sceneRaf = null, sceneStart = performance.now();

      function resizeScene() {
        view.vw = window.innerWidth; view.vh = window.innerHeight;
        var aspect = view.vw / Math.max(1, view.vh);
        view.portrait = aspect < 0.9;
        /* centro da câmera interpola entre retrato (foco no castelo) e desktop (vista larga) */
        var t = (Math.log(aspect) - Math.log(0.462)) / (Math.log(1.6) - Math.log(0.462));
        t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
        view.cx = 790 + (640 - 790) * t;
        view.cy = 540 + (500 - 540) * t;
        view.scale = Math.max(view.vw / WORLD.w, view.vh / WORLD.h); /* cover-fit */
        /* backing em baixa resolução: pixel de ~2,4px CSS, teto bem abaixo de DPR 2 */
        var pxScale = 0.42;
        scene.width = Math.max(120, Math.round(view.vw * pxScale));
        scene.height = Math.max(120, Math.round(view.vh * pxScale));
        view.pxScale = scene.width / view.vw;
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
        /* uma só família de partículas: vaga-lumes, 2 camadas de profundidade */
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
      /* fita com largura variável ao longo de uma curva suave (estrada/rio) */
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
          [[0, "#0c1230"], [0.3, "#232c58"], [0.52, "#47456e"], [0.7, "#85616e"],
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
        /* ciclo ambiente 1: nuvens planas derivando devagar (~110s) */
        for (var ci = 0; ci < 4; ci++) {
          var cxp = ((ci * 397 + 120 + t * (3.1 + ci * 0.7)) % 1750) - 320;
          var cyp = 6 + ci * 74, cw = 210 - ci * 22;
          rect(c, cxp, cyp, cw, 10, "rgba(36,42,78,.26)");
          rect(c, cxp + cw * 0.2, cyp - 8, cw * 0.52, 8, "rgba(36,42,78,.26)");
          rect(c, cxp + cw * 0.12, cyp + 12, cw * 0.7, 4, "rgba(244,175,110,.16)");
        }
      }
      function drawFarRange(c) {
        /* chão do vale atrás de tudo, na família fria do amanhecer */
        c.fillStyle = cachedGrad("valley", function () {
          var valley = c.createLinearGradient(0, WORLD.horizon, 0, 760);
          valley.addColorStop(0, "#6a6c92"); valley.addColorStop(0.45, "#454e74");
          valley.addColorStop(1, "#2c3a58");
          return valley;
        });
        c.fillRect(-260, WORLD.horizon, 1800, 640);
        /* plano distante: ~80% rumo ao céu, sem preto, detalhe mínimo */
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
        /* pinheiros minúsculos no cume: pista de escala do plano distante (1×) */
        for (var i = 0; i < farPines.length; i++)
          pine(c, farPines[i].x, farPines[i].y, farPines[i].h, "#5d6288", "#5d6288", null);
      }
      function drawCastleMountain(c, t) {
        /* a montanha do castelo: base rochosa larga, nicho no pico */
        poly(c, [[520, 680], [620, 548], [700, 492], [770, 456], [972, 456], [1046, 498],
                 [1120, 572], [1200, 680]], "#4a4f74");
        poly(c, [[870, 456], [972, 456], [1046, 498], [1120, 572], [1200, 680], [900, 680],
                 [902, 540]], "#5d5a7c"); /* face direita, banhada pelo sol */
        poly(c, [[700, 492], [770, 456], [830, 456], [800, 560], [720, 620], [620, 548]], "#3e4468");
        /* estratos da rocha + contorno dourado nas arestas voltadas ao sol */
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
        /* sombra de contato sob as muralhas */
        poly(c, [[772, 460], [968, 460], [990, 478], [750, 478]], "#333a5e");

        /* Fortaleza Negra assentada no nicho — fria e clara pela distância */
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
        /* portão: arco escuro com o único brilho quente do plano distante */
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
        /* estrada em zigue-zague descendo a montanha (≥3 curvas até o portão) */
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
        /* colinas médias (~25% de névoa) sobrepondo o pé da montanha e
           escondendo a estrada por um trecho */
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
        /* estrada reaparece atrás da colina e desce em S pelo vale */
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
        /* fogueira embaixo à esquerda: contrapeso quente do castelo */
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
      /* moldura de primeiro plano: só borda inferior + galho à esquerda,
         ≤12% da altura, nunca sobre o castelo (terço direito) */
      function drawFrame(c) {
        var vw = view.vw, vh = view.vh, dark = "#060d1a";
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
        /* parallax 0,05 → 1 de trás para frente; amplitude pela metade no retrato */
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
        drawCastleMountain(c, t);
        fogLayer(c, 472, t, 7, 0.1, 60); /* névoa no pé do castelo */
        c.restore();
        c.save(); c.translate(offX * 0.75, offY * 0.75);
        drawMidHills(c, t);
        fogLayer(c, 676, t, -5, 0.09, 300); /* névoa do vale, sentido oposto */
        c.restore();
        c.save(); c.translate(offX, offY);
        drawNearGround(c, t);
        drawFireflies(c, t);
        c.restore();
        c.setTransform(view.pxScale, 0, 0, view.pxScale, 0, 0);
        drawFrame(c);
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
        /* prefers-reduced-motion / ajuste / jogo aberto: sem loop JS */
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
      /* Herói detalhado da prévia, desenhado a partir da aparência
         escolhida (pele, cabelo/elmo, traje, acessório). */
      function drawKael(canvas, t, appRaw) {
        if (!canvas) return;
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appRaw);
        var skin = AP.SKIN_TONES[app.skin], hair = AP.HAIR_COLORS[app.hairColor];
        var outfit = AP.OUTFIT_COLORS[app.outfitColor];
        var eye = AP.EYE_COLORS[app.eyeColor].main;
        var c = canvas.getContext("2d");
        var bob = settings.reduceMotion ? 0 : Math.round(Math.sin(t * 2.2) * 0.8);
        var capeSway = settings.reduceMotion ? 0 : Math.round(Math.sin(t * 2.2 + 0.6) * 1.2);
        c.clearRect(0, 0, 48, 64);
        function r(x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y + bob, w, h); }
        c.fillStyle = "rgba(0,0,0,.4)";
        c.beginPath(); c.ellipse(24, 61, 13, 3, 0, 0, 6.29); c.fill();
        if (app.accessory === 2) { /* capa */
          r(13 + capeSway, 20, 5, 30, "#6e2233");
          r(30 - capeSway, 20, 5, 28, "#5e1c2b");
          r(15 + capeSway, 46, 4, 6, "#571826");
          r(29 - capeSway, 44, 4, 6, "#4c1420");
        }
        if (app.hairStyle === 3) { /* rabo de cavalo atrás do ombro */
          r(31, 7, 4, 20, hair.shade);
          r(32, 25, 3, 6, hair.shade);
          r(29, 5, 5, 3, "#C9A66B");
        }
        /* pernas e botas (o manto cobre até perto dos pés) */
        r(18, 42, 5, 12, outfit.dark); r(26, 42, 5, 12, outfit.main);
        r(17, 53, 7, 5, "#3a2a1c"); r(25, 53, 7, 5, "#33251a");
        r(17, 53, 7, 2, "#57402a"); r(25, 53, 7, 2, "#4c3824");
        if (app.outfit === 2) {
          r(15, 38, 18, 15, outfit.main);
          r(16, 50, 16, 4, outfit.dark);
          r(23, 38, 2, 15, outfit.light);
        }
        /* torso por traje */
        r(16, 22, 16, 16, outfit.main);
        r(16, 22, 16, 3, outfit.light);
        r(16, 22, 3, 16, outfit.light);
        r(29, 22, 3, 16, outfit.dark);
        if (app.outfit === 0) { /* armadura: placa clara e emblema */
          r(20, 25, 8, 10, outfit.light);
          r(22, 25, 4, 9, "#e8c476");
          r(23, 27, 2, 5, "#fff0c0");
        } else if (app.outfit === 1) { /* túnica: fecho no peito */
          r(22, 24, 4, 3, "#e8c476");
          r(23, 27, 2, 8, outfit.dark);
        } else if (app.outfit === 2) { /* manto: faixa central clara */
          r(23, 22, 2, 16, outfit.light);
          r(21, 24, 6, 2, "#e8c476");
        } else { /* couro: peitoral de couro e alça */
          r(19, 25, 10, 10, "#8a5a2b");
          r(19, 25, 3, 3, "#3a2a1c"); r(22, 28, 3, 3, "#3a2a1c"); r(25, 31, 3, 3, "#3a2a1c");
          r(22, 25, 4, 3, "#e8c476");
        }
        if (app.outfit !== 2) { /* cinto (o manto não usa) */
          r(16, 36, 16, 4, "#4a3421");
          r(22, 36, 5, 4, "#e8c476");
        }
        /* ombros: dragonas só na armadura */
        if (app.outfit === 0) {
          r(12, 20, 7, 6, outfit.light); r(29, 20, 7, 6, outfit.main);
          r(12, 20, 7, 2, "#d7e3f2"); r(29, 20, 7, 2, outfit.light);
        } else {
          r(13, 21, 6, 5, outfit.main); r(29, 21, 6, 5, outfit.dark);
        }
        r(11, 26, 5, 10, outfit.main);
        r(4, 27, 10, 15, "#31456e");
        r(5, 28, 8, 13, "#3d568a");
        r(8, 30, 2, 7, "#e8c476"); r(6, 32, 6, 2, "#e8c476");
        r(4, 40, 10, 3, "#26365a");
        r(32, 26, 5, 10, outfit.main);
        r(33, 35, 4, 4, skin.main);
        c.save();
        c.translate(36, 36 + bob); c.rotate(-0.62);
        c.fillStyle = "#dfe9f5"; c.fillRect(-1, -24, 3, 22);
        c.fillStyle = "#ffffff"; c.fillRect(0, -24, 1, 22);
        c.fillStyle = "#e8c476"; c.fillRect(-4, -3, 9, 3);
        c.fillStyle = "#4a3421"; c.fillRect(-1, 0, 3, 5);
        c.fillStyle = "#b03a4b"; c.fillRect(-1, 5, 3, 3);
        var glint = settings.reduceMotion ? 0.5 : 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7));
        c.fillStyle = "rgba(255,246,200," + glint + ")";
        c.fillRect(-3, -21, 7, 1.6); c.fillRect(-0.2, -24, 1.6, 7);
        c.restore();
        /* rosto */
        r(18, 8, 12, 12, skin.main);
        r(18, 8, 12, 2, skin.hi);
        r(18, 17, 12, 3, skin.shade);
        var blink = !settings.reduceMotion && (t % 4.2) > 4.05;
        if (blink) { r(20, 14, 3, 1, eye); r(26, 14, 3, 1, eye); }
        else { r(21, 13, 2, 3, eye); r(27, 13, 2, 3, eye); }
        r(23, 18, 3, 1, skin.shade);
        /* cabelo / elmo */
        if (app.hairStyle === 0) {
          r(21, 0, 6, 4, hair.main); r(19, 1, 10, 3, hair.main); r(26, 1, 3, 3, hair.shade);
          r(17, 4, 14, 6, "#d9e0ea");
          r(17, 4, 14, 2, "#f2f6fb");
          r(17, 9, 3, 8, "#d9e0ea"); r(28, 9, 3, 8, "#a9bcc7");
          r(17, 9, 14, 1, "#a9bcc7");
        } else {
          if (app.hairStyle === 4) { /* espetado */
            r(17, 1, 3, 5, hair.main); r(21, 0, 3, 6, hair.main); r(25, 1, 3, 5, hair.shade);
            r(17, 5, 14, 5, hair.main);
          } else if (app.hairStyle === 5) { /* coque */
            c.fillStyle = hair.main;
            c.beginPath(); c.ellipse(24, 3 + bob, 5, 4, 0, 0, 6.29); c.fill();
            r(26, 1, 3, 4, hair.shade);
            r(17, 5, 14, 5, hair.main);
          } else {
            r(17, 4, 14, 6, hair.main);
            r(20, 4, 5, 2, hair.shade);
          }
          r(17, 9, 3, 6, hair.main); r(28, 9, 3, 5, hair.shade);
          if (app.hairStyle === 2) { /* longo: mechas sobre os ombros */
            r(15, 8, 4, 19, hair.main);
            r(29, 8, 4, 19, hair.shade);
            r(16, 25, 3, 4, hair.main); r(29, 25, 3, 4, hair.shade);
          }
        }
        if (app.accessory === 1) { /* faixa */
          r(17, 9, 14, 3, "#C9A66B");
          r(17, 11, 14, 1, "#8a6a34");
          r(31, 10, 3, 7, "#8a6a34");
        }
        r(19, 20, 10, 3, "#c9a24d");
        r(27, 22, 3, 6, "#b08a38");
      }
      /* Mini prévia com o sprite real do jogo (frente animada, lado, costas),
         transformado pelas mesmas camadas da exploração. */
      var MINI_PAL = {
        H: "#d9e0ea", P: "#8D4145", S: "#f2c894", K: "#17212B", B: "#364B5B",
        D: "#364B5B", F: "#2a2118", A: "#8a5a2b", U: "#69547C", G: "#93A478",
        W: "#E9D9B6", R: "#e33f2e", Y: "#E9D9B6", O: "#557653", N: "#7a4a21",
        V: "#8b95a5", C: "#C9A66B", L: "#A9BCC7", E: "#E07B39", M: "#6B8A63",
        Q: "#4A3A63", T: "#2E7D8A", X: "#C9BFA5", Z: "#5E2A2E"
      };
      function drawMiniPreview(t, appRaw) {
        var cv = document.getElementById("atMiniCanvas");
        var frames = window.AldenorHeroFrames;
        if (!cv || !frames) return;
        var AP = window.AldenorAppearance;
        var app = AP.sanitize(appRaw);
        var pal = AP.heroPalette(app, MINI_PAL);
        var g = cv.getContext("2d");
        g.clearRect(0, 0, cv.width, cv.height);
        g.imageSmoothingEnabled = false;
        var seq = [0, 1, 0, 2];
        var fi = settings.reduceMotion ? 0 : seq[Math.floor(t * 6) % 4];
        var views = [
          [frames.down[fi], "down", 0],
          [frames.side, "side", 48],
          [frames.up, "up", 96]
        ];
        views.forEach(function (v) {
          var map = AP.transform(v[0], v[1], app);
          for (var row = 0; row < map.length; row++)
            for (var col = 0; col < map[row].length; col++) {
              var color = pal[map[row][col]];
              if (!color) continue;
              g.fillStyle = color;
              g.fillRect(v[2] + col * 3, row * 3, 3, 3);
            }
        });
      }
      var atKaelCanvas = document.getElementById("atKaelCanvas");
      (function animateKael() {
        var open = active && document.getElementById("atSheet-new").classList.contains("open");
        if (open) {
          var tNow = settings.reduceMotion ? 1.2 : performance.now() / 1000;
          drawKael(atKaelCanvas, tNow, appearance);
          drawMiniPreview(tNow, appearance);
        }
        if (open && !settings.reduceMotion) requestAnimationFrame(animateKael);
        else setTimeout(animateKael, 350);
      })();

      /* ---------- Painéis ---------- */
      var openSheet = null, lastFocus = null;
      function showSheet(name) {
        closeSheet(true);
        var el = document.getElementById("atSheet-" + name);
        if (!el) return;
        lastFocus = document.activeElement;
        el.hidden = false;
        requestAnimationFrame(function () { el.classList.add("open"); });
        root.dataset.panel = name;
        openSheet = name;
        if (name === "new") {
          /* r151 (leva72/64): Nova aventura nomeia a jornada que o
             autosave guarda — começar substitui o autosave. */
          var nota = document.getElementById("atNewSaveNote");
          var ra = readAutosave();
          nota.hidden = !ra.ok;
          if (ra.ok) nota.textContent = "Jornada guardada: " +
            saveSummary(ra.payload, ra.savedAt) +
            ". Começar substitui esse autosave — ao iniciar, oferecemos guardá-la num slot livre.";
          updateCreator();
        }
        var first = name === "new"
          ? document.getElementById("atNewTitle")
          : (el.querySelector("input, textarea, button:not([data-close])") || el.querySelector("button"));
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 320);
      }
      function closeSheet(instant) {
        if (!openSheet) return;
        var el = document.getElementById("atSheet-" + openSheet);
        el.classList.remove("open");
        delete root.dataset.panel;
        openSheet = null;
        if (instant) el.hidden = true;
        else setTimeout(function () { if (!el.classList.contains("open")) el.hidden = true; }, 460);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }
      var atMenuCursor = document.getElementById("atMenuCursor");
      function moveMenuCursor(btn) {
        if (!atMenuCursor || !btn) return;
        var y = btn.offsetTop + btn.offsetHeight / 2;
        atMenuCursor.style.transform = "translateY(" + y + "px) translateY(-50%)";
      }
      function setMenuActive(btn) {
        root.querySelectorAll(".menu-btn").forEach(function (b) {
          b.classList.toggle("at-active", b === btn);
        });
        moveMenuCursor(btn);
      }
      root.querySelectorAll("[data-open]").forEach(function (btn) {
        btn.addEventListener("mouseenter", function () { ensureAudio(); sfx.hover(); setMenuActive(btn); });
        btn.addEventListener("focus", function () { setMenuActive(btn); });
        btn.addEventListener("click", function () {
          ensureAudio(); sfx.select();
          btn.classList.add("pending");
          setTimeout(function () { btn.classList.remove("pending"); }, 420);
          var name = btn.dataset.open;
          if (name === "continue") renderContinue();
          if (name === "coop") emit("coop", {}); // cliente coop relê campanhas conhecidas
          showSheet(name);
        });
      });
      /* cursor inicial: Continuar se há save, senão Nova aventura.
         Link de convite (?convite=…) ou a flag legada ?coop=1 abrem
         direto a folha do Cooperativo, com o código já preenchido
         pelo cliente coop. */
      /* r98 (L7-5): título honesto — Continuar sem save válido
         nasce desabilitado com o motivo; build visível p/ playtest
         citável (hash curto do conteúdo, injetado pela build). */
      (function honestTitle() {
        var contBtn = root.querySelector('[data-open="continue"]');
        var saveOk = false;
        try { saveOk = readAutosave().ok; } catch (e) {}
        if (contBtn && !saveOk) {
          contBtn.disabled = true;
          contBtn.setAttribute("aria-disabled", "true");
          contBtn.innerHTML = "Continuar<small>sem jornada guardada</small>";
        }
        var buildEl = document.getElementById("atBuild");
        if (buildEl) {
          var b = window.__ALDENOR_BUILD__ || {};
          buildEl.textContent = "Aldenor · build " + (b.buildId || "dev") +
            (b.environment && b.environment !== "local" ? " · " + b.environment : "");
        }
      })();
      var coopDeepLink = /[?&](convite|coop)=/.test(window.location.search);
      var initialBtn = root.querySelector(
        '[data-open="' + (coopDeepLink ? "coop"
          : readAutosave().ok ? "continue" : "new") + '"]');
      setMenuActive(initialBtn);
      /* r105 (L12-7): foco real acompanha o cursor visual — teclado
         e leitor de tela começam onde o olho começa. */
      if (initialBtn && !coopDeepLink) {
        try { initialBtn.focus({ preventScroll: true }); } catch (e) {}
      }
      if (coopDeepLink) setTimeout(function () { showSheet("coop"); }, 420);
      window.addEventListener("resize", function () {
        moveMenuCursor(root.querySelector(".menu-btn.at-active"));
      });
      if (document.fonts && document.fonts.ready)
        document.fonts.ready.then(function () {
          moveMenuCursor(root.querySelector(".menu-btn.at-active"));
        });
      root.querySelectorAll("[data-close]").forEach(function (btn) {
        btn.addEventListener("click", function () { sfx.back(); closeSheet(); });
      });
      document.getElementById("atBackdrop").addEventListener("click", function () { sfx.back(); closeSheet(); });
      document.addEventListener("keydown", function (e) {
        if (!active) return; // setas/Escape voltam a ser só do jogo
        if (e.key === "Escape" && openSheet) { sfx.back(); closeSheet(); }
        if (!openSheet && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          var btns = Array.prototype.slice.call(root.querySelectorAll(".menu-btn"));
          var idx = btns.indexOf(document.activeElement);
          var next = e.key === "ArrowDown"
            ? btns[(idx + 1) % btns.length]
            : btns[(idx - 1 + btns.length) % btns.length];
          next.focus(); e.preventDefault();
        }
      });

      /* ---------- Transição cinematográfica ---------- */
      function cinematic(eyebrow, title, text, action) {
        if (document.activeElement && document.activeElement.classList)
          document.activeElement.classList.add("pending");
        sfx.fanfare();
        closeSheet();
        var veil = document.getElementById("atFadeVeil");
        var chapter = document.getElementById("atChapter");
        veil.classList.add("on");
        setTimeout(function () {
          var handled = false;
          try { handled = action && action() === true; } catch (err) { handled = false; }
          if (handled) { veil.classList.remove("on"); return; }
          document.getElementById("atChapterEyebrow").textContent = eyebrow;
          document.getElementById("atChapterTitle").textContent = title;
          document.getElementById("atChapterText").textContent = text;
          chapter.hidden = false;
          requestAnimationFrame(function () { chapter.classList.add("on"); });
        }, 950);
      }
      document.getElementById("atBtnChapterBack").addEventListener("click", function () {
        sfx.back();
        var chapter = document.getElementById("atChapter");
        chapter.classList.remove("on");
        setTimeout(function () { chapter.hidden = true; }, 1150);
        setTimeout(function () { document.getElementById("atFadeVeil").classList.remove("on"); }, 350);
        root.querySelectorAll(".pending").forEach(function (b) { b.classList.remove("pending"); });
      });

      /* ---------- Continuar ---------- */
      var currentSave = null;
      function renderContinue() {
        var body = document.getElementById("atContinueBody");
        var atBtnResume = document.getElementById("atBtnResume");
        var atBtnGoNew = document.getElementById("atBtnGoNew");
        var r = readAutosave();
        currentSave = r.ok ? r : null;
        atBtnResume.hidden = !r.ok;
        atBtnGoNew.hidden = !!r.ok;
        if (r.ok) {
          var p = r.payload;
          body.innerHTML =
            '<div class="save-card">' +
              '<canvas id="atContinueKael" width="48" height="64" aria-hidden="true"></canvas>' +
              '<dl class="save-grid">' +
                "<dt>Herói</dt><dd></dd>" +
                "<dt>Nível</dt><dd></dd>" +
                "<dt>Região</dt><dd></dd>" +
                "<dt>Ouro</dt><dd></dd>" +
                (r.savedAt ? "<dt>Salvo em</dt><dd></dd>" : "") +
              "</dl></div>";
          var dds = body.querySelectorAll("dd");
          dds[0].textContent = cleanName(p.name);
          dds[1].textContent = p.lvl;
          dds[2].textContent = regionLabel(p);
          dds[3].textContent = p.gold;
          if (r.savedAt) dds[4].textContent = fmtSaveDate(r.savedAt);
          drawKael(document.getElementById("atContinueKael"), 1.2, p.appearance);
        } else if (r.empty) {
          body.innerHTML =
            '<div class="empty-sigil" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 17.5 6.5"/><path d="m14 4 6 6"/><path d="m5 15-2 4 4-2"/></svg></div>' +
            '<p class="center">Nenhuma jornada guardada neste navegador ainda.<br />A Lâmina do Amanhecer aguarda um herói.</p>';
        } else {
          body.innerHTML =
            '<div class="empty-sigil" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 17.5 6.5"/><path d="m14 4 6 6"/><path d="m5 15-2 4 4-2"/></svg></div>' +
            '<p class="center"></p>';
          body.querySelector("p").textContent = r.error;
        }
      }
      document.getElementById("atBtnGoNew").addEventListener("click", function () {
        sfx.select(); showSheet("new");
      });
      document.getElementById("atBtnResume").addEventListener("click", function () {
        if (!currentSave) return;
        var payload = JSON.parse(JSON.stringify(currentSave.payload));
        var meta = { savedAt: currentSave.savedAt, summary: saveSummary(payload, currentSave.savedAt) };
        emit("continue", { payload: payload, meta: meta });
        cinematic("A JORNADA CONTINUA", regionLabel(payload),
          cleanName(payload.name) + ", nível " + payload.lvl + " — o reino lembra dos seus feitos.",
          function () { return handlers.onContinue && handlers.onContinue(payload, meta); });
      });

      /* ---------- Criação de personagem (aparência) ----------
         Fundamento: aparência é o eixo de identificação do herói e
         fica separada da classe (escolhida depois, com o Ancião) e
         de qualquer atributo. Poucas opções por linha, prévia ao
         vivo grande + sprite real do jogo, aleatório como saída
         rápida e o visual clássico como padrão reversível. Só os
         índices são guardados no save. */
      var AP = window.AldenorAppearance;
      var appearance = AP.sanitize(null);
      var CREATOR_ROWS = [
        { key: "hairStyle", label: "Cabelo", options: AP.HAIR_STYLES },
        { key: "hairColor", label: "Cor do cabelo", colors: AP.HAIR_COLORS },
        { key: "skin", label: "Pele", colors: AP.SKIN_TONES },
        { key: "outfit", label: "Traje", options: AP.OUTFITS },
        { key: "outfitColor", label: "Cor do traje", colors: AP.OUTFIT_COLORS },
        { key: "eyeColor", label: "Olhos", colors: AP.EYE_COLORS },
        { key: "accessory", label: "Acessório", options: AP.ACCESSORIES }
      ];
      var appearanceRowsEl = document.getElementById("atAppearanceRows");
      CREATOR_ROWS.forEach(function (row) {
        var div = document.createElement("div");
        div.className = "app-row";
        var html = '<span class="app-label" id="atAppLabel-' + row.key + '">' + row.label + "</span>";
        if (row.options) {
          html += '<div class="app-cycle" role="group" aria-labelledby="atAppLabel-' + row.key + '">' +
            '<button class="cyc-btn" type="button" data-key="' + row.key + '" data-dir="-1" aria-label="' + row.label + ' anterior">◀</button>' +
            '<span class="cyc-val" data-val="' + row.key + '"></span>' +
            '<button class="cyc-btn" type="button" data-key="' + row.key + '" data-dir="1" aria-label="' + row.label + ' seguinte">▶</button></div>';
        } else {
          html += '<div class="app-swatches" role="group" aria-labelledby="atAppLabel-' + row.key + '">' +
            row.colors.map(function (color, idx) {
              return '<button class="swatch" type="button" data-key="' + row.key + '" data-idx="' + idx +
                '" style="background:' + color.main + '" aria-label="' + row.label + ": " + color.name +
                '" aria-pressed="false" title="' + color.name + '"></button>';
            }).join("") + "</div>";
        }
        div.innerHTML = html;
        appearanceRowsEl.appendChild(div);
      });
      function updateCreator() {
        appearance = AP.sanitize(appearance);
        CREATOR_ROWS.forEach(function (row) {
          if (row.options) {
            var val = appearanceRowsEl.querySelector('[data-val="' + row.key + '"]');
            if (val) val.textContent = row.options[appearance[row.key]];
          }
        });
        appearanceRowsEl.querySelectorAll(".swatch").forEach(function (btn) {
          var selected = appearance[btn.dataset.key] === parseInt(btn.dataset.idx, 10);
          btn.classList.toggle("selected", selected);
          btn.setAttribute("aria-pressed", selected ? "true" : "false");
        });
        document.getElementById("atLookSummary").textContent = AP.describe(appearance);
        var tNow = performance.now() / 1000;
        drawKael(atKaelCanvas, tNow, appearance);
        drawMiniPreview(tNow, appearance);
      }
      appearanceRowsEl.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("button") : null;
        if (!btn || !btn.dataset.key) return;
        ensureAudio(); sfx.hover();
        if (btn.dataset.dir) {
          var limit = AP.LIMITS[btn.dataset.key];
          appearance[btn.dataset.key] =
            (appearance[btn.dataset.key] + parseInt(btn.dataset.dir, 10) + limit) % limit;
        } else {
          appearance[btn.dataset.key] = parseInt(btn.dataset.idx, 10);
        }
        updateCreator();
      });
      document.getElementById("atBtnRandom").addEventListener("click", function () {
        ensureAudio(); sfx.select();
        appearance = AP.random(); /* só a aparência: nome e dificuldade ficam */
        updateCreator();
      });
      document.getElementById("atBtnClassic").addEventListener("click", function () {
        ensureAudio(); sfx.select();
        appearance = AP.sanitize(null);
        updateCreator();
      });
      updateCreator();

      /* ---------- Nova aventura ---------- */
      var DIFF_DESC = {
        facil: "Fácil — para a primeira lenda: monstros mais fracos, a história no seu ritmo.",
        normal: "Normal — como Aldenor pede: monstros na força prevista para cada nível.",
        dificil: "Difícil — monstros mais fortes e golpes mais pesados. Traga poções."
      };
      function syncDiff() {
        var checked = root.querySelector('input[name="at-diff"]:checked');
        document.getElementById("atDiffDesc").textContent = DIFF_DESC[checked ? checked.value : "normal"];
      }
      root.querySelectorAll('input[name="at-diff"]').forEach(function (radio) {
        radio.addEventListener("change", function () { sfx.hover(); syncDiff(); });
      });
      syncDiff();
      /* Relíquias de dificuldade (Fase 5): seleção compartilhada
         entre Nova aventura e Configurações; entra na campanha nova
         e pode ser mudada em Ajustes durante o jogo. */
      var desafioSel = { preset: "aventura",
        reliquias: { vigor: false, semPocoes: false, semFuga: false }, aperto: false };
      function syncDesafioControls() {
        root.querySelectorAll('input[name^="at-preset-"]').forEach(function (radio) {
          radio.checked = radio.value === desafioSel.preset;
        });
        root.querySelectorAll("[data-rel]").forEach(function (btn) {
          var key = btn.getAttribute("data-rel");
          var on = key === "aperto" ? desafioSel.aperto : desafioSel.reliquias[key];
          btn.setAttribute("aria-checked", on ? "true" : "false");
        });
      }
      root.querySelectorAll('input[name^="at-preset-"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
          desafioSel.preset = radio.value; // toggles individuais conservados
          sfx.hover(); syncDesafioControls();
        });
      });
      root.querySelectorAll("[data-rel]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-rel");
          if (key === "aperto") desafioSel.aperto = !desafioSel.aperto;
          else desafioSel.reliquias[key] = !desafioSel.reliquias[key];
          ensureAudio(); sfx.select(); syncDesafioControls();
        });
      });
      syncDesafioControls();
      document.getElementById("atBtnStartNew").addEventListener("click", function () {
        /* r151: com autosave, confirma nomeando herói/nível/data;
           slot livre guarda a jornada antiga (mesmo envelope v4);
           sem slot, avisa a substituição. Cancelar não grava nada. */
        var ra151 = readAutosave();
        if (ra151.ok) {
          var livre = -1;
          try { for (var i151 = 0; i151 < 3; i151++)
            if (!window.localStorage.getItem("aldenor.slot." + (i151 + 1))) { livre = i151; break; } } catch (e) {}
          var msg151 = "Começar uma nova aventura? A jornada de " +
            saveSummary(ra151.payload, ra151.savedAt) + " " +
            (livre >= 0 ? "será guardada no slot " + (livre + 1) + " antes de o autosave ser substituído."
                        : "será substituída no autosave (os 3 slots estão ocupados).");
          if (!window.confirm(msg151)) return;
          if (livre >= 0) { try {
            window.localStorage.setItem("aldenor.slot." + (livre + 1),
              window.localStorage.getItem("aldenor.autosave.v3"));
          } catch (e) {} }
        }
        var name = cleanName(document.getElementById("atHeroName").value);
        var checked = root.querySelector('input[name="at-diff"]:checked');
        var difficulty = checked ? checked.value : "normal";
        var detail = { name: name, difficulty: difficulty, appearance: AP.sanitize(appearance),
          desafio: JSON.parse(JSON.stringify(desafioSel)) };
        emit("new-game", detail);
        cinematic("CAPÍTULO I", "Pedraverde",
          "O dragão negro Malachar roubou a Lâmina do Amanhecer. " + name +
          ", cavaleiro de Pedraverde, é a única esperança do reino.",
          function () { return handlers.onNewGame && handlers.onNewGame(detail); });
      });

      /* ---------- Carregar jogo ---------- */
      var loadState = { ok: false };
      var codeInput = document.getElementById("atSaveCode");
      var atLoadStatus = document.getElementById("atLoadStatus");
      var atBtnLoadConfirm = document.getElementById("atBtnLoadConfirm");
      function validateLoadInput() {
        var code = codeInput.value.trim();
        if (!code) {
          loadState = { ok: false };
          atLoadStatus.textContent = "";
          atLoadStatus.className = "load-status";
          atBtnLoadConfirm.disabled = true;
          return;
        }
        var res = decodeSave(code);
        if (res.ok) {
          loadState = res;
          atLoadStatus.textContent = (res.fromVersion === 2 ? "Save antigo (v2) válido — será migrado. "
            : res.fromVersion === 3 ? "Save v3 válido, checksum confere — será migrado para v4. "
            : "Save v4 válido, checksum confere. ") +
            saveSummary(res.payload);
          atLoadStatus.className = "load-status ok";
          atBtnLoadConfirm.disabled = false;
        } else {
          loadState = { ok: false };
          atLoadStatus.textContent = res.error;
          atLoadStatus.className = "load-status err";
          atBtnLoadConfirm.disabled = true;
        }
      }
      var loadDebounce = null;
      codeInput.addEventListener("input", function () {
        clearTimeout(loadDebounce);
        loadDebounce = setTimeout(validateLoadInput, 220);
      });
      document.getElementById("atSaveFile").addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          codeInput.value = String(reader.result || "").trim();
          validateLoadInput();
          if (loadState.ok) sfx.select(); else sfx.error();
        };
        reader.onerror = function () {
          atLoadStatus.textContent = "Não foi possível ler o arquivo. Tente colar o código diretamente.";
          atLoadStatus.className = "load-status err";
          sfx.error();
        };
        reader.readAsText(file);
        e.target.value = "";
      });
      atBtnLoadConfirm.addEventListener("click", function () {
        if (!loadState.ok) { sfx.error(); return; }
        var payload = JSON.parse(JSON.stringify(loadState.payload));
        var meta = { migrated: !!loadState.migrated, fromVersion: loadState.fromVersion || 4, summary: saveSummary(payload) };
        emit("load-game", { payload: payload, meta: meta });
        cinematic("A JORNADA CONTINUA", regionLabel(payload),
          cleanName(payload.name) + ", nível " + payload.lvl + " — bem-vindo de volta a Aldenor.",
          function () { return handlers.onLoadGame && handlers.onLoadGame(payload, meta); });
      });

      /* ---------- Configurações ---------- */
      function applySettings() {
        syncSceneLoop();
        if (musicGain) musicGain.gain.value = settings.musicVolume * 0.5;
        if (sfxGain) sfxGain.gain.value = settings.sfxVolume * 0.6;
        if (settings.musicVolume > 0 && AC && !musicTimer) startMusic();
        emit("settings", Object.assign({}, settings));
        if (handlers.onSettings) handlers.onSettings(Object.assign({}, settings));
      }
      var atVolMusic = document.getElementById("atVolMusic");
      var atVolSfx = document.getElementById("atVolSfx");
      atVolMusic.addEventListener("input", function () {
        settings.musicVolume = atVolMusic.value / 100;
        ensureAudio(); applySettings();
      });
      atVolSfx.addEventListener("input", function () {
        settings.sfxVolume = atVolSfx.value / 100;
        ensureAudio(); applySettings();
      });
      atVolSfx.addEventListener("change", function () { sfx.select(); });
      function bindToggle(id, key) {
        var el = document.getElementById(id);
        el.setAttribute("aria-checked", settings[key] ? "true" : "false");
        el.addEventListener("click", function () {
          settings[key] = !settings[key];
          el.setAttribute("aria-checked", settings[key] ? "true" : "false");
          if (key === "reduceMotion") {
            try {
              window.localStorage.setItem("aldenor.a11y.motion",
                settings.reduceMotion ? "1" : "0");
            } catch (e) {}
            syncSceneLoop();
          }
          ensureAudio(); sfx.select(); applySettings();
        });
      }
      bindToggle("atTglMotion", "reduceMotion");
      bindToggle("atTglAtmos", "atmosphere");
      /* Desativar aperto cronometrado: preferência de
         acessibilidade neste navegador, fora do save. */
      try {
        settings.semCronometro =
          window.localStorage.getItem("aldenor.a11y.aperto") === "1";
      } catch (e) { settings.semCronometro = false; }
      var atTglAperto = document.getElementById("atTglAperto");
      if (atTglAperto) {
        atTglAperto.setAttribute("aria-checked",
          settings.semCronometro ? "true" : "false");
        atTglAperto.addEventListener("click", function () {
          settings.semCronometro = !settings.semCronometro;
          atTglAperto.setAttribute("aria-checked",
            settings.semCronometro ? "true" : "false");
          try {
            window.localStorage.setItem("aldenor.a11y.aperto",
              settings.semCronometro ? "1" : "0");
          } catch (e) {}
          ensureAudio(); sfx.select(); applySettings();
        });
      }

      /* ---------- API pública de integração ---------- */
      function syncSettingsControls() {
        document.getElementById("atVolMusic").value = Math.round(settings.musicVolume * 100);
        document.getElementById("atVolSfx").value = Math.round(settings.sfxVolume * 100);
        document.getElementById("atTglMotion").setAttribute("aria-checked", settings.reduceMotion ? "true" : "false");
        document.getElementById("atTglAtmos").setAttribute("aria-checked", settings.atmosphere ? "true" : "false");
      }
      function setActive(v) {
        active = !!v;
        root.hidden = !active;
        /* r34: tela inicial inativa fora da ordem de Tab e sem
           foco preso em botão invisível (auditoria de foco). */
        try { root.inert = !active; } catch (e) {}
        if (!active && root.contains(document.activeElement))
          document.activeElement.blur();
        if (!active) {
          closeSheet(true);
          syncSceneLoop(); // cancela o rAF do cenário
          if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
          if (AC && musicGain) { // a fanfarra respira e o tema cede à trilha do jogo
            try {
              var t = AC.currentTime;
              musicGain.gain.cancelScheduledValues(t);
              musicGain.gain.setValueAtTime(musicGain.gain.value, t);
              musicGain.gain.linearRampToValueAtTime(0.0001, t + 0.8);
            } catch (e) {}
            setTimeout(function () { if (!active && AC) AC.suspend(); }, 950);
          }
        } else {
          if (AC && musicGain) {
            musicGain.gain.cancelScheduledValues(AC.currentTime);
            musicGain.gain.setValueAtTime(settings.musicVolume * 0.5, AC.currentTime);
            if (settings.musicVolume > 0) startMusic();
          }
          resizeScene();
          syncSceneLoop();
          moveMenuCursor(root.querySelector(".menu-btn.at-active"));
        }
      }
      window.AldenorTitle = {
        version: "1.1.0",
        configure: function (opts) {
          handlers = opts || {};
          if (handlers.settings) { // valores reais do jogo, sem emitir de volta
            var s0 = handlers.settings;
            if (typeof s0.musicVolume === "number") settings.musicVolume = Math.max(0, Math.min(1, s0.musicVolume));
            if (typeof s0.sfxVolume === "number") settings.sfxVolume = Math.max(0, Math.min(1, s0.sfxVolume));
            if (typeof s0.reduceMotion === "boolean") settings.reduceMotion = s0.reduceMotion;
            if (typeof s0.atmosphere === "boolean") settings.atmosphere = s0.atmosphere;
            syncSettingsControls();
            syncSceneLoop();
          }
        },
        open: showSheet,
        close: function () { closeSheet(); },
        setActive: setActive,
        isActive: function () { return active; },
        getSettings: function () { return Object.assign({}, settings); },
        getAppearance: function () { return AP.sanitize(appearance); },
        readAutosave: readAutosave,
        decodeSave: decodeSave,
        perf: function () {
          if (!sceneWorkN) return null;
          var a = Array.prototype.slice.call(sceneWork, 0, sceneWorkN)
            .sort(function (x, y) { return x - y; });
          var sum = 0; for (var i = 0; i < sceneWorkN; i++) sum += a[i];
          return { avg: sum / sceneWorkN, p95: a[Math.min(sceneWorkN - 1, Math.floor(0.95 * sceneWorkN))] };
        }
      };
    
    })();
    