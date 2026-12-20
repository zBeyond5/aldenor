#!/usr/bin/env python3
"""Fase 5/6: recorte + recolor deterministico (B) e bancada original (C).

B: subconjunto Ninja Adventure CC0 recortado de tools/art/sources.json e
recolorido para a paleta fechada Pedraverde+mestra (familia de matiz ->
rampa, ver common.recolor_pixel). C: B adaptado + originais de
originals.py. Sem fonte local, --offline reusa os sprites B ja commitados
(bytes copiados, sem recolorir de novo) para o repo ser autossuficiente.
Cache: assets/manifests/build-cache.json guarda hash da especificacao e
da saida; frame inalterado nao e reescrito.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (ANCHOR, BIOME, PALETTE_ID, REPO, TILE, load_palette,
                    load_sources, pad_to_tile, png_bytes, quantize_image,
                    recolor_image, save_png, sha256_bytes, sha256_file,
                    write_json)
from PIL import Image

import originals


def _entry(base: dict, img: Image.Image, sprite_rel: str) -> dict:
    w, h = img.size
    base.update({
        "hash": sha256_bytes(png_bytes(img)),
        "resolution": {"tile_px": TILE, "width": w, "height": h},
        "palette": PALETTE_ID,
        "biome": BIOME,
        "dimensions": {"w": w, "h": h, "tiles_w": w // TILE, "tiles_h": h // TILE},
        "anchor": ANCHOR,
        "sprite": sprite_rel,
        "approval": "pending-playtest (PARTIAL; rejeicao interna registrada)",
    })
    return base


_COMMITTED_TRANSFORMATIONS: dict[str, list[str]] | None = None


def _committed_transformations(repo: Path) -> dict[str, list[str]]:
    """Procedencia do manifesto commitado, por id (cache de modulo)."""
    global _COMMITTED_TRANSFORMATIONS
    if _COMMITTED_TRANSFORMATIONS is None:
        path = repo / "assets" / "manifests" / "assets.json"
        _COMMITTED_TRANSFORMATIONS = {}
        if path.exists():
            manifest = json.loads(path.read_text(encoding="utf-8"))
            for asset in manifest.get("assets", []):
                if asset.get("transformations"):
                    _COMMITTED_TRANSFORMATIONS[asset["id"]] = (
                        asset["transformations"])
    return _COMMITTED_TRANSFORMATIONS


def process_all(repo: Path = REPO, out_root: Path | None = None,
                source_dir: Path | None = None, offline: bool = False) -> list[dict]:
    out_root = out_root or repo
    pal = load_palette(repo)
    sources = load_sources(repo)
    pack = sources["pack"]
    cache_path = out_root / "assets" / "manifests" / "build-cache.json"
    cache = {}
    if cache_path.exists():
        cache = json.loads(cache_path.read_text(encoding="utf-8"))
    entries: list[dict] = []
    new_cache: dict = {}
    code_hash = sha256_bytes(b"".join(
        (repo / "tools" / "art" / f).read_bytes()
        for f in ("common.py", "originals.py", "process.py", "sources.json")))

    def emit(entry: dict, img: Image.Image, spec: dict) -> None:
        sprite_rel = entry["sprite"]
        dest = out_root / sprite_rel
        spec_hash = sha256_bytes(json.dumps(
            {"spec": spec, "code": code_hash, "palette": pal["_source"],
             "colors": sorted("#%02x%02x%02x" % c for c in pal["_colors"])},
            sort_keys=True).encode())
        entry = _entry(entry, img, sprite_rel)
        prev = cache.get(entry["id"], {})
        if (prev.get("spec_hash") == spec_hash and dest.exists()
                and sha256_file(dest) == entry["hash"]):
            entry["cache"] = "hit"
        else:
            save_png(img, dest)
            entry["cache"] = "miss"
        new_cache[entry["id"]] = {"spec_hash": spec_hash, "output_hash": entry["hash"]}
        entries.append(entry)

    # --- B: subconjunto licenciado recortado + recolorido ---
    for frame in sources["frames"]:
        name = frame["id"].split("/", 1)[1]
        sprite_rel = f"assets/sprites/pro/{name}.png"
        src_path = (source_dir / frame["file"]) if source_dir else None
        transformations = [f"crop {frame['crop']} de {frame['file']}",
                           f"recolor deterministico -> {PALETTE_ID} (hint={frame['hint']})",
                           "alpha binarizado (0/255)", "pad ate multiplo de 16 ancorado no pe"]
        if src_path and src_path.exists():
            sheet = Image.open(src_path).convert("RGBA")
            x, y, w, h = frame["crop"]
            crop = sheet.crop((x, y, x + w, y + h))
            img, stats = recolor_image(crop, pal, frame["hint"])
            img = pad_to_tile(img)
            transformations.append(
                f"cores {stats['source_colors']}->{stats['result_colors']}; "
                f"semitransparentes corrigidos: {stats['semi_transparent_fixed']}")
        elif offline and (repo / sprite_rel).exists():
            img = Image.open(repo / sprite_rel).convert("RGBA")
            # Reusa sprite E procedencia commitados: a nota de stats do
            # caminho com fonte nao e reproduzivel sem a fonte, e escrever
            # nota diferente faria o manifesto offline divergir do
            # commitado por desenho. Hash e demais campos seguem
            # recalculados e comparados byte a byte pelo teste.
            committed = _committed_transformations(repo).get(frame["id"])
            if committed:
                transformations = list(committed)
            else:
                transformations.append(
                    "offline: sprite B commitado reusado sem novo recolor")
            stats = {}
        else:
            raise FileNotFoundError(
                f"fonte ausente para {frame['id']}: rode tools/art/import.py "
                f"ou use --offline com os sprites commitados")
        emit({
            "id": frame["id"], "variant": "pro",
            "author": pack["author"],
            "origin": f"{pack['name']} (subconjunto recortado)",
            "url": pack["page_url"], "license": pack["license"],
            "source_file": frame["file"],
            "source_hash": sources["source_files"][frame["file"]],
            "layer": frame["layer"], "collision": frame["collision"],
            "animation": frame.get("animation"),
            "seamless": bool(frame.get("seamless")),
            "transformations": transformations,
            "restrictions": "CC0: nenhuma; atribuicao apreciada, nao exigida",
            "sprite": sprite_rel,
        }, img, {"frame": frame, "kind": "pro"})

    # --- C: originais da bancada (entram so no atlas hibrido) ---
    for asset_id, (fn, layer, collision, animation, seamless) in sorted(originals.ORIGINALS.items()):
        name = asset_id.split("/", 1)[1]
        sprite_rel = f"assets/sprites/hybrid/{name}.png"
        img = quantize_image(pad_to_tile(fn()), pal, "vegetation")
        emit({
            "id": asset_id, "variant": "hybrid-original",
            "author": "Aldenor (bancada Pillow, tools/art/originals.py)",
            "origin": "original desenhado por codigo na grade 16, luz NW",
            "url": "tools/art/originals.py", "license": "original-do-projeto",
            "source_file": "tools/art/originals.py", "source_hash": None,
            "layer": layer, "collision": collision, "animation": animation,
            "seamless": seamless,
            "transformations": ["desenho procedural deterministico (hash de coordenada, sem RNG)",
                                f"quantizacao de seguranca -> {PALETTE_ID}",
                                "alpha binarizado (0/255)"],
            "restrictions": "nenhuma (arte original do projeto)",
            "sprite": sprite_rel,
        }, img, {"id": asset_id, "kind": "original"})

    entries.sort(key=lambda e: e["id"])
    write_json(cache_path, new_cache)
    report = {"palette_source": pal["_source"], "entries": entries}
    write_json(out_root / "assets" / "manifests" / "process-report.json", report)
    return entries


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    ap.add_argument("--source-dir", type=Path, default=None,
                    help="raiz do subconjunto importado (cache do import.py)")
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    source_dir = args.source_dir
    if source_dir is None and not args.offline:
        from common import cache_dir
        candidate = cache_dir() / "ninja-adventure"
        source_dir = candidate if candidate.exists() else None
    entries = process_all(REPO, args.out_root, source_dir, args.offline)
    hits = sum(1 for e in entries if e["cache"] == "hit")
    print(f"process: {len(entries)} frames ({hits} cache hit) -> {args.out_root}/assets/sprites")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
