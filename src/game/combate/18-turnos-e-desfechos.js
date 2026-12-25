
    function battleAct(act) {
      var b = S.battle;
      if (!b || b.busy || S.mode !== "battle") return; // um único comando válido por turno
      if (act === "defend") (typeof guiaObs === "function" ? guiaObs : function () {})("defender_golpe");
      if (act === "flee") (typeof guiaObs === "function" ? guiaObs : function () {})("fugir_batalha");
      if (act === "atk") (typeof guiaObs === "function" ? guiaObs : function () {})("atacar_alcance");
      if (act === "pot") (typeof guiaObs === "function" ? guiaObs : function () {})("usar_pocao");
      if (act === "ess") (typeof guiaObs === "function" ? guiaObs : function () {})("usar_essencia");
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
      battleCmdOpen = null; // ação escolhida: deck volta à página principal (r83)
      /* Fase 5: Kael incapacitado (atordoamento/congelar) perde a ação e os comandos; a rodada prossegue com */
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
          ["pot", "potmaior", "ess", "elixir", "tonico", "rum", "balsamo"].indexOf(act) >= 0) {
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
      /* r122 (L34-1): a guarda só cai com golpe (paridade coop/core);
         sem golpe ela expira ao comprometer a ação da rodada seguinte. */
      if (act !== "swap-weapon") b.heroDefending = false;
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
        if (b.isBoss && b.key !== "golem_sangue") { battleLog(b.chapter === 2 ? "Não há fuga deste chefe!" : "Não há fuga de Malachar!"); renderPanel(); return; }
        if (combatRandom() < 0.6) {
          battleLog("Você fugiu da batalha…"); ensureEndgame().fugas++;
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
        battleLog("Não conseguiu fugir — o inimigo corta a saída!");
        floatText(battleHeroPos().x, battleHeroPos().y - 52, "SAÍDA CORTADA!", "info");
        feedback("pequeno", battleHeroPos(), { noFlash: true, colors: ["#E09AA0", "#E9D9B6"], count: 6 });
        enemyTurn(); return;
      }
      if (["pot","potmaior","ess","elixir","balsamo","tonico","rum"].indexOf(act) >= 0 &&
          battleConsumablesLeft(b) <= 0) {
        battleLog("Limite de 3 consumíveis nesta batalha atingido.");
        renderPanel(); return;
      }
      if (act === "pot") {
        if (S.potions <= 0) { battleLog("Você não tem poções!"); renderPanel(); return; }
        if (S.hp >= effMaxHp()) { battleLog("Seu HP já está cheio."); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; S.potions--; var heal = Math.min(AldenorCore.consumableEffectOf("pocao", effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += heal;
        battleLog("Você bebeu uma poção e recuperou " + heal + " de HP.");
        presentHeal(heal, false);
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "potmaior") {
        if ((S.potionsMaior || 0) <= 0) { battleLog("Você não tem Poções Maiores!"); renderPanel(); return; }
        if (S.hp >= effMaxHp()) { battleLog("Seu HP já está cheio."); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; S.potionsMaior--;
        var healM = Math.min(AldenorCore.consumableEffectOf("pocao_maior", effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += healM;
        battleLog("Você bebeu uma Poção Maior e recuperou " + healM + " de HP.");
        presentHeal(healM, false);
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "ess" && ensureEndgame().reliquias.semMp) { battleLog("Relíquia Sem consumível de MP: essência recusada nesta luta."); renderPanel(); return; }
      if (act === "ess") {
        if (S.ess <= 0) { battleLog("Você não tem essências de mana!"); renderPanel(); return; }
        if (S.mp >= effMaxMp()) { battleLog("Seu MP já está cheio."); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; S.ess--; var mpEss = Math.min(AldenorCore.consumableEffectOf("essencia", effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpEss;
        battleLog("A essência restaura " + mpEss + " de MP.");
        feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 6, up: true });
        floatText(battleHeroPos().x, battleHeroPos().y - 42, "+" + mpEss + " MP", "info");
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "elixir") {
        if (S.elixirs <= 0) { battleLog("Você não tem elixires!"); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; S.elixirs--; S.hp = effMaxHp(); S.mp = effMaxMp();
        battleLog("O Elixir restaura todo o seu HP e MP!");
        presentHeal(null, false);
        floatText(battleHeroPos().x, battleHeroPos().y - 42, "HP E MP CHEIOS", "info");
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "balsamo") {
        if (bagCount("balsamo_da_mina") <= 0) { battleLog("Você não tem Bálsamo da Mina."); renderPanel(); return; }
        if (S.hp >= effMaxHp() && S.mp >= effMaxMp()) { battleLog("Seu HP e MP já estão cheios."); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; addBag("balsamo_da_mina", -1);
        var hpBal = Math.min(AldenorCore.consumableEffectOf("balsamo_da_mina", effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += hpBal;
        var mpBal = Math.min(AldenorCore.consumableEffectOf("balsamo_da_mina", effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpBal;
        battleLog("Você usou um Bálsamo da Mina: +" + hpBal + " de HP e +" + mpBal + " de MP.");
        presentHeal(hpBal, false);
        sfx("heal"); updateHUD(); enemyTurn(); return;
      }
      if (act === "tonico" || act === "rum") {
        var bagId = act === "tonico" ? "tonico_salino" : "infusao_da_mare";
        if (bagCount(bagId) <= 0) { battleLog("Você não tem " + catalogName(bagId) + "."); renderPanel(); return; }
        if (act === "tonico" && S.mp >= effMaxMp()) { battleLog("Seu MP já está cheio."); renderPanel(); return; }
        if (act === "rum" && S.hp >= effMaxHp() && S.mp >= effMaxMp()) { battleLog("Seu HP e MP já estão cheios."); renderPanel(); return; }
        b.consumablesUsed = (b.consumablesUsed || 0) + 1; addBag(bagId, -1);
        if (act === "tonico") {
          var mpT = Math.min(AldenorCore.consumableEffectOf("tonico_salino", effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpT;
          battleLog("Você bebeu um Tônico Salino e recuperou " + mpT + " de MP.");
          presentHeal(mpT, true);
        } else {
          var hpR = Math.min(AldenorCore.consumableEffectOf("infusao_da_mare", effMaxHp(), effMaxMp()).hp, effMaxHp() - S.hp); S.hp += hpR;
          var mpR = Math.min(AldenorCore.consumableEffectOf("infusao_da_mare", effMaxHp(), effMaxMp()).mp, effMaxMp() - S.mp); S.mp += mpR;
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
        if (b.stance) { battleLog("Postura de Ferro já está ativa (DEF +" + b.stance + ") — reusar não consome MP nem turno. Defender vence no golpe pesado; Recuar, no alcance."); renderPanel(); return; } // r175 L53-4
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
      /* Fase 2 — ataque básico do Capítulo II: mesmo validador do menu; recusa sai antes de custo, RNG e turno. Aceito, cobra o MP da arma uma vez (cajado: */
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
        if (tipoAtivo === "arco" || tipoAtivo === "cajado") {
          FX.lastHeroAnimAt = fxNow(); FX.heroImpactAt = fxNow() + 250;
          spawnProjectile(elemC || (tipoAtivo === "arco" ? "flecha" : "luz"),
            battleHeroPos(), foeC === b ? battleEnemyPos()
              : { x: 352 + foeC.distance * 30, y: 150 }); }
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
    /* Checkpoint C — ponte do turno (Capítulo I simples). O Core decide ação, turno inimigo, vitória e recompensas; o cliente só apresenta eventos e */
    var coreEncounterSeq = 0;
    function coreDelegable(act, b) {
      if (!b) return false;
      if (b.chapter === 2) {
        /* Missão 05.1 fatia 2: turno Tier 2 integral no motor — grupos A-G (armas/distância, habilidades, elementos/ */
        if (["atk", "defend", "pot", "ess", "elixir", "flee", "brutal",
             "storm", "mag", "healspell", "stance", "sig", "recuar",
             "swap-weapon", "balsamo", "tonico", "rum", "incapacitado",
             "muralha", "quebra_guarda", "passo_recuado", "marca_caca",
             "cortina_fumaca", "lamina_retorno", "laco_gelo",
             "descarga_arcana", "elo_luz", "selo_aurora", "verso_calmante", "refrao_protetor", "nota_desafinada", "vaia_plateia", "piada_mortal", "hino_batalha", "balada_heroi", "encore"]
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
          potions: S.potions, potionsMaior: S.potionsMaior || 0, consumablesUsed: b.consumablesUsed || 0,
          essences: S.ess, elixirs: S.elixirs, level: S.lvl, xp: S.xp,
          gold: S.gold, talentPts: S.talentPts,
          equippedPieces: equippedCount(), pity: S.pity,
          inventory: S.inventory, obtained: S.obtained,
          fragments: S.fragments, nextItemId: S.nextItemId,
          bag: S.bag || (S.bag = {}), pendingLoot: S.pendingLoot || null,
          pendingLootQueue: S.pendingLootQueue || [],
          classId: S.player && S.player.class,
          especs: (((S.expansao || {}).jogador || {}).arvore || {}).especs ? S.expansao.jogador.arvore.especs.slice() : [],
          arvoreUso: b._arvoreUso || (b._arvoreUso = {}),
          ramosClasse: ((((S.expansao || {}).jogador || {}).arvore || {}).classe || {}).ramos ? S.expansao.jogador.arvore.classe.ramos.slice() : [],
          passivasClasse: ((((S.expansao || {}).jogador || {}).arvore || {}).classe || {}).equipadas ? S.expansao.jogador.arvore.classe.equipadas.slice() : [],
          recargas: b._recargas || (b._recargas = {}), muralha: b._muralha || null, bardo: b._bardo || (b._bardo = {}),
          respiracao: !!b._respiracao, abordagem: !!b._abordagem,
          desvioPronto: !!b._desvioPronto, concentracao: !!b._concentracao,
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
            intent: f.intent ? { type: f.intent.type, label: f.intent.label || null, extra: f.intent.extra || null, bruto: f.intent.bruto,
              status: f.intent.status || null, carga: f.intent.carga || null } : null,
            guardTurns: f.enemyGuardTurns || 0, vulneravel: !!f.vulneravel, patternStep: f.patternStep || 0,
            marca: f.marca || null, selo: f.selo || null,
            venenoAutor: f.venenoAutor || null, venenoProlongado: !!f.venenoProlongado,
            queimaduraAutor: f.queimaduraAutor || null,
            statusTickOverride: f.statusTickOverride || null,
            imuneControle: !!f.imuneControle,
            phase: f.hp <= f.maxHp / 2 ? 2 : 1,
            dodgesLeft: f.batDodgesLeft || 0, dodgeChance: f.batDodgeChance || 0
          };
        }),
        defeatedFoes: (b.defeatedFoes || []).map(function (f) {
          return { id: f._coreId || f.key, hp: 0, maxHp: f.maxHp, mp: 0, atk: f.atk,
            def: f.enemy.def, xp: f.enemy.xp, gold: f.enemy.gold, key: f.key,
            elite: !!f.elite, boss: !!f.isBoss, summon: !!f.summon };
        }),
        luaGolemVitorias: S.luaGolemVitorias || 0,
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
      var skillActs = ["brutal", "storm", "mag", "healspell", "stance", "muralha",
        "quebra_guarda", "passo_recuado", "marca_caca", "cortina_fumaca",
        "lamina_retorno", "laco_gelo", "descarga_arcana", "elo_luz", "selo_aurora", "verso_calmante", "refrao_protetor", "nota_desafinada", "vaia_plateia", "piada_mortal", "hino_batalha", "balada_heroi", "encore"];
      var action = skillActs.indexOf(act) >= 0 ? "skill"
        : { atk: "attack", defend: "defend", pot: "potion",
            potmaior: "potion_maior", ess: "essence", elixir: "elixir", flee: "flee", sig: "sig",
            recuar: "recuar", "swap-weapon": "swap-weapon",
            balsamo: "balsamo", tonico: "tonico", rum: "rum",
            incapacitado: "incapacitado" }[act];
      var rng = AldenorCore.GameRng.deserialize(S.rng);
      /* Missão 05 Fase 2: cliente -> Command -> LocalGameAdapter -> Core. Adapter persistente por encontro (cache de */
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
      if (typeof state.luaGolemVitorias === "number")
        S.luaGolemVitorias = state.luaGolemVitorias;
      var p = state.player, lvlBefore = S.lvl;
      var levels = (p.level || S.lvl) - S.lvl;
      S.hp = p.hp; S.mp = p.mp; S.potions = p.potions; S.potionsMaior = p.potionsMaior || 0;
      b.consumablesUsed = p.consumablesUsed || 0;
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
        f.statusUsados = cf.statusUsados || {}; f.recuou = !!cf.recuou; f.vulneravel = !!cf.vulneravel;
        f.marca = cf.marca || null; f.selo = cf.selo || null;
        f.venenoAutor = cf.venenoAutor || null; f.venenoProlongado = !!cf.venenoProlongado;
        f.queimaduraAutor = cf.queimaduraAutor || null;
        f.statusTickOverride = cf.statusTickOverride || null;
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
          if (!alive && f.hp <= 0) markDyingFoe(b, f, true);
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
      b.heroDefending = !!state.defending; b._muralha = p.muralha || null; b._recargas = p.recargas || {};
      b._respiracao = !!p.respiracao; b._abordagem = !!p.abordagem;
      b._desvioPronto = !!p.desvioPronto; b._concentracao = !!p.concentracao; b._bardo = p.bardo || {};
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
            heroAttackAnim(26);
            var skId = act === "sig" && signatureSkill() ? signatureSkill().id
              : act === "mag" ? "bola_de_fogo" : act;
            var wpM = typeof weaponElementStatus === "function" &&
              typeof activeWeaponItem === "function" ? weaponElementStatus(activeWeaponItem(b)) : null;
            if (SKILL_FX[skId]) { spawnSkillFx(skId, wpM && wpM.element,
              battleEnemyPos(), battleHeroPos()); sfxSkill(skId); }
            else sfx("hit");
            feedback(null, battleEnemyPos(), {
              profile: d.crit ? "critico" : SKILL_FX[skId] ? "habilidade" : "basico",
              target: b, colors: classFx });
            var deadFoe = allFoes(b).concat(b.defeatedFoes || [], b._dying || [])
              .filter(function (f) { return f._coreId === d.target && f.hp <= 0; })[0];
            if (deadFoe && typeof deathFx === "function") deathFx(deadFoe.key,
              deadFoe === b ? 240 : 352 + (deadFoe.distance || 0) * 30, 206, deadFoe);
          } else if (ev.type === "damage") {
            b.pFlash = prefReduceFlash ? 0 : 6;
            enemyAttackAnim(-18); sfx("hurt");
          } else if (ev.type === "heal" || ev.type === "consumable") {
            var hId = act === "sig" ? "cura" : act === "healspell" ? "healspell" : "item";
            spawnSkillFx(hId, null, battleHeroPos()); sfxSkill(hId); }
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
          if (b.hp <= 0 && typeof deathFx === "function") deathFx(b.key, 240, 206, b);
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
          if (d.skill && SKILL_FX[d.skill]) {
            spawnSkillFx(d.skill, d.skill==="mag" ? "fogo" : null,
              battleEnemyPos(), battleHeroPos()); sfxSkill(d.skill);
          } else sfx("hit");
        } else if (ev.type === "damage") {
          b.pFlash = prefReduceFlash ? 0 : 6;
          enemyAttackAnim(-18);
          b.pSquashT = 7; b.pSquashMax = 7;
          /* Assinatura PixelFX do golpe da Lua (só apresentação):
             olhar do Vigia no pesado, garrada nos ataques,
             impacto de chão no pesado do Golem. */
          if (b.key === "vigia_carmesim" && b.intent && b.intent.type === "heavy")
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("beam", battleEnemyPos().x, battleEnemyPos().y,
              "battle", battleHeroPos().x, battleHeroPos().y - 30);
          else if (b.key === "golem_sangue" && b.intent && b.intent.type === "heavy")
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("slam", battleHeroPos().x, 300, "battle");
          else if (b.key === "vigia_carmesim" || b.key === "golem_sangue" || b.key === "tecela_carmesim")
            (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("claw", battleHeroPos().x, battleHeroPos().y - 34, "battle");
          battleLog(b.enemy.name + " ataca: você perde " + d.dmg + " de HP." +
            (act === "defend" ? " (Defender: dano reduzido pela metade)" : ""));
          feedback(null, battleHeroPos(), {
            profile: S.hp <= 0 ? "derrota" : "inimigo", target: "hero",
            colors: ["#ff9a8a", "#E9D9B6"] });
          floatText(battleHeroPos().x, battleHeroPos().y - 46, d.dmg, "dmgHero");
          sfx("hurt");
        } else if (ev.type === "dodge") {
          battleLog("O Morcego da Cripta desviou do seu ataque! (" + d.dodgesLeft + (d.dodgesLeft===1?" esquiva restante)":" esquivas restantes)"));
          b.dodgeT = 10; floatText(battleEnemyPos().x, battleEnemyPos().y - 48, "DESVIOU!", "info");
        } else if (ev.type === "intent.prepare") {
          battleLog(b.enemy.name + " está se preparando para um golpe forte…");
        } else if (ev.type === "intent.defend") {
          battleLog(b.enemy.name + " se defende (guarda por 1 turno).");
        } else if (ev.type === "poison.applied") {
          battleLog("Você foi envenenado! 2 de dano por turno, por 3 turnos.");
        } else if (ev.type === "poison.tick") {
          battleLog("Veneno: você perde " + d.dmg + " de HP. (Veneno: " + turnosText(d.turnsLeft) + (d.turnsLeft === 1 ? " restante" : " restantes") + ")");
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
          spawnSkillFx("stance", null, battleHeroPos()); sfxSkill("stance");
        } else if (ev.type === "boss.phase") {
          if (b.key === "golem_sangue") (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("summon", 240, 206, "battle");
          battleLog(b.key === "dragon"
            ? "Malachar enfurecido (HP abaixo de 50%)!"
            : b.key === "golem_sangue"
            ? (d.phase === 3
              ? "O Golem de Sangue racha: crânio de osso — fase 3!"
              : "O Golem de Sangue se ergue com braços — fase 2!")
            : "Fase 2 do Rei: ele está mais agressivo!");
        } else if (ev.type === "intent.interrupted") {
          floatText(battleEnemyPos().x, battleEnemyPos().y - 82, "INTERROMPIDO!", "info");
        } else if (ev.type === "heal") {
          battleLog(d.skill === "healspell"
            ? "A Luz Restauradora fecha seus ferimentos: +" + d.healed + " de HP."
            : "Você bebeu uma poção e recuperou " + d.healed + " de HP.");
          presentHeal(d.healed, false); sfx("heal");
        } else if (ev.type === "consumable" && d.item === "essence") {
          battleLog("A essência restaura MP.");
          feedback("pequeno", battleHeroPos(), { noShake: true, noFlash: true, colors: ["#9FB4C7", "#E9D9B6"], count: 6, up: true });
          floatText(battleHeroPos().x, battleHeroPos().y - 42, "+" + mpEss + " MP", "info");
          sfx("heal");
        } else if (ev.type === "consumable" && d.item === "elixir") {
          battleLog("O Elixir restaura todo o seu HP e MP!");
          presentHeal(null, false);
          floatText(battleHeroPos().x, battleHeroPos().y - 42, "HP E MP CHEIOS", "info");
          sfx("heal");
        } else if (ev.type === "flee.failed") {
          battleLog("Não conseguiu fugir — o inimigo corta a saída!");
          floatText(battleHeroPos().x, battleHeroPos().y - 52, "SAÍDA CORTADA!", "info");
        } else if (ev.type === "rewards") {
          b.coreCredited = true;
          b.coreRewards = { xp: d.xp, gold: d.gold, lootLines: [], levelLines: [], dropVisuals: [] };
        } else if (ev.type === "loot") {
          if (b.key === "golem_sangue" || b.key === "vigia_carmesim" ||
              b.key === "tecela_carmesim" || b.key === "enxame_olhos") {
            /* Pilar do drop só depois da desintegração. */
            var beamWait = Math.max(0, (FX.heroImpactAt || 0) - fxNow()) + 650;
            setTimeout(function () {
              (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("lootbeam", 240, 206, "battle");
            }, prefReduceMotion ? 0 : beamWait);
          }
          if (b.coreRewards) {
            var dv = typeof dropVisualOf === "function" ? dropVisualOf(d) : null;
            if (dv) b.coreRewards.dropVisuals.push(dv);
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
      b.busy = true; b.ultimaAcaoHeroi = act === "atk" ? "attack" : act; if (b.chapter !== 2) b.patternStep = (b.patternStep || 0) + 1;
      b.turn++; b.heroAttacked = false;
      if (dead) S.hp = 0;
      updateHUD();
      b._released = false; b._releaseAt = Date.now() + (prefReduceMotion ? 250 : 1150);
      b._release = function () {
        if (b._released) return;
        b._released = true;
        if (b._releaseTimer) { clearTimeout(b._releaseTimer); b._releaseTimer = null; }
        if (S.battle !== b || S.mode !== "battle") return;
        if (dead) {
          battleTransition("derrota", (S.name || "Kael").toUpperCase() + " CAIU", "", 900);
          setTimeout(function () { if (S.battle === b) gameOver(); },
            prefReduceMotion ? 150 : 820);
          return;
        }
        decideIntent(b);
        (b.allies || []).forEach(function (f) { if (f.hp > 0) decideIntent(f); });
        b.swapped = false; b.busy = false;
        renderPanel();
      };
      b._releaseTimer = setTimeout(b._release, prefReduceMotion ? 250 : 1150);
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
        battleLog("O Morcego da Cripta desviou do seu ataque! (" + b.batDodgesLeft + (b.batDodgesLeft===1?" esquiva restante)":" esquivas restantes)"));
        b.dodgeT = 10; floatText(battleEnemyPos().x, battleEnemyPos().y - 48, "DESVIOU!", "info");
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
      if (foe === b) { b.flash = prefReduceFlash ? 0 : 6; b.spark = 6; if (opts.crit) b.critT = 10; }
      else foe.flash = prefReduceFlash ? 0 : 6;
      var posE = foe === b ? battleEnemyPos()
        : { x: 352 + foe.distance * 30, y: 150 };
      b.eSquashT = 8; b.eSquashMax = 8;
      if (opts.action === "sword" || opts.action === "brutal") b.slashT = 7;
      /* Fase 3: perfil pelo evento confirmado — acerto fatal usa o perfil de derrota (o número conserva o estilo do */
      var profileHit = foe.hp <= 0 ? "derrota"
        : opts.crit ? "critico"
        : (opts.action === "brutal" || opts.action === "storm" || opts.action === "fire")
          ? "habilidade" : "basico";
      var fxSkill = { brutal:"brutal", storm:"storm", fire:"bola_de_fogo",
        bow:"tiro_potente", staff:"bola_de_fogo" }[opts.action] ||
        (opts.statusId==="veneno" ? "golpe_furtivo" :
         opts.statusId==="atordoamento" ? "golpe_giratorio" : null);
      if (fxSkill) { spawnSkillFx(fxSkill, opts.element, posE, battleHeroPos());
        sfxSkill(fxSkill); }
      feedback(null, posE, {
        profile: profileHit, target: foe,
        colors: (opts.action === "fire" || opts.action === "storm" || opts.action === "staff")
          ? ["#ff9a3c", "#C9A66B", "#e33f2e"]
          : ["#C9A66B", "#E9D9B6"]
      });
      if (foe.hp <= 0 && typeof deathFx === "function") deathFx(foe.key || b.key, posE.x, 206, foe);
      floatText(posE.x + (FX.numbers.length % 2 ? 12 : -12), posE.y - 50, dmg,
        opts.crit ? (kind === "magic" ? "critMagic" : "crit")
          : kind === "magic" ? "dmgMagic" : "dmg");
      if (opts.crit) text += " (Crítico!)"; // rótulo acessível no registro
      if (opts.interrupted) floatText(posE.x, posE.y - 82, "INTERROMPIDO!", "info");
      battleLog(text);
      /* Fase 5: resolvidos dano e derrota imediata, o efeito entra no sobrevivente e os cadeados da carga publicada abrem com este impacto (dano resolvido */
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
              " (" + turnosText(foe.efeitos[opts.statusId]) + ").");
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
      /* Aliado derrotado no meio da luta: sai de cena sem encerrar o encontro; a seleção volta a um inimigo vivo. O */
      if (foe.hp <= 0 && foe !== b) {
        battleLog(foe.summon
          ? foe.enemy.name + " se desfez nas cinzas."
          : foe.enemy.name + " caiu! Resta " + b.enemy.name + ".");
        if (!foe.summon) { b.defeatedFoes = b.defeatedFoes || []; b.defeatedFoes.push(foe); }
        markDyingFoe(b, foe);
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
      /* --- Execução SÍNCRONA das intenções travadas, na ordem em que os inimigos entraram. O setTimeout no fim só */
      var wasDefending = b.heroDefending;
      function dealToHero(bruto, prefixo, foe, chargeFactor, isHeavy) {
        var raw = bruto;
        if (b.chapter === 2) raw = raw * enemyRawFactor(b, foe) * (chargeFactor || 1);
        else if (typeof b.ngDmgFactor === "number") raw = raw * b.ngDmgFactor;
        var d = calcDamage(raw, heroEffDef(b));
        var defendiaEste = b.heroDefending;
        if (b.heroDefending) { d = Math.max(1, Math.floor(d / 2)); b.heroDefending = false; }
        S.hp -= d; b.pFlash = prefReduceFlash ? 0 : 6;
        /* Dano direto positivo acorda congelar/dormir antes de
           qualquer novo status deste impacto. */
        if (b.chapter === 2 && d > 0 && hasStatus(b.heroStatus, "congelar_dormir")) {
          removeStatusEffect(b.heroStatus, "congelar_dormir");
          battleLog("Você acordou com o impacto.");
        }
        enemyAttackAnim(-18);
        if (foe && foe.key === "vigia_carmesim" && foe.intent && foe.intent.type === "heavy")
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("beam", battleEnemyPos().x, battleEnemyPos().y,
            "battle", battleHeroPos().x, battleHeroPos().y - 30);
        else if (foe && foe.key === "golem_sangue" && foe.intent && foe.intent.type === "heavy")
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("slam", battleHeroPos().x, 300, "battle");
        else if (foe && (foe.key === "vigia_carmesim" || foe.key === "golem_sangue" || foe.key === "tecela_carmesim"))
          (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("claw", battleHeroPos().x, battleHeroPos().y - 34, "battle");
        battleLog(prefixo + ": você perde " + d + " de HP." + (wasDefending && bruto !== null ? " (Defender: dano reduzido pela metade)" : ""));
        b.pSquashT = 7; b.pSquashMax = 7;
        feedback(null, battleHeroPos(), {
          profile: S.hp <= 0 ? "derrota" : "inimigo", target: "hero",
          colors: ["#ff9a8a", "#E9D9B6"]
        });
        floatText(battleHeroPos().x, battleHeroPos().y - 46, d, "dmgHero");
        sfx("hurt");
        /* r62 paridade: Defender contra-ataca golpe pesado/carga/ martelo, como core/combat e coop já faziam — o solo */
        if (defendiaEste && isHeavy && S.hp > 0 && foe && foe.hp > 0) {
          var cd = calcDamage(effAtk() + crnd(4), foe.enemy.def);
          foe.hp = Math.max(0, foe.hp - cd);
          if (foe === b) b.hp = foe.hp;
          battleLog("Contra-ataque da guarda: " + foeName(foe) + " perde " + cd + " de HP.");
          if (foe.hp <= 0 && typeof deathFx === "function")
            deathFx(foe.key, foe === b ? 240 : 352 + (foe.distance || 0) * 30, 206, foe);
          floatText(battleEnemyPos().x, battleEnemyPos().y - 46, cd, "dmg");
        }
        return d;
      }
      /* Fase 5: fim da fase de Kael (inclusive pulada por incapacidade) — perda periódica com o preset, piso de 1 por */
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
      /* Transição do Forjador no limiar escalado (68 no tier 0): cancela a fase inimiga corrente, desfaz o reforço */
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
        } else if (foe.chapter === 2 && it.type === "avancar") {
          if (hasStatus(foe, "lentidao")) {
            battleLog("Lentidão impede o avanço de " + foeName(foe) + ".");
          } else {
            if (foe.distance > 0) foe.distance--;
            battleLog(foeName(foe) + " avança para distância " + foe.distance +
              " (" + DISTANCE_LABELS[foe.distance] + ").");
          }
        } else if (foe.bossScript && it.type === "preparar") {
          battleLog("O Forjador Cego revira as brasas e prepara um molde.");
          b.bossStep = "invocar";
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
        } else if (foe.bossScript && it.type === "sustentar") {
          var summonAlive = (b.allies || []).some(function (f) { return f.summon && f.hp > 0; });
          battleLog(summonAlive
            ? "O Forjador Cego mantém o molde no fogo."
            : "O molde esfriou. O Forjador Cego revira as brasas de novo.");
          b.bossStep = summonAlive ? "sustentar" : "preparar";
        } else if (foe.bossScript && it.type === "erguer") {
          battleLog("O Forjador Cego ergue o martelo sobre a zona engajada.");
          b.bossStep = "martelo";
        } else if (foe.bossScript && it.type === "martelo") {
          if (foe.distance === 0) dealToHero(it.bruto, "O martelo em área acerta a zona engajada", foe, null, true);
          else battleLog("O martelo em área cai na zona engajada vazia — você estava a distância " + foe.distance + ".");
          b.bossStep = "erguer";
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
              foe, chargeFactor, true);
            if (dealtCharge > 0 && S.hp > 0 && defendiaCarga &&
                (carga.ataque.statusOnHit === "atordoamento" ||
                 carga.ataque.statusOnHit === "congelar_dormir"))
              battleLog("Postura firme: você defendeu e não foi " +
                STATUS_DEFS[carga.ataque.statusOnHit].label.toLowerCase() + ".");
            else if (dealtCharge > 0 && S.hp > 0 &&
                applyStatusEffect(b.heroStatus, carga.ataque.statusOnHit, false))
              battleLog(STATUS_DEFS[carga.ataque.statusOnHit].label +
                " em você (" + turnosText(b.heroStatus.efeitos[carga.ataque.statusOnHit]) + ").");
          }
        } else if (foe.chapter === 2 && foe.behavior === "corpo_a_corpo" &&
            foe.distance !== 0 && it.type !== "defend") {
          battleLog("Ataque de " + foeName(foe) + " fora de alcance.");
          if (foe.bossScript && b.bossPhase === 1 && it.type === "attack") b.bossStep = "sustentar";
        } else if (b.interrupted && it.type === "heavy" && b.heroAttackedFoe === foe) {
          battleLog("Você interrompeu o golpe pesado de " + foe.enemy.name + " com o Corte Brutal! Ele perde o turno.");
          b.interrupted = false;
        } else if (it.type === "prepare") {
          battleLog(foe.enemy.name + " está se preparando para um golpe forte…");
        } else if (it.type === "defend") {
          foe.enemyGuardTurns = 1;
          battleLog(foe.enemy.name + " se defende (guarda por 1 turno).");
          if (b.heroAttacked && b.heroAttackedFoe === foe && counterAttackAllowed(b, foe))
            dealToHero(it.bruto, foeName(foe) + " contra-ataca", foe);
          else {
            if (b.heroAttacked && b.heroAttackedFoe === foe && foe.chapter === 2)
              battleLog("O contra-ataque de " + foe.enemy.name + " não alcança você.");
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
              turnosText(b.heroStatus.efeitos[it.status]) + ").");
        } else if (it.type === "poison") {
          dealToHero(it.bruto, foe.enemy.name + " cospe veneno", foe);
          b.poisonTurns = 3; b.poisonDmg = 2; b.poisonFresh = true;
          battleLog("Você foi envenenado! 2 de dano por turno, por 3 turnos.");
        } else if (it.type === "heavy") {
          dealToHero(it.bruto, foe.enemy.name + " usa golpe pesado", foe, null, true);
        } else {
          dealToHero(it.bruto, foeName(foe) + " ataca", foe);
          if (foe.bossScript && b.bossPhase === 1) b.bossStep = "sustentar";
        }
        /* Quem foi recuado acompanha na mesma rodada (r61, kite): sem isso o corpo a corpo nunca alcançava o arco. Recuar continua fugindo da carga já */
        if (foe.chapter === 2 && foe.recuou &&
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
            markDyingFoe(b, foe);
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
          battleLog((b.poisonLabel || "Veneno") + ": você perde " + poisonTick + " de HP. (" + (b.poisonLabel || "Veneno") + ": " + turnosText(b.poisonTurns) + (b.poisonTurns === 1 ? " restante" : " restantes") + ")");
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
      b._releaseAt = Date.now() + (prefReduceMotion ? 250 : 1150);
      b._release = function () {
        if (b._released) return;
        b._released = true;
        if (b._releaseTimer) { clearTimeout(b._releaseTimer); b._releaseTimer = null; }
        if (S.battle !== b || S.mode !== "battle") return;
        if (dead) {
          battleTransition("derrota", (S.name || "Kael").toUpperCase() + " CAIU", "", 900);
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
      b._releaseTimer = setTimeout(b._release, prefReduceMotion ? 250 : 1150);
      renderPanel();
    }
    /* Aliado que cai sai das regras, mas fica em cena até desintegrar. */
    function markDyingFoe(b, foe, silent) {
      if (!b || !foe || foe === b) return;
      b._dying = b._dying || [];
      if (b._dying.indexOf(foe) < 0) b._dying.push(foe);
      if (!silent && !foe._deathFxDone && typeof deathFx === "function")
        deathFx(foe.key, 352 + (foe.distance || 0) * 30, 206, foe);
    }
    function checkBattleEnd() {
      var b = S.battle;
      /* Vitória: chefe roteirizado cai na hora ao zerar o HP;
         nos demais encontros, todos os inimigos precisam cair. */
      var foes = allFoes(b);
      var won = b.bossScript ? b.hp <= 0
        : foes.every(function (f) { return f.hp <= 0; });
      if (!won) return false;
      /* Sequência completa antes da conclusão: animação do ataque
         (antecipação→impacto→recuperação) + desintegração ~1s.
         O card só nasce depois; pular/aba oculta conclui na hora. */
      if (!b._endReady) {
        foes.concat(b.defeatedFoes || [], b._dying || []).forEach(function (f) {
          if (f.hp <= 0 && !f._deathFxDone && typeof deathFx === "function")
            deathFx(f.key, f === b ? 240 : 352 + (f.distance || 0) * 30, 206, f);
        });
        var nowEnd = fxNow();
        var impactEnd = Math.max(nowEnd, FX.heroImpactAt || 0);
        var animEnd = FX.lastHeroAnimAt && nowEnd - FX.lastHeroAnimAt < 2000
          ? FX.lastHeroAnimAt + 840 : nowEnd;
        var waitEnd = document.hidden ? 0
          : Math.max(animEnd, impactEnd + (prefReduceMotion ? 250 : 1000)) - nowEnd;
        if (waitEnd > 40) {
          b.busy = true;
          b._finishEnd = function () {
            if (b._endTimer) { clearTimeout(b._endTimer); b._endTimer = null; }
            b._finishEnd = null; b._endReady = true;
            if (S.battle === b) checkBattleEnd();
          };
          b._endTimer = setTimeout(function () {
            if (b._finishEnd) b._finishEnd();
          }, waitEnd);
          renderPanel();
          return true;
        }
        b._endReady = true;
      }
      var defeatPos = exploreHeroPos();
      var lvlBefore = S.lvl;
      var key = b.key;
      /* Pagamento por inimigo (invocados não pagam), creditado em
         conjunto só na vitória do encontro. */
      var paidFoes = foes.concat(b.defeatedFoes || []).filter(function (f) { return !f.summon; });
      /* Fase 5: elite paga XP ×1,5 (ouro igual); aperto vencido dentro de 42 s de escolha paga +25% de XP e ouro. */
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
          }), apertoBonus, equippedCount(), ngPlusTier());
        xp = t2.xp; gold = t2.gold;
      } else {
        // Checkpoint C5: recompensas do Capítulo I são do Core.
        var coreRewards = AldenorCore.computeRewards(
          paidFoes.map(function (f) {
            return { xp: f.enemy.xp, gold: f.enemy.gold, isBoss: !!f.isBoss };
          }),
          { level: S.lvl, equippedPieces: equippedCount(), ngPlusTier: ngPlusTier() });
        xp = coreRewards.xp;
        gold = coreRewards.gold;
      }
      var lootLinesAll = b.coreCredited && b.coreRewards
        ? b.coreRewards.lootLines.slice() : [];
      var dropVisuals = b.coreCredited && b.coreRewards
        ? (b.coreRewards.dropVisuals || []).slice() : [];
      if (!b.coreCredited) paidFoes.forEach(function (f) {
        var loot = (b.chapter === 2 && b.lootPools && b.lootPools[f.key])
          ? rollTier2Loot(f.key, f.isBoss, b.lootPools, f.elite) : rollLoot(f.isBoss);
        var dv2 = typeof dropVisualOf === "function" ? dropVisualOf(loot) : null;
        if (dv2) dropVisuals.push(dv2);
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
      var questProgFx = null; //424 progresso de missão nesta vitória
      paidFoes.forEach(function (f) {
        S.kills++;
        S.killTypes[f.key] = (S.killTypes[f.key] || 0) + 1;
        QUESTS.forEach(function (q) {
          if (S.quests[q.id] === "active" && q.type === f.key) { S.qprog[q.id]++; questProgFx = q; }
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
      if (key === "caramujo_de_bronze") { // expansão 08: recompensa idempotente por encontro
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        var colC = S.expansao.jogador.colecao;
        var encId = b.caramujoEncontroId || ("caramujo:j" + climaCampanha().janela +
          ":v" + (((colC.caramujo || {}).vitorias || 0) + 1));
        var recC = AldenorCore.caramujoRecompensa(colC, encId, gameRng("loot"),
          S.inventory.length >= 500);
        S.expansao.campanha.pistas.caramujo_trilha = true; // Sibila registra a trilha
        if (recC.item) { addBag(recC.item, 1);
          lines.push((recC.trofeu ? "Troféu do primeiro triunfo: " : "Material: ") +
            "Espiral de Bronze. Borin pode fazer dela um sinete de trilha."); }
        else if (recC.pendente)
          lines.push("Mochila cheia: a Espiral de Bronze ficou pendente e recuperável — fale com Borin.");
        else lines.push("A concha se fecha sem deixar Espiral desta vez (garantia na quinta vitória sem material).");
      }
      var espV = AldenorCore.especieDe(key); // expansão 18-23: recompensa do piloto
      if (espV) {
        if (!S.expansao) S.expansao = AldenorCore.expansaoDefaults();
        var colE = S.expansao.jogador.colecao;
        var encE = key + ":j" + (typeof climaCampanha === "function" ? climaCampanha().janela : 0) + ":v" +
          (((colE[key] || {}).vitorias || 0) + 1);
        var recE = AldenorCore.especieRecompensa(colE, key, encE,
          gameRng("loot"), S.inventory.length >= 500);
        if (recE.item) { if (typeof addBag === "function") addBag(recE.item, 1);
          else { S.bag = S.bag || {}; S.bag[recE.item] = (S.bag[recE.item] || 0) + 1; }
          lines.push((recE.trofeu ? "Troféu do primeiro triunfo: " : "Material: ") +
            espV.dropNome + ". Use-o na mochila para " + espV.usoNome + "."); }
        else if (recE.pendente)
          lines.push("Mochila cheia: " + espV.dropNome + " ficou pendente e recuperável.");
        else lines.push("Sem " + espV.dropNome + " desta vez (garantia na quinta vitória sem material).");
      }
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
        if (questProgFx) heroFx("#A8C686", false, //424 progresso/pronta
          questProgFx.name + " " + Math.min(S.qprog[questProgFx.id], questProgFx.target) +
          "/" + questProgFx.target + (S.qprog[questProgFx.id] >= questProgFx.target ? " ✓" : ""));
        if (lvlAfter > lvlBefore) {
          var lvlPos = exploreHeroPos();
          feedback(null, lvlPos, { profile: "nivel", target: "exploreHero",
            colors: ["#C9A66B", "#93A478", "#E9D9B6"], space: "explore" });
          if (typeof celebrateFx === "function")
            celebrateFx(lvlPos.x, lvlPos.y + 8, "explore", "#F2C063", true);
          floatText(lvlPos.x, lvlPos.y - 16, "NÍVEL " + lvlAfter + "!", "level", "explore");
        }
      };
      /* Derrota terminal: a arena fica um instante (hit-stop + janela do shake) para o impacto ser visto antes da apresentação de encerramento; estado, */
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
      if (wasKey !== "dragon") {
        var lvlFrom = b.lvlStart || lvlBefore;
        postBattleCard = {
          xp: xp, gold: gold,
          drops: dropVisuals.concat(lines.slice(1)), // sprite+raridade, depois detalhe em texto
          lvlFrom: lvlFrom, lvlTo: S.lvl,
          pctFrom: Math.min(100, Math.round(((b.xpStart || 0) / (lvlFrom * 25)) * 100)),
          pctTo: Math.min(100, Math.round((S.xp / xpNeed()) * 100))
        };
      }
      /* r183: onda da vigília vencida paga fragmento e avança. */
      if (typeof b.vigiliaOnda === "number" && S.luaVigilia) {
        var vgOnda = AldenorCore.vigiliaOndaOf(b.vigiliaOnda);
        if (vgOnda) { S.fragments = (S.fragments || 0) + vgOnda.fragmentos;
          S.luaVigilia.onda = b.vigiliaOnda + 1;
          if (S.luaVigilia.onda >= 2) { S.luaVigilia.feitas = (S.luaVigilia.feitas || 0) + 1;
            if (!S.luaTalisma) { S.luaTalisma = true; ensureLootState();
              S.inventory.push({ id: S.nextItemId++, slot: "amuleto", rarity: 2, level: S.lvl,
                name: "Talismã da Vigília", atk: 0, def: 0, hp: 0, mp: 0, talismaVigilia: true });
              lines.push("Eldrin entrega o Talismã da Vigília: sem bônus de atributos — ele avisa a Lua um entardecer antes."); } }
          if (postBattleCard && vgOnda.fragmentos > 0) postBattleCard.drops.unshift(typeof dropVisualOf === "function" ? dropVisualOf({ fragment: true, rarity: 2 }) : "✦ Fragmento do Amanhecer");
          lines.push("Vigília: onda " + (b.vigiliaOnda + 1) + "/2 guardada — +" + vgOnda.fragmentos + " Fragmento do Amanhecer."); }
      }
      var arenaInfo = b.arena || null;
      S.battle = null; S.grace = 4;
      updateHUD();
      if (arenaInfo) { // r201/r204: recorde, teto de fragmentos, memória
        var egA = ensureEndgame();
        var recAntes = egA.arena[arenaInfo.eco];
        var recomp = AldenorCore.arenaRecompensaOf(recAntes);
        S.endgame = AldenorCore.registrarEcoOf(egA, arenaInfo.eco, b.turn || 1);
        S.fragments = (S.fragments || 0) + recomp.fragmentos;
        S.endgame.ecoArma = true; // r205 overlay cosmético destravado
        var mem = AldenorCore.memoriaBatalhaOf({ turnos: b.turn || 1,
          danoCausado: arenaInfo.hpFoe || 0,
          danoRecebido: Math.max(0, (arenaInfo.hpInicio || S.hp) - S.hp) });
        if (postBattleCard && recomp.fragmentos > 0) postBattleCard.drops.unshift(typeof dropVisualOf === "function" ? dropVisualOf({ fragment: true, rarity: 2 }) : "✦ Fragmento do Amanhecer");
        lines.push("Arena: +" + recomp.fragmentos + (recomp.fragmentos===1?" Fragmento (teto da Arena). ":" Fragmentos (teto da Arena). ") + mem.texto + ".");
        if (arenaInfo.duplo && arenaInfo.duplo.etapa === 1) {
          var respiro = Math.round(effMaxHp() * 0.25);
          S.hp = Math.min(effMaxHp(), S.hp + respiro);
          S.mode = "explore";
          S.msg = lines.join(" ") + " Respiro do eco duplo: +" + respiro +
            " HP. O segundo eco aguarda no Diário (fugir dele mantém este registro).";
          S.endgame.duploPendente = { etapa: 2, eco2: arenaInfo.duplo.eco2, mutador2: arenaInfo.duplo.mutador2, turnos1: b.turn || 1 }; renderPanel(); tryAutosave(); return true;
        }
        if (arenaInfo.duplo && arenaInfo.duplo.etapa === 2) {
          S.endgame.duplo.vitorias++;
          var tt = (arenaInfo.duplo.turnos1 || 0) + (b.turn || 1);
          if (!S.endgame.duplo.melhorTurnos || tt < S.endgame.duplo.melhorTurnos)
            S.endgame.duplo.melhorTurnos = tt;
          lines.push("Eco duplo vencido em " + tt + " turnos totais. Título: Eco de Aldenor.");
        }
        S.mode = "explore"; S.msg = lines.join(" "); renderPanel(); tryAutosave(); return true;
      }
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
        S.msg = postBattleCard ? "" : lines.join(" ");
        renderPanel();
      }
      tryAutosave();
      return true;
    }
    function rnd(n) { return Math.floor(gameRng("combat") * n); }

    function gameOver() {
      try { ensureEndgame().derrotas++; } catch (e) {}
      S.battle = null; S.mode = "end"; juiceExitBattle();
      sfx("lose");
      showEnd("derrota", (S.name || "Kael").toUpperCase() + " CAIU…",
        "Os monstros vencem desta vez — mas Pedraverde ainda acredita em você. Renasça na vila, descanse com a Mira e tente de novo. (Você perde " + Math.min(10, S.gold) + " de ouro.)");
    }
    function victory(extra) {
      (typeof guiaObs === "function" ? guiaObs : function () {})("vitoria_batalha"); // expansão 06
      if (typeof climaCampanha === "function") AldenorCore.climaDescongelar(climaCampanha()); // expansão 07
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
    /* r91 (L7-1): conclusão do Capítulo II — mesma tela do Cap. I,
       resumo da jornada e CTA NG+ (antes só card no diálogo). */
    var endCap2 = { coop: false, confirm: false, tier: 0 };
    function showEndCap2(opts) {
      opts = opts || {};
      endCap2 = { coop: !!opts.coop, confirm: false,
        tier: typeof opts.tier === "number" ? opts.tier : ngPlusTier() };
      var destino = endCap2.tier + 1;
      var blockers = opts.blockers || (opts.coop ? [] : ngPlusPendingBlockers());
      document.getElementById("endKicker").textContent =
        "CAPÍTULO II — OS FRAGMENTOS DO AMANHECER: CONCLUÍDO";
      document.getElementById("endTitle").textContent = "Dois de três";
      var note = opts.pending
        ? " Bálsamo da Mina guardado com Eldrin — resgate falando com ele." : "";
      var ngNote = endCap2.tier >= NGPLUS_MAX_TIER
        ? " Tier máximo do novo jogo+ alcançado."
        : " O Novo Jogo+ mantém nível e equipamentos; monstros ficam mais fortes (HP ×" +
          String(ngPlusHpFactor(destino)).replace(".", ",") + ", dano ×" +
          String(ngPlusDmgFactor(destino)).replace(".", ",") +
          ") e pagam +25% de XP e ouro.";
      document.getElementById("endText").textContent =
        "A Rainha caiu, as forjas se calaram e os dois Fragmentos repousam sobre a mesa de Eldrin. " +
        "Seus veios formam um círculo — com um trecho vazio. " + FECHAMENTO_HOOK + note + ngNote +
        (blockers.length ? " " + blockers.join(" ") : "");
      var btnEndEl = document.getElementById("btnEnd");
      btnEndEl.hidden = endCap2.tier >= NGPLUS_MAX_TIER;
      btnEndEl.disabled = blockers.length > 0 || !!opts.pending;
      btnEndEl.textContent = "Novo jogo+ — tier " + destino;
      var btnCont = document.getElementById("btnContinue");
      btnCont.hidden = false;
      btnCont.textContent = "Continuar explorando";
      var es = document.getElementById("endScreen");
      es.hidden = false;
      /* r106 (L14-4): foco entra no diálogo de fim (derrota/vitória). */
      try { btnCont.focus({ preventScroll: true }); } catch (e) {} es.dataset.kind = "cap2"; // leva182 kind inexistente corrigido
      anunciar("Capítulo II concluído. " + document.getElementById("endText").textContent);
      try {
        var art = document.getElementById("endArt");
        if (art && art.getContext) {
          var g = art.getContext("2d");
          g.imageSmoothingEnabled = false;
          g.fillStyle = "#241C22"; g.fillRect(0, 0, 240, 160);
          g.fillStyle = "#2E2A33"; g.fillRect(0, 104, 240, 56);
          g.fillStyle = "#5A4232"; g.fillRect(58, 92, 124, 10);
          g.fillStyle = "#463325"; g.fillRect(66, 102, 8, 34); g.fillRect(166, 102, 8, 34);
          // círculo de veios: 2/3 aceso (bronze), 1/3 vazio (cinza)
          for (var ci = 0; ci < 36; ci++) {
            var ang = ci / 36 * Math.PI * 2;
            g.fillStyle = ci < 24 ? "#C9A66B" : "#4A4A52";
            g.fillRect(Math.round(120 + Math.cos(ang) * 42), Math.round(58 + Math.sin(ang) * 30), 3, 3);
          }
          g.fillStyle = "#7FB2C9"; g.fillRect(88, 80, 10, 12); // Fragmento da Maré
          g.fillStyle = "#D98A4A"; g.fillRect(142, 80, 10, 12); // Fragmento da Brasa
          g.fillStyle = "#E9D9B6"; g.fillRect(91, 77, 4, 4); g.fillRect(145, 77, 4, 4);
          var hsCap2 = heroSprite("atk", KNIGHT_ATK, "side");
          drawSpriteCtx(g, hsCap2.map, hsCap2.pal, 24, 78, 4, false);
        }
        var st = opts.stats || {
          lvl: S.lvl, classe: classById(S.player && S.player.class).name,
          kills: S.kills, conjunto: equippedCount(),
          regioes: Object.keys(S.visitedMaps || {}).length,
          gold: S.gold, ciclo: endCap2.tier };
        document.getElementById("endStats").innerHTML =
          '<div class="stat-card"><span class="k">Nível · Classe</span><span class="v">' + st.lvl + ' · ' + st.classe + '</span></div>' +
          '<div class="stat-card"><span class="k">Monstros derrotados</span><span class="v">' + st.kills + '</span></div>' +
          '<div class="stat-card"><span class="k">Conjunto Amanhecer</span><span class="v">' + st.conjunto + '/8</span></div>' +
          '<div class="stat-card"><span class="k">Regiões visitadas</span><span class="v">' + (st.regioes == null ? '—' : st.regioes + '/5') + '</span></div>' +
          '<div class="stat-card"><span class="k">Ouro</span><span class="v">' + st.gold + '</span></div>' +
          '<div class="stat-card"><span class="k">Ciclo</span><span class="v">' + (st.ciclo ? "NG+" + st.ciclo : "Original") + '</span></div>';
      } catch (e) {}
      document.getElementById("panel").style.display = "none";
      document.getElementById("controls").style.display = "none";
      try { btnCont.focus(); } catch (e) {}
    }
    function showEnd(kind, title, text) {
      document.getElementById("endKicker").textContent = kind === "vitoria"
        ? "CAPÍTULO I — A LÂMINA DO AMANHECER: CONCLUÍDO" : "DERROTA";
      document.getElementById("endTitle").textContent = title;
      document.getElementById("endText").textContent = text;
      var btnEndEl = document.getElementById("btnEnd");
      btnEndEl.textContent = "RENASCER NA VILA";
      btnEndEl.disabled = false;
      btnEndEl.hidden = kind === "vitoria"; // NG+ é no menu, após o Capítulo II
      var btnCont = document.getElementById("btnContinue");
      btnCont.hidden = kind !== "vitoria";
      btnCont.textContent = "CONTINUAR — VOLTAR A PEDRAVERDE";
      var es = document.getElementById("endScreen");
      es.hidden = false;
      es.dataset.kind = kind;
      // leva182 G5: foco de entrada + anúncio do resultado
      try { (kind === "vitoria" ? btnCont : btnEndEl).focus({ preventScroll: true }); } catch (e) {}
      anunciar(title + ". " + text);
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

