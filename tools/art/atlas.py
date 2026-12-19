#!/usr/bin/env python3
"""Fase 6/14: atlas em grade com padding+extrusao e manifesto de assets.

Contrato: assets/atlases/pedraverde-pro.png+json (B),
pedraverde-hybrid.png+json (C = B adaptado + originais) e
pedraverde-signature.png+json (Signature 2.0: frentes D/E/F + B
compativeis necessarios). Frames nomeados
{x, y, w, h, anchor: [0.5, 1], layer, biome}; tiles de 16, objetos
multi-tile. Packing shelf deterministico (ordenado por altura e id),
padding 2px com 1px de extrusao de borda contra bleeding em escala
inteira/nearest. Manifesto completo em assets/manifests/assets.json.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (ANCHOR, BIOME, PALETTE_ID, REPO, TILE, png_bytes,
                    save_png, sha256_bytes, write_json)
from PIL import Image

PADDING = 2
EXTRUSION = 1
ATLAS_WIDTH = 256
VARIANTS = {"pro": "pedraverde-pro", "hybrid": "pedraverde-hybrid",
            "signature": "pedraverde-signature"}
# Compativeis B/C necessarios ao Signature: poco (sem equivalente nas
# frentes D/E/F; well-round B rejeitado) e caixa B junto a barraca.
SIGNATURE_EXTRA = {"pedraverde/well-original", "pedraverde/crate-01"}
# Originais sem equivalente licenciado legivel entram tambem no B:
# sem eles placa/jardim/poco caiam em fallback (circulos do piloto).
PRO_EXTRA_ORIGINALS = {
    "pedraverde/signpost-original", "pedraverde/flowers-original",
    "pedraverde/well-original", "pedraverde/barrel-original",
    "pedraverde/market-stall",
}


def pack(frames: list[tuple[str, Image.Image]], width: int | None = None):
    if width is None:
        # largura deterministica de menor area (altura potencia de dois)
        best = None
        for cand in (256, 320, 384, 448, 512):
            atlas, placed = pack(frames, cand)
            area = atlas.width * atlas.height
            if best is None or area < best[0]:
                best = (area, atlas, placed)
        return best[1], best[2]
    """Shelf packing deterministico. Retorna (atlas, {id: (x, y, w, h)})."""
    ordered = sorted(frames, key=lambda kv: (-kv[1].height, kv[0]))
    x = y = PADDING
    shelf_h = 0
    placed: dict[str, tuple[int, int, int, int]] = {}
    for name, img in ordered:
        w, h = img.size
        if x + w + PADDING > width:
            x = PADDING
            y += shelf_h + PADDING
            shelf_h = 0
        placed[name] = (x, y, w, h)
        x += w + PADDING
        shelf_h = max(shelf_h, h)
    height = y + shelf_h + PADDING
    height = 1 << (height - 1).bit_length()  # potencia de dois
    atlas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    by_id = dict(frames)
    for name, (fx, fy, w, h) in placed.items():
        img = by_id[name]
        # extrusao: replica a borda 1px ao redor (anti-bleeding)
        edge = img.resize((w + 2 * EXTRUSION, h + 2 * EXTRUSION), Image.NEAREST)
        # resize nearest estica; reconstruir extrusao de verdade:
        edge = Image.new("RGBA", (w + 2, h + 2), (0, 0, 0, 0))
        edge.alpha_composite(img, (1, 1))
        px = img.load()
        for i in range(w):
            edge.putpixel((i + 1, 0), px[i, 0])
            edge.putpixel((i + 1, h + 1), px[i, h - 1])
        for j in range(h):
            edge.putpixel((0, j + 1), px[0, j])
            edge.putpixel((w + 1, j + 1), px[w - 1, j])
        for cx, cy, sx, sy in [(0, 0, 0, 0), (w + 1, 0, w - 1, 0),
                               (0, h + 1, 0, h - 1), (w + 1, h + 1, w - 1, h - 1)]:
            edge.putpixel((cx, cy), px[sx, sy])
        atlas.alpha_composite(edge, (fx - EXTRUSION, fy - EXTRUSION))
    return atlas, placed


def build_atlases(repo: Path = REPO, out_root: Path | None = None,
                  entries: list[dict] | None = None) -> dict:
    out_root = out_root or repo
    if entries is None:
        report = json.loads((out_root / "assets" / "manifests" /
                             "process-report.json").read_text(encoding="utf-8"))
        entries = report["entries"]
    by_id = {e["id"]: e for e in entries}
    membership: dict[str, list[str]] = {e["id"]: [] for e in entries}
    atlas_meta = []
    for variant, atlas_name in VARIANTS.items():
        if variant == "pro":
            selected = [e for e in entries if e["variant"] == "pro"
                        or e["id"] in PRO_EXTRA_ORIGINALS]
        elif variant == "hybrid":
            selected = [e for e in entries
                        if e["variant"] in ("pro", "hybrid-original")]
        else:  # signature: frentes D/E/F + compativeis necessarios
            selected = [e for e in entries if e["variant"] == "signature"
                        or e["id"] in SIGNATURE_EXTRA]
        frames = []
        for e in selected:
            img = Image.open(out_root / e["sprite"]).convert("RGBA")
            frames.append((e["id"], img))
            membership[e["id"]].append(atlas_name)
        atlas, placed = pack(frames)
        png_rel = f"assets/atlases/{atlas_name}.png"
        save_png(atlas, out_root / png_rel)
        atlas_hash = sha256_bytes(png_bytes(atlas))
        doc = {
            "meta": {
                "image": f"{atlas_name}.png", "width": atlas.width,
                "height": atlas.height, "tile_px": TILE, "padding": PADDING,
                "extrusion": EXTRUSION, "anchor_default": ANCHOR,
                "biome": BIOME, "palette": PALETTE_ID, "hash": atlas_hash,
                "variant": variant,
                "note": ("C hibrida = B adaptado + originais"
                         if variant == "hybrid" else
                         "Signature 2.0 = frentes D/E/F (material B CC0 + "
                         "forma autoral) + poco/caixa compativeis"
                         if variant == "signature" else
                         "B = subconjunto Ninja Adventure CC0 "
                         "recortado/recolorido"),
            },
            "frames": {
                name: {"x": x, "y": y, "w": w, "h": h, "anchor": ANCHOR,
                       "layer": by_id[name]["layer"], "biome": BIOME}
                for name, (x, y, w, h) in sorted(placed.items())
            },
        }
        write_json(out_root / "assets" / "atlases" / f"{atlas_name}.json", doc)
        atlas_meta.append({"name": atlas_name, "image": png_rel,
                           "json": f"assets/atlases/{atlas_name}.json",
                           "width": atlas.width, "height": atlas.height,
                           "frames": len(placed), "hash": atlas_hash,
                           "bytes": len(png_bytes(atlas))})
    for e in entries:
        e["atlases"] = membership[e["id"]]
    manifest = {
        "version": 1, "biome": BIOME, "tile_px": TILE, "anchor": ANCHOR,
        "palette": PALETTE_ID,
        "contract": "frames {x,y,w,h,anchor:[0.5,1],layer,biome}; tiles 16; "
                    "objetos multi-tile; pegada/colisao em tiles no campo collision",
        "atlases": atlas_meta,
        "assets": [{k: v for k, v in e.items() if k != "cache"} for e in entries],
    }
    write_json(out_root / "assets" / "manifests" / "assets.json", manifest)
    return manifest


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    args = ap.parse_args()
    import signature as signature_mod
    report = json.loads((args.out_root / "assets" / "manifests" /
                         "process-report.json").read_text(encoding="utf-8"))
    entries = sorted(report["entries"] + signature_mod.signature_entries(
        REPO, args.out_root), key=lambda e: e["id"])
    manifest = build_atlases(REPO, args.out_root, entries)
    for a in manifest["atlases"]:
        print(f"atlas {a['name']}: {a['frames']} frames {a['width']}x{a['height']} "
              f"{a['bytes']} B sha256={a['hash'][:12]}")
    print(f"manifesto: {len(manifest['assets'])} assets")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
