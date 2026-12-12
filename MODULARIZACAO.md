# Modularização do Aldenor — etapa 1

## Mapa de arquivos

As contagens seguem `wc -l`. Os corpos começam logo após o `>` da tag de
abertura e terminam antes do `<` da tag de fechamento. As faixas incluem essas
linhas quando o corpo contém a quebra após a abertura ou o recuo antes do
fechamento. Entre partes do script principal, os cortes estão no início de
linhas e seguem os marcadores do original ou fronteiras de blocos completos.

| Arquivo | Linhas | Faixa no original | Conteúdo |
| --- | ---: | --- | --- |
| `src/index.template.html` | 436 | 1–12, 2082–2500, 2736–2738, 4333–4335, 19020–19022 | HTML externo aos quatro corpos, com os placeholders no lugar dos corpos |
| `src/styles.css` | 2070 | 12–2082 | Corpo do estilo |
| `src/appearance.js` | 236 | 2500–2736 | Primeiro script, aparência do herói |
| `src/title.js` | 1595 | 2738–4333 | Segundo script, tela inicial |
| `src/game/00-mapas-e-sprites.js` | 609 | 4335–4943 | Grade, mapas, pontos de interesse, NPCs e sprites base |
| `src/game/01-animacoes-e-icones.js` | 503 | 4944–5446 | Quadros de animação, ícones e catálogo de inimigos do Capítulo I |
| `src/game/02-missoes-classes-e-combate.js` | 372 | 5447–5818 | Missões, conquistas, classes, catálogos Tier 2, status e dificuldade |
| `src/game/03-progressao-e-cerimonia.js` | 682 | 5819–6500 | NG+, progressão do Capítulo II, atributos e cerimônia de classe |
| `src/game/04-costa-e-minas.js` | 821 | 6501–7321 | Encontros regionais, inventário, comércio e interação nas Minas |
| `src/game/05-grafo-e-dialogos.js` | 367 | 7322–7688 | Grafo e validação do mundo, dados e efeitos dos diálogos |
| `src/game/06-estado-e-equipamentos.js` | 296 | 7689–7984 | Estado inicial, progressão, raridades e equipamentos |
| `src/game/07-audio-e-musica.js` | 367 | 7985–8351 | Áudio, efeitos sonoros, música adaptativa e ambiente |
| `src/game/08-efeitos-e-acessibilidade.js` | 626 | 8352–8977 | Efeitos de impacto, preferências, partículas e acessibilidade |
| `src/game/09-canvas-e-camera.js` | 489 | 8978–9466 | Canvas, câmera, escala do palco, preferências visuais e biomas |
| `src/game/10-iluminacao-e-sprites.js` | 525 | 9467–9991 | Iluminação, partículas ambientais e renderização de sprites e ícones |
| `src/game/11-terreno-e-decoracao.js` | 772 | 9992–10763 | Renderização de terreno, animações de tiles e cache das camadas |
| `src/game/12-cenario-e-personagens.js` | 796 | 10764–11559 | Cenário, casas, entidades, animação da caminhada e desenho de Kael |
| `src/game/13-renderizacao-das-cenas.js` | 782 | 11560–12341 | Traçado de missão e renderização das cenas de exploração e batalha |
| `src/game/14-loop-e-desempenho.js` | 332 | 12342–12673 | Loop, passo fixo e medição de desempenho |
| `src/game/15-movimento-e-interacao.js` | 493 | 12674–13166 | Movimento, interação, diálogos e falas dos moradores |
| `src/game/16-dialogos-da-costa-e-de-eldrin.js` | 768 | 13167–13934 | NPCs da Costa, cerimônia de Eldrin e fechamento do Capítulo II |
| `src/game/17-encontros-de-batalha.js` | 624 | 13935–14558 | Regras, alvos, intenções e início dos encontros |
| `src/game/18-turnos-e-desfechos.js` | 944 | 14559–15502 | Ações, turnos, resolução de batalha e telas de fim |
| `src/game/19-loja-objetivos-e-minimapa.js` | 395 | 15503–15897 | Loja, objetivos, toasts e minimapa |
| `src/game/20-painel-e-hud.js` | 457 | 15898–16354 | Layout e renderização do painel e HUD |
| `src/game/21-menu.js` | 641 | 16355–16995 | Renderização do diário, talentos, mochila, bestiário, conquistas e save |
| `src/game/22-salvamento.js` | 784 | 16996–17779 | Formato, validação, migração, autosave e atualização do HUD |
| `src/game/23-acoes-e-controles.js` | 580 | 17780–18359 | Ações do painel, consumíveis, talentos e entrada de comandos |
| `src/game/24-tela-inicial-e-retrato.js` | 660 | 18360–19020 | Integração da tela inicial, interface em retrato e inicialização do jogo |

## Build e identidade

`build.js` lê o template, o CSS e os três scripts em UTF-8 com a biblioteca
padrão do Node. Para o script principal, ordena os arquivos de `src/game/` pelo
nome e concatena seus conteúdos sem separadores. Substitui os quatro placeholders
em uma única passagem e escreve `dist/index.html`. A saída mantém o script
principal em um único escopo.

`node build.js` terminou com código 0. `cmp dist/index.html original/index.html`
terminou com código 0 e sem saída. Cada arquivo HTML tem 1.039.083 bytes.
As fronteiras de corte produziram zero bytes divergentes.

## Testes

- `build-identity.test.js` executa `build.js` e compara os buffers da saída e do
  original.
- `syntax.test.js` compila separadamente os 27 arquivos JavaScript de `src/`
  com `vm.Script`.
- `data.test.js` avalia o primeiro arquivo de `src/game/` em um contexto
  `vm` vazio. Ele contém apenas declarações de literais e a diretiva de modo
  estrito. O teste verifica a grade declarada e as dimensões dos cinco mapas.
  A 13ª linha do mapa do Coração da Mina já contém 28 caracteres no original.
  As classes e os catálogos de itens ficam em trechos que também executam
  lógica. O teste se limita ao bloco de dados avaliado integralmente.

A execução local usou Node v24.22.1, a versão disponível neste ambiente. O
workflow seleciona Node 22 para testes em pushes e pull requests e para a build
do job de publicação. O deploy depende dos testes e roda apenas em push na
`main`. A execução remota fica para a publicação do repositório.

Saída de `npm test` (código 0)

```text
> test
> node --test

✔ tests/build-identity.test.js (727.450574ms)
✔ tests/data.test.js (405.745863ms)
✔ tests/syntax.test.js (604.759602ms)
ℹ tests 3
ℹ suites 0
ℹ pass 3
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 760.202297
```

## Etapa 2

- Mapear as dependências entre os trechos e definir seus `import` e `export`.
- Dar aos módulos acesso explícito ao estado compartilhado e às APIs do
  navegador.
- Preservar a ordem de inicialização e os pontos de integração entre aparência,
  tela inicial e jogo.
- Atualizar a build para carregar ES modules e testar a inicialização e os
  fluxos do jogo no navegador.
