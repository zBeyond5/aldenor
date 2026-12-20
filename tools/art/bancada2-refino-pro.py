#!/usr/bin/env python3
"""Bancada2 V01: refino SOBRE os assets B Pro atuais.
Edita os proprios pixels: silhueta/alpha identicos, paleta viva
harmonizada (analogos quentes + verde vivo, sombra hue-shift
violeta, luz hue-shift ambar), clusters internos de material.
Nao desenha do zero; nao toca assets/sprites/pro (B preservada).
Saida: assets/sprites/pro-remaster/ + folha de bancada."""
import colorsys, hashlib, os
from PIL import Image

SRC = "assets/sprites/pro"
DST = "assets/sprites/pro-remaster"
os.makedirs(DST, exist_ok=True)

def vivid(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r/255, g/255, b/255)
    if s < 0.08:  # neutro: so valor, leve calor na luz
        v = min(1.0, v*1.06)
        return tuple(round(c*255) for c in colorsys.hsv_to_rgb(0.09, s*1.2, v))
    # hue-shift por luminosidade: sombra -> violeta, luz -> ambar
    if v < 0.45:
        target = 0.72  # violeta
        dh = ((target - h + 0.5) % 1.0) - 0.5
        h = (h + dh*0.10) % 1.0
    elif v > 0.72:
        target = 0.12  # ambar
        dh = ((target - h + 0.5) % 1.0) - 0.5
        h = (h + dh*0.08) % 1.0
    s = min(0.85, s*1.32 + 0.03)          # cores vivas
    v = min(1.0, 0.06 + v*1.02)           # rampa com folego
    return tuple(round(c*255) for c in colorsys.hsv_to_rgb(h, s, v))

def step(col, f):
    return tuple(max(0, min(255, round(c*f))) for c in col)

stats = []
for name in sorted(os.listdir(SRC)):
    if not name.endswith(".png"):
        continue
    im = Image.open(os.path.join(SRC, name)).convert("RGBA")
    px = im.load(); W, H = im.size
    orig = {(x, y): px[x, y] for y in range(H) for x in range(W)}
    for y in range(H):
        for x in range(W):
            r, g, b, a = orig[(x, y)]
            if a == 0:
                continue
            col = vivid(r, g, b)
            # cluster interno de material: vizinhos iguais (interior,
            # longe da silhueta) ganham degrau de rampa esparso
            interior = all(orig.get((x+dx, y+dy), (0,0,0,0))[3] > 0
                           for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)))
            if interior:
                hh = int(hashlib.md5(f"{name}:{x//2}:{y//2}".encode()).hexdigest(), 16)
                if hh % 23 == 0:
                    col = step(col, 1.13)   # luz NW em cluster 2x2
                elif hh % 29 == 0:
                    col = step(col, 0.88)   # sombra de material
            px[x, y] = col + (a,)
    # prova: silhueta identica
    assert all((orig[(x,y)][3] > 0) == (px[x,y][3] > 0)
               for y in range(H) for x in range(W)), name
    im.save(os.path.join(DST, name))
    def sat(img):
        cs = [colorsys.rgb_to_hsv(p[0]/255, p[1]/255, p[2]/255)[1]
              for p in img.getdata() if p[3] > 10]
        return sum(cs)/len(cs) if cs else 0
    stats.append((name, sat(Image.open(os.path.join(SRC, name)).convert("RGBA")), sat(im)))

for n, a, b in stats:
    print(f"{n:24s} saturacao {a:.2f} -> {b:.2f}")

# folha de bancada: A atual x refinado, zoom nearest + tamanho real
sel = ["tree-big-01", "tree-big-02", "house-barn", "pine-01",
       "bush-01", "grass-01", "dirt-01", "well-round"]
cell, zoom = 150, 3
sheet = Image.new("RGBA", (len(sel)*cell, cell*2+40), (34, 28, 22, 255))
for i, n in enumerate(sel):
    for row, d in enumerate((SRC, DST)):
        im = Image.open(os.path.join(d, n + ".png")).convert("RGBA")
        z = max(1, min(zoom, 130//max(im.width, im.height)))
        big = im.resize((im.width*z, im.height*z), Image.NEAREST)
        sheet.alpha_composite(big, (i*cell+8, row*cell+8))
        sheet.alpha_composite(im, (i*cell+8, row*cell+8+132))  # real
out = os.path.expanduser("~/workspace/aldenor-ui-audit/art-pipeline-3-bancada2")
os.makedirs(out, exist_ok=True)
sheet.save(os.path.join(out, "folha-bancada2-assets.png"))
print("folha:", os.path.join(out, "folha-bancada2-assets.png"))

# --- atlas B refinado: mesmos frames/layout, pixels editados ---
import json, shutil
atlas = Image.open("assets/atlases/pedraverde-pro.png").convert("RGBA")
apx = atlas.load()
for y in range(atlas.height):
    for x in range(atlas.width):
        r, g, b, a = apx[x, y]
        if a:
            apx[x, y] = vivid(r, g, b) + (a,)
atlas.save("assets/atlases/pedraverde-pro-remaster.png")
meta = json.load(open("assets/atlases/pedraverde-pro.json"))
meta["image"] = "pedraverde-pro-remaster.png"
json.dump(meta, open("assets/atlases/pedraverde-pro-remaster.json", "w"))
print("atlas refinado:", atlas.size, len(meta["frames"]), "frames")

# --- Kael/Malachar: mesmo mapa de pixels, paleta viva ---
import re
src = open("src/game/mundo/00-mapas-e-sprites.js").read()
def grab(name):
    m = re.search(r"var %s = \[(.*?)\];" % name, src, re.S)
    return re.findall(r'"([^"]*)"', m.group(1))
def grab_pal(name):
    m = re.search(r"var %s = \{([^}]*)\};" % name, src)
    return dict(re.findall(r'(\w+):\s*"#([0-9A-Fa-f]{6})"', m.group(1)))
def render(rows, pal, scale, vivid_pal=False):
    im = Image.new("RGBA", (len(rows[0])*scale, len(rows)*scale), (0,0,0,0))
    px = im.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch not in pal: continue
            hx = pal[ch]
            col = tuple(int(hx[i:i+2], 16) for i in (0, 2, 4))
            if vivid_pal: col = vivid(*col)
            for dy in range(scale):
                for dx in range(scale):
                    px[x*scale+dx, y*scale+dy] = col + (255,)
    return im
chars = [("KNIGHT_DOWN", "PAL"), ("DRAGON", "DRAGON_PAL")]
try:
    sheet2 = Image.new("RGBA", (760, 340), (34, 28, 22, 255))
    x0 = 10
    for mapn, paln in chars:
        rows, pal = grab(mapn), grab_pal(paln)
        for row_i, vp in enumerate((False, True)):
            im = render(rows, pal, 6 if len(rows) < 24 else 4, vp)
            sheet2.alpha_composite(im, (x0, 10 + row_i*170))
            real = render(rows, pal, 2, vp)
            sheet2.alpha_composite(real, (x0 + im.width + 12, 10 + row_i*170))
        x0 += 390
    sheet2.save(os.path.join(out, "folha-bancada2-personagens.png"))
    print("personagens: folha-bancada2-personagens.png")
except Exception as e:
    print("personagens falhou:", e)

# --- iteracao 2: redesenho estrutural SOBRE o asset B ---
# (validador reprovou so saturacao; aqui clusters ganham funcao:
#  planos de folhagem luz NW/sombra SE, telhado x parede, porta
#  com moldura, janela acesa; silhueta-base reconhecivel)
def edit_tree(name):
    im = Image.open(os.path.join(DST, name)).convert("RGBA")
    px = im.load(); W, H = im.size
    LIGHT, MID, DARK, DEEP = (126,196,74),(74,158,62),(38,110,58),(22,74,52)
    for y in range(H):
        for x in range(W):
            r,g,b,a = px[x,y]
            if not a or g < r:  # so copa verde
                continue
            u = (x/W)*0.55 + (y/H)*0.45  # eixo luz NW -> sombra SE
            hh = int(hashlib.md5(f"folha:{x//3}:{y//3}".encode()).hexdigest(),16) % 7
            if u < 0.34 and hh < 4: col = LIGHT
            elif u > 0.72 and hh < 4: col = DEEP
            elif u > 0.58 and hh < 3: col = DARK
            elif hh == 0: col = LIGHT if u < 0.5 else DARK
            else: col = MID
            px[x,y] = col + (a,)
    im.save(os.path.join(DST, name))

def edit_house():
    im = Image.open(os.path.join(DST, "house-barn.png")).convert("RGBA")
    px = im.load(); W, H = im.size
    ROOF, ROOF_D, WALL, WALL_D = (168,72,44),(122,48,34),(214,164,102),(176,126,76)
    for y in range(H):
        for x in range(W):
            r,g,b,a = px[x,y]
            if not a or (r<60 and g<60 and b<60):
                continue
            if y < H*0.58:  # telhado: fiadas com sombra
                col = ROOF_D if y % 5 == 4 else ROOF
                if x < W*0.3 and y < H*0.3: col = (196,96,54)  # luz NW
            else:           # parede clara separa do telhado
                col = WALL_D if x % 7 == 6 else WALL
            px[x,y] = col + (a,)
    # porta: moldura marfim + soleira; janelas ambar legiveis
    dark = [(x,y) for y in range(H) for x in range(W)
            if px[x,y][3] and sum(px[x,y][:3]) < 120 and y > H*0.5]
    if dark:
        xs=[d[0] for d in dark]; ys=[d[1] for d in dark]
        for x in range(min(xs)-1, max(xs)+2):
            for y in (min(ys)-1, max(ys)+1):
                if 0<=x<W and 0<=y<H and px[x,y][3]: px[x,y]=(233,217,182,255)
        for y in range(min(ys), max(ys)+1):
            for x in (min(xs)-1, max(xs)+1):
                if 0<=x<W and px[x,y][3]: px[x,y]=(233,217,182,255)
    im.save(os.path.join(DST, "house-barn.png"))

for t in ("tree-big-01.png","tree-big-02.png","tree-small-01.png",
          "tree-small-02.png","bush-01.png","bush-02.png","pine-01.png"):
    edit_tree(t)
edit_house()
# atlas refeito com os edits estruturais por frame
meta = json.load(open("assets/atlases/pedraverde-pro.json"))
atlas = Image.open("assets/atlases/pedraverde-pro.png").convert("RGBA")
apx = atlas.load()
for y in range(atlas.height):
    for x in range(atlas.width):
        r,g,b,a = apx[x,y]
        if a: apx[x,y] = vivid(r,g,b) + (a,)
for fname, fr in meta["frames"].items():
    base = fname.split("/")[-1] + ".png"
    p = os.path.join(DST, base)
    if os.path.exists(p):
        spr = Image.open(p).convert("RGBA")
        if spr.size == (fr["w"], fr["h"]):
            atlas.alpha_composite(spr, (fr["x"], fr["y"]))
atlas.save("assets/atlases/pedraverde-pro-remaster.png")
print("iteracao2: arvore/casa estrutural + atlas")
sheet = Image.new("RGBA", (len(sel)*cell, cell*2+40), (34, 28, 22, 255))
for i, n in enumerate(sel):
    for row, d in enumerate((SRC, DST)):
        im = Image.open(os.path.join(d, n + ".png")).convert("RGBA")
        z = max(1, min(zoom, 130//max(im.width, im.height)))
        big = im.resize((im.width*z, im.height*z), Image.NEAREST)
        sheet.alpha_composite(big, (i*cell+8, row*cell+8))
        sheet.alpha_composite(im, (i*cell+8, row*cell+8+132))
sheet.save(os.path.join(out, "folha-bancada2-assets.png"))
print("folha regenerada pos-iteracao2")
