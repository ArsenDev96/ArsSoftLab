"""M1.4AB: where two capture sets differ, inside and outside the three repair regions.
    python ab-diff.py <dir> <tagA> <tagB> state ...      (prints JSON)"""
import json, sys
import numpy as np
from PIL import Image

REGIONS = {  # scene px, inclusive; generous enough for Educational's 10 px lift and the line's glow
    "hub": (832, 524, 846, 556),
    "educational": (822, 446, 855, 500),
    "engineering": (350, 510, 600, 556),
}
d, a, b, *states = sys.argv[1:]
out = {}
for s in states:
    A = np.asarray(Image.open(f"{d}/{a}-{s}.png").convert("RGB")).astype(int)
    B = np.asarray(Image.open(f"{d}/{b}-{s}.png").convert("RGB")).astype(int)
    diff = np.abs(A - B).max(2)
    inside = np.zeros_like(diff, bool)
    r = {}
    for k, (x0, y0, x1, y1) in REGIONS.items():
        m = np.zeros_like(inside); m[y0:y1 + 1, x0:x1 + 1] = True
        r[k] = int((diff[m] > 0).sum()); inside |= m
    ys, xs = np.nonzero((diff > 0) & ~inside)
    r["elsewhere"] = int(len(xs))
    if len(xs):
        r["elsewhere_max"] = int(diff[~inside].max())
        r["elsewhere_bbox"] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    out[s] = r
print(json.dumps(out))
