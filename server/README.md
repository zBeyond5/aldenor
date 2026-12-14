# Aldenor Coop — servidor local (Missões 01–03)

Fundação autoritativa local, sem deploy/gasto. Wrangler/Miniflare não
estavam disponíveis offline: o contrato roda num servidor Node real
(HTTP + SSE, persistência atômica em `server/data/*.json`) e o
adaptador Cloudflare (`worker.js` + `wrangler.toml`, Durable Object
SQLite) está estruturado sobre a mesma lógica pura (`room.js`), mas
**não testado** — validar no preflight antes de qualquer deploy.

## Iniciar
```bash
node server/node-server.js        # http://127.0.0.1:8787
node build.js                     # jogo solo (inalterado)
# abrir dist/index.html?coop=1    # UI coop atrás de feature flag
```

## Mapas reais, sem cópia (Missão 02)
Na inicialização, `node-server.js` lê `src/game/00-mapas-e-sprites.js`
e `room.parseWorldData()` extrai as declarações literais (MAP/MAP2/
MAP3/MAP4/MAP5, HOUSES, NPCS, CHEST, CRYPT_DOOR, KING_POS,
CRYPT_CHEST, MUSHROOMS, COSTA_NPCS, COSTA_POINTS, MINAS_NPCS,
MINAS_POINTS, ids de região) com um parser de literais próprio, sem
`eval`; o resultado é injetado via `room.setWorldData()`. Mudou o mapa
do solo, mudou o servidor — não existe segunda cópia para divergir.
Regiões: `vila` (Pedraverde), `cripta`, `costa_do_naufragio`,
`minas_de_brasa`, `coracao_da_mina` (ids do solo). Normalização
declarada: a linha 12 do MAP5 tem 28 chars no arquivo solo; o servidor
completa com parede sólida `T` em vez de tratar o vazio como andável.

Colisão replica `isBlocked` do solo (`15-movimento-e-interacao.js`):
`T/W/C` sólidos; casas 3x2, NPCs, baú, mausoléu e cogumelos na vila;
Rei Esqueleto (até `flags.kingDead`) e baú na cripta; NPCs e pontos
fixos na Costa; `F/o/D`, NPCs e pontos nas Minas/Coração.
Divergências declaradas: entidades de encontro fixo da Costa/Minas
(`costaEncounterAt`/`minasEncounterAt`, fora do arquivo de mapas)
ainda não bloqueiam; companheiros nunca colidem entre si; passo
bloqueado é rejeição sem mudar nem a direção (o solo vira o herói).

## Estado
- Mundo coletivo: `{region, flags, fragments, chapter, travel,
  encounter, dialogue, ping, grace}`.
- Por jogador: slot, posição, `dir`, aparência placeholder
  `{tunic}` por slot, presença `menu|explore`, `connected`, e o
  individual da Missão 01 (nível, HP/MP, ouro, inventário, pity).
- Spawns reais: Pedraverde (5,17)/(6,17) `down`; Cripta (15,17)/
  (16,17) `up`; retorno da Cripta pousa à esquerda do mausoléu
  (23,9)/(22,9) `down`, como o `exitCrypt` do solo.
- Revisão autoritativa, recibos idempotentes e RNG do servidor
  (core/rng.js) como na Missão 01. Segredos só como hash SHA-256.

## Contrato HTTP
- `POST /campaigns` cria dupla + convite (15 min, uso único)
- `POST /campaigns/:id/join {invite}` segundo jogador (limite 2)
- `POST /campaigns/:id/recover {recovery}` retoma identidade
- `POST /campaigns/:id/ready` (header `x-token`); dois prontos = ativo
- `POST /campaigns/:id/command` comando com id/revisão/fingerprint
- `GET /campaigns/:id/snapshot`, `GET /campaigns/:id/events` (SSE;
  fechar a conexão pausa a sessão, inclusive durante encontro)

## Comandos (schema estrito, chaves exatas)
`applyCommand(state, cmd, now)` — `now` é o relógio injetado pelo
hospedeiro (Node passa `Date.now()`); rejeição não muta estado nem
consome RNG; duplicado devolve o recibo original.

- `explore.move {dx,dy}` — passo cardinal com colisão real, rate
  limit de 120 ms por jogador entre passos aceitos. Encontro do
  servidor: graça coletiva de 5 passos (inicial e a cada travessia,
  como `enterCrypt`/`exitCrypt`), depois grama `f` da vila 16%
  (taxa diurna; servidor ainda não tem relógio de fase) e piso `c`
  da cripta 15%, tabelas de inimigo do solo, RNG `encounters` só em
  passo aceito sobre tile de encontro após a graça. Um encontro
  ativo: `phase: "encounter"`, `world.encounter {id: "enc-<revisão>",
  enemy, region, tile, triggeredBy, participants, phase: "PLAN",
  resolver2P: false}` — fronteira explícita: resolver o combate 2P é
  a Missão 03; até lá exploração trava, ping/presença seguem livres.
- `travel.request {to: "vila"|"cripta"}` — só junto ao portal
  (mausoléu na vila, tile `X` de saída na cripta, Manhattan ≤ 1);
  quem pede já confirma. `travel.confirm {}` — o companheiro
  confirma de onde estiver (consentimento para ser movido), com a
  proximidade de quem pediu revalidada; a travessia é atômica
  (região, spawns, direção, graça; diálogo/ping não atravessam).
  Outras regiões têm mapa/colisão/NPC carregados, mas rota ainda não.
- `npc.interact {npcId}` — NPC da região atual a Manhattan ≤ 1;
  diálogo coletivo acompanhado em `world.dialogue` (um por vez,
  visível aos dois; novo interagir em nova revisão substitui).
  Texto/efeitos do grafo de diálogos solo são missão futura.
- `explore.ping {x,y}` — coordenadas dentro da grade 30x20;
  `world.ping {x,y,by,revision}` coletivo. Permitido no menu e
  durante encontro.
- `presence.set {presence: "menu"|"explore"}` — no menu o jogador
  não anda, não interage e não pede/confirma travessia.

## Prova
`node --test tests/multiplayer-server.test.js` — parse/colisão dos
cinco mapas; unidade com relógio falso (rate limit, inválidos sem
mutação/RNG, NPC, ping, presença, travessia, encontro determinístico
seed 12); e dois clientes HTTP independentes caminhando nos mapas
reais (posições independentes), colidindo, falando com NPCs, ping,
presença, travessia vila↔cripta→vila→cripta, encontro com o mesmo id
para os dois, pausa por desconexão SSE, reconexão por recuperação e
reinício do servidor recuperando estado/posições/encontro.
`startServer({seed})` injeta seed determinística só para testes;
produção usa seed aleatória.

## Limitações / handoff Missão 03
Combate PLAN→LOCK→RESOLVE com dois heróis no Core (fechar o encontro
`resolver2P: false`), texto/efeitos de diálogo, rotas para Costa/
Minas e entidades de encontro fixo, relógio de fase (taxa noturna),
WebSocket hibernation no DO e preflight Cloudflare (conta/cotas/CORS)
com aprovação do proprietário. Atenção: `worker.js` ainda não injeta
os dados de mundo (precisa empacotar a fonte do mapa ou os dados
parseados no bundle); sem injeção, comandos de exploração são
rejeitados com erro explícito em vez de inventar mapa.

## Missão 03 — combate cooperativo autoritativo
Motor de rodada em `core/coop-combat.js` (PLAN → LOCK → RESOLVE, dois
heróis por ID, distância por relação, intenção com alvo anunciado),
reutilizando dano/classes/status/loot/recompensas do Core sem executar
o resolvedor solo duas vezes. Comando `battle.choose
{battleId, roundId, action, targetId?, allyId?, skill?, item?, confirm}`:
escolha alterável até confirmar, sem consumir recurso no PLAN; revisão
global defasada é revalidada pelo contexto da rodada (escolhas
simultâneas não se bloqueiam); ao travar os dois, o servidor resolve
(proteção/defesa → distância → suporte/resgate → ataques por prioridade
de classe com desempate alternado → uma fase inimiga → ticks) e liquida
uma única vez (XP/ouro/loot/pity/pendingLoot/level-up individuais,
flags/Fragmentos coletivos). Mecânicas P0: Proteger aliado (redireciona
com mitigação ×0,65, circular anula), Sincronia 0–5 + Golpe em Dupla
(custa 3, exige os dois no mesmo alvo), Resgate com poção/elixir
(1×/jogador/batalha), fuga conjunta (uma resolução; proposta sozinha
vira defesa). Parâmetros coop separados do solo (`COOP_PARAMS`:
HP inimigo ×1,6, chefe ×1,5).
Autoridade (Fase 0): snapshot público sem RNG/recibos; toda mutação
roda sobre clone e só confirma após persistir (falha = nada muda,
retransmissão com o mesmo ID recebe o recibo); conexão SSE antiga não
pausa a sessão atual (geração por jogador); autosave solo suspenso com
sessão coop ativa. Fixtures de chefe (`room.startFixtureEncounter`,
só testes/dev, nunca HTTP) cobrem Rei/Malachar/Harpia/Forjador
(invocação e transição inclusas) — declaradas como fixture, não
progressão. Prova: `node --test tests/coop-combat.test.js` (inclui
simulações das 15 combinações de classe contra a Harpia Rainha,
fixture nível 6) e `node server/e2e-coop.mjs` (dois BrowserContexts,
capturas em `~/workspace/aldenor-40/missao03-*.png`).

## Handoff Missão 04 — campanha cooperativa completa
Progressão de campanha coop (missões/diálogos com efeitos, cerimônia de
classes, rotas Costa/Minas e encontros fixos, loja individual, baús e
portais coletivos), calibragem de balanceamento com playtest real
(patrulheiro+patrulheiro é a dupla mais lenta nas simulações), relógio
de fase no servidor, preflight Cloudflare (conta/cotas/CORS/WebSocket
hibernation, dados de mundo no bundle do Worker) com aprovação.
