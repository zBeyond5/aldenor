# 14 — Migração completa, etapa 2: costa + farol (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas + etapa 1 (docs/art/13). Só apresentação
`?art=pro`; baseline, hybrid, signature e padrão preservados
(capturas baseline conferem, arena do farol no baseline continua
herdando a costa). Core/balance/coop intocados; formato do save
intocado (correção abaixo é só do validador do título).
Veredito máximo PARTIAL até playtest de Christyan.

## Costa do Naufrágio
- Superfícies contínuas nas rampas fechadas costa/farol, macro que
  atravessa tiles, profundidade só por sombra suave nas bordas
  reais e tom mínimo — sem junta/bevel/listra por tile: mar sem a
  faixa `y%4`, parede sem faixa vertical, tábuas sem listra
  horizontal, estrada sem tábua do desenho base.
- Chão × parede de relance: piso `r` pedra clara quente, parede
  `C` carvão quente escuro com topo norte e face sul; areia com
  véu que preserva concha/estrela/capim do modelo.
- Poças de maré orgânicas (3 silhuetas por hash, halo molhado,
  cantos livres, sem moldura/bloco) só dentro do mapa — fora dele
  o mar continua contínuo. Espuma quebrada em segmentos só na
  margem real.
- Todos os pontos com identidade semântica e estado preservado:
  torre partida marfim rachada **sem listras** + escada com
  espelho/corrimao, porta com arco assentado, baú do casco, gelo
  irregular (some após objetivo do mago, como o modelo), cofre com
  dial/corrente, abrigo com lona/abertura/maca/bandeira, poleiro
  com ninho/ovos/ossos, baú e rede só na Maré Baixa, placa, ponte.
  Gaivotas da maré preservadas.
- VFX maré/espuma (`drawTileAnim`, só pro): ondulação, brilho na
  cor dos 4 horários, espuma da margem que avança e recua em
  segmentos, poça com reflexo e anel de gota, areia molhada com
  brilho e espuma da Maré Baixa. Reduce-motion congela a deriva.

## Interior do Farol Partido (não herda mais a Costa)
- `artProFarolTile` próprio: salão de pedra quente, corredor de
  tábuas com tapete bronze contínuo (vertical/horizontal/cruz),
  colunas com capitel/base, janelas estreitas na parede norte,
  soleira do portal. Fora do mapa é parede plena, sem grade de
  colunas. Componentes preservados: lanterna, placa, portal, Ivo.
- Lanterna refeita como landmark: pedestal, gaiola bronze, lente
  Fresnel, glow por horário; motes de poeira no corredor.
- **Arena própria do farol** (só `?art=pro`): salão com parede
  contínua sem tijolo/listra, janelas com céu/mar dos 4 horários,
  lanterna ao fundo com feixe contido, colunas, tapete em
  perspectiva que continua abaixo da cena, profundidade/ambiente
  próprios. Sem herança da praia; torre da arena da costa também
  perdeu as listras. Baseline/padrão: arena continua `costa`.

## Bug corrigido (descoberto na captura)
Autosave gravado dentro do Interior do Farol (ou da Galeria) era
recusado pelo validador do título ("mapa desconhecido") e o
Continuar nascia desabilitado — `src/title/01-titulo-base.js` não
listava `interior_do_farol`/`galeria_inundada`. Correção mínima:
mapas incluídos, guardas de posição da Costa só no mapa da Costa.
Formato/compatibilidade do save intocados.

## Rejeições internas (captura integral 390×844, uma a uma)
1ª passada: poças repetidas fora do mapa (bounds), areia/piso com
blocos macro retangulares, torre marfim chapada, poleiro-mesa,
abrigo-caixa, grade de colunas fora do salão, tapete da arena
dominando a metade inferior e lanterna atrás da placa do inimigo
→ bounds na poça, véus/macros suavizados, juntas de pedra
esparsas, ninho/abertura refeitos, parede plena fora do mapa,
tapete inferior mais estreito/escuro com bordas bronze, lanterna
maior e mais alta.
Resíduos nomeados: retângulo do mar e forma das áreas são
geometria do mapa (layout fora do escopo); areia ainda mostra
blocos suaves do modelo sob o véu; colunas do salão ainda leem
como nichos escuros; tapete inferior da arena continua grande
(perspectiva do retrato); noite/Lua dependem da tintura do
sistema. Enviar ao Christyan: `costa-topo-manha`,
`farol-lanterna-noite`, `arena-farol-lua`.

## Prova
31 capturas 390×844 DSF2 (costa praia/topo/acampamento, farol
salão/lanterna, arenas costa/farol × manhã/tarde/noite/Lua +
3 baseline) olhadas uma a uma, zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa02/`
(antes em `capturas-etapa02-antes/`). Suíte 640/640, typecheck
core/server ok. Sem staging/push. Notion pendente do integrador.
