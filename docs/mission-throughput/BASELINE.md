# Linha de base MCA-01

Medição feita antes da implementação no commit `53b2931`, em Linux com paralelismo disponível de 4, Node 24.22.1, npm 10.9.4 e dependências instaladas com `npm ci --offline`. A versão declarada pelo projeto e usada no CI é Node 22. Os tempos abaixo são de parede, com uma execução sequencial por comando, incluindo a inicialização do npm.

| Etapa | Comando original | Tempo | Saída | Evidência |
| --- | --- | ---: | ---: | --- |
| Typecheck | `npm run typecheck:core` | 3,449 s | 0 | TypeScript 5.7.2 concluiu a checagem do Core. |
| Testes unitários | `npm test` | 5,113 s | 0 | 24 arquivos de teste passaram. |
| Build | `npm run build` | 0,365 s | 0 | Gerou `dist/index.html`. |
| Smoke | `npm run test:smoke` | 18,913 s | 1 | Os 12 cenários falharam ao iniciar o Chromium. A mensagem do navegador foi `sandbox_host_linux.cc:41 … shutdown: Operation not permitted (1)`. |

As etapas somaram 27,840 s. O tempo do smoke inclui o prebuild e as falhas de inicialização do navegador. O ambiente recusou a solicitação para repetir a medição fora do sandbox. Portanto, 18,913 s representa o custo observado da falha e a duração de um smoke bem-sucedido permanece desconhecida.

A suíte unitária inclui um teste de identidade que gera `dist/index.html` duas vezes. O comando original de smoke também gera esse arquivo por meio de `pretest:smoke`. Esses acessos ao mesmo arquivo exigem que a suíte unitária, o build explícito e o smoke sejam executados em sequência.

## Regressão MCA-02

A análise anterior aplicava expressões regulares sobre fonte bruto, o que tornava ambíguas as fronteiras de comentários, strings, templates e expressões. MCA-02 usa a árvore sintática do TypeScript já instalado. A auditoria cobre reexports transitivos, imports estáticos com comentários, `require` CommonJS, `import()` literal e interpolação, caminhos absolutos e URLs, aliases, extensões, carregadores indiretos, mudanças que se cancelam entre índice e worktree, remoções e renames, arquivos novos, testes ignorados, links e configuração. O FAST volta à execução unitária completa se qualquer caminho alterado ficar sem cobertura rastreável. O teste de identidade, a VM e os leitores por filesystem continuam com dependências revisadas por hash.

### Chromium

| Hipótese | Evidência local | Tratamento |
| --- | --- | --- |
| Playwright ausente | Playwright 1.55.1 carregou e chamou o navegador nesta execução. | `BLOCKED_ENV / PLAYWRIGHT_MISSING` quando o pacote está ausente. |
| Chromium ausente | O cache contém Chromium e Chromium Headless Shell revisão 1193. O log registra o processo `headless_shell` lançado. | `BLOCKED_ENV / CHROMIUM_MISSING` quando o Playwright identifica a ausência do executável. |
| Binário incompatível ou biblioteca ausente | `chrome --version` reportou Chromium 140.0.7339.186. O `ldd` do headless shell resolveu as bibliotecas listadas. O processo atingiu a inicialização interna do Chromium. | Erro reconhecido de formato, arquitetura ou dependência da plataforma produz `BLOCKED_ENV`. |
| Sandbox do ambiente | Com `chromiumSandbox: true`, o processo saiu com SIGTRAP em `sandbox_host_linux.cc:41` e `shutdown: Operation not permitted (1)`. O processo de diagnóstico observou `NoNewPrivs: 1` e `Seccomp: 2`. | `BLOCKED_ENV / CHROMIUM_SANDBOX`. A sondagem encerra antes de iniciar os cenários. |
| Erro da aplicação ou do runner | Um erro da suíte após o lançamento, erro desconhecido na sondagem ou resultado incompleto reprova o gate. | `FAIL`. Se o build falhar antes, o smoke fica `NOT RUN`. |

Os quatro estados de etapa e as causas conhecidas são exercitados também com uma instalação controlada nos testes do runner. A versão instalada foi examinada no ambiente local. O sandbox do Chromium fica explicitamente ativo tanto na sondagem quanto na configuração da suíte. [Opções de lançamento do Playwright](https://playwright.dev/docs/api/class-browsertype#browser-type-launch)

A regressão local usou Node 24.22.1. A suíte unitária, o typecheck e o build passaram em CHECKPOINT e FINAL. O teste de identidade forneceu o HTML ao perfil sem execução adicional do build. A descoberta do Playwright listou 12 cenários em um arquivo. A sondagem do FINAL registrou bloqueio do sandbox antes da execução dos cenários e retornou saída 2.
