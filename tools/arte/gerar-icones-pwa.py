#!/usr/bin/env python3
"""Gera os ícones PWA a partir da logo aprovada (r12, 128x128 pixel art).

Fonte única: src/pwa/logo-128.png. Escala nearest para não borrar o pixel;
maskable com a logo a 75% (384/512) dentro da safe zone de 80%.
Uso: python3 tools/gerar-icones-pwa.py
"""
from pathlib import Path
from PIL import Image

PWA = Path(__file__).resolve().parent.parent / "src" / "pwa"
logo = Image.open(PWA / "logo-128.png").convert("RGB")
assert logo.size == (128, 128), logo.size
bg = logo.getpixel((0, 0))

def save(im, name):
    im.save(PWA / name, optimize=True)
    print(name, im.size)

save(logo.resize((192, 192), Image.NEAREST), "icon-192.png")
save(logo.resize((512, 512), Image.NEAREST), "icon-512.png")
maskable = Image.new("RGB", (512, 512), bg)
maskable.paste(logo.resize((384, 384), Image.NEAREST), (64, 64))
save(maskable, "icon-maskable-512.png")
save(logo.resize((180, 180), Image.NEAREST), "apple-touch-icon.png")
save(logo.resize((32, 32), Image.NEAREST), "favicon-32.png")
