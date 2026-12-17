    /* ---------- Save v4 (Capítulo II Fase 0): envelope + migrações ----------
       Formato exportado: base64 de JSON { schemaVersion:4, payload, checksum,
       meta:{ game:"aldenor", version:"4.0" } }. O checksum é o mesmo CRC32
       numérico do v3, sobre o JSON canônico do payload (chaves ordenadas) —
       o codec nativo vale para as duas versões. Saves v3 são verificados na
       forma original e migrados com os padrões do Capítulo II
       (player.class "cavaleiro", capitulo2 false, skillPoints 0, aparência
       preservada); saves legados v2 (base64 de JSON nu, sem envelope) seguem
       v2→v3→v4. Ao exportar/gravar, já saem no formato v4. O save manual não
       grava nada fora da sessão; o ÚNICO uso de localStorage é o save
       automático local da Etapa 1c (abaixo), que usa este mesmo envelope
       v3 e não substitui o código/arquivo. Sem backend. */
    var saveSlots = [null, null, null];
    var saveConfirmSlot = -1, loadConfirmSlot = -1; // Fase 3: confirmação inline
    var lastValidSnapshot = null; // último snapshot válido da sessão (backup restaurável)
    var SAVE_KEYS = ["px","py","dir","hp","maxHp","mp","maxMp","atk","def","lvl","xp","gold","potions","ess","quest","bossDead","chestOpen","sword","armor","kills","name","diff","appearance","ng","mapId","steps","talentPts","talents","elixirs","amulet","quests","qprog","mushTaken","shroomsGot","killTypes","seen","kingDead","cryptChestOpen","achv","inventory","equipped","fragments","pity","obtained","nextItemId","setTier4Applied","dialogSeen","knownNpcs","visitedMaps","dialogHistory","player","capitulo2","capitulo2Concluido","skillPoints","bag","pendingLoot","pendingLootQueue","desafio","ngPlus","rng","luaSangrenta"];
    /* Campos desconhecidos de um save importado são preservados e
       reexportados como vieram; as chaves conhecidas sempre vencem. */
    var extraSaveFields = {};
    function snapshot() {
      var o = {};
      Object.keys(extraSaveFields).forEach(function (k) { o[k] = extraSaveFields[k]; });
      SAVE_KEYS.forEach(function (k) { if (S[k] !== undefined) o[k] = S[k]; });
      return JSON.parse(JSON.stringify(o));
    }
    function cleanName(v) {
      if (typeof v !== "string") return "Kael";
      var n = v.replace(/[<>&"'`]/g, "").trim().slice(0, 12);
      return n || "Kael";
    }
    /* CRC32 (IEEE) com tabela, sobre os bytes UTF-8 do texto */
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
    /* JSON canônico: chaves de objetos ordenadas, recursivo */
    function canonicalJSON(v) {
      if (v === null || typeof v !== "object") return JSON.stringify(v);
      if (Array.isArray(v)) {
        var parts = [];
        for (var i = 0; i < v.length; i++) parts.push(canonicalJSON(v[i]));
        return "[" + parts.join(",") + "]";
      }
      var keys = Object.keys(v).sort(), out = [];
      for (var j = 0; j < keys.length; j++)
        out.push(JSON.stringify(keys[j]) + ":" + canonicalJSON(v[keys[j]]));
      return "{" + out.join(",") + "}";
    }
    function b64Encode(str) { return btoa(unescape(encodeURIComponent(str))); }
    function b64Decode(code) { return decodeURIComponent(escape(atob(code))); }
    function encodePayloadV4(payload) {
      var env = {
        schemaVersion: 4,
        payload: payload,
        checksum: crc32(canonicalJSON(payload)),
        meta: { game: "aldenor", version: "4.0" }
      };
      return b64Encode(JSON.stringify(env));
    }
    function encodeSaveV4() {
      ensureChapter2State();
      return encodePayloadV4(snapshot());
    }
    /* Validação de tipos e intervalos do payload. Devolve {ok:true} ou
       {ok:false, error:"mensagem em pt-BR"}. Não toca no estado do jogo. */
    function validatePayload(p) {
      function bad(msg) { return { ok: false, error: msg }; }
      if (!p || typeof p !== "object" || Array.isArray(p))
        return bad("Save recusado: o conteúdo não é um save válido de Aldenor.");
      var nums = {
        px: [0, 29], py: [0, 19], hp: [0, 9999], maxHp: [1, 9999],
        mp: [0, 9999], maxMp: [0, 9999], atk: [0, 999], def: [0, 999],
        lvl: [1, 99], xp: [0, 1000000], gold: [0, 99999999],
        potions: [0, 999], ess: [0, 999], elixirs: [0, 999],
        kills: [0, 1000000], steps: [0, 100000000], talentPts: [0, 99],
        ng: [0, 99], shroomsGot: [0, 99]
      };
      var required = ["px", "py", "hp", "maxHp", "mp", "maxMp", "atk", "def", "lvl", "xp", "gold"];
      var k, v;
      for (var r = 0; r < required.length; r++)
        if (p[required[r]] === undefined)
          return bad("Save recusado: falta o campo obrigatório “" + required[r] + "”. O código pode estar truncado.");
      for (k in nums) {
        if (p[k] === undefined) continue;
        v = p[k];
        if (typeof v !== "number" || !isFinite(v) || Math.floor(v) !== v || v < nums[k][0] || v > nums[k][1])
          return bad("Save recusado: o campo “" + k + "” tem valor inválido (" + String(v) + ").");
      }
      var bools = ["quest", "bossDead", "chestOpen", "sword", "armor", "amulet", "kingDead", "cryptChestOpen"];
      for (var b = 0; b < bools.length; b++)
        if (p[bools[b]] !== undefined && typeof p[bools[b]] !== "boolean")
          return bad("Save recusado: o campo “" + bools[b] + "” deveria ser verdadeiro ou falso.");
      /* HP/MP correntes validados contra o máximo persistido — e, com
         a cerimônia concluída, também contra o máximo derivado da
         classe (o maior dos dois): o excesso preservado pela troca
         (ex.: Mago com HP cheio) e a cura até o derivado carregam. */
      var derivedCeil = derivedStats(p);
      var hpCeil = Math.max(p.maxHp, Math.round(derivedCeil.maxHp));
      var mpCeil = Math.max(p.maxMp, Math.round(derivedCeil.maxMp));
      if (p.hp > hpCeil)
        return bad("Save recusado: o campo “hp” (" + p.hp + ") está acima do máximo (" + hpCeil + ").");
      if (p.mp > mpCeil)
        return bad("Save recusado: o campo “mp” (" + p.mp + ") está acima do máximo (" + mpCeil + ").");
      if (p.dir !== undefined && ["up", "down", "left", "right"].indexOf(p.dir) < 0)
        return bad("Save recusado: o campo “dir” tem valor inválido.");
      if (p.mapId !== undefined &&
          ["vila", "cripta", COSTA_MAP_ID, MINAS_MAP_ID, CORACAO_MAP_ID].indexOf(p.mapId) < 0)
        return bad("Save recusado: o campo “mapId” tem valor inválido.");
      var mgErr = minasSaveGuard(p);
      if (mgErr) return bad("Save recusado: " + mgErr);
      if (p.mapId === COSTA_MAP_ID) {
        if (!ceremonyDone(p))
          return bad("Save recusado: conclua a cerimônia de Eldrin para acessar esta região.");
        var cq = p.quests || {};
        if (typeof p.px === "number" && p.px > 10 && cq.costa_entrada_brigao !== "done")
          return bad("Save recusado: posição além da passagem da Costa sem vencer o Brigão da entrada.");
        if (typeof p.px === "number" && typeof p.py === "number" &&
            p.px >= 21 && p.py <= 6 &&
            cq.a_rainha_do_farol !== "active" && cq.costa_rainha !== "done")
          return bad("Save recusado: posição no topo do Farol Partido sem a missão da Rainha.");
      }
      if (p.bag !== undefined && !checkNumMap(p.bag, "bag", 9999))
        return bad("Save recusado: o campo “bag” está inválido.");
      if (p.pendingLoot !== undefined && p.pendingLoot !== null &&
          (typeof p.pendingLoot !== "string" || p.pendingLoot.length > 60))
        return bad("Save recusado: o campo “pendingLoot” está inválido.");
      if (p.pendingLootQueue !== undefined &&
          (!Array.isArray(p.pendingLootQueue) || p.pendingLootQueue.length > 100 ||
           p.pendingLootQueue.some(function (x) { return typeof x !== "string" || x.length > 60; })))
        return bad("Save recusado: o campo “pendingLootQueue” está inválido.");
      /* --- Capítulo II Fase 0: campos novos (opcionais no v3/v2;
         quando presentes, validados como vieram) --- */
      if (p.player !== undefined) {
        if (!p.player || typeof p.player !== "object" || Array.isArray(p.player))
          return bad("Save recusado: o campo “player” está inválido.");
        if (p.player.class !== undefined && CLASS_IDS.indexOf(p.player.class) < 0)
          return bad("Save recusado: a classe “" + String(p.player.class) + "” não existe.");
      }
      if (p.capitulo2 !== undefined && typeof p.capitulo2 !== "boolean")
        return bad("Save recusado: o campo “capitulo2” deveria ser verdadeiro ou falso.");
      /* Fechamento (Dois de três): tipos validados como vieram
         (antes dos defaults); marcas de conclusão coincidem e a
         pendência exige ambas verdadeiras. */
      if (p.capitulo2Concluido !== undefined && typeof p.capitulo2Concluido !== "boolean")
        return bad("Save recusado: o campo “capitulo2Concluido” deveria ser verdadeiro ou falso.");
      var fq = (p.quests && typeof p.quests === "object" && !Array.isArray(p.quests)) ? p.quests : {};
      var fKeys = ["dois_de_tres", "dois_de_tres_balsamo_pendente"];
      for (var fk = 0; fk < fKeys.length; fk++)
        if (fq[fKeys[fk]] !== undefined && typeof fq[fKeys[fk]] !== "boolean")
          return bad("Save recusado: o campo “quests." + fKeys[fk] + "” deveria ser verdadeiro ou falso.");
      var fDois = fq.dois_de_tres === undefined ? false : fq.dois_de_tres;
      var fConcl = p.capitulo2Concluido === undefined ? false : p.capitulo2Concluido;
      var fPend = fq.dois_de_tres_balsamo_pendente === undefined ? false : fq.dois_de_tres_balsamo_pendente;
      if (fDois !== fConcl)
        return bad("Save recusado: as marcas de conclusão do Capítulo II não coincidem.");
      if (fPend && !(fDois && fConcl))
        return bad("Save recusado: há um Bálsamo da Mina pendente sem o Capítulo II concluído.");
      if (p.skillPoints !== undefined &&
          (typeof p.skillPoints !== "number" || Math.floor(p.skillPoints) !== p.skillPoints ||
           p.skillPoints < 0 || p.skillPoints > 1000000))
        return bad("Save recusado: o campo “skillPoints” tem valor inválido.");
      if (p.diff !== undefined && ["facil", "normal", "dificil"].indexOf(p.diff) < 0)
        return bad("Save recusado: o campo “diff” tem valor inválido.");
      /* --- Capítulo II Fase 5: extensão desafio (opcional; campos
         conhecidos validados como vieram, desconhecidos mantidos) --- */
      if (p.desafio !== undefined) {
        if (!p.desafio || typeof p.desafio !== "object" || Array.isArray(p.desafio))
          return bad("Save recusado: o campo “desafio” está inválido.");
        if (p.desafio.preset !== undefined &&
            DESAFIO_PRESET_IDS.indexOf(p.desafio.preset) < 0)
          return bad("Save recusado: o preset de dificuldade “" +
            String(p.desafio.preset) + "” não existe.");
        if (p.desafio.reliquias !== undefined) {
          if (!p.desafio.reliquias || typeof p.desafio.reliquias !== "object" ||
              Array.isArray(p.desafio.reliquias))
            return bad("Save recusado: o campo “desafio.reliquias” está inválido.");
          var relKeys = ["vigor", "semPocoes", "semFuga"];
          for (var rk = 0; rk < relKeys.length; rk++) {
            var rv = p.desafio.reliquias[relKeys[rk]];
            if (rv !== undefined && typeof rv !== "boolean")
              return bad("Save recusado: a relíquia “" + relKeys[rk] +
                "” deveria ser verdadeira ou falsa.");
          }
        }
        if (p.desafio.aperto !== undefined && typeof p.desafio.aperto !== "boolean")
          return bad("Save recusado: o campo “desafio.aperto” deveria ser verdadeiro ou falso.");
      }
      /* --- Capítulo II Fase 7: extensão ngPlus (opcional; tier
         inteiro 0–3 quando presente, chaves desconhecidas mantidas).
         Save legado sem o campo inicia no tier 0 nos defaults. --- */
      if (p.ngPlus !== undefined) {
        if (!p.ngPlus || typeof p.ngPlus !== "object" || Array.isArray(p.ngPlus))
          return bad("Save recusado: o campo “ngPlus” está inválido.");
        if (p.ngPlus.tier !== undefined &&
            (typeof p.ngPlus.tier !== "number" || Math.floor(p.ngPlus.tier) !== p.ngPlus.tier ||
             p.ngPlus.tier < 0 || p.ngPlus.tier > 3))
          return bad("Save recusado: o tier de Novo Jogo+ “" +
            String(p.ngPlus.tier) + "” é inválido (0 a 3).");
      }
      if (p.name !== undefined && (typeof p.name !== "string" || p.name.length > 40))
        return bad("Save recusado: o campo “name” tem valor inválido.");
      /* Aparência (criação de personagem): opcional — saves antigos não a
         trazem e ganham o visual clássico. Índices fora do intervalo são
         limitados na aplicação, sem descartar o save inteiro. */
      if (p.appearance !== undefined &&
          (!p.appearance || typeof p.appearance !== "object" || Array.isArray(p.appearance)))
        return bad("Save recusado: o campo “appearance” está inválido.");
      if (p.talents !== undefined) {
        if (!p.talents || typeof p.talents !== "object" || Array.isArray(p.talents))
          return bad("Save recusado: o campo “talents” está inválido.");
        var tals = ["poder", "vital", "arcano", "guarda"];
        for (var t = 0; t < tals.length; t++) {
          var tv = p.talents[tals[t]];
          if (tv !== undefined && (typeof tv !== "number" || Math.floor(tv) !== tv || tv < 0 || tv > 3))
            return bad("Save recusado: o talento “" + tals[t] + "” tem valor inválido.");
        }
      }
      if (p.quests !== undefined) {
        if (!p.quests || typeof p.quests !== "object" || Array.isArray(p.quests))
          return bad("Save recusado: o campo “quests” está inválido.");
        for (var q in p.quests) {
          /* Marcas booleanas do fechamento já validadas acima. */
          if (q === "dois_de_tres" || q === "dois_de_tres_balsamo_pendente") continue;
          if (["none", "active", "done"].indexOf(p.quests[q]) < 0)
            return bad("Save recusado: o estado da missão “" + q + "” é inválido.");
        }
      }
      function checkNumMap(obj, campo, max) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
        for (var key in obj) {
          var val = obj[key];
          if (typeof val !== "number" || !isFinite(val) || Math.floor(val) !== val || val < 0 || val > max) return false;
        }
        return true;
      }
      function checkBoolMap(obj) {
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
        for (var key in obj) if (typeof obj[key] !== "boolean") return false;
        return true;
      }
      if (p.qprog !== undefined && !checkNumMap(p.qprog, "qprog", 9999))
        return bad("Save recusado: o campo “qprog” está inválido.");
      if (p.killTypes !== undefined && !checkNumMap(p.killTypes, "killTypes", 1000000))
        return bad("Save recusado: o campo “killTypes” está inválido.");
      if (p.mushTaken !== undefined && !checkBoolMap(p.mushTaken))
        return bad("Save recusado: o campo “mushTaken” está inválido.");
      if (p.seen !== undefined && !checkBoolMap(p.seen))
        return bad("Save recusado: o campo “seen” está inválido.");
      if (p.achv !== undefined && !checkBoolMap(p.achv))
        return bad("Save recusado: o campo “achv” está inválido.");
      /* --- Etapa 3: flags de diálogo/missão + histórico (opcionais; saves antigos não os trazem) --- */
      if (p.dialogSeen !== undefined && !checkBoolMap(p.dialogSeen))
        return bad("Save recusado: o campo “dialogSeen” está inválido.");
      if (p.knownNpcs !== undefined && !checkBoolMap(p.knownNpcs))
        return bad("Save recusado: o campo “knownNpcs” está inválido.");
      if (p.visitedMaps !== undefined && !checkBoolMap(p.visitedMaps))
        return bad("Save recusado: o campo “visitedMaps” está inválido.");
      if (p.dialogHistory !== undefined) {
        if (!Array.isArray(p.dialogHistory) || p.dialogHistory.length > 100)
          return bad("Save recusado: o campo “dialogHistory” está inválido.");
        for (var dh = 0; dh < p.dialogHistory.length; dh++)
          if (typeof p.dialogHistory[dh] !== "string" || p.dialogHistory[dh].length > 600)
            return bad("Save recusado: o campo “dialogHistory” está inválido.");
      }
      /* --- Etapa 2: campos de loot/pity/inventário (opcionais; saves v2 legados não os trazem) --- */
      if (p.fragments !== undefined && (typeof p.fragments !== "number" || Math.floor(p.fragments) !== p.fragments || p.fragments < 0 || p.fragments > 999999))
        return bad("Save recusado: o campo “fragments” tem valor inválido.");
      if (p.nextItemId !== undefined && (typeof p.nextItemId !== "number" || Math.floor(p.nextItemId) !== p.nextItemId || p.nextItemId < 1 || p.nextItemId > 100000000))
        return bad("Save recusado: o campo “nextItemId” tem valor inválido.");
      if (p.setTier4Applied !== undefined && typeof p.setTier4Applied !== "boolean")
        return bad("Save recusado: o campo “setTier4Applied” deveria ser verdadeiro ou falso.");
      if (p.inventory !== undefined) {
        if (!Array.isArray(p.inventory) || p.inventory.length > 500)
          return bad("Save recusado: o campo “inventory” está inválido.");
        var slotIds = ["espada", "armadura", "elmo", "botas", "luvas", "escudo", "amuleto", "anel"];
        for (var ii = 0; ii < p.inventory.length; ii++) {
          var itv = p.inventory[ii];
          if (!itv || typeof itv !== "object" || Array.isArray(itv)) return bad("Save recusado: um item do inventário está inválido.");
          if (typeof itv.id !== "number" || Math.floor(itv.id) !== itv.id || itv.id < 1) return bad("Save recusado: um item do inventário tem id inválido.");
          if (slotIds.indexOf(itv.slot) < 0) return bad("Save recusado: um item do inventário tem slot inválido.");
          if (typeof itv.rarity !== "number" || Math.floor(itv.rarity) !== itv.rarity || itv.rarity < 0 || itv.rarity > 4) return bad("Save recusado: um item do inventário tem raridade inválida.");
          var statKeys = ["atk", "def", "hp", "mp", "level"];
          for (var sk = 0; sk < statKeys.length; sk++) {
            var sv = itv[statKeys[sk]];
            if (typeof sv !== "number" || !isFinite(sv) || Math.floor(sv) !== sv || sv < 0 || sv > 9999) return bad("Save recusado: um item do inventário tem atributos inválidos.");
          }
          if (itv.weaponType !== undefined &&
              ["espada", "arco", "adaga", "cajado", "maca"].indexOf(itv.weaponType) < 0)
            return bad("Save recusado: um item do inventário tem tipo de arma inválido.");
          if (itv.catalogId !== undefined &&
              (typeof itv.catalogId !== "string" || itv.catalogId.length > 60))
            return bad("Save recusado: um item do inventário tem origem inválida.");
          if (itv.name !== undefined &&
              (typeof itv.name !== "string" || itv.name.length > 60))
            return bad("Save recusado: um item do inventário tem nome inválido.");
          if (itv.grade !== undefined && itv.grade !== 0 && itv.grade !== 1)
            return bad("Save recusado: um item do inventário tem grau de reforço inválido.");
        }
      }
      if (p.equipped !== undefined) {
        if (!p.equipped || typeof p.equipped !== "object" || Array.isArray(p.equipped))
          return bad("Save recusado: o campo “equipped” está inválido.");
        var slotIds2 = ["espada", "armadura", "elmo", "botas", "luvas", "escudo", "amuleto", "anel"];
        for (var ek in p.equipped) {
          if (slotIds2.indexOf(ek) < 0) return bad("Save recusado: o campo “equipped” tem um slot inválido.");
          var ev = p.equipped[ek];
          if (typeof ev !== "number" || Math.floor(ev) !== ev || ev < 1) return bad("Save recusado: o campo “equipped” tem um item inválido.");
        }
      }
      if (p.pity !== undefined) {
        if (!p.pity || typeof p.pity !== "object" || Array.isArray(p.pity))
          return bad("Save recusado: o campo “pity” está inválido.");
        var pityKeys = ["sinceRare", "sinceEpic", "sinceLegendary"];
        for (var pk = 0; pk < pityKeys.length; pk++) {
          var pv = p.pity[pityKeys[pk]];
          if (pv !== undefined && (typeof pv !== "number" || Math.floor(pv) !== pv || pv < 0 || pv > 1000000))
            return bad("Save recusado: o contador de pity “" + pityKeys[pk] + "” tem valor inválido.");
        }
      }
      if (p.obtained !== undefined) {
        if (!p.obtained || typeof p.obtained !== "object" || Array.isArray(p.obtained))
          return bad("Save recusado: o campo “obtained” está inválido.");
        var slotIds3 = ["espada", "armadura", "elmo", "botas", "luvas", "escudo", "amuleto", "anel"];
        for (var ok2 in p.obtained) {
          if (["0", "1", "2", "3", "4"].indexOf(ok2) < 0) return bad("Save recusado: o campo “obtained” tem uma raridade inválida.");
          var ov = p.obtained[ok2];
          if (!Array.isArray(ov)) return bad("Save recusado: o campo “obtained” está inválido.");
          for (var oi = 0; oi < ov.length; oi++) if (slotIds3.indexOf(ov[oi]) < 0) return bad("Save recusado: o campo “obtained” tem um slot inválido.");
        }
      }
      return { ok: true };
    }
    /* Decodifica e valida um código ANTES de aplicar qualquer coisa.
       Devolve {ok:true, payload, migrated} ou {ok:false, error}. */
    function decodeSave(code) {
      function bad(msg) { return { ok: false, error: msg }; }
      if (!code) return bad("Nenhum código informado. Cole um código de save na caixa e tente de novo.");
      var text;
      try { text = b64Decode(code); }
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
          return bad("Save recusado: este código é da versão " + obj.schemaVersion + " do save, mais nova que a suportada por este jogo (versão 4). Atualize o jogo para usá-lo.");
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
        var sum = crc32(canonicalJSON(obj.payload));
        if (sum !== (obj.checksum >>> 0))
          return bad("Save recusado: o checksum não confere — o código está corrompido ou foi alterado. Nenhum progresso foi perdido: seu jogo atual continua como estava.");
        var valE = validatePayload(obj.payload);
        if (!valE.ok) return valE;
        /* Migração v3→v4 só depois do checksum e da validação da
           forma original: padrões preenchem o que falta, sem tocar
           em nenhum valor antigo (inclusive aparência). */
        ensureChapter2State(obj.payload);
        return { ok: true, payload: obj.payload, migrated: obj.schemaVersion < 4, fromVersion: obj.schemaVersion };
      }
      /* Legado v2: JSON nu, sem envelope — validar as chaves conhecidas
         e migrar v2→v3→v4 (padrões do Capítulo II por último). */
      var valL = validatePayload(obj);
      if (!valL.ok) return valL;
      ensureChapter2State(obj);
      return { ok: true, payload: obj, migrated: true, fromVersion: 2 };
    }
    /* Defesa em profundidade contra soft-lock de posição: um save antigo
       (autosave, slot, código ou arquivo) pode guardar Kael num tile
       bloqueado ou totalmente cercado — era o caso da antiga saída da
       Cripta em (24,10). Ao carregar, essa posição nunca é restaurada:
       Kael é movido para o tile andável mais próximo que também não
       esteja cercado (nem seja gatilho de portão/escada). Posição válida
       não é tocada. Devolve true só quando o resgate acontece. */
    var SAVE_RESCUE_MSG = "Sua posição salva estava presa, então você foi movido para um local seguro próximo.";
    function hasWalkableNeighbor(x, y) {
      return !isBlocked(x + 1, y) || !isBlocked(x - 1, y) || !isBlocked(x, y + 1) || !isBlocked(x, y - 1);
    }
    function rescueTrappedPosition() {
      if (!isBlocked(S.px, S.py) && hasWalkableNeighbor(S.px, S.py)) return false;
      var best = null, bestDist = Infinity, bestRank = Infinity;
      for (var y = 0; y < ROWS; y++) {
        for (var x = 0; x < COLS; x++) {
          if (isBlocked(x, y)) continue;
          var t = tileAt(x, y);
          if (t === "G" || t === "X" || t === "V") continue; // gatilhos de transição não são pouso
          if (!hasWalkableNeighbor(x, y)) continue; // não trocar uma armadilha por outra
          var d = Math.abs(x - S.px) + Math.abs(y - S.py);
          var rank = (t === "f" || t === "c") ? 1 : 0; // empate: chão sem encontro primeiro
          if (d < bestDist || (d === bestDist && rank < bestRank)) {
            bestDist = d; bestRank = rank; best = { x: x, y: y };
          }
        }
      }
      if (!best) best = S.mapId === "cripta" ? { x: 15, y: 17 } : S.mapId === COSTA_MAP_ID ? { x: 2, y: 16 }
        : S.mapId === MINAS_MAP_ID ? { x: 3, y: 6 } : S.mapId === CORACAO_MAP_ID ? { x: 3, y: 16 } : { x: 5, y: 17 }; // spawn do mapa
      S.px = best.x; S.py = best.y;
      return true;
    }
    function applySave(o) {
      if (!o || typeof o !== "object" || typeof o.lvl !== "number") throw new Error("save inválido");
      newGame(); // Missão 06.1 (B3): defaults primeiro, sem herdar a sessão
      SAVE_KEYS.forEach(function (k) { if (o[k] !== undefined) S[k] = o[k]; });
      extraSaveFields = {};
      Object.keys(o).forEach(function (k) {
        if (SAVE_KEYS.indexOf(k) < 0) extraSaveFields[k] = o[k];
      });
      S.appearance = window.AldenorAppearance.sanitize(o.appearance); // ausente = Kael clássico
      ensureLootState(); // saves legados v2 sem campos de loot ganham inventário/pity vazios
      ensureBagState(); // bolsa da Costa ausente em saves antigos = vazia
      S.luaSangrenta = AldenorCore.luaSanitizeState(S.luaSangrenta, S.steps); // legado agenda a próxima lua
      S.shopId = "borin";
      ensureDialogState(); // saves antigos sem flags de diálogo ganham conjuntos vazios
      ensureChapter2State(); // slots/backup antigos sem classe ganham Cavaleiro padrão
      // Higiene: descarta itens equipados que apontam para itens inexistentes (sem recalcular atributos — o save já traz ATK/DEF/HP com os bônus aplicados)
      DAWN_SLOTS.forEach(function (sd) {
        if (S.equipped[sd.id] !== undefined && !findItem(S.equipped[sd.id])) delete S.equipped[sd.id];
      });
      // Nomes de itens derivados do catálogo (não confiar em texto do
      // save): presentes da cerimônia mantêm nome e tipo canônicos.
      S.inventory.forEach(function (it) {
        var kit = it.catalogId ? KIT_ITEMS[it.catalogId] : null;
        var cat = it.catalogId ? catalogItem(it.catalogId) : null;
        if (kit) { it.name = kit.name; it.weaponType = kit.weaponType; }
        else if (cat && cat.slot) {
          it.name = cat.name;
          if (cat.weaponType) it.weaponType = cat.weaponType;
          if (it.grade !== 1) it.grade = 0;
        }
        else { it.name = slotDef(it.slot).label + " do Amanhecer"; delete it.catalogId; delete it.grade; }
      });
      var pendOk = function (id) { return !!catalogItem(id) ||
        id === "elixir_mp" || id === "pocao_maior" ||
        (typeof id === "string" && id.indexOf("amanhecer:") === 0); };
      if (S.pendingLoot && !pendOk(S.pendingLoot)) S.pendingLoot = null;
      if (Array.isArray(S.pendingLootQueue))
        S.pendingLootQueue = S.pendingLootQueue.filter(pendOk);
      if (!S.pendingLoot && S.pendingLootQueue && S.pendingLootQueue.length)
        S.pendingLoot = S.pendingLootQueue.shift();
      /* Retomada fora de Pedraverde com a cerimônia concluída implica
         a saída: materializa a marca antes de ativar o estado. */
      if (ceremonyDone() && !inVillageArea()) registerVillageExit();
      S.name = cleanName(S.name);
      S.battle = null; S.dialog = null; S.mode = "explore"; S.grace = 5; fxClearTransient();
      var rescued = rescueTrappedPosition();
      snapCamera(); // carregamento de save: câmera já encaixada na posição restaurada
      S.msg = "Save carregado. Bem-vindo de volta, " + S.name + " (nível " + S.lvl + ")." +
        (rescued ? " " + SAVE_RESCUE_MSG : "");
      updateHUD(); renderPanel();
      scheduleAutosave(); // estado substituído (carregar/importar/restaurar) vira o autosave
      return rescued; // quem sobrescreve S.msg reaproveita o aviso do resgate
    }
    function saveLabel() {
      return S.name + " · Nv " + S.lvl + " · " + (S.mapId === "cripta" ? "Cripta" : S.mapId === COSTA_MAP_ID ? "Costa do Naufrágio" : S.mapId === MINAS_MAP_ID ? "Minas de Brasa" : S.mapId === CORACAO_MAP_ID ? "Coração da Mina" : "Pedraverde") + " · " + S.gold + " ouro";
    }
    /* Fundação do Capítulo II exposta para validação (mesmo padrão
       dos demais __ALDENOR_*): só leitura de dados e do codec. */
    try {
      window.__ALDENOR_CH2__ = {
        classes: CLASSES, skills: SKILLS, skillUnlockLevels: SKILL_UNLOCK_LEVELS,
        enemiesTier2: ENEMIES_TIER2, itemsTier2: ITEMS_TIER2, weaponRanges: WEAPON_RANGES,
        newRegionIds: NEW_REGION_IDS, ceremonyDone: ceremonyDone,
        ceremonyState: ceremonyState, derivedStats: derivedStats,
        classPreviewScale: classPreviewScale, classCeremony: CLASS_CEREMONY,
        canEnterNewRegion: canEnterNewRegion, rangeAllows: rangeAllows,
        /* Fase 2: encontro de teste/validação e o validador único —
           as regiões (Fases 3/4) chamam startBattleTier2 do mapa. */
        startBattleTier2: startBattleTier2, distanceLabels: DISTANCE_LABELS,
        costaMapId: COSTA_MAP_ID, costaEncounters: COSTA_ENCOUNTERS,
        minasMapId: MINAS_MAP_ID, coracaoMapId: CORACAO_MAP_ID,
        minasEncounters: MINAS_ENCOUNTERS, minasLoot: MINAS_LOOT,
        borinStock: BORIN_STOCK, minasSaveGuard: minasSaveGuard,
        startMinasEncounter: startMinasEncounter, talkBrann: talkBrann,
        costaEncounterActive: costaEncounterActive, startCostaEncounter: startCostaEncounter,
        bagCount: bagCount, farolReady: farolReady, rollCostaLoot: rollCostaLoot,
        basicAttackError: basicAttackError, recuarError: recuarError,
        swapError: swapError, counterAttackAllowed: counterAttackAllowed,
        activeWeaponType: activeWeaponType, weaponPanelText: weaponPanelText,
        decodeSave: decodeSave, encodeSaveV4: encodeSaveV4, snapshot: snapshot,
        /* Fase 5: sistemas de desafio para validação. */
        statusDefs: STATUS_DEFS, archetypeChallenge: ARCHETYPE_CHALLENGE,
        weaponElementStatus: WEAPON_ELEMENT_STATUS, challengeOf: challengeOf,
        elementFactor: elementFactor, bossAbilityFactor: BOSS_ABILITY_FACTOR,
        desafioPresets: DESAFIO_PRESETS,
        desafioConfig: desafioConfig, ensureDesafioState: ensureDesafioState,
        restorativeCount: restorativeCount, restorativeFits: restorativeFits,
        signatureSkill: signatureSkill, signatureError: signatureError,
        foeName: foeName, applyStatusEffect: applyStatusEffect,
        hasStatus: hasStatus, setSemCronometro: setSemCronometro,
        semCronometro: function () { return prefSemCronometro; },
        ngPlusTier: ngPlusTier, ngPlusHpFactor: ngPlusHpFactor,
        ngPlusDmgFactor: ngPlusDmgFactor, ngPlusEligibility: ngPlusEligibility,
        commitNgPlus: commitNgPlus, fragmentPossession: fragmentPossession,
        fragmentProgress: fragmentProgress, confirmCeremony: confirmCeremony,
        doisDeTresState: doisDeTresState, doisDeTresActive: doisDeTresActive,
        doisDeTresDone: doisDeTresDone, doisDeTresPending: doisDeTresPending,
        battleAct: battleAct, state: function () { return S; }
      };
    } catch (e) {}

    /* ---------- Save automático local (3.0 Etapa 1c + 3.1 Fase 0) ----------
       Em ADIÇÃO ao save manual por código/arquivo (que não muda): grava o
       MESMO envelope v4 de encodeSaveV4() (schemaVersion 4, payload,
       checksum CRC32, meta game/version) em localStorage, na MESMA
       chave "aldenor.autosave.v3" — a chave não muda para o autosave
       antigo continuar sendo encontrado e migrado na leitura.
       Fase 0 (integridade): toda mutação relevante de estado agenda a
       gravação com debounce de 1,5 s (scheduleAutosave), coalescendo
       mudanças seguidas numa única gravação — uso de consumível no
       mundo, fuga concluída, equipar/desequipar (e reroll/subir
       raridade), compra na loja, gasto de talento, recompensa (baús,
       cogumelo, conquista), missão aceita/entregue, cura, entrar na
       Cripta, carregar/restaurar um save e Novo Jogo+. As fronteiras
       maiores que já gravavam na hora continuam gravando na hora
       (tryAutosave: vitória/level-up, fechar diálogo que mudou o
       estado, sair da loja, voltar a Pedraverde, renascer, salvar num
       slot) — e se tryAutosave for chamado numa fronteira insegura
       (ex.: completeQuest dentro do diálogo), ele agenda e a gravação
       acontece assim que o estado voltar a ser seguro, em vez de se
       perder. NUNCA grava por frame, no meio da resolução de um turno,
       durante combate ou diálogo aberto, em tile de transição
       (portão G / escada X) ou em tile inválido/cercado: flushAutosave
       confere autosaveSafeNow() e valida o payload inteiro
       (validatePayload) antes de escrever — estado parcial nunca é
       gravado; a pendência fica e tenta de novo na próxima fronteira
       segura. Se a escrita falhar (quota, modo privado), o último save
       válido guardado e o progresso atual ficam intactos, o painel de
       save avisa o modo sessão e o código/arquivo continua sendo o
       caminho portátil. Sem beforeunload: fechar a página nos
       primeiros instantes após uma mudança pode não gravar essa última
       mudança — o painel mostra a hora da última gravação efetiva.
       Desligar o interruptor cancela gravações agendadas, mas NÃO apaga
       o save já guardado; apagar é só pelo botão com confirmação, que
       também cancela qualquer gravação agendada (para ela não
       ressuscitar o save apagado). A data/hora fica numa chave
       separada, para o envelope continuar idêntico ao código exportado. */
    var AUTOSAVE_KEY = "aldenor.autosave.v3";
    var AUTOSAVE_TIME_KEY = "aldenor.autosave.time";
    var AUTOSAVE_ENABLED_KEY = "aldenor.autosave.enabled";
    var lsAvailable = (function () {
      try {
        var k = "__aldenor_ls_test__";
        window.localStorage.setItem(k, "1");
        window.localStorage.removeItem(k);
        return true;
      } catch (e) { return false; }
    })();
    var autosaveEnabled = true; // padrão: Ligado
    if (lsAvailable) {
      try { if (window.localStorage.getItem(AUTOSAVE_ENABLED_KEY) === "0") autosaveEnabled = false; } catch (e) { /* mantém Ligado */ }
    }
    var autoDeleteConfirm = false;
    function autosaveExists() {
      if (!lsAvailable) return false;
      try { return !!window.localStorage.getItem(AUTOSAVE_KEY); } catch (e) { return false; }
    }
    /* Nome da região de um save: com a posição gravada (px/py), a região
       real dentro do mapa da vila (Floresta/Lago/Fortaleza) vem do mesmo
       biomeAt do minimapa; sem posição, mantém o rótulo antigo. */
    function locLabel(mapId, px, py) {
      if (mapId === COSTA_MAP_ID) return "Costa do Naufrágio";
      if (mapId === MINAS_MAP_ID) return "Minas de Brasa";
      if (mapId === CORACAO_MAP_ID) return "Coração da Mina";
      if (typeof px !== "number" || typeof py !== "number")
        return mapId === "cripta" ? "Cripta Sombria" : "Pedraverde";
      var names = { vila: "Pedraverde", floresta: "Floresta", lago: "Lago", fortaleza: "Fortaleza Negra", cripta: "Cripta Sombria", costa: "Costa do Naufrágio", minas: "Minas de Brasa", coracao: "Coração da Mina" };
      return names[biomeAt(px, py, mapId)] || "Pedraverde";
    }
    function fmtSaveDate(iso) {
      if (!iso) return "";
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString("pt-BR") + " às " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }
    var AUTOSAVE_DEBOUNCE_MS = 1500;
    var autosaveTimer = null;        // timer do debounce/retry (null = nada agendado)
    var autosavePending = false;     // há mutação relevante ainda não gravada
    var autosaveLastWriteAt = null;  // ISO da última gravação EFETIVA nesta sessão
    var autosaveWriteFailed = false; // última tentativa de escrita falhou (quota/privado)
    var autosaveInvalidRetries = 0;  // teto de retries por payload inválido (estado parcial)
    /* Fronteira segura: fora de combate/diálogo/turno, vivo, e num tile
       andável, com saída e que não seja gatilho de transição. Loja e
       menus (mochila, talentos, save) são seguros: a mutação ali é
       atômica e o snapshot não inclui a tela aberta. A tela de fim só
       é segura na vitória (hp > 0); na derrota (hp = 0) nada grava até
       renascer na vila. */
    function autosaveSafeNow() {
      if (!S || S.mode === "title") return false;
      if (S.battle || S.dialog) return false;
      if (S.mode === "battle" || S.mode === "dialog") return false;
      if (!(S.hp > 0)) return false;
      var t = tileAt(S.px, S.py);
      if (t === "G" || t === "X" || t === "V") return false; // portão/escada/portal: transição, não é pouso
      if (isBlocked(S.px, S.py) || !hasWalkableNeighbor(S.px, S.py)) return false;
      return true;
    }
    function cancelAutosave() {
      if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
      autosavePending = false;
      autosaveInvalidRetries = 0;
    }
    /* Agenda a gravação com debounce: cada nova mutação reinicia o
       timer, então uma sequência rápida (equipar 3 peças, comprar 3
       poções) vira UMA gravação com o estado final. */
    function scheduleAutosave() {
      if (!lsAvailable || !autosaveEnabled) return;
      autosavePending = true;
      if (autosaveTimer) clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(flushAutosave, AUTOSAVE_DEBOUNCE_MS);
    }
    function flushAutosave() {
      autosaveTimer = null;
      if (!autosavePending) return;
      if (!lsAvailable || !autosaveEnabled) { autosavePending = false; return; }
      if (!autosaveSafeNow()) {
        // Combate, diálogo, transição ou tile inválido: não grava e
        // NÃO descarta a pendência — tenta de novo até a fronteira segura.
        autosaveTimer = setTimeout(flushAutosave, AUTOSAVE_DEBOUNCE_MS);
        return;
      }
      var payload = null;
      try { payload = snapshot(); } catch (e) { payload = null; }
      if (!payload || !validatePayload(payload).ok) {
        // Estado parcial/inválido nunca é gravado por cima do último
        // save válido. Retry com teto: se o estado não se corrigir, a
        // pendência cai e a próxima mutação agenda de novo.
        if (++autosaveInvalidRetries <= 10)
          autosaveTimer = setTimeout(flushAutosave, AUTOSAVE_DEBOUNCE_MS);
        else { autosavePending = false; autosaveInvalidRetries = 0; }
        return;
      }
      autosaveInvalidRetries = 0;
      try {
        // encodeSaveV4() relê o mesmo estado síncrono validado acima;
        // o envelope v4 + CRC32 é idêntico ao do código exportado.
        rotateAutosaveBackup();
        window.localStorage.setItem(AUTOSAVE_KEY, encodeSaveV4());
      } catch (e) {
        // Falha de escrita: o save válido anterior continua guardado, o
        // progresso atual e o backup da sessão não são tocados. Sem
        // retry em loop martelando a quota — a próxima mutação agenda
        // de novo, e o painel de save indica o modo sessão.
        autosavePending = false;
        autosaveWriteFailed = true;
        refreshAutosavePanelNotes();
        return;
      }
      autosavePending = false;
      autosaveWriteFailed = false;
      autosaveLastWriteAt = new Date().toISOString();
      try { window.localStorage.setItem(AUTOSAVE_TIME_KEY, autosaveLastWriteAt); }
      catch (e) { /* save gravado; só a hora guardada pode ficar antiga */ }
      refreshAutosavePanelNotes();
    }
    /* Fronteira maior: grava já se estiver seguro (comportamento da
       3.0 preservado); se não estiver, agenda com debounce em vez de
       perder a gravação. */
    function tryAutosave() {
      if (!lsAvailable || !autosaveEnabled) return;
      autosavePending = true;
      if (autosaveSafeNow()) {
        if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
        flushAutosave();
      } else {
        scheduleAutosave();
      }
    }
    function fmtSaveTime(iso) {
      if (!iso) return "";
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      return d.toLocaleDateString("pt-BR") + " às " +
        d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    }
    function autosaveLastWriteText() {
      var when = autosaveLastWriteAt;
      if (!when && lsAvailable) {
        try { when = window.localStorage.getItem(AUTOSAVE_TIME_KEY); } catch (e) { when = null; }
      }
      var txt = fmtSaveTime(when);
      return "Última gravação do save automático: " + (txt || "nenhuma ainda") + "." +
        (autosavePending ? " (nova gravação agendada…)" : "");
    }
    function autosaveSessionNoteText() {
      if (!lsAvailable)
        return "Modo sessão: o armazenamento local está indisponível neste navegador ou modo de navegação (modo privado ou bloqueado), então o save automático não grava aqui. Seu progresso atual continua nesta sessão, e o código/arquivo exportado continua sendo o caminho portátil para guardar e levar o progresso.";
      if (autosaveWriteFailed)
        return "Modo sessão: a última gravação do save automático falhou (armazenamento local indisponível ou sem espaço). O último save válido guardado e seu progresso atual foram mantidos; o código/arquivo exportado continua sendo o caminho portátil para guardar e levar o progresso.";
      return "";
    }
    /* Atualiza só os avisos do painel de save, se ele estiver aberto —
       sem re-renderizar (não apaga um código colado na caixa). */
    function refreshAutosavePanelNotes() {
      try {
        var lw = document.querySelector(".auto-last-write");
        if (lw) lw.textContent = autosaveLastWriteText();
        var sn = document.querySelector(".auto-session-note");
        if (sn) { sn.textContent = autosaveSessionNoteText(); sn.style.display = sn.textContent ? "" : "none"; }
      } catch (e) { /* painel fechado: o próximo render mostra */ }
    }
    /* Lê e valida o autosave ANTES de aplicar qualquer coisa: decodifica,
       JSON válido, schemaVersion <= 4, checksum CRC32 confere, campos
       válidos (tudo via decodeSave) e envelope pertencente a Aldenor.
       Devolve {ok:true, payload, savedAt} ou {ok:false, ...} — save
       corrompido ou de outro jogo é ignorado, sem tocar no progresso. */
    function readAutosave() {
      var unav = "Save automático indisponível neste navegador ou modo de navegação (armazenamento local bloqueado). O save por código/arquivo continua funcionando.";
      if (!lsAvailable) return { ok: false, unavailable: true, error: unav };
      var raw = null;
      try { raw = window.localStorage.getItem(AUTOSAVE_KEY); } catch (e) { return { ok: false, unavailable: true, error: unav }; }
      if (!raw) return { ok: false, empty: true };
      var res = decodeSave(raw);
      if (!res.ok) {
        var backup = readAutosaveBackup();
        if (backup) return backup;
        return { ok: false, error: "Save automático ignorado: " + res.error + " Nada foi apagado do seu progresso." };
      }
      try {
        var env = JSON.parse(b64Decode(raw));
        if (!env || !env.meta || env.meta.game !== "aldenor")
          return { ok: false, error: "Save automático ignorado: o save guardado não pertence ao jogo Aldenor. Nada foi apagado do seu progresso." };
      } catch (e) {
        return { ok: false, error: "Save automático ignorado: o conteúdo guardado está corrompido. Nada foi apagado do seu progresso." };
      }
      var when = null;
      try { when = window.localStorage.getItem(AUTOSAVE_TIME_KEY); } catch (e) { when = null; }
      return { ok: true, payload: res.payload, savedAt: when };
    }
    function deleteAutosave() {
      cancelAutosave(); // gravação agendada não ressuscita o save apagado
      autosaveLastWriteAt = null;
      try {
        window.localStorage.removeItem(AUTOSAVE_KEY);
        window.localStorage.removeItem(AUTOSAVE_TIME_KEY);
        AUTOSAVE_BACKUP_KEYS.forEach(function (k) { window.localStorage.removeItem(k); });
      } catch (e) { /* armazenamento bloqueado: nada a apagar */ }
    }
    /* CORE Fase 5: backups rotativos verificáveis. Antes de
       sobrescrever o autosave, o conteúdo atual — se decodificar
       válido — desce para o anel .bak1..bak3. Leitura com autosave
       corrompido tenta os backups do mais novo ao mais antigo. */
    var AUTOSAVE_BACKUP_KEYS = [AUTOSAVE_KEY + ".bak1", AUTOSAVE_KEY + ".bak2", AUTOSAVE_KEY + ".bak3"];
    function rotateAutosaveBackup() {
      try {
        var current = window.localStorage.getItem(AUTOSAVE_KEY);
        if (!current || !decodeSave(current).ok) return;
        for (var i = AUTOSAVE_BACKUP_KEYS.length - 1; i > 0; i--) {
          var prev = window.localStorage.getItem(AUTOSAVE_BACKUP_KEYS[i - 1]);
          if (prev) window.localStorage.setItem(AUTOSAVE_BACKUP_KEYS[i], prev);
        }
        window.localStorage.setItem(AUTOSAVE_BACKUP_KEYS[0], current);
      } catch (e) { /* backup é proteção extra; nunca bloqueia o save */ }
    }
    function readAutosaveBackup() {
      for (var i = 0; i < AUTOSAVE_BACKUP_KEYS.length; i++) {
        var raw = null;
        try { raw = window.localStorage.getItem(AUTOSAVE_BACKUP_KEYS[i]); } catch (e) { return null; }
        if (!raw) continue;
        var res = decodeSave(raw);
        if (res.ok) return { ok: true, payload: res.payload, recovered: true, backup: i + 1 };
      }
      return null;
    }
    var HUD_ELS = null, HUD_LAST = {};
    function hudSet(key, el, value) {
      if (HUD_LAST[key] === value) return;
      HUD_LAST[key] = value;
      el.textContent = value;
    }
    function hudWidth(key, el, pct) {
      var v = Math.round(pct * 10) / 10 + "%";
      if (HUD_LAST[key] === v) return;
      HUD_LAST[key] = v;
      el.style.width = v;
    }
    function updateHUD() {
      if (!HUD_ELS) {
        HUD_ELS = {};
        ["hudName", "hudLvl", "hudPhase", "hudHpTxt", "hudHp", "hudMpTxt",
         "hudMp", "hudXpTxt", "hudXpPct", "hudXp", "hudGold"].forEach(function (id) {
          HUD_ELS[id] = document.getElementById(id);
        });
      }
      var E = HUD_ELS, need = xpNeed();
      hudSet("name", E.hudName, (S.name || "Kael").toUpperCase());
      hudSet("lvl", E.hudLvl, String(S.lvl));
      hudSet("phase", E.hudPhase,
        (AldenorCore.luaStatusOf(S.luaSangrenta, S.steps).ativa ? "Lua Sangrenta" : phase()) +
        (!isPortrait() && S.mapId === "cripta" ? " · Cripta" : ""));
      var hudMaxHp = effMaxHp(), hudMaxMp = effMaxMp();
      hudSet("hpTxt", E.hudHpTxt, S.hp + "/" + hudMaxHp);
      hudWidth("hpW", E.hudHp, Math.max(0, Math.min(100, 100 * S.hp / hudMaxHp)));
      var low = S.hp / hudMaxHp <= 0.3;
      if (HUD_LAST.hpLow !== low) { HUD_LAST.hpLow = low; E.hudHp.classList.toggle("low", low); }
      hudSet("mpTxt", E.hudMpTxt, S.mp + "/" + hudMaxMp);
      hudWidth("mpW", E.hudMp, Math.max(0, Math.min(100, 100 * S.mp / Math.max(1, hudMaxMp))));
      hudSet("xpTxt", E.hudXpTxt, S.xp + "/" + need);
      hudSet("xpPct", E.hudXpPct,
        Math.max(0, Math.min(100, Math.round(100 * S.xp / need))) + "%");
      hudWidth("xpW", E.hudXp, 100 * S.xp / need);
      hudSet("gold", E.hudGold, String(S.gold));
      updateObjectiveChip();
      // itens, ATK/DEF e talentos vivem na aba Herói do menu (Fase 2)
    }

