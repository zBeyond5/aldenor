# 16 — Migração completa, etapa 4: Minas/Coração/Galeria (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas + etapas 1–3 (docs/art/13–15). Só apresentação
`?art=pro`; baseline, hybrid, signature e padrão preservados
(capturas baseline conferem: quadriculação e herança de arena do
modelo intactas fora do pro). Core/save/balance/coop intocados.
Veredito máximo PARTIAL até playtest de Christyan.

## Mapas (composição sobre o modelo, gate B)
- `artProMinasTile` (Minas + Coração, rampas fechadas distintas) e
  `artProGaleriaTile` própria (sem herança das Minas): superfícies
  contínuas, macro que atravessa tiles, profundidade só por sombra
  suave nas bordas reais e tom mínimo — sem junta de tijolo,
  placa 2×2 ou listra por tile. Chão valor médio × parede escura,
  de relance; fora do mapa é massa plena de cada bioma.
- Minas: basalto quente, madeira de escoramento, brasa laranja
  como única saturação (acento raro). Coração: rocha quase negra,
  veios de ouro e cristal-ember vermelho profundo — nunca a mesma
  mina mais escura, nunca cristal roxo arcade. Galeria: pedra
  molhada verde-profunda, água espelhada, fungo pálido raríssimo,
  nunca neon nem pântano genérico.
- Componentes do modelo preservados nos mesmos lugares e
  melhorados: **vigas de escoramento com lanterna** (mesma regra
  determinística, cunhas e gaiola de ferro), **cascalho/carvão**,
  **fuligem + reflexo de brasa** perto de fornalha/escória, trilho
  assentado com dormentes gastos (submerso na Galeria), fornalha
  com boca viva, escória como crosta irregular, fumaça em véu,
  portal/saída com losango de brasa, portão com grade/cadeado e
  luz de estado, **cristais/fissuras do Coração**.
- **Landmark do Coração**: cristal-ember grande facetado na parede
  norte do canal (entidade só `?art=pro`, sem colisão/lógica nova),
  lascas laterais, veios de ouro convergindo no piso do canal,
  pulso lento que respeita reduzir flashes/movimento.
- Marcos semânticos (`artProMarcoMinas`): vagonete/vagonete2,
  carvão, molde, canal, viga, placa de turno — variantes por mapa
  (galeria molhada/submersa, coração com ouro/cristal). Pontos
  (`artProMinasPoint`): placas, macas, voz da forja, boca do poço
  com guincho, baú do capataz, bigorna rachada, veio do Tremor
  (estado ativo/inativo preservado), tocha da Galeria.
- Polish do modelo desligado nos três mapas (redesenhava
  transições sobre a composição), como etapas 2–3. Backdrop/
  atmosfera próprios: escoramento (Minas), lascas de cristal
  (Coração), arcos molhados (Galeria); partículas por bioma.

## Horários / Lua / VFX
- VFX no `drawTileAnim` (só pro): fornalha com halo que respira e
  faísca que sobe e apaga, escória pulsando, fumaça derivando,
  lanterna da viga respirando, fissura de cristal pulsando lento,
  água da Galeria com ondulação, reflexo tremulante e anel de
  gota (surgimento→expansão→fim) — cor pelo horário (manhã
  pálido, tarde âmbar, noite dourado, Lua carmesim).
  Reduce-motion/flash congela no estado médio.

## Arenas próprias (só ?art=pro, 4 horários)
Coração e Galeria não herdam mais as Minas no pro
(`battleBiome` próprio; baseline continua herdando). Minas:
parede de basalto contínua, vigas/travessa, fornalhas laterais
com chama viva, lanternas penduradas, trilho em perspectiva sem
grade de piso. Coração: cristal-ember landmark central facetado
atrás do boss, veios de ouro convergindo, fissura de brasa no
piso, lascas. Galeria: arcos molhados, tochas, água espelhada
com reflexos, trilho submerso, fungo pálido na base dos arcos.
Continuação inferior em retrato coerente (trilho/fissura/água).
Baseline: arena do modelo intacta (tijolo, grade, cristais
genéricos — preservados fora do pro).

## Rejeições internas (captura integral 390×844, uma a uma)
Antes: fornalha lendo vela em nicho, Coração sem cristal e
avermelhado plano, água da Galeria listrada por tile
(quadriculação), arenas de Coração/Galeria = Minas
(`biome=minas` nas capturas).
1ª passada: fornalha ainda vela (corpo fundido no piso), cristal
fino com glyphs vermelhos repetidos na parede, água ainda
tracejada, fornalhas/arcos da arena cortados na borda do retrato,
dormentes lendo tábuas flutuantes, cristal da arena escondido
atrás do boss, veios de ouro como linhas-laser, fissura neon
dominando a continuação inferior → corpo escuro e boca maior,
landmark mais largo/alto e cristal de parede raro, reflexos de
água mais raros, componentes da arena para dentro, dormentes
mais estreitos/escuros, cristal da arena mais largo, veios e
fissura contidos.
Resíduos nomeados: piso das Minas ainda plano em áreas grandes
(macro discreto demais), fornalha da arena ainda lê caixa
quadrada junto à placa do inimigo, cristal do mapa com facetas
retangulares, fissuras vermelhas frequentes no piso do Coração,
traços dourados flutuando fora do mapa no ponto da forja,
trilha-guia dourada é do sistema, Lua no interior depende da
tintura do sistema.
Enviar ao Christyan: `coracao-canal-manha`, `galeria-agua-manha`,
`arena-coracao-lua`, `minas-patio-manha`.

## Prova
36 capturas 390×844 DSF2 (6 pontos × manhã/Lua + 3 pontos ×
tarde/noite + 3 arenas × 4 horários + 6 baseline) olhadas uma a
uma, zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa04/`
(antes em `capturas-etapa04-antes/`, 1ª passada em
`capturas-etapa04-p1/`). Suíte 652/652, typecheck core/server
ok. Sem staging/push. Notion pendente do integrador.
