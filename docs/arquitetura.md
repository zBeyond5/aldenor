# Arquitetura do Aldenor — mapa declarado (Reestruturação 02, 2026-12-20)

Refatoração sem mudança de comportamento, autorizada pelo Christyan em
2026-12-20. Baseline antes: suíte 822/822, smoke 15/15, contrato coop
13/13, staging+Worker casados (build a55830b6). Os mesmos portões valem
depois de cada fatia.

## Convenções declaradas

- Nomes de pasta em pt-BR quando o domínio é do jogo; termos técnicos
  consagrados (`shared`, `coop`, `tools`, `tests`, `assets`, `docs`)
  ficam em inglês. Um padrão só por camada, sem mistura nova.
- Arquivo solto na raiz: só convenção — `README.md`, `AGENTS.md`,
  `LICENSES.md`, `package.json`/`package-lock.json`, configs
  (`playwright.config.js`, `tsconfig.*.json`, `.gitignore`) e
  `build.js` (entrada declarada do build, referenciada pela CI).
  Todo o resto vive em subpasta de domínio.
- `original/` é intocável (build pré-migração).

## Mapa de pastas

```
src/
  game/            cliente solo+coop (Canvas 2D, concatenado pelo manifesto)
    mundo/         mapas, terreno, cenário, movimento, loop
    combate/       encontros, turnos, classes em batalha
    sistemas/      estado, equipamentos, progressão, salvamento, quests
    arte/          sprites, animação, iluminação, efeitos, aparência
    ui/            painel, HUD, menu, loja, controles, tela inicial
    audio/         música e efeitos sonoros
    coop/          flags e pontes do cliente coop dentro do jogo
  styles/          CSS modular (ordem declarada no manifesto)
  title/           tela inicial (JS+CSS próprios)
  shared/          GLOBAIS/COMPARTILHÁVEIS — fonte única cliente+servidor
    regras/        regras puras (dano, loot, recompensas, RNG, classes…)
    expansao/      regras da expansão A Ordem de Malachar e Lua Sangrenta
    contratos/     contratos/validação de comandos e adaptadores
  coop/
    cliente/       adaptador remoto do cliente coop
    servidor/      Worker/ Durable Object, sala, campanha, servidor local
    protocolo/     geração de dados do mundo e checagem de contrato
  index.template.html, manifest.json   (entrada e ordem declarada do bundle)
assets/            atlases, paletas, catálogos e manifestos de arte
tools/             auditoria/, simulacoes/, provas/, art/, expansao/…
tests/             espelha domínios: shared/, coop/, ui/, arte/, expansao/,
                   rodadas/ (testes numerados das rodadas), support/, fixtures/
docs/              documentação, handoff/, art/, expansao/ e este mapa
audit/             auditorias pontuais versionadas
```

## Globais e compartilháveis — o que é global e por quê

- `src/shared/` é o único lugar de regra compartilhada: o cliente recebe
  esses módulos concatenados no bundle como `AldenorCore` (build.js) e o
  servidor coop importa os mesmos arquivos como ESM. Fórmula, constante
  ou contrato usado dos dois lados mora aqui — nunca duplicado.
- Constantes globais do jogo (tiers, pity, ciclos da Lua, catálogos)
  vivem junto da regra que as usa em `src/shared/regras/` ou
  `src/shared/expansao/`, exportadas e nomeadas — sem global implícito
  novo no cliente.
- O único global de runtime do cliente é `window.__ALDENOR_BUILD__`
  (config pública por ambiente, injetada pelo build) além do namespace
  histórico do bundle concatenado; módulos novos de cliente entram pelo
  manifesto em `src/manifest.json`, na subpasta do domínio.
- Protocolo coop (versão, digest dos dados do mundo, capacidades) é
  declarado em `src/coop/protocolo/` e consumido por cliente e servidor;
  divergência de digest recusa o par com segurança.

## Como adicionar código

1. Regra pura ou compartilhada → `src/shared/<domínio>/`, com teste em
   `tests/shared/` (ou `tests/expansao/`).
2. Tela/efeito/mundo do cliente → `src/game/<domínio>/` + entrada no
   manifesto na posição de carga correta.
3. Coop → `src/coop/cliente|servidor|protocolo/`; nunca regra de jogo
   nova dentro do servidor — ela nasce em `src/shared/`.
4. Ferramenta → `tools/<tipo>/`; documento → `docs/<tema>/`.

## Antes/depois (fechamento, 2026-12-20)

| | Antes | Depois |
|---|---|---|
| Arquivos rastreados | 660 | 669 |
| Soltos na raiz | 20 | 10 (só convenção/config) |
| `tests/` soltos | 316 | 0 (arte/coop/expansao/rodadas/shared/ui + support/smoke/fixtures) |
| `tools/` soltos | 27 | 0 (auditoria/simulacoes/provas/binarios/arte + art/art-lab/expansao/mission-throughput) |
| `src/game/` soltos | 30 | 0 (7 domínios) |
| `core/` + `server/` na raiz | 40 | 0 → `src/shared/` (26) + `src/coop/` (13) |

Equivalência de caminhos: `core/X` → `src/shared/{regras,expansao,contratos}/X`;
`server/{worker,room,campaign,node-server}` → `src/coop/servidor/`;
`server/client/remote-adapter.js` → `src/coop/cliente/`;
`server/{gen-world-data,contract-check}.mjs` e `server/data/world-data.js`
→ `src/coop/protocolo/`; `src/appearance.js` → `src/game/arte/appearance.js`;
documentos da raiz → `docs/`. Documentos históricos em `docs/`/`audit/`
citam os caminhos antigos — valem por esta equivalência.

Portões no fechamento: suíte 822/822, typecheck core+servidor, smoke
15/15 (390×844), contrato coop remoto 13/13 após republicar
staging+Worker da mesma fonte. Sem mudança de comportamento nem de save.
