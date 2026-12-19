# Etapa 8 — Migração completa: personagens como B Pro

Veredito: **PARTIAL** até playtest de Christyan no aparelho. Sem staging, sem push,
sem merge em `main`, sem produção. Notion/ESTADO-ATUAL pendentes do integrador
(declarado, não fingido). Só apresentação `?art=pro`; baseline/hybrid/signature e
o padrão preservados; Core/save/balance/coop intocados (contrato `pubEquip`/
aparência do parceiro reusado, sem protocolo novo). Nenhum asset externo/genérico:
composição gate B sobre os modelos existentes (cluster, contorno seletivo, luz NW).

## Inventário (antes)

Kael 16×16 por código (3 direções + poses andar/batalha/caído), personalização
(6 cabelos × 8 cores, 6 peles, 4 olhos, 4 trajes × 6 cores, faixa/capa), 5 classes
(pose idle + arma), equipamento em 8 slots vestindo por overlay + set da Lua,
12 NPCs nomeados com silhueta própria no mapa, inimigos comuns/elites Lua/tier2,
chefes (Rei Esqueleto, Malachar, Harpia Rainha, Forjador Cego, Golem de Sangue),
retratos de diálogo, bestiário, cerimônia de classe, criação no título e parceiro
coop (aparência+equipamento públicos, nome no overlay).

## Antes (capturas-etapa08-antes, 65 arquivos, olhados um a um)

Defeitos nomeados: gradiente do `spriteCanvas` escurecia NW e clareava SE (luz
invertida, véu sobre o rosto) e contorno integral de 1 célula engrossava em
escala de batalha; set mítico = mancha rosa com rosto em fenda e lâmina rosa
(gate 04 violado), anel do conjunto cartoon e aura como véu; retratos genéricos
— Maren/Tomas reusavam VILLAGER, Lúcia a sprite da Mira e Sibila/Violeta/
Criança/Ivo/Brann caíam no retrato do herói; rim de batalha projetado para SE,
contra a luz; selo de elite em coroa amarela cartoon; marcador de encontro "!"
rosa no mapa; NPC sem sombra projetada; escudo da criação azul órfão igual para
todo traje e glint em cruz cartoon; cabelo longo roxo fundia com manto violeta;
esqueleto/rei/harpia liam bloco creme/roxo chapado.

## O que mudou (só `?art=pro`)

- **Raster de personagem** (`drawSpritePro`, cache com chave própria): contorno
  seletivo fino só E/S (lado da sombra), luz quente NW e sombra fria SE por borda
  de cluster — a forma segue a silhueta, sem véu/gradiente; oclusão sutil na
  base; clarão de impacto vira silhueta limpa. Vale para Kael/personalização,
  NPCs, inimigos/chefes, equipamento vestindo, parceiro coop e poses/animação
  existentes (andar, idle de classe, ataque/defesa/cast/caído) sem tocar timing.
- **Equipamento veste material**: rampa pro mistura a cor da raridade com bronze
  gasto/carvão; só a gema mantém a cor viva. Lâmina de aço com gema na guarda,
  fio de luz NW na arma de classe, anel do conjunto contido e aura neon presente
  (decisão dele) com véu menor — rosto/arma/silhueta legíveis no set mítico e no
  set da Lua. Combinações provadas: comum/raro/épico/mítico/Lua em batalha +
  mítico em exploração.
- **Retratos próprios**: os 12 NPCs nomeados + Malachar/Rei/Narrador com a
  silhueta real (lanterna da Maren, véu da Lúcia, gorro/bengala do Ivo, capacete
  do Brann, capuz/cajado da Sibila, viola da Violeta…), mesmo raster do mundo e
  fundo carvão do DESIGN.md com luz NW contida e sombra de contato. Cerimônia de
  classe e miniatura do bestiário usam o mesmo raster/fundo.
- **Identificação por cor+forma**: selo de elite em losangos bronze, marcador de
  encontro no mapa em losango carmesim, rim de batalha do lado da luz (NW),
  sombra projetada por horário nos NPCs e losango bronze aos pés do parceiro
  coop (exploração e arena) somado ao nome/aparência/equipamento já existentes.
- **Criação no título** (pro por `?art=pro`/modo persistido): escudo na cor do
  traje com luz NW, glint contido na lâmina e mini-prévia frente/lado/costas com
  a mesma luz por cluster do mundo.

## Rejeições internas registradas

1. 1ª passada: mítico continuava mancha rosa (raster novo não bastava — a rampa
   de raridade pintava o corpo inteiro) → rampa de material + lâmina de aço +
   aura contida, recapturado em `capturas-etapa08-p2/`.
2. Captura de classe mostra a espada equipada padrão nas 5 classes (a pose idle
   muda por classe; a arma segue o item equipado, como no modelo) — registrado,
   não maquiado como arma de classe.

## Resíduos honestos

Esqueleto/Rei ainda leem bloco creme (modelo 16×16 sem detalhe interno; o raster
não inventa anatomia), harpia segue massa roxa com coroa fundida, slime achatado
na pose, cabelo+manto de mesma família de cor ainda aproximam (separados pela
sombra de cluster, não por paleta nova), retrato continua sprite ampliado (não
48×48 desenhado), sem captura de lobby/parceiro coop real (identificação provada
por código+teste, não em sessão), criação do título sem captura nesta rodada.

## Prova

- Capturas integrais 390×844 DSF2 olhadas uma a uma: 65 depois em
  `capturas-etapa08/` (exploração 5 mapas + baseline, 21 batalhas comuns/elites/
  chefes/tier2, 6 personalizações × exploração/batalha, 5 classes, 5 conjuntos
  de equipamento + mítico em exploração, 14 retratos), 65 antes em
  `capturas-etapa08-antes/`, rejeição em `capturas-etapa08-p1/` e
  `capturas-etapa08-p2/`, zero page errors.
- Suíte **670/670** (`npm test`), `typecheck:core` e `typecheck:server` OK.
- Novos testes: `tests/migracao-etapa08-personagens.test.js` (4).

## Prints sugeridos para Christyan (um por vez, resolução integral)

1. `equip-mitico.png` 2. `equip-lua.png` 3. `batalha-dragon.png`
4. `retrato-maren-a-faroleira.png` 5. `heroi-longo-roxo-manto-capa-batalha.png`
6. `explora-vila.png`
