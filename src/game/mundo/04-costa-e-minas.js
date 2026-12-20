    /* ============================================================ */
    var COSTA_ENCOUNTERS = {
      entrada_brigao:  { enemy: "brigao_do_naufragio", x: 10, y: 10, distance: 0, basicOnly: true,
                         intro: "Um Brigão do Naufrágio bloqueia a passagem pelo casco, a distância 0 (Engajado)!" },
      ninho_destrocos: { enemy: "brigao_do_naufragio", x: 16, y: 11, distance: 0,
                         intro: "Um Brigão do Naufrágio guarda o ninho dos destroços, a distância 0 (Engajado)!" },
      ninho_ruinas:    { enemy: "arqueiro_renegado",   x: 18, y: 3,  distance: 0,
                         intro: "Um Arqueiro Renegado embosca você junto à saída das ruínas, a distância 0 (Engajado)!" },
      ninho_ponte:     { enemy: "brigao_do_naufragio", x: 21, y: 11, distance: 0,
                         intro: "O Brigão avança pela ponte e engaja a distância 0 (Engajado)!" },
      ninho_harpia:    { enemy: "harpia_da_costa",     x: 27, y: 10, distance: 2,
                         intro: "Uma Harpia da Costa ronda o poleiro, a distância 2 (Longe)!" },
      ninho_gelo:      { enemy: "afogado",             x: 25, y: 10, distance: 2,
                         intro: "Um Afogado surge além da crosta derretida, a distância 2 (Longe)!" },
      ninho_cofre:     { enemy: "caranguejo_blindado", x: 23, y: 16, distance: 0,
                         intro: "Um Caranguejo Blindado guarda o cofre, a distância 0 (Engajado)!" },
      ninho_feridos:   { enemy: "afogado",             x: 27, y: 16, distance: 0,
                         intro: "Um Afogado vem pelo abrigo dos feridos, a distância 0 (Engajado)!" },
      farol_sentinela: { enemy: "sentinela_do_farol", x: 15, y: 5, distance: 0, map: FAROL_MAP_ID, farol: true,
                         intro: "A Sentinela do Farol ergue a lanterna: o feixe marca o próximo turno, a distância 1 (Perto)!" },
      enguia_pocas:    { enemy: "enguia_de_vidro", x: 13, y: 10, distance: 1, comum: true,
                         intro: "Uma Enguia de Vidro desliza nas poças e faísca, a distância 1 (Perto)! Defender firme evita o atordoamento da descarga." },
      rainha:          { enemy: "harpia_rainha",       x: 25, y: 3,  distance: 0,
                         intro: "A Harpia Rainha pousa na plataforma do farol, a distância 0 (Engajado)!" }
    };
    var COSTA_CLASS_NEST = {
      cavaleiro: "ninho_ponte", patrulheiro: "ninho_harpia", mago: "ninho_gelo",
      ladino: "ninho_cofre", clerigo: "ninho_feridos"
    };
    var COSTA_CLASS_LINE = {
      cavaleiro: "Fique na boca da ponte. Quando ele chegar perto, firme os pés e use a espada.",
      patrulheiro: "Mire enquanto ela está longe. Se outro inimigo encostar, puxe a adaga.",
      mago: "Derreta a crosta da galeria. Do outro lado, o cajado alcança o Afogado. Guarde dois pontos de mana para cada ataque.",
      ladino: "Espere a junção da carapaça ficar exposta. Examine o cofre de perto: é o exame, não um golpe, que revela como soltá-lo.",
      clerigo: "Lúcia precisa de ajuda com os feridos. Quando o Afogado vier, acerte em cheio com a maça."
    };
    /* Pools específicos por raridade (0 Comum, 1 Incomum); nas demais
       faixas entra o pool nativo do Amanhecer da raridade sorteada. */
    var COSTA_LOOT = {
      harpia_da_costa:     { "1": ["pena_do_batedor", "arco_da_mare"] },
      brigao_do_naufragio: { "0": ["infusao_da_mare"], "1": ["insignia_do_saqueador", "espada_salina"] },
      arqueiro_renegado:   { "0": ["amuleto_da_costa"], "1": ["arco_da_mare", "anel_da_mare"] },
      caranguejo_blindado: { "0": ["sal_mineral"], "1": ["adaga_da_mare"] },
      afogado:             { "0": ["elixir_mp", "fibra_costeira"], "1": ["manto_da_mare"] },
      sentinela_do_farol:  { "0": ["tonico_salino"], "1": ["anel_da_mare", "manto_da_mare"] },
      enguia_de_vidro:     { "0": ["fibra_costeira"], "1": ["amuleto_da_costa"] },
      harpia_rainha:       { "0": ["colete_da_costa", "amuleto_da_costa"],
                             "1": ["espada_salina", "arco_da_mare", "adaga_da_mare", "manto_da_mare", "anel_da_mare"] }
    };
    var COSTA_SHOP = [
      { id: "tonico_salino",  price: 8,  desc: "Restaura 6 de MP." },
      { id: "infusao_da_mare", price: 12, desc: "Restaura 10 de HP e 2 de MP." },
      { id: "anel_da_mare",   price: 70, desc: "Anel incomum: ATK +1, MP máx +2." },
      { id: "amuleto_da_costa", price: 40, desc: "Amuleto comum: HP máx +1, MP máx +1." }
    ];
    var COSTA_SELL = { sal_mineral: 6, fibra_costeira: 8, pena_do_batedor: 18, insignia_do_saqueador: 25, escama_ignea: 8, asa_de_fumaca: 10, lasca_de_cristal: 12 };
    var COSTA_EQUIPMENT = ["espada_salina", "arco_da_mare", "adaga_da_mare", "colete_da_costa",
      "manto_da_mare", "anel_da_mare", "amuleto_da_costa"];
    function costaMark(key) { return !!(S && S.quests && S.quests[key] === "done"); }
    function setCostaMark(key, value) {
      if (!S.quests || typeof S.quests !== "object") S.quests = {};
      S.quests[key] = value || "done";
    }
    function ensureBagState() {
      if (!S) return;
      if (!S.bag || typeof S.bag !== "object" || Array.isArray(S.bag)) S.bag = {};
      if (S.pendingLoot !== null && S.pendingLoot !== undefined &&
          typeof S.pendingLoot !== "string") S.pendingLoot = null;
    }
    function bagCount(id) { ensureBagState(); return S.bag[id] || 0; }
    function addBag(id, n) {
      ensureBagState();
      S.bag[id] = Math.max(0, (S.bag[id] || 0) + (n || 1));
      if (!S.bag[id]) delete S.bag[id];
      return S.bag[id] || 0;
    }
    function catalogItem(id) {
      for (var i = 0; i < ITEMS_TIER2.length; i++) if (ITEMS_TIER2[i].id === id) return ITEMS_TIER2[i];
      return null;
    }
    function catalogName(id) {
      if (id === "elixir_mp") return "Elixir de MP";
      if (id === "fragmento_da_mare") return "Fragmento da Maré";
      if (id === "fragmento_da_brasa") return "Fragmento da Brasa";
      if (id === "pocao_maior") return "Poção Maior";
      if (id === "chave_da_mina") return "Chave da Mina";
      if (id === "espiral_de_bronze") return "Espiral de Bronze";
      if (id === "sinete_de_trilha") return "Sinete de Trilha";
      var espC = AldenorCore.ESPECIES_EXPANSAO.concat(AldenorCore.TROFEUS_ANTIGOS).find(function (e) {
        return e.drop === id || e.uso === id; });
      if (espC) return espC.drop === id ? espC.dropNome : espC.usoNome;
      if (typeof id === "string" && id.indexOf("amanhecer:") === 0)
        return slotDef(id.split(":")[1]).label + " do Amanhecer";
      var c = catalogItem(id);
      return c ? c.name : id;
    }
    function makeCatalogEquipment(id) {
      var c = catalogItem(id);
      if (!c || !c.slot) return null;
      return {
        id: S.nextItemId++, slot: c.slot, rarity: c.rarity, level: S.lvl,
        name: c.name, catalogId: c.id, weaponType: c.weaponType || undefined,
        grade: 0,
        atk: c.stats.atk || 0, def: c.stats.def || 0,
        hp: c.stats.hp || 0, mp: c.stats.mp || 0
      };
    }
    /* Concede um item do catálogo: equipamento vira instância (ou
       fica pendente se a mochila estiver cheia, para resgate com
       Maren/Tomas); consumível/material vai para a bolsa; o Elixir
       de MP usa o contador nativo de essências. */
    function grantCatalogItem(id) {
      ensureLootState(); ensureBagState();
      /* Fase 5: consumível de restauração acima do teto fica
         pendente para resgate, sem consumir a origem. */
      if (isRestorativeCatalogId(id) && !restorativeFits(1)) {
        (S.pendingLoot ? (S.pendingLootQueue = S.pendingLootQueue || []).push(id) : S.pendingLoot = id);
        return { ok: false, pending: true, pick: id,
          line: "Sua bolsa de restauração está cheia (" + restorativeCount() + "/" +
            RESTORATIVE_CAP + "): " + catalogName(id) +
            " ficou guardado para resgate — use um consumível e fale com Maren, Tomas ou Brann." };
      }
      if (id === "elixir_mp") { S.ess++; return { ok: true, pick: id, line: "Você encontrou: Elixir de MP (essências: " + S.ess + ")." }; }
      if (id === "pocao_maior") { S.potionsMaior = (S.potionsMaior || 0) + 1; return { ok: true, pick: id, line: "Você encontrou: Poção Maior (poções maiores: " + S.potionsMaior + ")." }; }
      var c = catalogItem(id);
      if (!c) return { ok: false, line: "" };
      if (c.slot) {
        if (S.inventory.length >= 500) {
          if (S.pendingLoot) (S.pendingLootQueue = S.pendingLootQueue || []).push(id);
          else S.pendingLoot = id;
          return { ok: false, pending: true, pick: id,
            line: "Sua mochila está cheia: " + c.name + " ficou guardado para resgate — fale com Maren, Tomas ou Brann depois de abrir espaço." };
        }
        var it = makeCatalogEquipment(id);
        S.inventory.push(it);
        S.lastLoot = { item: it };
        return { ok: true, item: it,
          line: "✦ Você encontrou: " + it.name + " — " + RARITIES[it.rarity].name + " · " +
            slotDef(it.slot).label + " · " + itemStatsText(it) + ". Veja e equipe na mochila (MENU)." };
      }
      var total = addBag(id, 1);
      return { ok: true, pick: id, line: "Você encontrou: " + c.name + " (total: " + total + "). Veja na mochila (MENU)." };
    }
    function claimPendingLoot() {
      ensureLootState(); ensureBagState();
      if (!S.pendingLoot && S.pendingLootQueue && S.pendingLootQueue.length)
        S.pendingLoot = S.pendingLootQueue.shift();
      if (!S.pendingLoot) return null;
      if (S.pendingLoot.indexOf("amanhecer:") === 0) {
        if (S.inventory.length >= 500) return null;
        var parts = S.pendingLoot.split(":");
        var dit = makeItem(parts[1], Number(parts[2]), S.lvl);
        S.pendingLoot = null;
        S.inventory.push(dit); S.lastLoot = { item: dit };
        if (S.pendingLootQueue && S.pendingLootQueue.length)
          S.pendingLoot = S.pendingLootQueue.shift();
        return "✦ Você resgatou: " + dit.name + " — " + RARITIES[dit.rarity].name + ".";
      }
      if (isRestorativeCatalogId(S.pendingLoot)) {
        if (!restorativeFits(1)) return null; // resgate quando abrir espaço na bolsa
      } else if (S.inventory.length >= 500) return null;
      var id = S.pendingLoot;
      S.pendingLoot = null;
      var g = grantCatalogItem(id);
      if (g.ok && !S.pendingLoot && S.pendingLootQueue && S.pendingLootQueue.length)
        S.pendingLoot = S.pendingLootQueue.shift();
      return g.ok ? g.line : null;
    }
    /* Loot da Costa: normal 40% de um item; Rainha sempre um
       equipamento. Raridade nas faixas nativas 55/25/12/6/2. */
    function rollTier2Loot(enemyId, isBoss, pools, isElite) {
      ensureLootState(); ensureBagState();
      S.lastLoot = null;
      if (dropsDisabled()) return null;
      // Missão 05: decisão do loot Tier 2 é do Core; concessão e
      // apresentação seguem no cliente.
      var d = AldenorCore.rollTier2LootOf(
        { obtained: S.obtained }, enemyId, isBoss, pools, isElite,
        { next: function () { return gameRng("loot"); } },
        DAWN_SLOTS.map(function (sd) { return sd.id; }));
      if (!d) return null;
      if (d.kind === "catalog") return grantCatalogItem(d.pick);
      if (d.kind === "fragment") {
        S.fragments++;
        var fragInfo = { fragment: true, rarity: d.rarity, total: S.fragments };
        S.lastLoot = fragInfo;
        return { ok: true, fragment: true, rarity: d.rarity, line: lootLines(fragInfo)[0] };
      }
      var it = makeItem(d.slot, d.rarity, S.lvl);
      S.obtained[String(d.rarity)].push(d.slot);
      if (S.inventory.length >= 500) {
        var pendId = "amanhecer:" + d.slot + ":" + d.rarity;
        if (S.pendingLoot) (S.pendingLootQueue = S.pendingLootQueue || []).push(pendId);
        else S.pendingLoot = pendId;
        return { ok: false, pending: true, pick: pendId,
          line: "Sua mochila está cheia: " + it.name + " ficou guardado para resgate — fale com Maren, Tomas ou Brann depois de abrir espaço." };
      }
      S.inventory.push(it);
      S.lastLoot = { item: it };
      return { ok: true, item: it, line: lootLines(S.lastLoot)[0] };
    }
    function rollCostaLoot(enemyId, isBoss) { return rollTier2Loot(enemyId, isBoss, COSTA_LOOT); }
    function grantXpGold(xp, gold) {
      var lines = [];
      S.xp += xp; S.gold += gold; checkRich();
      while (S.xp >= xpNeed()) {
        S.xp -= xpNeed(); S.lvl++;
        S.maxHp += 6; S.maxMp += 3; S.atk += 2; S.def += 1; S.talentPts++;
        S.hp = Math.min(effMaxHp(), S.hp + 12); S.mp = Math.min(effMaxMp(), S.mp + 4);
        lines.push("NÍVEL " + S.lvl + "! HP, MP, ATK e DEF aumentaram. +1 ponto de talento (gaste no MENU).");
        if (S.lvl >= 5) unlock("lvl5");
      }
      return lines;
    }
    function farolCommonDone() {
      return costaMark("costa_ninho_destrocos") && costaMark("costa_ninho_ruinas");
    }
    function classNestId() { return COSTA_CLASS_NEST[S.player && S.player.class] || "ninho_ponte"; }
    function farolReady() {
      return S.quests.o_farol_apagado === "active" && farolCommonDone() &&
        costaMark("costa_" + classNestId()) && costaMark("costa_objetivo_classe");
    }
    /* Um encontro fixo está presente/bloqueando o tile? Ninhos só
       existem após aceitar O farol apagado; o de classe, após os
       dois comuns. Vitória marca só o seu encontro. */
    function costaEncounterActive(id) {
      if (costaMark("costa_" + id)) return false;
      if (COSTA_ENCOUNTERS[id] && (COSTA_ENCOUNTERS[id].farol || COSTA_ENCOUNTERS[id].comum)) return true; // r161+
      if (id === "entrada_brigao") return true;
      if (id === "rainha") return S.quests.a_rainha_do_farol === "active";
      if (id === "ninho_destrocos" || id === "ninho_ruinas")
        return S.quests.o_farol_apagado === "active";
      return S.quests.o_farol_apagado === "active" && farolCommonDone() &&
        classNestId() === id;
    }
    function costaEncounterAt(x, y) {
      for (var id in COSTA_ENCOUNTERS) {
        var e = COSTA_ENCOUNTERS[id];
        if ((e.map || COSTA_MAP_ID) !== S.mapId) continue; // r161 subárea
        if (e.x === x && e.y === y && costaEncounterActive(id)) return id;
      }
      return null;
    }
    function startCostaEncounter(id) {
      var e = COSTA_ENCOUNTERS[id];
      if (!e || !costaEncounterActive(id)) return;
      if (id === classNestId() && S.quests.o_farol_apagado === "active" &&
          !(S.player.class === "ladino") && !costaMark("costa_objetivo_classe")) {
        S.msg = "Antes do ninho, cumpra a incumbência: " + COSTA_CLASS_LINE[S.player.class];
        renderPanel(); return;
      }
      if (id === "ninho_cofre" && !costaMark("costa_cofre_examinado")) {
        S.msg = "Examine o cofre preso antes de enfrentar o Caranguejo Blindado.";
        renderPanel(); return;
      }
      var res = startBattleTier2(e.enemy, {
        distance: e.distance, encounterId: id, basicOnly: !!e.basicOnly, intro: e.intro
      });
      if (res && !res.ok) { S.msg = res.error; renderPanel(); }
    }
    function enterCosta() {
      var gate = canEnterNewRegion(COSTA_MAP_ID);
      if (!gate.ok) {
        S.py = 17;
        startDialog([{ who: "Narrador",
          text: "A estrada ao sul leva à Costa do Naufrágio, mas o caminho ainda não é seu. Conclua a cerimônia de Eldrin para acessar esta região." }]);
        return;
      }
      registerVillageExit(); // primeira saída de Pedraverde sela a classe
      S.mapId = COSTA_MAP_ID; S.px = 2; S.py = 16; S.dir = "right"; S.grace = 5;
      snapCamera();
      ensureDialogState(); ensureBagState();
      if (!S.visitedMaps) S.visitedMaps = {};
      S.visitedMaps[COSTA_MAP_ID] = true;
      S.msg = costaHint() +
        " O acampamento fica aqui; a passagem pelo casco, ao norte, está guardada. Maren espera no Farol Partido, a leste.";
      updateHUD(); renderPanel();
      scheduleAutosave();
    }
    function exitCosta() {
      S.mapId = "vila"; S.px = 5; S.py = 17; S.dir = "up"; S.grace = 5;
      snapCamera();
      ensureDialogState();
      S.msg = "Você voltou a Pedraverde pela estrada do sul. Borin e Mira estão na vila.";
      updateHUD(); renderPanel();
      tryAutosave();
    }
    function useBagItem(id) {
      ensureBagState();
      if (bagCount(id) <= 0) return false;
      if (id === "tonico_salino") {
        if (S.mp >= effMaxMp()) { S.msg = "Seu MP já está cheio."; renderPanel(); return false; }
        addBag(id, -1);
        var mpGain = Math.min(AldenorCore.consumableEffectOf(id, effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpGain;
        S.msg = "Você bebeu um Tônico Salino e recuperou " + mpGain + " de MP.";
      } else if (id === "infusao_da_mare") {
        if (S.hp >= effMaxHp() && S.mp >= effMaxMp()) { S.msg = "Seu HP e MP já estão cheios."; renderPanel(); return false; }
        addBag(id, -1);
        var hpGain = Math.min(AldenorCore.consumableEffectOf(id, effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += hpGain;
        var mpGain2 = Math.min(AldenorCore.consumableEffectOf(id, effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpGain2;
        S.msg = "Você bebeu um Rum de Cura: +" + hpGain + " de HP e +" + mpGain2 + " de MP.";
      } else if (id === "balsamo_da_mina") {
        if (S.hp >= effMaxHp() && S.mp >= effMaxMp()) { S.msg = "Seu HP e MP já estão cheios."; renderPanel(); return false; }
        addBag(id, -1);
        var hpB = Math.min(AldenorCore.consumableEffectOf(id, effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += hpB;
        var mpB = Math.min(AldenorCore.consumableEffectOf(id, effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpB;
        S.msg = "Você usou um Bálsamo da Mina: +" + hpB + " de HP e +" + mpB + " de MP.";
      } else if (AldenorCore.ESPECIES_EXPANSAO.concat(AldenorCore.TROFEUS_ANTIGOS).some(function (e) { return e.drop === id; })) {
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        var espU = AldenorCore.ESPECIES_EXPANSAO.concat(AldenorCore.TROFEUS_ANTIGOS).find(function (e) { return e.drop === id; });
        var usoR = AldenorCore.especieUsarDrop(S.bag, S.expansao.jogador.colecao, espU.id);
        if (!usoR.ok) { S.msg = usoR.erro; renderPanel(); return false; }
        S.msg = "Você aplicou " + espU.dropNome + ": " + espU.usoNome +
          " registrado na coleção (cosmético, sem efeito de cura ou dano).";
      } else return false;
      sfx("heal"); updateHUD(); renderPanel();
      scheduleAutosave();
      return true;
    }
    function buyCatalogOffer(id, offers) {
      ensureLootState(); ensureBagState();
      var offer = null;
      offers.forEach(function (o) { if (o.id === id) offer = o; });
      if (!offer) return;
      var c = catalogItem(id);
      if (S.gold < offer.price) {
        S.msg = "Ouro insuficiente para " + c.name + " (" + offer.price + "). Você tem " + S.gold + ".";
      } else if (c.slot && S.inventory.length >= 500) {
        S.msg = "Sua mochila está cheia. Abra espaço antes de comprar " + c.name + ".";
      } else if (isRestorativeCatalogId(id) && !restorativeFits(1)) {
        S.msg = restorativeCapText() + " Nada foi cobrado.";
      } else {
        S.gold -= offer.price;
        var g = grantCatalogItem(id);
        S.msg = "Você comprou " + c.name + " por " + offer.price + " de ouro. " +
          (c.slot ? "Veja e equipe na mochila (MENU)." : "Total: " + bagCount(id) + ".");
        if (g && g.line && c.slot) S.lastLoot = null; // compra não é revelação de loot
        sfx("coin");
        scheduleAutosave();
      }
      updateHUD(); renderPanel(); pushToast(S.msg, "info");
    }
    function sellCostaItem(id) {
      ensureBagState();
      if (!AldenorCore.trofeuPodeVender(S.bag, id)) { // expansão 24
        S.msg = catalogName(id) + " é seu único troféu: venda bloqueada para não perder por acidente.";
        renderPanel(); return;
      }
      var price = COSTA_SELL[id];
      if (!price || bagCount(id) <= 0) return;
      addBag(id, -1);
      S.gold += price; checkRich();
      S.msg = "Você vendeu " + catalogName(id) + " para Tomas por " + price + " de ouro. Restam " + bagCount(id) + ".";
      sfx("coin"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }
    function buyCostaItem(id) { buyCatalogOffer(id, COSTA_SHOP); }
    /* r166 loja do Ivo: só consumíveis da Costa, MESMOS preços do
       Tomas — sem arbitragem possível entre as duas bancas. */
    var FAROL_SHOP = [
      { id: "tonico_salino",  price: 8,  desc: "Restaura 6 de MP." },
      { id: "infusao_da_mare", price: 12, desc: "Restaura 10 de HP e 2 de MP." }
    ];
    function buyFarolItem(id) { buyCatalogOffer(id, FAROL_SHOP); }
    /* Reforço do Borin: +1 no atributo indicado, uma vez por
       instância em grau 0. Equipamento da Costa e arco do recruta
       usam 1 Fibra Costeira; equipamento das Minas e as demais
       armas do recruta usam 1 Minério do Amanhecer. */
    var MINAS_EQUIPMENT = ["cajado_de_cristal", "maca_da_mina", "couraca_da_mina",
      "luvas_da_mina", "anel_da_mina"];
    var RECRUTA_WEAPONS = ["espada_do_recruta", "arco_do_recruta", "cajado_do_recruta",
      "adaga_do_recruta", "maca_do_recruta"];
    function borinUpgradeMaterial(it) {
      if (!it || !it.catalogId) return null;
      if (COSTA_EQUIPMENT.indexOf(it.catalogId) >= 0 ||
          it.catalogId === "arco_curto" || it.catalogId === "arco_do_recruta")
        return "fibra_costeira";
      if (MINAS_EQUIPMENT.indexOf(it.catalogId) >= 0 ||
          RECRUTA_WEAPONS.indexOf(it.catalogId) >= 0)
        return "minerio_das_minas";
      return null;
    }
    function borinUpgradeEligible(it) {
      if (!it || !it.catalogId || (it.grade || 0) >= 1) return false;
      return !!borinUpgradeMaterial(it);
    }
    function borinUpgradeStat(it) {
      var c = catalogItem(it.catalogId);
      if (c && c.upgradeStat) return c.upgradeStat;
      return "atk"; // arco inicial
    }
    function borinUpgrade(id) {
      ensureLootState(); ensureBagState();
      var it = findItem(id);
      if (!it || !borinUpgradeEligible(it)) {
        S.msg = "Borin: “Essa peça já foi reforçada ou não aceita o meu reforço.”";
        renderPanel(); return;
      }
      var material = borinUpgradeMaterial(it);
      if (bagCount(material) <= 0) {
        S.msg = material === "fibra_costeira"
          ? "Borin: “Traga uma Fibra Costeira e uma peça da Costa. Posso reforçá-la uma vez.”"
          : "Borin: “Traga um Minério do Amanhecer e uma peça das Minas. Reforço a peça uma vez.”";
        renderPanel(); return;
      }
      addBag(material, -1);
      var stat = borinUpgradeStat(it);
      it[stat] = (it[stat] || 0) + 1;
      it.grade = 1;
      if (S.equipped[it.slot] === it.id) {
        S[stat === "hp" ? "maxHp" : stat === "mp" ? "maxMp" : stat] += 1;
        if (stat === "hp") S.hp += 1;
        if (stat === "mp") S.mp += 1;
      }
      S.msg = "Borin: “O minério assentou. Usei uma unidade e marquei o reforço na peça.” " + it.name + " (+1): " + stat.toUpperCase() + " +1. Gastou 1 " + catalogName(material) + " (restam " + bagCount(material) + ").";
      sfx("coin"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }


    /* ============================================================ */
    var MINAS_ENCOUNTERS = {
      vigia_da_galeria: { map: MINAS_MAP_ID, x: 16, y: 6,
        foes: [{ enemy: "morcego_de_fumaca", distance: 0, distanceByClass: { patrulheiro: 2, mago: 2 } }],
        intro: "Um Morcego de Fumaça desce da chaminé e bloqueia a passagem ao pátio!" },
      salamandra_do_patio: { map: MINAS_MAP_ID, x: 23, y: 6,
        foes: [{ enemy: "salamandra_de_brasa", distance: 0 }],
        intro: "Uma Salamandra de Brasa sai da forja e bloqueia o acesso ao portão, a distância 0 (Engajado)!" },
      capataz_do_portao: { map: MINAS_MAP_ID, x: 26, y: 6,
        foes: [{ enemy: "capataz_possuido", distance: 0 }],
        intro: "O Capataz Possuído guarda o portão da mina, a distância 0 (Engajado)! A Chave da Mina pende do cinto dele." },
      golem_dos_trilhos: { map: CORACAO_MAP_ID, x: 12, y: 15,
        foes: [{ enemy: "golem_de_cinza", distance: 0 }],
        intro: "Um Golem de Cinza se ergue entre os vagonetes dos trilhos partidos, a distância 0 (Engajado)!" },
      cultista_da_chamine: { map: CORACAO_MAP_ID, x: 24, y: 15,
        foes: [{ enemy: "cultista_da_forja", distance: 0, distanceByClass: { patrulheiro: 2, mago: 2 } },
               { enemy: "golem_de_cinza", distance: 1, x: 22, y: 15 }],
        intro: "Na galeria das chaminés, um Cultista da Forja conjura atrás de um Golem de Cinza! Vença os dois para abrir a enfermaria." },
      salamandra_do_canal: { map: CORACAO_MAP_ID, x: 24, y: 3,
        foes: [{ enemy: "salamandra_de_brasa", distance: 0 }],
        intro: "Uma Salamandra de Brasa atravessa o canal das escórias e bloqueia a câmara dos moldes, a distância 0 (Engajado)!" },
      golem_dos_moldes: { map: CORACAO_MAP_ID, x: 18, y: 3,
        foes: [{ enemy: "golem_de_cinza", distance: 0 }],
        intro: "Um Golem de Cinza guarda a câmara dos moldes, a distância 0 (Engajado)!" },
      galeria_mineira: { map: GALERIA_MAP_ID, x: 20, y: 8,
        foes: [{ enemy: "mineira_afogada", distance: 0 }],
        intro: "Uma Mineira Afogada ergue a picareta na água rasa! Assinatura repetida perde força — alterne com o básico." },
      galeria_morcego: { map: GALERIA_MAP_ID, x: 15, y: 5,
        foes: [{ enemy: "morcego_de_fumaca", distance: 0, distanceByClass: { patrulheiro: 2, mago: 2 } }],
        intro: "Um Morcego de Fumaça desce sobre a água rasa da Galeria Inundada!" },
      verme_do_canal: { map: CORACAO_MAP_ID, x: 15, y: 9,
        foes: [{ enemy: "verme_de_brasa", distance: 0 }],
        intro: "Um Verme de Brasa elite bloqueia o canal! A carga em linha marca o chão — Defender firme nunca é pior que atacar." },
      forja_cega: { map: CORACAO_MAP_ID, x: 5, y: 3, bossScript: true,
        foes: [{ enemy: "forjador_cego", distance: 0 }],
        intro: "O Forjador Cego martela a bigorna rachada. O Fragmento da Brasa arde no coração da forja!" }
    };
    var MINAS_LOOT = {
      golem_de_cinza:      { "0": ["minerio_das_minas", "luvas_da_mina"], "1": ["couraca_da_mina"] },
      salamandra_de_brasa: { "0": ["escama_ignea", "balsamo_da_mina"], "1": ["maca_da_mina"] },
      cultista_da_forja:   { "0": ["pocao_maior", "lasca_de_cristal"], "1": ["cajado_de_cristal"] },
      morcego_de_fumaca:   { "0": ["asa_de_fumaca"], "1": ["anel_da_mina"] },
      capataz_possuido:    { "0": ["luvas_da_mina"], "1": ["couraca_da_mina", "maca_da_mina"] },
      mineira_afogada:     { "0": ["sal_mineral", "fibra_costeira"], "1": ["luvas_da_mina"] },
      verme_de_brasa:      { "0": ["escama_ignea"], "1": ["couraca_da_mina", "anel_da_mina"] },
      forjador_cego:       { "0": ["luvas_da_mina"],
                             "1": ["couraca_da_mina", "maca_da_mina", "cajado_de_cristal", "anel_da_mina"] }
    };
    /* Oferta do Borin após o Fragmento da Maré: armas da Costa,
       Colete e Fibra, mais Cajado de Cristal e Maça da Mina
       antecipados (a Costa só tem armas regionais para 3 classes)
       e o Bálsamo da Mina. */
    var BORIN_STOCK = [
      { id: "espada_salina", price: 60, desc: "Espada incomum: ATK +2, luz e quebrar no básico." },
      { id: "arco_da_mare", price: 60, desc: "Arco incomum: DEF +1, alcance 1–2, luz e enfraquecer no básico." },
      { id: "adaga_da_mare", price: 60, desc: "Adaga incomum: DEF +1, sombra e sangramento no básico." },
      { id: "cajado_de_cristal", price: 60, desc: "Cajado incomum: MP máx +2, alcance 0–2 (2 MP por ataque), gelo e congelar/dormir no básico." },
      { id: "maca_da_mina", price: 60, desc: "Maça incomum: ATK +2, fogo e queimadura no básico." },
      { id: "colete_da_costa", price: 35, desc: "Torso comum: HP máx +3." },
      { id: "fibra_costeira", price: 16, desc: "Material: reforça equipamento da Costa." },
      { id: "balsamo_da_mina", price: 18, desc: "Restaura 15 de HP e 1 de MP." }
    ];
    function buyBorinItem(id) { buyCatalogOffer(id, BORIN_STOCK); }
    /* r176 receitas da forja: materiais regionais ganham uso.
       Custo em ouro ≈ revenda dos materiais ×1,5 (sal 6, escama 8,
       fibra 8); sem moeda/slot/tier novo. Bênção da Forja (177)
       desconta o ouro, nunca os materiais. */
    var FORGE_RECIPES = [
      { id: "receita_couraca", result: "couraca_da_mina", gold: 30,
        mats: { escama_ignea: 2, sal_mineral: 1 },
        desc: "2 Escama Ígnea + 1 Casca Rígida → Couraça da Mina (DEF +2)." },
      { id: "receita_luvas", result: "luvas_da_mina", gold: 33,
        mats: { fibra_costeira: 2, sal_mineral: 1 },
        desc: "2 Fibra Costeira + 1 Casca Rígida → Luvas da Mina (DEF +1, MP +1)." }
    ];
    function forgeRecipeGold(r) {
      var base = r.gold;
      if (typeof bencaoForjaAtiva === "function" && bencaoForjaAtiva())
        base = Math.round(base * 0.8); // r177 desconto limitado
      return base;
    }
    var forgeConfirmId = null;
    function craftForgeRecipe(id) {
      ensureLootState(); ensureBagState();
      var r = null;
      FORGE_RECIPES.forEach(function (x) { if (x.id === id) r = x; });
      if (!r) return;
      var c = catalogItem(r.result), gold = forgeRecipeGold(r);
      for (var m in r.mats) if (bagCount(m) < r.mats[m]) {
        S.msg = "Borin: “Falta " + catalogName(m) + " (tem " + bagCount(m) +
          ", pede " + r.mats[m] + ").”"; renderPanel(); return;
      }
      if (S.gold < gold) { S.msg = "Ouro insuficiente para forjar " + c.name + " (" + gold + ")."; renderPanel(); return; }
      if (c.rarity >= 1 && forgeConfirmId !== id) { // confirmação em raro/incomum
        forgeConfirmId = id;
        S.msg = "Forjar " + c.name + " por " + gold + " de ouro e os materiais? Toque de novo para confirmar.";
        renderPanel(); return;
      }
      forgeConfirmId = null;
      for (var m2 in r.mats) addBag(m2, -r.mats[m2]);
      S.gold -= gold;
      var g = grantCatalogItem(r.result);
      S.msg = "Borin forjou " + c.name + " por " + gold + " de ouro e os materiais. " +
        (g && g.line ? "Veja e equipe na mochila (MENU)." : "");
      if (g && g.line) S.lastLoot = null;
      sfx("coin"); updateHUD(); renderPanel(); pushToast(S.msg, "info");
      scheduleAutosave();
    }
    function minasEncounterActive(id) {
      if (!MINAS_ENCOUNTERS[id]) return false;
      return !costaMark("minas_" + id);
    }
    function minasEncounterAt(x, y) {
      for (var id in MINAS_ENCOUNTERS) {
        var e = MINAS_ENCOUNTERS[id];
        if (e.map !== S.mapId || !minasEncounterActive(id)) continue;
        if (e.x === x && e.y === y) return id;
        for (var i = 0; i < e.foes.length; i++)
          if (e.foes[i].x === x && e.foes[i].y === y) return id;
      }
      return null;
    }
    function startMinasEncounter(id) {
      var e = MINAS_ENCOUNTERS[id];
      if (!e || !minasEncounterActive(id)) return;
      var cls = S.player && S.player.class;
      var foes = e.foes.map(function (f) {
        var d = (f.distanceByClass && f.distanceByClass[cls] !== undefined)
          ? f.distanceByClass[cls] : f.distance;
        return { id: f.enemy, distance: d };
      });
      var res = startBattleTier2(foes[0].id, {
        distance: foes[0].distance, encounterId: id, intro: e.intro,
        allies: foes.slice(1), bossScript: !!e.bossScript,
        lootPools: MINAS_LOOT, markPrefix: "minas_"
      });
      if (res && !res.ok) { S.msg = res.error; renderPanel(); }
    }
    function enterMinas(from) {
      var gate = canEnterNewRegion(MINAS_MAP_ID);
      if (!gate.ok) {
        if (from === "vila") S.py = 17; else if (from === "costa") S.py = 9;
        startDialog([{ who: "Narrador",
          text: "A estrada das Minas sobe para as forjas sob a Fortaleza Negra. " + gate.error }]);
        return;
      }
      registerVillageExit();
      S.mapId = MINAS_MAP_ID; S.px = 3; S.py = 6; S.dir = "right"; S.grace = 5;
      snapCamera();
      ensureDialogState(); ensureBagState();
      if (!S.visitedMaps) S.visitedMaps = {};
      S.visitedMaps[MINAS_MAP_ID] = true;
      S.msg = "Minas de Brasa — entrada das minas. O acampamento de resgate de Brann fica ao sul; a galeria da fumaça, a leste. Portais a oeste voltam à Costa (norte) e a Pedraverde (sul).";
      updateHUD(); renderPanel();
      scheduleAutosave();
    }
    function exitMinas(dest) {
      if (dest === "costa") {
        S.mapId = COSTA_MAP_ID; S.px = 3; S.py = 10; S.dir = "down"; // pouso livre, fora do ponto placa (3,9)
        S.msg = "Você voltou à entrada da Costa do Naufrágio. O acampamento fica a sudoeste.";
      } else {
        S.mapId = "vila"; S.px = 13; S.py = 17; S.dir = "up";
        S.msg = "Você voltou a Pedraverde pela estrada das Minas. Borin e Mira estão na vila.";
      }
      S.grace = 5;
      snapCamera();
      ensureDialogState();
      updateHUD(); renderPanel();
      tryAutosave();
    }
    function enterCoracao() {
      var gate = canEnterNewRegion(CORACAO_MAP_ID);
      if (!gate.ok) { S.msg = gate.error; renderPanel(); return; }
      S.mapId = CORACAO_MAP_ID; S.px = 3; S.py = 16; S.dir = "right"; S.grace = 5;
      snapCamera();
      ensureDialogState(); ensureBagState();
      if (!S.visitedMaps) S.visitedMaps = {};
      S.visitedMaps[CORACAO_MAP_ID] = true;
      S.msg = "Coração da Mina — sala 01, boca do poço. Inspecione o poço; a rota do mapa de Brann segue a leste.";
      updateHUD(); renderPanel();
      scheduleAutosave();
    }
    function exitCoracao() {
      S.mapId = MINAS_MAP_ID; S.px = 27; S.py = 6; S.dir = "left"; S.grace = 5;
      snapCamera();
      ensureDialogState();
      S.msg = "Você voltou ao portão da mina, nas Minas de Brasa.";
      updateHUD(); renderPanel();
      tryAutosave();
    }
    /* Portões D: colisão com feedback; interagir atravessa quando a
       trava está aberta, depositando no tile livre do outro lado. */
    function minasGateInteract(x, y) {
      function pass(nx, ny, msg) {
        if(typeof tileFx==="function")tileFx("ember",x,y,"#C9A66B",true,"PORTÃO!"); //438 portao abre/passagem
        S.px = nx; S.py = ny; S.grace = 3;
        snapCamera(); S.msg = msg; updateHUD(); renderPanel(); scheduleAutosave();
      }
      if (S.mapId === MINAS_MAP_ID && x === 8 && y === 6) {
        var fum = S.quests.fumaca_nas_montanhas;
        if (fum !== "active" && fum !== "done") {
          if(typeof tileFx==="function")tileFx("ember",x,y,"#9FB4C7",false,"FECHADO"); //438 galeria fechada
          S.msg = "A galeria da fumaça está fechada. Procure Brann no acampamento de resgate, ao sul.";
          renderPanel(); return true;
        }
        if (S.px < 8) pass(9, 6, "Galeria da fumaça. O Morcego de Fumaça guarda a passagem ao pátio.");
        else pass(7, 6, "Entrada das minas. O acampamento de Brann fica ao sul.");
        return true;
      }
      if (S.mapId === MINAS_MAP_ID && x === 28 && y === 6) {
        if (!costaMark("chave_da_mina")) {
          if(typeof tileFx==="function")tileFx(null,x,y,"#E33F2E",false,"TRANCADO"); //438 portao trancado reage
          S.msg = "A fechadura pede a Chave da Mina. O Capataz Possuído a guarda no portão.";
          renderPanel(); return true;
        }
        if (!costaMark("minas_portao_aberto")) {
          setCostaMark("minas_portao_aberto", "done");
          S.msg = "A Chave da Mina gira na fechadura externa. O portão do Coração da Mina se abre.";
          sfx("coin");
        }
        enterCoracao();
        return true;
      }
      if (S.mapId === CORACAO_MAP_ID && x === 6 && y === 15) {
        var cor = S.quests.o_coracao_da_mina;
        if (cor !== "active" && cor !== "done") {
          S.msg = S.quests.fumaca_nas_montanhas === "active" && costaMark("boca_do_poco_inspecionada")
            ? "A saída para os trilhos partidos está fechada. Volte a Brann e entregue Fumaça nas montanhas."
            : "A saída para os trilhos partidos está fechada. Aceite O Coração da Mina com Brann, no acampamento.";
          renderPanel(); return true;
        }
        if (S.px < 6) pass(7, 15, "Sala 02 — trilhos partidos. Um Golem de Cinza guarda a passagem.");
        else pass(5, 15, "Sala 01 — boca do poço. O portal a oeste volta ao portão da mina.");
        return true;
      }
      return false;
    }
    function minasRest(label) {
      S.hp = effMaxHp(); S.mp = effMaxMp(); sfx("heal");
      typeof heroFx==="function"&&heroFx("#A8C686", false, "DESCANSO"); //429 descansar no refúgio
      S.msg = label + ": você descansou e recuperou todo o HP e MP.";
      updateHUD(); renderPanel(); scheduleAutosave();
    }
    function talkVoz() {
      ensureDialogState();
      S.knownNpcs.voz_da_forja = true;
      if (!costaMark("voz_da_forja_vista")) {
        setCostaMark("voz_da_forja_vista", "done");
        startDialog([costaLine("A Voz da Forja",
          "A parede está quente. Da fenda, uma voz sussurra: ‘O turno ainda não acabou.’")],
          function () { scheduleAutosave(); });
        return;
      }
      if (S.quests.o_coracao_da_mina === "done" || fragmentProgress("fragmento_da_brasa")) {
        startDialog([costaLine("A Voz da Forja",
          "A pedra esfriou. Da fenda vem um último sussurro: ‘Podem apagar as luzes.’")]);
      } else {
        startDialog([costaLine("A Voz da Forja",
          "Cada molde pede mais carvão. O velho ferreiro perdeu os olhos, mas ainda ouve o ferro. Quando o martelo subir, saia de perto.")]);
      }
    }
    function talkBrann() {
      S.knownNpcs = S.knownNpcs || {}; S.knownNpcs.brann = true;
      ensureDialogState(); ensureBagState();
      S.knownNpcs.brann = true;
      var lines = [];
      /* Expansão 23: selo da forja ligado à data do livro de Maren;
         se vier primeiro, anota a data e adia a conexão. */
      if (!(S.expansao && S.expansao.campanha.pistas.brann_selo_data)) {
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        var tinhaMaren = !!S.expansao.campanha.pistas.maren_nevasca;
        AldenorCore.pistaRegistrar(S.expansao.campanha.pistas, "brann_selo_data");
        startDialog([costaLine("Brann, o mineiro", tinhaMaren
          ? "O selo da forja tem a mesma data da nevasca do livro da Maren, Kael. Na véspera do roubo alguém selou a forja por fora. Isso liga as duas pistas."
          : "O selo da forja foi refeito numa data estranha, na véspera do roubo. Anotei aqui; se a Maren tiver registro dessa data, a gente liga os pontos depois.")]);
        scheduleAutosave(); return;
      }
      var claimed = claimPendingLoot();
      if (claimed) lines.push(costaLine("Brann, o mineiro", "Guardei isto para você: " + claimed));
      var fum = S.quests.fumaca_nas_montanhas;
      var cor = S.quests.o_coracao_da_mina;
      var bau = S.quests.o_bau_do_capataz;
      function finish(msgs) {
        if (msgs && msgs.length) S.msg = msgs.join(" ");
        updateHUD(); renderPanel(); tryAutosave();
      }
      /* Entrega da segunda principal */
      if (cor === "active" && costaMark("minas_forja_cega") && costaMark("fragmento_da_brasa")) {
        lines.push(costaLine("Brann, o mineiro",
          "O barulho parou. Guarde essa pedra, Kael. Vou subir e avisar as famílias."));
        startDialog(lines, function () {
          if (S.quests.o_coracao_da_mina !== "active") return;
          setCostaMark("o_coracao_da_mina", "done");
          var bal = grantRestorativeOrGold("balsamo_da_mina", 1);
          var lvl = grantXpGold(113, 135);
          sfx("coin");
          var msgsEntrega = ["Missão completa: O Coração da Mina! Recompensa: 113 XP, 135 de ouro e " +
            (bal.given ? "1 Bálsamo da Mina" : bal.gold + " de ouro pelo bálsamo (bolsa cheia)") +
            ". O Fragmento da Brasa continua com você."];
          if (doisDeTresActive())
            msgsEntrega.push("Nova missão: Dois de três — volte a Pedraverde e mostre os dois Fragmentos a Eldrin.");
          finish(msgsEntrega.concat(lvl));
        });
        return;
      }
      /* Entrega da primeira principal + oferta da segunda */
      if (fum === "active" && costaMark("boca_do_poco_inspecionada")) {
        lines.push(costaLine("Brann, o mineiro",
          "Então ainda dá para descer. Pegue este Minério do Amanhecer. Borin sabe como assentar a liga."));
        lines.push(costaLine("Brann, o mineiro",
          "Desça pelos trilhos. O poço termina numa forja que devia estar fria. Traga de volta a pedra que a mantém acesa.",
          [{ id: "aceitar", label: "ACEITAR: O CORAÇÃO DA MINA", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          var msgs = [];
          if (S.quests.fumaca_nas_montanhas === "active") {
            setCostaMark("fumaca_nas_montanhas", "done");
            addBag("minerio_das_minas", 1);
            S.gold += 60; checkRich(); sfx("coin");
            msgs.push("Missão completa: Fumaça nas montanhas! Recompensa: 60 de ouro e 1 Minério do Amanhecer.");
          }
          if (choice === "aceitar" && S.quests.o_coracao_da_mina !== "done") {
            setCostaMark("o_coracao_da_mina", "active");
            msgs.push("Nova missão: O Coração da Mina — siga o mapa: 01→02→03→05→06→07→08→09→10.");
          } else if (choice === "depois") {
            msgs.push("Brann continua no acampamento. Fale com ele para aceitar O Coração da Mina quando quiser.");
          }
          finish(msgs);
        });
        return;
      }
      /* Entrega da secundária */
      if (bau === "active" && costaMark("bau_do_capataz")) {
        lines.push(costaLine("Brann, o mineiro",
          "A lista está aqui. Agora tenho os nomes de todos. Guarde esta lasca, foi a última que tirei do veio."));
        startDialog(lines, function () {
          if (S.quests.o_bau_do_capataz !== "active") return;
          setCostaMark("o_bau_do_capataz", "done");
          setCostaMark("bau_do_capataz", "none");
          addBag("lasca_de_cristal", 1);
          S.gold += 38; checkRich(); sfx("coin");
          finish(["Missão completa: O baú do capataz! Recompensa: 38 de ouro e 1 Lasca de Cristal."]);
        });
        return;
      }
      /* Oferta da primeira principal */
      if (fum !== "active" && fum !== "done") {
        if (!costaMark("brann_visto")) {
          setCostaMark("brann_visto", "done");
          lines.push(costaLine("Brann, o mineiro",
            "Sou Brann. Eu estava no guincho quando as forjas acenderam sozinhas. Saí pelo poço de ventilação. Ninguém mais chegou aqui."));
        }
        lines.push(costaLine("Brann, o mineiro",
          "Leve meu mapa. Passe pelo pátio, procure o capataz no portão e confira se a boca do poço ainda está aberta.",
          [{ id: "aceitar", label: "ACEITAR: FUMAÇA NAS MONTANHAS", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar" && S.quests.fumaca_nas_montanhas !== "done") {
            setCostaMark("fumaca_nas_montanhas", "active");
            setCostaMark("mapa_de_brann", "done");
            finish(["Missão aceita: Fumaça nas montanhas — você recebeu o mapa de Brann. A galeria da fumaça, a leste, está aberta."]);
          } else {
            S.msg = "Brann continua no acampamento de resgate, com o mapa na mão.";
            renderPanel();
          }
        });
        return;
      }
      /* Oferta da segunda principal (adiada) */
      if (fum === "done" && cor !== "active" && cor !== "done") {
        lines.push(costaLine("Brann, o mineiro",
          "Desça pelos trilhos. O poço termina numa forja que devia estar fria. Traga de volta a pedra que a mantém acesa.",
          [{ id: "aceitar", label: "ACEITAR: O CORAÇÃO DA MINA", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar") {
            setCostaMark("o_coracao_da_mina", "active");
            finish(["Missão aceita: O Coração da Mina — siga o mapa: 01→02→03→05→06→07→08→09→10."]);
          } else { S.msg = "Brann continua no acampamento de resgate."; renderPanel(); }
        });
        return;
      }
      /* r177 O turno que não voltou: após a Mineira da Galeria */
      if (costaMark("minas_galeria_mineira") &&
          (bau === "active" || bau === "done") &&
          S.quests.o_turno_que_nao_voltou !== "active" &&
          S.quests.o_turno_que_nao_voltou !== "done") {
        lines.push(costaLine("Brann, o mineiro",
          "Você viu quem ficou na Galeria. O turno dela não voltou — leve o nome ao memorial de Pedraverde, junto à forja."));
        lines.push(costaLine("Brann, o mineiro", "Deixe uma flor por todos eles.",
          [{ id: "aceitar", label: "ACEITAR: O TURNO QUE NÃO VOLTOU", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar") {
            setCostaMark("o_turno_que_nao_voltou", "active");
            finish(["Missão aceita: O turno que não voltou — memorial em Pedraverde, junto à forja."]);
          } else { S.msg = "Brann continua no acampamento."; renderPanel(); }
        });
        return;
      }
      /* Oferta da secundária, desde o aceite da primeira principal */
      if ((fum === "active" || fum === "done") && bau !== "active" && bau !== "done") {
        lines.push(costaLine("Brann, o mineiro", minasStatusLine()));
        lines.push(costaLine("Brann, o mineiro",
          "Deixamos o baú do capataz no almoxarifado. Marquei a porta ao lado do guincho. Dentro está a lista do pessoal do turno.",
          [{ id: "aceitar", label: "ACEITAR: O BAÚ DO CAPATAZ", effects: [] },
           { id: "depois", label: "DEPOIS", effects: [] }]));
        startDialog(lines, function (choice) {
          if (choice === "aceitar") {
            setCostaMark("o_bau_do_capataz", "active");
            finish(["Missão aceita: O baú do capataz — ramal 03↔04 do mapa, no almoxarifado."]);
          } else { S.msg = "Brann continua no acampamento de resgate."; renderPanel(); }
        });
        return;
      }
      lines.push(costaLine("Brann, o mineiro", minasStatusLine()));
      startDialog(lines);
    }
    function minasStatusLine() {
      if (S.quests.o_coracao_da_mina === "done")
        return "As forjas apagaram e as famílias foram avisadas. Obrigado, Kael." +
          (doisDeTresActive()
            ? " Pela Estrada da Fortaleza você chega a Pedraverde. Mostre as duas pedras a Eldrin."
            : "");
      if (S.quests.o_coracao_da_mina === "active")
        return "O mapa mostra a rota 01→02→03→05→06→07→08→09→10, com o ramal do baú em 03↔04 e descansos nas salas 06 e 09. Quando o martelo subir, saia de perto.";
      if (S.quests.fumaca_nas_montanhas === "active") {
        if (!costaMark("minas_vigia_da_galeria"))
          return "O mapa marca a galeria da fumaça a leste. Cuidado com o que desce das chaminés.";
        if (!costaMark("minas_salamandra_do_patio"))
          return "A galeria está livre. O pátio das forjas fica a leste — e a parede quente sussurra.";
        if (!costaMark("minas_capataz_do_portao"))
          return "O pátio está livre. O capataz guarda o portão com a Chave da Mina no cinto.";
        return "Com a Chave da Mina, abra o portão e confira a boca do poço na sala 01.";
      }
      return "As forjas acenderam sozinhas lá embaixo. Ninguém mais chegou aqui.";
    }
    function minasPointInteract(pointId) {
      if (pointId === "placa_resgate") {
        S.msg = "Placa de resgate: “Minas de Brasa. Acampamento ao sul; galeria da fumaça a leste. Portais a oeste: Costa (norte) e Pedraverde (sul).”";
      } else if (pointId === "placa_galeria") { // r173 entrada anunciada
        S.mapId = GALERIA_MAP_ID; S.px = 15; S.py = 16; S.dir = "up"; S.grace = 5;
        snapCamera();
        if (!S.visitedMaps) S.visitedMaps = {};
        S.visitedMaps[GALERIA_MAP_ID] = true;
        S.msg = "Galeria Inundada — Minas profundas. Água rasa e trilhos submersos; a placa ao sul anuncia a saída para as Minas.";
        updateHUD(); renderPanel(); scheduleAutosave(); return true;
      } else if (pointId === "veio_tremor") { // r179 1×/dia de tremor
        var tr = tremorMinas();
        if (!tr.ativa) {
          S.msg = "Uma fissura fria na parede. Nos dias de Tremor (a cada quatro dias, à tarde) ela abre um veio de minério.";
        } else if (costaMark("tremor_" + tr.dia)) {
          S.msg = "O veio deste Tremor já foi recolhido. O próximo tremor traz outro.";
        } else {
          setCostaMark("tremor_" + tr.dia, "done");
          if(typeof tileFx==="function")tileFx("ember",S.px,S.py,"#FF7A2E",true,"VEIO ABERTO!"); //438 veio tremor
          addBag("minerio_das_minas", 1); S.fragments = (S.fragments || 0) + 1;
          S.msg = "Tremor nas Minas! O veio rendeu 1 Minério do Amanhecer e 1 Fragmento do Amanhecer. (A Bênção da Forja não acumula aqui.)";
          sfx("coin"); scheduleAutosave();
        }
      } else if (pointId === "maca_acampamento") { minasRest("Maca de resgate"); return true; }
      else if (pointId === "voz_da_forja") { talkVoz(); return true; }
      else if (pointId === "boca_do_poco") {
        if (S.quests.fumaca_nas_montanhas === "active" && !costaMark("boca_do_poco_inspecionada")) {
          setCostaMark("boca_do_poco_inspecionada", "done");
          S.msg = "A boca do poço ainda está aberta: trilhos descem para a forja fria. Volte a Brann, no acampamento, para entregar Fumaça nas montanhas.";
          sfx("coin"); scheduleAutosave();
        } else if (costaMark("boca_do_poco_inspecionada")) {
          S.msg = "A boca do poço segue aberta. A rota do mapa continua a leste, pelos trilhos partidos.";
        } else {
          S.msg = "Um poço de ventilação com trilhos descendo para o escuro quente.";
        }
      } else if (pointId === "placa_guincho") {
        S.msg = "Placa do guincho, com as marcas do mapa de Brann: almoxarifado à esquerda (sala 04), chaminés à frente (sala 05).";
      } else if (pointId === "bau_capataz") {
        if (S.quests.o_bau_do_capataz === "active" && !costaMark("bau_do_capataz")) {
          setCostaMark("bau_do_capataz", "done");
          if(typeof tileFx==="function")tileFx(null,15,8,"#E8C476",true,"BAÚ ABERTO!"); //437 capataz
          S.msg = "Você recolheu o baú do capataz junto ao armário. Leve-o a Brann, no acampamento.";
          sfx("coin"); scheduleAutosave();
        } else if (costaMark("bau_do_capataz") && S.quests.o_bau_do_capataz === "active") {
          S.msg = "O armário do almoxarifado está vazio — o baú do capataz já está com você.";
        } else if (S.quests.o_bau_do_capataz === "done") {
          S.msg = "O almoxarifado guarda só ferramentas frias.";
        } else {
          S.msg = "Um baú pesado junto ao armário, com o brasão do capataz. Brann talvez saiba o que há dentro.";
        }
      } else if (pointId === "maca_06") { minasRest("Maca da enfermaria"); return true; }
      else if (pointId === "maca_09") { minasRest("Maca da antecâmara"); return true; }
      else if (pointId === "bigorna") {
        if(typeof tileFx==="function")tileFx("ember",S.px,S.py,"#FF9A3C",false,"◆"); //436 bigorna
        S.msg = costaMark("minas_forja_cega")
          ? "A bigorna rachada esfriou. A forja cega está em silêncio."
          : "Inscrição na bigorna: “A fenda na bigorna se abre quando o martelo sobe. Afaste-se do golpe.”";
      } else return false;
      renderPanel(); return true;
    }
    function interactMinas(f, adj) {
      for (var i = 0; i < MINAS_NPCS.length; i++) {
        var n = MINAS_NPCS[i];
        if (S.mapId === MINAS_MAP_ID && (n.x === f.x && n.y === f.y || adj(n))) { talkBrann(); return; }
      }
      for (var id in MINAS_ENCOUNTERS) {
        var e = MINAS_ENCOUNTERS[id];
        if (e.map !== S.mapId || !minasEncounterActive(id)) continue;
        var near = (e.x === f.x && e.y === f.y || adj(e));
        if (!near) for (var j = 0; j < e.foes.length; j++) {
          var fe = e.foes[j];
          if (fe.x !== undefined && (fe.x === f.x && fe.y === f.y || adj(fe))) near = true;
        }
        if (near) { startMinasEncounter(id); return; }
      }
      if (S.mapId === GALERIA_MAP_ID) for (var gpid2 in GALERIA_POINTS) {
        var gpt = GALERIA_POINTS[gpid2];
        if (gpt.x === f.x && gpt.y === f.y || adj(gpt)) {
          if(typeof tileFx==="function")tileFx(gpid2==="tocha_galeria"?"ember":null,gpt.x,gpt.y,"#FF9A3C",false,"◆"); //433/436 tocha galeria
          S.msg = gpid2 === "tocha_galeria"
            ? "A tocha da galeria tremula sobre a água rasa; o reflexo marca o caminho."
            : "Placa: “Saída ao sul, pelo portal — Minas de Brasa.”";
          renderPanel(); return;
        }
      }
      for (var pid in MINAS_POINTS) {
        var pt = MINAS_POINTS[pid];
        if (pt.map === S.mapId && (pt.x === f.x && pt.y === f.y || adj(pt))) {
          minasPointInteract(pid); return;
        }
      }
      if (tileAt(f.x, f.y) === "D" && minasGateInteract(f.x, f.y)) return;
      if(typeof examineFx==="function")examineFx(f.x,f.y,"#C9A66B"); //436 minas nada
      S.msg = S.mapId === CORACAO_MAP_ID
        ? "Cinza, trilhos e o bafo quente das forjas. A rota do mapa segue pelas salas numeradas."
        : "Cinza e fumaça sob a Fortaleza Negra. Brann espera no acampamento, a sudoeste.";
      renderPanel();
    }

