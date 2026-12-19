#!/usr/bin/env python3
"""Empacota PNGs soltos num atlas do contrato Aldenor (determinístico).

Uso:
  python3 tools/art/pack_atlas.py --in <dir-de-pngs> --out pedraverde-pro \
      [--biome pedraverde] [--meta meta.json] [--padding 2]

- Nome do frame = nome do arquivo sem .png (ex.: tile.grass.png,
  npc.anciao.0.png, house.0.png). Subpastas viram prefixo com ponto.
- meta.json opcional: {"frames": {"house.0": {"anchor": {"x": .5, "y": 1},
  "layer": "object"}}, "animations": {...}} — animations vão verbatim.
- Shelf packing ordenado por (altura desc, nome), padding com extrusão
  da borda (anti-bleed), atlas potência de dois ≤2048. Mesmo input →
  mesmo atlas e mesmo manifesto (sem timestamp).
- Saída: assets/atlases/<out>.png + <out>.json. Requer Pillow (bancada,
  não entra no jogo nem no CI).
"""
import argparse, json, sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow ausente na bancada: pip install Pillow (só ferramenta local)")

LAYERS = {"ground", "transition", "decor", "object", "canopy", "atmosphere"}


def layer_of(name, meta):
    if name in meta.get("frames", {}) and "layer" in meta["frames"][name]:
        return meta["frames"][name]["layer"]
    if name.startswith("tile."):
        return "ground"
    if name.startswith("transition."):
        return "transition"
    if name.startswith(("decor.", "fence", "rock", "bush", "log", "reeds")):
        return "decor"
    if name.startswith("canopy."):
        return "canopy"
    return "object"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--out", required=True, help="ex.: pedraverde-pro")
    ap.add_argument("--biome", default="pedraverde")
    ap.add_argument("--meta")
    ap.add_argument("--padding", type=int, default=2)
    ap.add_argument("--dest", default="assets/atlases")
    args = ap.parse_args()

    src = Path(args.src)
    files = sorted(src.rglob("*.png"))
    if not files:
        sys.exit(f"nenhum PNG em {src}")
    meta = json.loads(Path(args.meta).read_text()) if args.meta else {}
    sprites = []
    for f in files:
        name = ".".join(f.relative_to(src).with_suffix("").parts)
        img = Image.open(f).convert("RGBA")
        sprites.append((name, img))
    sprites.sort(key=lambda s: (-s[1].height, s[0]))

    pad = max(1, args.padding)
    width = 64
    while True:  # menor largura potência-de-dois que fecha ≤2048 de altura
        x = y = pad
        shelf_h = 0
        placed = []
        for name, img in sprites:
            w, h = img.size
            if x + w + pad > width:
                x, y, shelf_h = pad, y + shelf_h + pad, 0
            placed.append((name, img, x, y))
            x += w + pad
            shelf_h = max(shelf_h, h)
        height = y + shelf_h + pad
        if height <= 2048 or width >= 2048:
            break
        width *= 2
    if height > 2048:
        sys.exit("atlas passaria de 2048px: divida o pack por bioma/camada")
    atlas_h = 64
    while atlas_h < height:
        atlas_h *= 2

    atlas = Image.new("RGBA", (width, atlas_h), (0, 0, 0, 0))
    frames = {}
    for name, img, x, y in placed:
        w, h = img.size
        # extrusão: repete a borda no padding (amostragem não vaza)
        for dx in range(-pad, w + pad):
            for dy in range(-pad, h + pad):
                sx = min(max(dx, 0), w - 1)
                sy = min(max(dy, 0), h - 1)
                atlas.putpixel((x + dx, y + dy), img.getpixel((sx, sy)))
        m = meta.get("frames", {}).get(name, {})
        frames[name] = {
            "x": x, "y": y, "w": w, "h": h,
            "anchor": m.get("anchor", {"x": 0.5, "y": 1}),
            "layer": layer_of(name, meta),
            "biome": m.get("biome", args.biome),
        }
    dest = Path(args.dest)
    dest.mkdir(parents=True, exist_ok=True)
    atlas.save(dest / f"{args.out}.png", optimize=True)
    manifest = {
        "version": 1, "biome": args.biome, "image": f"{args.out}.png",
        "frames": {k: frames[k] for k in sorted(frames)},
        "animations": meta.get("animations", {}),
    }
    (dest / f"{args.out}.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"{args.out}: {len(frames)} frames em {width}x{atlas_h} "
          f"-> {dest}/{args.out}.png + .json")


if __name__ == "__main__":
    main()
