# Luz global — fundamentação (playtest 2026-12-19)

Pedido: sombra esfumaçada em vários tons (gradiente, não bloco forte);
iluminação de todas as fontes (céu, tochas, lâmpadas, janelas, fogo,
lanterna), não só do céu; configuração geral única de luz e de sombra
calculando tamanho em px e silhueta do asset; reflexo sutil nos sprites
reagindo à mesma configuração.

## Princípios (pesquisa)

- Uma luz-chave domina; as demais são preenchimento mais fraco, senão a
  forma some (Pixeli, lighting scenarios). Sombra herda a cor das outras
  luzes, nunca preto puro.
- Penumbra: borda da sombra esfumaça conforme tamanho da fonte e
  distância do objeto ao chão — objeto alto/grande projeta sombra mais
  longa e mais difusa; contato (base) continua firme e escuro.
- Luz pontual (tocha/janela) tem raio e falloff quadrático: perto domina
  direção e cor, longe só tinge. Somar vetores ponderados por
  intensidade × falloff dá direção/cor resultantes coerentes.
- Rim/reflexo em pixel art: 1px na borda voltada à fonte, na cor da
  fonte (não branco), quebrado onde a superfície encara o observador.

Fontes: pixeli.pebbly.space/knowledge/rules/24-lighting-scenarios;
nsgo.dev/game/docs/lights2d (softness/falloff); tiny game engine 2D
lights (global + spot, shadow softness).

## Modelo implementado (`?art=pro-remaster&v=b`)

`ART_LIGHT_GLOBAL` é a configuração única: bandas de penumbra, alpha
máximo, peso local, reflexo. `artGlobalLightAt(x,y)` soma céu
(`artLightRig`, por horário) + fontes locais reais do mapa
(`PIXEL_LIGHT_SOURCES`: janela/forja/tocha/vela/fogueira/lanterna/
portal…) com falloff, e devolve direção, cor mista, intensidade e peso
local. Sombra (`artSoftShadow`), shading e reflexo do sprite
(`drawSprite`) leem essa mesma conta — sincronia por construção.

Sombra: elipse em 5 bandas quantizadas (gradiente em tons, pixel art),
largura/comprimento/penumbra derivados de `w×h` px do asset e do
comprimento da luz; núcleo de contato pequeno e firme. Alpha total
limitado (~0,30) contra os 0,42–0,48 anteriores em bloco.

Reflexo: máscara de borda do sprite na direção da luz resultante,
cacheada por direção/cor quantizada, alpha sutil crescente com peso
local (perto de tocha/janela o reflexo esquenta).
