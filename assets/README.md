# assets/ — biblioteca de arte do Aldenor

- `atlases/` — `pedraverde-pro` (B: Ninja Adventure CC0 recortado e
  recolorido) e `pedraverde-hybrid` (C: B + originais da bancada),
  PNG + JSON de frames `{x, y, w, h, anchor: [0.5, 1], layer, biome}`,
  tiles 16, objetos multi-tile.
- `manifests/assets.json` — procedência completa por asset (autor,
  origem, URL, licença, hash, resolução, paleta, bioma, dimensões,
  âncora, camada, colisão, animação, transformações, aprovação,
  restrições). `process-report.json` e `build-cache.json` são do build.
- `sprites/pro|hybrid/` — frames individuais derivados (fonte do atlas;
  o pack de origem nunca entra no repo).
- `catalog/` — HTML visual, folha de contato, cenas B/C, rejeições e
  benchmark.
- `palettes/` — rampas fechadas (dono: direção de arte; este pipeline
  só lê).

Pipeline e contrato: `tools/art/README.md`. Licenças: `LICENSES.md`.
Regenerar: `python3 tools/art/build.py --offline`.
