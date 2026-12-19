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
  **Exceção decidida por Christyan em 2026-12-19:** equipamento em
  grade 32×32 (célula = metade da do corpo, corpo/mapa seguem 16)
  onde a peça é vista grande (batalha/arena), com LOD simplificado
  16×16 na exploração; detalhe contido, um acento por peça, sem
  cobrir rosto/braços/mãos/peito/pernas/pés. 64×64 segue rejeitado
  (bancada equip-densidade).
- Arte: assets completos e refinados antes de entrar no jogo (bancada,
  zoom, crítica); estilo simples e coerente com a cena, sem cara de IA.
  Framework novo segue decisão dele. (Regra de arte só por código
  revogada por Christyan em 2026-12-18.)
- **B Pro é o padrão visual** (decisão de Christyan, 2026-12-19):
  abrir sem parâmetro mostra B Pro — é o que ele vê no aparelho.
  Captura/print de validação abre sem `?art=` (ou com `?art=pro`)
  e tem de mostrar B Pro; baseline só opt-in explícito
  `?art=baseline` (persiste em `aldenor.art`), hybrid/signature
  idem. Remaster segue prova opt-in, não padrão.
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


## Skills — roteamento progressivo por forma da tarefa

Playbook, não autorização; em conflito, este arquivo manda. Índice:
`docs/handoff/SKILLS.md`; descoberta por `skill_search` (a
`description` é o roteador), esta tabela é o atalho determinístico.
Uma porta por tarefa; as demais são descidas nomeadas, não leitura
paralela. Não carregar skill de outro nível "por garantia".

- **Nível 0 — sempre:** `aldenor_rodadas` + ESTADO-ATUAL/BACKLOG.
- **Nível 1 — uma porta pela forma da tarefa:**

| Forma | Porta | Desce para |
|---|---|---|
| Visual novo/redesign (tela, sprite, cenário, VFX) | `aldenor_art_director` | `pixel_art_studio` → `canvas_pixel_sprite_craft`/`pixelfx`; UI: `frontend_design` sob `DESIGN.md` |
| Mundo/cenário/bioma/arena | `aldenor_art_director` (ref. mundo-e-ambiente) | `canvas_pixel_sprite_craft`; auditoria-mapas/densidade |
| Conferir visual pronto | `aldenor_visual_qa` | `quality_engineering`; `independent_validation` (2ª passada) |
| Lentidão/fps/partícula/custo de render/build | `aldenor_rendering_performance` | `auditoria-fps`; `gamedev` (orçamento geral) |
| Gameplay/fatia jogável | `gamedev` | `aldenor_rodadas`; coop: `cooperative_multiplayer_playability` |
| Missão longa/recorrente, multiagente | `autonomous_improvement_missions` ou `autonomous_workflows` | `context_engineering` (só local/externa) |
| Publicar | `github_pages_publishing` | staging só; produção só com o Christyan |

- **Nível 2 — sob demanda:** `references/` da skill da porta.
  Skill nova só entra aqui junto com mirror em
  `docs/handoff/skills/` e linha no `SKILLS.md`, na mesma entrega.
  Quem produziu visual não faz o próprio `aldenor_visual_qa` em
  entrega de alto impacto.

## Fluxo automático — 21 etapas adaptativas

Rota padrão de qualquer entrega; a profundidade escala com o risco
(ver adaptação abaixo), nunca com a pressa.

1. Classificar forma/risco e escolher a porta (roteamento acima).
2. Ler ESTADO-ATUAL/BACKLOG; não repetir investigação registrada.
3. Brief: objetivo, aceite verificável, fora de escopo.
4. Pilares/critério visível ao jogador (visual: verificável em asset).
5. Referência anotada + anti-referência (asset-research, se visual).
6. Alvo aprovado — direção nova só produz após o Christyan aprovar.
7. Thumbnail/silhueta no tamanho real.
8. Valor em cinza (squint: foco = maior contraste).
9. Cor/paleta como rampas e papéis (teoria antes de paleta nova).
10. Bancada/protótipo (estudo descartável, 2–3 passadas).
11. Rejeição interna iterativa — defeito nomeado volta, não avança.
12. Mockup/vertical slice jogável no estado real.
13. Integração completa (código/atlas, cache versionado, colisão).
14. VFX/estados: surgimento → reação → fim, custo medido.
15. Captura 390×844 + folha de contato + zoom, olhados pelo agente
    em resolução integral, uma por vez (gate de olho abaixo).
16. QA visual binário (`aldenor_visual_qa`; outro agente se alto impacto).
17. Performance/orçamento (`aldenor_rendering_performance`, fps/build).
18. Portões: `npm test`, typechecks, smoke e contrato quando tocar.
19. Regressão/coesão do lote; regressão visual é bug.
20. Commit local granular + ESTADO-ATUAL/BACKLOG/Notion na mesma entrega.
21. Relatório honesto PASS/PARTIAL/FAIL e playtest dele; staging/push
    só com autorização dele, fatia completa e verificada.

**Adaptação:** correção pontual/sem visual colapsa 4–14 em
reproduzir→corrigir→provar (mantém 1–3, 15–21 no que se aplicar);
tarefa média mantém os gates da sua forma; direção nova, sistema
novo ou alto impacto roda as 21 com validação independente. Pular
etapa exige motivo registrado no relatório — silêncio não é adaptação.

## Gate de olho — regra operacional verificável (2026-12-18)

Falha que originou: entregas aceitas por relatório de subagente e
folha reduzida, sem crítica própria — quadriculação de tiles,
tapete da Cripta apagado e poças quadradas chegaram ao Christyan.
"Olhado" sem critério não é gate. Antes de entregar visual:

1. **Resolução integral, uma por vez:** abrir cada captura no
   tamanho real (390×844, DSF2) e olhar; folha de contato é
   índice, nunca substitui a captura individual.
2. **Antes/depois componente a componente:** listar o que existia
   no modelo/baseline (tapete, sarcófago, pilar, arco, concha,
   transição…) e conferir presença um a um no depois. Componente
   sumido sem decisão registrada = reprova, mesmo com suíte verde.
   Camada visual é sobre o modelo; substituir desenho base exige
   inventário prévio do que ele desenhava.
3. **Defeitos nomeados por escrito** no relatório, com a crítica do
   próprio integrador (não só a do subagente): grade/quadriculação,
   retângulo de tom, bloco, repetição, chão×parede, hierarquia.
   Sem defeito nomeado e sem rejeição interna registrada, presume-se
   que não olhou — volta.
4. **Rejeitar internamente** o que reprovar e recapturar; só
   entregar após crítica própria registrada, com resíduo honesto.
5. Quem produziu não aprova o próprio visual em alto impacto;
   integrador que só repassa relatório falhou no gate.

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
