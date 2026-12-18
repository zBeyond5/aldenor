    /* ---------- Batalha (3.0 — Etapa 1b) ---------- */
    /* RNG de combate separado do RNG visual: um gerador próprio (LCG com
       estado independente) decide dano, fuga, esquiva e padrões inimigos.
       Partículas e animações usam Math.random e nunca alteram o combate.
       Dano, MP, XP e ouro são calculados de forma síncrona na ação — nunca
       dentro de callbacks de animação (setTimeout só move sprites). */
    var combatSeed = ((Date.now() ^ 0x9e3779b9) >>> 0) || 123456789;
    function combatRandom() {
      combatSeed = (Math.imul(combatSeed, 1664525) + 1013904223) >>> 0;
      return combatSeed / 4294967296;
    }
    function crnd(n) { return Math.floor(combatRandom() * n); }
    /* Fórmula central e ÚNICA de dano: dmg = max(1, round(bruto * 8/(8+DEF))) */
    function calcDamage(bruto, defAlvo) {
      // Checkpoint C1: autoridade do dano é o Core (core/rules.js).
      return AldenorCore.damage(bruto, defAlvo);
    }
    function heroEffDef(b) {
      var d = effDef() + ((b && b.stance) || 0);
      if (b && b.chapter === 2 && hasStatus(b.heroStatus, "quebrar")) d -= 2;
      return Math.max(0, d);
    }
    /* ============================================================
       CAPÍTULO II — FASE 2: COMBATE A DISTÂNCIA
       O roteamento é pelo capítulo DO ENCONTRO: encontros do
       Capítulo I seguem inicialização, menu e resolvedor legados,
       byte a byte no comportamento (distância 0 implícita). Nos do
       Capítulo II, cada instância tem distance 0/1/2 própria, a
       intenção é publicada antes da escolha e o MESMO validador
       monta o menu e aceita a ação. Distância, arma ativa e troca
       são estado do encontro — fora do payload v4.
       ============================================================ */
    function tier2ById(id) {
      for (var i = 0; i < ENEMIES_TIER2.length; i++)
        if (ENEMIES_TIER2[i].id === id) return ENEMIES_TIER2[i];
      return null;
    }
    /* Silhuetas provisórias dos Tier 2 até a arte das regiões
       (Fases 3/4): reutilizam sprites existentes, sem inventar
       encontro novo no mapa. */
    var TIER2_SPRITES = {
      saqueador_da_costa: function () { return GOBLIN; },
      batedor_alado: function () { return BAT; },
      brutamontes_da_mina: function () { return GOLEM; },
      conjurador_da_costa: function () { return SKELETON; },
      guardiao_da_mina: function () { return KING; },
      harpia_da_costa: function () { return HARPIA; },
      brigao_do_naufragio: function () { return BRIGAO; },
      arqueiro_renegado: function () { return ARQUEIRO; },
      caranguejo_blindado: function () { return CARANGUEJO; },
      afogado: function () { return AFOGADO; },
      harpia_rainha: function () { return RAINHA; },
      sentinela_do_farol: function () { return SENTINELA_FAROL; },
      enguia_de_vidro: function () { return ENGUIA_VIDRO; },
      golem_de_cinza: function () { return GOLEM_CINZA; },
      salamandra_de_brasa: function () { return SALAMANDRA; },
      cultista_da_forja: function () { return CULTISTA; },
      morcego_de_fumaca: function () { return MORCEGO_FUMACA; },
      capataz_possuido: function () { return CAPATAZ; },
      mineira_afogada: function () { return MINEIRA_AFOGADA; },
      verme_de_brasa: function () { return VERME_BRASA; },
      forjador_cego: function () { return FORJADOR; }
    };
    var TIER2_PALS = {
      brigao_do_naufragio: COSTA_PALS.brigao,
      caranguejo_blindado: COSTA_PALS.caranguejo,
      afogado: COSTA_PALS.afogado,
      harpia_rainha: COSTA_PALS.rainha,
      sentinela_do_farol: COSTA_PALS.sentinela,
      enguia_de_vidro: COSTA_PALS.enguia,
      golem_de_cinza: MINAS_PALS.golem_de_cinza,
      salamandra_de_brasa: MINAS_PALS.salamandra_de_brasa,
      cultista_da_forja: MINAS_PALS.cultista_da_forja,
      morcego_de_fumaca: MINAS_PALS.morcego_de_fumaca,
      capataz_possuido: MINAS_PALS.capataz_possuido,
      mineira_afogada: COSTA_PALS.mineira,
      verme_de_brasa: COSTA_PALS.verme,
      forjador_cego: MINAS_PALS.forjador_cego
    };
    /* Alvos do encontro: o inimigo principal é a própria batalha;
       aliados (dupla da sala 05, golem invocado) são instâncias com
       distância/intenção próprias, na ordem em que entraram. */
    function allFoes(b) { return [b].concat(b.allies || []); }
    function targetFoe(b) {
      var foes = allFoes(b), t = foes[b.targetIdx || 0];
      if (t && t.hp > 0) return t;
      for (var i = 0; i < foes.length; i++) if (foes[i].hp > 0) return foes[i];
      return b;
    }
    function activeWeaponItem(b) {
      if (!b || b.activeWeaponId === null || b.activeWeaponId === undefined) return null;
      return findItem(b.activeWeaponId);
    }
    function activeWeaponType(b) {
      var it = activeWeaponItem(b);
      return it ? itemWeaponType(it) : null;
    }
    function allowedWeaponTypes() {
      return ceremonyDone()
        ? classById(S.player && S.player.class).weapons
        : ["espada", "arco", "adaga", "cajado", "maca"];
    }
    /* Arma ativa inicial: a equipada, se o tipo for permitido para
       a classe; incompatível ou ausente = slot de combate vazio. */
    function initialActiveWeaponId() {
      var it = equippedItemForSlot("espada");
      if (!it) return null;
      return allowedWeaponTypes().indexOf(itemWeaponType(it)) >= 0 ? it.id : null;
    }
    /* Candidata da troca do Patrulheiro: a melhor instância própria
       do outro tipo (arco ↔ adaga; slot vazio prefere o arco).
       Empate de ATK: a primeira na ordem da mochila. */
    function swapCandidate(b) {
      var activeType = activeWeaponType(b);
      var wanted = activeType === "arco" ? ["adaga"]
        : activeType === "adaga" ? ["arco"] : ["arco", "adaga"];
      for (var w = 0; w < wanted.length; w++) {
        var best = null;
        S.inventory.forEach(function (it) {
          if (!it || it.slot !== "espada" || itemWeaponType(it) !== wanted[w]) return;
          if (b && it.id === b.activeWeaponId) return;
          if (!best || (it.atk || 0) > (best.atk || 0)) best = it;
        });
        if (best) return best;
      }
      return null;
    }
    /* Validador único (menu + execução), na ordem da especificação.
       Recusa não altera HP, MP, RNG, turno, troca, distância nem
       intenção — quem chama só mostra o motivo. */
    function basicAttackError(b, foe) {
      foe = foe || b;
      if (!foe || foe.hp <= 0) return "Escolha um inimigo vivo.";
      var type = activeWeaponType(b);
      if (!type || allowedWeaponTypes().indexOf(type) < 0)
        return "Equipe uma arma permitida para atacar.";
      if (!rangeAllows(WEAPON_RANGES[type].range, foe.distance))
        return "Alvo fora do alcance da arma equipada.";
      if (S.mp < WEAPON_RANGES[type].mpCost)
        return "O ataque básico do cajado exige 2 MP.";
      return null;
    }
    function recuarError(b, foe) {
      foe = foe || b;
      if (!foe || foe.hp <= 0) return "Escolha um inimigo vivo.";
      return foe.distance === 0 ? null : "Só é possível recuar de um inimigo engajado.";
    }
    function swapError(b) {
      if (!S.player || S.player.class !== "patrulheiro" || !ceremonyDone())
        return "A troca em batalha é exclusiva do Patrulheiro.";
      if (b.swapped) return "Você já trocou de arma neste turno.";
      var cand = swapCandidate(b);
      if (!cand) return "Esta arma não está disponível.";
      if (cand.id === b.activeWeaponId) return "Esta arma já está equipada.";
      return null;
    }
    /* Contra-ataque (ponto nativo: inimigo em guarda): no Capítulo
       II só com espada/adaga ativa, agressor vivo e engajado (0),
       antes de qualquer RNG ou efeito. Capítulo I: como sempre. */
    function counterAttackAllowed(b, foe) {
      if (!b || b.chapter !== 2) return true;
      foe = foe || b;
      var type = activeWeaponType(b);
      return S.hp > 0 && foe.hp > 0 && foe.distance === 0 &&
        !!type && WEAPON_RANGES[type].counter === true;
    }
    /* Fase 5: nome de exibição (elite), DEF efetiva com quebrar e
       fatores compostos no raw antes da fórmula — enfraquecer do
       autor, preset no dano inimigo contra Kael e elemento no
       receptor. Nada multiplica o dano já arredondado. */
    function foeName(foe) {
      return foe.enemy.name + (foe.elite ? " · Elite" : "");
    }
    function foeDef(foe) {
      var d = foe.enemy.def || 0;
      if (foe.chapter === 2 && hasStatus(foe, "quebrar")) d -= 2;
      return Math.max(0, d);
    }
    function heroRawFactor(b) {
      return b && b.chapter === 2 && hasStatus(b.heroStatus, "enfraquecer") ? 0.75 : 1;
    }
    function enemyRawFactor(b, foe) {
      var f = b && b.chapter === 2 && b.desafio ? b.desafio.factor : 1;
      /* Fase 7: fator de dano do NG+ uma vez no raw, junto dos
         demais fatores, antes da fórmula com DEF. */
      if (b && typeof b.ngDmgFactor === "number") f *= b.ngDmgFactor;
      if (foe && foe.chapter === 2 && hasStatus(foe, "enfraquecer")) f *= 0.75;
      return f;
    }
    /* Dano de impacto de Kael no Capítulo II: imunidade resolve 0
       antes do piso; nos demais casos o fator elemental compõe o
       raw e a fórmula nativa aplica a DEF (quebrar incluso).
       Couraça de chefe (correção pós-Fase 7): habilidade contra
       chefe Tier 2 compõe ×0,6 no raw — assinatura, Bola de Fogo,
       Corte Brutal e Tempestade Arcana. O spam de assinatura
       derrubava o Forjador em 5–9 ações; com a couraça ele fica
       na faixa de 8–12 sem tocar no dano contra inimigos comuns.
       O Tiro Potente perfura a couraça (fator 1): é a assinatura
       de precisão do Patrulheiro e já paga o Recuar para atirar.
       O básico nunca é atenuado. */
    var BOSS_ABILITY_FACTOR = 0.6;
    function heroImpactDamage(foe, raw, element, halfDef, abilityFactor) {
      var factor = elementFactor(element, foe.enemy);
      if (factor === 0) return 0;
      var def = foeDef(foe);
      if (halfDef) def = Math.floor(def / 2);
      var couraca = foe.isBoss && foe.chapter === 2 && abilityFactor ? abilityFactor : 1;
      return heroDamage(raw * factor * couraca, def);
    }
    function elementNote(element, foe) {
      if (!element) return "";
      var factor = elementFactor(element, foe.enemy);
      if (factor === 0) return " (" + ELEMENT_LABELS[element].toLowerCase() + ": imune!)";
      if (factor === 2) return " (" + ELEMENT_LABELS[element].toLowerCase() + ": fraqueza ×2)";
      if (factor === 0.5) return " (" + ELEMENT_LABELS[element].toLowerCase() + ": resistido ×0,5)";
      if (factor === 0.85) return " (" + ELEMENT_LABELS[element].toLowerCase() + ": resistido ×0,85)";
      return " (" + ELEMENT_LABELS[element].toLowerCase() + ": sem efeito elemental)";
    }
    /* Assinatura da classe (nível 4, tabela SKILLS). A Bola de Fogo
       do Mago é a ação nativa "mag" — no Capítulo II ela ganha
       elemento fogo e queimadura; as demais ganham botão próprio. */
    function signatureSkill() {
      if (!AldenorCore.classeAtivaOf(S) || !S.player || S.player.class === "mago") return null; // leva170 A1
      var id = CLASS_CEREMONY[S.player.class].signature;
      for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i];
      return null;
    }
    function signatureError(b, foe) {
      var sk = signatureSkill();
      if (!sk) return "Assinatura indisponível.";
      if (S.lvl < sk.unlockLevel)
        return sk.name + " desbloqueia no nível " + sk.unlockLevel + ".";
      if (S.mp < sk.cost.mp) return "MP insuficiente para " + sk.name + " (custa " + sk.cost.mp + ").";
      var type = activeWeaponType(b);
      if (sk.id === "golpe_giratorio") {
        if (type !== "espada") return "Golpe Giratório exige espada ativa.";
        var anyEngaged = allFoes(b).some(function (f) { return f.hp > 0 && f.distance === 0; });
        if (!anyEngaged) return "Golpe Giratório só atinge inimigos engajados (distância 0).";
      } else if (sk.id === "tiro_potente") {
        if (type !== "arco") return "Tiro Potente exige arco ativo.";
        if (!rangeAllows(sk.range, foe.distance)) return "Alvo fora do alcance do Tiro Potente (1–2).";
      } else if (sk.id === "golpe_furtivo") {
        if (type !== "adaga") return "Golpe Furtivo exige adaga ativa.";
        if (!rangeAllows(sk.range, foe.distance)) return "Golpe Furtivo só atinge inimigo engajado (distância 0).";
      } else if (sk.id === "cura") {
        if (S.hp >= effMaxHp()) return "Seu HP já está cheio.";
      }
      return null;
    }
    function apertoClockText(b) {
      var seg = Math.floor(b.aperto.tempoMs / 1000);
      return seg <= 42
        ? "Aperto: " + seg + "s/42s de escolha · +25% XP/ouro se vencer"
        : "Aperto: prazo de 42s vencido, sem bônus";
    }
    function distanceText(b) {
      return b.distance + " · " + DISTANCE_LABELS[b.distance];
    }
    function weaponPanelText(b) {
      var it = activeWeaponItem(b);
      if (!it) return "Sem arma equipada";
      var type = itemWeaponType(it), wr = WEAPON_RANGES[type];
      var txt = it.name + " · " + WEAPON_TYPE_LABELS[type] +
        " · alcance " + wr.range[0] + "–" + wr.range[1];
      if (wr.mpCost) txt += " · " + wr.mpCost + " MP por ataque";
      return txt;
    }
    /* Intenção inimiga: decidida ANTES da escolha do jogador e travada.
       O rolo bruto é sorteado na decisão e guardado — a intenção não muda
       depois que o jogador age, salvo interrupção explícita (Corte Brutal
       contra golpe pesado). O dano estimado usa a DEF atual do herói. */
    /* Roteiro do Forjador Cego: intenções publicadas da especificação.
       Fase 1 preparar→invocar→atacar→sustentar (um golem por vez);
       a 68 HP ou menos a fase 2 alterna erguer/martelo em área na
       zona engajada. Distância acima de 0 publica Avançar com
       prioridade, sem consumir a etapa da fila. Todos os golpes do
       roteiro são ataque básico (ATK + rolagem), sem atordoamento. */
    function decideBossIntent(b) {
      // Missão 05: roteiro do Forjador decidido pelo Core.
      var d = AldenorCore.decideScriptedBossIntentOf(
        { atk: b.atk, distance: b.distance, bossPhase: b.bossPhase, bossStep: b.bossStep },
        { next: function () { return combatRandom(); } });
      var meta = {
        avancar: ["Avançar 1 passo", "Ele gasta o turno avançando — não ataca neste turno."],
        martelo: ["Martelo em área · Engajado (0). Recue para evitar.", "Zona de impacto: só a distância 0. A 1 ou 2, o martelo erra."],
        erguer: ["Ergue o martelo. Próximo impacto na zona engajada.", "Erguer gasta a ação dele, sem dano."],
        preparar: ["Revira as brasas. Vai moldar um golem.", "Preparar a invocação, sem dano."],
        invocar: ["Abre o molde. Golem a 2.", "Um Golem de Cinza entra a distância 2 e só age na próxima escolha."],
        attack: ["Golpe de forja · Engajado.", "Recuar deste alvo consome o golpe fora de alcance."],
        sustentar: ["Mantém o molde no fogo.", "Sustenta a forja enquanto o golem existir, sem dano nesta ação."]
      }[d.type];
      b.intent = { type: d.type, label: meta[0], bruto: d.bruto, extra: meta[1] };
    }
    function decideIntent(b) {
      var key = b.key;
      var step = b.patternStep || 0;
      /* Capítulo II (Fase 2): a intenção nasce da distância e do
         comportamento da instância e fica travada até a resolução
         — troca, recuo e recusas reutilizam a mesma intenção. */
      if (b.chapter === 2) {
        if (b.bossScript) { decideBossIntent(b); return; }
        // Missão 05: intenção Tier 2 decidida pelo Core; o cliente
        // só apresenta label/extra e monta o estado da carga.
        var round = S.battle ? S.battle.turn : 1;
        var d = AldenorCore.decideTier2IntentOf(
          { atk: b.atk, behavior: b.behavior, distance: b.distance,
            basicOnly: b.basicOnly, patternStep: step,
            chargeIdx: b.chargeIdx || 0, enemy: b.enemy },
          round, { next: function () { return combatRandom(); } });
        b.chargeIdx = d.chargeIdx;
        if (d.type === "avancar") {
          b.intent = { type: "avancar", label: "Avançar para " + (b.distance - 1),
            bruto: null, extra: "Ele gasta o turno avançando — não ataca neste turno." };
        } else if (d.type === "carga") {
          var seq = S.battle ? (S.battle.intentSeq = (S.battle.intentSeq || 0) + 1) : 1;
          b.intent = { type: "carga", label: "Vai usar " + d.charge.name,
            bruto: d.bruto,
            extra: (d.affinity ? ELEMENT_LABELS[d.affinity] : "Neutro") +
              " · cadeados " + chargeLockText(d.charge) +
              " — abra todos p/ interromper (cada um enfraquece); acerto: " +
              STATUS_DEFS[d.charge.statusOnHit].label.toLowerCase() + ".",
            carga: { idIntencao: "intencao-" + seq, idAlvo: b.instanceId || b.key,
              nomeAtaque: d.charge.name, total: d.charge.locks.length,
              restante: d.charge.locks.length, estado: "Preparando",
              ataque: d.charge, abertos: {} } };
        } else if (d.type === "status") {
          var statusLabel = { sangramento: "Vai causar sangramento", queimadura: "Vai causar queimadura",
            lentidao: "Vai causar lentidão", atordoamento: "Vai atordoar" }[d.status] || "Vai atacar";
          var statusExtra = d.status === "lentidao"
            ? "Lentidão: seu ataque básico perde 2 de bruto enquanto durar (2 turnos)."
            : d.status === "atordoamento"
            ? "Atordoamento: se acertar, você perde suas ações por 2 turnos."
            : d.status === "queimadura"
            ? "Queimadura: 4 de dano no fim da sua fase, por 2 turnos."
            : "Sangramento: 3 de dano no fim da sua fase, por 3 turnos.";
          b.intent = { type: "status", status: d.status, label: statusLabel,
            bruto: d.bruto, extra: statusExtra };
        } else if (d.type === "defend") {
          b.intent = { type: "defend", label: "Vai se defender", bruto: d.bruto,
            extra: "Se você atacar engajado com espada ou adaga, ele contra-ataca; a guarda dele reduz o próximo dano." };
        } else if (b.behavior === "conjurador") {
          b.intent = { type: "attack", label: "Vai conjurar", bruto: d.bruto,
            extra: "Conjuração à distância: a distância dele não muda." };
        } else if (b.behavior === "a_distancia") {
          b.intent = { type: "attack", label: "Vai atacar à distância", bruto: d.bruto,
            extra: b.distance === 0 ? "Acompanha se você recuar deste inimigo." : "" };
        } else {
          b.intent = { type: "attack", label: "Vai atacar", bruto: d.bruto, extra: "" };
        }
        return;
      }
      var phase2 = (key === "king" || key === "dragon") && b.hp <= b.maxHp / 2;
      // Missão 04: intenção dos chefes Cap I é decidida pelo Core.
      // O Golem de Sangue entra no mesmo caminho: 3 fases por HP.
      if ((key === "king" || key === "dragon" || key === "golem_sangue") &&
          typeof AldenorCore !== "undefined" && AldenorCore.decideBossIntent) {
        ensureRng();
        var coreRng = AldenorCore.GameRng.deserialize(S.rng);
        var ci = AldenorCore.decideBossIntent(
          { key: key, atk: b.atk, hp: b.hp, maxHp: b.maxHp, patternStep: step }, coreRng);
        S.rng = coreRng.serialize();
        var labels = { attack: "Vai atacar", heavy: "Vai usar golpe pesado", defend: "Vai se defender" };
        var extras = {
          golem_sangue: ci.phase === 1
            ? "Fase 1 — massa espinhenta: lenta e defensiva. Boss opcional da Lua: a fuga é permitida."
            : ci.phase === 2
            ? "Fase 2 — braços de sangue: garra pesada telegrafada. A fuga continua permitida."
            : "Fase 3 — crânio de osso: pressão máxima. Fuja se precisar — é permitido.",
          king: ci.phase === 2
            ? (ci.type === "heavy" ? "Fase 2 do Rei: golpe telegrafado — defenda ou interrompa com Corte Brutal." : "Fase 2: o Rei está mais agressivo.")
            : (ci.type === "defend" ? "Se você atacar, ele contra-ataca; a guarda dele reduz o próximo dano." : ""),
          dragon: ci.phase === 2
            ? (ci.type === "heavy" ? "Malachar enfurecido (HP abaixo de 50%): defenda ou interrompa com Corte Brutal." : "Malachar enfurecido (HP abaixo de 50%).")
            : (ci.type === "heavy" ? "Golpe telegrafado: defenda ou interrompa com Corte Brutal." : "")
        };
        b.intent = { type: ci.type, label: labels[ci.type], bruto: ci.bruto, extra: extras[key] };
        return;
      }
      var it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
      if (key === "slime") {
        it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
      } else if (key === "goblin") {
        var oport = S.hp <= effMaxHp() * 0.3;
        it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3) + (oport ? 2 : 0), extra: oport ? "Oportunista: você está ferido, ele bate mais forte." : "Oportunista: ataca sem hesitar." };
      } else if (key === "wolf") {
        if (step % 2 === 0) it = { type: "prepare", label: "Está se preparando para um golpe forte", bruto: null, extra: "Ele rosna e recua — o próximo ataque vem mais forte." };
        else it = { type: "attack", label: "Vai atacar", bruto: b.atk + 3 + crnd(3), extra: "Ataque preparado: dano maior." };
      } else if (key === "skeleton") {
        if (step % 3 === 2) it = { type: "defend", label: "Vai se defender", bruto: Math.max(1, b.atk - 3) + crnd(3), extra: "Se você atacar, ele contra-ataca; a guarda dele reduz o próximo dano." };
        else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
      } else if (key === "bat") {
        it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: b.batDodgesLeft > 0 ? "Esquiva anunciada: pode desviar de ataques físicos (" + Math.round(b.batDodgeChance * 100) + "%), " + b.batDodgesLeft + "x " + (b.batDodgesLeft===1?"restante":"restantes") + "." : "Ele já usou as esquivas — não desvia mais." };
      } else if (key === "spider") {
        if (step % 3 === 1) it = { type: "poison", label: "Vai aplicar veneno", bruto: Math.max(1, b.atk - 4) + crnd(3), extra: "Veneno: 2 de dano por turno, por 3 turnos." };
        else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
      } else if (key === "vigia_carmesim") {
        var vi = AldenorCore.vigiaIntentOf(step, b.atk, crnd(3)); // r182 feixe marcado
        it = vi.type === "prepare" ? { type: "prepare", label: "Marca você com o olhar", bruto: null, extra: "Feixe marcado: no próximo turno vem o pesado — defenda, interrompa ou fuja." }
          : vi.type === "heavy" ? { type: "heavy", label: "Feixe carmesim marcado", bruto: vi.bruto, extra: "O feixe marcado dispara — Defender corta metade e contra-ataca." }
          : { type: "attack", label: "Vai atacar", bruto: vi.bruto, extra: "A pupila procura você sem piscar." };
      } else if (key === "tecela_carmesim") {
        if (step % 3 === 1) it = { type: "poison", label: "Vai tecer a teia", bruto: Math.max(1, b.atk - 4) + crnd(3), extra: "Teia carmesim: veneno de 2 de dano por turno, por 3 turnos." };
        else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "Oito olhos, nenhum piscando." };
      } else if (key === "golem") {
        if (step % 3 === 2) it = { type: "heavy", label: "Vai usar golpe pesado", bruto: b.atk + 5 + crnd(3), extra: "Golpe telegrafado: defenda ou interrompa com Corte Brutal." };
        else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
      } else if (key === "king") {
        if (!phase2) {
          if (step % 3 === 2) it = { type: "defend", label: "Vai se defender", bruto: Math.max(1, b.atk - 3) + crnd(3), extra: "Se você atacar, ele contra-ataca; a guarda dele reduz o próximo dano." };
          else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
        } else {
          if (step % 2 === 1) it = { type: "heavy", label: "Vai usar golpe pesado", bruto: b.atk + 4 + crnd(3), extra: "Fase 2 do Rei: golpe telegrafado — defenda ou interrompa com Corte Brutal." };
          else it = { type: "attack", label: "Vai atacar", bruto: b.atk + 1 + crnd(3), extra: "Fase 2: o Rei está mais agressivo." };
        }
      } else if (key === "dragon") {
        if (!phase2) {
          if (step % 3 === 2) it = { type: "heavy", label: "Vai usar golpe pesado", bruto: b.atk + 4 + crnd(3), extra: "Golpe telegrafado: defenda ou interrompa com Corte Brutal." };
          else it = { type: "attack", label: "Vai atacar", bruto: b.atk + crnd(3), extra: "" };
        } else {
          if (step % 3 !== 1) it = { type: "heavy", label: "Vai usar golpe pesado", bruto: b.atk + 5 + crnd(3), extra: "Malachar enfurecido (HP abaixo de 50%): defenda ou interrompa com Corte Brutal." };
          else it = { type: "attack", label: "Vai atacar", bruto: b.atk + 2 + crnd(3), extra: "Malachar enfurecido (HP abaixo de 50%)." };
        }
      }
      b.intent = it;
    }
    function intentEstText(b) {
      if (!b.intent) return "";
      if (b.intent.carga && b.intent.carga.restante === 0)
        return b.intent.carga.nomeAtaque + " interrompido.";
      if (b.intent.bruto === null || b.intent.bruto === undefined) return b.intent.label + ".";
      var bruto = b.intent.bruto;
      if (b.chapter === 2 && S.battle) {
        bruto = bruto * enemyRawFactor(S.battle, b);
        if (b.intent.carga)
          bruto = bruto * 1.5 * b.intent.carga.restante / b.intent.carga.total;
      } else if (typeof b.ngDmgFactor === "number") {
        bruto = bruto * b.ngDmgFactor; // Capítulo I em NG+: mesma escala
      }
      var est = calcDamage(bruto, heroEffDef(S.battle || b));
      if (S.battle && S.battle.heroDefending) est = Math.max(1, Math.floor(est / 2));
      return b.intent.label + " (~" + est + " de dano).";
    }
    function startBattle(key, isBoss) {
      var base = ENEMIES[key];
      /* Fase 7: o bônus legado por ciclo (S.ng) sai; quem escala é
         o tier de NG+, sobre a mesma ficha-base, inclusive chefes
         legados. O bônus por nível e a dificuldade seguem. */
      var bonus = isBoss ? 0 : (S.lvl - 1) * 2;
      var mult = S.diff === "facil" ? 0.85 : (S.diff === "dificil" ? 1.3 : 1);
      var ngTier = ngPlusTier();
      var hpB = Math.max(1, Math.round((base.hp + bonus) * mult * ngPlusHpFactor(ngTier)));
      S.seen[key] = true;
      S.battle = {
        key: key, isBoss: isBoss, elite: !!base.elite, stance: 0,
        /* Roteamento da Fase 2: encontro do Capítulo I é legado
           integral (menu e resolvedor de sempre, distância 0
           implícita), mesmo após a cerimônia. */
        chapter: 1, behavior: "corpo_a_corpo", counter: null,
        ngPlusTier: ngTier, ngDmgFactor: ngPlusDmgFactor(ngTier),
        activeWeaponId: null, swapped: false, recuou: false,
        distance: validDistance(base.distance) ? base.distance : 0,
        enemy: base,
        hp: hpB, maxHp: hpB,
        atk: Math.max(1, Math.round((base.atk + (isBoss ? 0 : Math.floor((S.lvl - 1) / 2))) * mult)),
        busy: false, flash: 0, pFlash: 0, spark: 0, pLunge: 0, eLunge: 0, pLungeT: 0, eLungeT: 0,
        /* Etapa 4a: campos SÓ de apresentação (squash, rastro de corte,
           raios, brilho de cura, escudo) + liberação idempotente do turno */
        eSquashT: 0, eSquashMax: 8, pSquashT: 0, pSquashMax: 7,
        slashT: 0, stormT: 0, healT: 0, shieldT: 0,
        _release: null, _releaseTimer: null, _releaseAt: 0, _released: false,
        turn: 1, patternStep: 0, intent: null, xpStart: S.xp, lvlStart: S.lvl, xpStart: S.xp, lvlStart: S.lvl,
        heroDefending: false, heroAttacked: false, interrupted: false,
        poisonTurns: 0, poisonDmg: 2, poisonFresh: false,
        enemyGuardTurns: 0,
        batDodgesLeft: key === "bat" ? 2 : 0, batDodgeChance: 0.35,
        log: [key === "dragon"
          ? "Malachar abre as asas e ruge — a batalha final começou!"
          : key === "king"
          ? "O Rei Esqueleto se ergue do trono de pedra!"
          : key === "golem_sangue"
          ? "O Golem de Sangue se ergue sob a Lua Sangrenta! Boss opcional — a fuga é permitida."
          : key === "tecela_carmesim"
          ? "A Tecelã Carmesim desce pela teia vermelha!"
          : "Um " + base.name + " selvagem aparece!"]
      };
      S.mode = "battle";
      /* Surgimento PixelFX por código: fenda para os mobs do
         evento, círculo de invocação para o Golem. */
      if (key === "golem_sangue") (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("summon", 240, 206, "battle");
      else if (key === "enxame_olhos" || key === "vigia_carmesim" || key === "tecela_carmesim")
        (typeof spawnLuaFx === "function" ? spawnLuaFx : function () {})("portal", 240, 206, "battle");
      juiceEnterBattle();
      decideIntent(S.battle);
      tone(isBoss ? 98 : 196, .2, "sawtooth", .05);
      renderPanel(); updateHUD();
    }
    /* Encontro do Capítulo II (Fase 2): a região fornece o registro
       Tier 2 e, se quiser, distância inicial/XP/ouro do encontro.
       Distância explícita inválida (inclusive null) é erro de
       configuração e recusa antes de abrir o menu. Os atributos são
       os calibrados do catálogo, sem escala de nível/dificuldade —
       é contra eles que o gate arco ≠ espada foi provado. XP/ouro
       chegam com o conteúdo das regiões (Fases 3/4); sem eles, 0. */
    function startBattleTier2(id, opts) {
      opts = opts || {};
      var base = tier2ById(id);
      if (!base) return { ok: false, error: "Inimigo Tier 2 desconhecido: " + id };
      if (S.battle || S.mode === "battle" || S.mode === "dialog")
        return { ok: false, error: "Já há um encontro em andamento." };
      var distance;
      if (opts.distance !== undefined) distance = opts.distance;
      else if (base.distance !== undefined) distance = base.distance;
      else distance = BEHAVIOR_DISTANCE[base.behavior];
      if (!validDistance(distance))
        return { ok: false, error: "Distância inicial inválida para " + base.name + "." };
      ensureLootState(); ensureChapter2State();
      /* Fase 5: preset, Relíquias e aperto são capturados ao
         iniciar a luta — mudar em Ajustes vale da próxima luta.
         Fase 7: o tier de NG+ também é capturado aqui. */
      var cfgDesafio = desafioConfig();
      var ngTier2 = ngPlusTier();
      var ngHpF = ngPlusHpFactor(ngTier2);
      function makeTier2Enemy(rec) {
        return {
          id: rec.id, name: rec.name, tier: rec.tier, boss: rec.boss,
          archetype: rec.archetype || null,
          hp: rec.hp, atk: rec.atk, def: rec.def, behavior: rec.behavior,
          status: rec.status, counter: rec.counter, distance: rec.distance,
          sprite: TIER2_SPRITES[rec.id] ? TIER2_SPRITES[rec.id]() : GOBLIN,
          pal: TIER2_PALS[rec.id] ? Object.assign({}, PAL, TIER2_PALS[rec.id]) : null,
          xp: rec.xp || 0, gold: rec.gold || 0
        };
      }
      /* Aliados do encontro (dupla, reforço): validados antes de
         qualquer sorteio ou abertura de menu, como o principal. */
      var allySpecs = opts.allies || [];
      var allyBases = [];
      for (var ai = 0; ai < allySpecs.length; ai++) {
        var abase = tier2ById(allySpecs[ai].id);
        if (!abase) return { ok: false, error: "Inimigo Tier 2 desconhecido: " + allySpecs[ai].id };
        var adist = allySpecs[ai].distance !== undefined ? allySpecs[ai].distance
          : (abase.distance !== undefined ? abase.distance : BEHAVIOR_DISTANCE[abase.behavior]);
        if (!validDistance(adist))
          return { ok: false, error: "Distância inicial inválida para " + abase.name + "." };
        allyBases.push({ base: abase, distance: adist, spec: allySpecs[ai] });
      }
      /* Elite (Fase 5): um sorteio por encontro elegível (inimigo
         normal e nenhum chefe), u < 0,125; promove o primeiro
         normal na ordem nativa, uma instância por encontro. */
      var allBases = [base].concat(allyBases.map(function (a) { return a.base; }));
      var eliteIdx = -1;
      if (allBases.every(function (r) { return !r.boss && !r.elite; }) && combatRandom() < AldenorCore.eliteChanceOf(ensureEndgame().mutadores)) // r202 mutador elites; r175 nato não promove
        eliteIdx = 0;
      var instanceSeq = 0;
      function initFoeInstance(foe, rec, isElite) {
        instanceSeq++;
        foe.instanceId = "alvo-" + instanceSeq;
        foe.elite = !!isElite;
        foe.efeitos = {}; foe.efeitosOrdem = []; foe.statusUsados = {};
        var ch = challengeOf(foe.enemy);
        foe.chargeIdx = ch && ch.charges.length
          ? Math.floor(combatRandom() * ch.charges.length) : 0;
        /* Elite, Vigor e NG+ compõem sobre a ficha-base antes de
           um único arredondamento; HP atual começa no máximo. */
        var hpMax = Math.round(rec.hp * (isElite && !rec.elite ? 1.5 : 1) * // r175 nato já escalado
          (cfgDesafio.reliquias.vigor ? 1.25 : 1) * ngHpF);
        foe.hp = hpMax; foe.maxHp = hpMax;
        foe.atk = rec.atk + (isElite && !rec.elite ? 2 : 0);
        if (isElite && !rec.elite) foe.enemy.def = (foe.enemy.def || 0) + 1;
        return foe;
      }
      var enemy = makeTier2Enemy(base);
      if (typeof opts.xp === "number") enemy.xp = opts.xp;
      if (typeof opts.gold === "number") enemy.gold = opts.gold;
      var allies = allyBases.map(function (a, i) {
        S.seen[a.base.id] = true;
        return initFoeInstance({
          key: a.base.id, isBoss: !!a.base.boss, chapter: 2,
          behavior: a.base.behavior, counter: a.base.counter,
          basicOnly: !!a.spec.basicOnly, summon: !!a.spec.summon,
          distance: a.distance, enemy: makeTier2Enemy(a.base),
          patternStep: 0, intent: null, enemyGuardTurns: 0, recuou: false, flash: 0
        }, a.base, eliteIdx === i + 1);
      });
      S.seen[base.id] = true;
      S.battle = {
        key: base.id, isBoss: !!base.boss, stance: 0,
        chapter: 2, behavior: base.behavior, counter: base.counter,
        encounterId: opts.encounterId || null, basicOnly: !!opts.basicOnly, slowTurns: 0,
        allies: allies, targetIdx: 0, heroAttackedFoe: null,
        bossScript: !!opts.bossScript, bossPhase: 1, bossStep: "preparar",
        /* Fase 5: configuração capturada, status de Kael, aperto
           cronometrado (42 s de escolha) e sequência de intenções. */
        desafio: cfgDesafio,
        ngPlusTier: ngTier2, ngDmgFactor: ngPlusDmgFactor(ngTier2),
        /* Limiar da fase 2 do Forjador: 68 escalado pelo mesmo
           fator de HP do chefe (NG+ e Vigor), mesmo round. */
        bossThreshold: Math.round(68 * ngHpF *
          (cfgDesafio.reliquias.vigor ? 1.25 : 1)),
        heroStatus: { efeitos: {}, efeitosOrdem: [], statusUsados: {} },
        aperto: { ativo: cfgDesafio.aperto && !prefSemCronometro,
          tempoMs: 0, elegivel: true, lastUi: 0 },
        intentSeq: 0, instanceSeq: instanceSeq,
        lootPools: opts.lootPools || COSTA_LOOT, markPrefix: opts.markPrefix || "costa_",
        activeWeaponId: initialActiveWeaponId(), swapped: false, recuou: false,
        distance: distance,
        enemy: enemy,
        hp: base.hp, maxHp: base.hp, atk: base.atk,
        busy: false, flash: 0, pFlash: 0, spark: 0, pLunge: 0, eLunge: 0, pLungeT: 0, eLungeT: 0,
        eSquashT: 0, eSquashMax: 8, pSquashT: 0, pSquashMax: 7,
        slashT: 0, stormT: 0, healT: 0, shieldT: 0,
        _release: null, _releaseTimer: null, _releaseAt: 0, _released: false,
        turn: 1, patternStep: 0, intent: null,
        heroDefending: false, heroAttacked: false, interrupted: false,
        poisonTurns: 0, poisonDmg: 2, poisonFresh: false,
        enemyGuardTurns: 0,
        batDodgesLeft: 0, batDodgeChance: 0,
        log: [opts.intro || ("Um " + base.name + " surge a distância " +
          distance + " (" + DISTANCE_LABELS[distance] + ")!")]
      };
      /* Couraça de chefe anunciada no registro: o jogador lê a
         regra antes da primeira escolha, sem número escondido. */
      if (base.boss && base.tier === 2)
        S.battle.log.push("Couraça de chefe: sem fraqueza, resistência ×0,85, habilidades ×0,6 (Tiro Potente perfura); básico intacto.");
      initFoeInstance(S.battle, base, eliteIdx === 0 || !!base.elite); // r175 ficha já é elite (sem ×1,5)
      S.battle.instanceSeq = instanceSeq;
      if (eliteIdx >= 0) {
        var eliteFoe = eliteIdx === 0 ? S.battle : allies[eliteIdx - 1];
        S.battle.log.push("Um " + foeName(eliteFoe) +
          " surge: HP ×1,5, ATK +2, DEF +1 e drop garantido.");
      }
      S.mode = "battle";
      juiceEnterBattle();
      decideIntent(S.battle);
      allies.forEach(function (f) { decideIntent(f); });
      tone(base.boss ? 98 : 196, .2, "sawtooth", .05);
      renderPanel(); updateHUD();
      return { ok: true };
    }
    function battleLog(t) {
      S.battle.log.push(t);
      if (S.battle.log.length > 4) S.battle.log.shift();
      try { anunciar(t); } catch (e) {} // leva182 A1 log/dano anunciado
    }
