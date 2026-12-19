# DESIGN.md — Sistema de interface do Aldenor e regra de construção

Documento vivo, criado em 2026-12-18 a partir de pesquisa fundamentada,
auditoria do CSS/capturas mobile 390×844 do staging (build `1840d0f7`)
e protótipo visual. **Toda tela nova ou alterada obedece a este
 documento**; em conflito com uma tela existente, o documento manda e
a tela é corrigida na entrega. Nada aqui altera save, Core ou
balanceamento — é camada de apresentação. Veredito máximo PARTIAL
até o playtest do Christyan no aparelho.

## 0. Diagnóstico que a arquitetura precisa curar

O título tem identidade (gravura, bronze, amanhecer); o interior é um
painel marrom de aplicativo. Quatro gerações de design empilhadas num
CSS só: `--gold` com quatro valores, quatro famílias tipográficas,
raios de 0 a 12px sem escala, ícones de linha fina brigando com o
pixel art, azul-marinho órfão atrás de sprite e slot. Tudo tem o
mesmo peso — card de stat, slot vazio, botão desabilitado e ação
primária são o mesmo retângulo arredondado — então nada é importante.
O menu tem 9 abas em rolagem horizontal escondida (a 4ª já nasce
cortada) e o Diário é um despejo de sistemas. A cura não é repintar
tela a tela: é um sistema único, curto e obrigatório, do qual toda
tela é composta.

Princípio-mestre: **a interface é um objeto do mundo, não um app
sobre o mundo.** Painel é carvão fosco com filete de bronze, como uma
placa gravada; ação é bronze maciço; texto é marfim gravado. Se um
elemento não puder ser descrito nesses materiais, ele não entra.

## 1. Linguagem material única

### 1.1 Os três materiais e quando cada um entra

| Material | O que é | Entra quando | Nunca |
|---|---|---|---|
| **Carvão** | Fundo fosco quente, quase preto amarronzado, sem gradiente azul | Superfície de painel, sheet, HUD, fundo de card; é o silêncio que faz o resto ler | Como texto; como botão primário; em azul/ardósia |
| **Bronze** | Metal gasto, dourado-marrom, com um único tom vivo e um tom escuro de sombra | Ação primária, seleção, filetes, divisores, motivo, recompensa, raridade alta | Como fundo grande; como texto corrido; em mais de um tom vivo por tela |
| **Marfim** | Branco quente de osso/pergaminho | Texto principal, números que importam, ícone sobre carvão | Como fundo de painel (cansa e achata); puro `#fff` |

Regras de proporção por tela (orçamento de material): carvão 70–85%
da área de UI, marfim é texto e respiro, bronze vivo ocupa no máximo
~5% — se tudo é bronze, nada é ação. Cor funcional (HP, MP, perigo,
cura, raridade) é exceção declarada, dessaturada para conviver com o
carvão, e nunca é o único canal de informação (forma/rótulo junto).

### 1.2 Motivo visual repetido: o losango da lâmina

O motivo já existe e deve virar sistema: **losango dourado** (o que
marca "Nova aventura", o objetivo e o marcador de missão) + **filete
horizontal com losango central** (o divisor sob o logotipo). Ele se
repete, sempre igual, em: seleção de aba e de item, divisor de seção,
marcador de objetivo, ponto de recompensa, canto de sheet, separador
de card importante. Um motivo só, em três tamanhos (6/8/12px). É isso
que faz uma tela nova "ser Aldenor" antes de ler qualquer palavra.
Proibido introduzir segundo motivo decorativo (floreio, runa genérica,
canto ornamentado) sem decisão do Christyan.

### 1.3 Superfície, borda, sombra — peso em três níveis

Peso vem de material e elevação, não de mais um retângulo:

- **Nível 0 — chão:** sem card. Só espaçamento, tipografia e filete.
  É o padrão: a maioria do conteúdo vive aqui.
- **Nível 1 — placa:** carvão um passo acima do fundo, filete bronze
  a 35% de opacidade, raio 10px, sem sombra. Agrupa sem gritar.
- **Nível 2 — objeto:** bronze maciço ou carvão com filete bronze
  vivo, sombra curta e dura (0 3px 0, sem blur grande), raio 10px.
  Reservado a ação primária, seleção e recompensa. No máximo um
  objeto nível 2 dominante por tela.

Sombra é sempre curta, dura e para baixo — objeto pousado, não
flutuando. Blur grande e sombra colorida são proibidos (assinatura de
app genérico). Gradiente só dentro do bronze (vivo→gasto, vertical,
curto) e no céu do título; painel nunca tem gradiente.

### 1.4 Ícone

Um estilo só: **glifo pixel desenhado por código na grade 16×16**,
traço de 2px, cantos retos, marfim sobre carvão ou carvão sobre
bronze. Ícone de linha fina estilo Lucide sai. Slot vazio mostra a
silhueta do item em carvão claro (não azul), a 40% — presença sem
competir com item real. Ícone nunca sozinho em ação importante:
ícone + rótulo, porque o público joga em retrato e pressa.

## 2. Sistema de tokens em camadas

Três camadas, e a regra é: **componente só consome token semântico;
token semântico só aponta para primitivo; valor solto no CSS é
defeito.** É isso que impede a quinta geração de design de nascer.

### 2.1 Primitivos (a paleta física, valores únicos)

```css
:root{
  /* carvão */
  --coal-950:#12100D; --coal-900:#171410; --coal-800:#201B14;
  --coal-700:#2A2318; --coal-600:#3A3022;
  /* bronze */
  --bronze-300:#E8C476; --bronze-400:#D9B878; --bronze-500:#B08D57;
  --bronze-700:#7A5C22; --bronze-900:#4A3812;
  /* marfim */
  --ivory-100:#F6ECD6; --ivory-300:#E9D9B6; --ivory-500:#CBBFA5;
  /* funcionais dessaturados */
  --hp:#B0555A; --mp:#9B84B5; --heal:#93A478; --danger:#E09AA0;
}
```

Um ouro só: `--bronze-400` é o tom vivo oficial (o do título);
`--bronze-300` é só brilho de recompensa/hover; os outros ouros
históricos (`#C9A66B`, `#E8C476` como base, `#D9BC85`) aposentam.

### 2.2 Semânticos (o que a tela quer dizer)

```css
:root{
  --surface-ground:var(--coal-950);
  --surface-panel:var(--coal-900);
  --surface-plate:var(--coal-800);
  --surface-raised:var(--coal-700);
  --line-hair:color-mix(in srgb,var(--bronze-500) 35%,transparent);
  --line-live:var(--bronze-400);
  --text-main:var(--ivory-100);
  --text-dim:var(--ivory-500);
  --text-on-bronze:var(--coal-950);
  --action-bg:linear-gradient(180deg,var(--bronze-400),var(--bronze-500));
  --action-edge:var(--bronze-700);
  --select-bg:color-mix(in srgb,var(--bronze-500) 22%,var(--coal-800));
  --focus-ring:var(--bronze-300);
}
```

### 2.3 Escalas (espaço, raio, tipo, movimento)

```css
:root{
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px;
  --radius-plate:10px; --radius-chip:999px; --radius-slot:8px;
  --touch-min:48px;
  --dur-tap:90ms; --dur-ui:180ms; --dur-sheet:260ms; --dur-reward:480ms;
  --ease-out:cubic-bezier(.16,1,.3,1);
  --ease-press:cubic-bezier(.3,1.6,.5,1); /* leve overshoot no soltar */
}
```

Grade de 4px, respiro padrão 16px nas bordas da tela, 12px entre
irmãos, 24px entre seções. Raio só tem três valores no jogo inteiro.
Trade-off nomeado: `color-mix` exige navegador moderno; o alvo é
celular atual e o fallback é declarar o rgba equivalente antes da
linha com `color-mix`. Recomendação: usar, com fallback.

## 3. Tipografia com papéis

Duas famílias, três papéis. Quatro fontes viram duas:

| Papel | Fonte | Uso | Nunca |
|---|---|---|---|
| **Gravura** | Cinzel 700/900 | Logotipo, título de tela, nome de aba ativa, nome de chefe, recompensa | Texto corrido, número, botão comum |
| **Leitura** | Alegreya Sans 400/700/800 | Corpo, botão, card, HUD, número | Título cerimonial |
| **Voz** | Cormorant Garamond itálica 500/600 | Só fala de narrador/NPC e citação de diário | UI funcional |

Press Start 2P sai da interface (fica, se ficar, só em selo retrô
pontual fora de fluxo). Escala fechada: 12 (rótulo/caixa-alta com
tracking .12em), 14 (secundário), 16 (corpo), 18 (destaque), 22
(título de tela), 28+ (cerimonial). Número sempre tabular
(`font-variant-numeric:tabular-nums`) para barra e contador não
dançarem. Caixa-alta só em rótulo curto e botão primário; frase em
caixa-alta é proibida (grita e cansa). Mínimo absoluto 12px, e texto
de leitura nunca abaixo de 14px em 390px de largura.

## 4. Anatomia de componentes

Todo componente tem os mesmos estados, com o mesmo significado em
qualquer tela. Estado novo inventado por tela é proibido.

Estados universais: **repouso → pressionado** (afunda 2px, sombra
encurta, `--dur-tap`) **→ solto** (volta com leve overshoot,
`--ease-press`) **→ selecionado** (filete vivo + losango) **→
desabilitado** (carvão 700, texto dim a 55%, sem sombra, sem losango;
motivo do bloqueio dito ao lado ou ao tocar) **→ foco** (anel bronze
300, 3px, fora do componente).

### 4.1 Botão

- **Primário (bronze maciço):** fundo `--action-bg`, texto carvão
  800 caixa-alta 15px, borda `--action-edge`, sombra 0 3px 0
  `--action-edge`, altura ≥52px, raio 10px. Um por tela (o próximo
  passo óbvio). Pressionado: translateY(2px), sombra 0 1px 0.
- **Secundário (placa):** carvão 800, filete hair, texto marfim 700,
  altura ≥48px. É o botão padrão de lista e de batalha não-primária.
- **Fantasma:** sem fundo nem borda, texto dim, só para ação terciária
  (voltar, fechar, pular). Alvo de toque continua ≥48px.
- **Destrutivo:** secundário com texto `--danger` e confirmação em
  sheet; nunca bronze (bronze é conquista, não perigo).
- Gamefeel: todo botão responde no toque em ≤90ms (visual) e tem som
  de interface curto e seco ao confirmar; primário tem som um tom
  acima. Sem resposta = botão quebrado, mesmo se funcionar.

### 4.2 Card

Card é nível 1 por padrão; nível 2 só se for o objeto da tela.
Anatomia fixa, nesta ordem: **ícone/sprite à esquerda (48px), título
16px 700, linha de apoio 14px dim, valor/ação à direita.** Card sem
ação não parece botão (sem sombra, sem chevron). Card de item mostra
raridade por filete + losango + nome da raridade — nunca só cor.
Lista de cards iguais sem hierarquia é proibida: se são 8 stats,
viram tabela de linhas nível 0 com divisores, não 8 cards.

### 4.3 Aba

Barra de abas fixa no topo da sheet, **5 abas visíveis sem rolagem**
em 390px. Aba ativa: texto marfim, losango sob o rótulo, filete vivo;
inativa: texto dim. Ícone 16px + rótulo 12px caixa-alta. Trocar de
aba é corte seco com fade de 120ms do conteúdo — sem slide lateral
que imita app de banco. Aba com novidade ganha losango pequeno no
canto, não badge vermelho numerado.

### 4.4 Sheet (menu e modais)

Sheet sobe da base até 92dvh, raio superior 16px (única exceção à
escala, porque é a boca da folha), filete bronze no topo com losango
central, fundo carvão 900 a 97% — o mundo atrás aparece só como
sombra de contexto, nunca competindo com texto. Cabeçalho fixo:
título em Cinzel 22px à esquerda, fechar fantasma à direita (× +
"Voltar" só no menu principal). Rodapé fixo só quando há ação
primária da tela; conteúdo rola entre os dois, sem sobrepor o rodapé
(o vazamento de texto sob os botões em Nova Aventura é defeito).
Entrada `--dur-sheet` com `--ease-out`; saída 180ms. Arrastar para
fechar é permitido, tocar fora também, e os dois têm o mesmo efeito.

### 4.5 HUD de exploração

HUD é instrumento, não painel: três zonas e nada mais.
**Topo-esquerda:** placa compacta com HP/MP em barras finas (6px) +
número tabular, nível como chip. XP vira fio de 2px sob a placa, não
terceira barra. Ouro e relógio saem do HUD permanente (vivem no menu
e no marcador de objetivo quando relevantes). **Topo-direita:** dois
botões fantasma de 48px (menu, mapa) com glifo pixel. **Objetivo:**
uma pílula só, sob a placa, com losango + texto curto; a caixa
narrativa que repete a mesma frase sai — narrativa aparece como
toast temporário (4s) ou diálogo, nunca como segundo bloco fixo.
Joystick: base carvão translúcida com filete hair e miolo bronze
gasto — nada de azul. Botão de contexto (agir/falar) é primário
pequeno no canto inferior direito, acima do polegar.

### 4.6 Barra, chip, slot

- **Barra:** trilho carvão 700, preenchimento funcional dessaturado,
  altura 6px (HUD) ou 10px (ficha), raio total, número tabular fora
  da barra. Dano mostra faixa clara que drena em 400ms (ghost bar) —
  é gamefeel barato e legível. Barra nunca tem gradiente arco-íris.
- **Chip:** pílula nível 1, rótulo 12px caixa-alta + valor. Chip é
  informação, não botão; se toca, vira botão secundário pequeno.
- **Slot:** quadrado raio 8px, fundo carvão 800, filete hair; vazio =
  silhueta 40% + nome do slot em 12px dim; ocupado = sprite do item
  em escala inteira + filete da raridade; selecionado = filete vivo
  + losango no canto. Grade de slots só mostra slot que o jogador já
  pode usar; slot futuro aparece travado com cadeado e motivo, ou não
  aparece — oito vazios iguais não são conteúdo.

### 4.7 Recompensa e seleção (os dois momentos de bronze)

Recompensa é o único momento em que o bronze brilha: filete vivo,
losango que pulsa uma vez (`--dur-reward`), som curto, número que
conta até o valor. Seleção é calma: filete vivo + fundo
`--select-bg` + losango, sem pulsar. Confundir os dois (tudo
pulsando) destrói os dois. `prefers-reduced-motion` e os ajustes de
reduzir movimento/flashes trocam pulso e slide por fade — sempre.

## 5. Arquitetura de informação: 9 abas → 5, e o fim do Diário-despejo

Critério: aba é um trabalho do jogador, não um sistema do jogo.
Nove sistemas viram cinco trabalhos, sem perder função:

| Nova aba | Absorve | O que mora nela |
|---|---|---|
| **Herói** | Herói + Talentos | Ficha enxuta (nível, HP/MP/XP, ATK/DEF, ouro) e, abaixo, talentos como seção da mesma rolagem — talento é o herói, não outro lugar |
| **Mochila** | Mochila | Equipados, equipamentos, consumíveis. Sem repetir cabeçalho do herói; ouro/fragmentos uma vez só, no topo |
| **Diário** | Diário (só missões e história) | Missão atual em destaque, missões abertas, história até aqui. Nada de loja, crédito ou cartão aqui |
| **Coleção** | Bestiário + Conquistas | Bestiário e conquistas como duas seções com filtro de chips no topo — os dois são "o que eu já vi/fiz" |
| **Sistema** | Salvar + Ajustes + Ajuda | Três seções empilhadas com divisores: Jornada (salvar/carregar/exportar), Ajustes, Ajuda e créditos |

Funções que saem do Diário e ganham casa própria: **refúgio
decorável** vira tela do próprio refúgio no mundo (comprar móvel é
estar no lugar, não numa lista do diário; atalho a partir do Diário
só como linha de navegação), **cartão da jornada** vai para Herói
(é identidade), **créditos** vão para Sistema/Ajuda. Festival,
canções e arena viram linhas de estado dentro de Diário só quando
ativos; sistema futuro zerado não aparece — aparece quando o jogador
pode agir nele. Regra geral: **tela mostra o que dá para fazer
agora; o resto é descoberta, não inventário de promessas.**

Trade-off nomeado: Herói+Talentos alonga a rolagem da primeira aba.
Recomendação: aceitar — talento é decisão de ficha, e a rolagem com
seções nomeadas custa menos que uma aba escondida em rolagem
horizontal. Se o playtest mostrar fadiga, o corte é virar sub-aba
interna com chips, nunca voltar a 9.

## 6. Layout das telas da fatia vertical e da batalha

### 6.1 Título (proteger, só alinhar ao sistema)

Mantém a pintura e o logotipo. Ajustes: menu de entrada vira placa
nível 1 única (sem caixa dentro de caixa), item selecionado com
losango + filete vivo, "Continuar" desabilitado diz o motivo em dim
sem parecer botão morto, rodapé de build em 12px dim. É a tela que
define o material; todas as outras citam ela.

### 6.2 Nova aventura / criação

Sprite em palco carvão com filete (sem azul), em escala inteira e
grande — é o herói, não uma tirinha de três miniaturas. Ordem:
palco, nome, dificuldade (três placas, selecionada em nível 2),
aparência como linha de navegação que abre sheet própria. Desafios
avançados idem. Rodapé fixo com Voltar fantasma + Iniciar primário,
conteúdo rolando sem vazar sob o rodapé.

### 6.3 HUD

Como §4.5: placa compacta, objetivo em uma pílula, dois botões,
joystick carvão/bronze, contexto primário pequeno. Meta: o mundo
ocupa ≥75% da tela em exploração; HUD que passa disso está roubando
gameplay, que é o princípio do projeto.

### 6.4 Menu

Sheet §4.4 com 5 abas §5. Herói abre com retrato em placa nível 1
(sem azul), nome em Cinzel, barras, e stats em linhas nível 0 —
ATK/DEF/ouro primeiro, sistemas futuros fora até existirem para o
jogador. Mochila sem cabeçalho repetido. Diário com a missão atual
como único card nível 2 da tela.

### 6.5 Batalha

Palco, não gramado: faixa de arena com profundidade (fundo do bioma
em dois planos, chão com filete de horizonte), herói e inimigo
grandes e próximos do eixo central, nome do inimigo em Cinzel 18px
com barra sob ele e intenção (telegraph) como chip com losango —
informação de gameplay com peso de objeto. Painel de ações é sheet
baixa fixa: intenção do inimigo em uma linha, grade 2×2 com primário
bronze (ataque da arma equipada) e três secundários, linha terciária
fantasma (registro, fugir com %, pular animação). HP/MP do herói
moram no painel de ações, não duplicados no topo. Vazio no meio da
arena é proibido: se sobra altura, o palco cresce, não o gramado.

## 7. Regra abrangente de construção (para o repo)

Texto pronto para virar `docs/handoff/DESIGN.md` (ou seção do
`AGENTS.md` com link). Vale para toda tela nova e toda rodada que
toque interface, para sempre, até o Christyan mudar a regra.

---

### DESIGN — regra de construção da interface do Aldenor

**1. Um sistema, sem exceção local.** Toda tela é composta dos
componentes e tokens deste documento. Valor de cor, fonte, raio,
sombra ou tempo fora dos tokens é defeito, mesmo se "ficar bonito".
Precisou de algo que o sistema não tem? Primeiro propõe o token ou
componente novo aqui, com captura; depois usa. Nunca o contrário.

**2. Materiais.** Carvão é fundo, bronze é ação/seleção/recompensa,
marfim é texto. Bronze vivo ≤~5% da área de UI e um objeto nível 2
dominante por tela. Azul/ardósia, branco puro, gradiente em painel,
sombra com blur grande e segundo motivo decorativo são proibidos. O
motivo é o losango da lâmina, em 6/8/12px, sempre igual.

**3. Tipografia.** Cinzel só cerimonial, Alegreya Sans para tudo que
é funcional, Cormorant itálica só para voz narrativa. Escala
12/14/16/18/22/28, número tabular, caixa-alta só em rótulo curto e
botão primário, leitura nunca abaixo de 14px em 390px.

**4. Peso.** Padrão é nível 0 (sem card). Card nível 1 agrupa, nível
2 é o objeto da tela. Lista de cards iguais sem hierarquia é
proibida — vira linhas com divisores. Sistema futuro zerado não
aparece; tela mostra o que dá para fazer agora.

**5. Componente e estado.** Botão, card, aba, sheet, HUD, barra,
chip e slot seguem a anatomia deste documento, com os estados
universais (repouso, pressionado, solto, selecionado, desabilitado
com motivo, foco). Todo toque responde visualmente em ≤90ms.
Desabilitado sem motivo dito é defeito. Informação nunca só por cor.

**6. Arquitetura de informação.** Menu tem 5 abas (Herói, Mochila,
Diário, Coleção, Sistema), sem rolagem horizontal escondida. Aba é
trabalho do jogador, não sistema do jogo. Função nova entra numa das
cinco ou vira tela do lugar no mundo; aba nova exige decisão do
Christyan. Diário é missões e história — loja, crédito e cartão não
moram nele.

**7. Layout mobile.** Retrato 390×844 é a referência; alvo de toque
≥48px; respiro 16px nas bordas, grade de 4px; HUD de exploração
ocupa ≤25% da tela; rodapé de ação é fixo e conteúdo nunca vaza sob
ele. Poucos elementos por tela e gameplay dominante valem mais que
completude de informação.

**8. Movimento e som de interface.** Tempos fechados: toque 90ms,
UI 180ms, sheet 260ms, recompensa 480ms, sempre `--ease-out` (soltar
com leve overshoot). Recompensa pulsa uma vez; seleção não pulsa.
Reduzir movimento/flashes troca movimento por fade. Som de UI é
curto e seco, primário um tom acima do secundário.

**9. Como revisar (portão de design).** Nenhuma tela entra sem:
(a) captura 390×844 no estado real de uso, comparada lado a lado com
a anterior; (b) conferência de tokens — nenhum valor solto novo no
CSS; (c) os estados do componente exercitados (pressionado,
selecionado, desabilitado com motivo, foco); (d) contraste e alvo de
toque medidos pelas ferramentas do repo; (e) a pergunta de peso:
"qual é o único objeto nível 2 desta tela, e o que eu tirei dela?".
Sem captura, sem mudança — e veredito máximo PARTIAL até o playtest
do Christyan no aparelho.

**10. Proibido, sem discussão em rodada:** nova cor fora dos tokens;
nova fonte; novo raio; ícone fora do glifo pixel 16×16; badge
vermelho numerado; card para tudo; aba nova; texto funcional em
Cinzel ou Cormorant; bronze como fundo grande ou texto corrido;
animação de interface acima de 480ms; declarar a interface pronta
por teste verde.

**11. Evolução do sistema.** Este documento é vivo como o
ESTADO-ATUAL: quem muda token, componente ou aba atualiza aqui, no
ESTADO-ATUAL, no BACKLOG e no Notion na mesma entrega, com a captura
que justifica. Mudança de direção visual (material, motivo, fontes,
número de abas) é decisão do Christyan, nunca de rodada autônoma.

---

## 8. Ordem de implantação recomendada (fatia vertical)

1. Tokens e componentes base no CSS (sem mudar tela nenhuma além do
   necessário para consumir token) — a fundação invisível.
2. Título + Nova aventura alinhados ao sistema (a referência).
3. HUD enxuto (§4.5) e batalha com palco (§6.5).
4. Menu 5 abas com Herói/Mochila/Diário reorganizados (§5–6.4).
5. Coleção e Sistema; varredura das telas restantes (loja, diálogo,
   coop, configurações) com o portão de design §7.9.
6. Captura comparativa antes/depois de cada etapa, PARTIAL até o
   playtest. Nenhuma etapa vai ao staging pela metade.

Trade-off final, nomeado: sistema fechado custa velocidade nas
primeiras rodadas (propor token antes de usar) e devolve em todas as
seguintes, porque tela nova vira composição, não invenção. É
exatamente a troca que faltou nas 210 rodadas — e a recomendação é
aceitá-la inteira, não pela metade.

## Registro de implantação (2026-12-18, branch `aldenor-ui-system`)

Dez rodadas de polimento incremental sobre pesquisa, auditoria,
arquitetura e protótipo de 4 agentes paralelos:
1. Tokens canônicos (um ouro, aliases legados apontando ao sistema).
2. Tipografia por papéis (Cinzel cerimonial, Alegreya funcional).
3. Botões em três pesos com estados e afundamento ao toque.
4. Menu 9→5 destinos visíveis com sub-abas (Talentos em Herói;
   Bestiário+Conquistas em Coleção; Salvar+Ajustes+Ajuda em Sistema).
5. HUD/objetivo em carvão; MP sem azul fóssil; joystick do sistema.
6. Peso por importância: sistema futuro zerado não aparece no Herói.
7. Retrato e slots vazios sem azul órfão.
8. Folha do menu sem faixa preta; abas com losango de seleção.
9. Diário com linhas de loja alinhadas; Salvar sem três primários.
10. Validação: captura 390×844, contraste 19 pares ≥4,5:1, toque
    ≥44px em 10 superfícies, suíte 524/526 (2 falhas conhecidas).

Estrutura: `styles.css` e `title.js` viraram pastas modulares
(`src/styles/`, `src/title/`) concatenadas pelo manifesto na ordem
histórica da cascata — leitura específica sem mudar um pixel da
ordem. Skills declaradas no `AGENTS.md` com quando usar cada uma.
Veredito PARTIAL até o playtest do Christyan.
