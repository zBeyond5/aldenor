# 03 — Identidade dos 7 biomas (reconhecível sem HUD)

Teste de aceitação: captura 390×844 **sem HUD, sem nome, sem
minimapa**, em qualquer horário. Quem conhece o jogo diz onde está;
quem não conhece descreve um lugar distinto dos outros seis. Se duas
capturas de biomas diferentes forem confundíveis em cinza **e** em
cor, um dos dois está errado. Paleta executável de cada bioma:
`assets/palettes/<bioma>.json`.

Regra comum: 60% material dominante do bioma, 30% secundário, acento
≤3%; silhueta própria antes de cor; elemento vivo animado por VFX
(água, brasa, poeira, névoa, folha) em todo bioma.

## 1. Pedraverde — vila viva em clareira quente
- **Silhueta:** casas 3×2 de telha terracota, copa redonda de carvalho,
  cerca e caminho de terra convergindo para a praça/poço.
- **Cor:** verde-musgo dessaturado + terracota; acento bronze.
- **Vivo:** folhas caindo, fumaça de chaminé, janela acesa ao entardecer.
- **Nunca:** floresta de árvores idênticas em grade ocupando metade da
  tela; grama xadrez; vila cortada no enquadramento inicial.

## 2. Cripta Sombria — pedra funerária e chama de vela
- **Silhueta:** sarcófagos, arcos baixos, pilares quebrados, grades.
- **Cor:** violeta-cinza frio sobre carvão quente; osso marfim;
  acento âmbar de vela. Verde só como musgo morto dessaturado.
- **Vivo:** chama tremulando, poeira em feixe, névoa baixa.
- **Nunca:** dungeon azul-marinho genérica; preto total sem leitura
  de chão/saída; caveira cartoon.

## 3. Costa do Naufrágio — areia, mar gasto, madeira de naufrágio
- **Silhueta:** casco quebrado inclinado, mastros, rochas, palmeira/
  arbusto torto pelo vento, vela marfim rasgada.
- **Cor:** areia pálida dominante, mar verde-azulado gasto, madeira
  cinza-marrom; acento coral/terracota raro.
- **Vivo:** espuma na margem, onda animada, gaivota distante.
- **Nunca:** praia tropical saturada de cartão-postal; água ciano.

## 4. Minas de Brasa — basalto quente e brasa
- **Silhueta:** escoramento de madeira, trilhos, vagão, veios na rocha.
- **Cor:** basalto marrom-quente; laranja de brasa é a **única**
  saturação alta e fica ≤3% (fissura, forja, lava pontual).
- **Vivo:** faísca subindo, brasa pulsando, poeira quente.
- **Nunca:** caverna laranja inteira; lava como chão comum.

## 5. Coração da Mina — rocha negra, ouro, cristal-ember
- **Silhueta:** câmara ampla, cristal grande como landmark, veios de
  ouro convergindo para o coração.
- **Cor:** quase-negro violeta, ouro bronze nos veios, vermelho
  profundo do cristal; é o bioma mais escuro e o de maior contraste
  pontual — clímax, não rotina.
- **Vivo:** pulso lento do cristal (respeita reduzir flashes), motes.
- **Nunca:** repetir Minas de Brasa mais escura; cristal roxo arcade.

## 6. Farol Partido — penhasco, torre marfim rachada, mar de tempestade
- **Silhueta:** torre alta rachada como landmark vertical único,
  penhasco em degraus, escada externa.
- **Cor:** cinza-quente de penhasco, marfim gasto da torre, mar
  ardósia-esverdeado dessaturado; acento bronze da lâmpada.
- **Vivo:** feixe da lâmpada varrendo (quando acesa), spray de onda,
  vento em arbusto.
- **Nunca:** farol listrado vermelho/branco de brinquedo; céu azul
  limpo de meio-dia como identidade.

## 7. Galeria Inundada — pedra molhada espelhada em água profunda
- **Silhueta:** galeria de mina com trilho submerso, escoramento
  caído, passarelas de tábua sobre a água.
- **Cor:** verde-profundo de água + pedra molhada escura; fungo
  pálido é o brilho raro (≤1%), nunca neon.
- **Vivo:** gota caindo com anel na água, reflexo tremulando, névoa.
- **Nunca:** pântano genérico; água transparente de piscina; cogumelo
  luminoso saturado estilo arcade.

## Arena de batalha por bioma
Mesma identidade, palco frontal (01): fundo em dois planos com a
silhueta-assinatura do bioma, chão da rampa `ground`/`path`, acento
do bioma no detalhe — e os 4 modos de horário (dia/entardecer/noite/
Lua Sangrenta) aplicados como tint+ luz da tabela de 02, sem repintar
o cenário quatro vezes. Cenário cobre a tela atrás do HP.
