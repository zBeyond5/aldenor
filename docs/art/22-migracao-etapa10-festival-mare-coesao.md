# Etapa 10 — Migração completa: festival/maré + coesão/regressão final

**Veredito: PARTIAL** (gate final é o playtest de Christyan no aparelho).
Branch `aldenor-ui-system`, tudo gated por `?art=pro`; baseline, hybrid,
signature e o padrão atual preservados. Core, save, balanceamento e
protocolo coop intocados — só apresentação. Sem staging, sem push,
sem merge. Notion: **pendente do integrador** (não fingido).

## Inventário (antes, `capturas-etapa10-antes/`)

- **Festival da Maré** era o último desenho baseline sobre a vila Pro:
  bandeirolas = 24 retângulos 4×5 flutuando em fileira atrás das casas,
  sem corda; confete = retângulos caindo; 2 barracas = laje marrom +
  faixa marfim atrás das copas. À noite, nenhum sinal de festa além dos
  retângulos. Componentes do modelo: fileira de bandeirolas, confete,
  barracas em (7,18) e (17,18), paleta `#8D4145/#C9A66B/#557653/#69547C`.
- **Maré Baixa** ativa × inativa quase idênticas no mapa (só baú/rede
  apareciam) e **indistinguíveis na arena da costa**; a água não recuava
  visualmente em nenhum dos dois.
- Varredura: quadrado do tile das poças da Costa visível contra o piso
  `r` (quadriculação suave residual da etapa 2).

## O que mudou (só `?art=pro`)

- **Festival B Pro** (`artProFestival`, camada sobre o modelo): 4 postes
  com lanterna nos cantos da praça, cordas com catenária (2 horizontais
  + 2 diagonais), bandeirolas triangulares sombreadas balançando na
  paleta do modelo + marfim, barracas nos **mesmos ancoradouros** com
  toldo listrado dessaturado, balcão de tábuas, mercadoria e lanterna;
  confete contido sobre a praça (nasce→deriva→some), notas da Violeta
  subindo e dissolvendo; halo quente das lanternas nasce no entardecer
  e fica à noite (festival nunca é Lua — regra do Core preservada).
  Reduce-motion congela balanço/confete/notas. Fora do pro, o desenho
  histórico continua byte-idêntico (capturas baseline conferem); sem
  festival, nenhum poste/corda aparece.
- **Maré legível** (`artProMare` + arena): ativa = faixa molhada larga
  e irregular exposta na praia sul, espuma recuada para dentro do mar,
  brilho forte nas poças do norte; inativa = espuma lambendo a areia.
  Na arena da costa (só pro) a espuma recua e a faixa molhada aparece.
  Regra intacta: baú/rede/gaivotas como o modelo.
- **Coesão**: base do tile da poça igualada ao compósito do piso `r`
  (quadrado suavizado, conferido em recaptura).

## Rejeição interna (gate de olho, integral uma a uma)

Passada p1 (`capturas-etapa10-p1/`) **rejeitada**: corda fraca demais,
bandeirolas pequenas lendo pontos, postes escondidos atrás das casas,
halo de lanterna lendo névoa pálida, faixa molhada tímida. Correções:
postes mais altos, bandeirolas maiores, corda reforçada, halo menor e
mais suave, faixa/espuma reforçadas. Na varredura final, o quadrado da
poça foi rejeitado duas vezes (alpha e cor) até assentar.

## Varredura final (46 capturas, `capturas-etapa10/`)

Festival manhã/entardecer/noite/praça-sul + baseline manhã/noite + vila
sem festival manhã/noite; maré ativa/inativa/entardecer/baseline +
arena com/sem maré; 7 cenários manhã+Lua; 10 arenas manhã + 4 Lua;
título/HUD/menu/diálogo. Todas olhadas em resolução integral, uma a
uma, zero erros de página. Sem regressão nova: tapete da Cripta até o
boss presente, Malachar sem borboleta, herói inteiro nas arenas,
tintura carmesim da Lua no refúgio, festival ausente na Lua.

## Portões

- `npm test`: **679/679** (3 novos em
  `tests/migracao-etapa10-festival-mare-coesao.test.js`).
- `typecheck:core` e `typecheck:server`: verdes.
- `node server/gen-world-data.mjs --check`: idêntico.
- `npm run test:smoke`: **15/15**.
- Coop dois navegadores (script da etapa 9): A cria, B entra, prontos,
  anfitrião inicia, ambos em `explore`, zero erros.
- Build local ~2.283.753 B. Sem staging/push/merge.

## Resíduos honestos

- Barraca leste (17,18) fica atrás da loja/copas na vista da praça —
  ancoradouro do modelo preservado; a oeste lê bem.
- Maré lê por comparação (ativa × inativa); sozinha é sutil por decisão
  de profundidade — não é um evento gritante.
- Costa: retângulo do mar, forma das áreas e grade suave das poças são
  geometria do mapa (layout fora do escopo); areia ainda mostra blocos
  suaves do modelo sob o véu.
- Título: castelo azul-arroxeado, galho-mancha e fantasma do logotipo
  atrás do menu (modelo aprovado; mudar exige decisão de Christyan).
- Resíduos das etapas 1–9 seguem declarados nos relatórios delas e
  sintetizados no `RELATORIO.md`.
- PARTIAL até o playtest; Notion pendente do integrador.
