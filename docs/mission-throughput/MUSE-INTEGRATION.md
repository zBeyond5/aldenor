# Integração Muse ↔ Mission Throughput

O protocolo usa o executor local do Muse e os artefatos do runner. O Muse mantém o identificador da missão, o worktree, a revisão ou a base fornecida e a referência de cada execução no seu registro de trabalho.

## Solicitação

1. Resolva o worktree e o perfil. Use FAST no ciclo de edição, CHECKPOINT após uma entrega intermediária e FINAL antes do fechamento. Execute uma validação por worktree quando houver escrita em `dist/`.
2. Monte os argumentos individualmente. O comando é `node tools/mission-throughput/runner.mjs <perfil> [--base <ref>]`. Omita a opção para usar `HEAD`. Use uma referência imutável quando precisar reproduzir a mesma comparação.
3. Capture o código de saída, o stdout e o stderr. O stderr mostra o progresso. O stdout contém três linhas na conclusão normal, com o resumo, o caminho absoluto do Markdown e o caminho absoluto do JSON, nessa ordem.

## Resposta

Leia `report.json` e valide `schemaVersion: 2`, o perfil, a presença das quatro etapas e a correspondência de `exitCode` com o código do processo. Se o processo for interrompido ou a resposta estiver ausente ou inconsistente, registre falha de execução e conserve os fluxos capturados.

| Campo | Uso pelo Muse |
| --- | --- |
| `profile`, `status`, `exitCode` | Avaliar a transição da missão. |
| `impact.base`, `impact.revision`, `impact.changed` | Mostrar a base pedida, o commit resolvido e os arquivos observados. |
| `impact.mode`, `impact.tests`, `impact.paths`, `impact.reason` | Explicar seleção ou fallback. A lista fica vazia em modo completo. |
| `analysisMs`, `durationMs`, `tasks[].durationMs` | Medir feedback e tempo de cada etapa. Etapas paralelas podem se sobrepor. |
| `tasks[].status`, `reason`, `command`, `exitCode`, `signal` | Determinar quais gates passaram e por que os demais ficaram pendentes. |
| `tasks[].stdout`, `stderr`, `diagnostic`, `playwrightReport`, `sourceTask` | Anexar logs e diagnóstico. Caminhos são relativos à pasta do relatório. Um build reaproveitado referencia `test` e tem `command: null`. |

## Decisão de fechamento

- FAST ou CHECKPOINT com saída 0 permite continuar o trabalho e registrar a cobertura executada.
- FINAL com saída 0, status PASS e as quatro etapas PASS permite fechar a missão.
- FINAL com saída 2, status PARCIAL e smoke BLOCKED_ENV registra um candidato validado pelos gates de código, com o smoke pendente. Preserve `smoke-diagnostic.json` e vincule o FINAL reexecutado em um ambiente com Chromium funcional e sandbox ativo.
- Qualquer etapa FAIL impede o fechamento. Um smoke NOT RUN por falha no build herda o bloqueio de fechamento do build. Preserve o diagnóstico original quando houver uma nova execução.

Arquive o diretório inteiro quando os artefatos precisarem sobreviver à limpeza do temporário. Use o JSON para a decisão automatizada e o Markdown para revisão humana. O runner executa gates e gera evidências. A decisão de commit, push, merge ou deploy segue a autorização da missão.
