# 08 — B Pro medido → parâmetros Signature do Aldenor

> Frente B do Art Pipeline 2.0 (2026-12-18). Análise mensurável dos
> assets B (Ninja Adventure CC0, Pixel-Boy & AAA) já recortados e
> recoloridos em `assets/`, comparados às originais primitivas C
> (bancada Pillow) e à baseline em captura. Este documento **propõe
> parâmetros** para o integrador; não altera `ART_DIRECTION.md`, que
> continua a autoridade. Veredito máximo PARTIAL até o playtest.

## 0. Método e limite honesto da medição

- Fonte: `assets/manifests/assets.json` (72 assets: **40 B `pro`** +
  **32 C `hybrid-original`**), sprites individuais em
  `assets/sprites/pro|hybrid/`, atlas `pedraverde-pro` (384×128, 45
  frames) e `pedraverde-hybrid` (320×256, 72 frames), paletas
  `assets/palettes/pedraverde.json` + `aldenor-master.json`, folha de
  contato e capturas sem HUD da baseline/B/C (390×844).
- Medição: Pillow, pixel a pixel, só pixels opacos (alpha > 0).
  Luminosidade `L = 0,2126R + 0,7152G + 0,0722B` (0–1); saturação HSV;
  cluster = componente conexa 4-vizinhos da mesma cor; transição =
  fração de pares vizinhos opacos com cores diferentes; borda = pixel
  opaco adjacente a transparente ou à moldura; luz NW = `L` média do
  quadrante noroeste menos a do sudeste. Médias por asset são não
  ponderadas salvo onde se diz "ponderado por pixel".
- **Limite:** o pack bruto não está no repo (só o subconjunto
  recortado/recolorido). Logo, "100% dentro da paleta" nos dois grupos
  é tautologia do pipeline, não virtude do B. Do bruto só se conhece o
  que o manifesto registra: cores por asset antes→depois do recolor.
  Silhueta, cluster, contorno, proporção e perspectiva sobrevivem ao
  recolor e são medidos de verdade; matiz original do pack, não.

## 1. Números: B × C

| Métrica (média por asset) | B Pro (n=40) | C original (n=32) | Leitura |
|---|---:|---:|---|
| Cores por asset | **3,7** (máx. 8) | 5,9 (máx. 17) | B é econômico; C vaza cor |
| Cores distintas no conjunto | **19** | 31 | idem |
| Cor dominante (top-1) | 63% dos px | 51% | B = massa chapada legível |
| Top-2 cores | 86% | 75% | B lê em thumbnail; C detalha |
| Preenchimento do frame | 84% | 61% | B ocupa; C respira (e some) |
| Preenchimento da bbox (silhueta) | **0,89** | 0,75 | B = blob sólido; C = forma recortada |
| `L` média (ponderada) | 0,434 | 0,421 | parecidos |
| Faixas de valor: escuro `L`<0,30 / meio / claro `L`>0,55 | 10% / **79%** / 11% | 20% / 63% / 17% | B comprime no meio-tom |
| Saturação HSV média (ponderada) | 0,51 | 0,49 | ambos altos p/ "dessaturado" |
| Pixels com S > 0,5 (ponderado) | 32% | 42% | C satura mais (verdes/marrons) |
| Borda escura (`L`<0,15) na borda | **29%** | 7% | B tem contorno; C quase não |
| Pixels de outline da paleta | 6,9% | 0,3% | idem |
| Transições de cor entre vizinhos | **0,20** | 0,28 | B = cluster; C = ruído |
| Pixels singleton (cluster de 1px) | **2,6%** | 6,7% | C é speckled |
| Luz NW−SE (`ΔL`) | +0,010 | **+0,070** | B quase sem direção; C tem NW |
| Topo−base (`ΔL`) | +0,013 | +0,048 | idem |

Por camada (B): chão 16 assets de 2,0 cores e top-2 = 99,6% (massa
quase lisa); objeto 11 assets de 5,6 cores; decor 11 de 4,5; ator só
o porco (2 frames, 3 cores). C: objeto 19 assets de 7,0 cores — as
duas casas C têm **17 cores cada**, o poço 14, a barraca 13: a
primitiva compensa forma fraca com cor.

Recolor registrado no manifesto: B caiu de média **5,35 → 3,73 cores**
por asset (−30%; máx. 12→8). Ou seja: parte da economia do B é do
pipeline de quantização, não só do desenho-fonte. Quem copiar "3–4
cores" sem o cluster do B obtém só pobreza.

### Cor e material (o defeito central do B recolorido)

- Matiz ponderado B: verde 90–120° = **40%** dos pixels; quente
  0–60° = 52%; baixa saturação = 1,5%. C: quente 0–60° = 76%, verde
  12%, água 150–180° = 3,9%. O B é uma cena verde com objetos
  terracota; o C é uma cena marrom com verde de apoio.
- Duas cores fazem 48% do B: `#5F7F42` (vegetação média, 28%) e
  `#9A5636` (architecture média, 20%). O hint de recolor colapsa
  madeira, telha, tronco, pedra musgosa e cerâmica **no mesmo
  terracota** — casa, cerca, tronco de pinheiro, cogumelo e pote leem
  como o mesmo material. No C, as duas maiores somam 28% e madeira
  (`#84683F`/`#4A3826`), telha (`#7A3E2A`) e verde se separam.
- Valor comprimido: 79% dos pixels B no meio-tom, só 10% escuros e
  11% claros. Sem núcleo de sombra nem luz de topo, a forma depende
  do contorno — funciona no ícone, achata na cena (ver §3).

### Contorno, luz e sombra

- B usa contorno seletivo de verdade: borda escura em 96% da borda do
  ator (porco), 53% nos objetos, 35% no decor e **0% no chão**.
  É a hierarquia ator > objeto > chão que `02` pede, já executada.
- Mas a luz interna é fraca: `ΔL` NW−SE = +0,010 no conjunto B
  (objetos +0,012; árvores grandes −0,014/−0,002, ou seja, luz
  levemente invertida ou centrada — pillow suave). O C, desenhado com
  luz NW declarada, marca +0,070 (objetos +0,092). **O B lê por
  silhueta+contorno; o C lê por luz.** Signature precisa dos dois.
- Sombra projetada/de contato não mora no sprite B (nenhum asset tem
  elipse de contato embutida; bbox-fill 0,89 = forma até a base).
  Quem põe o objeto no chão é o renderer — sem isso, flutua.

### Cluster e detalhe

- B: transição 0,20 e singleton 2,6% — detalhe em blocos de 2–6px
  (mediana de cluster 2–4px em objeto/decor), grandes massas no chão
  (cluster mediano de dezenas de px). C: transição 0,28, singleton
  6,7%; chão C é o pior (transição 0,27, singleton 7,9% — speckle de
  grama/terra que vira ruído em repetição).
- Exceções B ruidosas: cogumelo-01 (transição 0,50, singleton 6,8%),
  flor animada (0,41), poço redondo (0,32), tronco gigante (0,33),
  casa-celeiro (250 clusters, singleton 3,1%). Detalhe fino do B só
  aparece onde a forma é grande — e aí vira textura, não leitura.
- Animação B medida: flor e porco mudam 33% dos pixels entre frames
  vizinhos (flor 0→1) e 16% (1→2) — movimento legível, mas a flor de
  16px com 58px de marfim `#F6ECD6` + 48px de outline vira quadrado
  claro no chão (já rejeitada em `assets/catalog/rejections.md`).

### Proporção e perspectiva (onde o B reprova)

Grade 16 respeitada (todos os frames múltiplos de 16, alpha binário),
mas a **escala semântica** deriva do cânone de `01`:

| Asset B | Desenho | Cânone `01` | Desvio |
|---|---:|---:|---|
| house-barn | 64×64 | casa 48×48 | 1,78× a área; telhado gambrel domina, parede quase some, porta é buraco escuro sem batente |
| tree-big-01/02 | 48×48 | árvore 32×48 | 1,5×; copa oval/blob sem tronco legível, carimbo idêntico |
| stump-big | 32×64 | prop 16×20 | 6,4× — um tronco da altura de uma casa |
| fence-wood-01 | 32×32 | cerca ~32×16 | 2×; inclui chão verde embutido (fill 95%) |
| pine-01 | 16×32 | árvore 32×48 | 0,33×; pinheiro vira arbusto com tronco terracota |
| rock-01 | 16×32 | prop 16×20 | 1,6×; pedra musgosa lê como arbusto |
| well-round | 32×32 | poço 32×32 | tamanho ok, perspectiva errada: donut top-down (círculo), não elipse 2:1 com face sul |
| pig | 16×16 | humanoide 16×24 (ator) | animal compacto ok; sem direções, só idle |

Perspectiva B é 3/4 inconsistente por asset: casa é fachada de
celeiro quase frontal com telhado como massa; árvore é vista de cima
(copa) com tronco lateral; poço é top-down puro; arbusto é blob sem
topo/base. Cada peça tem seu VP implícito — o defeito que `01` nomeia.
O C erra menos aqui (casa com vertente, parede sul, enxaimel; poço
com telhadinho e face), embora com forma primitiva.

### Chão e emenda

- Grama B: 1–2 cores, bordas opostas idênticas em 94–100% — emenda
  perfeita, mas chapada: em área grande vira feltro (captura B, §3).
  Terra B: bordas opostas 19–100% conforme a peça de autotile; o
  conjunto edge/corner existe e é o ativo mais aproveitável do B.
- Chão C: bordas 62–94%, speckle alto — emenda visível e xadrez ao
  alternar (já rejeitado). Pedra B (`stone-floor`) recoloriu para
  marrom de caminho (`#665032` 94%): perdeu a identidade de pedra.

## 2. Baseline (captura sem HUD, 390×844) × B × C

Medição da captura inteira (inclui luz ambiente, atores e AA da
escala — serve para cena, não para asset):

| Cena | Cores na captura | `L` média | p10 / p90 | S média | S>0,5 |
|---|---:|---:|---:|---:|---:|
| Baseline (código) | 8.792 | 0,322 | 0,180 / 0,514 | 0,372 | 15% |
| B Pro | 5.417 | 0,390 | 0,232 / 0,516 | 0,419 | 15% |
| C híbrida | 5.761 | 0,394 | 0,234 / 0,516 | 0,409 | 12% |

Leitura: B e C **levantam a sombra** (p10 0,18→0,23) sem ganhar luz
(p90 igual) — cena mais clara e mais lavada que a baseline, com
menos cores (paleta fechada funcionando). A baseline tem profundidade
por valor (floresta escura, caminho claro) mas repete carimbo de
árvore em grade, telhados chapados vermelho/roxo fora da paleta e
chão xadrez. Signature: manter p10 baixo (sombra de verdade) com a
economia de cor do B/C — claro não é o mesmo que legível.

## 3. O que aproveitar, adaptar e rejeitar do B

- **Aproveitar (estrutura):** economia de cluster (transição ≤0,20),
  contorno seletivo por camada, autotile de terra (edge/corner),
  massa de chão quase lisa com variação esparsa, silhueta sólida
  (bbox-fill ~0,85 em objeto), idle de 2 frames com delta ≥15%.
- **Adaptar (redesenhar sobre a estrutura):** árvores (tronco +
  copa com topo NW claro e base em sombra, 32×48), arbustos (2 cores
  → 3 degraus com luz), cerca (sem chão embutido), pedra (rampa
  própria, não marrom de caminho), porco (manter, ganhar direções).
- **Rejeitar (identidade ou perspectiva):** house-barn como casa
  (celeiro gambrel sem parede — no máximo celeiro raro, redesenhado),
  stump-big 32×64, well-round donut, flower-anim como decor de chão,
  mushroom-01 ruidoso, e tudo que `rejections.md` já barrou
  (ninja/samurai, ruína, estátua de sapo, neve/lava/areia saturada).

## 4. Parâmetros Signature (proposta ao integrador)

Assinatura = **cluster e contorno do B + luz NW e semântica medieval
do C + valor profundo da baseline**, na paleta fechada existente.
Faixas são gate, não gosto: fora da faixa, volta para a bancada.

### 4.1 Cor e material

- Paleta: só rampas do bioma + mestra + funcional. Rampa de material
  com **3–5 degraus**; asset comum 3–6 cores, objeto grande (≥48px)
  até 8, casa até 10 — acima disso, justificar por material novo
  (as 17 cores da casa C reprovam; as 7 da house-barn passam no
  número e reprovam no material).
- **Separação de material obrigatória:** madeira, telha/palha, pedra,
  vegetação e tecido não podem compartilhar a cor dominante. Top-1
  ≤55% e top-2 ≤80% em objeto (B: 55%/75% ✓; chão pode ir a 85%/98%).
  Nenhuma cor passa de 20% do conjunto de um bioma (B: `#5F7F42` 28%
  ✗ — variar degrau por família de vegetação).
- Valor por asset: escuro (`L`<0,30) 12–25%, meio 55–70%, claro
  (`L`>0,55) 8–18% em objeto/ator (B objeto: 13/77/10 — meio demais;
  C objeto: 28/61/12 — escuro demais). Chão: meio ≥85%, claro ≤5%
  (path-pale B com `L` 0,637 reprova como chão comum).
- Saturação: média do asset S ≤0,50; pixels S>0,5 ≤30% no objeto e
  ≤15% da cena capturada; acento saturado do bioma ≤3% da tela
  (regra de `02`). Verde 90–120° ≤30% dos pixels do conjunto do
  bioma diurno (B: 40% ✗); quente 0–60° ≥55% fora da vegetação.
- Marfim vivo (`#F6ECD6`) só foco/texto/emissivo: ≤2% dos pixels de
  qualquer asset de chão/decor (flor B: 31% ✗). Bronze vivo
  (`#D9B878`/`#E8C476`) ≤3% do asset de mundo; é ação/recompensa.

### 4.2 Luz, sombra, contorno

- Luz NW declarada e **medível**: `ΔL` NW−SE ≥ +0,04 em objeto/ator
  e ≥ +0,02 em decor (B: +0,012 ✗; C: +0,092 ✓). Topo−base ≥ +0,03.
  Árvore/copa: topo NW um degrau acima da massa, base SE um abaixo.
- Área luz/sombra 60/40–70/30 dentro do objeto; núcleo de sombra
  interno, nunca anel no contorno (pillow). Sombra gira p/ o ambiente
  e dessatura; luz gira p/ amarelo/laranja (rampa já faz isso — usar
  os degraus, não inventar).
- Contorno seletivo 1px, cor `outline` do bioma (nunca preto puro):
  borda escura 70–100% no ator, 35–65% em objeto, 15–40% em decor,
  0% em chão (B ator 96% ✓, objeto 53% ✓, decor 35% ✓, chão 0% ✓ —
  copiar esta escada). Outline total ≤10% dos pixels do asset
  (porco B: 31% ✗ — ator pequeno pede contorno parcial, lado SE).
- Sombra de contato é do renderer (elipse SE, alpha baixo), não do
  sprite; asset sem base legível (bbox-fill <0,6 em objeto sólido)
  não ancora e reprova.

### 4.3 Cluster, detalhe, silhueta

- Transição de cor ≤0,22 em objeto/decor e ≤0,12 em chão (B:
  objeto 0,25, decor 0,31, chão 0,07 — só o chão B passa; Signature
  aperta objeto/decor além do B; C chão 0,27 ✗).
  Singleton ≤3% dos pixels (B 2,6% ✓; C 6,7% ✗); cluster mediano
  2–6px em objeto/decor; detalhe de 1px só como brilho/nó declarado.
- Silhueta: bbox-fill 0,70–0,92 em objeto sólido; decor 0,55–0,85;
  ator 0,60–0,80. Teste do preto sólido e do squint em cinza a 1×:
  família reconhecível sem cor. Furo interno (hole) só funcional
  (porta, arco) — B tem 0,4 holes/asset, C 0,8: forma C respira mais.
- Chão: base única ponderada + variação esparsa (tufo/manchas em
  cluster ≥4px), nunca xadrez de dois tons; emenda 3×3 sem costura
  visível; autotile edge/corner completo p/ caminho (herdar do B).

### 4.4 Escala e perspectiva

- Grade 16, desenho multi-tile, âncora no pé — sem exceção nova.
  Tamanhos canônicos de `01` viram gate: casa 48×48 (telhado ≤55% da
  altura, parede sul ≥14px com porta/janela legíveis), árvore 32×48
  (tronco ≥8px visível, copa transborda p/ norte), prop 16×20,
  humanoide 16×24, mob pequeno 16×16 < player < elite < chefe.
  Asset B fora do cânone só entra redesenhado na medida (house-barn,
  stump-big, pine-01 e rock-01, como estão, reprovam).
- Mundo 3/4 top-down, projeção paralela: topo achatado ≈4px por tile
  de fundo, face sul dominante, lateral leste 2–3px mais escura,
  círculo no chão = elipse ≈2:1 (poço/fogueira), telhado duas águas
  com água sul maior e mais clara. Um VP implícito por cena; fachada
  frontal sobre chão top-down reprova.
- Repetição: nenhuma silhueta idêntica em grade; variar espelho,
  degrau e agrupamento; floresta de borda com sub-bosque e chão
  escuro (lição A/B/C), copa ao sul do herói esmaece.

### 4.5 Identidade: medieval Aldenor, sem identidade oriental/ninja

O B é matéria-prima de cluster, não de tema. Recolor não apaga
leitura temática (`rejections.md`: "a leitura ninja sobrevive ao
recolor"). Gate de identidade, binário:

- **Proibido como identidade:** personagem ninja/samurai, katana/
  shuriken/kunai, kanji/kana como ornamento, torii, pagode e telhado
  curvo de beiral levantado, shoji/tatami, lanterna de pedra de
  jardim japonês, bambuzal e cerejeira como assinatura de bioma,
  estátua de sapo/guardião oriental, dojo. Se o thumbnail lê
  "Japão feudal", reprova — mesmo recolorido.
- **Vocabulário Aldenor:** enxaimel e madeira gasta, telha terracota
  ou palha, pedra de junta irregular, couro/linho/lã, bronze gasto,
  placa de madeira, poço com telhadinho, cerca de troncos, barril,
  carroça, barraca de feira, lanterna de ferro e vidro âmbar.
  Fantasia vem do acento raro (cristal, brasa, Lua Sangrenta), não
  de importar outra cultura como fantasia.
- Nome de asset e manifesto sem referência temática oriental no
  produto final; procedência CC0 continua registrada no manifesto
  (crédito no `LICENSES.md`, não na tela).

### 4.6 UI charcoal/bronze/ivory × mundo

A mestra carvão/bronze/marfim é **identidade de interface**, não
paleta de preenchimento do mundo:

| | UI (DESIGN.md) | Mundo (este documento) |
|---|---|---|
| Carvão | 70–85% da área, fundo silencioso | só sombra/oclusão/contorno, ≤15% da cena diurna |
| Bronze vivo | ação/seleção, ≤~5% | acento raro (lanterna, ferragem, recompensa), ≤3% |
| Marfim | texto e respiro sobre carvão | reboco/plaster contido, foco e emissivo, ≤5% da cena |
| Cor de bioma | funcional dessaturada, nunca único canal | domina: chão 60 / secundário 30 / detalhe 10 |

Ponte entre os dois: contorno quente, bronze gasto em objetos de
interação e marfim de reboco fazem a UI parecer "placa do mundo" sem
pintar o mundo de carvão. HUD nunca é o elemento mais saturado nem o
mais claro da tela de jogo; captura de gate é com HUD real.

## 5. Gate Signature × B em resolução real

Comparar contra o B **no tamanho em que o jogador vê**, não no zoom
da bancada. Asset novo ou adaptado só passa se vencer o B de
referência nos itens em que o B reprova, sem perder onde ele passa:

1. **Resolução real:** folha 1× (16px), 2× e 3× inteiros + captura
   390×844 no mapa real com HUD, dia e noite. Pixel lógico único,
   alpha binário, sem AA externo, sem mixel. Se só lê no zoom, reprova.
2. **Métricas (script Pillow, mesmos limiares do §4):** cores, top-1/
   top-2, faixas de valor, S média e S>0,5, borda escura por camada,
   `ΔL` NW−SE, transição, singleton, bbox-fill, tamanho canônico.
   Tabela de medição anexada à entrega; número fora da faixa = volta.
3. **Silhueta e valor:** preto sólido identifica a família; cinza
   (squint) separa foco/meio/fundo; um foco por tela.
4. **Cena, não asset isolado:** 3×3 de emenda do chão, vizinhança com
   ator 16×24 e prop comum, sombra de contato presente, repetição
   sem carimbo, os 4 horários (dia/entardecer/noite/Lua Sangrenta)
   sem perder porta/caminho/saída.
5. **Identidade:** thumbnail não lê oriental/ninja nem genérico de
   pack; material se nomeia sem cor ("isto é pedra, isto é madeira").
6. **Procedência:** manifesto completo (autor, licença, hash, crop,
   transformação, aprovação) ou original registrado; rejeição interna
   documentada antes de ir ao Christyan. Veredito máximo PARTIAL.

Resumo de uma linha para o integrador: **Signature = massa e contorno
do B, luz e tema do C, sombra profunda da baseline — medido, não
declarado.**
