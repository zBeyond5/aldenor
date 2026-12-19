# 15 — Migração completa, etapa 3: Cripta Sombria (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas + etapas 1–2 (docs/art/13–14). Só apresentação
`?art=pro`; baseline, hybrid, signature e padrão preservados
(capturas baseline conferem). Core/save/balance/coop intocados.
Veredito máximo PARTIAL até playtest de Christyan.

## Mapa (composição sobre o modelo, gate B)
- `artProCriptaTile` próprio na rampa fechada `cripta-sombria`
  (cinza-violeta dessaturado, osso, bronze): superfícies contínuas,
  macro que atravessa tiles, profundidade só por sombra suave nas
  bordas reais e tom mínimo — sem junta de tijolo/quadriculação.
  Chão valor médio × parede carvão, de relance; fora do mapa é
  parede plena, sem grade de pilares.
- Componentes do modelo preservados nos mesmos lugares e
  melhorados: **tapete vinho contínuo da escada até o boss**
  (y=3, sob o Rei; antes parava em y=4) com bordas de bronze,
  losango do eixo e franja; sarcófagos junto às paredes com tampa
  de efígie (sem a cruz-caixa); clusters de velas com cera
  escorrida; ossos raros; pilares de parede e **pilares internos
  como colunas assentadas** (antes blocos pretos); tochas com
  fuligem e suporte de bronze; estrado/runas do trono; escada de
  saída com luz do dia.
- Marcos de quadrante semânticos (`artProMarcoCripta`): sarcófago
  aberto com tampa deslocada, estátua caída, grade com correntes e
  cadeado, monte de velas, tapete do eixo ligando ao central.
  Baú atrás do Rei redesenhado (aberto/fechado preservado).
- Polish do modelo desligado aqui (redesenhava ovais de poeira
  sobre a composição), como Costa/Farol na etapa 2.

## Horários / Lua / VFX
- VFX no `drawTileAnim` (só pro): tocha com halo radial que
  respira e faísca que sobe e apaga, vela com halo e mote de
  poeira, runa do trono pulsando — cor pelo horário (manhã
  pálido, tarde âmbar, noite dourado, Lua carmesim).
  Reduce-motion/flash congela no estado médio.
- Backdrop/atmosfera da cripta dessaturados para a rampa (névoa
  quente, glow âmbar; antes violeta saturado).

## Arena da cripta (só ?art=pro)
Parede contínua sem tijolo/grade, arco do trono com runas,
nichos laterais com sarcófago de efígie, pilares com capitel
bronze, tochas com chama viva, piso suave, tapete vinho contido
com losangos até o boss e clusters de velas (sem fileira).
4 horários (manhã feixe pálido da escada, tarde âmbar, noite
velas, Lua carmesim). Cache de backdrop agora distingue artMode.
Baseline: arena do modelo intacta.

## Rejeições internas (captura integral 390×844, uma a uma)
1ª passada: halo retangular nas velas/tochas (bloco), ossos como
glyph brilhante repetido, chão escuro/violeta demais, sarcófago
ilegível, nichos da arena escondidos e velas-fileira → halo
radial, osso raro/discreto, piso um degrau da rampa acima, tampa
mais clara, nichos/tochas reposicionados. 2ª passada: pilares
internos = blocos pretos, macro retangular visível → coluna
assentada, macro suavizado.
Resíduos nomeados: sarcófagos repetem ao longo das paredes
(posição é do modelo), tapete inferior da arena continua grande
(perspectiva do retrato, como etapa 2), Lua no interior depende
da tintura do sistema, trilha-guia dourada é do sistema.
Enviar ao Christyan: `cripta-boss-lua`, `cripta-entrada-manha`,
`arena-cripta-lua`.

## Prova
27 capturas 390×844 DSF2 (entrada/tapete/boss/noroeste/sudeste ×
manhã/tarde/noite/Lua + arena × 4 + 3 baseline) olhadas uma a
uma, zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa03/`
(antes em `capturas-etapa03-antes/`). Suíte 645/645, typecheck
core/server ok. Sem staging/push. Notion pendente do integrador.
