# Aldenor — Rodadas Incrementais

Método das rodadas incrementais do Aldenor (provado desde as rodadas 11–30, revisado em 2026-12-18 com o projeto na r210). Complementa `autonomous_improvement_missions` — que define o quê e por quê — com o como neste repo: ferramentas, armadilhas e portões. Em conflito com o `AGENTS.md` da raiz, vale o `AGENTS.md`.

## Ferramentas do repo (usar antes de reescrever)
- `tools/captura.mjs --lua --tab Mochila --out x.png` — captura real
  390×844 com save injetado (itens da Lua), reporta overflow/erros.
  Rodar `node build.js` antes. Captura revelou defeito real na r11
  (nome/conjunto) que teste unitário não via: capturar SEMPRE em
  rodada visual, revisar com zoom antes de commitar.
- `tools/sim-lua-estreia.mjs [N]` — balanceamento da Lua (GHP/RATE por
  env p/ variantes). Simular antes de mexer em número; critério:
  estratégia que o jogo ensina nunca pode ser dominada.
- `tools/auditoria-contraste.mjs` — pares reais de texto ≥4,5:1;
  falha se regredir. Raridade nova exige cor de nome na rampa.
- `tools/auditoria-mapas.mjs` — BFS dos 5 mapas/51 alvos com
  teleporte da escada do farol; `tools/auditoria-toque.mjs` —
  toque ≥44px/nome/fonte ≥12px em 14 superfícies (requer build);
  `tools/sim-economia.mjs` — primeira hora + anti-arbitragem.

## Armadilhas medidas (não repetir)
- Mudou `ENEMIES` ou catálogo solo → `node server/gen-world-data.mjs`
  + `--check` (coop lê a cópia gerada; digest muda).
- `isHost`: hostId manda quando existe; slot 0 é só fallback legado.
- Presença coop: conectado só com socket hello/SSE; create/join/
  recover via HTTP nascem desconectados. Hello novo revoga sockets
  antigos, senão presença fica eterna.
- Snapshot coop é projetado por destinatário: inventário do parceiro
  não viaja. Broadcast calcula por socket (`_snap`/`_snapCmd`).
- Item da Lua não é do Amanhecer: não conta conjunto, não rerola/sobe
  com Fragmentos, nome canônico por `luaArte` no load do save.
- Adapter de teste abre o stream como o cliente real; delta leve
  mescla sobre a base, nunca substitui o snapshot.
- Teste que espera fase após recover: recover não conecta; o stream
  retoma. Expectativa certa é paused → stream → active.

- Recibos coop vivem fora do blob persistido (tabela no Worker,
  arquivo próprio no Node); load reidrata, legado migra. Não voltar
  a gravar a janela de 500 recibos a cada passo.
- Consumível tem o mesmo efeito solo/coop/batalha: essência e
  elixir restauram total nos três modos (r26).
- Save: chave reservada (__proto__/constructor/prototype) é
  recusada; fuzz só prova com JSON cru + checksum refeito.
- Auditoria medida abre a rodada: defeito pode não existir (toque
  r24, economia r27) — aí o ganho é travar com ferramenta/teste,
  nunca ajustar número por sensação.

## Ritmo por rodada
1. Abrir do relatório anterior (defeitos/riscos/próximo alvo).
2. Hipótese + critério de aceite antes; medir o antes.
3. Implementar o menor corte completo; teste direcionado novo
   `tests/rodadas100-rNN-*.test.js`.
4. Verificar no estado real (captura, dois clientes, simulação) —
   folha de contato e teste verde não provam a experiência.
5. Branch própria por tarefa, commits granulares; relatório
   `relatorio-0NN.md` fechando com o alvo seguinte.
6. Fim de lote: suíte completa + typecheck + smoke, PR para
   `aldenor-multiplayer`, staging só com portões verdes verificando o
   link exato (hash normalizado sem `__ALDENOR_BUILD__`, /health,
   contrato coop se tocou servidor). Push GitHub é aprovação dele.
7. Entrega só fecha com Notion central + `ESTADO-ATUAL.md` +
   `BACKLOG.md` atualizados na mesma entrega (estado, pendências,
   data, commit). Sem acesso ao Notion: registrar a pendência no
   ESTADO-ATUAL e declarar no relatório; nunca fingir que atualizou.
8. Parada: 3 tentativas sem progresso no mesmo defeito, suíte
   vermelha sem causa identificada ou staging divergindo do build
   local → parar, checkpoint honesto com o bloqueio nomeado e
   escalar ao Christyan. Não publicar fatia pela metade para
   "não perder o lote". Veredito máximo PARTIAL até o playtest dele.

## Aprendizado lote 3 (r31–40)
- Auditoria deve modelar a regra real (colisão de entidades no BFS,
  presença menu×explore no servidor); modelar a intenção aprova
  defeito (loja coop quebrada e Borin cercado passaram verdes).
- Fatia coop fecha com prova de dois navegadores no estado real
  (`tools/prova-coop-loja.mjs`); suíte verde não prova a UI.
- Captura pode pegar o véu de entrada (tela escura, exit 0):
  conferir os pixels, não só o retorno da ferramenta.
- Fechamento de lote: `node tools/regressao.mjs --smoke`
  (a ferramenta é a fonte da lista e da contagem de portões) em vez de comandos de memória.

## Aprendizado lote 4 (r41–50)
- Captura revisada acha o que métrica verde não vê (ordem do
  Bestiário, "nortedeste"): rodada visual/texto captura sempre.
- Comparar os dois lados da regra (solo×coop, save×uso futuro)
  acha deriva que teste de um lado só não vê.
- Simulação pode concluir "não mexer no número": defeito pode
  ser informação (descrição), não balanceamento.
- Auditoria de código em passagem única; regex por nome trava.
  `tools/auditoria-morto.mjs` é portão da regressão.
- `tools/sim-assinaturas.mjs`: ganho/MP das assinaturas vs básico.

## Aprendizado lote 5 (r51–60)
- `tools/primeira-hora.mjs`: criação→Eldrin→1ª batalha no
  navegador real, orçamento de comandos/passos; `--reduzir`
  mede o fluxo com reduzir movimento. Portão do regressao --smoke
  (contagem vive na ferramenta, não nesta skill).
- Cronometrar fluxo real acha contradição objetivo×diálogo
  (chip mandava nv1 ao Malachar); linha secundária oculta no
  retrato não descobre — toast único + detalhe.
- Fila de auditoria paralela (hidden_files/rodadas-100/paralelo/)
  com evidência+arquivos disjuntos incorporou 4 alvos sem
  retrabalho; conferir evidência antes, registrar origem.
- Slots manuais persistem em `aldenor.slot.1..3` (envelope v4);
  teste regex sobre código quebra quando rodada seguinte muda a
  expressão — atualizar na mesma rodada.

## Aprendizado lote 6 (r61–70)
- Conferir evidência nos dois lados muda o alvo (N2 texto→
  paridade solo; morcego paleta→silhueta). Nunca executar fila
  paralela sem conferir no código corrente.
- Fechar exploit quebra política de simulação que o explorava:
  atualizar política p/ ensinada + fixture p/ kit real (r61).
- Paralelo pode mergear/trocar branch corrente: `git branch`
  antes de cada commit; commits em wip, merge só no fechamento.
- Portões novos: texto informativo ≥12px (auditoria-toque
  SHOW_TEXT), classe CSS morta (auditoria-morto, allowlist rar-*).
- Regex sobre mensagem de ferramenta quebrou 3ª vez (r49×r69):
  asserção de comportamento/exit, não de texto.

## Aprendizado lote 7 (r71–80)
- Agrupar alvos da mesma superfície (reroll+Ajuda,
  descarte+inventário) libera rodada p/ alvo alto da leva nova.
- tileAt fora do mapa devolve "T": margem de água fora da
  Costa virava xadrez — vizinho fora dos limites é o bioma
  externo do mapa (aguaVizinho), não terra.
- Pages: preview sobe antes do domínio exato propagar (~20s);
  hash do link exato só depois de reconferir.
- Typecheck:core na rodada que toca core/, não só no lote.
- Playtest do usuário no fechamento não entra à força:
  vira abertura nomeada do lote seguinte com causa raiz já
  reproduzida em leitura.

## Aprendizado lote 11 (r111–120, Fase A A1)
- Agrupar 2–3 alvos da mesma superfície fechou o A1 inteiro em 9 rodadas
  de trabalho (+3 alvos de fila + leva29/30 parciais).
- Regra soft antiga pode vetar alvo de fila (chip "Disponível" × selo só
  quando foge do padrão): conferir teste de coesão antes de chip novo.
- Typecheck servidor: tsconfig próprio + globals.d.ts dos Workers entra
  no portão da regressão (14 erros → 0 sem mudar regra).
- Voltar Android = mesma fonte do Escape (closeTopLayer + sentinela
  pushState); duas abas = marcador .tab fora do envelope + storage event.

## Aprendizado lote 12 (r121–130, Fase A A2)
- Fila paralela com defeito grave (L34-1/L35-2) desloca item de
  catálogo do lote; registrar o deslocado p/ lote seguinte.
- Pages: produção do projeto aldenor-staging é branch "staging";
  deploy --branch main cai em Preview e o link exato não muda.
- Reparo aditivo no refreshPlayer conserta estado coop já gravado
  sem migração; prévia/confirmação no servidor, não só no cliente.

## Aprendizado lote 13 (r131–140, Fase A A3)
- Guarda anti-duplo-toque distingue fonte: toque→toque bloqueia,
  teclado rápido é pular diálogo intencional. Wrapper coop de
  advanceDialog descartava o argumento source — deriva silenciosa
  que smoke/primeira-hora pegaram (9/13 → 13/13 após correção).
- Desc de loja entra no world-data: mudou texto em 04 →
  gen-world-data na mesma rodada (digest muda, Worker redeploy).
- Cadência de passo mora no tryMove (fonte única dos 3 modos),
  bloqueado não consome; direcional com dono único + deslizar.

## Manutenção desta skill

- Aprendizado novo entra só se mudar comportamento futuro; o resto vai para o relatório do lote. A cada lote fechado, podar o que a ferramenta já garante sozinha — skill é playbook, não diário.
- Não citar contagem de portões nem número de rodada como regra viva: a ferramenta e o ESTADO-ATUAL são a fonte. Datar a última revisão no cabeçalho.
