# Candidata local 27 — A Ordem de Malachar (NÃO publicar)

- Identificação: branch `aldenor-ui-system`, candidata local da expansão 01–27.
  buildId da build limpa medida: `7b8f9630` (recalcular com `node build.js`;
  o hash cobre todas as entradas). Sem push, merge, staging, produção ou
  serviço pago. Promoção ao padrão/B Pro: não feita, decisão de Christyan.
- Pacote local: `dist/` gerado por `node build.js` (index.html autocontido +
  atlases lazy). Para restaurar/rollback: voltar ao commit anterior
  (`git checkout <commit> -- .` em cópia, ou `git worktree add` do commit) e
  rodar `node build.js`; save do jogador: cópia `.bak1` do autosave
  (writeSaveWithBackup) ou código exportado na aba Salvar — restaurar não
  apaga o personagem, migração é aditiva e idempotente.

## Evidências executadas
- Catálogo/conteúdo: validador no build (piloto isolado fora do bundle).
- Arte: AUDITORIA-26 + prints 18–27 em `~/workspace/aldenor-ui-audit/expansao-prints/`.
- Mundo: `node server/gen-world-data.mjs --check` idêntico.
- Tipos: `typecheck:core` e `typecheck:server` verdes.
- Suíte completa, smoke 15/15, simulação de equilíbrio (17) e drops (24) na suíte.
- Campanha limpa (smoke nova aventura), migrada (fixtures 02 + migração
  idempotente testada), NG+ (smoke + reset de campanha testado), offline
  (build autocontida em file://, sem rede nas capturas), queda em pagamento
  (recompensa idempotente 08/12/24/25, backup transacional 04/27),
  reconexão/cliente incompatível (capability: protocolo divergente recusa
  segura, par antigo joga coop base sem expansão), cache antigo (buildId no
  save/manifesto de atlas; shell velho não serve atlas novo), rollback com
  backup (falha de atualização simulada preserva `.bak1` íntegro — teste 27).
- Dupla em dois navegadores: servidor local + 2 contextos Chromium
  carregaram a candidata sem erro de página e a sessão foi criada/ingressada/
  iniciada pelo adapter; a UI não retomou a sessão sozinha a partir do
  localStorage injetado (caiu em Cooperativo→Criar) — batalha coop em dois
  navegadores pela UI: NOT RUN nesta rodada (resolvedor coop coberto na
  suíte; `server/e2e-coop.mjs` está defasado: passo de 135 ms viola o
  orçamento de passos atual).

## Performance (mesma cena/seed/percurso, 390×844, movimento reduzido)
1 aquecimento + 3 medições, 179 quadros cada, exploração em Pedraverde.
- Candidata (com expansão): p50 16,7 ms · p95 16,7–16,8 ms · p99 16,8 ms ·
  quadros pulados (>34 ms) 0 · heap JS 9,5–11,3 MB · dist 2.774.134 bytes ·
  carga até exploração ~2,9 s (Chromium local, inclui cliques do roteiro).
- Base pré-expansão (7bf334c, worktree descartável): p50 16,7 · p95 16,8 ·
  p99 16,8 · pulados 0 · heap 9,5–10,7 MB · dist 2.617.336 bytes.
- Piora de p95: nenhuma repetida (>10% não ocorreu); bytes +156.798 (+6,0%),
  dentro dos tetos registrados de código/primeira carga.

## Roteiro Android 10 min (playtest de Christyan)
1. (1 min) Abrir, Nova aventura, ler Guia da terra seca, andar até Eldrin.
2. (2 min) Aceitar missão, falar com Lia/Borin/Mira, treinar na floresta,
   primeira batalha defendendo o golpe anunciado.
3. (2 min) Save de veterano: Habilidades → Minha classe, prévia/treino,
   equipar passiva, reembolsar.
4. (2 min) Sibila: previsão, expedição na chuva, Caramujo na margem,
   Espiral → Borin → sinete → atalho.
5. (2 min) Pós-Cap. II: Sibila estrada abandonada, traçado (chuva/carvão),
   tubo do mensageiro, ler fato/dúvida/destino no rastreio.
6. (1 min) Fechar e reabrir (Continuar), conferir save; alternar perfil do
   Guia p/ Desligado e confirmar aviso de combate visível.

## Não executado (NOT RUN)
- Playtest humano no aparelho (veredito máximo PARTIAL até lá).
- Batalha coop em dois navegadores pela UI (acima); dupla real com parceiro.
- DPR alto/áudio desligado em aparelho real; paisagem sonora por região.
- Publicação/staging/push/merge: proibidos nesta rodada, não executados.
