# Sombra projetada por silhueta (2026-12-19)

Problema: sombra era elipse oval forte, sem acompanhar silhueta nem
perspectiva do asset.

## Técnica pesquisada

- Silhueta deitada no chão por shear/flatten a partir do pé: pixel a
  altura v acima do solo cai em (u + v·kx, v·ky); base pinada nos pés,
  direção/comprimento vêm da luz. É a técnica "skewed/dynamic skew
  sprite" dos jogos 2D: mesma textura, um transform, sem arte nova.
  https://www.spritecook.ai/blog/2d-sprite-shadows-blob-drop-skewed
- Projeção planar por vertex shear + flatten com fade por distância
  dos pés (shader Godot equivalente em Canvas via setTransform).
  https://app.baltor.ai/gallery/sprite-ground-shadow
- Penumbra: bandas da silhueta escaladas a partir do pé com alpha
  decrescente + gradiente de distância; contato firme das linhas da
  base. Sombra colorida (azul-violeta / carmesim na Lua), nunca preto,
  para o chão continuar visível através dela.

## Implementação (`?art=pro-remaster&v=b`)

- `artTintSilhouette`: alfa real do frame do atlas (casa/árvore) ou do
  canvas do sprite por código (herói/NPC) tingido no tom da sombra.
- `artProjectedShadow`: shear/flatten com kx/ky de
  `artGlobalLightAt` (céu por horário + fontes locais: janela, tocha,
  forja...), 5 bandas de penumbra, fade `destination-in`, contato da
  base. Cache por asset+direção quantizada+horário.
- Elipses duplicadas removidas (tile de copa, atmosfera casa/herói);
  fallback sem asset vira lobo irregular, nunca elipse.
- Cache estático: caixa do segmento inclui a projeção e a chave inclui
  o horário — sombra não congela nem corta.

## Limites honestos

- Casa/árvore projetam, mas a forma lê sutil em escala de jogo porque
  o footprint e objetos ao sul cobrem parte da projeção; validação
  independente da 1ª passada: 4/10 (oval sumiu, silhueta fraca).
  Reforço aplicado: alpha/comprimento maiores, tom mais escuro.
- Props sem frame conhecido ainda usam fallback em lobo.
- Veredito máximo PARTIAL até playtest do Christyan.
