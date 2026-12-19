# 01 — Resolução lógica, escala, proporção, perspectiva

Autoridade: `ART_DIRECTION.md`. Números aqui são regra, não sugestão.

## Grade e pixel lógico

- Tile do mundo: **16×16 pixels lógicos**; mapas 30×20 tiles.
- Pixel lógico é quadrado e único na cena. Mixel, pixel retangular,
  detalhe subpixel e anti-aliasing externo suave reprovam.
- Arte maior = **mais tiles na mesma grade**, nunca grade mais fina.
  Retrato 48×48 e chefe 48×32 continuam 16-bit: são 3×3 e 3×2 tiles
  de desenho, com o mesmo tamanho de pixel do tile de grama ao lado.
- Exibição em escala inteira (2×, 3×…); câmera por modo
  (aproximado/geral), nunca zoom livre fracionário. `imageSmoothing`
  desligado para sprite e reaplicado após resize; texto fora do
  offscreen do mundo; luz é a única camada que pode ser suave.
- Atlas (quando houver): grade fixa por família, padding 2px +
  extrusão 1px, manifesto com retângulo, pivô, frames, paleta e
  origem. Tile nunca é trimado.

## Pegada, desenho, âncora

| Família | Pegada (colisão) | Desenho máximo | Âncora |
|---|---|---|---|
| Tile de terreno | 1×1 | 16×16 exato | canto do tile |
| Prop pequeno (barril, placa, pedra) | 1×1 | 16×20 | base, centro |
| Árvore | 1×1 (tronco) | 32×48 (copa transborda) | base do tronco |
| Casa comum | 3×2 | 48×48 (telhado transborda p/ norte) | base, centro |
| Estrutura grande (farol, portão) | declarada no mapa | múltiplo de 16, transbordo só p/ norte | base, centro |
| Humanoide (herói, NPC) | 1×1 | 16×24 | pés, centro |
| Mob pequeno / médio | 1×1 | 16×16 / 32×24 | pés/base, centro |
| Elite / chefe | 2×1 a 3×2 | 32×32 a 48×32 | base, centro |
| Dragão (exceção histórica) | declarada | 32×20 legado; redesenho mira 48×32 | base, centro |
| Ícone | — | 16×16, traço 2px | centro |
| Retrato | — | 48×48 | centro do rosto no terço superior |

- Transbordo é sempre para o **norte** (para cima na tela) e nunca
  esconde o tile jogável ao sul do objeto. Copa/telhado podem cobrir
  o tile de trás; nunca a porta, o caminho ou o ator à frente.
- Ordenação por profundidade: quem tem base mais ao sul desenha por
  cima. Objeto sem sombra de contato flutua e reprova.
- Colisão nasce declarada junto do objeto/mapa: arte nova sem solidez
  declarada (ou com colisão invisível) não entra.
- Legado 16×16 de humanoide é aceito como compacto; arte final nova
  mira 16×24 para caber cabeça/rosto/arma sem mancha. Misturar as
  duas alturas na mesma família de NPCs reprova por deriva de escala.

## Proporção do ator

- Humanoide 16×24: cabeça ≈7–8px de altura, tronco ≈7px, pernas
  ≈8px (≈2,5 cabeças: heroico-compacto, não bebê, não realista).
- Olhos: 1×2px ou fenda; olho redondo cartoon destrói o tom (lição
  do dragão do login). Rosto lê por sombra do capuz/cabelo + fenda,
  não por detalhe fotográfico.
- Arma em repouso não passa da altura do corpo; em ataque, o arco é
  VFX/pose, não sprite permanentemente maior.
- Hierarquia de tamanho em batalha: pequeno < player < elite <
  chefe, sempre. Chefe menor que o player reprova sem discussão.

## Perspectiva declarada por superfície

### Mundo — 3/4 top-down, projeção paralela

- Chão: grade quadrada sem convergência. Parede norte mostra face
  frontal + topo achatado (profundidade ≈4px por tile de fundo);
  laterais leste/oeste são espessura de 2–3px, a leste mais escura.
- Porta/janela vivem na face sul (frontal). Telhado: duas águas com
  cumeeira horizontal, água sul maior e mais clara que a norte.
- Círculo no chão (poço, fogueira, anel) é elipse ≈2:1 (largura:
  altura). Círculo perfeito no chão é vista frontal infiltrada.
- Árvore: tronco frontal curto + copa como massa com topo claro e
  base em sombra; nunca carimbo idêntico em grade — variar silhueta,
  espelhar, agrupar em clareira/dossel com sombra de copa no chão.
- Sprite não escala com a posição no mapa. Um VP implícito por
  elemento é o defeito clássico: toda linha que recua obedece à
  mesma projeção.

### Batalha — palco frontal, um ponto comprimido

- Quadro lógico 480×320; horizonte/VP em (240,150); junção
  chão/fundo em y=210 é a borda traseira do palco, não o horizonte.
- Player no plano próximo (pés ≈298), mob no distante (pés ≈202);
  sprites não escalam por 1/z — piso, tapete e trilhos convergem
  para o mesmo VP; fundo menor/pálido/com névoa, primeiro plano
  escuro nos cantos sobrepondo os pés.
- Cenário cobre a tela inteira atrás do HP; vazio no meio da arena
  é proibido: sobrou altura, o palco cresce.

### Título e backdrop — quadro inteiro

- VP real, lente longa (convergência suave, planos ≈1,2:1), três
  planos atmosféricos: frente escura/quente/nítida, meio muted,
  fundo pálido quase sem detalhe. Teste squint separa os planos só
  por valor. Resolução perfeita no celular, sem borrão de escala.

## Composição do mundo (onde o olho vai)

- Um foco por tela também no mapa: landmark, porta, objetivo ou
  clareira — o resto é suporte dessaturado.
- Spawn/enquadramento inicial apresenta o lugar: vila cortada na
  borda com floresta repetida em metade da tela reprova (baseline
  Pedraverde 2026-12-18).
- Densidade com respiro: clareira, caminho e sombra de dossel criam
  hierarquia; xadrez de dois verdes sem variação é textura, não lugar.
- Rota legível sem HUD: caminho, luz e landmark apontam; parede de
  árvores idênticas não é fronteira, é ruído.
