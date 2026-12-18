# Referências e método visual

Regra-mãe: **internet é só referência**. Assets do jogo são próprios,
desenhados por código no Canvas 2D. Referência entra como método,
paleta, timing ou proporção — nunca como arquivo importado, salvo
aprovação explícita do Christyan para aquele item.

## Ferramentas de referência aprovadas por ele

- **PixelGridMaker / pixelfx** — https://pixelgridmaker.com/pixel-art-vfx-generator
  Motor procedural MIT (patch-gg/pixelfx, 244 efeitos em 21
  categorias). Ponto de partida de todo efeito novo: escolher
  categoria, rampa de cor, seed e timing lá; exportar GIF/sheet só
  como referência visual em escala de celular; o efeito que entra no
  jogo é reimplementado por código no sistema de partículas do
  Aldenor, na identidade soft e respeitando reduzir movimento e
  reduzir flashes. Registrar a receita (efeito, rampa, seed, timing)
  junto da implementação. Exemplo trabalhado: os 20 efeitos da Lua
  Sangrenta, implementados por código em 2026-12-17.
- **SpriteJuice Studio** — https://garygu.itch.io/spritejuice-studio
  Receitas procedurais de juice sobre sprite estático (respiração,
  hit flash/shake, loot float na demo gratuita; squash, dash com
  afterimage, investida, pisão de boss, dissolve, aura de carga na
  edição Pro paga — comprar só com aprovação dele). São transforms
  de corpo inteiro: entram como juice **por cima** da animação
  articulada, nunca no lugar dela — movimento só de corpo inteiro lê
  como balanço e já foi reprovado duas vezes em playtest. Prototipar
  timing/amplitude pela receita e implementar por código, âncora nos
  pés, respeitando reduzir movimento/flashes.
- **gamedev (skill)** — adotada em 2026-12-17 a partir do anúncio da
  skill gamedev do Muse Code 1.5.0; cópia em `skills/gamedev/`.

## Pipeline de frontend (DEC-015, adotado em 2026-12-14)

Fluxo oficial para mudança visual DEEP/MISSION; tarefa FAST ignora.
Seis etapas, cada uma fechando uma classe de falha já paga com
retrabalho:

1. **Referência fundamentada** — pesquisar antes (técnica visual,
   repositórios, documentação primária); registrar o que será
   adaptado, o que será rejeitado e por quê.
2. **Direção comparada** — mudança visual grande gera 2–4
   alternativas reais em escala de celular; a crítica escolhe antes
   de aplicar ao resto. Checklist de identidade: carvão/bronze
   envelhecido/marfim, gameplay dominante, HUD compacto, sem cartões
   de aplicativo, texto enxuto, botões padronizados.
3. **Técnica** — texto nítido em camada na resolução do aparelho
   (DPR limitado a 2) sobre sprites pixelados; painéis 9-slice via
   `border-image`; borda pixel via box-shadow; juice padrão com
   preparação antes do impacto; estado de UI visível em toda
   superfície (exploração, menu, loja, diálogo, batalha).
4. **Implementação** — branch isolada, Canvas 2D, arte por código,
   nenhum framework/asset externo sem decisão dele.
5. **Verificação visual obrigatória** — zoom/folha de contato para
   arte, captura 390×844 para layout, todos os estados e superfícies,
   defeitos corrigidos na mesma entrega. Teste verde não é qualidade
   visual; o playtest dele é o critério.
6. **Publicação e registro** — conferir árvore remota e CI antes de
   declarar publicado; registrar decisão e aprendizado (Notion +
   ESTADO-ATUAL).

## Direção visual fechada (não reabrir sem ele)

- 16-bit mantido: sprites/tiles 16×16, mundo lógico 480×320. O
  protótipo 32-bit comparativo foi visto e rejeitado em 2026-12-17;
  melhoria visual é dentro do 16×16 (variação/densidade de tiles,
  rampas mais ricas, sombra de contato, cenário menos repetido).
- Tudo mais soft e menos agressivo: harmonia com a cena, poucos
  elementos por tela, bordas e sombras discretas.
- Arte nova nasce dos modelos reais do jogo (escala, anatomia,
  sistema de desenho do código). Detalhe que não se reproduz no jogo
  ou não lê equipado é rejeitado; simplificação abaixo do modelo
  real também.
- Movimento diferente por personagem — gesto, amplitude e cadência
  próprios, não só fase diferente do mesmo gesto — e condizente com
  a anatomia. Boss tem presença e poder; efeito é energia com
  profundidade, não chama nem contorno chapado.
- Equipamento visível com rosto livre, arma afastada do corpo e
  empunhada; aura neon esfumaçada só em Lendário/Mítico.

## Referências de método (histórico verificado)

RPGUI e NES.css (técnica de componentes/borda, não importar),
puxel e Platformer (taxonomia/arquitetura), kits JRPG pagos só como
conceito nine-slice, MDN para canvas/DPR/`border-image`, criadores
de devlog para juice e UI. Pixelcore só como método adaptado ao
Canvas 2D, sem trocar o renderizador. Detalhe e licenças no
documento original do pipeline, resumido acima.
