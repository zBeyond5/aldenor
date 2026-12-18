    /* ============================================================
       CAPÍTULO II — FASE 7: EQUILÍBRIO, NG+ E PLAYTEST
       Novo Jogo+ em tiers 0–3, oferecido no menu de campanha após
       Encerrar capítulo (Dois de três) e fechar o card. HP inimigo
       ×(1 + 0,40·tier) e dano inimigo ×(1 + 0,25·tier), sempre
       sobre a ficha-base do ciclo, compondo elite/Vigor/preset
       antes do arredondamento único de cada ponto nativo. Sem
       recompensas exclusivas: as recompensas reabertas são as
       normais do ciclo, respeitando concessões únicas por save.
       Nova aventura continua no tier 0. O campo legado S.ng é
       preservado como veio, mas não escala mais nada nem avança:
       quem avança, só no commit do reinício, é ngPlus.tier.
       ============================================================ */
    var NGPLUS_MAX_TIER = 3;
    // Missão 04: NG+ é do Core (core/ngplus.js); legado só apresenta.
    function ngPlusTier(st) {
      return AldenorCore.ngPlusTierOf(st || S);
    }
    function ngPlusHpFactor(tier) {
      return AldenorCore.ngPlusHpFactorOf(tier === undefined ? ngPlusTier() : tier);
    }
    function ngPlusDmgFactor(tier) {
      return AldenorCore.ngPlusDmgFactorOf(tier === undefined ? ngPlusTier() : tier);
    }
    /* Defaults da extensão ngPlus sem apagar chaves desconhecidas;
       tier inválido já foi recusado na validação do save recebido. */
    function ensureNgPlusState(st) {
      var o = st || S;
      if (!o) return o;
      if (!o.ngPlus || typeof o.ngPlus !== "object" || Array.isArray(o.ngPlus))
        o.ngPlus = { tier: 0 };
      if (typeof o.ngPlus.tier !== "number" || Math.floor(o.ngPlus.tier) !== o.ngPlus.tier ||
          o.ngPlus.tier < 0 || o.ngPlus.tier > NGPLUS_MAX_TIER)
        o.ngPlus.tier = 0;
      return o;
    }
    /* Posse permanente × progresso do ciclo: as marcas
       fragmento_da_mare/brasa são a posse única e atravessam o
       reinício; nos tiers 1–3, requisitos de progresso e serviços
       só valem após a vitória do ciclo atual, lida nos registros
       nativos de vitória (costa_rainha / minas_forja_cega, que o
       reinício limpa). No tier 0 a posse só nasce da vitória, então
       posse e progresso coincidem como sempre. */
    var FRAGMENT_VICTORY_MARK = {
      fragmento_da_mare: "costa_rainha",
      fragmento_da_brasa: "minas_forja_cega"
    };
    function fragmentPossession(id, st) {
      var o = st || S;
      return !!(o && o.quests && o.quests[id] === "done");
    }
    function fragmentProgress(id, st) {
      var o = st || S;
      if (ngPlusTier(o) === 0) return fragmentPossession(id, o);
      var mark = FRAGMENT_VICTORY_MARK[id];
      return !!(o && o.quests && mark && o.quests[mark] === "done");
    }
    /* Recompensas pendentes que o reinício apagaria: bloqueiam a
       confirmação até o resgate pelo fluxo existente. */
    function ngPlusPendingBlockers() {
      var out = [];
      if (doisDeTresPending())
        out.push("Bálsamo da Mina guardado com Eldrin — resgate falando com ele em Pedraverde antes de reiniciar.");
      ensureBagState();
      if (S.pendingLoot || (S.pendingLootQueue && S.pendingLootQueue.length))
        out.push(catalogName(S.pendingLoot || S.pendingLootQueue[0]) +
          " guardado para resgate com Maren, Tomas ou Brann — resgate antes de reiniciar.");
      return out;
    }
    function ngPlusEligibility() {
      return AldenorCore.ngPlusEligibilityOf({
        state: S, doisDeTresDone: doisDeTresDone(),
        blockers: (S && !S.battle && !S.dialog && S.mode !== "battle" &&
          S.mode !== "dialog" && S.mode !== "end" && S.mode !== "title" &&
          doisDeTresDone() && ngPlusTier() < NGPLUS_MAX_TIER)
          ? ngPlusPendingBlockers() : []
      });
    }
    /* Candidato do reinício, montado em memória a partir do
       snapshot atual e dos inicializadores de Nova aventura:
       personagem, equipamento, bolsa, Fragmentos (posse), marcas
       permanentes, extensões e campos desconhecidos ficam; mapa,
       quests, encontros, lojas e marcas do ciclo recomeçam. */
    var NGPLUS_RESET_KEYS = ["px", "py", "dir", "mapId", "quest", "bossDead",
      "chestOpen", "kingDead", "cryptChestOpen", "qprog", "mushTaken",
      "shroomsGot", "seen", "dialogSeen", "knownNpcs", "visitedMaps",
      "dialogHistory", "capitulo2", "capitulo2Concluido"];
    function buildNgPlusCandidate() {
      var current = snapshot();
      var keepS = S, keepExtra = extraSaveFields;
      newGame();
      var fresh = snapshot();
      S = keepS; extraSaveFields = keepExtra;
      return AldenorCore.buildNgPlusCandidateOf(current, fresh);
    }
    /* Commit transacional: revalida tudo, prepara o candidato,
       valida payload e codec, grava o autosave v4 e só então
       publica. Falha conserva sessão e autosave anteriores e
       permite nova tentativa; confirmações simultâneas travam. */
    var ngPlusCommitBusy = false;
    function commitNgPlus() {
      if (ngPlusCommitBusy)
        return { ok: false, error: "O reinício já está sendo gravado. Aguarde." };
      var elig = ngPlusEligibility();
      if (!elig.ok) return elig;
      ngPlusCommitBusy = true;
      try {
        var candidate = buildNgPlusCandidate();
        var val = validatePayload(candidate);
        if (!val.ok) return { ok: false, error: val.error };
        var code;
        try { code = encodePayloadV4(candidate); }
        catch (e) { return { ok: false, error: "Não foi possível preparar o save do Novo Jogo+. Nada mudou — tente de novo." }; }
        if (!decodeSave(code).ok)
          return { ok: false, error: "Não foi possível preparar o save do Novo Jogo+. Nada mudou — tente de novo." };
        if (lsAvailable && autosaveEnabled) {
          try {
            window.localStorage.setItem(AUTOSAVE_KEY, code);
          } catch (e) {
            autosaveWriteFailed = true;
            refreshAutosavePanelNotes();
            return { ok: false, error: "Não foi possível gravar o Novo Jogo+. Seu jogo atual continua como estava — tente de novo." };
          }
          if (autosaveTimer) { clearTimeout(autosaveTimer); autosaveTimer = null; }
          autosavePending = false;
          autosaveWriteFailed = false;
          autosaveLastWriteAt = new Date().toISOString();
          try { window.localStorage.setItem(AUTOSAVE_TIME_KEY, autosaveLastWriteAt); }
          catch (e) { /* save gravado; só a hora pode ficar antiga */ }
          refreshAutosavePanelNotes();
        }
        var mutPendente = ensureEndgame().mutadorPendente;
        applySave(JSON.parse(JSON.stringify(candidate)));
        if (mutPendente) { var egNg = ensureEndgame();
          if (egNg.mutadores.indexOf(mutPendente) < 0) egNg.mutadores.push(mutPendente);
          egNg.mutadorPendente = null; scheduleAutosave(); }
        lastValidSnapshot = snapshot();
        S.msg = "Novo Jogo+ — tier " + elig.destino + ": Aldenor recomeça com monstros mais fortes " +
          "(HP ×" + String(ngPlusHpFactor(elig.destino)).replace(".", ",") +
          ", dano ×" + String(ngPlusDmgFactor(elig.destino)).replace(".", ",") +
          "). Você mantém nível, classe, equipamento e os Fragmentos. Fale com o Ancião Eldrin.";
        updateHUD(); renderPanel();
        return { ok: true, tier: elig.destino };
      } finally {
        ngPlusCommitBusy = false;
      }
    }

    /* Recalibração da Fase 7 sobre as tabelas reais. Ajustes de
       dado que o playtest ao vivo exigiu (probe, UI real, base pura
       por nível + gear da região): Rainha 145/19 -> 130/17; carga
       nas rodadas 1/5/9; controle em Kael dura 1 turno e Defender
       evita o controle; intenção comum do guardião vira lentidão.
       Antes disso o corpo a corpo morria sem agir (atordoamento em
       cadeia) e, defendendo, levava 13–19 ações. Depois: Rainha
       Cavaleiro 11, Clérigo 12, Patrulheiro 10, Mago 10 ações sem
       doses; Ladino 5 (sombra ×2 é o counter natural da luz —
       abaixo do piso por desenho, como a Fase 5 pede). Forjador
       5–9 ações com spam de assinatura, 8–12 na rota da Fase 6;
       NG+ tier 1 (189 HP) Cavaleiro venceu em 9 ações. E5: Mago a
       1 MP recuperou com Tônico e venceu o Brigão em 9 ações.
       Correção pós-Fase 7 (gate de chefes): o Ladino em 5 e o
       spam de assinatura em 5–9 ficaram abaixo do piso de 8, então
       entrou a couraça de chefe Tier 2 — sem fraqueza elemental
       (×1,0), resistência ×0,85, habilidades ×0,6 no raw (Tiro
       Potente perfura; básico nunca atenuado) — com compensação
       nas fichas: Rainha 130/17 -> 95/13, Forjador 135 -> 145 HP.
       Rejogado ao vivo no probe (UI real, mesmos saves de
       referência: Rainha nível 7, Forjador nível 8, gear da
       região): Rainha Cavaleiro 11, Patrulheiro 12, Mago 12,
       Ladino 10, Clérigo 10 ações; Forjador Cavaleiro 10,
       Patrulheiro 9, Mago 8, Ladino 8, Clérigo 10; spam de
       assinatura no Forjador Cavaleiro 10, Patrulheiro 8, Mago 8,
       Ladino 8, Clérigo 10 (Bola de Fogo; a assinatura dele é
       Cura). Gate 8–12 fechado nas cinco classes nos dois chefes,
       sem erros de console e sem overflow mobile. NG+, economia
       e o restante da Fase 7 não mudaram.
       · E1 Pareto — nenhum item novo (grau 0 ou +1) é igual/melhor
         em todos os eixos que a fronteira do Amanhecer do mesmo
         slot nos níveis 6–8; os regionais vencem em tipo/alcance,
         disponibilidade garantida e preço, não em atributos crus.
         Arco/Adaga da Maré +1 superam o kit inicial: progressão
         regional pretendida, não dominância sobre o legado.
       · E2 XP/ouro — toda base Tier 2 e entrega é 1,5× o arquétipo
         do Capítulo I (23/20, 21/14, 51/39, 36/29, 113/135;
         entregas 0/60, 0/38, 113/135), meta nível×25; elite,
         aperto e arredondamento único seguem a Fase 5.
       · E3 Drop — 40% normal, 100% chefe/elite, raridades
         55/25/12/6/2, pools regionais nas faixas 0/1 e pool do
         Amanhecer nas demais; pendente guarda o mesmo item.
       · E4/E5 — primeiras lutas vencíveis só com básico e ≤2 doses
         nas cinco classes; Mago a 1 MP tem o básico recusado sem
         consumo e recupera pela provisão de Tomas/kit.
       · E6 Chefes — o gate canônico é 8–12 AÇÕES comprometidas de
         Kael (Defender, Recuar e item contam; troca e recusa, não),
         não 8–12 golpes que acertam: no Forjador os golpes ficam
         em 8–10 e as ações em 8–12, como validado na Fase 6.
       · Preços — Tomas (8/12/70/40) e Borin (60/35/16/18) cabem no
         ouro da rota principal sem grind e são sidegrades dos
         equivalentes legados (poção 15, essência 12, aço 60,
         armadura 45): nenhum domina o outro em todos os eixos. */

    /* Oferta do NG+ no menu de campanha: aparece após o fechamento,
       fora de batalha e diálogo; a confirmação mostra o tier de
       destino e o resumo do reinício, com pendências bloqueando. */
    var ngPlusConfirmOpen = false;
    var ngPlusNotice = "";
    function ngPlusMenuHtml() {
      var tier = ngPlusTier();
      if (!doisDeTresDone()) {
        if (tier === 0) return "";
        return '<div class="speaker" style="margin-top:14px">NOVO JOGO+</div>' +
          '<div class="list-row">Tier ' + tier + ' em andamento (HP inimigo ×' +
          String(ngPlusHpFactor(tier)).replace(".", ",") + ', dano ×' +
          String(ngPlusDmgFactor(tier)).replace(".", ",") +
          '). Conclua o Capítulo II neste ciclo para avançar de tier.</div>';
      }
      var head = '<div class="speaker" style="margin-top:14px">NOVO JOGO+</div>';
      if (tier >= NGPLUS_MAX_TIER)
        return head + '<div class="list-row"><b>Tier máximo alcançado</b> (tier ' +
          NGPLUS_MAX_TIER + '). A exploração continua disponível.</div>';
      var destino = tier + 1;
      var blockers = ngPlusPendingBlockers();
      var blockerHtml = blockers.map(function (b) {
        return '<div class="list-row">' + b + '</div>';
      }).join("");
      var noticeHtml = ngPlusNotice
        ? '<div class="list-row" role="status">' + ngPlusNotice + '</div>' : "";
      if (!ngPlusConfirmOpen)
        return head +
          '<div class="list-row">Capítulo II concluído neste ciclo. Reinicie Aldenor no <b>tier ' +
          destino + '</b> (HP inimigo ×' +
          String(ngPlusHpFactor(destino)).replace(".", ",") + ', dano ×' +
          String(ngPlusDmgFactor(destino)).replace(".", ",") +
          '), mantendo personagem, classe, equipamento e Fragmentos.</div>' +
          blockerHtml + noticeHtml +
          '<div class="menu-list"><button class="act-btn gold" data-act="ngplus-open" type="button">' +
          'INICIAR NOVO JOGO+ (TIER ' + destino + ')</button></div>';
      return head +
        '<div class="list-row"><b>Reiniciar no tier ' + destino + '?</b> Ficam: nível, XP, ouro, ' +
        'atributos, HP/MP, classe, talentos, aparência, equipamento, bolsa e os dois Fragmentos. ' +
        'Recomeçam: mapa e posição em Pedraverde, missões, encontros, lojas e marcas do ciclo — ' +
        'a Costa e as Minas pedem as vitórias deste novo ciclo. XP e ouro de batalha +25% por tier de NG+.</div>' +
        blockerHtml + noticeHtml +
        '<div class="list-row">Mutador deste ciclo (opcional, recompensa segue +25% por tier): <b>' +
        (ensureEndgame().mutadorPendente
          ? AldenorCore.MUTADORES_NG.filter(function(m){return m.id===ensureEndgame().mutadorPendente;})[0].nome
          : "nenhum") + '</b> · ativos: ' +
        (ensureEndgame().mutadores.length ? ensureEndgame().mutadores.join(", ") : "nenhum") + '</div>' +
        '<div class="menu-list"><button class="act-btn" data-act="ngplus-mutador" type="button">ESCOLHER MUTADOR DO CICLO</button></div>' +
        '<div class="menu-list">' +
        '<button class="act-btn gold" data-act="ngplus-confirm" type="button"' +
        (blockers.length || ngPlusCommitBusy ? " disabled" : "") +
        '>CONFIRMAR NOVO JOGO+ (TIER ' + destino + ')</button>' +
        '<button class="act-btn" data-act="ngplus-cancel" type="button">CANCELAR</button>' +
        '</div>';
    }

    /* Trava das regiões novas (Fase 1): a cerimônia de Eldrin concluída
       exige as DUAS marcas juntas — quests.cerimonia_eldrin === "done"
       (representação nativa de quests) E capitulo2 === true. Classe
       padrão, qualquer marca isolada ou Malachar vencido, isolados,
       NÃO liberam. */
    var NEW_REGION_IDS = ["costa_do_naufragio", "minas_de_brasa", "coracao_da_mina"];
    function ceremonyDone(state) {
      var st = state || S;
      return !!(st && st.quests && st.quests.cerimonia_eldrin === "done" &&
        st.capitulo2 === true);
    }
    function canEnterNewRegion(mapId, state) {
      if (NEW_REGION_IDS.indexOf(mapId) < 0) return { ok: true };
      if (!ceremonyDone(state))
        return { ok: false, error: "Conclua a cerimônia de Eldrin para acessar esta região." };
      /* Minas/Coração: além da cerimônia, o progresso da Maré
         (vitória sobre a Harpia Rainha neste ciclo; a entrega a
         Maren pode ficar pendente). */
      if (mapId !== COSTA_MAP_ID) {
        var st = state || S;
        if (!fragmentProgress("fragmento_da_mare", st))
          return { ok: false, error: "As Minas de Brasa pedem o Fragmento da Maré: derrote a Harpia Rainha na Costa do Naufrágio." };
      }
      return { ok: true };
    }
    /* Guarda de destino/posição das Minas e do Coração: aplicada na
       abertura, na execução e na retomada (importação/autosave), nos
       dois validadores. Devolve a mensagem de recusa ou null. */
    function minasSaveGuard(p) {
      if (!p || (p.mapId !== MINAS_MAP_ID && p.mapId !== CORACAO_MAP_ID)) return null;
      if (!ceremonyDone(p))
        return "conclua a cerimônia de Eldrin para acessar esta região.";
      var q = p.quests || {};
      if (!fragmentProgress("fragmento_da_mare", p))
        return "as Minas de Brasa pedem o Fragmento da Maré (Harpia Rainha, na Costa).";
      var px = typeof p.px === "number" ? p.px : 0;
      var py = typeof p.py === "number" ? p.py : 0;
      if (p.mapId === MINAS_MAP_ID) {
        if (px >= 9 && q.fumaca_nas_montanhas !== "active" && q.fumaca_nas_montanhas !== "done")
          return "posição na galeria da fumaça sem aceitar Fumaça nas montanhas com Brann.";
        if (px >= 17 && q.minas_vigia_da_galeria !== "done")
          return "posição no pátio das forjas sem vencer o Morcego de Fumaça.";
        if (px >= 24 && q.minas_salamandra_do_patio !== "done")
          return "posição no portão da mina sem vencer a Salamandra de Brasa.";
      } else {
        if (px >= 7 && q.o_coracao_da_mina !== "active" && q.o_coracao_da_mina !== "done")
          return "posição além da boca do poço sem aceitar O Coração da Mina com Brann.";
        if (py >= 13 && px >= 19 && q.minas_golem_dos_trilhos !== "done")
          return "posição nas salas 05/06 sem vencer o Golem dos trilhos.";
        if (py <= 11 && px >= 25 && q.minas_cultista_da_chamine !== "done")
          return "posição na sala 07 sem vencer a dupla das chaminés.";
        if (py <= 5 && px <= 23 && q.minas_salamandra_do_canal !== "done")
          return "posição nas salas 08–10 sem vencer a Salamandra do canal.";
        if (py <= 5 && px <= 17 && q.minas_golem_dos_moldes !== "done")
          return "posição nas salas 09/10 sem vencer o Golem dos moldes.";
      }
      return null;
    }
    function mapById(mapId) {
      return mapId === "cripta" ? MAP2 : mapId === COSTA_MAP_ID ? MAP3
        : mapId === FAROL_MAP_ID ? MAP6 : mapId === MINAS_MAP_ID ? MAP4
        : mapId === CORACAO_MAP_ID ? MAP5 : mapId === GALERIA_MAP_ID ? MAP7 : MAP;
    }
    /* Padrões do Capítulo II num estado/payload: preenche só o que
       falta, preservando campos e atributos já gravados. */
    function ensureChapter2State(st) {
      var o = st || S;
      if (!o) return o;
      if (!o.player || typeof o.player !== "object" || Array.isArray(o.player)) o.player = {};
      if (CLASS_IDS.indexOf(o.player.class) < 0) o.player.class = "cavaleiro";
      if (typeof o.capitulo2 !== "boolean") o.capitulo2 = false;
      /* Fechamento (Dois de três): defaults booleanos após a
         validação do save recebido; posses nunca são inferidas. */
      if (typeof o.capitulo2Concluido !== "boolean") o.capitulo2Concluido = false;
      if (!o.quests || typeof o.quests !== "object" || Array.isArray(o.quests)) o.quests = {};
      if (typeof o.quests.dois_de_tres !== "boolean") o.quests.dois_de_tres = false;
      if (typeof o.quests.dois_de_tres_balsamo_pendente !== "boolean")
        o.quests.dois_de_tres_balsamo_pendente = false;
      if (typeof o.skillPoints !== "number" || !isFinite(o.skillPoints) || o.skillPoints < 0)
        o.skillPoints = 0;
      ensureDesafioState(o); // Fase 5: extensão desafio com defaults
      ensureNgPlusState(o); // Fase 7: extensão ngPlus com defaults
      return o;
    }

    /* ============================================================
       CAPÍTULO II — FECHAMENTO: DOIS DE TRÊS (quest 7)
       Disponível automaticamente após a entrega de O Coração da
       Mina a Brann com os dois Fragmentos (a entrega a Maren pode
       ficar pendente; a vitória do Forjador, sozinha, não basta).
       Marcas booleanas no save v4: quests.dois_de_tres,
       capitulo2Concluido e quests.dois_de_tres_balsamo_pendente.
       A elegibilidade é derivada das posses e da entrega — sem
       aceite e sem marca de "ativa" gravada.
       ============================================================ */
    var FECHAMENTO_CARD_TITLE = "Capítulo II — Os Fragmentos do Amanhecer: concluído";
    var FECHAMENTO_HOOK = "Capítulo III — Malachar procurava o terceiro Fragmento. A pista é a ordem de busca que Eldrin leu.";
    var FECHAMENTO_POST_LINE = "A Rainha caiu e as forjas se calaram, Kael. Quanto à terceira pedra, lembre-se do nome de Malachar.";
    var FECHAMENTO_BOXES = [
      "Chegue mais perto, Kael. Ponha sobre a mesa as pedras que trouxe.",
      "O Fragmento da Maré veio do farol, onde a Rainha fez seu ninho. O Fragmento da Brasa veio da forja, onde o Forjador Cego o guardava. Você trouxe os dois de volta.",
      "Veja. Quando aproximo as duas pedras, seus veios formam um círculo. Há um trecho vazio. Isso foi partido em três.",
      "Malachar procurava a terceira pedra. Li seu nome ao pé de uma ordem de busca, anos atrás. Se a ordem ainda existe, é por ela que vamos começar.",
      "Guarde as duas pedras, Kael. Descanse em Pedraverde. Leve este Bálsamo da Mina para quando voltar à estrada."
    ];
    function doisDeTresDone(st) {
      var o = st || S;
      return !!(o && o.capitulo2Concluido === true && o.quests &&
        o.quests.dois_de_tres === true);
    }
    function doisDeTresPending(st) {
      var o = st || S;
      return !!(doisDeTresDone(o) && o.quests.dois_de_tres_balsamo_pendente === true);
    }
    function doisDeTresEligible(st) {
      var o = st || S;
      /* Entrega a Brann + posses + progresso das vitórias do ciclo
         (nos tiers 1–3, Fragmento antigo sozinho não fecha). */
      return !!(o && o.quests && o.quests.o_coracao_da_mina === "done" &&
        fragmentPossession("fragmento_da_mare", o) &&
        fragmentPossession("fragmento_da_brasa", o) &&
        fragmentProgress("fragmento_da_mare", o) &&
        fragmentProgress("fragmento_da_brasa", o));
    }
    function doisDeTresActive(st) {
      return doisDeTresEligible(st) && !doisDeTresDone(st);
    }
    function doisDeTresState(st) {
      return doisDeTresDone(st) ? "concluida"
        : doisDeTresActive(st) ? "ativa" : "indisponivel";
    }

    /* ============================================================
       CAPÍTULO II — FASE 1: CERIMÔNIA DE ELDRIN E AS 5 CLASSES
       Depois de Malachar, Kael volta a pé a Pedraverde e escolhe a
       classe com Eldrin (5 caixas: convite, lista, prévia,
       confirmação, despedida). Uma troca gratuita enquanto não
       deixar Pedraverde; sair da vila ou trocar sela o caminho.
       Marcas na representação nativa de quests ("done"/"none",
       ausência = falso): cerimonia_eldrin,
       cerimonia_eldrin_troca_usada, cerimonia_eldrin_saiu_pedraverde.
       A assinatura de nível 4 aparece só na prévia — nenhuma skill
       é concedida nesta fase. A Costa do Naufrágio é anunciada
       (nível recomendado: o seu + 1); o mapa é de fase futura.
       ============================================================ */
    var CEREMONY_SWAP = "cerimonia_eldrin_troca_usada";
    var CEREMONY_LEFT = "cerimonia_eldrin_saiu_pedraverde";
    function questMark(st, key) {
      return !!(st && st.quests && st.quests[key] === "done");
    }
    /* Pedraverde = faixa da vila no mapa (mesma faixa do rótulo de
       região: y >= 12). Floresta, lago, fortaleza e Cripta ficam
       fora; atravessar essa faixa após a cerimônia sela a troca. */
    function inVillageArea(st) {
      var o = st || S;
      return !!o && o.mapId === "vila" && typeof o.py === "number" && o.py >= 12;
    }
    function ceremonyState(st) {
      var o = st || S;
      if (!o || !o.bossDead) return "aguardando";
      /* Fase 7: no NG+ a cerimônia do novo ciclo só abre após a
         nova vitória sobre Malachar e reabre o Capítulo II com a
         classe preservada — sem outra escolha, troca, kit ou
         autoequipamento. */
      if (!ceremonyDone(o)) return ngPlusTier(o) > 0 ? "retorno" : "escolha";
      if (inVillageArea(o) && !questMark(o, CEREMONY_SWAP) && !questMark(o, CEREMONY_LEFT))
        return "troca";
      return "permanente";
    }
    function registerVillageExit() {
      if (!ceremonyDone() || questMark(S, CEREMONY_LEFT)) return false;
      if (!S.quests || typeof S.quests !== "object") S.quests = {};
      S.quests[CEREMONY_LEFT] = "done";
      try { var nomeClasse = classById(S.player && S.player.class).name;
        S.msg = "Classe selada: " + nomeClasse + ". A troca gratuita ficou em Pedraverde.";
        pushToast(S.msg, "info"); anunciar(S.msg); } catch (e) {} // leva184
      return true;
    }
    /* Kits da cerimônia: nomes do BRIEF com os atributos das armas
       de recruta correspondentes da Fase 0. Os consumíveis usam os
       contadores nativos equivalentes (Elixir de MP = essência,
       que restaura o MP; Poção Maior = poção). */
    var KIT_ITEMS = {
      espada_longa_do_amanhecer: { name: "Espada Longa do Amanhecer", weaponType: "espada", stats: { atk: 1, def: 1, hp: 0, mp: 0 } },
      arco_curto:                { name: "Arco Curto",                weaponType: "arco",   stats: { atk: 1, def: 0, hp: 0, mp: 0 } },
      adaga_de_cacador:          { name: "Adaga de Caçador",          weaponType: "adaga",  stats: { atk: 1, def: 0, hp: 0, mp: 0 } },
      cajado_de_carvalho:        { name: "Cajado de Carvalho",        weaponType: "cajado", stats: { atk: 0, def: 0, hp: 1, mp: 1 } },
      adaga_gemea_do_amanhecer:  { name: "Adaga Gêmea do Amanhecer",  weaponType: "adaga",  stats: { atk: 1, def: 0, hp: 0, mp: 0 } },
      maca_do_amanhecer:         { name: "Maça do Amanhecer",         weaponType: "maca",   stats: { atk: 0, def: 1, hp: 0, mp: 0 } }
    };
    var CLASS_CEREMONY = {
      cavaleiro:   { line1: "Cavaleiro — defensor com espada.", line2: "Aguenta mais golpes, mas tem pouco MP.",
                     weaponLabel: "Espada Longa do Amanhecer", signature: "golpe_giratorio",
                     kit: ["espada_longa_do_amanhecer"], consumable: null,
                     quest: "Segure a ponte da Costa para que os moradores possam passar.",
                     questShort: "Segurar a ponte da Costa" },
      patrulheiro: { line1: "Patrulheiro — atirador com arco e adaga de reserva.", line2: "Tem crítico alto, mas o arco perde o alcance de perto.",
                     weaponLabel: "Arco Curto e Adaga de Caçador", signature: "tiro_potente",
                     kit: ["arco_curto", "adaga_de_cacador"], consumable: null,
                     quest: "Abata as harpias no caminho do farol.",
                     questShort: "Abater as harpias no caminho do farol" },
      mago:        { line1: "Mago — conjurador com cajado.", line2: "Tem alto poder mágico, mas pouca defesa.",
                     weaponLabel: "Cajado de Carvalho", signature: "bola_de_fogo",
                     kit: ["cajado_de_carvalho"], consumable: { name: "Elixir de MP", counter: "ess" },
                     quest: "Derreta o gelo que bloqueia as ruínas.",
                     questShort: "Derreter o gelo das ruínas" },
      ladino:      { line1: "Ladino — combatente furtivo com adaga.", line2: "Tem ATK alto, mas DEF baixa.",
                     weaponLabel: "Adaga Gêmea do Amanhecer", signature: "golpe_furtivo",
                     kit: ["adaga_gemea_do_amanhecer"], consumable: null,
                     quest: "Recupere o cofre de Tomas.",
                     questShort: "Recuperar o cofre de Tomas" },
      clerigo:     { line1: "Clérigo — curandeiro com maça.", line2: "Pode curar, mas causa menos dano físico.",
                     weaponLabel: "Maça do Amanhecer", signature: "cura",
                     kit: ["maca_do_amanhecer"], consumable: { name: "Poção Maior", counter: "potionsMaior" },
                     quest: "Procure Irmã Lúcia e ajude-a a curar os feridos do naufrágio.",
                     questShort: "Curar os feridos com Irmã Lúcia" }
    };
    var WEAPON_TYPE_LABELS = { espada: "Espada", arco: "Arco", adaga: "Adaga", cajado: "Cajado", maca: "Maça" };
    function itemWeaponType(it) {
      if (!it || it.slot !== "espada") return null;
      return WEAPON_TYPE_LABELS[it.weaponType] ? it.weaponType : "espada"; // loot Amanhecer = espada
    }
    function signatureName(skillId) {
      for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === skillId) return SKILLS[i].name;
      return skillId;
    }
    /* Escala de prévia 1–10 por atributo, a partir dos multiplicadores. */
    function classPreviewScale(classId) {
      var cls = classById(classId), out = {};
      ["hp", "mp", "atk", "def"].forEach(function (k) {
        var maior = 0;
        CLASSES.forEach(function (c) { if (c.mult[k] > maior) maior = c.mult[k]; });
        out[k] = Math.max(1, Math.min(10, Math.round(10 * cls.mult[k] / maior)));
      });
      return out;
    }
    function equippedBonuses(st) {
      var b = { atk: 0, def: 0, hp: 0, mp: 0 };
      if (!st || !Array.isArray(st.inventory) || !st.equipped || typeof st.equipped !== "object")
        return b;
      Object.keys(st.equipped).forEach(function (slotId) {
        var id = st.equipped[slotId], it = null;
        for (var i = 0; i < st.inventory.length; i++)
          if (st.inventory[i] && st.inventory[i].id === id) { it = st.inventory[i]; break; }
        if (!it) return;
        ["atk", "def", "hp", "mp"].forEach(function (k) {
          if (typeof it[k] === "number" && isFinite(it[k])) b[k] += it[k];
        });
      });
      return b;
    }
    /* Atributos derivados da classe. No modelo nativo os bônus de
       equipamento já estão somados aos campos persistidos; a base é
       o persistido menos equipamento (e menos o bônus de conjunto),
       multiplicada pela classe, com o equipamento somado uma vez.
       Sem a cerimônia, devolve os valores do Capítulo I intactos —
       inclusive o Cavaleiro padrão de um save migrado. */
    function derivedStats(st, classId) {
      var o = st || S;
      var base = { maxHp: o.maxHp, maxMp: o.maxMp, atk: o.atk, def: o.def, crit: null, magic: null };
      if (!classId && !AldenorCore.classeAtivaOf(o)) { // leva170 A1: classe vale no NG+ Cap.I
        /* Encontro do Capítulo II sem cerimônia (ambiente de
           revisão): a arma ativa ainda fornece os bônus no lugar
           da equipada, sem multiplicadores de classe. */
        if (o === S && S.battle && S.battle.chapter === 2) {
          var aW = activeWeaponItem(S.battle), eW = equippedItemForSlot("espada");
          base.atk += (aW ? aW.atk || 0 : 0) - (eW ? eW.atk || 0 : 0);
          base.def += (aW ? aW.def || 0 : 0) - (eW ? eW.def || 0 : 0);
          base.maxHp += (aW ? aW.hp || 0 : 0) - (eW ? eW.hp || 0 : 0);
          base.maxMp += (aW ? aW.mp || 0 : 0) - (eW ? eW.mp || 0 : 0);
        }
        return base;
      }
      var cls = classById(classId || (o.player && o.player.class));
      var eq = equippedBonuses(o);
      /* Fase 2: numa batalha do Capítulo II, quem fornece os bônus
         de arma é a arma ATIVA do encontro (troca do Patrulheiro),
         não a equipada fora dele. A troca é temporária: inventário,
         equipamento gravado e payload não mudam. */
      var pAtk = o.atk, pDef = o.def, pMaxHp = o.maxHp, pMaxMp = o.maxMp;
      if (!classId && o === S && S.battle && S.battle.chapter === 2) {
        var activeW = activeWeaponItem(S.battle);
        var equippedW = equippedItemForSlot("espada");
        ["atk", "def", "hp", "mp"].forEach(function (k) {
          eq[k] += (activeW ? activeW[k] || 0 : 0) - (equippedW ? equippedW[k] || 0 : 0);
        });
        /* Os campos persistidos trazem o bônus da arma equipada;
           com a ativa no lugar, o persistido equivalente troca esse
           bônus — a base (persistido − equipamento) fica idêntica. */
        pAtk += (activeW ? activeW.atk || 0 : 0) - (equippedW ? equippedW.atk || 0 : 0);
        pDef += (activeW ? activeW.def || 0 : 0) - (equippedW ? equippedW.def || 0 : 0);
        pMaxHp += (activeW ? activeW.hp || 0 : 0) - (equippedW ? equippedW.hp || 0 : 0);
        pMaxMp += (activeW ? activeW.mp || 0 : 0) - (equippedW ? equippedW.mp || 0 : 0);
      }
      // Missão 05 Fase 3: atributos efetivos são do Core.
      return AldenorCore.derivedStatsOf(cls.id,
        { atk: pAtk, def: pDef, maxHp: pMaxHp, maxMp: pMaxMp }, eq,
        !!o.setTier4Applied);
    }
    function effMaxHp() { return Math.max(1, Math.round(derivedStats().maxHp)); }
    function effMaxMp() { return Math.max(0, Math.round(derivedStats().maxMp)); }
    function effAtk() { return derivedStats().atk; }
    function effDef() { return derivedStats().def; }
    function effAtkDisp() { return Math.round(effAtk()); }
    function effDefDisp() { return Math.round(effDef()); }
    function magicAtk() {
      var d = derivedStats();
      return d.magic !== null && d.magic !== undefined ? d.magic : d.atk;
    }
    function weaponAllowedForClass(it) {
      if (!AldenorCore.classeAtivaOf(S) || !it || it.slot !== "espada") return true;
      return classById(S.player && S.player.class).weapons.indexOf(itemWeaponType(it)) >= 0;
    }
    function costaHint() {
      // r64 (paralelo N1): recomendação fixa fundamentada na sim
      // Cap. II (entrada vencível nv5, Rainha nv6-7). O antigo
      // "seu nível + 1" nunca sinalizava pronto.
      return "Costa do Naufrágio — nível recomendado: 5 (a Rainha pede 6–7).";
    }
    /* Commit da cerimônia: prepara kit e equipamento em memória e só
       então aplica classe + marcas + itens numa transição só. HP/MP
       correntes, nível, XP, ouro, talentos, aparência e posição não
       mudam; os campos persistidos de atributo só acompanham o delta
       de bônus do equipamento trocado (a base fica idêntica). */
    function confirmCeremony(classId, mode) {
      function fail(error) { return { ok: false, error: error }; }
      if (CLASS_IDS.indexOf(classId) < 0) return fail("Este caminho não existe. Escolha um dos cinco.");
      if (!S.bossDead || S.mapId !== "vila" || !inVillageArea())
        return fail("A cerimônia só acontece com Eldrin, em Pedraverde, depois da queda de Malachar.");
      var estado = ceremonyState();
      if (estado !== mode) return fail("O momento da escolha já passou. Fale com Eldrin de novo.");
      if (mode === "troca" && S.player && S.player.class === classId)
        return fail("Este já é o seu caminho.");
      ensureLootState(); ensureChapter2State();
      var cls = classById(classId), info = CLASS_CEREMONY[classId];
      if (mode === "retorno") {
        /* Classe preservada: confirmação só registra a conclusão e
           a troca indisponível; inventário e equipamento não mudam. */
        if (!S.player || S.player.class !== classId)
          return fail("Este já é o seu caminho — a classe do ciclo anterior segue com você.");
        S.capitulo2 = true;
        if (!S.quests || typeof S.quests !== "object") S.quests = {};
        S.quests.cerimonia_eldrin = "done";
        S.quests[CEREMONY_SWAP] = "done";
        S.quests[CEREMONY_LEFT] = "done";
        var armaAtual = equippedItemForSlot("espada");
        return { ok: true, kitNames: [], equippedName: armaAtual ? armaAtual.name : null };
      }
      var primeira = mode === "escolha";
      var kitItems = [];
      if (primeira) {
        if (S.inventory.length + info.kit.length > 500)
          return fail("Não foi possível guardar todos os itens. A escolha ainda está em aberto.");
        for (var ki = 0; ki < info.kit.length; ki++) {
          var cat = KIT_ITEMS[info.kit[ki]];
          if (!cat || !isFinite(S.nextItemId + ki + 1))
            return fail("Não foi possível guardar todos os itens. A escolha ainda está em aberto.");
          kitItems.push({
            id: S.nextItemId + ki, slot: "espada", rarity: 0, level: S.lvl,
            name: cat.name, catalogId: info.kit[ki], weaponType: cat.weaponType,
            atk: cat.stats.atk, def: cat.stats.def, hp: cat.stats.hp, mp: cat.stats.mp
          });
        }
      }
      var oldWeapon = equippedItemForSlot("espada");
      var candidates = S.inventory.filter(function (it) { return it.slot === "espada"; })
        .concat(kitItems)
        .filter(function (it) { return cls.weapons.indexOf(itemWeaponType(it)) >= 0; });
      var best = null;
      candidates.forEach(function (it) {
        if (!best) { best = it; return; }
        var a = it.atk || 0, b = best.atk || 0;
        if (a > b) { best = it; return; }
        if (a < b) return;
        if (best === oldWeapon) return; // empate: fica a equipada, se permitida
        if (it === oldWeapon) { best = it; return; }
        var mainId = info.kit[0];
        if (it.catalogId === mainId && best.catalogId !== mainId) best = it;
      });
      var countAfter = equippedCount() + (best ? 1 : 0) - (oldWeapon ? 1 : 0);
      var tierAfter = countAfter >= 4;
      var dAtk = (best ? best.atk || 0 : 0) - (oldWeapon ? oldWeapon.atk || 0 : 0);
      var dDef = (best ? best.def || 0 : 0) - (oldWeapon ? oldWeapon.def || 0 : 0);
      var dHp = (best ? best.hp || 0 : 0) - (oldWeapon ? oldWeapon.hp || 0 : 0);
      var dMp = (best ? best.mp || 0 : 0) - (oldWeapon ? oldWeapon.mp || 0 : 0);
      if (tierAfter && !S.setTier4Applied) { dDef += 1; dHp += 10; }
      if (!tierAfter && S.setTier4Applied) { dDef -= 1; dHp -= 10; }
      /* --- aplicação (uma transição) --- */
      kitItems.forEach(function (it) { S.inventory.push(it); });
      S.nextItemId += kitItems.length;
      var cerCons = (primeira && info.consumable) ? grantRestorativeOrGold(info.consumable.counter, 1) : null;
      if (best) S.equipped.espada = best.id; else delete S.equipped.espada;
      S.atk += dAtk; S.def += dDef; S.maxHp += dHp; S.maxMp += dMp;
      if (S.maxHp < 1) S.maxHp = 1;
      if (S.maxMp < 0) S.maxMp = 0;
      S.setTier4Applied = tierAfter;
      S.player.class = classId;
      S.capitulo2 = true;
      if (!S.quests || typeof S.quests !== "object") S.quests = {};
      if (primeira) {
        S.quests.cerimonia_eldrin = "done";
        S.quests[CEREMONY_SWAP] = "none";
        S.quests[CEREMONY_LEFT] = "none";
      } else {
        S.quests[CEREMONY_SWAP] = "done";
      }
      var kitNames = kitItems.map(function (it) { return it.name; });
      if (cerCons) kitNames.push(cerCons.given ? info.consumable.name : info.consumable.name + " (" + cerCons.gold + " de ouro, bolsa cheia)");
      return { ok: true, kitNames: kitNames, equippedName: best ? best.name : null };
    }



