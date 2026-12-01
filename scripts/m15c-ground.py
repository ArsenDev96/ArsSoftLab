"""M1.5C: the four recovered stations' grounding, measured from Playground's (the approved reference).

    python scripts/m15c-ground.py

Writes (new paths only; nothing existing is touched):
    public/scene/v2/m15c/<station>-occlusion.png   on the floor: the sheen dimmed in front of the foot
    public/scene/v2/m15c/<station>-ambient.png     off the floor: the soft shadow under the raised platform
    components/lab/station-ground-data.ts          where each is placed (scene px)
Black, alpha only, cropped to what they cover.

Playground stands on the floor through
  contact     SceneV2 PlaygroundGround's rim (the other four: M1.4G's contact shadows, m14g/contact.png, unchanged)
  occlusion   m14g1/playground-occlusion.png: the polished floor in front of the base reflects the dark station, not
              the room's lamps; darkness against depth below the foot is the same in every column (OCCLUSION)
  ambient     PlaygroundGround's ambient ellipse, raised: dense under the base, falling off past its edge (AMBIENT,
              in units of the rise, so each station's spread follows its own height)
Why images, not stepped SVG shapes (as the old soft shadows were): Chromium rasterises each of a stack of low-alpha
shapes into 8 bits, and the rounding piles up towards black, about one level per shape on a dark floor (18 shapes at
0.014 took 17 levels off a floor of 38, where one 0.25 layer takes 10). One image is composited once, like
Playground's occlusion PNG and its gradient ellipse.

The occlusion is the reference's *total* darkening at each depth: where a station's own contact band (contact.png,
per pixel) and, for Educational, M1.4AA's reflection band (as rendered) already darken the floor, it adds only the
rest, so near the foot it adds little or nothing.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
V2 = ROOT / "public/scene/v2"
OUT = V2 / "m15c"
DATA = ROOT / "components/lab/station-ground-data.ts"
W, H = 1672, 941
SS = 3  # supersampling per axis

# --- the reference (Playground) -------------------------------------------------------------------------------------
# m14g1/playground-occlusion.png alpha, columns 1100-1340, against depth below the foot (scene px).
OCCLUSION = [(0, 0.17), (4, 0.21), (8, 0.235), (12, 0.25), (16, 0.255), (22, 0.245), (30, 0.21), (40, 0.17), (60, 0.11), (80, 0.07), (100, 0.04), (116, 0)]
# Playground's own rim adds to that at its foot (on screen: rest frame against the frame without it, median over
# columns 1120-1320, from the first floor row); the others' contact band plays this part, so the target total near
# the foot is the reference's rim and occlusion together.
PG_RIM = [(0, 0.34), (1, 0.33), (2, 0.13), (3, 0)]
# Lateral: the reference's sides soften over about 36 px, and the mirrored platform recedes 0.35 px per px of depth.
OCC_SIDE, OCC_NARROW = 36.0, 0.35
# SceneV2 PlaygroundGround's ambient: a radial gradient (stops x 0.9) in an ellipse round its foot (rx 157, ry 23.7),
# raised 1.08 x as wide, 1.47 x as high and 3 px lower, on an 18 px rise. So its edge lies about 0.75 x the rise past
# the foot all round (front 14.1 px, sides 12.6 px), and the falloff is radial: tight at the front, where the foot is
# near the centre (the gap darkens 0.78 -> 0.5 at the foot -> 0 within 14 px), and wide at the sides (about 0.1 at the
# foot there). The same, round any foot that is star-shaped from its centre: along each ray, darkness is the
# gradient at |p - c| / (foot + PUSH x rise).
PG = dict(rx=157.0, ry=23.7, scale_x=1.08, scale_y=1.47, dy=3.0, opacity=0.9, rise=18.0)
PG_STOPS = [(0, 0.9), (0.4, 0.8), (0.68, 0.5), (0.86, 0.2), (1, 0)]
AMBIENT = [(r, a * PG["opacity"]) for r, a in PG_STOPS]
PUSH = ((PG["ry"] * (PG["scale_y"] - 1) + PG["dy"]) + PG["rx"] * (PG["scale_x"] - 1)) / 2 / PG["rise"]
# As it rises Playground's edge moves out from inside the foot (front -3.6 px, sides -6.3 px at the start) to PUSH:
# front and sides together, rise x (v - 0.2) and rise x (1.07 v - 0.35). GroundAmbient moves the image up by
# rise x (1 - v) (the front) and narrows it about the centre by SPREAD x (1 - v) (the sides, per station).
SPREAD_SIDE = (PG["rx"] * (PG["scale_x"] - 0.96)) / PG["rise"]  # side travel over the lift, in rises (1.05)

# Educational's M1.4AA reflection band (EducationalLift REFLECT), as rendered: its stepped ellipses darken more than
# their nominal alpha (see above). Median over columns 760-920, rest frame against the frame without it.
EDU_REFLECT = [(0, 0.30), (2, 0.30), (4, 0.22), (6, 0.19), (8, 0.155), (10, 0.126), (12, 0.10), (14, 0.08), (17, 0.055), (20, 0.032), (24, 0)]


def ellipse_front(cx, cy, rx, ry, n=96):
    t = np.linspace(np.pi, 0, n + 1)
    return [(cx + rx * np.cos(a), cy + ry * np.sin(a)) for a in t]


def ellipse_back(cx, cy, rx, ry, up, n=96):
    t = np.linspace(0, -np.pi, n + 1)[1:-1]
    return [(cx + rx * np.cos(a), cy + ry * np.sin(a) - up) for a in t]


# --- the stations: their ground contour (the lowest stone in each column of the artwork, left to right) and a back
# that closes it well under the stone; rise as their lift (LiftSpec / ENG_LIFT). From the Lift components (M1.4J).
EDU_FOOT = dict(cx=839.5, cy=486.3, rx=156.5, ry=10.3)
STATIONS = {
    "engineering": dict(
        rise=12,
        front=[(262, 530), (266, 538.5), (276, 542), (288, 544), (300, 546), (312, 548), (336, 549.5), (372, 550.5), (420, 551.5), (456, 550.5), (480, 550),
               (492, 549), (504, 547), (516, 545.5), (528, 544), (540, 543), (562, 541), (572, 539.5), (584, 537.5), (594, 534.5), (599, 528)],
        back=[(600, 510), (560, 502), (430, 498), (300, 502), (264, 512)],
        centre=(431, 528),
    ),
    "educational": dict(
        rise=10,
        front=ellipse_front(**EDU_FOOT),
        back=ellipse_back(**EDU_FOOT, up=12),
        centre=(EDU_FOOT["cx"], EDU_FOOT["cy"]),
        also=EDU_REFLECT,
    ),
    "creative": dict(
        rise=10,
        front=[(97, 742), (112, 757), (140, 770), (178, 777.5), (216, 779), (232, 778), (304, 775), (368, 773), (392, 771.5), (408, 769),
               (424, 766), (440, 763), (456, 759.5), (472, 755.5), (488, 749.5), (496, 745), (501, 738)],
        back=[(497, 718), (430, 710), (300, 706), (150, 710), (105, 721)],
        centre=(310, 752),
    ),
    "experience": dict(
        rise=10,
        front=[(1201.5, 733), (1205, 740), (1212, 746.5), (1224, 752.5), (1236, 756.5), (1248, 759.5), (1272, 764), (1296, 769), (1320, 773.5), (1344, 777),
               (1368, 780), (1392, 782.5), (1416, 784), (1440, 785), (1500, 785), (1536, 784), (1560, 782.5), (1584, 780), (1608, 776.5), (1632, 770.5),
               (1644, 766), (1653, 758), (1660, 748)],
        back=[(1655, 722), (1590, 710), (1280, 708), (1215, 716)],
        centre=(1432, 752),
    ),
}


def prof(p, x):
    xs, ys = zip(*p)
    return np.interp(x, xs, ys, left=ys[0], right=ys[-1])


def smoothstep(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def grid(box):
    """Sample points (supersampled) of a scene rectangle: pixel centres' sub-samples."""
    x0, y0, w, h = box
    sx = x0 + (np.arange(w * SS) + 0.5) / SS
    sy = y0 + (np.arange(h * SS) + 0.5) / SS
    return np.meshgrid(sx, sy)


def down(a, box):
    _, _, w, h = box
    return a.reshape(h, SS, w, SS).mean(axis=(1, 3))


def contact_alpha(box):
    """M1.4G's contact shadows (black, alpha) over the box, upsampled to the sample grid (nearest: per pixel)."""
    x0, y0, w, h = box
    a = np.asarray(Image.open(V2 / "m14g/contact.png").convert("RGBA")).astype(np.float64)[y0:y0 + h, x0:x0 + w, 3] / 255
    return np.repeat(np.repeat(a, SS, 0), SS, 1)


def occlusion(st):
    f = st["front"]
    fx = np.array([p[0] for p in f])
    xl, xr = fx.min(), fx.max()
    y_top = min(p[1] for p in f) - 2
    y_bot = max(p[1] for p in f) + OCCLUSION[-1][0] + 1
    box = (int(np.floor(xl)) - 1, int(np.floor(y_top)), int(np.ceil(xr - xl)) + 3, int(np.ceil(y_bot - y_top)))
    X, Y = grid(box)
    depth = Y - prof(f, X)
    # the reference's total at this depth: its rim and its occlusion
    target = 1 - (1 - prof(PG_RIM, depth)) * (1 - prof(OCCLUSION, depth))
    peak = max(a for _, a in OCCLUSION)
    edge = np.minimum(X - (xl + OCC_NARROW * np.maximum(depth, 0)), (xr - OCC_NARROW * np.maximum(depth, 0)) - X)
    target = np.minimum(target, peak * smoothstep(edge / OCC_SIDE)) * (edge > 0)
    # what the station already has there
    have = contact_alpha(box)
    if "also" in st:
        have = 1 - (1 - have) * (1 - prof(st["also"], depth))
    a = np.clip(1 - (1 - target) / np.maximum(1 - have, 1e-6), 0, 1)
    # above the contour is the stone: carried 1.5 px under its edge (no light seam), nothing beyond
    a = np.where(depth >= 0, a, np.where(depth >= -1.5, np.clip(1 - (1 - prof(OCCLUSION, 0)) / np.maximum(1 - have, 1e-6), 0, 1) * (edge > 0), 0))
    return box, down(a, box)


def ray_hit(poly, c, dx, dy):
    """Distance from c along the unit directions (dx, dy) to the polygon's boundary (the first crossing; c inside)."""
    P = np.array(poly, dtype=np.float64)
    best = np.full(dx.shape, np.inf)
    n = len(P)
    for i in range(n):
        (ax, ay), (bx, by) = P[i], P[(i + 1) % n]
        ex, ey = bx - ax, by - ay
        den = dx * ey - dy * ex
        ok = np.abs(den) > 1e-12
        den = np.where(ok, den, 1)
        wx, wy = ax - c[0], ay - c[1]
        t = (wx * ey - wy * ex) / den  # along the ray
        u = (wx * dy - wy * dx) / den  # along the edge
        hit = ok & (t > 0) & (u >= 0) & (u <= 1)
        best = np.where(hit, np.minimum(best, t), best)
    return best


def ambient(st):
    poly = list(st["front"]) + list(st["back"])
    reach = PUSH * st["rise"] + 2
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    x0, y0 = int(np.floor(min(xs) - reach)), int(np.floor(min(ys) - 2))
    box = (x0, y0, int(np.ceil(max(xs) + reach)) - x0, int(np.ceil(max(ys) + reach)) - y0)
    X, Y = grid(box)
    cx, cy = st["centre"]
    dist = np.hypot(X - cx, Y - cy)
    dx, dy = (X - cx) / np.maximum(dist, 1e-9), (Y - cy) / np.maximum(dist, 1e-9)
    foot = ray_hit(poly, (cx, cy), dx, dy)
    a = prof(AMBIENT, dist / (foot + PUSH * st["rise"]))
    half = (max(p[0] for p in st["front"]) - min(p[0] for p in st["front"])) / 2
    spread = round(SPREAD_SIDE * st["rise"] / (half + PUSH * st["rise"]), 4)  # the sides' travel, as a share of their reach
    return box, down(a, box), spread


def save(alpha, path):
    a = np.clip(np.round(alpha * 255), 0, 255).astype(np.uint8)
    rgba = np.zeros(a.shape + (4,), np.uint8)
    rgba[..., 3] = a
    Image.fromarray(rgba, "RGBA").save(path, optimize=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = {}
    for sid, st in STATIONS.items():
        ob, oa = occlusion(st)
        ab, aa, spread = ambient(st)
        save(oa, OUT / f"{sid}-occlusion.png")
        save(aa, OUT / f"{sid}-ambient.png")
        rect = lambda b: {"x": b[0], "y": b[1], "w": b[2], "h": b[3]}
        data[sid] = {"occlusion": rect(ob), "ambient": rect(ab), "centre": {"x": st["centre"][0], "y": st["centre"][1]}, "spread": spread}
        print(f"{sid:12s} occlusion {ob} max {oa.max():.3f}   ambient {ab} max {aa.max():.3f} spread {spread}")
    body = json.dumps(data, separators=(", ", ": "))
    DATA.write_text(
        "// Generated by scripts/m15c-ground.py: where each station's grounding images (public/scene/v2/m15c/) lie, in\n"
        "// scene px; the point the ambient spreads from, and how far its sides travel over the lift (a share of their\n"
        "// reach). Do not edit by hand.\n"
        'import type { SceneRect } from "@/lib/scene";\n\n'
        "export type GroundStation = \"engineering\" | \"educational\" | \"creative\" | \"experience\";\n"
        "export const GROUND: Record<GroundStation, { occlusion: SceneRect; ambient: SceneRect; centre: { x: number; y: number }; spread: number }> = "
        + body + ";\n",
        encoding="utf-8",
        newline="\r\n",
    )


if __name__ == "__main__":
    main()
