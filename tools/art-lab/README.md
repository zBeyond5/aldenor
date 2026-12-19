# Laboratório de Arte do Aldenor (fase 13)

Bancada **isolada** de inspeção de assets: HTML/JS/CSS puros, sem build,
sem entrar no jogo e sem ser referenciada por `src/` ou `build.js`.
Serve para olhar um asset de verdade antes de ele entrar no jogo —
zoom, animação, paleta, tile, horário, colisão, âncora e desempenho.

## Rodar

```sh
node tools/art-lab/serve.mjs          # http://localhost:4173/tools/art-lab/
node tools/art-lab/generate-catalog.mjs   # regenera catalog.json do manifesto
```

O servidor serve a raiz do repo (somente leitura) para que
`../../assets/...` e o comparador `../../dist/index.html?art=...`
resolvam. Abrir o `index.html` via `file://` mostra só a amostra
embutida (fetch de manifesto/atlas exige http).

## De onde vem o catálogo

Nesta ordem, ao abrir e ao clicar em **Recarregar manifesto**:

1. `assets/manifests/assets.json` ao vivo, quando existir;
2. `tools/art-lab/catalog.json` gerado (se não for fallback);
3. amostra embutida (sprites 16×16 por mapa de pixels, só da bancada).

Também dá para **importar** um manifesto JSON ou uma imagem solta
(botão ou arrastar para o palco) sem tocar em arquivo nenhum.

### Formato do manifesto aceito

Lista pura, `{ "assets": [...] }` (também `entries`/`items`/`files`)
ou mapa `id -> asset`. Por asset, todos os campos são opcionais além
de um caminho/nome reconhecível:

```json
{
  "assets": [{
    "id": "kael-andar", "name": "Kael andando", "type": "sprite",
    "path": "assets/sprites/kael.png",
    "frameWidth": 16, "frameHeight": 16, "cols": 4,
    "animations": { "andar": { "frames": [0, 1, 2, 3], "fps": 8 } },
    "palette": ["#3f6b4f", "#b08d57"],
    "anchor": { "x": 0.5, "y": 1 },
    "collision": { "x": 0.31, "y": 0.62, "w": 0.38, "h": 0.38 },
    "biome": "pedraverde", "variant": "pro",
    "atlas": "assets/atlases/kael.json",
    "tags": ["personagem"]
  }]
}
```

Caminhos: `assets/...` é relativo à raiz do repo; `sprites/x.png`
vira `assets/sprites/x.png`; `../sprites/x.png` é relativo a
`assets/manifests/`. Âncora/colisão aceitam fração (0..1) ou pixels
(quando `width`/`height` estão declarados). Atlas aceita JSON estilo
TexturePacker (`frames: { nome: { frame: {x,y,w,h} } }`) ou lista de
retângulos; os frames são listados e desenhados sobre a folha.

## O que a bancada mostra

- **Catálogo** com busca e filtros (tipo/bioma/variante), miniaturas,
  JSON bruto da entrada e frames do atlas.
- **Cena**: sprite sobre chão de tiles, sombra, luz quente, tintura do
  horário (slider 0–24h + presets dia/entardecer/noite/Lua Sangrenta),
  clima (chuva/neblina/vagalumes) e fundos (céu/xadrez/carvão/marfim).
- **Folha/sheet**: imagem inteira com grade de frames, frame atual
  destacado e retângulos do atlas.
- **Tiles e transição**: repetição N×N, mistura com um segundo tile
  (fronteira com pena) e pontuação de costura das bordas opostas.
- **Animação**: seletor por nome do manifesto, play/pause, FPS,
  loop/vai-e-volta/uma-vez, scrub de frame, onion skin, corte da
  folha editável (largura/altura/colunas).
- **Overlays**: grid configurável, colisão hachurada e âncora com
  linha de chão — editáveis em % sem alterar o asset.
- **Interação**: arrastar desloca, roda dá zoom, hover inspeciona o
  pixel (coordenada + cor), clique fixa um ponto, espaço toca/pausa,
  ←/→ anda frame a frame.
- **Zoom/escala/qualidade**: 0,25×–16×, ajustar, 1:1, escala inteira,
  pixel nítido × suave (DPR).
- **Desempenho**: FPS, frame médio, p95, gráfico de frame time com
  linha de 16,7 ms e modo estresse (240 cópias do sprite).
- **Paleta**: declarada no manifesto ou extraída dos pixels do frame;
  clique copia o hex.
- **Comparar A/B/C**: três iframes + links diretos com
  `?art=baseline|pro|hybrid` sobre uma URL base editável (padrão:
  `../../dist/index.html`; troque pela URL do staging se quiser).

## Arquivos

| Arquivo | Papel |
|---|---|
| `index.html` / `art-lab.css` | estrutura e visual (carvão/bronze/marfim) |
| `art-lab.js` | funções puras testáveis + interface (só roda no navegador) |
| `generate-catalog.mjs` | manifesto → `catalog.json` (fallback: amostra) |
| `catalog.json` | catálogo gerado do manifesto real (72 assets); fallback só sem manifesto |
| `serve.mjs` | servidor estático local da raiz do repo |
| `../../tests/art-lab.test.js` | testes das funções puras, do gerador, do servidor e do isolamento |
