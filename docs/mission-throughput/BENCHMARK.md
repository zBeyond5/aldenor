# Benchmark unitário MCA-02

Foram medidos 10 pares por cenário, em uma árvore temporária a partir de `53b2931` com o runner registrado na base local. Cada cenário altera um único arquivo, com um comentário. Pares ímpares executaram FAST → `npm test` e pares pares inverteram a ordem. Os comandos foram sequenciais e usaram as mesmas dependências. Ambiente Linux x64, Node 24.22.1, npm 10.9.4, paralelismo disponível de 4.

O relógio de parede inclui inicialização, Git, análise e relatórios do FAST. A referência é o `npm test` integral. Foram 60 execuções unitárias com saída zero. Em todas as execuções FAST, a análise selecionou os arquivos esperados e o gate unitário passou. A redução percentual é `1 − mediana FAST / mediana completa`. A economia pareada é a mediana de `completa − FAST` dentro de cada par.

| Cenário | Arquivos | Mediana FAST | Mediana completa | Redução | Economia pareada | Intervalo pareado |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `core/inventory.js` | 1/24 | 3,339 s | 8,141 s | 59,0% | 4,812 s | 3,704 a 5,783 s |
| `core/combat.js` | 16/24 | 9,575 s | 8,523 s | -12,3% | -0,999 s | -3,475 a 2,137 s |
| `src/styles.css` | 1/24 | 2,355 s | 5,496 s | 57,2% | 3,046 s | 1,828 a 3,695 s |

A mediana das reduções nos três cenários foi **57,2%**, ante a meta agregada de 25% do MCA-01. Em combate, a análise consumiu 2,280 s na mediana e o subprocesso de testes selecionados consumiu 6,976 s. O FAST foi 12,3% mais lento nesse cenário. A medição cobre o ciclo unitário. O tempo de um FINAL bem-sucedido com Chromium segue indeterminado no ambiente local.

## Amostras de parede em segundos

| Cenário | Comando | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `core/inventory.js` | FAST | 3,422 | 3,255 | 3,213 | 3,197 | 3,588 | 3,986 | 4,064 | 2,168 | 2,306 | 3,587 |
| `core/inventory.js` | Completa | 8,652 | 9,038 | 8,429 | 8,187 | 7,802 | 8,619 | 7,768 | 7,679 | 6,696 | 8,095 |
| `core/combat.js` | FAST | 10,950 | 6,953 | 9,672 | 11,700 | 8,435 | 10,907 | 9,478 | 8,217 | 8,482 | 9,797 |
| `core/combat.js` | Completa | 8,198 | 6,257 | 7,841 | 8,225 | 10,572 | 9,331 | 8,801 | 8,975 | 8,549 | 8,496 |
| `src/styles.css` | FAST | 5,606 | 3,717 | 6,127 | 2,437 | 2,291 | 2,178 | 2,266 | 2,412 | 2,298 | 2,136 |
| `src/styles.css` | Completa | 7,434 | 5,616 | 9,270 | 6,132 | 5,518 | 5,474 | 5,256 | 5,317 | 5,400 | 5,121 |

## Granularidade e cobertura

- `core/inventory.js` tem um consumidor relevante, `tests/inventory-core.test.js`. O inventário fica fora da lista de módulos injetados no build e na VM.
- `core/combat.js` alcança nove arquivos por imports diretos. São os testes de chefes e NG+, classes, combate do Core, compostos, intenções, loot, recompensas, habilidades e liquidação Tier 2. Chega também a seis arquivos pela VM compartilhada, incluindo o save via codec, e ao teste de identidade via build. A VM avalia a concatenação do Core na inicialização. Iluminação, pathfinding e save podem ser afetados por uma quebra nessa inicialização mesmo com títulos de teste de outros domínios.
- `src/styles.css` chega ao teste de identidade via build. O smoke do FINAL cobre a interface renderizada.

O Node continua a carregar os arquivos de teste com `--test-name-pattern`. O filtro decide quais casos serão executados e também pode afetar descendentes de um teste pai. Títulos como “pendingLoot”, “preferência A/B” ou “RNGs visuais” ilustram por que um padrão com “combate” não demonstra cobertura do grafo. A prova com `combat-core.test.js` e `tier2-settlement-core.test.js` executou 11 casos sem filtro e apenas 1 com `--test-name-pattern=combate`. O caso `pendingLoot` ficou de fora. O FAST preserva todos os casos dos arquivos selecionados. [Documentação do executor de testes do Node 22](https://nodejs.org/download/release/v22.14.0/docs/api/test.html#filtering-tests-by-name)

## Reprodução

Execute a partir do worktree com `node_modules` instalado. O script cria uma árvore temporária a partir do HEAD e imprime as amostras em JSONL. Guarde o stdout e o diretório temporário indicado na primeira linha. Os JSONs dos testes FAST permitem conferir a seleção e os logs de saída.

```sh
node tools/mission-throughput/benchmark.mjs > /tmp/mca-benchmark.jsonl
```

Evite processos concorrentes durante a medição. Para repetir a comparação manualmente, alterne `node tools/mission-throughput/runner.mjs fast` e `npm test` por dez pares em cada cenário, restaurando o arquivo antes de passar ao seguinte.
