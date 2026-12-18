# Skills do projeto

Cópias das skills customizadas usadas no Aldenor, em `skills/`
(cada uma com `skill.yaml` + `SKILL.md`, como estavam na origem).
Instalar com `bash docs/handoff/instalar.sh` — copia para
`~/workspace/custom-skills` (ou destino informado) sem apagar nada
existente sem avisar. Outra IA sem sistema de skills: leia o
`SKILL.md` da tarefa como playbook, direto.

| Skill | Quando usar |
|---|---|
| `gamedev` | Espinha geral: construir/portar/depurar jogo, fatia jogável, playtest antes de lançar |
| `aldenor_rodadas` | Rodadas incrementais do Aldenor: ferramentas do repo, armadilhas medidas, um alvo fundamentado por rodada |
| `canvas_pixel_sprite_craft` | Sprites/ícones/VFX por código no Canvas 2D: modelos reais, articulação, equipamento no corpo, pixelfx e SpriteJuice como referência |
| `cooperative_multiplayer_playability` | Coop online: latência, predição, sincronização, softlocks, playtest em aparelhos reais |
| `autonomous_improvement_missions` | Missões autônomas recorrentes em fatias, backlog priorizado, evidência antes/depois |
| `autonomous_workflows` | Trabalho autônomo longo: checkpoint, critérios de aceite, verificação antes de declarar pronto |
| `github_pages_publishing` | Publicar no GitHub/Pages sem divergência de árvore, CI e link exato servindo a build nova |
| `independent_validation` | Segunda passada independente em conclusão de alto impacto |
| `quality_engineering` | Portões de qualidade, regressão e critério de pronto proporcionais ao risco |

Regras:

- Skill é playbook, não autorização: nada nela libera merge na
  `main`, produção, serviço pago ou Codex sem o Christyan.
- Em conflito entre skill e `AGENTS.md` da raiz, vale o `AGENTS.md`.
- Melhorou uma skill trabalhando? Atualize a cópia aqui e a origem
  juntas, na mesma entrega, e registre no Notion.
