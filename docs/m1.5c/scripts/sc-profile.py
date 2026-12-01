"""M1.5C: each station's whole grounding at rest, against Playground's (the reference): darkening (1 - shot / frame with
every grounding layer hidden, Playground's occlusion included: sc-layers.mjs noshadow-all-rest.png), median over the
columns across its front, at each depth below its foot.
    python docs/m1.5c/scripts/sc-profile.py <shot.png> <noshadow-all.png> [<out.json>]"""
import json
import sys

import numpy as np
from PIL import Image

L = lambda p: (np.asarray(Image.open(p).convert("RGB")).astype(float) / 255) @ [0.2126, 0.7152, 0.0722]
shot, base = L(sys.argv[1]), L(sys.argv[2])
dark = 1 - (shot + 1e-3) / (base + 1e-3)
occ = np.asarray(Image.open("public/scene/v2/m14g1/playground-occlusion.png").convert("RGBA")).astype(float)[..., 3] / 255

FRONT = {  # ground contours (scripts/m15c-ground.py)
    "engineering": [(262, 530), (300, 546), (336, 549.5), (372, 550.5), (420, 551.5), (456, 550.5), (480, 550), (504, 547), (540, 543), (572, 539.5), (594, 534.5), (599, 528)],
    "creative": [(97, 742), (140, 770), (178, 777.5), (216, 779), (232, 778), (304, 775), (368, 773), (408, 769), (440, 763), (472, 755.5), (501, 738)],
    "experience": [(1201.5, 733), (1248, 759.5), (1296, 769), (1344, 777), (1392, 782.5), (1440, 785), (1500, 785), (1560, 782.5), (1608, 776.5), (1644, 766), (1660, 748)],
}


def foot(st, x):
    if st == "educational":
        return 486.3 + 10.3 * np.sqrt(max(0, 1 - ((x - 839.5) / 156.5) ** 2))
    if st == "playground":  # its first floor row: where its occlusion (masked by the station) begins
        return np.nonzero(occ[:, x] > 0.005)[0].min()
    xs, ys = zip(*FRONT[st])
    return np.interp(x, xs, ys)


COLS = {"engineering": range(340, 560, 2), "educational": range(740, 940, 2), "playground": range(1120, 1320, 2), "creative": range(250, 470, 2), "experience": range(1300, 1600, 2)}
DEPTHS = [0, 1, 2, 3, 4, 6, 8, 10, 14, 20, 30, 40, 60, 80, 100]
rep = {}
print("depth       ", " ".join(f"{d:>5d}" for d in DEPTHS))
for st, cols in COLS.items():
    row = []
    for d in DEPTHS:
        v = [dark[int(round(foot(st, x))) + d, x] for x in cols if int(round(foot(st, x))) + d < dark.shape[0]]
        row.append(round(float(np.median(v)), 3))
    rep[st] = row
    print(f"{st:12s}", " ".join(f"{v:5.2f}" for v in row))
if len(sys.argv) > 3:
    json.dump({"depths": DEPTHS, "median_darkening": rep}, open(sys.argv[3], "w"), indent=1)
