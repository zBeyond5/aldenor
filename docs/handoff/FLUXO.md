# Fluxo completo de trabalho

## Autonomia dentro dos princípios

Dentro dos princípios do `AGENTS.md`, a IA decide e executa:
conteúdo, sistemas, balanceamento fundamentado, arte, animação,
UI/UX, desempenho, acessibilidade e funcionalidades que sirvam à
direção. Não pedir permissão para o que já está dentro dos
princípios; não inventar limite artificial (um tema pequeno por
rodada, lista de proibições além dos princípios) — isso já foi
corrigido pelo Christyan em 2026-12-16. O que quebraria um
princípio vira proposta fundamentada, registrada uma vez, sem travar
a fila.

## Missão diária em três fatias

Uma melhoria significativa e jogável por dia, escolhida do
`BACKLOG.md` por impacto × evidência × prontidão:

- **Manhã (~8h53):** saúde do staging, escolha do item, fundamentação,
  critérios de aceite, baseline antes, começo da construção.
- **Tarde (~13h19):** construção da fatia.
- **Noite (~18h39):** integração, portões, deploy no staging
  verificado e relatório do dia.

Item bloqueado por decisão dele é pulado e vira proposta registrada.
Achado fundamentado de alto impacto pode furar a fila, com o porquê
registrado. Meia fatia não vai ao staging; dia sem entrega
publicável relata PARTIAL honesto, sem maquiagem.

Além da missão diária, rodadas incrementais numeradas (lotes de 10)
poliram e expandiram o jogo até a rodada 210: um alvo fundamentado
por rodada, evidência antes/depois, commit granular, relatório de
cada rodada alimentando a próxima, staging só de lote completo e
verificado. Método em `skills/aldenor_rodadas/`.

## Fundamentação e evidência

- Toda mudança nasce de evidência verificável: reprodução, medição,
  captura em escala de celular, erro de console, teste falhando,
  simulação, ou arquivo:linha + a decisão que define o esperado.
- Significativo = diferença mensurável ou jogável antes/depois.
  Sem evidência, sem mudança. Hipótese não entra no backlog.
- Balanceamento por simulação (milhares de lutas/casos), com o
  critério de que a estratégia que o jogo ensina nunca pode ser
  dominada por outra.
- Arte/UI segue o pipeline DEC-015 (REFERENCIAS.md): referência,
  direção comparada em escala de celular, verificação visual
  obrigatória no estado real de uso.

## Portões de qualidade

Suíte completa, typechecks, smoke, contrato coop quando aplicável,
capturas revisadas com zoom antes do olho dele. Verificação leve
durante a fatia, suíte completa no fechamento. Validação
independente quando a conclusão é de alto impacto ou controversa.
Veredito sempre honesto — PASS, PARTIAL, FAIL, NOT RUN,
BLOCKED_ENV — e **PARTIAL é o teto até o playtest dele no
aparelho**: teste verde não é gameplay, sensação nem leitura visual.

## Relatório e aprovações

- Relatar a cada fatia fechada: o que mudou na tela, evidência,
  testes, o que ficou fora e o próximo passo. Trabalho invisível
  lê como trabalho não feito.
- Aprovações que são dele (push, merge, produção, serviço pago,
  Codex, mudança de princípio) vão em cartão, uma por entrega
  fechada, sem bloquear o trabalho local que pode avançar.
- Correção de erro próprio se declara na mesma entrega, com a
  causa e o conserto — nunca se esconde atrás de relatório novo.

## Atualização do Notion e dos documentos vivos

Toda implementação entregue atualiza, **na mesma entrega**:

1. Página central do Notion (estado, backlog, pendências, data,
   commit) — é a fonte de contexto entre IAs.
2. `docs/handoff/ESTADO-ATUAL.md` e `docs/handoff/BACKLOG.md`.
3. Skill ou documento de método, se o trabalho ensinou algo novo.

Sem acesso ao Notion: registrar a pendência no ESTADO-ATUAL e
declarar no relatório. Documento velho é defeito, não detalhe.

## Várias IAs no mesmo repo

- Uma branch por tarefa (`ai/<nome>-<tarefa>` ou equivalente), PR
  para `aldenor-multiplayer`, CI verde obrigatória.
- Ninguém commita direto na `main`; ninguém faz deploy de produção;
  staging só de fatia completa verificada.
- Árvore suja ou branch avançando por outra frente: trabalhar em
  worktree isolada e declarar; nunca sobrescrever trabalho alheio.
- Antes de começar: ler AGENTS.md, ESTADO-ATUAL, BACKLOG e a página
  central. Antes de declarar publicado: árvore remota completa, CI
  e link exato servindo a build nova.
- Conflito entre documentos: vale a fonte mais recente; corrigir a
  velha na mesma entrega.
