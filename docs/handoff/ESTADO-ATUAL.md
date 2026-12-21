# Estado atual — Aldenor

Atualizado em **2026-12-20** (incorporação da fonte remota +
proposta coop de 18/12 reaplicada + staging/Worker republicados
juntos). **Regra:** quem entregar qualquer implementação atualiza
este arquivo, o BACKLOG e a página central do Notion na mesma
entrega, com data e commit.

## Anúncio "Missão aceita" (2026-12-21, PARTIAL até playtest)
Pedido do dono: ao aceitar uma missão, placa central "MISSÃO ACEITA"
com o nome da missão, 3 s opaca e 2 s ficando translúcida até sumir.
Detector único por transição de estado em
`src/game/ui/19-loja-objetivos-e-minimapa.js` (principal + 11 missões
conhecidas; load com missão ativa não anuncia), placa em
`src/index.template.html` + `src/styles/09-hud.css` (fade CSS de 5 s:
opacidade cheia até 60%, zero em 100%), sem bloquear toque. Teste
`tests/ui/ui-missao-aceita.test.js`. Orçamento de código 625k->627k
gzip com registro em `tools/art/budgets.json` (medido 625.776).
Branch `colab/zmigos-aprendiz`, PR para `aldenor-multiplayer`.
Pendente: playtest no aparelho e página central do Notion (sem acesso
nesta entrega).

## Reestruturação 02 — arquitetura (2026-12-20, PARTIAL até playtest)
Autorizada pelo Christyan: renomear, subpastas por domínio, globais
compartilháveis declarados. `core/` → `src/shared/{regras,expansao,
contratos}` (fonte única cliente+servidor), `server/` →
`src/coop/{cliente,servidor,protocolo}`, `src/game/` por domínio
{mundo,combate,sistemas,arte,ui,audio,coop}, tests/tools em
subpastas, raiz só convenção (20→10 soltos; tests 316→0, tools
27→0, game 30→0). Mapa e equivalência de caminhos em
`docs/arquitetura.md`. Sem mudança de comportamento/save. Portões:
suíte 822/822, typechecks, smoke 15/15, contrato coop 13/13.
Staging+Worker republicados da mesma fonte: build `c920bf22`, hash
normalizado servido = dist, digest cliente = `/health`. Commits
locais na branch `reestruturacao-02` (79b7249…4f77099 + este
registro); push agrupado para `aldenor-multiplayer` em lotes.

## Incorporação 2026-12-20 (PARTIAL até playtest)
Decisão do Christyan: incorporar a fonte da outra IA
(`aldenor-multiplayer` `be0e6a5`) reaplicando a proposta coop de
2026-12-18, que o snapshot dela não continha. Reaplicado sem
conflito: erro legível em proposta concorrente, TTL pausado com
respondedor desconectado (`ttlPausedAt`), banner "proposta fica
guardada", testes e prova visual 390×844. Suíte **822/822**
(816 dela confirmados + 6 novos), typechecks e gen --check verdes,
smoke 15/15 após dispensar o Guia no teste de batalha. Staging +
Worker republicados da mesma fonte: build `a55830b6`, hash
normalizado servido = dist, digest cliente = `/health`
(`f61b63d9…`), contrato coop remoto 13/13 via websocket. Backup
pré-incorporação em `backup-pre-incorporacao-2026-12-20`. Próximo:
playtest dele; depois Arena coop sincronizada.

## Publicação no GitHub — estado real (2026-12-19 noite, PARTIAL)

Christyan mandou publicar tudo: árvore completa atual na branch
`aldenor-multiplayer` de `zBeyond5/aldenor`, sem tocar `main`, sem
merge, sem force, `original/` intacto. Local: branch
`aldenor-ui-system`, HEAD `140fa2e` (estado real `0c9df81` +
materializador `2a6f8d6`/`140fa2e`), suíte 816/816 e build verdes
antes do push. Remoto: `aldenor-multiplayer` de `bb820a3` para
`c980774` (snapshot em 7 lotes + 2 deleções de obsoletos + correção
do materializador), árvore remota com **658 arquivos de texto**,
nomes e conteúdo idênticos ao texto local (diferença só de bit
executável em 11 scripts `tools/art/*.py`, restaurado pelo
materializador). **Limitação declarada:** a rota snapshot do
conector GitHub só sobe UTF-8 — os **240 PNGs** (incl. ícones PWA
`src/pwa/icon-192.png`/`icon-512.png`) não estão na árvore remota
como binários; vão em `tools/binaries/png-archive.json` (texto,
sha256 por arquivo) e `tools/binarios/materialize-binaries.mjs` os restaura
nos caminhos exatos no `pretest` e no início do `build.js`.
Provado em checkout limpo só-texto e em clone da branch remota:
materializa 240 PNGs, build ok, suíte 816/816 (Node 22 e 24).
Fora da publicação: `assets/source-candidates/` (candidatos CC0
não usados no build), `tools-local/` (helpers locais com deploy) e
`__pycache__/` — os dois últimos agora no `.gitignore`.
CI na branch: runs dos lotes intermediários falharam (árvore parcial
durante o upload); run do commit `e46388f` falhou em `npm test`
(1 teste: bit executável, corrigido); run de `c980774` também
falhou em `npm test` — não reproduzido localmente em clone limpo
Node 22/24 nem em UTC (816/816), log da CI inacessível sem auth
(403); suspeita de flake de timing no runner, a confirmar no
próximo run. Expansão **A Ordem de Malachar 01–27** entregue
PARTIAL (guia contextual, clima regional, árvore global/8
especializações, 5 classes, 6 climas, 12 espécies em bolsões de
spawn, convergência de pistas, candidata com rollback; suíte
772/772 à época). **B Pro é o padrão visual** sem parâmetro desde
2026-12-19. Staging reversível https://aldenor-staging.pages.dev/
build `ef6d3b31`. Pendências: playtest no aparelho (PARTIAL até
lá), CI verde confirmada, push convencional para os PNGs entrarem
como binários e o arquivo de materialização ser removido, dupla
coop real, endgame fácil herdado, decisões de merge/produção.

## Braços estendidos + capacetes com overflow (2026-12-19, PARTIAL)

Christyan: capacete cobre toda a área do cabelo (frente/costas/lado)
e pode expandir além do personagem (chifres); braço também estende
além do corpo, mão afastada dando espaço à arma, corpo intocado.
Grade do equipamento ganha margem de overflow 20×18 (32: 40×36),
corpo em (2,2): chifres genérico/Lua fora da caixa, painéis laterais
cobrem cabelo longo (até y11) e rabo (x13-14), olhos/rosto livres.
Braço: ombro (x3/x12,y8, pauldron) → cotovelo (x2/x13,y9) → pulso
(x1/x14,y10) → luva além do corpo (x0/x15,y10-11), pose acompanha;
cabo x14 dentro da luva, lâmina x14-15 vertical longe da cabeça;
garra/presas da Lua verticais no mesmo eixo. Suíte 816/816,
typechecks verdes, smoke 15/15, prints genérico/Lua 3 vistas +
batalha em `~/workspace/aldenor-ui-audit/bracos-capacetes/`.
Staging reversível build `ef6d3b31` servida verificada (cmp
servido=dist, /health ok), rollback salvo na pasta da entrega.
Validação independente 4,5/10 reprova como final (cotovelo/empunhadura
fracos na escala real, capacete+tronco fundidos, Lua massa escura) —
correções nomeadas aplicadas após a validação (arma Lua vertical,
braço dobrado, chifre conectado), sem revalidação. PARTIAL até
playtest. Sem push/merge/produção.

## Equipamento 32×32 com LOD (2026-12-19, PARTIAL)

Christyan aprovou a bancada equip-densidade e mandou integrar:
equipamento em grade 32×32 (célula = metade da do corpo 16, corpo/
mapa intocados) na batalha/arena, LOD 16 simplificado na exploração,
todas as vistas/peças genérico+Lua+armas+poses, detalhe contido por
slot, contorno na grade nova, espada estreita vertical longe da
cabeça, acento único. Regra/exceção registrada no `AGENTS.md`
(64 segue rejeitado). Suíte 816/816, typechecks verdes, smoke 15/15,
prints/movimento em `~/workspace/aldenor-ui-audit/equip-32/`.
Staging reversível build `6583fa69` servida verificada (cmp
servido=dist, /health ok), rollback `27d5bb2e`. Validação
independente reprova 4,5/10 (mão/cabo, escudo fundido, pose híbrida
da batalha, Lua coral) — PARTIAL até playtest. Sem push/merge/produção.

## Equipamentos simplificados — 100 execuções (2026-12-19, PARTIAL)

Christyan rejeitou a entrega anterior (muita informação, blocos
deslocados; "100 rodadas" = 100 execuções completas). Refeito em
10 lotes de 10, cada execução com defeito nomeado no print,
correção, validação e registro em
`~/workspace/aldenor-ui-audit/equipamentos-100exec/LEDGER-100.md`:
composição única do equipamento (contorno/luz uma vez), mapas
genéricos frente/costas/lado com clusters grandes e um acento,
armas com grip em (12,10), Lua J/U/Q/r/w, aura contida, raridade
sem camada de forma. Genérico 160/163/164 → 149/149/141 células;
Lua frente 192 → 150, isolados 2 → 0, componentes 3 → 1.
Suíte 807/807, typechecks verdes, smoke 15/15. Staging reversível
build `511c021e` servida verificada (cmp servido=dist, /health ok),
rollback `a3efb597` em
`~/workspace/aldenor-ui-audit/equipamentos-100exec/rollback/`.
Notion central atualizado. PARTIAL até playtest. Sem
push/merge/produção. Árvore de spawn em andamento não foi tocada
nem commitada nesta entrega.

## Equipamentos 100 rodadas (2026-12-19, PARTIAL)

Playtest: personagem/equipamentos estranhos. 100 rodadas em 10 lotes
(pesquisa antes): value/hue shifting, materiais, frente, costas/capa,
lateral, armas em mapa de pixels (fim do retangulo escalado), oclusao
por vista, raridade por forma, Lua rim, batalha/coesao. Suite 803/803,
typechecks verdes, smoke 15/15. Staging reversivel build `a3efb597`
servida verificada, rollback em
`~/workspace/aldenor-ui-audit/equipamentos-100/rollback/`. Relatorio
`~/workspace/aldenor-ui-audit/equipamentos-100/RELATORIO.md`.
PARTIAL ate playtest. Sem push/merge/producao.

## HUD transparente, sem card (2026-12-19, PARTIAL)

Playtest de Christyan (print do Farol): nada de card/placa em
horário/clima, mochila, menu ou mapa — os ícones estavam bugados,
a forma transparente era a certa. Correção só em
`src/styles/09-hud.css`: `#btnMenu/#btnMapToggle/#btnQuick/#btnSound`
sem fundo, borda, sombra ou raio (alvo de toque ≥48px mantido,
legibilidade por drop-shadow no ícone) e `.hud .phase`
(clima+horário junto do HP) como texto solto, sem pílula. Probe
mobile 390×844: fundo `rgba(0,0,0,0)`, borda 0, sombra none nos
quatro; toque mochila/mapa/menu funcional, sem erros. Suíte
800/800, typechecks verdes, smoke 15/15. Staging reversível build
`2a6b0c20` servida verificada (cmp servido=dist; rollback
`2bfc6a38` em `~/workspace/aldenor-ui-audit/hud-transparente/rollback/`).
Prints em `~/workspace/aldenor-ui-audit/hud-transparente/`.
PARTIAL até playtest. Sem push/merge/produção.

## Spawn corrigido: bolsões pequenos (2026-12-19, PARTIAL)

Playtest de Christyan reprovou as áreas cobrindo os mapas inteiros
(e mato dentro da torre do Farol). Correção: dois bolsões por mapa
na proporção do matagal de Pedraverde (44/600 tiles ≈ 7%): Cripta
48 (alcovas laterais, encontro legado também só nelas), Costa 41
(praia dos destroços + ruínas), Farol 48 (cantos de ninho:
penas/poeira/teia, sem mato), Minas 49, Coração 31, Galeria 40
(água rasa). Demarcação sutil pelo material da estrutura, densidade
38%. Três rodadas de verificação: teste de proporção nas grades
reais 7/7, suíte 791/791 + typechecks + world-check, smoke 15/15 +
validação independente PASS. Staging reversível build `91ee13fd`
servida verificada (rollback `1996176e` em
`~/workspace/aldenor-ui-audit/spawn-corrigido/rollback/`); prints
dos 7 mapas em `~/workspace/aldenor-ui-audit/spawn-corrigido/`.
Mudanças na árvore de trabalho junto às rodadas de sprite em
andamento (commit agrupado pendente do integrador). PARTIAL até
playtest. Sem push/merge/produção.

## Sprites-10: 10 rodadas sprite do personagem (2026-12-19, PARTIAL)

Pesquisa + inventário em `~/workspace/aldenor-ui-audit/sprites-10/`
(PESQUISA/INVENTARIO/RELATORIO + prints numerados antes/depois).
Commits locais `c60a364`..`3e693af`: costas com anatomia da frente
(torso/cinto alinhados), sem espada embutida no mapa lateral/andar/
idle/atk (arma é só o overlay do slot — arco/cajado/maça/adaga/Lua
sem lâmina fantasma), mão da frente andando de lado, outline
externo fechado NW+SE no raster pro, rampa por material do slot
(aço/couro/ouro, salto de valor), raridade visível em toda arma,
clusters de anel/amuleto/escudo sem pixel órfão, squash em px
inteiro com equipamento no mesmo transform, oclusão corrigida
(parceiro de costas arma atrás; DEF sem segundo escudo). Matriz de
cobertura fatores+pares críticos em `tests/arte/sprites-10-matriz.test.js`
(exaustivo 74,5M loadouts declarado inviável). Suíte 800/800,
typechecks verdes, smoke 15/15. Staging reversível build `2bfc6a38`
servida verificada (hash normalizado = dist; rollback `91ee13fd` em
`~/workspace/aldenor-ui-audit/sprites-10/rollback/`). Personagens
antigos preservados; sem push/merge/produção. PARTIAL até playtest.

## B Pro é o padrão visual (2026-12-19, PARTIAL)

Decisão de Christyan: abrir sem parâmetro mostra B Pro — o mesmo que
ele vê no aparelho (o `?art=pro` dele persistia em `aldenor.art`;
captura em perfil limpo caía no baseline). `artResolveMode` e o
título/criação agora resolvem `pro` sem parâmetro nem persistido;
baseline/hybrid/signature só opt-in explícito (persiste), remaster
segue prova opt-in. Regra registrada no `AGENTS.md` do repo: print
de validação abre sem `?art=` e tem de mostrar B Pro. Fallback
`file://`: atlas não busca fetch (sem erro de console), arte por
código assume; no staging https o atlas carrega normal. Prova:
perfil limpo sem parâmetro `data-art=pro` no título e no mundo,
print idêntico ao capturado com `?art=pro`; suíte 791/791,
typechecks verdes, smoke 15/15. Staging reversível build
`1996176e` servida = dist (rollback `fa7677f9` salvo em
`~/workspace/aldenor-ui-audit/bpro-padrao/rollback/`); prints em
`~/workspace/aldenor-ui-audit/bpro-padrao/`. PARTIAL até playtest.
Sem push/merge/produção.

## Spawn demarcado, equipamentos costas/lado e UI (2026-12-19, PARTIAL)

Por playtest de Christyan, commit local `95b720c`, suíte 789/789,
typechecks verdes, smoke 15/15, staging reversível verificado
https://aldenor-staging.pages.dev/?art=pro build `fa7677f9`
(rollback `333b754e` salvo em
`~/workspace/aldenor-ui-audit/equipamentos-costas/rollback/`):

- Áreas de spawn demarcadas sutilmente em todos os mapas pelo
  material do bioma (sem grade); matagal da B Pro com grama escura
  e arbustos de volta.
- Equipamentos com versão de costas e de lado em todos os slots e
  nas peças vestíveis/armas da Lua, 2 rodadas de checagem/melhoria
  com validação independente (5,0/10); personagens antigos intactos.
  Resíduo: leitura em tamanho real fraca no set genérico dourado,
  pose andando/batalha simplifica botas/luvas/anel.
- UI de exploração: botões (mochila, menu/inventário, mapa, som)
  com placa e alvo de toque ≥48px, ícones mapa/mochila legíveis;
  clima + horário sempre visíveis junto do HP.
- Página central do Notion sincronizada nesta entrega
  (expansão/desempenho/spawn/equipamentos/UI). Regra permanente de
  atualizar Notion + ESTADO-ATUAL + BACKLOG em toda entrega já
  registrada no `AGENTS.md` do repo.

PARTIAL até playtest no aparelho. Sem push/merge/produção.

## A Ordem de Malachar 27/27 + 20 rodadas de desempenho (2026-12-19, PARTIAL)

Branch mais recente `aldenor-ui-system`. Expansão executada 27/27
(HEAD `0324c63`, suíte 772/772, smoke 15/15): guia contextual, clima
regional, árvore global com 8 especializações, cinco classes
(Cavaleiro/Patrulheiro/Ladino/Mago/Clérigo), 6 climas e 12 espécies
novas, convergência das pistas e candidata auditada com rollback.
Publicada reversivelmente no staging a pedido de Christyan
(`?art=pro`, build `7b8f9630`; rollback para `1d510c8b` salvo em
`~/workspace/aldenor-ui-audit/staging-rollback/`). Rota padrão segue
o modelo antigo — B Pro/remaster são opt-in, não promovidos.

Na sequência, 20 rodadas incrementais de desempenho/fluidez
(HEAD `cc617b0`, suíte 774/774), staging reversível atualizado e
verificado ao vivo em 2026-12-19: build servida **`197644f4`** em
https://aldenor-staging.pages.dev/?art=pro. Andando sob CPU 4×:
52,8 → 59,6 FPS, p95 de intervalo 44,4 → 19,6 ms; gate de ~60
removido com simulação fixa de 60 Hz (sem acelerar o jogo) —
120 fps real ainda não provado, só o aparelho de Christyan prova.
Dívida de desempenho nomeada: `artGlobalLightAt` alocando por
sombra, atmosfera remaster com gradiente sem culling, lobos remaster
em centenas de `fillRect`, backing/DPR sem redução no lowFx.

Antes da expansão, na mesma madrugada: luz global sincronizada e
sombra por silhueta projetada (`557f03a`, melhora reconhecida por
Christyan), convenção 3/4 de Pedraverde + regras de luz/reflexo/
sombra registradas na skill de direção de arte (`7bf334c`);
bancadas de personagem/mapa/Costa reprovadas para integrar — modelos
antigos de Malachar/chefes mantidos, trabalho visual segue só no
mapa, bancada primeiro.

**Pendências:** playtest no aparelho (PARTIAL até lá); batalha coop
pela UI em dupla real NOT RUN; endgame fácil/vitórias automáticas
herdadas; sincronização da página central do Notion (este arquivo e
o BACKLOG sincronizados em 2026-12-19, Notion aguardando o
integrador); decisões de push/merge na `main`/produção e do padrão
definitivo de arte. Sem push, merge ou produção nesta entrega.

## Visual-20 — 20 rodadas remaster (2026-12-18, PARTIAL)
20 rodadas significativas só em `?art=pro-remaster&v=b` sobre a B Pro (personagens anti-borracha, classes, Malachar/retrato, Costa anti-piscina, Farol chão×parede, Fortaleza anti-galpão, exploração Cripta/Minas/Galeria/Pedraverde, cores vivas, horários, VFX, UI, arena), commits locais `c691d09`..`9c4918b`, suíte 682/682, typechecks verdes. Relatórios por rodada + capturas em `~/workspace/aldenor-ui-audit/visual-20/` (`rodada-01..20.md`, `RELATORIO.md`). Sem push/merge/staging; validação independente e Notion pendentes do integrador; PARTIAL até playtest.

## Migração completa etapa 10 — festival/maré + coesão final (2026-12-18, PARTIAL)

Fecho da migração B Pro (`?art=pro`): Festival da Maré refeito (postes com lanterna, cordas com catenária, bandeirolas triangulares, barracas nos ancoradouros do modelo, confete, notas da Violeta, halo por horário; baseline byte-idêntica fora do pro) e Maré Baixa legível no mapa e na arena da costa (faixa molhada + espuma recuada × espuma na areia), coesão do quadrado da poça da Costa. Varredura final 46 capturas integrais olhadas uma a uma (festival 3 horários, maré ativa/inativa, 7 cenários manhã+Lua, 10 arenas manhã + 4 Lua, UI) sem regressão nova. Suíte 679/679, smoke 15/15, typechecks, world-data e coop dois navegadores verdes. Relatório final das etapas 1–10 em `~/workspace/aldenor-ui-audit/migracao-completa/RELATORIO.md`; etapa em `docs/art/22-migracao-etapa10-festival-mare-coesao.md`. Sem staging/push; Notion pendente do integrador; PARTIAL até playtest.

## Migração completa etapa 9 — UI/título/coop B Pro (2026-12-18, PARTIAL)

`?art=pro`: camada `src/styles/18-ui-pro.css` sob `data-art`, ícones pixel únicos (HUD/talentos/habilidades/itens), HUD legível sem placa (direção dos estratos), minimapa carvão/bronze com marcador losango, itens com mapas únicos luvas/elmo/botas + silhueta carvão + filete de raridade, bestiário/conquistas compactados (overflow 371→231 / 541→417; peças 455→280), Diário preservado sem regra, título com grade contida e sheets ancoradas, coop com presença da dupla e lobby validado em dois navegadores locais (criar→entrar→prontos→iniciar, zero erros). Suíte 676/676, smoke 15/15, typechecks e world-data verdes. Relatório `docs/art/21-migracao-etapa09-ui-titulo-coop.md` e `~/workspace/aldenor-ui-audit/migracao-completa/etapa-09-ui-titulo-coop.md` (capturas antes/p1-rejeitada/final/coop). Sem staging/push; Notion pendente do integrador; PARTIAL até playtest.

## Missão Art Pipeline 2.0 — Signature (2026-12-18, PARTIAL)
B Pro referência preferencial de Christyan; `?art=signature` funcional Pedraverde reconstruída, padrão inalterado, sem staging/push. Matriz `docs/art/ART_REQUIREMENTS.md`, parâmetros `08`, curadoria `09`, manifesto 133 assets, suíte 623/623. Relatório `~/workspace/aldenor-ui-audit/art-pipeline-2/RELATORIO.md`. Expansão biomas só após avaliação dele. Notion pendente (push/playtest aguardando).

## Missão Art Pipeline 1.0 — fechamento documental (2026-12-18, branch `aldenor-ui-system`, PARTIAL)

Linha de produção de arte permanente construída localmente, sem
staging/push nesta entrega. Relatórios completos em
`~/workspace/aldenor-ui-audit/art-pipeline-1/` (`00` auditoria,
`01` pesquisa/ferramentas, `02` assets/licenças, `03` skills,
`04` orçamento/binários, `05` migração/economia/operação futura).
Commits locais da missão: `614ea22` skills de arte + mirrors +
roteamento progressivo · `01d1e86` paletas fechadas JSON (7 biomas +
mestra + funcional/VFX em `assets/palettes/`) · `b4a7301`
`ART_DIRECTION.md` como autoridade artística permanente · `8feca79`
`docs/art/01–07` (resolução/luz/biomas/ator/UI/VFX/gate de IA) ·
`7e76f7d` piloto Pedraverde B/C · `ec27aaf` renderer híbrido +
orçamentos por categoria. Ponto de partida medido (`ee4caaa`, após
playtest morte SAO/drops): suíte 582/582, build 1.947.983 B com margem
de só 2.017 B ao teto antigo; este fechamento não reexecutou a suíte
inteira — 16 casos novos em `tests/art-pipeline*.test.js`.

**Piloto Pedraverde A/B/C** (capturas 390×844 na pasta dos relatórios;
padrão continua **baseline** até o playtest):

| Variante | O que é | Medido |
|---|---|---|
| A baseline | Arte por código atual (fallback permanente) | FPS headless 57,1 parado / 48,8 andando (CPU 4×) |
| B pro (`?art=pro`) | Subconjunto Ninja Adventure CC0 (Pixel-Boy & AAA) recortado/recolorido p/ paleta fechada | 41 frames, atlas 11.042 B |
| C hybrid (`?art=hybrid`) | B adaptado + originais de bancada (`tools/art/originals.py`) | 73 frames, atlas 19.500 B |

Renderer em `src/game/arte/10b-art-assets.js`: modos
`?art=baseline|pro|hybrid` (persiste em `localStorage "aldenor.art"`),
atlas lazy por pack, camadas declaradas ground→atmosphere, fallback
baseline se o atlas falhar; só Pedraverde troca de desenho. Pipeline
offline em `tools/art/` (import com hash → recorte/recolor → atlas →
manifesto `assets/manifests/assets.json` → validate → catálogo/folha
de contato → benchmark ~1,4 s/rodada). Procedência em `LICENSES.md`:
item sem linha não entra; pack inteiro nunca entra; personagens
ninja/samurai rejeitados (registro em `assets/catalog/rejections.md`).
IA autorizada como arte final original tratada/inspecionada/aprovada
pelo gate (`docs/art/07`) — origem não aprova nem reprova.

**Orçamentos** (`tools/art/budgets.json`, warn 85%/fail 100%, subir
teto exige registro no mesmo commit): o teto único de 1,95 MB (guarda
interna da r266, sem limite de plataforma por trás) foi substituído
por categorias independentes — primeira carga ≤ 600 KB gzip, código
≤ 560 KB gzip, mapas ≤ 40 KB gzip, dados ≤ 48 KB gzip, arte
≤ 400 KB/pack e ≤ 2 MB total, lazy total ≤ 4 MB, áudio amostras
≤ 1 MB lazy, PWA shell ≤ 40 KB. Arte nova não é mais "financiada"
apagando comentário.

**Binários:** a limitação é da rota snapshot/`push-files` do conector,
não do Git/GitHub (PNGs já versionados localmente; ícones PWA e agora
atlases/sprites faltam no remoto). Rotas avaliadas: git convencional
com credencial do Christyan (recomendada), GitHub Git Data API
(blobs base64 → tree → commit, `force: false`, hash conferido),
`git bundle` exportável. Base64 embutido no build: só emergência.
Divergência local×remoto a reconciliar antes do push, nunca `--force`.

**Skills:** 3 novas com dono (`aldenor_art_director`,
`aldenor_visual_qa`, `aldenor_rendering_performance`) + mirrors de
`frontend_design`/`pixel_art_studio`/`pixelfx` no repo e roteamento
progressivo no `AGENTS.md` (uma porta por tarefa; quem produziu visual
não faz o próprio QA em entrega de alto impacto). `context_engineering`
segue externa/só local.

**Limites honestos:** sem playtest no aparelho (B×C×baseline é decisão
dele), FPS/download só headless/local, desktop segue quebrado (vazio
azul — fora desta missão), licenças reserva reconfirmar no dia do
download, `tools/art-lab/` + `tests/arte/art-lab.test.js` não rastreados
(frente paralela, fora deste commit). Migração dos demais
biomas/personagens/monstros/UI planejada por impacto×esforço×
dependência em ondas no relatório `05` — nada migrado além de
Pedraverde. **Notion: pendente do integrador nesta entrega.**
**Push agrupado: aguardando Christyan** (inclui decisão da rota com
binários). Sem staging, sem merge na `main`, sem produção.


## VFX 411–420 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Coop caído com anel/marcador e resgate com anel de fim; morte por
família (dissolve colorido); projéteis por elemento (gelo/luz/sombra/
flecha, arco/cajado cap.2); chegada de porta/teleporte na cor do
destino; forja/loja com celebração + brilho no toast; maresia/areia
na Costa; brasas no título. Suíte 558/558, build 1.948.641
(margem 1.359B; comentários longos compactados), capturas 390×844
overflow 0. Relatório em `~/workspace/aldenor-ui-audit/vfx-411-420/`.
Notion: pendente do integrador na publicação. Sem staging/push.

## VFX 401–410 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Aplicação VFX: inventário completo; motor `celebrateFx` (anel+motes);
status com pip spawn/tick/desintegra e efeito ambiente no corpo
(8 tipos, inimigo/herói/aliados); HP baixo pulsante; celebração em
missão/baú/nível/conquista/equipar (cor da raridade)/coleta.
Suíte 555/555, build 1.949.379, capturas 390×844 overflow 0.
Relatório em `~/workspace/aldenor-ui-audit/vfx-401-410/`.
Notion: pendente do integrador na publicação.

## Combate 381–390 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Presença dos sprites: Malachar redesenhado empoleirado (asas altas
com membrana recortada, cabeça baixa, placas segmentadas), lobo em
perfil quadrúpede, herói sombreado, rim contido. Idle dessincronizado
por instância + respiração; pose de golpe alinhada à curva de ataque;
vibração tátil de impacto com preferência em Acessibilidade (off em
reduced-motion); anel único apagado no piso e respiro da cena
limitado. Suíte 550/550, typechecks ok, build 1.949.953, capturas
390×844 overflow 0. Relatório em
`~/workspace/aldenor-ui-audit/combate-381-390/`. Notion: pendente
do integrador na publicação.

## Combate 311–320 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Palco/arena com profundidade: parede de blocos, nicho do trono,
tapete e piso em perspectiva, névoa/vinheta, sombra de contato e
contraluz; VFX impacto/corte/crítico/cura reimplementados.
Suíte 545/545, captura 390×844 overflow 0. Relatório em
`~/workspace/aldenor-ui-audit/combate-311-320/`. Notion: pendente
do integrador na publicação.

## Lote 291–300 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Deck de batalha sem altura fixa: linha utilitária dentro da dobra
(bottom 855→840 em 390×844), submenu de itens com duas fileiras,
registro colapsado com duas linhas, 320×640 auditado, auditorias
limpas, suíte 545/545. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-291-300/`. Decisões
endgame/gate equipamento seguem com Christyan. Notion: pendente
do integrador na publicação.

## Lote 281–290 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Auditoria visual batalha/loja/coop rolando: deck de batalha mais
compacto (borda utilitária ainda cortada ~11px, texto legível);
loja em caixa de frase com nomes próprios; fragmentos só quando
há; coop em caixa de frase; guarda em teste. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-281-290/`. Decisões
endgame/gate equipamento seguem com Christyan. Notion: pendente
do integrador na publicação.

## Lote 271–280 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Objetivo do Herói sem colar no rótulo; caixa de frase no save
automático; custo de fragmentos só com fragmentos; **bug
`restorative_cap` indefinido na mochila cheia fechado** com guarda
de concatenação na auditoria de identificadores; sub-aba ativa com
`aria-current`; plural real no epílogo; guarda em teste; densidade
com padrão/guarda. Mapas/quests/economia/latência auditados verdes.
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-271-280/`.
Decisões endgame/gate equipamento seguem com Christyan.
Notion: pendente do integrador na publicação.

## Lote 261–270 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Caixa de frase no coop; 34 declarações CSS sombreadas fora
(build -881 bytes); **3 bugs ReferenceError fechados**
(battle_consumable_limit, restorative_cap, fechamento_hook)
com ferramenta/guarda de identificadores; nomes próprios no
Diário; orçamento de build guardado; ESM declarado em core/
server; plural real sem parênteses (captura 390×844).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-261-270/`.
Decisões endgame/gate equipamento seguem com Christyan.
Notion: pendente do integrador na publicação.

## Lote 251–260 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Caixa de frase na cerimônia de classe; fuzz do código de save
(aceito só payload idêntico); overlay fatal no sistema visual;
latência coop local medida (p50 ~1,3ms, ferramenta nova);
economia primeira hora guardada (ouro ~94,9, sem arbitragem);
foco visível no ciclo da criação; mapas/densidade e animação
articulada auditados verdes. Sem captura neste ambiente
(Chromium indisponível) — prova visual PARTIAL. Decisões
endgame/gate equipamento seguem com Christyan. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-251-260/`. Notion:
pendente do integrador na publicação.

## Lote 241–250 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
CSS: 332 declarações parcialmente sombreadas removidas com
getComputedStyle idêntico, chaves extraviadas 02/03/05/09 corrigidas
(dvh dentro da regra), 20 regras vazias fora; guarda de higiene em
teste. Cripta e caminho da Vila com grão hue-shift. Caixa de frase
na fonte, sem hack lowercase. Propostas endgame/economia registradas
no BACKLOG aguardando Christyan. Relatórios em
`~/workspace/aldenor-ui-audit/rodadas-241-250/`. Notion: pendente do
integrador na publicação.

## Lote 231–240 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
CSS estratos: 115 regras + 338 declarações mortas apagadas com
captura diff 0 (4345→3636 linhas). Minas hue-shift, caixa de
frase, sims corrigidas p/ fórmulas reais, primeira hora 11,45s,
regressão 526/526. Decisões p/ Christyan: endgame fácil (pior HP
85%) e equipamento nv3 gated por missão (4% sem missões).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-231-240/`.
Notion: pendente do integrador na publicação.

## Lote 221–230 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Loja coop provada em 2 navegadores (221), camada 07 reduzida a
estrutura (222), caixa de frase em Ajustes/loja (223/226), Herói
preenchido (224), Costa com grão hue-shift 574→615 cores (225),
save/foco/toque/contraste/FPS medidos (228/229), regressão
526/526 (230). Relatórios em `~/workspace/aldenor-ui-audit/rodadas-221-230/`.
Notion: pendente do integrador na publicação.

## Lote 211–220 (2026-12-18, branch `aldenor-ui-system`, PARTIAL)
Suíte **526/526** — falhas históricas fechadas: lighting VM carrega
`mushroomAvailable` real (211) e jitter coop anda por caminho livre
com bucket provado (212). Mochila sem cabeçalho repetido (213),
grama hue-shift (214), ícones PWA versionados (215), foco visível
0 falhas (216), FPS vira portão (217), shine/glow mortos (218),
caixa de frase fora da batalha (219), regressão completa (220).
Relatórios em `~/workspace/aldenor-ui-audit/rodadas-211-220/`.
Notion: atualização pendente do integrador (pai) na publicação.

## Sistema de interface (2026-12-18, branch `aldenor-ui-system`)

Pesquisa + auditoria + arquitetura + protótipo (4 agentes) e 10
rodadas de polimento: `docs/handoff/DESIGN.md` é a regra obrigatória
de construção de interface; tokens canônicos carvão/bronze/marfim,
menu 9→5 destinos com sub-abas, peso por importância, estados
universais. `styles.css`/`title.js` modularizados em `src/styles/`
e `src/title/` via manifesto. Skills declaradas no `AGENTS.md`.
Validação: captura 390×844, contraste 19/19, toque 10/10 superfícies,
suíte 524/526 (2 falhas conhecidas). PARTIAL até playtest; Publicado no staging em 2026-12-18 (build `c5d774f7`, hash normalizado conferido, /health ok) com aprovação dele; push/merge aguardam. PARTIAL até playtest.

## Links

- Staging jogável (teste): https://aldenor-staging.pages.dev
- Lab de latência: https://aldenor-staging.pages.dev/?lab=1
- Repo: https://github.com/zBeyond5/aldenor (público)
- Notion central: https://app.notion.com/p/43ad8065789081918666e558330282e0?pvs=204
- Site público (`main`, versão antiga): https://zbeyond5.github.io/aldenor/

## Branches

- `main` — site público, estado antigo (Etapa 2C). Merge nela é
  decisão de release do Christyan; nunca direto.
- `aldenor-multiplayer` — linha de integração atual (rodadas até a
  210 integradas + tracking de quests, `f2f8e01`, em 2026-12-18).
  PRs de tarefa apontam para cá.
- `aldenor-rodadas-wip` — rodadas autônomas; a r210 (`8b23395`) já é
  ancestral da multiplayer. Se voltar a avançar ou estiver suja, não
  sobrescrever: trabalhar em worktree isolada.
- Checkpoint 2026-12-18 publicado: pacote de handoff mergeado na
  `aldenor-multiplayer`, tag local `checkpoint-2026-12-18`, push
  agrupado aprovado pelo Christyan — commit remoto `44749ea`,
  árvore remota conferida com 386 arquivos. Limitação da rota de
  snapshot: os ícones binários `src/pwa/icon-192.png` e
  `icon-512.png` não sobem por ela e faltam no remoto (existem no
  repo local e no staging). Auditoria de quests fechada e
  publicada no staging antes do checkpoint. Portões: suíte
  524/526 (falhas conhecidas abaixo), typechecks Core/servidor
  verdes, `gen-world-data --check` verde, smoke 15/15. CI do push
  (run 50236722215) vermelha no `npm test` pelas mesmas 2 falhas
  conhecidas — não é regressão do checkpoint.
- `aldenor-core` — freeze do Core (RC). `aldenor-2d` — visual 3.5.
  Referência histórica; não são a linha viva.

## O que o jogo é hoje

- Solo completo: Capítulo I + Capítulo II (cinco classes, Costa,
  Minas, NG+), save v4 com migrações e backups rotativos.
- Coop de dupla privada autoritativo (Cloudflare Workers + Durable
  Objects no staging), progressão individual, mundo compartilhado,
  pausa segura em desconexão. Lag aprovado em playtest como quase
  imperceptível; aperto final ainda PARTIAL.
- Visual 16-bit soft carvão/bronze/marfim, arte por código, NPCs e
  monstros vivos com membros articulando em todo estado.
- **Lua Sangrenta completa no staging:** relógio do evento (estreia
  na segunda noite, recorrência 2–4 noites), mapa carmesim, refúgio,
  Enxame/Vigia/Tecelã/Golem de Sangue (boss 3 fases, fuga permitida),
  drops por mob com tiers até Mítico (aura neon só Lendário/Mítico),
  calibragem da estreia por simulação e efeitos PixelFX por código.
- Rodadas incrementais autônomas até a **210** (lotes de 10, staging
  verificado a cada lote, tudo PARTIAL até playtest): polimento,
  correções de playtest, conteúdo Costa/Minas/Lua expandida e
  endgame. Detalhe por lote nos relatórios das rodadas; fila viva no
  `BACKLOG.md`.

## Vereditos e pendências

- **Tudo PARTIAL até o playtest do Christyan no aparelho.** Testes
  verdes não fecham qualidade visual, sensação ou balanceamento.
- Falhas de suíte conhecidas no checkpoint (524/526, declaradas,
  não escondidas): `coop-missao071` jitter (persiste) e
  `lighting` cintilação (`mushroomAvailable` fora do subconjunto
  carregado pelo VM de teste; no jogo completo a função existe em
  `06-estado-e-equipamentos.js` e o smoke 15/15 passa). A falha
  antiga `rodadas100-r155-saidas` fechou. Corrigir é trabalho das
  rodadas, com evidência, sem enfraquecer teste.
- Decisões dele em aberto (não executar sem resposta): merge na
  `main`, produção, abas do menu 9→5, nomes finais dos equipamentos
  da Lua, aviso a cada fatia da missão diária.
- Limitações declaradas: hibernação do Durable Object sem prova
  isolada; áudio e alguns textos não verificados no aparelho dele;
  instalação PWA real pendente de playtest.

- Skills do pacote revisadas em 2026-12-18 contra fontes primárias
  (docs oficiais, netcode, acessibilidade, guias de agentes): as 9
  skills ganharam correções e lacunas fechadas nas cópias instaladas
  e nas do repo juntas, publicadas nesta entrega com aprovação do
  Christyan; nenhum código do jogo foi alterado.

## Como conferir se este arquivo está velho

Compare a data acima com `git log -1` da branch de trabalho e com a
página central do Notion. Se divergirem, vale a fonte mais recente —
e corrija este arquivo na mesma entrega.

- Combate 321-330 (2026-12-18, PARTIAL): bancada de sprites
  silhueta/cinza/cor, volume por luz no cache do sprite, rim do
  amanhecer, escala de presença +1, chão da arena continuando até
  o deck (fim da faixa escura), poses por fase do golpe, hit-stop/
  shake contidos no crítico, pips de status/buff com turnos, ghost
  de dano na barra do inimigo. Suíte 545/545, typechecks ok.
  Notion: pendente para o integrador nesta entrega.
- Combate 331-340 (2026-12-18, PARTIAL): VFX smoky neon por
  habilidade/classe/elemento (arco/linha/explosão/corte/coluna,
  pixelfx reimplementado; aura só Lendário/Mítico), som de impacto
  por habilidade no contato, entrada com corte bronze e turno,
  vitória com motes e derrota com vinheta carmesim, ordem de turno
  e previsão de dano no deck, itens com efeito explícito.
  Suíte 545/545, typechecks ok, build <1,95MB.
  Notion: pendente para o integrador nesta entrega.
- Piso da arena (feedback Christyan): faixa inferior extrapola o
  mesmo plano lógico da cena além de y=320; costura tapete/lajes
  corrigida, captura conferida. Suíte 545/545.
- Combate 341-350 (2026-12-18, PARTIAL): palco próprio por bioma
  (vila com casas/caminho, floresta de pinheiros, costa com farol
  no quadro e mastro, lago, minas/cripta/fortaleza, Lua Sangrenta;
  galeria/coração herdam minas), chão suave de superfície e
  continuidade até o deck, inimigos múltiplos cabendo em cena com
  placa/intenção/status e alvo em losango, limiares de fase na
  barra do chefe + sufixo II/III, esquiva com fantasma/linhas,
  bloqueio em arco, fuga cortada com feedback, registro legível
  classificado. Suíte 545/545, typechecks ok, build <1,95MB.
  Notion: pendente para o integrador nesta entrega.
- Combate 361-370 (2026-12-18, PARTIAL): continuidade de piso por
  bioma/Lua/fase com paleta única (fim do piso inferior verde na
  Lua e do caminho da vila desalinhado), VFX fino por forma,
  telegraph de chefe/elite em anel + linha de perigo, deck com
  MP insuficiente/item zerado desabilitados e custo legível,
  pós-batalha com drops em losango e XP bronze. Suíte verde,
  capturas 390x844 olhadas. Notion: pendente para o integrador.
- Combate 371-380 (2026-12-18, PARTIAL): auditoria nova gerou
  alvos; deck com meta-linha única (turno + previsão curta sem
  repetir alvo da cena), status vazio oculto, log em uma linha,
  HUD de batalha sem XP/ouro/fase, turno inimigo em carmesim e
  intenção de perigo pulsante contida (reduced-motion respeitado).
  Suíte 547/547, typechecks ok. Zoom de impacto e redesenho dos
  sprites chibi seguem abertos. Notion: pendente integrador.
- Combate 381-390 (2026-12-18, PARTIAL): Malachar empoleirado
  redesenhado, lobo em perfil, herói sombreado, rim contido, idle
  dessincronizado, golpe alinhado à curva, vibração tátil com
  preferência, anel único no piso. Suíte 550/550.
- Combate 391-400 FINAL dos 100 (2026-12-18, PARTIAL): auditoria
  visual final 9 biomas/estados olhada; placas de aliados
  escalonadas sem sobreposição/corte; REGRA VFX permanente de
  Christyan aplicada — barreira azul de defesa completa (surge em
  segmentos+motes, reage a pesado/martelo com rachadura+onda,
  veneno/status com ondulação verde, ataque com anel/faíscas,
  desintegra em fragmentos) e guarda inimiga com a mesma barreira.
  Build 1.943.446 (margem 6.554B, banners CSS enxugados).
  Suíte 552/552, typechecks ok. Notion pendente integrador.
- VFX 401-500 FINAL dos 100 (2026-12-18, PARTIAL): aplicação
  (celebrateFx, status spawn/tick/fim, celebrações, coop,
  morte por família, ambiente vivo), polimento (hierarquia,
  timing, anti-spam, performance zero shadowBlur, reduzir
  movimento/flashes global) e validação (inventário spawn→zero,
  estresse 60,3 FPS, coop dois navegadores, auditorias limpas).
  Suíte 573/573, typechecks ok, build 1.948.374. Relatório em
  aldenor-ui-audit/vfx-491-500/. Notion pendente integrador.
- Migração completa etapa 1 floresta/lago `?art=pro` (2026-12-18,
  PARTIAL): lago sai do fallback baseline (superfície pro contínua,
  margem orgânica, VFX por horário), floresta com serapilheira/
  dapple, copa anti-carimbo e decor semântico (cerca/tronco/junco/
  cogumelo). Docs/art/13; 14 capturas olhadas uma a uma; suíte
  634/634. Sem staging/push; Notion pendente integrador.
- Migração completa etapa 2 costa/farol `?art=pro` (2026-12-18,
  PARTIAL): costa contínua sem listras/quadriculação, poças
  orgânicas, todos os pontos semânticos, VFX maré/espuma nos 4
  horários; interior do farol próprio (tapete, colunas, janelas,
  lanterna landmark) e arena própria do farol só no pro (baseline
  herda costa). Bug corrigido: título recusava autosave dentro do
  farol/galeria. Docs/art/14; 31 capturas olhadas uma a uma;
  suíte 640/640. Sem staging/push; Notion pendente integrador.
- Migração completa etapa 3 cripta `?art=pro` (2026-12-18,
  PARTIAL): `artProCriptaTile` na rampa fechada, tapete vinho até
  o boss, sarcófagos/velas/ossos/pilares (internos = colunas)
  preservados e melhorados, marcos semânticos, VFX
  tocha/vela/runa nos 4 horários (Lua carmesim) e arena própria
  sem grade só no pro (baseline intacta). Docs/art/15; 27
  capturas olhadas uma a uma; suíte 645/645. Sem staging/push;
  Notion pendente integrador.
- Migração completa etapa 4 minas/coração/galeria `?art=pro`
  (2026-12-18, PARTIAL): `artProMinasTile` + `artProGaleriaTile`
  própria (sem herança), vigas/lanterna/cascalho/fuligem/cristais
  preservados, landmark cristal-ember do Coração com veios de
  ouro, marcos/pontos semânticos, VFX fogo/água/cristal nos 4
  horários e arenas próprias das três só no pro (baseline herda
  minas). Docs/art/16; 36 capturas olhadas uma a uma; suíte
  652/652. Sem staging/push; Notion pendente integrador.
- Migração completa etapa 5 fortaleza `?art=pro` (2026-12-18,
  PARTIAL): faixa norte da vila fora do atlas (`artProFortalezaTile`:
  muro/portão/pátio de basalto contínuo, bandeiras/faixa de metal/
  grades/correntes preservados), VFX tocheiro/brasa/cinza nos 4
  horários, arena própria sem faixas/grade só no pro e Malachar pro
  plantado sem borboleta (sprite de bancada só no pro, modelo
  intacto; bafo de brasa no pesado). Docs/art/17; 12 capturas
  olhadas uma a uma; suíte 657/657. Sem staging/push; Notion
  pendente integrador.
- Migração completa etapa 6 interiores `?art=pro` (2026-12-18,
  PARTIAL): interiores de serviço que eram painel DOM sobre o
  exterior (Forja do Borin incl. aba Forja, Banca do Tomas, Banca
  do Ivo) ganham cena interior B Pro no topo do painel só no pro
  (parede contínua sem quadriculação, janela dos 4 horários/Lua,
  comerciante = sprite do modelo, props semânticos, um foco por
  loja, VFX brasa/mote com ciclo); casas sem interior jogável
  declaradas, nenhum mapa inventado. Coesão nos 5 mapas interiores
  + colunas do Farol corrigidas (pontas da corrida viravam bloco
  escuro; agora coluna assentada no piso). Docs/art/18; 30
  capturas olhadas uma a uma; suíte 662/662. Sem staging/push;
  Notion pendente integrador.

- Reestruturação 01 baseline (2026-12-19, PARTIAL): checkout limpo
  c41a8ea executado com aprovação de Christyan. Materializador
  restaurou 240/240 PNGs com hashes conferidos; build 2.551.114 B
  (gzip 657.747); typechecks core/server verdes; gen-world-data
  --check idêntico (54.890 B); smoke 15/15; suíte 815/816 — falha
  herdada reproduzida e causa raiz localizada: o manifesto de arte
  commitado foi gerado com a fonte Ninja Adventure local, mas o
  build offline de checkout limpo escreve notas "offline: sprite B
  commitado reusado" (tools/art/process.py:97) e o teste
  art-pipeline compara bytes com o commitado. É a falha da CI.
  Extração HUD/save NÃO executada: baseline não verde, conforme a
  regra da rodada. Correção candidata: manifesto offline
  normalizar as notas de transformação ou teste comparar sem as
  notas — decisão e rodada próprias, sem enfraquecer cobertura.

- Reestruturação 01 fechada (2026-12-19, PARTIAL até playtest):
  causa raiz do manifesto corrigida sem enfraquecer o teste — o
  build offline reusa sprite E procedência commitados
  (tools/art/process.py; hash e demais campos seguem comparados
  byte a byte; teste negativo com sprite adulterado reprova).
  Suíte 816/816 em checkout sem cache da fonte, typechecks verdes,
  gen-world-data idêntico, smoke 15/15. Extração HUD/save feita:
  updateHUD/HUD_ELS/HUD_LAST saíram de 22-salvamento.js para
  20-painel-e-hud.js (assinatura/cache/DOM idênticos; 5 testes de
  fronteira reapontados). Build 2.551.234 B (+120 do comentário),
  gzip 657.747 B igual. Capturas 390×844 B Pro exploração/batalha
  com HUD idêntico após recarregar save. Commits locais c54adb9
  (manifesto) e 971b695 (extração) no clone r01; sem push/merge/
  staging/produção. Rollback: git revert 971b695 / c54adb9.

- Reestruturação 01 publicada (2026-12-19): remoto
  aldenor-multiplayer em 171aa81 (snapshot dos 24 arquivos do diff
  sobre c41a8ea; árvore completa de texto 658/658 conferida, sem
  truncamento; 240 PNGs seguem fora como binário, restaurados pelo
  materializador). CI run 50564257379 vermelha em npm test, log
  inacessível sem admin; clone limpo do remoto reproduz 816/816
  local (Node 24, Pillow presente). Hipótese não provada: runner
  sem Pillow — o pipeline de arte importa PIL e o workflow não
  instala dependência Python. Staging segue ef6d3b31, sem deploy
  nesta rodada; divergência cliente/Worker persiste.
