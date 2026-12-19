# Etapa 7 — Migração completa: arenas de batalha (4 horários, todos os biomas)

Veredito: **PARTIAL** até playtest de Christyan no aparelho. Sem staging, sem push,
sem merge em `main`, sem produção. Notion/ESTADO-ATUAL pendentes do integrador
(declarado, não fingido). Só apresentação `?art=pro`; baseline/hybrid/signature e
o padrão preservados; Core/save/balance/coop intocados.

## Base e escopo

Etapas 1–6 já tinham arena pro própria em farol, cripta, minas, coração, galeria
e fortaleza. Faltavam **vila, floresta, lago e costa**, que caíam no palco
genérico do modelo. Esta etapa fecha os 10 biomas × 4 horários (manhã,
entardecer, noite, Lua Sangrenta) com coesão B Pro e corrige a composição em
retrato que cortava o herói e esvaziava a metade inferior.

## Antes (capturas-etapa07-antes, 50 arquivos; extras falharam por bug do script)

Defeitos nomeados, olhados um a um: céu em 3 faixas horizontais duras;
nuvens-retângulo; sol atrás do HP; pinheiros-triângulo perfeitos repetidos;
casas-caixa com telhado-triângulo; caminho-trapézio marrom dominando metade
inferior vazia; mar em faixa reta e areia com listras horizontais; farol da
costa cortado no topo (lia "T"); triângulos pretos do foreground comendo
pés/pernas do herói; estandarte e braseiro direitos da fortaleza cortados;
placa do Malachar sob o HUD; cena colada no topo com vão inferior de ~225px;
tapete do farol descontínuo e velas em fileira; tapete da cripta dominando a
inferior; veios de ouro do coração como linha-laser; dormentes da galeria mais
largos que o trilho, lendo tábuas flutuantes.

## O que mudou

- **Helpers pro** (`battleProSky/TreeLine/Pine/Ground/Tuft`): gradiente contínuo
  de céu com astro fora do HUD (x388), nuvens-elipse, estrelas; pinheiro em 4
  camadas irregulares com luz NW; chão com gradiente + macro elíptica +
  textura em perspectiva, **sem listras nem quadriculação**.
- **Vila**: 2 casas marfim com vigas, telhado terracota, chaminé com fumaça,
  janelas acesas à noite, porta em arco, cerca, caminho contido com pedras,
  lamparinas com glow. **Floresta**: duas linhas de árvores, pinheiros
  próximos, clareira com luz filtrada, arbustos, cogumelos, tronco caído
  assentado com sombra. **Lago**: água com gradiente e reflexo do astro,
  nenúfares, espuma de margem, junco com taboa, poço espelhado. **Costa**:
  farol inteiro sem listras, com rachadura e feixe contido à noite; mastro com
  vela rasgada e casco, gaivotas, areia molhada, espuma quebrada, conchas e
  estrela contidas, pedras. Componentes do modelo preservados em todos.
- **Composição retrato pro**: janela visível 38–414 (antes 40–401), cena
  centrada na vertical, reserva de topo menor — herói inteiro, placa do boss
  fora do HUD, estandartes/braseiros inteiros, metade inferior preenchida com
  continuação do chão do bioma (macro, textura, tufos só no exterior, poço,
  brasas, tapete/caminho/trilho alinhados e estreitados).
- **Farol**: fileira de velas do `battleDepth` trocada por clusters junto às
  colunas; tapete alinhado e na cor da arena. **Coração**: alphas dos veios
  reduzidos (veio, não laser). **Galeria/minas**: dormentes contidos dentro do
  trilho. Feixes do farol (interior e costa) sem borda dura.
- **VFX dinâmico** (respeita reduceMotion): fumaça de chaminé e glow das
  lamparinas na vila; folhas/vaga-lumes na floresta; anel de peixe e brilho no
  lago; espuma que avança/recua e glow do farol na costa; lanterna do farol
  respira; tochas da cripta nas posições pro; glow da Lua externo em x388.
- **Preservados, verificados nas capturas**: intenção acima da cabeça com
  cor+forma por ação (pesado vermelho, defesa azul, cura verde, veneno
  verde-lima, fortalecer âmbar), buffs/debuffs abaixo do inimigo, barreira
  azul de defesa, morte SAO em fragmentos (~1s, animação completa antes do
  card) e card de vitória; drop com sprite + moldura de raridade segue no
  código e em teste (nesta captura o abate não gerou item, só XP/ouro).

## Rejeições internas registradas

1. 1ª passada: costura no topo e na inferior, tufos-glyph em fileira,
   macro oval repetida, serrilha na margem, conchas-dot, estrela cartoon,
   sol atrás do farol — corrigidos (macro sutil, tufo translúcido e esparso,
   linha de árvores suave, astro em x388, continuação de chão sem salto).
2. 2ª passada: eclipse pousado no telhado e atrás da lanterna; tufos de grama
   dentro dos salões; tapete da continuação mais escuro que o da arena;
   feixes triangulares de borda dura — corrigidos e recapturados.
3. Suíte apontou 2 testes antigos travando o comportamento substituído
   (`battleDepth` no farol, respiro fixo de 14px): atualizados com
   justificativa da etapa, sem enfraquecer o baseline (respiro de 14px e
   fileira seguem fora do pro).

## Resíduos honestos

Poças do lago/costa ainda leem oval espelhado de borda dura; boca da fornalha
das minas segue quadrada laranja (resíduo da etapa 4); trilho domina a
inferior de minas/galeria; casas da vila ainda têm telhado triangular (com
vigas/janelas, mas triangular); conchas ainda pontilham na Lua; sem captura de
lobby coop; drop com raridade não apareceu nesta rodada de capturas.

## Prova

- Capturas integrais 390×844 DSF2 olhadas uma a uma: 10 biomas × 4 horários
  pro + 10 baseline-manhã + 5 intenções + morte SAO + card = 57 em
  `capturas-etapa07/` (antes: 50 em `capturas-etapa07-antes/`, 1ª passada em
  `capturas-etapa07-p1/`), zero page errors, biome/mode conferidos por linha.
- Suíte **666/666** (`npm test`), `typecheck:core` e `typecheck:server` OK.
- Novos testes: `tests/migracao-etapa07-arenas.test.js` (4).

## Prints sugeridos para Christyan (um por vez, resolução integral)

1. `arena-vila-noite.png` 2. `arena-costa-lua.png` 3. `arena-floresta-tarde.png`
4. `arena-fortaleza-manha.png` 5. `intencao-heavy.png` 6. `morte-sao.png`
