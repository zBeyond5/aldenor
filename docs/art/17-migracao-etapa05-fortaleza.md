# 17 — Migração completa, etapa 5: Fortaleza Negra (?art=pro)

Base: Pedraverde B Pro melhorada (docs/art/10) + inventário da
validação 10 rodadas + etapas 1–4 (docs/art/13–16). Só apresentação
`?art=pro`; baseline, hybrid, signature e padrão preservados
(capturas baseline conferem: muro de tijolo, arena em faixas com
grade e Malachar simétrico do modelo intactos fora do pro).
Core/save/balance/coop intocados. Veredito máximo PARTIAL até
playtest de Christyan.

## Mapa (composição sobre o modelo, gate B)
A Fortaleza não é mapa próprio: é a faixa norte da vila (muro `C`,
portão `G`, pátio `.` em y≤2) + a arena do Malachar. No pro ela
caía no atlas de Pedraverde — muro virava faixa marrom de piso,
pátio virava grama e as bandeiras sumiam (capturas `-antes`).
- `artProFortalezaTile` fora do atlas, só nessa faixa: superfícies
  contínuas de basalto quente carvão/bronze/marfim, macro que
  atravessa tiles, profundidade só por sombra suave nas bordas
  reais e tom mínimo — sem junta de tijolo/quadriculação. Muro
  valor baixo × pátio valor médio, de relance; ameias no topo.
- Componentes do modelo preservados nos mesmos lugares e
  melhorados: **bandeiras vinho com emblema** (y=0, x%5===2, com
  dobra e ponta em V), **faixa de metal contínua com rebites**,
  ouro gasto, fuligem, **grades/correntes/cadeado losango/brasa
  do portão**, rachadura e brasa do pátio, cinza acumulada, osso
  raro. Tocheiros flanqueando o portão (suporte de ferro).

## Horários / Lua / VFX
- VFX no `drawTileAnim` (só pro): tocheiro com chama, halo que
  respira e faísca que sobe e apaga (~0,9s), brasa atrás das
  grades respirando, brasa do pátio pulsando, cinza derivando —
  cor pelo horário (manhã pálido, tarde âmbar, noite dourado, Lua
  carmesim). Reduce-motion/flash congela no estado médio.

## Arena própria (só ?art=pro, 4 horários)
Salão do dragão em basalto quente contínuo (sem faixas nem grade
de piso): portão em arco ao fundo com correntes e brasa, janelas
estreitas com o céu dos 4 horários e feixe contido, estandartes
inteiros dentro do quadro, pilares com capitel bronze, piso suave
com círculo bronze do modelo contido e fissura de brasa quebrada,
braseiros de bacia com tripé e chama viva (antes liam cruz).
Continuação inferior em retrato coerente (piso, anel, fissura
quebrada — sem linha-laser). Baseline: arena do modelo intacta.

## Malachar — presença sem borboleta (só ?art=pro)
O sprite do modelo é simétrico (asas roxas altas e iguais, corpo
pequeno no centro) e lia borboleta. Variante pro de bancada
(42×26, rejeições registradas abaixo): perfil 3/4 **plantado no
chão** (sem hover), cabeça baixa avançada para o herói com presas
e olho vermelho, chifres varridos para trás, asa principal varrida
para trás em membrana vinho escura, asa distante menor e escura,
cauda enrolada no piso, patas plantadas com garras, peito de
placas bronze contido. Articulação própria: asa bate devagar,
pescoço responde em oposição, patas/cauda não deslizam. VFX: bafo
de brasa contido na boca quando a intenção é pesada
(surgimento→deriva→fim). `DRAGON` do modelo intocado — baseline,
bestiário, diálogo e padrão preservados.

## Rejeições internas (captura integral 390×844, uma a uma)
Antes: muro marrom de atlas, pátio grama, bandeiras sumidas;
arena em faixas com grade, braseiros-cruz, estandartes cortados,
Malachar borboleta.
Bancada do dragão: 1ª passada chifres pontilhados, barriga dourada
dominando, garra da asa bloco marfim → chifres sólidos, placas
contidas; 2ª chifres viraram massa marfim → chifres finos
escalonados; garras em fileira liam dentes → garras espaçadas.
1ª passada em jogo: braseiro lia mesinha com vela, janelas altas
pálidas dominando, fissura inferior linha-laser laranja,
estandarte direito escondido atrás do pilar, pátio escuro colado
no muro, faixa de metal duplicada listrando o muro → bacia maior
com cama de brasa, janelas mais curtas e céu contido, fissura
quebrada em segmentos, estandarte para dentro, pátio um degrau
acima, faixa só na fileira do portão, ameias no topo.
Resíduos nomeados: pátio ainda lê laje plana (é uma fileira de
tiles — geometria do mapa, layout fora do escopo), ameias pouco
visíveis contra a floresta, herói cortado à esquerda da arena
(pré-existente), continuação inferior ainda vazia no meio
(perspectiva do retrato, como etapas 2–4), Lua no mapa depende da
tintura do sistema, trilha-guia dourada é do sistema.
Enviar ao Christyan: `arena-fortaleza-manha`,
`arena-fortaleza-lua`, `fortaleza-portao-manha`.

## Prova
12 capturas 390×844 DSF2 (portão × 4 horários + estrada
manhã/Lua + arena × 4 horários + 2 baseline) olhadas uma a uma,
zero erros de página, em
`~/workspace/aldenor-ui-audit/migracao-completa/capturas-etapa05/`
(antes em `capturas-etapa05-antes/`, 1ª passada em
`capturas-etapa05-p1/`). Suíte verde, typecheck core/server ok.
Sem staging/push. Notion pendente do integrador.
