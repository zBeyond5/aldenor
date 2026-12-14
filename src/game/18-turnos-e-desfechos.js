
    function battleAct(act) {
      var b = S.battle;
      if (!b || b.busy || S.mode !== "battle") return; // um único comando válido por turno
      /* Seleção de alvo: gratuita, não avança o turno nem muda as
         intenções publicadas. */
      if (act.indexOf("target-") === 0) {
        var tIdx = parseInt(act.slice(7), 10);
        var tFoe = allFoes(b)[tIdx];
        if (tFoe && tFoe.hp > 0) {
          b.targetIdx = tIdx;
          battleLog("Alvo: " + tFoe.enemy.name + " · " + distanceText(tFoe) + ".");
        }
        renderPanel(); return;
      }
      /* Fase 5: Kael incapacitado (atordoamento/congelar) perde a
         ação e os comandos; a rodada prossegue com "incapacitado".
         Sem Poções e Sem Fuga valem no menu e em qualquer atalho,
         pois toda ação passa por aqui. */
      if (b.chapter === 2 && controlledByStatus(b.heroStatus)) {
        if (act === "incapacitado" && coreDelegable(act, b)) {
          b._coreResolver = "core"; coreBattleAct(act); return;
        }
        if (act === "incapacitado") {
          b.heroAttacked = false;
          battleLog(hasStatus(b.heroStatus, "atordoamento")
            ? "Atordoado: você perde esta ação."
            : "Congelado/dormindo: você perde esta ação.");
          updateHUD(); renderPanel(); enemyTurn(); return;
        }
        battleLog("Você está incapacitado e perde esta ação.");
        renderPanel(); return;
      }
      if (b.chapter === 2 && b.desafio && b.desafio.reliquias.semPocoes &&
          ["pot", "ess", "elixir", "tonico", "rum", "balsamo"].indexOf(act) >= 0) {
        battleLog("Relíquia Sem Poções: consumíveis de HP/MP indisponíveis em combate.");
        renderPanel(); return;
      }
      if (act === "flee" && b.chapter === 2 && b.desafio &&
          b.desafio.reliquias.semFuga) {
        battleLog("Relíquia Sem Fuga: não há fuga neste combate. Recuar continua possível.");
        renderPanel(); return;
      }
      if (b._coreResolver === "core" && !coreDelegable(act, b)) {
        battleLog("Ação não suportada neste encontro."); renderPanel(); return;
      }
      if (coreDelegable(act, b)) { b._coreResolver = "core"; coreBattleAct(act); return; }
      b.heroAttacked = false;
      /* Fase 2 — Trocar arma (Patrulheiro): gratuito, 1× por turno,
         não avança o turno nem recalcula a intenção publicada. */
      if (act === "swap-weapon") {
        if (b.chapter !== 2) return;
        var swapErr = swapError(b);
        if (swapErr) { battleLog(swapErr); renderPanel(); return; }
        var cand = swapCandidate(b);
        b.activeWeaponId = cand.id;
        b.swapped = true;
        battleLog("Você troca para " + cand.name + " (" +
          WEAPON_TYPE_LABELS[itemWeaponType(cand)] + ", alcance " +
          WEAPON_RANGES[itemWeaponType(cand)].range[0] + "–" +
          WEAPON_RANGES[itemWeaponType(cand)].range[1] +
          "). Troca gratuita — ainda é o seu turno.");
        sfx("coin"); updateHUD(); renderPanel(); return;
      }
      /* Fase 2 — Recuar: move só este alvo de 0 para 1 e gasta a
         ação; a intenção já anunciada resolve em seguida. */
      if (act === "recuar") {
        if (b.chapter !== 2) return;
        var recFoe = targetFoe(b);
        var recErr = recuarError(b, recFoe);
        if (recErr) { battleLog(recErr); renderPanel(); return; }
        recFoe.distance = 1;
        recFoe.recuou = true;
        if (recFoe === b) b.recuou = true;
        battleLog("Você recua: " + recFoe.enemy.name + " fica a distância 1 (Alcance).");
        updateHUD(); renderPanel(); enemyTurn(); return;
      }
      if (act === "defend") {
        b.heroDefending = true; b.heroAttacked = false;
        battleLog("Você ergue a guarda: o próximo dano recebido cai pela metade.");
        // Etapa 4a: escudo visível do Defender (a matemática não muda).
        b.shieldT = 16;
        feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 4 });
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "flee") {
        if (b.isBoss) { battleLog(b.chapter === 2 ? "Não há fuga deste chefe!" : "Não há fuga de Malachar!"); renderPanel(); return; }
        if (combatRandom() < 0.6) {
          battleLog("Você fugiu da batalha…");
          S.battle = null; S.mode = "explore"; S.grace = 5; juiceExitBattle();
        battleTransition("fuga", "VOCÊ ESCAPOU", "", 850);
          battleTransition("fuga", "VOCÊ ESCAPOU", "", 850);
          S.msg = S.mapId === COSTA_MAP_ID
            ? "Você escapou e recuou pela areia. O inimigo continua no seu ponto."
            : (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID)
            ? "Você escapou pela fumaça. O inimigo continua no seu ponto."
            : "Você escapou e voltou à estrada. Respire fundo.";
          scheduleAutosave(); // fuga concluída (inclui consumível usado na batalha)
          renderPanel(); return;
        }
        battleLog("Não conseguiu fugir!");
        enemyTurn(); return;
      }
      if (act === "pot") {
        if (S.potions <= 0) { battleLog("Você não tem poções!"); renderPanel(); return; }
        if (S.hp >= effMaxHp()) { battleLog("Seu HP já está cheio."); renderPanel(); return; }
        S.potions--; var heal = Math.min(16, effMaxHp() - S.hp); S.hp += heal;
        battleLog("Você bebeu uma poção e recuperou " + heal + " de HP.");
        presentHeal(heal, false);
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "ess") {
        if (S.ess <= 0) { battleLog("Você não tem essências de mana!"); renderPanel(); return; }
        if (S.mp >= effMaxMp()) { battleLog("Seu MP já está cheio."); renderPanel(); return; }
        S.ess--; S.mp = effMaxMp();
        battleLog("A essência restaura todo o seu MP.");
        feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 6, up: true });
        floatText(battleHeroPos().x, battleHeroPos().y - 42, "MP CHEIO", "info");
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "elixir") {
        if (S.elixirs <= 0) { battleLog("Você não tem elixires!"); renderPanel(); return; }
        S.elixirs--; S.hp = effMaxHp(); S.mp = effMaxMp();
        battleLog("O Elixir restaura todo o seu HP e MP!");
        presentHeal(null, false);
        floatText(battleHeroPos().x, battleHeroPos().y - 42, "HP E MP CHEIOS", "info");
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "balsamo") {
        if (bagCount("balsamo_da_mina") <= 0) { battleLog("Você não tem Bálsamo da Mina."); renderPanel(); return; }
        if (S.hp >= effMaxHp() && S.mp >= effMaxMp()) { battleLog("Seu HP e MP já estão cheios."); renderPanel(); return; }
        addBag("balsamo_da_mina", -1);
        var hpBal = Math.min(15, effMaxHp() - S.hp); S.hp += hpBal;
        var mpBal = Math.min(1, effMaxMp() - S.mp); S.mp += mpBal;
        battleLog("Você usou um Bálsamo da Mina: +" + hpBal + " de HP e +" + mpBal + " de MP.");
        presentHeal(hpBal, false);
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "tonico" || act === "rum") {
        var bagId = act === "tonico" ? "tonico_salino" : "infusao_da_mare";
        if (bagCount(bagId) <= 0) { battleLog("Você não tem " + catalogName(bagId) + "."); renderPanel(); return; }
        if (act === "tonico" && S.mp >= effMaxMp()) { battleLog("Seu MP já está cheio."); renderPanel(); return; }
        if (act === "rum" && S.hp >= effMaxHp() && S.mp >= effMaxMp()) { battleLog("Seu HP e MP já estão cheios."); renderPanel(); return; }
        addBag(bagId, -1);
        if (act === "tonico") {
          var mpT = Math.min(6, effMaxMp() - S.mp); S.mp += mpT;
          battleLog("Você bebeu um Tônico Salino e recuperou " + mpT + " de MP.");
          presentHeal(mpT, true);
        } else {
          var hpR = Math.min(10, effMaxHp() - S.hp); S.hp += hpR;
          var mpR = Math.min(2, effMaxMp() - S.mp); S.mp += mpR;
          battleLog("Você bebeu um Rum de Cura: +" + hpR + " de HP e +" + mpR + " de MP.");
          presentHeal(hpR, false);
        }
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "sig") {
        if (b.chapter !== 2) return;
        var sk = signatureSkill();
        if (!sk) return;
        var sigFoe = targetFoe(b);
        var sigErr = signatureError(b, sigFoe);
        if (sigErr) { battleLog(sigErr); renderPanel(); return; }
        S.mp -= sk.cost.mp;
        if (sk.id === "cura") {
          var healC = Math.min(18, effMaxHp() - S.hp); S.hp += healC;
          battleLog("Cura fecha seus ferimentos: +" + healC + " de HP.");
          presentHeal(healC, false);
          sfx("heal"); updateHUD(); enemyTurn(); return;
        }
        var sigWeapon = activeWeaponItem(b);
        var sigMeta = weaponElementStatus(sigWeapon);
        var sigElement = sigMeta ? sigMeta.element : null;
        var sigStatus = { golpe_giratorio: "atordoamento", tiro_potente: "lentidao",
          golpe_furtivo: "veneno" }[sk.id];
        var sigTargets = sk.id === "golpe_giratorio"
          ? allFoes(b).filter(function (f) { return f.hp > 0 && f.distance === 0; })
          : [sigFoe];
        heroAttackAnim(30);
        sigTargets.forEach(function (f) {
          var rawSig = effAtk() * sk.power * heroRawFactor(b);
          if (sk.id === "tiro_potente" && f.counter && f.counter.id === "voador" &&
              typeof f.counter.rawMult === "number")
            rawSig = rawSig * f.counter.rawMult;
          if (f.counter && f.counter.id === "blindado") rawSig = rawSig * 0.75;
          var dmgSig = heroImpactDamage(f, rawSig, sigElement, false,
            sk.id === "tiro_potente" ? 1 : BOSS_ABILITY_FACTOR);
          hitEnemy(dmgSig, sk.name + "! " + dmgSig + " de dano no " + foeName(f) + "!" +
            elementNote(sigElement, f), "phys",
            { crit: false, action: "sword", element: sigElement, statusId: sigStatus }, f);
        });
        sfx("hit"); updateHUD();
        if (!checkBattleEnd()) enemyTurn();
        return;
      }
      if (act === "brutal") {
        if (S.mp < 3) { battleLog("MP insuficiente para Corte Brutal (custa 3)."); renderPanel(); return; }
        S.mp -= 3;
        var foeB = targetFoe(b);
        if (foeB.intent && foeB.intent.type === "heavy") b.interrupted = true; // interrupção explícita do golpe pesado
        // Etapa 4a: o MESMO rolo de sempre, só guardado numa variável —
        // rolo máximo vira o selo visual de crítico (sem mudar o dano).
        var rollB = crnd(4);
        var dmgB = b.chapter === 2
          ? heroImpactDamage(foeB, (effAtk() + 9 + rollB) * heroRawFactor(b), null, false, BOSS_ABILITY_FACTOR)
          : heroDamage(effAtk() + 9 + rollB, foeB.enemy.def);
        heroAttackAnim(34);
        hitEnemy(dmgB, "Corte Brutal! " + dmgB + " de dano no " + foeName(foeB) + "!", "phys", { crit: rollB === 3, action: "brutal", interrupted: b.interrupted }, foeB);
        sfx("hit"); updateHUD();
        if (!checkBattleEnd()) enemyTurn();
        return;
      }
      if (act === "storm") {
        if (S.mp < 7) { battleLog("MP insuficiente para Tempestade Arcana (custa 7)."); renderPanel(); return; }
        S.mp -= 7;
        var rollS = crnd(6); // mesmo rolo de sempre; máximo = selo visual de crítico
        var foeS = targetFoe(b);
        var dmgS = b.chapter === 2
          ? heroImpactDamage(foeS, (magicAtk() + 13 + rollS) * heroRawFactor(b), null, true, BOSS_ABILITY_FACTOR)
          : heroDamage(magicAtk() + 13 + rollS, Math.floor(foeS.enemy.def / 2));
        heroAttackAnim(14); // conjuração: recuo e carga antes do impacto
        b.stormT = prefReduceMotion ? 0 : 12; // raios desenhados no canvas
        hitEnemy(dmgS, "A Tempestade Arcana devasta o " + foeName(foeS) + ": " + dmgS + " de dano!", "magic", { crit: rollS === 5, action: "storm" }, foeS);
        sfx("magic"); updateHUD();
        if (!checkBattleEnd()) enemyTurn();
        return;
      }
      if (act === "healspell") {
        if (S.mp < 5) { battleLog("MP insuficiente para Luz Restauradora (custa 5)."); renderPanel(); return; }
        if (S.hp >= effMaxHp()) { battleLog("Seu HP já está cheio."); renderPanel(); return; }
        S.mp -= 5; var hh = Math.min(18, effMaxHp() - S.hp); S.hp += hh;
        battleLog("A Luz Restauradora fecha seus ferimentos: +" + hh + " de HP.");
        presentHeal(hh, false); // Etapa 4a: brilho + partículas que sobem + "+HP" em texto
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "stance") {
        if (S.mp < 2) { battleLog("MP insuficiente para Postura de Ferro (custa 2)."); renderPanel(); return; }
        S.mp -= 2; b.stance = 4;
        battleLog("Postura de Ferro! Sua DEF aumenta em 4 até o fim da batalha.");
        // Etapa 4a: escudo dourado persistente + selo "DEF +4" em texto.
        b.shieldT = 18;
        feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#C9A66B", "#E9D9B6"], count: 8 });
        floatText(battleHeroPos().x, battleHeroPos().y - 42, "DEF +4", "info");
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "mag") {
        if (S.mp < 4) { battleLog("MP insuficiente para Bola de Fogo (custa 4)."); renderPanel(); return; }
        S.mp -= 4;
        var fireBonus = equippedCount() >= 8 ? 4 : 0; // Luz do Amanhecer (8 peças): Bola de Fogo +4
        var rollM = crnd(4); // mesmo rolo de sempre; máximo = selo visual de crítico
        var foeM = targetFoe(b);
        var rawM = magicAtk() + 6 + S.talents.arcano + fireBonus + rollM;
        var dmgM = b.chapter === 2
          ? heroImpactDamage(foeM, rawM * heroRawFactor(b), "fogo", true, BOSS_ABILITY_FACTOR)
          : heroDamage(rawM, Math.floor(foeM.enemy.def / 2));
        heroAttackAnim(14);
        spawnProjectile("fire", battleHeroPos(), battleEnemyPos()); // Etapa 4a: projétil visual
        hitEnemy(dmgM, "Sua Bola de Fogo explode no " + foeName(foeM) + " causando " + dmgM + " de dano!" +
          (b.chapter === 2 ? elementNote("fogo", foeM) : ""), "magic",
          { crit: rollM === 3, action: "fire",
            element: b.chapter === 2 ? "fogo" : null,
            statusId: b.chapter === 2 ? "queimadura" : null }, foeM);
        sfx("magic"); updateHUD();
        if (!checkBattleEnd()) enemyTurn();
        return;
      }
      /* Fase 2 — ataque básico do Capítulo II: mesmo validador do
         menu; recusa sai antes de custo, RNG e turno. Aceito, cobra
         o MP da arma uma vez (cajado: 2) e resolve no alvo
         selecionado: espada mantém a composição nativa (ATK efetivo
         + 0 a 3); arco/adaga/maça usam o ATK efetivo como bruto; o
         cajado usa o poder mágico nativo (magicAtk: base × classe ×
         1,4 + bônus de equipamento), como a Bola de Fogo. Arco
         contra counter voador: ×1,5 no bruto, antes da redução pela
         DEF. Flechas infinitas. */
      if (b.chapter === 2) {
        var foeC = targetFoe(b);
        var atkErr = basicAttackError(b, foeC);
        if (atkErr) { battleLog(atkErr); renderPanel(); return; }
        var armaAtiva = activeWeaponItem(b);
        var tipoAtivo = itemWeaponType(armaAtiva);
        S.mp -= WEAPON_RANGES[tipoAtivo].mpCost;
        var rollC = tipoAtivo === "espada" ? crnd(4) : 0;
        var brutoC = (tipoAtivo === "cajado" ? magicAtk() : effAtk()) + rollC;
        /* Lentidão em Kael: básico perde 2 de bruto enquanto durar. */
        if (hasStatus(b.heroStatus, "lentidao")) brutoC = Math.max(1, brutoC - 2);
        if (tipoAtivo === "arco" && foeC.counter && foeC.counter.id === "voador" &&
            typeof foeC.counter.rawMult === "number")
          brutoC = brutoC * foeC.counter.rawMult;
        /* Counter blindado: dano físico ×0,75 no bruto; a via mágica
           (cajado) passa pela DEF sem a redução da blindagem. */
        if (foeC.counter && foeC.counter.id === "blindado" && tipoAtivo !== "cajado")
          brutoC = brutoC * 0.75;
        brutoC = brutoC * heroRawFactor(b);
        var metaC = weaponElementStatus(armaAtiva);
        var elemC = metaC ? metaC.element : null;
        var dmgC = heroImpactDamage(foeC, brutoC, elemC, false);
        if (tipoAtivo === "espada" || tipoAtivo === "adaga" || tipoAtivo === "maca") {
          heroAttackAnim(26);
        }
        var dealtC = hitEnemy(dmgC, "Você ataca com " + armaAtiva.name + " a distância " +
          foeC.distance + " (" + DISTANCE_LABELS[foeC.distance] + "): " + dmgC +
          " de dano no " + foeName(foeC) + "!" + elementNote(elemC, foeC),
          tipoAtivo === "cajado" ? "magic" : "phys",
          { crit: tipoAtivo === "espada" && rollC === 3,
            action: tipoAtivo === "arco" ? "bow" : tipoAtivo === "cajado" ? "staff" : "sword",
            element: elemC, statusId: metaC ? metaC.status : null }, foeC);
        /* Básico aceito com dano positivo devolve 1 MP, até o teto
           do máximo efetivo inteiro para baixo. */
        if (dealtC > 0) {
          var mpCap = Math.floor(derivedStats().maxMp);
          if (S.mp < mpCap) { S.mp++; battleLog("Ataque básico: +1 MP."); }
        }
        sfx("hit"); updateHUD();
        if (!checkBattleEnd()) enemyTurn();
        return;
      }
      // ataque normal com a arma equipada: bruto = ATK efetivo + 0 a 3
      var rollA = crnd(4); // mesmo rolo de sempre; máximo = selo visual de crítico
      var dmg = heroDamage(effAtk() + rollA, b.enemy.def);
      heroAttackAnim(26);
      var armaEq = ceremonyDone() ? equippedItemForSlot("espada") : null;
      hitEnemy(dmg, armaEq
        ? "Você ataca com " + armaEq.name + ": " + dmg + " de dano no " + b.enemy.name + "!"
        : "Você golpeia com a espada: " + dmg + " de dano no " + b.enemy.name + "!",
        "phys", { crit: rollA === 3, action: "sword" });
      sfx("hit");
      if (!checkBattleEnd()) enemyTurn();
    }
    /* Checkpoint C — ponte do turno (Capítulo I simples).
       O Core decide ação, turno inimigo, vitória e recompensas;
       o cliente só apresenta eventos e sincroniza S uma vez.
       Fora do escopo (legado integral): Cap II, bossScript,
       desafio/aperto/lootPools, aliados, chefe, morcego (esquiva),
       guarda inimiga, postura, veneno ativo, NG+ com fator de dano
       e intenções que não sejam ataque básico — o motor ainda não
       modela esses sistemas sem mudar o balanceamento. */
    var coreEncounterSeq = 0;
    function coreDelegable(act, b) {
      if (!b) return false;
      if (b.chapter === 2) {
        /* Missão 05.1 fatia 2: turno Tier 2 integral no motor —
           grupos A-G (armas/distância, habilidades, elementos/
           status, desafio/relíquias/cargas, compostos, Harpia,
           Forjador roteirizado). Encontro inteiro no Core. */
        if (["atk", "defend", "pot", "ess", "elixir", "flee", "brutal",
             "storm", "mag", "healspell", "stance", "sig", "recuar",
             "swap-weapon", "balsamo", "tonico", "rum", "incapacitado"]
            .indexOf(act) < 0) return false;
        return typeof AldenorCore !== "undefined" && !!AldenorCore.LocalGameAdapter &&
          typeof ensureRng === "function";
      }
      if (["atk", "defend", "pot", "ess", "elixir", "flee", "brutal", "storm", "mag", "healspell", "stance"].indexOf(act) < 0) return false;
      if (b.bossScript) return false;
      if (b.allies && b.allies.length) return false;
      if (b.intent && ["attack", "heavy", "prepare", "defend", "poison"]
          .indexOf(b.intent.type) < 0) return false;
      return typeof AldenorCore !== "undefined" && !!AldenorCore.LocalGameAdapter;
    }
    function coreBattleAct(act) {
      var b = S.battle;
      ensureLootState(); ensureRng();
      var state = {
        player: {
          id: "kael", hp: S.hp, maxHp: effMaxHp(), mp: S.mp, maxMp: effMaxMp(),
          atk: effAtk(), def: typeof effDef === "function" ? effDef() : heroEffDef(b) - (b.stance || 0), magicAtk: typeof magicAtk === "function" ? magicAtk() : effAtk(),
          arcano: (S.talents && S.talents.arcano) || 0, stance: b.stance || 0,
          potions: S.potions,
          essences: S.ess, elixirs: S.elixirs, level: S.lvl, xp: S.xp,
          gold: S.gold, talentPts: S.talentPts,
          equippedPieces: equippedCount(), pity: S.pity,
          inventory: S.inventory, obtained: S.obtained,
          fragments: S.fragments, nextItemId: S.nextItemId,
          bag: S.bag || (S.bag = {}), pendingLoot: S.pendingLoot || null,
          pendingLootQueue: S.pendingLootQueue || [],
          classId: S.player && S.player.class,
          ceremony: typeof ceremonyDone === "function" ? ceremonyDone() : false,
          weaponType: b.chapter === 2 ? activeWeaponType(b) : null,
          weaponName: b.chapter === 2 && activeWeaponItem(b) ? activeWeaponItem(b).name : null,
          weaponId: b.activeWeaponId,
          weaponCatalogId: b.chapter === 2 && activeWeaponItem(b) ? activeWeaponItem(b).catalogId || null : null,
          allowedWeapons: b.chapter === 2 ? allowedWeaponTypes() : [],
          swapped: !!b.swapped,
          swapCandidate: (function () { if (b.chapter !== 2) return null;
            var c = swapCandidate(b);
            return c ? { id: c.id, name: c.name, type: itemWeaponType(c),
              catalogId: c.catalogId || null } : null; })(),
          heroStatus: b.heroStatus || { efeitos: {}, efeitosOrdem: [], statusUsados: {} },
          poison: b.poisonTurns > 0
            ? { turns: b.poisonTurns, dmg: b.poisonDmg || 2, fresh: !!b.poisonFresh }
            : null
        },
        // Missão 05.1: todos os combatentes reais, ids estáveis.
        foes: (typeof allFoes === "function" ? allFoes(b) : [b]).map(function (f, i) {
          if (!f._coreId) f._coreId = (b._coreEncounterId || "enc") + ":foe:" + i + ":" + f.key;
          return {
            id: f._coreId, hp: f.hp, maxHp: f.maxHp, mp: 0, atk: f.atk,
            def: f.enemy.def, xp: f.enemy.xp, gold: f.enemy.gold,
            boss: !!f.isBoss, elite: !!f.elite, summon: !!f.summon,
            distance: f.distance || 0, key: f.key,
            name: f.enemy.name, behavior: f.behavior, counter: f.counter || null,
            basicOnly: !!f.basicOnly, bossScript: !!f.bossScript,
            efeitos: f.efeitos || {}, efeitosOrdem: f.efeitosOrdem || [],
            statusUsados: f.statusUsados || {}, chargeIdx: f.chargeIdx || 0,
            recuou: !!f.recuou, enemy: f.enemy,
            intent: f.intent ? { type: f.intent.type, bruto: f.intent.bruto,
              status: f.intent.status || null, carga: f.intent.carga || null } : null,
            guardTurns: f.enemyGuardTurns || 0, patternStep: f.patternStep || 0,
            phase: f.hp <= f.maxHp / 2 ? 2 : 1,
            dodgesLeft: f.batDodgesLeft || 0, dodgeChance: f.batDodgeChance || 0
          };
        }),
        defeatedFoes: (b.defeatedFoes || []).map(function (f) {
          return { id: f._coreId || f.key, hp: 0, maxHp: f.maxHp, mp: 0, atk: f.atk,
            def: f.enemy.def, xp: f.enemy.xp, gold: f.enemy.gold, key: f.key,
            elite: !!f.elite, boss: !!f.isBoss, summon: !!f.summon };
        }),
        turn: b.turn || 1, phase: "player", defending: !!b.heroDefending,
        chapter: b.chapter || 1, lootPools: b.lootPools || null,
        aperto: b.aperto || null, scriptedBoss: !!b.bossScript,
        dropsDisabled: typeof dropsDisabled === "function" ? dropsDisabled() : false,
        // Cap II: fator do preset compõe o dano inimigo (sem status
        // ativo no grupo delegado, enemyRawFactor = preset × NG+).
        ngDmgFactor: typeof b.ngDmgFactor === "number" ? b.ngDmgFactor : 1,
        tier2Turn: b.chapter === 2, desafio: b.desafio || null,
        bossScript: !!b.bossScript, bossPhase: b.bossPhase || 1,
        bossStep: b.bossStep || "preparar", bossThreshold: b.bossThreshold,
        instanceSeq: b.instanceSeq || 0, encounterId: b._coreEncounterId || null,
        summonTemplate: (function () {
          if (!b.bossScript || typeof tier2ById !== "function") return null;
          var g = tier2ById("golem_de_cinza");
          return { key: g.id, name: g.name, atk: g.atk, def: g.def,
            behavior: g.behavior, counter: g.counter, archetype: g.archetype,
            status: g.status,
            hp: Math.round(g.hp * (b.desafio && b.desafio.reliquias.vigor ? 1.25 : 1) *
              ngPlusHpFactor(typeof b.ngPlusTier === "number" ? b.ngPlusTier : 0)) };
        })()
      };
      var skillActs = ["brutal", "storm", "mag", "healspell", "stance"];
      var action = skillActs.indexOf(act) >= 0 ? "skill"
        : { atk: "attack", defend: "defend", pot: "potion",
            ess: "essence", elixir: "elixir", flee: "flee", sig: "sig",
            recuar: "recuar", "swap-weapon": "swap-weapon",
            balsamo: "balsamo", tonico: "tonico", rum: "rum",
            incapacitado: "incapacitado" }[act];
      var rng = AldenorCore.GameRng.deserialize(S.rng);
      /* Missão 05 Fase 2: cliente -> Command -> LocalGameAdapter ->
         Core. Adapter persistente por encontro (cache de idempotência
         não é recriado por ação); id único encontro+sequência+ação. */
      if (!b._coreAdapter) {
        b._coreEncounterId = "enc-" + (++coreEncounterSeq) + "-" + b.key;
        b._coreSeq = 0;
        b._coreAdapter = new AldenorCore.LocalGameAdapter({
          applyCommand: function (cmd) {
            return AldenorCore.applyBattleCommand(
              b._corePending.state, cmd, b._corePending.rng);
          },
          getRevision: function () { return b.turn || 1; }
        });
      }
      b._corePending = { state: state, rng: rng };
      var result = b._coreAdapter.dispatch(
        { id: b._coreEncounterId + ":" + (++b._coreSeq) + ":" + act,
          actorId: "kael", type: "battle.action", revision: b.turn || 1,
          payload: { action: action, target: typeof targetFoe === "function" ? Math.max(0, allFoes(b).indexOf(targetFoe(b))) : 0, skill: act } });
      if (result.duplicate) { renderPanel(); return; }
      if (result.freeTurn) {
        b.activeWeaponId = state.player.weaponId; b.swapped = true;
        result.events.forEach(function (ev) {
          if (ev.type === "log") battleLog(ev.data.text);
        });
        sfx("coin"); updateHUD(); renderPanel(); return;
      }
      if (!result.ok) {
        // Recusa do Core não consome turno nem RNG (transacional).
        var textos = {
          "sem poções": "Você não tem poções!",
          "HP já está cheio": "Seu HP já está cheio.",
          "sem essências": "Você não tem essências de mana!",
          "MP já está cheio": "Seu MP já está cheio.",
          "sem elixires": "Você não tem elixires!",
          "não se foge de chefe": "Não há fuga de Malachar!"
        };
        battleLog(textos[result.error] || result.error);
        renderPanel(); return;
      }
      S.rng = rng.serialize();
      var p = state.player, lvlBefore = S.lvl;
      var levels = (p.level || S.lvl) - S.lvl;
      S.hp = p.hp; S.mp = p.mp; S.potions = p.potions;
      S.ess = p.essences; S.elixirs = p.elixirs;
      S.xp = p.xp; S.gold = p.gold; S.talentPts = p.talentPts;
      S.fragments = p.fragments; S.nextItemId = p.nextItemId;
      S.pendingLoot = p.pendingLoot || null;
      S.pendingLootQueue = p.pendingLootQueue || [];
      if (levels > 0) {
        // Máximos/atributos persistidos sobem pelo delta; os efetivos
        // continuam derivados (equipamento não é contado duas vezes).
        S.lvl = p.level; S.maxHp += 6 * levels; S.maxMp += 3 * levels;
        S.atk += 2 * levels; S.def += levels;
      }
      /* Sincronização por id estável: combatentes existentes,
         invocação nova do roteiro e auxiliares removidos. */
      var legacyFoes = typeof allFoes === "function" ? allFoes(b) : [b];
      state.foes.forEach(function (cf) {
        var f = legacyFoes.filter(function (x) { return x._coreId === cf.id; })[0];
        if (!f && cf.summon) {
          var gbase = tier2ById(cf.key);
          S.seen[gbase.id] = true;
          f = { key: gbase.id, isBoss: false, chapter: 2, behavior: gbase.behavior,
            counter: gbase.counter, basicOnly: true, summon: true, distance: 2,
            instanceId: "alvo-" + (state.instanceSeq || 0), elite: false,
            efeitos: {}, efeitosOrdem: [], statusUsados: {}, chargeIdx: 0,
            enemy: { id: gbase.id, name: gbase.name, tier: 2, boss: false,
              archetype: gbase.archetype || null, hp: gbase.hp, atk: gbase.atk,
              def: gbase.def, behavior: gbase.behavior, status: gbase.status,
              counter: gbase.counter, distance: 2, sprite: GOLEM_CINZA,
              pal: Object.assign({}, PAL, MINAS_PALS.golem_de_cinza), xp: 0, gold: 0 },
            hp: cf.hp, maxHp: cf.maxHp, atk: gbase.atk, patternStep: 0,
            intent: null, enemyGuardTurns: 0, recuou: false, flash: 0,
            _coreId: cf.id };
          b.allies = b.allies || []; b.allies.push(f);
          legacyFoes.push(f);
        }
        if (!f) return;
        f.hp = cf.hp; f.enemyGuardTurns = cf.guardTurns || 0;
        f.batDodgesLeft = cf.dodgesLeft || 0; f.distance = cf.distance || 0;
        f.patternStep = cf.patternStep || 0; f.chargeIdx = cf.chargeIdx || 0;
        f.efeitos = cf.efeitos || {}; f.efeitosOrdem = cf.efeitosOrdem || [];
        f.statusUsados = cf.statusUsados || {}; f.recuou = !!cf.recuou;
      });
      if (b.chapter === 2 && b.allies) {
        b.allies = b.allies.filter(function (f) {
          var alive = state.foes.some(function (cf) { return cf.id === f._coreId; });
          // Missão 06.1 (B1): auxiliar removido pelo Core já caiu —
          // sincroniza o HP antes de decidir a liquidação.
          if (!alive && (state.defeatedFoes || []).some(function (df) { return df.id === f._coreId; }))
            f.hp = 0;
          if (!alive && f.hp <= 0 && !f.summon) {
            b.defeatedFoes = b.defeatedFoes || [];
            if (b.defeatedFoes.indexOf(f) < 0) b.defeatedFoes.push(f);
          }
          return alive;
        });
        var foesNow = allFoes(b);
        if (!foesNow[b.targetIdx || 0] || foesNow[b.targetIdx || 0].hp <= 0) {
          b.targetIdx = 0;
          for (var ti2 = 0; ti2 < foesNow.length; ti2++)
            if (foesNow[ti2].hp > 0) { b.targetIdx = ti2; break; }
        }
      }
      b.heroStatus = state.player.heroStatus;
      b.bossPhase = state.bossPhase; b.bossStep = state.bossStep;
      b.instanceSeq = state.instanceSeq;
      if (p.poison) {
        b.poisonTurns = p.poison.turns; b.poisonDmg = p.poison.dmg;
        b.poisonFresh = !!p.poison.fresh;
      } else b.poisonTurns = 0;
      b.heroDefending = !!state.defending;
      b.stance = p.stance || 0;
      var won = state.phase === "won", fled = state.phase === "fled";
      var dead = state.phase === "lost";
      /* 3.5 fatia 4 — assinatura de gamefeel por classe: só cor das
         partículas do impacto confirmado; timings e Aperto intactos. */
      var classFx = {
        cavaleiro: ["#C9A66B", "#E9D9B6"], patrulheiro: ["#7FB069", "#E9D9B6"],
        mago: ["#AA93FA", "#EBE3FF"], ladino: ["#7FD1C0", "#E9D9B6"],
        clerigo: ["#FFE9A8", "#FFF5CF"]
      }[(S.player && S.player.class) || "cavaleiro"] || ["#C9A66B", "#E9D9B6"];
      result.events.forEach(function (ev) {
        var d = ev.data || {};
        if (ev.type === "log") { battleLog(d.text); return; }
        if (b.chapter === 2 && ["rewards", "loot", "level.up"].indexOf(ev.type) < 0) {
          if (ev.type === "damage" && ev.actorId === "kael") {
            b.heroAttacked = true; b.flash = prefReduceFlash ? 0 : 6;
            heroAttackAnim(26); sfx("hit");
            feedback(null, battleEnemyPos(), {
              profile: d.crit ? "critico" : "basico", target: b, colors: classFx });
          } else if (ev.type === "damage") {
            b.pFlash = prefReduceFlash ? 0 : 6;
            enemyAttackAnim(-18); sfx("hurt");
          } else if (ev.type === "heal" || ev.type === "consumable") sfx("heal");
          return;
        }
        if (ev.type === "damage" && ev.actorId === "kael") {
          b.heroAttacked = true; b.heroAttackedFoe = b;
          b.flash = prefReduceFlash ? 0 : 6; b.spark = 6;
          b.eSquashT = 8; b.eSquashMax = 8; b.slashT = 7;
          heroAttackAnim(26);
          var armaEq = ceremonyDone() ? equippedItemForSlot("espada") : null;
          feedback(null, battleEnemyPos(), {
            profile: b.hp <= 0 ? "derrota" : d.crit ? "critico" : "basico",
            target: b, colors: classFx });
          floatText(battleEnemyPos().x, battleEnemyPos().y - 50, d.dmg,
            d.crit ? "crit" : "dmg");
          var skillText = {
            brutal: "Corte Brutal! " + d.dmg + " de dano no " + b.enemy.name + "!",
            storm: "A Tempestade Arcana devasta o " + b.enemy.name + ": " + d.dmg + " de dano!",
            mag: "Sua Bola de Fogo explode no " + b.enemy.name + " causando " + d.dmg + " de dano!"
          }[d.skill];
          battleLog((skillText || (armaEq
            ? "Você ataca com " + armaEq.name + ": " + d.dmg + " de dano no " + b.enemy.name + "!"
            : "Você golpeia com a espada: " + d.dmg + " de dano no " + b.enemy.name + "!")) +
            (d.crit ? " (Crítico!)" : ""));
          sfx("hit");
        } else if (ev.type === "damage") {
          b.pFlash = prefReduceFlash ? 0 : 6;
          enemyAttackAnim(-18);
          b.pSquashT = 7; b.pSquashMax = 7;
          battleLog(b.enemy.name + " ataca: você perde " + d.dmg + " de HP." +
            (act === "defend" ? " (Defender: dano reduzido pela metade)" : ""));
          feedback(null, battleHeroPos(), {
            profile: S.hp <= 0 ? "derrota" : "inimigo", target: "hero",
            colors: ["#ff9a8a", "#E9D9B6"] });
          floatText(battleHeroPos().x, battleHeroPos().y - 46, d.dmg, "dmgHero");
          sfx("hurt");
        } else if (ev.type === "dodge") {
          battleLog("O Morcego da Cripta desviou do seu ataque! (" + d.dodgesLeft + " esquiva(s) restante(s))");
          floatText(battleEnemyPos().x, battleEnemyPos().y - 48, "DESVIOU!", "info");
        } else if (ev.type === "intent.prepare") {
          battleLog(b.enemy.name + " está se preparando para um golpe forte…");
        } else if (ev.type === "intent.defend") {
          battleLog(b.enemy.name + " se defende (guarda por 1 turno).");
        } else if (ev.type === "poison.applied") {
          battleLog("Você foi envenenado! 2 de dano por turno, por 3 turnos.");
        } else if (ev.type === "poison.tick") {
          battleLog("Veneno: você perde " + d.dmg + " de HP. (Veneno: " + d.turnsLeft + " turno(s) restante(s))");
          floatText(battleHeroPos().x, battleHeroPos().y - 30, d.dmg + " VENENO", "poison");
        } else if (ev.type === "defend") {
          b.shieldT = 16;
          battleLog("Você ergue a guarda: o próximo dano recebido cai pela metade.");
          feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 4 });
          sfx("heal");
        } else if (ev.type === "stance") {
          b.shieldT = 18;
          battleLog("Postura de Ferro! Sua DEF aumenta em 4 até o fim da batalha.");
          floatText(battleHeroPos().x, battleHeroPos().y - 42, "DEF +4", "info");
          sfx("heal");
        } else if (ev.type === "boss.phase") {
          battleLog(b.key === "dragon"
            ? "Malachar enfurecido (HP abaixo de 50%)!"
            : "Fase 2 do Rei: ele está mais agressivo!");
        } else if (ev.type === "intent.interrupted") {
          floatText(battleEnemyPos().x, battleEnemyPos().y - 82, "INTERROMPIDO!", "info");
        } else if (ev.type === "heal") {
          battleLog(d.skill === "healspell"
            ? "A Luz Restauradora fecha seus ferimentos: +" + d.healed + " de HP."
            : "Você bebeu uma poção e recuperou " + d.healed + " de HP.");
          presentHeal(d.healed, false); sfx("heal");
        } else if (ev.type === "consumable" && d.item === "essence") {
          battleLog("A essência restaura todo o seu MP.");
          feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 6, up: true });
          floatText(battleHeroPos().x, battleHeroPos().y - 42, "MP CHEIO", "info");
          sfx("heal");
        } else if (ev.type === "consumable" && d.item === "elixir") {
          battleLog("O Elixir restaura todo o seu HP e MP!");
          presentHeal(null, false);
          floatText(battleHeroPos().x, battleHeroPos().y - 42, "HP E MP CHEIOS", "info");
          sfx("heal");
        } else if (ev.type === "flee.failed") {
          battleLog("Não conseguiu fugir!");
        } else if (ev.type === "rewards") {
          b.coreCredited = true;
          b.coreRewards = { xp: d.xp, gold: d.gold, lootLines: [], levelLines: [] };
        } else if (ev.type === "loot") {
          if (b.coreRewards) {
            if (d.pending) b.coreRewards.lootLines.push(
              "Sua bolsa/mochila está cheia: " + catalogName(d.pick) +
              " ficou guardado para resgate — fale com Maren, Tomas ou Brann depois de abrir espaço.");
            else if (d.kind === "catalog" && !d.item) b.coreRewards.lootLines.push(
              "Você encontrou: " + catalogName(d.pick) + ". Veja na mochila (MENU).");
            else lootLines(d).forEach(function (ll) {
              b.coreRewards.lootLines.push(ll);
            });
          }
        } else if (ev.type === "level.up") {
          if (b.coreRewards) b.coreRewards.levelLines.push(
            "NÍVEL " + d.level + "! HP, MP, ATK e DEF aumentaram. +1 ponto de talento (gaste no MENU).");
          if (d.level >= 5) unlock("lvl5");
        }
      });
      updateHUD();
      if (fled) {
        battleLog("Você fugiu da batalha…");
        S.battle = null; S.mode = "explore"; S.grace = 5; juiceExitBattle();
        battleTransition("fuga", "VOCÊ ESCAPOU", "", 850);
        S.msg = S.mapId === COSTA_MAP_ID
          ? "Você escapou e recuou pela areia. O inimigo continua no seu ponto."
          : (S.mapId === MINAS_MAP_ID || S.mapId === CORACAO_MAP_ID)
          ? "Você escapou pela fumaça. O inimigo continua no seu ponto."
          : "Você escapou e voltou à estrada. Respire fundo.";
        scheduleAutosave(); renderPanel(); return;
      }
      if (won) { checkBattleEnd(); return; }
      // Liberação do turno igual à do enemyTurn legado.
      b.busy = true; if (b.chapter !== 2) b.patternStep = (b.patternStep || 0) + 1;
      b.turn++; b.heroAttacked = false;
      if (dead) S.hp = 0;
      updateHUD();
      b._released = false; b._releaseAt = Date.now() + 900;
      b._release = function () {
        if (b._released) return;
        b._released = true;
        if (b._releaseTimer) { clearTimeout(b._releaseTimer); b._releaseTimer = null; }
        if (S.battle !== b || S.mode !== "battle") return;
        if (dead) {
          battleTransition("derrota", "KAEL CAIU", "", 900);
          setTimeout(function () { if (S.battle === b) gameOver(); },
            prefReduceMotion ? 150 : 820);
          return;
        }
        decideIntent(b);
        (b.allies || []).forEach(function (f) { if (f.hp > 0) decideIntent(f); });
        b.swapped = false; b.busy = false;
        renderPanel();
      };
      b._releaseTimer = setTimeout(b._release, 900);
      renderPanel();
    }
    function hitEnemy(dmg, text, kind, opts, foe) {
      opts = opts || {};
      var b = S.battle;
      foe = foe || b;
      b.heroAttacked = true;
      b.heroAttackedFoe = foe;
      // Esquiva do Morcego: limitada e anunciada na intenção; só ataques físicos.
      if (kind === "phys" && foe.key === "bat" && b.batDodgesLeft > 0 && combatRandom() < b.batDodgeChance) {
        b.batDodgesLeft--;
        battleLog("O Morcego da Cripta desviou do seu ataque! (" + b.batDodgesLeft + " esquiva(s) restante(s))");
        floatText(battleEnemyPos().x, battleEnemyPos().y - 48, "DESVIOU!", "info");
        feedback("pequeno", battleEnemyPos(), { noShake: true, noFlash: true, count: 3 });
        renderPanel();
        return 0;
      }
      // Guarda inimiga (por instância): reduz o dano pela metade por 1 turno.
      // Imunidade elemental (dano 0) não vira 1 pela guarda.
      if (foe.enemyGuardTurns > 0 && dmg > 0) {
        dmg = Math.max(1, Math.floor(dmg / 2));
        foe.enemyGuardTurns--;
        text += " (Guarda inimiga: dano reduzido pela metade)";
      }
      foe.hp -= dmg;
      if (foe === b) { b.flash = prefReduceFlash ? 0 : 6; b.spark = 6; }
      else foe.flash = prefReduceFlash ? 0 : 6;
      var posE = foe === b ? battleEnemyPos()
        : { x: 352 + foe.distance * 30, y: 150 };
      b.eSquashT = 8; b.eSquashMax = 8;
      if (opts.action === "sword" || opts.action === "brutal") b.slashT = 7;
      /* Fase 3: perfil pelo evento confirmado — acerto fatal usa o
         perfil de derrota (o número conserva o estilo do acerto),
         crítico usa o perfil crítico venha de onde vier, habilidade
         ofensiva tem pausa própria de 60 ms. */
      var profileHit = foe.hp <= 0 ? "derrota"
        : opts.crit ? "critico"
        : (opts.action === "brutal" || opts.action === "storm" || opts.action === "fire")
          ? "habilidade" : "basico";
      feedback(null, posE, {
        profile: profileHit, target: foe,
        colors: (opts.action === "fire" || opts.action === "storm" || opts.action === "staff")
          ? ["#ff9a3c", "#C9A66B", "#e33f2e"]
          : ["#C9A66B", "#E9D9B6"]
      });
      floatText(posE.x + (FX.numbers.length % 2 ? 12 : -12), posE.y - 50, dmg,
        opts.crit ? (kind === "magic" ? "critMagic" : "crit")
          : kind === "magic" ? "dmgMagic" : "dmg");
      if (opts.crit) text += " (Crítico!)"; // rótulo acessível no registro
      if (opts.interrupted) floatText(posE.x, posE.y - 82, "INTERROMPIDO!", "info");
      battleLog(text);
      /* Fase 5: resolvidos dano e derrota imediata, o efeito entra
         no sobrevivente e os cadeados da carga publicada abrem com
         este impacto (dano resolvido por golpe, elemento do golpe
         e status aceito neste impacto). Dano direto positivo
         acorda congelar/dormir antes de aplicar novos status. */
      if (b.chapter === 2 && foe.hp > 0 && dmg > 0) {
        if (hasStatus(foe, "congelar_dormir")) {
          removeStatusEffect(foe, "congelar_dormir");
          battleLog(foeName(foe) + " acordou com o impacto.");
        }
        var appliedStatus = null;
        if (opts.statusId) {
          if (applyStatusEffect(foe, opts.statusId, foe.isBoss)) {
            appliedStatus = opts.statusId;
            battleLog(STATUS_DEFS[opts.statusId].label + " em " + foeName(foe) +
              " (" + foe.efeitos[opts.statusId] + " turno(s)).");
          } else if (foe.isBoss && foe.statusUsados && foe.statusUsados[opts.statusId]) {
            battleLog(foeName(foe) + " já sofreu " +
              STATUS_DEFS[opts.statusId].label.toLowerCase() + " nesta luta.");
          }
        }
        var carga = foe.intent && foe.intent.carga;
        if (carga && carga.restante > 0) {
          var opened = [];
          carga.ataque.locks.forEach(function (lock, li) {
            if (carga.abertos[li]) return;
            var okLock = lock.type === "dano" ? dmg >= lock.value
              : lock.type === "elemento" ? opts.element === lock.value
              : appliedStatus === lock.value;
            if (okLock) { carga.abertos[li] = true; opened.push(lockLabel(lock)); }
          });
          if (opened.length) {
            carga.restante = carga.total - Object.keys(carga.abertos).length;
            if (carga.restante === 0) {
              carga.estado = "Interrompido";
              battleLog("Cadeados abertos (" + opened.join(" · ") + "): " +
                carga.nomeAtaque + " de " + foeName(foe) + " foi interrompido!");
              floatText(posE.x, posE.y - 82, "INTERROMPIDO!", "info");
            } else {
              battleLog("Cadeado aberto (" + opened.join(" · ") + "): " +
                carga.nomeAtaque + " enfraquece — restam " + carga.restante +
                "/" + carga.total + ".");
            }
          }
        }
      }
      /* Aliado derrotado no meio da luta: sai de cena sem encerrar o
         encontro; a seleção volta a um inimigo vivo. O golem
         invocado não paga XP/ouro nem derruba item. */
      if (foe.hp <= 0 && foe !== b) {
        battleLog(foe.summon
          ? foe.enemy.name + " se desfez nas cinzas."
          : foe.enemy.name + " caiu! Resta " + b.enemy.name + ".");
        if (!foe.summon) { b.defeatedFoes = b.defeatedFoes || []; b.defeatedFoes.push(foe); }
        b.allies = (b.allies || []).filter(function (f) { return f !== foe; });
        var foesNow = allFoes(b);
        b.targetIdx = 0;
        for (var ti = 0; ti < foesNow.length; ti++)
          if (foesNow[ti].hp > 0) { b.targetIdx = ti; break; }
      }
      renderPanel();
      return dmg;
    }
    function enemyTurn() {
      var b = S.battle; if (!b) return;
      b.busy = true; // trava o turno: nenhum segundo comando entra
      /* --- Execução SÍNCRONA das intenções travadas, na ordem em
         que os inimigos entraram. O setTimeout no fim só segura a
         animação/pausa visual; nenhum valor de combate depende dele. */
      var wasDefending = b.heroDefending;
      function dealToHero(bruto, prefixo, foe, chargeFactor) {
        var raw = bruto;
        if (b.chapter === 2) raw = raw * enemyRawFactor(b, foe) * (chargeFactor || 1);
        else if (typeof b.ngDmgFactor === "number") raw = raw * b.ngDmgFactor;
        var d = calcDamage(raw, heroEffDef(b));
        if (b.heroDefending) { d = Math.max(1, Math.floor(d / 2)); b.heroDefending = false; }
        S.hp -= d; b.pFlash = prefReduceFlash ? 0 : 6;
        /* Dano direto positivo acorda congelar/dormir antes de
           qualquer novo status deste impacto. */
        if (b.chapter === 2 && d > 0 && hasStatus(b.heroStatus, "congelar_dormir")) {
          removeStatusEffect(b.heroStatus, "congelar_dormir");
          battleLog("Você acordou com o impacto.");
        }
        enemyAttackAnim(-18);
        battleLog(prefixo + ": você perde " + d + " de HP." + (wasDefending && bruto !== null ? " (Defender: dano reduzido pela metade)" : ""));
        b.pSquashT = 7; b.pSquashMax = 7;
        feedback(null, battleHeroPos(), {
          profile: S.hp <= 0 ? "derrota" : "inimigo", target: "hero",
          colors: ["#ff9a8a", "#E9D9B6"]
        });
        floatText(battleHeroPos().x, battleHeroPos().y - 46, d, "dmgHero");
        sfx("hurt");
        return d;
      }
      /* Fase 5: fim da fase de Kael (inclusive pulada por
         incapacidade) — perda periódica com o preset, piso de 1
         por tick, e uma unidade de duração de cada efeito. */
      if (b.chapter === 2 && S.hp > 0) {
        endPhaseStatus(b.heroStatus,
          (b.desafio ? b.desafio.factor : 1) *
            (typeof b.ngDmgFactor === "number" ? b.ngDmgFactor : 1),
          function (dmg, statusId) {
            S.hp -= dmg;
            battleLog(STATUS_DEFS[statusId].label + ": você perde " + dmg + " de HP.");
            floatText(battleHeroPos().x, battleHeroPos().y - 30,
              dmg + " " + STATUS_DEFS[statusId].label.toUpperCase(), "poison");
            feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#B7A6D9"], count: 4 });
            sfx("hurt");
            return S.hp > 0;
          });
      }
      /* Transição do Forjador no limiar escalado (68 no tier 0):
         cancela a fase inimiga corrente, desfaz o reforço sem
         pagamento e começa a alternância do martelo no próximo
         anúncio. Sequência e transição da Fase 6 seguem vigentes. */
      var transitioned = false;
      if (b.bossScript && b.bossPhase === 1 && b.hp > 0 &&
          b.hp <= (typeof b.bossThreshold === "number" ? b.bossThreshold : 68)) {
        transitioned = true;
        b.bossPhase = 2; b.bossStep = "erguer";
        var hadSummon = (b.allies || []).some(function (f) { return f.summon && f.hp > 0; });
        b.allies = (b.allies || []).filter(function (f) { return !f.summon; });
        b.targetIdx = 0;
        battleLog(hadSummon
          ? "A bigorna rachou. O Golem se desfez nas cinzas."
          : "A bigorna rachou. O Forjador ergue o martelo.");
        if (b.heroDefending) b.heroDefending = false;
      }
      var foes = transitioned ? [] : allFoes(b).filter(function (f) { return f.hp > 0; });
      foes.forEach(function (foe) {
        if (S.hp <= 0) return;
        var it = foe.intent || { type: "attack", label: "Vai atacar", bruto: foe.atk + crnd(3) };
        if (foe.chapter === 2 && it.type !== "carga" && controlledByStatus(foe)) {
          /* Controle suprime a intenção comum sem selecionar outra;
             carga com cadeados pendentes executa (ramo próprio). */
          battleLog(foeName(foe) + (hasStatus(foe, "atordoamento")
            ? " está atordoado e perde a ação."
            : " está congelado/dormindo e perde a ação."));
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.chapter === 2 && it.type === "avancar") {
          if (hasStatus(foe, "lentidao")) {
            battleLog("Lentidão impede o avanço de " + foeName(foe) + ".");
          } else {
            if (foe.distance > 0) foe.distance--;
            battleLog(foeName(foe) + " avança para distância " + foe.distance +
              " (" + DISTANCE_LABELS[foe.distance] + ").");
          }
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.bossScript && it.type === "preparar") {
          battleLog("O Forjador Cego revira as brasas e prepara um molde.");
          b.bossStep = "invocar";
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.bossScript && it.type === "invocar") {
          var gbase = tier2ById("golem_de_cinza");
          S.seen[gbase.id] = true;
          b.allies = b.allies || [];
          var summonHp = Math.round(gbase.hp *
            (b.desafio && b.desafio.reliquias.vigor ? 1.25 : 1) *
            ngPlusHpFactor(typeof b.ngPlusTier === "number" ? b.ngPlusTier : 0));
          b.instanceSeq = (b.instanceSeq || 0) + 1;
          b.allies.push({
            key: gbase.id, isBoss: false, chapter: 2, behavior: gbase.behavior,
            counter: gbase.counter, basicOnly: true, summon: true, distance: 2,
            instanceId: "alvo-" + b.instanceSeq, elite: false,
            efeitos: {}, efeitosOrdem: [], statusUsados: {}, chargeIdx: 0,
            enemy: { id: gbase.id, name: gbase.name, tier: 2, boss: false,
              archetype: gbase.archetype || null,
              hp: gbase.hp, atk: gbase.atk, def: gbase.def, behavior: gbase.behavior,
              status: gbase.status, counter: gbase.counter, distance: 2,
              sprite: GOLEM_CINZA, pal: Object.assign({}, PAL, MINAS_PALS.golem_de_cinza),
              xp: 0, gold: 0 },
            hp: summonHp, maxHp: summonHp, atk: gbase.atk,
            patternStep: 0, intent: null, enemyGuardTurns: 0, recuou: false, flash: 0
          });
          battleLog("O molde se abre: um Golem de Cinza entra a distância 2 (Longe)!");
          b.bossStep = "atacar";
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.bossScript && it.type === "sustentar") {
          var summonAlive = (b.allies || []).some(function (f) { return f.summon && f.hp > 0; });
          battleLog(summonAlive
            ? "O Forjador Cego mantém o molde no fogo."
            : "O molde esfriou. O Forjador Cego revira as brasas de novo.");
          b.bossStep = summonAlive ? "sustentar" : "preparar";
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.bossScript && it.type === "erguer") {
          battleLog("O Forjador Cego ergue o martelo sobre a zona engajada.");
          b.bossStep = "martelo";
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.bossScript && it.type === "martelo") {
          if (foe.distance === 0) dealToHero(it.bruto, "O martelo em área acerta a zona engajada", foe);
          else battleLog("O martelo em área cai na zona engajada vazia — você estava a distância " + foe.distance + ".");
          b.bossStep = "erguer";
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.chapter === 2 && it.type === "carga") {
          var carga = it.carga;
          if (!carga || carga.restante === 0) {
            battleLog((carga ? carga.nomeAtaque : "O ataque grande") + " de " +
              foeName(foe) + " foi cancelado: nenhum cadeado restou fechado.");
          } else if (foe.behavior === "corpo_a_corpo" && foe.distance !== 0) {
            battleLog(carga.nomeAtaque + " de " + foeName(foe) +
              " cai fora de alcance — você recuou da zona engajada.");
          } else {
            var chargeFactor = 1.5 * carga.restante / carga.total;
            var defendiaCarga = b.heroDefending;
            var dealtCharge = dealToHero(it.bruto,
              foeName(foe) + " usa " + carga.nomeAtaque +
              (carga.restante < carga.total
                ? " (enfraquecido: " + carga.restante + "/" + carga.total + " cadeados)"
                : ""),
              foe, chargeFactor);
            if (dealtCharge > 0 && S.hp > 0 && defendiaCarga &&
                (carga.ataque.statusOnHit === "atordoamento" ||
                 carga.ataque.statusOnHit === "congelar_dormir"))
              battleLog("Postura firme: você defendeu e não foi " +
                STATUS_DEFS[carga.ataque.statusOnHit].label.toLowerCase() + ".");
            else if (dealtCharge > 0 && S.hp > 0 &&
                applyStatusEffect(b.heroStatus, carga.ataque.statusOnHit, false))
              battleLog(STATUS_DEFS[carga.ataque.statusOnHit].label +
                " em você (" + b.heroStatus.efeitos[carga.ataque.statusOnHit] +
                " turno(s)).");
          }
          if (b.heroDefending) b.heroDefending = false;
        } else if (foe.chapter === 2 && foe.behavior === "corpo_a_corpo" &&
            foe.distance !== 0 && it.type !== "defend") {
          battleLog("Ataque de " + foeName(foe) + " fora de alcance.");
          if (foe.bossScript && b.bossPhase === 1 && it.type === "attack") b.bossStep = "sustentar";
          if (b.heroDefending) b.heroDefending = false;
        } else if (b.interrupted && it.type === "heavy" && b.heroAttackedFoe === foe) {
          battleLog("Você interrompeu o golpe pesado de " + foe.enemy.name + " com o Corte Brutal! Ele perde o turno.");
          b.interrupted = false;
        } else if (it.type === "prepare") {
          battleLog(foe.enemy.name + " está se preparando para um golpe forte…");
          if (b.heroDefending) b.heroDefending = false;
        } else if (it.type === "defend") {
          foe.enemyGuardTurns = 1;
          battleLog(foe.enemy.name + " se defende (guarda por 1 turno).");
          if (b.heroAttacked && b.heroAttackedFoe === foe && counterAttackAllowed(b, foe))
            dealToHero(it.bruto, foeName(foe) + " contra-ataca", foe);
          else {
            if (b.heroAttacked && b.heroAttackedFoe === foe && foe.chapter === 2)
              battleLog("O contra-ataque de " + foe.enemy.name + " não alcança você.");
            if (b.heroDefending) b.heroDefending = false;
          }
        } else if (it.type === "status") {
          var defendiaStatus = b.heroDefending;
          var dealtStatus = dealToHero(it.bruto, foeName(foe) + " ataca", foe);
          if (dealtStatus > 0 && S.hp > 0 && defendiaStatus &&
              (it.status === "atordoamento" || it.status === "congelar_dormir"))
            battleLog("Postura firme: você defendeu e não foi " +
              STATUS_DEFS[it.status].label.toLowerCase() + ".");
          else if (dealtStatus > 0 && S.hp > 0 &&
              applyStatusEffect(b.heroStatus, it.status, false))
            battleLog(STATUS_DEFS[it.status].label + " em você (" +
              b.heroStatus.efeitos[it.status] + " turno(s)).");
        } else if (it.type === "poison") {
          dealToHero(it.bruto, foe.enemy.name + " cospe veneno", foe);
          b.poisonTurns = 3; b.poisonDmg = 2; b.poisonFresh = true;
          battleLog("Você foi envenenado! 2 de dano por turno, por 3 turnos.");
        } else if (it.type === "heavy") {
          dealToHero(it.bruto, foe.enemy.name + " usa golpe pesado", foe);
        } else {
          dealToHero(it.bruto, foeName(foe) + " ataca", foe);
          if (foe.bossScript && b.bossPhase === 1) b.bossStep = "sustentar";
        }
        /* Inimigo a distância acompanha o Recuar na mesma rodada,
           salvo lentidão ou controle. */
        if (foe.chapter === 2 && foe.recuou && foe.behavior === "a_distancia" &&
            foe.distance === 1 && S.hp > 0 && foe.hp > 0 && !b.interrupted &&
            !hasStatus(foe, "lentidao") && !controlledByStatus(foe)) {
          foe.distance = 0;
          battleLog(foeName(foe) + " acompanha seu recuo e volta a ficar engajado (distância 0).");
        }
        foe.recuou = false;
        foe.patternStep = (foe.patternStep || 0) + 1;
        /* Fim da fase deste inimigo: ticks e duração dos status. */
        if (foe.chapter === 2 && foe.hp > 0 && S.hp > 0) {
          endPhaseStatus(foe, 1, function (dmg, statusId) {
            foe.hp -= dmg;
            battleLog(STATUS_DEFS[statusId].label + ": " + foeName(foe) +
              " perde " + dmg + " de HP.");
            return foe.hp > 0;
          });
          if (foe.hp <= 0 && foe !== b) {
            battleLog(foe.summon
              ? foeName(foe) + " se desfez nas cinzas."
              : foeName(foe) + " caiu! Resta " + foeName(b) + ".");
            if (!foe.summon) { b.defeatedFoes = b.defeatedFoes || []; b.defeatedFoes.push(foe); }
            b.allies = (b.allies || []).filter(function (f) { return f !== foe; });
            var foesLeft = allFoes(b);
            b.targetIdx = 0;
            for (var tj = 0; tj < foesLeft.length; tj++)
              if (foesLeft[tj].hp > 0) { b.targetIdx = tj; break; }
          }
        }
      });
      b.recuou = false;
      b.interrupted = false;
      b.heroAttackedFoe = null;
      /* Inimigo que cai no tick do fim da fase dele encerra a luta. */
      if (b.chapter === 2 && S.hp > 0 && checkBattleEnd()) return;
      // Veneno legado do Capítulo I: 1 tique por turno, sem tique no turno da aplicação.
      if (b.chapter !== 2 && b.poisonTurns > 0 && S.hp > 0) {
        if (b.poisonFresh) { b.poisonFresh = false; }
        else {
          var poisonTick = Math.max(1, Math.round(b.poisonDmg *
            (typeof b.ngDmgFactor === "number" ? b.ngDmgFactor : 1)));
          S.hp -= poisonTick; b.poisonTurns--;
          battleLog((b.poisonLabel || "Veneno") + ": você perde " + poisonTick + " de HP. (" + (b.poisonLabel || "Veneno") + ": " + b.poisonTurns + " turno(s) restante(s))");
          floatText(battleHeroPos().x, battleHeroPos().y - 30, poisonTick + " VENENO", "poison");
          feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#B7A6D9"], count: 4 });
          sfx("hurt");
        }
      }
      b.patternStep = (b.patternStep || 0) + 1;
      b.turn++;
      b.heroAttacked = false;
      updateHUD();
      var dead = S.hp <= 0;
      if (dead) S.hp = 0;
      updateHUD();
      /* Liberação idempotente do turno (timer, PULAR ANIMAÇÃO ou
         retorno da aba chamam uma vez só). */
      b._released = false;
      b._releaseAt = Date.now() + 900;
      b._release = function () {
        if (b._released) return;
        b._released = true;
        if (b._releaseTimer) { clearTimeout(b._releaseTimer); b._releaseTimer = null; }
        if (S.battle !== b || S.mode !== "battle") return;
        if (dead) {
          battleTransition("derrota", "KAEL CAIU", "", 900);
          setTimeout(function () { if (S.battle === b) gameOver(); },
            prefReduceMotion ? 150 : 820);
          return;
        }
        decideIntent(b);
        (b.allies || []).forEach(function (f) { if (f.hp > 0) decideIntent(f); });
        b.swapped = false;
        b.busy = false;
        renderPanel();
      };
      b._releaseTimer = setTimeout(b._release, 900);
      renderPanel();
    }
    function checkBattleEnd() {
      var b = S.battle;
      /* Vitória: chefe roteirizado cai na hora ao zerar o HP;
         nos demais encontros, todos os inimigos precisam cair. */
      var foes = allFoes(b);
      var won = b.bossScript ? b.hp <= 0
        : foes.every(function (f) { return f.hp <= 0; });
      if (!won) return false;
      var defeatPos = exploreHeroPos();
      var lvlBefore = S.lvl;
      var key = b.key;
      /* Pagamento por inimigo (invocados não pagam), creditado em
         conjunto só na vitória do encontro. */
      var paidFoes = foes.concat(b.defeatedFoes || []).filter(function (f) { return !f.summon; });
      /* Fase 5: elite paga XP ×1,5 (ouro igual); aperto vencido
         dentro de 42 s de escolha paga +25% de XP e ouro. Bônus
         compostos antes de arredondar uma vez por inimigo. A base
         Tier 2 do catálogo já é 1,5× o arquétipo do Capítulo I. */
      var apertoBonus = (b.chapter === 2 && b.aperto && b.aperto.ativo &&
        b.aperto.elegivel && b.aperto.tempoMs <= 42000) ? 1.25 : 1;
      var xp = 0, gold = 0;
      if (b.coreCredited && b.coreRewards) {
        // Core já creditou XP/ouro/loot/level-up: aqui só apresentação,
        // kills/missões/flags e encerramento — sem segundo crédito.
        xp = b.coreRewards.xp; gold = b.coreRewards.gold;
      } else if (b.chapter === 2) {
        var t2 = AldenorCore.tier2RewardsOf(
          paidFoes.map(function (f) {
            return { xp: f.enemy.xp, gold: f.enemy.gold, elite: !!f.elite };
          }), apertoBonus, equippedCount());
        xp = t2.xp; gold = t2.gold;
      } else {
        // Checkpoint C5: recompensas do Capítulo I são do Core.
        var coreRewards = AldenorCore.computeRewards(
          paidFoes.map(function (f) {
            return { xp: f.enemy.xp, gold: f.enemy.gold, isBoss: !!f.isBoss };
          }),
          { level: S.lvl, equippedPieces: equippedCount() });
        xp = coreRewards.xp;
        gold = coreRewards.gold;
      }
      var lootLinesAll = b.coreCredited && b.coreRewards
        ? b.coreRewards.lootLines.slice() : [];
      if (!b.coreCredited) paidFoes.forEach(function (f) {
        var loot = (b.chapter === 2 && b.lootPools && b.lootPools[f.key])
          ? rollTier2Loot(f.key, f.isBoss, b.lootPools, f.elite) : rollLoot(f.isBoss);
        if (loot && loot.line) lootLinesAll.push(loot.line);
        else lootLines(loot).forEach(function (ll) { lootLinesAll.push(ll); });
      });
      var regionLines = [];
      if (b.encounterId) {
        var encontroNovo = !costaMark((b.markPrefix || "costa_") + b.encounterId);
        setCostaMark((b.markPrefix || "costa_") + b.encounterId, "done");
        if (b.encounterId === "rainha" && encontroNovo) {
          if (!costaMark("fragmento_da_mare")) setCostaMark("fragmento_da_mare", "done");
          regionLines.push("✦ Você recuperou o Fragmento da Maré! Volte a Maren, no pé do farol.");
        }
        if (b.encounterId === "entrada_brigao")
          regionLines.push("A passagem pelo casco está livre: a praia dos destroços se abre a leste.");
        if ((b.encounterId === "ninho_destrocos" || b.encounterId === "ninho_ruinas") &&
            farolCommonDone())
          regionLines.push("Os dois ninhos comuns estão limpos. Volte a Maren, no pé da torre.");
        if (b.encounterId === classNestId() && farolReady())
          regionLines.push("Incumbência cumprida. Volte a Maren para entregar O farol apagado.");
        if (b.encounterId === "ninho_cofre" && !costaMark("costa_objetivo_classe"))
          regionLines.push("O Caranguejo caiu. Recolha o cofre preso ao lado.");
        if (b.encounterId === "vigia_da_galeria")
          regionLines.push("A passagem ao pátio das forjas está livre.");
        if (b.encounterId === "salamandra_do_patio")
          regionLines.push("O acesso ao portão da mina está livre. A parede quente do pátio sussurra.");
        if (b.encounterId === "capataz_do_portao" && !costaMark("chave_da_mina")) {
          setCostaMark("chave_da_mina", "done");
          regionLines.push("✦ Você pegou a Chave da Mina! Use-a no portão a leste para entrar no Coração da Mina e inspecionar a boca do poço.");
        }
        if (b.encounterId === "golem_dos_trilhos")
          regionLines.push("A passagem ao cruzamento do guincho está livre.");
        if (b.encounterId === "cultista_da_chamine")
          regionLines.push("A galeria das chaminés está limpa: a enfermaria (sala 06) se abre a leste.");
        if (b.encounterId === "salamandra_do_canal")
          regionLines.push("A câmara dos moldes está aberta.");
        if (b.encounterId === "golem_dos_moldes")
          regionLines.push("A antecâmara (sala 09) está aberta. Descanse antes da forja cega.");
        if (b.encounterId === "forja_cega" && encontroNovo) {
          if (!costaMark("fragmento_da_brasa")) setCostaMark("fragmento_da_brasa", "done");
          regionLines.push("✦ Você recuperou o Fragmento da Brasa! Volte a Brann, no acampamento de resgate.");
        }
      }
      paidFoes.forEach(function (f) {
        S.kills++;
        S.killTypes[f.key] = (S.killTypes[f.key] || 0) + 1;
        QUESTS.forEach(function (q) {
          if (S.quests[q.id] === "active" && q.type === f.key) S.qprog[q.id]++;
        });
      });
      if (S.kills === 1) unlock("firstblood");
      if (S.kills >= 10) unlock("slayer10");
      if (!b.coreCredited) { S.xp += xp; S.gold += gold; }
      checkRich();
      var names = paidFoes.map(function (f) {
        return b.chapter === 2 ? foeName(f) : f.enemy.name;
      }).join(" e ");
      var lines = ["Você derrotou " + names + "! +" + xp + " XP, +" + gold + " de ouro."];
      if (apertoBonus > 1)
        lines.push("Aperto cronometrado: +25% de XP e ouro (escolha em " +
          Math.floor(b.aperto.tempoMs / 1000) + "s).");
      lootLinesAll.forEach(function (ll) { lines.push(ll); });
      regionLines.forEach(function (ll) { lines.push(ll); });
      if (!b.coreCredited && equippedCount() >= 8) {
        var dawnHeal = Math.min(5, effMaxHp() - S.hp);
        if (dawnHeal > 0) { S.hp += dawnHeal; lines.push("Luz do Amanhecer: você recuperou " + dawnHeal + " de HP pela vitória."); }
      }
      QUESTS.forEach(function (q) {
        if (S.quests[q.id] === "active" && paidFoes.some(function (f) { return f.key === q.type; }) && S.qprog[q.id] >= q.target)
          lines.push("Missão \"" + q.name + "\" pronta: volte para " + q.giverName + ".");
      });
      if (b.coreCredited && b.coreRewards)
        b.coreRewards.levelLines.forEach(function (ll) { lines.push(ll); });
      while (!b.coreCredited && S.xp >= xpNeed()) {
        S.xp -= xpNeed(); S.lvl++;
        S.maxHp += 6; S.maxMp += 3; S.atk += 2; S.def += 1; S.talentPts++;
        S.hp = Math.min(effMaxHp(), S.hp + 12); S.mp = Math.min(effMaxMp(), S.mp + 4);
        lines.push("NÍVEL " + S.lvl + "! HP, MP, ATK e DEF aumentaram. +1 ponto de talento (gaste no MENU).");
        if (S.lvl >= 5) unlock("lvl5");
      }
      sfx("win"); sfx("coin");
      var lvlAfter = S.lvl;
      var celebrateVictory = function () {
        feedback(null, defeatPos, { profile: "vitoria", target: "exploreHero",
          colors: ["#C9A66B", "#E9D9B6", "#e33f2e"], space: "explore" });
        floatText(defeatPos.x, defeatPos.y - 12, "DERROTADO!", "info", "explore");
        if (lvlAfter > lvlBefore) {
          var lvlPos = exploreHeroPos();
          feedback(null, lvlPos, { profile: "nivel", target: "exploreHero",
            colors: ["#C9A66B", "#93A478", "#E9D9B6"], space: "explore" });
          floatText(lvlPos.x, lvlPos.y - 16, "NÍVEL " + lvlAfter + "!", "level", "explore");
        }
      };
      /* Derrota terminal: a arena fica um instante (hit-stop +
         janela do shake) para o impacto ser visto antes da
         apresentação de encerramento; estado, painel e save já
         seguem o fluxo de sempre. Com a pilha desligada, o caminho
         base é o imediato. */
      var anyVisual = juiceLayerOn("shake") || juiceLayerOn("pausa") ||
        juiceLayerOn("squash") || juiceLayerOn("flash") ||
        juiceLayerOn("particulas") || juiceLayerOn("numeros");
      var closingUntil = anyVisual && !document.hidden
        ? Math.max(FX.shakeEnd, FX.hitStopUntil, fxNow() + 400) : 0;
      if (closingUntil > fxNow()) {
        FX.closing = { battle: b, until: closingUntil };
        FX.pendingCelebration = celebrateVictory;
      } else {
        juiceExitBattle();
        celebrateVictory();
      }
      /* Respiro de saída: o nome da vitória surge sobre o mapa
         que volta, sem segurar comandos nem recompensas. */
      battleTransition("vitoria", "VITÓRIA",
        "+" + xp + " XP · +" + gold + " DE OURO", 1250);
      var wasKey = key;
      S.battle = null; S.grace = 4;
      updateHUD();
      if (wasKey === "king") {
        S.kingDead = true; unlock("king");
        S.mode = "explore";
        S.msg = lines.join(" ") + " O Rei Esqueleto desmorona em ossos e poeira. O baú atrás do trono está livre!";
        renderPanel();
      } else if (wasKey === "dragon") {
        S.bossDead = true; unlock("dragon");
        victory(lines.join("\n"));
      } else {
        S.mode = "explore";
        S.msg = lines.join(" ");
        renderPanel();
      }
      tryAutosave();
      return true;
    }
    function rnd(n) { return Math.floor(gameRng("combat") * n); }

    function gameOver() {
      S.battle = null; S.mode = "end"; juiceExitBattle();
      sfx("lose");
      showEnd("derrota", "KAEL CAIU…",
        "Os monstros vencem desta vez — mas Pedraverde ainda acredita em você. Renasça na vila, descanse com a Mira e tente de novo. (Você perde 10 de ouro.)");
    }
    function victory(extra) {
      S.mode = "end";
      var lootNote = "";
      if (extra) {
        extra.split("\n").forEach(function (ln) {
          if (ln.indexOf("Você encontrou:") >= 0 || ln.indexOf("Fragmento do Amanhecer") >= 0) lootNote = ln;
        });
      }
      showEnd("vitoria", "A LÂMINA VOLTOU!",
        "Malachar foge rugindo para as montanhas e a Lâmina do Amanhecer brilha de novo sobre Aldenor. " +
        "Você está no nível " + S.lvl + ", com " + S.kills + " monstros derrotados e " + S.gold + " de ouro no bolso. Pedraverde está a salvo — graças a " + S.name + "! " +
        "Volte a Pedraverde e fale com Eldrin." +
        (lootNote ? " " + lootNote : ""));
    }
    function showEnd(kind, title, text) {
      document.getElementById("endKicker").textContent = kind === "vitoria"
        ? "CAPÍTULO I — A LÂMINA DO AMANHECER: CONCLUÍDO" : "DERROTA";
      document.getElementById("endTitle").textContent = title;
      document.getElementById("endText").textContent = text;
      var btnEndEl = document.getElementById("btnEnd");
      btnEndEl.textContent = "RENASCER NA VILA";
      btnEndEl.hidden = kind === "vitoria"; // NG+ é no menu, após o Capítulo II
      var btnCont = document.getElementById("btnContinue");
      btnCont.hidden = kind !== "vitoria";
      btnCont.textContent = "CONTINUAR — VOLTAR A PEDRAVERDE";
      var es = document.getElementById("endScreen");
      es.hidden = false;
      es.dataset.kind = kind;
      // Fase 3: arte e estatísticas da tela de fim (apresentação)
      try {
        var art = document.getElementById("endArt");
        if (art && art.getContext) {
          var g = art.getContext("2d");
          g.imageSmoothingEnabled = false;
          g.clearRect(0, 0, art.width, art.height);
          if (kind === "vitoria") {
            g.fillStyle = "#2A1E24"; g.fillRect(0, 0, 240, 160);
            g.fillStyle = "#262A33"; g.fillRect(0, 84, 240, 76);
            g.fillStyle = "#5E2A2E"; g.fillRect(18, 30, 16, 44); g.fillRect(206, 30, 16, 44);
            g.fillStyle = "#C9A66B"; g.fillRect(24, 44, 4, 8); g.fillRect(212, 44, 4, 8);
            drawSpriteCtx(g, DRAGON_B, DRAGON_PAL, 128, 18, 3, false);
            var hsEnd = heroSprite("atk", KNIGHT_ATK, "side");
            drawSpriteCtx(g, hsEnd.map, hsEnd.pal, 52, 74, 5, false);
            g.fillStyle = "#F2C063";
            for (var ei = 0; ei < 14; ei++) g.fillRect(20 + ei * 15, 138 + (ei % 3) * 5, 2, 2);
          } else {
            g.fillStyle = "#101C30"; g.fillRect(0, 0, 240, 160);
            g.fillStyle = "#E9D9B6"; g.beginPath(); g.arc(204, 32, 13, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#101C30"; g.beginPath(); g.arc(211, 27, 11, 0, Math.PI * 2); g.fill();
            g.fillStyle = "#16281A"; g.fillRect(0, 112, 240, 48);
            g.fillStyle = "#101E14";
            [8, 196].forEach(function (tx) {
              g.fillRect(tx + 12, 66, 7, 48);
              g.beginPath(); g.arc(tx + 15, 54, 26, 0, Math.PI * 2); g.fill();
            });
            var hsEnd2 = heroSprite("fallen", KNIGHT_FALLEN, "fallen");
            drawSpriteCtx(g, hsEnd2.map, hsEnd2.pal, 80, 66, 5, false);
          }
        }
        var stats = document.getElementById("endStats");
        if (stats) {
          stats.innerHTML =
            '<div class="stat-card"><span class="k">Nível</span><span class="v">' + S.lvl + '</span></div>' +
            '<div class="stat-card"><span class="k">Monstros</span><span class="v">' + S.kills + '</span></div>' +
            '<div class="stat-card"><span class="k">Ouro</span><span class="v">' + S.gold + '</span></div>' +
            '<div class="stat-card"><span class="k">Conjunto</span><span class="v">' + equippedCount() + '/8</span></div>';
        }
      } catch (e) {}
      document.getElementById("panel").style.display = "none";
      document.getElementById("controls").style.display = "none";
    }

