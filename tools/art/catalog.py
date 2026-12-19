#!/usr/bin/env python3
"""Fase 6/14: catalogo visual (HTML + folha de contato + cenas B/C).

Gera assets/catalog/index.html (autocontido, sem rede), contact-sheet.png
(todos os frames com rotulo, zoom inteiro), scene-pro.png e
scene-hybrid.png (mockup de Pedraverde montado so com frames do atlas,
ancora no pe e ordenacao por base) e rejections.md (rejeicao interna).
"""
from __future__ import annotations

import argparse
import html
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import REPO, TILE, load_palette, save_png
from PIL import Image, ImageDraw

REJECTIONS = """# Rejeicoes internas — Pedraverde B/C (fases 4-6+14)

Quem rejeita e o pipeline, nao o Christyan (ART_DIRECTION.md). Veredito
maximo PARTIAL ate o playtest no aparelho.

## Do pack Ninja Adventure (CC0) — nao entrou
- Personagens ninja/samurai e monstros tematicos: a leitura "ninja"
  sobrevive ao recolor; Pedraverde e vila medieval, nao dojo.
- Casa em ruina abandonada, estatua de sapo, estante/livros de interior,
  coracao de UI, armas: fora do escopo da vila ou de outro sistema.
- Blocos de chao neve/gelo/lava/areia saturada: bioma errado.
- Particulas rosa, fontes, musicas, SFX, projeto Godot: fora do subconjunto.
- O pack inteiro nunca entra no repo: so 8 arquivos-fonte no cache local
  e o subconjunto recortado/recolorido commitado.

## Da bancada original (C) — iteracoes rejeitadas
- v1: casas originais com telhado chapado e parede marfim vazia
  (pillow/flat); corrigido com vertente NW/SE, fileiras de telha,
  enxaimel, floreira e base de pedra.
- v1: copa original escura e speckled (blob); clareada para casar com
  as arvores B e speckle reduzido.
- v1: grama/caminho B claros demais (rampa no topo); fator de
  luminancia por hint ajustado (ground 0.92, path 0.88).
- v1: quantizacao deslocava cor ja valida da paleta; virou identidade
  para cor da paleta e mapeamento so para cor fora dela.
- v1: atlas hibrido 256x512 metade vazio; packing escolhe a largura
  deterministica de menor area (384x256).
- Fumaca de chamine como pedra tan: refeita em marfim; continua
  decorativa (overhead), nao substitui VFX com surgimento/fim no jogo.

## Validacao visual A/B/C (2026-12-18, capturas abc-*)
- house-thatch REJEITADA e removida: montanha de musgo verde com
  buracos, 64x96 sobre pegada 3x2. B usa house-barn recortada
  64x64 com hint architecture-clean (musgo -> telha quente),
  espelhada na segunda casa.
- flower-anim REJEITADA como decor de chao: flor de 16px virava
  quadrado branco; flor de chao so miuda/rara (flowers-original).
- well-round (donut top-down) e fallback generico de prop REJEITADOS
  no renderer: placa/jardim viravam circulos; originais essenciais
  (placa, flores, poco, barril, barraca) entraram tambem no atlas B.
- Arvore em todo tile T REJEITADA: parede de copas blob escondia
  heroi/caminho. Floresta de borda = ~42% arvores + sub-bosque +
  chao escuro; grande so no fundo; copa ao sul do heroi esmaece.
- Grama-original alternada e path-pale REJEITADAS no chao: xadrez e
  manchas claras. Base unica ponderada, caminho de terra unico.

## Pendente de olho humano
- Porco B le como animal de fazenda apos recolor; animacao e so idle
  de 2 frames, sem direcoes.
"""

# Cena: (id, tile_x, tile_y_da_base) — ancora [0.5,1] na base.
SCENE_PRO = [
    ("pedraverde/house-barn", 3, 6), ("pedraverde/house-barn", 15, 6),
    ("pedraverde/tree-big-01", 8, 5), ("pedraverde/tree-big-02", 20, 8),
    ("pedraverde/tree-small-01", 13, 8), ("pedraverde/pine-01", 1, 10),
    ("pedraverde/well-original", 10, 8), ("pedraverde/fence-wood-01", 5, 12),
    ("pedraverde/stump-big", 18, 12), ("pedraverde/rock-01", 13, 12),
    ("pedraverde/crate-01", 6, 7), ("pedraverde/pot-01", 7, 7),
    ("pedraverde/bush-01", 12, 6), ("pedraverde/bush-02", 17, 10),
    ("pedraverde/flowers-original", 9, 11), ("pedraverde/signpost-original", 14, 13),
    ("pedraverde/grass-clump-01", 4, 13), ("pedraverde/mushroom-01", 19, 6),
    ("pedraverde/pig-0", 12, 10),
]
SCENE_HYBRID_EXTRA = [
    ("pedraverde/house-original-01", 3, 6), ("pedraverde/house-original-02", 15, 6),
    ("pedraverde/market-stall", 9, 7), ("pedraverde/cart-original", 17, 11),
    ("pedraverde/lantern-0", 8, 9), ("pedraverde/lantern-1", 14, 9),
    ("pedraverde/signpost-original", 11, 12), ("pedraverde/barrel-original", 7, 8),
    ("pedraverde/crate-original", 13, 8), ("pedraverde/haystack-original", 16, 12),
    ("pedraverde/gate-original", 5, 14), ("pedraverde/fence-h-original", 7, 14),
    ("pedraverde/fence-h-original", 9, 14), ("pedraverde/tree-trunk-original", 2, 9),
    ("pedraverde/pine-original", 21, 7), ("pedraverde/well-original", 11, 10),
    ("pedraverde/flowers-original", 16, 13), ("pedraverde/bush-original", 2, 12),
    ("pedraverde/rock-original", 19, 9), ("pedraverde/stump-original", 6, 12),
]
SCENE_HYBRID_OVERHEAD = [
    ("pedraverde/tree-canopy-original", 2, 9),
    ("pedraverde/chimney-smoke-1", 4, 2),
]


def _load_frames(out_root: Path, entries: list[dict]) -> dict[str, Image.Image]:
    return {e["id"]: Image.open(out_root / e["sprite"]).convert("RGBA")
            for e in entries}


def compose_scene(frames: dict[str, Image.Image], variant: str,
                  cols: int = 24, rows: int = 16) -> Image.Image:
    scene = Image.new("RGBA", (cols * TILE, rows * TILE), (66, 81, 44, 255))
    grass = [frames[f"pedraverde/grass-0{i}"] for i in (1, 2, 3)]
    if variant == "hybrid":
        grass += [frames["pedraverde/grass-original-01"],
                  frames["pedraverde/grass-original-02"]]
    import hashlib
    for ty in range(rows):
        for tx in range(cols):
            # variante esparsa por hash: nada de xadrez regular
            pick = hashlib.sha256(f"cena:{tx}:{ty}".encode()).digest()[0]
            tile = grass[0] if pick < 170 else grass[1 + pick % (len(grass) - 1)]
            scene.alpha_composite(tile, (tx * TILE, ty * TILE))
    # caminho de terra em cruz com bordas autotile (B) / terra+cobble (C)
    for ty in range(rows):
        for tx in (10, 11):
            scene.alpha_composite(frames["pedraverde/dirt-01"], (tx * TILE, ty * TILE))
    for tx in range(cols):
        for ty in (9, 10):
            scene.alpha_composite(frames["pedraverde/dirt-01"], (tx * TILE, ty * TILE))
    for ty in range(rows):
        if ty not in (9, 10):
            scene.alpha_composite(frames["pedraverde/dirt-edge-w"], (9 * TILE, ty * TILE))
            scene.alpha_composite(frames["pedraverde/dirt-edge-e"], (12 * TILE, ty * TILE))
    if variant == "hybrid":
        for tx in range(18, 24):  # lago no canto SE com ponte
            for ty in range(13, 16):
                scene.alpha_composite(frames["pedraverde/water-0"], (tx * TILE, ty * TILE))
        for ty in range(13, 16):
            scene.alpha_composite(frames["pedraverde/bridge-plank-original"],
                                  (20 * TILE, ty * TILE))
        for tx in range(8, 14):   # praca de cobble
            for ty in range(7, 9):
                scene.alpha_composite(frames["pedraverde/cobble-original"],
                                      (tx * TILE, ty * TILE))
    placements = list(SCENE_PRO)
    overhead = []
    if variant == "hybrid":
        # C troca as casas B pelas originais e soma props proprios
        placements = [p for p in placements
                      if p[0] not in ("pedraverde/house-barn", "pedraverde/well-original",
                                      "pedraverde/fence-wood-01", "pedraverde/flowers-original",
                                      "pedraverde/signpost-original")]
        placements += SCENE_HYBRID_EXTRA
        overhead = SCENE_HYBRID_OVERHEAD
    for asset_id, tx, base_ty in sorted(placements, key=lambda p: p[2]):
        img = frames[asset_id]
        x = tx * TILE + TILE // 2 - img.width // 2
        y = (base_ty + 1) * TILE - img.height
        # sombra de contato SE (luz NW), elipse achatada na base
        shadow = Image.new("RGBA", scene.size, (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sd.ellipse([x + 3, (base_ty + 1) * TILE - 5,
                    x + img.width - 1, (base_ty + 1) * TILE - 1],
                   fill=(18, 16, 13, 90))
        scene.alpha_composite(shadow)
        scene.alpha_composite(img, (x, y))
    for asset_id, tx, base_ty in overhead:
        img = frames[asset_id]
        x = tx * TILE + TILE // 2 - img.width // 2
        y = (base_ty + 1) * TILE - img.height
        scene.alpha_composite(img, (x, y))
    return scene


def contact_sheet(frames: dict[str, Image.Image], entries: list[dict]) -> Image.Image:
    cell_w, cell_h, cols = 112, 104, 6
    rows = (len(entries) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h), (32, 27, 20, 255))
    d = ImageDraw.Draw(sheet)
    for i, e in enumerate(sorted(entries, key=lambda e: e["id"])):
        cx, cy = (i % cols) * cell_w, (i // cols) * cell_h
        img = frames[e["id"]]
        scale = max(1, min(4, 80 // max(img.width, img.height) or 1))
        scaled = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        sheet.alpha_composite(scaled, (cx + (cell_w - scaled.width) // 2,
                                       cy + 78 - scaled.height))
        label = e["id"].split("/", 1)[1]
        d.text((cx + 4, cy + 82), label[:24], fill=(233, 217, 182, 255))
        d.text((cx + 4, cy + 92), f"{img.width}x{img.height} {e['layer']}",
               fill=(176, 141, 87, 255))
    return sheet


def build_catalog(repo: Path = REPO, out_root: Path | None = None,
                  entries: list[dict] | None = None) -> Path:
    out_root = out_root or repo
    if entries is None:
        manifest = json.loads((out_root / "assets" / "manifests" /
                               "assets.json").read_text(encoding="utf-8"))
        entries = manifest["assets"]
    frames = _load_frames(out_root, entries)
    catalog_dir = out_root / "assets" / "catalog"
    catalog_dir.mkdir(parents=True, exist_ok=True)
    for variant in ("pro", "hybrid"):
        scene = compose_scene(frames, variant)
        save_png(scene.resize((scene.width * 2, scene.height * 2), Image.NEAREST),
                 catalog_dir / f"scene-{variant}.png")
        # largura de aparelho (390) em escala inteira a partir do recorte central
        crop = scene.crop((0, 0, 195, 256)).resize((390, 512), Image.NEAREST)
        save_png(crop, catalog_dir / f"scene-{variant}-390.png")
    save_png(contact_sheet(frames, entries), catalog_dir / "contact-sheet.png")
    (catalog_dir / "rejections.md").write_text(REJECTIONS, encoding="utf-8")
    pal = load_palette(repo)
    swatches = "".join(
        f'<span class="sw" style="background:{c}" title="{name} {c}"></span>'
        for name, ramp in pal["ramps"].items() for c in ramp)
    rows = []
    for e in sorted(entries, key=lambda e: e["id"]):
        collision = e["collision"]
        col = collision if isinstance(collision, str) else \
            f"{collision['type']} {collision.get('tiles', [])}"
        rows.append(
            f"<tr><td><img src=\"../{e['sprite'].removeprefix('assets/')}\" "
            f"alt=\"\"></td>"
            f"<td>{html.escape(e['id'])}<br><small>{html.escape(e['variant'])}</small></td>"
            f"<td>{e['dimensions']['w']}x{e['dimensions']['h']}<br>"
            f"<small>{e['dimensions']['tiles_w']}x{e['dimensions']['tiles_h']} tiles</small></td>"
            f"<td>{html.escape(e['layer'])}</td><td>{html.escape(str(col))}</td>"
            f"<td>{html.escape(e['license'])}<br><small>{html.escape(e['author'])}</small></td>"
            f"<td><code>{e['hash'][:12]}</code><br><small>{', '.join(e['atlases'])}</small></td></tr>")
    doc = f"""<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Aldenor — catalogo de assets Pedraverde B/C/Signature</title>
<style>
body{{background:#201b14;color:#e9d9b6;font-family:Georgia,serif;margin:2rem}}
h1,h2{{color:#d9b878}} img{{image-rendering:pixelated}}
table{{border-collapse:collapse;width:100%}} td,th{{border-bottom:1px solid #3a3022;padding:.35rem;text-align:left;vertical-align:middle}}
td img{{width:48px;height:48px;object-fit:contain;background:#42512c}}
.sw{{display:inline-block;width:22px;height:22px;margin:2px;border:1px solid #12100d}}
.scene{{width:768px;max-width:100%}} small{{color:#b08d57}} code{{color:#d9b878}}
</style></head><body>
<h1>Pedraverde — catalogo B (profissional CC0) / C (hibrida) / Signature 2.0</h1>
<p>Contrato: tiles 16, objetos multi-tile, ancora [0.5, 1], frames
{{x, y, w, h, anchor, layer, biome}} em <code>assets/atlases/pedraverde-*.json</code>;
procedencia completa em <code>assets/manifests/assets.json</code> e
<code>LICENSES.md</code>. Veredito PARTIAL ate o playtest.</p>
<h2>Paleta fechada ({html.escape(pal['_source'])})</h2><p>{swatches}</p>
<h2>Cena B — so subconjunto Ninja Adventure recolorido</h2>
<img class="scene" src="scene-pro.png" alt="Cena B">
<h2>Cena C — hibrida (B adaptado + originais da bancada)</h2>
<img class="scene" src="scene-hybrid.png" alt="Cena C">
<h2>Folha de contato (zoom inteiro, rotulo e camada)</h2>
<img src="contact-sheet.png" alt="Folha de contato" style="max-width:100%">
<h2>Assets ({len(entries)})</h2>
<table><tr><th></th><th>id</th><th>dimensoes</th><th>camada</th><th>colisao</th>
<th>licenca/autor</th><th>hash/atlas</th></tr>{''.join(rows)}</table>
<h2>Rejeicao interna</h2><p>Ver <a href="rejections.md">rejections.md</a>.</p>
</body></html>
"""
    (catalog_dir / "index.html").write_text(doc, encoding="utf-8")
    return catalog_dir / "index.html"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    args = ap.parse_args()
    path = build_catalog(REPO, args.out_root)
    print(f"catalogo: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
