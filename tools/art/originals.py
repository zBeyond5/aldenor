"""Assets originais da bancada Pillow (variante C hibrida).

Desenhados por codigo na grade logica 16, luz do noroeste, paleta fechada
Pedraverde + mestra (assets/palettes/). Cada funcao devolve um frame RGBA
com alpha binario e dimensoes multiplas de 16; a ancora e sempre o pe
[0.5, 1.0], entao copas/telhados transbordam para o norte dentro do frame.
Iteracoes e rejeicoes registradas em assets/catalog/rejections.md.
"""
from __future__ import annotations

import hashlib

from PIL import Image, ImageDraw

# Paleta fechada (copia dos hex publicados; process.py quantiza de novo
# contra assets/palettes/*.json como rede de seguranca).
OUTLINE = (28, 36, 22, 255)      # #1C2416
SHADOW = (18, 16, 13, 255)       # #12100D
COAL = [(18, 16, 13, 255), (23, 20, 16, 255), (32, 27, 20, 255),
        (42, 35, 24, 255), (58, 48, 34, 255)]
IVORY = [(203, 191, 165, 255), (233, 217, 182, 255), (246, 236, 214, 255)]
BRONZE = [(74, 56, 18, 255), (122, 92, 34, 255), (176, 141, 87, 255),
          (217, 184, 120, 255), (232, 196, 118, 255)]
GROUND = [(46, 59, 34, 255), (66, 81, 44, 255), (90, 107, 56, 255),
          (117, 133, 74, 255), (147, 164, 94, 255)]
PATH = [(74, 56, 38, 255), (102, 80, 50, 255), (132, 104, 63, 255),
        (165, 133, 84, 255), (194, 168, 120, 255)]
VEG = [(30, 46, 28, 255), (47, 71, 38, 255), (69, 99, 52, 255),
       (95, 127, 66, 255), (127, 160, 85, 255)]
ARCH = [(90, 46, 34, 255), (122, 62, 42, 255), (154, 86, 54, 255),
        (184, 115, 72, 255), (208, 154, 104, 255)]
FLUID = [(31, 58, 58, 255), (46, 84, 80, 255), (67, 115, 107, 255),
         (95, 148, 135, 255), (143, 184, 166, 255)]


def _canvas(w: int, h: int) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def _speckle(d: ImageDraw.ImageDraw, box, colors, density: float, seed: str,
             wrap: int | None = None) -> None:
    """Ruido deterministico por hash de coordenada (sem RNG global)."""
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        for x in range(x0, x1):
            hx, hy = (x % wrap, y % wrap) if wrap else (x, y)
            digest = hashlib.sha256(f"{seed}:{hx}:{hy}".encode()).digest()
            if digest[0] / 255.0 < density:
                d.point((x, y), fill=colors[digest[1] % len(colors)])


def _roof(d, x0, y0, x1, y1, ramp=ARCH):
    """Telhado trapezoidal com fileiras de telha; luz NW (claro a esquerda)."""
    d.polygon([(x0 + 6, y0), (x1 - 6, y0), (x1, y1), (x0, y1)], fill=ramp[1])
    rows = max(2, (y1 - y0) // 5)
    for i in range(rows):
        yy = y0 + 3 + i * 5
        if yy >= y1 - 1:
            break
        inset = max(0, 6 - int(6 * (yy - y0) / max(1, y1 - y0)))
        d.line([(x0 + inset, yy), (x1 - inset, yy)], fill=ramp[1])
        for x in range(x0 + inset + (3 if i % 2 else 0), x1 - inset, 6):
            d.point((x, yy + 2), fill=ramp[3])
    # vertente NW clara, SE em sombra
    d.polygon([(x0 + 6, y0), ((x0 + x1) // 2, y0), ((x0 + x1) // 2, y1), (x0, y1)],
              fill=ramp[2])
    for i in range(rows):
        yy = y0 + 3 + i * 5
        if yy >= y1 - 1:
            break
        inset = max(0, 6 - int(6 * (yy - y0) / max(1, y1 - y0)))
        d.line([(x0 + inset, yy), ((x0 + x1) // 2, yy)], fill=ramp[1])
        for x in range(x0 + inset + (3 if i % 2 else 0), (x0 + x1) // 2, 6):
            d.point((x, yy + 2), fill=ramp[3])
    d.line([(x0, y1 - 1), (x1, y1 - 1)], fill=ramp[0])          # beiral
    d.line([(x0 + 6, y0), (x1 - 6, y0)], fill=ramp[4])          # cumeeira


def _window(d, x, y, lit=True):
    d.rectangle([x, y, x + 6, y + 8], fill=COAL[3])
    d.rectangle([x + 1, y + 1, x + 5, y + 7], fill=BRONZE[4] if lit else FLUID[1])
    d.line([(x + 3, y + 1), (x + 3, y + 7)], fill=COAL[3])
    d.line([(x + 1, y + 4), (x + 5, y + 4)], fill=COAL[3])
    if lit:
        d.point((x + 2, y + 2), fill=IVORY[2])


def _door(d, x, y, w=10, h=16):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=PATH[0])
    for i in range(1, w, 3):
        d.line([(x + i, y + 1), (x + i, y + h - 2)], fill=PATH[1])
    d.rectangle([x, y, x + w - 1, y + 2], fill=PATH[2])
    d.point((x + w - 3, y + h // 2), fill=BRONZE[3])            # macaneta
    d.line([(x - 1, y + h - 1), (x + w, y + h - 1)], fill=PATH[3])  # soleira


def house_original_01():
    """Casa de enxaimel 4x4: reboco marfim, vigas, telha terracota."""
    img, d = _canvas(64, 64)
    d.rectangle([46, 2, 52, 14], fill=PATH[2])                  # chamine
    d.rectangle([45, 1, 53, 3], fill=PATH[1])
    d.point((48, 6), fill=PATH[3]); d.point((50, 10), fill=PATH[1])
    _roof(d, 2, 6, 61, 30)
    d.rectangle([6, 30, 57, 63], fill=IVORY[0])                 # parede
    _speckle(d, (7, 31, 57, 58), [IVORY[1]], 0.08, "casa1-reboco")
    for x in (6, 20, 42, 55):                                   # vigas verticais
        d.rectangle([x, 30, x + 2, 58], fill=PATH[0])
    d.rectangle([6, 30, 57, 32], fill=PATH[0])                  # viga do beiral
    d.rectangle([6, 44, 57, 45], fill=PATH[1])
    d.line([(8, 44), (19, 33)], fill=PATH[0])                   # diagonais
    d.line([(44, 44), (55, 33)], fill=PATH[0])
    d.rectangle([6, 58, 57, 63], fill=PATH[1])                  # base de pedra
    _speckle(d, (6, 58, 58, 64), [PATH[2], PATH[0]], 0.35, "casa1-pedra")
    _window(d, 10, 35); _window(d, 47, 35); _window(d, 10, 48, lit=False)
    _door(d, 27, 48)
    d.rectangle([44, 52, 53, 55], fill=PATH[0])                 # floreira
    for x in range(45, 53, 2):
        d.point((x, 51), fill=VEG[3]); d.point((x + 1, 50), fill=BRONZE[4])
    d.line([(6, 63), (57, 63)], fill=SHADOW)
    return img


def house_original_02():
    """Casa estreita 3x4: telhado ingreme, janela redonda, porta lateral."""
    img, d = _canvas(48, 64)
    _roof(d, 1, 2, 46, 34)
    d.ellipse([19, 12, 28, 21], fill=COAL[3])                   # janela redonda
    d.ellipse([20, 13, 27, 20], fill=BRONZE[4])
    d.line([(23, 13), (23, 20)], fill=COAL[3])
    d.line([(20, 16), (27, 16)], fill=COAL[3])
    d.rectangle([5, 34, 42, 63], fill=IVORY[1])
    _speckle(d, (6, 35, 42, 58), [IVORY[0]], 0.08, "casa2-reboco")
    d.rectangle([5, 34, 42, 36], fill=PATH[0])
    for x in (5, 40):
        d.rectangle([x, 34, x + 2, 58], fill=PATH[0])
    d.rectangle([5, 58, 42, 63], fill=PATH[2])
    _speckle(d, (5, 58, 43, 64), [PATH[1], PATH[3]], 0.35, "casa2-pedra")
    _door(d, 9, 47)
    _window(d, 30, 40); _window(d, 30, 51, lit=False)
    d.line([(5, 63), (42, 63)], fill=SHADOW)
    return img


def market_stall():
    """Barraca de mercado 3x3: toldo listrado, balcao, mercadorias."""
    img, d = _canvas(48, 48)
    for x in (4, 42):
        d.rectangle([x, 14, x + 2, 47], fill=PATH[0])           # postes
    for i, x in enumerate(range(1, 47, 6)):                     # toldo
        d.polygon([(x, 4), (x + 6, 4), (x + 7, 15), (x - 1, 15)],
                  fill=ARCH[2] if i % 2 else IVORY[1])
    d.line([(0, 15), (47, 15)], fill=ARCH[0])
    for x in range(2, 47, 6):                                   # festao do toldo
        d.point((x, 16), fill=ARCH[1])
    d.rectangle([5, 32, 42, 47], fill=PATH[2])                  # balcao
    for y in (36, 41):
        d.line([(5, y), (42, y)], fill=PATH[0])
    d.rectangle([4, 30, 43, 32], fill=PATH[3])                  # tampo
    for x, col in [(8, ARCH[3]), (14, GROUND[4]), (20, BRONZE[3]),
                   (27, ARCH[4]), (34, VEG[4])]:                # mercadorias
        d.ellipse([x, 24, x + 6, 30], fill=col)
        d.point((x + 2, 25), fill=IVORY[2])
    d.rectangle([36, 38, 41, 45], fill=PATH[2])                 # caixote lateral
    d.line([(36, 38), (41, 45)], fill=PATH[0])
    return img


def tree_trunk():
    img, d = _canvas(32, 32)
    d.polygon([(11, 4), (21, 4), (23, 30), (9, 30)], fill=PATH[1])
    d.polygon([(11, 4), (16, 4), (16, 30), (9, 30)], fill=PATH[2])  # luz NW
    for x, y0, y1 in [(14, 8, 26), (18, 6, 28), (15, 14, 30)]:
        d.line([(x, y0), (x, y1)], fill=PATH[0])
    d.polygon([(11, 30), (4, 32), (12, 32)], fill=PATH[1])      # raizes
    d.polygon([(21, 30), (28, 32), (20, 32)], fill=PATH[0])
    d.line([(13, 6), (7, 0)], fill=PATH[1])                     # galhos
    d.line([(19, 6), (25, 1)], fill=PATH[0])
    d.ellipse([17, 18, 20, 22], fill=PATH[0])                   # no
    return img


def tree_canopy():
    """Copa 3x4 (overhead): ancora no pe do tronco, base transparente."""
    img, d = _canvas(48, 64)
    blobs = [(24, 20, 17), (12, 28, 11), (36, 28, 11), (24, 34, 13)]
    for cx, cy, r in blobs:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=VEG[2])
    for cx, cy, r in blobs:                                     # massa media
        d.ellipse([cx - r + 3, cy - r + 2, cx + r - 4, cy + r - 5], fill=VEG[3])
    for cx, cy, r in blobs:                                     # luz NW
        d.ellipse([cx - r + 4, cy - r + 3, cx + 2, cy + 2], fill=VEG[4])
    _speckle(d, (2, 2, 46, 46), [VEG[4], VEG[1]], 0.06, "copa")
    # recorta o speckle fora da silhueta redesenhando alpha pela mascara
    mask = Image.new("L", (48, 64), 0)
    md = ImageDraw.Draw(mask)
    for cx, cy, r in blobs:
        md.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    img.putalpha(mask)
    d = ImageDraw.Draw(img)
    for x, y in [(14, 12), (30, 8), (38, 22), (10, 30)]:        # frutos raros
        d.point((x, y), fill=BRONZE[3])
    return img


def pine_original():
    img, d = _canvas(32, 64)
    d.rectangle([14, 52, 17, 63], fill=PATH[0])
    tiers = [(16, 2, 7, 20), (16, 14, 11, 34), (16, 28, 14, 50)]
    for cx, top, half, base in tiers:
        d.polygon([(cx, top), (cx - half, base), (cx + half, base)], fill=VEG[2])
        d.polygon([(cx, top), (cx - half, base), (cx, base)], fill=VEG[3])
        for i in range(3):
            y = top + 6 + i * 6
            if y < base:
                w = int(half * (y - top) / max(1, base - top))
                d.line([(cx - w, y), (cx + w, y)], fill=VEG[0])
    _speckle(d, (2, 4, 30, 50), [VEG[3]], 0.05, "pinheiro")
    mask = Image.new("L", (32, 64), 0)
    md = ImageDraw.Draw(mask)
    for cx, top, half, base in tiers:
        md.polygon([(cx, top), (cx - half, base), (cx + half, base)], fill=255)
    md.rectangle([14, 52, 17, 63], fill=255)
    img.putalpha(mask)
    return img


def _blob(img, d, box, ramp, seed):
    d.ellipse(box, fill=ramp[1])
    x0, y0, x1, y1 = box
    d.ellipse([x0 + 2, y0 + 1, x1 - 4, y1 - 4], fill=ramp[2])
    d.ellipse([x0 + 3, y0 + 2, (x0 + x1) // 2, (y0 + y1) // 2], fill=ramp[3])
    _speckle(d, box, [ramp[4], ramp[0]], 0.10, seed)
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse(box, fill=255)
    alpha = img.getchannel("A")
    img.putalpha(Image.composite(alpha, mask, mask))


def bush_original():
    img, d = _canvas(16, 16)
    _blob(img, d, (1, 3, 14, 15), VEG, "arbusto")
    d.point((5, 7), fill=BRONZE[4]); d.point((10, 10), fill=IVORY[1])
    return img


def flowers_original():
    img, d = _canvas(16, 16)
    for x, y in [(3, 12), (7, 10), (11, 13), (5, 14), (13, 9)]:
        d.line([(x, y + 3), (x, y)], fill=VEG[2])
        for dx, dy in [(0, -1), (-1, 0), (1, 0), (0, 1)]:
            d.point((x + dx, y + dy), fill=IVORY[2])
        d.point((x, y), fill=BRONZE[4])
    _speckle(d, (0, 10, 16, 16), [VEG[3]], 0.12, "flores-grama")
    return img


def grass_tuft_original():
    img, d = _canvas(16, 16)
    for x, h, lean in [(3, 9, -2), (6, 12, -1), (8, 10, 0), (11, 12, 1), (13, 8, 2)]:
        d.line([(x, 15), (x + lean, 15 - h)], fill=VEG[2])
        d.line([(x + 1, 15), (x + 1 + lean, 16 - h)], fill=VEG[3])
    d.line([(2, 15), (14, 15)], fill=VEG[1])
    return img


def rock_original():
    img, d = _canvas(16, 16)
    d.polygon([(2, 15), (3, 7), (8, 3), (13, 6), (14, 15)], fill=PATH[2])
    d.polygon([(3, 7), (8, 3), (8, 15), (2, 15)], fill=PATH[3])
    d.line([(8, 3), (10, 10), (13, 12)], fill=PATH[1])
    d.point((6, 6), fill=IVORY[0]); d.point((11, 8), fill=PATH[4])
    d.line([(2, 15), (14, 15)], fill=PATH[0])
    _speckle(d, (3, 5, 14, 15), [VEG[2]], 0.06, "pedra-musgo")
    return img


def stump_original():
    img, d = _canvas(16, 16)
    d.rectangle([3, 6, 12, 15], fill=PATH[1])
    d.ellipse([3, 3, 12, 8], fill=PATH[4])
    d.ellipse([5, 4, 10, 7], fill=PATH[3])
    d.point((7, 5), fill=PATH[2])
    for x in (5, 8, 11):
        d.line([(x, 8), (x, 14)], fill=PATH[0])
    d.polygon([(3, 15), (0, 16), (4, 16)], fill=PATH[1])
    d.polygon([(12, 15), (15, 16), (11, 16)], fill=PATH[0])
    return img


def fence_h():
    img, d = _canvas(32, 16)
    d.rectangle([0, 5, 31, 7], fill=PATH[2])
    d.rectangle([0, 10, 31, 12], fill=PATH[1])
    for x in (2, 14, 26):
        d.rectangle([x, 2, x + 3, 15], fill=PATH[1])
        d.rectangle([x, 2, x + 3, 4], fill=PATH[3])
        d.point((x + 1, 6), fill=COAL[2])
    return img


def fence_v():
    img, d = _canvas(16, 32)
    d.rectangle([6, 0, 8, 31], fill=PATH[2])
    d.rectangle([10, 0, 11, 31], fill=PATH[1])
    for y in (2, 14, 26):
        d.rectangle([4, y, 12, y + 3], fill=PATH[1])
        d.rectangle([4, y, 6, y + 3], fill=PATH[3])
    return img


def gate_original():
    img, d = _canvas(32, 32)
    for x in (2, 26):
        d.rectangle([x, 6, x + 3, 31], fill=PATH[0])
        d.rectangle([x - 1, 4, x + 4, 6], fill=PATH[2])
    d.rectangle([2, 8, 29, 10], fill=PATH[1])                   # travessa
    for x in range(8, 25, 4):
        d.rectangle([x, 12, x + 2, 29], fill=PATH[2])
        d.polygon([(x, 12), (x + 2, 12), (x + 1, 9)], fill=PATH[3])
    d.rectangle([7, 20, 24, 22], fill=PATH[0])
    d.point((22, 21), fill=BRONZE[3])
    return img


def lantern(frame: int):
    img, d = _canvas(16, 32)
    d.rectangle([7, 10, 8, 31], fill=COAL[3])                   # poste
    d.rectangle([5, 29, 10, 31], fill=COAL[2])
    d.polygon([(3, 3), (12, 3), (10, 0), (5, 0)], fill=ARCH[1])  # capuz
    d.rectangle([4, 3, 11, 11], fill=COAL[2])
    d.rectangle([5, 4, 10, 10], fill=BRONZE[2])
    if frame == 0:
        d.ellipse([6, 5, 9, 9], fill=BRONZE[4])
        d.point((7, 6), fill=IVORY[2])
    else:
        d.ellipse([7, 6, 9, 10], fill=BRONZE[4])
        d.point((8, 7), fill=IVORY[2])
    return img


def well_original():
    img, d = _canvas(32, 32)
    for x in (3, 26):
        d.rectangle([x, 8, x + 2, 26], fill=PATH[0])
    _roof(d, 1, 1, 30, 9)
    d.ellipse([4, 18, 27, 31], fill=PATH[2])                    # anel de pedra
    d.ellipse([7, 20, 24, 28], fill=SHADOW)
    d.ellipse([9, 21, 22, 27], fill=FLUID[1])                   # agua
    d.point((12, 23), fill=FLUID[4]); d.point((18, 25), fill=FLUID[3])
    _speckle(d, (4, 20, 28, 32), [PATH[3], PATH[1]], 0.18, "poco-pedra")
    d.line([(15, 9), (15, 19)], fill=COAL[3])                   # corda
    d.rectangle([13, 16, 17, 20], fill=PATH[1])                 # balde
    return img


def barrel_original():
    img, d = _canvas(16, 16)
    d.polygon([(4, 2), (11, 2), (13, 8), (11, 15), (4, 15), (2, 8)], fill=PATH[2])
    d.ellipse([4, 1, 11, 5], fill=PATH[4])
    d.ellipse([6, 2, 9, 4], fill=PATH[3])
    for y in (6, 12):
        d.line([(3, y), (12, y)], fill=COAL[3])                 # aros
    for x in (6, 9):
        d.line([(x, 5), (x, 14)], fill=PATH[1])
    return img


def crate_original():
    img, d = _canvas(16, 16)
    d.rectangle([2, 3, 13, 15], fill=PATH[2])
    d.rectangle([2, 3, 13, 5], fill=PATH[3])
    d.line([(2, 3), (13, 15)], fill=PATH[0])
    d.line([(13, 3), (2, 15)], fill=PATH[0])
    d.rectangle([2, 3, 13, 15], outline=PATH[0])
    return img


def cart_original():
    img, d = _canvas(48, 32)
    d.rectangle([6, 8, 38, 22], fill=PATH[2])                   # cacamba
    for y in (12, 17):
        d.line([(6, y), (38, y)], fill=PATH[0])
    d.rectangle([5, 6, 39, 9], fill=PATH[3])
    for x, col in [(10, GROUND[3]), (18, GROUND[4]), (26, PATH[4])]:  # feno
        d.ellipse([x, 0, x + 10, 8], fill=col)
    for cx in (13, 33):                                         # rodas
        d.ellipse([cx - 6, 18, cx + 6, 31], outline=PATH[0], width=2)
        d.line([(cx - 5, 24), (cx + 5, 24)], fill=PATH[1])
        d.line([(cx, 19), (cx, 30)], fill=PATH[1])
        d.point((cx, 24), fill=BRONZE[2])
    d.line([(38, 16), (47, 20)], fill=PATH[0])                  # varal
    d.line([(38, 20), (47, 23)], fill=PATH[0])
    return img


def signpost():
    img, d = _canvas(16, 32)
    d.rectangle([7, 6, 8, 31], fill=PATH[0])
    d.polygon([(2, 4), (13, 4), (15, 7), (13, 10), (2, 10)], fill=PATH[3])
    d.polygon([(13, 13), (2, 13), (0, 16), (2, 19), (13, 19)], fill=PATH[2])
    d.line([(4, 7), (11, 7)], fill=PATH[0])
    d.line([(4, 16), (11, 16)], fill=PATH[0])
    d.point((7, 5), fill=COAL[2]); d.point((7, 14), fill=COAL[2])
    return img


def haystack():
    img, d = _canvas(32, 32)
    d.polygon([(16, 2), (30, 30), (2, 30)], fill=PATH[3])
    d.polygon([(16, 2), (16, 30), (2, 30)], fill=PATH[4])
    for i in range(5):
        y = 8 + i * 5
        w = int(14 * (y - 2) / 28)
        d.line([(16 - w, y), (16 + w, y)], fill=PATH[2])
    _speckle(d, (4, 6, 28, 30), [BRONZE[3], PATH[2]], 0.12, "feno")
    mask = Image.new("L", (32, 32), 0)
    ImageDraw.Draw(mask).polygon([(16, 2), (30, 30), (2, 30)], fill=255)
    img.putalpha(mask)
    d = ImageDraw.Draw(img)
    d.line([(16, 2), (16, 6)], fill=PATH[0])                    # estaca
    return img


def smoke(frame: int):
    img, d = _canvas(16, 16)
    if frame == 0:
        _blob(img, d, (3, 6, 12, 15), [IVORY[0], IVORY[0], IVORY[1], IVORY[2], IVORY[2]], "fumaca0")
    else:
        _blob(img, d, (1, 3, 14, 14), [IVORY[0], IVORY[0], IVORY[1], IVORY[2], IVORY[2]], "fumaca1")
    return img


def _tile(base, speck_colors, density, seed, blades=False):
    img, d = _canvas(16, 16)
    d.rectangle([0, 0, 15, 15], fill=base)
    _speckle(d, (0, 0, 16, 16), speck_colors, density, seed, wrap=16)
    if blades:
        for x, y in [(2, 5), (9, 11), (13, 3), (5, 14)]:
            d.line([(x, y + 2), (x, y)], fill=VEG[3])
            d.point((x + 1, y + 1), fill=VEG[4])
    return img


def grass_original_01():
    return _tile(GROUND[3], [GROUND[2], GROUND[4]], 0.16, "grama-orig-1", blades=True)


def grass_original_02():
    return _tile(GROUND[3], [GROUND[4], GROUND[2]], 0.10, "grama-orig-2", blades=True)


def dirt_original():
    img = _tile(PATH[2], [PATH[1], PATH[3]], 0.18, "terra-orig")
    d = ImageDraw.Draw(img)
    for x, y in [(3, 6), (11, 12), (13, 3)]:
        d.point((x, y), fill=PATH[4]); d.point((x + 1, y), fill=PATH[1])
    return img


def cobble_original():
    img, d = _canvas(16, 16)
    d.rectangle([0, 0, 15, 15], fill=PATH[0])
    stones = [(0, 0), (8, 0), (4, 5), (12, 5), (0, 10), (8, 10)]
    for i, (x, y) in enumerate(stones):
        col = PATH[2] if i % 2 else PATH[3]
        d.rounded_rectangle([x - 3, y, x + 4, y + 4], radius=2, fill=col)
        d.rounded_rectangle([x + 13, y, x + 20, y + 4], radius=2, fill=col)  # wrap
        d.point(((x + 1) % 16, y + 1), fill=PATH[4])
    return img


def bridge_tile():
    img, d = _canvas(16, 16)
    d.rectangle([0, 0, 15, 15], fill=PATH[1])
    for y in (0, 5, 10):
        d.rectangle([0, y, 15, y + 4], fill=PATH[2])
        d.line([(0, y), (15, y)], fill=PATH[3])
    for x in (3, 12):
        d.point((x, 2), fill=COAL[2]); d.point((x, 12), fill=COAL[2])
    return img


def water_tile(frame: int):
    img, d = _canvas(16, 16)
    d.rectangle([0, 0, 15, 15], fill=FLUID[2])
    _speckle(d, (0, 0, 16, 16), [FLUID[1], FLUID[3]], 0.14, "agua", wrap=16)
    off = frame * 4
    for x, y in [(2, 4), (9, 9), (5, 13)]:
        xx = (x + off) % 14
        d.line([(xx, y), (xx + 2, y)], fill=FLUID[4])
    return img


def stone_wall_tile():
    img, d = _canvas(16, 16)
    d.rectangle([0, 0, 15, 15], fill=PATH[1])
    for row, y in enumerate((0, 5, 10)):
        off = 4 if row % 2 else 0
        for x in range(-8, 16, 8):
            d.rectangle([x + off, y, x + off + 7, y + 4], fill=PATH[2])
            d.line([(x + off, y), (x + off + 7, y)], fill=PATH[3])
    _speckle(d, (0, 0, 16, 16), [VEG[2]], 0.05, "muro-musgo", wrap=16)
    return img


# id -> (funcao, camada, colisao, animacao|None, seamless)
def _solid(tiles, note=None):
    c = {"type": "solid", "tiles": tiles}
    if note:
        c["note"] = note
    return c


ORIGINALS = {
    "pedraverde/house-original-01": (house_original_01, "object",
        _solid([[0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [3, 3]],
               "pegada 4x2; porta (2,3) livre"), None, False),
    "pedraverde/house-original-02": (house_original_02, "object",
        _solid([[0, 2], [1, 2], [2, 2], [1, 3], [2, 3]],
               "pegada 3x2; porta (0,3) livre"), None, False),
    "pedraverde/market-stall": (market_stall, "object",
        _solid([[0, 2], [1, 2], [2, 2]]), None, False),
    "pedraverde/tree-trunk-original": (tree_trunk, "object",
        _solid([[0, 1], [1, 1]]), None, False),
    "pedraverde/tree-canopy-original": (tree_canopy, "overhead",
        "none", None, False),
    "pedraverde/pine-original": (pine_original, "object",
        _solid([[0, 3], [1, 3]]), None, False),
    "pedraverde/bush-original": (bush_original, "decor", "none", None, False),
    "pedraverde/flowers-original": (flowers_original, "decor", "none", None, False),
    "pedraverde/grass-tuft-original": (grass_tuft_original, "decor", "none", None, False),
    "pedraverde/rock-original": (rock_original, "object", _solid([[0, 0]]), None, False),
    "pedraverde/stump-original": (stump_original, "object", _solid([[0, 0]]), None, False),
    "pedraverde/fence-h-original": (fence_h, "object", _solid([[0, 0], [1, 0]]), None, False),
    "pedraverde/fence-v-original": (fence_v, "object", _solid([[0, 0], [0, 1]]), None, False),
    "pedraverde/gate-original": (gate_original, "object",
        _solid([[0, 1], [1, 1]], "portao fechado; abrir e regra do jogo, nao da arte"), None, False),
    "pedraverde/lantern-0": (lambda: lantern(0), "object", _solid([[0, 1]]),
        {"group": "lantern-flicker", "frame": 0, "frames": 2, "fps": 6, "loop": True}, False),
    "pedraverde/lantern-1": (lambda: lantern(1), "object", _solid([[0, 1]]),
        {"group": "lantern-flicker", "frame": 1, "frames": 2, "fps": 6, "loop": True}, False),
    "pedraverde/well-original": (well_original, "object",
        _solid([[0, 1], [1, 1]]), None, False),
    "pedraverde/barrel-original": (barrel_original, "object", _solid([[0, 0]]), None, False),
    "pedraverde/crate-original": (crate_original, "object", _solid([[0, 0]]), None, False),
    "pedraverde/cart-original": (cart_original, "object",
        _solid([[0, 1], [1, 1], [2, 1]]), None, False),
    "pedraverde/signpost-original": (signpost, "object", _solid([[0, 1]]), None, False),
    "pedraverde/haystack-original": (haystack, "object",
        _solid([[0, 1], [1, 1]]), None, False),
    "pedraverde/chimney-smoke-0": (lambda: smoke(0), "overhead", "none",
        {"group": "chimney-smoke", "frame": 0, "frames": 2, "fps": 2, "loop": True}, False),
    "pedraverde/chimney-smoke-1": (lambda: smoke(1), "overhead", "none",
        {"group": "chimney-smoke", "frame": 1, "frames": 2, "fps": 2, "loop": True}, False),
    "pedraverde/grass-original-01": (grass_original_01, "ground", "none", None, True),
    "pedraverde/grass-original-02": (grass_original_02, "ground", "none", None, True),
    "pedraverde/dirt-original": (dirt_original, "ground", "none", None, True),
    "pedraverde/cobble-original": (cobble_original, "ground", "none", None, True),
    "pedraverde/bridge-plank-original": (bridge_tile, "ground", "none", None, True),
    "pedraverde/water-0": (lambda: water_tile(0), "ground",
        {"type": "solid", "tiles": [[0, 0]], "note": "agua bloqueia a pe; ponte e outro tile"},
        {"group": "water-flow", "frame": 0, "frames": 2, "fps": 3, "loop": True}, True),
    "pedraverde/water-1": (lambda: water_tile(1), "ground",
        {"type": "solid", "tiles": [[0, 0]], "note": "agua bloqueia a pe; ponte e outro tile"},
        {"group": "water-flow", "frame": 1, "frames": 2, "fps": 3, "loop": True}, True),
    "pedraverde/stone-wall-original": (stone_wall_tile, "object",
        _solid([[0, 0]]), None, True),
}
