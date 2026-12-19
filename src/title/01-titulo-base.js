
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
        btn.textContent = "Cooperativo";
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
             isolada não liberam a entrada. Inclui as subáreas reais
             Interior do Farol e Galeria Inundada: sem elas, o autosave
             gravado dentro do farol/galeria era recusado no título
             ("mapa desconhecido") e o Continuar nascia desabilitado. */
          var newRegions = ["costa_do_naufragio", "interior_do_farol",
            "minas_de_brasa", "coracao_da_mina", "galeria_inundada"];
          if (newRegions.indexOf(p.mapId) >= 0) {
            var cer = p.quests && typeof p.quests === "object" ? p.quests.cerimonia_eldrin : undefined;
            if (cer !== "done" || p.capitulo2 !== true)
              return bad("Save recusado: conclua a cerimônia de Eldrin para acessar esta região.");
            if (p.mapId === "minas_de_brasa" || p.mapId === "coracao_da_mina") {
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
               do Brigão nem a escada do farol por destino direto.
               Só no mapa da Costa — dentro do farol, px/py são do salão. */
            var q = p.quests || {};
            if (p.mapId === "costa_do_naufragio" &&
                typeof p.px === "number" && p.px > 10 && q.costa_entrada_brigao !== "done")
              return bad("Save recusado: posição além da passagem da Costa sem vencer o Brigão da entrada.");
            if (p.mapId === "costa_do_naufragio" &&
                typeof p.px === "number" && typeof p.py === "number" &&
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

