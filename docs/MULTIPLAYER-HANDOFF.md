# ALDENOR 4.0 — Handoff técnico (Missão 00)

Base: branch `aldenor-multiplayer` = integração validada (Core congelado
06.2 + visual 3.5). Regressão na base: 105/105 unitários. Este documento
confronta o master design (Notion, resumido em `ALDENOR-4.0.md`) com o
código atual e define o contrato da primeira implementação. Nada aqui
autoriza deploy, conta ou gasto — isso é decisão do proprietário.

## 1. Plano × código atual

| Peça do design | Estado real | Lacuna |
|---|---|---|
| Core compartilhado puro | `core/` ESM+JSDoc, sem DOM: combat, tier2, classes, elements, loot, rewards, inventory, quests, ngplus, rng com streams serializáveis | Motor de batalha assume **um** herói (`player` singular) |
| Contratos de comando | `core/contracts.js`: tipos, `validateCommand`, invariantes; comando inválido não consome RNG nem muta | Payload ainda genérico; alvo por índice em parte dos caminhos |
| Adapter/idempotência | `LocalGameAdapter`: fingerprint por comando, revisão obsoleta recusada, `RemoteGameAdapterContract` documentado | Recibos em memória; ator/encontro locais, sem autoridade remota |
| RNG determinístico | mulberry32, streams combat/encounters/loot/rewards, persistido no save v4 | Seed nasce no cliente (`crypto.getRandomValues`) — no coop nasce no servidor |
| Persistência | Save v4 CRC32, migração v2/v3, backups rotativos, NG+ transacional provado em E2E | Local (localStorage); sem estado de sessão compartilhado |
| Relógio autoritativo | Aperto usa tempo injetado no Core (sem `Date.now()`) | Quem injeta hoje é o cliente; no coop, o servidor |
| Identidade/reconexão | Inexistente | Token de sessão + segredo de recuperação a construir |
| Frontend | HTML autocontido, GitHub Pages, Canvas 2D | Cliente precisa virar projeção de estado remoto no modo coop |

Veredito: a fundação de regras está pronta para ser hospedada; o trabalho
multiplayer é **estado por jogador + transporte + autoridade**, não
reescrita de regras.

## 2. Adaptações necessárias

### Estado por jogador
- `SessionState { revision, world, players: { [playerId]: PlayerState }, encounter? }`
  onde `PlayerState` reaproveita o formato atual do herói (classe, nível,
  HP/MP, equipamento, inventário, pity, consumíveis, aparência, pendingLoot).
- `world` guarda o coletivo: flags de história, missões, Fragmentos,
  troféus, tier NG+, posição/region compartilhada ou por jogador (decisão
  de design: exploração conjunta com líder, ou posições independentes com
  encontro compartilhado — recomendar líder para a v1, mais simples e
  coerente com "pausa segura").
- Save solo v4 intocado; sessão coop tem formato próprio versionado
  (`coopVersion: 1`) no servidor, com snapshot exportável para depuração.

### Resolução cooperativa (2 humanos)
- Turno em fases **PLAN → LOCK → RESOLVE**: cada jogador envia
  `battle.action` com `actorId` próprio; quando ambos travam (ou timeout
  de desconexão pausa), o servidor resolve na ordem definida (velocidade/
  iniciativa do Core) e emite eventos ordenados.
- Motor precisa aceitar lista de heróis: alvo inimigo escolhe entre os
  dois, intenção inimiga declara alvo, cura/proteção/resgate entre
  aliados, incapacitado de um não encerra a luta enquanto o outro vive.
  Isso é a maior alteração de regra — fazer no Core com testes, mantendo
  o caminho solo bit a bit (paridade provada pela suíte atual).
- Balanceamento em dupla (HP/dano inimigo, gate 8–12 ações) é decisão
  posterior com playtest; não embutir números sem evidência.

### Autoridade remota
- Servidor valida tudo com `validateCommand` + invariantes; cliente só
  envia intenções e renderiza projeções/eventos. Nenhuma regra no cliente
  coop (o resolvedor local fica só para o solo).
- Revisão monotônica por sessão; comando com revisão obsoleta é recusado
  com a revisão atual para ressincronizar. Alvo sempre por ID estável de
  combatente, nunca índice.

### Inventários e recompensas
- Inventário, ouro, pity, pendingLoot e consumíveis **por jogador**
  (design: loot por pessoa, até 2 drops por encontro; solo segue 1).
- XP/ouro: por pessoa com o mesmo valor (evita corrida); flags, Fragmentos
  e troféus coletivos em `world`. Loja opera no inventário de quem compra.

### Missões e flags
- `core/quests.js` passa a operar sobre `world.flags`; diálogo/missão
  avançam uma vez, com evento para os dois clientes. Nenhum avanço
  unilateral de história (design): gatilhos de história exigem ambos
  presentes/conectados.

### Persistência
- Durable Object por sessão (dupla) com SQLite: tabelas `session`
  (snapshot + revision), `receipts` (commandId, fingerprint, resultado),
  `players` (identidade/recuperação). Escrita transacional por comando:
  aplicar → gravar snapshot+recibo → responder. Falha = nada aplicado.
- Reconexão: cliente apresenta token; servidor devolve snapshot na
  revisão atual + eventos desde a última revisão conhecida do cliente
  (ou snapshot completo, mais simples na v1).

## 3. Contrato do servidor (Cloudflare)

Stack: **Workers + Durable Objects (SQLite) + WebSocket** (hibernation
API). Um Worker fino roteia; um DO por dupla serializa comandos (sem
locks distribuídos). Core importado como ESM puro — o mesmo `core/`.

### Mensagens (JSON, `v: 1`)
Cliente → servidor:
- `hello { token?, recoverySecret?, lastRevision? }`
- `command { id, actorId, type, payload, revision }` (contrato atual)
- `ping {}`

Servidor → cliente:
- `welcome { playerId, revision, snapshot }`
- `result { commandId, ok, error?, revision, events[] }`
- `events { revision, events[] }` (para o outro jogador / ressincronia)
- `presence { playerId, connected }`
- `error { code, message }`

### Regras do contrato
- **Idempotência persistida**: `receipts` por `commandId`; repetição com
  mesmo fingerprint devolve o resultado gravado sem reaplicar nem consumir
  RNG; mesmo ID com payload diferente = recusa.
- **Revisões**: só o servidor incrementa; comando fora de revisão é
  recusado antes de qualquer mutação.
- **Relógio**: servidor injeta o tempo do Aperto e de timeouts; cliente
  nunca decide prazo.
- **Pausa segura**: desconexão de um jogador pausa resolução e história;
  presença é evento, não punição.
- **Segurança mínima**: token de sessão aleatório em memória do cliente,
  segredo de recuperação guardado com hash no DO, rate limit por conexão,
  payload com tamanho máximo e schema validado, CORS restrito à origem do
  Pages. Sem contas, sem e-mail, sem dados pessoais na v1.

### Testes locais e preflight
- `wrangler dev` + Miniflare: DO/SQLite/WebSocket locais, dois clientes
  simulados em teste (Node) cobrindo hello, comando idempotente,
  revisão obsoleta, reconexão, pausa por desconexão e resolução PLAN/LOCK.
- Core roda igual em Node e no Worker (sem APIs de navegador) — teste de
  paridade solo continua sendo a suíte atual (105) a cada fatia.
- **Preflight de infra (antes de qualquer deploy, com aprovação)**:
  confirmar conta Cloudflare e plano; cotas atuais de Workers/DO/SQLite
  no free tier e o que acontece ao exceder; custo estimado de uma dupla
  jogando (requisições/dia, armazenamento); domínio/origem do Pages para
  CORS/WSS; estratégia de rollback (flag no cliente volta ao solo).
  Números de cota/preço devem ser revalidados na data — não confiar neste
  documento para valores.

## 4. Decisões pendentes do proprietário (as 7 do design)

1. Dupla privada permanente, 2 humanos, sem matchmaking/PvP/chat/voz.
2. Ambos começam juntos no Capítulo I; classes após Malachar.
3. Loot/recompensas por pessoa; flags/troféus coletivos.
4. Pausa segura em desconexão; sem avanço unilateral de história.
5. Sem importar save solo para coop na v1.
6. Stack Cloudflare (Colyseus só se inviável); gasto só com aprovação.
7. Quem é o segundo jogador dos testes reais (2 dispositivos/redes).

Sem essas confirmações, a implementação pode avançar localmente
(contrato + testes), mas não há deploy nem gate de diversão honesto.

## 5. Primeira missão de implementação sugerida

**Missão 01 — Fundação local do servidor (sem deploy).**
Escopo: esqueleto Worker+DO em `server/` rodando só local
(`wrangler dev`/Miniflare), `SessionState` com 2 jogadores, hello/
welcome, comando `battle.action` resolvido pelo Core atual em encontro
de teste, recibos persistidos, revisão, reconexão com snapshot, pausa
por presença. Sem exploração, sem lobby público, sem conta Cloudflare.

Critérios de aceite:
- Dois clientes locais completam um encontro de teste via servidor,
  com eventos idênticos nos dois e resultado igual ao Core em Node.
- Repetir um comando não reaplica nem consome RNG (recibo provado).
- Comando com revisão obsoleta recusado sem mutação.
- Desconectar e reconectar restaura snapshot e revisão corretos.
- Suíte solo intacta: 105/105 + typecheck + build + smokes.
- Nenhum deploy, nenhuma conta, nenhum gasto; relatório com o que falta
  para o preflight real.
