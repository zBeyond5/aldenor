#!/usr/bin/env python3
"""Fase 14: benchmark reproduzivel do pipeline (numeros da maquina local).

Mede build offline completo em diretorio temporario, decode dos atlases,
custo de recortar/colar frames (proxy do drawImage nearest) e validacao.
Grava assets/catalog/benchmark.json. Numero de benchmark nao aprova arte;
serve para detectar regressao de custo/tamanho.
"""
from __future__ import annotations

import argparse
import json
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import REPO, write_json
from PIL import Image


def run_benchmark(repo: Path = REPO, out_root: Path | None = None,
                  quick: bool = False) -> dict:
    out_root = out_root or repo
    import atlas as atlas_mod
    import catalog as catalog_mod
    import process as process_mod
    import validate as validate_mod

    result: dict = {"quick": quick}
    with tempfile.TemporaryDirectory(prefix="aldenor-art-bench-") as tmp:
        tmp_root = Path(tmp)
        t0 = time.perf_counter()
        entries = process_mod.process_all(repo, tmp_root, None, offline=True)
        import signature as signature_mod
        entries = sorted(entries + signature_mod.signature_entries(
            repo, tmp_root), key=lambda e: e["id"])
        result["process_offline_s"] = round(time.perf_counter() - t0, 3)
        t0 = time.perf_counter()
        manifest = atlas_mod.build_atlases(repo, tmp_root, entries)
        result["atlas_s"] = round(time.perf_counter() - t0, 3)
        t0 = time.perf_counter()
        catalog_mod.build_catalog(repo, tmp_root, manifest["assets"])
        result["catalog_s"] = round(time.perf_counter() - t0, 3)
        result["atlases"] = {a["name"]: {"bytes": a["bytes"], "frames": a["frames"],
                                         "size": f"{a['width']}x{a['height']}"}
                             for a in manifest["atlases"]}
        # decode + crop/paste proxy
        doc = json.loads((tmp_root / "assets/atlases/pedraverde-hybrid.json")
                         .read_text(encoding="utf-8"))
        t0 = time.perf_counter()
        img = Image.open(tmp_root / "assets/atlases/pedraverde-hybrid.png").convert("RGBA")
        img.load()
        result["atlas_decode_s"] = round(time.perf_counter() - t0, 4)
        frames = list(doc["frames"].values())
        canvas = Image.new("RGBA", (390, 844), (0, 0, 0, 255))
        iterations = 200 if quick else 2000
        t0 = time.perf_counter()
        for i in range(iterations):
            f = frames[i % len(frames)]
            sprite = img.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))
            canvas.alpha_composite(sprite, ((i * 37) % 350, (i * 53) % 800))
        elapsed = time.perf_counter() - t0
        result["crop_paste"] = {"iterations": iterations,
                                "total_s": round(elapsed, 3),
                                "us_per_frame": round(elapsed / iterations * 1e6, 1)}
        # valida o build temporario recem-gerado (nao depende do estado do repo)
        t0 = time.perf_counter()
        validation = validate_mod.validate(repo, tmp_root)
        result["validate_s"] = round(time.perf_counter() - t0, 3)
    result["validate_ok"] = validation["ok"]
    result["assets"] = validation.get("assets")
    result["assets_bytes"] = validation.get("assets_bytes")
    write_json(out_root / "assets" / "catalog" / "benchmark.json", result)
    return result


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    ap.add_argument("--quick", action="store_true")
    args = ap.parse_args()
    result = run_benchmark(REPO, args.out_root, args.quick)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["validate_ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
