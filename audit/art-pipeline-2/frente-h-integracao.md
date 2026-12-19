# Frente H — Integração Signature (`?art=signature`): Pedraverde reconstruída

**Data:** 2026-12-18 · **Branch:** `aldenor-ui-system` · **Veredito: PARTIAL** (até o playtest do Christyan no aparelho)
**Escopo cumprido:** commits locais granulares; sem staging, sem push, sem merge, sem produção. Padrão continua **baseline**; A/B/C preservados byte a byte nos atlas.

## 1. O que foi implementado

Um quarto modo de arte opt-in, `?art=signature`, que reconstrói Pedraverde com os assets das frentes D (construções), E (terreno/árvores) e F (props), reusando a camada estática da frente G:

- **Atlas novo** `assets/atlases/pedraverde-signature.{png,json}`: 448×128, **63 frames**, PNG de **12.710 B** (sha256 `fe39d2d7…`), gerado pelo pipeline (`tools/art/build.py --offline`), não à mão. Pack total 26.662 B de 409.600 do budget (6,5%).
- **Manifesto principal** passa a **133 assets** (40 pro + 32 hybrid-original + 61 signature). As 61 entradas Signature vêm dos três manifestos parciais (`signature-buildings/terrain/props.json`) normalizados por `tools/art/signature.py` (ids `pedraverde/signature/*`, sprites copiados byte a byte, hash dos parciais confere).
- **Compatíveis B/C necessários:** só dois — `well-original` (poço; sem equivalente D/E/F e o `well-round` B foi rejeitado por leitura) e `crate-01` (caixa junto à barraca). Ambos ganharam `pedraverde-signature` na lista de atlases.
- **Fora do atlas de propósito:** `shadow-contact-16/32` (alpha semitransparente, fora do contrato de cor; a sombra continua a elipse do renderer) e as peças `buildings/parts/*` — exceto bigorna e fumaça, que entraram com pad 16×16 novo (`assets/sprites/signature/buildings/{anvil,smoke-0,smoke-1}-16.png`).
- **Paleta:** rampas `signature` adicionadas a `assets/palettes/pedraverde.json` (timber/plaster/stoneWarm/roofLia/roofEldrin/roofForge/ember/coalExtra — separação de material do doc 08; telhados derivados das cores reais das casas). Resultado: zero cor fora da paleta nos sprites Signature.
- **LICENSES.md:** seção Signature completa — material B Ninja Adventure CC0 (Pixel-Boy & AAA) + forma autoral D/E/F; candidatos CC0 da frente C usados só como material (arquivos candidatos fora do repo/atlas); props F originais (IA testada e rejeitada); compatíveis poço/caixa; peças/sombras fora do atlas.
- **Art-lab:** painel/link/iframe Signature adicionados; A/B/C preservados.

## 2. Lugares reais, âncoras e pegadas

Nada de gameplay/colisão/save/Core/coop foi tocado. As construções são ancoradas pelo pé na base da pegada real do mapa (3×2); se o sprite é maior, transborda visualmente sem mudar a lógica.

| Elemento | Lugar real | Sprite | Âncora |
|---|---|---|---|
| Casa da Lia | `HOUSES[0]` (6,13) | `house-lia` 48×48 | pé em (x+1.5, y+2) tiles |
| Casa do Eldrin | `HOUSES[1]` (11,13) | `house-eldrin` 48×48 | idem |
| Forja/loja do Borin | `HOUSES[2]` (15,15), `shop:true` | `forge-borin` 64×48 | centrada na pegada real; transbordo lateral de meio tile |
| Memorial | prop (19,16) | `memorial` 32×32 | pé na base do tile |
| Mausoléu / entrada da Cripta | `CRYPT_DOOR` (24,9) | `mausoleum` 48×48 | pé na base do tile |
| Barraca da praça | (16,13), decorativo | `market-stall` 48×32 | pegada declarada 3×1, sem colisão |
| Poço | (10,14) | `well-original` (B) | compatível |
| Placas | (13,12) / (20,12) | placa F / placa E | — |
| Barris, bigorna, jardins | (14,14)/(18,17), (17,17), (5,15)/(6,15)/(19,16)/(20,16) | barrel F, parte D, flores E | — |

**Extras decorativos só no modo signature** (tiles livres, sem colisão nem lógica nova, tipo `sigprop` na camada estática): barraca (16,13), lanternas (14,13) e (5,14), saco de grãos (15,14), caixa B (19,14), lenha (14,16). Se o atlas falhar, os extras simplesmente não desenham e o resto cai no fallback por código, como B/C.

**Terreno/árvores/props (E/F):** grama em variantes ponderadas; floresta `f/T` em `grass-dark-01` com sub-bosque esparso; caminho com bordas/cantos autotile; água em tiles cheios (ver rejeições); pedra `C` = `cobble-01`; portão `G` continua por código. ~55% dos tiles `T` ganham árvore 32×48 (pinheiro no fundo profundo, carvalhos/redonda na borda, espelho quebra repetição), com fade ao sul do herói igual B/C (limiar 0,55; B/C 0,42). Cerca horizontal × lateral, rocha, arbusto, tronco, junco e cogumelo coletável mapeados para frames E/F (cogumelo respeita `mushroomAvailable`, com brilho; coletado não desenha).

**Continua por código (decisão da frente F):** personagem, NPCs e baú. O herói do atlas continua só no `pro`.

**Overlays animados Signature:** fumaça (peças D) nas chaminés reais — Lia (132,194), Eldrin (213,194), forja (242,242) — com subida/alfa e respeito a reduced-motion; brasa pulsante na boca da fornalha; sem a bandeira antiga da casa 0 (o sprite não tem mastro) nem brilho fora do lugar. Lanternas da praça viram fonte de luz noturna nos dois sistemas de iluminação, gated por `artMode==="signature" && AssetManager.ready()` (gate `"signature"`). Véu/chama do mausoléu existentes já alinham com o sprite novo.

**Cache da frente G reusado:** caixas de segmento maiores só no Signature (mausoléu 52×60, barraca 56×44, demais objetos 36×44) para não cortar frames maiores que o tile. 34 segmentos, 296 entidades estáticas (hybrid 290; +6 extras).

## 3. Capturas reais e rejeições visuais

Método da frente G: Chromium headless, 390×844 DPR1 isMobile, reduced-motion, save semeado via `tests/support/save-codec.js`, `dist/` local (`node build.js` antes). Sem HUD = esconder via JS tudo exceto `#game` e ancestrais. Script: `frente-h-capturas.mjs` (`--bench` adiciona o benchmark); pranchas: `frente-h-pranchas.py`. Todas as capturas com `state:"ready"`, 63 frames no Signature, 0 erros de página.

- `comparativo-bcs.png` — B/C/Signature no mesmo ponto (10,16), dia, com HUD.
- `signature-dia.png` / `signature-noite.png` — (11,16), sem HUD (Lia+Eldrin+barraca parcial+forja); noite com `clockSteps 230`.
- `zoom-elementos.png` — 6 recortes rotulados das capturas Signature.
- `catalogo-signature.png` — os 63 frames agrupados D/E/F + compatíveis (assert: nenhum frame fora).
- Brutas: `frente-h-{b,c,signature}-centro-dia-hud.png`, `frente-h-signature-centro-noite-hud.png`, `-spawn-dia` (5,17), `-forja-dia/noite` (16,18), `-mausoleu-dia` (21,9), `-floresta-dia` (13,8).

Rejeições da 1ª passada, corrigidas no renderer antes do commit:

1. Retângulos pálidos fora do mapa (clareira clara em blocos 2×2 na floresta) → fora do mapa vira chão escuro de floresta.
2. Água com bordas/cantos E lia como vidro emoldurado/pool de azulejos → tiles de água cheios; a espuma animada por código marca a margem. Os frames de borda/canto continuam no atlas/catálogo, não usados pelo renderer.
3. Cerca vertical empilhada lia como escada → poste por tile nas laterais; `fence-v-01` fica no catálogo, não usado.
4. Sub-bosque/decor de floresta carimbado (papel de parede) → densidades reduzidas (tuft/cogumelo/pedras e arbustos).
5. Caminho `path-01` lia como laje segmentada → `path-02` dominante. Ainda assim a coluna vertical lê como rua de pedra/cobble com bordas recortadas — aceito nesta frente, item para o olho do Christyan.
6. Mausoléu fora de quadro nas primeiras posições → captura em (21,9).

## 4. Benchmark

Método frente G: contagem sem throttle (~300 rAF, ops por quadro desenhado) + custo CPU 4×, mediana de 3 reps de 5 s. **Headless software — não prova aparelho.** Dados brutos em `frente-h-bench.json`.

Contagem por quadro desenhado:

| Condição | total canvas | métrica bench | work ms | fps |
|---|---:|---:|---:|---:|
| signature spawn dia | 107 | 53 | 1,64 | 60 |
| hybrid spawn dia | 98 | 54 | 1,58 | 60 |
| signature centro noite | 148 | 102 | 2,03 | 60 |
| hybrid centro noite | 124 | 92 | 1,96 | 60 |

Custo CPU 4× (mediana):

| Condição | work ms | p95 | fps | sec.ents | sec.light |
|---|---:|---:|---:|---:|---:|
| signature centro noite | 6,94 | 10,7 | 57,6 | 1,63 | 1,09 |
| hybrid centro noite | 6,65 | 9,5 | 59,23 | 1,48 | 1,03 |
| signature spawn dia | 5,69 | 7,9 | 59,53 | 1,54 | 0,08 |

Camada estática: Signature 34 segmentos, 296 entidades; centro/noite 25 segmentos construídos ≈2,25 MB + variante de fade ≈60 KB. O delta noturno vs hybrid é explicado pela fumaça das 3 chaminés, 2 fontes de luz de lanterna e caixas de segmento maiores. Sem regressão estrutural; fps/work próximos do hybrid.

## 5. Testes

- `npm test` completo: **623/623 verde** (inclui os novos de modo/pack/mapeamento das construções com coordenadas de destino exatas, barraca/memorial/mausoléu, cerca horizontal/lateral, NPC/baú por código, chão autotile/água/fora-do-mapa, padrão baseline, camada estática Signature sem cortar mausoléu/barraca, determinismo do pipeline incluindo signature, budget ≤400 KB/pack).
- Smoke Playwright: **15/15**.
- `typecheck:core` e `typecheck:server` OK; `validate-atlas.mjs` OK nos 3 packs; `validate.py` OK (133 assets); `budget.mjs` OK (pack signature 26.662/409.600 B).
- Atlas pro (`efd5b4d2…`) e hybrid (`3187e9f7…`) inalterados byte a byte.
- Nota: o hash-guarda do compositor legado em `tests/lighting.test.js` foi atualizado com comentário datado — mudança intencional e espelhada no compositor B1 (lanternas Signature, inertes nos demais modos), mesmo padrão das atualizações anteriores desse hash.

## 6. Commits locais (granulares, sem push)

1. `2960ef4` — `art(signature): atlas pedraverde-signature + manifesto principal + licencas`
2. `82685a9` — `art(signature): renderer ?art=signature Pedraverde reconstruida`
3. commit desta auditoria (scripts, benchmark, capturas, pranchas e este relatório) — hash no log da branch.

Não tocados/commitados (untracked pré-existentes): `assets/source-candidates/`, `tools-local/`, `tools/art/__pycache__/`.

## 7. Limites e pendências para o olho/playtest do Christyan

- **PARTIAL** até o playtest no aparelho. Nada foi publicado: sem staging/push/merge/produção.
- Rua de pedra × terra: a coluna vertical do caminho lê como rua de cobble; decidir se é a leitura desejada para Pedraverde.
- Noite é a escuridão suave existente do jogo (lanternas/janelas/brasa visíveis, cena continua legível/clara); a iluminação global não foi mexida.
- Barraca e props da praça são decorativos e atravessáveis (lógica intocada por decisão da tarefa); se a barraca virar elemento permanente, precisa de decisão sobre colisão/interação.
- Poço compatível B tem telhadinho vermelho e pode lembrar barraca; um poço Signature próprio fecharia o conjunto.
- Árvores são "lollipop" coerentes da frente E; `cobble-01` da fortaleza lê como tijolo quente.
- Frames E não usados pelo renderer (bordas/cantos de água, `fence-v-01`) continuam no atlas/catálogo para uso futuro ou remoção consciente.
- `docs/handoff/ESTADO-ATUAL.md`, `BACKLOG.md` e a página central do Notion **não** foram atualizados nesta frente (escopo da tarefa: relatório + imagens + commits locais) — registrar na entrega ao Christyan.
