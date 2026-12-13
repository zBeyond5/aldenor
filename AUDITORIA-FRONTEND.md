# Auditoria de frontend — Aldenor (2026-12-12)

Método: tour visual em retrato (390×844) e desktop (1280×720), 36 capturas
(título, configurações, criação, diálogo, exploração, 9 abas do menu,
Cripta, batalha contra o Rei Esqueleto) + três auditorias de código em
paralelo (monstros, equipamento visível, UI/UX). Somente leitura; nada foi
alterado. Capturas em `~/workspace/aldenor-auditoria/`.

## Vereditos

1. **Monstros "sem sentido": procede, concentrado no Capítulo II.** Os do
   Capítulo I são simples mas legíveis (slime e morcego bons). Os novos
   foram feitos rápido: Brigão é um goblin recolorido, Afogado é um
   esqueleto ciano, Harpia Rainha tem **três olhos** e asas que leem como
   maria-chiquinhas, Cultista e Capataz têm 4 marcas no rosto, Salamandra
   lê como sapo, Caranguejo é mancha monocromática sem pinças, Forjador
   Cego tem olhos normais e martelo desconectado, Malachar lê como
   mascote fofo. Causas sistêmicas: nenhum sprite tem contorno nem
   sombreamento (em batalha a 7× a chapação grita), âncora no chão
   inconsistente (aranha/salamandra/caranguejo flutuam sobre a sombra),
   chefes Tier 2 do mesmo tamanho de inimigos comuns, elite sem nenhuma
   distinção visual, animação idêntica para todos (bob genérico, sem pose
   de ataque nem morte).
2. **Equipamento invisível: procede.** Dos 8 slots, só a arma aparece, só
   pós-cerimônia, forma genérica fixa sem raridade, duplicando a espada
   embutida no sprite (arco + espada fantasma). Os outros 7 slots,
   raridade e set completo são invisíveis no herói em exploração, batalha,
   retrato e tela inicial. A arquitetura (mapas de caracteres + paleta +
   cache) permite assar equipamento como camada visual com custo zero por
   quadro.
3. **UI: acima da média, problema é consolidação.** Duas identidades
   (título Cinzel/ouro/ardósia × jogo Press Start/carvão/aço), CSS em 5
   camadas históricas com regras mortas e 133 cores fora dos tokens,
   batalha sem hierarquia (até ~15 botões no mesmo peso, sem HP/MP do
   herói no painel), ícones em três sistemas (SVG, glifos Unicode que
   viram emoji no Android, canvas). Evidência visual: batalha em retrato
   com vazio escuro enorme entre cena e painel e barra do chefe duplicada;
   no desktop o painel cobre o herói; exploração com árvores em grade
   repetitiva e mensagens empilhadas sobre o cenário.

## Plano priorizado de refinamento

### Onda 1 — defeitos objetivos (rápido, alto impacto)
- Corrigir rostos Tier 2 (2 olhos), pixel solto do Golem, coluna solta da
  Salamandra.
- Âncora por sprite (`anchorY`) para ninguém flutuar sobre a sombra.
- Contorno automático da silhueta via cache (1px, tom escuro) — um
  contorno para todos sem tocar nos mapas.
- Elite visível (escala, aura no chão); chefes Tier 2 maiores (8–9×).
- Batalha em retrato: eliminar o vazio, remover barra duplicada do chefe,
  herói visível no desktop.

### Onda 2 — equipamento visível (fases)
1. Arma/escudo/elmo/armadura como camadas de mapa de caracteres compostas
   no cache do sprite, com raridade na gema/acentos, arma também antes da
   cerimônia, fim da espada fantasma, âncoras por pose de batalha. Elmo
   equipado vence o cabelo; armadura realça sobre o traje da criação sem
   apagar a cor escolhida.
2. Botas/luvas/amuleto/anel (micro-detalhes, legíveis em batalha/retrato).
3. Raridade com brilho determinístico, set 2/4/6/8 com aura dourada
   crescente, retrato e tela inicial incluindo equipamento.

### Onda 3 — redesenho dos piores monstros
Rainha/Harpia (penas em camadas, bico, coroa), Salamandra em perfil,
Caranguejo com pinças e placas, Brigão e Afogado com sprites próprios,
Malachar com asas ligadas e focinho; depois esqueleto com costelas em
espaço negativo, lobo com focinho, aranha articulada, cultista/capataz/
forjador com silhuetas distintas, arqueiro com arco curvo. Sistema: rampa
de 3 tons por material, idle por tipo, morte com dissolução, teste
automatizado de sprite (letras ⊆ paleta, âncora).

### Onda 4 — sofisticação de UI
Unificar identidade título↔jogo (tokens de ouro/fundo, Cinzel nos títulos
de painel), batalha agrupada com HP/MP do herói e atalhos visíveis, podar
CSS morto e consolidar camadas, ícones num sistema só (SVG), feedback que
falta (toast de quest entregue, pulso de dano, HP baixo), tela de fim na
gramática do título, acessibilidade (trap de Tab nas folhas do título,
`role="progressbar"`, região viva enxuta).

## Restrições
Nenhuma onda toca save, gameplay ou balanceamento. Seletores dos smokes
preservados. Retrato mobile é o formato de aceite; o aparelho do dono
decide leitura e FPS.
