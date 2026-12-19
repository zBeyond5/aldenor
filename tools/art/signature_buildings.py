#!/usr/bin/env python3
"""Frente D — Signature Pedraverde: construcoes modulares (Art Pipeline 2.0).

Metodo (sem primitivas Pillow como arte final):
  1. Componentes licenciados B (Ninja Adventure CC0, Pixel-Boy & AAA) ja
     recortados/recoloridos em assets/sprites/pro/ + candidatos CC0 em
     assets/source-candidates/ sao usados como MATERIAL: recortes de
     textura (tabua/enxaimel do celeiro, musgo/reboco, anel de pedra do
     poco, cobble escuro do piso candidato, armas, particulas de pedra/
     madeira) remapeados por luminancia para rampas de material proprias.
  2. A FORMA de cada construcao e autoral, pixel-a-pixel: mascaras por
     linhas (span maps), mapas de caracteres para porta/janela/props e
     colocacao manual de desgaste, luz NW e contorno seletivo.
  3. Pecas modulares sao exportadas em buildings/parts/ e as construcoes
     sao compostas a partir delas + mascaras; trocar uma peca (telhado,
     porta, placa) nao exige redesenhar a casa.

Requisitos reais (src/game/00-mapas-e-sprites.js): HOUSES tem 3 casas na
vila — (6,13) telhado #8D4145 junto a Lia, (11,13) #69547C junto ao
Anciao Eldrin, (15,15) shop:true #5a4632 do Borin ferreiro; memorial
junto a forja (12-cenario, r177; missao da Galeria) e mausoleu/entrada
da Cripta em CRYPT_DOOR (24,9). Comercia/barraca: barraca de feira da
praca (variante C provou a leitura; aqui refeita com material B).

Nao edita renderer, manifesto principal nem atlas. Saidas:
  assets/sprites/signature/buildings/*.png (+ parts/)
  assets/manifests/signature-buildings.json (parcial, com metricas/gate)
  prancha opcional via --sheet <path> (resolucao real + zoom NN + cena)

Uso: python3 tools/art/signature_buildings.py [--sheet /tmp/frente-d.png]
"""
import argparse
import colorsys
import hashlib
import json
import math
import os
import sys
from collections import Counter, deque

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets/sprites/signature/buildings")
PARTS = os.path.join(OUT, "parts")
MANIFEST = os.path.join(ROOT, "assets/manifests/signature-buildings.json")

# ---------------------------------------------------------------- paleta
# Rampas Pedraverde + mestra (assets/palettes/*.json). Excecoes registradas:
#  - telhados Lia/Eldrin: rampas dessaturadas derivadas das cores reais de
#    HOUSES (#8D4145 / #69547C), identidade de cada casa no codigo.
#  - pedra quente acinzentada: separacao de material exigida em
#    docs/art/08 (pedra nao pode ler como caminho marrom #665032).
#  - brasa da fornalha: acento emissivo raro (docs/art/02/06).
def C(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)

OUTLINE = C("#1C2416")
COAL = [C(h) for h in ("#12100D", "#2A2318", "#3A3022", "#5C5344")]
TIMBER = [C(h) for h in ("#2A1D12", "#4A3826", "#6B5638", "#8A7350")]
PLASTER = [C(h) for h in ("#7E6F57", "#9A8262", "#BCA982", "#CBBFA5", "#E9D9B6")]
STONE = [C(h) for h in ("#332E26", "#4E4638", "#6E6250", "#8D7F68", "#A99B80")]
ROOF_RED = [C(h) for h in ("#5C3234", "#7E4542", "#9E6355", "#AE7A63")]
ROOF_PLUM = [C(h) for h in ("#41334E", "#5A4767", "#726084", "#9683A6")]
ROOF_BROWN = [C(h) for h in ("#3A2B1E", "#52402C", "#6B5638", "#85704A")]
ROOF_TERRA = [C(h) for h in ("#5A2E22", "#7A3E2A", "#9A5636", "#B87348", "#D09A68")]
MOSS = [C(h) for h in ("#1E2E1C", "#2F4726", "#456334", "#5F7F42", "#7FA055")]
GLASS_DARK = [C(h) for h in ("#16282A", "#1F3A3A", "#2E5450", "#43736B")]
GLASS_LIT = [C(h) for h in ("#7A5C22", "#B08D57", "#D9B878", "#E8C476")]
EMBER = [C(h) for h in ("#5A2E22", "#9A5636", "#D98A3A", "#E8C476")]
IVORY = C("#F6ECD6")
STEEL = [C(h) for h in ("#4E4638", "#8D7F68", "#CBBFA5", "#F6ECD6")]

# ------------------------------------------------------- fontes B (CC0)
SRC = {
    "barn": "assets/sprites/pro/house-barn.png",          # enxaimel/tabua/musgo
    "fence": "assets/sprites/pro/fence-wood-01.png",      # tabuas
    "well": "assets/sprites/pro/well-round.png",          # anel de pedra
    "crate": "assets/sprites/pro/crate-01.png",
    "pot": "assets/sprites/pro/pot-01.png",
    "bush": "assets/sprites/pro/bush-01.png",
    "stones": "assets/sprites/pro/stones-01.png",
    "floor": "assets/source-candidates/ninja-adventure-cc0/tileset_interior_floor.png",
    "axe": "assets/source-candidates/ninja-adventure-cc0/weapon-axe-sprite.png",
    "sword": "assets/source-candidates/ninja-adventure-cc0/weapon-big-sword-sprite.png",
    "book": "assets/source-candidates/ninja-adventure-cc0/weapon-book-sprite.png",
    "prock": "assets/source-candidates/ninja-adventure-cc0/particle-rock.png",
    "pwood": "assets/source-candidates/ninja-adventure-cc0/particle-wood.png",
}
_cache = {}

def src(name):
    if name not in _cache:
        _cache[name] = Image.open(os.path.join(ROOT, SRC[name])).convert("RGBA")
    return _cache[name]

def lum(px):
    return 0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]

def remap(img, ramp, lo=30, hi=215):
    """Remapeia luminancia -> rampa (material B, cor Aldenor)."""
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    op, ip = out.load(), img.load()
    for y in range(img.height):
        for x in range(img.width):
            p = ip[x, y]
            if p[3] == 0:
                continue
            t = max(0.0, min(1.0, (lum(p) - lo) / max(1, hi - lo)))
            op[x, y] = ramp[min(len(ramp) - 1, int(t * len(ramp)))]
    return out

def recolor_exact(img, table):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    op, ip = out.load(), img.load()
    for y in range(img.height):
        for x in range(img.width):
            p = ip[x, y]
            if p[3]:
                op[x, y] = table.get(p[:3], p)
    return out

# ------------------------------------------------------------ canvas ops
def blank(w, h):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))

def stamp(dst, part, x, y):
    dst.alpha_composite(part, (x, y))

def fill_span(img, y, x0, x1, color):
    p = img.load()
    for x in range(max(0, x0), min(img.width, x1 + 1)):
        p[x, y] = color

def fill_texture(img, spans, tex, ox=0, oy=0, shade_east=0, ramp=None):
    """Preenche spans {y:(x0,x1)} com textura B tileada (offset manual).
    shade_east: ultimos N px de cada linha descem 1 degrau da rampa (SE)."""
    p, tp = img.load(), tex.load()
    for y, (x0, x1) in spans.items():
        if y < 0 or y >= img.height:
            continue
        for x in range(x0, x1 + 1):
            if x < 0 or x >= img.width:
                continue
            c = tp[(x + ox) % tex.width, (y + oy) % tex.height]
            if c[3] == 0:
                continue
            if shade_east and ramp and x > x1 - shade_east and c in ramp:
                i = ramp.index(c)
                if i > 0:
                    c = ramp[i - 1]
            p[x, y] = c

def pxmap(rows, legend):
    """Mapa de caracteres autoral (pixel-a-pixel) -> imagem."""
    h, w = len(rows), max(len(r) for r in rows)
    img = blank(w, h)
    p = img.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in legend:
                p[x, y] = legend[ch]
    return img

def outline(img, color=OUTLINE, sides=("E", "S"), top=False):
    """Contorno seletivo 1px na silhueta (luz NW: topo fica sem contorno
    ou com o degrau claro do proprio material)."""
    src_img = img.copy()
    sp, p = src_img.load(), img.load()
    for y in range(img.height):
        for x in range(img.width):
            if sp[x, y][3] == 0:
                continue
            edge = (
                ("W" in sides and (x == 0 or sp[x - 1, y][3] == 0)) or
                ("E" in sides and (x == img.width - 1 or sp[x + 1, y][3] == 0)) or
                ("S" in sides and (y == img.height - 1 or sp[x, y + 1][3] == 0)) or
                (top and (y == 0 or sp[x, y - 1][3] == 0)))
            if edge:
                p[x, y] = color
    return img

def speckle(img, spans, color, pts):
    p = img.load()
    for x, y in pts:
        if y in spans and spans[y][0] <= x <= spans[y][1]:
            p[x, y] = color


def declutter(img, passes=2):
    """Filtro de maioria 3x3: transforma speckle da textura B em clusters
    de 2-6px (assinatura de cluster do B, docs/art/08). Pixel-a-pixel,
    sem blur/AA: cada pixel vira a cor dominante da vizinhanca opaca."""
    for _ in range(passes):
        src_img = img.copy()
        sp, p = src_img.load(), img.load()
        for y in range(img.height):
            for x in range(img.width):
                if sp[x, y][3] == 0:
                    continue
                cnt = Counter()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < img.width and 0 <= ny < img.height \
                                and sp[nx, ny][3]:
                            cnt[sp[nx, ny]] += 1
                top, n = cnt.most_common(1)[0]
                if n >= 5:
                    p[x, y] = top
    return img

def quantize_to(img, palette):
    """Fecha a paleta da construcao nas cores nomeadas do material."""
    p = img.load()
    cache = {}
    for y in range(img.height):
        for x in range(img.width):
            c = p[x, y]
            if c[3] == 0:
                continue
            if c not in cache:
                cache[c] = min(palette, key=lambda q: sum(
                    (a - b) ** 2 for a, b in zip(c[:3], q[:3])))
            p[x, y] = cache[c]
    return img

def despeckle(img, passes=2):
    """Remove pixels singleton (vizinhos 4 diferentes) -> cor do vizinho
    dominante. Mantem detalhe de 2px+ (brilho/no declarado)."""
    for _ in range(passes):
        src_img = img.copy()
        sp, p = src_img.load(), img.load()
        for y in range(img.height):
            for x in range(img.width):
                c = sp[x, y]
                if c[3] == 0:
                    continue
                neigh = [sp[nx, ny] for nx, ny in
                         ((x-1,y),(x+1,y),(x,y-1),(x,y+1))
                         if 0 <= nx < img.width and 0 <= ny < img.height
                         and sp[nx, ny][3]]
                if neigh and all(n != c for n in neigh):
                    p[x, y] = Counter(neigh).most_common(1)[0][0]
    return img

# ---------------------------------------------------------- texturas B
def tex_barn_planks(ramp):
    # recorte de tabuas+traves do celeiro B (sem musgo, sem janela/porta)
    crop = src("barn").crop((34, 4, 62, 32))
    return remap(crop, ramp, lo=25, hi=170)

def tex_barn_moss(ramp):
    # manchas de musgo/reboco do celeiro -> reboco gasto / musgo
    crop = src("barn").crop((0, 8, 28, 36))
    return remap(crop, ramp, lo=25, hi=190)

def tex_fence_planks(ramp):
    crop = src("fence").crop((2, 0, 30, 20))  # tabuas; grama vira sombra
    return remap(crop, ramp, lo=20, hi=200)

def tex_well_stone(ramp):
    crop = src("well").crop((2, 14, 30, 30))  # arco sul do anel de pedra
    return remap(crop, ramp, lo=40, hi=235)

def tex_cobble(ramp):
    # cobble escuro do piso candidato CC0 (bloco inferior direito)
    crop = src("floor").crop((238, 196, 302, 244))
    return remap(crop, ramp, lo=15, hi=150)

def roof_texture(ramp):
    """Telha: tabua do celeiro remapeada + fileiras de telha autorais
    (linha de sombra a cada 4px, junta vertical desencontrada)."""
    tex = tex_barn_planks(ramp)
    p = tex.load()
    for y in range(tex.height):
        for x in range(tex.width):
            if y % 6 == 5 and ((x + (y // 6) * 4) // 6) % 2 == 0:
                p[x, y] = ramp[1]
            elif y % 6 == 0 and p[x, y] in ramp and ramp.index(p[x, y]) < len(ramp) - 1:
                # crista da fileira pega luz NW
                if (x * 7 + y * 13) % 7 == 0:
                    p[x, y] = ramp[ramp.index(p[x, y]) + 1]
    return tex

def sparse(img, base, shade, hi, lo=58, high=148):
    """Material B como variacao esparsa sobre massa (cluster do B):
    so extremos de luminancia viram mancha; o resto e a cor-base."""
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    op, ip = out.load(), img.load()
    for y in range(img.height):
        for x in range(img.width):
            px = ip[x, y]
            if px[3] == 0:
                continue
            l = lum(px)
            op[x, y] = shade if l < lo else hi if l > high else base
    return out

def tex_roof(ramp):
    tex = sparse(src("barn").crop((34, 4, 62, 32)), ramp[1], ramp[0], ramp[2], lo=48, high=132)
    p = tex.load()
    for y in range(tex.height):
        for x in range(tex.width):
            if y % 6 == 5 and ((x + (y // 6) * 4) // 6) % 2 == 0:
                p[x, y] = ramp[0]          # sombra da fileira de telha
            elif y % 6 == 0 and (x * 7 + y * 13) % 7 == 0:
                p[x, y] = ramp[3] if (x // 6) % 2 else ramp[2]  # crista NW
    return declutter(tex, passes=2)

def tex_plaster():
    return declutter(sparse(src("barn").crop((0, 8, 28, 36)),
                            PLASTER[1], PLASTER[0], PLASTER[2],
                            lo=52, high=126), passes=2)

def tex_stone():
    return declutter(sparse(src("floor").crop((238, 196, 302, 244)),
                            STONE[3], STONE[2], STONE[4],
                            lo=48, high=102), passes=2)

def tex_stone_well():
    return declutter(sparse(src("well").crop((2, 14, 30, 30)),
                            STONE[3], STONE[2], STONE[4],
                            lo=70, high=178), passes=2)

def tex_timber():
    return declutter(sparse(src("fence").crop((2, 0, 30, 20)),
                            TIMBER[2], TIMBER[1], TIMBER[3],
                            lo=55, high=150), passes=2)

# ---------------------------------------------------------------- pecas
PART_ORIGIN = {}

def save_part(name, img, origin):
    img.save(os.path.join(PARTS, name + ".png"))
    PART_ORIGIN[name] = origin
    return img

def part_door(arched=False, iron=False):
    rows = [
        "..kkkk..",
        ".kwwwwk.",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
    ] if arched else [
        "kkkkkkkk",
        "kwwwwwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kwwllwwk",
        "kwlwwlwk",
        "kwlwwlwk",
        "kkkkkkkk",
    ]
    img = pxmap(rows, {"k": TIMBER[0], "w": TIMBER[1], "l": TIMBER[2]})
    p = img.load()
    # macaneta de bronze + dobradicas
    p[6, 7] = GLASS_LIT[1]; p[6, 8] = GLASS_LIT[2]
    if iron:
        for y in (3, 10):
            for x in range(1, 7):
                p[x, y] = COAL[2]
        p[3, 3] = COAL[3]; p[5, 10] = COAL[3]
    return img

def part_window(lit=True, tall=False):
    h = 11 if tall else 8
    g = GLASS_LIT if lit else GLASS_DARK
    rows = ["kkkkkkk", "kwwwwwk"]
    for i in range(h - 3):
        rows.append("kwggwgk" if i % 3 else "kwgGwgk")
    rows.append("kkkkkkk")
    img = pxmap(rows, {"k": TIMBER[0], "w": TIMBER[1], "g": g[1], "G": g[2]})
    p = img.load()
    if lit:  # brilho NW + cortina SE
        p[2, 2] = g[3]; p[5, h - 2] = g[0]
    else:
        p[2, 2] = g[3]; p[3, 3] = g[2]
    # peitoril
    sill = blank(9, h + 1)
    stamp(sill, img, 1, 0)
    sp = sill.load()
    for x in range(9):
        sp[x, h] = TIMBER[2] if x < 7 else TIMBER[1]
    return sill

def part_window_round(lit=True):
    g = GLASS_LIT if lit else GLASS_DARK
    rows = [
        "..kkk..",
        ".kgGgk.",
        "kggkggk",
        "kkkkkkk",
        "kggkggk",
        ".kgggk.",
        "..kkk..",
    ]
    return pxmap(rows, {"k": TIMBER[0], "g": g[1], "G": g[2]})

def part_chimney(stone=True, h=12):
    ramp = STONE if stone else ROOF_TERRA
    img = blank(8, h)
    tex = tex_stone_well() if stone else tex_roof(ROOF_TERRA)
    fill_texture(img, {y: (1, 6) for y in range(2, h)}, tex, ox=3, oy=5,
                 shade_east=2, ramp=ramp)
    p = img.load()
    for x in range(8):  # tampa
        p[x, 0] = ramp[2] if x < 5 else ramp[1]
        p[x, 1] = ramp[3] if 1 <= x <= 6 else ramp[1]
    for x in (2, 3, 4, 5):  # boca escura
        p[x, 0] = COAL[0]
    for y in range(2, h):  # juntas
        if y % 3 == 2:
            for x in range(1, 7):
                if (x + y) % 4:
                    p[x, y] = ramp[1]
    return outline(img)

def part_sign(kind):
    """Placa pendurada: tabua B + glifo autoral (bigorna/livro/flor)."""
    img = blank(12, 14)
    p = img.load()
    for x in (2, 9):  # correntes
        p[x, 0] = COAL[2]; p[x, 1] = COAL[3]
    tex = tex_timber()
    fill_texture(img, {y: (1, 10) for y in range(2, 13)}, tex, ox=4, oy=2,
                 shade_east=2, ramp=TIMBER)
    for x in range(1, 11):
        p[x, 2] = TIMBER[3] if x < 8 else TIMBER[2]
        p[x, 12] = TIMBER[0]
    glyphs = {
        "anvil": ["........", ".gggggg.", "..gggg..", "...gg...", "..gggg..", ".gggggg."],
        "book": ["........", ".gg..gg.", ".gGggGg.", ".gggggg.", ".gggggg.", "..gggg.."],
        "flower": ["...gg...", "..gGGg..", "...gg...", "..gggg..", "...gg...", "..g..g.."],
        "coin": ["..gggg..", ".gGGGGg.", ".gGggGg.", ".gGggGg.", ".gGGGGg.", "..gggg.."],
    }
    gcol = {"anvil": STEEL[2], "book": PLASTER[4], "flower": IVORY,
            "coin": GLASS_LIT[2]}[kind]
    g = pxmap(glyphs[kind], {"g": gcol, "G": IVORY if kind != "anvil" else STEEL[3]})
    stamp(img, g, 2, 5)
    return outline(img)

def part_anvil():
    rows = [
        "............",
        ".gggggggggg.",
        "ggggggggggg.",
        ".kkkkkkkk...",
        "...kkkk.....",
        "..kkkkkk....",
        ".kkkkkkkk...",
        "kkkkkkkkkk..",
    ]
    return pxmap(rows, {"g": STEEL[2], "k": COAL[2]})

def part_coal():
    # lascas de pedra CC0 remapeadas p/ carvao, agrupadas a mao
    img = blank(16, 10)
    rocks = remap(src("prock"), COAL, lo=20, hi=220)
    stamp(img, rocks.crop((0, 2, 14, 14)).resize((12, 9), Image.NEAREST), 0, 1)
    stamp(img, rocks.crop((34, 4, 46, 14)), 6, 2)
    p = img.load()
    for x, y in ((4, 3), (9, 2), (12, 5), (6, 6)):  # brasa escondida
        if p[x, y][3]:
            p[x, y] = EMBER[1]
    return outline(img)

def part_logs():
    img = blank(16, 10)
    wood = remap(src("pwood"), TIMBER, lo=20, hi=220)
    stamp(img, wood.crop((16, 2, 32, 14)), 0, 2)
    stamp(img, wood.crop((34, 3, 46, 13)), 5, 0)
    stamp(img, wood.crop((0, 2, 14, 13)), 3, 4)
    return outline(img)

def part_weapon(kind):
    img = src(kind).copy()
    # aco frio do pack -> aco quente Aldenor (marfim/bronze gasto)
    table = {}
    for px in set(img.getdata()):
        if px[3] == 0:
            continue
        l = lum(px)
        table[px[:3]] = (STEEL[3] if l > 190 else STEEL[2] if l > 130
                         else STEEL[1] if l > 70 else TIMBER[1])[:3]
    return recolor_exact(img, table)

def part_rack():
    img = blank(18, 20)
    p = img.load()
    for x in (1, 16):
        for y in range(2, 20):
            p[x, y] = TIMBER[1]
    for y in (3, 15):
        for x in range(1, 17):
            p[x, y] = TIMBER[2] if x < 12 else TIMBER[1]
    stamp(img, part_weapon("sword").resize((9, 18), Image.NEAREST), 2, 1)
    stamp(img, part_weapon("axe").resize((11, 16), Image.NEAREST), 8, 2)
    return img

def part_hearth():
    """Fornalha de pedra: boca escura, brasa em camadas, coifa."""
    img = blank(24, 26)
    tex = tex_stone()
    spans = {y: (1, 22) for y in range(0, 26)}
    fill_texture(img, spans, tex, ox=7, oy=3, shade_east=4, ramp=STONE)
    p = img.load()
    # boca arqueada
    for y in range(12, 24):
        half = 7 if y > 15 else 5 + (y - 12)
        for x in range(12 - half, 12 + half):
            p[x, y] = COAL[0]
    # brasa: massa -> nucleo claro (acento raro, sem bloom)
    for y in range(18, 24):
        for x in range(6, 18):
            d = abs(x - 11.5) / 6 + (23 - y) / 6
            p[x, y] = EMBER[3] if d < 0.45 else EMBER[2] if d < 0.8 else EMBER[1]
    for x, y in ((8, 16), (13, 15), (11, 14), (15, 17)):  # faiscas presas
        p[x, y] = EMBER[2]
    # lintel de ferro + fuligem acima da boca
    for x in range(4, 20):
        p[x, 11] = COAL[2]
    return outline(img)

def part_barrel():
    img = blank(12, 14)
    tex = tex_timber()
    spans = {}
    for y in range(1, 14):
        inset = 2 if y in (1, 13) else 1 if y in (2, 12) else 0
        spans[y] = (inset, 11 - inset)
    fill_texture(img, spans, tex, ox=6, oy=1, shade_east=3, ramp=TIMBER)
    p = img.load()
    for y in (4, 10):  # aros de ferro
        x0, x1 = spans[y]
        for x in range(x0, x1 + 1):
            p[x, y] = COAL[2]
    for x in range(3, 9):  # agua de tempera
        p[x, 1] = GLASS_DARK[2]
    p[4, 1] = GLASS_DARK[3]
    return outline(img)

def part_crate():
    return recolor_exact(src("crate"), {
        (154, 86, 54): TIMBER[2][:3], (122, 62, 42): TIMBER[1][:3],
        (184, 115, 72): TIMBER[3][:3], (28, 36, 22): OUTLINE[:3]})

def part_pot():
    return recolor_exact(src("pot"), {
        (154, 86, 54): ROOF_TERRA[2][:3], (122, 62, 42): ROOF_TERRA[1][:3],
        (184, 115, 72): ROOF_TERRA[3][:3], (28, 36, 22): OUTLINE[:3],
        (208, 154, 104): ROOF_TERRA[4][:3]})

def part_bush():
    # silhueta do arbusto B (2 cores chapadas) + volume autoral NW/SE
    img = src("bush").copy()
    p = img.load()
    for y in range(16):
        for x in range(16):
            if p[x, y][3] == 0:
                continue
            if x + y < 13 and (x * 5 + y * 7) % 4:
                p[x, y] = MOSS[4]
            elif x + y > 21:
                p[x, y] = MOSS[2]
            else:
                p[x, y] = MOSS[3]
    return declutter(img, passes=1)

def part_flowerbox():
    img = blank(11, 7)
    p = img.load()
    bush = part_bush().crop((2, 4, 14, 12)).resize((11, 5), Image.NEAREST)
    stamp(img, bush, 0, 0)
    for x, y, c in ((2, 1, EMBER[2]), (5, 0, GLASS_LIT[2]), (8, 2, EMBER[2]),
                    (4, 3, IVORY), (9, 0, GLASS_LIT[2])):
        p[x, y] = c
    for x in range(11):
        p[x, 5] = TIMBER[2] if x < 8 else TIMBER[1]
        p[x, 6] = TIMBER[0]
    return img

def part_banner():
    rows = [
        "kkkkkkkk",
        "kppppppk",
        "kppllppk",
        "kpllllpk",
        "kplgglpk",
        "kpllllpk",
        "kppllppk",
        "kppppppk",
        "kppppppk",
        ".kppppk.",
        "..kppk..",
        "...kk...",
    ]
    return pxmap(rows, {"k": ROOF_PLUM[0], "p": ROOF_PLUM[2],
                        "l": ROOF_PLUM[3], "g": GLASS_LIT[2]})

def part_smoke(frame):
    rows = ([
        "....cc......",
        "..cccccc....",
        ".cccccccc...",
        ".cccCCccc...",
        "..cccccc....",
        "....ccc.....",
    ] if frame == 0 else [
        "......cc....",
        "....cccccc..",
        "...cccccccc.",
        "...cccCCcc..",
        "....cccccc..",
        ".....ccc....",
    ])
    return pxmap(rows, {"c": PLASTER[3], "C": PLASTER[4]})

def part_stele():
    img = blank(20, 26)
    tex = tex_stone_well()
    spans = {}
    for y in range(26):
        inset = 4 if y < 2 else 3 if y < 5 else 2
        spans[y] = (inset, 19 - inset)
    fill_texture(img, spans, tex, ox=2, oy=4, shade_east=4, ramp=STONE)
    p = img.load()
    for y in range(2, 26):  # face oeste pega luz
        x0 = spans[y][0]
        p[x0, y] = STONE[4]
        p[x0 + 1, y] = STONE[4] if y % 3 else STONE[3]
    # losango gravado (identidade Aldenor) + linhas de nomes
    for dx, dy in ((0, -3), (-1, -2), (1, -2), (-2, -1), (2, -1), (-3, 0),
                   (3, 0), (-2, 1), (2, 1), (-1, 2), (1, 2), (0, 3)):
        p[9 + dx, 8 + dy] = STONE[1]
    p[9, 8] = GLASS_LIT[1]
    for i, y in enumerate((15, 18, 21)):
        for x in range(5, 15 - i * 2):
            if (x + i) % 4:
                p[x, y] = STONE[2]
    for x, y in ((15, 22), (16, 23), (14, 23), (15, 24)):  # musgo SE
        p[x, y] = MOSS[2]
    return outline(img)

# ------------------------------------------------------------ construcoes
def house_base(roof_ramp, wall_ramp=PLASTER, roof_top=3, eave_y=23,
               wall_x=(5, 42), steep=0):
    """Casa 48x48: telhado duas aguas (agua sul dominante, quadril leste
    escuro), parede sul com enxaimel, fundacao de pedra. Luz NW."""
    img = blank(48, 48)
    # parede (reboco = musgo do celeiro remapeado)
    wall_spans = {y: wall_x for y in range(eave_y, 44)}
    fill_texture(img, wall_spans, tex_plaster(), ox=5, oy=9,
                 shade_east=5, ramp=wall_ramp)
    # telhado: trapezio que alarga ate o beiral (transborda p/ norte)
    roof_spans = {}
    for y in range(roof_top, eave_y + 1):
        t = (y - roof_top) / max(1, eave_y - roof_top)
        half = 13 + t * (22 - 13) + steep * (1 - t)
        roof_spans[y] = (24 - int(half), 23 + int(half))
    fill_texture(img, roof_spans, tex_roof(roof_ramp), ox=2, oy=0,
                 shade_east=7, ramp=roof_ramp)
    p = img.load()
    # cumeeira com luz + telhas de beiral
    x0, x1 = roof_spans[roof_top]
    for x in range(x0, x1 + 1):
        p[x, roof_top] = roof_ramp[3] if x < x1 - 6 else roof_ramp[2]
    ex0, ex1 = roof_spans[eave_y]
    for x in range(ex0, ex1 + 1):  # sombra do beiral sobre a parede
        p[x, eave_y] = roof_ramp[0]
        if eave_y + 1 < 44 and wall_x[0] <= x <= wall_x[1]:
            p[x, eave_y + 1] = wall_ramp[1]
    # enxaimel: cantos, viga do beiral, peitoril continuo
    for y in range(eave_y + 1, 44):
        for x in (wall_x[0], wall_x[0] + 1):
            p[x, y] = TIMBER[2]
        for x in (wall_x[1] - 1, wall_x[1]):
            p[x, y] = TIMBER[1]
    for x in range(wall_x[0], wall_x[1] + 1):
        p[x, eave_y + 2] = TIMBER[1]
        p[x, 42] = TIMBER[1]
    # fundacao de pedra (anel do poco remapeado) + degrau
    found = {y: (wall_x[0] - 1, wall_x[1] + 1) for y in range(44, 48)}
    fill_texture(img, found, tex_stone_well(), ox=1, oy=6,
                 shade_east=6, ramp=STONE)
    for x in range(wall_x[0] - 1, wall_x[1] + 2):
        p[x, 44] = STONE[3] if x < wall_x[1] - 5 else STONE[2]
        p[x, 47] = STONE[1]
    declutter(img, passes=3)
    p = img.load()
    for y, (x0, x1) in roof_spans.items():
        for x in range(x0, x0 + (x1 - x0) // 2):
            if p[x, y] in roof_ramp and roof_ramp.index(p[x, y]) < len(roof_ramp) - 1:
                p[x, y] = roof_ramp[roof_ramp.index(p[x, y]) + 1]
    for y in range(eave_y + 3, 42):
        for x in range(wall_x[0] + 2, wall_x[0] + 7):
            if p[x, y] in wall_ramp and wall_ramp.index(p[x, y]) < len(wall_ramp) - 1:
                p[x, y] = wall_ramp[wall_ramp.index(p[x, y]) + 1]
        for x in range(wall_x[1] - 10, wall_x[1] - 1):
            if p[x, y] in wall_ramp and wall_ramp.index(p[x, y]) > 0:
                p[x, y] = wall_ramp[wall_ramp.index(p[x, y]) - 1]
    return img, roof_spans


PAL_LIA = [OUTLINE] + ROOF_RED[1:] + [PLASTER[0], PLASTER[1], PLASTER[2]] + TIMBER[1:4] + \
    [STONE[3], GLASS_DARK[1], GLASS_LIT[1], GLASS_LIT[2], MOSS[2], MOSS[3], EMBER[2]]
PAL_ELDRIN = [OUTLINE] + ROOF_PLUM[1:] + [PLASTER[0], PLASTER[1], PLASTER[2]] + TIMBER[1:4] + \
    [STONE[3], GLASS_LIT[1], GLASS_LIT[2], MOSS[2]]
PAL_FORGE = [OUTLINE] + ROOF_BROWN[1:] + [PLASTER[0], PLASTER[1], PLASTER[2]] + TIMBER[1:4] + \
    [STONE[2], STONE[3], COAL[2], EMBER[1], EMBER[2], EMBER[3],
     STEEL[1], STEEL[2], GLASS_LIT[2]]
PAL_STALL = [OUTLINE, ROOF_RED[1], ROOF_RED[2], PLASTER[1], PLASTER[2]] + \
    TIMBER[2:4] + [STONE[2], EMBER[2], GLASS_LIT[2], MOSS[3], ROOF_RED[2]]
PAL_MEMORIAL = [OUTLINE, STONE[1], STONE[2], STONE[3], STONE[4], MOSS[1], MOSS[2], MOSS[3], MOSS[4],
                IVORY, EMBER[2], GLASS_LIT[1]]
PAL_MAUSOLEUM = [OUTLINE, STONE[2], STONE[3], STONE[4], COAL[0], COAL[2],
                 MOSS[2], GLASS_DARK[1]]

def build_lia():
    img, _ = house_base(ROOF_RED)
    stamp(img, part_chimney(h=11), 34, 0)
    stamp(img, part_door(), 9, 29)
    stamp(img, part_window(lit=False), 27, 27)
    stamp(img, part_flowerbox(), 26, 36)
    stamp(img, part_window_round(lit=True), 20, 13)  # janela do sotao
    stamp(img, part_sign("flower"), 18, 29)
    stamp(img, part_bush(), 36, 34)                  # horta da Lia
    stamp(img, part_pot().resize((10, 10), Image.NEAREST), 1, 37)
    p = img.load()
    for x, y in ((38, 36), (41, 39), (44, 37)):      # flores na horta
        p[x, y] = EMBER[2]
    for x in range(8, 18):                           # degrau da porta
        p[x, 44] = STONE[3] if x < 15 else STONE[2]
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_LIA))

def build_eldrin():
    img, _ = house_base(ROOF_PLUM, roof_top=1, eave_y=24, steep=2)
    stamp(img, part_chimney(h=12), 35, 0)
    stamp(img, part_door(arched=True), 20, 29)
    stamp(img, part_window(lit=True, tall=True), 8, 27)
    stamp(img, part_window(lit=True, tall=True), 32, 27)
    stamp(img, part_window_round(lit=True), 20, 10)
    stamp(img, part_banner(), 14, 26)                # estandarte da cerimonia
    p = img.load()
    # hera/musgo subindo pelo canto SE (casa antiga, nao abandonada)
    for x, y in ((41, 40), (42, 38), (41, 36), (42, 34), (40, 41), (42, 41)):
        p[x, y] = MOSS[2]
    for x in range(18, 30):                          # degrau largo
        p[x, 44] = STONE[3] if x < 26 else STONE[2]
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_ELDRIN))

def build_forge():
    """Ferraria do Borin 64x48: baia aberta de forja (pedra escurecida,
    fornalha, bigorna, carvao, armas, fumaca a parte) + oficina fechada."""
    img = blank(64, 48)
    # parede da oficina (direita) e fundo da baia (esquerda, escuro)
    wall = {y: (34, 60) for y in range(20, 44)}
    fill_texture(img, wall, tex_plaster(), ox=11, oy=4,
                 shade_east=5, ramp=PLASTER)
    p = img.load()
    for y in range(20, 44):                          # interior sombreado
        for x in range(5, 33):
            p[x, y] = PLASTER[0] if (x + y) % 9 else TIMBER[1]
    # piso de pedra da baia (cobble candidato)
    floor = {y: (3, 61) for y in range(43, 48)}
    fill_texture(img, floor, tex_stone(), ox=4, oy=8,
                 shade_east=8, ramp=STONE)
    # telhado largo, agua sul, quadril leste
    roof_spans = {}
    for y in range(4, 21):
        t = (y - 4) / 16
        half = 20 + t * 12
        roof_spans[y] = (32 - int(half), 31 + int(half))
    fill_texture(img, roof_spans, tex_roof(ROOF_BROWN[1:] + ROOF_BROWN[:1]), ox=6, oy=2,
                 shade_east=9, ramp=ROOF_BROWN)
    for x in range(roof_spans[4][0], roof_spans[4][1] + 1):
        p[x, 4] = ROOF_BROWN[3] if x < 44 else ROOF_BROWN[2]
    for x in range(roof_spans[20][0], roof_spans[20][1] + 1):
        p[x, 20] = ROOF_BROWN[0]                     # sombra do beiral
    # chamine de pedra grande sobre a fornalha
    stamp(img, part_chimney(h=14), 8, 0)
    # fornalha + props da baia
    stamp(img, part_hearth(), 4, 18)
    stamp(img, part_rack(), 25, 21)                  # armas prontas
    stamp(img, part_logs().resize((12, 7), Image.NEAREST), 17, 41)
    stamp(img, part_anvil(), 17, 35)
    stamp(img, part_coal(), 29, 38)
    stamp(img, part_barrel(), 36, 33)                # tempera (frente oficina)
    stamp(img, part_logs(), 49, 38)
    # oficina: porta de ferro, janela acesa, placa da bigorna
    stamp(img, part_door(iron=True), 38, 30)
    stamp(img, part_window(lit=True), 50, 25)
    stamp(img, part_sign("anvil"), 32, 20)
    # postes da baia + viga
    for x in (3, 32):
        for y in range(20, 44):
            p[x, y] = TIMBER[2] if x == 3 else TIMBER[1]
            p[x + 1, y] = TIMBER[1]
    for x in range(3, 62):
        p[x, 21] = TIMBER[1]
    # fuligem na parede sobre a baia + desgaste
    for x, y in ((30, 24), (31, 27), (29, 30), (35, 40), (58, 41)):
        p[x, y] = COAL[2]
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_FORGE))

def build_stall():
    """Barraca de comercio 48x32: toldo listrado, balcao de tabuas B,
    mercadoria, caixotes/potes B nas laterais."""
    img = blank(48, 32)
    p = img.load()
    # toldo inclinado (listras terracota/marfim, borda ondulada)
    for y in range(2, 12):
        inset = (11 - y) // 3
        for x in range(3 + inset, 45 - inset):
            stripe = (x // 6) % 2
            base = ROOF_RED[2] if stripe else PLASTER[1]
            if x > 38:
                base = ROOF_RED[1] if stripe else PLASTER[1]
            if y == 11 and x % 6 in (0, 5):
                continue  # festao
            p[x, y] = base
        for x in range(3 + inset, 45 - inset):
            if y % 4 == 3:
                p[x, y] = ROOF_RED[1] if (x // 6) % 2 else PLASTER[0]
    for x in range(6, 42):
        p[x, 2] = PLASTER[1]
    # sombra sob o toldo + postes
    for y in range(12, 20):
        for x in range(7, 41):
            p[x, y] = TIMBER[1] if (x + y) % 8 else COAL[1]
    for x in (6, 41):
        for y in range(10, 30):
            p[x, y] = TIMBER[2] if x == 6 else TIMBER[1]
    # mercadoria sobre o balcao: paes, potes, tecido
    goods = [(10, EMBER[2]), (14, GLASS_LIT[2]), (18, MOSS[3]), (22, ROOF_RED[3]),
             (26, PLASTER[4]), (30, EMBER[2]), (34, MOSS[4])]
    for gx, gc in goods:
        for dy in range(3):
            for dx in range(4 - dy):
                p[gx + dx, 18 - dy] = gc if dy else TIMBER[2]
    stamp(img, part_pot(), 36, 13)
    # balcao de tabuas (cerca B remapeada)
    counter = {y: (7, 40) for y in range(20, 30)}
    fill_texture(img, counter, tex_timber(), ox=3, oy=0,
                 shade_east=5, ramp=TIMBER)
    for x in range(7, 41):
        p[x, 20] = TIMBER[3] if x < 34 else TIMBER[2]
        p[x, 29] = TIMBER[0]
    stamp(img, part_sign("coin"), 19, 20)
    stamp(img, part_crate(), 0, 17)
    stamp(img, part_crate(), 42, 19)
    stamp(img, part_pot(), 43, 8)
    for x in range(5, 43):                           # base de terra batida
        p[x, 30] = STONE[2] if x < 36 else STONE[1]
        p[x, 31] = STONE[1]
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_STALL))

def build_memorial():
    """Memorial junto a forja 32x32: estela de pedra, degraus, flores,
    vela acesa (requisito r177 + missao 'O turno que nao voltou')."""
    img = blank(32, 32)
    stamp(img, part_stele(), 6, 0)
    p = img.load()
    for i, (x0, x1, y) in enumerate(((5, 26, 26), (3, 28, 28), (0, 31, 30))):
        for yy in (y, y + 1):
            for x in range(x0, x1 + 1):
                p[x, yy] = STONE[2] if yy == y and x < x1 - 5 else STONE[1]
    stamp(img, part_bush(), 0, 16)
    stamp(img, part_bush(), 17, 17)
    for x, y, c in ((3, 23, EMBER[2]), (7, 25, IVORY), (24, 24, EMBER[2]),
                    (28, 26, GLASS_LIT[2]), (12, 27, IVORY)):
        p[x, y] = c
    # vela em nicho de pedra
    for y in range(22, 26):
        p[26, y] = STONE[3]; p[27, y] = STONE[2]
    p[26, 21] = EMBER[3]; p[26, 20] = EMBER[2]
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_MEMORIAL))

def build_mausoleum():
    """Mausoleu/entrada da Cripta 48x48: pedra funeraria, frontao,
    colunas, porta arqueada escura, musgo e rachadura."""
    img = blank(48, 48)
    p = img.load()
    # parede de pedra (cobble candidato remapeado, junta irregular)
    wall = {y: (6, 41) for y in range(16, 44)}
    fill_texture(img, wall, tex_stone(), ox=9, oy=5,
                 shade_east=6, ramp=STONE)
    # frontao triangular
    ped = {}
    for y in range(4, 15):
        half = 4 + (y - 4) * 1.7
        ped[y] = (24 - int(half), 23 + int(half))
    fill_texture(img, ped, tex_stone_well(), ox=4, oy=2,
                 shade_east=6, ramp=STONE)
    for y, (x0, x1) in ped.items():                  # borda do frontao
        p[x0, y] = STONE[3]; p[x1, y] = STONE[1]
    stamp(img, part_window_round(lit=False), 20, 7)  # oculo escuro
    for x in range(4, 44):                           # entablamento
        p[x, 15] = STONE[4] if x < 24 else STONE[3] if x < 36 else STONE[2]
        p[x, 16] = STONE[1]
    # colunas
    for cx in (7, 37):
        for y in range(17, 43):
            p[cx, y] = STONE[4]; p[cx + 1, y] = STONE[3]
            p[cx + 2, y] = STONE[3]; p[cx + 3, y] = STONE[2]
        for x in range(cx - 1, cx + 5):
            p[x, 17] = STONE[4] if x < cx + 2 else STONE[3]
            p[x, 42] = STONE[2]
    # porta arqueada escura com grade
    for y in range(24, 44):
        half = 6 if y > 28 else 3 + (y - 24)
        for x in range(24 - half, 24 + half):
            p[x, y] = COAL[0]
    for x in (20, 23, 26):                           # grades
        for y in range(28, 43):
            p[x, y] = COAL[2]
    for x in range(18, 30):
        p[x, 33] = COAL[2]
    for y in range(20, 43, 6):
        for x in range(12, 36):
            if (x + y) % 11:
                p[x, y] = STONE[2]
    # rachadura + musgo SE + degraus
    for x, y in ((34, 20), (33, 22), (34, 24), (33, 26), (32, 28)):
        p[x, y] = STONE[0]
    for x, y in ((40, 38), (41, 40), (39, 41), (40, 42), (12, 42)):
        p[x, y] = MOSS[2]
    for i, (x0, x1, y) in enumerate(((14, 33, 44), (11, 36, 46))):
        for yy in (y, y + 1):
            for x in range(x0, x1 + 1):
                p[x, yy] = STONE[2] if yy == y and x < x1 - 6 else STONE[1]
    stamp(img, part_bush(), 0, 34)                   # mato na base
    return despeckle(quantize_to(outline(declutter(img, 1)), PAL_MAUSOLEUM))

# ---------------------------------------------------------------- metricas
def metrics(img):
    px = [p for p in img.getdata() if p[3] > 0]
    n = len(px)
    cnt = Counter(px)
    top = cnt.most_common()
    def L(p):
        return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255
    dark = sum(1 for p in px if L(p) < 0.30) / n
    light = sum(1 for p in px if L(p) > 0.55) / n
    sat = [colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)[1] for p in px]
    # transicao + singleton + borda
    w, h = img.size
    grid = [[img.getpixel((x, y)) for x in range(w)] for y in range(h)]
    pairs = diff = 0
    for y in range(h):
        for x in range(w):
            if grid[y][x][3] == 0:
                continue
            for dx, dy in ((1, 0), (0, 1)):
                nx, ny = x + dx, y + dy
                if nx < w and ny < h and grid[ny][nx][3] > 0:
                    pairs += 1
                    diff += grid[y][x] != grid[ny][nx]
    seen = [[False] * w for _ in range(h)]
    single = 0
    for y in range(h):
        for x in range(w):
            if grid[y][x][3] == 0 or seen[y][x]:
                continue
            q, comp = deque([(x, y)]), []
            seen[y][x] = True
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] \
                            and grid[ny][nx] == grid[y][x]:
                        seen[ny][nx] = True
                        q.append((nx, ny))
            if len(comp) == 1:
                single += 1
    edge = edge_dark = 0
    for y in range(h):
        for x in range(w):
            if grid[y][x][3] == 0:
                continue
            if x == 0 or y == 0 or x == w - 1 or y == h - 1 or \
                    grid[y][x - 1][3] == 0 or grid[y][x + 1][3] == 0 or \
                    grid[y - 1][x][3] == 0 or grid[y + 1][x][3] == 0:
                edge += 1
                edge_dark += L(grid[y][x]) < 0.15
    bbox = img.getbbox()
    fill = n / ((bbox[2] - bbox[0]) * (bbox[3] - bbox[1]))
    # luz NW-SE sobre a bbox
    def quad(x0, x1, y0, y1):
        vals = [L(grid[y][x]) for y in range(y0, y1) for x in range(x0, x1)
                if grid[y][x][3] > 0]
        return sum(vals) / max(1, len(vals))
    mx, my = (bbox[0] + bbox[2]) // 2, (bbox[1] + bbox[3]) // 2
    nw = quad(bbox[0], mx, bbox[1], my)
    se = quad(mx, bbox[2], my, bbox[3])
    return {
        "size": [w, h], "colors": len(cnt),
        "top1": round(top[0][1] / n, 3),
        "top2": round(sum(v for _, v in top[:2]) / n, 3),
        "value_dark": round(dark, 3), "value_mid": round(1 - dark - light, 3),
        "value_light": round(light, 3),
        "sat_mean": round(sum(sat) / n, 3),
        "sat_gt_0.5": round(sum(1 for s in sat if s > 0.5) / n, 3),
        "transition": round(diff / max(1, pairs), 3),
        "singleton": round(single / n, 3),
        "edge_dark": round(edge_dark / max(1, edge), 3),
        "bbox_fill": round(fill, 3),
        "light_nw_se": round(nw - se, 3),
    }

def gate(m, max_colors=10):
    """Faixas Signature de docs/art/08 secao 4 (objeto/casa)."""
    checks = {
        "colors<=%d" % max_colors: m["colors"] <= max_colors,
        "top1<=0.55": m["top1"] <= 0.55,
        "top2<=0.80": m["top2"] <= 0.80,
        "dark 0.12-0.25": 0.12 <= m["value_dark"] <= 0.25,
        "mid 0.55-0.70": 0.55 <= m["value_mid"] <= 0.70,
        "light 0.08-0.18": 0.08 <= m["value_light"] <= 0.18,
        "sat_mean<=0.50": m["sat_mean"] <= 0.50,
        "sat>0.5<=0.30": m["sat_gt_0.5"] <= 0.30,
        "transition<=0.22": m["transition"] <= 0.22,
        "singleton<=0.03": m["singleton"] <= 0.03,
        "edge_dark 0.35-0.65": 0.35 <= m["edge_dark"] <= 0.65,
        "bbox_fill 0.70-0.92": 0.70 <= m["bbox_fill"] <= 0.92,
        "light_nw_se>=0.04": m["light_nw_se"] >= 0.04,
    }
    return checks

# ---------------------------------------------------------------- prancha
def sheet(buildings, path):
    """Prancha de gate: zoom NN 5x, silhueta, cinza (squint), resolucao
    real 1x/2x/3x sobre grama B, referencia B, cena 390 e pecas."""
    grass = Image.open(os.path.join(
        ROOT, "assets/sprites/pro/grass-01.png")).convert("RGBA")
    dirt = Image.open(os.path.join(
        ROOT, "assets/sprites/pro/dirt-01.png")).convert("RGBA")
    barn = src("barn")
    font = ImageFont.load_default()
    W, H = 1500, 1920
    img = Image.new("RGB", (W, H), (32, 40, 28))
    d = ImageDraw.Draw(img)
    d.text((16, 10), "Frente D - Signature Pedraverde construcoes | gate vs B: "
           "zoom NN + silhueta + cinza + resolucao real 1x/2x/3x",
           fill=(246, 236, 214), font=font)
    # referencia B (topo direito)
    d.text((1090, 34), "REF B house-barn 64x64 (reprovada como casa)",
           fill=(217, 184, 120), font=font)
    b5 = barn.resize((320, 320), Image.NEAREST)
    img.paste(b5, (1090, 52), b5)
    d.text((1090, 378), "B: 7 cores, top1 0.55, parede ~0, luz NW-SE ~+0.01",
           fill=(203, 191, 165), font=font)
    order = ["house-lia", "house-eldrin", "forge-borin",
             "market-stall", "memorial", "mausoleum"]
    for i, name in enumerate(order):
        b = buildings[name]
        cx = 16 + (i % 3) * 356
        cy = 34 + (i // 3) * 545
        if i == 2:
            cx = 700  # forja e larga; ref B ocupa a direita da 1a linha
        d.text((cx, cy), "%s %dx%d" % (name, b.width, b.height),
               fill=(246, 236, 214), font=font)
        big = b.resize((b.width * 5, b.height * 5), Image.NEAREST)
        img.paste(big, (cx, cy + 18), big)
        # cinza + silhueta 2x
        gy = cy + 18 + big.height + 10
        for j, mode in enumerate(("gray", "black")):
            m = Image.new("RGBA", b.size, (0, 0, 0, 0))
            mp, bp = m.load(), b.load()
            for yy in range(b.height):
                for xx in range(b.width):
                    if bp[xx, yy][3]:
                        v = int(lum(bp[xx, yy])) if mode == "gray" else 10
                        mp[xx, yy] = (v, v, v, 255)
            m2 = m.resize((b.width * 2, b.height * 2), Image.NEAREST)
            img.paste(m2, (cx + j * (b.width * 2 + 12), gy), m2)
        # resolucao real sobre grama
        ry = gy + b.height * 2 + 12
        rx = cx
        for sc in (1, 2, 3):
            tile = Image.new("RGBA", (b.width * sc, b.height * sc), (0, 0, 0, 0))
            for ty in range(0, tile.height, 16 * sc):
                for tx in range(0, tile.width, 16 * sc):
                    tile.alpha_composite(
                        grass.resize((16 * sc, 16 * sc), Image.NEAREST), (tx, ty))
            tile.alpha_composite(
                b.resize((b.width * sc, b.height * sc), Image.NEAREST), (0, 0))
            img.paste(tile, (rx, ry), tile)
            d.text((rx, ry + tile.height + 2), "%dx" % sc,
                    fill=(203, 191, 165), font=font)
            rx += b.width * sc + 14
    # cena simulada largura 390 (tile logico 16 -> 48px)
    sy = 1145
    d.text((16, sy - 18), "Cena simulada 390px (tile 16->48, chao B, "
           "sombra de contato SE)", fill=(246, 236, 214), font=font)
    scene = Image.new("RGBA", (390, 500), (0, 0, 0, 255))
    for ty in range(0, 500, 48):
        for tx in range(0, 390, 48):
            g = grass if (tx // 48 + ty // 48) % 3 else dirt
            scene.alpha_composite(g.resize((48, 48), Image.NEAREST), (tx, ty))
    pos = [(8, 16), (196, 10), (24, 196), (238, 206), (140, 352), (248, 340)]
    sd = ImageDraw.Draw(scene)
    for name, (px_, py_) in zip(order, pos):
        b = buildings[name]
        big = b.resize((b.width * 3, b.height * 3), Image.NEAREST)
        sd.ellipse([px_ + 6, py_ + big.height - 16, px_ + big.width - 2,
                    py_ + big.height + 4], fill=(18, 16, 13, 110))
        scene.alpha_composite(big, (px_, py_))
        # fumaca da forja/casas na cena
        if name in ("forge-borin", "house-lia", "house-eldrin"):
            sm = part_smoke(0).resize((36, 18), Image.NEAREST)
            scene.alpha_composite(sm, (px_ + 30, py_ - 12))
    img.paste(scene.convert("RGB"), (16, sy))
    # pecas modulares
    d.text((440, sy - 18), "Pecas modulares parts/ (zoom 3x)",
           fill=(246, 236, 214), font=font)
    px_, py_ = 440, sy
    for name in sorted(os.listdir(PARTS)):
        part = Image.open(os.path.join(PARTS, name)).convert("RGBA")
        big = part.resize((part.width * 3, part.height * 3), Image.NEAREST)
        if px_ + big.width > W - 10:
            px_ = 440
            py_ += 96
        img.paste(big, (px_, py_), big)
        d.text((px_, py_ + big.height + 2), name[:-4],
                fill=(203, 191, 165), font=font)
        px_ += max(big.width, 72) + 16
    img.save(path)
    return path

# ---------------------------------------------------------------- main
BUILDINGS = [
    ("house-lia", build_lia, 16, "residencia da Lia (HOUSES 6,13, telhado #8D4145; horta/floreira)"),
    ("house-eldrin", build_eldrin, 14, "residencia do Anciao Eldrin (HOUSES 11,13, #69547C; estandarte da cerimonia)"),
    ("forge-borin", build_forge, 18, "ferraria/loja do Borin (HOUSES 15,15 shop:true, #5a4632)"),
    ("market-stall", build_stall, 12, "barraca de comercio da praca"),
    ("memorial", build_memorial, 10, "memorial junto a forja (r177; missao da Galeria)"),
    ("mausoleum", build_mausoleum, 10, "mausoleu/entrada da Cripta (CRYPT_DOOR 24,9)"),
]

COMPONENT_ORIGIN = {
    "barn": "Ninja Adventure CC0 (Pixel-Boy & AAA) via assets/sprites/pro/house-barn.png (crop tileset_village_abandoned [192,112,64,64]); tabuas/enxaimel e manchas de musgo recortadas e remapeadas por luminancia",
    "fence": "Ninja Adventure CC0 via assets/sprites/pro/fence-wood-01.png; tabuas remapeadas",
    "well": "Ninja Adventure CC0 via assets/sprites/pro/well-round.png (tileset_wall_simple); arco de pedra remapeado",
    "floor": "Ninja Adventure CC0 candidato tileset_interior_floor.png; cobble escuro recortado e remapeado (motivo ornamental rejeitado)",
    "crate/pot/bush": "Ninja Adventure CC0 via assets/sprites/pro/{crate,pot,bush}-01.png; recolor de material",
    "weapons": "Ninja Adventure CC0 candidatos weapon-{axe,big-sword,book}-sprite.png; aco frio remapeado p/ aco quente/bronze",
    "particles": "Ninja Adventure CC0 candidatos particle-{rock,wood}.png; remapeados p/ carvao/lenha",
    "authored": "forma autoral pixel-a-pixel (mascaras de linha + mapas de caracteres) neste script; nenhuma primitiva Pillow como arte final",
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", default=None)
    args = ap.parse_args()
    os.makedirs(PARTS, exist_ok=True)

    # pecas modulares exportadas
    parts = {
        "roof-shingle-red": (tex_roof(ROOF_RED).crop((0, 0, 16, 16)), "barn"),
        "roof-shingle-plum": (tex_roof(ROOF_PLUM).crop((0, 0, 16, 16)), "barn"),
        "roof-shingle-brown": (tex_roof(ROOF_BROWN).crop((0, 0, 16, 16)), "barn"),
        "wall-plaster": (tex_plaster().crop((0, 0, 16, 16)), "barn"),
        "wall-stone": (tex_stone().crop((0, 0, 16, 16)), "floor"),
        "foundation-stone": (tex_stone_well().crop((0, 0, 16, 16)), "well"),
        "timber-plank": (tex_timber().crop((0, 0, 16, 16)), "fence"),
        "door-wood": (part_door(), "authored"),
        "door-arched": (part_door(arched=True), "authored"),
        "door-iron": (part_door(iron=True), "authored"),
        "window-lit": (part_window(True), "authored"),
        "window-dark": (part_window(False), "authored"),
        "window-tall-lit": (part_window(True, tall=True), "authored"),
        "window-round-lit": (part_window_round(True), "authored"),
        "window-round-dark": (part_window_round(False), "authored"),
        "chimney-stone": (part_chimney(), "well+authored"),
        "sign-anvil": (part_sign("anvil"), "fence+authored"),
        "sign-book": (part_sign("book"), "fence+authored"),
        "sign-flower": (part_sign("flower"), "fence+authored"),
        "sign-coin": (part_sign("coin"), "fence+authored"),
        "hearth": (part_hearth(), "floor+authored"),
        "anvil": (part_anvil(), "authored"),
        "coal-pile": (part_coal(), "particles"),
        "log-pile": (part_logs(), "particles"),
        "weapon-rack": (part_rack(), "weapons+authored"),
        "barrel-quench": (part_barrel(), "fence+authored"),
        "crate-b": (part_crate(), "crate/pot/bush"),
        "pot-b": (part_pot(), "crate/pot/bush"),
        "bush-b": (part_bush(), "crate/pot/bush"),
        "flower-box": (part_flowerbox(), "crate/pot/bush+authored"),
        "banner-eldrin": (part_banner(), "authored"),
        "stele": (part_stele(), "well+authored"),
        "smoke-0": (part_smoke(0), "authored"),
        "smoke-1": (part_smoke(1), "authored"),
    }
    for name, (img, origin) in parts.items():
        save_part(name, img, origin)

    entries = []
    built = {}
    for name, fn, max_colors, desc in BUILDINGS:
        img = fn()
        built[name] = img
        path = os.path.join(OUT, name + ".png")
        img.save(path)
        m = metrics(img)
        checks = gate(m, max_colors)
        entries.append({
            "id": "signature/buildings/" + name,
            "file": "assets/sprites/signature/buildings/%s.png" % name,
            "description": desc,
            "size": m["size"],
            "footprint_tiles": [img.width // 16, 2 if img.height >= 48 else 1],
            "anchor": "pe (base sul), transbordo p/ norte",
            "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
            "metrics": m,
            "gate_08": checks,
            "gate_pass": all(checks.values()),
            "verdict": "PARTIAL (ate playtest do Christyan)",
        })
        print(name, m, "GATE", "PASS" if all(checks.values()) else
              "FAIL " + ",".join(k for k, v in checks.items() if not v))

    barn_m = metrics(src("barn"))
    manifest = {
        "$schema": "aldenor-signature-buildings/1 (parcial - nao e o manifesto principal)",
        "front": "D - Art Pipeline 2.0 Signature Pedraverde construcoes",
        "date": "2026-12-18",
        "method": "composicao modular de componentes licenciados B Ninja CC0 "
                  "(recorte/recolor/material por luminancia) + forma autoral "
                  "pixel-a-pixel; primitivas Pillow nao usadas como arte final",
        "component_origin": COMPONENT_ORIGIN,
        "palette_exceptions": [
            "telhado Lia/Eldrin: rampas dessaturadas das cores reais de HOUSES (#8D4145/#69547C)",
            "pedra quente acinzentada: separacao de material (docs/art/08)",
            "brasa da fornalha: acento emissivo raro",
        ],
        "parts": [{"id": "signature/buildings/parts/" + n,
                   "file": "assets/sprites/signature/buildings/parts/%s.png" % n,
                   "origin": o} for n, o in sorted(PART_ORIGIN.items())],
        "buildings": entries,
        "reference_b_house_barn_metrics": barn_m,
        "rejections": [
            "v1: textura B remapeada em contraste total = speckle (transicao 0.47, singleton 7%) -> material esparso sobre massa + declutter por maioria",
            "v4: telhados pastel/chapados e reboco lamacento -> base de telha um degrau abaixo, reboco dessaturado",
            "v5/v6: porta/janela verdes (quantizacao caia no musgo), fornalha lia como pinheiro preto, arbusto laje verde -> madeira escura exata na paleta, boca larga baixa, volume NW/SE no arbusto",
            "memorial v1-v6: estela redimensionada lia como rosto/blob -> estela nativa 20x26",
            "house-barn B como casa: rejeitada (celeiro gambrel 64x64 sem parede, docs/art/08) - usada so como material",
            "motivo ornamental do tileset_interior_floor: rejeitado (le tatami/templo, docs/art/09) - so o cobble escuro entrou",
            "casas C primitivas (house-original-01/02): nao reutilizadas como final (primitiva rejeitada, ART_REQUIREMENTS H3)",
        ],
        "not_done": [
            "renderer/manifesto principal/atlas nao editados (integracao e do integrador)",
            "fumaca exportada como pecas smoke-0/1; animacao/VFX no renderer",
            "sem staging, sem push",
        ],
    }
    with open(MANIFEST, "w") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    print("manifest:", MANIFEST)
    if args.sheet:
        print("sheet:", sheet(built, args.sheet))

if __name__ == "__main__":
    main()
