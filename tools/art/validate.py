#!/usr/bin/env python3
"""Fase 14: validacao binaria do pipeline de arte.

Reprova (exit 1) se qualquer item falhar: esquema do manifesto (id, autor,
origem, URL, licenca, hash, resolucao, paleta, bioma, dimensoes, ancora,
camada, colisao, animacao, transformacoes, aprovacao, restricoes), frames
do atlas dentro dos limites sem sobreposicao, ancora [0.5, 1], camada
valida, dimensoes multiplas de 16, hash do sprite, alpha binario
(semitransparencia = defeito), cor fora da paleta fechada, duplicata
exata, costura de tile seamless, orcamento de atlas/bioma, pack inteiro
ou zip dentro de assets/, LICENSES.md sem a procedencia CC0.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ANCHOR, BIOME, LAYERS, REPO, TILE, load_palette, sha256_file
from PIL import Image

REQUIRED = ["id", "author", "origin", "url", "license", "hash", "resolution",
            "palette", "biome", "dimensions", "anchor", "layer", "collision",
            "animation", "transformations", "approval", "restrictions",
            "sprite", "atlases"]
ATLAS_BUDGET = 400 * 1024       # relatorio 04, B5: atlas por bioma lazy
ASSETS_BUDGET = 4 * 1024 * 1024


def seam_metric(img: Image.Image) -> tuple[float, float]:
    """(diferenca media na costura, diferenca media interna) horizontal+vertical."""
    px = img.convert("RGBA").load()
    w, h = img.size

    def diff(a, b):
        return sum(abs(a[i] - b[i]) for i in range(3)) / 3.0

    seam = [diff(px[w - 1, y], px[0, y]) for y in range(h)] + \
           [diff(px[x, h - 1], px[x, 0]) for x in range(w)]
    inner = [diff(px[x, y], px[x + 1, y]) for y in range(h) for x in range(w - 1)] + \
            [diff(px[x, y], px[x, y + 1]) for y in range(h - 1) for x in range(w)]
    return sum(seam) / len(seam), sum(inner) / len(inner)


def validate(repo: Path = REPO, out_root: Path | None = None) -> dict:
    out_root = out_root or repo
    errors: list[str] = []
    warnings: list[str] = []
    pal = load_palette(repo)
    manifest_path = out_root / "assets" / "manifests" / "assets.json"
    if not manifest_path.exists():
        return {"ok": False, "errors": ["manifesto ausente: assets/manifests/assets.json"],
                "warnings": []}
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assets = manifest.get("assets", [])
    ids = [a.get("id") for a in assets]
    if len(ids) != len(set(ids)):
        errors.append("ids duplicados no manifesto")
    hashes: dict[str, str] = {}
    for a in assets:
        aid = a.get("id", "?")
        for field in REQUIRED:
            if field not in a:
                errors.append(f"{aid}: campo obrigatorio ausente: {field}")
        if a.get("anchor") != ANCHOR:
            errors.append(f"{aid}: ancora {a.get('anchor')} != {ANCHOR}")
        if a.get("layer") not in LAYERS:
            errors.append(f"{aid}: camada invalida {a.get('layer')}")
        if a.get("biome") != BIOME:
            errors.append(f"{aid}: bioma invalido {a.get('biome')}")
        if not a.get("license") or not a.get("url"):
            errors.append(f"{aid}: licenca/URL vazia")
        dims = a.get("dimensions", {})
        if dims.get("w", 0) % TILE or dims.get("h", 0) % TILE:
            errors.append(f"{aid}: dimensoes fora da grade 16: {dims}")
        sprite = out_root / a.get("sprite", "")
        if not sprite.exists():
            errors.append(f"{aid}: sprite ausente {a.get('sprite')}")
            continue
        if sha256_file(sprite) != a.get("hash"):
            errors.append(f"{aid}: hash do sprite diverge do manifesto")
        if a["hash"] in hashes:
            errors.append(f"{aid}: duplicata exata de {hashes[a['hash']]}")
        hashes[a["hash"]] = aid
        img = Image.open(sprite).convert("RGBA")
        if img.size != (dims.get("w"), dims.get("h")):
            errors.append(f"{aid}: tamanho real {img.size} != manifesto {dims}")
        for (r, g, b, alpha) in set(img.getdata()):
            if alpha not in (0, 255):
                errors.append(f"{aid}: semitransparencia alpha={alpha}")
                break
            if alpha == 255 and (r, g, b) not in pal["_colors"]:
                errors.append(f"{aid}: cor fora da paleta #{r:02x}{g:02x}{b:02x}")
                break
        if a.get("seamless"):
            seam, inner = seam_metric(img)
            if seam > max(70.0, 3.5 * inner):
                errors.append(f"{aid}: costura visivel (seam={seam:.1f} inner={inner:.1f})")
        collision = a.get("collision")
        if isinstance(collision, dict):
            for tx, ty in collision.get("tiles", []):
                if not (0 <= tx < dims.get("tiles_w", 0) and 0 <= ty < dims.get("tiles_h", 0)):
                    errors.append(f"{aid}: colisao fora da pegada ({tx},{ty})")
    # atlases
    for atlas in manifest.get("atlases", []):
        png = out_root / atlas["image"]
        doc_path = out_root / atlas["json"]
        if not png.exists() or not doc_path.exists():
            errors.append(f"atlas ausente: {atlas['name']}")
            continue
        if png.stat().st_size > ATLAS_BUDGET:
            errors.append(f"{atlas['name']}: {png.stat().st_size} B acima do orcamento {ATLAS_BUDGET}")
        doc = json.loads(doc_path.read_text(encoding="utf-8"))
        img = Image.open(png)
        if (doc["meta"]["width"], doc["meta"]["height"]) != img.size:
            errors.append(f"{atlas['name']}: meta diverge do PNG")
        rects = []
        for name, f in doc["frames"].items():
            for field in ("x", "y", "w", "h", "anchor", "layer", "biome"):
                if field not in f:
                    errors.append(f"{atlas['name']}/{name}: frame sem {field}")
            if f.get("anchor") != ANCHOR or f.get("layer") not in LAYERS:
                errors.append(f"{atlas['name']}/{name}: ancora/camada invalida")
            if f["x"] < 0 or f["y"] < 0 or f["x"] + f["w"] > img.width or f["y"] + f["h"] > img.height:
                errors.append(f"{atlas['name']}/{name}: frame fora do atlas")
            rects.append((name, f))
        for i, (n1, a) in enumerate(rects):
            for n2, b in rects[i + 1:]:
                if (a["x"] < b["x"] + b["w"] and b["x"] < a["x"] + a["w"]
                        and a["y"] < b["y"] + b["h"] and b["y"] < a["y"] + a["h"]):
                    errors.append(f"{atlas['name']}: frames sobrepostos {n1} x {n2}")
        expected = {a["id"] for a in assets if atlas["name"] in a.get("atlases", [])}
        if set(doc["frames"]) != expected:
            errors.append(f"{atlas['name']}: frames do atlas != manifesto "
                          f"(so atlas: {sorted(set(doc['frames']) - expected)}, "
                          f"so manifesto: {sorted(expected - set(doc['frames']))})")
    # higiene: nada de pack inteiro/zip em assets, orcamento total
    total = 0
    assets_dir = out_root / "assets"
    if assets_dir.exists():
        for path in assets_dir.rglob("*"):
            if path.is_file() and "palettes" not in path.parts:
                total += path.stat().st_size
                if path.suffix.lower() in (".zip", ".7z", ".rar"):
                    errors.append(f"arquivo de pack dentro de assets: {path}")
    if total > ASSETS_BUDGET:
        errors.append(f"assets {total} B acima do orcamento {ASSETS_BUDGET}")
    licenses = repo / "LICENSES.md"
    if out_root == repo:
        if not licenses.exists():
            errors.append("LICENSES.md ausente na raiz")
        else:
            text = licenses.read_text(encoding="utf-8")
            for needle in ("CC0", "pixel-boy.itch.io/ninja-adventure-asset-pack",
                           "github.com/pixel-boy/NinjaAdventure",
                           "pedraverde-signature"):
                if needle not in text:
                    errors.append(f"LICENSES.md sem '{needle}'")
    return {"ok": not errors, "errors": errors, "warnings": warnings,
            "assets": len(assets), "assets_bytes": total,
            "palette_source": pal["_source"]}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()
    result = validate(REPO, args.out_root)
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        for e in result["errors"]:
            print(f"ERRO: {e}")
        for w in result["warnings"]:
            print(f"aviso: {w}")
        print(f"validate: {'OK' if result['ok'] else 'FALHOU'} "
              f"({result.get('assets', 0)} assets, {result.get('assets_bytes', 0)} B, "
              f"paleta: {result.get('palette_source')})")
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
