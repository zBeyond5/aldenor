# ALDENOR — Bíblia Visual (3.5, fatias 1–2)

Direção: fantasia medieval sombria e contemplativa. Uma identidade só —
a da tela inicial (Cinzel + ouro sobre ardósia) agora governa o jogo
inteiro. Assets próprios; referências são princípios, nunca cópia.

## Tokens (fonte: `src/styles.css`, `:root`)

| Papel | Valor | Uso |
|---|---|---|
| `--gold` | `#E8C476` | único ouro: acento, moldura, ação primária |
| `--gold-hi` | `#FFE9B0` | topo do gradiente dourado |
| `--gold-soft` | ouro 55% | molduras finas |
| `--bg` / `--bg-deep` | `#17212B` / `#101820` | fundo carvão-azul |
| `--panel` / `--panel-2` | `#24333F` / `#1E2C38` | superfícies |
| `--steel` (+hi/lo) | `#364B5B` | botões secundários |
| `--parch` / `--parch-dim` | `#E9D9B6` / `#D8C69E` | texto |
| `--hp` / `--mp` / `--heal` | `#8D4145` / `#69547C` / `#557653` | barras |
| `--font-display` | Cinzel | títulos, nomes, cabeçalhos de painel |
| `--font-body` | Alegreya Sans | texto corrido, botões |
| `--font-pixel` | Press Start 2P | só rótulos curtos legados |

Regras: ouro é acento raro (color script), nunca fundo de tudo; ouro
não é texto sobre aço (contraste); raridade sempre texto + moldura +
cor; moldura fina 1px `--gold-soft` + sombra interna, sem bordas
grossas de protótipo.

## Hierarquia de batalha (retrato)

Cena → nome do inimigo (Cinzel) + HP → intenção (faixa dourada à
esquerda) → registro → ações em 2 colunas grandes: primária dourada
(ataque), secundárias em aço, fuga/pular discretas sem fundo. O painel
ocupa toda a zona abaixo da cena — sem vão escuro. Em telas baixas
(≤700px) botões compactam e o registro recolhe; intenção e ações
nunca somem.

## Referência → princípio → aplicação

- **Sea of Stars** → color script, ouro como acento → um só ouro
  (`#E8C476`) título↔jogo; superfícies escuras deixam a cena respirar.
- **Chained Echoes** → hierarquia de batalha → primária/secundária/
  discreta por peso visual, intenção antes das ações.
- **Pixelcore (método)** → look rounds com captura real → antes/depois
  em `~/workspace/aldenor-35/`, crítica sobre a captura, não conceito.
- **Eastward / Blasphemous** → densidade e silhueta: pendentes para as
  fatias de mundo e criaturas (não tocados nesta fatia).

## Atmosfera regional (existente, preservar)

Pedraverde dourada e acolhedora; Floresta profunda; Lago contemplativo;
Cripta violeta silenciosa; Fortaleza monumental escura; Costa sal e
madeira degradada; Minas calor, fuligem e brasas. Iluminação é da
noite e dos interiores (decisão do proprietário, Etapa 1).

## Barra única de HP (fatia 2)

O HP do inimigo principal — chefe e elite inclusive — tem uma só
fonte de leitura: o painel (nome + barra + número, na hierarquia
cena → nome+HP → intenção → ações). A barra que ficava no topo do
canvas duplicava essa leitura e foi removida; a cena respira e o
olho vai a um lugar só. Exceções deliberadas: mini-barras sobre os
aliados do inimigo (informação espacial por sprite, sem equivalente
único no painel) e o selo de intenção perto do inimigo (o texto
completo e o dano estimado continuam no painel).

## Ícones (fatia 2)

Um sistema só: SVG inline próprio (`icoSvg`, grade 24, traço 1.7
arredondado, `currentColor`), mesmo peso em batalha, abas do menu,
cartões de atributo, lojas e controles. Ouro só como acento raro
(moeda, alerta de intenção); ícone nunca carrega informação
sozinho — sempre ao lado do texto. Ícones de slot/consumível
continuam pixel art 12×12 do próprio jogo (raridade = texto +
moldura + cor da gema). Marcadores ◆/◇ (raridade e objetivo) e
●/○ (nível de talento) são um sistema de marcas à parte,
intencional e consistente. Pendência nomeada: o marcador ⚒ do
ferreiro no minimapa (canvas) e os símbolos da legenda do minimapa
seguem o sistema de marcas do mapa, não o de ícones de interface.

## Pendências honestas

Criaturas/chefes, mundo/iluminação e gamefeel/áudio são as próximas
fatias da 3.5. Validação final é o olho do proprietário no aparelho.

## Reconstrução UI/UX (revisão crítica)
Gate: alt. A comando flutuante (Octopath/Sea of Stars) × alt. B códice
(Blasphemous), capturas reais em `~/workspace/aldenor-35/ui-alt/`.
Venceu A; da B, só o fio duplo de bronze nas folhas de menu.
Linguagem: carvão/bronze envelhecido/marfim, cantos retos, sem cartões.
Combate: Espada/Defender imediatos, Habilidades/Itens contextuais,
Registro/Fugir/Pular secundários, folha rente ao fundo (arena dominante).
Toasts deduplicados; um só VOLTAR; inventário com herói equipado.
