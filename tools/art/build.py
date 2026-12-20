#!/usr/bin/env python3
"""Build completo do pipeline de arte: import -> process -> atlas ->
catalogo -> validate (+ benchmark opcional). Deterministico e offline
capaz: com --offline reusa os sprites B commitados e regenera atlas,
manifesto e catalogo byte a byte.
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import REPO, cache_dir


def build(repo: Path = REPO, out_root: Path | None = None, offline: bool = False,
          benchmark: bool = False, skip_validate: bool = False) -> dict:
    out_root = out_root or repo
    import atlas as atlas_mod
    import catalog as catalog_mod
    import process as process_mod
    import validate as validate_mod

    source_dir = cache_dir() / "ninja-adventure"
    if not offline and not (source_dir / "import-receipt.json").exists():
        subprocess.run([sys.executable, str(repo / "tools/art/import.py")],
                       check=True)
    entries = process_mod.process_all(
        repo, out_root, source_dir if source_dir.exists() else None, offline)
    import signature as signature_mod
    entries = sorted(entries + signature_mod.signature_entries(repo, out_root),
                     key=lambda e: e["id"])
    manifest = atlas_mod.build_atlases(repo, out_root, entries)
    catalog_mod.build_catalog(repo, out_root, manifest["assets"])
    result = {"assets": len(manifest["assets"]),
              "atlases": {a["name"]: a["bytes"] for a in manifest["atlases"]}}
    if benchmark:
        import benchmark as benchmark_mod
        result["benchmark"] = benchmark_mod.run_benchmark(repo, out_root)
    if not skip_validate:
        validation = validate_mod.validate(repo, out_root)
        result["validation"] = validation
        if not validation["ok"]:
            for error in validation["errors"]:
                print(f"ERRO: {error}", file=sys.stderr)
            raise SystemExit(1)
    return result


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out-root", type=Path, default=REPO)
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--benchmark", action="store_true")
    ap.add_argument("--skip-validate", action="store_true")
    args = ap.parse_args()
    result = build(REPO, args.out_root, args.offline, args.benchmark,
                   args.skip_validate)
    print(f"build: {result['assets']} assets, atlases {result['atlases']}, "
          f"validate {'OK' if result.get('validation', {}).get('ok') else 'pulado'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
