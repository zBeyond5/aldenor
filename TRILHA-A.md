# Trilha A — Rede de segurança

## Cobertura

| Área | Verificação |
| --- | --- |
| Save | CRC32 IEEE com vetor conhecido e JSON canônico recursivo. Round-trip v4 a partir do estado inicial real, com campos conhecidos e extras, metadados e exclusão do estado transitório. Save v2 em JSON nu e save v3 com envelope e CRC fixo, ambos em Base64. A migração define a classe como Cavaleiro, deixa as marcas de início e conclusão do Capítulo II falsas, atribui zero pontos de habilidade, preserva a aparência e permite reexportar em v4. O decoder recusa checksum alterado, dados corrompidos, truncados ou inválidos e marcas inconsistentes de conclusão e do Bálsamo da Mina. |
| Combate | Dano pela fórmula K=8 com resultados calculados à mão, arredondamento e piso de 1. Alcances de espada, arco e cajado nas distâncias 0/1/2, custo de MP do cajado e regra de recuo. A intenção corpo a corpo anuncia avanço a 1/2 e ataque a 0. A recusa por alcance mantém HP, MP, distância, turno, RNG e intenção. O recuo entrega à resolução a intenção original. |
| Traçado dourado | Rota mínima ao redor de paredes, chegada com só o tile atual, saída real da Cripta rumo a um objetivo nas Minas, portão que interrompe o traçado até a missão ativa e rota parcial para objetivo isolado. |
| RNG | A mesma semente reproduz a sequência do LCG de combate, do RNG visual do mapa e do gerador visual do título. Sementes diferentes de combate e do título produzem sequências distintas. |
| Smokes | Cinco casos em Chromium a 390 × 844 com entrada móvel e movimento reduzido. Cobre logo e menu inicial, nova aventura em Pedraverde com autosave v4, um passo do herói, abertura e fechamento do menu e ataque ao Rei Esqueleto. Erros de console e exceções da página fazem o caso falhar. |

## Como os testes executam o código

Os testes Node carregam os trechos reais em contextos independentes de `node:vm`, seguindo o padrão de `tests/data.test.js`. O codec usa o estado inicial, a aparência, a validação e os defaults do jogo. O contexto fornece `atob`, `btoa` e um objeto `window` para a API de aparência. As fixtures legadas são pequenas e ficam no teste.

O teste de combate extrai as tabelas, validadores, RNG, intenção e `battleAct`. As rotas de ação exercitadas usam inventário e log reais. A renderização do painel, a atualização do HUD e a entrada em `enemyTurn` usam stubs. O relógio é fixado nos testes de reprodutibilidade do LCG. No teste do traçado, o alvo vem de um stub de `objectiveTarget`. Os cenários sintéticos fornecem apenas a grade e as dimensões. As funções de colisão, portões, BFS, cache e grafo de regiões são as do jogo. A busca roda no VM com limite de um segundo.

`npm run test:smoke` gera o build via `pretest:smoke` e abre `dist/index.html` com `file://`. O jogo é empacotado em um único HTML. O teste intercepta a folha externa de fontes para cada navegação poder rodar offline com fontes de fallback. Para a batalha, o codec real cria um save v4 e um script de inicialização o grava na chave existente `aldenor.autosave.v3`. A interface retoma a exploração ao lado do Rei Esqueleto. A interação e o diálogo iniciam o combate sem sorteio de encontro. A verificação exige que o primeiro ataque reduza o HP do chefe, para qualquer rolagem desse ataque.

## Resultados locais

`npm test` passou com Node v24.22.1.

```text
> test
> node --test

✔ tests/build-identity.test.js (895.967393ms)
✔ tests/combat.test.js (870.262598ms)
✔ tests/data.test.js (383.740832ms)
✔ tests/pathfinding.test.js (584.454494ms)
✔ tests/save.test.js (430.497019ms)
✔ tests/syntax.test.js (322.11521ms)
ℹ tests 6
ℹ pass 6
ℹ fail 0
```

A execução adicional com `node --test --test-isolation=none` confirmou 21 casos individuais aprovados, incluindo os três existentes. O teste de build confirmou identidade byte a byte. `git diff --check` e `git diff --exit-code -- src/ original/` passaram.

`npm install` retornou `EPERM` ao acessar `https://registry.npmjs.org/@playwright%2ftest`. `npx playwright install chromium` retornou `EPERM` ao resolver `playwright` no registro, antes do download do navegador. As duas tentativas de execução fora do sandbox foram rejeitadas com `approval request failed`. `npm run test:smoke` gerou o build e parou em `playwright: not found`.

O runner Playwright 1.55.1 pré-instalado reconheceu os cinco casos. Na tentativa de execução, ele parou com `Executable doesn't exist` para `chromium_headless_shell-1193`. O launcher do Chromium fornecido pelo ambiente também foi testado e retornou `unshare: Operation not permitted`. A primeira execução dos casos no navegador fica para o CI.

## CI e trabalho futuro

O job de testes do [workflow](.github/workflows/ci.yml) usa Node 22, instala as dependências, roda `npm test`, instala Chromium com as bibliotecas de sistema e roda `npm run test:smoke`. O deploy existente do Pages depende desse job. `@playwright/test` é a única nova dependência direta, apenas de desenvolvimento, com versão fixa. O lockfile depende da primeira instalação bem-sucedida. O dono precisa commitar o workflow pela web porque a tentativa anterior de envio pelo conector recebeu 403.

A cobertura de intenção chega até a entrada em `enemyTurn`. O resolvedor completo e seus callbacks de efeitos ficam para a cobertura da Trilha C. Os testes de save se concentram no codec. O smoke de autosave acrescenta escrita e retomada pela interface, pendentes de verificação em Chromium.

O LCG de combate é inicializado pelo relógio e seu estado fica fora do save. Encontros aleatórios de exploração e loot usam `Math.random`. Para as Trilhas E/F, uma eventual reprodução de sessão ou sincronização de resultados exige controlar também essas fontes de aleatoriedade e definir como transportar o estado do RNG de combate.
