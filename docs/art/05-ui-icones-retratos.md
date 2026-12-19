# 05 — UI, ícones, retratos (ponte com o DESIGN.md)

A interface obedece ao `docs/handoff/DESIGN.md` (materiais carvão/
bronze/marfim, tokens, peso em 3 níveis, 5 abas, tipografia por
papéis, portão de captura). Aqui só o que é **arte** dentro dela.

## Ícones
- Um estilo só: glifo pixel na grade 16×16, traço 2px, cantos retos,
  marfim sobre carvão ou carvão sobre bronze; luz do noroeste como
  no mundo. Ícone de linha fina estilo Lucide reprova.
- Silhueta primeiro: em 16px reais e em preto sólido, o glifo diz o
  que é. Detalhe interno é 1 sombra + 1 luz, nunca textura.
- Slot vazio: silhueta do item em carvão claro a 40% (nunca azul).
  Item real: sprite em escala inteira + filete de raridade + losango.
- Ação importante nunca é ícone sozinho: ícone + rótulo.
- Conjunto novo prova em folha de contato lado a lado: mesmo traço,
  mesmo peso, mesma luz — um ícone "mais bonito" que os irmãos é
  deriva e reprova.

## Retratos
- 48×48 lógicos (3×3 tiles), mesma grade, paleta e luz do mundo;
  rosto no terço superior, olhar para o jogador ou 3/4 consistente
  por personagem. Retrato é o personagem maior, não outra pessoa:
  mesma silhueta de cabelo/roupa do sprite 16×24.
- Fundo do retrato: carvão do DESIGN.md ou cena do bioma dessaturada;
  nunca azul órfão atrás de sprite/slot (defeito histórico).
- Expressão por sobrancelha/fenda de olho e boca de 2–3px; olho
  redondo cartoon e pele com gradiente fotográfico reprovam.

## HUD e banners sobre o mundo
- Mundo ocupa ≥75% da tela em exploração; HUD é instrumento, não
  painel. Joystick carvão translúcido com miolo bronze gasto, visível
  sobre qualquer bioma (provar sobre grama, areia e pedra escura).
- Banner/toast usa material do sistema (carvão/bronze/marfim) e
  nunca é o elemento mais saturado da tela; duas mensagens nunca
  disputam a mesma faixa ao mesmo tempo.
- Desktop é apresentação própria ou moldura intencional (fundo do
  mundo, HUD ancorado ao canvas) — vazio azul-marinho com HUD
  flutuando reprova, mesmo com mobile perfeito.
- Interface de quests anterior é mantida por decisão do Christyan e
  fica fora de varreduras de abas; arte nova nela segue este arquivo
  sem redesenhar o fluxo.
