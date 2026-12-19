#!/usr/bin/env python3
"""Frente H — pranchas a partir das capturas reais + atlas Signature.

Gera comparativo-bcs.png (B/C/Signature, mesmo ponto, com HUD),
zoom-elementos.png (recortes das capturas Signature) e
catalogo-signature.png (todos os frames do atlas, com rótulo).
Uso: python3 audit/art-pipeline-2/frente-h-pranchas.py
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
BG = (32, 27, 20, 255)
IVORY = (233, 217, 182, 255)
BRONZE = (176, 141, 87, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def labeled(panels, cols, title, subtitle, cell_label_h=34):
    """panels: [(label, Image)] em grade, título no topo."""
    pw = max(p.width for _, p in panels)
    ph = max(p.height for _, p in panels)
    rows = (len(panels) + cols - 1) // cols
    W = cols * pw + (cols + 1) * 12
    H = 92 + rows * (ph + cell_label_h + 12) + 12
    out = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(out)
    d.text((16, 14), title, font=font(30, True), fill=IVORY)
    d.text((16, 54), subtitle, font=font(19), fill=BRONZE)
    for i, (label, img) in enumerate(panels):
        cx = 12 + (i % cols) * (pw + 12)
        cy = 92 + (i // cols) * (ph + cell_label_h + 12)
        d.text((cx + 2, cy + 4), label, font=font(21, True), fill=IVORY)
        out.alpha_composite(img, (cx + (pw - img.width) // 2,
                                  cy + cell_label_h))
    return out


def comparativo():
    panels = []
    for label, file in [
            ("B · pro (?art=pro)", "frente-h-b-centro-dia-hud.png"),
            ("C · hybrid (?art=hybrid)", "frente-h-c-centro-dia-hud.png"),
            ("Signature 2.0 (?art=signature)",
             "frente-h-signature-centro-dia-hud.png")]:
        panels.append((label, Image.open(HERE / file).convert("RGBA")))
    out = labeled(panels, 3,
                  "Pedraverde — B × C × Signature (captura real 390×844)",
                  "Mesmo ponto (10,16), dia, com HUD, reduced-motion. "
                  "Padrão continua baseline; veredito PARTIAL até playtest.")
    out.save(HERE / "comparativo-bcs.png")
    print("comparativo-bcs.png", out.size)


def zoom():
    crops = [
        ("Casas Lia/Eldrin + poço", "signature-dia.png",
         (0, 250, 390, 500)),
        ("Barraca + forja + memorial", "frente-h-signature-forja-dia.png",
         (0, 170, 390, 450)),
        ("Mausoléu + lago + placa", "frente-h-signature-mausoleu-dia.png",
         (90, 150, 390, 500)),
        ("Fortaleza + caminho + floresta", "frente-h-signature-floresta-dia.png",
         (0, 80, 390, 430)),
        ("Spawn: cerca, horta, lanterna", "frente-h-signature-spawn-dia.png",
         (0, 230, 390, 560)),
        ("Forja à noite: brasa + lanternas", "frente-h-signature-forja-noite.png",
         (0, 170, 390, 450)),
    ]
    panels = []
    for label, file, box in crops:
        img = Image.open(HERE / file).convert("RGBA").crop(box)
        panels.append((label, img))
    out = labeled(panels, 2,
                  "Signature — zoom de elementos",
                  "Recortes de captura real 390×844 sem HUD, dia/noite.")
    out.save(HERE / "zoom-elementos.png")
    print("zoom-elementos.png", out.size)


def catalogo():
    doc = json.loads((REPO / "assets/atlases/"
                      "pedraverde-signature.json").read_text("utf-8"))
    atlas = Image.open(REPO / "assets/atlases/"
                       "pedraverde-signature.png").convert("RGBA")
    groups = [
        ("Construções (frente D)", ["house-lia", "house-eldrin",
         "forge-borin", "market-stall", "memorial", "mausoleum",
         "anvil", "smoke-0", "smoke-1"]),
        ("Árvores e vegetação (frente E)", ["tree-oak-01", "tree-oak-02",
         "tree-round-01", "tree-pine-01", "bush-01", "bush-02",
         "bush-berry-01", "bush-flower-01", "grass-tuft-01",
         "grass-tuft-02", "flowers-01", "flowers-02", "mushrooms-01"]),
        ("Chão autotile (frente E)", ["grass-01", "grass-02", "grass-03",
         "grass-04", "grass-dark-01", "path-01", "path-02", "path-edge-n",
         "path-edge-s", "path-edge-w", "path-edge-e", "path-corner-nw",
         "path-corner-ne", "path-corner-sw", "path-corner-se", "cobble-01",
         "water-01", "water-02", "water-edge-n", "water-edge-s",
         "water-edge-w", "water-edge-e", "water-corner-nw",
         "water-corner-se"]),
        ("Objetos e props (frentes E/F)", ["rock-01", "rock-big-01",
         "stones-01", "fence-h-01", "fence-v-01", "fence-post-01",
         "stump-01", "log-01", "signpost-01", "lantern-post", "barrel",
         "fence-h", "firewood", "signpost", "grain-sack"]),
        ("Compatíveis B/C", ["well-original", "crate-01"]),
    ]
    cell_w, cell_h, cols = 168, 150, 7
    total_rows = 0
    layout = []
    for title, names in groups:
        rows = (len(names) + cols - 1) // cols
        layout.append((title, names, rows))
        total_rows += rows
    W = cols * cell_w + 24
    H = 92 + sum(40 + rows * cell_h for _, _, rows in layout) + 16
    out = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(out)
    d.text((16, 14), "Catálogo Signature — atlas pedraverde-signature "
           f"({len(doc['frames'])} frames)", font=font(30, True), fill=IVORY)
    d.text((16, 54), "Material B Ninja Adventure CC0 + forma autoral "
           "(frentes D/E/F). Âncora [0.5, 1], grade 16, luz NW.",
           font=font(19), fill=BRONZE)
    y = 92
    seen = set()
    for title, names, rows in layout:
        d.text((16, y + 6), title, font=font(22, True), fill=BRONZE)
        y += 40
        for i, name in enumerate(names):
            frame_id = next(c for c in (f"pedraverde/signature/{name}",
                                        f"pedraverde/{name}", name)
                            if c in doc["frames"])
            f = doc["frames"][frame_id]
            seen.add(frame_id)
            img = atlas.crop((f["x"], f["y"], f["x"] + f["w"],
                              f["y"] + f["h"]))
            scale = max(1, min(140 // img.width, 112 // img.height))
            scaled = img.resize((img.width * scale, img.height * scale),
                                Image.NEAREST)
            cx = 12 + (i % cols) * cell_w
            cy = y + (i // cols) * cell_h
            d.rectangle([cx + 4, cy + 4, cx + cell_w - 8, cy + 116],
                        fill=(66, 81, 44, 255))
            out.alpha_composite(
                scaled, (cx + (cell_w - scaled.width) // 2,
                         cy + 112 - scaled.height))
            d.text((cx + 6, cy + 120), name[:24], font=font(16), fill=IVORY)
            d.text((cx + 6, cy + 136),
                   f"{img.width}×{img.height} {f['layer']}",
                   font=font(13), fill=BRONZE)
        y += rows * cell_h
    missing = set(doc["frames"]) - seen
    assert not missing, f"frames fora do catalogo: {missing}"
    out.save(HERE / "catalogo-signature.png")
    print("catalogo-signature.png", out.size)


if __name__ == "__main__":
    comparativo()
    zoom()
    catalogo()
