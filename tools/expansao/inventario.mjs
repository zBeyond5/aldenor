// Expansão A Ordem de Malachar · prompt 02 (R00): inventário reutilizável
// por ID, gerado deterministicamente das fontes reais. Nenhuma regra nova:
// lê a extração canônica existente (src/coop/protocolo/gen-world-data.mjs, que usa
// parseWorldData/parseSoloData) e literais declarados em src/game/* via
// extractVar (parser sem eval de src/coop/servidor/campaign.js).
// Uso: node tools/expansao/inventario.mjs [--check]
//   sem flag: (re)gera docs/expansao/INVENTARIO.json e INVENTARIO.md
//   --check : falha se o arquivo em disco divergir da geração atual
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractCanonicalData } from "../../src/coop/protocolo/gen-world-data.mjs";
import { extractVar } from "../../src/coop/servidor/campaign.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");
const sorted = (rows) => rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const row = (id, fonte, dono, extra = {}) => ({ id, fonte, dono, ...extra });

export function buildInventory() {
  const { world, solo } = extractCanonicalData();
  const missoesSrc = read("src/game/combate/02-missoes-classes-e-combate.js");
  const grafoSrc = read("src/game/mundo/05-grafo-e-dialogos.js");
  const classes = extractVar(missoesSrc, "CLASSES");
  const skills = extractVar(missoesSrc, "SKILLS");
  const statusDefs = extractVar(missoesSrc, "STATUS_DEFS");
  const achievements = extractVar(missoesSrc, "ACHIEVEMENTS");
  const weaponRanges = extractVar(missoesSrc, "WEAPON_RANGES");
  const graph = extractVar(grafoSrc, "WORLD_GRAPH", {
    COSTA_MAP_ID: "costa_do_naufragio", FAROL_MAP_ID: "interior_do_farol",
    MINAS_MAP_ID: "minas_de_brasa", CORACAO_MAP_ID: "coracao_da_mina",
    GALERIA_MAP_ID: "galeria_inundada",
  });

  const enemies = Object.entries(solo.enemies);
  const especies = sorted(enemies.map(([id, e]) => row(id,
    e.chapter === 2 ? "src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2"
                    : "src/game/01-animacoes-e-icones.js:ENEMIES",
    "catalogo-imutavel", { nome: e.name, capitulo: e.chapter, chefe: !!e.boss, elite: !!e.elite })));
  const variantes = sorted(enemies
    .filter(([, e]) => e.archetype || e.elite)
    .map(([id, e]) => row(id, "src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2",
      "catalogo-imutavel", { arquetipo: e.archetype || null, elite: !!e.elite })));
  const chefes = sorted(enemies.filter(([, e]) => e.boss)
    .map(([id, e]) => row(id, "src/game/01/02 (ENEMIES/ENEMIES_TIER2)", "catalogo-imutavel",
      { nome: e.name, capitulo: e.chapter })));

  // Missões: secundárias declaradas + marcas de progresso lidas no código
  // (quests.<id>) + quests do mundo coop (src/coop/servidor/campaign.js defaultWorld).
  const questIds = new Map();
  for (const q of solo.quests)
    questIds.set(q.id, row(q.id, "src/game/02-missoes-classes-e-combate.js:QUESTS",
      "progresso-salvo", { nome: q.name, recompensa: q.rewardText, alvo: q.target }));
  const campaignSrc = read("src/coop/servidor/campaign.js");
  for (const src of [missoesSrc, read("src/game/sistemas/03-progressao-e-cerimonia.js"),
                     read("src/game/mundo/04-costa-e-minas.js"),
                     read("src/game/mundo/16-dialogos-da-costa-e-de-eldrin.js"), campaignSrc]) {
    for (const m of src.matchAll(/quests\.([a-z][a-z0-9_]*)/g)) {
      if (!questIds.has(m[1]))
        questIds.set(m[1], row(m[1], "marca quests.* em src/game/*", "progresso-salvo", {}));
    }
    for (const m of src.matchAll(/"((?:costa|minas)_[a-z_]+)"/g)) {
      if (!questIds.has(m[1]))
        questIds.set(m[1], row(m[1], "marca regional em src/game/04/16", "progresso-salvo", {}));
    }
  }
  questIds.delete("for");
  const missoes = sorted([...questIds.values()]);

  const recompensas = [];
  for (const q of solo.quests)
    recompensas.push(row(`quest:${q.id}`, "src/game/02:QUESTS.rewardText", "catalogo-imutavel",
      { texto: q.rewardText }));
  for (const [pool, fonte] of [["costaLoot", "src/game/04-costa-e-minas.js:COSTA_LOOT"],
                               ["minasLoot", "src/game/04-costa-e-minas.js:MINAS_LOOT"]]) {
    for (const foe of Object.keys(solo[pool]))
      recompensas.push(row(`loot:${foe}`, fonte, "catalogo-imutavel",
        { raridades: Object.keys(solo[pool][foe]).sort() }));
  }
  for (const [id, e] of enemies)
    recompensas.push(row(`vitoria:${id}`, "ficha do inimigo (xp/gold)", "catalogo-imutavel",
      { xp: e.xp, ouro: e.gold }));

  const eventos = sorted([
    row("lua_sangrenta", "src/shared/expansao/lua-sangrenta.js", "campanha", {}),
    row("festival_da_mare", "core/vila-jornada.js:festivalOf", "campanha", {}),
    row("mare_baixa", "core/rules.js:mareBaixaOf", "campanha", {}),
    row("tremor", "core/rules.js:tremorOf", "campanha", {}),
    ...Object.keys(solo.costaEncounters).map((id) =>
      row(`encontro:${id}`, "src/game/04:COSTA_ENCOUNTERS", "campanha", {})),
    ...Object.keys(solo.minasEncounters).map((id) =>
      row(`encontro:${id}`, "src/game/04:MINAS_ENCOUNTERS", "campanha", {})),
  ]);

  const categorias = {
    especies, variantes, chefes, eventos,
    recompensas: sorted(recompensas),
    talentos: sorted(solo.talents.map((t) =>
      row(t.id, "src/game/21-menu.js:TALENTS", "jogador", { nome: t.name, descricao: t.desc }))),
    pontos: sorted([
      row("talentPts", "src/game/06-estado-e-equipamentos.js:newGame", "jogador", {}),
      row("skillPoints", "src/game/06:newGame / 03:ensureChapter2State", "jogador", {}),
      row("fragments", "src/game/06:newGame", "jogador", {}),
    ]),
    missoes,
    estados: sorted([
      ...Object.entries(statusDefs).map(([id, s]) =>
        row(id, "src/game/02:STATUS_DEFS", "sessao-batalha", { rotulo: s.label, duracao: s.duration })),
      row("quest:none|active|done", "src/game/22-salvamento.js:validatePayload", "progresso-salvo", {}),
      row("cerimonia:aguardando|escolha|troca|permanente|retorno", "src/game/03:ceremonyState", "progresso-salvo", {}),
    ]),
    mecanicasEnsinaveis: sorted([
      ...skills.map((s) => row(`habilidade:${s.id}`, "src/game/02:SKILLS", "catalogo-imutavel",
        { classe: s.class, nivelDesbloqueio: s.unlockLevel })),
      ...Object.keys(weaponRanges).map((id) =>
        row(`alcance:${id}`, "src/game/02:WEAPON_RANGES", "catalogo-imutavel",
          { alcance: weaponRanges[id].range })),
      row("distancia:0|1|2", "src/game/02:DISTANCE_LABELS", "sessao-batalha", {}),
      row("defender", "core/combat.js + src/game/18", "sessao-batalha", {}),
      row("fugir", "core/combat.js + src/game/18", "sessao-batalha", {}),
      row("trocar-arma", "core/classes.js:swapErrorOf", "sessao-batalha", {}),
    ]),
    classes: sorted(classes.map((c) =>
      row(c.id, "src/game/02:CLASSES (+ core/classes.js)", "catalogo-imutavel",
        { nome: c.name, armas: c.weapons }))),
    habilidades: sorted(skills.map((s) =>
      row(s.id, "src/game/02:SKILLS", "catalogo-imutavel",
        { nome: s.name, classe: s.class, efeito: s.effect }))),
    itens: sorted([
      ...solo.items.map((i) => row(i.id, "src/game/02:ITEMS_TIER2", "catalogo-imutavel",
        { nome: i.name, slot: i.slot || null })),
      ...Object.keys(solo.kitItems).map((id) =>
        row(id, "src/game/03:KIT_ITEMS", "catalogo-imutavel", { nome: solo.kitItems[id].name })),
    ]),
    regioes: sorted(graph.maps.map((m) =>
      row(m.id, "src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps", "catalogo-imutavel",
        { nome: m.name, spawn: m.spawn }))),
    conquistas: sorted(achievements.map((a) =>
      row(a.id, "src/game/02:ACHIEVEMENTS", "jogador", { nome: a.name }))),
    zonas: sorted(graph.zones.map((z) =>
      row(z.id, "src/game/05:WORLD_GRAPH.zones", "catalogo-imutavel", { mapa: z.map }))),
  };

  return {
    versao: 1,
    geradoPor: "tools/expansao/inventario.mjs",
    fontes: [
      { caminho: "src/game/combate/02-missoes-classes-e-combate.js", tipo: "fonte", papel: "quests, classes, skills, inimigos tier2, itens tier2, status, desafio" },
      { caminho: "src/game/sistemas/03-progressao-e-cerimonia.js", tipo: "fonte", papel: "NG+, cerimônia, kit, fechamento Cap. II" },
      { caminho: "src/game/mundo/05-grafo-e-dialogos.js", tipo: "fonte", papel: "grafo do mundo e diálogos" },
      { caminho: "src/game/sistemas/06-estado-e-equipamentos.js", tipo: "fonte", papel: "estado inicial (newGame) e equipamentos" },
      { caminho: "src/game/arte/01-animacoes-e-icones.js", tipo: "fonte", papel: "ENEMIES Cap. I (ficha + apresentação)" },
      { caminho: "src/game/mundo/04-costa-e-minas.js", tipo: "fonte", papel: "encontros/loot/lojas Costa e Minas" },
      { caminho: "src/game/sistemas/22-salvamento.js", tipo: "fonte", papel: "save v4: codec, validação, autosave/backup" },
      { caminho: "core/*.js", tipo: "fonte", papel: "regras determinísticas puras (Core)" },
      { caminho: "src/coop/servidor/campaign.js + src/coop/servidor/room.js", tipo: "fonte", papel: "coop autoritativo: extração, estado canônico, persistência da dupla" },
      { caminho: "src/coop/protocolo/world-data.js", tipo: "gerado", papel: "extração canônica p/ Worker — nunca editar à mão (src/coop/protocolo/gen-world-data.mjs)" },
      { caminho: "dist/index.html", tipo: "gerado", papel: "bundle do build.js — nunca editar à mão" },
      { caminho: "original/", tipo: "legado", papel: "intocável" },
    ],
    donos: {
      "catalogo-imutavel": "código/catálogo; não vai no save",
      "jogador": "save solo (payload v4) / players[id] no coop",
      "progresso-salvo": "save solo (quests/flags) / world.quests+flags no coop",
      "campanha": "world no coop autoritativo; derivado do relógio/flags no solo",
      "sessao-batalha": "instância da batalha; fora do save",
    },
    categorias,
    lacunas: [
      { id: "clima", estado: "ausente", nota: "sem sistema de clima; só fase do dia/Lua/maré/tremor" },
      { id: "pistas", estado: "parcial", nota: "rumor (save) e cancaoPistaOf existem; sem coleção de pistas da expansão" },
      { id: "ajuda", estado: "parcial", nota: "textos de ajuda dispersos na UI; sem registro ajuda por mecânica" },
      { id: "colecao", estado: "parcial", nota: "bestiário/conquistas/obtained existem; sem coleção da expansão" },
      { id: "arvore", estado: "ausente", nota: "talentos são 4 contadores 0–3; sem árvore/pré-requisitos" },
      { id: "regiao-clima-encontro", estado: "ausente", nota: "encontros ligados a mapa/ponto, não a clima" },
      { id: "acao-ajuda", estado: "ausente", nota: "SKILLS sem campo de ajuda/apresentação declarativo" },
    ],
    contagens: Object.fromEntries(Object.entries(categorias).map(([k, v]) => [k, v.length])),
    mundo: { cols: world.cols, rows: world.rows, regioes: world.regions },
  };
}

export function renderInventory(inv) {
  const lines = [
    "# Inventário — A Ordem de Malachar (prompt 02, gerado)",
    "",
    "Gerado por `node tools/expansao/inventario.mjs`. Não editar à mão;",
    "a fonte é o código. IDs estáveis, ordenados, com fonte e dono.",
    "",
    "## Fontes (fonte × legado × gerado)", "",
    ...inv.fontes.map((f) => `- \`${f.caminho}\` (${f.tipo}) — ${f.papel}`),
    "", "## Donos de cada dado", "",
    ...Object.entries(inv.donos).map(([k, v]) => `- **${k}**: ${v}`),
    "", "## Contagens", "",
    ...Object.entries(inv.contagens).map(([k, v]) => `- ${k}: ${v}`),
  ];
  for (const [cat, rows] of Object.entries(inv.categorias)) {
    lines.push("", `## ${cat} (${rows.length})`, "");
    for (const r of rows) lines.push(`- \`${r.id}\` — ${r.fonte} · dono: ${r.dono}`);
  }
  lines.push("", "## Lacunas", "",
    ...inv.lacunas.map((l) => `- **${l.id}** (${l.estado}): ${l.nota}`), "");
  return lines.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const inv = buildInventory();
  const json = JSON.stringify(inv, null, 2) + "\n";
  const md = renderInventory(inv);
  const jsonPath = join(ROOT, "docs/expansao/INVENTARIO.json");
  const mdPath = join(ROOT, "docs/expansao/INVENTARIO.md");
  if (process.argv.includes("--check")) {
    const cur = (() => { try { return readFileSync(jsonPath, "utf8"); } catch { return null; } })();
    if (cur !== json) { console.error("INVENTARIO.json divergente; rode: node tools/expansao/inventario.mjs"); process.exit(1); }
    console.log("INVENTARIO.json idêntico à geração (" + json.length + " bytes)");
  } else {
    writeFileSync(jsonPath, json);
    writeFileSync(mdPath, md);
    console.log("gerado docs/expansao/INVENTARIO.json (" + json.length + " bytes) e INVENTARIO.md");
  }
}
