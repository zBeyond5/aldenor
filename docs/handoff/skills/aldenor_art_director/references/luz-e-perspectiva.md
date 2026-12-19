# Luz, sombreamento e perspectiva

Referência do `aldenor_art_director`. Fontes e correções registradas
em 2026-12-18 (pesquisa + playtest do Christyan); regra nova entra
com fonte e data.

## Sombreamento pixel art

- Fixar a luz antes do primeiro pixel e nunca mover; uma luz domina,
  área iluminada/sombra ~60/40 a 70/30, nunca 50/50.
- Vocabulário: highlight, luz, meio-tom, terminator nítido, núcleo de
  sombra (dentro, não no contorno), luz refletida (nunca mais clara
  que o meio-tom), oclusão de contato, sombra projetada.
- Hue-shift sempre: sombra gira p/ o ambiente (azul/violeta) e perde
  saturação; luz gira p/ amarelo/laranja. Nunca sombrear com preto.
- Rampa pequena por material (3–5 valores), saturação maior nos
  meios. Ordem: cor base → silhueta → 1 passo de sombra → 1 de luz →
  só então specular/refletida. Pillow shading é defeito.
- Oclusão forte demais lê como buraco: 1 passo abaixo do núcleo.
- Cor: teoria antes de paleta; análogo quente carvão/bronze/marfim
  (30–45°), temperatura como hierarquia, 60-30-10, saturação
  coordenada, acento raro. Paleta índigo/"noite" já foi rejeitada.

## Iluminação em Canvas (sem shader)

Da mais barata à mais cara: tint global por hora/bioma (multiply/
overlay em baixa resolução) → luzes pontuais cacheadas (gradiente
radial pré-renderizado, `screen`/`lighter`; nunca gradiente por
frame por luz) → mapa de luz em 1/4–1/2 da resolução composto 1×/
frame (sombras falsas nele) → emissivos (janela/tocha/magia/Lua) →
atmosfera (névoa em faixas, vinheta discreta, partículas com teto).
Smoothing off p/ sprite; on **só** ao ampliar o mapa de luz.
Sem `shadowBlur`/`ctx.filter`/`getImageData` no caminho quente.
Dois renderizadores de luz existentes devem declarar a mesma
direção de luz. Custo: `aldenor_rendering_performance`.

## Perspectiva declarada

- Horizonte = nível do olho; VP sobre o horizonte; paralelas que
  recuam convergem p/ ele. Tamanho aparente ∝ 1/z; base mais alta no
  quadro = mais longe. Pistas somam: overlap, tamanho relativo,
  altura no campo, gradiente de textura, atmosfera, sombra de
  contato (prende ao chão) e projetada (direção da luz).
- Atmosfera: com a distância valor sobe p/ o céu, contraste e
  saturação caem, temperatura esfria (entardecer puxa p/ âmbar),
  detalhe some. Teste: apertar os olhos — planos separam por valor.
- **Mundo/exploração:** 3/4 top-down, projeção paralela, grade 16,
  uma luz. Objeto em pé mostra topo achatado + frente; personagem
  mais alto que a célula, pés na célula. Sprite mesmo tamanho onde
  estiver — VP real é p/ arte de quadro inteiro.
- **Arena:** palco frontal, um ponto comprimido (lente longa ~1.2:1).
  Quadro lógico 480×320, horizonte/VP em (240,150), junção chão/
  fundo em y=210 (borda traseira, não horizonte), player pés 298,
  mob pés 202; sprites não escalam por 1/z, o ambiente escala via
  `battlePerspF(y)=(y-150)/170`. Sombra projetada muda com o astro
  (dia sol à esquerda → sombra à direita; entardecer atrás → p/ a
  câmera; noite/lua à direita → à esquerda).
- Erro que isto corrige: cada elemento com VP implícito próprio =
  profundidade contraditória. Um VP declarado por cena; conferir na
  captura prolongando as linhas mentalmente.

## Lições de bancada (não repetir)

Asa lê por dedos longos + membrana côncava em arcos (triângulo
rígido lê como vela); dente branco cartoon destrói o tom; chifre
grosso lê como orelha; olho redondo cartoon idem — fenda com pupila
vertical. Ver a imagem antes de entregar: folha de contato **e**
tela real, olhados pelo próprio agente.

## Convenção 3/4 das casas de Pedraverde (Christyan, 2026-12-19)

Toda criação futura de asset de mapa nasce como as casas da vila:
desenho 2D em três planos pintados que o cérebro lê como volume —
(1) topo visto de cima (telhado/copa/tampo), (2) face sul frontal
vertical (parede enxaimel, porta, janela), (3) fundação/base e
sombra assentando a massa no chão. Asset com um plano só é imagem
plana e reprova; não é 3D nem 2.5D, é a convenção 3/4 top-down.
Vale para casa, árvore, rocha, destroço, farol, escada, porta e
props, em todos os biomas, coerente com os personagens atuais
(modelos antigos mantidos).

## Luz global, reflexo e sombra por silhueta (2026-12-19)

- Uma configuração global de iluminação é a fonte única: céu por
  horário (dia/entardecer/noite/Lua) + fontes locais reais do mapa
  (tocha, janela, forja, vela, fogueira, lanterna, portal), com
  falloff. Shading, sombra, poça de luz e reflexo leem a mesma
  conta — sincronia por construção, nunca cada um por si.
- Sombra projetada é a silhueta real do asset (alfa) deitada no
  chão por shear a partir do pé, direção/comprimento da conta de
  luz, penumbra esfumaçada em bandas de tom (gradiente, nunca
  bloco forte nem elipse oval), contato firme na base. Tamanho em
  px e silhueta do asset determinam largura/comprimento/penumbra.
- Reflexo/rim sutil na borda do sprite voltada à luz resultante,
  na cor mista da conta, esquentando perto de fonte local; sprite
  reage à configuração global, não a ajuste manual por cena.
- Fluxo obrigatório: pesquisar a técnica correta em fonte
  primária, fundamentar, declarar limitações, implementar pelo
  meio correto, validar com crítica nomeada + validação
  independente. Véu/tint não é a técnica pedida.
