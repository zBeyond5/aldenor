# Rejeicoes internas — Pedraverde B/C (fases 4-6+14)

Quem rejeita e o pipeline, nao o Christyan (ART_DIRECTION.md). Veredito
maximo PARTIAL ate o playtest no aparelho.

## Do pack Ninja Adventure (CC0) — nao entrou
- Personagens ninja/samurai e monstros tematicos: a leitura "ninja"
  sobrevive ao recolor; Pedraverde e vila medieval, nao dojo.
- Casa em ruina abandonada, estatua de sapo, estante/livros de interior,
  coracao de UI, armas: fora do escopo da vila ou de outro sistema.
- Blocos de chao neve/gelo/lava/areia saturada: bioma errado.
- Particulas rosa, fontes, musicas, SFX, projeto Godot: fora do subconjunto.
- O pack inteiro nunca entra no repo: so 8 arquivos-fonte no cache local
  e o subconjunto recortado/recolorido commitado.

## Da bancada original (C) — iteracoes rejeitadas
- v1: casas originais com telhado chapado e parede marfim vazia
  (pillow/flat); corrigido com vertente NW/SE, fileiras de telha,
  enxaimel, floreira e base de pedra.
- v1: copa original escura e speckled (blob); clareada para casar com
  as arvores B e speckle reduzido.
- v1: grama/caminho B claros demais (rampa no topo); fator de
  luminancia por hint ajustado (ground 0.92, path 0.88).
- v1: quantizacao deslocava cor ja valida da paleta; virou identidade
  para cor da paleta e mapeamento so para cor fora dela.
- v1: atlas hibrido 256x512 metade vazio; packing escolhe a largura
  deterministica de menor area (384x256).
- Fumaca de chamine como pedra tan: refeita em marfim; continua
  decorativa (overhead), nao substitui VFX com surgimento/fim no jogo.

## Validacao visual A/B/C (2026-12-18, capturas abc-*)
- house-thatch REJEITADA e removida: montanha de musgo verde com
  buracos, 64x96 sobre pegada 3x2. B usa house-barn recortada
  64x64 com hint architecture-clean (musgo -> telha quente),
  espelhada na segunda casa.
- flower-anim REJEITADA como decor de chao: flor de 16px virava
  quadrado branco; flor de chao so miuda/rara (flowers-original).
- well-round (donut top-down) e fallback generico de prop REJEITADOS
  no renderer: placa/jardim viravam circulos; originais essenciais
  (placa, flores, poco, barril, barraca) entraram tambem no atlas B.
- Arvore em todo tile T REJEITADA: parede de copas blob escondia
  heroi/caminho. Floresta de borda = ~42% arvores + sub-bosque +
  chao escuro; grande so no fundo; copa ao sul do heroi esmaece.
- Grama-original alternada e path-pale REJEITADAS no chao: xadrez e
  manchas claras. Base unica ponderada, caminho de terra unico.

## Pendente de olho humano
- Porco B le como animal de fazenda apos recolor; animacao e so idle
  de 2 frames, sem direcoes.
