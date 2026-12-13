# Trilha B1 — Iluminação e atmosfera

A exploração ganhou um compositor Canvas 2D com bandas de luz, dithering ordenado e núcleos emissivos. **Luz aprimorada** vem ligada. O interruptor está em **Configurações** da tela inicial e em **Menu → Ajustes** durante a campanha. A escolha vale imediatamente e persiste em `aldenor.luz.aprimorada` no navegador. Ao desligar, a exploração usa o compositor original, com o mesmo código de desenho. A preferência não faz parte do save.

## Alterações por arquivo

| Arquivo | Alteração |
| --- | --- |
| `src/game/10-paleta-da-luz.js` | Paleta-mestre, color script interpolável e função pura de quantização Bayer. |
| `src/game/10-render-de-luz.js` | Pré-render de máscaras e emissivos, catálogo de fontes, seleção por distância, buffers reduzidos e composição. |
| `src/game/11-terreno-e-decoracao.js` | Camada estática das tochas e velas da Cripta no modo aprimorado. Estabiliza os brilhos decorativos de escória, portais e ao redor do Rei com Reduzir Movimento. |
| `src/game/12-cenario-e-personagens.js` | Estabiliza também o brilho desenhado na forja com Reduzir Movimento e luz aprimorada. |
| `src/game/13-renderizacao-das-cenas.js` | Seleciona o compositor na exploração e desenha as novas luminárias sob as entidades. O traçado dourado conserva sua posição sobre o chão e sob os personagens. O minimapa e o HUD ficam fora do compositor. |
| `src/game/08-efeitos-e-acessibilidade.js` | Lê e grava a preferência fora do save, com fallback para a sessão quando o armazenamento está bloqueado. |
| `src/index.template.html`, `src/game/24-tela-inicial-e-retrato.js` | Interruptor da tela inicial e sincronização de `aria-checked` ao abrir Configurações. |
| `src/game/21-menu.js`, `src/game/23-acoes-e-controles.js` | Botão em Ajustes e ação de alternância para comparação na mesma cena. |
| `tests/lighting.test.js` | Seis testes de quantização, color script, paleta, orçamento, acessibilidade e persistência. |

## Quantização e emissivos

Cada fonte tem uma máscara radial pré-renderizada. A queda (1 − distância / raio) é limitada a 0–1, multiplicada pelo número de intervalos e arredondada ao degrau vizinho. A posição na matriz Bayer 4×4 decide o arredondamento na metade central de cada transição, preservando patamares nas áreas entre transições. A qualidade normal usa cinco intervalos, com seis níveis incluindo zero. A baixa usa três intervalos, com quatro níveis incluindo zero. Os degraus são por fonte. Quando fontes se cruzam, os recortes da sombra se acumulam e podem produzir níveis intermediários.

As máscaras são carimbadas numa grade fixa no mundo de 2×2 px, ou 4×4 px na qualidade baixa. O compositor aplica os recortes com `destination-out` e amplia os buffers com `imageSmoothingEnabled = false`. A fase do Bayer acompanha a máscara de cada fonte. O movimento da câmera não recalcula os limiares nem muda a posição da grade no mundo.

Tochas, forja, fornalhas, escória, brasas do portão e portais têm núcleo claro e halo em bandas. Na qualidade normal, as fontes secundárias como janelas e velas também ganham halo. A soma com `lighter` acontece uma vez por quadro, depois de reunir os halos com `source-over` no buffer. Assim, a opacidade máxima desse passe fica em 0,56 no modo normal, 0,38 na qualidade baixa ou 0,16 com Reduzir Flashes, inclusive onde os halos se sobrepõem. A luz do herói só recorta a sombra e tem vaga reservada no limite de fontes.

A modulação de tochas, forja e fornalhas usa o tick de apresentação e as coordenadas da fonte, com variação de até 8% da intensidade. Reduzir Movimento, Reduzir Flashes e qualidade baixa tornam essa intensidade constante. O compositor B1 não usa RNG.

## Color script

Os passos são `S.steps % 150`. Cor RGB e opacidade interpolam linearmente entre os marcos. Os passos 0 e 150 têm os mesmos valores. A primeira transição visível começa após o passo 55. Os rótulos de fase do HUD continuam usando o ciclo do jogo.

| Marco | Passo | Superfície | Costa |
| --- | ---: | --- | --- |
| Dia | 0 | `#E2A96E` · 0% | `#D5B6A0` · 0% |
| Início da transição | 55 | `#CD7C3E` · 0% | `#CA8B76` · 0% |
| Entardecer | 80 | `#CD7C3E` · 17% | `#CA8B76` · 14% |
| Noite | 100 | `#303964` · 35% | `#254A68` · 30% |
| Madrugada | 138 | `#343366` · 42% | `#28536E` · 40% |
| Retorno ao dia | 150 | `#E2A96E` · 0% | `#D5B6A0` · 0% |
| Teto da tintura | | 44% | 44% |

| Região interna | Cor | Opacidade | Teto |
| --- | --- | ---: | ---: |
| Cripta | `#241D43` | 50% | 52% |
| Minas de Brasa | `#34251C` | 32% | 34% |
| Coração da Mina | `#322029` | 44% | 46% |

O teste compara a opacidade ambiente com a versão anterior em cada um dos 150 passos de cada mapa. O limite de tintura, a luz reservada ao herói e a limitação dos picos aditivos protegem a leitura do chão e do traçado dourado. A comparação visual desse contraste no celular faz parte do roteiro abaixo.

## Paleta e escopo dos testes

O grupo de ambiente contém os marcos da tabela. A máscara de recorte usa `#000000` com alfa. As rampas emissivas têm três degraus nomeados no código como `outer`, `inner` e `core`.

| Rampa | Halo externo | Halo interno | Núcleo |
| --- | --- | --- | --- |
| Quente · fogo | `#C64D23` | `#FFAA49` | `#FFF1BD` |
| Quente · âmbar | `#C57536` | `#FFCE7A` | `#FFF5CF` |
| Fria · violeta | `#6856C3` | `#AA93FA` | `#EBE3FF` |
| Fria · musgo | `#438761` | `#9DDEAC` | `#D9FFE2` |

O teste valida as cores dos marcos e de cada texel visível dos sprites gerados pelos dois módulos B1. Também rejeita literais de cor CSS e RGB empacotado fora da declaração da paleta nesses módulos. Os tons entre marcos vêm da interpolação. A arte de cenário, os sprites de objetos, a névoa, o traçado, a tela inicial e os efeitos de batalha ficam fora desse escopo. O bloco do compositor original tem seu SHA-256 comparado ao do estado anterior, incluindo as cores antigas.

## Custo por quadro

Instrumentei o `drawImage` dos contextos Canvas simulados em Node e executei o compositor real com os mapas do jogo. Para a tela de 390×844, a câmera aproximada usa 195×422 px de mundo. Cada buffer ficou com **99×213** texels na qualidade normal ou **50×107** na baixa, redução de cerca de 75% entre os dois modos. Os totais abaixo contam os carimbos de sombra e brilho, seguidos dos blits para a cena.

| Cena amostrada | Normal | Baixa |
| --- | --- | --- |
| Pedraverde à noite, câmera sobre a vila | 12 + 11 + 2 | 6 + 1 + 2 |
| Cripta, câmera no centro | 16 + 15 + 2 | 6 + 1 + 2 |
| Minas de Brasa, pátio das forjas | 10 + 9 + 2 | 6 + 5 + 2 |
| Coração da Mina | 7 + 6 + 2 | 6 + 5 + 2 |
| Costa, perto do Farol Partido no entardecer | 1 + 0 + 1 | 1 + 0 + 1 |

O teto conservador é de 32 carimbos e dois blits no modo normal, ou 12 carimbos e dois blits na baixa. Há até duas limpezas e um preenchimento dos buffers. A Cripta soma um blit para a camada de objetos. A seleção visita só o catálogo do mapa atual, com até 63 fontes fixas na Cripta, e mantém os candidatos num vetor de 16 posições reutilizado. Os 38 sprites pré-renderizados somam 24.710 texels. Para esse retrato, sprites, camada de objetos da Cripta e os dois buffers normais somam cerca de 861 KiB brutos em RGBA, além do overhead dos objetos Canvas. O quadro reutiliza listas, máscaras e cores. As superfícies de trabalho só mudam de tamanho quando a geometria da vista ou a escala de qualidade exige.

A instrumentação mede chamadas e dimensões. Ela não mede tempo de rasterização ou FPS de um celular. O medidor de FPS em Ajustes já exibe o tempo de **luz**, que inclui também a névoa de profundidade e as partículas sob a luz.

## Divergências do código e limites da entrega

- O hash visual legado produz valores abaixo de 0,5. As regras antigas pedem valores a partir de 0,62 nas tochas e acima de 0,9 nas velas, por isso as duas listas estavam vazias. A B1 normaliza o hash só na Cripta e gera 10 tochas e 50 velas com posições determinísticas. A arte dessas fontes é uma camada própria da B1.
- Os tiles `F`, `o` e `P` são fornalhas, escória e portais de saída. O mapa de exploração da Costa tem o Farol Partido, mas nenhuma fonte de luz própria nele. A Costa recebeu a tintura marítima e a luz de leitura do herói, sem projetar as luzes de Pedraverde sobre o mapa costeiro.
- A trilha cobre iluminação de exploração em Canvas 2D. WebGL, iluminação de batalha, regras de jogo, diálogos, RNG e formato de save ficaram fora do trabalho.

## Comparação A/B no celular

1. Abra a mesma cena em retrato. Ative **Traçado dourado da missão**, abra **Menu → Ajustes** e alterne **Luz aprimorada**. Feche o menu entre as duas capturas e evite dar passos para conservar o mesmo horário.
2. Em **Pedraverde à noite**, compare a forja, as janelas e a trilha sobre a estrada. Na **Cripta**, procure as tochas nas paredes, os limites pontilhados das bandas e a leitura do caminho perto do herói.
3. Nas **Minas**, compare uma fornalha, uma escória e um portal na mesma tela. Na **Costa ao entardecer**, observe a pedra molhada e a água, e confira o losango do objetivo no minimapa.
4. Ligue **Reduzir Movimento**, **Reduzir Flashes** e depois **Qualidade visual baixa** em Ajustes. Observe a luz estabilizar, o brilho ficar mais discreto e as bandas ficarem maiores. Reabra o jogo para conferir que a escolha A/B persistiu.

## Verificação local

`npm test` e `node build.js` passaram. A execução individual dos testes Node confirmou 27 casos aprovados. Os cinco smokes Playwright e o workflow foram preservados. A tentativa de iniciar o Chromium disponível no ambiente parou na exigência de política de inicialização do navegador. A execução dos smokes fica para o CI, e a verificação visual em aparelho físico continua pendente.
