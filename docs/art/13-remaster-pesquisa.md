# 13 — Pesquisa remaster (Art Pipeline 3.0, V01)

> Frente pesquisa+identidade, 2026-12-18, branch `aldenor-ui-system`
> (base `803c760`). Só documentação: sem push/merge/staging, sem
> mudança de padrão, código, save, Core ou balanceamento.
> Autoridade continua `ART_DIRECTION.md` > `docs/art/01–12` >
> `docs/handoff/DESIGN.md`. Este arquivo **não** decide direção nova;
> traduz pesquisa externa em técnica aplicável dentro das regras já
> decididas (grade lógica 16, 16-bit, carvão/bronze/marfim, luz NW,
> paletas fechadas, PARTIAL até playtest do Christyan).
> Fichas de identidade que consomem esta pesquisa:
> [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md).
> Nota de numeração: o prefixo `13` já existe em
> `13-migracao-etapa01-floresta-lago.md`; este arquivo mantém o nome
> pedido pela missão 3.0 V01 e o integrador renumera se quiser.

## 1. Fontes consultadas (2026-12-18)

| Fonte | O que sustenta aqui |
|---|---|
| Square Enix, FAQ oficial Pixel Remaster — https://finalfantasypixelremaster.square-enix-games.com/en_US/faq?utm_source=chatgpt.com | "Vast majority" redesenhada em pixel art atualizada; personagens redesenhados por Kazuko Shibuya, artista original; prioridade: manter a sensação dos sprites originais com leitura clara em telas modernas de alta resolução |
| Siliconera, entrevista Shibuya/Akiyama — https://www.siliconera.com/interview-discussing-final-fantasy-pixel-remaster-sprites-and-designs/ | Arte refeita para LCD (não CRT que borrava/esticava); folga extra acima/lados do 16×24 original p/ pose (braço lateral, capa); FF I–III contidos, sem detalhe extensivo, referência FFV p/ animação de campo/batalha |
| Sabotage Studio, press kit Sea of Stars — https://sabotagestudio.com/presskits/sea-of-stars/ | "Full-on dynamic lighting": pipeline próprio empurrando limites do pixel art 2D |
| Kickstarter Sea of Stars (Sabotage) — https://www.kickstarter.com/projects/sabotagestudio/sea-of-stars | Componentes declarados: pixel-perfect, luz dinâmica em sprites (normal mapping, depth, receber/projetar sombra), volumetria, água com transparência/refração/reflexo/contato; luz obrigatória pela narrativa Sol/Lua |
| Nintendo Life, hands-on Sea of Stars — https://www.nintendolife.com/news/2020/03/hands_on_first_impressions_of_sea_of_stars_the_next_project_from_the_messenger_dev_sabotage | 16-bit no coração, "not really": luz dinâmica por horário alonga sombra; sprite refletido em poça; pedra luminosa como fonte pontual |
| PixelJoint, The Pixel Art Tutorial (cure, 2010) — https://pixeljoint.com/forum/forum_posts.asp?TID=11299 | Clusters, banding (hugging/fat pixels/skip-one/45°), pillow-shading, sel-out, ramps e hue-shifting (luz→amarelo, sombra→azul no exemplo) |
| Tiled, Using Terrains (doc oficial) — https://doc.mapeditor.org/en/stable/manual/terrain/ | Terrain Brush: corner set 2 terrenos = 16 tiles; edge/mixed sets; brush escolhe transição e ajusta vizinhos; até 254 terrenos por set |
| MDN, `image-rendering` — https://developer.allizom.org/en-US/docs/Web/CSS/Reference/Properties/image-rendering | `pixelated` = nearest-neighbor até o múltiplo inteiro mais próximo + suavização residual; `crisp-edges` = sem blur/mistura de cor; propriedade herdada, vale p/ elemento, imagens e descendentes |
| MDN (espelho), Crisp pixel art look — https://mdn.e01.org/record/Games%2FTechniques%2FCrisp_pixel_art_look | Canvas em resolução original + CSS `image-rendering: pixelated`; DPR não inteiro gera pixels de tamanhos desiguais; `drawImage` com escala fracionária quebra o grid |

Limite honesto: Sea of Stars é Unity/URP com normal maps; Aldenor é
Canvas 2D. A transferência é de **princípio** (sprite nítido + luz em
camada separada), não de pipeline. Nenhuma fonte acima autoriza
mudar grade, paleta-mestra ou padrão do jogo.

## 2. Lições de remaster (FF Pixel Remaster) → Aldenor

1. **Redesenhar, não filtrar.** O remaster refez a arte para a tela
   de destino (LCD) em vez de ampliar o bitmap antigo. Aldenor:
   asset novo nasce desenhado na grade 16 p/ leitura 390×844;
   upscale de sprite legado com filtro é rejeição (mixel/AA externo,
   `07`). O raster pro da etapa 8 é camada de apresentação sobre o
   modelo — o degrau 3.0 é redesenho por ficha, não mais véu.
2. **Continuidade de mão.** Shibuya redesenhou os próprios sprites:
   identidade preservada por quem a criou. Aldenor: a "mão" é a
   ficha (`VISUAL_IDENTITY.md`) + paleta fechada + gate de olho;
   qualquer produtor (código/editor/licença/IA tratada) desenha
   contra a ficha, não contra gosto da rodada.
3. **Um padrão para a série inteira.** Seis jogos unificados num
   nível gráfico só. Aldenor: um padrão para os 10 mapas/arenas —
   bioma muda paleta/silhueta, nunca grade, contorno ou luz. A
   migração B Pro (etapas 1–10) já persegue isso; resíduo conhecido
   (só 1 pack Pro real, resto camada de código) é o que a 3.0 fecha.
4. **Folga de pose sem mudar a grade.** +leeway acima/lados do
   16×24 p/ braço/capa, sem virar outra resolução. Aldenor já tem
   a regra equivalente: pegada ≠ desenho, transbordo p/ norte
   (`01`); humanoide final 16×24 com arma/capa transbordando a
   célula sem colidir. Não é licença p/ sprite 32-bit (rejeitado
   2026-12-17).
5. **Contenção de detalhe nos títulos simples.** I–III sem detalhe
   extensivo, no nível do SNES. Aldenor: detalhe é orçamento por
   família (cluster mediano B 2–4px, `08`); encher NPC comum de
   detalhe de chefe quebra hierarquia pequeno<player<elite<chefe.

## 3. Lições de luz moderna (Sea of Stars) → Aldenor

1. **Pixel nítido, luz suave — camadas separadas.** Sabotage mantém
   pixel-perfect e põe a modernidade na luz (dinâmica, sombra
   projetada/recebida, volumetria). Aldenor já declara o mesmo em
   `01/02`: sprite sem smoothing, luz é a única camada suave, mapa
   de luz em baixa resolução cacheado. A 3.0 aprofunda sem trocar
   de motor: sombra projetada por horário (já nas etapas 6–10),
   emissivo pontual com halo cacheado, névoa em planos.
2. **Luz como narrativa, não enfeite.** Em Sea of Stars a luz é
   obrigatória porque a história é Sol/Lua. Aldenor: 4 modos
   (dia/entardecer/noite/Lua Sangrenta) já são sistema; cada modo
   muda tint+direção do mapa inteiro (`02`), nunca luz por objeto
   em direções rivais. Lua Sangrenta lê carmesim ou reprova
   (correção da validação 10 rodadas).
3. **Água é sistema, não textura.** Transparência/refração/reflexo/
   contato no pipeline deles; no Canvas: rampa `fluid` fechada,
   margem com espuma 1px, brilho horizontal animado, reflexo =
   silhueta escura simplificada, profundidade rasa/fundo por
   vizinhança sem quadricular (etapas 1–2). Água parada reprova.
4. **O que NÃO importar:** bloom generalizado, normal map por
   sprite, profundidade de campo, gradiente fotográfico — "brega"
   já rejeitado pelo Christyan (motion/blur 2–3/10) e teto de
   performance mobile (`06`: pool, zero `shadowBlur` no caminho
   quente). Modernidade entra onde muda leitura.

## 4. Técnica: clustering

Cluster = pixels ortogonalmente conexos da mesma cor; a leitura é
por forma de cor, não por pixel solto (PixelJoint; medição B em
`08`: transição 0,20, singleton 2,6% × C 0,28/6,7%).

- Desenhar massas primeiro: 1 cluster por plano/material; detalhe
  só dentro da massa, 2–6px, nunca speckle (singleton >~3% em
  objeto/decor = ruído, volta p/ bancada).
- Órfão (1px sem vizinho da mesma cor, fora de AA/curva declarada)
  apaga ou funde. Diagonal sozinha é ligação fraca: não sustenta
  forma.
- Chão: cluster grande e variação em mancha macro que atravessa
  tiles; detalhe só no centro do tile, bordas 1–2px intactas p/
  emenda (`10`). Xadrez de dois verdes = cluster alternado = reprova.
- Scatter (tufo, pedrinha, flor): densidade quase uniforme, nenhum
  acento alinhado em linha/coluna com outro — alinhamento vira grade.
- Métrica de bancada (reusar `08`): cores/asset, top-1/top-2,
  transição, singleton, borda escura. B de referência: objeto
  ~5,6 cores, top-2 ~86%. Copiar economia sem cluster = pobreza.

## 5. Técnica: ramps, hue-shifting, sel-out

- **Ramp por material, 3–5 degraus** da paleta fechada do bioma
  (`02`): sombra → meio → luz (+highlight/oclusão pontuais).
  Saturação maior nos meios; degrau inventado fora da paleta é
  defeito, não ajuste fino.
- **Hue-shift:** luz gira p/ amarelo/laranja; sombra gira p/ o
  ambiente e dessatura (PixelJoint dobra highlight→amarelo e
  sombra→azul; no Aldenor o "azul" da sombra é o frio do bioma —
  violeta-cinza na Cripta, verde profundo na Galeria — nunca
  azul-marinho de fundo, proibido). Sombrear com preto reprova;
  oclusão = 1 passo abaixo do núcleo de sombra.
- **Valor antes de matiz:** área luz/sombra 60/40–70/30, núcleo de
  sombra interno (não no contorno), terminator nítido, refletida
  nunca mais clara que o meio-tom (`02`). Squint em cinza separa
  foco/meio/fundo antes de qualquer cor entrar.
- **Sel-out (contorno seletivo):** contorno toma a cor do vizinho —
  mais claro no lado da luz (NW), mais escuro no lado da sombra
  (SE); hierarquia ator > prop > cenário, chão sem contorno onde o
  valor separa (B medido: borda escura ator 96%, objeto 53%, decor
  35%, chão 0% — `08`). Contorno preto puro integral achata e
  engrossa em escala de batalha (defeito nomeado na etapa 8).
- **Anti-padrões nomeados** (reprovam na bancada, `07`): pillow
  shading (anéis seguindo o contorno, ignora a luz), banding
  (degraus paralelos alinhados — hugging, fat pixel 2×2, skip-one,
  escada 45°), AA externo suave, jaggies/doubles em diagonal.
  Cura de banding: variar largura da banda, desencontrar fins de
  degrau por 1px, comprimir a transição onde o olho espera o
  terminator.

## 6. Técnica: materiais

Regra geral: material lê por **cluster + ramp + 1 gesto** (veio,
junta, brilho curto), não por textura. Tabela operacional em `02`;
síntese p/ ficha:

| Material | Gesto mínimo | Erro que reprova |
|---|---|---|
| Madeira | veio horizontal raro + nó 1px, topo claro | veio em toda tábua; terracota igual à telha (colapso B, `08`) |
| Pedra | junta escura 1px, blocos de tamanhos variados, face sul clara | junta virando grade xadrez |
| Telha | sombra sob cada fileira, água sul > norte | telhado como massa única gambrel dominante |
| Bronze/metal | 1 highlight curto + meio quente + sombra marrom | gradiente arco-íris; bronze vivo fora de ação/recompensa |
| Couro/tecido | massa fosca, dobra = 1 linha de sombra | brilho especular |
| Osso/marfim | quente, sombra âmbar, pequeno | branco puro, dente cartoon |
| Cristal/brasa | núcleo claro pequeno + halo VFX, acento ≤3% | saturação como chão; roxo arcade |
| Água | brilho horizontal animado + margem 1px | espelho fotográfico; ciano piscina |
| Vegetação | massa (copa) + 3–5 folhas claras NW | copa blob idêntica carimbada em grade |

Colapso de material é o defeito central do B recolorido (`08`:
madeira/telha/tronco/pedra musgosa/cerâmica no mesmo terracota
`#9A5636`, 20% dos pixels). Ficha 3.0 separa ramp por material
dentro da paleta do bioma antes de produzir.

## 7. Técnica: terrenos e transições (Tiled → autotile Aldenor)

- Pensar em **terrenos**, não em tiles soltos: o brush escolhe
  canto/borda/interior e ajusta vizinhos (Tiled). Equivalente
  Aldenor: autotile/blob declarado por par de terrenos, provado em
  folha 3×3 com diagonal (`02`), variantes mudando só o centro.
- Orçamento de conjunto: corner/edge 2 terrenos = 16 peças; blob
  completo = 47. Não desenhar mixed 256: custo sem leitura em
  390×844. Par sem transição direta passa por terreno intermediário
  (ex.: terra→areia→pedra), como o Terrain Brush faz — nunca
  costura inventada tile a tile.
- Borda orgânica: tufo/lama/espuma invadindo 1–2px do vizinho,
  rim de luz NW e sombra SE na transição; espuma nos 4 lados vira
  moldura (rejeição registrada na etapa Costa). Poça quadrada e
  mancha macro retangular já reprovaram — transição é forma, não
  retângulo de tom.
- Emenda é teste, não esperança: bordas opostas conferidas
  (grama B 94–100% idênticas = emenda perfeita mas feltro; o alvo
  3.0 é emenda + variação macro, não um dos dois).

## 8. Técnica: nitidez de exibição (MDN → Canvas)

- Dois momentos de escala, dois interruptores: dentro do canvas,
  `imageSmoothingEnabled=false` (reaplicar após resize — resize
  reseta o contexto); no elemento, CSS `image-rendering: pixelated`
  (nearest até o múltiplo inteiro + resíduo suave) — `crisp-edges`
  como reforço onde suportado. Um sem o outro ainda borra.
- Escala inteira ou não é (`01`): renderizar na resolução lógica e
  ampliar uma vez; posição de sprite/câmera arredondada p/ pixel
  inteiro (meio-pixel = grade desigual mesmo sem smoothing).
- DPR não inteiro (celular real) gera pixels de larguras desiguais
  mesmo com tudo certo (MDN): por isso o gate é captura 390×844
  DSF2 olhada em resolução integral + playtest no aparelho, não
  zoom de bancada. Texto fora do offscreen do mundo, em alta
  resolução; só a luz pode ser suave.

## 9. Técnica: animação

- Poses-chave legíveis > quantidade de frames (`04`); referência
  FFV no Pixel Remaster: campo/batalha com gesto simples que lê
  (acenada, cabeça) em vez de fluidez cara. Aldenor: idle respiro
  1px, andar com contato de pé + sombra acompanhando, ataque com
  antecipação curta/golpe/retorno, dano flash+recuo, morte completa
  (~1s SAO) antes do card.
- Membros articulam com pivô (braço/perna/arma); balanço de corpo
  inteiro como substituto reprova — prova na batalha/mapa real.
- Cadência coerente entre famílias (mundo ~8fps não convive com mob
  a 24fps); subpixel só por posição, nunca desenho borrado; folga
  de pose (braço lateral, capa) usa transbordo, não grade nova.
- Todo estado com surgimento/reação/fim (`06`) e interruptor
  reduzir movimento/flashes cobrindo animação nova desde o
  nascimento. VFX ambiente (folha, faísca, gota, espuma) é
  animação de lugar, com teto por cena.

## 10. Aplicação Aldenor — ordem de uso na 3.0

1. Ficha antes de pixel: cada superfície redesenha contra
   `VISUAL_IDENTITY.md` (silhueta → valor → ramp → cluster →
   sel-out), com referência/anti-referência anotadas (`07`).
2. Bancada com métrica `08` (cores, transição, singleton, borda,
   ΔL NW−SE > 0 — B tinha +0,010, quase sem luz; alvo é luz do C
   +0,070 com economia do B).
3. Vertical slice no estado real (mapa, horário, HUD, equipamento)
   antes de produzir a família inteira; captura 390×844 integral,
   uma por vez, defeitos nomeados, rejeição interna registrada.
4. Terreno novo só com conjunto de transição declarado (16/47) e
   folha 3×3; água/fluido com ciclo VFX completo.
5. QA binário por olho separado de quem produziu; veredito máximo
   PARTIAL até playtest do Christyan. Padrão do jogo, push, merge
   e staging fora desta frente.
