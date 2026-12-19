# ART_REQUIREMENTS.md — Arqueologia de requisitos de arte do Aldenor

> Frente A do Art Pipeline 2.0 (2026-12-18, branch `aldenor-ui-system`).
> Este documento **não cria direção nova**: ele escava tudo que já foi
> pedido, decidido, rejeitado ou inferido sobre arte/interface visual,
> resolve conflitos pela regra "vale o mais recente" e entrega a matriz
> que as frentes de produção do Pipeline 2.0 devem consumir.
> Autoridade de direção continua sendo `ART_DIRECTION.md` + `docs/art/01–07`;
> em conflito entre este arquivo e uma decisão registrada mais nova do
> Christyan, a decisão dele manda e este arquivo é corrigido.
> Veredito máximo **PARTIAL** até o playtest dele no aparelho.

## Como ler

- **Origem:** `E` = explícito do Christyan (fala registrada ou decisão
  documentada como dele); `I` = inferência do pipeline/agentes a partir
  de evidência (auditoria, medição, crítica interna); `S` = sugestão
  ainda não aprovada. Inferência e sugestão **não** têm força de ordem.
- **Estado:** `VIGENTE` (regra ativa) · `PARCIAL` (implementado, sem
  playtest ou incompleto) · `PENDENTE` (não executado) ·
  `DECISÃO` (aguarda Christyan) · `REJEITADO/SUPERADO` (não fazer de novo).
- **Nova interpretação (2.0):** como o requisito deve ser lido na linha
  de produção atual, já incorporando as correções mais recentes —
  em especial: **B Pro (assets profissionais licenciados, recortados e
  recoloridos) é a rota preferencial** e **primitivas geométricas
  (Pillow `ImageDraw`, formas de código) estão rejeitadas como arte
  final** — servem só como bancada/placeholder descartável.
- **Validação:** a prova que fecha o item. "Teste verde" nunca fecha
  qualidade visual; captura 390×844 olhada + playtest fecham.

## Fontes escavadas (2026-12-18)

`AGENTS.md` · `ART_DIRECTION.md` · `docs/art/01–07` + README ·
`docs/handoff/ESTADO-ATUAL.md` · `docs/handoff/BACKLOG.md` ·
`~/workspace/knowledge/pipeline-arte.md` e `arte-e-renderizacao.md`
(hoje apenas ponteiros para a skill `aldenor_art_director` — ver lacunas) ·
relatórios `~/workspace/aldenor-ui-audit/art-pipeline-1/` (00–05,
RELATORIO-FINAL, validações) e `art-pipeline-1-1/` (RELATORIO,
metodo-pillow, capacidade-ia, analise-draw-calls) · `git log` da branch
(commits citados por hash curto) · leitura de código `src/game/*.js`
(mapas, NPCs, quests, itens, sprites) · `~/MEMORY.md` ·
`~/memory/2026-12-18.md` (falas do Christyan com citação).

## Conflitos resolvidos (vale o mais recente)

| Tema | Antes | Depois (vigente) | Evidência |
|---|---|---|---|
| Origem da arte | "arte pixel própria desenhada por código, nada de asset externo colado" (missão de rodadas) | Regra **revogada** pelo Christyan: "Eu não criei essa regra de arte por código, pode tirar ela"; asset completo e refinado na bancada antes de entrar; "cara de IA" é rejeição estética, não banimento de origem | `~/memory/2026-12-18.md` l.421-423; commit `bed0fba`; `AGENTS.md` |
| Rota do piloto Pedraverde | Pipeline 1.0 recomendou **C híbrida** (B + originais Pillow) como direção; padrão segue baseline até playtest | **B Pro preferencial** no Pipeline 2.0; primitivas Pillow **rejeitadas como arte final** (chão chapado/árvores-bloco = teto das primitivas); C vira referência histórica/comparação, não destino | Briefing Frente A 2.0 (mais recente); `art-pipeline-1-1/RELATORIO.md` ("método Pillow", "leitura honesta"); `metodo-pillow.md` |
| Paleta | "Esquema de cores não é imutável" → índigo "noite" implementado | Índigo **rejeitado** ("Não gostei dessa cor, volte a anterior. Estude teoria das cores antes de implementar uma palheta"); vigente: análogo quente carvão/bronze/marfim 30–45°, temperatura como hierarquia, 60-30-10 | memória l.300-317; `docs/art/02`; `ART_DIRECTION.md` |
| Motion/blur na UI | Fade/blur/animações liberados ("pode mudar tudo") | Resultado julgado **"brega", 2–3/10**; direção vigente: profundo, imersivo, sofisticado, minimalista, um elemento memorável e o resto quieto; blur/bloom generalizado proibido | memória l.245, 263-274; `docs/art/02`, `07` |
| Dragão no login | Malachar como asset de bancada na cena de título (`95f7f22`, `ee6b2b2`, `c112a7e`) | **Removido por decisão dele** ("Tire ele da imagem, mantenha o anterior", `ceb8145`); fundo dramático simples com profundidade, sem dragão; sprite de batalha do Malachar intocado | memória l.417-453; `ART_DIRECTION.md` |
| Joystick | Mover para canto inferior direito trocando com a mochila | **Revertido**: padrão inferior esquerdo como o original; layout direito vira opção "Modo uma mão" em Ajustes → Acessibilidade, puxado para o centro | memória l.289-306; `~/MEMORY.md` |
| Tabs × quests | Varredura de abas em todas as páginas (menos dropdown/scroll) | Interface de quests **anterior mantida** e excluída da varredura ("estava bem melhor, mantenha ela") | memória l.409-415; `docs/art/05`, `07` |
| Intenção inimiga | Texto longo de intenção encolhendo a tela + círculo amarelo no sprite + botão "pular animação" | Intenção **abreviada acima da cabeça** (intenção+dano), nome/vida preservados, buffs/debuffs abaixo, sem círculo amarelo, sem botão; fonte funcional distinta do nome, **cor+forma** por ação | memória l.527-540; commits `1889703`, `a0808ee`; `docs/art/04` |
| Teto de build | Teto único ~1,95 MB (margem de ~2 KB) financiando VFX apagando comentários | Teto era guarda interna/histórica (r266), sem limite de plataforma: substituído por **orçamentos por categoria**; nunca sacrificar arte/VFX por limite arbitrário | `art-pipeline-1/04-orcamento-binarios.md`; `ESTADO-ATUAL.md`; `docs/art/06` |
| Binários no repo | Snapshot/push-files não sobe PNG → ícones PWA/atlases fora do remoto | Limitação é da **rota**, não do Git/GitHub; rotas avaliadas: git convencional (recomendada), Git Data API, bundle exportável; base64 só emergência/intermediário | `art-pipeline-1/04`; `ESTADO-ATUAL.md`; `BACKLOG.md` |
| IA como arte | Fundo de login gerado por IA rejeitado ("ruim e com cara de IA") | IA **autorizada como arte final original** se tratada/normalizada/inspecionada/aprovada pelo gate; origem não aprova nem reprova | memória l.421-423; adendo da missão 1.0 em `~/MEMORY.md`; `docs/art/07` |
| Resolução | Fatia vertical 32-bit testada | **16-bit mantido** (decisão 2026-12-17); arte maior = mais tiles na grade 16, nunca grade mais fina | `AGENTS.md`; `docs/art/01`; `BACKLOG.md` item 2 |

## Matriz de requisitos

### A. Governança, processo e qualidade

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| A1 | Veredito honesto, máximo PARTIAL até playtest no aparelho; teste verde não declara pronto | E | memória l.93; `AGENTS.md` | Todos | Relatórios PASS/PARTIAL/FAIL por lote | Playtest nem sempre cobre tudo | Nenhuma frente fecha arte sem captura olhada + PARTIAL declarado | — | VIGENTE | Relatório com o que foi provado/fora |
| A2 | Sem merge na `main`, produção, serviço pago ou troca de direção visual sem aprovação explícita | E | memória l.93; `AGENTS.md` | Todos | Staging como canal de teste | — | Direção nova (paleta-mestra, perspectiva, resolução) = decisão dele, nunca de rodada | — | VIGENTE | Registro da aprovação |
| A3 | Qualidade acima de tempo de entrega; subagents liberados; skills usadas de verdade | E | `~/MEMORY.md` (preferências 2026-12-18) | Processo | Lotes de 10 rodadas com checkpoint | Pressa gerou rejeições dele | Rejeição interna é o trabalho; peça que chega a ele já passou pela bancada | — | VIGENTE | Rejeições registradas por lote |
| A4 | Pipeline de arte permanente com gates (brief→referência→thumbnail→valor→cor→bancada→slice→integração→QA) | E | memória l.460-481 ("Sua arte visual tá muito pobre…", "Quero ajustar o pipeline", "Pipeline ok"); `docs/art/07` | Processo | Skills `aldenor_art_director`/`visual_qa`/`rendering_performance` + roteamento no `AGENTS.md` | Pipeline 1.0 entregou primitivas como final (ver H) | Mesmo pipeline, com B Pro como fonte preferencial e primitivas só como estudo | Referências anotadas por superfície | PARCIAL | Gate binário `docs/art/07` assinado por olho separado |
| A5 | Olhar a imagem antes de entregar; validação em escala de celular (390×844), zoom e folha de contato | E | memória l.449 ("Veja a imagem antes de entregar"); `AGENTS.md` fluxo | Todos | Capturas por lote em `aldenor-ui-audit/` | Métrica sem olho já falhou | Captura no estado real (HUD, horário, equipamento, movimento) | Folhas de contato por lote | VIGENTE | Captura olhada + defeitos nomeados |
| A6 | Pesquisa alimenta memória incremental com rotas (knowledge/skills), não se perde | E | memória l.441 | Processo | `~/workspace/knowledge/` virou ponteiro p/ skill | Conteúdo antigo só via skill/mirror | Requisito novo entra nesta matriz + skill, na mesma entrega | — | PARCIAL | Ponteiro íntegro, sem duplicar fonte |
| A7 | Rodadas incrementais numeradas, lotes de 10, coesão+regressão por lote, playtest dele fura a fila | E | memória l.325-374; `~/MEMORY.md` | Processo | Rodadas até 500 (combate/VFX) | — | Arte entra em fatias completas verificáveis, nunca meia fatia no staging | — | VIGENTE | Checkpoint + suíte do lote |
| A8 | Atualizar Notion central + ESTADO-ATUAL + BACKLOG na mesma entrega | E | memória l.93, 97; `AGENTS.md` | Processo | Pendências de Notion declaradas por lote | Integrador nem sempre fecha | Frente de arte declara pendência, não finge atualização | — | PARCIAL | Links/commits conferidos |

### B. Identidade, cor, luz, resolução, perspectiva

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| B1 | Identidade soft carvão/bronze/marfim; poucos elementos por tela; gameplay dominante; mobile retrato primeiro | E | `AGENTS.md`; `ART_DIRECTION.md` | Todos | Tokens em `DESIGN.md`, menu 9→5 | Estratos CSS legados ainda existem | Todo asset B Pro recolorido para a paleta fechada; nada de azul-marinho/ardósia/ciano arcade/branco-preto puros | Paletas `assets/palettes/*.json` (9 arquivos) | VIGENTE | Checklist `docs/art/07` |
| B2 | Estudar teoria das cores antes de qualquer paleta; análogo quente 30–45°, temperatura=hierarquia, 60-30-10, saturação coordenada e rara | E | memória l.315-317; `docs/art/02` | Cor | Paletas fechadas por bioma + mestra + funcional/VFX (`01d1e86`) | 721 hex distintos era o sintoma anterior | Cor fora da paleta = defeito ou exceção registrada; acento ≤3%, saturado ≤5% da tela | Rampas 3–5 degraus/material | PARCIAL | Contagem de cores do asset |
| B3 | 16-bit: grade lógica 16×16, mapas 30×20, arte maior multi-tile; sem mixel/subpixel/AA externo; escala de exibição inteira | E (32-bit rejeitado) | `AGENTS.md`; `docs/art/01`; código `TILE=16, COLS=30, ROWS=20` em `00-mapas-e-sprites.js` | Render | Sprites por código 16×16; atlas B/C na grade | Humanoide legado 16×16 compacto | Casa 3×3, árvore 2×3, chefe 3×2, retrato 48×48 — mesmo pixel do tile ao lado; humanoide novo mira 16×24 | Atlas grade fixa, padding 2px+extrusão 1px | VIGENTE | Zoom 8× + leitura 1× |
| B4 | Uma projeção declarada por cena: mundo 3/4 top-down paralelo; batalha palco frontal 1 ponto comprimido (VP 240,150); título quadro inteiro | E (estudo de perspectiva pedido) | memória l.550-563; `docs/art/01` | Mundo/batalha/título | Piso/tapete/trilhos unificados no VP (`604389b`) | Fachada de palco sobre chão top-down era o defeito | Sprite não escala por 1/z; quem escala é o ambiente; transbordo só p/ norte, âncora no pé | Cenários por superfície na projeção certa | PARCIAL | Captura sem mistura de projeções |
| B5 | Proporção real player/mob/cenário: pequeno < player < elite < chefe; mob/player não maiores que casa | E | memória l.550-552 | Batalha/mundo | Escalas corrigidas no lote de horário/proporção | Sprites chibi com volume, sem redesenho total | Hierarquia de tamanho é regra binária; cenário maior que personagem | Sprites nas faixas de `docs/art/01` | PARCIAL | Captura comparativa 390×844 |
| B6 | Uma luz dominante fixada antes do primeiro pixel; sombra hue-shift (nunca preto), 60/40–70/30, contorno seletivo quente | E ("Falta sombreamento e técnica") | memória l.443-447; `docs/art/02` | Luz | Luz NW no mundo; tint por horário | Pillow/banding já reprovaram peças | Recolor B Pro preserva luz canônica; emissivo é acento raro com halo cacheado, sem bloom | Rampas com sombra girada p/ ambiente | PARCIAL | Valor em cinza (squint) |
| B7 | Legibilidade no aparelho > identidade > deleite; um foco por tela; silhueta e valor antes de cor | I (pipeline aprovado por ele) | memória l.474-476; `ART_DIRECTION.md` pilares | Todos | Thumbnail/valor na bancada | — | Pilar que não reprova asset concreto não é pilar | Thumbnails preto sólido/cinza | VIGENTE | Teste de silhueta em tamanho real |
| B8 | Materiais com leitura própria (madeira, pedra, telha, bronze, couro, osso, cristal/brasa); vegetação massa→detalhe; água viva; caminho com borda | I | `docs/art/02` | Mundo | Grão hue-shift por bioma nas rodadas | Grama xadrez/árvore carimbo no baseline | B Pro fornece textura; recolor + variação quebram repetição (espelho, agrupamento, clareira) | Tilesets por material/bioma | PARCIAL | Folha 3×3 de emenda/autotile |

### C. Mundo e biomas (cobertura)

Regiões no código (`REGION_LABEL`/`REGION_TO_MAP`): Pedraverde (vila),
Cripta Sombria, Costa do Naufrágio, Interior do Farol Partido, Minas de
Brasa, Coração da Mina, Galeria Inundada e Fortaleza (Malachar).
Paletas fechadas existem para 7 biomas (sem Fortaleza). Piloto B/C só
trocou desenho em **Pedraverde**; os demais seguem baseline por código.

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| C1 | Cada bioma reconhecível sem HUD/nome/minimapa, em qualquer horário; silhueta+paleta+material+elemento vivo próprios | I (direção aprovada) | `docs/art/03`; `ART_DIRECTION.md` | 7 biomas | Fichas por bioma + paletas JSON | Só Pedraverde tem atlas; resto é primitiva/código | Migração B Pro bioma a bioma (mapa+arena juntos), ordem do relatório 05: Costa+Minas primeiro | Tileset/props/landmark por bioma | PARCIAL | Captura sem HUD identificável |
| C2 | Pedraverde: vila viva em clareira quente, casas terracota 3×2, copa redonda, caminho p/ praça/poço; nunca floresta idêntica em metade da tela nem spawn cortado | I/E (crítica do baseline) | `docs/art/03`; `art-pipeline-1/validacao-visual.md` | Pedraverde | B: celeiro espelhado (lê "celeiro"); C: casas primitivas legíveis | Copas lisas/blob em zoom; metade inferior do spawn vazia; B sem 2ª casa | **B Pro preferencial**: segunda casa licenciada/original refinada, textura de copa, composição do spawn | Casas variadas, barraca, poço, placa, cerca, vegetação | PARCIAL | A/B/C 390×844 dia/noite + playtest |
| C3 | Cripta Sombria: pedra funerária, sarcófagos/arcos/pilares, violeta-cinza sobre carvão, âmbar de vela; nunca dungeon azul-marinho nem preto total | I | `docs/art/03`; código `PIXEL_CRYPT_ART`, `MARCOS_CRIPTA` | Cripta | Arte por código + grão hue-shift | Sem atlas; leitura de chão/saída a provar | Tileset funerário B Pro recolorido; chama/poeira/névoa por VFX | Sarcófago, arco, pilar, grade, vela | PENDENTE | Captura sem HUD + saída legível |
| C4 | Costa do Naufrágio: areia pálida, mar verde-azulado gasto, casco quebrado/mastros, vela marfim rasgada; nunca praia tropical/ciano | I | `docs/art/03`; código `COSTA_*` (NPCs, loja, loot, encontros) | Costa | Grão hue-shift; maresia/areia VFX | Sem atlas; água/espuma a refinar | B Pro: casco, mastro, rocha, vegetação torta; onda/espuma animadas | Casco, mastros, rochas, props de naufrágio | PENDENTE | Captura sem HUD dia/entardecer |
| C5 | Minas de Brasa: basalto quente, escoramento/trilhos/vagão, brasa ≤3% como única saturação alta; nunca caverna laranja inteira | I | `docs/art/03`; código `MINAS_*`, `MARCOS_MINAS` | Minas | Hue-shift; faísca/brasa VFX | Sem atlas | B Pro subterrâneo quente; lava pontual, não chão comum | Escoramento, trilho, vagão, veios, forja | PENDENTE | Captura sem HUD + acento medido |
| C6 | Coração da Mina: câmara ampla, cristal-ember landmark, veios de ouro, bioma mais escuro/clímax; nunca "Minas mais escura" nem cristal roxo arcade | I | `docs/art/03`; código `CORACAO_MAP_ID`, `MARCOS_CORACAO` | Coração | Herda palco das Minas na arena | Identidade própria não provada em asset | Landmark de cristal refinado (B Pro ou IA tratada), pulso respeitando reduzir flashes | Cristal grande, veios, câmara | PENDENTE | Captura sem HUD ≠ Minas |
| C7 | Farol Partido: torre marfim rachada como landmark vertical único, penhasco em degraus, mar ardósia-esverdeado; nunca farol listrado de brinquedo | I | `docs/art/03`; código `FAROL_*`, `SENTINELA_FAROL` | Farol (exterior+interior) | Interior jogável (Fase B); farol no quadro da arena da Costa | Exterior/landmark sem asset final | Torre multi-tile B Pro/IA tratada; feixe da lâmpada por VFX | Torre, penhasco, escada, lâmpada | PENDENTE | Captura sem HUD + silhueta |
| C8 | Galeria Inundada: pedra molhada, trilho submerso, passarelas sobre água profunda verde, fungo pálido ≤1%; nunca pântano genérico/piscina/neon | I | `docs/art/03`; código `GALERIA_*`, `MARCOS_GALERIA`, `MINEIRA_AFOGADA` | Galeria | Conteúdo B2 fechado PARTIAL; herda Minas na arena | Sem identidade visual própria em asset | Água profunda + reflexo tremulando + gota com anel (VFX) | Passarela, escoramento caído, água, fungo | PENDENTE | Captura sem HUD ≠ Minas/Cripta |
| C9 | Fortaleza (Malachar): arena/trono do chefe final | I | Código `REGION_LABEL.fortaleza`; combate 311–320 (parede, nicho do trono, tapete) | Fortaleza | Palco por código com profundidade | Sem paleta fechada própria; sem ficha em `docs/art/03` | Criar ficha+paleta ou declarar herança formal antes de asset novo | Trono, parede, tapete, brasas | PENDENTE | Ficha registrada + captura |
| C10 | Lua Sangrenta como modo do mundo: mapa carmesim, refúgio, relógio do evento, mobs próprios (Enxame/Vigia/Tecelã/Golem) | E (decidida 2026-12-15) | `BACKLOG.md` item 1; `ESTADO-ATUAL.md` | Mundo/evento | Completa no staging; eclipse FX reutilizado na arena | Nomes finais de equipamento abertos | Tint+ luz sobre o bioma (não repintar cenário); eclipse é o mesmo FX do mundo | Tint carmesim, refúgio, sprites Lua | PARCIAL | Captura Lua em ≥2 biomas |
| C11 | Densidade/variação de tiles, cenário menos repetido, sombra de contato, rota legível sem HUD; alcançabilidade dos mapas | E/I | `BACKLOG.md` itens 2 e 4; `docs/art/01` | Mundo | Auditoria de mapas/densidade verde; autotile blob-47 no renderer | Baseline ainda xadrez/carimbo fora de Pedraverde | B Pro + autotile + variação determinística; colisão declarada junto do objeto | Transições/bordas provadas 3×3 | PARCIAL | Auditoria de mapas + captura |
| C12 | Desktop é apresentação própria ou moldura intencional; vazio azul-marinho com HUD flutuando reprova | I (defeito medido) | `art-pipeline-1/00-auditoria.md`; `docs/art/05` | Desktop | Canvas na metade esquerda + vazio azul (1280×800) | Fora do piloto 1.0; segue quebrado | Onda 0: moldura intencional/fundo do mundo, HUD ancorado | Backdrop de moldura | PENDENTE | Captura 1280×800 olhada |


### D. Personagens, NPCs, monstros, classes, equipamento

Inventário de código (leitura): herói Kael (KNIGHT_*), NPCs da vila
(`NPCS`, Eldrin/Ancião, Borin), Costa (`COSTA_NPCS`, Maren faroleira),
Minas (`MINAS_NPCS`, Brann), Farol (`FAROL_NPCS`, Ivo), sprites nomeados
(Brann, Criança, Ivo, Lucia, Maren, Mira, Sibila, Tomás, Violeta),
5 classes (`CLASSES`, cerimônia de Eldrin), monstros (`ENEMIES`, slime,
goblin, esqueleto, lobo, morcego, aranha, cultista, brigão, caranguejo,
harpia, salamandra, golems, rainha, dragão Malachar, mobs da Lua e das
Minas/Galeria), equipamento em camadas (`EQUIP_LAYERS`, `COSTA/MINAS_EQUIPMENT`,
`LUA_WEAPONS/LUA_ITEM_ART`), raridades (`RARITIES`).

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| D1 | Silhueta distinta por família e indivíduo importante; NPC não é recolor do mesmo corpo; mob se distingue do cenário em cinza | I | `docs/art/04` | Atores | Sprites por código com detalhe de leitura (pluma, barba/cajado, avental/martelo) | Personagens B rejeitados (ninja/samurai fora do tema) | B Pro só entra se silhueta/tema casarem; senão original refinado/IA tratada — nunca primitiva como final | Sprites 16×24 frente/costas/lado por NPC-chave | PARCIAL | Preto sólido em tamanho real |
| D2 | Animação por poses-chave, membros articulando com pivô; nunca balanço de corpo inteiro; prova no estado real | E | memória l.350-354; `AGENTS.md` | Animação | Idle articulado, andar, ataque, dano, morte; idle dessincronizado | Sprites chibi; zoom de impacto aberto | Poucos frames bons > muitos mornos; cadência coerente entre famílias | Poses-chave por família/ação | PARCIAL | Batalha/mapa real capturados |
| D3 | Equipamento veste, não apaga: com set mais raro, rosto/silhueta/arma legíveis; aura é acento, não véu | I (anti-exemplo medido: Kael Lua = mancha branco/ciano) | `docs/art/04`; Etapa 2C (camadas 3 tons, rosto livre) | Equipamento | Camadas pixel por slot; aura só Lendário/Mítico | Gate do herói equipado não provado com asset novo | Overlay segue pose+luz; prova em todas direções e ataque; coop `pubEquip` intacto | Overlays por slot/classe/raridade | PARCIAL | Captura equipado máximo 390×844 |
| D4 | 5 classes com identidade visual e cerimônia de Eldrin (poses das classes) | E/I | `BACKLOG.md` item 7; código `CLASSES`, `CLASS_POSE`, `CLASS_CEREMONY` | Classes | Cerimônia + poses por código | Retratos/poses finais não validados | Silhueta/arma/cor por classe dentro da paleta; cerimônia como cena, não card genérico | Poses/retratos por classe | PARCIAL | Captura cerimônia + batalha por classe |
| D5 | Chefes com presença: Malachar empoleirado (asas membrana, cabeça baixa, placas), lobo em perfil quadrúpede, hierarquia de escala | I/E (playtest decide presença) | Combate 381–390; `BACKLOG.md` pós-100 | Chefes/mobs | Redesenhos por código, rim contido | Cabeça do Malachar ainda pequena; chibi vs redesenho aberto | Chefe mira 48×32 refinado; olho fenda, nunca olho redondo cartoon/dente branco | Sprites elite/chefe multi-tile | PARCIAL/DECISÃO | Captura batalha + playtest |
| D6 | Itens com arte por item (ícone/sprite), tiers Comum→Mítico, Lua só Raro+ (Mítico mínimo só boss, lendário do Golem 1ª vitória) | E | memória l.362-370; `BACKLOG.md` item 1 | Itens/loot | Arte por item Lua (r11); drops com sprite+moldura | Nomes finais do set Lua abertos; ícones fora do padrão único | Ícone glifo 16×16 traço 2px; raridade = filete+losango+nome, nunca só cor | Ícones de itens/equipamentos/consumíveis | PARCIAL/DECISÃO | Folha de contato de ícones |
| D7 | Retratos 48×48 mesma grade/paleta/luz do mundo, rosto no terço superior, mesma pessoa do sprite | I | `docs/art/05` | Retratos/diálogo | Retrato por código (`24-tela-inicial-e-retrato.js`) | Sem conjunto completo NPC/classes | IA tratada é candidata forte aqui (props grandes/retratos), com gate | Retratos NPC-chave + classes | PENDENTE | Lado a lado sprite×retrato |
| D8 | Parceiro coop com aparência/equipamento pelo mesmo caminho serializável; placas de aliados sem sobreposição | I | `docs/art/04`; combate 391–400 | Coop | Placas escalonadas; loja coop provada 2 navegadores | Capturas coop sem sessão real em alguns lotes | Arte nova não quebra contrato coop; solo não muda por causa do coop | Sprite/placa do parceiro | PARCIAL | Prova 2 navegadores |

### E. Batalha: arena, intenção, morte, drops

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| E1 | Interface de batalha com identidade real de RPG de turnos, não card genérico; mais gamefeel/juice | E | memória l.484-486 | Batalha UI | Deck como piso de pedra da arena, comandos materiais (301–400) | Sensação só no playtest | Deck é parte do palco (piso contínuo até o deck, sem faixa escura/costura) | Deck/molduras materiais | PARCIAL | Captura 390×844 + playtest |
| E2 | Arenas de todos os biomas com profundidade, detalhe, partículas, noção de espaço/distância player×mob | E | memória l.538-540 | Arenas | Palco por bioma (vila, floresta, costa/farol, lago, minas/cripta/fortaleza, Lua) 341–350 | Galeria/Coração herdam Minas; arena não usa atlas do piloto | Arena migra junto com o bioma (B Pro), fundo 2 planos com silhueta-assinatura | Backdrops de arena por bioma | PARCIAL | Captura por bioma olhada |
| E3 | Cenário cobre a tela inteira atrás do HP; vazio no meio da arena proibido; piso inferior enquadrado com o superior | E | memória l.488-490, 550-552 | Arenas | Plano lógico extrapolado além de y=320; paleta única de piso | — | Sobrou altura, o palco cresce; HUD nunca duplica a cena | Backdrop tela cheia | PARCIAL | Captura com HP visível |
| E4 | Intenção abreviada acima da cabeça (intenção+dano), nome/vida preservados, buffs/debuffs abaixo; sem círculo amarelo, sem "pular animação" | E | memória l.527-529; commit `1889703` | Batalha UI | Painel elite 489px→247px; texto longo só p/ leitor de tela/Registro | Coop precisou preservar label/extra no snapshot | Informação dispensável sai da cena; reorganização é requisito, não enfeite | Placas de intenção/status | PARCIAL | Captura multi-inimigo + chefe |
| E5 | Intenção em fonte funcional distinta do nome, cor+forma por ação (atacar vermelho, defender azul, cura verde…) | E | memória l.538-540; commit `a0808ee` | Batalha UI | Alegreya Sans 800 em pílula escura × Cinzel cerimonial; marca de forma junto | Semântica completa em `functional-vfx.json` a manter | Cor nunca é único canal; texto de combate nunca é o mais saturado | Ícones/marcas de intenção | PARCIAL | Captura por tipo de ação |
| E6 | Telegraph de chefe/elite (anel+linha de perigo), limiares de fase na barra, previsão de dano, ordem de turno legível | I | Combate 331–370 | Batalha | Implementado por código | — | Telegraph é VFX com surgimento/fim, não overlay estático | Anéis/linhas de perigo | PARCIAL | Captura telegraph + fase II/III |
| E7 | Morte SAO ~1s: animação de ataque sempre completa antes do card; morte por família (dissolve colorido) | E/I (registrado em `~/MEMORY.md`/commit; fala literal não localizada — ver lacunas) | commit `ee4caaa`; `docs/art/04`, `07` | Batalha | Sequência completa + dissolve por família (VFX 413–414) | Timing/sensação só no aparelho | Corte seco p/ card reprova; fim da morte é informação, não pressa | Dissolve/partículas por família | PARCIAL | Vídeo/captura sequencial + playtest |
| E8 | Drops no card pós-batalha com sprite + moldura de raridade; XP/ouro legíveis; nunca drop como texto solto | E/I | commit `ee4caaa`; `docs/art/07`; combate 361–370 | Pós-batalha | Drops em losango + XP bronze | Ícones de item ainda heterogêneos (D6) | Drop usa o mesmo ícone/sprite do inventário | Molduras de raridade + sprites de drop | PARCIAL | Captura card com ≥2 raridades |
| E9 | Som/vibração de impacto por habilidade/contato, com preferência em Acessibilidade | I/E | Combate 331–390 | Batalha/feedback | Som por habilidade; vibração com toggle | Não provados no aparelho dele | Feedback acompanha o VFX, respeita reduzir movimento | — (áudio/haptics) | PARCIAL | Playtest no aparelho |

### F. VFX, estados, horários, ambiente vivo

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| F1 | VFX sempre que possível, sem esperar pedido, com repertório pixelfx reimplementado por código | E (regra permanente) | memória l.499-514; `docs/art/06` | Todos | 100 rodadas VFX 401–500; motor `celebrateFx` anel+motes | Margem de build antiga apertava (resolvido por categorias) | Referência de look não vira asset copiado; efeito nasce no motor genérico | Biblioteca de efeitos por evento | PARCIAL | Inventário spawn→zero |
| F2 | Todo estado com surgimento → reação a cada contato → desintegração/fim (ex.: barreira azul de defesa) | E | memória l.501; combate 391–400 | Estados | Barreira completa herói+inimigo (segmentos, rachadura, ondulação, fragmentos) | Pips de status sem spawn/fim completos; aura lendária persistente por desenho | Estado sem os 3 tempos é defeito; vale p/ buff/debuff/cura/spawn/porta/teleporte/clima | VFX por estado (8 status) | PARCIAL | Sonda antes/durante/depois |
| F3 | Hierarquia de VFX: fraco pequeno e raro, forte só no raro; anti-spam; tetos de partículas; zero `shadowBlur` | I | VFX 451–500; `docs/art/06` | Performance | Pool 120 mobile/240, dedupe posição+cor, 60,3 FPS estresse headless | Aparelho real não medido | Um foco por tela também em VFX; custo medido antes de entrar | — | PARCIAL | FPS/sonda de partículas |
| F4 | 4 modos por horário real do jogo em cada cenário: dia, entardecer, noite, Lua Sangrenta | E | memória l.546-548; commit `604389b` | Mundo/arenas | `battleMode` Lua>noite>entardecer>dia; 7 biomas × 4 modos | Fundo/luz estáveis dentro do bioma (sem flicker) é regra irmã | Tint+luz da tabela `docs/art/02`, sem repintar cenário 4×; noite é tint frio, nunca fundo azul | Tints/luz por modo | PARCIAL | Captura 4 modos × biomas-chave |
| F5 | Ambiente vivo por bioma: folha, poeira, faísca, gota, espuma, névoa, brasa, maresia — barato, com teto, desligável | I/E | VFX 431–440; `docs/art/03`, `06` | Mundo | Água/tocha/folhas/baús/portão/Lua/festival/refúgio | — | Água parada sem movimento reprova; ambiente separa lugar de textura | Partículas ambientes por bioma | PARCIAL | Captura + teto por cena |
| F6 | Celebrações: missão/baú/nível/conquista/equipar (cor da raridade)/coleta/forja/loja/diálogo/mapa/talentos/save/NG+ | I | VFX 401–430 | Sistemas | `celebrateFx` aplicado em inventário completo | Toasts disputando faixa do objetivo (UI) | Celebração não rouba a cena nem disputa faixa com outra mensagem | Anéis/motes por evento | PARCIAL | Captura por evento |
| F7 | Reduzir movimento/flashes global cobre toda animação/VFX nova desde o nascimento | I/E | VFX 471–480; `docs/art/04`, `06` | Acessibilidade | Interruptor global; pulso→fade, flash→valor | — | Efeito novo sem cobertura de acessibilidade não entra | — | VIGENTE | Captura reduced-motion |
| F8 | Coop caído/resgate com anel e marcador; projéteis por elemento; porta/teleporte na cor do destino | I | VFX 411–420 | Coop/batalha | Implementado | Prova em sessão real parcial | Mesmo vocabulário visual solo/coop | Anéis/marcadores/projéteis | PARCIAL | Prova 2 navegadores |

### G. Interface, título, logo, PWA

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| G1 | Interface com coerência, gamefeel, peso próprio, identidade, layout inteligente; ver no modo mobile | E | memória l.184-197 | UI | `DESIGN.md` obrigatório, tokens, menu 9→5, CSS/title modulares | Páginas individuais demoraram a ser tocadas (crítica dele) | UI é objeto do mundo (placa carvão, filete bronze, marfim, losango); valor solto no CSS é defeito | Componentes/materiais do sistema | PARCIAL | Captura 390×844 por superfície |
| G2 | Profundo, imersivo, sofisticado, minimalista, encaixes perfeitos; separar por partes (login→menus→interno) e rolar abas na validação | E | memória l.268-274 | UI | Rodadas por parte; scroll medido e cortado | — | Um elemento memorável, resto quieto; nada de "brega" (blur/motion decorativo) | — | PARCIAL | Validação com scroll de abas |
| G3 | Menos dropdowns/scrolls, mais tabs, remover informação/opção que o player não precisa, limpo e bem encaixado, técnicas avançadas com contenção | E | memória l.409-411 | Páginas/menu | Tabs acessíveis: criação 1189px→0, ajustes 2640px→0 scroll (390×844) | — | Tabs são estrutura, não desculpa p/ esconder o essencial | — | PARCIAL | Medição de scroll por página |
| G4 | Interface de quests anterior mantida, fora da varredura de tabs | E | memória l.413-415 | Quests/Diário | Bloco Diário/quests byte-idêntico na frente r5 | Tracking aponta p/ alvo real da etapa (regra de quest) | Arte nova nela segue `docs/art/05` sem redesenhar fluxo | Marcadores de quest coerentes | VIGENTE | Diff zero no fluxo + captura |
| G5 | Card Continuar/Nova aventura sem bug, quieto e bem encaixado | E | memória l.409-411 | Título | Placa arredondada/foco desalinhado → lista hairline quieta | — | Título conversa com fundo e botões iniciais | — | PARCIAL | Captura título 390×844 |
| G6 | Fundo de login dramático, resolução perfeita no celular, simples com profundidade de detalhes, sem dragão, sem cara de IA | E | memória l.413-453 | Título | 5 rodadas de fundo; céu profundo, Fortaleza maior, zona quieta, DPR/escala inteira | Publicação segurada até frente paralela fechar (histórico) | Backdrop quadro inteiro, 3 planos atmosféricos, squint separa planos | Backdrop de título refinado | PARCIAL | Captura título + squint |
| G7 | Logo com "A" predominante nas paletas/materiais do jogo + tela de loading (não nome bugado) | E | memória l.456-481 | Logo/PWA | Selo forjado r12 aprovado e integrado; loading com logo pixel 2× | Conceitos escudo/alvo e drafts chama/halo/rebites rejeitados | Logo lê em ícone e em cinza; um elemento memorável, resto quieto | `logo-128.png` fonte única → ícones | PARCIAL | Ícone 32/192/512 + cinza |
| G8 | PWA instalável/offline: manifesto, ícones do próprio jogo (any/maskable/apple/favicon), cache seguro sem quebrar save/coop | E/I | `BACKLOG.md` item 6; commits `df54cca`, `bbb9ebe`, `11d423b` | PWA | SW corrigido, ícones gerados por script | Instalação real no aparelho pendente; PNGs fora do remoto (rota snapshot) | Binário versionado pela rota decidida (H6), nunca base64 indiscriminado | Ícones + screenshot | PARCIAL/DECISÃO | Instalação real + clone limpo builda |
| G9 | HUD instrumento, não painel: mundo ≥75% da tela; joystick carvão translúcido legível sobre qualquer bioma; "Modo uma mão" opcional | E/I | `docs/art/05`; memória l.289-306 | HUD | Joystick esquerdo padrão; modo uma mão à direita p/ centro | Provar sobre grama/areia/pedra escura | Banner/toast nunca é o mais saturado (ciano "JORNADA RETOMADA" corrigido p/ bronze) | Joystick/botões materiais | PARCIAL | Captura HUD em 3 biomas |
| G10 | Ícones um estilo só: glifo pixel 16×16 traço 2px, silhueta primeiro; slot vazio carvão 40%, nunca azul; ação importante = ícone+rótulo | I | `docs/art/05` | Ícones | 3 sistemas de ícone era o diagnóstico; unificação em curso | Conjunto completo não provado lado a lado | Ícone Lucide/linha fina reprova; folha de contato prova mesmo peso/luz | Conjunto de ícones UI/itens/skills | PENDENTE | Folha de contato do conjunto |
| G11 | Tipografia por papéis (cerimonial × funcional), contraste ≥4,5:1, fonte HUD ≥12px, caixa de frase | I/E | `DESIGN.md`; rodadas 211–300 | UI/texto | Contraste 19/19, toque 10/10 superfícies | Fontes offline/subset auto-hospedado em aberto (Onda 0) | Texto fora do offscreen do mundo, alta resolução | Fontes subset | PARCIAL | Auditoria contraste/toque/foco |
| G12 | Minimapa/marcadores/objetivo legíveis sem poluir; descoberta e tracking com feedback | I | VFX 421–427; quests tracking `f2f8e01` | HUD/mundo | Marcador, descoberta, progresso de quest com VFX | — | Rota legível sem HUD continua sendo o ideal (C11) | Marcadores losango | PARCIAL | Captura exploração com objetivo |

### H. Pipeline de assets: fontes, licenças, IA, orçamento, performance

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| H1 | Asset completo e refinado na bancada antes de entrar no jogo; estilo simples e coerente, sem cara de IA | E | memória l.417-423 | Produção | Bancada zoom/crítica; Malachar de bancada (depois removido do login) | "Só borrões" já aconteceu | Bancada com 2–3 passadas nomeando defeitos; rejeição registrada | Estudos descartáveis por peça | VIGENTE | Registro de rejeição do lote |
| H2 | **B Pro preferencial**: assets profissionais licenciados recortados/recoloridos p/ paleta fechada são a rota principal | E (briefing 2.0, mais recente) | Briefing Frente A; piloto B Ninja Adventure CC0 (Pixel-Boy & AAA) | Produção | B: 41→45 frames, atlas ~11 KB, só Pedraverde | B lê "celeiro"; personagens do pack rejeitados por tema; reservas (Serene Village CC BY, Kenney, Buch, 0x72) não baixadas | Expandir B por bioma/sistema com licença por item; pack inteiro nunca entra; recolor obrigatório | Subconjuntos licenciados por bioma | PARCIAL | Manifesto+licença por frame |
| H3 | **Primitivas rejeitadas como arte final** (Pillow `ImageDraw`/formas de código = bancada/placeholder) | E (briefing 2.0) | `art-pipeline-1-1/metodo-pillow.md` (rectangle×55, line×46…); RELATORIO 1.1 | Produção | C híbrida: 32 originais Pillow + 40 externos adaptados = 72 frames | Chão chapado, árvores-bloco, copas lisas = teto das primitivas | Originais finais só desenhados de verdade (editor/IA tratada/B Pro); primitiva não vai ao Christyan como final | Substitutos refinados p/ originais C | VIGENTE | Origem declarada no manifesto |
| H4 | IA autorizada como arte final original tratada: reduzir p/ grade, quantizar paleta, limpar alpha/silhueta/luz, provar emenda/leitura, registrar origem | E | Adendo missão 1.0 (`~/MEMORY.md`); `docs/art/07`; `capacidade-ia.md` | Produção | Gate escrito; nenhum asset IA no piloto; teste IA: 52.862 cores, sem grade/alpha, lama em 64px | Tratamento pode custar mais que desenhar → descarta | IA forte p/ props grandes/cenários/retratos; tiles/sprites pequenos/animação por B Pro/editor | Gerações tratadas + registro | PARCIAL | Gate IA `docs/art/07` item a item |
| H5 | Biblioteca com proveniência: manifesto (origem, licença, hash, paleta, âncora, camada), catálogo/folha de contato, rejeições registradas | I | `assets/manifests/assets.json` (72 assets), `LICENSES.md`, `assets/catalog/rejections.md` | Produção | Pipeline `tools/art/` determinístico, validate/budget/catalog | Fonte Ninja `content/…` não está no repo/export | Item sem linha de licença/manifesto não entra; licença reconfirmada no dia do download | Manifesto por pack novo | PARCIAL | `art validate` verde |
| H6 | Resolver binários (PNG) de forma sustentável e gratuita, compatível GitHub Pages/Cloudflare; base64 só intermediário | E (adendo missão 1.0) | `art-pipeline-1/04-orcamento-binarios.md`; `ESTADO-ATUAL.md` | Publicação | Bundle exportável + dist + SHA256SUMS em `export/` | Push agrupado e rota aguardam Christyan; remoto sem ícones/atlases | Git convencional recomendado; Git Data API alternativa; nunca `--force`; divergência local×remoto reconciliada antes | Atlases/ícones versionados | DECISÃO | Clone limpo builda e joga |
| H7 | Orçamentos por categoria (1ª carga, código, mapas, dados, arte/pack, lazy, áudio, PWA), warn 85%/fail 100% | E/I | `tools/art/budgets.json`; relatório 04 | Build | Teto único 1,95 MB substituído; arte usa ~2,5% do teto | Subir teto exige registro no mesmo commit | Arte nova não é financiada apagando comentário/documentação | — | PARCIAL | `art budget` no gate |
| H8 | Renderer desacoplado: atlas lazy por pack, camadas ground→atmosphere, Y-sort, autotile, fallback baseline, smoothing off, coordenadas inteiras | I | `src/game/10b-art-assets.js`; relatório final B/F | Render | Modos `?art=baseline\|pro\|hybrid`, só Pedraverde troca | Draw calls: híbrida 224/quadro desenhado (sombras 94, objetos 81); +2,9 ms/quadro parado headless | Pré-renderizar estáticos+sombras é a oportunidade nº1; padrão do jogo só muda com playtest dele | Packs por bioma | PARCIAL | Benchmark A/B/C + FPS aparelho |
| H9 | Canvas 2D mantido; Pixi/Phaser/WebGL/Pixelcore só com evidência de gargalo e protótipo isolado | I/E | Relatório final C; `~/MEMORY.md` (Pixelcore sem decisão) | Engine | Canvas 2D + Offscreen; Pillow offline | FPS/download só headless/local | Troca de motor é decisão dele, com vertical slice comparável | — | DECISÃO | Benchmark comparável |
| H10 | Save sempre compatível (migração aditiva), Core determinístico decide regra, `original/` intocável, solo intacto pelo coop | E | `AGENTS.md`; memória l.350-358 | Arquitetura | Save v4 com migrações/backups | — | Arte é apresentação: não decide regra nem quebra save | — | VIGENTE | Suíte + save legado |

### I. Pendências e decisões abertas (não executar sem ele)

| ID | Solicitação | Origem | Evidência | Região/sistema | Implementação anterior | Limitação | Nova interpretação (2.0) | Assets necessários | Estado | Validação |
|---|---|---|---|---|---|---|---|---|---|---|
| I1 | Playtest do piloto e escolha do padrão (B/C/baseline) — bloqueia Onda 1 de migração | E | `BACKLOG.md` missão 1.0 | Pedraverde | A/B/C capturados dia/noite/mobile/desktop | Sem olho dele no aparelho | Com B Pro preferencial (H2), a pergunta vira "B aprovado p/ expandir?" | — | DECISÃO | Playtest registrado |
| I2 | Rota de push com binários + push agrupado | E | `BACKLOG.md`; memória l.525 ("Espera meu playtest antes do push") | Publicação | Bundle exportável pronto | Remoto incompleto p/ clone | Ver H6 | — | DECISÃO | Push verificado sem force |
| I3 | Nomes finais dos equipamentos da Lua (arte não antecipa nome/ícone definitivo) | E | `docs/art/04`; `BACKLOG.md` | Lua/itens | Nomes provisórios aprovados em uso | Ícone final depende do nome/conceito | Ver D6 | Ícones finais do set | DECISÃO | Nome aprovado |
| I4 | Endgame fácil mesmo na fórmula real; equipamento nv3 gated por missão (design ou acidente?) | I (simulação) | `BACKLOG.md` propostas r246 | Balanceamento | Propostas registradas, nada implementado | Afeta recompensa visual de endgame | Arte de recompensa espera a decisão de escala | — | DECISÃO | Simulação + resposta dele |
| I5 | Merge na `main`, produção, og:image, aviso a cada fatia | E | `ESTADO-ATUAL.md` | Release | Staging é teste, não release | — | Fora do Pipeline 2.0 sem ordem | og:image do selo/cena | DECISÃO | Aprovação explícita |
| I6 | Sprites chibi × redesenho total; zoom de impacto; presença do Malachar; sensação de VFX/som/vibração | E | `BACKLOG.md` pós-100/500 | Batalha | Chibi com volume entregue | Só o aparelho decide | Redesenho, se aprovado, segue D1/D5 (não primitiva) | Sprites redesenhados | DECISÃO | Playtest |
| I7 | Onda 0 sem dependência: banners/toasts fora do sistema, fontes subset, desktop com moldura | I | `BACKLOG.md` missão 1.0 | UI/desktop | Banner ciano já corrigido p/ bronze | Toasts disputam faixa do objetivo | Pode andar antes da decisão do piloto | Fontes, moldura desktop | PENDENTE | Capturas 390×844 e 1280×800 |

## Cobertura resumida

- **Biomas:** 7 com ficha+paleta (Pedraverde, Cripta, Costa, Minas,
  Coração, Farol, Galeria) + Fortaleza sem ficha/paleta + Lua Sangrenta
  como modo. Atlas B/C só em Pedraverde; arena por bioma existe por
  código, com Galeria/Coração herdando Minas.
- **Sistemas com requisito de arte:** exploração/mapas, batalha/arena,
  intenção/status, VFX/estados, horários, NPCs/diálogo/retratos,
  classes/cerimônia, equipamento/raridade/drops, quests/Diário (mantido),
  loja/forja, coop (placas, caído/resgate, loja), título/login, logo/
  loading/PWA, HUD/joystick/minimapa, menu/tabs, desktop, acessibilidade
  (reduzir movimento/flashes, contraste, toque, foco).
- **Quests no código:** `QUESTS` + diálogos (`05-grafo-e-dialogos.js`,
  `16-dialogos-da-costa-e-de-eldrin.js`), tracking p/ alvo real; requisito
  visual é marcador/feedback sem redesenhar a interface mantida (G4/G12).

## Lacunas declaradas

1. `~/workspace/knowledge/pipeline-arte.md` e `arte-e-renderizacao.md`
   hoje são só ponteiros para a skill `aldenor_art_director`; o conteúdo
   histórico citado em `~/MEMORY.md` (pipeline aprovado, estudo de
   perspectiva) foi reconstruído via `docs/art/*`, memória e relatórios,
   não lido nos arquivos originais.
2. A fala literal que originou "morte SAO ~1s" e "drops com sprite+
   moldura" não foi localizada em `~/memory/2026-12-18.md`; a evidência
   é `~/MEMORY.md`, commit `ee4caaa` e `docs/art/04/07` — origem marcada
   E/I, não E puro.
3. "B Pro preferencial" e "primitivas rejeitadas como final" vêm do
   briefing da Frente A do Pipeline 2.0 (mais recente que o relatório
   1.0, que recomendava C); não há ainda registro disso em `AGENTS.md`/
   `ART_DIRECTION.md` — registrar na integração para não virar regra oral.
4. Página central do Notion não foi lida nesta frente; ESTADO-ATUAL/
   BACKLOG declaram pendências de Notion por lote.
5. Relatórios individuais das rodadas 1–500 e capturas foram amostrados
   via ESTADO-ATUAL/BACKLOG/git log, não lidos um a um; requisitos finos
   de lote podem existir só neles.
6. Contagens de código (quests, ícones, itens) são inventário de leitura,
   não auditoria exaustiva; `ICO_PATHS`/catálogos de itens não foram
   enumerados item a item.
7. Nenhum playtest novo foi feito nesta frente: tudo que depende do
   aparelho segue PARTIAL/DECISÃO.
