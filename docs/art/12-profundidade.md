# Profundidade + Costa reconstruída (?art=pro)

Christyan não aprovou a migração integral sutil e pediu mais
profundidade; depois apontou buracos de água/escada/portas na Costa.

- Camadas: fundo distante em paralaxe 0.35x (silhuetas por bioma:
  árvores, arcos, mastros, vigas, rochas) + véu atmosférico;
  meio = tiles com AO de contato, face sul de parede, bevel de
  laje, água funda/rasa por vizinhança e espuma só na margem;
  primeiro plano oclusor 1.18x nos cantos + vinheta sul.
- Névoa em 3 planos com velocidades distintas (paralaxe), luz
  localizada distante à noite, sombra projetada/contato por
  horário reforçada. Reduce-motion para deriva/balanço; low
  quality reduz faixas. Estático entra no cache de tiles;
  dinâmico ≈ dezenas de rects + ≤3 drawImage de névoa.
- Costa: tiles redesenhados no modo Pro — poças de maré naturais
  sem moldura branca, mar com margem coerente, areia úmida junto
  à água, tábuas de destroço com pregos/corda, penhasco com face
  sul e cracas, portal como escada de pedra. Escada do Farol com
  espelho/corrimão, torre partida maior assentada, porta com arco
  de pedra/ferragem/luz, placas e ponte refeitas.
- Grade, colisão, quests, posições, save e coop intactos; layout
  lógico NÃO mudou. Baseline/hybrid/signature e padrão intactos.
- Rejeições olhadas: polish antigo redesenhava moldura branca
  (desligado no Pro), espuma em 4 lados virava quadro (crescente),
  centro do mar em quadrado (faixa), fundo tímido (alpha maior).
- Lacuna: capturas de Farol/Minas/Coração/Galeria recusadas pela
  validação do save de captura; código cobre os mapas (mesma
  camada), prova visual pendente. PARTIAL até playtest/aprovação.
