# Mundo e ambiente (world-composition + environmental-art)

Referência do `aldenor_art_director` — não é skill própria. Usar nas
etapas 0–6 do pipeline quando a peça é mapa, cenário, bioma ou arena.
Vira skill própria só se o volume de rodadas de mundo justificar.

## Composição de mundo

- **Primeiro quadro apresenta o lugar.** Spawn/enquadramento inicial
  mostra o landmark e o objetivo; vila cortada na borda reprova.
- **Leitura de rota:** caminho, luz e valor guiam o olho p/ porta/
  objetivo (luz como leitura de nível); um foco por tela também vale
  no mundo — landmark é o foco, resto é suporte.
- **Hierarquia de bioma:** silhueta e paleta-mestra próprias por
  bioma, reconhecíveis em cinza; variação de silhueta, clareira e
  sombra de dossel — grade de árvores idênticas é textura, não lugar.
- **Densidade com intenção:** medir com `tools/densidade.mjs` e
  `tools/auditoria-mapas.mjs` (alcançabilidade inclusa); número sem
  interpretação não aprova — declarar onde é denso/vazio e por quê.
- **Uma projeção, uma luz por cena:** mundo 3/4 top-down, grade 16,
  projeção paralela (ver `luz-e-perspectiva.md`). Fachada frontal
  sobre chão top-down sem declaração = defeito.
- **Solidez junto do objeto:** objeto visual novo nasce com colisão
  declarada (ou ausência declarada) — nunca colisão invisível nem
  arte atravessável por esquecimento.

## Ambiente por bioma × horário

- Quatro modos por horário real do jogo: dia / entardecer / noite /
  Lua Sangrenta. Cada bioma prova nos 4 (folha de contato biomas ×
  horas); cenário cobre a tela inteira atrás do HP.
- Profundidade: planos frente/meio/fundo separados por valor
  (atmosfera: fundo mais pálido, menos contraste/saturação, bordas
  somem), overlap, sombra de contato sempre, partículas de ambiente
  (poeira/folha/faísca) com teto por cena e desligável.
- Tiles: grade única 16×16, sem mixel; autotile por bitmask de 8
  vizinhos → blob de 47 em código (determinístico, testável);
  gate de emenda: mapa de teste com todas as junções (ilha, lago,
  rio, penhasco, caminho) em folha de contato + tile em 3×3.
- Outline do cenário mais fraco que o dos atores; caminho/cerca com
  borda e variação, nunca faixa chapada.

## Arena de batalha

Palco frontal em perspectiva de um ponto comprimida (lente longa),
um VP declarado por cena — toda linha que recua aponta p/ ele.
Sprites não escalam por 1/z (hierarquia pequeno<player<elite<chefe
manda); quem escala é o ambiente. Proporção real player/mob/cenário;
sombra de contato sempre, projetada conforme o astro do modo.
Detalhe e números em `luz-e-perspectiva.md`.

## Gates binários (mundo)

Spawn apresenta o lugar □ · rota legível sem minimapa □ · bioma
reconhecível em cinza □ · 4 horários provados □ · emendas/autotile
provados □ · colisão declarada p/ todo objeto novo □ · densidade
medida e interpretada □. Qualquer □ vazio = reprova, volta à etapa.
