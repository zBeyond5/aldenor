# Aldenor Coop — servidor local (Missões 01–05)

Campanha cooperativa autoritativa completa, sem deploy/gasto. O
contrato roda num servidor Node real (HTTP + SSE, persistência atômica
em `server/data/*.json`). Missão 05 (fatia servidor): convite único
parseável `ALD1.<campanha>.<segredo>` (expiração, uso único,
rate-limit, renovação pelo anfitrião, sem recovery no link), início
explícito `session.start` só do anfitrião com 2 conectados+prontos
(pronto não inicia; mudança de personagem/config invalida a
prontidão), sair/voltar sem apagar identidade (inclusive retomada em
batalha) e dados canônicos gerados no build
(`node src/coop/protocolo/gen-world-data.mjs` → `src/coop/protocolo/world-data.js`) para
o Worker importar sem filesystem. O adaptador Cloudflare
(`worker.js` + `wrangler.toml`, Durable Object SQLite, WebSocket
Hibernation) está estruturalmente completo sobre a mesma lógica pura,
mas **não validado em runtime** — wrangler ausente (BLOCKED_ENV).
Ambientes, preflight, deploy/rollback e versionamento do protocolo
(v2) em `docs/DEPLOY.md`.

## Iniciar
```bash
node src/coop/servidor/node-server.js        # http://127.0.0.1:8787
node build.js                     # jogo solo
# abrir dist/index.html?coop=1    # UI coop atrás de feature flag
```

## Fonte canônica: extração validada do solo (Missões 02 e 04)
Na inicialização, `node-server.js` lê os arquivos `src/game/*.js` e
extrai as declarações literais com um parser próprio, sem `eval`:

- `room.parseWorldData()` — mapas MAP–MAP5, casas, NPCs, baú, mausoléu,
  Rei, cogumelos, pontos da Costa/Minas, ids de região.
- `campaign.parseSoloData()` — `ENEMIES` (01) + `ENEMIES_TIER2` (02)
  viram o catálogo `COOP_ENEMIES` injetado em `src/shared/regras/coop-combat.js`
  (multiplicadores coop separados em `COOP_PARAMS`); `QUESTS`,
  `ITEMS_TIER2`, bolsa de restauração, encontros/ninhos/loot/lojas da
  Costa e das Minas, estoque do Borin, `DIALOG_NODES`, kits/cerimônia,
  raridades, slots, talentos, NPCs/pontos dos mapas.

Regras que no solo vivem em código (recompensas 113 XP/135 ouro,
60/38 ouro, preços do Borin, reroll 3 / raridade 10 Fragmentos) são
constantes declaradas em `campaign.js` e **conferidas contra o texto
solo na extração**: se o número mudar lá, a inicialização falha alto
em vez de divergir em silêncio. Referências cruzadas (loja→item,
loot→inimigo/item, encontro→ficha, classe→ninho/kit) são validadas.

Normalização declarada: a linha 12 do MAP5 tem 28 chars no solo; o
servidor completa com parede sólida `T`.

## Estado canônico coletivo × individual
- **Coletivo** (`world`): região, capítulo, `steps` (relógio de fase),
  graça, flags de história, quests + `qprog`, marcas de encontro/
  fragmento/chave, posse de Fragmentos, baús, cogumelos, cerimônia do
  ciclo, Dois de Três (+ bálsamo pendente por jogador), NG+ tier/
  pendência, travessia/diálogo/ping/encontro, último desfecho.
- **Individual** (`players[id]`): posição/direção/presença, classe e
  cerimônia (escolha/troca/selo), nível/XP/atributos base, HP/MP,
  ouro, inventário/equipado/bolsa, consumíveis, talentos, pity/
  obtained, `pendingLoot` + fila, kills, objetivo/ninho de classe,
  opt-in do Aperto. Equipamento/arma/máximos são derivados do
  inventário (`refreshPlayer`), nunca uma segunda fonte.
- **Campanha nova começa no Capítulo I sem classe avançada**
  (`classChosen: false`; `cavaleiro` é só placeholder sem
  multiplicador). Classe só nasce na cerimônia de Eldrin.
  Fixtures de teste declaram classe/nível diretamente e **não marcam
  progressão** (flags/fragmentos/quests).
- **Migração** de campanhas antigas completa defaults sem herdar
  sessão: classe avançada só é reconhecida com evidência de cerimônia
  na própria campanha (cerimônia completa, Capítulo II ou Fragmento).

## Comandos autoritativos
Schema estrito, revisão autoritativa, recibo idempotente (retry
devolve o original), rejeição sem mutação/RNG, mutação sobre clone só
confirmada após persistir. Efeito coletivo acontece uma vez na
transição e paga **uma vez por destinatário** (os dois recebem a
recompensa solo), atomicamente: se um destinatário não cabe na bolsa
de restauração, nada é entregue.

- Exploração: `explore.move` (colisão real, rate limit 120 ms,
  encontros fixos ativos e portais bloqueiam o tile),
  `explore.interact {targetId, index?, choice?}` (baús, cogumelos,
  pontos, portões internos, escadas, encontros fixos),
  `npc.interact {npcId, choice?}` (diálogo coletivo com linhas e
  escolhas; aceite/entrega de missões), `explore.ping`,
  `presence.set`.
- Travessia coletiva: `travel.request {to}` junto ao portal +
  `travel.confirm` do parceiro; pouso atômico dos dois. Rotas:
  vila↔cripta, vila↔costa, vila↔minas, costa↔minas,
  minas↔coração (Chave da Mina) e vila→fortaleza (confirmação dos
  dois inicia Malachar; sem missão, só diálogo). Costa exige a
  cerimônia dos dois; Minas exige também o Fragmento da Maré do
  ciclo. Portais de estrada são bloqueados para passo (divergência
  declarada: no solo pisar teleporta um herói; aqui ninguém viaja
  sozinho).
- Campanha: `shop.buy/sell` (Borin, Tomas; estoque pós-Maré do
  Borin), `inventory.equip/unequip/use/reroll/upgradeRarity/
  borinUpgrade`, `talent.spend`, `loot.claim` (Maren/Tomas/Brann),
  `ceremony.choose`, `campaign.aperto {enabled}`.
- Batalha: `battle.choose` (PLAN→LOCK→RESOLVE, ações incl. `bag`
  para consumíveis regionais) e `battle.swap` (arco↔adaga do
  Patrulheiro, 1×/rodada, sem consumir a escolha).
- NG+: `ngplus.request` + `ngplus.confirm` do parceiro;
  `ngplus.restore` + confirmação restaura o checkpoint pré-NG+
  (consumido ao restaurar). Snapshot expõe só o resumo do checkpoint.

## Regras declaradas
- **Relógio de fase do servidor**: `steps` coletivos da dupla, ciclo
  de 150 como o solo (Dia <70, Entardecer <95, Noite). Frequência de
  encontro sem dobrar: taxa por passo = metade da solo (vila grama
  8% dia/entardecer, 12% noite; cripta 7,5%), tabelas do solo.
- **Aperto autoritativo compatível com PLAN**: o relógio do servidor
  soma só o tempo de PLAN de cada rodada (abertura → LOCK dos dois),
  pausando em desconexão; bônus de +25% XP/ouro individual para quem
  optou (`campaign.aperto`), se o total ≤42 s, só no Capítulo II.
- **Liquidação só de elegíveis derrotados**: invocações nunca pagam;
  auxiliar do Forjador roteirizado paga só se derrotado. Derrota
  restaura 25% do HP em Pedraverde e não conta como vitória
  (`world.lastBattle.outcome` ∈ won/lost/fled).
- **Cerimônia**: escolhas independentes (iguais permitidas),
  desconexão entre escolhas preserva a primeira e pausa; Costa só
  após os dois; kit individual uma vez; troca gratuita única enquanto
  não deixar a área da vila. Em NG+, retorno preserva a classe.
- **Capítulo II sem bloquear combinações**: ninhos comuns coletivos;
  ninho/objetivo de classe por jogador (mesma classe credita os
  dois); entrega do Farol exige os dois prontos. Harpia Rainha e
  Forjador Cego são encontros fixos reais por rota/condição.
- **Escada enfermaria→canal**: o grafo solo (05) declara a aresta
  "escada ao canal das escórias", mas a linha 12 do MAP5 desconecta
  os tiles; o coop implementa a escada como interação
  (`escada_canal`/`escada_enfermaria`) para a rota real existir, sem
  alterar o mapa solo. Achado registrado para correção futura no solo.
- **NG+**: confirmação dos dois; pendências bloqueiam
  (`pendingLoot`, bálsamo de Dois de Três, encontro/travessia);
  checkpoint sanitizado (sem hashes) antes de executar; posse dos
  Fragmentos, classe, nível, equipamento e bolsa preservados;
  progresso do ciclo resetado; batalhas escalam HP ×(1+0,4·tier) e
  dano ×(1+0,25·tier).
- Elite Tier 2 real (12,5%, sem chefe) e distância inicial por
  classe nas Minas seguem o solo; limiar do Forjador escala com o
  HP efetivo coop.

## UI coop (atrás da flag, sem HUD duplicado)
`src/game/25-multiplayer-flag.js`: sem seletor de classe na criação;
interação contextual (NPC/ponto/encontro), diálogo coletivo com
botões de escolha, rotas completas, painel de campanha (loja,
inventário, consumíveis, talentos, resgate, Aperto, NG+/restore) e
batalha com bolsa/troca de arma — tudo como comandos ao servidor,
snapshot como projeção, autosave solo suspenso com sessão ativa.

## Prova
- `tests/coop-campaign-playthrough.test.js` — playthrough com duas
  identidades, seed declarada 20261214, preparação só por comandos
  reais: Pedraverde→Cripta→Rei→Fortaleza→Malachar→Eldrin→classes
  (Patrulheiro+Clérigo)→Costa→Harpia→Minas→Forjador→Dois de
  Três→NG+.
- `tests/coop-campaign.test.js` — extração/migração/idempotência/
  baú atômico/loja-inventário/cerimônia/rotas/ninho/liquidação/
  Aperto/relógio/Dois de Três/NG+-checkpoint.
- `tests/coop-combat.test.js` — combate PLAN/LOCK, fixtures
  declaradas e simulações das 15 combinações classificando
  won/lost/fled/timeout explicitamente.
- `tests/multiplayer-server.test.js` — mapas/colisão, unidade e dois
  clientes HTTP (travessia, encontro, pausa SSE, reinício).
- `tests/coop-missao05-server.test.js` — convite único/rate-limit/
  renovação, início explícito, continuidade em batalha, retenção de
  recibos, identidade dos dados gerados, HTTP e Worker estrutural.

## Limitações
- Worker/Cloudflare não validado em runtime (wrangler ausente,
  BLOCKED_ENV); dados já injetados via bundle gerado e identidade com
  o Node provada em teste — falta o preflight real de `docs/DEPLOY.md`.
- Balanceamento coop calibrado por simulação/playthrough, sem
  playtest humano da dupla; patrulheiro+patrulheiro é a dupla mais
  lenta nas simulações.
- Diálogos da Costa/Minas: linhas replicadas das funções solo (o
  grafo extraído cobre a vila); recompensas conferidas por extração.
