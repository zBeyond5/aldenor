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
