# ALDENOR Coop — Deploy (Missão 05, fatia servidor)

Estado honesto: o servidor Node local está validado por testes; o
Worker Cloudflare está **estruturalmente completo, mas NÃO validado em
runtime** — `wrangler`/`miniflare` não existem no ambiente atual
(`which wrangler` vazio; só `npx` genérico, sem o pacote). Isso é
**BLOCKED_ENV**, não aprovação. Nenhum deploy, conta ou gasto foi feito
ou está autorizado por este documento: deploy exige decisão explícita
do proprietário, ambiente por ambiente.

## Arquitetura em uma página

- Lógica autoritativa única: `server/room.js` + `server/campaign.js`
  (+ `core/`), idêntica nos dois hospedeiros.
- Node local: `server/node-server.js` (HTTP + SSE, JSON atômico por
  campanha). Extrai mapas/catálogos de `src/game/*` na inicialização.
- Cloudflare: `server/worker.js` (Worker fino + 1 Durable Object
  SQLite por campanha, WebSocket Hibernation). Importa os dados
  canônicos gerados no build — sem filesystem:
  `server/gen-world-data.mjs` → `server/data/world-data.js`
  (determinístico, digest SHA-256 embutido, `--check` prova identidade
  com a extração do Node).
- Convite único: `ALD1.<campaignId>.<segredo>` (15 min, uso único,
  rate-limit de 5 tentativas/10 min com bloqueio de 10 min, renovável
  pelo anfitrião invalidando o anterior). O código/link carrega só
  campanha + segredo do convite — **nunca** token de sessão nem
  credencial de recuperação.
- Início explícito: comando `session.start`, só o anfitrião, exige
  exatamente 2 conectados + prontos com personagem/config congelados
  na prontidão (mudança via `session.configure` ou desconexão no
  lobby invalida). Pronto **não** inicia automaticamente.
- Continuidade: sair (`session.leave`/`POST .../leave`/fechar socket)
  pausa sem apagar identidade, posição, presença ou batalha; voltar
  com token ou `POST .../recover` (rotaciona o token, rate-limit
  próprio) retoma o snapshot, inclusive PLAN de batalha em andamento.

## Ambientes

| Ambiente | Hospedeiro | Nome | Origens (`ALLOWED_ORIGINS`) | Dados |
|---|---|---|---|---|
| local | Node `127.0.0.1:8787` ou `wrangler dev` | — | localhost + `file://` (`null`) por padrão | `server/data/*.json` (Node) / DO local (wrangler) |
| staging | Cloudflare Workers + DO SQLite | `aldenor-coop-staging` | origem do cliente de staging (preencher) | DOs de staging, descartáveis |
| produção | Cloudflare Workers + DO SQLite | `aldenor-coop` | origem pública do cliente (preencher; vazio = navegador bloqueado) | DOs de produção, campanha por dupla |

Configuração em `server/wrangler.toml` (`[env.staging]`,
`[env.production]`, migrations SQLite por ambiente). Segredos de
campanha (token/recovery/convite) são gerados por campanha e guardados
só como hash — não há segredo de servidor para rotacionar nesta v1.
Se um dia houver segredo de servidor, ele entra por
`wrangler secret put`, nunca no TOML nem no repositório.

## Endpoint público sem segredo

`GET /health` (e `GET /`) responde sem autenticação apenas:
`{ ok, service, protocolVersion, environment, worldDataDigest }`
(Node omite `environment`/`worldDataDigest`). Nenhuma lista de
campanhas, nenhum token, nenhum dado de jogador. Serve para smoke
pós-deploy e para conferir que o bundle carrega os dados canônicos
esperados (digest igual ao de `node server/gen-world-data.mjs --check`
no commit deployado).

## Rotas (protocolo v2)

- `POST /campaigns` → cria, devolve token + recovery (só ao criador)
  + convite único. `POST /join {invite, name, appearance?}` entra pelo
  código; `POST /campaigns/:id/join` é a forma endereçada equivalente.
- `POST /campaigns/:id/recover {recovery}` → novo token, mesmo jogador.
- Autenticadas (`x-token`): `GET .../snapshot`, `POST .../ready`,
  `POST .../invite/renew` (anfitrião), `POST .../leave`,
  `POST .../command {id, actorId, type, payload, revision}`.
- Tempo real: Node = SSE `GET .../events`; Worker = WebSocket
  `GET .../events` com primeiro frame `hello {token}` (token nunca na
  URL), depois `{type:"command"|"ready"|"leave"|"ping"}`.
- Validação em todas as rotas: Origin permitida, corpo JSON objeto,
  schema por rota/comando, teto de 64 KiB (HTTP e frame WS).

## Versionamento do protocolo

- `PROTOCOL_VERSION = 2` (Missão 05): convite único + comandos
  `session.start/ready/configure/leave`. A v1 (pronto iniciava
  automaticamente, convite = segredo solto) **não é compatível** no
  fluxo de lobby; cliente v1 não inicia sessão v2.
- Regra: mudança que quebra fluxo/contrato sobe a versão maior e o
  `/health` a expõe; cliente confere a versão antes de criar/entrar e
  recusa com mensagem clara em divergência. Comando novo opcional ou
  campo novo em snapshot não sobe a versão.
- Estado persistido tem `coopVersion: 1`; campanhas antigas são
  migradas na leitura (`normalizeState`): fora do lobby conta como já
  iniciada, lobby antigo exige `session.start` do anfitrião (slot 0).
- Dados canônicos têm digest próprio; deploy com digest divergente do
  commit é deploy errado, mesmo com protocolo igual.

## Recibos e retenção

Idempotência por `command.id` com fingerprint. Retenção segura:
mantém a **união** dos recibos dos últimos 7 dias com os últimos 500
comandos (`RECEIPT_RETENTION_MS`/`RECEIPT_MIN_KEEP` em `room.js`),
podada a cada comando confirmado; no Worker, a tabela-espelho
`receipts` é podada na mesma transação SQLite que grava estado+recibo.
Fora da janela, um retry não reaplica: cai na checagem de revisão
obsoleta (ou battle/round divergente) e é recusado. Cliente deve
reusar o mesmo ID só para retransmissão imediata, nunca reciclar IDs.

## Preflight real (BLOCKED_ENV hoje) — comandos reproduzíveis

Pré-requisitos que faltam: instalar `wrangler` (devDependency ou
global) e, para staging/produção, conta Cloudflare aprovada pelo
proprietário. Com wrangler disponível, da raiz do repositório:

```bash
node server/gen-world-data.mjs --check        # dados = solo, byte a byte
node --test tests/coop-missao05-server.test.js
cd server
wrangler dev --local --port 8787              # DO/SQLite/WS locais (Miniflare)
# em outro terminal:
curl -s http://127.0.0.1:8787/health          # protocolVersion 2 + digest
wrangler deploy --dry-run --env staging       # bundle sem publicar
```

Validação mínima antes de declarar o Worker validado (registrar
saída, não só "passou"): dois clientes contra `wrangler dev` cobrindo
criar → convite → entrar → prontos sem iniciar → `session.start` do
anfitrião → mover → batalha → desconectar no PLAN → recuperar →
resolver; retry de comando com mesmo ID; convite reutilizado/expirado;
Origin estranha recusada; hibernação real (socket ocioso, DO dorme,
frame seguinte acorda com attachment intacto). Só então staging.

## Plano de deploy (quando autorizado)

1. Congelar commit; `gen-world-data.mjs --check` + suíte verde nele.
2. Preencher `ALLOWED_ORIGINS` do ambiente com a origem exata do
   cliente (sem `*`). Conferir `ENVIRONMENT`.
3. `wrangler deploy --env staging`; smoke: `/health` (versão+digest),
   fluxo completo da dupla em staging, logs sem erro.
4. Janela combinada com o proprietário → `wrangler deploy --env
   production`; smoke idêntico; cliente aponta para a URL pública só
   depois do smoke verde (flag/config do cliente, nunca embutido sem
   volta).
5. Registrar commit, digest, versão do protocolo e horário do deploy
   (relatório da missão / Notion), separando o que foi provado em
   staging do que só produção prova.

## Rollback

- Código: `wrangler rollback --env <ambiente>` (ou redeploy do commit
  anterior conhecido-bom). O cliente volta ao endpoint anterior/solo
  pela flag — rollback de servidor sem rollback de cliente só é seguro
  dentro do mesmo `protocolVersion`.
- Dados: estado por campanha vive no DO SQLite e **não** é revertido
  por rollback de código. Mudança de formato de estado exige migração
  na leitura (`normalizeState`) compatível com a versão anterior por
  pelo menos um deploy, para o rollback não orfanar campanhas.
- Convites/tokens emitidos não são revogáveis em massa nesta v1:
  convite expira em 15 min e é de uso único; token só rotaciona via
  recovery do próprio jogador. Incidente de vazamento de link =
  anfitrião renova o convite (invalida o anterior) antes do uso.
- Critério de rollback imediato: `/health` com digest/versão errados,
  erro 5xx no fluxo criar/entrar/iniciar, ou divergência de snapshot
  entre os dois clientes em staging/produção.

## Limitações declaradas

- Worker não executado em runtime Cloudflare/Miniflare (BLOCKED_ENV);
  o teste da Missão 05 exercita a lógica do DO com SQL simulado em
  Node, o que não prova hibernação, limites nem comportamento do
  SQLite real.
- Rate-limit por IP é em memória (complementar); o guard persistido
  por campanha (convite/recovery) é o autoritativo e sobrevive a
  reinício/hibernação.
- Sem contas, e-mail, matchmaking ou recuperação além do segredo por
  jogador — perder token + recovery = perder a identidade da campanha.

## Missão 06 — transporte, Worker validado local, staging bloqueado por auth

- **Transporte unificado no cliente real**: HTTP para comandos; eventos
  SSE (Node) ou WebSocket (Worker) atrás de `connectEvents()` comum.
  WS: `hello {token}` → `welcome`, token nunca na URL, reconexão
  backoff+jitter (teto 15 s), geração descarta callbacks antigos,
  código 1008 (identidade) não entra em loop, revisão nunca regride.
- **Ambientes na build**: `ALDENOR_ENV=local|staging|production` +
  `ALDENOR_COOP_ENDPOINT` embutidos por `build.js` com protocolo e
  digest canônico. Build staging/produção sem endpoint HTTPS público
  **falha o build** (sem localhost silencioso); campo manual de
  servidor só existe em build local. Cliente confere `/health`
  (protocolo/ambiente/digest) antes de criar/entrar/recuperar.
  Campanhas conhecidas são escopadas por servidor+ambiente; registro
  antigo sem servidor é tratado como local, nunca enviado a remoto.
  Convite sai da URL após consumo (já existia).
- **Worker validado em runtime local** (wrangler 4.173.1 devDependency,
  Miniflare/workerd): `/health` 200 com digest idêntico ao Node,
  contrato completo via WebSocket (criar→convite→entrar→prontidão
  concorrente→início do anfitrião→retry idempotente→ator forjado
  recusado→recuperação com rotação), Origin estranha recusada.
  Dry-run staging OK (255,85 KiB / gzip 60,13 KiB).
  Reproduzir: `npx wrangler dev --local --config server/wrangler.toml
  --port 8796` e `node server/contract-check.mjs
  http://127.0.0.1:8796 websocket` (Node: servidor local +
  `... sse`). Hibernação real e persistência pós-reinício do DO
  **não comprovadas** localmente nesta rodada.
- **Staging real: BLOCKED_ENV por autenticação** — `wrangler whoami`:
  "You are not authenticated". Sem conta aprovada pelo proprietário
  não há deploy; conta temporária não foi usada (criar conta fora do
  escopo). Com auth: preencher `ALLOWED_ORIGINS` staging com a origem
  exata do frontend staging, `wrangler deploy --env staging`,
  `/health` remoto, contrato contra a URL, build
  `ALDENOR_ENV=staging ALDENOR_COOP_ENDPOINT=https://<worker>` e
  frontend estático separado (Pages preview ou Cloudflare Pages)
  sem tocar o Pages público/main.
- **Métricas locais** (contrato, 14 chamadas): snapshot 4.602 bytes;
  latência p50 Node/SSE 7,2 ms, Worker local/WS 72,5 ms (inclui
  partida do DO local; não é latência de internet). Estimativa por
  hora de jogo/dupla (premissas: ~1 comando/2 s em exploração ativa,
  snapshot ~5–20 KB): ~1.800 comandos + eventos; 1 dupla ≈ 1.800
  req/h, 10 ≈ 18 mil, 100 ≈ 180 mil — dentro das cotas gratuitas
  vigentes de Workers/DO para uso de teste, mas **confirmar cotas
  atuais na conta antes de produção**; recibos podados (7 dias/500).
- **Rollback**: código via `wrangler rollback --env staging`;
  estado SQLite não reverte — migração na leitura mantém
  compatibilidade por ≥1 deploy. Frontend staging é descartável e
  separado do Pages público.
- **Playtest humano (pendente)**: dois celulares, Wi-Fi e dados
  móveis: abrir URL staging → Cooperativo → criar → compartilhar
  link → parceiro entra → prontos → anfitrião inicia → explorar →
  batalha → sair/retomar → reconectar em batalha. Só o proprietário
  + parceiro executam; automatizado não substitui.

## Staging publicado (2026-12-14, destravamento Missão 06)

- Worker: `https://aldenor-coop-staging.hlivescript.workers.dev`
  (`--env staging`, DO SQLite separado, `ALLOWED_ORIGINS` =
  `https://aldenor-staging.pages.dev`). `/health` remoto: protocolo 2,
  environment staging, digest canônico conferido.
- Frontend staging independente: `https://aldenor-staging.pages.dev`
  (Cloudflare Pages, projeto `aldenor-staging`, build
  `ALDENOR_ENV=staging` + endpoint acima). Pages principal/main
  intocados.
- Contrato contra a URL real: 13/13 via WebSocket. Dois contextos
  Chromium com a build staging: criar → convite → entrar → prontos →
  anfitrião inicia → ambos no jogo (objetivo Eldrin, HUD do parceiro).
  Ressalva do ambiente de teste: o navegador local não alcança
  `pages.dev` pelo proxy, então a build idêntica foi servida localmente
  com Origin reescrita para a origem staging; o Worker e os dados são
  os reais da internet. Playtest humano em dois celulares segue
  pendente do proprietário + parceiro.
- Produção continua não autorizada.

## Missão 07 — latência e softlocks (staging atualizado)
- Previsão local + reconciliação, movimento sequenciado por jogador
  (sem revisão global), comandos de gameplay via WebSocket, snapshot
  leve em movimento, diálogo individual com fechamento explícito.
- Worker staging redeployado + frontend Pages staging republicado.
- Rollback: `wrangler rollback --env staging` (Worker) e redeploy do
  Pages anterior; estado SQLite compatível (dialogues/moveSeq são
  aditivos; normalizeState migra diálogo global antigo).
- Validação automatizada ≠ humana: missão fecha após novo playtest.

## Missão 07.1 — latência e aceite remoto de quests (PARTIAL)

- Causa-raiz do atraso percebido: rate limit de chegada (100ms) +
  envio a cada 105ms + fila 6/3 em trânsito; sob jitter, chegadas
  comprimidas eram rejeitadas e o cliente descartava toda a previsão
  (snap-back). Simulação (envios 150ms, jitter ±40% do RTT):
  rejeições/200 passos antigo→novo: RTT100 8→0, 200 45→0, 300 59→0,
  500 77→0.
- Correções: orçamento de passos no servidor (token bucket, recarga
  145ms, rajada 5 — média nunca passa da cadência canônica), cliente
  envia já com fila/em-trânsito dimensionados pelo RTT medido e
  retry do mesmo seq sem descartar previsão, estado do DO em memória
  durante a vida ativa (SQLite segue fonte durável; cache só após
  persistir), moveSeq inicializado do snapshot na recuperação.
- Aceite remoto de quests: aceitar junto ao NPC cria proposta
  (quest.propose via diálogo); parceiro responde de qualquer posição
  (quest.respond Aceitar/Recusar no painel, consultável no snapshot,
  expira em 10min, quest.cancel pelo proponente). Entregas/recompensas
  não mudaram; ativação coletiva só após confirmação dos dois.
- Laboratório: abrir o staging com `?lab=1` — mede RTT HTTP/WS
  (/diag no Worker, echo sem credencial), jitter, p50/p95/p99, colo,
  FPS e EMA do movimento; relatório copiável sem credenciais.
- Placement medido daqui (VM via proxy US): colo de borda LAX,
  /health ~290–380ms, contrato remoto p50 ~180ms. Isso NÃO prova a
  localização do Durable Object nem o RTT de um celular no Brasil —
  medir com o laboratório nos aparelhos dos jogadores. Location
  hints são sugestões e "sam" pode cair na América do Norte; sem
  evidência de ganho, nenhum hint foi aplicado. Alternativas
  (Node regional/Oracle/WebRTC) ficam como decisão fundamentada
  após a medição nos aparelhos, sem migração nem contratação.
- Staging redeployado (Worker + Pages) e contrato remoto 13/13.
  Classificação PARTIAL até o playtest humano confirmar fluidez.

## Playtest 2026-12-14 22:01 — quest travada + texto nítido (PARTIAL)

- Causa-raiz: em retrato o `#panel` de exploração é `display:none`
  (3.5); o card Aceitar/Recusar da proposta vivia dentro dele —
  existia no HTML, invisível para o parceiro distante. Propositor
  ficava preso no diálogo "Avisei seu companheiro".
- Correções: banner fixo da proposta fora do painel (visível em
  qualquer modo até responder/expirar), propor fecha o diálogo do
  propositor, FECHAR fecha na tela sem esperar RTT e não reabre por
  snapshot velho, migração limpa diálogo obsoleto de campanha já
  travada mantendo a proposta respondível.
- Latência: interpolação do parceiro com amostras datadas (buffer
  70 ms + extrapolação máx. 120 ms), heartbeat WS 15 s com RTT
  medido, poda de recibos só com recibo novo.
- Texto do Canvas: nome/seta do companheiro, ping e números da
  exploração desenhados após o blit na resolução do backing; DPR
  de retrato até 2. Sprites seguem pixel art.
- Validação: 161/161 testes, typecheck, 15/15 smokes, contrato
  remoto 13/13, E2E dois contextos (aceite de longe pelo banner).
  PARTIAL até o playtest humano confirmar.
- Deploy do frontend staging: branch de produção do projeto Pages é
  `staging` (`wrangler pages deploy dist --project-name
  aldenor-staging --branch staging`). Deploys Preview em outra
  branch NÃO atualizam https://aldenor-staging.pages.dev — foi o
  que aconteceu nas rodadas anteriores a esta.

## Aperto final de latência (2026-12-14 22:15, PARTIAL)

- Playtest: quest/diálogo/texto aprovados, lag "quase imperceptível".
- Delta de movimento: passo comum responde/difunde só posição,
  relógio e proposta (409–427 B medidos) em vez do snapshot leve
  (3.279 B); encontro/erro/duplicado voltam ao snapshot leve.
  Cliente mescla sobre o snapshot atual. Deploy: frontend ANTES
  do Worker (cliente antigo não entende delta).
- Parceiro: buffer de interpolação 70→55 ms, extrapolação
  120→100 ms com assentamento ao tile confirmado (antes repousava
  ~0,8 tile além de onde parou). Simulação: −15 ms de atraso
  visual a RTT 120–160, sem mais saltos.
- Interação: ◆ imediato sobre o herói até o diálogo abrir (RTT
  continua pago pelo conteúdo, não pelo feedback).
- Descartado com evidência: journal de persistência (cômputo do
  passo ~0,07 ms local; risco de durabilidade > ganho provado) e
  buffer adaptativo por jitter (piorou atraso/saltos na simulação
  a RTT ≥200). Piso físico do DO fora da América do Sul intacto.
- Validação: 165/165 testes, typecheck, 15/15 smokes, contrato
  remoto 13/13, delta provado ao vivo contra o Worker staging.
  PARTIAL até o playtest dele.
