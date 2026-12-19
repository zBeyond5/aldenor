# Pipeline de arte — Pedraverde B/C (fases 4–6+14)

Linha de produção de assets licenciados + originais, determinística e
testável. Autoridade visual: `ART_DIRECTION.md` + `assets/palettes/`
(grade lógica 16, luz do noroeste, paleta fechada, âncora no pé).
Veredito máximo **PARTIAL** até o playtest do Christyan no aparelho.

## Variantes

- **B (profissional):** subconjunto do Ninja Adventure (Pixel-Boy & AAA,
  CC0) recortado e recolorido para a paleta Aldenor →
  `assets/atlases/pedraverde-pro.png` + `.json` (45 frames: 40 licenciados + 5 originais essenciais).
- **C (híbrida):** B adaptado + assets originais da bancada Pillow
  (casas, barraca, vegetação, props, terreno, água) →
  `assets/atlases/pedraverde-hybrid.png` + `.json` (72 frames).

## Contrato do atlas

Frames nomeados `{x, y, w, h, anchor: [0.5, 1], layer, biome}`; tiles de
16×16, objetos multi-tile na mesma grade; camadas `ground`, `decor`,
`object`, `actor`, `overhead`; pegada ≠ desenho (telhado/copa transbordam
ao norte, colisão mora nos tiles da base, campo `collision` do
manifesto). Padding 2px com 1px de extrusão anti-bleeding; escala inteira
e nearest no renderer. Manifesto completo (id, autor, origem, URL,
licença, hash, resolução, paleta, bioma, dimensões, âncora, camada,
colisão, animação, transformações, aprovação, restrições) em
`assets/manifests/assets.json`; procedência em `LICENSES.md`.

## Scripts (executáveis, Python + Pillow)

| Script | Papel |
|---|---|
| `import.py` | Baixa o zip do repo oficial, confere sha256, extrai só os 8 arquivos-fonte para `~/.cache/aldenor-art/`, verifica CC0 na página primária. Pack inteiro nunca entra no repo. |
| `process.py` | Recorte + recolor determinístico (família de matiz → rampa) + alpha binário + pad 16; desenha os originais de `originals.py`. Cache por hash de especificação+código em `assets/manifests/build-cache.json`. `--offline` reusa os sprites B commitados. |
| `atlas.py` | Packing shelf determinístico (largura de menor área), extrusão, JSON de frames e manifesto. |
| `catalog.py` | `assets/catalog/`: HTML autocontido, folha de contato, cenas B/C (+ recorte 390), `rejections.md`. |
| `validate.py` | Gate binário: esquema, limites/sobreposição, âncora/camada, hash, semitransparência, paleta fechada, duplicata, costura seamless, orçamento, higiene de licença. |
| `benchmark.py` | Build offline cronometrado, decode, crop/paste e validação → `assets/catalog/benchmark.json`. |
| `build.py` | Orquestra import → process → atlas → catálogo → validate (`--offline`, `--benchmark`). |

```bash
python3 tools/art/build.py              # completo (importa se preciso)
python3 tools/art/build.py --offline    # sem rede, byte a byte
python3 tools/art/validate.py
node --test tests/art-pipeline.test.js
```

## Regras que o gate cobra

Cor fora da paleta Pedraverde+mestra é defeito; alpha só 0/255; tile
seamless sem costura visível; duplicata exata reprova; atlas ≤ 400 KB
por bioma (relatório 04, B5); nenhum zip/pack dentro de `assets/`;
item sem linha no manifesto e no `LICENSES.md` não entra. Rejeições
internas registradas em `assets/catalog/rejections.md`.
