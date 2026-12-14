# ALDENOR CORE — estado da implementação

Branch: `aldenor-core` (main intacta; merge só com aprovação do proprietário).
Especificação: Notion "ALDENOR CORE — Fundação Arquitetural e Modernização Técnica".

## Fases

| Fase | Estado | Evidência |
| --- | --- | --- |
| 0 Preflight | PASS | baseline 10588f0, branch isolada |
| 1 Contratos de regressão | PASS | suíte existente preservada e ampliada (36 testes) |
| 2 Manifesto/build | PASS | `src/manifest.json`; build quebra com módulo fora/duplicado |
| 3 Core/estado | PARCIAL | `core/` ESM: contratos, invariantes, LocalGameAdapter, regras puras, motor de combate determinístico (core/combat.js), inventário/conjunto, missões; integração do cliente legado em andamento (Checkpoint C) |
| 4 RNG | PASS | streams combat/encounters/loot/rewards; gameplay migrado; estado no save v4; visual isolado |
| 5 Persistência | PASS | backups rotativos .bak1–3 verificáveis, recuperação, v2/v3/v4 preservados |
| 6 Input/a11y | PASS | lifecycle auditado; trap de foco; E2E de joystick por arraste real aprovado |
| 7 Prontidão 4.0 | PASS (contrato) | RemoteGameAdapter documentado; nenhum backend simulado |

## Arquitetura

- `core/rng.js` — RNG determinístico serializável (mulberry32 por stream).
- `core/contracts.js` — comandos identificados, validação, invariantes.
- `core/adapter.js` — LocalGameAdapter idempotente; contrato remoto.
- `core/rules.js` — regras puras extraídas com testes de paridade.
- `src/game/00-rng-core.js` — ponte legada, mesmo algoritmo.
- Cliente continua Canvas 2D, HTML autocontido, `original/` intacto.

## Pendências honestas

- Extração completa de combate/inventário/missões para o Core (progressiva).
- Typecheck/lint na CI (JSDoc presente; gate ainda não ligado).
- Merge para main: decisão do proprietário.

## Matriz de paridade (Missão 03)

| Sistema | Core | Paridade Cap I | Integrado ao cliente |
| --- | --- | --- | --- |
| Ataque/defesa | sim | sim | não (Checkpoint C) |
| Consumíveis | sim | sim | não |
| Habilidades | parcial | parcial | não |
| Distância/recuo | sim | parcial | não |
| Fuga 60% | sim | sim | não |
| Recompensas XP/ouro | sim | sim | não |
| Loot/pity/fragmento | sim | sim (estatística seed fixa) | não |
| Progressão | sim | sim | não |
| Cap II (relíquias/desafio/contramedidas/chefes) | não | NÃO DECLARADA | não |

Pity: fonte única `player.pity` (formato do save v4).
CI typecheck: adicionar `- run: npm run typecheck:core` após `npm ci`
no job test do ci.yml (conector não envia workflow).

## Checkpoint C — ponte do turno (mapeamento)

Bundle completo: `AldenorCore` expõe damage, rollRarity, xpForLevel,
rollLoot, computeRewards, applyXp, GameRng e applyBattleCommand
(fonte única em `core/`, imports removidos na concatenação).

| Legado (S / S.battle) | BattleState do Core | Observação |
| --- | --- | --- |
| S.hp/maxHp/mp/maxMp/atk/def | player.hp/maxHp/mp/maxMp/atk/def | máximos efetivos (equip. incluído) |
| S.lvl/xp/gold/talentPts | player.level/xp/gold/talentPts | |
| S.potions/ess/elixirs | player.potions/essences/elixirs | |
| S.pity/inventory/obtained/fragments/nextItemId | player.* (fonte única) | formato do save v4 |
| equippedCount() | player.equippedPieces | bônus 6/8 peças |
| b.enemy + foes (allFoes) | foes[] (hp/atk/def/xp/gold/boss/summon) | distância em b.foes[i].distance |
| b.defeatedFoes | defeatedFoes | recompensas multi-etapa |
| b.heroDefending | defending | consumida no 1º dano |
| b.heroStatus / foe status | player/foe.status | veneno etc. |
| b.bossScript/bossPhase/desafio/aperto/lootPools | — sem equivalente | Cap II: NÃO delegar ainda |
| b.busy/flash/lunge/squash | — apresentação | fica no cliente |
| gameRng(stream) | GameRng serializável | estado no save v4 (rng) |

Ações delegáveis sem duplicar autoridade (Cap I): attack, defend,
potion, essence, elixir, flee, recuar, skill (fireball/heal).
Não delegar ainda: encontros Cap II (chapter===2), chefes
roteirizados (bossScript), desafio/contramedidas, loot Tier 2.
Estratégia: battleAct monta BattleState, chama applyBattleCommand,
aplica eventos à apresentação e sincroniza S uma única vez.

### Ponte do turno — estado (Missão 03, fatia delegada)

Delegado ao Core em batalhas Cap I simples (sem aliados/chefe/
morcego/guarda/postura/veneno/NG+ dano/intenção não-ataque):
`atk`, `defend`, `pot`, `ess`, `elixir`, `flee` — ação, turno
inimigo, vitória, recompensas, loot e level-up decididos por
`applyBattleCommand`; `checkBattleEnd` vira apresentação/flags
quando `b.coreCredited` (sem segundo crédito). Bônus de 2 peças
(+5%) entrou no ataque do Core. RNG do turno delegado é o
`GameRng` persistido em `S.rng` (o legado usava `combatSeed`
separado: mesma distribuição, sequência diferente).

Não delegado, com motivo: habilidades Cap I (brutal/storm/mag/
healspell/stance — fórmulas com talentos/magicAtk ainda fora do
Core), intenções heavy/prepare/defend/poison e esquiva do
morcego (motor só modela ataque básico inimigo), chefes e
aliados, Cap II inteiro. Próxima fatia: intenções no motor.

### Intenções Cap I no Core (Missão 03 Fase 5)

Extraídas de decideIntent/hitEnemy/enemyTurn: heavy e poison com
bruto pré-sorteado da intenção publicada; prepare sem dano;
defend com guarda de 1 turno (dano do herói pela metade, consumida)
e contra-ataque se o herói atacou; poison 2/turno por 3 turnos sem
tick na aplicação; esquiva do morcego 35%, 2x, só físico.
`coreDelegable` ampliado: intenções attack/heavy/prepare/defend/
poison, morcego, guarda e veneno ativo delegam. Continuam fora:
habilidades Cap I, postura (stance), NG+ com fator, chefes,
aliados e Cap II inteiro — motivos na matriz abaixo.

### Auditoria Capítulo II (Missão 03 Fase 5)

| Sistema Cap II | Classificação | Evidência legado |
| --- | --- | --- |
| Relíquias (×0,65/1,0/1,45) | NÃO IMPLEMENTADO | 02-missoes-classes-e-combate.js (desafioConfig) |
| Desafio (status/elementos/cadeados) | NÃO IMPLEMENTADO | desafioDefaults/ensureDesafioState (02) |
| Contramedidas (carga/cadeados) | NÃO IMPLEMENTADO | decideIntent carga (17), enemyTurn (18) |
| Intenções Cap II (status/guarda/carga) | PARCIAL | Cap I no Core; status/carga só legado (17) |
| Habilidades de classe | PARCIAL | fireball/heal genéricas no Core; assinaturas só legado (02/18) |
| Chefes roteirizados/fases | NÃO IMPLEMENTADO | bossScript/bossPhase (04/17/18) |
| Loot pools Tier 2 | NÃO IMPLEMENTADO | rollTier2Loot (04-costa-e-minas.js) |
| Elite (HP/ATK/DEF, XP ×1,5) | PARCIAL | flag no contrato; regras só legado (17/18) |
| Aperto cronometrado (+25%) | NÃO IMPLEMENTADO | apertoClockText (17), checkBattleEnd (18) |

Nenhuma paridade de Capítulo II declarada; migração fora desta fatia.

### Habilidades Cap I no Core (Missão 03)

Delegadas: brutal (MP3, ATK+9+0..3, interrompe heavy), storm
(MP7, magicAtk+13+0..5, DEF/2), mag (MP4, magicAtk+6+arcano+
bônus 8 peças+0..3, DEF/2), healspell (MP5, cura 18, HP cheio
recusa), stance (MP2, DEF+4 na batalha, sincronizada na ponte).
Crítico = rolo máximo (selo visual, sem dano extra, como o legado);
bônus de 2 peças e guarda inimiga aplicam como no hitEnemy.
Continuam fora: NG+ com fator, chefes, aliados e Cap II inteiro
(assinaturas de classe, heroImpactDamage/elementos/status).

## Estado final Missão 03 (Fases 6 e 8)

Arquitetura real: cliente captura intenção → comando identificado →
LocalGameAdapter (idempotente) → Core decide → eventos → apresentação
legada (Canvas/animações/sons inalterados). O bundle injeta
`core/*.js` a partir da fonte única; `battleAct` Cap I delega ao
motor, sem autoridade duplicada.

### Matriz final

| Sistema | Core | Integrado ao cliente | Paridade |
| --- | --- | --- | --- |
| Ataque/defesa/consumíveis/fuga | sim | sim (Cap I) | comprovada |
| Habilidades Cap I (brutal/storm/mag/healspell/stance) | sim | sim | comprovada |
| Intenções/esquiva/status Cap I | sim | sim | comprovada |
| Recompensas XP/ouro + progressão | sim | sim (Cap I) | comprovada |
| Loot/pity/fragmento Cap I | sim | sim | comprovada (estatística) |
| NG+ com fator | não | não | legado |
| Chefes/roteirizados | não | não | legado |
| Aliados | não | não | legado |
| Capítulo II inteiro | parcial/não | não | NÃO DECLARADA |

### Testes

- Unitários/integração: `npm test` (68).
- Typecheck: `npm run typecheck:core` verde localmente; na CI falta
  a linha no `ci.yml` (commit web do proprietário; conector não
  envia workflow).
- E2E Playwright: batalha Cap I comum pela UI (encontro na floresta,
  ataque reduz HP do inimigo) + smokes existentes (título, exploração,
  menu, Rei Esqueleto, joystick).

### Pendências

1. NG+, chefes, aliados e Capítulo II seguem no legado.
2. Linha do typecheck no `ci.yml` (proprietário).
3. Merge de `aldenor-core` em `main`: decisão do proprietário.

## Missão 04 fatia 1 — chefes Cap I e NG+

- Rei Esqueleto e Malachar delegam ao Core: intenção decidida por
  `decideBossIntent` (padrões/fases fiéis a `decideIntent`), evento
  `boss.phase` ao cruzar 50%, Corte Brutal cancela o pesado sem dano,
  fuga recusada sem mutação/RNG. Flags/conquistas seguem no fluxo
  legado de encerramento, sem crédito duplicado.
- NG+ em `core/ngplus.js` (puro): tiers/fatores/elegibilidade/
  candidato; legado delega. Fator de dano NG+ aplicado uma vez no
  motor. Aliados e Capítulo II continuam fora da delegação.
- E2E de chefe: NOT RUN nesta fatia (smoke existente do Rei roda na
  CI); testes unitários 71/71, typecheck e build verdes localmente.

## Missão 04 fatia 2 — encontros compostos, E2E e auditoria final

### Encontros compostos

Contrato `foes[]` validado em `tests/compound-core.test.js` (5 testes):
alvo por índice; alvo morto/inexistente recusado sem mutação nem
RNG; turnos inimigos na ordem nativa; intenção/guarda/status por
combatente; contra-ataque de guarda só contra quem atacou o próprio
guarda (fiel a `heroAttackedFoe` do legado — corrigido no motor,
antes qualquer ataque disparava o contra-ataque); recompensa
individual com invocação excluída e derrotado anterior
contabilizado; vitória só com todos caídos; repetição pós-vitória
não duplica.

`b.allies` NÃO delega, motivo exato: no legado ele só existe em
batalhas do Capítulo II — criado em `startTier2Battle`
(17-encontros-de-batalha.js, dupla da sala 05 via
`allies: foes.slice(1)` em 04-costa-e-minas.js) e na invocação do
Golem do Forjador (18-turnos-e-desfechos.js, `bossScript`). Não há
encontro composto do Capítulo I para delegar; delegar `b.allies`
seria migrar Cap II (desafio/status/cargas/lootPools), fora do
escopo. O motor genérico está pronto para essa migração.

### E2E (rodou localmente, Playwright)

`npm run test:smoke`: 8/8 PASS, incluindo novo cenário de chefe
pela UI — dois turnos completos contra o Rei Esqueleto a partir do
autosave na Cripta, HP caindo nos dois ataques (caminho delegado
ao Core). Malachar e NG+ pela UI: NÃO VALIDADO (sem cenário E2E;
cobertos por testes unitários/ponte).

### Matriz final Missão 04

| Sistema | Extraído | Core decide | Integrado | Paridade |
| --- | --- | --- | --- | --- |
| Combate comum | PASS | PASS | PASS | PASS |
| Habilidades Cap I | PASS | PASS | PASS | PASS |
| Intenções Cap I | PASS | PASS | PASS | PASS |
| Rei Esqueleto | PASS | PASS | PASS | PASS |
| Malachar | PASS | PASS | PASS | PARCIAL (sem E2E UI) |
| Fases dos chefes | PASS | PASS | PASS | PASS |
| NG+ | PASS | PASS | PASS | PARCIAL (sem E2E UI) |
| Escalonamento NG+ | PASS | PASS | PASS | PASS |
| Recompensas | PASS | PASS | PASS | PASS |
| Loot Cap I | PASS | PASS | PASS | PASS |
| Progressão | PASS | PASS | PASS | PASS |
| Save v4 | PASS | PARCIAL | PASS | PASS |
| Encontros compostos | PASS | PASS | NÃO INTEGRADO | PARCIAL |
| Capítulo II | PARCIAL | NÃO IMPLEMENTADO | NÃO INTEGRADO | NÃO VALIDADO |

### Auditoria final (13 perguntas)

1. Chefes decididos pelo Core? Sim — `coreDelegable` aceita
   `b.isBoss` Cap I; turno via `applyBattleCommand`
   (tests/bosses-ngplus-core.test.js, bridge-core.test.js).
2. Core controla as duas fases? Sim — evento `boss.phase` ao
   cruzar 50% em core/combat.js; padrões por fase em
   `decideBossIntent`.
3. Intenções desde o primeiro telegraph? Sim para chefes —
   decideIntent (17) delega a `AldenorCore.decideBossIntent`;
   comuns Cap I usam bruto pré-sorteado publicado.
4. Corte Brutal interrompe de verdade? Sim — intenção vira
   `interrupted`, turno inimigo emite `intent.cancelled` sem dano
   (teste dedicado).
5. NG+ calculado pelo Core? Sim — `core/ngplus.js` puro, legado
   delega (03-progressao-e-cerimonia.js).
6. Elegibilidade fiel? Sim — `doisDeTresDone`, tier máximo e
   bloqueios preservados; teste de elegibilidade/preservação/reset.
7. Reinício transacional? PARCIAL — candidato puro validado antes
   do commit legado; falha de gravação não exercitada em E2E.
8. Saves compatíveis? Sim — v4 inalterado, pity fonte única,
   testes de save verdes.
9. Encontros compostos genéricos? Sim no motor (compound-core);
   integração `b.allies` é Cap II, NÃO INTEGRADO.
10. Regra duplicada Core+legado? Não no Cap I delegado
    (`b.coreCredited` trava segundo crédito); Cap II segue só
    legado, sem dupla autoridade.
11. Cap I ainda no legado? Apresentação, flags/conquistas de
    encerramento e persistência (fronteira do cliente, por desenho).
12. CI executa typecheck? NÃO — pendente do proprietário: linha
    `- run: npm run typecheck:core` no `ci.yml` (conector não
    envia workflow). Local: verde.
13. E2E reais? Sim — 8/8 smokes locais, batalha comum e Rei pela
    UI; Malachar/NG+ UI NÃO VALIDADO.

### Gates desta fatia

- `npm test`: 76/76 PASS (71 + 5 compostos).
- `npm run typecheck:core`: PASS local.
- `node build.js`: PASS.
- `npm run test:smoke`: 8/8 PASS local.

## Missão 04.1 — fechamento Malachar + NG+ (E2E pela UI)

Três smokes novos em `tests/smoke/aldenor.spec.js`, perfil
descartável via autosave v4 gravado em localStorage (sem init
script, para o reload provar persistência real):

- **Malachar completo**: herói forte diante do portão da Fortaleza
  (15,3), sobe ao tile G, diálogo e batalha pela UI; fase 2
  apresentada na intenção ("enfurecido"); intenção pesada
  interrompida com Corte Brutal pela UI com HP do herói intacto;
  vitória com tela "A LÂMINA VOLTOU", ouro 100→350 (250 do chefe,
  sem bônus de nível, uma vez), `bossDead` no autosave; reload +
  Continuar mantém ouro e `bossDead`, sem segundo pagamento.
  Nota: `data-mode` pode permanecer `battle` sob a tela de vitória;
  a evidência é `#endTitle` visível.
- **NG+ execução**: save com Dois de três legítimo; Menu → Herói →
  INICIAR NOVO JOGO+ (TIER 1) → CONFIRMAR; tier 1 no autosave,
  nível/ouro/fragmentos e posse dos dois Fragmentos preservados,
  ciclo reiniciado (`bossDead`/`capitulo2Concluido` falsos,
  `dois_de_tres` resetado); reload mantém tier e dados.
- **NG+ bloqueio**: Bálsamo pendente com Eldrin desabilita a
  confirmação, mostra o motivo e não altera tier/ouro/estado.

### Matriz 04.1

| Critério | Resultado |
| --- | --- |
| Typecheck local | PASS |
| Typecheck CI | NÃO VALIDADO — pendente do proprietário (linha no `ci.yml`; conector não envia workflow) |
| CI remota | NÃO VALIDADO nesta fatia (sem push) |
| E2E Malachar | PASS |
| Segunda fase | PASS (intenção "enfurecido" pela UI) |
| Interrupção real | PASS (HP do herói intacto) |
| Vitória Malachar | PASS |
| Recompensas | PASS (ouro exato, uma vez; loot no texto de vitória) |
| Persistência | PASS (reload, sem duplicar) |
| E2E NG+ | PASS |
| Elegibilidade | PASS |
| Bloqueios | PASS (pendência; demais bloqueios cobertos em unitário) |
| Preservação | PASS |
| Falha transacional | NÃO VALIDADO em E2E (unitário/legado apenas) |
| Regressão geral | PASS |

### Gates 04.1

- `npm test`: 76/76 PASS.
- `npm run typecheck:core`: PASS local.
- `node build.js`: PASS.
- `npm run test:smoke`: 11/11 PASS local (8 anteriores + 3 novos).

Veredito 04.1: PASS nos critérios executáveis localmente;
PARCIAL apenas pelo typecheck na CI remota, que depende do
proprietário, e pela falha transacional não exercitada em E2E.

## Missão 05 fatia 1 (Fases 2–5)
- Adapter no caminho real: coreBattleAct despacha pelo
  LocalGameAdapter persistente por encontro, id único
  encontro+sequência+ação; duplicado não reaplica nem consome RNG.
- core/classes.js: 5 classes, WEAPON_RANGES, catálogo SKILLS,
  derivedStatsOf (legado delega), erros de alcance/recuo/troca/
  contra-ataque e acesso a habilidade — extração + paridade.
- Batalhas Cap II ainda NÃO delegam (integração por grupos nas
  fatias seguintes). 80/80 testes, typecheck e build verdes.

## Missão 05 fatia 2 (Fases 6–7)
- core/elements.js: 8 status, 4 elementos (×2/×0,5/×0; couraça
  chefe T2 ×1/×0,85), fichas de arquétipo com cargas, aplicação
  (sem renovação; chefe metade+1×/luta; controle no herói 1 turno)
  e tick de fim de fase. Legado delega elementFactor/
  applyStatusEffect/endPhaseStatus.
- core/desafio.js: presets 0,65/1,0/1,45, relíquias, config
  capturada (cópia), abertura de cadeados, fator de carga
  1,5×restante/total, aperto com tempo injetado (42s, +25%).
  Legado delega desafioConfig. Sem Date.now no Core.
- Batalhas Cap II ainda NÃO delegam. 86/86 testes, typecheck e
  build verdes.

## Missão 05 fatia 3 (Fases 8–10)
- core/tier2.js: decideTier2IntentOf (carga 1/5/9 com rotação,
  avançar precede, status step%4=2, guarda step%4=3, por
  comportamento), roteiro do Forjador (preparar/invocar/atacar/
  sustentar/erguer/martelo, avançar sem consumir etapa),
  transição no limiar 68 e vitória roteirizada, pools
  COSTA/MINAS, decisão de loot Tier 2 (40%/chefe/elite,
  raridade 55/25/12/6/2, fragmento), decisões de
  grant/claim pendingLoot e recompensas elite/aperto.
- Legado delega: decideIntent Cap II, decideBossIntent,
  rollTier2Loot e recompensas Cap II — labels, textos e
  sequências de RNG preservados. Harpia Rainha usa a intenção
  Tier 2 (sem bossScript no legado).
- Batalhas Cap II ainda NÃO delegam (integração por grupos na
  fatia seguinte). 90/90 testes, typecheck e build verdes.

## Missão 05 fatia 4 (Fases 12–15) — matriz final
- Turno Cap II NÃO delega, motivo exato: toda batalha Tier 2
  nasce com lootPools+desafio+distância+habilidades de classe;
  o finishVictory do motor credita loot/recompensas do Cap I.
  Liberar qualquer grupo (A–D) misturaria autoridades ou
  pagaria errado. Encontro Cap II fica inteiro no legado, que
  já delega as DECISÕES (intenção, elementos, status, desafio,
  loot, recompensas) aos módulos do Core.
- E2E Cap II pela UI: Brigão da Costa atacado pela interface,
  HP cai. Smokes 12/12.

| Sistema | Extraído | Core decide | Integrado | Paridade | E2E |
|---|---|---|---|---|---|
| Cap I comum/chefes/NG+ | PASS | PASS | PASS | PASS | PASS |
| Classes/atributos/distância/armas | PASS | PASS | PARCIAL | PASS | PARCIAL |
| Habilidades Cap II | PASS | PARCIAL | NÃO INTEGRADO | PARCIAL | NÃO VALIDADO |
| Elementos/status | PASS | PASS | PARCIAL | PASS | NÃO VALIDADO |
| Relíquias/contramedidas/aperto | PASS | PARCIAL | NÃO INTEGRADO | PARCIAL | NÃO VALIDADO |
| Compostos/Harpia/Forjador | PASS | PARCIAL | NÃO INTEGRADO | PARCIAL | NÃO VALIDADO |
| Loot Tier 2/recompensas | PASS | PASS | PARCIAL | PASS | PARCIAL |
| Turno Cap II | PARCIAL | NÃO | NÃO INTEGRADO | PARCIAL | PASS (legado) |
| Persistência | PASS | PARCIAL | PASS | PASS | PASS |

Multiplayer: regras puras serializáveis e adapter idempotente
prontos; turno Cap II, relógio do aperto e autoridade remota
ainda não. Typecheck CI: NOT RUN (proprietário).

## Missão 05.1 fatia 1 — finishVictory Tier 2 e Grupo A

- `finishVictory` Tier 2 no motor: `tier2RewardsOf` (elite XP×1,5,
  aperto +25% com tempo injetado no estado, arredondamento por
  inimigo, conjunto 6+ +15% após soma, invocações excluídas,
  derrotados anteriores uma vez) e loot regional via
  `rollTier2LootOf` + concessão real `grantTier2LootOf` (catálogo
  Tier 2 no Core, bolsa, essências/poções, Fragmento, Amanhecer).
  Sem pool regional p/ o inimigo, cai no loot Cap I (legado).
  `dropsDisabled` não consome RNG de loot.
- Liquidação idempotente: `settled` + `phase` travam reaplicação.
  Vitória roteirizada: chefe caído encerra com invocação viva.
- PendingLoot: múltiplos pendentes vão para `pendingLootQueue`
  (nova chave aditiva do save v4) sem sobrescrever `pendingLoot`.
- Ponte monta todos os combatentes de `allFoes(b)` com ids
  estáveis, alvo real e sincronização por combatente.
- **Grupo A liberado** (comprovado): Cap II, 1 inimigo comum
  (sem elite/chefe/aliados), espada neutra a distância 0, sem
  status ativo, sem counter blindado, intenção attack/defend;
  ações atk/defend/pot/ess/elixir/flee. Básico devolve 1 MP.
- **Grupos B–G bloqueados, motivo exato**: o motor ainda não
  resolve fielmente armas/distância/habilidades de classe (B),
  elementos/status no turno (C), carga/cadeados/relíquias (D),
  compostos com intenções próprias (E), Harpia (F) e roteiro do
  Forjador (G) — liberar misturaria autoridades ou mudaria
  balanceamento. Decisões seguem extraídas e delegadas.
- Testes: 93/93 unitários, typecheck e build verdes, smokes
  12/12. E2E Costa verde; o primeiro turno do Brigão publica
  carga, fora do Grupo A — delegação provada por testes da
  ponte/motor, não por esse E2E. Typecheck CI: NOT RUN.

## Missão 05.1 fatia 2 — turno Tier 2 integral, grupos B–G

- `applyTier2Turn` em `core/combat.js`: armas/distância 0/1/2
  (alcance do catálogo, troca gratuita do Patrulheiro, recuar,
  contra-ataque só espada/adaga engajado, cajado 2 MP e devolve
  1), habilidades comuns e assinatura de classe, elementos e
  os 8 status (ticks, couraça, controle), presets/relíquias
  (semPocoes/semFuga), cargas/cadeados/contramedidas, IA Tier 2
  publicada, compostos com intenções próprias e roteiro do
  Forjador (preparar/invocar/sustentar/erguer/martelo, transição
  no limiar, vitória roteirizada). Validação transacional:
  recusa não muta estado nem consome RNG. Eventos carregam o
  texto legado (`log`); apresentação não recalcula.
- Ponte sincroniza por id estável (status, distância, guarda,
  patternStep, chargeIdx, bossPhase/bossStep), cria a invocação
  no cliente a partir do evento e move auxiliares derrotados
  para `defeatedFoes` uma única vez.
- **Grupos A–G liberados**: todo encontro Cap II delega inteiro
  ao Core (sem mistura de autoridades no meio da batalha).
- Testes: 99/99 unitários (6 novos de turno Tier 2, seed fixa),
  typecheck e build verdes. E2E novos de Harpia Rainha e
  Forjador Cego (invocação do golem pela UI) aprovados;
  smokes 14/14 na regressão completa. Typecheck CI: NOT RUN
  (proprietário, linha no ci.yml na branch aldenor-core).

## Missão 06 — fatia principal

- Incapacitado em encontro delegado resolve no Core (sem enemyTurn
  legado); resolvedor fixado no início (`_coreResolver`), ação não
  suportada recusada sem fallback silencioso.
- Cura de vitória do conjunto 8 peças na liquidação do Core, antes
  do level-up (ordem legada), sem duplicar no cliente.
- PendingLootQueue: promoção ao resgatar, grant sem sobrescrever,
  bloqueio de NG+ com qualquer pendência; formato antigo preservado.
- Adapter: fingerprint por comando (mesmo ID + payload diferente =
  recusa), comando obsoleto por revisão recusado; invariantes
  HP/MP/ouro/consumíveis/IDs ampliadas.
- E2E Harpia com vitória completa pela UI (incl. turno
  incapacitado delegado). Forjador: entrada/invocação/dano pela UI;
  vitória completa e Fragmentos pós-vitória NÃO VALIDADO em E2E
  (cobertos no motor). NG+ falha de gravação: caminho transacional
  existente auditado, sem E2E dedicado nesta fatia.
- Matriz: combate Cap I/II, autoridade, status, chefes, loot,
  transações, persistência, contratos, idempotência = PASS;
  PendingLootQueue/NG+/E2E = PARCIAL; typecheck CI = NOT RUN
  (proprietário); multiplayer = PARCIAL (regras puras + adapter
  idempotente prontos; relógio autoritativo, identidade de jogadores,
  reconexão e persistência remota não implementados).

## Missão 06.1 — fechamento dos bloqueadores

Altos da auditoria: B1 auxiliar derrotado liquidado (sync por
defeatedFoes + projeção com elite/key) PASS; B2 pendingLoot
(resgate promove fila, especiais sobrevivem ao reload, fila
validada) PASS; B3 save parcial sem herança de sessão
(defaults antes da sobreposição) PASS; B4 overflow Amanhecer
vira pendente `amanhecer:slot:raridade`, sem 501 PASS;
C1 contratos com fingerprint/revisão (Missão 06) PASS parcial
(ator/encontro ainda locais, sem autoridade remota).
Médios: A1/A3 corrigidos na 06; A2/A4, B4b, B5, B6, B7, C2, C3
classificados como risco residual documentado, sem ampliação
de escopo. E2E Forjador com vitória completa e Fragmento da
Brasa persistido PASS; NG+ falha de gravação sem E2E dedicado
(caminho transacional auditado). Typecheck CI NOT RUN
(proprietário). 105 unitários, 14 smokes.

## Missão 06.2 — freeze do Core

E2E de falha de gravação do NG+ criado e PASS: `setItem` do
autosave simulando QuotaExceededError durante a confirmação pela
UI; aviso de falha exibido, autosave anterior byte a byte intacto,
tier 0, nível/ouro/Fragmentos/flags preservados; gravação
restaurada e nova tentativa conclui tier 1, persistindo após
reload. Nenhum defeito comprovado — nenhuma correção de código
necessária (caminho já transacional). Regressão FINAL: 105/105
unitários, typecheck local PASS, build PASS, 15/15 smokes.
Typecheck remoto CI: NOT RUN (workflow do proprietário).
Riscos residuais: médios da auditoria (A2/A4, B4b, B5, B6, B7,
C2, C3) documentados na 06.1; ator/encontro ainda locais, sem
autoridade remota; playtest em aparelho físico pendente.
Core congelado como release candidate, salvo regressão crítica.
