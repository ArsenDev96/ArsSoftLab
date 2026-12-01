"""M1.5C: what each station's shadow layers take from the floor at rest: shot / no-shadow frame (sc-layers.mjs), in luminance.
    python docs/m1.5c/scripts/sc-measure.py <shot.png> <noshadow.png> [<out-map.png>] [--json <out.json>]
Per station: the darkest attenuation, its band height (rows darkened > 5 % / > 15 %) in the columns across the foot,
and the total darkness (sum of 1 - ratio). Optional map: 1 - ratio, x4, in the five foot boxes."""
import json
import sys

import numpy as np
from PIL import Image

BOX = {
    "engineering": (236, 480, 640, 590),
    "educational": (650, 440, 1030, 530),
    "playground": (1040, 470, 1400, 570),
    "creative": (70, 690, 530, 810),
    "experience": (1180, 700, 1672, 820),
}


def lum(p):
    a = np.asarray(Image.open(p).convert("RGB")).astype(float) / 255
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


shot, base = lum(sys.argv[1]), lum(sys.argv[2])
dark = np.clip(1 - (shot + 1e-3) / (base + 1e-3), -1, 1)
rep = {}
for st, (x0, y0, x1, y1) in BOX.items():
    d = dark[y0:y1, x0:x1]
    cols = d[:, (d > 0.05).any(0)]
    h5 = (cols > 0.05).sum(0) if cols.size else np.array([0])
    h15 = (cols > 0.15).sum(0) if cols.size else np.array([0])
    rep[st] = {
        "max": round(float(d.max()), 3),
        "p95": round(float(np.percentile(d[d > 0.02], 95)) if (d > 0.02).any() else 0, 3),
        "cols": int(cols.shape[1]) if cols.size else 0,
        "band5_median": float(np.median(h5)),
        "band15_median": float(np.median(h15)),
        "sum": round(float(np.clip(d, 0, 1).sum()), 1),
        "lightened_px": int((d < -0.03).sum()),
    }
    print(f"{st:12s} " + " ".join(f"{k}={v}" for k, v in rep[st].items()))
args = sys.argv[3:]
if "--json" in args:
    i = args.index("--json"); json.dump(rep, open(args[i + 1], "w"), indent=1); del args[i:i + 2]
if args:
    tiles = []
    for st, (x0, y0, x1, y1) in BOX.items():
        t = (np.clip(dark[y0:y1, x0:x1] * 4, 0, 1) * 255).astype(np.uint8)
        tiles.append(Image.fromarray(t).resize(((x1 - x0) * 2, (y1 - y0) * 2), Image.NEAREST))
    W = max(t.width for t in tiles); Hs = sum(t.height + 6 for t in tiles)
    sheet = Image.new("L", (W, Hs), 40); y = 0
    for t in tiles: sheet.paste(t, (0, y)); y += t.height + 6
    sheet.save(args[0])
