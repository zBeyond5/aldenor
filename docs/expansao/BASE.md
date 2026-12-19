# Expansão A Ordem de Malachar — BASE (prompt 01 R00)
- Data: 2026-12-19. Branch: aldenor-ui-system. HEAD testado: 7bf334c.
- Marcos verificados no histórico: 157eb4f, b37521d, 803c760 (ancestral de HEAD).
- Atlas presentes: pedraverde-pro/hybrid/signature/pro-remaster (json+png).
- Comandos: npm test (687/687, ~43s), node build.js, typecheck:core, typecheck:server, test:smoke (15/15, ~1,9min).
- Fronteira arte: reconstrução visual em andamento preservada; expansão não altera padrão, B Pro referência, Diário intacto.
- Falhas: nenhuma nova. Jitter/iluminação/MP 10/7 históricos não reproduzidos nesta rodada (suíte verde); causa não atribuída.

## Donos de cada dado e testes (prompt 02)
- Catálogo imutável (espécies/itens/classes/habilidades/regiões): `src/game/01,02,04,05` + `core/`; extração canônica `server/campaign.js:parseSoloData` → gerado `server/data/world-data.js` (nunca editar à mão). Testes: `tests/data.test.js`, `tests/expansao-02-inventario.test.js`, `node server/gen-world-data.mjs --check`.
- Jogador (nível/classe/inventário/talentos/pontos): payload solo v4 (`src/game/22-salvamento.js`) / `players[id]` coop (`server/campaign.js:defaultPlayerFields`). Testes: `tests/save.test.js`, fixtures em `tests/fixtures/expansao/`.
- Progresso/campanha (quests/flags/relógio/Lua/NG+): `quests.*` no save / `world` autoritativo no coop (`defaultWorld`/`normalizeCampaign`). Testes: `tests/quests-*.test.js`, `tests/coop-campaign*.test.js`, `tests/bosses-ngplus-core.test.js`.
- Sessão de batalha (status/distância): instância, fora do save. Testes: `tests/combat*.test.js`, `tests/classes-core.test.js`.
- Inventário por ID + lacunas: `docs/expansao/INVENTARIO.json|.md`, gerado por `tools/expansao/inventario.mjs` (`--check` prova determinismo).
