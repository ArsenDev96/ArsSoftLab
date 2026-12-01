"""M1.5C: the grounding while raised, every station against Playground (the reference). For each held lift fraction
(sc-shoot.mjs), darkening = 1 - shot / the same frame without any grounding, median over the columns across the
station's front, at depths measured from its resting foot in units of its own rise (-1 is the raised platform's
underside at full height; the gap is -f .. 0 at fraction f).
    python docs/m1.5c/scripts/sc-lift-profile.py <work-dir>/<tag> <tag> [<out.json>]"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
D, TAG = Path(sys.argv[1]), sys.argv[2]
L = lambda p: (np.asarray(Image.open(p).convert("RGB")).astype(float) / 255) @ [0.2126, 0.7152, 0.0722]
occ = np.asarray(Image.open("public/scene/v2/m14g1/playground-occlusion.png").convert("RGBA")).astype(float)[..., 3] / 255
FRONT = {
    "engineering": [(262, 530), (300, 546), (336, 549.5), (372, 550.5), (420, 551.5), (456, 550.5), (480, 550), (504, 547), (540, 543), (572, 539.5), (594, 534.5), (599, 528)],
    "creative": [(97, 742), (140, 770), (178, 777.5), (216, 779), (232, 778), (304, 775), (368, 773), (408, 769), (440, 763), (472, 755.5), (501, 738)],
    "experience": [(1201.5, 733), (1248, 759.5), (1296, 769), (1344, 777), (1392, 782.5), (1440, 785), (1500, 785), (1560, 782.5), (1608, 776.5), (1644, 766), (1660, 748)],
}
RISE = {"engineering": 12, "educational": 10, "playground": 18, "creative": 10, "experience": 10}
COLS = {"engineering": range(340, 560, 2), "educational": range(740, 940, 2), "playground": range(1120, 1320, 2), "creative": range(330, 470, 2), "experience": range(1300, 1600, 2)}


def foot(st, x):
    if st == "educational":
        return 486.3 + 10.3 * np.sqrt(max(0, 1 - ((x - 839.5) / 156.5) ** 2))
    if st == "playground":
        return np.nonzero(occ[:, x] > 0.005)[0].min()
    xs, ys = zip(*FRONT[st])
    return np.interp(x, xs, ys)


REL = [-1.0, -0.75, -0.5, -0.25, 0.0, 0.25, 0.5, 0.75, 1.0, 1.5]
rep = {}
for frac in ["p035", "p065", "p100"]:
    f = int(frac[1:]) / 100
    print(f"--- lift {f}: depth / rise ", " ".join(f"{r:5.2f}" for r in REL), "  (gap: depth/rise > -%.2f)" % f)
    rep[frac] = {}
    for st, cols in COLS.items():
        shot, base = L(D / f"{TAG}-{st}-{frac}.png"), L(D / f"{TAG}-{st}-{frac}-noground.png")
        dark = 1 - (shot + 1e-3) / (base + 1e-3)
        row = []
        for r in REL:
            if r < -f - 1e-9:
                row.append(None)
                continue
            v = [dark[int(round(foot(st, x) + r * RISE[st])), x] for x in cols]
            row.append(round(float(np.median(v)), 3))
        rep[frac][st] = row
        print(f"{st:12s}", " ".join("    ." if v is None else f"{v:5.2f}" for v in row))
if len(sys.argv) > 3:
    json.dump({"depth_over_rise": REL, "median_darkening": rep}, open(sys.argv[3], "w"), indent=1)
