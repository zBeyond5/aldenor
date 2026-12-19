#!/usr/bin/env python3
"""Fase 5: importa o subconjunto Ninja Adventure CC0 da fonte primaria.

Baixa o zip do repo oficial linkado pela pagina do itch.io, confere o
sha256 registrado em sources.json, extrai SOMENTE os arquivos-fonte
listados para o cache local (~/.cache/aldenor-art/ninja-adventure) e
verifica a licenca CC0 na pagina primaria. O pack inteiro nunca entra no
repo; o que entra e o subconjunto recortado/recolorido + manifesto.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.request
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import REPO, cache_dir, load_sources, sha256_bytes, sha256_file, write_json


def verify_license(page_url: str) -> str:
    req = urllib.request.Request(page_url, headers={"User-Agent": "aldenor-art-pipeline"})
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
    text = re.sub(r"<[^>]+>", " ", html)
    if "Creative Commons Zero" in text and "CC0" in text:
        return "CC0 confirmado na pagina primaria"
    raise SystemExit(f"licenca CC0 nao encontrada em {page_url}; import abortado")


def import_pack(repo: Path = REPO, from_zip: Path | None = None,
                from_dir: Path | None = None, check_license: bool = True,
                allow_new_hash: bool = False) -> Path:
    sources = load_sources(repo)
    pack = sources["pack"]
    dest = cache_dir() / "ninja-adventure"
    dest.mkdir(parents=True, exist_ok=True)
    receipt = {"pack": pack["name"], "author": pack["author"],
               "license": pack["license"], "page_url": pack["page_url"],
               "repo_url": pack["repo_url"], "files": {}}
    if from_dir:
        root = from_dir
        receipt["origin"] = f"diretorio local {from_dir}"
        for rel, expected in sources["source_files"].items():
            src = root / rel
            if not src.exists():  # aceita raiz com subpasta do repo
                matches = list(root.rglob(rel))
                if not matches:
                    raise SystemExit(f"arquivo-fonte ausente: {rel}")
                src = matches[0]
            data = src.read_bytes()
            digest = sha256_bytes(data)
            if digest != expected and not allow_new_hash:
                raise SystemExit(f"hash divergente em {rel}: {digest} != {expected}")
            target = dest / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            receipt["files"][rel] = digest
    else:
        if from_zip:
            data = from_zip.read_bytes()
            receipt["origin"] = f"zip local {from_zip}"
        else:
            req = urllib.request.Request(pack["download_url"],
                                         headers={"User-Agent": "aldenor-art-pipeline"})
            data = urllib.request.urlopen(req, timeout=120).read()
            receipt["origin"] = pack["download_url"]
        digest = sha256_bytes(data)
        receipt["zip_sha256"] = digest
        if digest != pack["zip_sha256"] and not allow_new_hash:
            raise SystemExit(
                f"sha256 do zip divergente: {digest} != registrado {pack['zip_sha256']}. "
                "Confira a licenca/versao na fonte antes de usar --allow-new-hash.")
        with zipfile.ZipFile(__import__("io").BytesIO(data)) as zf:
            names = zf.namelist()
            for rel, expected in sources["source_files"].items():
                match = [n for n in names if n.endswith("/" + rel) or n == rel]
                if not match:
                    raise SystemExit(f"arquivo-fonte ausente no zip: {rel}")
                blob = zf.read(match[0])
                file_digest = sha256_bytes(blob)
                if file_digest != expected and not allow_new_hash:
                    raise SystemExit(f"hash divergente em {rel}: {file_digest}")
                target = dest / rel
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(blob)
                receipt["files"][rel] = file_digest
    if check_license:
        try:
            receipt["license_check"] = verify_license(pack["page_url"])
        except Exception as exc:  # rede fora: registra, nao finge
            receipt["license_check"] = f"nao verificado nesta execucao ({exc})"
    write_json(dest / "import-receipt.json", receipt)
    return dest


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--from-zip", type=Path)
    ap.add_argument("--from-dir", type=Path)
    ap.add_argument("--no-license-check", action="store_true")
    ap.add_argument("--allow-new-hash", action="store_true")
    args = ap.parse_args()
    dest = import_pack(REPO, args.from_zip, args.from_dir,
                       not args.no_license_check, args.allow_new_hash)
    receipt = json.loads((dest / "import-receipt.json").read_text(encoding="utf-8"))
    print(f"import: {len(receipt['files'])} arquivos-fonte -> {dest}")
    print(f"licenca: {receipt.get('license_check', 'sem checagem')}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
