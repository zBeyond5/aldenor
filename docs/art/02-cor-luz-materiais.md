# 02 — Cor, luz, sombra, contorno, materiais

Paletas executáveis: `assets/palettes/*.json` (mestra, 7 biomas,
funcional/VFX). Este documento diz quando e por que usar cada degrau.

## Teoria antes da paleta (regra permanente)

Análogo quente carvão/bronze/marfim (30–45°), temperatura como
hierarquia (quente avança e foca; frio recua e silencia), 60-30-10,
saturação coordenada e rara. Paleta nova ou troca de matiz dominante
exige estudo de cor registrado e aprovação do Christyan — a paleta
índigo "noite" implementada e rejeitada em 2026-12-18 é o exemplo do
que não repetir: azul como identidade briga com o bronze e apaga o
amanhecer do título.

## Luz canônica

| Modo | Luz | Sombra projetada | Tint (paleta do bioma) |
|---|---|---|---|
| Dia | sol noroeste, alto | curta, para sudeste | nenhum |
| Entardecer | sol oeste, baixo | longa, para leste/câmera | âmbar 18% |
| Noite | lua nordeste, fraca | curta, para sudoeste | azul frio 34% (só tint, nunca fundo) |
| Lua Sangrenta | lua vermelha nordeste | curta, para sudoeste | vermelho 26% |

- Uma luz por cena, fixada antes do primeiro pixel. Dois sistemas de
  render de luz podem coexistir; duas direções de luz, não.
- Luz guia leitura (porta, caminho, foco mais claro), não decora:
  emissivo (janela, tocha, brasa, lâmpada do farol) é acento raro
  com halo cacheado, nunca bloom generalizado ("brega" já rejeitado).
- Mapa de luz em baixa resolução composto uma vez; gradiente radial
  cacheado e reusado; `shadowBlur`/`ctx.filter` fora do caminho
  quente; smoothing ligado só ao ampliar a luz.

## Sombreamento por material

Ordem: cor base → silhueta → 1 passo de sombra → 1 de luz → só então
specular/refletida. Vocabulário: highlight, luz, meio-tom, terminator
nítido, núcleo de sombra **interno** (não no contorno), luz refletida
(nunca mais clara que o meio-tom), oclusão de contato, sombra
projetada. Área luz/sombra 60/40–70/30, nunca 50/50.

- Rampa de 3–5 degraus por material, da paleta do bioma; saturação
  maior nos meios; sombra gira para o ambiente e dessatura, luz gira
  para amarelo/laranja. Nunca sombrear com preto; oclusão é 1 passo
  abaixo do núcleo — preto chapado vira buraco/quadrado.
- Pillow shading (sombra em volta de tudo), banding (degraus
  paralelos ao contorno) e AA externo suave são defeitos nomeados na
  bancada e reprovam.

## Contorno, saturação, contraste — orçamentos

- Contorno seletivo quente (outline do bioma no JSON): ator forte,
  prop médio, cenário fraco ou nenhum onde o valor separa. Contorno
  preto puro em tudo achata a hierarquia ator×cenário.
- Saturação: ≤5% da tela; acento do bioma ≤3%; marfim vivo só no
  foco/texto. Banner, toast ou HUD nunca é o elemento mais saturado
  da tela de jogo (ciano arcade "JORNADA RETOMADA" é o anti-exemplo).
- Contraste: foco = maior contraste de valor; fundo perde contraste,
  saturação e detalhe com a distância. Informação funcional e texto
  ≥4,5:1 (DESIGN.md); cor nunca é o único canal.

## Materiais (como cada um se desenha)

| Material | Leitura | Regra |
|---|---|---|
| Madeira | veios horizontais raros, nós 1px, topo mais claro | rampa `architecture`/`path` do bioma; tábua sem veio em tudo |
| Pedra | blocos com junta escura 1px, face sul clara, topo pálido | junta não vira grade xadrez; variar tamanho de bloco |
| Telha | fileiras com sombra sob cada fileira, terracota em Pedraverde | água sul > norte em valor |
| Metal/bronze | 1 highlight curto + meio quente + sombra marrom | nunca gradiente arco-íris; bronze vivo é ação/recompensa |
| Couro/tecido | massa fosca, dobra = 1 linha de sombra | sem brilho especular |
| Osso/marfim | quente, sombra âmbar, nunca branco puro | dente cartoon branco destrói o tom: osso sombreado e pequeno, ou nenhum |
| Cristal/brasa | núcleo claro pequeno + halo VFX | saturação orçada; é acento, não chão |

## Vegetação, arquitetura, água, terreno

- **Vegetação:** massa primeiro (copa/arbusto como forma), detalhe
  depois (3–5 folhas claras no topo noroeste). Grama: base da rampa
  `ground` com tufos esparsos e variação de valor em manchas grandes;
  xadrez de dois verdes tile a tile reprova. Flor é acento ≤1%.
- **Arquitetura:** face sul legível (porta, janela emissiva à noite),
  topo achatado, sombra de contato sob beiral e na base; casa é
  landmark, não carimbo — variar telhado, anexo, prop de vida
  (lenha, cerca, varal) sem poluir a rota.
- **Água:** rampa `fluid` do bioma; superfície com 2–3 brilhos
  horizontais animados por VFX, margem com espuma/areia molhada de
  1px, reflexo = silhueta escura simplificada, nunca espelho
  fotográfico. Água parada sem movimento reprova (VFX sempre).
- **Terreno:** caminho é terra batida da rampa `path` com borda
  irregular (autotile/blob 47 quando houver), não faixa chapada;
  penhasco mostra face + sombra; transição entre terrenos tem peça
  de borda/canto provada em folha 3×3, diagonal incluída.
- **Subterrâneo** (Cripta, Minas, Coração, Galeria): escuridão é
  valor baixo + luz pontual que fura, não preto total; o jogador
  sempre lê chão, parede e saída.
