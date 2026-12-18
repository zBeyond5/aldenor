# Backlog vivo — Aldenor

Cópia viva da fila priorizada, trazida para o repo em 2026-12-18
para qualquer IA enxergar. **Regra de manutenção:** quem concluir,
mover ou descobrir item atualiza este arquivo, o ESTADO-ATUAL e a
página central do Notion na mesma entrega. Item concluído ganha ✅
com rodada/commit; item novo entra com evidência; hipótese sem
evidência não entra. Caminhos `~/workspace/...` citados abaixo são
do ambiente original do Luke — trate como referência histórica,
não como caminho válido na sua máquina.

- ✅ Lote 291–300 (2026-12-18): deck batalha sem altura fixa,
  utilitária na dobra, itens 2 fileiras, 545/545.
- ✅ Lote 281–290 (2026-12-18): auditoria batalha/loja/coop,
  caixa de frase, fragmentos condicionais, guarda em teste.

- ✅ Lote 271–280 (2026-12-18): bug restorative_cap + guarda,
  aria-current sub-aba, plural epílogo, objetivo Herói.
- ✅ Lote 261–270 (2026-12-18): 3 ReferenceError fechados + guarda
  de identificadores, CSS sombreado, plural real, ESM core/server.
- ✅ Lote 241–250 (2026-12-18): CSS sombreado/chaves/caixa de frase, grão Cripta+Vila, guarda de higiene.
- ✅ Lote 231–240 (2026-12-18): estratos CSS mortos apagados,
  sims reais, 526/526. Decisões: dificuldade endgame, economia nv3.
- ✅ Lote 221–230 (2026-12-18): loja coop 2 navegadores, camada 07
  estrutural, Herói preenchido, Costa hue-shift, 526/526. Sobras:
  309 seletores CSS duplicados dos estratos, push/staging/Notion.
- ✅ Lote 211–220 (2026-12-18): suíte 526/526, foco/FPS portões,
  ícones PWA no git local. Sobras: prova visual loja coop 2
  navegadores, remoção camada 07, MP minúsculo em toggles do menu.
- ✅ Sistema de interface + menu 9→5 + CSS/title modulares
  (2026-12-18, branch `aldenor-ui-system`, PARTIAL até playtest).
  Próximo: playtest do Christyan; depois espalhar o sistema para
  criação/batalha/coop e apagar estratos legados (fase 2).

---

# Aldenor — backlog de melhorias significativas (rodadas autônomas)

Criado em 2026-12-16 a pedido do Christyan: as rodadas devem melhorar o jogo de forma
significativa e autônoma, sempre com fundamentação. Uma missão por dia, em três fatias
(manhã fundamenta e começa, tarde constrói, noite integra, publica no staging e relata).
Escolha do item: impacto no jogador × evidência × prontidão (decisões já tomadas).
Item bloqueado por decisão dele é pulado e vira proposta registrada, sem travar a fila.

## Nota lote 8 (2026-12-17 noite)
Playtest 21:59 fechado nas rodadas 81–87 (poções, animação equip.,
menu, tempos, card, venda, desmonte) + coesão 88–89; staging
verificado, PARTIAL. Lote 9: specs leva8 (conclusão Cap II, parceiro
coop equipado, densidade Costa/Minas/Coração, reforjar nível,
consumíveis %). Conteúdo novo só na Fase B (161–210).

## Nota lote 17 (2026-12-18)
B2 Minas profundas fechado PARTIAL (171–180): Galeria Inundada,
Mineira Afogada, Verme de Brasa, receitas/conjunto da Mina, missão
do turno + Bênção, Sibila/rumores, Tremor; agrupados leva104-0,
100-2, 112, 113, 117. Staging 2d870203523a7951/buildId f83f2822,
suíte 487/487. Sobras: leva86/88, autosave v2 loop, save v5 mudo.
Próxima: 181 B3 Lua expandida (arte Costa/Arauto = decisão dele).

## Nota lote 20 / checkpoint (2026-12-18)
Rodadas 201–210 fechadas PARTIAL (`8b23395`, staging verificado);
tracking de quests integrado na multiplayer (`f2f8e01`) e
auditoria de quests fechada/publicada no staging. Checkpoint
2026-12-18: pacote de handoff mergeado, tag
`checkpoint-2026-12-18`, push agrupado aprovado por ele. Portões:
suíte 524/526 — `coop-missao071` jitter persiste,
`rodadas100-r155-saidas` fechou, falha nova declarada em
`lighting` (VM de teste sem `mushroomAvailable`; jogo completo e
smoke 15/15 ok). Sobras do lote 20 nos relatórios das rodadas.

## Fila priorizada

1. **Lua Sangrenta — implementação em fatias** (próxima atualização decidida por ele em
   2026-12-15; arquivos em `~/workspace/goals/aldenor-pixelart-rpg/files/`).
   Fatias: (a) ✅ 2026-12-16 relógio do evento + mapa vermelho + refúgio +
   Enxame de Olhos jogável (solo e coop, staging); (b) ✅ 2026-12-17 Vigia
   Carmesim, Tecelã Carmesim e Golem de Sangue (boss 3 fases, fuga permitida)
   vivos por anatomia, tabela única do Core (evento 38%→74% dos encontros),
   solo e coop no staging (merge b1fada4, contrato 13/13; push pendente —
   "no repository at origin");
   (c) ✅ 2026-12-17 drops por mob + tiers até Mítico + aura neon só
   Lendário/Mítico (rodadas 3–4/10); (d) ✅ 2026-12-17 calibragem da estreia por simulação (rodada 15:
   Golem HP 54→50, defender não punido). Registro da Lua no
   Bestiário ✅ rodada 16; arte por item ✅ rodada 11; efeitos PixelFX ✅
   2026-12-17 noite (merge 2975abd, staging, PARTIAL até playtest).
   Pendências dele que NÃO travam (a)/(b): nomes finais
   dos equipamentos — usar o já aprovado e registrar o resto como proposta.
2. **Refinamento visual dentro do 16-bit** (sombra de contato já existia;
   idle de batalha articulado ✅ r21; variação/densidade de tiles segue) (ele decidiu em 2026-12-17 manter o
   16-bit após ver a fatia vertical 32-bit em `~/workspace/aldenor-32bits/`, que fica
   só como referência). Melhorar sem trocar de escala: variação e densidade de
   tiles, rampas de cor mais ricas dentro do 16×16, sombra de contato, cenário
   menos repetido, leitura de silhueta — sempre comparando em escala de celular.
3. **Robustez coop — fechar achados médios/baixos da auditoria** (2026-12-14):
   lobby expulsar/transferir ✅ r13, presença fantasma ✅ r14, `recover`
   revogar socket antigo ✅ r14, persistência sem recibos no blob ✅ r25
   (-94%/passo). Resta: prova visual de dois navegadores da loja coop (r23).
4. **Alcançabilidade total dos mapas** ✅ r22 — auditoria dos 5 mapas/51 alvos
   (tools/auditoria-mapas.mjs) + validação do grafo sem erro falso do farol.
5. **Loja e inventário coop no nível da solo** ✅ r23 (nomes/stats/motivos);
   **abas do menu 9→5** segue proposta p/ decisão dele (Missão 08).
6. **PWA instalável e offline** ✅ SW corrigido r38 (erro fora do cache, fallback shell); instalação real no aparelho pendente de playtest — (Etapa 4 do plano aprovado): manifesto, ícones do
   próprio jogo, cache da build, atualização segura sem quebrar save/coop.
7. **Cerimônia de Eldrin e poses das classes** (idle de batalha ✅ r21;
   método poses-chave já aprovado, membros articulando no estado real).
8. **Desempenho medido** — persistência coop ✅ r25; resta orçamento de FPS
   em retrato e tamanho da build (~1,52 MB). Só otimizar com medição.
9. **Acessibilidade completa** — contraste ✅ r18, toque/nomes/fonte ✅ r24
   (14 superfícies 390/320px); resta foco visível auditado por painel.
10. **Cobertura de regressão jogável** ✅ r39 tools/regressao.mjs (10 portões, prova coop 2 navegadores r33) — — campanha integral automatizada solo+coop e
   save legado na build atual, para cada entrega futura custar menos verificação.
11. **Defender é dominado contra golpe pesado — ✅ FECHADO nas rodadas
   1–10/15** (Defender contra-ataca o pesado; calibragem r15). Texto
   abaixo é o achado original, mantido como histórico — não é
   pendência. Achado fundamentado, 2026-12-17.
   Simulação da fatia (b) (`~/workspace/aldenor-lua-sangrenta/sim-fatia-b.mjs`,
   20 mil lutas/caso, herói sem equipamento, só ataque básico): contra o Vigia
   no nível 2, só atacar vence 99,9% e defender o pesado telegrafado vence
   37,1%; contra o Golem no nível 3, defender vence 13,2%. Causa: defender
   gasta o turno inteiro (~8 de dano) para economizar metade de um pesado
   (~4–5), alonga a luta e compra turnos extras do inimigo. O texto do jogo
   ainda ensina "defenda ou interrompa com Corte Brutal" — o Corte Brutal é a
   resposta boa (custa 3 MP e cancela o pesado); o Defender, não. Ressalva:
   no Cap. II defender também evita deslocamento/status (Postura firme), onde
   pode valer. Candidatos a testar por simulação na calibragem (fatia d) ou
   missão própria: Defender recupera MP, contra-ataque ao absorver pesado,
   pesado bem maior (defender vira necessário) ou redução maior que metade.
   Critério: defender o pesado nunca pior que atacar, sem virar botão único.

## Regras da fila
- Concluir um item = evidência antes/depois (métrica, captura, reprodução ou teste),
  suíte completa verde, deploy no staging verificado, relatório ao Christyan.
- Item grande demais para um dia vira fatias nomeadas aqui; meia fatia não vai ao staging.
- Achado novo fundamentado entra na fila na posição que o impacto justificar, com a
  evidência anotada. Hipótese sem evidência não entra.
- Fronteira é só os princípios e fundamentos direcionais do projeto (identidade soft
  carvão/bronze/marfim, pixel art própria por código em Canvas 2D, mobile retrato,
  gameplay dominante, poucos elementos por tela, mundo/história e sistemas decididos
  como fundamento, coop dupla privada, save compatível, staging como canal de teste,
  main/produção decisão do Christyan, sem serviço pago, `original/` intacta, Codex só
  com autorização). Dentro disso, autonomia total de conteúdo, sistemas,
  balanceamento fundamentado, arte, UI/UX e funcionalidades que sirvam à direção.
  O que quebraria um princípio vira proposta, não execução.

## Atualização lote 5 (2026-12-17/18)
Primeira hora cronometrada e corrigida (objetivo de preparo,
typewriter acessível, estreia sem seca, missões descobríveis);
auditoria paralela incorporou V1/V2/P1/C2 sem retrabalho.
Restante da fila paralela p/ lote 6: A1 fonte ≥12px no HUD,
C1 CSS morto, V3 painel Herói/V4 título 320, sim-tardio como
ferramenta, P2 ping SSE node-server (detalhe em
rodadas-100/paralelo/fila-alvos.md).

## Atualização lote 6 (2026-12-17/18)
Filas paralelas leva1/2 consumidas (kite, Defender solo,
Clérigo cadeado, nível recomendado, timeout coop, fonte HUD,
ambiente Costa, morcego, CSS morto). Fila leva 3 pronta p/
lote 7 (rodadas-100/paralelo/fila-alvos-leva3.md): L3-1
intent-line chefe cortada, L3-2 tetos de save, L3-3 teto de
raridade solo/coop/servidor, L3-4 reroll sem chance na UI,
L3-5 duplicata da Lua sem sumidouro, +5.

## Atualização lote 7 (2026-12-17/18)
Leva3 consumida (intent chefe, tetos save, teto raridade,
reroll informado, descarte, sprites Costa/Minas, NG+ +25%)
+ L4-1 borda Costa e L4-3 vitória/FECHAR da leva4.
ABERTURA DO LOTE 8 = 7 itens do playtest de Christyan
(poções 99/3-por-batalha, animação equipamentos, menu batalha
transição, tempos de carga, card pós-batalha, vender,
desmontar) — detalhe e ordem em rodadas-100/checkpoint-lote-7.md.
Depois: L4-2/L4-4..8, L3-10 CPU.

## Atualização lote 9 (2026-12-17 noite)
Specs leva8 consumidas + coesão leva11 (D1/D2/D4/D5/D7) + fontes
L7-6 + nome/meta leva14. Restam p/ lote 10/Fase A: D3/D6 leva11,
filas leva12-18 (detalhe checkpoint-lote-9), L5-3 sumidouro
(Fase B), L6-8, L4-6. ⚖ dele: abas 9→5, push, main, produção,
og:image, triagem capacidade Fase A (leva16), respawn região.

## Atualização lote 10 / fechamento das 100 (2026-12-17 noite)
D3/D6, L12-1..7 (maioria), prova coop CapII, L14-1/2/4, L15-1/5/6,
L19-1/2/3/6, L20-2 fechados. Restam Fase A: catálogo leva10 (45) +
filas leva12–27 (~81 alvos) — triagem e ⚖ no relatorio-110.
Sugestão abertura 111: tela de erro + typecheck servidor (14 erros).

## Atualização lote 11 / Fase A A1 (2026-12-17 noite)
A1 fechado exceto fontes offline ⚖ (113). Fechados: erro recuperável,
typecheck servidor, PWA update, L18-1, paisagem/DPR, quota, L14-3, 429/413,
áudio/relogio aba oculta, L17-1, L29-1/2/4, L30-3. Filas novas leva29–33:
restam L29-3/5/6/7, L30-1/2/4/5/6/7, leva31/32/33 inteiras p/ A2 em diante.
Próxima: 121 A2 Bestiário + leva31 aria-pressed. ⚖ no relatorio-120.

## Atualização lote 12 / Fase A A2 (2026-12-17 noite)
A2 leitura fechada exceto 128 HUD Lua e 129 números pt-BR
(deslocados por L34-1/L35 graves). Fechados: bestiário, toggles,
Defender, conquistas/diário, mochila/delta, faltam N, talentos,
recuperação, minimapa, kit+cerimônia coop. Filas leva36–40 p/
lote 13; abertura 131 L40-1 (cadeado coop). ⚖ no relatorio-130.

- Lote 13 fechado 465a457 (staging verificado, PARTIAL). Topo lote 14: playtest 23:27/23:28 — relógio 2× + velocidade −20%, bug fundo/luz mesmo bioma, Lua visual FX; depois A4 + levas 43–50.

## Atualização lote 15 / fechamento Fase A (2026-12-18)
Graves leva72/54/74/75/76 fechados no lote; resumo-fase-a.md com
sobras honestas levas 51–76. Fase B abre na 161 (Interior do
Farol, prep16). ⚖: push/main/produção/abas e lista do resumo.

## Atualização lote 16 / B1 Costa viva (2026-12-18)
161–170 fechadas, merge fddaea4, staging verificado, PARTIAL.
Próxima: 171 Galeria Inundada (B2). Sobras: leva86/88, Costa mob
Lua 181, ⚖ do prep16 intactos (push/main/produção dele).

- Lote 18 B3 entregue PARTIAL (181-190); sobras graves levas131/136/139/141/142/144/145/146/147/148/149/150/151/152/154 abrem lote 19 antes do B4 pleno.

- Lote 19 (191–200) B4 fechado PARTIAL d8ec569 staging 8d6b7125; sobras graves 156/160–175 p/ lote 20 (ver checkpoint-lote-19).

## Propostas aguardando Christyan (r246, 2026-12-18)
- Endgame fácil: sim-endgame fórmula real 75/75, pior HP 85% (r235). Proposta: subir ATK/HP dos chefes do Cap II ou gate de nível — decisão dele, não implementado.
- Equipamento nv3 gated por missão: sem missões só 4% do ouro necessário (r236). Proposta: liberar compra nv3 por nível do herói ou reduzir preço — decisão dele, não implementado.
