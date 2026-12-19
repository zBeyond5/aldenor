# Aldenor — QA Visual Binário

O olho que aprova/reprova visual pronto, separado de quem produziu.
Não desenha, não corrige a peça, não repete `quality_engineering`
(gates genéricos) nem `independent_validation` (segunda passada
factual) — aponta para elas. Em entrega de alto impacto, quem
produziu não faz o próprio QA visual. Veredito máximo PARTIAL até o
playtest do Christyan; PASS aqui significa "passou no QA interno".

## Gatilhos

Conferir tela/sprite/cenário/VFX/UI prontos; antes de pedir o olho
do Christyan ou publicar no staging; suspeita de regressão visual;
comparar resultado × alvo/golden screen; fechar lote/rodada visual.

## Entradas

Peça no estado real de uso (jogo rodando, HUD/joystick/batalha
incluídos — asset isolado não é entrada válida); alvo aprovado pelo
`aldenor_art_director` (pilares, referências, orçamento de
destaque); baseline aprovada anterior, se houver.

## Saídas

Veredito binário APROVA/REPROVA por superfície, com defeitos
nomeados e evidência (captura/folha de contato/zoom) por defeito;
lista do que volta a qual etapa do pipeline. Sem "quase", sem nota
média: um item binário reprovado reprova a superfície.

## Procedimento

1. **Captura no estado real** 390×844 (formato principal):
   `node build.js` e depois
   `node tools/captura.mjs --out <png> [--lua] [--tab <nome>]`.
   Overflow ≠ 0 ou erro de página = reprova antes de olhar arte.
   Desktop só como checagem secundária (moldura intencional, HUD
   ancorado — vazio/cor proibida reprova).
2. **Tamanho real primeiro, zoom depois.** Leitura em 1× no tamanho
   de celular; depois zoom 4–8× p/ grade/paleta/defeito. Os dois,
   nunca um só.
3. **Gate de olho:** captura individual em resolução integral,
   uma por vez, antes da folha; antes/depois componente a
   componente contra o modelo/baseline (componente sumido sem
   decisão registrada reprova); defeitos nomeados por escrito
   e rejeição interna registrada no relatório. Folha reduzida
   e relatório de quem produziu não são evidência de olho.
4. **Folha de contato** da família inteira (sprites/tiles/biomas ×
   horários dia/entardecer/noite/Lua Sangrenta) — coerência se julga
   no conjunto, não peça a peça.
4. **Cinza/squint:** converter mentalmente ou por ferramenta p/ cinza
   e apertar os olhos — foco é o maior contraste? Planos separam por
   valor? Massa única reprova.
5. **Silhueta:** preto sólido no tamanho real identifica personagem/
   objeto/família? Equipamento não pode apagar o personagem.
6. **Checklist binário** (abaixo), item a item, com evidência.
7. **Regressão:** diff contra baseline aprovada no mesmo ambiente
   (SO/navegador/fonte mudam pixel; congelar/mascarar animação e
   relógio; tolerância pequena e declarada, nunca afrouxar até
   passar). Diff inesperado bloqueia; intencional exige reaprovacão
   da baseline. Regressão visual é bug, com dono e correção.

## Checklist binário (todos □ = aprova)

- Foco único: um elemento mais claro/saturado, e é o foco de gameplay
- Silhueta legível em 1× e em preto sólido; herói equipado legível
- Valor/cinza: hierarquia e planos legíveis sem cor
- Papel da cor nomeável; paleta fechada; saturação rara e funcional
- Densidade intencional; cenário é lugar, não textura repetida
- Grade única 16×16, escala inteira, sem blur/mixel/AA externo
- Defeitos ausentes: banding, pillow, pixel órfão, halo de alpha
- Luz única e consistente; sombra de contato presente; VP único
- Estados completos: surgimento → reação → fim em todo VFX/estado;
  animação articula membros (não balanço de corpo inteiro)
- UI: tokens do `DESIGN.md`, sem valor solto, alvo de toque e foco
  ok, sem sobreposição toast×objetivo/HUD, texto não cortado
- Anti-exemplo conferido: a peça não é a anti-referência do brief
- Acessibilidade visual: reduzir movimento/flashes respeitado;
  intenção/informação não depende só de cor (cor + forma)

## Ferramentas

`tools/captura.mjs` (dona desta skill), `tools/auditoria-contraste.mjs`,
`tools/auditoria-toque.mjs`, `tools/auditoria-foco.mjs`,
`tools/regressao.mjs`; Pillow na bancada p/ folha de contato, cinza,
contagem de cores e emenda 3×3. FPS/custo não é aqui:
`aldenor_rendering_performance`.

## Restrições

Não aprovar por teste verde, por asset isolado ou por zoom sem
tamanho real. Não corrigir a peça durante o QA (devolver à etapa).
Não afrouxar tolerância/baseline p/ passar. Não declarar PASS final
do produto — isso é o playtest do Christyan.

## Validação

Evidência reproduzível: comando de captura + arquivo + estado
(save/aba/horário) registrados no relatório. Defeito sem evidência
visual não entra; aprovação sem captura olhada não vale. Efeito que
expira antes da foto prova-se por sonda (contar partículas antes/
durante/depois), não por captura vazia.

## Erros comuns

Olhar só o zoom (peça linda, ilegível no celular); só o tamanho real
(grade/paleta quebradas passam); comparar com baseline de outro
ambiente; aprovar família peça a peça sem folha de contato; chamar
regressão de "variação"; QA feito pelo próprio produtor em entrega
grande; banner/toast mais saturado que o gameplay passar batido.

## Referências

`aldenor_art_director` (alvo e gates por etapa), `quality_engineering`
(portões), `independent_validation` (2ª passada), repo
`docs/handoff/DESIGN.md` (tokens/golden screens).

## Art Pipeline 2.0 (2026-12-18)
B Pro é a referência visual preferencial de Christyan; Signature reconstrói identidade Aldenor com qualidade ≥B. Antes de produzir: recuperar requisito em `docs/art/ART_REQUIREMENTS.md`, parâmetros/gate em `docs/art/08-bpro-parametros.md`, curadoria/licença em `docs/art/09-curadoria-assets.md`. Composição modular licenciada adaptada, pixel a pixel ou IA tratada; primitivas geométricas nunca como arte final de elemento principal. Comparar à B em resolução real; sem identidade oriental/ninja; expansão de bioma só após avaliação dele.
