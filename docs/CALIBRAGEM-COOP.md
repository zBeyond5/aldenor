# Calibragem cooperativa — Missão 05

Método: motor real (`core/coop-combat.js`) via simulação em
`tests/coop-combat.test.js`, fixture declarada Harpia Rainha nível 6,
12 seeds por combinação, vitória só por desfecho autoritativo `won`
(derrota/fuga/timeout classificados à parte). Reproduzir:
`node --test --test-name-pattern="simulações" tests/coop-combat.test.js`

| Combinação | Vitórias | Rodadas médias |
|---|---:|---:|
| cavaleiro+cavaleiro | 12/12 | 6,2 |
| cavaleiro+patrulheiro | 12/12 | 7,7 |
| cavaleiro+mago | 12/12 | 6,0 |
| cavaleiro+ladino | 12/12 | 6,3 |
| cavaleiro+clérigo | 12/12 | 7,0 |
| patrulheiro+patrulheiro | 12/12 | 11,0 |
| patrulheiro+mago | 12/12 | 7,0 |
| patrulheiro+ladino | 12/12 | 7,1 |
| patrulheiro+clérigo | 12/12 | 8,3 |
| mago+mago | 12/12 | 6,0 |
| mago+ladino | 12/12 | 6,0 |
| mago+clérigo | 12/12 | 6,4 |
| ladino+ladino | 12/12 | 6,0 |
| ladino+clérigo | 12/12 | 6,4 |
| clérigo+clérigo | 12/12 | 7,3 |

Decisões: nenhuma alteração de parâmetro coop nesta missão — todas as
combinações vencem, sem Clérigo é viável, e a única lentidão
(patrulheiro+patrulheiro, ciclo recuar/atirar) é identidade da classe,
não inviabilidade. Igualar artificialmente apagaria estratégia própria.
Reavaliar após playtest humano da dupla; simulação não julga diversão.
Parâmetros atuais: HP comum ×1,6, chefe ×1,5, proteger ×0,65,
sincronia máx. 5, Golpe em Dupla custa 3, resgate 30%/50%, fuga 60%.
