# 09 — Curadoria de assets externos (Frente C, Art Pipeline 2.0)

Data da verificação: 2026-12-18. Autoridade: `ART_DIRECTION.md` +
`01`–`07` deste diretório. Este documento é pesquisa/curadoria: nada
aqui entra no atlas sem linha em `LICENSES.md` + manifesto e gate
visual (`07`). Veredito máximo: PARTIAL até playtest do Christyan.

## Resumo executivo

1. **Ninja Adventure é CC0 de verdade** — reconfirmado hoje na página
   primária do itch.io (Pixel-Boy & AAA): uso comercial permitido,
   atribuição não exigida. Mas há uma armadilha de procedência: o
   **pack completo do itch não é o repo do GitHub**. O que o Aldenor
   baixou e importou (40 frames) veio do repo, que é só o projeto
   Godot de exemplo — um subconjunto pequeno. O pack completo
   (50+ personagens, 30+ monstros, 9 chefes, 100+ itens, tilesets de
   exterior/interior, world map, UI, VFX, áudio, fontes) **nunca foi
   baixado nem inventariado arquivo a arquivo**.
2. Dentro do repo já baixado, além dos 40 frames importados, sobra
   pouco para Pedraverde medieval: casas pré-compostas musgosas
   (vila abandonada), anéis de parede modulares, pisos de interior,
   armas-ícone, partículas e sombra. **Não há NPC aldeão, não há
   animal além do porco, não há kit modular de casa** (parede/
   telhado/porta/janela separados) no repo.
3. Para composição modular de verdade, o candidato CC0 mais limpo é
   **Kenney Tiny Town** (130 tiles 16×16, CC0 na página primária),
   com **Roguelike/RPG Pack** (1.700, CC0) para mobiliário/props e
   **Tiny Farm** (130, CC0, 2026) para fazenda/animais — a confirmar
   conteúdo no download. **Serene Village (LimeZu)** continua a
   reserva CC BY 4.0 mais completa em casas modulares, ao custo de
   atribuição obrigatória. **Buch no OpenGameArt** (CC0) serve para
   transições de terreno, não para casas.
4. Downloads desta frente: só 10 arquivos pequenos (15.525 B) do
   Ninja Adventure CC0 em `assets/source-candidates/` (não
   commitados; ver §7). Pack completo do itch e pacotes Kenney:
   **download inviável pelas ferramentas de texto desta frente**
   (botão de download não exposto; exige navegador ao vivo) — não
   foram inventadas URLs de download.

## 1. Ninja Adventure — licença e procedência (fonte primária)

- Página primária: https://pixel-boy.itch.io/ninja-adventure-asset-pack
  (lida em 2026-12-18). Declara: 50+ personagens com animação e
  faceset, 30+ monstros, 9 chefes, 100+ itens, tilesets (autotile de
  chão, exterior e interior), 1 world map, 100+ SFX, 37 músicas, UI,
  30+ VFX, 2 fontes, projeto Godot de exemplo. Updates até
  "Update #9, December 02 2026" — o pack continua crescendo.
- Licença na mesma página: *"They are released under the Creative
  Commons Zero (CC0) license. You can use any and all of the assets
  found in this package in your own games, even commercial ones.
  Attribution is not required but appreciated."* Autores: Pixel-Boy
  e AAA. A página linka o repo Godot 4:
  https://github.com/pixel-boy/NinjaAdventure
- Download registrado no projeto: zip da branch `main` via codeload,
  sha256 `56f1c4f330c88af050e1ac06cf9d11f53d59e87885178adefc5c91eefbbae4b5`.
  **Rebaixado e conferido hoje: hash idêntico** ao de
  `tools/art/sources.json`/`LICENSES.md`. O zip do repo não traz
  arquivo de licença próprio; a declaração válida é a da página
  primária (já registrado em `LICENSES.md`).
- Consequência prática: CC0 cobre uso comercial, modificação e
  redistribuição do subconjunto recortado/recolorido, sem atribuição
  legal. O registro em `LICENSES.md` é evidência, não obrigação.

### 1.1 O que o repo contém de fato (inventário completo, hoje)

Zip: 5,7 MB, 298 arquivos (98 PNG, 104 `.import`, 37 `.gd`,
21 `.tscn`, 21 `.tres`, 4 `.ogg`, 1 `.ttf`, resto projeto Godot).
PNGs de conteúdo (`content/`): apenas **31 arquivos**:

| Categoria | Arquivos | Conteúdo real |
|---|---|---|
| `content/map/` | 5 tilesets | `tileset_floor` 352×417, `tileset_village_abandoned` 320×192, `tileset_wall_simple` 160×176, `tileset_interior_floor` 352×272, `tileset_animated` 64×64 |
| `content/character/` | 5 | ninja azul, samurai azul, samurai verde (64×112 cada), porco 32×16, sombra 12×8 |
| `content/destroyable/` | 3 | caixa 14×15, pote 14×16, grama 16×16 |
| `content/weapon/` | 10 | machado, espada grande, osso, livro, clava (sprite + in_hand) |
| `content/particle/` | 5 | grama, folha rosa, pote, pedra, madeira |
| `content/ui/` | 3 | corações |

O resto dos 98 PNG é ícone de editor Godot, tema de UI
(`theme/`, nine-patch) e FX de ambiente (`system/environment/fx/`:
nuvem, névoa, folha, chuva, raio de luz, neve). Áudio: 4 `.ogg`
(o pack anuncia 37 músicas + 100 SFX — não estão no repo).

**Leitura:** o repo é uma vitrine jogável, não o pack. Qualquer
afirmação sobre "o conteúdo completo do Ninja Adventure" a partir do
repo está errada; o completo só existe no download do itch.

### 1.2 O que já foi importado (40 frames)

`tools/art/sources.json`: 40 frames de 8 arquivos-fonte (a nota
"41 frames" em `docs/handoff/ESTADO-ATUAL.md` diverge por 1 do
manifesto executável — vale o manifesto). Distribuição: floor 16
(grama, terra + bordas/cantos, pedra, caminho pálido), village 14
(casa-celeiro 64×64, 2 árvores grandes 48×48, 2 pequenas 32×32,
pinheiro, 2 arbustos, pedra, pedrinhas, tronco grande, cerca,
2 cogumelos), animated 4 (flor, rejeitada como decor de chão),
wall 1 (poço redondo), destroyable 3, porco 2. Rejeições já
registradas em `assets/catalog/rejections.md` (ninja/samurai,
ruína, estátua de sapo, neve/lava/areia saturada, UI, áudio).

## 2. Além dos 40: candidatos e rejeições no repo (inspeção visual hoje)

Inspecionados os 5 tilesets em grade 16px sobreposta. Coordenadas
`[x, y, w, h]` no arquivo-fonte, prontas para `sources.json` se
aprovadas no gate.

### 2.1 Casas — pré-compostas, musgosas, NÃO modulares

`tileset_village_abandoned.png` (320×192, 35 cores) é uma folha de
objetos de vila **abandonada**: toda casa vem pronta, com musgo
verde sobre telhado e parede. Não há peças separadas de parede,
telhado, porta ou janela para montar casas de larguras variadas.

| Candidato | Crop | Leitura / destino |
|---|---|---|
| Casa telhado laranja + chaminé | `[64,0,48,48]` | A mais "viva" da folha; telha já quente. Desmusgar por recolor (musgo→telha/marfim) = 2ª casa de Pedraverde sem espelhar a celeiro |
| Casa 2 andares musgosa (topo) | `[176,0,48,48]` | Fachada alta; variante de casa de mercador/prefeitura após desmusgo |
| Casa 2 andares musgosa (base) | `[176,48,48,48]` | Par da anterior ou casa separada; porta larga lê como celeiro/loja |
| Casa de pedra em ruína | `[0,0,64,48]` | Rejeitada p/ Pedraverde viva (já registrado); candidata a ruína na borda da Cripta/Costa, não à praça |
| Casa-plataforma na árvore | `[224,0,48,80]` | Plataforma laranja + tronco; lê como posto de vigia/caça. Só se redesenhada; risco "casa na árvore" infantil |
| Casa vista de lado | `[272,0,48,48]` | **Rejeitar**: perspectiva lateral quebra a projeção 3/4 (`01`) |
| Muro de pedra em ruína | `[272,48,48,32]` | Segmento de muro quebrado; borda de cemitério/Cripta, contenção de praça em ruína |
| Rochas e lajes de caminho | `[112,32,64,32]`, `[112,80,32,32]` | Pedras de caminho/penhasco pequeno; preencher transição grama→pedra |
| Tronco caído / tocos | `[96,96,16,80]`, `[112,128,32,64]` | Já há `stump-big`; variantes p/ floresta sem repetir carimbo |
| Cerca de estacas | `[144,144,32,32]` | Variante da cerca importada; curral/horta |
| Estátua de sapo | `[144,80,32,32]` | **Rejeitar** (oriental, já registrado) |
| Props cortados na borda inferior | `[240,176,80,16]` | **Rejeitar**: cercas/portões/placas truncados pela folha; incompletos |

Plano de composição a partir daqui (sem kit modular): cada casa é
um objeto 3×2 (pegada) com transbordo norte, desmusgada e
recolorida p/ rampa `architecture` de Pedraverde, variada por
espelho + troca de matiz de telhado + overlays originais da bancada
(porta, janela emissiva, floreira, lenha, placa) — o caminho que a
variante C já provou. Variedade real de casas exige fonte modular
(§4) ou desenho original; o Ninja do repo entrega no máximo
**3 silhuetas de casa vivas** (celeiro importada + laranja + 2
andares) sem virar carimbo.

### 2.2 Terreno — autotiles por bioma, reaproveitáveis com recolor

`tileset_floor.png` (352×417 — altura não múltipla de 16; tratar
como folha de blobs de autotile, não grade limpa): pares de blob
completo (centro, bordas, cantos, diagonal) para areia clara,
areia rosa, terra/grama (2 verdes), neve, pedra marrom, gelo e
lava. Já importados: grama, terra, pedra, caminho pálido.

- **Areia clara** (bloco superior esquerdo): candidata à Costa do
  Naufrágio após dessaturar p/ areia pálida do bioma (`03`); a
  versão rosa é rejeitada (saturação/identidade).
- **Pedra marrom** (bloco médio direito): chão de Cripta/Minas com
  recolor p/ basalto quente; junta irregular boa, sem xadrez.
- **Lava** (bloco inferior direito): só como acento ≤3% nas Minas
  de Brasa, nunca chão comum (`03`); recolor obrigatório (laranja
  chapado atual estoura o orçamento de saturação de `02`).
- **Neve/gelo**: sem bioma correspondente — rejeitar.
- Falta no repo: **água** (nenhum tile de água nos 5 tilesets) e
  transição grama→água. Água continua original/VFX ou outra fonte.

### 2.3 Parede modular — o único kit de verdade do repo

`tileset_wall_simple.png` (160×176): 4 anéis completos de parede
(cantos + bordas + poço central) em bege, laranja, tijolo marrom e
verde-musgo. Só o poço bege foi importado (`well-round`, e mesmo
assim rejeitado no renderer como donut top-down).

- Cantos/bordas bege e tijolo: contenção de praça, mureta de poço,
  borda de plataforma — modular de verdade (peças 16×16 combináveis).
- Anel verde-musgo: muro de Cripta/jardim abandonado.
- Anel laranja: rejeitar como está (saturação); só via recolor total.
- Atenção à perspectiva: parede é vista quase de cima (topo largo);
  provar contra `01` (face sul + topo achatado ≈4px) antes de usar
  como parede de casa — serve melhor como mureta baixa.

### 2.4 Interior — ornamental oriental, uso estreito

`tileset_interior_floor.png` (352×272, **não importado**; baixado
como candidato, §7): 6 pisos ornamentais (creme, areia, tijolo
laranja, verde-cinza, amarelo-cobble, marrom escuro cobble).
Motivo geométrico repetido lê como tatami/templo — **não importar
indiscriminado**: no máximo o cobble marrom escuro (bloco inferior
direito) como chão de Cripta/Minas após recolor, e o verde-cinza
dessaturado como pedra molhada da Galeria. Os demais: rejeitar
para Pedraverde (interior de casa aldeã pede tábua/pedra simples,
que este arquivo não tem).

### 2.5 NPC, animais, itens, partículas

- **NPC aldeão: não existe no repo.** Só ninja/samurai (rejeitados:
  a leitura oriental sobrevive ao recolor) e o porco (importado,
  idle 2 frames, sem direções). Galinha, vaca, cachorro, aldeão,
  mercador: **lacuna confirmada** — ou vem do pack completo do
  itch (50+ personagens, maioria temática ninja; filtrar aldeões/
  animais se existirem), ou de Kenney Tiny Farm/Tiny Town, ou
  desenho original 16×24 (`04`).
- **Armas como ícone** (`content/weapon/*/sprite.png`, 7–12px):
  machado 11×13, espada grande 7×16, clava 8×14, livro 9×9, osso
  7×12. Abaixo da grade de ícone 16×16/traço 2px (`05`): servem
  como base de silhueta p/ redesenho, não como ícone final direto.
  Baixados 4 como candidatos (§7); osso ficou fora (leitura cômica).
- **Partículas** (`content/particle/` + `system/environment/fx/`):
  folha (versão verde do FX, não a rosa), lascas de madeira/pedra,
  chuva no chão, névoa, nuvem, raio de luz. Referência de look p/
  VFX por código (`06`); folha/madeira/pedra baixadas como
  candidato de debris. Névoa/nuvem/raio são overlays grandes suaves
  — fora da grade, só referência.
- **Sombra** `content/character/Shadow.png` 12×8: elipse de contato
  pronta; candidata direta (recolor p/ sombra do bioma).
- **UI corações, fonte, tema nine-patch, áudio**: fora de escopo
  (UI é do DESIGN.md; áudio é outra frente).

## 3. O pack completo do itch — o que falta baixar e filtrar

A página promete categorias que o repo não tem: 50+ personagens
com faceset, 30+ monstros, 9 chefes, 100+ itens, tileset de
interior e exterior completos, world map, 30+ VFX. Para
Pedraverde medieval, o filtro de curadoria ao baixar deve ser:

- **Procurar**: aldeões/mercadores/guarda sem leitura oriental,
  animais de fazenda (galinha, vaca, ovelha, cachorro, gato),
  casas não abandonadas e peças de interior (mesa, cama, fogão,
  estante), água/ponte, cerca/portão, plantação, itens de inventário
  medievais (poção, chave, pergaminho, comida).
- **Rejeitar na porta**: ninja, samurai, shuriken, katana, torii,
  pagode, cerejeira rosa, tatami, lanterna de papel, qualquer
  silhueta que continue oriental após recolor (critério já usado).
- **Download inviável nesta frente**: o itch.io entrega por botão
  com fluxo próprio; as ferramentas de texto não expõem a URL do
  arquivo e URL não se inventa. Requer navegador ao vivo (parent)
  ou download manual do Christyan. Ao baixar: registrar sha256,
  inventariar árvore completa, e só então promover candidatos —
  o pack inteiro nunca entra no repo (`LICENSES.md`).

## 4. Outras fontes CC0/permissivas comparadas (página primária)

### Kenney (CC0 em todas as páginas lidas hoje)

| Pacote | Página primária | Conteúdo declarado | Fit Pedraverde |
|---|---|---|---|
| Tiny Town | https://kenney.nl/assets/tiny-town | 130 assets 16×16, CC0, v1.1 (2025-01-01), tags town/overworld | **Melhor kit modular CC0**: casas por peças, telhados, cercas, árvores, caminhos, aldeões-cenário. Estilo limpo/vetorial exige recolor + outline p/ casar com a rampa quente |
| Roguelike/RPG Pack | https://kenney.nl/assets/roguelike-rpg-pack | 1.700 assets 16×16, CC0, tags town/furniture | Mobiliário, props de interior, itens; fonte de preenchimento, não de identidade |
| RPG Urban Pack | https://kenney.nl/assets/rpg-urban-pack | 480 assets 16×16, CC0, tags city/urban/character | Urbano moderno demais p/ vila medieval; só props neutros pontuais |
| Tiny Farm | https://kenney.nl/assets/tiny-farm | 130 assets 16×16, CC0 (2026) | Fazenda/animais/plantação — verificar no download se cobre a lacuna de animais |
| Tiny Dungeon | https://kenney.nl/assets/tiny-dungeon | 130 assets 16×16, CC0 | Cripta/Minas: pedra, portas, props; tom escuro pede recolor |
| RPG Base | https://kenney.nl/assets/rpg-base | 230 assets, CC0 (2014) | Terreno/natureza antigos; só se faltar transição |

Download Kenney também **inviável nesta frente** pelo mesmo motivo
(botão sem URL exposta ao texto; a página ainda intercala pedido de
doação). Licença, porém, está verificada na fonte primária: CC0,
sem atribuição, uso comercial e redistribuição livres.

### OpenGameArt — Buch (CC0)

- Happyland tileset — https://opengameart.org/node/20049 — Buch,
  CC0 (atribuição não exigida), `tileset.png` 11,9 KB: exterior
  grama/água/pedra 16×16. Valor: **transições de terreno e água**,
  que o Ninja do repo não tem. Risco: estilo Zelda-like (a página
  de "Orthographic outdoor tiles" do mesmo autor discute a
  semelhança com LoZ e conclui inspiração, não derivação) — usar
  como base de transição recolorida/redesenhada, nunca como
  identidade visual reconhecível.
- The Field of the Floating Islands (Buch, CC0): grama/pedra/água/
  árvore 16×16; mesma família, mesma ressalva.
- Dungeon tileset (Buch, CC0): dungeon ortogonal 16×16 com props;
  candidato p/ Cripta se o Tiny Dungeon não casar.

### Serene Village — LimeZu (CC BY 4.0, reserva)

https://limezu.itch.io/serenevillagerevamped — 16×16, licença
Creative Commons Attribution v4.0 declarada na página. É, em
conteúdo, o kit de vila medieval mais completo dos comparados
(casas modulares em vários estilos, árvores, terreno, objetos
animados). Custos: atribuição obrigatória desde o primeiro commit
(crédito + link da licença + indicação de mudanças) e uma
ambiguidade a resolver na página primária antes de baixar —
terceiros citam "redistribuição standalone proibida" junto do
CC BY, o que conflitaria com repo público contendo o subconjunto;
confirmar o texto exato do autor. Sem download nesta frente.

### Rejeitados / fora

Tiny Swords (sem redistribuição), LPC (share-alike contamina
derivados), pacotes pagos sem licença de redistribuição e
"CC0" de marketplace sem página primária verificável — fora,
conforme `LICENSES.md` e skill de direção de arte.

## 5. Comparação e recomendação

| Critério | Ninja (repo) | Ninja (itch completo) | Kenney Tiny Town+Farm | Serene Village | Buch OGA |
|---|---|---|---|---|---|
| Licença | CC0 ✔ | CC0 ✔ | CC0 ✔ | CC BY 4.0 | CC0 ✔ |
| Casas modulares | ✘ pré-compostas | ? a inventariar | ✔ peças 16×16 | ✔✔ | ✘ |
| NPC/animais | ✘ (só porco) | ? 50+ chars, filtrar oriental | parcial (verificar) | parcial | ✘ |
| Terreno/água | sem água | ? | ✔ | ✔ | ✔ água/transição |
| Risco de identidade | musgo/abandono | oriental | limpo demais | estilo próprio forte | Zelda-like |
| Download hoje | ✔ hash conferido | ✘ navegador | ✘ navegador | ✘ navegador | arquivo direto na página |

Ordem recomendada: **(1)** baixar o pack completo do Ninja via
navegador e inventariar (é a mesma licença/família visual do que já
está no jogo; maior chance de aldeão/animal/interior compatível);
**(2)** Kenney Tiny Town + Tiny Farm como kit modular CC0 de casas
e fazenda; **(3)** Serene Village só com decisão expressa sobre
atribuição; **(4)** Buch apenas para transição/água redesenhada.
Em todos: subconjunto recortado + recolor determinístico p/ paleta
fechada + manifesto antes do atlas; misturar fontes sem normalizar
outline/luz/perspectiva vira colagem reconhecível.

## 6. Plano de composição modular (Pedraverde)

1. **Base de casa 3×2**: parede sul (porta + 1–2 janelas) + telhado
   duas águas com transbordo norte, peças 16×16 combináveis em
   largura (3, 4, 5 tiles) — fonte: Kenney Tiny Town ou Serene;
   Ninja entra como silhueta pronta desmusgada (3 variantes, §2.1).
2. **Variação sem carimbo**: matiz de telhado dentro da rampa
   (terracota/bronze/madeira), anexo lateral 1×1 (lenha, estábulo,
   barraca), prop de vida por casa (cerca, horta, varal, barril),
   espelho só quando a porta não denunciar.
3. **Terreno**: blob de autotile terra/grama do Ninja (já importado)
   + transição p/ pedra da praça (wall_simple bege como mureta) +
   água original/VFX até vir fonte aprovada.
4. **Vegetação**: árvores Ninja importadas + variantes de tronco/
   toco (§2.1) agrupadas em clareira/dossel, nunca grade (`01`/`03`).
5. **NPC/animais**: lacuna aberta; nenhum candidato aprovado nesta
   frente além do porco já importado. Não preencher com ninja
   recolorido.
6. **Gate por peça**: silhueta em preto, leitura 390×844, paleta
   fechada, sombra de contato, colisão declarada, manifesto —
   `07` inteiro, sem exceção por "veio de pack profissional".

## 7. Downloads desta frente (declarados)

Destino único: `assets/source-candidates/ninja-adventure-cc0/`
(licença CC0 verificada na página primária, §1). **Não commitados**
— commit desta frente é só documentação; os binários ficam como
candidatos locais aguardando gate e linha em `LICENSES.md`/
manifesto antes de qualquer promoção. Total 15.525 B, 10 arquivos,
extraídos do zip cujo sha256 confere com o registrado:

| Arquivo candidato | Origem no zip | Dim. | sha256 (prefixo) |
|---|---|---|---|
| `tileset_interior_floor.png` | `content/map/tileset_interior_floor.png` | 352×272 | `e281598e2d90…` |
| `shadow.png` | `content/character/Shadow.png` | 12×8 | `b0ba84bf6132…` |
| `weapon-axe-sprite.png` | `content/weapon/axe/sprite.png` | 11×13 | `122b3452d5d9…` |
| `weapon-big-sword-sprite.png` | `content/weapon/big_sword/sprite.png` | 7×16 | `3d2263f8cf38…` |
| `weapon-club-sprite.png` | `content/weapon/club/sprite.png` | 8×14 | `06c6f31f26c4…` |
| `weapon-book-sprite.png` | `content/weapon/book/sprite.png` | 9×9 | `002f4bb82b50…` |
| `particle-wood.png` | `content/particle/particle_wood.png` | 96×16 | `5a1ab0c044af…` |
| `particle-rock.png` | `content/particle/particle_rock.png` | 80×16 | `a44bdf43ba95…` |
| `fx-leaf.png` | `system/environment/fx/leaf.png` | 72×7 | `4c46d476572f…` |
| `fx-rain-on-floor.png` | `system/environment/fx/rain_on_floor.png` | 24×8 | `29ef5a439960…` |

Não baixados (inviável nesta frente, §3–§4): pack completo Ninja
(itch), Kenney Tiny Town/Tiny Farm/Roguelike, Serene Village.
Nenhum staging, nenhum push, nenhum asset promovido ao atlas.
