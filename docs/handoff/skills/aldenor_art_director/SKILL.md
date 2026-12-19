# Aldenor — Direção de Arte (art director)

Dono do pipeline visual inteiro: decide alvo, ordem das skills de
produção e reprova. **Não desenha o asset** — quem produz é
`pixel_art_studio` (bancada/estudo), `canvas_pixel_sprite_craft`
(jogo real), `pixelfx` (look de VFX) e `frontend_design` (UI).
Precedência em conflito: `AGENTS.md` do repo > `docs/handoff/DESIGN.md`
> esta skill > skills de produção. Veredito máximo PARTIAL até o
playtest do Christyan no aparelho.

## Gatilhos

Visual novo ou redesign (tela, sprite, tile, cenário, bioma, arena,
VFX, logo/ícone); composição de mundo/mapa; pesquisa de referência ou
de asset licenciado; paleta/iluminação novas; dúvida sobre qual skill
de produção usar; peça "pronta" que ninguém aprovou contra um alvo.

## Entradas

Pedido + superfície afetada; estado atual (captura 390×844 do estado
real, não mockup); `DESIGN.md` e golden screens existentes; restrições
decididas (16×16/16-bit, carvão/bronze/marfim com cores vivas
sobre a base B Pro, mobile retrato
primeiro, save/Core intocados salvo ordem expressa).

## Saídas

Brief com pilares verificáveis; alvo aprovado (referências anotadas +
anti-referências); ordem de produção nomeada (skill por etapa);
orçamento de destaque da tela; decisões de rejeição registradas com
motivo; ao final, peça encaminhada ao `aldenor_visual_qa` — nunca
auto-aprovada por quem dirigiu/produziu em entrega de alto impacto.

## Princípios (desempate, nesta ordem)

1. Legibilidade no aparelho > identidade > deleite.
2. Um foco por tela; só um elemento pode ser o mais claro/saturado.
3. Silhueta e valor antes de cor; cor é papel nomeável, não hex solto.
4. Asset isolado não aprova nada — aprova no estado real de uso.
5. Rejeitar é trabalho do pipeline, não do Christyan.
6. Um elemento memorável, o resto quieto; profundidade por
   camadas/luz, sem cara de IA, simples como a cena pede.

## Procedimento (pipeline, gate de rejeição por etapa)

0. **Brief/pilares.** Pilar verificável em asset: "sombrio e épico"
   reprova; "marfim só no foco" aprova. Critério visível ao jogador
   (`gamedev`); plano antes de código (`frontend_design`).
1. **Asset-research / referência anotada** (etapa, não skill própria;
   detalhe em `references/pesquisa-e-licencas.md`). 3–6 imagens-mãe
   por superfície, cada uma com "roubar isto / não copiar aquilo" +
   anti-referências. Princípio transferível, nunca asset/layout/
   identidade de outro jogo. Direção nova ou mudança de identidade:
   Christyan aprova o alvo **antes** de produzir.
2. **Thumbnail/silhueta** (`pixel_art_studio` silhouette-first;
   `canvas_pixel_sprite_craft` silhueta por família). Gate: preto
   sólido no tamanho real identifica; blob reprova.
3. **Valor em cinza.** Gate squint: o foco é o maior contraste; massa
   única reprova. Luz fixa declarada antes do primeiro pixel
   (`references/luz-e-perspectiva.md`).
4. **Cor como rampas.** Paleta fechada por família/bioma, rampa
   pequena por material (3–5 valores), hue-shift (sombra gira p/
   ambiente e perde saturação; luz p/ amarelo/laranja; nunca preto),
   60-30-10, análogo quente carvão/bronze/marfim, saturação rara e
   com função. Teoria das cores antes de qualquer paleta nova.
5. **Bancada.** `pixel_art_studio` (estudo) e/ou rascunhos `pixelfx`:
   loop ver→criticar→corrigir, mínimo 2–3 passadas; zoom 4–8× +
   tamanho real + folha de contato. Defeitos nomeados reprovam:
   banding, pillow, mixels, pixel órfão, AA externo.
6. **Mockup/vertical slice.** Fatia jogável no estado em que o jogador
   vive; só depois do mockup aprovado se produz em massa.
7. **Integração.** `canvas_pixel_sprite_craft`: smoothing off
   (reaplicado após resize), escala inteira, texto fora do offscreen,
   cache com chave/versão declarada. Asset externo/IA: só tratado,
   normalizado, inspecionado e registrado (referência de licenças).
8. **Polish/VFX.** Regra permanente: VFX sempre que possível
   (`pixelfx`), todo estado com surgimento → reação a cada contato →
   fim/desintegração (ex.: defesa = barreira azul que surge, reage e
   desintegra). Juice sobre articulação, nunca no lugar dela. Polish
   que não muda leitura é decoração — corta. Custo medido via
   `aldenor_rendering_performance`.
9. **QA visual.** Entregar ao `aldenor_visual_qa` (checklist binário).
   Regressão visual é bug.

Mundo/cenário/bioma/arena: seguir `references/mundo-e-ambiente.md`
(composição, landmark, densidade, bioma×horário) dentro das etapas
acima — não é pipeline paralelo.

## Orçamento de destaque (por tela)

Um foco; saturação rara e funcional (intenção inimiga, raridade,
perigo); outline seletivo escuro quente — cenário com outline mais
fraco que ator; hierarquia de valor antes de detalhe. Banner/toast
nunca é o elemento mais saturado sem ser o foco de gameplay.

## DESIGN.md vivo e golden screens

Toda regra visual: papel + orçamento + proibição + par do/don't +
golden screen aprovada. Exceção silenciosa vira padrão — registrar a
exceção ou corrigir a peça. Logo/ícone: brief must/should → símbolo
em P&B → conceitos descartáveis → refinamento por subtração → luz
consistente → teste de escala (ícone, cinza, fundo claro/escuro).

## Ferramentas

- Captura real: `node build.js` + `node tools/captura.mjs --out <png>`
  (`--lua`, `--tab <nome>`, `--width/--height`).
- Mapa/densidade: `node tools/auditoria-mapas.mjs`,
  `node tools/densidade.mjs`.
- Referência visual na web: skill de sistema `image-search`;
  pesquisa profunda: `wide-research`. Bancada: `pixel_art_studio`.
- Editor humano (se um dia): Pixelorama (MIT) é a seleção registrada;
  mapa autoral: LDtk. Nada pago sem decisão do Christyan.

## Restrições

Sem 32-bit, sem paleta nova sem teoria, sem asset "depois refina" no
staging, sem copiar identidade de referência, sem misturar pacotes
sem recolor p/ paleta-mestra, sem tocar save/Core/coop por causa de
arte (aparência/`pubEquip` serializáveis são o contrato). Framework
novo (Pixi/Phaser/WebGL) só com evidência medida + decisão dele.

## Validação

Cada etapa tem gate binário acima; etapa reprovada volta, não avança
com ressalva. Alvo × resultado comparados lado a lado na captura
390×844. Aprendizado de lote (ex.: VFX 401–500: motor genérico
anel+motes escala, hierarquia é o polimento que muda leitura,
anti-spam por dedupe+teto mantém 60 FPS) vira regra registrada aqui
ou na referência — não fica só na conversa.

## Erros comuns

Produzir antes de aprovar alvo; aprovar asset isolado; detalhe antes
de silhueta/valor; saturação em tudo (= foco em nada); perspectiva
mista sem declaração (fachada frontal sobre chão top-down); herói
equipado virando mancha (overlay+aura apagando silhueta); cenário =
textura repetida sem lugar/foco; tratar origem (IA/pacote/código)
como critério em vez de qualidade tratada e aprovada.

## Remaster fiel sobre a B Pro (Art Pipeline 3.0, decisão de 2026-12-18)

Overlay, tinta ou VFX sobre a cena atual não é remaster; um
overlay assim foi reprovado em 2026-12-18.

- A B Pro atual é a autoridade visual e a base de trabalho: o
  redesenho é **sobre os assets atuais da B Pro**, preservando
  identidade, composição e essência reconhecíveis (preservação de
  identidade é eliminatória), com **cores vivas** sobre essa base.
  Sem troca wholesale de paleta, sem pacote importado que apague a
  identidade, sem anime/3D/isométrico/vetor/cartoon infantil/
  cara de IA.
- **Bancada primeiro, prova de direção antes de propagar.** Asset
  completo e refinado nasce e é validado na bancada; só entra no
  jogo depois. Cena de prova aprovada pelo Christyan é o portão
  para propagar aos demais mapas — sem avaliação dele, nada se
  espalha, e o veredito segue PARTIAL.
- O desenho base sustenta a qualidade com efeitos, iluminação e
  partículas desligados. VFX (`pixelfx`) entra sempre que possível
  como camada de vida sobre base boa, nunca para disfarçar base
  fraca. Primitiva geométrica e borrão de forma (o dragão do login
  em 2026-12-18) não são ilustração final de elemento principal.
- Origem não aprova nem reprova: código, pacote licenciado ou IA
  geradora podem produzir o asset final, desde que tratado,
  normalizado, inspecionado e aprovado no gate de olho. Não existe
  regra de arte só por código — o Christyan a revogou
  expressamente; "cara de IA" é rejeição estética de qualidade.
  As guardas específicas seguem: `pixelfx` é referência de look
  (efeito embarcado reimplementado) e `pixel_art_studio`/Pillow é
  bancada de estudo e validação, não ilustração final.
- Profundidade é sombra, detalhe mínimo e diferença mínima de tom,
  nunca quadriculação de tile, bevel por tile ou retângulo de tom.
  Camada visual não substitui o desenho base sem inventário
  componente a componente do que ele desenhava (tapete, sarcófago,
  pilar, arco, transição); componente apagado sem decisão do
  Christyan é regressão.
- Antes de produzir, recuperar o requisito em
  `docs/art/ART_REQUIREMENTS.md`, parâmetros e gate em
  `docs/art/08-bpro-parametros.md` e curadoria/licença em
  `docs/art/09-curadoria-assets.md` no repo. Sem identidade
  oriental/ninja emprestada da referência.
- Antes de declarar migração ou remaster completo, inventariar a
  cobertura inteira (mapas, arenas, batalha, UI, retratos × dia/
  entardecer/noite/Lua Sangrenta) e declarar o que falta por nome.

## Referências

Detalhe que não precisa ser lido a cada turno; abrir com
`muse.read` quando o assunto for o da linha:

- `references/mundo-e-ambiente.md` — composição de mundo,
  landmark, densidade, bioma × horário. Abrir ao desenhar mapa,
  cenário, bioma ou arena.
- `references/pesquisa-e-licencas.md` — asset-research, IA como
  arte final com gate, procedência e licenças. Abrir ao pesquisar
  referência ou asset externo.
- `references/luz-e-perspectiva.md` — luz, sombreamento e
  perspectiva declarada por cena. Abrir antes do primeiro pixel de
  uma cena nova.
- Repo: `docs/handoff/DESIGN.md`, `docs/handoff/REFERENCIAS.md`,
  `docs/art/` (requisitos, parâmetros B Pro, curadoria).
- Skills vizinhas: `aldenor_visual_qa` (julgamento),
  `aldenor_rendering_performance` (custo), `aldenor_rodadas`
  (método do repo), produção nomeada no topo desta skill.
