# Inventário — A Ordem de Malachar (prompt 02, gerado)

Gerado por `node tools/expansao/inventario.mjs`. Não editar à mão;
a fonte é o código. IDs estáveis, ordenados, com fonte e dono.

## Fontes (fonte × legado × gerado)

- `src/game/combate/02-missoes-classes-e-combate.js` (fonte) — quests, classes, skills, inimigos tier2, itens tier2, status, desafio
- `src/game/sistemas/03-progressao-e-cerimonia.js` (fonte) — NG+, cerimônia, kit, fechamento Cap. II
- `src/game/mundo/05-grafo-e-dialogos.js` (fonte) — grafo do mundo e diálogos
- `src/game/sistemas/06-estado-e-equipamentos.js` (fonte) — estado inicial (newGame) e equipamentos
- `src/game/arte/01-animacoes-e-icones.js` (fonte) — ENEMIES Cap. I (ficha + apresentação)
- `src/game/mundo/04-costa-e-minas.js` (fonte) — encontros/loot/lojas Costa e Minas
- `src/game/sistemas/22-salvamento.js` (fonte) — save v4: codec, validação, autosave/backup
- `core/*.js` (fonte) — regras determinísticas puras (Core)
- `src/coop/servidor/campaign.js + src/coop/servidor/room.js` (fonte) — coop autoritativo: extração, estado canônico, persistência da dupla
- `src/coop/protocolo/world-data.js` (gerado) — extração canônica p/ Worker — nunca editar à mão (src/coop/protocolo/gen-world-data.mjs)
- `dist/index.html` (gerado) — bundle do build.js — nunca editar à mão
- `original/` (legado) — intocável

## Donos de cada dado

- **catalogo-imutavel**: código/catálogo; não vai no save
- **jogador**: save solo (payload v4) / players[id] no coop
- **progresso-salvo**: save solo (quests/flags) / world.quests+flags no coop
- **campanha**: world no coop autoritativo; derivado do relógio/flags no solo
- **sessao-batalha**: instância da batalha; fora do save

## Contagens

- especies: 46
- variantes: 18
- chefes: 6
- eventos: 26
- recompensas: 65
- talentos: 4
- pontos: 3
- missoes: 32
- estados: 10
- mecanicasEnsinaveis: 15
- classes: 5
- habilidades: 6
- itens: 35
- regioes: 5
- conquistas: 17
- zonas: 36

## especies (46)

- `afogado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `arqueiro_renegado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `bat` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `batedor_alado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `besouro_de_ambar` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `brigao_do_naufragio` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `brutamontes_da_mina` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `cao_de_cerracao` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `capataz_possuido` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `caramujo_de_bronze` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `caranguejo_blindado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `caranguejo_para_raios` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `conjurador_da_costa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `corvo_da_forja` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `cultista_da_forja` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `dragon` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `enguia_de_vidro` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `enxame_olhos` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `forjador_cego` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `gaviao_do_meio_dia` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `goblin` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `golem` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `golem_de_cinza` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `golem_sangue` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `guardiao_da_mina` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `harpia_da_costa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `harpia_rainha` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `ibex_de_cristal` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `king` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `lobo_de_geada` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `mariposa_do_farol` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `mineira_afogada` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `morcego_de_fumaca` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `ra_de_vidro` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `raia_de_vendaval` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `salamandra_de_brasa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `salamandra_de_fuligem` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `saqueador_da_costa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `sentinela_do_farol` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `skeleton` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `slime` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `spider` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `tecela_carmesim` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `verme_de_brasa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `vigia_carmesim` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel
- `wolf` — src/game/01-animacoes-e-icones.js:ENEMIES · dono: catalogo-imutavel

## variantes (18)

- `afogado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `arqueiro_renegado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `brigao_do_naufragio` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `capataz_possuido` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `caranguejo_blindado` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `cultista_da_forja` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `enguia_de_vidro` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `forjador_cego` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `golem_de_cinza` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `harpia_da_costa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `harpia_rainha` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `mineira_afogada` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `morcego_de_fumaca` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `salamandra_de_brasa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `sentinela_do_farol` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `tecela_carmesim` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `verme_de_brasa` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel
- `vigia_carmesim` — src/game/02-missoes-classes-e-combate.js:ENEMIES_TIER2 · dono: catalogo-imutavel

## chefes (6)

- `dragon` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel
- `forjador_cego` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel
- `golem_sangue` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel
- `guardiao_da_mina` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel
- `harpia_rainha` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel
- `king` — src/game/01/02 (ENEMIES/ENEMIES_TIER2) · dono: catalogo-imutavel

## eventos (26)

- `encontro:capataz_do_portao` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:cultista_da_chamine` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:enguia_pocas` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:entrada_brigao` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:farol_sentinela` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:forja_cega` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:galeria_mineira` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:galeria_morcego` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:golem_dos_moldes` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:golem_dos_trilhos` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:ninho_cofre` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_destrocos` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_feridos` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_gelo` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_harpia` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_ponte` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:ninho_ruinas` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:rainha` — src/game/04:COSTA_ENCOUNTERS · dono: campanha
- `encontro:salamandra_do_canal` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:salamandra_do_patio` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:verme_do_canal` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `encontro:vigia_da_galeria` — src/game/04:MINAS_ENCOUNTERS · dono: campanha
- `festival_da_mare` — core/vila-jornada.js:festivalOf · dono: campanha
- `lua_sangrenta` — src/shared/expansao/lua-sangrenta.js · dono: campanha
- `mare_baixa` — core/rules.js:mareBaixaOf · dono: campanha
- `tremor` — core/rules.js:tremorOf · dono: campanha

## recompensas (65)

- `loot:afogado` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:arqueiro_renegado` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:brigao_do_naufragio` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:capataz_possuido` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:caranguejo_blindado` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:cultista_da_forja` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:enguia_de_vidro` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:forjador_cego` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:golem_de_cinza` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:harpia_da_costa` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:harpia_rainha` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:mineira_afogada` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:morcego_de_fumaca` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:salamandra_de_brasa` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `loot:sentinela_do_farol` — src/game/04-costa-e-minas.js:COSTA_LOOT · dono: catalogo-imutavel
- `loot:verme_de_brasa` — src/game/04-costa-e-minas.js:MINAS_LOOT · dono: catalogo-imutavel
- `quest:goblins` — src/game/02:QUESTS.rewardText · dono: catalogo-imutavel
- `quest:shrooms` — src/game/02:QUESTS.rewardText · dono: catalogo-imutavel
- `quest:slimes` — src/game/02:QUESTS.rewardText · dono: catalogo-imutavel
- `vitoria:afogado` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:arqueiro_renegado` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:bat` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:batedor_alado` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:besouro_de_ambar` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:brigao_do_naufragio` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:brutamontes_da_mina` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:cao_de_cerracao` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:capataz_possuido` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:caramujo_de_bronze` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:caranguejo_blindado` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:caranguejo_para_raios` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:conjurador_da_costa` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:corvo_da_forja` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:cultista_da_forja` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:dragon` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:enguia_de_vidro` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:enxame_olhos` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:forjador_cego` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:gaviao_do_meio_dia` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:goblin` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:golem` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:golem_de_cinza` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:golem_sangue` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:guardiao_da_mina` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:harpia_da_costa` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:harpia_rainha` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:ibex_de_cristal` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:king` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:lobo_de_geada` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:mariposa_do_farol` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:mineira_afogada` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:morcego_de_fumaca` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:ra_de_vidro` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:raia_de_vendaval` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:salamandra_de_brasa` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:salamandra_de_fuligem` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:saqueador_da_costa` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:sentinela_do_farol` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:skeleton` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:slime` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:spider` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:tecela_carmesim` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:verme_de_brasa` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:vigia_carmesim` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel
- `vitoria:wolf` — ficha do inimigo (xp/gold) · dono: catalogo-imutavel

## talentos (4)

- `arcano` — src/game/21-menu.js:TALENTS · dono: jogador
- `guarda` — src/game/21-menu.js:TALENTS · dono: jogador
- `poder` — src/game/21-menu.js:TALENTS · dono: jogador
- `vital` — src/game/21-menu.js:TALENTS · dono: jogador

## pontos (3)

- `fragments` — src/game/06:newGame · dono: jogador
- `skillPoints` — src/game/06:newGame / 03:ensureChapter2State · dono: jogador
- `talentPts` — src/game/06-estado-e-equipamentos.js:newGame · dono: jogador

## missoes (32)

- `a_luz_que_nao_apaga` — marca quests.* em src/game/* · dono: progresso-salvo
- `a_rainha_do_farol` — marca quests.* em src/game/* · dono: progresso-salvo
- `cerimonia_eldrin` — marca quests.* em src/game/* · dono: progresso-salvo
- `costa_cofre_examinado` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_do_naufragio` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_entrada_brigao` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_farol_sentinela` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_lucia_feridos` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_ninho_cofre` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_ninho_destrocos` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_ninho_ruinas` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_objetivo_classe` — marca regional em src/game/04/16 · dono: progresso-salvo
- `costa_rainha` — marca regional em src/game/04/16 · dono: progresso-salvo
- `destrocos_de_familia` — marca quests.* em src/game/* · dono: progresso-salvo
- `dois_de_tres` — marca quests.* em src/game/* · dono: progresso-salvo
- `dois_de_tres_balsamo_pendente` — marca quests.* em src/game/* · dono: progresso-salvo
- `fumaca_nas_montanhas` — marca quests.* em src/game/* · dono: progresso-salvo
- `goblins` — src/game/02-missoes-classes-e-combate.js:QUESTS · dono: progresso-salvo
- `minas_capataz_do_portao` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_de_brasa` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_forja_cega` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_galeria_mineira` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_portao_aberto` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_salamandra_do_patio` — marca regional em src/game/04/16 · dono: progresso-salvo
- `minas_vigia_da_galeria` — marca regional em src/game/04/16 · dono: progresso-salvo
- `o_bau_do_capataz` — marca quests.* em src/game/* · dono: progresso-salvo
- `o_coracao_da_mina` — marca quests.* em src/game/* · dono: progresso-salvo
- `o_farol_apagado` — marca quests.* em src/game/* · dono: progresso-salvo
- `o_turno_que_nao_voltou` — marca quests.* em src/game/* · dono: progresso-salvo
- `rede_de_dois` — marca quests.* em src/game/* · dono: progresso-salvo
- `shrooms` — src/game/02-missoes-classes-e-combate.js:QUESTS · dono: progresso-salvo
- `slimes` — src/game/02-missoes-classes-e-combate.js:QUESTS · dono: progresso-salvo

## estados (10)

- `atordoamento` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `cerimonia:aguardando|escolha|troca|permanente|retorno` — src/game/03:ceremonyState · dono: progresso-salvo
- `congelar_dormir` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `enfraquecer` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `lentidao` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `quebrar` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `queimadura` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `quest:none|active|done` — src/game/22-salvamento.js:validatePayload · dono: progresso-salvo
- `sangramento` — src/game/02:STATUS_DEFS · dono: sessao-batalha
- `veneno` — src/game/02:STATUS_DEFS · dono: sessao-batalha

## mecanicasEnsinaveis (15)

- `alcance:adaga` — src/game/02:WEAPON_RANGES · dono: catalogo-imutavel
- `alcance:arco` — src/game/02:WEAPON_RANGES · dono: catalogo-imutavel
- `alcance:cajado` — src/game/02:WEAPON_RANGES · dono: catalogo-imutavel
- `alcance:espada` — src/game/02:WEAPON_RANGES · dono: catalogo-imutavel
- `alcance:maca` — src/game/02:WEAPON_RANGES · dono: catalogo-imutavel
- `defender` — core/combat.js + src/game/18 · dono: sessao-batalha
- `distancia:0|1|2` — src/game/02:DISTANCE_LABELS · dono: sessao-batalha
- `fugir` — core/combat.js + src/game/18 · dono: sessao-batalha
- `habilidade:ataque` — src/game/02:SKILLS · dono: catalogo-imutavel
- `habilidade:bola_de_fogo` — src/game/02:SKILLS · dono: catalogo-imutavel
- `habilidade:cura` — src/game/02:SKILLS · dono: catalogo-imutavel
- `habilidade:golpe_furtivo` — src/game/02:SKILLS · dono: catalogo-imutavel
- `habilidade:golpe_giratorio` — src/game/02:SKILLS · dono: catalogo-imutavel
- `habilidade:tiro_potente` — src/game/02:SKILLS · dono: catalogo-imutavel
- `trocar-arma` — core/classes.js:swapErrorOf · dono: sessao-batalha

## classes (5)

- `cavaleiro` — src/game/02:CLASSES (+ core/classes.js) · dono: catalogo-imutavel
- `clerigo` — src/game/02:CLASSES (+ core/classes.js) · dono: catalogo-imutavel
- `ladino` — src/game/02:CLASSES (+ core/classes.js) · dono: catalogo-imutavel
- `mago` — src/game/02:CLASSES (+ core/classes.js) · dono: catalogo-imutavel
- `patrulheiro` — src/game/02:CLASSES (+ core/classes.js) · dono: catalogo-imutavel

## habilidades (6)

- `ataque` — src/game/02:SKILLS · dono: catalogo-imutavel
- `bola_de_fogo` — src/game/02:SKILLS · dono: catalogo-imutavel
- `cura` — src/game/02:SKILLS · dono: catalogo-imutavel
- `golpe_furtivo` — src/game/02:SKILLS · dono: catalogo-imutavel
- `golpe_giratorio` — src/game/02:SKILLS · dono: catalogo-imutavel
- `tiro_potente` — src/game/02:SKILLS · dono: catalogo-imutavel

## itens (35)

- `adaga_da_mare` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `adaga_de_cacador` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `adaga_do_recruta` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `adaga_gemea_do_amanhecer` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `amuleto_da_costa` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `anel_da_mare` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `anel_da_mina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `arco_curto` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `arco_da_mare` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `arco_do_recruta` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `asa_de_fumaca` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `balsamo_da_mina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `cajado_de_carvalho` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `cajado_de_cristal` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `cajado_do_recruta` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `colete_da_costa` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `couraca_da_mina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `escama_ignea` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `espada_do_recruta` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `espada_longa_do_amanhecer` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `espada_salina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `fibra_costeira` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `infusao_da_mare` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `insignia_do_saqueador` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `lasca_de_cristal` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `luvas_da_mina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `maca_da_mina` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `maca_do_amanhecer` — src/game/03:KIT_ITEMS · dono: catalogo-imutavel
- `maca_do_recruta` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `manto_da_mare` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `minerio_das_minas` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `pena_do_batedor` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `sal_mineral` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `selo_do_guardiao` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel
- `tonico_salino` — src/game/02:ITEMS_TIER2 · dono: catalogo-imutavel

## regioes (5)

- `coracao_da_mina` — src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps · dono: catalogo-imutavel
- `costa_do_naufragio` — src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps · dono: catalogo-imutavel
- `cripta` — src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps · dono: catalogo-imutavel
- `minas_de_brasa` — src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps · dono: catalogo-imutavel
- `vila` — src/game/05-grafo-e-dialogos.js:WORLD_GRAPH.maps · dono: catalogo-imutavel

## conquistas (17)

- `chest1` — src/game/02:ACHIEVEMENTS · dono: jogador
- `crypt` — src/game/02:ACHIEVEMENTS · dono: jogador
- `dragon` — src/game/02:ACHIEVEMENTS · dono: jogador
- `firstblood` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_cancoes` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_colecionador` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_eclipse` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_festival` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_juramento` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_mare` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_vigilia` — src/game/02:ACHIEVEMENTS · dono: jogador
- `j_vizinhos` — src/game/02:ACHIEVEMENTS · dono: jogador
- `king` — src/game/02:ACHIEVEMENTS · dono: jogador
- `lvl5` — src/game/02:ACHIEVEMENTS · dono: jogador
- `quests3` — src/game/02:ACHIEVEMENTS · dono: jogador
- `rich` — src/game/02:ACHIEVEMENTS · dono: jogador
- `slayer10` — src/game/02:ACHIEVEMENTS · dono: jogador

## zonas (36)

- `acampamento_da_costa` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `acampamento_de_resgate` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `almoxarifado` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `anciao` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `antecamara` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `bau_lago` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `boca_do_poco` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `borin` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `camara_dos_moldes` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `caminho_do_farol` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `canal_das_escoria` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cogumelos` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cripta_bau` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cripta_entrada` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cripta_rei` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cripta_saida` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `cruzamento_do_guincho` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `enfermaria` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `entrada_da_costa` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `entrada_das_minas` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `estrada_da_costa` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `floresta` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `forja_cega` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `fortaleza_portao` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `galeria_da_fumaca` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `galeria_das_chamines` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `lia` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `mausoleu` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `mira` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `patio_das_forjas` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `portao_da_mina` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `praia_dos_destrocos` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `ruinas_submersas` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `topo_do_farol` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `trilhos_partidos` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel
- `vila_spawn` — src/game/05:WORLD_GRAPH.zones · dono: catalogo-imutavel

## Lacunas

- **clima** (ausente): sem sistema de clima; só fase do dia/Lua/maré/tremor
- **pistas** (parcial): rumor (save) e cancaoPistaOf existem; sem coleção de pistas da expansão
- **ajuda** (parcial): textos de ajuda dispersos na UI; sem registro ajuda por mecânica
- **colecao** (parcial): bestiário/conquistas/obtained existem; sem coleção da expansão
- **arvore** (ausente): talentos são 4 contadores 0–3; sem árvore/pré-requisitos
- **regiao-clima-encontro** (ausente): encontros ligados a mapa/ponto, não a clima
- **acao-ajuda** (ausente): SKILLS sem campo de ajuda/apresentação declarativo
