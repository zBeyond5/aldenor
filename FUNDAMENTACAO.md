# Fundamentação — Aldenor profissional: layout inteligente, harmonia e juice

Base: auditoria de frontend de 2026-12-12 (36 capturas + código) e três
pesquisas fundamentadas (sprites pixel-art, layout/UX de RPG, game juice),
com fontes ao final. Este documento diz **como proceder** e **por quê**.

## A tese em uma frase

O Aldenor já tem conteúdo, sistemas e motor de juice; o que falta para
parecer profissional é **leitura e unidade**: silhueta que se entende num
relance, uma identidade visual só do título à batalha, luz que amarra
sprite e cenário na mesma língua, e feedback com assinatura por desfecho
em dose calibrada. Polish amplifica leitura — nunca a substitui (Swink).

## Princípios que governam todas as ondas

1. **Silhueta primeiro, detalhe depois.** Em 16×16 a forma comunica e o
   interior decora. Teste: silhuetas pretas em 16px e 112px precisam se
   distinguir por espécie e patente. Quem falha ganha forma nova, não cor
   nova. Automatizável como teste.
2. **Contorno colorido (sel-out), não preto puro.** Tom escuro da rampa de
   cada material, 1px na fonte, só nos atores (herói, inimigos, itens) —
   cenário sem contorno ou leve, para o olho achar o que importa. Em fundo
   escuro, contorno clareia ou ganha rim de luz (casa com a B1).
3. **Rampas de 3–4 tons por material com hue-shifting.** Sombra gira para
   o frio, luz para o quente, extremos tingidos, valor antes de matiz
   (teste em escala de cinza). Uma direção de luz para todos os assets.
   Disciplina tipo GBA (15 cores por sprite) como estética.
4. **Harmonia é proporção e gramática única.** Paleta limitada com função
   por cor, 60-30-10 com um acento complementar reservado a herói,
   objetivo e perigo; temperatura de luz consistente entre regiões (muda o
   color script, não a gramática); título, mundo e UI falando a mesma
   língua — a identidade já existe na tela inicial, o trabalho é
   estendê-la ao jogo.
5. **Patente visual.** Comum, elite e chefe se distinguem sem ler o nome:
   escala (7× / 8× / 8–10× ou mapa maior), aura/anel, cor-assinatura
   reservada, traço de silhueta exclusivo do chefe.
6. **Batalha é uma decisão, não um inventário.** Lei de Hick: 4–5 verbos
   no primeiro nível (Atacar dominante na zona do polegar), divulgação
   progressiva para habilidades/itens, HP/MP do herói junto aos comandos,
   intenção do inimigo como elemento de primeira classe, centro da tela
   livre para a cena. Agrupar e demover, nunca amputar função.
7. **Layout de retrato por zonas.** Terço inferior = ação; meio =
   conteúdo; topo = informação somente-leitura. Alvos ≥44px, HUD de
   exploração <15% da tela, 9 abas viram 4–5 destinos agrupados, números
   tabulares e slots fixos para o layout não dançar.
8. **Juice é dose e assinatura.** Evidência empírica (Kao 2020, N=3.018;
   CHI 2024): None e Extreme perdem para Medium/High; feedback dependente
   de sucesso motiva, amplificação uniforme reduz agência. Cada desfecho
   (acerto, crítico, bloqueio, kill, loot por raridade) com assinatura
   própria de som, movimento e número; tier máximo reservado ao raro.
9. **Som é o juice mais barato.** Camadas por evento (whoosh + impacto +
   grave), pitch variado ±5–10%, confirmação antes do olho processar.
10. **Tudo com interruptor e A/B no aparelho do dono.** Juice se calibra,
    não se decreta (Jonasson & Purho). Reduzir Movimento/Flashes sempre
    vence; escolha do jogador vence o sistema.

## Procedimento (ondas refinadas pela pesquisa)

### Onda 1 — Leitura (defeitos objetivos + fundação visual)
Rostos Tier 2 corrigidos; pixel/coluna soltos removidos; âncora por
sprite; **contorno colorido automático** no cache; **teste de silhueta**
automatizado; patente visual (elite com aura/escala, chefes maiores);
batalha em retrato sem vazio e sem barra duplicada, herói visível no
desktop. *Por quê primeiro:* é o maior ganho por esforço e expõe, com
evidência, quais monstros precisam de forma nova.

### Onda 2 — Harmonia (paleta, luz, identidade)
Rampas nomeadas por material com hue-shifting + teste de paleta; color
script por região/horário (B1 já entrega a base); tokens semânticos únicos
e poda do CSS morto; Cinzel nos títulos de painel, um ouro só, componentes
únicos de botão/toggle/painel; ícones num sistema só (SVG de traço).
*Por quê:* harmonia é o "prazeroso de olhar" contínuo, entre batalhas;
sem tokens e poda, cada ajuste futuro custa o triplo.

### Onda 3 — Personagem e monstros (forma e equipamento)
Equipamento em camadas assadas no cache (arma/escudo/elmo/armadura →
micro-detalhes → raridade por material/gema e aura de set), raridade lida
pelo material, não por forma nova; redesenho de forma só dos que falharem
no teste de silhueta (Rainha, Salamandra, Caranguejo, Brigão, Afogado,
Malachar), já nascendo com rampa e contorno certos; idle por tipo
(voador paira, gelatinoso achata, humanóide respira), antecipação de
ataque inimigo, morte com dissolução na cor do monstro.

### Onda 4 — Decisão e cerimônia (layout inteligente + juice assinado)
Batalha agrupada em verbos com divulgação progressiva e status junto da
decisão; menus agrupados em 4–5 destinos; assinatura distinta por
desfecho no stack de juice existente; som em camadas; números de dano com
hierarquia; barra de HP com rastro; cerimônia de recompensa (loot por
raridade, contadores rolando, level up com carimbo, toast de quest
entregue); UI com vida contida (easing tokenizado, overshoot só no raro);
transições com intenção numa escala de 3 durações; acessibilidade
(trap de Tab no título, progressbar, região viva enxuta).

## O que evitar
Juice extremo uniforme; efeito cobrindo telegraph ou silhueta; UI e
perigo na mesma cor; contorno preto fechado em tudo e no cenário;
dithering em sprite pequeno; degradê com preto/branco; recolor de outra
espécie como inimigo novo; chefe só com HP maior; glifos/emoji como
iconografia; HUD permanente com tudo visível; feedback só por cor ou só
por som; copiar o estilo de Persona/Sea of Stars em vez do princípio.

## Aceite de cada onda
Testes Node e smokes verdes; capturas retrato/desktop antes/depois;
leitura validada em escala de cinza e no tamanho real; FPS e sensação
decididos no aparelho do dono, com flag de A/B quando o visual muda de
forma ampla. Save, gameplay e balanceamento intocados em todas as ondas.

## Fontes principais
- Juice: Jonasson & Purho, *Juice It or Lose It* (2012); Swink, *Game
  Feel* (2008); Nijman/Vlambeer, *The Art of Screenshake* (2013); Kao
  (2020) e CHI 2024 sobre dose de juice.
  https://gdad.wiki/wiki/sources/source-juice-it-or-lose-it ·
  https://gdad.wiki/wiki/game-design/systems-design/game-feel ·
  https://www.outbrick.site/blog/game-feel-and-juice
- Sprites: Derek Yu (pixel art tutorial), Lospec, Adobe (paleta e
  hue-shifting), Fatshark (hierarquia de inimigos), Stardew Valley Wiki
  (equipamento em camadas), disciplina de paleta do GBA.
  https://www.derekyu.com/makegames/pixelart.html ·
  https://pixor.art/learn/outlines/ ·
  https://gridwright.dev/blog/pixel-art-shading-ramps/ ·
  https://forums.fatsharkgames.com/t/darktide-101-enemy-character-art-dev-blog/105178
- UI/UX: lei de Hick e divulgação progressiva; análises de Persona 5
  (unidade de identidade); zonas do polegar (Hoober); Apple HIG/Material
  (alvos); Game Accessibility Guidelines; WCAG 2.2.
  https://gameaccessibilityguidelines.com/full-list/ ·
  https://mechanicsofmagic.com/2022/04/23/visual-design-of-games-persona-5/ ·
  https://gamedesign.gg/articles/mobile-game-ux-design/
- Harmonia/paleta: paleta limitada e proporção 60-30-10, valor antes de
  matiz, temperatura de luz.
  https://pixeli.pebbly.space/knowledge/rules/21-limited-and-platform-palettes ·
  https://aigamedev.ai/tutorials/game-color-palette-hue-shifting/
