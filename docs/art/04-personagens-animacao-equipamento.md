# 04 — Personagens, animação, equipamento, legibilidade

## Silhueta por família
- Preto sólido em tamanho real identifica a família (herói, aldeão,
  guarda, mercador, mob, elite, chefe) e, dentro dela, o indivíduo
  importante (Eldrin não é "um aldeão de outra cor").
- NPC tem silhueta própria (chapéu, bengala, avental, postura), não
  recolor do mesmo corpo. Mob se distingue do cenário em cinza.
- Direções: frente, costas, lado (espelhado) no mínimo; diagonal é
  pose de movimento, não sprite novo, salvo exceção registrada.

## Animação
- Poses-chave legíveis > quantidade de frames. Membros articulam
  (braço/perna/arma com pivô), nunca balanço de corpo inteiro como
  substituto — prova é na batalha/mapa real, não na bancada.
- Ciclos: idle com respiro de 1px + VFX ambiente quando couber;
  andar com contato de pé e sombra que acompanha; ataque com
  antecipação curta, golpe legível e retorno; dano com flash+recuo;
  morte completa antes do card (morte SAO ~1s aprovada).
- Cadência coerente entre famílias: mob não anima a 24fps num mundo
  de 8fps. Subpixel de movimento só via posição, nunca via desenho
  borrado.
- Reduzir movimento/flashes tem interruptor global e cobre toda
  animação nova desde o nascimento.

## Equipamento veste, não apaga (gate do herói equipado)
Anti-exemplo medido: Kael com set da Lua virando mancha branco/ciano
com aura — silhueta, rosto e arma somem. Regras:
- Com o set mais raro equipado, em 390×844: rosto/fenda, contorno do
  corpo e arma continuam legíveis; aura é acento ≤ área do corpo,
  nunca véu sobre o sprite.
- Overlay por slot segue a pose e a luz canônica; peça nova prova em
  todas as direções e na pose de ataque, não só parado de frente.
- Raridade lê por filete+losango+nome na UI e por material/acento no
  mundo; brilho crescente tem teto — lendário não é holofote.
- Aparência e equipamento do parceiro coop reusam o mesmo caminho
  (`pubEquip` serializável): arte nova não quebra esse contrato.
- Nomes finais de equipamento da Lua são decisão aberta do Christyan;
  arte não antecipa nome nem ícone definitivo sem ele.

## Intenção e informação sobre a cabeça (aprovado, manter)
- Intenção inimiga abreviada acima da cabeça; nome/vida preservados;
  buffs/debuffs abaixo; sem círculo amarelo genérico.
- Intenção em fonte funcional distinta do nome, com **cor+forma** por
  ação (atacar vermelho/ponta, defender azul/escudo, cura
  verde/ascendente — semântica em `functional-vfx.json`).
- Texto de combate nunca é o elemento mais saturado da tela; número
  de dano lê por valor e movimento, não por arco-íris.
