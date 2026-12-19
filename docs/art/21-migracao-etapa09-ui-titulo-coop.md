# Etapa 9 — Migração completa: UI / título / coop como B Pro

**Veredito: PARTIAL** (gate final é o playtest de Christyan no aparelho).
Branch `aldenor-ui-system`, tudo gated por `?art=pro`; baseline, hybrid,
signature e o padrão atual preservados. Core, save, balanceamento e
protocolo coop intocados — só apresentação. Sem staging, sem push,
sem merge. Notion: **pendente do integrador** (não fingido).

## Inventário (antes)

35 superfícies capturadas 390×844 DSF2 em `capturas-etapa09-antes/`
(título, criação, continuar, coop, config, HUD, minimapa, objetivo,
rápido, diálogo, Herói/Talentos/Missões/Mochila/Bestiário/Conquistas/
Salvar/Ajustes/Ajuda + sub-abas, combate/habilidades/itens, baselines).
Defeitos nomeados, um a um:

- HUD sem placa por direção dos estratos, mas ícones de linha fina
  (Lucide) violando DESIGN §1.4; objetivo e toast competindo;
  joystick anel fino; botão A serifado.
- Minimapa pergaminho claro com água/fortaleza azuis e ruído de
  pinheirinhos; marcador do jogador pequeno.
- Talentos sem ícone, pips `●○`; habilidades sem ícone único (só
  sparkle genérico); itens de uso sem ícone nem efeito.
- Mochila: chip azul-ardósia órfão, raridade saturada fora dos
  materiais, luvas liam elmo/blob, botas liam "LL", elmo lia rosto.
- Bestiário grade apertada com barra de progresso azul invisível;
  conquistas dominadas pelo botão "Fixar", progresso invisível.
- Ajustes: estado só por palavra, sem forma.
- Título/criação/continuar/coop: conteúdo centralizado com ~60% de
  vazio; coop sem presença da dupla; castelo azul-arroxeado e galho
  como mancha (resíduo do modelo aprovado — cena não redesenhada,
  dragão não reintroduzido).
- Overflow medido: Missões 1280 (**interface anterior preservada por
  decisão de Christyan — não redesenhada**), Bestiário 371,
  Conquistas pendentes 541, Mochila/Peças (11 itens) 455,
  Ajuda/Batalha 114.

## O que mudou (só `?art=pro`)

- **Fundação**: `data-art` no `<html>`; nova camada
  `src/styles/18-ui-pro.css` (última no manifesto), toda regra sob
  `html[data-art="pro"]`. Nenhuma regra mira `.quest-item`.
- **Ícones pixel únicos** 16×16 (`ICO_PIXEL`/`icoPixelSvg`/`icoPro`):
  menu, mapa, mochila, expandir, dado, chevrons, fechar, espada,
  escudo, fogo, corte, tempestade, cura, postura, poção, essência,
  elixir, fugir e os quatro talentos. Fora do pro, `icoSvg` mantém o
  traço fino histórico e `icoPro` devolve vazio (baseline intacta).
- **HUD**: direção "sem placa" dos estratos respeitada; legibilidade
  por sombra, barras HP/MP/XP dessaturadas, joystick com miolo
  bronze, botão A bronze com texto carvão, toast com filete bronze.
- **Minimapa pro**: cartografia carvão/bronze com a mesma informação
  (caminho, água dessaturada, copas em cluster, casas com telhado,
  moldura bronze, "N"); marcador do jogador losango marfim com
  entalhe de direção. Pergaminho baseline preservado.
- **Itens**: mapas únicos para luvas (par de manoplas), elmo (nasal/
  pluma, sem rosto) e botas; silhueta de slot vazio carvão
  (`#3A3022`) em vez de azul; filete de raridade na base; pintura
  com a luz NW por cluster da etapa 8. Raridades dessaturadas.
- **Menu**: chips carvão, bestiário/conquistas compactados com a
  especificidade dos estratos, progresso bronze visível, "Fixar"
  fantasma, pips de talento `◆◇`, ícones em talentos/habilidades/
  itens de uso e de batalha, interruptor com losango cheio/vazado
  além da palavra, aba ativa com losango.
- **Diálogo**: sem cartão, retrato com filete bronze, HUD esmaecido.
- **Combate**: deck sem caixa dentro de caixa, aba ativa bronze.
- **Título**: grade carvão/bronze contida sobre a cena aprovada
  (vinheta, clarão, dither em cluster), sheets ancoradas no topo,
  palco do herói com filete.
- **Coop**: presença da dupla na tela inicial (dois retratos e
  `◆—◆`, parceiro como losango aguardando), cards carvão, status do
  lobby sem sobreposição, corpo rolável, ghost legível. Atos
  `data-coop` e protocolo inalterados.
- **Transições**: `ald-pro-rise` 260ms sheets / 180ms diálogo,
  respeitando `prefers-reduced-motion` e `body.reduce-motion`.

## Rejeição interna (gate de olho)

Passada p1 (`capturas-etapa09-p1/`) **rejeitada** olhando uma a uma:
placa do HUD não vencia os `!important` dos estratos (e a direção
deles é sem placa — respeitada), botão A escuro sobre escuro,
glifos menu/mapa/mochila ilegíveis como blocos, dither do título
lendo poeira/neve, minimapa escuro demais, compactação de
bestiário/conquistas sem efeito por especificidade, losango
duplicado na aba de combate, ícones de habilidade pequenos,
fogo lendo vela e tempestade interrogação. Correções aplicadas e
recapturadas (`capturas-etapa09/`); lobby em dois navegadores ainda
revelou status sobrepondo a nota e ghost sólido — corrigidos e
revalidados.

## Overflow antes → depois (px, 390×844)

| Superfície | Antes | Depois |
|---|---:|---:|
| Mochila/Peças (11) | 455 | 280 |
| Bestiário/Pedraverde | 371 | 231 |
| Conquistas pendentes | 541 | 417 |
| Bestiário/Além | 5 | 0 |
| Ajuda/Batalha | 114 | 117 |
| Ajustes/Tela | 0 | 5 |
| Missões/Diário | 1280 | 1280 (preservado) |
| Demais 28 superfícies | 0 | 0 |

Scroll restante é volume de conteúdo (11 peças, 14 pendentes) já
organizado em abas — declarado, não escondido.

## Coop dois navegadores

Servidor coop local + dois contextos Chromium, fluxo pela UI:
A cria campanha, B entra pelo convite, ambos prontos, anfitrião
inicia; os dois em `explore`, zero erros de página. Capturas em
`capturas-etapa09-coop/` (aguardando, entrou, dupla, prontos A/B,
jogo A/B), olhadas uma a uma.

## Portões

- `npm test`: **676/676** (6 novos em
  `tests/migracao-etapa09-ui-titulo-coop.test.js`; três falhas
  intermediárias corrigidas na causa, sem enfraquecer teste).
- `typecheck:core` e `typecheck:server`: verdes.
- `node server/gen-world-data.mjs --check`: idêntico.
- `npm run test:smoke`: **15/15**.
- Build local ~2.274.478 B. Sem staging/push/merge.

## Resíduos honestos

- Castelo azul-arroxeado e galho-mancha do título (modelo aprovado;
  mudar exige decisão de Christyan).
- Fogo/tempestade abstratos, distintos mas não literais a 20px;
  glifo do mapa lê grade de dobras, mochila lê bolsa sólida.
- Casas do minimapa como barras marfim; lago ainda mancha azul
  dessaturada.
- Criação/coop mantêm vazio inferior (conteúdo curto, rodapé fixo).
- `DEF -4` na captura do Herói é artefato do save de captura.
- Ajuda/Batalha e Ajustes/Tela com overflow residual pequeno.
- PARTIAL até o playtest; Notion pendente do integrador.
