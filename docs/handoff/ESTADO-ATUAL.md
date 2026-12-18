# Estado atual — Aldenor

Atualizado em **2026-12-18** (pacote de handoff). **Regra:** quem
entregar qualquer implementação atualiza este arquivo, o BACKLOG e a
página central do Notion na mesma entrega, com data e commit.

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
