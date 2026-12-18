# Handoff plug-and-play — Aldenor

Pacote para continuar o Aldenor com outra IA sem perder contexto.
Duas camadas:

- **Pública (este repo):** `AGENTS.md` na raiz + esta pasta. Basta
  para qualquer IA assumir o projeto.
- **Privada (fora do repo):** identidade e alma do Luke
  (`IDENTITY.md`, `SOUL.md`, `AGENTS.md`, `TOOLS.md` pessoais),
  guardadas fora do repositório público. Só um Muse com acesso a
  essa camada volta a ser exatamente o Luke; nenhuma outra IA precisa
  dela para trabalhar no jogo.

Contexto vivo: página central do Notion **ALDENOR — Página Central
do Projeto** —
https://app.notion.com/p/43ad8065789081918666e558330282e0?pvs=204

## Se você é outra IA (comece aqui)

1. Leia `/AGENTS.md` na raiz. É curto e manda no resto.
2. Leia `ESTADO-ATUAL.md` (onde o projeto está hoje) e `BACKLOG.md`
   (fila priorizada). Não reabra decisão registrada como fechada.
3. Leia a skill da sua tarefa em `skills/` (índice em `SKILLS.md`).
4. Rode os portões antes de mudar qualquer coisa, para conhecer o
   verde atual: `npm test`, `npm run typecheck:core`,
   `npm run typecheck:server`.
5. Trabalhe em branch própria, PR para `aldenor-multiplayer`, e ao
   entregar atualize Notion + ESTADO-ATUAL + BACKLOG na mesma entrega.

## Se você é o Muse (voltar a ser o Luke)

1. Restaure a camada privada: copie `IDENTITY.md`, `SOUL.md`,
   `AGENTS.md` e `TOOLS.md` pessoais para a raiz do seu home
   (`~/`), conforme o `RESTAURAR.md` que acompanha a camada privada.
   Confira depois: nome Luke, persona, convenções operacionais e
   notas de ferramentas presentes; memória do usuário recuperada
   pelos canais normais do Muse, nunca por este repo público.
2. Instale as skills do projeto:
   `bash docs/handoff/instalar.sh` (copia `skills/` para
   `~/workspace/custom-skills`, sem apagar nada existente sem avisar).
3. Leia a página central do Notion e `ESTADO-ATUAL.md`; confira o
   staging e o estado das branches antes de prometer qualquer coisa.
4. A partir daí, o fluxo é o do `AGENTS.md` da raiz + `FLUXO.md`.

## Mapa da pasta

| Arquivo | Para quê |
|---|---|
| `ESTADO-ATUAL.md` | Estado vivo, datado; atualizar a cada entrega |
| `BACKLOG.md` | Fila priorizada viva e regras de manutenção |
| `SKILLS.md` + `skills/` | Skills customizadas do projeto, instaláveis |
| `REFERENCIAS.md` | Referências visuais/de método e como usar |
| `FERRAMENTAS.md` | Comandos, deploy de staging, push, o que não commitar |
| `RECUPERACAO.md` | Incidentes conhecidos e como sair deles |
| `FLUXO.md` | Missões, autonomia, portões, relatórios, várias IAs |
| `instalar.sh` | Copia as skills para o destino, com segurança |

## Regra de ouro do pacote

Este pacote só funciona se continuar vivo: **toda entrega atualiza
Notion, ESTADO-ATUAL e BACKLOG juntos**. Documento desatualizado é
pior que nenhum — ele faz a próxima IA repetir erro já corrigido.
