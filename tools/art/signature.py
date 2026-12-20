#!/usr/bin/env python3
"""Art Pipeline 2.0 — integração Signature (frentes D/E/F) ao pipeline.

Lê os manifestos parciais das frentes (signature-buildings/terrain/props),
normaliza os ids para ``pedraverde/signature/*`` e devolve entradas no
esquema do manifesto principal (assets.json), copiando os sprites
commitados byte a byte para ``out_root`` (build offline determinístico,
como os sprites B). Nada aqui redesenha arte: a forma é das frentes
D (construções), E (terreno/vegetação) e F (props; personagem existente
preservado). Material B Ninja Adventure CC0 + forma autoral — procedência
completa em LICENSES.md e nos manifestos parciais.

Fora do atlas, de propósito:
- ``shadow-contact-16/32`` (frente E): alpha semitransparente e camada
  ``shadow`` fora do contrato; a sombra de contato continua sendo a
  elipse do renderer (drawGroundShadow), como em B/C.
- peças modulares ``buildings/parts/*``: fonte de composição da frente D;
  só entram as usadas pelo renderer (bigorna e fumaça, com pad 16x16 em
  ``buildings/{anvil,smoke-0,smoke-1}-16.png``).
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import ANCHOR, BIOME, PALETTE_ID, REPO, TILE, sha256_file
from PIL import Image

ITCH = "https://pixel-boy.itch.io/ninja-adventure-asset-pack"
APPROVAL = "pending-playtest (PARTIAL; rejeicao interna registrada)"
SEAMLESS = {
    "grass-01", "grass-02", "grass-03", "grass-04", "grass-dark-01",
    "path-01", "path-02", "water-01", "water-02", "cobble-01",
}
# Pegada declarada (tiles) das construções; a lógica/colisão do mapa não
# muda — onde a arte é maior que a pegada real, ancora pelo pé e o
# transbordo é só visual (nota em cada entrada).
BUILDING_COLLISION = {
    "house-lia": ([[x, y] for y in (1, 2) for x in range(3)],
                  "HOUSES (6,13) 3x2; telhado transborda ao norte"),
    "house-eldrin": ([[x, y] for y in (1, 2) for x in range(3)],
                     "HOUSES (11,13) 3x2; telhado transborda ao norte"),
    "forge-borin": ([[x, y] for y in (1, 2) for x in range(4)],
                    "HOUSES (15,15) shop 3x2 real; arte 4x2 centrada na "
                    "pegada real, transbordo lateral de meio tile"),
    "market-stall": ([[0, 1], [1, 1], [2, 1]],
                     "barraca decorativa da praca (16,13); tiles livres, "
                     "sem colisao nova"),
    "memorial": ([[0, 1], [1, 1]],
                 "prop memorial (19,16) junto a forja; tile livre"),
    "mausoleum": ([[x, y] for y in (1, 2) for x in range(3)],
                  "CRYPT_DOOR (24,9); porta/logica da Cripta inalteradas"),
}


def _collision(spec: str, w: int, h: int):
    """collision declarada da frente E -> esquema do manifesto principal."""
    tw, th = w // TILE, h // TILE
    if spec in ("none", "solid-water"):
        return "none"
    if spec == "solid-1x1-foot":
        return {"type": "solid", "tiles": [[0, th - 1]],
                "note": "so o pe colide; copa transborda"}
    if spec == "solid-2x1":
        return {"type": "solid", "tiles": [[0, 0], [1, 0]]}
    if spec == "solid-1x2":
        return {"type": "solid", "tiles": [[0, th - 1]]}
    if spec == "solid-1x1":
        return {"type": "solid", "tiles": [[0, th - 1]]}
    return "none"


def _entry(repo: Path, out_root: Path, *, asset_id: str, sprite: str,
           author: str, origin: str, url: str, license_: str,
           source_file: str, layer: str, collision,
           transformations: list[str], restrictions: str,
           seamless: bool = False) -> dict:
    src = repo / sprite
    dest = out_root / sprite
    if dest.resolve() != src.resolve():
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)  # byte a byte: hash do parcial confere
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    return {
        "id": asset_id, "variant": "signature",
        "author": author, "origin": origin, "url": url,
        "license": license_, "source_file": source_file,
        "source_hash": sha256_file(repo / source_file)
        if (repo / source_file).exists() else None,
        "layer": layer, "collision": collision, "animation": None,
        "seamless": seamless, "transformations": transformations,
        "restrictions": restrictions, "sprite": sprite,
        "hash": sha256_file(src),
        "resolution": {"tile_px": TILE, "width": w, "height": h},
        "palette": PALETTE_ID + "+signature", "biome": BIOME,
        "dimensions": {"w": w, "h": h, "tiles_w": w // TILE,
                       "tiles_h": h // TILE},
        "anchor": ANCHOR, "approval": APPROVAL,
    }


def signature_entries(repo: Path = REPO,
                      out_root: Path | None = None) -> list[dict]:
    out_root = out_root or repo
    entries: list[dict] = []

    # --- Frente D: construções individualizadas ---
    buildings = json.loads((repo / "assets/manifests/"
                            "signature-buildings.json").read_text("utf-8"))
    material = "; ".join(f"{k}: {v}" for k, v in
                         buildings["component_origin"].items())
    for b in buildings["buildings"]:
        name = b["id"].split("/")[-1]
        tiles, note = BUILDING_COLLISION[name]
        entries.append(_entry(
            repo, out_root,
            asset_id=f"pedraverde/signature/{name}", sprite=b["file"],
            author="Pixel-Boy & AAA (material B CC0); composicao Aldenor "
                   "Frente D",
            origin=f"{b['description']}. {buildings['method']}. "
                   f"Componentes: {material}",
            url=ITCH, license_="CC0-1.0 (material) + original-do-projeto "
                               "(forma)",
            source_file="tools/art/signature_buildings.py",
            layer="object",
            collision={"type": "solid", "tiles": tiles, "note": note},
            transformations=[
                "composicao modular de componentes B CC0 (recorte/recolor/"
                "material por luminancia) + forma autoral pixel-a-pixel",
                "primitivas Pillow nao usadas como arte final",
                "excecoes de paleta registradas em signature-buildings.json"
                " e nas rampas signature de pedraverde.json",
            ],
            restrictions="CC0: nenhuma; atribuicao apreciada, nao exigida"))
    for name, layer in (("anvil", "object"), ("smoke-0", "overhead"),
                        ("smoke-1", "overhead")):
        entries.append(_entry(
            repo, out_root,
            asset_id=f"pedraverde/signature/{name}",
            sprite=f"assets/sprites/signature/buildings/{name}-16.png",
            author="Aldenor Frente D (peca modular)",
            origin=f"peca modular buildings/parts/{name}.png da frente D, "
                   "usada pelo renderer (prop bigorna / fumaca de chamine)",
            url="tools/art/signature_buildings.py",
            license_="original-do-projeto",
            source_file="tools/art/signature_buildings.py",
            layer=layer, collision="none",
            transformations=["pad ate 16x16 ancorado no pe/centro"],
            restrictions="nenhuma (arte original do projeto)"))

    # --- Frente E: terreno/vegetação ---
    terrain = json.loads((repo / "assets/manifests/"
                          "signature-terrain.json").read_text("utf-8"))
    for a in terrain["assets"]:
        name = a["id"].split("/")[-1]
        if name.startswith("shadow-contact"):
            continue  # fora do contrato; sombra = elipse do renderer
        origin = a["origin"]
        entries.append(_entry(
            repo, out_root,
            asset_id=a["id"], sprite=a["file"],
            author=origin["author"],
            origin=f"{origin['type']}; fontes: "
                   + "; ".join(origin["sources"]),
            url=ITCH, license_=origin["license"],
            source_file="tools/art/signature_terrain.py",
            layer=a["layer"],
            collision=_collision(a["collision"], a["width"], a["height"]),
            transformations=origin["transformations"],
            restrictions="CC0: nenhuma; atribuicao apreciada, nao exigida",
            seamless=name in SEAMLESS))

    # --- Frente F: props autorais (personagem existente preservado) ---
    props = json.loads((repo / "assets/manifests/"
                        "signature-props.json").read_text("utf-8"))
    for p in props["props"]:
        name = p["id"].removeprefix("signature-prop-")
        tw, th = p["collisionTiles"]
        tiles = [[x, th - 1] for x in range(tw)]
        entries.append(_entry(
            repo, out_root,
            asset_id=f"pedraverde/signature/{name}", sprite=p["file"],
            author="Aldenor (mapa de pixel autoral, Frente F)",
            origin=p["origin"], url="tools/art/signature_props.py",
            license_="original-do-projeto",
            source_file="tools/art/signature_props.py",
            layer=p["layer"],
            collision={"type": "solid", "tiles": tiles,
                       "note": "pegada declarada; props da vila nao "
                               "bloqueiam (logica inalterada)"},
            transformations=["mapa de pixel autoral, luz NW, paleta fechada",
                             "IA generativa testada e rejeitada (frente F)"],
            restrictions="nenhuma (arte original do projeto)"))

    entries.sort(key=lambda e: e["id"])
    return entries


if __name__ == "__main__":
    got = signature_entries()
    print(f"signature: {len(got)} entradas para o manifesto principal")
