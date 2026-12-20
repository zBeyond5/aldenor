#!/usr/bin/env python3
"""Frente F (Art Pipeline 2.0) — props Signature autorais + prova de personagem.

Decisão de personagem: NÃO redesenhar Kael/NPC. O sprite atual é 16x16 e
tudo que o jogador personalizou está alinhado a esse mapa: aparência
(src/appearance.js: 6 cabelos x 8 cores x 6 peles x 4 olhos x 4 trajes x
6 cores x 3 acessórios), camadas de equipamento EQUIP_LAYERS (rosto nas
linhas 4-7 intocado), poses de andar/batalha, arma de classe em overlay
(5 classes) e o contrato coop pubEquip/appearance serializável. Um corpo
16x24 novo quebraria as quatro camadas ao mesmo tempo; a amostra aqui
insere o Kael EXISTENTE (mapas lidos de src/, sem cópia divergente) na
cena B, com equipamento e variante de aparência, e entrega componentes
novos ao redor dele: props de vila desenhados à mão em mapa de pixel
(cluster deliberado, não primitiva ImageDraw), paleta fechada
Pedraverde+mestra, luz NW, contorno seletivo, âncora no pé.

Também trata o experimento de IA (objeto individual, não prancha):
chroma pela cor amostrada -> trim -> redução para a grade 16x32 por
média de célula -> quantização para a paleta fechada -> contorno
seletivo SE. O candidato só é aceito se vencer o prop autoral
equivalente nos gates de docs/art/08; senão fica rejeitado com métricas
registradas no manifesto parcial (o bruto não entra no repo).

Uso:
  python3 tools/art/signature_props.py [--ia-raw CAMINHO]
Saídas:
  assets/sprites/signature/props/*.png
  assets/manifests/signature-props.json   (parcial; NÃO toca assets.json)
  audit/art-pipeline-2/frente-f.png       (prancha, para olhar)
Origem/licença: props originais do projeto Aldenor (mapas neste arquivo),
sem asset de terceiro; cena de prova usa sprites B CC0 já licenciados
(Ninja Adventure, Pixel-Boy & AAA — ver LICENSES.md) e o Kael do código.
"""
import argparse, hashlib, json, math, os, re, sys
from collections import Counter, deque
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_SPRITES = os.path.join(ROOT, "assets/sprites/signature/props")
OUT_MANIFEST = os.path.join(ROOT, "assets/manifests/signature-props.json")
OUT_BOARD = os.path.join(ROOT, "audit/art-pipeline-2/frente-f.png")

# Paleta fechada (assets/palettes/pedraverde.json + aldenor-master.json).
# Nenhuma cor fora daqui entra nos props autorais.
PAL = {
    "O": "#1C2416",  # outline Pedraverde
    "k": "#201B14", "K": "#2A2318", "p": "#3A3022",        # carvão/pedra
    "P": "#CBBFA5", "i": "#E9D9B6", "I": "#F6ECD6",        # marfim
    "w": "#4A3826", "W": "#665032", "v": "#84683F", "V": "#A58554",  # madeira
    "t": "#7A3E2A", "T": "#9A5636", "u": "#B87348",        # terracota
    "b": "#7A5C22", "B": "#B08D57", "y": "#D9B878", "Y": "#E8C476",  # bronze/âmbar
    "g": "#2F4726", "G": "#456334", "l": "#5F7F42", "L": "#7FA055",  # vegetação
}
CLOSED = sorted(set(PAL.values()))

# ---------------------------------------------------------------- props
# Mapas desenhados à mão, cluster a cluster. Luz NW (esquerda/topo mais
# claros), sombra SE, contorno seletivo (base e lado SE; topo respira).
PROPS = {
    "lantern-post": {  # 16x32 — ferro/bronze e vidro âmbar (vocabulário 08 §4.5)
        "anchor": [8, 32], "collision": [1, 1], "layer": "object",
        "map": [
            ".......yy.......",
            "......yBBb......",
            ".....yBBBBb.....",
            "....yBBBBBBb....",
            "...yBBBBBBBBb...",
            "..OOOOOOOOOOOO..",
            "...ObYYYYYYbO...",
            "...ObYYyYYYbO...",
            "...ObYYyYYYbO...",
            "...ObYYYYyybO...",
            "...ObYyyyyybO...",
            "...ObYyyyyybO...",
            "...OOOOOOOOOO...",
            "....yBBBBBBb....",
            "......Bbb.......",
            "......Bbb.......",
            "......Bbb.......",
            "......Bbb.......",
            ".....yBBBb......",
            "......Bbb.......",
            "......Bbb.......",
            "......Bbb.......",
            "......Bbb.......",
            "......Bbb.......",
            ".....yBBBb......",
            "......Bbb.......",
            "....WWWWWWWW....",
            "...WWWWWWWWwwO..",
            "...WWWWwwwwwO...",
            "..WWWWwwwwwwO...",
            "..WWwwwwwwwwO...",
            ".OOOOOOOOOOOOO..",
        ]},
    "barrel": {  # 16x16 — carvalho em bandas de 3px, aros bronze, topo 2:1
        "anchor": [8, 16], "collision": [1, 1], "layer": "object",
        "map": [
            "................",
            "....VVVVVVVV....",
            "..VVVVVVVVVVVV..",
            ".VVVVvvvvvvvvwwO",
            ".VVVvvvvvvvwwwO.",
            ".VVVvvvvvvvwwwO.",
            ".bBBBBBBBBBBbbO.",
            ".VVVvvvvvvvwwwO.",
            ".VVVvvvvvvvwwwO.",
            ".VVVvvvvvvvwwwO.",
            ".bBBBBBBBBBBbbO.",
            ".VVVvvvvvvvwwwO.",
            "..VVvvvvvvwwwO..",
            "..VVvvvvvvwwwO..",
            "...OOOOOOOOOO...",
            "................",
        ]},
    "fence-h": {  # 32x16 — cerca de troncos SEM chão embutido (defeito B)
        "anchor": [16, 16], "collision": [2, 1], "layer": "object",
        "map": [
            "................................",
            "..VV..........VV..........VV....",
            ".VVvv........VVvv........VVvv...",
            ".VVvv........VVvv........VVvv...",
            ".VVvv........VVvv........VVvv...",
            "VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV.",
            "vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvO",
            ".VVvv........VVvv........VVvv...",
            ".VVvv........VVvv........VVvv...",
            ".VVvv........VVvv........VVvv...",
            "VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV.",
            "vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvO",
            ".VVww........VVww........VVww...",
            ".VVww........VVww........VVww...",
            ".VVww........VVww........VVww...",
            ".OOOO........OOOO........OOOO...",
        ]},
    "firewood": {  # 32x16 — lenha empilhada, anéis na face oeste
        "anchor": [16, 16], "collision": [2, 1], "layer": "object",
        "map": [
            "................................",
            "................................",
            "..VVVV..........................",
            ".VVVVVV..vvvvvvvvvvvvvvvvvvvv...",
            ".VvWWvV.vvvvvvvvvvvvvvvvvvvvvwO.",
            ".VvWWvV.vvvvvvvvvvvvvvvvvvvvvwO.",
            "..VVVV...wwwwwwwwwwwwwwwwwwwwO..",
            "...VVVV.........................",
            "..VVVVVV..vvvvvvvvvvvvvvvvvvv...",
            ".VvWWvV.vvvvvvvvvvvvvvvvvvvvvwO.",
            ".VvWWvV.vvvvvvvvvvvvvvvvvvvvvwO.",
            "..VVVV...wwwwwwwwwwwwwwwwwwwwO..",
            "...VVVV.........................",
            "..VVVVVV..vvvvvvvvvvvvvvvvvvv...",
            ".VvWWvV.vvvvvvvvvvvvvvvvvvvvvwO.",
            "..OOOO...OOOOOOOOOOOOOOOOOOOOO..",
        ]},
    "signpost": {  # 16x32 — placa de madeira, marcas talhadas (sem texto)
        "anchor": [8, 32], "collision": [1, 1], "layer": "object",
        "map": [
            ".......VV.......",
            "......VVvv......",
            ".......Vv.......",
            "..VVVVVVVVVVV...",
            ".VVvvvvvvvvvvv..",
            ".VVvv-ww-wwvvvV.",
            ".VVvvvvvvvvvvv..",
            "..wwwwwwwwwww...",
            ".......Vv.......",
            "...VVVVVVVVVVV..",
            "..VVvvvvvvvvvvV.",
            ".Vvvv-ww-ww-vvV.",
            "..VVvvvvvvvvvvV.",
            "...wwwwwwwwwww..",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......Vv.......",
            ".......VW.......",
            "......gVWg......",
            ".....gGVWGg.....",
            "....WWWWVWWW....",
            "...WWWWWWwwO....",
            "...WWWWwwwO.....",
            "..WWWWwwwwO.....",
            "..WWwwwwwwO.....",
            ".OOOOOOOOOOO....",
        ]},
    "grain-sack": {  # 16x16 — saco de grãos com remendo terracota
        "anchor": [8, 16], "collision": [1, 1], "layer": "decor",
        "map": [
            "................",
            "......VVVV......",
            ".....VVvvvv.....",
            "......bbbb......",
            ".....VVVVVV.....",
            "....VVvvvvvv....",
            "...VVvvvvvvvv...",
            "..VVvvvvvvvvW...",
            "..VVvvvvTTvvWO..",
            "..VVvvvvTTvvWO..",
            "..VVvvvvTTvvWO..",
            "..VVvvvvvvvvWO..",
            "...VVvvvvvvvvO..",
            "...VVvvvvvvvvO..",
            "....OOOOOOOOO...",
            "................",
        ]},
}
# '-' nas placas = talho escuro (mesma madeira sombra)
PAL["-"] = PAL["w"]


def hex2rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def render_map(rows, pal):
    h, w = len(rows), len(rows[0])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(rows):
        assert len(row) == w, f"linha {y} com {len(row)} != {w}: {row!r}"
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = hex2rgb(pal[ch]) + (255,)
    return im


# ---------------------------------------------------------------- métricas (08 §5.2)
def metrics(im):
    w, h = im.size
    px = im.load()
    opaque = [(x, y, px[x, y][:3]) for y in range(h) for x in range(w) if px[x, y][3] > 0]
    n = len(opaque)
    if not n:
        return {"pixels": 0}
    cols = Counter(c for _, _, c in opaque)
    lum = lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    def sat(c):
        mx, mn = max(c), min(c)
        return 0.0 if mx == 0 else (mx - mn) / mx
    dark = sum(1 for _, _, c in opaque if lum(c) < 0.30 * 255) / n
    light = sum(1 for _, _, c in opaque if lum(c) > 0.55 * 255) / n
    edge = [(x, y, c) for x, y, c in opaque
            if x == 0 or y == 0 or x == w - 1 or y == h - 1
            or px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0
            or px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0]
    dark_edge = sum(1 for _, _, c in edge if lum(c) < 0.15 * 255) / max(1, len(edge))
    pairs = trans = 0
    for x, y, c in opaque:
        for dx, dy in ((1, 0), (0, 1)):
            nx, ny = x + dx, y + dy
            if nx < w and ny < h and px[nx, ny][3] > 0:
                pairs += 1
                trans += px[nx, ny][:3] != c
    # clusters (4-vizinhos, mesma cor) p/ singleton
    seen, single = set(), 0
    occ = {(x, y): c for x, y, c in opaque}
    for s in occ:
        if s in seen:
            continue
        q, comp = deque([s]), []
        seen.add(s)
        while q:
            cur = q.popleft(); comp.append(cur)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb = (cur[0] + dx, cur[1] + dy)
                if nb in occ and nb not in seen and occ[nb] == occ[s]:
                    seen.add(nb); q.append(nb)
        single += len(comp) == 1
    xs = [x for x, _, _ in opaque]; ys = [y for _, y, _ in opaque]
    bbox = (max(xs) - min(xs) + 1) * (max(ys) - min(ys) + 1)
    nw = [lum(c) for x, y, c in opaque if x < w / 2 and y < h / 2]
    se = [lum(c) for x, y, c in opaque if x >= w / 2 and y >= h / 2]
    top = [v / n for _, v in cols.most_common(2)]
    return {
        "size": [w, h], "pixels": n, "colors": len(cols),
        "top1": round(top[0], 3), "top2": round(sum(top), 3),
        "valueDark": round(dark, 3), "valueMid": round(1 - dark - light, 3),
        "valueLight": round(light, 3),
        "satMean": round(sum(sat(c) for _, _, c in opaque) / n, 3),
        "satHigh": round(sum(1 for _, _, c in opaque if sat(c) > 0.5) / n, 3),
        "darkEdge": round(dark_edge, 3),
        "transition": round(trans / max(1, pairs), 3),
        "singleton": round(single / n, 3),
        "bboxFill": round(n / bbox, 3),
        "lightNWminusSE": round(((sum(nw) / len(nw)) - (sum(se) / len(se))) / 255, 3) if nw and se else None,
    }


def gate(m, layer):
    """Gates de docs/art/08 §4 (objeto/decor). Retorna lista de violações."""
    v = []
    if m["colors"] > 8: v.append(f"cores {m['colors']}>8")
    if m["top1"] > 0.55: v.append(f"top1 {m['top1']}>0.55")
    if m["top2"] > 0.80: v.append(f"top2 {m['top2']}>0.80")
    if not (0.12 <= m["valueDark"] <= 0.25): v.append(f"valor escuro {m['valueDark']} fora 0.12-0.25")
    if m["satMean"] > 0.50: v.append(f"saturação média {m['satMean']}>0.50")
    if m["satHigh"] > 0.30: v.append(f"S>0.5 {m['satHigh']}>0.30")
    lo, hi = (0.35, 0.65) if layer == "object" else (0.15, 0.40)
    if not (lo <= m["darkEdge"] <= hi): v.append(f"borda escura {m['darkEdge']} fora {lo}-{hi}")
    if m["transition"] > 0.22: v.append(f"transição {m['transition']}>0.22")
    if m["singleton"] > 0.03: v.append(f"singleton {m['singleton']}>0.03")
    if m["lightNWminusSE"] is None or m["lightNWminusSE"] < 0.04:
        v.append(f"luz NW-SE {m['lightNWminusSE']}<0.04")
    return v


# ---------------------------------------------------------------- IA tratada
def treat_ai(raw_path, tw=16, th=32):
    """Chroma amostrado -> trim -> grade -> paleta fechada -> contorno SE."""
    im = Image.open(raw_path).convert("RGB")
    w, h = im.size
    corners = [im.getpixel(p) for p in [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]]
    bg = tuple(sorted(c[i] for c in corners)[1] for i in range(3))
    px = im.load()
    mask = Image.new("L", (w, h), 0); mp = mask.load()
    raw_colors = set()
    for y in range(h):
        for x in range(w):
            c = px[x, y]; raw_colors.add(c)
            if math.dist(c, bg) > 90:
                mp[x, y] = 255
    bbox = mask.getbbox()
    im, mask = im.crop(bbox), mask.crop(bbox)
    cw, ch = im.size[0] / tw, im.size[1] / th
    closed = [hex2rgb(c) for c in CLOSED]
    out = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); op = out.load()
    ip, mp = im.load(), mask.load()
    for gy in range(th):
        for gx in range(tw):
            cell = [ip[x, y] for y in range(int(gy * ch), max(int(gy * ch) + 1, int((gy + 1) * ch)))
                    for x in range(int(gx * cw), max(int(gx * cw) + 1, int((gx + 1) * cw)))
                    if mp[x, y]]
            total = (max(int(gx * cw) + 1, int((gx + 1) * cw)) - int(gx * cw)) * \
                    (max(int(gy * ch) + 1, int((gy + 1) * ch)) - int(gy * ch))
            if len(cell) < 0.35 * total:
                continue
            avg = tuple(sum(c[i] for c in cell) // len(cell) for i in range(3))
            best = min(closed, key=lambda c: math.dist(c, avg))
            op[gx, gy] = best + (255,)
    # contorno seletivo: lado SE e base ganham outline onde há vizinho vazio
    src = out.copy(); sp = src.load(); outline = hex2rgb(PAL["O"])
    for y in range(th):
        for x in range(tw):
            if sp[x, y][3] and (x + 1 >= tw or not sp[x + 1, y][3] or y + 1 >= th or not sp[x, y + 1][3]):
                if sp[x, y][:3] != outline:
                    op[x, y] = outline + (255,)
    return out, {"rawSize": [w, h], "rawColors": len(raw_colors),
                 "bgSampled": "#%02X%02X%02X" % bg, "trimBbox": list(bbox)}


# ---------------------------------------------------------------- Kael existente (lido do código)
def read_js_maps(path, names):
    src = open(path, encoding="utf-8").read()
    out = {}
    for name in names:
        m = re.search(r"var %s = \[(.*?)\];" % name, src, re.S)
        out[name] = re.findall(r'"([^"]*)"', m.group(1))
    return out


def read_pal():
    src = open(os.path.join(ROOT, "src/game/mundo/00-mapas-e-sprites.js"), encoding="utf-8").read()
    block = re.search(r"var PAL = \{(.*?)\};", src, re.S).group(1)
    return dict(re.findall(r'(\w):"(#[0-9A-Fa-f]{6})"', block))


def read_equip():
    src = open(os.path.join(ROOT, "src/game/mundo/12-cenario-e-personagens.js"), encoding="utf-8").read()
    block = re.search(r"var EQUIP_LAYERS = \{(.*?)\n    \};", src, re.S).group(1)
    layers = {}
    for name, body in re.findall(r"(\w+): \[(.*?)\]", block, re.S):
        layers[name] = re.findall(r'"([^"]*)"', body)
    return layers


def rarity_ramp(hexcol):
    r, g, b = hex2rgb(hexcol)
    tone = lambda f, a: "#%02X%02X%02X" % tuple(min(255, round(c * f + a)) for c in (r, g, b))
    return {"M": tone(1.0, 36), "m": hexcol, "d": tone(0.55, 0), "g": tone(1.25, 60)}


def hero_image(map_rows, pal, equip_layers=None, ramp=None):
    im = render_map(map_rows, pal)
    if equip_layers:
        for slot in ["escudo", "botas", "armadura", "luvas", "amuleto", "anel", "elmo"]:
            if slot in equip_layers:
                layer = render_map(equip_layers[slot], {**pal, **ramp})
                im.alpha_composite(layer, (0, 0))
    return im


def shadow(w_px):
    """Sombra de contato do renderer (drawGroundShadow): elipse SE, alpha baixo."""
    im = Image.new("RGBA", (w_px, max(3, round(w_px * 0.28))), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, w_px - 1, im.height - 1], fill=(18, 16, 13, 72))
    d.ellipse([w_px * 0.18, 1, w_px * 0.82, im.height - 2], fill=(18, 16, 13, 56))
    return im


# ---------------------------------------------------------------- cena B + prancha
def load_b(name):
    return Image.open(os.path.join(ROOT, "assets/sprites/pro", name)).convert("RGBA")


def compose_scene(prop_imgs, kael, kael_equip, villager):
    W, H = 256, 160
    scene = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    grass = [load_b(f"grass-0{i}.png") for i in (1, 2, 3)]
    dirt = load_b("dirt-01.png")
    for ty in range(H // 16):
        for tx in range(W // 16):
            tile = dirt if tx in (7, 8) else grass[(tx * 7 + ty * 13) % 3]
            scene.alpha_composite(tile, (tx * 16, ty * 16))
    # (imagem, x, footY, largura da sombra) — Y-sort pelo pé
    ents = [
        (load_b("tree-big-01.png"), 196, 66, 30),
        (load_b("house-barn.png"), 8, 84, 46),
        (load_b("bush-01.png"), 84, 78, 13),
        (prop_imgs["firewood"], 76, 96, 24),
        (prop_imgs["barrel"], 66, 100, 12),
        (prop_imgs["grain-sack"], 56, 102, 12),
        (prop_imgs["fence-h"], 160, 104, 26),
        (prop_imgs["fence-h"], 192, 104, 26),
        (load_b("pig-0.png"), 176, 118, 11),
        (villager, 156, 126, 11),
        (prop_imgs["signpost"], 104, 128, 12),
        (kael_equip, 120, 132, 11),
        (prop_imgs["lantern-post"], 140, 136, 12),
        (load_b("bush-02.png"), 16, 140, 13),
        (load_b("grass-tuft-01.png"), 224, 146, 0),
        (load_b("tree-small-01.png"), 222, 96, 20),
        (load_b("crate-01.png"), 84, 84, 12),
        (load_b("pot-01.png"), 96, 86, 11),
        (load_b("bush-02.png"), 206, 142, 13),
        (load_b("stones-01.png"), 36, 128, 0),
        (load_b("grass-tuft-01.png"), 60, 148, 0),
    ]
    for img, x, foot, shw in sorted(ents, key=lambda e: e[2]):
        if shw:
            scene.alpha_composite(shadow(shw), (x + img.width // 2 - shw // 2 + 1, foot - 3))
        scene.alpha_composite(img, (x, foot - img.height))
    return scene


def font(sz, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}", sz)


def board(scene, prop_imgs, heroes, ai_img, ai_raw_thumb, table_lines):
    BW, BH = 1240, 980
    bd = Image.new("RGB", (BW, BH), hex2rgb("#171410"))
    d = ImageDraw.Draw(bd)
    ivory, bronze, muted = hex2rgb("#F6ECD6"), hex2rgb("#D9B878"), hex2rgb("#CBBFA5")
    d.text((24, 16), "FRENTE F — personagem inserido (B) + props Signature autorais + experimento IA", font=font(21, True), fill=ivory)
    d.text((24, 46), "Kael/NPC existentes preservados (aparência, classes, equipamento, coop intactos) · props novos ao redor · PARTIAL até playtest",
           font=font(14), fill=muted)
    # cena 2x e 1x
    d.text((24, 78), "Cena B 2x — Kael equipado, sombra SE, Y-sort", font=font(15, True), fill=bronze)
    bd.paste(scene.resize((512, 320), Image.NEAREST), (24, 102))
    d.rectangle([23, 101, 536, 422], outline=bronze)
    d.text((560, 78), "Cena 1x (tile 16px real)", font=font(15, True), fill=bronze)
    bd.paste(scene, (560, 102))
    d.rectangle([559, 101, 816, 262], outline=bronze)
    for i, line in enumerate(["Escala: Kael 16px, porco 16,", "cerca 16 alt., lanterna/placa 32,", "árvore/casa B 48-64 (casa grande", "é defeito B conhecido, 08).", "Contorno escuro SE no ator/props;", "chão sem contorno (escada do 08)."]):
        d.text((560, 270 + i * 20), line, font=font(13), fill=muted)
    # heróis
    d.text((840, 78), "Kael existente 4x (sem redesenho)", font=font(15, True), fill=bronze)
    labels = ["frente", "lado", "costas", "equipado", "aparência var."]
    for i, (img, lab) in enumerate(zip(heroes, labels)):
        x = 840 + (i % 3) * 128; y = 102 + (i // 3) * 108
        bd.paste(Image.new("RGB", (80, 80), hex2rgb("#2E3B22")), (x, y))
        big = img.resize((64, 64), Image.NEAREST)
        bd.paste(big, (x + 8, y + 8), big)
        d.text((x, y + 84), lab, font=font(13), fill=muted)
    d.text((840, 330), "Equip: EQUIP_LAYERS reais (raridade 4);", font=font(13), fill=muted)
    d.text((840, 350), "rosto livre. Armas das 5 classes:", font=font(13), fill=muted)
    d.text((840, 370), "overlay atual mantido, sem tocar.", font=font(13), fill=muted)
    # props 4x + silhueta
    d.text((24, 438), "Props autorais 4x (paleta fechada, luz NW) e silhueta preta", font=font(15, True), fill=bronze)
    x = 24
    for name, img in prop_imgs.items():
        scale = 4 if img.height <= 16 else 3
        big = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        bd.paste(Image.new("RGB", (big.width + 8, 104), hex2rgb("#2E3B22")), (x, 462))
        bd.paste(big, (x + 4, 462 + 100 - big.height), big)
        sil = Image.new("RGBA", img.size, (0, 0, 0, 0))
        sil.putalpha(img.getchannel("A"))
        black = Image.new("RGBA", img.size, (0, 0, 0, 255)); black.putalpha(img.getchannel("A"))
        sb = black.resize((img.width * 2, img.height * 2), Image.NEAREST)
        bd.paste(sb, (x + 4, 572 + 64 - sb.height), sb)
        d.text((x, 642), name, font=font(12), fill=muted)
        x += big.width + 34
    # IA
    d.text((24, 676), "Experimento IA (objeto individual): bruto -> tratado 16x32 (grade+paleta+contorno) vs autoral", font=font(15, True), fill=bronze)
    if ai_raw_thumb is not None:
        bd.paste(ai_raw_thumb, (24, 702))
        d.text((24, 862), "bruto IA", font=font(12), fill=muted)
    if ai_img is not None:
        big = ai_img.resize((64, 128), Image.NEAREST)
        bd.paste(Image.new("RGB", (72, 136), hex2rgb("#2E3B22")), (210, 702))
        bd.paste(big, (214, 706), big)
        d.text((210, 842), "IA tratada 16x32", font=font(12), fill=muted)
    auth = prop_imgs["lantern-post"].resize((64, 128), Image.NEAREST)
    bd.paste(Image.new("RGB", (72, 136), hex2rgb("#2E3B22")), (330, 702))
    bd.paste(auth, (334, 706), auth)
    d.text((330, 842), "autoral 16x32", font=font(12), fill=muted)
    # tabela de métricas
    tx, ty = 430, 702
    for line in table_lines:
        d.text((tx, ty), line, font=font(13), fill=muted)
        ty += 19
    return bd


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ia-raw", help="imagem bruta gerada por IA (objeto individual)")
    args = ap.parse_args()
    os.makedirs(OUT_SPRITES, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_BOARD), exist_ok=True)

    prop_imgs, entries = {}, []
    for name, spec in PROPS.items():
        img = render_map(spec["map"], PAL)
        path = os.path.join(OUT_SPRITES, name + ".png")
        img.save(path)
        m = metrics(img)
        prop_imgs[name] = img
        entries.append({
            "id": f"signature-prop-{name}", "file": f"assets/sprites/signature/props/{name}.png",
            "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
            "size": list(img.size), "anchorFoot": spec["anchor"], "collisionTiles": spec["collision"],
            "layer": spec["layer"], "origin": "original Aldenor — mapa de pixel autoral em tools/art/signature_props.py (Frente F, 2026-12-18)",
            "license": "arte original do projeto; sem restrição de terceiros",
            "palette": "pedraverde + aldenor-master (fechada)", "light": "NW",
            "metrics": m, "gate08Violations": gate(m, spec["layer"]),
            "status": "candidato Signature — fora do atlas/manifesto principal até integração",
        })
        print(name, img.size, m, "gate:", gate(m, spec["layer"]) or "OK")

    # personagem existente, lido do código (nenhuma cópia divergente)
    maps = read_js_maps(os.path.join(ROOT, "src/game/mundo/00-mapas-e-sprites.js"),
                        ["KNIGHT_DOWN", "KNIGHT_SIDE", "KNIGHT_UP", "VILLAGER"])
    pal = read_pal()
    equip = read_equip()
    ramp = rarity_ramp("#F2C063")  # RARITY_GEM[4] real do jogo
    kael = hero_image(maps["KNIGHT_DOWN"], pal)
    kael_equip = hero_image(maps["KNIGHT_DOWN"], pal, equip, ramp)
    variant_pal = {**pal, "P": "#6b4a8a", "B": "#3f6b4f", "D": "#2a4a36",
                   "L": "#8fb996", "S": "#c68642"}  # pele/traje/pluma: personalização atual
    heroes = [kael, hero_image(maps["KNIGHT_SIDE"], pal), hero_image(maps["KNIGHT_UP"], pal),
              kael_equip, hero_image(maps["KNIGHT_DOWN"], variant_pal)]
    villager = hero_image(maps["VILLAGER"], {**pal, "A": "#a05a2c", "U": "#8D4145"})
    scene = compose_scene(prop_imgs, kael, kael_equip, villager)

    ai_img, ai_thumb, ai_record = None, None, {"status": "não executado"}
    table = ["métrica            autoral   IA tratada   gate 08"]
    auth_m = metrics(prop_imgs["lantern-post"])
    if args.ia_raw:
        ai_img, info = treat_ai(args.ia_raw)
        ai_m = metrics(ai_img)
        ai_viol = gate(ai_m, "object")
        raw = Image.open(args.ia_raw).convert("RGB")
        ai_thumb = raw.resize((160, 160), Image.LANCZOS)
        verdict = ("ACEITA" if not ai_viol and ai_m["transition"] <= auth_m["transition"]
                   else "REJEITADA — não supera o autoral nos gates de 08")
        ai_record = {
            "status": verdict, "method": "objeto individual; chroma amostrado -> trim -> "
            "média por célula 16x32 -> quantização paleta fechada -> contorno SE",
            "prompt": "lanterna de ferro medieval individual, pixel art 16-bit, vista 3/4, "
                      "paleta carvão/bronze/âmbar/marfim, luz NW, fundo magenta sólido",
            "origin": "geração IA do ambiente Muse em 2026-12-18; bruto fora do repo (audit)",
            "license": "sem licença de terceiro conhecida; não promovida a asset",
            **info, "metrics": ai_m, "gate08Violations": ai_viol,
            "authorialEquivalent": "lantern-post", "authorialMetrics": auth_m,
        }
        print("IA tratada", ai_m, "gate:", ai_viol, verdict)
        rows = [("cores", "colors", "<=8"), ("top1", "top1", "<=0.55"),
                ("valor escuro", "valueDark", "0.12-0.25"), ("sat. média", "satMean", "<=0.50"),
                ("borda escura", "darkEdge", "0.35-0.65"), ("transição", "transition", "<=0.22"),
                ("singleton", "singleton", "<=0.03"), ("luz NW-SE", "lightNWminusSE", ">=0.04"),
                ("bbox fill", "bboxFill", "0.70-0.92")]
        for lab, key, g in rows:
            table.append(f"{lab:<18} {str(auth_m[key]):<9} {str(ai_m[key]):<12} {g}")
        table.append("")
        table.append(f"bruto IA: {info['rawSize'][0]}x{info['rawSize'][1]}, {info['rawColors']} cores, fundo {info['bgSampled']}")
        table.append(f"veredito IA: {verdict}")
        table.append("bbox baixo nos dois = poste fino; gate 0.70-0.92 é p/ objeto sólido (08).")
        table.append("IA bruta: frontal vitoriana, base de pedra enorme, beiral levantado — fora do 3/4 e do vocabulário.")
    bd = board(scene, prop_imgs, heroes, ai_img, ai_thumb, table)
    bd.save(OUT_BOARD)
    print("prancha:", OUT_BOARD)

    manifest = {
        "$schema": "aldenor-signature-props/1",
        "status": "parcial — Frente F Art Pipeline 2.0 (2026-12-18); NÃO é o manifesto principal (assets.json intocado) e nada aqui entrou no atlas/renderer",
        "characterDecision": {
            "decision": "preservar Kael/NPC existentes; sem redesenho e sem NPC genérico externo",
            "why": "sprite 16x16 é o contrato de aparência (6 cabelos/8 cores/6 peles/4 olhos/4 trajes/6 cores/3 acessórios), "
                   "EQUIP_LAYERS por slot com rosto livre, poses andar/batalha, arma das 5 classes em overlay e coop "
                   "pubEquip/appearance serializável; corpo 16x24 quebraria as quatro camadas juntas",
            "proof": "cena B na prancha com Kael equipado + variante de aparência + aldeã existente, escala/sombra/contorno medidos",
            "future": "redesenho só como migração completa (aparência+equipamento+poses+coop) aprovada pelo Christyan",
        },
        "props": entries,
        "aiExperiment": ai_record,
        "board": "audit/art-pipeline-2/frente-f.png",
        "pendingIntegration": ["linha em LICENSES.md", "entrada no manifesto principal/atlas",
                               "renderer/Y-sort real", "playtest do Christyan (veredito máximo PARTIAL)"],
    }
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("manifesto parcial:", OUT_MANIFEST)


if __name__ == "__main__":
    main()
