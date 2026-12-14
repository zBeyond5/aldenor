# Mission Throughput

Na raiz do worktree do Aldenor, use Node 22, npm e Git.

```sh
npm ci
node tools/mission-throughput/runner.mjs fast
node tools/mission-throughput/runner.mjs fast --base HEAD~1
node tools/mission-throughput/runner.mjs checkpoint
npx playwright install --only-shell chromium
node tools/mission-throughput/runner.mjs final
```

| Perfil | Quando usar | Cobertura |
| --- | --- | --- |
| FAST | Durante uma edição | Arquivos de teste afetados, com execução integral de cada arquivo. Usa a suíte unitária completa em caso de incerteza. |
| CHECKPOINT | Antes de registrar um ponto de controle | Suíte unitária completa, typecheck do Core e build. |
| FINAL | Para fechar a missão | Gates de CHECKPOINT e suíte de smoke Chromium com sandbox ativo. |

Para validar o próprio runner, execute `node tests/mission-throughput/runner.spec.mjs`. O [protocolo Muse ↔ runner](MUSE-INTEGRATION.md) especifica o contrato automatizado.

## Como ler a seleção

A base padrão é `HEAD`. O relatório inclui alterações em relação à base, no índice e na árvore de trabalho, além de arquivos novos que o Git reconhece. Para analisar a partir da divergência com outra branch, passe explicitamente o resultado de `git merge-base HEAD <branch>` em `--base`. Mantenha a árvore estável durante a execução. Use worktrees distintos para execuções simultâneas que escrevem em `dist/`.

O FAST usa o parser do TypeScript instalado pelo projeto para reconhecer imports e reexports ESM, `import()` literal e `require()` local com resolução CommonJS. O relatório mostra um caminho transitivo por arquivo de teste selecionado. As arestas por concatenação, filesystem e VM em `project.mjs` têm hashes associados. Revise o mapa e o hash juntos ao modificar um carregador auditado.

O fallback roda a suíte unitária completa quando encontra uma base inválida, remoção, rename, configuração alterada, caminhos absolutos ou aliases, import computado, link simbólico, teste fora da descoberta auditada ou mudança sem caminho até um teste. A inspeção procura também fontes e testes ignorados pelo Git. O mapa é uma análise estática do projeto. Carregamentos por plugins, reflexão e outras formas de execução indireta exigem revisão da regra de seleção. O resultado do benchmark está em [BENCHMARK.md](BENCHMARK.md).

## Como ler os gates

O runner imprime progresso no stderr e entrega no stdout uma linha de resumo seguida dos caminhos de `report.md` e `report.json`. Cada execução produz uma pasta exclusiva sob `TMPDIR` ou o temporário padrão. Preserve essa pasta para manter os logs e o diagnóstico acessíveis.

- **PASS** significa que a etapa executou com sucesso. FINAL retorna 0 somente com as quatro etapas em PASS.
- **FAIL** significa falha de código, comando, configuração ou erro de origem indeterminada. A primeira etapa com FAIL determina a saída geral na ordem do relatório.
- **NOT RUN** significa etapa fora do perfil ou impedida por pré-requisito. Se o build falhar, o smoke recebe NOT RUN.
- **BLOCKED_ENV** significa impedimento ambiental identificado numa sondagem isolada do navegador, como Playwright ausente, Chromium ausente, biblioteca do sistema, incompatibilidade ou sandbox. O smoke da aplicação fica pendente e FINAL retorna 2 quando os demais gates passam.
- **PARCIAL** é o resultado geral quando as etapas executadas passaram e a cobertura ainda está incompleta. FAST e CHECKPOINT retornam 0 nessa situação. FINAL incompleto retorna código diferente de zero.

O CHECKPOINT e o FINAL fazem a coleta de mudanças sem montar o grafo. Quando o teste auditado de identidade passa e produz um `dist/index.html` novo, o runner usa esse artefato como evidência do build. Com scripts, fonte ou evidência diferentes, executa o build explícito. O teste de identidade conserva as duas gerações que usa para provar determinismo.

O FINAL prova o lançamento local com `chromiumSandbox: true` antes de rodar a suíte de smoke inteira com a mesma opção. Mudanças nas opções do `playwright.config.js` ou nos scripts de smoke exigem revisão da configuração adaptada e do contrato auditado. A proposta de CI consta do [patch MCA-01](ci-optimization.patch).
