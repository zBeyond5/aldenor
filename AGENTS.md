# AGENTS.md — Aldenor

Ordens curtas para qualquer IA que trabalhe neste repo. Detalhe em
[`docs/handoff/`](docs/handoff/README.md). Contexto vivo na página
central do Notion: **ALDENOR — Página Central do Projeto**
(https://app.notion.com/p/43ad8065789081918666e558330282e0?pvs=204).

## O projeto em 3 linhas

RPG pixel-art no navegador (Canvas 2D, arte por código, build
autocontida). Solo + coop de dupla privada. Staging jogável:
https://aldenor-staging.pages.dev — é canal de teste, não release.

## Princípios (não reabrir sem o Christyan)

- Identidade soft carvão/bronze/marfim; poucos elementos por tela;
  gameplay dominante; mobile retrato é o formato principal.
- Visual **16-bit** (sprites/tiles 16×16). 32-bit foi testado e
  rejeitado por ele em 2026-12-17. Melhorar dentro do 16×16.
- Arte própria por código. Internet é só referência: nada de asset
  pronto, sprite sheet importada ou framework novo sem decisão dele.
- Save compatível sempre: migração aditiva, save antigo carrega.
- `original/` é intocável. Regras no Core determinístico; apresentação
  não decide regra. Solo não muda por causa do coop.

## Proibições

- Sem merge na `main`, sem produção, sem serviço pago, sem Codex —
  tudo isso só com autorização explícita do Christyan, por tarefa.
- Sem segredo em arquivo: credencial, token e `.wrangler/` nunca
  entram no repo. Push nunca com `--force`.
- Nunca declarar jogável/pronto por teste verde: veredito máximo
  **PARTIAL** até o playtest dele no aparelho.

## Fluxo de trabalho

1. Ler `docs/handoff/ESTADO-ATUAL.md` e `docs/handoff/BACKLOG.md`
   antes de escolher trabalho. Não repetir investigação já registrada.
2. Interface: seguir `docs/handoff/DESIGN.md` (materiais, tokens, peso, estados, captura 390×844). Valor solto no CSS é defeito.
3. Fundamentar com evidência (reprodução, medição, captura em escala
   de celular, simulação ou arquivo:linha). Sem evidência, sem mudança.
4. Branch própria por tarefa; PR para `aldenor-multiplayer`. Commits
   locais granulares; um push agrupado por entrega fechada.
5. Fatia jogável e completa: meia fatia não vai ao staging.
6. Portões antes de publicar: `npm test`, `npm run typecheck:core`,
   `npm run typecheck:server`, `npm run test:smoke` e, se tocar
   catálogo/coop, `node server/gen-world-data.mjs --check` + contrato.
7. Arte e UI: verificar com zoom/folha de contato e captura 390×844
   no estado real de uso antes de pedir o olho dele. Animação prova
   membros articulando na batalha real, não balanço de corpo inteiro.
8. Publicar só no staging e verificar o link exato (hash normalizado,
   bloco de build, `/health`). Ver `docs/handoff/FERRAMENTAS.md`.
9. Relatório honesto: PASS/PARTIAL/FAIL, o que foi provado, o que
   ficou fora e por quê. Falha declarada vale mais que sucesso maquiado.


## Skills — quando usar cada uma

Playbook, não autorização; em conflito, este arquivo manda.
Índice completo: `docs/handoff/SKILLS.md`.

| Skill | Usar quando |
|---|---|
| `aldenor_rodadas` | Toda rodada de trabalho no Aldenor: alvo, ferramentas do repo, armadilhas medidas |
| `gamedev` | Fatia jogável, gameplay, gamefeel, playtest antes de declarar pronto |
| `canvas_pixel_sprite_craft` | Sprite, ícone, tile ou VFX por código no Canvas; identidade 16×16 |
| `pixelfx` | Referência de look para VFX pixel; efeito final reimplementado por código |
| `pixel_art_studio` | Bancada de protótipo de forma/paleta; export nunca vira asset |
| `cooperative_multiplayer_playability` | Coop: latência, sincronização, reconexão, playtest em aparelhos |
| `quality_engineering` | Portões, regressão e critério de pronto proporcionais ao risco |
| `independent_validation` | Segunda passada independente em conclusão de alto impacto |
| `autonomous_workflows` | Trabalho longo autônomo: checkpoint, aceite, verificação |
| `autonomous_improvement_missions` | Missões recorrentes em fatias com backlog e evidência |
| `context_engineering` | Contexto longo, multiagente, checkpoint e recuperação pós-compactação |
| `github_pages_publishing` | Publicar GitHub/Pages sem divergência; no Aldenor, produção só com o Christyan |

## Atualização automática do Notion (obrigatória)

Toda implementação entregue atualiza a página central do Notion **na
mesma entrega**: estado atual, backlog, pendências, data e commit —
para manter tudo contextualizado entre IAs. Atualizar também
`docs/handoff/ESTADO-ATUAL.md` e `docs/handoff/BACKLOG.md` no mesmo
commit da entrega. Sem acesso ao Notion: registrar a pendência no
ESTADO-ATUAL e declarar no relatório; nunca fingir que atualizou.

## Instalar o pacote

- Outra IA: ler este arquivo + `docs/handoff/README.md` e seguir.
- Muse: rodar `docs/handoff/instalar.sh` para copiar as skills do
  projeto e restaurar a camada privada conforme o README do handoff.

## Onde está cada coisa

| Assunto | Arquivo |
|---|---|
| Instalação plug-and-play | `docs/handoff/README.md` |
| Estado vivo e pendências | `docs/handoff/ESTADO-ATUAL.md` |
| Fila priorizada | `docs/handoff/BACKLOG.md` |
| Skills do projeto | `docs/handoff/SKILLS.md` + `docs/handoff/skills/` |
| Sistema de interface | `docs/handoff/DESIGN.md` — regra obrigatória de toda tela nova/alterada |
| Referências e método visual | `docs/handoff/REFERENCIAS.md` |
| Comandos, deploy e push | `docs/handoff/FERRAMENTAS.md` |
| Recuperação de incidentes | `docs/handoff/RECUPERACAO.md` |
| Fluxo completo e missões | `docs/handoff/FLUXO.md` |
| Arquitetura Core / coop | `CORE.md`, `ALDENOR-4.0.md`, `docs/` |
