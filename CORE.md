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
