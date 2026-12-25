# Backlog vivo — Aldenor

Cópia viva da fila priorizada, trazida para o repo em 2026-12-18
para qualquer IA enxergar. **Regra de manutenção:** quem concluir,
mover ou descobrir item atualiza este arquivo, o ESTADO-ATUAL e a
página central do Notion na mesma entrega. Item concluído ganha ✅
com rodada/commit; item novo entra com evidência; hipótese sem
evidência não entra. Caminhos `~/workspace/...` citados abaixo são
do ambiente original do Luke — trate como referência histórica,
não como caminho válido na sua máquina.

## Anúncio Missão aceita (2026-12-21, PARTIAL)
- ✅ Placa central 3 s opaca + 2 s fade, detector por transição cobrindo principal + 11 missões, teste direcionado; branch `colab/zmigos-aprendiz`, PR para `aldenor-multiplayer`.
- ⏳ Playtest no aparelho; Notion aguardando acesso.

## Equipamento 32×32 com LOD (2026-12-19, PARTIAL)
- ✅ Integrado batalha/arena 32×32 + LOD 16 exploração, genérico/Lua/armas/poses, regra no AGENTS.md; suíte 816/816, smoke 15/15; staging `6583fa69` verificado, rollback `27d5bb2e`; validador 4,5/10 reprova (mão/cabo, escudo, pose, Lua).
- ⏳ Playtest de Christyan; frente nomeada: mão+cabo+guarda, escudo com respiro, vista da batalha, acentos Lua; decisão push/merge.

## Equipamentos simplificados — 100 execuções (2026-12-19, PARTIAL)
- ✅ 100 execuções completas/10 lotes com ledger e prints por lote: composição única, clusters grandes, um acento, grip na mão, Lua reduzida; suíte 807/807, smoke 15/15; staging `511c021e` verificado, rollback `a3efb597`; Notion atualizado.
- ⏳ Playtest de Christyan no aparelho (frente/costas/lado, armas, Lua, batalha); decisão push/merge.

## Equipamentos 100 rodadas (2026-12-19, PARTIAL)
- ✅ 100 rodadas/10 lotes: materiais, geometria 3 vistas, armas pixel, raridade por forma, Lua rim; suite 803/803, smoke 15/15; staging `a3efb597` verificado.
- ⏳ Playtest de Christyan no aparelho; validadores por lote no relatorio.

## HUD transparente (2026-12-19, PARTIAL)
- ✅ Sem card/placa em clima+horário, mochila, menu e mapa (`src/styles/09-hud.css`); ícones transparentes com drop-shadow, alvo ≥48px, clima+horário texto solto junto do HP; suíte 800/800, smoke 15/15; staging `2a6b0c20` verificado, rollback `2bfc6a38`.
- ⏳ Playtest de Christyan confirmando leitura dos ícones no aparelho.

## Sprites-10 — sprite do personagem (2026-12-19, PARTIAL)
- ✅ 10 rodadas (grade/silhueta/cluster/valor/outline/materiais/camadas/oclusão/movimento/coesão) em `c60a364`..`3e693af`; matriz fatores+pares em teste; suíte 800/800, smoke 15/15; staging `2bfc6a38` verificado, rollback `91ee13fd`.
- ⏳ Playtest de Christyan: leitura de itens/classes/sets/Lua a um olhar no aparelho; validação visual independente de segundo agente; decisão push/merge.

## B Pro padrão (2026-12-19, PARTIAL)
- ✅ Sem parâmetro abre B Pro (título, criação e mundo); baseline só `?art=baseline` opt-in; regra no `AGENTS.md`; suíte 791/791, smoke 15/15; staging reversível build `1996176e`, rollback `fa7677f9`.
- ⏳ Playtest de Christyan confirmando que vê o mesmo sem parâmetro.

## A Ordem de Malachar + desempenho (2026-12-19, PARTIAL)
- ✅ Expansão 27/27 em `aldenor-ui-system` (`0324c63`, suíte 772/772, smoke 15/15), staging reversível `?art=pro` build `7b8f9630` com rollback salvo.
- ✅ 20 rodadas de desempenho/fluidez (`cc617b0`, suíte 774/774); staging verificado ao vivo em 2026-12-19 servindo build `197644f4`; andando 52,8 → 59,6 FPS e p95 44,4 → 19,6 ms sob CPU 4×; gate de ~60 removido, simulação fixa 60 Hz.
- ✅ ESTADO-ATUAL e este BACKLOG sincronizados em 2026-12-19.
- ⏳ Playtest de Christyan no aparelho (inclui prova real de 120 fps); batalha coop pela UI em dupla real NOT RUN; endgame fácil herdado; página central do Notion aguardando o integrador; decisões de push/merge/produção e padrão definitivo de arte.
- ⏳ Dívida de desempenho: `artGlobalLightAt` por sombra, atmosfera remaster sem culling, lobos remaster em `fillRect`, backing/DPR no lowFx.

## Visual-20 — 20 rodadas remaster (2026-12-18, PARTIAL)
- ✅ 20 rodadas locais `c691d09`..`9c4918b`, suíte 682/682; relatório/capturas em `~/workspace/aldenor-ui-audit/visual-20/`.
- ⏳ Playtest Christyan, validação independente, decisão de propagação, Notion pelo integrador.

## Migração completa etapa 10 — festival/maré + coesão final (2026-12-18, PARTIAL)
- ✅ Festival/maré B Pro gated `?art=pro`, varredura final 46 capturas, suíte 679/679, smoke 15/15, coop dois navegadores; relatório final etapas 1–10 em `~/workspace/aldenor-ui-audit/migracao-completa/RELATORIO.md`, etapa em `docs/art/22-…`.
- ⏳ Playtest Christyan (prints um por vez no RELATORIO); decisão padrão de arte/merge/push/staging; Notion pelo integrador; resíduos declarados no RELATORIO.

## Migração completa etapa 9 — UI/título/coop (2026-12-18, PARTIAL)
- ✅ UI/título/coop B Pro gated `?art=pro`, lobby dois navegadores, suíte 676/676, smoke 15/15; relatório `docs/art/21-…`.
- ⏳ Playtest Christyan; Notion pelo integrador; resíduos: castelo/galho do título, glifos fogo/tempestade/mapa, scroll de volume em peças/bestiário/conquistas.

## Missão Art Pipeline 2.0 (2026-12-18, PARTIAL)
- ✅ Signature Pedraverde, requisitos históricos, cache estático, skills atualizadas.
- ⏳ Avaliação Christyan B×C×Signature; baixar Ninja completo/Kenney via navegador; depois demais biomas.

## Missão Art Pipeline 1.0 (2026-12-18, PARTIAL — detalhe no ESTADO-ATUAL e em `~/workspace/aldenor-ui-audit/art-pipeline-1/00–05`)

- ✅ Auditoria/pesquisa/licenças/skills/orçamento (relatórios 00–04):
  baseline medido (suíte 582/582, margem de 2.017 B ao teto antigo),
  Canvas 2D mantido, Ninja Adventure CC0 como fonte do piloto B,
  Serene Village CC BY/Kenney/Buch/0x72 como reservas registradas.
- ✅ `ART_DIRECTION.md` + `docs/art/01–07` + paletas fechadas JSON dos
  7 biomas (`b4a7301`, `8feca79`, `01d1e86`).
- ✅ Skills `aldenor_art_director`/`aldenor_visual_qa`/
  `aldenor_rendering_performance` + mirrors + roteamento (`614ea22`).
- ✅ Piloto Pedraverde B (41 frames, atlas 11.042 B) e C híbrido
  (73 frames, atlas 19.500 B), pipeline `tools/art/`, manifesto,
  `LICENSES.md`, catálogo e rejeições registradas (`7e76f7d`).
- ✅ Renderer híbrido `?art=baseline|pro|hybrid` com fallback baseline
  e orçamentos por categoria substituindo o teto de 1,95 MB
  (`ec27aaf`, `tools/art/budgets.json`).
- ✅ Plano de migração/economia/operação futura (relatório `05`):
  ondas 0–4, Costa+Minas primeiro, herói/equipamento com gate antes
  de NPCs/monstros, UI/ícones/retratos/fontes/desktop mapeados.
- ⚖ **Christyan:** playtest do piloto e escolha do padrão
  (B/C/baseline) — bloqueia a Onda 1; rota de push com binários
  (git convencional × Git Data API × bundle) e push agrupado;
  nomes finais do set da Lua; merge `main`/produção (fora da missão).
- ⏳ **Integrador:** atualizar a página central do Notion com esta
  missão (pendente nesta entrega); destino de `tools/art-lab/` +
  `tests/art-lab.test.js` não rastreados (frente paralela).
- Próximas fatias sem dependência (Onda 0): banners/toasts ciano fora
  do sistema visual; auditoria de fontes p/ subset auto-hospedado;
  apresentação desktop com moldura intencional. Migração de bioma só
  após a decisão do piloto — ordem e gates no relatório `05`.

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

## Combate pós-100 (2026-12-18)
- Playtest de Christyan decide: presença do Malachar, barreira de
  defesa, vibração, sprites chibi vs redesenho, zoom de impacto.
- Estados auditados sem ciclo VFX completo: pips de status
  (spawn/fim), aura lendária (persistente por desenho).
- Orçamento de build: margem 6.554B — próximo lote precisa
  financiar VFX enxugando comentários/banners, não cortando efeito.

## VFX pós-100 (2026-12-18)
- Playtest de Christyan decide sensação/som/vibração dos VFX.
- Margem de build ~1,6KB: financiar próximo efeito enxugando
  banners/comentários, não cortando VFX.

- Braços/capacetes overflow (2026-12-19): revalidar após correções
  pós-validação (arma Lua vertical, cotovelo, chifre conectado);
  leitura ombro-cotovelo-mão-cabo na escala real e separação
  capacete/tronco seguem fracas (validador 4,5/10). Playtest decide.
