# ART_DIRECTION.md — Autoridade artística permanente do Aldenor

> Fases 3+10 do pipeline de arte (2026-12-18). Este documento é a
> **autoridade** sobre como o Aldenor parece: resolução, escala,
> perspectiva, luz, cor, biomas, personagens, UI, VFX e o gate que
> aprova ou rejeita qualquer peça visual — desenhada por código, por
> editor, licenciada ou gerada por IA tratada.
> Veredito máximo **PARTIAL** até o playtest do Christyan no aparelho.

## Precedência e como usar

1. Decisão explícita do Christyan (registrada) manda sobre tudo.
2. `AGENTS.md` (regras permanentes do repo) > este documento >
   `docs/handoff/DESIGN.md` (interface) > skills de produção >
   preferência de rodada.
3. Conflito entre este documento e uma tela/asset existente: o
   documento manda e o asset é corrigido na entrega — ou a exceção é
   registrada aqui, com captura e motivo, **antes** de usar.
   Exceção silenciosa vira padrão; padrão sem registro é defeito.
4. Mudança de direção visual (identidade, paleta-mestra, perspectiva,
   resolução lógica) é decisão do Christyan, nunca de rodada autônoma.
5. Detalhe operacional vive em `docs/art/`; paletas utilizáveis em
   `assets/palettes/` (JSON). Este arquivo decide; os outros executam.

| Documento | Decide |
|---|---|
| `docs/art/01-resolucao-escala-perspectiva.md` | grade 16, arte maior multi-tile, proporção, projeção |
| `docs/art/02-cor-luz-materiais.md` | luz/sombra/contorno, saturação, contraste, materiais |
| `docs/art/03-biomas.md` | identidade dos 7 biomas sem HUD |
| `docs/art/04-personagens-animacao-equipamento.md` | ator, animação, equipamento, legibilidade |
| `docs/art/05-ui-icones-retratos.md` | ponte com DESIGN.md, ícones, retratos |
| `docs/art/06-vfx-e-estados.md` | VFX sempre: surgimento, reação, fim |
| `docs/art/07-gate-qualidade-ia-rejeicao.md` | pipeline, rejeição interna, gate de IA final |
| `assets/palettes/*.json` | rampas fechadas por bioma + mestra + funcional/VFX |

## Pilares verificáveis (reprovam ou aprovam, sem gosto)

1. **Legibilidade no aparelho > identidade > deleite.** Se não lê a
   390×844 em tamanho real, não entra — por mais bonito no zoom.
2. **Um foco por tela.** Só um elemento pode ser o mais claro e o mais
   saturado. Marfim vivo e saturação alta são orçamento, não enfeite.
3. **Silhueta e valor antes de cor.** Preto sólido identifica; cinza
   (squint) separa foco, meio e fundo. Cor é papel, não hex solto.
4. **Asset isolado não aprova nada.** Aprova no estado real: mapa,
   horário, HUD, equipamento, movimento.
5. **Rejeitar é o trabalho; quem rejeita é o pipeline, não o
   Christyan.** Peça que chega a ele já passou por rejeição interna
   documentada (ver `docs/art/07`).
6. **O mundo é um lugar, não uma textura.** Cada bioma se reconhece
   sem HUD, sem nome na tela e sem minimapa (ver `docs/art/03`).
7. **Todo estado tem surgimento, reação e fim** — VFX sempre que
   possível, sem esperar pedido (regra permanente, `docs/art/06`).

"Pilar" que não reprova um asset concreto não é pilar: "sombrio e
épico" reprova como critério; "marfim só no foco" aprova.

## Identidade em uma frase

Fantasia medieval quente e gasta: **carvão suave, bronze e marfim**
(análogo quente 30–45°, temperatura como hierarquia, 60-30-10),
sprites 16-bit desenhados na grade lógica de 16, luz moderna em
camada separada sobre pixel legível, mobile retrato primeiro.
32-bit foi rejeitado (2026-12-17); azul-marinho/ardósia como fundo,
ciano arcade, branco puro, preto puro como sombra e gradiente
fotográfico são proibidos em qualquer superfície.

## Resolução lógica 16 × arte maior multi-tile (decisão)

- **A unidade é o pixel lógico** e a grade do mundo é **16×16 por
  tile** (mapas 30×20, `TILE=16`). Isso não muda.
- **Arte maior não é resolução maior: é mais tiles.** Um objeto
  grande ocupa vários tiles na mesma grade — casa 3×3, árvore 2×3,
  chefe 3×2, retrato 3×3 (48×48 lógicos). Detalhe subpixel, pixel
  retangular e "mixel" (tamanhos de pixel misturados na mesma cena)
  são defeito, venham de onde vierem.
- **Pegada ≠ desenho.** Colisão mora na pegada (tiles); o desenho pode
  transbordar para o norte (telhado, copa, cabeça) sem colidir.
  Âncora é sempre o pé/base, centro horizontal da pegada.
- **Escala de exibição é inteira ou não é.** Ampliação fracionária
  gera colunas desiguais e reprova. Texto vive fora do offscreen do
  mundo, em alta resolução; luz pode ser suave, sprite não.
- Tamanhos canônicos por família e regras de transbordo:
  `docs/art/01`. Fora da tabela, só com exceção registrada aqui.

## Escala, proporção e perspectiva declaradas

- **Mundo/exploração: 3/4 top-down, projeção paralela, uma luz.**
  Chão em grade quadrada; objeto em pé mostra topo achatado + frente;
  personagem mais alto que a célula, pés na célula, cabeça sobrepõe o
  tile acima. Mesmo tamanho onde estiver — sem escala por distância.
- **Batalha: palco frontal em perspectiva de um ponto comprimida**
  (lente longa), um VP declarado por cena; quem escala é o ambiente,
  não o sprite (hierarquia pequeno < player < elite < chefe manda).
  Detalhe e números em `docs/art/01`.
- **Título/backdrop: quadro inteiro** pode ter VP real e perspectiva
  atmosférica; é pintura de cena, não grade de jogo.
- Misturar projeções na mesma cena (fachada de palco sobre chão
  top-down, árvore frontal carimbada) é o defeito que esta declaração
  existe para reprovar. Uma projeção por cena, declarada antes do
  primeiro pixel.

## Luz, sombra, contorno, saturação, contraste

- **Uma luz domina, fixada antes do primeiro pixel e nunca movida**
  dentro da cena. Mundo: luz do noroeste, sombra projetada para
  sudeste; modos de horário mudam a luz do mapa inteiro, não a de
  cada objeto (tabela em `docs/art/02`).
- Área iluminada/sombra ≈ 60/40 a 70/30, nunca 50/50. Sombra gira o
  matiz para o ambiente e perde saturação; luz gira para
  amarelo/laranja. **Nunca sombrear com preto**; oclusão é um passo
  abaixo do núcleo de sombra, não um buraco.
- **Contorno seletivo e quente:** ator com contorno mais forte que
  cenário; cenário pode viver sem contorno onde o valor já separa.
  Preto puro em tudo achata e reprova.
- **Saturação é rara e orçada:** ≤5% da tela saturada, acento do
  bioma ≤3%; o resto é rampa dessaturada coordenada. Se tudo grita,
  nada é foco.
- **Contraste é hierarquia:** maior contraste = foco; fundo perde
  contraste, saturação e detalhe (perspectiva atmosférica). Texto e
  informação funcional seguem o contraste do DESIGN.md (≥4,5:1).

## Cor: paletas fechadas, sem hex solto

- Toda cor de asset pertence a `assets/palettes/<bioma>.json`, à
  mestra carvão/bronze/marfim ou a `functional-vfx.json`. Cor fora
  disso é defeito ou exceção registrada (VFX/luz têm semântica
  própria, também fechada).
- Rampa por material: 3–5 degraus sombra→luz, saturação maior nos
  meios, hue-shift nos extremos. Não inventar degrau intermediário
  "só desta vez" — 721 hex distintos foi o sintoma que isto cura.
- Proporção por cena 60-30-10: 60% chão/material dominante, 30%
  secundário, 10% detalhe — e dentro dos 10%, acento ≤3%.
- Cor funcional (HP, intenção, raridade) é dessaturada para conviver
  com o carvão e **nunca é o único canal**: forma e/ou rótulo junto.

## Os 7 biomas reconhecíveis sem HUD

Pedraverde, Cripta Sombria, Costa do Naufrágio, Minas de Brasa,
Coração da Mina, Farol Partido e Galeria Inundada têm, cada um:
paleta fechada própria, silhueta de arquitetura/vegetação própria,
material dominante, fluido/elemento vivo e acento raro — de modo que
uma captura sem HUD, sem nome e sem minimapa ainda diga onde o
jogador está. Identidade completa e teste de reconhecimento em
`docs/art/03`. Bioma novo nasce com essa ficha preenchida ou não nasce.

## Personagens, animação, equipamento

Silhueta distinta por família, poses-chave legíveis, membros que
articulam; poucos frames bons > muitos frames mornos. Equipamento
veste o personagem — nunca o apaga: rosto, silhueta e arma continuam
legíveis com o set mais raro equipado, e aura de raridade é acento,
não mancha. Regras e orçamento de destaque do herói em `docs/art/04`.

## UI, ícones, retratos

A interface é um objeto do mundo (placa de carvão, filete de bronze,
texto marfim, losango da lâmina) e obedece ao `DESIGN.md`; este
documento só fixa o que é arte: ícone é glifo pixel 16×16 traço 2px,
retrato é 48×48 lógicos na mesma grade e luz do mundo, e nenhum
elemento de UI pode ser o elemento mais saturado da tela de jogo.
Detalhe em `docs/art/05`.

## VFX sempre

Regra permanente do Christyan: sempre que possível, efeito visual com
o repertório estudado (pixelfx e afins), sem esperar pedido. Todo
estado/ação tem **surgimento, reação a cada tipo de contato e
desintegração/fim** — defesa é barreira azul que surge, reage e se
desfaz, não um ícone estático. Hierarquia é o polimento que mais muda
leitura: fraco pequeno e raro, forte só no raro. Orçamento, tetos e
acessibilidade (reduzir movimento/flashes) em `docs/art/06`.

## Gate de IA final tratada

IA pode produzir **arte final** — não só referência — desde que
tratada, normalizada, inspecionada e aprovada pelo pipeline:
redução deliberada para a grade, quantização para a paleta fechada,
limpeza de borda/alpha/silhueta/luz, prova de emenda e de leitura em
tamanho real, registro de origem/tratamento/aprovador no manifesto.
Origem não é critério; qualidade é. "Cara de IA" (mixel, paleta
inchada, topologia falsa, deriva de estilo) reprova como qualquer
defeito. Se tratar custar mais que desenhar, descarta-se a geração.
Procedimento completo em `docs/art/07`.

## Exemplos: aprovado × evitar (resumo; pares completos em docs/art/07)

| Aprovado | Evitar (reprova) |
|---|---|
| Logo selo forjado r12: um elemento memorável, resto quieto, lê em ícone e em cinza | Conceitos escudo/alvo genéricos; chama/halo/rebites competindo |
| Intenção inimiga abreviada sobre a cabeça, cor+forma por ação, nome/vida preservados | Círculo amarelo genérico; botão "pular animação" roubando a cena |
| Morte SAO ~1s com animação de ataque completa antes do card; drop com sprite+moldura de raridade | Corte seco para o card; drop como texto solto |
| Arena com profundidade, 4 modos por horário, cenário atrás do HP, proporção real | Gramado chapado, vazio no meio da arena, HUD duplicado |
| Barreira azul de defesa: surge, reage ao contato, desintegra | Estado sem VFX ou VFX sem fim (partícula eterna) |
| Fundo de login dramático em resolução perfeita no celular, sem dragão (decisão dele) | Blur/motion "brega" (2–3/10), paleta índigo/noite (rejeitada) |
| Quest interface anterior mantida (decisão dele) | Tabs sweep apagando o que já lia bem |

## Rejeição interna é obrigatória e registrada

Nenhuma peça vai ao Christyan, ao staging ou ao lote sem: thumbnail
de silhueta, valor em cinza, bancada com 2–3 passadas nomeando
defeitos (banding, pillow, mixel, órfão, AA externo), folha de
contato, captura 390×844 no estado real e comparação
referência×resultado. Quem produz não é o único olho: QA visual
binário separado (checklist em `docs/art/07`). Regressão visual é bug.

## O que este documento não faz

Não altera código, save, Core, balanceamento nem direção já decidida.
Não aprova asset nenhum por si só — aprova o critério. Não substitui
playtest: até o Christyan jogar no aparelho, tudo é PARTIAL.

## Art Pipeline 2.0 — decisão B Pro / Signature (2026-12-18)

Decisão explícita de Christyan: **B Pro é a referência visual
preferencial** de qualidade; C Hybrid não prevalece por decisão
técnica. Signature (`?art=signature`) reconstrói a identidade do
Aldenor com qualidade equivalente/superior à B, sem importar
identidade oriental/ninja do pacote externo. Parâmetros mensuráveis
e gate: `docs/art/08-bpro-parametros.md`; requisitos históricos:
`docs/art/ART_REQUIREMENTS.md`; curadoria: `docs/art/09-curadoria-assets.md`.

- Primitivas geométricas (Pillow/Canvas) **não são arte final** de
  casas, árvores, personagens, criaturas, construções, monumentos,
  equipamentos ou elementos narrativos. Pillow/Canvas servem a
  processamento, recorte, recolor, composição, máscara, sombra,
  luz, atlas e validação.
- Produção autoral = composição modular de componentes licenciados
  adaptados, ilustração pixel a pixel, ou IA tratada/normalizada —
  sempre comparada à B em resolução real do jogo.
- Cada construção transmite função e morador antes da placa.
- Padrão do jogo não muda sem avaliação de Christyan da Signature;
  expansão aos demais biomas só após essa avaliação.
