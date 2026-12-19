# VISUAL_IDENTITY.md — Fichas de identidade visual (Art Pipeline 3.0, V01)

> Frente pesquisa+identidade, 2026-12-18, branch `aldenor-ui-system`
> (base `803c760`). Só documentação: sem push/merge/staging, sem
> mudança de padrão/código/save/Core/balanceamento.
> Precedência: decisão do Christyan > `AGENTS.md` >
> `ART_DIRECTION.md` > este arquivo (fichas) > `docs/art/01–13` >
> `docs/handoff/DESIGN.md` (interface) > skills. Pesquisa que
> sustenta a técnica: [`13-remaster-pesquisa.md`](13-remaster-pesquisa.md).
> Veredito máximo **PARTIAL** até playtest do Christyan no aparelho.

## Diretriz-mestra (vale para as 24 seções)

Fantasia medieval quente e gasta: **carvão suave, bronze e marfim**
(análogo quente 30–45°, temperatura como hierarquia, 60-30-10),
grade lógica **16×16**, arte maior = mais tiles (nunca 32-bit,
rejeitado 2026-12-17), mundo 3/4 top-down projeção paralela, batalha
palco frontal um ponto comprimido, **uma luz** (mundo NW→sombra SE;
horário muda o mapa inteiro), paletas fechadas em
`assets/palettes/` (mestra + 7 biomas + funcional/VFX), saturação
≤5% da tela e acento ≤3%, marfim vivo só no foco/texto, contorno
seletivo quente (ator > prop > cenário), sombra com hue-shift sem
preto puro, todo estado com surgimento/reação/fim, legibilidade
390×844 > identidade > deleite. Proibidos em qualquer superfície:
azul-marinho/ardósia como fundo, ciano arcade, branco/preto puros,
gradiente fotográfico, mixel, AA externo, pillow, banding, speckle.

**Como ler cada ficha** — campos fixos, nesta ordem:
**Ref** referência interna (o que já existe/aprovado) ·
**Silhueta** preto sólido em tamanho real identifica ·
**Proporções** desenho máximo/pegada (`01`) ·
**Paleta** ramp fechada, sem hex solto ·
**Materiais** gesto mínimo por material (`02`, pesquisa §6) ·
**Obrigatórios** sem isto não entra ·
**Evoluir** o que a 3.0 melhora sobre o estado atual ·
**Permanecer** decisão/aprovado que não se reabre ·
**Problemas** defeitos nomeados no estado atual (relatórios 08–22) ·
**Tratamento** como produzir/tratar (código/editor/licença/IA
tratada, gate `07`) · **Rejeição** reprova sem discussão.
Produção segue o pipeline `07` (thumbnail → cinza → ramp → bancada
2–3 passadas → slice real → captura integral uma por vez → QA
binário por outro olho). Quem produz não aprova o próprio visual.

---

## 1. Kael (herói)

- **Ref:** sprite atual 16×16 por código + raster pro etapa 8;
  personalização 6 cabelos×8 cores, 6 peles, 4 olhos, 4 trajes×6
  cores, faixa/capa; logo selo forjado r12 como tom.
- **Silhueta:** jovem de Pedraverde, cabelo/faixa legível, espada
  como diagonal curta; em preto sólido ≠ NPC aldeão e ≠ parceiro
  coop (losango bronze aos pés do parceiro, etapa 8).
- **Proporções:** desenho final 16×24 (cabeça 7–8px, tronco ~7,
  pernas ~8; ~2,5 cabeças), pegada 1×1, âncora pés/centro; arma em
  repouso ≤ altura do corpo; retrato 48×48 mesma silhueta.
- **Paleta:** traje na rampa do jogador sobre mestra carvão/bronze/
  marfim; pele/cabelo das rampas fechadas de personalização; acento
  bronze da faixa/guarda, nunca ciano.
- **Materiais:** tecido fosco (dobra = 1 linha), couro sem brilho,
  lâmina de aço com fio de luz NW + gema pequena na guarda.
- **Obrigatórios:** rosto por fenda/sombra de cabelo (olho 1×2 ou
  fenda), sombra de contato+projetada por horário, 3 direções
  (frente/costas/lado espelhado), poses andar/idle/ataque/defesa/
  cast/caído com membros articulando.
- **Evoluir:** sair do 16×16 compacto p/ 16×24 desenhado (não
  esticado); retrato 48×48 desenhado, não sprite ampliado (resíduo
  etapa 8); cabelo e manto de mesma família separados por valor.
- **Permanecer:** personalização completa e contrato `pubEquip`;
  equipamento veste sem apagar (gate `04`); morte SAO ~1s.
- **Problemas:** set mítico/Lua virava mancha rosa/branco-ciano com
  aura-véu (corrigido em rampa na etapa 8, vigiar regressão);
  contorno integral engrossava em batalha.
- **Tratamento:** redesenho por cluster sobre o modelo, sel-out
  E/S, luz NW por borda de cluster; provar com set mais raro
  equipado em 390×844 antes de aprovar qualquer peça.
- **Rejeição:** rosto/silhueta/arma ilegíveis equipado; olho redondo
  cartoon; aura > área do corpo; deriva de altura vs NPCs.

## 2. Classe — Cavaleiro

- **Ref:** `CLASSES` (`src/game/02-…`): aguenta golpes, pouco MP,
  espada; pose idle própria (etapa 8).
- **Silhueta:** ombros largos, escudo como massa retangular lateral,
  elmo/tiara curta; o mais "quadrado" das 5 classes.
- **Proporções:** 16×24, escudo transborda lateral sem colidir;
  hierarquia batalha player < elite < chefe intacta.
- **Paleta:** aço gasto + bronze de guarda + tecido do traje;
  raridade só em filete/gema, corpo não pinta de raridade.
- **Materiais:** metal 1 highlight curto, couro fosco, madeira do
  escudo com veio raro se houver.
- **Obrigatórios:** escudo legível em frente/lado/costas e na pose
  de defesa (barreira azul VFX surge/reage/desfaz, `06`).
- **Evoluir:** arma de classe na cerimônia/idle (hoje captura mostra
  espada equipada padrão nas 5 — registrado etapa 8).
- **Permanecer:** pose idle distinta; equipamento por overlay segue
  pose e luz canônica.
- **Problemas:** escudo da criação era azul órfão igual p/ todo
  traje (corrigido etapa 8: cor do traje + luz NW).
- **Tratamento:** overlay por slot provado nas 3 direções + ataque.
- **Rejeição:** escudo azul genérico; glint em cruz cartoon;
  armadura que apaga rosto.

## 3. Classe — Patrulheiro

- **Ref:** crítico alto, arco perde alcance engajado; armas arco/
  adaga.
- **Silhueta:** arco como curva vertical fina ao lado do corpo,
  capuz pontudo, postura leve/inclinada; o mais "diagonal".
- **Proporções:** 16×24; arco ≤ altura do corpo em repouso, flecha
  só na pose de tiro (VFX/pose, não sprite maior permanente).
- **Paleta:** verdes-musgo dessaturados de Pedraverde + couro;
  acento bronze mínimo (fivela/ponta).
- **Materiais:** madeira do arco com 1 veio, corda 1px marfim
  gasto, tecido fosco.
- **Obrigatórios:** curva do arco lê em preto sólido sem virar
  "vara"; aljava como massa curta nas costas (costas ≠ frente).
- **Evoluir:** idle com arco baixo e mão na corda; tiro com
  antecipação curta e retorno.
- **Permanecer:** leitura leve vs Cavaleiro quadrado.
- **Problemas:** classe hoje se distingue mais por pose que por
  arma (etapa 8); risco de fundir com Ladino (ambos leves).
- **Tratamento:** diferenciar por massa (arco vertical × adaga
  baixa) antes de cor.
- **Rejeição:** arco simétrico de brinquedo; verde saturado de
  floresta genérica; capuz igual ao do Mago.

## 4. Classe — Mago

- **Ref:** alto poder mágico, pouca defesa; cajado.
- **Silhueta:** manto triangular até os pés, cajado vertical com
  topo (gema/cristal pequeno), chapéu/capuz alto; o mais "cone".
- **Proporções:** 16×24, manto esconde pernas sem virar bloco —
  barra com quebra de valor e pé aparecendo no andar.
- **Paleta:** violeta-cinza dessaturado (parentesco Cripta) ou cor
  do traje; gema é o único ponto saturado, ≤ área de 2×2.
- **Materiais:** tecido pesado fosco, madeira do cajado, cristal
  núcleo claro + halo VFX orçado.
- **Obrigatórios:** cast com surgimento/reação/fim; MP lê na UI,
  não em aura permanente sobre o sprite.
- **Evoluir:** topo do cajado com forma própria (losango da lâmina
  em miniatura é permitido — motivo único do DESIGN.md).
- **Permanecer:** fragilidade visual (menos massa que Cavaleiro).
- **Problemas:** cabelo longo roxo fundia com manto violeta
  (etapa 8: separado por sombra de cluster, não por paleta nova).
- **Tratamento:** separar cabelo/manto por valor (cinza primeiro),
  depois matiz dentro da rampa.
- **Rejeição:** chapéu de mago cartoon com estrela; roxo arcade;
  aura neon permanente (aura do set é decisão dele, contida).

## 5. Classe — Ladino

- **Ref:** ATK alto, DEF baixa; adaga; ritmo rápido/leve.
- **Silhueta:** corpo estreito, capuz baixo, adaga curta apontando
  p/ baixo/trás, capa/faixa assimétrica; o mais "fino".
- **Proporções:** 16×24 com ombros estreitos; adaga ≤ antebraço em
  repouso.
- **Paleta:** carvão quente + couro escuro + 1 acento (faixa);
  nunca preto puro como "furtivo".
- **Materiais:** couro fosco, metal só no fio da adaga.
- **Obrigatórios:** idle rápido ≠ animação mais rápida que o mundo
  (cadência coerente, `04`); crítico lê por número/movimento.
- **Evoluir:** pose de ataque com arco curto e retorno seco.
- **Permanecer:** distinção do Patrulheiro por massa/arma.
- **Problemas:** risco de virar "NPC escuro" sem leitura de classe.
- **Tratamento:** silhueta primeiro em preto sólido lado a lado com
  as outras 4 classes (folha de contato de família).
- **Rejeição:** ninja/oriental importado (identidade do pack B não
  entra — decisão Signature); máscara que apaga o rosto.

## 6. Classe — Clérigo

- **Ref:** cura, menos dano físico; maça.
- **Silhueta:** manto claro de barra reta, maça curta com cabeça
  maciça, estola/faixa vertical no peito; o mais "vertical claro".
- **Proporções:** 16×24; cabeça da maça é massa, não espeto.
- **Paleta:** marfim gasto + bronze (parentesco mestra); cura verde
  dessaturado é funcional/VFX, não cor do corpo.
- **Materiais:** tecido claro com sombra âmbar (nunca branco puro),
  bronze gasto na maça.
- **Obrigatórios:** cura com VFX ascendente cor+forma (semântica
  `functional-vfx.json`); marfim do corpo não compete com foco da
  tela (valor abaixo do marfim vivo de texto/foco).
- **Evoluir:** símbolo único = losango; nenhum segundo motivo
  decorativo sem decisão do Christyan (DESIGN.md §1.2).
- **Permanecer:** leitura de suporte sem virar "mago branco".
- **Problemas:** marfim em área grande achata e rouba foco se
  saturação/valor não forem orçados.
- **Tratamento:** provar em cinza contra Kael e Mago: três cones
  distintos (manto triangular × barra reta × traje curto).
- **Rejeição:** branco puro; halo permanente; cruz genérica
  importada como motivo.

## 7. NPCs nomeados (12) e aldeões

- **Ref:** 12 NPCs com silhueta própria no mapa; retratos próprios
  etapa 8 (lanterna da Maren, véu da Lúcia, gorro/bengala do Ivo,
  capacete do Brann, capuz/cajado da Sibila, viola da Violeta;
  Eldrin e Lia com casas/tinta históricas próprias).
- **Silhueta:** cada nomeado = 1 objeto/postura assinatura (chapéu,
  bengala, avental, lanterna, viola); aldeão comum é família
  discreta que não compete com nomeado nem com Kael.
- **Proporções:** 16×24 final (legado 16×16 compacto aceito até
  redesenho; misturar alturas na mesma família reprova, `01`);
  retrato 48×48 mesma silhueta de cabelo/roupa.
- **Paleta:** rampa do bioma onde vive + 1 cor-assinatura contida;
  Eldrin/Lia mantêm cores históricas (roxo/vermelho de telhado e
  traje) dessaturadas p/ conviver com o carvão.
- **Materiais:** tecido/couro foscos; objeto assinatura com gesto
  do material (metal da lanterna, madeira da viola).
- **Obrigatórios:** sombra projetada por horário; retrato próprio
  (nunca reuso de VILLAGER/herói — defeito corrigido etapa 8);
  função/morador legível antes da placa.
- **Evoluir:** retrato desenhado 48×48; idle de ofício (forjar,
  varrer, tocar) com membro articulando, barato e com teto.
- **Permanecer:** nomeados não são recolor do mesmo corpo; quest
  interface anterior mantida (decisão dele).
- **Problemas:** retratos genéricos históricos (Maren/Tomas/Lúcia/
  Sibila/Violeta/Criança/Ivo/Brann) — fechados na etapa 8, vigiar
  NPC novo nascendo genérico.
- **Tratamento:** ficha curta por NPC novo (assinatura, ramp,
  retrato) antes de entrar no mapa; folha de contato da família.
- **Rejeição:** NPC novo sem assinatura; retrato de outra pessoa;
  aldeão mais saturado que o herói.

## 8. Malachar (dragão, chefe final)

- **Ref:** chefe 3×2 alvo (`01`: legado 32×20, redesenho 48×32);
  retrato próprio etapa 8; login **sem dragão** por decisão dele.
- **Silhueta:** massa alada assimétrica, pescoço/chifres como
  assinatura; em preto sólido lê dragão, nunca borboleta (resíduo
  nomeado da validação: "Malachar ainda lê borboleta").
- **Proporções:** 48×32 desenho, pegada declarada, base/centro;
  maior que player/elite sempre; arena sem corte à esquerda.
- **Paleta:** carvão quente + bronze gasto nas escamas duras +
  acento carmesim contido (parentesco Lua Sangrenta), saturação
  orçada mesmo sendo chefe.
- **Materiais:** escama = cluster grande com terminator, membrana
  de asa fosca com veia rara, osso dos chifres sombreado âmbar.
- **Obrigatórios:** ataque com animação completa antes de qualquer
  card; intenção cor+forma sobre a cabeça sem apagar nome/vida;
  sombra de contato que ancora a massa no palco.
- **Evoluir:** redesenho 48×32 desenhado (não raster sobre legado);
  asa com pose de abertura/fecho articulada, não balanço inteiro.
- **Permanecer:** fora do login; nome/vida/intenção aprovados.
- **Problemas:** simetria de borboleta do modelo; dente cartoon e
  olho redondo já rejeitados (login); arena inferior vazia.
- **Tratamento:** thumbnail de silhueta aprovada antes de cor;
  provar nos 4 horários de arena e em cinza.
- **Rejeição:** simetria espelhada perfeita; olho redondo; branco
  puro em dente; chefe menor/igual ao player.

## 9. Rei Esqueleto (chefe da Cripta)

- **Ref:** chefe nomeado; retrato próprio etapa 8; Cripta Sombria
  (`03`): violeta-cinza frio, osso marfim, acento âmbar de vela.
- **Silhueta:** coroa quebrada + manto rasgado + espada longa baixa;
  postura de rei morto, não esqueleto comum ampliado.
- **Proporções:** elite/chefe 32×32 a 48×32, pegada 2×1–3×2;
  coroa transborda p/ norte sem colidir.
- **Paleta:** rampa `cripta-sombria`; osso quente sombreado, manto
  violeta-cinza, bronze gasto da coroa — sem amarelo cartoon.
- **Materiais:** osso âmbar fosco, tecido podre com barra irregular,
  metal gasto.
- **Obrigatórios:** anatomia interna legível (costelas/crânio por
  cluster de sombra, não bloco creme); tapete da Cripta até o boss
  permanece (componente histórico, gate de olho).
- **Evoluir:** redesenho com detalhe interno — raster não inventa
  anatomia (resíduo etapa 8: "ainda lê bloco creme").
- **Permanecer:** selo de elite em losangos bronze (não coroa
  amarela cartoon, corrigido etapa 8).
- **Problemas:** bloco creme chapado; esqueleto comum idêntico em
  escala menor confunde família.
- **Tratamento:** desenhar crânio/costelas em cluster 2–4px, provar
  em cinza contra esqueleto comum e contra Malachar.
- **Rejeição:** caveira cartoon; branco puro; coroa dourada viva
  competindo com foco.

## 10. Harpia Rainha (chefe)

- **Ref:** chefe nomeada; etapa 8 registra massa roxa com coroa
  fundida como resíduo.
- **Silhueta:** asas como duas massas laterais assimétricas, garras
  baixas, coroa/crista separada da cabeça por valor; lê ave de
  rapina + realeza, não "mulher roxa com asas coladas".
- **Proporções:** 32×32 a 48×32; envergadura transborda lateral,
  pegada declarada menor que o desenho.
- **Paleta:** violeta dessaturado + pena escura carvão + acento
  bronze/carmesim contido na crista; roxo não é saturação de chão.
- **Materiais:** pena = cluster em leque com terminator, garra osso
  sombreado, tecido mínimo fosco.
- **Obrigatórios:** asa articula (abrir/fechar) na pose de ataque;
  sombra projetada acompanha altura aparente no palco.
- **Evoluir:** separar coroa/cabeça/asas por valor antes de matiz;
  pena com 2 tons, não textura.
- **Permanecer:** intenção cor+forma e nome/vida sobre a cabeça.
- **Problemas:** massa roxa única, coroa fundida (etapa 8).
- **Tratamento:** thumbnail preto sólido: se não lê harpia sem cor,
  volta — cor não salva silhueta.
- **Rejeição:** roxo arcade; simetria de borboleta; detalhe de pena
  em speckle.

## 11. Forjador Cego (chefe das Minas)

- **Ref:** chefe nomeado; Minas de Brasa (`03`): basalto quente,
  brasa ≤3% como única saturação alta.
- **Silhueta:** tronco massivo inclinado sobre bigorna/martelo,
  venda nos olhos como faixa clara única, avental de couro;
  o mais "bloco humano" dos chefes.
- **Proporções:** 32×32 a 48×32; martelo transborda, pegada
  declarada; maior que player, massa > altura.
- **Paleta:** rampa `minas-de-brasa`; pele quente escurecida pelo
  calor, couro marrom, brasa só em fissura/metal quente pontual.
- **Materiais:** couro grosso fosco, metal com highlight curto e
  ponto de brasa, pedra basalto do cenário sem competir.
- **Obrigatórios:** cegueira lê sem texto (venda + postura de
  escuta/forja); faísca VFX com surgimento/reação/fim no golpe.
- **Evoluir:** idle de forja com braço articulando (não balanço
  inteiro); martelo com peso (antecipação lenta, queda seca).
- **Permanecer:** brasa orçada; caverna não vira laranja inteira.
- **Problemas:** risco de ler "ferreiro NPC grande" sem assinatura
  de chefe; laranja vazando p/ cenário.
- **Tratamento:** provar em cinza contra NPC ferreiro e contra
  Golem; saturação medida na captura de arena.
- **Rejeição:** olhos visíveis brilhantes; lava como chão; avental
  igual ao de NPC comum sem escala/postura distintas.

## 12. Golem de Sangue e chefes de evento

- **Ref:** chefe nomeado (etapa 8 inventário); Lua Sangrenta e
  elites Lua como contexto de evento.
- **Silhueta:** massa monolítica rachada, núcleo visível no peito,
  braços desproporcionais; lê construído, não criatura.
- **Proporções:** 32×32 a 48×32; núcleo é o ponto mais claro/
  saturado do sprite — e só dele, não da tela inteira.
- **Paleta:** pedra escura quente + carmesim profundo no núcleo/
  fissuras (acento ≤3% da tela), bronze só se houver ferragem.
- **Materiais:** pedra com junta/rachadura 1px, núcleo cristal/
  brasa com halo VFX contido e pulso que respeita reduzir flashes.
- **Obrigatórios:** fissura acende/apaga com estado (surgimento/
  reação/fim); morte completa antes do card, drop com sprite +
  moldura de raridade.
- **Evoluir:** rachadura como cluster desenhado, não linha aleatória
  de speckle; núcleo com forma (losango) em vez de círculo genérico.
- **Permanecer:** selo de elite losangos bronze; marcador de
  encontro losango carmesim no mapa (etapa 8).
- **Problemas:** risco de "pedra vermelha" sem leitura de golem;
  pulso virando strobo.
- **Tratamento:** valor primeiro: massa escura, núcleo claro,
  cenário atrás perde contraste.
- **Rejeição:** vermelho saturado em área grande; círculo amarelo
  genérico; flash sem interruptor de acessibilidade.

## 13. Famílias de inimigos comuns, elites e tier 2

- **Ref:** comuns/elites Lua/tier2 (etapa 8); bestiário usa mesmo
  raster/fundo; slime achatado registrado como resíduo.
- **Silhueta:** família lê em preto sólido (slime, esqueleto, fera,
  cultista…); elite = mesma família + selo losango + 1 traço de
  massa, não só recolor; tier2 = silhueta nova, não comum maior.
- **Proporções:** pequeno 16×16, médio 32×24, elite 32×32 (`01`);
  pequeno < player < elite < chefe sempre.
- **Paleta:** rampa do bioma de origem; elite ganha acento contido
  (bronze/carmesim), corpo não pinta inteiro de raridade.
- **Materiais:** por família (gosma translúcida contida, osso
  âmbar, pelo fosco em massa, tecido de cultista).
- **Obrigatórios:** distingue do cenário em cinza; intenção
  abreviada cor+forma acima, buffs/debuffs abaixo, nome/vida
  preservados (aprovado, manter); sombra de contato.
- **Evoluir:** slime com volume (cluster de luz NW + base em
  sombra), esqueleto com anatomia mínima; poses de ataque por
  família com membro/arma articulando.
- **Permanecer:** sem círculo amarelo, sem botão "pular animação",
  morte SAO e drop com moldura.
- **Problemas:** bloco creme/roxo chapado em esqueleto/harpia
  (etapa 8); mob fundindo com fundo do bioma em horário noturno.
- **Tratamento:** folha de contato da família em cinza + cor, nos
  4 horários de arena do bioma.
- **Rejeição:** recolor como "elite"; mob mais saturado que o
  player; animação em cadência alienígena ao mundo.

## 14. Construções de moradia (casas de Pedraverde e afins)

- **Ref:** casa comum 3×2 pegada, desenho 48×48 (`01`); B Pro
  melhorada etapa 10/`10`: enxaimel, tinta de telhado por casa
  (Lia vermelho, Eldrin roxo históricos), fundação de pedra,
  batente/soleira, janela com caixilho acesa do entardecer à Lua,
  chaminé de pedra com fumaça, estandarte, floreira/hera, lanterna.
- **Silhueta:** telhado duas águas cumeeira horizontal, água sul
  maior/clara; casa é landmark, não carimbo — variar telhado,
  anexo e prop de vida sem poluir a rota.
- **Proporções:** pegada 3×2, transbordo só p/ norte; porta/janela
  na face sul; parede norte topo achatado ~4px/tile de fundo.
- **Paleta:** rampa `pedraverde` architecture; terracota separada
  de madeira/tronco/cerâmica (colapso B `08` não se repete).
- **Materiais:** reboco fosco + viga madeira, telha com sombra sob
  fileira, pedra de fundação com junta variada, vidro emissivo
  raro à noite.
- **Obrigatórios:** função e morador antes da placa; sombra de
  contato sob beiral e na base; fumaça com ciclo VFX; colisão
  declarada junto do objeto.
- **Evoluir:** interior/cena quando houver (etapa 6: interior é
  painel sem cena hoje — declarar, não fingir); variação por casa
  sem virar catálogo de packs.
- **Permanecer:** B Pro melhorada como base aprovada; padrão do
  jogo só muda com avaliação do Christyan.
- **Problemas:** gambrel dominante e parede quase sumindo no B
  bruto; casas idênticas (rejeição 1ª passada `10`); chaminé
  flutuando já corrigida — vigiar.
- **Tratamento:** composição modular de componentes adaptados/
  ilustração pixel a pixel/IA tratada; primitiva geométrica não é
  arte final de casa (ART_DIRECTION 2.0).
- **Rejeição:** fachada frontal sobre chão top-down; porta buraco
  escuro sem batente; telhado massa única sem fileira.

## 15. Construções de função e landmarks (forja, loja, farol, fortaleza, festival)

- **Ref:** barraca/forja com placa e brasa (`10`); Farol Partido
  torre marfim rachada (etapa 2); Fortaleza Negra faixa norte da
  vila (etapa 5); Festival da Maré cordas/bandeirolas/barracas
  (etapa 10).
- **Silhueta:** cada função = forma única (chaminé+brasa forja,
  toldo+balcão loja, torre vertical única farol, muro com portão
  fortaleza); landmark é o foco da tela, resto quieto.
- **Proporções:** estrutura grande declarada no mapa, múltiplo de
  16, transbordo norte; farol é o único vertical dominante do bioma.
- **Paleta:** rampa do bioma + acento da função (brasa, lâmpada
  bronze) ≤3%; farol marfim gasto, nunca listrado vermelho/branco.
- **Materiais:** pedra rachada, madeira de naufrágio cinza-marrom,
  lona marfim rasgada, ferro de lanterna/grade.
- **Obrigatórios:** escada/porta/ponte legíveis como rota (etapa 2:
  escada com espelho/corrimão, porta com arco/ferragem/luz);
  bandeirola pendurada em corda com balanço, não retângulo flutuante.
- **Evoluir:** feixe do farol varrendo quando aceso (VFX com teto);
  festival com vida (barraca, corda, maré legível) sem virar ruído.
- **Permanecer:** componentes existentes inventariados antes/depois
  (gate de olho); layout lógico/colisão intocados por arte.
- **Problemas:** bandeirolas eram 24 retângulos 4×5 flutuando
  (etapa 10 antes); farol listrado e fundo fora do mapa já
  corrigidos na validação — regressão reprova.
- **Tratamento:** inventário componente a componente da baseline
  antes de redesenhar; captura integral do landmark em 4 horários.
- **Rejeição:** landmark competindo com segundo foco; placa
  explicando o que a forma devia dizer; componente sumido sem
  decisão registrada.

## 16. Vegetação

- **Ref:** copa redonda de carvalho Pedraverde, arbusto torto pelo
  vento na Costa, fungo pálido na Galeria (`03`); B: copa blob
  massa aprovada, não redesenhada (`10`).
- **Silhueta:** árvore 32×48 desenho, tronco 1×1 pegada; copa como
  massa com topo claro NW e base em sombra; variar silhueta/
  espelhar/agrupar em clareira-dossel, nunca carimbo em grade.
- **Proporções:** copa transborda norte/lados sem esconder porta/
  caminho/ator ao sul; arbusto prop 16×20; flor acento ≤1%.
- **Paleta:** verde-musgo dessaturado (rampa `ground`/vegetação do
  bioma); folha clara NW é luz da mesma rampa, não verde novo.
- **Materiais:** massa primeiro, detalhe depois: 3–5 folhas claras
  no topo NW; tronco marrom separado do terracota da telha.
- **Obrigatórios:** sombra de copa no chão + contato do tronco;
  folha caindo/pólen/vaga-lume por horário com teto (etapa `10`);
  Y-sort pelo pé.
- **Evoluir:** copa com cluster interno (2–3 massas de valor) sem
  speckle; pinheiro lê pinheiro (B pine-01 virava arbusto, `08`).
- **Permanecer:** profundidade = sombra/detalhe mínimo/diferença
  sutil de tom — nunca quadriculação nem remover componente.
- **Problemas:** copas blob e árvores idênticas em grade ocupando
  metade da tela (baseline rejeitada); tronco gigante 32×64 do B.
- **Tratamento:** variantes mudando centro/cluster, bordas de
  emenda intactas; provar em área grande (repetição aparece lá).
- **Rejeição:** xadrez de dois verdes; flor saturada em massa;
  árvore frontal carimbada sobre chão top-down.

## 17. Terrenos e transições

- **Ref:** caminho de terra Pedraverde, areia Costa, pedra Cripta/
  Fortaleza, basalto Minas, tábua Galeria; autotile/blob 47
  previsto em `02`; pesquisa §7 (Tiled terrain).
- **Silhueta:** terreno lê por massa e borda orgânica; chão
  distinguível de parede de relance (cobrança dele, validação).
- **Proporções:** tile 16×16 exato, nunca trimado; variante muda só
  o centro, bordas 1–2px intactas p/ emenda.
- **Paleta:** rampas `ground`/`path` do bioma, 60% dominante da
  cena; variação de valor em mancha macro que atravessa tiles.
- **Materiais:** terra batida com desgaste, pedra com rachadura,
  areia úmida junto à água, tábua com prego/corda (etapa 2).
- **Obrigatórios:** conjunto de transição declarado por par
  (corner/edge 16 ou blob 47), folha 3×3 com diagonal provada;
  penhasco com face sul + sombra; rota legível sem HUD.
- **Evoluir:** sair da camada de véu sobre modelo p/ conjunto de
  peças desenhado por bioma onde a migração ainda é código
  (resíduo: só 1 pack Pro real de Pedraverde).
- **Permanecer:** layout lógico, colisão e posições intocados;
  profundidade sutil sem quadricular.
- **Problemas:** quadriculação de tile, poça quadrada, mancha macro
  retangular, véu de piso/parede — todos já reprovaram e foram
  corrigidos nas etapas 1–10; regressão é bug.
- **Tratamento:** pensar em terrenos (brush escolhe canto/borda),
  par sem transição direta passa por intermediário; emenda testada
  em área grande, não em tile isolado.
- **Rejeição:** faixa chapada de caminho; junta de pedra virando
  grade; transição retângulo de tom; speckle de chão (singleton
  alto, `08` chão C 7,9%).

## 18. Água e fluidos (lago, mar, galeria, lava pontual)

- **Ref:** lago etapa 1 (superfície contínua, margem orgânica),
  mar Costa etapa 2 (poça de maré sem moldura branca, areia
  úmida), Galeria etapa 4 (trilho submerso, passarela), brasa/
  lava pontual Minas.
- **Silhueta:** margem irregular dos dois lados da borda; círculo
  no chão é elipse ~2:1 (poço/fogueira/anel, `01`).
- **Proporções:** profundidade rasa/fundo por vizinhança com véu
  irregular que atravessa tiles — sem degrau quadrado por tile.
- **Paleta:** rampa `fluid` do bioma; mar verde-azulado gasto,
  galeria verde-profundo, nunca ciano piscina/tropical saturado.
- **Materiais:** superfície com 2–3 brilhos horizontais animados,
  espuma/areia molhada 1px só na margem (crescente, não quadro),
  reflexo = silhueta escura simplificada.
- **Obrigatórios:** movimento sempre (VFX surgimento/reação/fim:
  onda, gota com anel, espuma); água parada reprova; reduzir
  movimento cobre sem apagar leitura de margem.
- **Evoluir:** reflexo tremulando de landmark/emissivo próximo;
  contato com prop (barco, passarela, escoramento caído).
- **Permanecer:** maré legível do festival (etapa 10); lava é
  acento pontual ≤3%, nunca chão comum.
- **Problemas:** água do lago caía no baseline (sem frame pro);
  espuma nos 4 lados virava moldura; centro do mar em quadrado —
  corrigidos etapas 1–2, vigiar.
- **Tratamento:** sistema, não textura (pesquisa §3): base única +
  margem + brilho + reflexo, provado nos 4 horários.
- **Rejeição:** moldura branca de poça; espelho fotográfico; água
  transparente de piscina; fungo neon na galeria.

## 19. Interface e HUD

- **Ref:** `docs/handoff/DESIGN.md` manda; esta ficha só fixa arte:
  placa carvão, filete bronze, texto marfim, losango da lâmina
  (motivo único, 6/8/12px), peso em 3 níveis, 5 abas sem rolagem.
- **Silhueta:** HUD é instrumento: mundo ≥75% da tela em exploração;
  placa HP/MP topo-esquerda, menu/mapa topo-direita, objetivo em
  pílula única com losango; joystick carvão translúcido miolo
  bronze (padrão baixo-esquerda; "Modo uma mão" é acessibilidade).
- **Proporções:** toque ≥48px, primário ≥52px, raio só 10/999/8
  (+16 boca da sheet), grade 4px, captura 390×844 é o gate.
- **Paleta:** tokens DESIGN.md (carvão 70–85% da UI, bronze vivo
  ≤~5%, marfim texto); funcional dessaturado e nunca único canal;
  banner/toast nunca é o elemento mais saturado da tela.
- **Materiais:** carvão fosco sem gradiente azul, bronze com
  gradiente curto vivo→gasto só em ação, marfim gravado; sombra
  curta dura p/ baixo, blur grande proibido.
- **Obrigatórios:** estados universais (repouso/pressionado/solto/
  selecionado losango/desabilitado com motivo/foco anel bronze);
  tipografia por papéis (Cinzel gravura, Alegreya Sans leitura,
  Cormorant voz); número tabular; valor solto no CSS é defeito.
- **Evoluir:** menos dropdown/scroll, mais abas, nada que o jogador
  não precise (playtest dele); desktop com moldura intencional,
  nunca vazio azul-marinho com HUD flutuando.
- **Permanecer:** quest interface anterior byte-idêntica por ordem
  dele, fora de varreduras; intenção/nome/vida em batalha.
- **Problemas:** histórico — 9 abas rolando, 4 ouros, ícone Lucide
  brigando com pixel, azul órfão atrás de sprite/slot, banner
  ciano "JORNADA RETOMADA" (anti-exemplos DESIGN.md/`02`).
- **Tratamento:** componente consome token semântico; tela nova se
  compara à golden screen lado a lado; captura integral olhada.
- **Rejeição:** segundo motivo decorativo sem decisão dele; ícone
  sozinho em ação importante; texto <12px ou leitura <14px em 390px.

## 20. Ícones, retratos e equipamento (arte dentro da UI)

- **Ref:** `05` + etapa 8/9; drop com sprite + moldura de raridade;
  selo forjado r12 como padrão de um elemento memorável.
- **Silhueta:** ícone glifo pixel 16×16 traço 2px cantos retos, lê
  em preto sólido a 16px reais; retrato 48×48 rosto no terço
  superior, mesma silhueta do sprite; equipamento veste sem apagar.
- **Proporções:** ícone escala inteira; slot vazio silhueta carvão
  claro 40% (nunca azul); aura de raridade ≤ área do corpo.
- **Paleta:** marfim sobre carvão ou carvão sobre bronze, luz NW;
  raridade por filete + losango + nome, gema mantém cor viva e o
  corpo do item é material (bronze gasto/carvão), não cor de tier.
- **Materiais:** metal/couro/tecido/osso pelo gesto mínimo (§6 da
  pesquisa); lâmina de aço com fio NW.
- **Obrigatórios:** conjunto de ícones prova em folha lado a lado
  (mesmo traço/peso/luz); overlay de equipamento provado nas 3
  direções + pose de ataque; fundo de retrato carvão DESIGN.md.
- **Evoluir:** retrato desenhado 48×48 (hoje sprite ampliado);
  ícones únicos por item importante sem deriva de estilo.
- **Permanecer:** nomes finais do set da Lua são decisão aberta
  dele — arte não antecipa nome/ícone definitivo; `pubEquip`
  serializável intacto.
- **Problemas:** set mítico mancha rosa, anel cartoon, aura-véu
  (etapa 8 corrigiu rampa; regressão reprova); ícone "mais bonito"
  que os irmãos é deriva.
- **Tratamento:** quantizar p/ paleta fechada, limpar borda/alpha,
  provar leitura 1× no celular e zoom 8× na bancada (`07`).
- **Rejeição:** ícone linha fina Lucide; retrato de outra pessoa;
  lendário holofote; fundo azul órfão.

## 21. Biomas de superfície (Pedraverde, Costa do Naufrágio, Farol Partido)

- **Ref:** `03` fichas 1/3/6; etapas 1–2 e 10 (festival/maré);
  teste: captura sem HUD/nome/minimapa diz onde está.
- **Silhueta:** Pedraverde casas terracota + copa redonda + praça/
  poço; Costa casco quebrado/mastro/rocha/vela marfim rasgada;
  Farol torre rachada vertical única + penhasco em degraus.
- **Proporções:** landmark um por tela; arena do bioma palco
  frontal com silhueta-assinatura em dois planos, cenário atrás
  do HP, sem vazio no meio.
- **Paleta:** Pedraverde verde-musgo + terracota, acento bronze;
  Costa areia pálida + mar gasto + madeira cinza-marrom, acento
  coral raro; Farol cinza-quente + marfim gasto + mar ardósia-
  esverdeado dessaturado, acento bronze da lâmpada. 60-30-10,
  acento ≤3% em todos.
- **Materiais:** telha/enxaimel, madeira de naufrágio, pedra de
  penhasco com cracas, lona rasgada.
- **Obrigatórios:** elemento vivo animado (folha/fumaça, espuma/
  gaivota, spray/feixe); 4 horários como tint+luz (`02`), sem
  repintar cenário 4 vezes.
- **Evoluir:** pack desenhado por bioma além de Pedraverde (hoje
  camada de código sobre modelo fora da vila); arena própria sem
  herdar bioma vizinho (farol herdava costa no baseline).
- **Permanecer:** B Pro melhorada base; festival/maré coesos com a
  vila (etapa 10); praia nunca tropical de cartão-postal.
- **Problemas:** floresta idêntica em grade, grama xadrez, vila
  cortada no spawn, farol listrado — histórico corrigido, vigiar.
- **Tratamento:** ficha `03` + esta seção antes de produzir; prova
  sem HUD em cinza e cor, 4 horários, captura integral uma por vez.
- **Rejeição:** dois biomas confundíveis em cinza e cor; céu azul
  limpo de meio-dia como identidade do farol; água ciano.

## 22. Biomas subterrâneos (Cripta, Minas, Coração, Galeria, Fortaleza)

- **Ref:** `03` fichas 2/4/5/7; etapas 3–5; Fortaleza faixa norte
  da vila com muro/portão (etapa 5).
- **Silhueta:** Cripta sarcófago/arco baixo/pilar quebrado/grade;
  Minas escoramento/trilho/vagão/veio; Coração câmara ampla +
  cristal landmark + veios de ouro convergindo; Galeria trilho
  submerso + passarela de tábua; Fortaleza muro de pedra + portão.
- **Proporções:** escuridão é valor baixo + luz pontual que fura —
  jogador sempre lê chão, parede e saída; cristal do Coração é o
  foco único, maior contraste pontual do jogo.
- **Paleta:** Cripta violeta-cinza + osso + âmbar vela; Minas
  basalto marrom-quente + brasa ≤3%; Coração quase-negro violeta
  + ouro bronze + vermelho profundo; Galeria verde-profundo +
  pedra molhada + fungo pálido ≤1%. Nunca dungeon azul-marinho.
- **Materiais:** pedra funerária, madeira de escoramento, cristal-
  ember núcleo claro + halo, tábua molhada, ferro de grade.
- **Obrigatórios:** vivo animado (chama/poeira/névoa baixa, faísca/
  brasa pulsante, pulso lento do cristal com reduzir flashes,
  gota com anel/reflexo); tapete da Cripta e componentes históricos
  inventariados e presentes.
- **Evoluir:** arena própria por bioma sem herança (coração/galeria
  herdavam arena alheia na validação); profundidade por sombra e
  tom sutil, chão×parede de relance.
- **Permanecer:** Coração ≠ Minas mais escura; cristal nunca roxo
  arcade; preto total sem leitura reprova.
- **Problemas:** manchas marrons em fornalhas, véus de piso/parede
  e água da galeria, tintura carmesim da Lua lendo noite normal no
  refúgio — corrigidos na validação/etapas, regressão é bug.
- **Tratamento:** luz pontual cacheada, emissivo raro com halo;
  provar saída/rota em captura sem HUD nos 4 horários aplicáveis.
- **Rejeição:** caveira cartoon; lava como chão; cogumelo neon;
  pântano genérico na galeria; muro tijolo chapado na fortaleza.

## 23. Arenas, horários e VFX de estado

- **Ref:** etapa 7 (10 biomas × 4 horários), `06` VFX sempre,
  intenção cor+forma e morte SAO aprovados.
- **Silhueta:** palco frontal um ponto comprimido, VP (240,150) em
  480×320, junção chão/fundo y=210, player pés ~298 mob ~202
  (`01`); fundo dois planos com assinatura do bioma, primeiro
  plano escuro nos cantos sobrepondo pés.
- **Proporções:** quem escala é o ambiente, não o sprite;
  pequeno < player < elite < chefe; cenário cobre a tela atrás
  do HP, vazio central proibido.
- **Paleta:** rampa do bioma + tint de horário (entardecer âmbar
  18%, noite azul frio 34% só tint, Lua vermelho 26% — `02`);
  funcional/VFX semântica fechada, cor + forma sempre.
- **Materiais:** chão `ground`/`path` do bioma com tapete/trilhos
  convergindo ao VP; partículas por bioma (pólen, motes, vaga-
  lume, brasa carmesim) com teto.
- **Obrigatórios:** todo estado surgimento/reação/fim (barreira
  azul de defesa é o exemplo canônico); ataque completo antes do
  card; drop sprite+moldura; pool 120 mobile/240, zero
  `shadowBlur` no quente, reduzir movimento/flashes global.
- **Evoluir:** reação por tipo de contato em todos os estados
  (físico trinca, mágico anel, projétil motes); custo medido
  FPS/sonda antes/durante/depois em VFX novo.
- **Permanecer:** intenção abreviada acima, buffs abaixo, sem
  círculo amarelo nem "pular animação"; fraco pequeno/raro,
  forte só no raro.
- **Problemas:** herói cortado à esquerda da arena, arena inferior
  vazia, rim de batalha contra a luz (corrigido etapa 8) —
  enquadramento é gate, não detalhe.
- **Tratamento:** provar na batalha real (não bancada), 4 horários,
  captura integral; VFX de referência (pixelfx) é look, efeito
  final reimplementado por código.
- **Rejeição:** partícula eterna sem fim; VFX escondendo intenção/
  HP/rosto em idle; banner mais saturado que a luta.

## 24. Gate de identidade, tratamento e rejeição (fecha as 24)

- **Ref:** `07` pipeline + checklist binário; gate de olho do
  `AGENTS.md`; métricas `08`; pesquisa §§4–10.
- **Silhueta:** preto sólido em tamanho real identifica família e
  indivíduo importante — sem isso, nenhuma cor salva a peça.
- **Proporções:** grade única 16, escala inteira, pegada/desenho/
  âncora da tabela `01`; fora da tabela só exceção registrada em
  `ART_DIRECTION.md` antes de usar.
- **Paleta:** toda cor ∈ bioma ∪ mestra ∪ funcional/VFX ou exceção
  registrada; ramp 3–5 degraus, hue-shift luz→quente sombra→
  ambiente dessaturada, saturação ≤5%/acento ≤3%.
- **Materiais:** gesto mínimo por material (pesquisa §6); colapso
  de material (tudo terracota) reprova mesmo com paleta fechada.
- **Obrigatórios:** thumbnail, cinza/squint um foco, bancada 2–3
  passadas nomeando defeitos, slice no estado real, captura
  390×844 integral uma por vez, antes/depois componente a
  componente, origem/tratamento/aprovador no manifesto, QA binário
  por olho separado, veredito PARTIAL até playtest.
- **Evoluir:** métrica de bancada registrada por lote (cores/asset,
  transição, singleton, borda escura, ΔL NW−SE) comparada ao B
  (`08`) — economia do B com luz do C.
- **Permanecer:** IA pode ser arte final tratada (redução deliberada
  p/ grade, quantização p/ paleta, limpeza borda/alpha/silhueta/
  luz, emenda 3×3, leitura 1×); origem não aprova nem reprova,
  "cara de IA" (mixel, paleta inchada, topologia falsa, deriva)
  reprova como defeito. Licenciado idem: licença por item, recolor
  obrigatório, pack inteiro nunca commitado. Primitiva geométrica
  não é arte final de casa/árvore/personagem/criatura/equipamento.
- **Problemas:** entregas aceitas por folha reduzida/relatório sem
  crítica própria já levaram quadriculação, tapete apagado e poça
  quadrada ao Christyan — é o que este gate existe p/ impedir.
- **Tratamento:** rejeição interna registrada por lote (o que caiu
  e por quê); tratamento mais caro que desenhar = descarta a
  geração; nunca imitar artista vivo nem reproduzir obra protegida.
- **Rejeição:** qualquer "não" do checklist `07`; defeito nomeado
  sem correção; peça sem rejeição registrada (não passou pela
  bancada); quem produziu aprovando o próprio visual em alto
  impacto; declarar pronto/jogável por teste verde.
