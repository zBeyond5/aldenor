# Estado atual — Aldenor

Atualizado em **2026-12-18** (pacote de handoff). **Regra:** quem
entregar qualquer implementação atualiza este arquivo, o BACKLOG e a
página central do Notion na mesma entrega, com data e commit.


## Lote 291–300 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Deck de batalha sem altura fixa: linha utilitária dentro da dobra
(bottom 855→840 em 390×844), submenu de itens com duas fileiras,
registro colapsado com duas linhas, 320×640 auditado, auditorias
limpas, suíte 545/545. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-291-300/`. Decisões
endgame/gate equipamento seguem com Christyan. Notion: pendente
do integrador na publicação.

## Lote 281–290 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Auditoria visual batalha/loja/coop rolando: deck de batalha mais
compacto (borda utilitária ainda cortada ~11px, texto legível);
loja em caixa de frase com nomes próprios; fragmentos só quando
há; coop em caixa de frase; guarda em teste. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-281-290/`. Decisões
endgame/gate equipamento seguem com Christyan. Notion: pendente
do integrador na publicação.

## Lote 271–280 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Objetivo do Herói sem colar no rótulo; caixa de frase no save
automático; custo de fragmentos só com fragmentos; **bug
`restorative_cap` indefinido na mochila cheia fechado** com guarda
de concatenação na auditoria de identificadores; sub-aba ativa com
`aria-current`; plural real no epílogo; guarda em teste; densidade
com padrão/guarda. Mapas/quests/economia/latência auditados verdes.
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-271-280/`.
Decisões endgame/gate equipamento seguem com Christyan.
Notion: pendente do integrador na publicação.

## Lote 261–270 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Caixa de frase no coop; 34 declarações CSS sombreadas fora
(build -881 bytes); **3 bugs ReferenceError fechados**
(battle_consumable_limit, restorative_cap, fechamento_hook)
com ferramenta/guarda de identificadores; nomes próprios no
Diário; orçamento de build guardado; ESM declarado em core/
server; plural real sem parênteses (captura 390×844).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-261-270/`.
Decisões endgame/gate equipamento seguem com Christyan.
Notion: pendente do integrador na publicação.

## Lote 251–260 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Caixa de frase na cerimônia de classe; fuzz do código de save
(aceito só payload idêntico); overlay fatal no sistema visual;
latência coop local medida (p50 ~1,3ms, ferramenta nova);
economia primeira hora guardada (ouro ~94,9, sem arbitragem);
foco visível no ciclo da criação; mapas/densidade e animação
articulada auditados verdes. Sem captura neste ambiente
(Chromium indisponível) — prova visual PARTIAL. Decisões
endgame/gate equipamento seguem com Christyan. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-251-260/`. Notion:
pendente do integrador na publicação.

## Lote 241–250 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
CSS: 332 declarações parcialmente sombreadas removidas com
getComputedStyle idêntico, chaves extraviadas 02/03/05/09 corrigidas
(dvh dentro da regra), 20 regras vazias fora; guarda de higiene em
teste. Cripta e caminho da Vila com grão hue-shift. Caixa de frase
na fonte, sem hack lowercase. Propostas endgame/economia registradas
no BACKLOG aguardando Christyan. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-241-250/`. Notion: pendente do
integrador na publicação.

## Lote 231–240 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
CSS estratos: 115 regras + 338 declarações mortas apagadas com
captura diff 0 (4345→3636 linhas). Minas hue-shift, caixa de
frase, sims corrigidas p/ fórmulas reais, primeira hora 11,45s,
regressão 526/526. Decisões p/ Christyan: endgame fácil (pior HP
85%) e equipamento nv3 gated por missão (4% sem missões).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-231-240/`.
Notion: pendente do integrador na publicação.

## Lote 221–230 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Loja coop provada em 2 navegadores (221), camada 07 reduzida a
estrutura (222), caixa de frase em Ajustes/loja (223/226), Herói
preenchido (224), Costa com grão hue-shift 574→615 cores (225),
save/foco/toque/contraste/FPS medidos (228/229), regressão
526/526 (230). Relatórios em `~/workspace/aldenor-ui-audit/rodadas-221-230/`.
Notion: pendente do integrador na publicação.

## Lote 211–220 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Suíte **526/526** — falhas históricas fechadas: lighting VM carrega
`mushroomAvailable` real (211) e jitter coop anda por caminho livre
com bucket provado (212). Mochila sem cabeçalho repetido (213),
grama hue-shift (214), ícones PWA versionados (215), foco visível
0 falhas (216), FPS vira portão (217), shine/glow mortos (218),
caixa de frase fora da batalha (219), regressão completa (220).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-211-220/`.
Notion: atualização pendente do integrador (pai) na publicação.

## Sistema de interface (2026-12-18, branch `aldenor-ui-system`)

Pesquisa + auditoria + arquitetura + protótipo (4 agentes) e 10
rodadas de polimento: `docs/handoff/DESIGN.md` é a regra obrigatória
de construção de interface; tokens canônicos carvão/bronze/marfim,
menu 9→5 destinos com sub-abas, peso por importância, estados
universais. `styles.css`/`title.js` modularizados em `src/styles/`
e `src/title/` via manifesto. Skills declaradas no `AGENTS.md`.
Validação: captura 390×844, contraste 19/19, toque 10/10 superfícies,
suíte 524/526 (2 falhas conhecidas). PARTIAL até playtest; Publicado no staging em 2026-12-18 (build `c5d774f7`, hash normalizado conferido, /health ok) com aprovação dele; push/merge aguardam. PARTIAL até playtest.

## Links

- Staging jogável (teste): https://aldenor-staging.pages.dev
- Lab de latência: https://aldenor-staging.pages.dev/?lab=1
- Repo: https://github.com/zBeyond5/aldenor (público)
- Notion central: https://app.notion.com/p/43ad8065789081918666e558330282e0?pvs=204
- Site público (`main`, versão antiga): https://zbeyond5.github.io/aldenor/

## Branches

- `main` — site público, estado antigo (Etapa 2C). Merge nela é
  decisão de release do Christyan; nunca direto.
- `aldenor-multiplayer` — linha de integração atual (rodadas até a
  210 integradas + tracking de quests, `f2f8e01`, em 2026-12-18).
  PRs de tarefa apontam para cá.
- `aldenor-rodadas-wip` — rodadas autônomas; a r210 (`8b23395`) já é
  ancestral da multiplayer. Se voltar a avançar ou estiver suja, não
  sobrescrever: trabalhar em worktree isolada.
- Checkpoint 2026-12-18 publicado: pacote de handoff mergeado na
  `aldenor-multiplayer`, tag local `checkpoint-2026-12-18`, push
  agrupado aprovado pelo Christyan — commit remoto `44749ea`,
  árvore remota conferida com 386 arquivos. Limitação da rota de
  snapshot: os ícones binários `src/pwa/icon-192.png` e
  `icon-512.png` não sobem por ela e faltam no remoto (existem no
  repo local e no staging). Auditoria de quests fechada e
  publicada no staging antes do checkpoint. Portões: suíte
  524/526 (falhas conhecidas abaixo), typechecks Core/servidor
  verdes, `gen-world-data --check` verde, smoke 15/15. CI do push
  (run 50236722215) vermelha no `npm test` pelas mesmas 2 falhas
  conhecidas — não é regressão do checkpoint.
- `aldenor-core` — freeze do Core (RC). `aldenor-2d` — visual 3.5.
  Referência histórica; não são a linha viva.

## O que o jogo é hoje

- Solo completo: Capítulo I + Capítulo II (cinco classes, Costa,
  Minas, NG+), save v4 com migrações e backups rotativos.
- Coop de dupla privada autoritativo (Cloudflare Workers + Durable
  Objects no staging), progressão individual, mundo compartilhado,
  pausa segura em desconexão. Lag aprovado em playtest como quase
  imperceptível; aperto final ainda PARTIAL.
- Visual 16-bit soft carvão/bronze/marfim, arte por código, NPCs e
  monstros vivos com membros articulando em todo estado.
- **Lua Sangrenta completa no staging:** relógio do evento (estreia
  na segunda noite, recorrência 2–4 noites), mapa carmesim, refúgio,
  Enxame/Vigia/Tecelã/Golem de Sangue (boss 3 fases, fuga permitida),
  drops por mob com tiers até Mítico (aura neon só Lendário/Mítico),
  calibragem da estreia por simulação e efeitos PixelFX por código.
- Rodadas incrementais autônomas até a **210** (lotes de 10, staging
  verificado a cada lote, tudo PARTIAL até playtest): polimento,
  correções de playtest, conteúdo Costa/Minas/Lua expandida e
  endgame. Detalhe por lote nos relatórios das rodadas; fila viva no
  `BACKLOG.md`.

## Vereditos e pendências

- **Tudo PARTIAL até o playtest do Christyan no aparelho.** Testes
  verdes não fecham qualidade visual, sensação ou balanceamento.
- Falhas de suíte conhecidas no checkpoint (524/526, declaradas,
  não escondidas): `coop-missao071` jitter (persiste) e
  `lighting` cintilação (`mushroomAvailable` fora do subconjunto
  carregado pelo VM de teste; no jogo completo a função existe em
  `06-estado-e-equipamentos.js` e o smoke 15/15 passa). A falha
  antiga `rodadas100-r155-saidas` fechou. Corrigir é trabalho das
  rodadas, com evidência, sem enfraquecer teste.
- Decisões dele em aberto (não executar sem resposta): merge na
  `main`, produção, abas do menu 9→5, nomes finais dos equipamentos
  da Lua, aviso a cada fatia da missão diária.
- Limitações declaradas: hibernação do Durable Object sem prova
  isolada; áudio e alguns textos não verificados no aparelho dele;
  instalação PWA real pendente de playtest.

- Skills do pacote revisadas em 2026-12-18 contra fontes primárias
  (docs oficiais, netcode, acessibilidade, guias de agentes): as 9
  skills ganharam correções e lacunas fechadas nas cópias instaladas
  e nas do repo juntas, publicadas nesta entrega com aprovação do
  Christyan; nenhum código do jogo foi alterado.

## Como conferir se este arquivo está velho

Compare a data acima com `git log -1` da branch de trabalho e com a
página central do Notion. Se divergirem, vale a fonte mais recente —
e corrija este arquivo na mesma entrega.
