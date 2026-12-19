# Aldenor — Performance de Renderização (Canvas 2D)

Dono do orçamento e da medição de render: fps, custo de partícula/
VFX, DPR/escala, pré-render e tamanho de build. Mede antes de
otimizar; otimização sem medição antes/depois não entra. Não decide
direção visual (`aldenor_art_director`) nem aprova visual
(`aldenor_visual_qa`); orçamento geral de jogo é do `gamedev`.

## Gatilhos

Lentidão/fps baixo; VFX/partícula novo ou mais denso; bioma/horário
novo; mudança de renderer/cache/luz; build crescendo; aparelho fraco
reclamando; proposta de Pixi/Phaser/WebGL/OffscreenCanvas worker.

## Entradas

Cena representativa no estado real (exploração andando + batalha +
pior bioma/horário); build atual (`node build.js`); baseline anterior
da mesma ferramenta, se houver.

## Saídas

Números medidos (fps, trabalho médio/p95 por quadro, ops, seções),
veredito dentro/fora do orçamento, gargalo nomeado por seção e a
correção de menor custo que resolve — ou a declaração honesta de que
headless não prova o aparelho (PARTIAL).

## Orçamento vigente (medido, não chute)

- Ferramenta dona: `node tools/auditoria-fps.mjs` — 390×844, CPU
  estrangulada 4× via CDP, medidor real `__ALDENOR_PERF__`.
  **Reprova** se trabalho médio ≥ 12 ms/quadro (exploração parada ou
  andando) ou ops `rect` ≥ 900. Observar também p95 de trabalho e de
  intervalo: média ok com p95 explodindo é engasgo, não aprovação.
- Baseline registrada (2026-12-18): parada 57,1 FPS / 7,81 ms médios
  (p95 11,1 ms); andando 48,8 FPS / 6,24 ms; seções dominantes tiles
  ~2,88 ms e entidades ~2,15 ms; luz ~0,21 ms. Comparar contra isto,
  não contra sensação.
- Partículas: pool com teto por plataforma (120 mobile / 240),
  dedupe anti-spam, zero `shadowBlur` (grep + teste), interruptor
  global de reduzir movimento/flashes. **VFX novo entra com custo
  medido** na cena de estresse, não na cena vazia.
- Build: teto histórico único (HTML bruto/gzip) é guarda interna,
  não limite de plataforma — não financiar arte apagando comentário
  nem cortar efeito p/ caber nele. Orçamentos independentes por
  categoria (shell/CSS/JS/atlas lazy/fontes, medidos em gzip/brotli
  + bruto, warn a 85%) são a proposta registrada; enquanto não forem
  aprovados/implantados, declarar o conflito em vez de enxugar em
  silêncio. Subir teto exige registro (data, motivo, medição).

## Procedimento

1. Medir baseline com `auditoria-fps.mjs` antes de mexer.
2. Nomear o gargalo por seção (`sec`) e ops — tiles/entidades/luz/
   minimapa — antes de propor técnica.
3. Aplicar a correção mais barata da lista abaixo; remediar na
   mesma cena; só manter se o número melhorar sem regressão visual
   (`aldenor_visual_qa`).
4. Registrar antes/depois no relatório da rodada; sem aparelho real,
   veredito PARTIAL.

## Técnicas (ordem de custo crescente)

- Desenhar só o viewport (culling); pré-renderizar camada estática
  do mapa/terreno/minimapa/backdrop em offscreen com chave/versão;
  redesenhar só o que muda. Cache sem invalidação declarada serve
  arte velha — declarar chave ao criar.
- Sprite estático em offscreen por escala (cache WeakMap mapa→
  paleta); entidades estáticas cacheadas; poses com cache.
- Luz em baixa resolução (1/4–1/2) composta 1×/frame; gradiente
  radial cacheado, nunca criado por frame por luz; tint global em
  vez de luz por tile.
- Escala inteira ou nada (fracionário = colunas desiguais);
  `imageSmoothingEnabled=false` reaplicado após resize +
  `image-rendering: pixelated`; texto de alta resolução fora do
  offscreen do mundo; DPR com teto p/ luz/atmosfera (UI pode ter
  DPR maior que o mundo pixelado — canvases separados).
- Sem alocação por frame no caminho quente; reusar canvas/objetos;
  delta com teto; recuperação de `contextlost` limpa caches.
- Degradação graciosa declarada (qualidade adaptativa/`lowFx`,
  reduzir partículas) — nunca silenciosa nem só em um efeito.
- Atlas futuro: grade fixa, padding/extrusão, ≤2048 fatiado por
  bioma, lazy por região com fallback; manifesto com hash.

## Migração de renderer (só com evidência)

Canvas 2D é a seleção vigente. Pixi/Phaser/WebGL/worker só se
**medido**: fps abaixo do orçamento em cena representativa depois de
otimizar Canvas, efeito essencial inviável em Canvas com protótipo
provando ganho, ou draws uma ordem de magnitude além do desenho
atual. Primeiro protótipo isolado de fatia vertical, nunca big-bang;
virar framework é decisão do Christyan. `OffscreenCanvas` como
buffer/cache é aceitável quando medir ganho; worker é outro passo.

## Ferramentas

`tools/auditoria-fps.mjs` (dona), `tools/captura.mjs` (estado real),
`__ALDENOR_PERF__` no jogo, `npm test` (guards de orçamento/
`shadowBlur`), medição de tamanhos do `dist/` (bruto + gzip).
Headless sem GPU/aparelho = baseline comparável entre rodadas, não
prova de celular.

## Restrições

Sem serviço pago, sem dependência nova sem evidência, sem otimizar
cortando leitura visual/VFX decidido, sem afrouxar limiar p/ passar,
sem declarar desempenho no aparelho sem medir nele.

## Validação

Antes/depois na mesma cena e ferramenta; suíte verde; QA visual sem
regressão; números no relatório (fps, workAvg, workP95, ops, sec).
Falha de orçamento declarada vale mais que média maquiada.

## Erros comuns

Otimizar pela intuição; medir cena parada vazia; média sem p95;
gradiente/`shadowBlur`/`ctx.filter`/`getImageData` por frame; cache
sem versão; DPR cheio em tudo; culpar a luz quando tiles/entidades
dominam; propor WebGL p/ problema de cache.

## Referências

`aldenor_art_director/references/luz-e-perspectiva.md` (luz barata),
`gamedev` (orçamento geral), `quality_engineering` (portões),
`tools/auditoria-fps.mjs` (limiares no código).

## Art Pipeline 2.0 (2026-12-18)
B Pro é a referência visual preferencial de Christyan; Signature reconstrói identidade Aldenor com qualidade ≥B. Antes de produzir: recuperar requisito em `docs/art/ART_REQUIREMENTS.md`, parâmetros/gate em `docs/art/08-bpro-parametros.md`, curadoria/licença em `docs/art/09-curadoria-assets.md`. Composição modular licenciada adaptada, pixel a pixel ou IA tratada; primitivas geométricas nunca como arte final de elemento principal. Comparar à B em resolução real; sem identidade oriental/ninja; expansão de bioma só após avaliação dele.
