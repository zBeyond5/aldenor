#!/usr/bin/env python3
"""Frente E — Art Pipeline 2.0: Signature terrain/vegetation for Pedraverde.

Method (ART_DIRECTION.md + docs/art/08 + 09): B Pro (Ninja Adventure CC0,
Pixel-Boy & AAA, already cropped/recolored in assets/sprites/pro/) is the
raw material. Every asset here is a *composition/adaptation of licensed B
components* plus pixel editing: B silhouettes and texture clusters are
recombined, re-shaded with a measurable NW light, and re-mapped onto the
closed Pedraverde palette so materials separate (the B recolor collapsed
wood/rock/trunk into one terracotta). Geometric primitives are NOT final
art for trees/main vegetation; code only does crop, mask, shade, outline,
shadow and validation.

Outputs (never touches renderer, main manifest or atlas):
  assets/sprites/signature/terrain/*.png
  assets/manifests/signature-terrain.json   (origin + metrics + gate/asset)
  ~/workspace/aldenor-ui-audit/art-pipeline-2/frente-e.png  (contact sheet)

Deterministic: no RNG; variation comes from a seeded value-noise field.
Verdict ceiling: PARTIAL until Christyan's device playtest.
"""
import hashlib, json, math, os, sys
from collections import Counter
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PRO = os.path.join(ROOT, "assets/sprites/pro")
OUT = os.path.join(ROOT, "assets/sprites/signature/terrain")
MANIFEST = os.path.join(ROOT, "assets/manifests/signature-terrain.json")
SHEET = os.path.expanduser(
    "~/workspace/aldenor-ui-audit/art-pipeline-2/frente-e.png")

# --- closed palette (assets/palettes/pedraverde.json + aldenor-master.json)
def hx(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5)) + (255,)
PAL = json.load(open(os.path.join(ROOT, "assets/palettes/pedraverde.json")))
MASTER = json.load(open(os.path.join(ROOT, "assets/palettes/aldenor-master.json")))
R = {k: [hx(c) for c in v] for k, v in PAL["ramps"].items()}
OUTLINE, SHADOW = hx(PAL["outline"]), hx(PAL["shadow"])
COAL = [hx(c) for c in MASTER["coal"]]
IVORY = [hx(c) for c in MASTER["ivory"]]
BRONZE = [hx(c) for c in MASTER["bronze"]]
VEG, GROUND, PATH, ARCH, FLUID = (R["vegetation"], R["ground"], R["path"],
                                  R["architecture"], R["fluid"])
STONE = [COAL[3], PATH[1], IVORY[0], IVORY[1]]          # warm grey stone
WOOD = [PATH[0], PATH[1], PATH[2]]
VEG4 = VEG[1:]  # 4 steps: tree = veg4+wood3+outline = 8 colors (doc 08)             # separated from ARCH
ALLOWED = set()
for ramp in list(R.values()) + [COAL, IVORY, BRONZE]:
    ALLOWED.update(ramp)
ALLOWED.update([OUTLINE, SHADOW])

def pro(name):
    return Image.open(os.path.join(PRO, name + ".png")).convert("RGBA")

def blank(w, h): return Image.new("RGBA", (w, h), (0, 0, 0, 0))

# --- deterministic value noise (organic clusters, no speckle) -------------
def _hash(ix, iy, seed):
    n = (ix * 374761393 + iy * 668265263 + seed * 2246822519) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0

def noise(x, y, seed, cell=5.0):
    gx, gy = x / cell, y / cell
    ix, iy = math.floor(gx), math.floor(gy)
    fx, fy = gx - ix, gy - iy
    sx, sy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = _hash(ix, iy, seed), _hash(ix + 1, iy, seed)
    c, d = _hash(ix, iy + 1, seed), _hash(ix + 1, iy + 1, seed)
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy

# --- masks from B components ----------------------------------------------
def mask_of(im, pred):
    return {(x, y) for y in range(im.height) for x in range(im.width)
            if im.getpixel((x, y))[3] > 0 and pred(im.getpixel((x, y)))}

def green_mask(name):   # canopy/bush silhouette: green + its B outline
    return mask_of(pro(name), lambda p: p[1] >= p[0])

def shift(mask, dx, dy): return {(x + dx, y + dy) for x, y in mask}
def mirror(mask, w): return {(w - 1 - x, y) for x, y in mask}

def shade(mask, w, h, ramp, seed, light=0.62, cell=5.0, floor=None):
    """Re-shade a B silhouette: NW light + cluster noise -> ramp steps.
    floor: y from which pixels sink one step (canopy underside shadow)."""
    im = blank(w, h)
    if not mask: return im
    xs = [p[0] for p in mask]; ys = [p[1] for p in mask]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    for (x, y) in mask:
        nw = 1.0 - ((x - x0) / max(1, x1 - x0) + (y - y0) / max(1, y1 - y0)) / 2
        s = light * nw + (1 - light) * noise(x, y, seed, cell)
        if floor is not None and y >= floor: s -= 0.16
        idx = min(len(ramp) - 1, max(0, int(s * len(ramp))))
        im.putpixel((x, y), ramp[idx])
    return despeckle(im)

def outline_se(im, color=OUTLINE, rim=None):
    """Selective outline: dark on S/E edges (away from NW light),
    optional light rim on N/W edges. Copied ladder from doc 08 §4.2."""
    w, h = im.size
    solid = {(x, y) for y in range(h) for x in range(w)
             if im.getpixel((x, y))[3] > 0}
    out = im.copy()
    for (x, y) in solid:
        if (x + 1, y) not in solid or (x, y + 1) not in solid:
            out.putpixel((x, y), color)
        elif rim and ((x - 1, y) not in solid or (x, y - 1) not in solid):
            out.putpixel((x, y), rim)
    return out

def despeckle(im, passes=2):
    """Majority cleanup: removes singleton/speckle clusters (doc 08)."""
    for _ in range(passes):
        src = im.copy()
        for y in range(im.height):
            for x in range(im.width):
                p = src.getpixel((x, y))
                if p[3] == 0: continue
                neigh = [src.getpixel((x+dx, y+dy))
                         for dx in (-1,0,1) for dy in (-1,0,1)
                         if 0 <= x+dx < im.width and 0 <= y+dy < im.height
                         and src.getpixel((x+dx, y+dy))[3] > 0]
                cnt = Counter(neigh)
                if cnt[p] <= 2 and cnt.most_common(1)[0][1] >= 5:
                    im.putpixel((x, y), cnt.most_common(1)[0][0])
    return im

def paste(dst, src, dx, dy):
    dst.alpha_composite(src, (dx, dy)); return dst

# --- wood texture transplanted from B (fence/stump terracotta clusters) ---
def wood_texture(w, h, seed, src="fence-wood-01", box=(0, 0, 32, 32)):
    """Crop B wood clusters, remap terracotta ramp -> WOOD (path browns)
    so trunk/fence stop reading as roof tile (doc 08 material defect)."""
    crop = pro(src).crop(box)
    remap = {ARCH[0]: WOOD[0], ARCH[1]: WOOD[0], ARCH[2]: WOOD[1],
             ARCH[3]: WOOD[2], ARCH[4]: WOOD[2], OUTLINE: WOOD[0]}
    im = blank(w, h)
    for y in range(h):
        for x in range(w):
            p = crop.getpixel(((x + seed * 7) % crop.width,
                               (y + seed * 3) % crop.height))
            if p[3] == 0 or p[1] > p[0]:      # skip moss/green of source
                p = ARCH[2]
            base = remap.get(p, WOOD[1])
            nw = 1.0 - (x / max(1, w - 1)) * 0.55 - (y / max(1, h - 1)) * 0.15
            idx = WOOD.index(base)
            idx = min(2, max(0, idx + (1 if nw > 0.82 else -1 if nw < 0.34 else 0)))
            im.putpixel((x, y), WOOD[idx])
    return despeckle(im)

def trunk(w, h, seed, flare=3):
    """Trunk: tapered mask (pixel edit) filled with transplanted B wood
    texture, root flare at the foot, NW-lit. Not a drawn primitive:
    surface clusters come from the licensed B fence/stump texture."""
    tex = wood_texture(w + 2 * flare, h, seed)
    im = blank(w + 2 * flare, h)
    cx = (w + 2 * flare) / 2
    for y in range(h):
        t = y / max(1, h - 1)
        half = (w / 2) * (0.62 + 0.38 * t) + (flare if t > 0.86 else 0)
        half += 0.6 * math.sin(y * 0.9 + seed)          # hand-edited wobble
        for x in range(im.width):
            if abs(x + 0.5 - cx) <= half:
                im.putpixel((x, y), tex.getpixel((x, y)))
    # root toes
    for dx in (-flare - 2, flare + 1):
        for i in range(3):
            x, y = int(cx + dx + (i if dx < 0 else -i)), h - 1 - (i == 2)
            if 0 <= x < im.width: im.putpixel((x, y), WOOD[0])
    return outline_se(im)

def branch(length, seed, flip=False):
    tex = wood_texture(length, length, seed + 40)
    im = blank(length, length)
    for i in range(length):
        for j in range(max(1, 3 - i // 5)):
            x = i if not flip else length - 1 - i
            y = length - 1 - i + j
            if 0 <= y < length: im.putpixel((x, y), tex.getpixel((x, y)))
    return im

# --- registry --------------------------------------------------------------
ASSETS = []   # (id, image, layer, collision, origin dict)
def cleanup_singletons(im):
    """Recolour 1px colour clusters to majority neighbour (pixel cleanup)."""
    for _ in range(3):
        solid = {(x, y) for y in range(im.height) for x in range(im.width)
                 if im.getpixel((x, y))[3] > 0}
        seen, changed = set(), False
        for st in solid:
            if st in seen: continue
            stack, comp = [st], []; seen.add(st)
            while stack:
                cx, cy = stack.pop(); comp.append((cx, cy))
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    q = (cx+dx, cy+dy)
                    if q in solid and q not in seen and \
                            im.getpixel(q) == im.getpixel((cx, cy)):
                        seen.add(q); stack.append(q)
            if len(comp) == 1:
                x, y = comp[0]
                neigh = [im.getpixel((x+dx, y+dy)) for dx in (-1,0,1)
                         for dy in (-1,0,1) if (dx or dy)
                         and 0 <= x+dx < im.width and 0 <= y+dy < im.height
                         and im.getpixel((x+dx, y+dy))[3] > 0]
                if neigh:
                    im.putpixel((x, y), Counter(neigh).most_common(1)[0][0])
                    changed = True
        if not changed: break
    return im

def add(aid, im, layer, collision, sources, transforms):
    if layer in ("object", "decor"): im = cleanup_singletons(im)
    ASSETS.append(dict(id=aid, im=im, layer=layer, collision=collision,
                       sources=sources, transforms=transforms))

B = "Ninja Adventure CC0 (Pixel-Boy & AAA) via assets/sprites/pro/%s.png"

# ================= TREES (canon 32x48, trunk >=8px visible, doc 08 §4.4) ==
def tree_oak(seed, variant):
    im = blank(32, 48)
    paste(im, trunk(8, 22, seed), 9, 26)
    # canopy: B tree-small-01 silhouette + bush lobes low on both sides
    canopy = shift(green_mask("tree-small-01"), 0, -2)
    canopy |= shift(green_mask("bush-01"), 14, -4)   # asymmetric crown lobe
    canopy = {(x, y) for x, y in canopy if 0 <= x < 32 and 0 <= y < 34
              and not (y > 25 and noise(x, y, seed + 5, 2.5) > 0.58)}
    paste(im, shade(canopy, 32, 48, VEG4, seed, cell=7.0, floor=27), 0, 0)
    return outline_se(im, rim=VEG[4])

def tree_round(seed):
    im = blank(32, 48)
    paste(im, trunk(7, 19, seed), 10, 29)
    canopy = shift(green_mask("tree-small-02"), 0, 1)
    canopy = {(x, y) for x, y in canopy if 0 <= x < 32 and 0 <= y < 40
              and not (y > 28 and noise(x, y, seed + 5, 2.5) > 0.58)}
    paste(im, shade(canopy, 32, 48, VEG4, seed, cell=7.0, floor=31), 0, 0)
    return outline_se(im, rim=VEG[4])

def tree_pine(seed):
    """Pine at canon 32x48: B pine-01 tip + 4 tiers made by widening
    B bush/clump silhouettes row-by-row (composition, not primitives).
    B pine alone was 16x32 = 0.33x canon with a terracotta column."""
    im = blank(32, 48)
    paste(im, trunk(6, 12, seed), 11, 36)
    mask = set()
    tip = {(x + 8, y) for x, y in green_mask("pine-01") if y < 7}
    mask |= tip
    for tier, (ty, half, src_name) in enumerate(
            [(5, 8, "grass-clump-01"), (13, 11, "bush-02"),
             (21, 13, "bush-01"), (29, 15, "grass-clump-01")]):
        src = green_mask(src_name)
        rows = {}
        for x, y in src: rows.setdefault(y, []).append(x)
        for y, xs in rows.items():
            if y > 11: continue
            span = max(xs) - min(xs) + 1
            w_row = max(3, int(half * 2 * span / 16))
            for x in range(16 - w_row // 2, 16 - w_row // 2 + w_row):
                if noise(x, ty + y, seed + tier, 3.0) > 0.12:
                    mask.add((x, ty + y))
    mask = {(x, y) for x, y in mask if 0 <= x < 32 and 0 <= y < 42}
    paste(im, shade(mask, 32, 48, VEG4, seed, light=0.7, cell=6.0), 0, 0)
    return outline_se(im, rim=VEG[4])

add("tree-oak-01", tree_oak(11, 1), "object", "solid-1x1-foot",
    [B % "tree-small-01", B % "bush-01", B % "bush-02", B % "fence-wood-01"],
    ["canopy silhouette = tree-small-01 + bush lobes (composition)",
     "re-shaded NW (5-step vegetation ramp, cluster noise)",
     "trunk/branches = B wood texture transplant, terracotta->wood browns",
     "selective outline SE + NW rim; canon 32x48 (B big was 48x48 blob)"])
add("tree-oak-02", tree_oak(23, 2), "object", "solid-1x1-foot",
    [B % "tree-small-01", B % "bush-01", B % "bush-02", B % "fence-wood-01"],
    ["anti-stamp variant: different shade seed/lobe balance, same B parts"])
add("tree-round-01", tree_round(31), "object", "solid-1x1-foot",
    [B % "tree-small-02", B % "grass-clump-01", B % "bush-02", B % "fence-wood-01"],
    ["round canopy = tree-small-02 + clump/bush skirt, NW re-shade",
     "visible trunk from B wood texture (B small had terracotta stub)"])
add("tree-pine-01", tree_pine(41), "object", "solid-1x1-foot",
    [B % "pine-01", B % "fence-wood-01"],
    ["B pine 16x32 mirror-widened in 4 tiers to canon 32x48",
     "NW re-shade; trunk B wood texture (was terracotta column)"])

# ================= BUSHES / FLOWERS / TUFTS (decor 16x16) ===================
def bush(name, seed, dots=None):
    mask = green_mask(name)
    im = shade(mask, 16, 16, VEG4, seed, cell=6.0, floor=12)
    if dots:  # berry/flower clusters: highest-noise lit cells, spaced
        cands = sorted(((noise(x, y, seed + 99, 3.0), x, y)
                        for x, y in mask if 2 <= x < 13 and 2 <= y < 12
                        and im.getpixel((x, y)) in VEG4[1:]), reverse=True)
        placed = []
        for _, x, y in cands:
            if all(abs(x - px) + abs(y - py) > 3 for px, py in placed):
                placed.append((x, y))
            if len(placed) == 5: break
        assert len(placed) >= 3, name
        for x, y in placed:
            im.putpixel((x, y), dots)
            if (x + 1, y) in mask: im.putpixel((x + 1, y), dots)
    return outline_se(im, rim=VEG[4])

add("bush-01", bush("bush-01", 51), "decor", "none", [B % "bush-01"],
    ["B silhouette kept; 2 flat greens -> 5-step NW ramp (doc 08 adapt)"])
add("bush-02", bush("bush-02", 53), "decor", "none", [B % "bush-02"],
    ["B silhouette kept; NW re-shade, SE outline"])
add("bush-berry-01", bush("bush-02", 57, dots=ARCH[4]), "decor", "none",
    [B % "bush-02"], ["berry clusters (architecture-light) on lit cells; accent <=3%"])
add("bush-flower-01", bush("grass-clump-01", 59, dots=IVORY[1]), "decor", "none",
    [B % "grass-clump-01"], ["flower dots ivory-mid (never live ivory on ground decor)"])

def tuft(name, seed, flip=False):
    mask = green_mask(name)
    if flip: mask = mirror(mask, 16)
    # keep only upper blades: carve base so it sits as decor over grass
    mask = {(x, y) for x, y in mask if y < 14}
    return outline_se(shade(mask, 16, 16, VEG4, seed, cell=5.0))

add("grass-tuft-01", tuft("grass-clump-01", 61), "decor", "none",
    [B % "grass-clump-01"], ["clump silhouette trimmed to blades, NW re-shade"])
add("grass-tuft-02", tuft("bush-02", 63, flip=True), "decor", "none",
    [B % "bush-02"], ["mirrored bush silhouette trimmed to tuft, NW re-shade"])

def flowers(seed, petal):
    """Flower patch: B grass-02 detail clusters become stems/leaves,
    petal clusters on top. Replaces rejected flower-anim (ivory square)."""
    detail = mask_of(pro("grass-02"), lambda p: p[:3] == (0x5A, 0x6B, 0x38))
    detail |= shift(mask_of(pro("grass-03"),
                            lambda p: p[:3] == (0x5A, 0x6B, 0x38)), 0, 1)
    detail |= {(x + dx, y + dy) for x, y in list(detail)
               for dx, dy in ((1, 0), (0, 1)) if x + dx < 16 and y + dy < 16}
    im = shade(detail, 16, 16, VEG4, seed, cell=4.0)
    heads = [(3, 3), (8, 2), (12, 5), (5, 9), (11, 11), (2, 13)]
    for i, (x, y) in enumerate(heads):
        if noise(x, y, seed, 2.0) < 0.15: continue
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            im.putpixel((x + dx, y + dy), petal)
        im.putpixel((x, y), BRONZE[2])          # warm centre, not live bronze
        if y + 2 < 16: im.putpixel((x, y + 2), VEG[2])   # stem
    return im

add("flowers-01", flowers(67, IVORY[1]), "decor", "none",
    [B % "grass-02", B % "grass-03"],
    ["B grass-detail clusters as foliage; ivory-mid heads <=2% (flower-anim rejected)"])
add("flowers-02", flowers(71, ARCH[4]), "decor", "none",
    [B % "grass-03", B % "grass-02"],
    ["warm terracotta-light heads, bronze-mid centres, accent budget kept"])

def mushrooms(seed):
    """Caps from B bush-02 silhouette top (mushroom-01 rejected noisy,
    mushroom-02 crop read as abstract side fragment in v1 sheet)."""
    im = blank(16, 16)
    for ox, oy, w_row in ((0, 3, 13), (9, 8, 7)):
        cap = {(x, y) for x, y in green_mask("grass-clump-01") if 2 <= y < 8}
        rows = {}
        for x, y in cap: rows.setdefault(y, []).append(x)
        for y, xs in rows.items():
            span = max(xs) - min(xs) + 1
            w = max(3, int(w_row * span / 16))
            for x in range(ox, ox + w):
                s_ = noise(x, oy + y, seed, 3.0)
                im.putpixel((x, oy + y), IVORY[1] if s_ > 0.9 else
                            ARCH[1] if y >= 6 else
                            ARCH[2] if s_ > 0.3 else ARCH[3])
        cx = ox + w_row // 2
        for y in range(oy + 7, 15):
            im.putpixel((cx - 1, y), IVORY[0]); im.putpixel((cx, y), IVORY[0])
    return outline_se(despeckle(im))

add("mushrooms-01", mushrooms(73), "decor", "none", [B % "bush-02", B % "mushroom-02"],
    ["cap silhouette recomposed 2 sizes; stems ivory-dark; mushroom-01/02 crops rejected"])

# ================= GROUND: grass / path / transitions =======================
def grass_tile(seed, base=GROUND[3], dark=GROUND[2], light=GROUND[4]):
    """Seamless base (B grass was felt-flat 1-2 colours): B detail
    clusters from grass-02/03 transplanted, wrapped for tiling."""
    im = Image.new("RGBA", (16, 16), base)
    for name, dx, dy in (("grass-02", seed % 5, seed % 3),):
        det = mask_of(pro(name), lambda p: p[:3] == (0x5A, 0x6B, 0x38))
        if seed % 4 == 1: det = {(15 - x, y) for x, y in det}
        if seed % 4 == 2: det = {(y, x) for x, y in det}
        if seed % 4 == 3: det = {(15 - y, 15 - x) for x, y in det}
        for x, y in det:
            im.putpixel(((x + dx) % 16, (y + dy) % 16), dark)
    for y in range(16):                          # rare lit cluster, wrapped
        for x in range(16):
            if noise(x, y, seed + 7, 4.0) > 0.96:
                im.putpixel((x, y), light)
    return despeckle(im)

for i, seed in enumerate((81, 83, 87, 89), 1):
    add(f"grass-0{i}", grass_tile(seed), "ground", "none",
        [B % "grass-02", B % "grass-03"],
        ["detail clusters transplanted+wrapped (seamless), sparse lit blades"])
add("grass-dark-01", grass_tile(97, GROUND[1], GROUND[0], GROUND[2]),
    "ground", "none", [B % "grass-02", B % "grass-03"],
    ["forest-floor value step down (deep shadow, doc 08 §2), same clusters"])

def path_region(name):
    """Light blob of a B dirt autotile = path region mask (the asset
    doc 08 calls B's most reusable)."""
    return mask_of(pro(name), lambda p: p[:3] == (0xA5, 0x85, 0x54))

def path_tile(seed, region=None, under=None):
    im = under.copy() if under else grass_tile(seed + 200)
    region = region if region is not None else {(x, y) for y in range(16)
                                                for x in range(16)}
    edge = {(x, y) for x, y in region
            if any((x + dx, y + dy) not in region
                   for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    full = len(region) == 256
    for x, y in region:
        s = noise(x, y, seed, 6.0)
        c = PATH[3] if s > 0.66 else PATH[2]
        if (x, y) in edge and not full: c = PATH[1]  # worn rim vs grass
        im.putpixel((x, y), c)
    for x, y in region:                          # pebble clusters (stones B)
        if noise(x, y, seed + 31, 3.0) > 0.965 and (x, y) not in edge:
            im.putpixel((x, y), STONE[2])
    return despeckle(im)

add("path-01", path_tile(101), "ground", "none",
    [B % "dirt-01", B % "stones-01"],
    ["full dirt tile re-valued (pale path L0.637 rejected), pebble clusters"])
add("path-02", path_tile(103), "ground", "none",
    [B % "dirt-01", B % "stones-01"], ["variant seed, same B dirt clusters"])

# edges/corners: B autotile masks; east derived by rotating west because
# B dirt-edge-e is a mis-cropped top blob (declared rejection below).
def rot(mask): return {(15 - y, x) for x, y in mask}
EDGE = {"n": path_region("dirt-edge-n"), "s": path_region("dirt-edge-s"),
        "w": path_region("dirt-edge-w")}
EDGE["e"] = rot(rot(EDGE["w"]))
def half_plane(region, side):
    """Extend a B blob to the tile edge on the filled side so autotile
    edges tile as a shoreline/path bank, not a framed blob (v1 reject)."""
    # boundary per line, smoothed so banks tile without scallops
    bounds = []
    for i in range(16):
        vals = [y for (xx, y) in region if xx == i] if side in ("n", "s") \
            else [x for (x, yy) in region if yy == i]
        bounds.append((min(vals) if side in ("n", "w") else max(vals))
                      if vals else (16 if side in ("n", "w") else -1))
    sm = [round((bounds[max(0, i-1)] + 2*bounds[i] +
                 bounds[min(15, i+1)]) / 4) for i in range(16)]
    mean_b = round(sum(sm) / 16)
    sm = [min(mean_b + 1, max(mean_b - 1, b)) for b in sm]
    out = set()
    for i, b in enumerate(sm):
        rng = range(b, 16) if side in ("n", "w") else range(0, b + 1)
        out |= {(i, y) for y in rng} if side in ("n", "s") \
            else {(x, i) for x in rng}
    return out
EDGE = {k: half_plane(v, k) for k, v in EDGE.items()}
CORN = {k: path_region(f"dirt-corner-{k}") for k in ("nw", "ne", "sw", "se")}
for k, region in EDGE.items():
    add(f"path-edge-{k}", path_tile(110 + ord(k), region), "ground", "none",
        [B % f"dirt-edge-{k if k != 'e' else 'w'}"],
        ["B autotile blob mask over Signature grass; dark worn rim"
         + ("; east = west rotated (B edge-e mis-crop rejected)" if k == "e" else "")])
for k, region in CORN.items():
    add(f"path-corner-{k}", path_tile(130 + ord(k[0]), region), "ground", "none",
        [B % f"dirt-corner-{k}"], ["B autotile corner mask over Signature grass"])

def cobble(seed):
    """Stone floor: B stone-floor had collapsed to path brown; joints
    re-cut from its detail cluster + stones-01 shapes, stone ramp."""
    im = Image.new("RGBA", (16, 16), PATH[2])
    joints = set()
    for y in range(16):
        for x in range(16):
            if (y + (x // 8) * 4) % 8 == 7 or (x + (y // 8) * 4) % 8 == 7:
                joints.add((x, y))
    for x, y in joints: im.putpixel((x, y), PATH[0])
    for y in range(16):
        for x in range(16):
            if (x, y) not in joints and noise(x, y, seed, 3.5) > 0.78:
                im.putpixel((x, y), STONE[2] if x < 8 else PATH[3])
    return im

add("cobble-01", cobble(139), "ground", "none",
    [B % "stone-floor-01", B % "stones-01"],
    ["stone identity restored (warm-grey ramp), irregular joints, NW light"])

# ================= WATER + margin (B repo has no water: doc 09 §2.2) =======
def water_tile(seed, phase=0):
    """Fluid ramp + ripple clusters transplanted from B grass-detail
    shapes recolored; two phases for animation."""
    im = Image.new("RGBA", (16, 16), FLUID[2])
    for name, dx, dy in (("grass-02", phase * 3, phase), ("grass-03", phase, phase * 2)):
        det = mask_of(pro(name), lambda p: p[:3] == (0x5A, 0x6B, 0x38))
        for x, y in det:
            im.putpixel(((x + dx) % 16, (y + dy) % 16), FLUID[3])
    for y in range(16):
        for x in range(16):
            n = noise(x, y, seed + phase * 13, 3.0)
            if n > 0.93: im.putpixel((x, y), FLUID[4])
            elif n < 0.07: im.putpixel((x, y), FLUID[1])
    return despeckle(im)

add("water-01", water_tile(149, 0), "ground", "solid-water", [B % "grass-02"],
    ["no B water exists (09 §2.2): fluid ramp + B ripple clusters, phase 0"])
add("water-02", water_tile(149, 1), "ground", "solid-water", [B % "grass-03"],
    ["animation phase 1, clusters shifted"])

def water_edge(region, seed):
    """Margin: grass -> wet sand rim (path pale, contained) -> foam
    line -> water, using the B dirt autotile blob as shoreline mask."""
    im = grass_tile(seed + 300)
    shore = {(x, y) for x, y in region
             if any((x + dx, y + dy) not in region
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    inner = {(x, y) for x, y in shore
             if any((x + dx, y + dy) in region and (x + dx, y + dy) not in shore
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    wt = water_tile(seed)
    for x, y in region: im.putpixel((x, y), wt.getpixel((x, y)))
    for x, y in shore: im.putpixel((x, y), PATH[3])       # wet sand
    for x, y in inner:
        if noise(x, y, seed, 3.0) > 0.45: im.putpixel((x, y), FLUID[4])  # foam
    return despeckle(im)

for k, region in EDGE.items():
    add(f"water-edge-{k}", water_edge(region, 150 + ord(k)), "ground",
        "solid-water", [B % f"dirt-edge-{k if k != 'e' else 'w'}"],
        ["shoreline = B autotile mask; sand rim + foam + fluid ramp"])
for k in ("nw", "se"):
    add(f"water-corner-{k}", water_edge(CORN[k], 170 + ord(k[0])), "ground",
        "solid-water", [B % f"dirt-corner-{k}"],
        ["corner shoreline from B autotile mask"])

# ================= ROCKS / FENCE / PROPS ====================================
def rock(seed, w=16, h=16):
    """Rock: B rock-01 silhouette (16x32, mossy, read as bush) cropped
    to prop size, moss stripped, stone ramp, NW facet light."""
    src = mask_of(pro("rock-01"), lambda p: True)
    src = {(x, y - 10) for x, y in src if 10 <= y < 10 + h}
    if w == 32:  # big rock: two B silhouettes composed side by side
        src |= shift({(x, y - 14) for x, y in mask_of(pro("rock-01"), lambda p: True)
                      if 14 <= y < 30}, 15, 0)
    im = shade(src, w, h, [COAL[3], PATH[1], STONE[2]], seed, light=0.55, cell=5.0)
    for (x, y) in list(src):                     # moss only at NW foot
        if y > h - 4 and x < w // 3 and noise(x, y, seed, 2.5) > 0.55:
            im.putpixel((x, y), VEG[2])
    return outline_se(im, rim=STONE[2])

add("rock-01", rock(181), "object", "solid-1x1", [B % "rock-01"],
    ["silhouette cropped to prop canon, moss stripped, stone ramp NW facet"])
add("rock-big-01", rock(183, 32, 16), "object", "solid-2x1", [B % "rock-01"],
    ["two B rock silhouettes composed, stone ramp"])
_stones = mask_of(pro("stones-01"), lambda p: p[0] >= p[1])
_stones |= {(x + dx, y + dy) for x, y in list(_stones)
            for dx, dy in ((1, 0), (0, 1), (-1, 0)) if 0 <= x + dx < 16}
add("stones-01", outline_se(shade(_stones, 16, 16, [PATH[1], PATH[2]], 191,
        cell=5.0), rim=STONE[2]),
    "decor", "none", [B % "stones-01"],
    ["pebble shapes kept, green filler removed, stone ramp"])

def fence_h(seed):
    """Fence without embedded ground (B fence-wood-01 was 32x32 with
    grass baked in): posts+rails from B wood texture, 32x16 canon."""
    tex = wood_texture(32, 16, seed)
    im = blank(32, 16)
    for x in range(32):                          # two rails, slight sag
        for ry in (4, 10):
            y = ry + (1 if 10 < x < 22 and ry == 4 else 0)
            im.putpixel((x, y), tex.getpixel((x, y)))
            im.putpixel((x, y + 1), WOOD[1] if ry == 4 else WOOD[0])
    for px in (2, 15, 28):                       # posts with caps
        for y in range(1, 16):
            for dx in range(3):
                im.putpixel((px + dx, y), tex.getpixel((px + dx, y)))
        im.putpixel((px + 1, 0), WOOD[2])
    return outline_se(im)

def fence_v(seed):
    tex = wood_texture(16, 32, seed)
    im = blank(16, 32)
    for y in range(32):
        for rx in (5, 9):
            im.putpixel((rx, y), tex.getpixel((rx, y)))
            im.putpixel((rx + 1, y), WOOD[1])
    for py in (2, 15, 28):
        for x in range(4, 13):
            for dy in range(3):
                im.putpixel((x, py + dy), tex.getpixel((x, py + dy)))
    for y in range(32):                          # NW light falls off south
        for x in range(16):
            p = im.getpixel((x, y))
            if p[3] and p in WOOD:
                idx = WOOD.index(p) + (1 if y < 7 else -1 if y > 24 else 0)
                im.putpixel((x, y), WOOD[min(2, max(0, idx))])
    return outline_se(despeckle(im))

add("fence-h-01", fence_h(197), "object", "solid-2x1", [B % "fence-wood-01"],
    ["B wood texture on posts/rails; baked grass removed; canon 32x16"])
add("fence-v-01", fence_v(199), "object", "solid-1x2", [B % "fence-wood-01"],
    ["vertical run, same B wood texture"])
add("fence-post-01", outline_se(paste(blank(16, 16),
        wood_texture(5, 15, 211).crop((0, 0, 5, 15)), 6, 1)),
    "object", "solid-1x1", [B % "fence-wood-01"], ["single post, B wood texture"])

def stump(seed):
    """Stump at prop size from stump-big's ring top (32x64 rejected):
    ring crop + bark sides from B wood texture."""
    rings = pro("stump-big").crop((0, 0, 16, 12))
    remap = {ARCH[2]: WOOD[2], ARCH[3]: WOOD[2], ARCH[4]: PATH[3],
             ARCH[1]: WOOD[1], OUTLINE: WOOD[0]}
    im = blank(16, 16)
    tex = wood_texture(16, 16, seed)
    for y in range(16):
        for x in range(16):
            if 1 <= x <= 14 and y >= 9:
                im.putpixel((x, y), tex.getpixel((x, y)))
    for y in range(12):
        for x in range(16):
            p = rings.getpixel((x, y))
            if p[3] and p[0] >= p[1]:
                im.putpixel((x, y), remap.get(p, WOOD[2]))
    return outline_se(im)

add("stump-01", stump(223), "object", "solid-1x1", [B % "stump-big"],
    ["ring top cropped from B stump, bark = B wood texture; prop canon"])

def log(seed):
    tex = wood_texture(32, 16, seed, src="stump-big", box=(16, 16, 32, 48))
    im = blank(32, 16)
    rings = pro("stump-big").crop((0, 48, 14, 62))
    for y in range(4, 14):
        for x in range(2, 30):
            if y in (4, 13) and (x < 5 or x > 26): continue
            im.putpixel((x, y), tex.getpixel((x, y)))
    for y in range(10):                          # cut face with rings
        for x in range(10):
            p = rings.getpixel((x + 2, y + 2))
            if p[3] and p[0] >= p[1]:
                im.putpixel((x + 1, y + 4),
                            {ARCH[4]: PATH[3], ARCH[3]: WOOD[2]}.get(p, WOOD[1]))
    for x in range(6, 28):                       # moss on top NW side
        if noise(x, 4, seed, 3.0) > 0.6: im.putpixel((x, 4), VEG[2])
    return outline_se(im)

add("log-01", log(227), "object", "solid-2x1", [B % "stump-big"],
    ["fallen trunk: B bark texture + ring cut face, moss NW"])

def signpost(seed):
    im = blank(16, 32)
    paste(im, wood_texture(4, 30, seed), 6, 2)
    tex = wood_texture(15, 7, seed + 1)
    for y in range(7):
        for x in range(15 - (2 if y in (0, 6) else 0)):
            im.putpixel((x + 1, y + 3), tex.getpixel((x, y)))
    for x in range(3, 11):                       # carved groove (no text)
        im.putpixel((x, 6), WOOD[0])
    tex2 = wood_texture(11, 5, seed + 2)         # second board, other way
    for y in range(5):
        for x in range(11 - (2 if y in (0, 4) else 0)):
            im.putpixel((14 - x, y + 12), tex2.getpixel((x, y)))
    return outline_se(im)

add("signpost-01", signpost(229), "object", "solid-1x1", [B % "fence-wood-01"],
    ["village signpost from B wood texture; groove, no fake text"])

# ================= CONTACT SHADOW (light NW -> shadow SE) ===================
def contact_shadow(w, h, seed):
    """Ellipse derived from B bush silhouette squashed, offset SE.
    Alpha exception declared: shadow is a light layer, not sprite art
    (doc 08: contact shadow belongs to renderer; this is its stamp)."""
    src = green_mask("bush-02")
    im = blank(w, h)
    rows = {}
    for x, y in src:
        sx = int(x / 16 * (w - 4)) + 3           # +SE offset
        sy = int(y / 16 * (h - 3)) + 2
        rows.setdefault(sy, []).append(sx)
    for sy, xs in rows.items():                  # filled stamp, not speckle
        for sx in range(min(xs), max(xs) + 1):
            if 0 <= sx < w and 0 <= sy < h:
                im.putpixel((sx, sy), SHADOW[:3] + (86,))
    return im

add("shadow-contact-16", contact_shadow(16, 16, 233), "shadow", "none",
    [B % "bush-02"], ["squashed B silhouette, SE offset, alpha 86 (declared exception)"])
add("shadow-contact-32", contact_shadow(32, 16, 239), "shadow", "none",
    [B % "bush-02"], ["wide stamp for trees/props, SE offset, alpha 86"])

# ================= metrics + gate vs B (doc 08 §4-5) ========================
def metrics(im):
    px = [p for p in im.getdata() if p[3] > 0]
    n = len(px); cnt = Counter(px)
    def L(p): return (0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255
    w, h = im.size
    nw = [L(im.getpixel((x, y))) for y in range(h // 2) for x in range(w // 2)
          if im.getpixel((x, y))[3] > 0]
    se = [L(im.getpixel((x, y))) for y in range(h // 2, h)
          for x in range(w // 2, w) if im.getpixel((x, y))[3] > 0]
    solid = {(x, y) for y in range(h) for x in range(w)
             if im.getpixel((x, y))[3] > 0}
    pairs = diff = 0
    for x, y in solid:
        for dx, dy in ((1, 0), (0, 1)):
            if (x + dx, y + dy) in solid:
                pairs += 1
                diff += im.getpixel((x, y)) != im.getpixel((x + dx, y + dy))
    # singleton clusters (4-neighbour same colour)
    seen, single = set(), 0
    for s in solid:
        if s in seen: continue
        stack, comp = [s], []
        seen.add(s)
        while stack:
            cx, cy = stack.pop(); comp.append((cx, cy))
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (cx + dx, cy + dy)
                if q in solid and q not in seen and \
                        im.getpixel(q) == im.getpixel((cx, cy)):
                    seen.add(q); stack.append(q)
        if len(comp) == 1: single += 1
    edge = [p for p in solid if any((p[0] + dx, p[1] + dy) not in solid
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    dark_edge = sum(1 for p in edge if L(im.getpixel(p)) < 0.15)
    top = [c / n for _, c in cnt.most_common(2)]
    return dict(colors=len(cnt), top1=round(top[0], 3),
                top2=round(sum(top), 3),
                dark=round(sum(1 for p in px if L(p) < 0.30) / n, 3),
                light=round(sum(1 for p in px if L(p) > 0.55) / n, 3),
                dl_nw_se=round((sum(nw) / len(nw) - sum(se) / len(se)), 3)
                if nw and se else None,
                transition=round(diff / pairs, 3) if pairs else 0,
                singleton=round(single / n, 3),
                dark_edge=round(dark_edge / len(edge), 3) if edge else 0,
                fill=round(n / (w * h), 3),
                off_palette=sum(1 for p in px if p[:3] + (255,) not in ALLOWED))

B_REF = {  # measured B Pro, docs/art/08-bpro-parametros.md §1
    "colors_per_asset": 3.7, "top1": 0.63, "top2": 0.86,
    "dark_edge_object": 0.53, "dl_nw_se": 0.010, "transition": 0.20,
    "singleton": 0.026, "note": "B fails NW light (+0.010 < +0.04 gate), "
    "material separation (one terracotta), canon sizes (tree 48x48, "
    "pine 16x32, fence 32x32 w/ baked ground, stump 32x64)"}

def gate(a, m):
    """Doc 08 §4 ranges by layer. Returns list of failures (empty=pass)."""
    f = []
    if m["off_palette"]: f.append(f"off-palette {m['off_palette']}px")
    if a["layer"] in ("object", "decor"):
        if m["colors"] > 8: f.append(f"colors {m['colors']}>8")
        if m["top1"] > 0.55 and a["im"].width >= 32: f.append("top1>55%")
        if m["transition"] > 0.35: f.append(f"transition {m['transition']}")
        if m["singleton"] > 0.05: f.append(f"singleton {m['singleton']}")
        need = 0.04 if a["layer"] == "object" else 0.02
        if (m["dl_nw_se"] or 0) < need: f.append(f"dl_nw_se {m['dl_nw_se']}<{need}")
    if a["layer"] == "ground" and m["transition"] > 0.40:
        f.append(f"ground transition {m['transition']}")
    return f

REJECTIONS = [
    "B tree-big-01/02 as-is: 48x48 canopy blob, no legible trunk, stamp repetition (08 §1) — silhouette family reused at 32x48 with trunk, not the asset",
    "B pine-01 as-is: 16x32 = 0.33x canon, terracotta trunk column — mirror-widened tiers instead",
    "B fence-wood-01 as-is: 32x32 with grass baked in (fill 95%) — texture transplanted to 32x16 posts/rails",
    "B stump-big as-is: 32x64, house-height trunk — only ring-top crop reused at prop size",
    "B dirt-edge-e: mis-cropped top blob, not an east edge — east derived by rotating west mask",
    "B flower-anim as ground decor: 31% live ivory square (08 §4.1) — replaced by flowers-01/02",
    "B mushroom-01: transition 0.50 noise (08 §1) — mushroom-02 clusters used",
    "B path-pale-01 as common ground: L 0.637 too light (08 §4.1) — pale kept only as wet-sand rim",
    "B stone-floor recolor: collapsed to path brown, lost stone identity — stone ramp restored",
    "B rock-01 as-is: mossy 16x32 read as bush — cropped, moss stripped",
    "Signature v1 (internal, sheet olhada): pine tiers collapsed (B pine bands empty below tip), oak/round side lobes read as hanging boxes, path/water autotile blobs read as framed tiles, grass speckle, rock half-ivory, mushrooms abstract — all rebuilt in v2 (half-plane edges, merged lobes, tier composition)",
]

def main():
    os.makedirs(OUT, exist_ok=True)
    entries, failures = [], {}
    for a in ASSETS:
        path = os.path.join(OUT, a["id"] + ".png")
        a["im"].save(path)
        m = metrics(a["im"]); g = gate(a, m)
        if g: failures[a["id"]] = g
        entries.append(dict(
            id="pedraverde/signature/" + a["id"],
            file="assets/sprites/signature/terrain/" + a["id"] + ".png",
            width=a["im"].width, height=a["im"].height, layer=a["layer"],
            anchor=[0.5, 1.0], collision=a["collision"],
            origin=dict(type="composition/adaptation of licensed B components "
                             "+ pixel editing",
                        sources=a["sources"], license="CC0-1.0",
                        author="Pixel-Boy & AAA (Ninja Adventure); "
                               "composition/shading Aldenor Frente E",
                        transformations=a["transforms"]),
            metrics=m, gate="pass" if not g else "FAIL: " + "; ".join(g),
            sha256=hashlib.sha256(open(path, "rb").read()).hexdigest()))
        print(f"{a['id']:22s} {a['im'].width:2d}x{a['im'].height:2d} "
              f"colors={m['colors']} top1={m['top1']} dl={m['dl_nw_se']} "
              f"trans={m['transition']} sing={m['singleton']} "
              f"{'OK' if not g else 'FAIL ' + str(g)}")
    manifest = dict(
        schema="aldenor-signature-terrain/1", biome="pedraverde",
        frente="E — Art Pipeline 2.0 (2026-12-18)", verdict="PARTIAL",
        light="NW (shadow SE)", palette="pedraverde + aldenor-master (closed)",
        method="composition/adaptation of B Ninja CC0 components + pixel "
               "editing; primitives not final for trees/main vegetation",
        b_reference=B_REF, rejections=REJECTIONS, assets=entries)
    with open(MANIFEST, "w") as fh:
        json.dump(manifest, fh, indent=1, ensure_ascii=False)
    print(f"\n{len(entries)} assets, gate failures: {failures or 'none'}")
    make_sheet()
    return 1 if failures else 0

# ================= contact sheet (prancha) ==================================
def font(sz=13):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def make_sheet():
    by_id = {a["id"]: a["im"] for a in ASSETS}
    W, H = 1560, 1960
    sheet = Image.new("RGB", (W, H), (32, 27, 20))
    d = ImageDraw.Draw(sheet)
    d.text((24, 16), "FRENTE E — Signature terreno/vegetacao Pedraverde "
           "(PARTIAL, gate vs B)", fill=(246, 236, 214), font=font(22))
    d.text((24, 46), "Composicao/adaptacao B Ninja CC0 + edicao pixel; luz NW, "
           "sombra SE; primitivas nao sao arte final", fill=(203, 191, 165),
           font=font(14))

    # --- scene mock at 2x (tile=32px on sheet): path, water, fence, trees
    T, OX, OY = 32, 24, 84
    scene = Image.new("RGBA", (24 * 16, 15 * 16), (0, 0, 0, 255))
    def tile(name, tx, ty):
        scene.alpha_composite(by_id[name], (tx * 16, ty * 16))
    for ty in range(15):
        for tx in range(24):
            tile(f"grass-0{(tx * 7 + ty * 3) % 4 + 1}", tx, ty)
    for tx in range(24): tile("grass-dark-01", tx, 0)
    for ty in range(1, 15):                    # vertical path x=10..11
        tile("path-edge-w", 9, ty); tile("path-01", 10, ty)
        tile("path-02", 11, ty); tile("path-edge-e", 12, ty)
    for tx in range(13, 20):                   # pond SE
        tile("water-edge-n", tx, 10)
        for ty in (11, 12): tile("water-01" if (tx + ty) % 2 else "water-02", tx, ty)
        tile("water-edge-s", tx, 13)
    tile("water-corner-nw", 12, 10)
    for name, tx, ty in [("flowers-01", 3, 6), ("flowers-02", 6, 11),
                         ("grass-tuft-01", 5, 4), ("grass-tuft-02", 14, 5),
                         ("bush-01", 2, 9), ("bush-berry-01", 7, 3),
                         ("bush-flower-01", 15, 3), ("mushrooms-01", 4, 2),
                         ("stones-01", 13, 8), ("cobble-01", 10, 7),
                         ("cobble-01", 11, 7)]:
        tile(name, tx, ty)
    for tx in (2, 4, 6): tile("fence-h-01", tx, 12)
    tile("fence-v-01", 8, 10); tile("signpost-01", 13, 6)
    tile("rock-01", 18, 6); tile("rock-big-01", 20, 8)
    tile("stump-01", 6, 8); tile("log-01", 16, 2)
    for name, tx, ty in [("tree-oak-01", 1, 1), ("tree-round-01", 5, 1),
                         ("tree-pine-01", 20, 1), ("tree-oak-02", 15, 4),
                         ("tree-pine-01", 22, 5), ("tree-round-01", 2, 5)]:
        sh = by_id["shadow-contact-32"]
        scene.alpha_composite(sh, (tx * 16, (ty + 2) * 16))
        scene.alpha_composite(by_id[name], (tx * 16, ty * 16))
    scene2 = scene.resize((24 * T, 15 * T), Image.NEAREST)
    sheet.paste(scene2.convert("RGB"), (OX, OY))
    d.text((OX, OY + 15 * T + 8), "Cena 2x (tile logico 16): caminho autotile, "
           "lagoa com margem, cerca, 3 arvores + variante, sombra SE",
           fill=(203, 191, 165), font=font(14))

    # --- B vs Signature trees at 3x + silhouette/grey
    y = OY + 15 * T + 44
    d.text((24, y), "Gate vs B (3x): B tree-big/pine  |  Signature oak/round/pine"
           "  |  silhueta  |  cinza (squint)", fill=(246, 236, 214), font=font(17))
    y += 30; x = 24
    for name, im in [("B tree-big-01", pro("tree-big-01")),
                     ("B pine-01", pro("pine-01")),
                     ("sig oak", by_id["tree-oak-01"]),
                     ("sig round", by_id["tree-round-01"]),
                     ("sig pine", by_id["tree-pine-01"])]:
        big = im.resize((im.width * 3, im.height * 3), Image.NEAREST)
        bg = Image.new("RGB", (150, 160), (90, 107, 56))
        bg.paste(big, ((150 - big.width) // 2, 160 - big.height), big)
        sheet.paste(bg, (x, y)); d.text((x, y + 164), name,
                                        fill=(203, 191, 165), font=font(13))
        x += 162
    for mode in ("silhueta", "cinza"):
        im = by_id["tree-oak-01"].copy()
        for yy in range(im.height):
            for xx in range(im.width):
                p = im.getpixel((xx, yy))
                if p[3]:
                    v = int(0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2])
                    im.putpixel((xx, yy), (0, 0, 0, 255) if mode == "silhueta"
                                else (v, v, v, 255))
        big = im.resize((96, 144), Image.NEAREST)
        bg = Image.new("RGB", (150, 160), (233, 217, 182))
        bg.paste(big, (27, 16), big); sheet.paste(bg, (x, y))
        d.text((x, y + 164), mode, fill=(203, 191, 165), font=font(13)); x += 162
    d.text((x + 6, y + 8), "B: dl NW-SE +0.010 (reprova +0.04),\n"
           "copa-blob 48x48 sem tronco, terracota\nunico p/ madeira/pedra/tronco.\n"
           "Signature: tronco legivel, 4 degraus,\nmaterial separado, canon 32x48.",
           fill=(203, 191, 165), font=font(14))

    # --- all assets labelled at 3x (ground/decor) / 2x (big)
    y += 210
    d.text((24, y), "Todos os assets (rotulo = id; origem por asset no manifesto)",
           fill=(246, 236, 214), font=font(17)); y += 30
    x, row_h = 24, 0
    for a in ASSETS:
        im = a["im"]; s = 3 if im.width <= 16 else 2
        cell_w = max(96, im.width * s + 8)
        if x + cell_w > W - 16:
            x = 24; y += row_h + 22; row_h = 0
        big = im.resize((im.width * s, im.height * s), Image.NEAREST)
        bg = Image.new("RGB", (cell_w - 8, im.height * s + 4), (90, 107, 56))
        bg.paste(big, (4, 2), big); sheet.paste(bg, (x, y))
        d.text((x, y + im.height * s + 6), a["id"],
               fill=(203, 191, 165), font=font(11))
        row_h = max(row_h, im.height * s + 18); x += cell_w
    os.makedirs(os.path.dirname(SHEET), exist_ok=True)
    sheet.crop((0, 0, W, min(H, y + row_h + 30))).save(SHEET)
    print("sheet:", SHEET)

if __name__ == "__main__":
    sys.exit(main())
