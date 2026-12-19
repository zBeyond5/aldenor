# 10 — B Pro melhorada (base aprovada, 2026-12-18)

Decisão de Christyan após A/B/C e Signature: **o melhor continua o
B Pro**; melhorar por cima dele, sem trocar o padrão sem ele.
Implementação em `src/game/10b-art-assets.js` (só `?art=pro`) +
props em `12-cenario-e-personagens.js`. Atlas B intacto.

## Pesquisa aplicada (fontes consultadas nesta etapa)
- Uma câmera, uma luz, uma densidade de pixel; 3/4 top-down com
  Y-sort pelo pé e camadas separadas (síntese Slynyrd/Saint11 via
  funnelslayer.com/skills/s/leduardo99/game-asset-skills/environments-and-tiles).
- Variantes de tile mudam só o centro (bordas 1–2px intactas p/
  emenda); transições com borda orgânica e rim/shadow pela luz NW
  (pixeli.pebbly.space/knowledge/rules/66-tiles-and-autotiling).
- Sombra de contato em camada própria sob todos os objetos; sombra
  projetada cai para longe da luz, uma direção por mapa
  (gridwright.store/blog/pixel-art-shadows-props-buildings).
- Composição: um foco, três planos, perspectiva atmosférica e
  cluster menor com a distância (pixeli rules/91-composition-and-scenes).
- Parâmetros medidos do B em `08-bpro-parametros.md`: cluster e
  contorno do B, luz NW e semântica medieval por cima.

## O que mudou sobre o B (Pedraverde)
- Casas: parede sul de enxaimel (reboco+vigas), tinta de telhado por
  casa (Lia vermelho, Eldrin roxo — cores históricas), fundação de
  pedra, batente/soleira, janelas com caixilho acesas do entardecer
  à Lua, chaminé de pedra com fumaça, estandarte, floreiras/hera
  (Lia), lanterna de ferro (Eldrin), placa e brasa na barraca/forja.
- Profundidade: sombra projetada direcional por horário (dia SE,
  entardecer longa, noite/Lua NW), contato existente, primeiro plano
  de tufos escuros nos cantos, luz NW/sombra SE e acento raro nas
  copas B, Y-sort e caches estáticos reaproveitados.
- Terreno: detalhe em cluster só no centro do tile (mancha de valor,
  lâminas, pedrinhas e desgaste no caminho, rachadura na pedra),
  tufo invadindo a borda do caminho (transição orgânica).
- Decor/props: cerca/rocha/arbusto/tronco/junco/cogumelo agora usam
  frames do próprio atlas pro (antes fallback por código); props
  narrativos caixa/pote/barril nos lugares de uso, sem colisão nova.
- VFX ambiente com ciclo spawn→reação→fim: pólen (dia), motes âmbar
  (entardecer), vaga-lumes (noite), brasas carmesim (Lua), fumaça de
  chaminé subindo/dissolvendo, faíscas da forja, brilho de janela.
  Teto por qualidade; reduce-motion apaga partícula, não a luz.

## Rejeições internas (olhando captura)
1ª passada: chaminé flutuando, detalhe de chão tímido, casas ainda
idênticas → enxaimel + tinta por casa + chaminé assentada.
Primeiro plano lia cerca → altura/alpha reduzidos.
Limites: copa B continua blob (massa aprovada, não redesenhada);
telhado gambrel segue dominante; aparelho real não provado.
Veredito máximo PARTIAL até playtest de Christyan.
