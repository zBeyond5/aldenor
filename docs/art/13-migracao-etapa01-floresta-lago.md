# 13 — Migração completa, etapa 1: floresta + lago (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas. Só apresentação `?art=pro`; baseline, hybrid,
signature e padrão preservados; Core/save/balance/coop intocados.
Veredito máximo PARTIAL até playtest de Christyan.

## Lago (antes: fallback baseline — frame water-0/1 inexistente)
- Superfície pro contínua na rampa `fluid` da paleta fechada:
  base única, margem rasa e centro fundo só por véu alpha irregular
  que atravessa tiles (profundidade sutil, sem quadriculação).
- Margem orgânica: lama úmida irregular dos dois lados da borda,
  espuma quebrada em segmentos só na margem real (nunca moldura),
  junco colado na borda e dentro da água rasa, pedra submersa,
  alga em cluster, nenúfar raro com flor acento raríssima, reflexo
  da copa da margem norte.
- VFX dinâmico (`drawTileAnim`, só vila/pro): ondulação lenta,
  brilho na cor do horário (manhã marfim, tarde âmbar, noite
  pálido, Lua carmesim), anel de peixe surgimento→expansão→fim,
  libélula de dia / vaga-lume à noite sobre a água. Reduce-motion
  congela a deriva. Componentes preservados: placa, baús, junco e
  entidades do modelo nos mesmos lugares; grade/colisão intactas.

## Floresta
- Chão `f`: serapilheira quente, luz filtrada (dapple) e sombra de
  copa em manchas irregulares alpha mínimo, samambaia em leque;
  mancha macro da grama virou degraus orgânicos (sem faixa reta).
- Copa B: luz NW/sombra SE com posição por hash (quebra carimbo),
  ventre em sombra, tronco SE + raízes assentando, musgo pendente
  raro; pinheiro (tronco-laje do atlas) mais raro.
- Decor com identidade (antes substituição semântica): cerca era
  arbusto → cerca de madeira sobre tufo do atlas; tronco era pedras
  → tronco caído com topo cortado, musgo e cogumelo de prateleira;
  junco era tufo → junco com taboa; arbusto ganha variação
  anti-carimbo + fruto/flor raro.
- Frames conferidos no atlas: `mushroom-01` é roseta de toco e
  `mushroom-02` é laje de tronco — fora do pro; cogumelo coletável
  virou cluster legível sobre tufo (coleta/`mushroomAvailable`
  preservados), chão da floresta usa pedra musgosa.

## Rejeições internas (captura integral 390×844, uma a uma)
1ª passada: centro do lago virou bloco escuro delimitado (degrau de
valor por tile) → véu alpha; junco da margem virou pente solto no
gramado → colado na borda e mais raro; rosetas de toco repetidas e
laje de tronco como "cogumelo" → frames removidos do pro.
Resíduos nomeados: forma em L do lago é geometria do mapa (layout
não muda nesta etapa); copa B continua massa blob aprovada; arbusto
da clareira ainda repete em grade suave; faixas horizontais de
névoa/backdrop pré-existentes no topo/base do retrato.

## Prova
14 capturas 390×844 DSF2 (floresta/lago/Pedraverde ×
manhã/tarde/noite/Lua + baseline floresta/lago) olhadas uma a uma,
zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa01/`.
Suíte 634/634, typecheck core/server ok. Sem staging/push.
