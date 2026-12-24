    /* ---------- Missões secundárias e conquistas (2.0) ---------- */
    var QUESTS = [
      { id: "slimes",  giver: "lia",   giverName: "Lia",   name: "Slimes demais!",      desc: "Derrote 4 Slimes Verdes na floresta para a Lia.",        type: "slime",  target: 4, rewardText: "25 de ouro" },
      { id: "goblins", giver: "borin", giverName: "Borin", name: "Ferramentas roubadas", desc: "Derrote 3 Goblins Saqueadores para o Borin.",             type: "goblin", target: 3, rewardText: "40 de ouro e 1 poção" },
      { id: "shrooms", giver: "mira",  giverName: "Mira",  name: "Cogumelos da lua",     desc: "Colete 3 cogumelos brilhantes na floresta para a Mira.", type: "shroom", target: 3, rewardText: "2 Elixires" }
    ];
    var ACHIEVEMENTS = [
      { id: "firstblood", name: "Primeiro sangue",   desc: "Vença a primeira batalha." },
      { id: "slayer10",   name: "Caçador de monstros", desc: "Derrote 10 monstros." },
      { id: "lvl5",       name: "Veterano",          desc: "Alcance o nível 5." },
      { id: "rich",       name: "Bolsa cheia",       desc: "Junte 150 de ouro de uma vez." },
      { id: "chest1",     name: "Caça-tesouros",     desc: "Abra o baú escondido junto ao lago." },
      { id: "crypt",      name: "Passos no escuro",  desc: "Entre na Cripta Sombria." },
      { id: "king",       name: "Usurpador",         desc: "Derrote o Rei Esqueleto." },
      { id: "quests3",    name: "Amigo da vila",     desc: "Complete as 3 missões secundárias." },
      { id: "dragon",     name: "Matador de dragões", desc: "Derrote Malachar e recupere a Lâmina." },
      { id: "j_festival", name: "Noite de bandeirolas", desc: "Participe do Festival da Maré." },
      { id: "j_cancoes", name: "Canção inteira", desc: "Reúna os 6 versos das Canções de Aldenor." },
      { id: "j_vizinhos", name: "Bom vizinho", desc: "Feche a cadeia Vizinhos." },
      { id: "j_juramento", name: "Palavra dada", desc: "Faça o Juramento da sua classe (só título)." },
      { id: "j_mare", name: "Pés na areia molhada", desc: "Viva uma Maré Baixa na Costa (vale daqui pra frente)." },
      { id: "j_vigilia", name: "Quem fica acordado", desc: "Complete a vigília do refúgio." },
      { id: "j_eclipse", name: "Coroa carmesim", desc: "Viva um eclipse da Lua Sangrenta (vale daqui pra frente)." },
      { id: "j_colecionador", name: "Troca na lanterna", desc: "Troque com o Colecionador de Olhos." }
    ];
    function questById(id) { for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i].id === id) return QUESTS[i]; return null; }
    /* ============================================================
       CAPÍTULO II — FASE 0: FUNDAÇÃO DE DADOS
       Tabelas CLASSES/SKILLS/ENEMIES_TIER2/ITEMS_TIER2, modelo de
       distância 0/1/2 e trava da cerimônia de Eldrin. A Fase 1 liga
       classes, multiplicadores e a trava; skills, registros Tier 2
       e regiões novas seguem fora dos seletores do Capítulo I
       (encontros, drops, lojas, Borin) até as fases seguintes.
       ============================================================ */
    var CLASSES = [
      { id: "cavaleiro",   name: "Cavaleiro",   role: ["Aguenta mais golpes.", "Tem pouco MP."],
        mult: { hp: 1.25, mp: 0.70, atk: 0.95, def: 1.30 }, weapons: ["espada"], baseCrit: 0.05, magicPowerFactor: null },
      { id: "patrulheiro", name: "Patrulheiro", role: ["Tem crítico alto.", "O arco perde o alcance quando engajado."],
        mult: { hp: 0.85, mp: 0.90, atk: 1.05, def: 0.85 }, weapons: ["arco", "adaga"], baseCrit: 0.25, magicPowerFactor: null },
      { id: "mago",        name: "Mago",        role: ["Tem alto poder mágico.", "Tem pouca defesa."],
        mult: { hp: 0.75, mp: 1.50, atk: 0.85, def: 0.75 }, weapons: ["cajado"], baseCrit: 0.05, magicPowerFactor: 1.4 },
      { id: "ladino",      name: "Ladino",      role: ["Tem ATK alto.", "Possui DEF baixa."],
        mult: { hp: 0.85, mp: 0.90, atk: 1.15, def: 0.80 }, weapons: ["adaga"], baseCrit: 0.15, magicPowerFactor: null },
      { id: "clerigo",     name: "Bardo",       role: ["Cura cantando.", "Encanta com crítico alto."],
        mult: { hp: 1.00, mp: 1.35, atk: 0.95, def: 1.00 }, weapons: ["maca"], baseCrit: 0.15, magicPowerFactor: null }
    ];
    var CLASS_IDS = CLASSES.map(function (c) { return c.id; });
    function classById(id) {
      for (var i = 0; i < CLASSES.length; i++) if (CLASSES[i].id === id) return CLASSES[i];
      return CLASSES[0];
    }
    /* Distância abstrata do encontro: 0 engajado, 1 alcance, 2 longe.
       range é par inclusivo [min,max]; acerta se min <= distance <= max.
       distance é estado da instância do inimigo — fora do save. */
    var WEAPON_RANGES = {
      espada: { range: [0, 0], mpCost: 0, counter: true },
      adaga:  { range: [0, 0], mpCost: 0, counter: true },
      maca:   { range: [0, 0], mpCost: 0, counter: false },
      arco:   { range: [1, 2], mpCost: 0, counter: false },
      cajado: { range: [0, 2], mpCost: 2, counter: false }
    };
    /* Fase 2: rótulos da distância e distância inicial por
       comportamento quando o encontro/catálogo não declara uma. */
    var DISTANCE_LABELS = ["Engajado", "Alcance", "Longe"];
    var BEHAVIOR_DISTANCE = { corpo_a_corpo: 0, curandeiro: 0, a_distancia: 2, conjurador: 2 };
    function validDistance(d) { return d === 0 || d === 1 || d === 2; }
    function rangeAllows(range, distance) {
      return !!range && validDistance(distance) && distance >= range[0] && distance <= range[1];
    }
    /* Lista fixa por classe: assinatura no nível 4; as posições
       8/12/16/20/24 ficam reservadas, sem registros nesta fase. */
    var SKILL_UNLOCK_LEVELS = [4, 8, 12, 16, 20, 24];
    var SKILLS = [
      { id: "ataque",          name: "Ataque",          class: null,          type: "arma",   cost: { mp: 0, cooldown: 0 }, target: "inimigo",  range: [0, 2], power: 1.0, effect: "usar_arma", unlockLevel: 1, desc: "Ataca com a arma equipada." },
      { id: "golpe_giratorio", name: "Golpe Giratório", class: "cavaleiro",   type: "fisico", cost: { mp: 4, cooldown: 0 }, target: "inimigos", range: [0, 0], power: 1.2, effect: null, unlockLevel: 4, desc: "Atinge todos os engajados e atordoa por 1 turno." },
      { id: "tiro_potente",    name: "Tiro Potente",    class: "patrulheiro", type: "fisico", cost: { mp: 4, cooldown: 0 }, target: "inimigo",  range: [1, 2], power: 1.8, effect: null, unlockLevel: 4, desc: "Flecha potente: causa lentidão e perfura a couraça de chefes." },
      { id: "bola_de_fogo",    name: "Bola de Fogo",    class: "mago",        type: "magico", cost: { mp: 4, cooldown: 0 }, target: "inimigo",  range: [0, 2], power: 1.0, effect: null, unlockLevel: 4, desc: "Explosão de fogo; no Cap. II aplica queimadura." },
      { id: "golpe_furtivo",   name: "Golpe Furtivo",   class: "ladino",      type: "fisico", cost: { mp: 4, cooldown: 0 }, target: "inimigo",  range: [0, 0], power: 1.6, effect: null, unlockLevel: 4, desc: "Golpe forte no engajado; aplica veneno." },
      { id: "cura",            name: "Canção Restauradora", class: "clerigo",     type: "cura",   cost: { mp: 5, cooldown: 0 }, target: "usuario",  range: [0, 0], power: 1.0, effect: null, unlockLevel: 4, desc: "Canta. Restaura até 18 de HP." }
    ];
    /* Inimigos Tier 2 (Costa/Minas): catálogo separado dos encontros
       do Capítulo I — sem sprite nem spawn nesta fase. */
    var ENEMIES_TIER2 = [
      { id: "saqueador_da_costa",  name: "Saqueador da Costa",  tier: 2, boss: false, hp: 52,  atk: 15, def: 2, behavior: "corpo_a_corpo", status: "sangramento",  counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0 },
      { id: "batedor_alado",       name: "Batedor Alado",       tier: 2, boss: false, hp: 38,  atk: 14, def: 1, behavior: "a_distancia",   status: "lentidao",     counter: { id: "voador",       attackType: "arco",   rawMult: 1.5 },  distance: 2 },
      { id: "brutamontes_da_mina", name: "Brutamontes da Mina", tier: 2, boss: false, hp: 46,  atk: 17, def: 4, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado",     attackType: "fisico", rawMult: 0.75 }, distance: 0 },
      { id: "conjurador_da_costa", name: "Conjurador da Costa", tier: 2, boss: false, hp: 36,  atk: 16, def: 0, behavior: "conjurador",    status: "queimadura",   counter: { id: "defesa_baixa", attackType: null,     rawMult: null }, distance: 2 },
      { id: "guardiao_da_mina",    name: "Guardião da Mina",    tier: 2, boss: true,  hp: 145, atk: 19, def: 3, behavior: "corpo_a_corpo", status: "lentidao", counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0 },
      /* Fase 3 — Costa do Naufrágio: nomes/IDs do plano mapeados aos
         arquétipos da Fase 0. XP/ouro = base do arquétipo equivalente
         do Capítulo I × 1,5 (arredondado ao creditar): Brigão←Goblin
         (15/13→23/20), Harpia/Arqueiro←Morcego (14/9→21/14),
         Caranguejo←Golem (34/26→51/39), Afogado←Esqueleto
         (24/19→36/29), Rainha←Rei Esqueleto (75/90→113/135). */
      { id: "harpia_da_costa",    name: "Harpia da Costa",     tier: 2, boss: false, hp: 38,  atk: 14, def: 1, behavior: "a_distancia",   status: "lentidao",     counter: { id: "voador",       attackType: "arco",   rawMult: 1.5 },  distance: 2, archetype: "batedor_alado",       xp: 21,  gold: 14 },
      { id: "brigao_do_naufragio",name: "Brigão do Naufrágio", tier: 2, boss: false, hp: 52,  atk: 15, def: 2, behavior: "corpo_a_corpo", status: "sangramento",  counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0, archetype: "saqueador_da_costa",  xp: 23,  gold: 20 },
      { id: "arqueiro_renegado",  name: "Arqueiro Renegado",   tier: 2, boss: false, hp: 38,  atk: 14, def: 1, behavior: "a_distancia",   status: "queimadura",   counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 2, archetype: "batedor_alado",       xp: 21,  gold: 14 },
      { id: "caranguejo_blindado",name: "Caranguejo Blindado", tier: 2, boss: false, hp: 46,  atk: 17, def: 4, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado",     attackType: "fisico", rawMult: 0.75 }, distance: 0, archetype: "brutamontes_da_mina", xp: 51,  gold: 39 },
      { id: "afogado",            name: "Afogado",             tier: 2, boss: false, hp: 36,  atk: 16, def: 0, behavior: "conjurador",    status: "queimadura",   counter: { id: "defesa_baixa", attackType: null,     rawMult: null }, distance: 2, archetype: "conjurador_da_costa", xp: 36,  gold: 29 },
      { id: "sentinela_do_farol", name: "Sentinela do Farol", tier: 2, boss: false, elite: true, hp: 68, atk: 15, def: 2, behavior: "a_distancia", status: "enfraquecer", counter: { id: "engajamento", attackType: null, rawMult: null }, distance: 0, archetype: "sentinela_do_farol", xp: 45, gold: 34 },
      { id: "enguia_de_vidro", name: "Enguia de Vidro", tier: 2, boss: false, hp: 40, atk: 13, def: 1, behavior: "a_distancia", status: "atordoamento", counter: { id: "engajamento", attackType: null, rawMult: null }, distance: 1, archetype: "enguia_de_vidro", xp: 24, gold: 16 },
      { id: "harpia_rainha",      name: "Harpia Rainha",       tier: 2, boss: true,  hp: 95,  atk: 13, def: 3, behavior: "corpo_a_corpo", status: "lentidao", counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0, archetype: "harpia_rainha",    xp: 113, gold: 135 },
      /* Minas de Brasa: arquétipos da Fase 0 com nomes da região.
         XP/ouro = base do arquétipo equivalente do Capítulo I × 1,5:
         Golem/Capataz←Golem de Pedra (34/26→51/39), Salamandra←
         Goblin (15/13→23/20), Cultista←Esqueleto (24/19→36/29),
         Morcego←Morcego da Cripta (14/9→21/14), Forjador←Rei
         Esqueleto (75/90→113/135), com HP/ATK do chefe em 135/18. */
      { id: "golem_de_cinza",     name: "Golem de Cinza",      tier: 2, boss: false, hp: 46,  atk: 17, def: 4, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado",     attackType: "fisico", rawMult: 0.75 }, distance: 0, archetype: "brutamontes_da_mina", xp: 51,  gold: 39 },
      { id: "salamandra_de_brasa",name: "Salamandra de Brasa", tier: 2, boss: false, hp: 52,  atk: 15, def: 2, behavior: "corpo_a_corpo", status: "sangramento",  counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0, archetype: "saqueador_da_costa",  xp: 23,  gold: 20 },
      { id: "cultista_da_forja",  name: "Cultista da Forja",   tier: 2, boss: false, hp: 36,  atk: 16, def: 0, behavior: "conjurador",    status: "queimadura",   counter: { id: "defesa_baixa", attackType: null,     rawMult: null }, distance: 2, archetype: "conjurador_da_costa", xp: 36,  gold: 29 },
      { id: "morcego_de_fumaca",  name: "Morcego de Fumaça",   tier: 2, boss: false, hp: 38,  atk: 14, def: 1, behavior: "a_distancia",   status: "lentidao",     counter: { id: "voador",       attackType: "arco",   rawMult: 1.5 },  distance: 2, archetype: "batedor_alado",       xp: 21,  gold: 14 },
      { id: "capataz_possuido",   name: "Capataz Possuído",    tier: 2, boss: false, hp: 46,  atk: 17, def: 4, behavior: "corpo_a_corpo", status: "atordoamento", counter: { id: "blindado",     attackType: "fisico", rawMult: 0.75 }, distance: 0, archetype: "brutamontes_da_mina", xp: 51,  gold: 39 },
      { id: "mineira_afogada", name: "Mineira Afogada", tier: 2, boss: false, hp: 44, atk: 14, def: 2, behavior: "corpo_a_corpo", status: "lentidao", counter: { id: "anti_assinatura", attackType: null, rawMult: 0.6 }, distance: 0, archetype: "mineira_afogada", xp: 30, gold: 22 },
      { id: "verme_de_brasa", name: "Verme de Brasa", tier: 2, boss: false, elite: true, hp: 72, atk: 16, def: 3, behavior: "corpo_a_corpo", status: "queimadura", counter: { id: "engajamento", attackType: null, rawMult: null }, distance: 0, archetype: "verme_de_brasa", xp: 51, gold: 39 },
      { id: "forjador_cego",      name: "O Forjador Cego",     tier: 2, boss: true,  hp: 145, atk: 18, def: 3, behavior: "corpo_a_corpo", status: "lentidao", counter: { id: "engajamento",  attackType: null,     rawMult: null }, distance: 0, archetype: "guardiao_da_mina",    xp: 113, gold: 135 }
    ];
    /* Itens Tier 2: modelos de catálogo (id estável), separados dos
       IDs de instância de nextItemId. slot já mapeado aos slots
       nativos (arma→espada, torso→armadura, maos→luvas) e rarity ao
       índice de RARITIES (0 Comum, 1 Incomum, 2 Raro). Fora dos
       rolls de drop, da bagagem inicial e do menu de Borin. */
    var ITEMS_TIER2 = [
      { id: "espada_do_recruta", name: "Espada do Recruta", category: "arma",       slot: "espada",   weaponType: "espada", range: [0, 0], rarity: 0, stats: { atk: 1, def: 1 }, effect: null, source: "Inicial · Cavaleiro", upgradeStat: "atk" },
      { id: "arco_do_recruta",   name: "Arco do Recruta",   category: "arma",       slot: "espada",   weaponType: "arco",   range: [1, 2], rarity: 0, stats: { atk: 1 },         effect: null, source: "Inicial · Patrulheiro", upgradeStat: "atk" },
      { id: "cajado_do_recruta", name: "Cajado do Recruta", category: "arma",       slot: "espada",   weaponType: "cajado", range: [0, 2], rarity: 0, stats: { hp: 1, mp: 1 },   effect: null, source: "Inicial · Mago", upgradeStat: "hp" },
      { id: "adaga_do_recruta",  name: "Adaga do Recruta",  category: "arma",       slot: "espada",   weaponType: "adaga",  range: [0, 0], rarity: 0, stats: { atk: 1 },         effect: null, source: "Inicial · Ladino e reserva do Patrulheiro", upgradeStat: "atk" },
      { id: "maca_do_recruta",   name: "Alaúde do Recruta",   category: "arma",       slot: "espada",   weaponType: "maca",   range: [0, 0], rarity: 0, stats: { def: 1 },         effect: null, source: "Inicial · Bardo", upgradeStat: "def" },
      { id: "espada_salina",     name: "Espada Salina",     category: "arma",       slot: "espada",   weaponType: "espada", range: [0, 0], rarity: 1, stats: { atk: 2 },         effect: null, source: "Costa", upgradeStat: "atk" },
      { id: "arco_da_mare",      name: "Arco da Maré",      category: "arma",       slot: "espada",   weaponType: "arco",   range: [1, 2], rarity: 1, stats: { def: 1 },         effect: null, source: "Costa", upgradeStat: "atk" },
      { id: "cajado_de_cristal", name: "Cajado de Cristal", category: "arma",       slot: "espada",   weaponType: "cajado", range: [0, 2], rarity: 1, stats: { mp: 2 },          effect: null, source: "Minas", upgradeStat: "atk" },
      { id: "adaga_da_mare",     name: "Adaga da Maré",     category: "arma",       slot: "espada",   weaponType: "adaga",  range: [0, 0], rarity: 1, stats: { def: 1 },         effect: null, source: "Costa", upgradeStat: "atk" },
      { id: "maca_da_mina",      name: "Alaúde da Mina",      category: "arma",       slot: "espada",   weaponType: "maca",   range: [0, 0], rarity: 1, stats: { atk: 2 },         effect: null, source: "Minas", upgradeStat: "atk" },
      { id: "colete_da_costa",   name: "Colete da Costa",   category: "armadura",   slot: "armadura", weaponType: null,     range: null,   rarity: 0, stats: { hp: 3 },          effect: null, source: "Costa", upgradeStat: "hp" },
      { id: "manto_da_mare",     name: "Manto da Maré",     category: "armadura",   slot: "armadura", weaponType: null,     range: null,   rarity: 1, stats: { mp: 2 },          effect: null, source: "Costa", upgradeStat: "mp" },
      { id: "couraca_da_mina",   name: "Couraça da Mina",   category: "armadura",   slot: "armadura", weaponType: null,     range: null,   rarity: 1, stats: { def: 2 },         effect: null, source: "Minas", upgradeStat: "def" },
      { id: "luvas_da_mina",     name: "Luvas da Mina",     category: "armadura",   slot: "luvas",    weaponType: null,     range: null,   rarity: 0, stats: { mp: 1, def: 1 },  effect: null, source: "Minas", upgradeStat: "mp" },
      { id: "anel_da_mare",      name: "Anel da Maré",      category: "acessorio",  slot: "anel",     weaponType: null,     range: null,   rarity: 1, stats: { atk: 1, mp: 2 },  effect: null, source: "Costa", upgradeStat: "mp" },
      { id: "anel_da_mina",      name: "Anel da Mina",      category: "acessorio",  slot: "anel",     weaponType: null,     range: null,   rarity: 1, stats: { def: 1, hp: 2 },  effect: null, source: "Minas", upgradeStat: "hp" },
      { id: "amuleto_da_costa",  name: "Amuleto da Costa",  category: "acessorio",  slot: "amuleto",  weaponType: null,     range: null,   rarity: 0, stats: { hp: 1, mp: 1 },   effect: null, source: "Costa", upgradeStat: "mp" },
      { id: "tonico_salino",     name: "Tônico Salino",     category: "consumivel", slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: { mp: 6 },        source: "Costa", upgradeStat: null },
      { id: "infusao_da_mare",   name: "Rum de Cura",   category: "consumivel", slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: { hp: 10, mp: 2 }, source: "Costa", upgradeStat: null },
      { id: "balsamo_da_mina",   name: "Bálsamo da Mina",   category: "consumivel", slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: { hp: 15, mp: 1 }, source: "Minas", upgradeStat: null },
      { id: "sal_mineral",       name: "Casca Rígida",       category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Costa", upgradeStat: null },
      { id: "fibra_costeira",    name: "Fibra Costeira",    category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Costa", upgradeStat: null },
      { id: "minerio_das_minas", name: "Minério do Amanhecer", category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Minas", upgradeStat: null },
      { id: "lasca_de_cristal",  name: "Lasca de Cristal",  category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Minas", upgradeStat: null },
      { id: "insignia_do_saqueador", name: "Insígnia do Saqueador", category: "trofeu", slot: null,     weaponType: null,     range: null,   rarity: 1, stats: {},                 effect: null, source: "Saqueador da Costa", upgradeStat: null },
      { id: "pena_do_batedor",   name: "Pena de Tempestade", category: "material",     slot: null,       weaponType: null,     range: null,   rarity: 1, stats: {},                 effect: null, source: "Batedor Alado", upgradeStat: null },
      { id: "selo_do_guardiao",  name: "Selo do Guardião",  category: "trofeu",     slot: null,       weaponType: null,     range: null,   rarity: 2, stats: {},                 effect: null, source: "Guardião da Mina", upgradeStat: null },
      { id: "escama_ignea",      name: "Escama Ígnea",      category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Minas", upgradeStat: null },
      { id: "asa_de_fumaca",     name: "Asa de Fumaça",     category: "material",   slot: null,       weaponType: null,     range: null,   rarity: 0, stats: {},                 effect: null, source: "Minas", upgradeStat: null }
    ];
    /* ============================================================
       CAPÍTULO II — FASE 5: SISTEMAS DE DESAFIO (dados)
       Gate: nenhuma escolha falsa. Oito status, quatro elementos
       em pares (fogo↔gelo, luz↔sombra; ×2 oposto, ×0,5 mesmo,
       ×0 imune), ataques grandes com cadeados 1–3 nas rodadas
       1, 4, 7, …, chefes que aceitam todos os status enfraquecidos
       (metade da duração, 1 vez por luta por status, nunca
       imunes), Relíquias de dificuldade, elites e economia.
       Tudo vale só no encontro do Capítulo II: o Capítulo I
       mantém combate, recompensas e inventário legados.
       ============================================================ */
    var STATUS_DEFS = {
      veneno:          { label: "Veneno",          duration: 4, tick: 3 },
      queimadura:      { label: "Queimadura",      duration: 2, tick: 4 },
      congelar_dormir: { label: "Congelar/dormir", duration: 2, tick: 0 },
      enfraquecer:     { label: "Enfraquecer",     duration: 2, tick: 0 },
      quebrar:         { label: "Quebrar",         duration: 2, tick: 0 },
      sangramento:     { label: "Sangramento",     duration: 3, tick: 3 },
      lentidao:        { label: "Lentidão",        duration: 2, tick: 0 },
      atordoamento:    { label: "Atordoamento",    duration: 2, tick: 0 }
    };
    var ELEMENT_LABELS = { fogo: "Fogo", gelo: "Gelo", luz: "Luz", sombra: "Sombra" };
    var ELEMENT_OPPOSITE = { fogo: "gelo", gelo: "fogo", luz: "sombra", sombra: "luz" };
    /* Armas regionais: elemento e status do ataque básico. Armas
       de recruta e presentes da cerimônia são neutros. Alaúde da
       Mina (r63): fogo/queimadura da brasa — sem isso o Clérigo
       era a única classe que nunca abria cadeado. */
    var WEAPON_ELEMENT_STATUS = {
      espada_salina:    { element: "luz",    status: "quebrar" },
      arco_da_mare:     { element: "luz",    status: "enfraquecer" },
      adaga_da_mare:    { element: "sombra", status: "sangramento" },
      cajado_de_cristal:{ element: "gelo",   status: "congelar_dormir" },
      maca_da_mina:     { element: "fogo",   status: "queimadura" }
    };
    function weaponElementStatus(item) {
      return item && item.catalogId ? WEAPON_ELEMENT_STATUS[item.catalogId] || null : null;
    }
    /* Ficha de desafio por arquétipo da Fase 0: afinidade (também é
       o elemento das cargas), imunidade e lista de ataques grandes
       na ordem de rotação. Variantes regionais herdam pelo campo
       archetype. O Forjador Cego é chefe roteirizado adicional sem
       ficha elemental: neutro a tudo, sem cargas, mas elegível aos
       oito status pela regra de chefe. */
    var ARCHETYPE_CHALLENGE = {
      saqueador_da_costa: { affinity: "luz", immune: [], charges: [
        { id: "corte_salino", name: "Corte Salino", statusOnHit: "sangramento",
          locks: [{ type: "status", value: "sangramento" }, { type: "elemento", value: "sombra" }] }
      ] },
      batedor_alado: { affinity: "sombra", immune: [], charges: [
        { id: "rasante", name: "Rasante", statusOnHit: "lentidao",
          locks: [{ type: "status", value: "lentidao" }, { type: "dano", value: 20 }] },
        { id: "rajada", name: "Rajada", statusOnHit: "lentidao",
          locks: [{ type: "status", value: "enfraquecer" }, { type: "elemento", value: "luz" }] }
      ] },
      brutamontes_da_mina: { affinity: "gelo", immune: [], charges: [
        { id: "martelada", name: "Martelada", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "quebrar" }, { type: "dano", value: 9 }] },
        { id: "esmagamento", name: "Esmagamento", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "atordoamento" }] },
        { id: "golpe_de_pedra", name: "Golpe de Pedra", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "queimadura" }, { type: "elemento", value: "fogo" }] }
      ] },
      conjurador_da_costa: { affinity: "fogo", immune: ["sombra"], charges: [
        { id: "labareda", name: "Labareda", statusOnHit: "queimadura",
          locks: [{ type: "status", value: "congelar_dormir" }, { type: "elemento", value: "gelo" }] }
      ] },
      sentinela_do_farol: { affinity: "luz", immune: [], charges: [
        { id: "feixe_do_farol", name: "Feixe do Farol", statusOnHit: "enfraquecer",
          locks: [{ type: "status", value: "enfraquecer" }, { type: "elemento", value: "sombra" }] }
      ] },
      enguia_de_vidro: { affinity: "luz", immune: [], charges: [
        { id: "descarga_de_vidro", name: "Descarga de Vidro", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "atordoamento" }, { type: "elemento", value: "gelo" }] }
      ] },
      harpia_rainha: { affinity: "luz", immune: [], charges: [
        { id: "ruptura_da_rainha", name: "Ruptura da Rainha", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "veneno" }, { type: "elemento", value: "sombra" },
                  { type: "dano", value: 20 }] }
      ] },
      mineira_afogada: { affinity: "gelo", immune: [], charges: [
        { id: "picaretada_fria", name: "Picaretada Fria", statusOnHit: "lentidao",
          locks: [{ type: "status", value: "lentidao" }, { type: "elemento", value: "fogo" }] }
      ] },
      verme_de_brasa: { affinity: "fogo", immune: [], charges: [
        { id: "carga_de_brasa", name: "Carga de Brasa", statusOnHit: "queimadura",
          locks: [{ type: "status", value: "queimadura" }, { type: "elemento", value: "gelo" }] }
      ] },
      guardiao_da_mina: { affinity: "luz", immune: [], charges: [
        { id: "ruptura_do_guardiao", name: "Ruptura do Guardião", statusOnHit: "atordoamento",
          locks: [{ type: "status", value: "veneno" }, { type: "elemento", value: "sombra" },
                  { type: "dano", value: 20 }] }
      ] }
    };
    function challengeOf(rec) {
      if (!rec || rec.id === "forjador_cego") return null;
      return ARCHETYPE_CHALLENGE[rec.archetype || rec.id] || null;
    }
    /* Fator elemental no receptor: imune ×0 (antes do piso da
       fórmula), oposto à afinidade ×2, mesmo elemento ×0,5.
       Correção pós-Fase 7 (gate de chefes 8–12 ações): a couraça
       de chefe elimina a fraqueza (×1,0) e atenua a resistência
       (×0,85) contra chefes Tier 2. Sem isso o counter sombra ×2
       da Adaga da Maré derrubava a Rainha em 5 ações para o
       Ladino, enquanto as armas de luz (resistidas ×0,5)
       empurravam Cavaleiro/Patrulheiro para fora da faixa pelo
       outro lado. O elemento do counter ainda abre o cadeado e
       aplica o status; só o multiplicador de dano some.
       Inimigos comuns mantêm ×2/×0,5 e a imunidade segue ×0. */
    function elementFactor(element, rec) {
      return AldenorCore.elementFactorOf(element, rec);
    }
    function lockLabel(lock) {
      if (lock.type === "status") return STATUS_DEFS[lock.value].label.toLowerCase();
      if (lock.type === "elemento") return ELEMENT_LABELS[lock.value].toLowerCase();
      return "dano ≥ " + lock.value;
    }
    function chargeLockText(ataque) {
      return ataque.locks.map(lockLabel).join(" · ");
    }
    /* Status num portador (instância inimiga ou b.heroStatus):
       mesmo status ativo não acumula nem renova; chefe aceita com
       max(1, floor(duração/2)) e uma aplicação aceita por status
       por luta — falha preserva a oportunidade. */
    function applyStatusEffect(holder, statusId, isBoss) {
      return AldenorCore.applyStatusEffectOf(holder, statusId, {
        isBoss: !!isBoss,
        isHero: holder === (S.battle && S.battle.heroStatus)
      });
    }
    function removeStatusEffect(holder, statusId) {
      if (!holder) return;
      if (holder.efeitos) delete holder.efeitos[statusId];
      if (holder.efeitosOrdem)
        holder.efeitosOrdem = holder.efeitosOrdem.filter(function (x) { return x !== statusId; });
    }
    function hasStatus(holder, statusId) {
      return !!(holder && holder.efeitos && holder.efeitos[statusId] > 0);
    }
    function controlledByStatus(holder) {
      return hasStatus(holder, "atordoamento") || hasStatus(holder, "congelar_dormir");
    }
    /* Fim da fase do afetado (inclusive pulada): perda periódica e
       uma unidade de duração, na ordem de aplicação, encerrando na
       derrota. applyDamage(dano, statusId) devolve se o afetado
       continua vivo. O fator é o preset quando o afetado é Kael. */
    function endPhaseStatus(holder, factor, applyDamage) {
      AldenorCore.endPhaseStatusOf(holder, factor, applyDamage);
    }
    /* Relíquias de dificuldade: um escalar por preset no raw
       inimigo contra Kael (e no tick inimigo), mais três relíquias
       individuais e o aperto cronometrado opcional. Persistidas na
       extensão desafio do payload v4; capturadas ao iniciar a luta. */
    var DESAFIO_PRESETS = {
      conto:    { label: "Conto",    factor: 0.65 },
      aventura: { label: "Aventura", factor: 1.0 },
      desafio:  { label: "Desafio",  factor: 1.45 }
    };
    var DESAFIO_PRESET_IDS = ["conto", "aventura", "desafio"];
    function desafioDefaults() {
      return { preset: "aventura",
        reliquias: { vigor: false, semPocoes: false, semFuga: false }, aperto: false };
    }
    /* Defaults sem tocar em campos conhecidos válidos nem apagar
       campos desconhecidos da extensão. */
    function ensureDesafioState(st) {
      var o = st || S;
      if (!o) return o;
      if (!o.desafio || typeof o.desafio !== "object" || Array.isArray(o.desafio))
        o.desafio = desafioDefaults();
      var d = o.desafio;
      if (DESAFIO_PRESET_IDS.indexOf(d.preset) < 0) d.preset = "aventura";
      if (!d.reliquias || typeof d.reliquias !== "object" || Array.isArray(d.reliquias))
        d.reliquias = {};
      ["vigor", "semPocoes", "semFuga"].forEach(function (k) {
        if (typeof d.reliquias[k] !== "boolean") d.reliquias[k] = false;
      });
      if (typeof d.aperto !== "boolean") d.aperto = false;
      return o;
    }
    function desafioConfig(st) {
      return AldenorCore.desafioConfigOf(st || S);
    }
    /* Bolsa de restauração (playtest 21:59, r81): inventário até 99
       unidades somadas (poções, essências, elixires e regionais) em
       qualquer capítulo — antes o teto de 5 só valia após a cerimônia
       e a compra do Cap. I era infinita. Excedente de save antigo
       (>99) é preservado e usável; entradas novas esperam abrir
       espaço. O freio de batalha é outro: 3 consumíveis/batalha. */
    var RESTORATIVE_BAG_IDS = ["tonico_salino", "infusao_da_mare", "balsamo_da_mina"];
    var RESTORATIVE_CAP = 99;
    var BATTLE_CONSUMABLE_LIMIT = 3;
    /* Valor de revenda do excedente de recompensa (metade do preço,
       mesma regra da venda nas lojas — r86): missão nunca trava com
       a bolsa cheia, o que não cabe vira ouro declarado. */
    var RESTORATIVE_GOLD_VALUE = { potions: 7, potionsMaior: 12, ess: 6, elixirs: 13,
      tonico_salino: 4, infusao_da_mare: 6, balsamo_da_mina: 9 };
    function restorativeCount() {
      ensureBagState();
      var n = (S.potions || 0) + (S.potionsMaior || 0) + (S.ess || 0) + (S.elixirs || 0);
      RESTORATIVE_BAG_IDS.forEach(function (id) { n += S.bag[id] || 0; });
      return n;
    }
    function restorativeFits(n) {
      return restorativeCount() + (n || 1) <= RESTORATIVE_CAP;
    }
    function restorativeRoom() {
      return Math.max(0, RESTORATIVE_CAP - restorativeCount());
    }
    /* Concede até n unidades do contador/bolsa; excedente vira ouro.
       Devolve {given, gold} para a mensagem declarar a conversão. */
    function grantRestorativeOrGold(key, n) {
      var given = Math.min(n, restorativeRoom());
      if (given > 0) {
        if (key === "potions" || key === "potionsMaior" || key === "ess" || key === "elixirs") S[key] = (S[key] || 0) + given;
        else addBag(key, given);
      }
      var gold = (n - given) * (RESTORATIVE_GOLD_VALUE[key] || 0);
      if (gold > 0) { S.gold += gold; checkRich(); }
      return { given: given, gold: gold };
    }
    /* Plural de turnos sem "(s)" (r88, L6-8). */
    function turnosText(n) { return n + (n === 1 ? " turno" : " turnos"); }
    function battleConsumablesLeft(b) {
      return Math.max(0, BATTLE_CONSUMABLE_LIMIT - ((b && b.consumablesUsed) || 0));
    }
    function restorativeCapText() {
      return "Bolsa de restauração cheia (" + restorativeCount() + "/" +
        RESTORATIVE_CAP + "): use um consumível para abrir espaço.";
    }
    function isRestorativeCatalogId(id) {
      if (id === "elixir_mp" || id === "pocao_maior") return true;
      var c = catalogItem(id);
      return !!(c && c.category === "consumivel" && c.effect &&
        (c.effect.hp || c.effect.mp));
    }

