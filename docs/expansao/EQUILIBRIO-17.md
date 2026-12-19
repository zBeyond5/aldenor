# Equilíbrio 17 — cinco solos e 15 duplas

Simulação com o resolvedor real (`tools/expansao/equilibrio.mjs`): 5 classes solo e 15 duplas (combinações sem ordem com repetição), equipamento comum e avançado, cenários comum (Harpia da Costa, nível 6), chefe da Maré (Harpia Rainha, nível 8), chefe da Brasa (Forjador Cego, nível 8) e Lua (Golem de Sangue, nível 8, fixture declarada com kit de classe). 20 sementes fixas por cenário; amostra de ordem invertida (5 sementes, equipamento comum, chefe da Maré). Política determinística: gasta MP com critério, defende golpe anunciado, explora a 2ª/3ª ativa, troca arco/adaga do Patrulheiro. Base = mesmas sementes/condições sem ramos/passivas. Simulação não substitui dupla em navegadores nem playtest.

## Agregado (média dos cenários)

| Grupo | Taxa novo | Taxa base | Turnos novo | Turnos base | HP final novo | HP final base | Inválidas | Travadas |
|---|---|---|---|---|---|---|---|---|
| solo | 1.000 | 1.000 | 7.85 | 5.77 | 48.3 | 49.4 | 0 | 0 |
| coop | 1.000 | 1.000 | 4.89 | 3.62 | 133.6 | 136.9 | 0 | 0 |

## Uso das ativas novas (proporção na matriz)

- solo: muralha 20 (0.3%), quebra_guarda 420 (6.6%), passo_recuado 420 (6.6%), marca_caca 380 (6.0%), cortina_fumaca 453 (7.1%), lamina_retorno 320 (5.0%), laco_gelo 320 (5.0%), descarga_arcana 240 (3.8%), elo_luz 240 (3.8%), selo_aurora 488 (7.7%)
- coop: muralha 18 (0.1%), quebra_guarda 2119 (9.0%), passo_recuado 1470 (6.3%), marca_caca 1709 (7.3%), cortina_fumaca 1854 (7.9%), lamina_retorno 1710 (7.3%), laco_gelo 1623 (6.9%), descarga_arcana 752 (3.2%), elo_luz 269 (1.1%), selo_aurora 1864 (7.9%)

## Solo contra a Harpia Rainha (equipamento comum)

| Classe | Taxa novo/base | Turnos novo/base | HP novo/base | MP final | Cura média |
|---|---|---|---|---|---|
| cavaleiro | 1/1 | 9.2/10.7 | 54.9/51.5 | 2.2 | 0 |
| patrulheiro | 1/1 | 12/5 | 49.4/46 | 2 | 0 |
| ladino | 1/1 | 11.6/7 | 21.1/31.4 | 3.7 | 3.3 |
| mago | 1/1 | 9/6 | 19.8/37.1 | 23 | 0 |
| clerigo | 1/1 | 17.4/9.5 | 44.1/41.5 | 3.8 | 36 |

## Anomalias investigadas (reproduzidas antes de qualquer ajuste)

1. **Patrulheiro base 0% e loop de recuar contra o Forjador** — causa na
   política da simulação, não no jogo: sem troca arco/adaga o kite fechado
   (r61) prende o arco engajado. Política corrigida para trocar de arma como
   o jogador real; loop desapareceu, inválidas zeraram.
2. **Muralha nunca usada na dupla / Laço e Elo raros** — limiares da política
   (HP baixo demais para disparar). Critérios de exploração ajustados;
   todas as 10 ativas têm uso > 0 solo e coop.
3. **Vitórias automáticas (100% em toda a matriz)** — já existem na base sem
   ramos/passivas nas mesmas condições (nível 8 + equipamento contra chefes
   do Cap. II). Não é efeito dos parâmetros novos; equilibrar o jogo antigo
   está fora do escopo e não foi feito. Registrado para decisão de Christyan
   (endgame fácil já era pendência conhecida).
4. **Novo mais lento que a base em turnos/HP para Ladino, Mago e Clérigo** —
   a política usa a ativa de setup sempre que sai da recarga, trocando tempo
   por janela; spam não é ótimo, o que indica que as ativas não dominam a
   assinatura. Nenhum parâmetro novo foi alterado: buffar para o spam vencer
   quebraria o desenho (custo de oportunidade é a regra).

## Conclusões

- Nenhuma trava, repetição infinita ou ação inválida; saída sem MP termina
  nas cinco classes; duplas sem curador viáveis; ordem invertida viável.
- Nenhuma escolha nunca usada após corrigir a política; nenhuma vitória
  automática atribuível às ativas novas.
- Falhas (quando existem) guardam seed e ações no agregado (`falhas`).
- Veredito PARTIAL: falta playtest e dupla em navegadores reais.

