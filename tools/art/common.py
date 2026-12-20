"""Nucleo compartilhado do pipeline de arte do Aldenor (fases 4-6+14).

Contrato (ver tools/art/README.md):
- tile logico 16x16; objetos multi-tile na mesma grade; ancora [0.5, 1.0]
  (pe/base, centro horizontal da pegada);
- atlas PNG + JSON com frames nomeados {x, y, w, h, anchor, layer, biome};
- manifesto assets/manifests/assets.json com procedencia completa;
- toda cor opaca pertence a assets/palettes/pedraverde.json uniao
  aldenor-master.json (functional-vfx so para VFX, nao usado aqui);
- alpha binario (0 ou 255): semitransparencia e defeito;
- deterministico: mesma entrada -> mesmos bytes (JSON ordenado, PNG sem
  metadados, packing ordenado por id).
"""
from __future__ import annotations

import colorsys
import hashlib
import json
import os
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[2]
TILE = 16
ANCHOR = [0.5, 1.0]
LAYERS = ("ground", "decor", "object", "actor", "overhead")
BIOME = "pedraverde"
PALETTE_ID = "pedraverde+aldenor-master"

# Fallback embutido (copia das rampas publicadas) para build offline fora do
# repo; dentro do repo a fonte e assets/palettes/*.json (outro dono).
_FALLBACK = {
    "outline": "#1C2416", "shadow": "#12100D",
    "ramps": {
        "ground": ["#2E3B22", "#42512C", "#5A6B38", "#75854A", "#93A45E"],
        "path": ["#4A3826", "#665032", "#84683F", "#A58554", "#C2A878"],
        "vegetation": ["#1E2E1C", "#2F4726", "#456334", "#5F7F42", "#7FA055"],
        "architecture": ["#5A2E22", "#7A3E2A", "#9A5636", "#B87348", "#D09A68"],
        "fluid": ["#1F3A3A", "#2E5450", "#43736B", "#5F9487", "#8FB8A6"],
        "accent": ["#7A5C22", "#B08D57", "#D9B878", "#E8C476"],
    },
    "coal": ["#12100D", "#171410", "#201B14", "#2A2318", "#3A3022"],
    "bronze": ["#4A3812", "#7A5C22", "#B08D57", "#D9B878", "#E8C476"],
    "ivory": ["#CBBFA5", "#E9D9B6", "#F6ECD6"],
    # Rampas Signature (frente D): separacao de material (docs/art/08).
    "signature": {
        "timber": ["#2A1D12", "#4A3826", "#6B5638", "#8A7350"],
        "plaster": ["#7E6F57", "#9A8262", "#BCA982", "#CBBFA5", "#E9D9B6"],
        "stoneWarm": ["#332E26", "#4E4638", "#6E6250", "#8D7F68", "#A99B80"],
        "roofLia": ["#5C3234", "#7E4542", "#9E6355", "#AE7A63"],
        "roofEldrin": ["#41334E", "#5A4767", "#726084", "#9683A6"],
        "roofForge": ["#3A2B1E", "#52402C", "#6B5638", "#85704A"],
        "ember": ["#5A2E22", "#9A5636", "#D98A3A", "#E8C476"],
        "coalExtra": ["#12100D", "#2A2318", "#3A3022", "#5C5344"],
    },
}


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def load_palette(repo: Path = REPO) -> dict:
    """Le assets/palettes/pedraverde.json + aldenor-master.json se existirem."""
    pal = json.loads(json.dumps(_FALLBACK))
    src = "embedded-fallback"
    pv = repo / "assets" / "palettes" / "pedraverde.json"
    master = repo / "assets" / "palettes" / "aldenor-master.json"
    if pv.exists():
        data = json.loads(pv.read_text(encoding="utf-8"))
        pal["outline"] = data.get("outline", pal["outline"])
        pal["shadow"] = data.get("shadow", pal["shadow"])
        for name, ramp in data.get("ramps", {}).items():
            pal["ramps"][name] = ramp
        if isinstance(data.get("signature"), dict):
            pal["signature"] = {k: v for k, v in data["signature"].items()
                                if isinstance(v, list)}
        src = "assets/palettes/pedraverde.json"
    if master.exists():
        data = json.loads(master.read_text(encoding="utf-8"))
        for key in ("coal", "bronze", "ivory"):
            if key in data:
                pal[key] = data[key]
        src += "+aldenor-master.json"
    pal["_source"] = src
    colors: set[tuple[int, int, int]] = set()
    colors.add(hex_rgb(pal["outline"])); colors.add(hex_rgb(pal["shadow"]))
    for ramp in pal["ramps"].values():
        colors.update(hex_rgb(c) for c in ramp)
    for key in ("coal", "bronze", "ivory"):
        colors.update(hex_rgb(c) for c in pal[key])
    for ramp in pal.get("signature", {}).values():
        colors.update(hex_rgb(c) for c in ramp)
    pal["_colors"] = colors
    return pal


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(Path(path).read_bytes())


def write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    path.write_text(text, encoding="utf-8")


def save_png(img: Image.Image, path: Path) -> None:
    """PNG deterministico: RGBA, sem metadados, compressao fixa."""
    path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGBA").save(path, format="PNG", optimize=False, compress_level=9)


def png_bytes(img: Image.Image) -> bytes:
    import io
    buf = io.BytesIO()
    img.convert("RGBA").save(buf, format="PNG", optimize=False, compress_level=9)
    return buf.getvalue()


def _ramp_pick(ramp: list[str], lum: float) -> tuple[int, int, int]:
    """lum 0..1 -> degrau da rampa (sombra->luz), limiares fixos."""
    n = len(ramp)
    idx = min(n - 1, max(0, int(lum * n)))
    return hex_rgb(ramp[idx])


def recolor_pixel(rgb: tuple[int, int, int], pal: dict, hint: str = "vegetation") -> tuple[int, int, int]:
    """Mapeia uma cor de origem para a paleta fechada, por familia de matiz.

    Deterministico e sem estado: mesma cor + mesmo hint -> mesmo destino.
    O hint decide a rampa dos verdes (ground x vegetation) e dos marrons
    (path x architecture); o resto e classificado pelo matiz/saturacao.
    """
    r, g, b = (c / 255.0 for c in rgb)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    # Sombra profunda / contorno: nunca preto puro.
    if lum < 0.055:
        return hex_rgb(pal["shadow"])
    if lum < 0.11 and s < 0.45:
        return hex_rgb(pal["outline"])
    ramps = pal["ramps"]
    if s < 0.13:  # neutro: carvao -> marfim
        neutral = pal["coal"] + pal["ivory"]
        return _ramp_pick(neutral, lum ** 0.8)
    hue = h * 360.0
    if hint == "path-flat" and 55 <= hue < 175:
        # terra/pedra lisa: mancha verde da origem vira sombra do caminho
        return hex_rgb(ramps["path"][1])
    if 55 <= hue < 175:  # verde / verde-amarelado
        if hint == "architecture-clean":
            # casa habitada: musgo vira palha clara (separa do madeirame)
            return _ramp_pick(ramps["path"], min(1.0, lum * 1.15))
        if hint == "path-light":
            return hex_rgb(ramps["path"][2])
        ramp = ramps["ground"] if hint == "ground" else ramps["vegetation"]
        return _ramp_pick(ramp, min(1.0, lum * (0.92 if hint == "ground" else 1.08)))
    if 175 <= hue < 265:  # azul / ciano -> fluido (nunca ciano arcade)
        return _ramp_pick(ramps["fluid"], min(1.0, lum * 1.15))
    if 265 <= hue < 330:  # roxo -> carvao quente (sem rampa roxa no bioma)
        return _ramp_pick(pal["coal"] + [pal["ramps"]["architecture"][0]], lum)
    if hue >= 330 or hue < 14:  # vermelho / rosa
        if lum > 0.62:  # rosa claro (pele do porco, petala) -> caminho claro
            return _ramp_pick(ramps["path"], lum)
        return _ramp_pick(ramps["architecture"], min(1.0, lum * 1.3))
    if hue < 48:  # laranja / marrom / terracota
        if hint == "path-light":
            # caminho da clareira um degrau acima: le contra a grama
            return _ramp_pick(ramps["path"],
                              min(1.0, max(0.0, (lum - 0.22) * 1.35) + 0.2))
        if hint in ("path", "path-flat", "ground"):
            # contraste esticado: os dois marrons da origem nao colapsam
            return _ramp_pick(ramps["path"], min(1.0, max(0.0, (lum - 0.22) * 1.35)))
        return _ramp_pick(ramps["architecture"], min(1.0, lum * 1.15))
    # amarelo (48-55): bronze/acento, orcado
    return _ramp_pick(ramps["accent"], min(1.0, lum * 1.1))


def recolor_image(img: Image.Image, pal: dict, hint: str = "vegetation") -> tuple[Image.Image, dict]:
    """Recolore + binariza alpha. Retorna (imagem, estatisticas)."""
    img = img.convert("RGBA")
    cache: dict[tuple[int, int, int], tuple[int, int, int]] = {}
    out = Image.new("RGBA", img.size)
    semi = 0
    src_colors: set = set()
    dst = []
    for (r, g, b, a) in img.getdata():
        if a < 128:
            if a:
                semi += 1
            dst.append((0, 0, 0, 0))
            continue
        if a != 255:
            semi += 1
        src_colors.add((r, g, b))
        mapped = cache.get((r, g, b))
        if mapped is None:
            mapped = recolor_pixel((r, g, b), pal, hint)
            cache[(r, g, b)] = mapped
        dst.append(mapped + (255,))
    out.putdata(dst)
    stats = {"source_colors": len(src_colors),
             "result_colors": len(set(cache.values())),
             "semi_transparent_fixed": semi}
    return out, stats


def quantize_image(img: Image.Image, pal: dict, hint: str = "vegetation") -> Image.Image:
    """Originais ja nascem na paleta: cor valida fica, fora da paleta mapeia."""
    img = img.convert("RGBA")
    out = Image.new("RGBA", img.size)
    dst = []
    for (r, g, b, a) in img.getdata():
        if a < 128:
            dst.append((0, 0, 0, 0))
        elif (r, g, b) in pal["_colors"]:
            dst.append((r, g, b, 255))
        else:
            dst.append(recolor_pixel((r, g, b), pal, hint) + (255,))
    out.putdata(dst)
    return out


def pad_to_tile(img: Image.Image) -> Image.Image:
    """Preenche (transparente) ate multiplo de 16, ancorado no pe/centro."""
    w, h = img.size
    nw = max(TILE, ((w + TILE - 1) // TILE) * TILE)
    nh = max(TILE, ((h + TILE - 1) // TILE) * TILE)
    if (nw, nh) == (w, h):
        return img
    out = Image.new("RGBA", (nw, nh), (0, 0, 0, 0))
    out.alpha_composite(img, ((nw - w) // 2, nh - h))
    return out


def cache_dir() -> Path:
    env = os.environ.get("ALDENOR_ART_CACHE")
    if env:
        return Path(env)
    return Path.home() / ".cache" / "aldenor-art"


def load_sources(repo: Path = REPO) -> dict:
    return json.loads((repo / "tools" / "art" / "sources.json").read_text(encoding="utf-8"))
