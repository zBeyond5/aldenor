#!/usr/bin/env python3
"""Bancada A (Art Pipeline 3.0) — arvore + casa Pedraverde, redesenho asset.

Autoria pixel a pixel: silhuetas sao tabelas de spans desenhadas a mao
(lobos da copa, aguas do telhado), detalhe sao matrizes/clusters autorais
(porta, janela, chamine, folhas, telhas). Nenhuma primitiva geometrica
(elipse/retangulo Pillow) e a arte principal; Pillow so grava PNG e monta
folhas de bancada. Paleta fechada: assets/palettes/pedraverde.json
(+ signature timber/plaster/stoneWarm/roofLia). Luz NW, sel-out,
hue-shift por rampas. Nao integra no jogo; saida = evidencia bancada.
Uso: python3 tools/art/bancada-a-arvore-casa.py [--tag vN]
"""
import argparse, json, math, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.expanduser("~/workspace/aldenor")
OUT = os.path.expanduser("~/workspace/aldenor-ui-audit/art-pipeline-3-bancada/frente-a")

def hx(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5)) + (255,)
# rampas fechadas pedraverde.json / signature
VEG = [hx(c) for c in ("#1E2E1C", "#2F4726", "#456334", "#5F7F42", "#7FA055")]
ARCH = [hx(c) for c in ("#5A2E22", "#7A3E2A", "#9A5636", "#B87348", "#D09A68")]
TIMBER = [hx(c) for c in ("#2A1D12", "#4A3826", "#6B5638", "#8A7350")]
PLASTER = [hx(c) for c in ("#7E6F57", "#9A8262", "#BCA982", "#CBBFA5")]
STONE = [hx(c) for c in ("#332E26", "#4E4638", "#6E6250", "#8D7F68")]
ROOFLIA = [hx(c) for c in ("#5C3234", "#7E4542", "#9E6355", "#AE7A63")]
OUTLINE = hx("#1C2416"); GLASS = hx("#2E5450"); GLASS_L = hx("#5F9487")
BRONZE = hx("#B08D57"); EMBER = hx("#D98A3A"); IVORY = hx("#E9D9B6")

class Canvas:
    def __init__(self, w, h): self.w, self.h, self.px = w, h, {}
    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h: self.px[(x, y)] = c
    def span(self, y, x0, x1, c):
        for x in range(x0, x1 + 1): self.set(x, y, c)
    def stamp(self, ox, oy, rows, pal):
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in pal: self.set(ox + dx, oy + dy, pal[ch])
    def img(self):
        im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        for (x, y), c in self.px.items(): im.putpixel((x, y), c)
        return im
    def selout(self, light_edge, dark_edge):
        """Contorno seletivo: borda NW clara (cor do vizinho), SE/base escura."""
        edge = []
        for (x, y) in list(self.px):
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                if (x+dx, y+dy) not in self.px:
                    edge.append((x, y, dx, dy)); break
        for x, y, dx, dy in edge:
            # so rebaixa/escurece a propria borda, sem engrossar a silhueta
            self.px[(x, y)] = light_edge if (dx < 0 or dy < 0) and dy <= 0 else dark_edge

def desingleton(c, keep=()):
    from collections import Counter
    for (x, y), col in list(c.px.items()):
        if (x, y) in keep: continue
        nb = [c.px[(x+dx, y+dy)] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)) if (x+dx, y+dy) in c.px]
        if nb and col not in nb: c.px[(x, y)] = Counter(nb).most_common(1)[0][0]

# ---------------------------------------------------------------- arvore
# Lobos da copa: spans autorais por linha (y: x0-x1), bordas irregulares.
LOBE_A = {0:(12,18),1:(9,21),2:(7,23),3:(6,24),4:(5,25),5:(5,26),6:(4,26),
          7:(4,27),8:(4,27),9:(5,27),10:(5,26),11:(6,25),12:(7,24),13:(8,22)}
LOBE_B = {5:(20,26),6:(19,28),7:(19,29),8:(19,30),9:(19,30),10:(19,30),
          11:(19,29),12:(20,29),13:(20,28),14:(21,27),15:(22,26),16:(23,25)}
LOBE_C = {11:(3,10),12:(2,11),13:(2,12),14:(2,12),15:(3,12),16:(3,11),
          17:(4,11),18:(4,10),19:(5,9),20:(6,9),21:(6,8),22:(7,8)}
LOBE_D = {14:(17,25),15:(17,26),16:(17,26),17:(18,26),18:(18,25),19:(19,25),
          20:(19,25),21:(20,24),22:(20,24),23:(21,23),24:(21,22)}
LOBE_E = {16:(9,16),17:(9,17),18:(10,17),19:(10,16),20:(11,15),21:(12,14)}
LOBE_F = {12:(11,20),13:(10,21),14:(10,21),15:(11,20),16:(11,19),17:(12,18),18:(12,17),22:(13,18),23:(14,17)}

def tree(variant="a"):
    c = Canvas(32, 48)
    lobes = [LOBE_A, LOBE_B, LOBE_C, LOBE_D, LOBE_E, LOBE_F]
    c.span(41, 20, 26, TIMBER[2]); c.set(21, 42, TIMBER[0]); c.set(25, 42, TIMBER[0])
    if variant == "b":  # variante: espelho + lobos deslocados (anti-carimbo)
        lobes = [{y: (31 - x1, 31 - x0) for y, (x0, x1) in L.items()} for L in lobes]
    # tronco primeiro (copa cobre o topo): afunila, raiz alargada, veio
    trunk = {24:(13,18),25:(13,18),26:(13,18),27:(13,18),28:(13,18),29:(13,18),
             30:(13,18),31:(13,18),32:(13,18),33:(13,18),34:(13,18),35:(13,18),
             36:(13,18),37:(13,18),38:(13,18),39:(13,19),40:(12,19),41:(12,19),
             42:(12,20),43:(11,20),44:(11,21),45:(10,21),46:(10,22),47:(9,22)}
    if variant == "b":
        trunk = {y: (31 - x1, 31 - x0) for y, (x0, x1) in trunk.items()}
    for y, (x0, x1) in trunk.items():
        c.span(y, x0, x1, TIMBER[1])
        c.set(x0, y, TIMBER[2])          # fio de luz NW
        c.set(x1, y, TIMBER[0])          # sombra SE
        c.set(x1 - 1, y, TIMBER[0]) if y > 34 else None
    # galhos autorais (coords pixel a pixel) entrando na copa
    branches = [(14,27),(13,26),(12,25),(11,24),(10,23),(9,22),
                (17,26),(18,25),(19,24),(20,23),(21,22),
                (15,25),(15,24),(16,23)]
    if variant == "b": branches = [(31 - x, y) for x, y in branches]
    for x, y in branches: c.set(x, y, TIMBER[1]); c.set(x, y + 1, TIMBER[0])
    # veio/nos do tronco (gesto minimo madeira) + musgo na base NW
    for x, y in [(16,31),(16,32),(16,33),(15,38),(15,39),(15,40)]: c.set(31-x if variant=="b" else x, y, TIMBER[0])
    for x, y in [(12,44),(12,45),(11,45)]: c.set(31-x if variant=="b" else x, y, VEG[2])
    # copa: massa media
    for L in lobes:
        for y, (x0, x1) in L.items(): c.span(y, x0, x1, VEG[3])
    # valor: luz NW (topo/esquerda), sombra SE/base — zonas por lobo autoral
    def zone(lobe, rows, inset_l, inset_r, col):
        for y in rows:
            if y in lobe:
                x0, x1 = lobe[y]; c.span(y, x0 + inset_l, x1 - inset_r, col)
    A, B, C, D, E, F = lobes
    zone(A, range(0, 6), 1, 3, VEG[4])       # topo NW claro
    zone(A, range(6, 9), 1, 8, VEG[4])
    zone(C, range(11, 15), 1, 4, VEG[4])     # lobo oeste pega luz
    for x, y in [(18,1),(19,2),(6,4),(22,4),(23,5)]: c.set(31-x if variant=="b" else x, y, VEG[3])
    zone(B, range(13, 17), 2, 1, VEG[2])     # leste em meia-sombra
    zone(D, range(17, 24), 1, 0, VEG[1])     # saia SE em sombra
    zone(E, range(18, 22), 1, 0, VEG[1])     # base centro sombra
    zone(C, range(17, 21), 2, 0, VEG[2])
    # bolsos profundos (clusters autorais, terminator irregular)
    pockets = [(19,11),(20,11),(20,12),(12,15),(13,15),(13,16),
               (23,18),(24,18),(24,19),(16,20),(17,20),(17,21)]
    leaves_hi = [(10,2),(11,2),(11,3),(7,5),(8,5),(8,6),(15,1),(16,1),(16,2),
                 (5,12),(6,12),(6,13),(13,6),(14,6),(20,7),(21,7),(21,8)]
    leaves_mid = [(22,12),(23,12),(23,13),(17,14),(18,14),(25,15),(25,16)]
    if variant == "b":
        pockets = [(31-x, y) for x, y in pockets]
        leaves_hi = [(31-x, y) for x, y in leaves_hi]
        leaves_mid = [(31-x, y) for x, y in leaves_mid]
    for i, (x, y) in enumerate(pockets): c.set(x, y, VEG[0] if i % 3 == 2 else VEG[1])
    for x, y in leaves_hi: c.set(x, y, VEG[4])
    for x, y in leaves_mid: c.set(x, y, VEG[2])
    # sel-out so na copa (tronco ja tem luz/sombra proprias)
    canopy = {(x, y) for (x, y) in c.px if y < 24}
    for (x, y) in list(canopy):
        dirs = [(dx, dy) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)) if (x+dx, y+dy) not in c.px]
        if dirs:
            if any(dy > 0 for _, dy in dirs) or (y > 14 and any(dx > 0 for dx, _ in dirs)):
                c.px[(x, y)] = VEG[0]
            elif any(dx < 0 for dx, dy in dirs) and y > 16:
                c.px[(x, y)] = VEG[1]
    desingleton(c)
    return c.img()

# ---------------------------------------------------------------- casa
DOOR = ["..tttt..", ".tDDDDt.", "tDdDDdDt", "tDdDDdDt", "tddddddt",
        "tDdDDdDt", "tDdDDdDt", "tDdDDdDt", "tddddddt", "tDdDDdDt",
        "tDdDDdDt", "tttttttt"]
WINDOW = ["ttttttt", "tGG|GGt", "tGg|GGt", "ttt+ttt",
          "tGG|GGt", "tGG|GGt", "ttttttt"]
CHIMNEY = ["ssssssss", "sSSSSSSs", ".ssssss.", ".SSSSSS.", ".SSsSSS.",
           ".SSSSSS.", ".SSSsSS.", ".SSSSSS.", ".SSsSSS.", ".SSSSSS."]
FLOWER = ["gGgGgGgG", "gGgGGgGg", "tttttttt", ".tttttt."]
LANTERN = [".ttt.", "tEEEt", "tEEEt", ".ttt."]

def house(variant="a"):
    c = Canvas(48, 48)
    roof = ARCH if variant == "a" else ROOFLIA
    # parede sul + lateral leste em sombra (profundidade 3/4)
    for y in range(26, 44):
        c.span(y, 6, 41, PLASTER[2]); c.span(y, 42, 44, PLASTER[1])
    # empenas (triangulos laterais sob o telhado)
    for i, y in enumerate(range(14, 26)):
        c.span(y, 4 + (i // 3), 6, PLASTER[1])
        c.span(y, 42, 44 - (i // 3), PLASTER[1])
    # telhado: agua norte curta escura + agua sul grande clara (spans autorais)
    north = {7:(13,34),8:(12,35),9:(11,36),10:(10,37),11:(9,38)}
    south = {12:(8,39),13:(7,40),14:(7,40),15:(6,41),
             16:(5,42),17:(5,42),18:(4,43),19:(4,43),20:(3,44),21:(3,44),
             22:(3,44),23:(2,45),24:(2,45),25:(2,45)}
    for y, (x0, x1) in north.items(): c.span(y, x0, x1, roof[1])
    for y, (x0, x1) in south.items(): c.span(y, x0, x1, roof[2])
    c.span(6, 14, 33, roof[3])                      # cumeeira clara NW
    for x in range(15, 33, 4): c.set(x, 6, roof[1]) # caps da cumeeira
    # fileiras de telha: sombra sob cada fileira + juntas desencontradas
    for row, y in enumerate((13, 16, 19, 22, 25)):
        x0, x1 = south[y]
        for x in range(x0 + 1, x1):
            if (x + row * 3) % 11 != 0: c.set(x, y, roof[1])  # respiro na fileira
        for x in range(x0 + 4 + (row % 3) * 2, x1 - 3, 7):
            c.set(x, y - 1, roof[1])
    for x in range(12, 36, 8): c.set(x, 9, roof[0])  # junta agua norte
    c.span(25, 2, 45, roof[0])                       # beiral em sombra
    c.span(26, 6, 41, PLASTER[1])                    # sombra do beiral na parede
    # musgo raro no canto NW do telhado (cluster, nao speckle)
    for x, y in [(7,14),(8,14),(7,15),(9,18),(10,18)]: c.set(x, y, VEG[2])
    # enxaimel: postes, viga superior, diagonais
    for x in (6, 17, 28, 41):
        for y in range(26, 44): c.set(x, y, TIMBER[1])
    c.span(27, 6, 41, TIMBER[1]); c.span(42, 6, 41, TIMBER[1])
    for i in range(5): c.set(7 + i, 37 - i, TIMBER[1]); c.set(40 - i, 37 - i, TIMBER[1])
    # porta/janela/floreira/lanterna (matrizes autorais)
    pal = {"t": TIMBER[1], "D": TIMBER[2], "d": TIMBER[0], "G": hx("#1F3A3A"),
           "g": GLASS_L, "|": TIMBER[1], "+": BRONZE, "s": STONE[3],
           "S": STONE[2], "b": BRONZE, "E": EMBER, "G2": VEG[3]}
    c.stamp(9, 30, DOOR, pal)
    c.set(15, 36, BRONZE)                            # macaneta
    c.stamp(31, 30, WINDOW, pal)
    c.stamp(31, 37, FLOWER, {"g": VEG[2], "G": VEG[3], "t": TIMBER[1]})
    c.stamp(20, 30, LANTERN, pal)
    c.span(41, 20, 26, TIMBER[2]); c.set(21, 42, TIMBER[0]); c.set(25, 42, TIMBER[0])
    if variant == "b":  # variante: estandarte + barril (vida, sem poluir rota)
        c.stamp(23, 28, ["bbbb", "bEEb", "bEEb", ".bb.", ".b.."],
                {"b": ROOFLIA[1], "E": IVORY})
        c.stamp(36, 38, [".tttt.", "tDDDDt", "tttttt", "tDDDDt", ".tttt."],
                {"t": TIMBER[0], "D": TIMBER[2]})
    for x, y in [(3,40),(4,40),(5,40),(3,41),(4,41),(5,41),(4,39),(44,41),(45,41),(44,42),(45,42)]:
        c.set(x, y, VEG[2])
    for x, y in [(4,40),(44,41)]: c.set(x, y, VEG[3])
    # fundacao de pedra com juntas variadas + soleira
    for y in range(44, 48):
        c.span(y, 5, 44, STONE[2]); c.span(y, 42, 44, STONE[0])
    for x in (10, 17, 25, 33, 39): c.set(x, 45, STONE[0]); c.set(x + 3, 46, STONE[0])
    c.span(44, 5, 44, STONE[3]); c.span(47, 5, 44, STONE[0])
    c.span(45, 8, 18, STONE[3]); c.span(46, 7, 19, STONE[2])  # degrau da porta
    # chamine de pedra (atras da cumeeira, a leste) + boca escura
    c.stamp(31, 0, CHIMNEY, pal)
    c.span(1, 33, 35, STONE[0])
    # sel-out: borda inferior/leste escura, topo NW na cor do material
    for (x, y) in list(c.px):
        dirs = [(dx, dy) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)) if (x+dx, y+dy) not in c.px]
        if dirs and (any(dy > 0 for _, dy in dirs) or any(dx > 0 for dx, _ in dirs)):
            if y >= 25 or x >= 44: c.px[(x, y)] = TIMBER[0]
    desingleton(c, keep={(33,32)})  # glint janela + nucleo lanterna
    return c.img()

# ---------------------------------------------------------------- metricas
def metrics(im):
    px = [p for p in im.getdata() if p[3] > 0]
    from collections import Counter
    cnt = Counter(px); n = len(px)
    L = lambda p: 0.2126*p[0] + 0.7152*p[1] + 0.0722*p[2]
    w, h = im.size; data = im.load()
    pairs = trans = 0; singles = 0
    for y in range(h):
        for x in range(w):
            p = data[x, y]
            if p[3] == 0: continue
            same = 0
            for dx, dy in ((1,0),(0,1)):
                nx, ny = x+dx, y+dy
                if nx < w and ny < h and data[nx, ny][3] > 0:
                    pairs += 1; trans += data[nx, ny] != p
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx, ny = x+dx, y+dy
                if 0 <= nx < w and 0 <= ny < h and data[nx, ny] == p: same += 1
            singles += same == 0
    nw = [L(data[x, y]) for y in range(h//2) for x in range(w//2) if data[x, y][3] > 0]
    se = [L(data[x, y]) for y in range(h//2, h) for x in range(w//2, w) if data[x, y][3] > 0]
    bbox = im.getbbox()
    return {"cores": len(cnt), "top1%": round(100*cnt.most_common(1)[0][1]/n, 1),
            "transicao": round(trans/max(pairs,1), 3),
            "singleton%": round(100*singles/n, 2),
            "dL_NW_SE": round((sum(nw)/len(nw) - sum(se)/len(se))/255, 3),
            "bbox_fill": round(n/((bbox[2]-bbox[0])*(bbox[3]-bbox[1])), 2)}

def sheet(assets, path, zoom=8):
    """Folha bancada: zoom nearest fundo claro/escuro + 1x + silhueta + cinza."""
    cols = []
    for name, im in assets:
        cols.append((name, im))
    W = sum(max(im.width*zoom, 150) + 16 for _, im in cols) + 16
    H = max(im.height for _, im in cols)*zoom + 190
    sh = Image.new("RGB", (W, H), (38, 34, 28)); d = ImageDraw.Draw(sh)
    x = 16
    for name, im in cols:
        d.text((x, 8), name, fill=(246, 236, 214))
        big = im.resize((im.width*zoom, im.height*zoom), Image.NEAREST)
        # fundo claro atras da metade esquerda, escuro na direita
        d.rectangle([x, 28, x+big.width//2, 28+big.height], fill=(233, 217, 182))
        d.rectangle([x+big.width//2, 28, x+big.width, 28+big.height], fill=(66, 81, 44))
        sh.paste(big, (x, 28), big)
        y1 = 36 + big.height
        d.text((x, y1), "1x claro/escuro  silhueta  cinza", fill=(203, 191, 165))
        for i, bg in enumerate([(233,217,182), (66,81,44)]):
            d.rectangle([x+i*56, y1+16, x+i*56+52, y1+16+52], fill=bg)
            sh.paste(im, (x+i*56+2, y1+18), im)
        sil = Image.new("RGBA", im.size, (0,0,0,0))
        sil.putdata([(20,18,14,255) if p[3] else (0,0,0,0) for p in im.getdata()])
        d.rectangle([x+112, y1+16, x+164, y1+68], fill=(233,217,182))
        sh.paste(sil, (x+114, y1+18), sil)
        gry = im.convert("LA").convert("RGBA")
        d.rectangle([x+168, y1+16, x+220, y1+68], fill=(120,120,120))
        sh.paste(gry, (x+170, y1+18), gry)
        x += max(im.width*zoom, 150) + 16
    sh.save(path); return path

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--tag", default="final")
    tag = ap.parse_args().tag
    assets = [("arvore-carvalho-a", tree("a")), ("arvore-carvalho-b", tree("b")),
              ("casa-pedraverde-a", house("a")), ("casa-pedraverde-b", house("b"))]
    os.makedirs(f"{OUT}/assets", exist_ok=True); os.makedirs(f"{OUT}/rejeicoes", exist_ok=True)
    report = {}
    for name, im in assets:
        dest = f"{OUT}/assets/{name}.png" if tag == "final" else f"{OUT}/rejeicoes/{name}-{tag}.png"
        im.save(dest); report[name] = metrics(im)
    folha = f"{OUT}/folha-bancada.png" if tag == "final" else f"{OUT}/rejeicoes/folha-{tag}.png"
    sheet(assets, folha)
    # comparacao B Pro atual (referencia, nao redesenho)
    if tag == "final":
        refs = [("ATUAL tree-big-01 (B Pro)", Image.open(f"{ROOT}/assets/sprites/pro/tree-big-01.png").convert("RGBA")),
                ("ATUAL tree-oak-01 (signature)", Image.open(f"{ROOT}/assets/sprites/signature/terrain/tree-oak-01.png").convert("RGBA")),
                ("NOVO arvore-a", assets[0][1]),
                ("ATUAL house-barn (B Pro)", Image.open(f"{ROOT}/assets/sprites/pro/house-barn.png").convert("RGBA")),
                ("ATUAL house-lia (signature)", Image.open(f"{ROOT}/assets/sprites/signature/buildings/house-lia.png").convert("RGBA")),
                ("NOVO casa-a", assets[2][1])]
        sheet(refs, f"{OUT}/comparacao-bpro.png", zoom=6)
        for name, im in refs[:2] + refs[3:5]: report[name] = metrics(im)
    print(json.dumps(report, indent=1, ensure_ascii=False)); print("folha:", folha)

if __name__ == "__main__": main()
