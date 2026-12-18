    /* ---------- Estado ---------- */
    var S;
    function newGame() {
      extraSaveFields = {}; // campos desconhecidos de um save anterior não vazam
      S = {
        mode: "title",            // title | explore | dialog | battle | shop | end
        px: 5, py: 17, dir: "up", stepAlt: false, // r155 spawn não encara o gatilho da Costa
        hp: 32, maxHp: 32, mp: 10, maxMp: 10,
        atk: 7, def: 2, lvl: 1, xp: 0, gold: 20,
        potions: 2, potionsMaior: 0, ess: 1,
        quest: false, bossDead: false, chestOpen: false,
        sword: false, armor: false,
        kills: 0, grace: 0,
        dialog: null, battle: null,
        msg: "A vila de Pedraverde desperta sob um céu pesado. Fale com o Ancião Eldrin.",
        /* --- 2.0 --- */
        name: "Kael", diff: "normal", ng: 0,
        appearance: window.AldenorAppearance.sanitize(null), // só visual; classe vem depois, com o Ancião
        mapId: "vila", steps: 0, clockSteps: 0, // r141: relógio 2x separado do contador de passos da jornada
        talentPts: 0, talents: { poder: 0, vital: 0, arcano: 0, guarda: 0 },
        elixirs: 0, amulet: false,
        quests: { slimes: "none", goblins: "none", shrooms: "none",
          dois_de_tres: false, dois_de_tres_balsamo_pendente: false },
        qprog: { slimes: 0, goblins: 0, shrooms: 0 },
        mushTaken: {}, shroomsGot: 0,
        killTypes: {}, seen: {},
        kingDead: false, cryptChestOpen: false,
        achv: {}, toast: "",
        /* --- 3.0 Etapa 2: loot, pity, Set Amanhecer, inventário --- */
        inventory: [], equipped: {}, fragments: 0,
        pity: { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 },
        obtained: { "0": [], "1": [], "2": [], "3": [], "4": [], "5": [] },
        nextItemId: 1, setTier4Applied: false, lastLoot: null,
        /* --- 3.0 Etapa 3: flags de diálogo/missão + histórico --- */
        dialogSeen: {}, knownNpcs: {}, visitedMaps: { vila: true }, dialogHistory: [],
        /* --- Capítulo II Fase 0: classe/cerimônia (inertes até a
           cerimônia de Eldrin; Cavaleiro padrão não muda atributos) --- */
        player: { class: "cavaleiro" }, capitulo2: false, capitulo2Concluido: false, skillPoints: 0,
        /* --- Capítulo II Fase 3: bolsa da Costa + loot pendente --- */
        bag: {}, pendingLoot: null, shopId: "borin",
        /* --- Capítulo II Fase 5: Relíquias de dificuldade --- */
        desafio: desafioDefaults(),
        /* --- Capítulo II Fase 7: Novo Jogo+ (Nova aventura = tier 0) --- */
        ngPlus: { tier: 0 },
        /* --- Lua Sangrenta (2026-12-16): estreia na segunda noite --- */
        luaSangrenta: { proximaNoite: 1, ultimaNoite: -1, avisadaNoite: -1, eventos: 0 },
        jornada: AldenorCore.jornadaDefaults() // r191 B4
      };
    }
    function xpNeed() { return S.lvl * 25; }
    /* r132: números pt-BR (milhar com ponto) — fonte única de exibição */
    function fmtNum(n) {
      return Number.isFinite(n) ? Math.round(n).toLocaleString("pt-BR") : String(n);
    }
    function curMap() { return mapById(S.mapId); }
    /* r141 (playtest 23:27): ciclo dobrado — Dia 140, Entardecer 50,
       Noite 110 passos de relógio (clockSteps; legado = steps×2). */
    /* r142 (playtest 23:28): personagem ~20% mais lento — cadência
       canônica do passo 150→188 ms (6,67→5,32 tiles/s, −20,2%),
       trava anti-spam 140→175 ms. Fonte única: solo, coop, dpad,
       teclado segurado e orçamento do servidor leem daqui (o
       servidor espelha 181 ms no token bucket). Encontros por
       distância não mudam: taxa por passo é a mesma. */
    var PASSO_MS = 188, PASSO_MIN_MS = 175;
    function clockNow() {
      return typeof S.clockSteps === "number" ? S.clockSteps : (S.steps || 0) * 2;
    }
    /* Cogumelos da Mira: mushTaken[i] = clockSteps da coleta (legado
       true = coletado há muito tempo, já renasceu). Renasce após
       meio ciclo (150 passos de relógio). */
    var MUSHROOM_RESPAWN = 150;
    function mushroomAvailable(i) {
      var v = S.mushTaken ? S.mushTaken[i] : null;
      if (!v) return true;
      if (v === true) return true;
      return typeof v === "number" && clockNow() - v >= MUSHROOM_RESPAWN;
    }
    function phase() {
      var c = clockNow() % 300;
      return c < 140 ? "Dia" : (c < 190 ? "Entardecer" : "Noite");
    }
    function isNight() { return phase() === "Noite"; }
    /* r177 Bênção da Forja: 1×/ciclo, desconto 20% nas receitas,
       save aditivo (ausência = false), não acumula com Tremor. */
    function bencaoForjaAtiva() { return !!(S && S.bencaoForja && S.bencaoForjaNoite === Math.floor(clockNow() / 300)); } // leva122 reseta a cada ciclo
    function receberBencaoForja() {
      if (bencaoForjaAtiva()) { S.msg = "Borin: “A bênção já está com você neste ciclo.”"; renderPanel(); return; }
      S.bencaoForja = true; S.bencaoForjaNoite = Math.floor(clockNow() / 300); sfx("heal");
      S.msg = "Cerimônia da Forja: Borin ergue o martelo, faíscas suaves sobem — receitas da forja com 20% de desconto neste ciclo.";
      updateHUD(); renderPanel(); pushToast(S.msg, "info"); scheduleAutosave();
    }
    function ensureJornada() { S.jornada = AldenorCore.jornadaSanitize(S.jornada); return S.jornada; }
    function ensureEndgame() { S.endgame = AldenorCore.endgameSanitize(S.endgame); return S.endgame; }
    /* r208 tempo honesto: só aba visível conta (30s/tick). */
    if (typeof setInterval === "function") setInterval(function () { try { if (S && typeof document !== "undefined" && !document.hidden && S.mode !== "title") {
      S.endgame = AldenorCore.acumularTempoOf(S.endgame, 30, true); } } catch (e) {} }, 30000);
    /* r201/r204 Arena de Ecos: opt-in pelo Diário, 1 mutador telegrafado,
       fuga permitida (isBoss desligado na arena), sem punição nova. */
    function startArenaEco(ecoId, mutadorId, duplo) {
      var eco = AldenorCore.ECOS.filter(function (e) { return e.id === ecoId; })[0];
      if (!eco || !AldenorCore.ecosDisponiveisOf(S).some(function (e) { return e.id === ecoId; }))
        { S.msg = "Este eco ainda não existe: derrote o chefe primeiro."; renderPanel(); return false; }
      if (S.battle) { S.msg = "Termine a luta atual antes da Arena."; renderPanel(); return false; }
      var mut = AldenorCore.mutadorArenaOf(mutadorId);
      if (eco.tier2) { var r = startBattleTier2(eco.id, {}); if (r && !r.ok) { S.msg = r.error; renderPanel(); return false; } }
      else startBattle(eco.id, true);
      if (!S.battle) return false;
      var b = S.battle;
      b.isBoss = false; // fuga da arena permitida, sem punição nova
      b.arena = { eco: eco.id, mutador: mut.id, duplo: duplo || null,
        danoCausado: 0, danoRecebido: 0, hpInicio: S.hp, hpFoe: 0 };
      var foe = b.chapter === 2 ? (b.foes && b.foes[0]) : b;
      if (foe) { var f = AldenorCore.aplicarMutadorArenaOf(
        { hp: foe.maxHp || foe.hp, atk: foe.atk, def: foe.def || (foe.enemy && foe.enemy.def) || 0 }, mut.id);
        foe.hp = foe.maxHp = f.hp; foe.atk = f.atk; b.arena.hpFoe = f.hp;
        if (foe.enemy) foe.enemy = Object.assign({}, foe.enemy, { def: f.def }); else foe.def = f.def; }
      b.log.push("Arena de Ecos — " + eco.nome + " · Mutador " + mut.nome + ": " + mut.desc +
        " Fuga permitida, sem punição.");
      renderPanel(); updateHUD(); return true;
    }
    function festivalAtual() { return AldenorCore.festivalOf(clockNow(), S.luaSangrenta); }
    function registrarMarco(id) { var j = ensureJornada();
      if (!j.marcos.some(function (m) { return m.id === id; }))
        j.marcos.push({ id: id, noite: Math.floor(clockNow() / 300) }); }
    /* r191 objetivos sociais do festival: 3 vizinhos + violeira + item comum, 1x/festival */
    function festivalProgresso(tipo, npcId) {
      var f = festivalAtual(); if (!f.ativa || S.mapId !== "vila") return;
      var j = ensureJornada();
      if (j.festival.dia !== f.diaFestival)
        j.festival = { dia: f.diaFestival, vizinhos: [], ouviu: false, entregou: false, recompensa: false };
      if (tipo === "vizinho" && npcId && j.festival.vizinhos.indexOf(npcId) < 0) j.festival.vizinhos.push(npcId);
      if (tipo === "ouviu") j.festival.ouviu = true;
      if (tipo === "entregou" && S.potions > 0) { S.potions--; j.festival.entregou = true; }
      if (!j.festival.recompensa && j.festival.vizinhos.length >= 3 && j.festival.ouviu && j.festival.entregou) {
        j.festival.recompensa = true; j.festivalFeito = true;
        // leva198: via r81, legado >99 preservado, excedente vira ouro
        var bolsa = S.potions + (S.potionsMaior||0) + (S.ess||0) + (S.elixirs||0);
        var cabe = Math.max(0, Math.min(2, 99 - bolsa));
        if (S.potions >= 99) cabe = 0;
        S.potions += cabe; if (cabe < 2) S.gold += (2 - cabe) * 7;
        registrarMarco("festival"); unlock("j_festival");
        S.toast = "Festival da Maré: a vila agradece — +2 poções (teto do festival).";
      }
      scheduleAutosave();
    }
    function mareBaixa() { var mb = AldenorCore.mareBaixaOf(clockNow());
      if (mb.ativa && S.mapId === COSTA_MAP_ID) { try { unlock("j_mare"); } catch (e) {} } // leva186
      return mb; } // r165
    function tremorMinas() { return AldenorCore.tremorOf(clockNow()); } // r179
    /* ---------- Lua Sangrenta (regra pura no Core) ----------
       Relógio: clockSteps do ciclo dia/noite (r141, 300 passos). Estreia na segunda
       noite, recorrência a cada 2–4 noites sorteada pelo RNG de
       gameplay, aviso no entardecer, fim ao amanhecer. Refúgio:
       Pedraverde e interiores — lá a noite segue normal. */
    function luaStatus() {
      return AldenorCore.luaStatusOf(S.luaSangrenta, clockNow());
    }
    function luaExposta() { // evento ativo E fora do refúgio
      return luaStatus().ativa && !AldenorCore.luaIsRefuge(S.mapId, S.py, S.px);
    }
    function advanceLua() {
      var lua = S.luaSangrenta;
      var noite = Math.floor(clockNow() / 300);
      // O sorteio da próxima lua só consome RNG no amanhecer do evento.
      var sorteio = (lua && lua.ultimaNoite === lua.proximaNoite &&
        noite === lua.proximaNoite + 1) ? gameRng("encounters") : 0;
      var r = AldenorCore.luaAdvance(lua, clockNow(), sorteio);
      S.luaSangrenta = r.state;
      r.eventos.forEach(function (ev) {
        /* Efeitos PixelFX por código (só apresentação): sinal no
           aviso, eclipse+fenda no nascimento, raios no amanhecer. */
        var hx = S.px * TILE + 8, hy = S.py * TILE + 6;
        if (ev === "aviso") {
          sfx("lua_aviso");
          S.toast = AldenorCore.luaAvisoTextoOf(S.luaSangrenta && S.luaSangrenta.eventos);
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("flare", hx, hy, "explore");
        } else if (ev === "inicio") {
          sfx("lua_inicio");
          S.toast = "A Lua Sangrenta nasceu. Olhos se abrem na floresta…";
          try { if (AldenorCore.luaEclipseOf(S.luaSangrenta, clockNow())) unlock("j_eclipse"); } catch (e) {} // leva186
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("eclipse", hx + 52, hy - 52, "explore");
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("portal", hx, hy + 10, "explore");
        } else if (ev === "fim") {
          sfx("lua_fim");
          S.toast = "O amanhecer dissolve a Lua Sangrenta.";
          if ((S.luaGolemVitorias || 0) >= 1 && !S.luaCenaAmanhecer) {
            S.luaCenaAmanhecer = true; // r185 cena 1×, reconexão não repete
            S.toast = "Raios dourados sobre Pedraverde: Eldrin ergue a bengala, Mira abre as janelas — a vila acordou depois da queda do Golem.";
          }
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("godrays", hx, hy, "explore");
        }
      });
      if (S.luaTalisma && AldenorCore.luaAvisoAntecipadoOf(S.luaSangrenta, clockNow(), true) &&
          S._talismaAvisou !== S.luaSangrenta.proximaNoite) {
        S._talismaAvisou = S.luaSangrenta.proximaNoite;
        S.toast = "O Talismã da Vigília esfria: a lua nasce vermelha amanhã à noite.";
        sfx("lua_aviso");
      }
      if (r.eventos.length) scheduleAutosave();
    }
    function unlock(id) {
      if (S.achv[id]) return;
      S.achv[id] = true;
      for (var i = 0; i < ACHIEVEMENTS.length; i++)
        if (ACHIEVEMENTS[i].id === id) S.toast = "Conquista desbloqueada: " + ACHIEVEMENTS[i].name + "!";
      sfx("win");
      scheduleAutosave(); // recompensa/conquista fora dos eventos antigos também grava
    }
    function checkRich() { if (S.gold >= 150) unlock("rich"); }

    /* ============================================================
       3.0 — Etapa 2: LOOT, PITY, SET AMANHECER E INVENTÁRIO
       Drops: normal 40%, chefe/mini-chefe 100%, exatamente 1 item
       por drop. Raridade condicional ao drop: Comum 55%, Incomum
       25%, Raro 12%, Épico 6%, Lendário 2%. Nível do item = nível
       do jogador no drop. Multiplicadores: 1 / 1,2 / 1,4 / 1,7 / 2,0.
       ============================================================ */
    var RARITIES = [
      { name: "Comum",    mult: 1.0, color: "#7d838e" },
      { name: "Incomum",  mult: 1.2, color: "#2e7d3a" },
      { name: "Raro",     mult: 1.4, color: "#2f55c9" },
      { name: "Épico",    mult: 1.7, color: "#8b3fd9" },
      { name: "Lendário", mult: 2.0, color: "#c97e0a" },
      { name: "Mítico",   mult: 2.4, color: "#ff2a4a" }
    ];
    var RARITY_WEIGHTS = [55, 25, 12, 6, 2];
    var DAWN_SLOTS = [
      { id: "espada",   label: "Espada",   atk: 3, def: 0, hp: 0, mp: 0 },
      { id: "armadura", label: "Armadura", atk: 0, def: 2, hp: 6, mp: 0 },
      { id: "elmo",     label: "Elmo",     atk: 0, def: 1, hp: 4, mp: 0 },
      { id: "botas",    label: "Botas",    atk: 0, def: 1, hp: 2, mp: 0 },
      { id: "luvas",    label: "Luvas",    atk: 1, def: 1, hp: 0, mp: 0 },
      { id: "escudo",   label: "Escudo",   atk: 0, def: 3, hp: 0, mp: 0 },
      { id: "amuleto",  label: "Amuleto",  atk: 1, def: 1, hp: 0, mp: 3 },
      { id: "anel",     label: "Anel",     atk: 2, def: 0, hp: 0, mp: 1 }
    ];
    function slotDef(id) { for (var i = 0; i < DAWN_SLOTS.length; i++) if (DAWN_SLOTS[i].id === id) return DAWN_SLOTS[i]; return DAWN_SLOTS[0]; }
    function dropsDisabled() {
      try { return !!window.__ALDENOR_DISABLE_DROPS__; } catch (e) { return false; }
    }
    function ensureLootState() {
      if (!S) return;
      if (!Array.isArray(S.inventory)) S.inventory = [];
      if (!S.equipped || typeof S.equipped !== "object" || Array.isArray(S.equipped)) S.equipped = {};
      if (typeof S.fragments !== "number" || !isFinite(S.fragments) || S.fragments < 0) S.fragments = 0;
      if (!S.pity || typeof S.pity !== "object") S.pity = { sinceRare: 0, sinceEpic: 0, sinceLegendary: 0 };
      ["sinceRare", "sinceEpic", "sinceLegendary"].forEach(function (k) {
        if (typeof S.pity[k] !== "number" || !isFinite(S.pity[k]) || S.pity[k] < 0) S.pity[k] = 0;
      });
      if (!S.obtained || typeof S.obtained !== "object" || Array.isArray(S.obtained)) S.obtained = {};
      for (var r = 0; r < 6; r++) if (!Array.isArray(S.obtained[String(r)])) S.obtained[String(r)] = [];
      if (typeof S.nextItemId !== "number" || !isFinite(S.nextItemId) || S.nextItemId < 1) S.nextItemId = 1;
      if (typeof S.setTier4Applied !== "boolean") S.setTier4Applied = false;
    }
    function rollRarityIdx() {
      var total = 0, i; for (i = 0; i < RARITY_WEIGHTS.length; i++) total += RARITY_WEIGHTS[i];
      var roll = gameRng("loot") * total;
      for (i = 0; i < RARITY_WEIGHTS.length; i++) { roll -= RARITY_WEIGHTS[i]; if (roll < 0) return i; }
      return 0;
    }
    function makeItem(slotId, rarityIdx, level) {
      var sd = slotDef(slotId);
      var mult = RARITIES[rarityIdx].mult;
      var lf = 1 + (Math.max(1, level) - 1) * 0.25;
      function sc(base) { return base > 0 ? Math.max(1, Math.round(base * lf * mult)) : 0; }
      return {
        id: S.nextItemId++, slot: slotId, rarity: rarityIdx, level: Math.max(1, level),
        name: sd.label + " do Amanhecer",
        atk: sc(sd.atk), def: sc(sd.def), hp: sc(sd.hp), mp: sc(sd.mp)
      };
    }
    function itemStatsText(it) {
      var parts = [];
      if (it.atk) parts.push("ATK +" + it.atk);
      if (it.def) parts.push("DEF +" + it.def);
      if (it.hp) parts.push("HP máx +" + it.hp);
      if (it.mp) parts.push("MP máx +" + it.mp);
      // r138 (L40-4): arma declara elemento+status onde se equipa/
      // recebe (mochila, reveal, equipar) — fonte única da tabela.
      var wes = (typeof weaponElementStatus === "function") ? weaponElementStatus(it) : null;
      if (wes) parts.push(wes.element + " + " +
        ((typeof STATUS_DEFS !== "undefined" && STATUS_DEFS[wes.status])
          ? STATUS_DEFS[wes.status].label.toLowerCase() : wes.status) + " no básico");
      return parts.length ? parts.join(" · ") : "sem bônus de atributos";
    }
    function findItem(id) {
      ensureLootState();
      for (var i = 0; i < S.inventory.length; i++) if (S.inventory[i].id === id) return S.inventory[i];
      return null;
    }
    function equippedItemForSlot(slotId) {
      ensureLootState();
      var id = S.equipped[slotId];
      return id !== undefined && id !== null ? findItem(id) : null;
    }
    function equippedCount() {
      ensureLootState();
      var n = 0;
      DAWN_SLOTS.forEach(function (sd) { var it = equippedItemForSlot(sd.id);
        if (it && !isLuaItem(it) && !it.talismaVigilia) n++; }); // leva188 fora do Amanhecer
      return n;
    }
    function addItemStats(it) {
      S.atk += it.atk || 0; S.def += it.def || 0;
      if (it.hp) { S.maxHp += it.hp; S.hp += it.hp; }
      if (it.mp) { S.maxMp += it.mp; S.mp += it.mp; }
    }
    function removeItemStats(it) {
      S.atk -= it.atk || 0; S.def -= it.def || 0;
      /* Teto pelo máximo derivado (Fase 1); sem cerimônia é o mesmo
         máximo persistido de sempre. Só limita quando o item removido
         sustentava HP/MP — excesso preservado pela cerimônia não some
         ao desequipar uma peça sem HP/MP. */
      if (it.hp) { S.maxHp -= it.hp; if (S.hp > effMaxHp()) S.hp = effMaxHp(); }
      if (it.mp) { S.maxMp -= it.mp; if (S.mp > effMaxMp()) S.mp = effMaxMp(); }
      if (S.maxHp < 1) S.maxHp = 1;
      if (S.hp < 1 && S.mode !== "battle") S.hp = 1;
    }
    function refreshSetTier4() {
      ensureLootState();
      var n = equippedCount();
      if (n >= 4 && !S.setTier4Applied) {
        S.def += 1; S.maxHp += 10; S.hp += 10; S.setTier4Applied = true;
      } else if (n < 4 && S.setTier4Applied) {
        S.def -= 1; S.maxHp -= 10; S.setTier4Applied = false;
        if (S.hp > effMaxHp()) S.hp = effMaxHp();
      }
    }
    function equipItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return false;
      var old = equippedItemForSlot(it.slot);
      if (old && old.id === it.id) return true;
      if (!weaponAllowedForClass(it)) {
        S.msg = classById(S.player.class).name + " não usa " +
          WEAPON_TYPE_LABELS[itemWeaponType(it)].toLowerCase() + ". " + it.name +
          " continua na mochila — sua arma de classe segue equipada.";
        updateHUD(); renderPanel();
        return false;
      }
      if (old) { delete S.equipped[it.slot]; removeItemStats(old); }
      S.equipped[it.slot] = it.id;
      addItemStats(it);
      refreshSetTier4();
      S.msg = "Você equipou " + it.name + " (" + RARITIES[it.rarity].name + ", " + slotDef(it.slot).label + "): " + itemStatsText(it) + ". Conjunto Amanhecer: " + equippedCount() + "/8 peças equipadas.";
      sfx("coin"); updateHUD();
      scheduleAutosave(); // equipar: grava com debounce (várias peças = 1 gravação)
      return true;
    }
    function unequipSlot(slotId) {
      ensureLootState();
      var it = equippedItemForSlot(slotId); if (!it) return;
      delete S.equipped[slotId];
      removeItemStats(it);
      refreshSetTier4();
      S.msg = "Você desequipou " + it.name + " (" + RARITIES[it.rarity].name + "). O item continua na mochila. Conjunto Amanhecer: " + equippedCount() + "/8 peças equipadas.";
      updateHUD();
      scheduleAutosave(); // desequipar também é mutação relevante
    }
    /* Chance (%) de o reroll sair com raridade MENOR (r74, L3-4):
       pesos 55/25/12/6/2 — Incomum 55, Raro 80, Épico 92,
       Lendário 98. A tela mostra antes de gastar os 3 Fragmentos. */
    function rerollWorsenChance(rarity) {
      var s = 0;
      for (var i = 0; i < rarity && i < RARITY_WEIGHTS.length; i++) s += RARITY_WEIGHTS[i];
      return s;
    }
    function rerollItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (it.talismaVigilia) { S.msg = AldenorCore.itemUnicoAvisoOf(it, S.inventory) + " Não pode ser rerolado."; renderPanel(); return; }
      if (isLuaItem(it)) { S.msg = it.name + " é da Lua Sangrenta: Fragmentos do Amanhecer não a reforjam."; renderPanel(); return; }
      if (it.catalogId) { S.msg = it.name + " é um presente da cerimônia de Eldrin e não pode ser rerolado."; renderPanel(); return; }
      if (S.fragments < 3) { S.msg = "Fragmentos insuficientes para rerolar: você tem " + S.fragments + " e precisa de 3."; return; }
      S.fragments -= 3;
      var wasEquipped = S.equipped[it.slot] === it.id;
      if (wasEquipped) { delete S.equipped[it.slot]; removeItemStats(it); refreshSetTier4(); }
      var newRarity = rollRarityIdx(); // reroll não usa pity e não zera contadores
      var obt = S.obtained[String(newRarity)];
      var avail = DAWN_SLOTS.filter(function (sd) { return obt.indexOf(sd.id) < 0; });
      if (!avail.length) avail = DAWN_SLOTS.slice(); // set completo nessa raridade: reroll ainda devolve um equipamento
      var sd = avail[Math.floor(gameRng("loot") * avail.length)];
      var fresh = makeItem(sd.id, newRarity, S.lvl);
      fresh.id = it.id; // mantém a identidade do item rerolado
      S.nextItemId--; // makeItem consumiu um id; o reroll reaproveita o id antigo
      it.slot = fresh.slot; it.rarity = fresh.rarity; it.level = fresh.level;
      it.name = fresh.name; it.atk = fresh.atk; it.def = fresh.def; it.hp = fresh.hp; it.mp = fresh.mp;
      if (obt.indexOf(it.slot) < 0) obt.push(it.slot);
      S.msg = "Reroll concluído (3 Fragmentos gastos" + (wasEquipped ? "; o item foi desequipado" : "") + "): agora é " + it.name + " — " + RARITIES[it.rarity].name + ", " + slotDef(it.slot).label + ", Nv " + it.level + ": " + itemStatsText(it) + ". Fragmentos restantes: " + S.fragments + ".";
      sfx("magic"); updateHUD();
      scheduleAutosave(); // reroll gastou Fragmentos e mudou o item
    }
    function upgradeItemRarity(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (isLuaItem(it)) { S.msg = it.name + " é da Lua Sangrenta: a raridade dela só vem do evento."; renderPanel(); return; }
      if (it.catalogId) { S.msg = it.name + " é um presente da cerimônia de Eldrin e não muda de raridade."; renderPanel(); return; }
      /* Teto Lendário (r73, L3-3): Mítico só vem do Boss da Lua —
         mesmo teto da UI solo, da UI coop e do servidor. */
      if (it.rarity >= 4) { S.msg = "Este item já é Lendário — Mítico só vem do Boss da Lua Sangrenta."; return; }
      if (S.fragments < 10) { S.msg = "Fragmentos insuficientes para subir a raridade: você tem " + S.fragments + " e precisa de 10."; return; }
      S.fragments -= 10;
      var wasEquipped = S.equipped[it.slot] === it.id;
      if (wasEquipped) { delete S.equipped[it.slot]; removeItemStats(it); }
      var fresh = makeItem(it.slot, it.rarity + 1, it.level);
      S.nextItemId--; // descarta o id temporário de makeItem
      it.rarity = fresh.rarity; it.atk = fresh.atk; it.def = fresh.def; it.hp = fresh.hp; it.mp = fresh.mp; it.name = fresh.name;
      var obt = S.obtained[String(it.rarity)];
      if (obt.indexOf(it.slot) < 0) obt.push(it.slot);
      if (wasEquipped) { S.equipped[it.slot] = it.id; addItemStats(it); refreshSetTier4(); }
      S.msg = "Raridade elevada (10 Fragmentos gastos): " + it.name + " agora é " + RARITIES[it.rarity].name + " — " + itemStatsText(it) + ". Fragmentos restantes: " + S.fragments + ".";
      sfx("win"); updateHUD();
      scheduleAutosave(); // subir raridade gastou Fragmentos e mudou o item
    }
    /* Reforjar nível (r94, L5-2): peça do Amanhecer não congela no
       nível do drop. Custo max(2, nível atual − nível do item)
       Fragmentos; mantém id/slot/raridade/nome/equipado. */
    var reforgeConfirmId = -1;
    function reforgeLevelCost(it) {
      return AldenorCore.reforgeLevelCostOf(it.level || 1, S.lvl);
    }
    function reforgeLevelItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (isLuaItem(it)) { S.msg = it.name + " é da Lua Sangrenta: Fragmentos do Amanhecer não a reforjam."; renderPanel(); return; }
      if (it.catalogId) { S.msg = it.name + " é um presente da cerimônia de Eldrin e não pode ser reforjado."; renderPanel(); return; }
      var cost = reforgeLevelCost(it);
      if (cost === null) { S.msg = it.name + " já está no seu nível (" + (it.level || 1) + ") ou acima — nada a reforjar."; renderPanel(); return; }
      if (S.fragments < cost) { S.msg = "Fragmentos insuficientes para reforjar o nível: você tem " + S.fragments + " e precisa de " + cost + "."; renderPanel(); return; }
      if (reforgeConfirmId !== it.id) {
        reforgeConfirmId = it.id;
        var preview = AldenorCore.itemStatsAtLevel(it.slot, it.rarity, S.lvl);
        S.msg = "Reforjar " + it.name + " do nível " + (it.level || 1) + " para " + S.lvl +
          " por " + cost + " Fragmentos? Stats: " + itemStatsText(it) + " → " +
          itemStatsText(preview) + ". Toque de novo para confirmar.";
        renderPanel(); return;
      }
      reforgeConfirmId = -1;
      S.fragments -= cost;
      var wasEquipped = S.equipped[it.slot] === it.id;
      if (wasEquipped) { delete S.equipped[it.slot]; removeItemStats(it); }
      var fresh = AldenorCore.itemStatsAtLevel(it.slot, it.rarity, S.lvl);
      it.level = S.lvl; it.atk = fresh.atk; it.def = fresh.def; it.hp = fresh.hp; it.mp = fresh.mp;
      if (wasEquipped) { S.equipped[it.slot] = it.id; addItemStats(it); refreshSetTier4(); }
      S.msg = "Nível reforjado (" + cost + " Fragmentos gastos): " + it.name +
        " agora é nível " + it.level + " — " + itemStatsText(it) +
        ". Fragmentos restantes: " + S.fragments + ".";
      sfx("magic"); updateHUD();
      scheduleAutosave();
    }
    /* Descartar equipamento (r75, L3-5): sumidouro p/ duplicata da
       Lua e peça repetida. Equipado e presente da cerimônia são
       protegidos; a UI pede confirmação em dois toques. */
    var discardConfirmId = -1;
    var bagExpandedId = -1; // r108 (L12-3): ações só do item aberto
    var lastSoldItem = null; // r108 (L20-2): recompra na mesma visita
    function discardItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (S.equipped[it.slot] === it.id) {
        S.msg = it.name + " está equipado: desequipe antes de descartar.";
        renderPanel(); return;
      }
      if (it.locked) {
        S.msg = it.name + " está travado na mochila: destrave antes de descartar.";
        renderPanel(); return;
      }
      if (it.talismaVigilia && discardConfirmId !== it.id) {
        discardConfirmId = it.id;
        S.msg = AldenorCore.itemUnicoAvisoOf(it, S.inventory) + " Descartar mesmo assim? Toque de novo para confirmar.";
        renderPanel(); pushToast(S.msg, "err"); return;
      }
      if (it.catalogId && KIT_ITEMS[it.catalogId]) {
        S.msg = it.name + " é um presente da cerimônia de Eldrin e não pode ser descartado.";
        renderPanel(); return;
      }
      S.inventory = S.inventory.filter(function (x) { return x.id !== it.id; });
      discardConfirmId = -1;
      S.msg = "Você descartou " + it.name + " (" + RARITIES[it.rarity].name + ").";
      sfx("magic"); updateHUD();
      scheduleAutosave();
    }
    /* Vender equipamento/consumível nas lojas (playtest 21:59, r86).
       Preço do equipamento: round((3+nível) × mult²) — escala com o
       poder da peça e fica muito abaixo do preço de compra de loja
       (35–70), sem arbitragem. Simulação (leva6): vendendo todo drop
       no nível 9, +26% de ouro/batalha — sumidouro de duplicata, não
       farm dominante. Consumível: metade do preço (mesma tabela do
       excedente de recompensa da r81). Presente da cerimônia não
       vende; peça da Lua vende (duplicata vira ouro). Raro+ ou
       equipado pede confirmação em dois toques; equipado vendido é
       desequipado antes. "obtained" não muda: é registro de coleção,
       igual ao descartar (r75). */
    var sellConfirmId = -1;
    function itemSellPrice(it) {
      var mult = RARITIES[it.rarity].mult;
      var preco = Math.max(1, Math.round((3 + (it.level || 1)) * mult * mult));
      /* leva122: peça de catálogo recém-comprada nunca vende acima da
         compra (menor equip 35) — teto 30 fecha arbitragem Nv1-99. */
      return it.catalogId ? Math.min(preco, 30) : preco;
    }
    function sellItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (it.locked) {
        S.msg = it.name + " está travado na mochila: destrave antes de vender.";
        renderPanel(); return;
      }
      if (it.catalogId && KIT_ITEMS[it.catalogId]) {
        S.msg = it.name + " é um presente da cerimônia de Eldrin e não pode ser vendido.";
        renderPanel(); return;
      }
      var equipped = S.equipped[it.slot] === it.id;
      if ((it.rarity >= 2 || equipped || it.talismaVigilia) && sellConfirmId !== it.id) {
        sellConfirmId = it.id;
        S.msg = (it.talismaVigilia ? AldenorCore.itemUnicoAvisoOf(it, S.inventory) + " " : "") + "Vender " + it.name + " (" + RARITIES[it.rarity].name +
          (equipped ? ", equipado" : "") + ") por " + itemSellPrice(it) +
          " de ouro? Toque em CONFIRMAR para concluir.";
        renderPanel(); pushToast(S.msg, "info"); return;
      }
      sellConfirmId = -1;
      var price = itemSellPrice(it);
      if (equipped) { delete S.equipped[it.slot]; removeItemStats(it); refreshSetTier4(); }
      S.inventory = S.inventory.filter(function (x) { return x.id !== it.id; });
      lastSoldItem = { item: it, price: price };
      S.gold += price; checkRich();
      S.msg = "Você vendeu " + it.name + " (" + RARITIES[it.rarity].name + ") por " +
        price + " de ouro.";
      sfx("coin"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }
    /* Consumíveis vendáveis: contadores + regionais da bolsa. */
    var SELLABLE_CONSUMABLES = [
      { key: "potions", label: "Poção" }, { key: "potionsMaior", label: "Poção Maior" }, { key: "ess", label: "Essência de Mana" },
      { key: "elixirs", label: "Elixir" },
      { key: "tonico_salino", label: null }, { key: "infusao_da_mare", label: null },
      { key: "balsamo_da_mina", label: null }
    ];
    function consumableCount(key) {
      ensureBagState();
      return (key === "potions" || key === "potionsMaior" || key === "ess" || key === "elixirs")
        ? (S[key] || 0) : bagCount(key);
    }
    function sellConsumable(key) {
      var price = RESTORATIVE_GOLD_VALUE[key];
      if (!price || consumableCount(key) <= 0) return;
      if (key === "potions" || key === "potionsMaior" || key === "ess" || key === "elixirs") S[key]--;
      else addBag(key, -1);
      S.gold += price; checkRich();
      var label = key === "potionsMaior" ? "Poção Maior" : key === "potions" ? "Poção" : key === "ess" ? "Essência de Mana" :
        key === "elixirs" ? "Elixir" : catalogName(key);
      S.msg = "Você vendeu 1 " + label + " por " + price + " de ouro. Restam " +
        consumableCount(key) + ".";
      sfx("coin"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }
    /* Desmontar na forja (playtest 21:59, r87): equipamento vira
       Fragmentos do Amanhecer por raridade [1,1,2,3,5,8]. Simulação
       (leva6): desmontando todo drop, 0,53 frag/batalha → reroll (3)
       a cada ~5,7 batalhas, upgrade (10) a cada ~19; tabela generosa
       (Mítico 12) quebraria o upgrade e foi recusada. Peça da Lua
       desmonta (duplicata vira fragmento; reroll/upgrade dela seguem
       bloqueados); kit da cerimônia não; Lendário/Mítico/equipado
       confirma em dois toques; equipado desmontado desequipa antes.
       "obtained" não muda (coleção, igual vender/descartar). */
    var DISMANTLE_FRAGMENTS = [1, 1, 2, 3, 5, 8];
    var dismantleConfirmId = -1;
    function dismantleFragments(it) {
      return DISMANTLE_FRAGMENTS[Math.min(5, it.rarity || 0)];
    }
    function dismantleItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
      if (it.locked) {
        S.msg = it.name + " está travado na mochila: destrave antes de desmontar.";
        renderPanel(); return;
      }
      if (it.catalogId && KIT_ITEMS[it.catalogId]) {
        S.msg = it.name + " é um presente da cerimônia de Eldrin e não pode ser desmontado.";
        renderPanel(); return;
      }
      var equipped = S.equipped[it.slot] === it.id;
      if ((it.rarity >= 4 || equipped || it.talismaVigilia) && dismantleConfirmId !== it.id) {
        dismantleConfirmId = it.id;
        S.msg = (it.talismaVigilia ? AldenorCore.itemUnicoAvisoOf(it, S.inventory) + " " : "") + "Desmontar " + it.name + " (" + RARITIES[it.rarity].name +
          (equipped ? ", equipado" : "") + ") por " + dismantleFragments(it) +
          " Fragmentos do Amanhecer? Toque em CONFIRMAR para concluir.";
        renderPanel(); pushToast(S.msg, "info"); return;
      }
      dismantleConfirmId = -1;
      var frag = dismantleFragments(it);
      if (equipped) { delete S.equipped[it.slot]; removeItemStats(it); refreshSetTier4(); }
      S.inventory = S.inventory.filter(function (x) { return x.id !== it.id; });
      S.fragments = (S.fragments || 0) + frag;
      S.msg = "Você desmontou " + it.name + " (" + RARITIES[it.rarity].name +
        ") na forja: +" + frag + " Fragmentos do Amanhecer (total " + S.fragments + ").";
      sfx("magic"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }
    /* r188 Colecionador de Olhos: só na Lua e no refúgio. */
    var colecionadorConfirm = {};
    function trocarComColecionador(id) {
      ensureLootState(); var it = findItem(id); if (!it) return;
      if (!luaStatus().ativa || AldenorCore.luaIsRefuge(S.mapId, S.py, S.px) === false) {
        S.msg = "O Colecionador de Olhos só aparece no refúgio, durante a Lua Sangrenta."; renderPanel(); return; }
      if (!isLuaItem(it) || it.locked || S.equipped[it.slot] === it.id) {
        S.msg = "O Colecionador só troca duplicatas da Lua fora do corpo e destravadas."; renderPanel(); return; }
      var arte = luaArteOf(it);
      var dup = S.inventory.filter(function (x) { return x.id !== it.id && luaArteOf(x) === arte; }).length;
      if (!dup) { S.msg = "“Essa é sua única " + it.name + ". Não coleciono o que você ainda não repetiu.”"; renderPanel(); return; }
      var need = AldenorCore.colecionadorConfirmacoesOf(it.rarity);
      colecionadorConfirm[it.id] = (colecionadorConfirm[it.id] || 0) + 1;
      if (colecionadorConfirm[it.id] <= need) {
        S.msg = "Trocar " + it.name + " (" + RARITIES[it.rarity].name + ") por " +
          AldenorCore.colecionadorFragmentosOf(it.rarity) + " fragmentos? Toque de novo para confirmar" +
          (need > 1 ? " (Mítico pede confirmação dupla)" : "") + "."; renderPanel(); return; }
      delete colecionadorConfirm[it.id];
      var frag = AldenorCore.colecionadorFragmentosOf(it.rarity);
      S.inventory = S.inventory.filter(function (x) { return x.id !== it.id; });
      S.fragments = (S.fragments || 0) + frag;
      ensureJornada().colecionadorTrocou = true; unlock("j_colecionador"); // leva186
      S.msg = "O Colecionador guarda " + it.name + " na lanterna carmesim: +" + frag + " Fragmentos do Amanhecer.";
      sfx("magic"); updateHUD(); renderPanel(); scheduleAutosave();
    }
    /* r108 (L19-6/L20-2): travar/destravar e recompra da última venda. */
    function toggleItemLock(id) {
      var it = findItem(id); if (!it) return;
      it.locked = !it.locked;
      S.msg = it.name + (it.locked
        ? " travado: não vende, desmonta nem descarta até destravar."
        : " destravado.");
      renderPanel(); scheduleAutosave();
    }
    function buybackLastSold() {
      if (!lastSoldItem) return;
      if (S.gold < lastSoldItem.price) {
        S.msg = "Faltam " + (lastSoldItem.price - S.gold) + " de ouro para recomprar " + lastSoldItem.item.name + ".";
        renderPanel(); return;
      }
      S.gold -= lastSoldItem.price;
      S.inventory.push(lastSoldItem.item);
      S.msg = "Você recomprou " + lastSoldItem.item.name + " por " + lastSoldItem.price + " de ouro.";
      lastSoldItem = null;
      sfx("coin"); updateHUD(); renderPanel(); scheduleAutosave();
    }
    /* Rolagem de loot de uma vitória. Devolve {lines:[...], reveal:{...}|{fragment:true,...}|null}.
       Incrementa o pity em TODA vitória elegível (chefes incluídos) antes
       de decidir o drop; pity atingido força drop garantido. */
    function rollLoot(isBoss) {
      ensureLootState();
      S.lastLoot = null;
      if (dropsDisabled()) return null;
      // Checkpoint C5: autoridade do loot é o Core (core/loot.js).
      var shim = {
        level: S.lvl, pity: S.pity, obtained: S.obtained,
        inventory: S.inventory, fragments: S.fragments, nextItemId: S.nextItemId
      };
      var result = AldenorCore.rollLoot(shim, isBoss, {
        next: function () { return gameRng("loot"); }
      });
      S.fragments = shim.fragments;
      S.nextItemId = shim.nextItemId;
      S.lastLoot = result;
      return result;
    }
    function lootLines(loot) {
      if (!loot) return [];
      if (loot.fragment) {
        return ["O drop " + RARITIES[loot.rarity].name + " seria uma peça repetida do conjunto já completo nessa raridade — ele se desfez em 1 Fragmento do Amanhecer (total: " + loot.total + "). Veja a mochila no MENU."];
      }
      var it = loot.item;
      return ["✦ Você encontrou: " + it.name + " — " + RARITIES[it.rarity].name + " · " + slotDef(it.slot).label + " · Nv " + it.level + " · " + itemStatsText(it) + ". Veja e equipe na mochila (MENU)."];
    }
    /* r167 conjunto menor da Maré: Anel+Manto da Maré equipados.
       +3% de dano, abaixo do limiar de 2 peças do Amanhecer (+5%)
       e sem empilhar acima dele. Sem slot/tier/moeda nova. */
    function mareSetCount() {
      ensureLootState();
      var n = 0;
      ["anel", "armadura"].forEach(function (slot) {
        var it = equippedItemForSlot(slot);
        if (it && (it.catalogId === "anel_da_mare" || it.catalogId === "manto_da_mare")) n++;
      });
      return n;
    }
    function mareSetActive() { return mareSetCount() >= 2; }
    /* r176 conjunto da Mina: Luvas+Couraça, +3% (≤ Amanhecer +5%,
       sem empilhar com Maré/Amanhecer). */
    function minaSetCount() {
      ensureLootState();
      var n = 0;
      ["luvas", "armadura"].forEach(function (slot) {
        var it = equippedItemForSlot(slot);
        if (it && (it.catalogId === "luvas_da_mina" || it.catalogId === "couraca_da_mina")) n++;
      });
      return n;
    }
    function minaSetActive() { return minaSetCount() >= 2; }
    /* Dano do herói com o bônus de 2 peças do Amanhecer (+5%). */
    function heroDamage(bruto, defAlvo) {
      var d = calcDamage(bruto, defAlvo);
      if (equippedCount() >= 2) d = Math.max(1, Math.round(d * 1.05));
      else if (mareSetActive() || minaSetActive()) d = Math.max(1, Math.round(d * 1.03));
      return d;
    }

