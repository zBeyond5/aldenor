    /* ---------- Estado ---------- */
    var S;
    function newGame() {
      extraSaveFields = {}; // campos desconhecidos de um save anterior não vazam
      S = {
        mode: "title",            // title | explore | dialog | battle | shop | end
        px: 5, py: 17, dir: "down", stepAlt: false,
        hp: 32, maxHp: 32, mp: 10, maxMp: 10,
        atk: 7, def: 2, lvl: 1, xp: 0, gold: 20,
        potions: 2, ess: 1,
        quest: false, bossDead: false, chestOpen: false,
        sword: false, armor: false,
        kills: 0, grace: 0,
        dialog: null, battle: null,
        msg: "A vila de Pedraverde desperta sob um céu pesado. Fale com o Ancião Eldrin.",
        /* --- 2.0 --- */
        name: "Kael", diff: "normal", ng: 0,
        appearance: window.AldenorAppearance.sanitize(null), // só visual; classe vem depois, com o Ancião
        mapId: "vila", steps: 0,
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
        obtained: { "0": [], "1": [], "2": [], "3": [], "4": [] },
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
        luaSangrenta: { proximaNoite: 1, ultimaNoite: -1, avisadaNoite: -1, eventos: 0 }
      };
    }
    function xpNeed() { return S.lvl * 25; }
    function curMap() { return mapById(S.mapId); }
    function phase() {
      var c = S.steps % 150;
      return c < 70 ? "Dia" : (c < 95 ? "Entardecer" : "Noite");
    }
    function isNight() { return phase() === "Noite"; }
    /* ---------- Lua Sangrenta (regra pura no Core) ----------
       Relógio: o mesmo S.steps do ciclo dia/noite. Estreia na segunda
       noite, recorrência a cada 2–4 noites sorteada pelo RNG de
       gameplay, aviso no entardecer, fim ao amanhecer. Refúgio:
       Pedraverde e interiores — lá a noite segue normal. */
    function ensureLua() {
      S.luaSangrenta = AldenorCore.luaSanitizeState(S.luaSangrenta, S.steps);
      return S.luaSangrenta;
    }
    function luaStatus() {
      return AldenorCore.luaStatusOf(S.luaSangrenta, S.steps);
    }
    function luaExposta() { // evento ativo E fora do refúgio
      return luaStatus().ativa && !AldenorCore.luaIsRefuge(S.mapId, S.py);
    }
    function advanceLua() {
      var lua = S.luaSangrenta;
      var noite = Math.floor(S.steps / 150);
      // O sorteio da próxima lua só consome RNG no amanhecer do evento.
      var sorteio = (lua && lua.ultimaNoite === lua.proximaNoite &&
        noite === lua.proximaNoite + 1) ? gameRng("encounters") : 0;
      var r = AldenorCore.luaAdvance(lua, S.steps, sorteio);
      S.luaSangrenta = r.state;
      r.eventos.forEach(function (ev) {
        if (ev === "aviso")
          S.toast = "A lua nasce vermelha esta noite. Pedraverde e os interiores são refúgio.";
        else if (ev === "inicio")
          S.toast = "A Lua Sangrenta nasceu. Olhos se abrem na floresta…";
        else if (ev === "fim")
          S.toast = "O amanhecer dissolve a Lua Sangrenta.";
      });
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
      { name: "Lendário", mult: 2.0, color: "#c97e0a" }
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
      for (var r = 0; r < 5; r++) if (!Array.isArray(S.obtained[String(r)])) S.obtained[String(r)] = [];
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
      DAWN_SLOTS.forEach(function (sd) { if (equippedItemForSlot(sd.id)) n++; });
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
    function rerollItem(id) {
      ensureLootState();
      var it = findItem(id); if (!it) return;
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
      if (it.catalogId) { S.msg = it.name + " é um presente da cerimônia de Eldrin e não muda de raridade."; renderPanel(); return; }
      if (it.rarity >= 4) { S.msg = "Este item já é Lendário — raridade máxima."; return; }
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
    /* Dano do herói com o bônus de 2 peças do Amanhecer (+5%). */
    function heroDamage(bruto, defAlvo) {
      var d = calcDamage(bruto, defAlvo);
      if (equippedCount() >= 2) d = Math.max(1, Math.round(d * 1.05));
      return d;
    }

