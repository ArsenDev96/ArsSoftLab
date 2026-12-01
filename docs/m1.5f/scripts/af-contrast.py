"""M1.5F: contrast of the desktop About text against what is actually behind it (af-checks.mjs's captures: the panel
with its text, and the same frame with the text made transparent). For each text element: its colour against the
background's 95th-percentile-brightest pixel inside the element's box (the worst case behind the glyphs) and the
median.   python docs/m1.5f/scripts/af-contrast.py <contrast-dir> <out.json>"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

D, OUT = Path(sys.argv[1]), Path(sys.argv[2])
bg = np.asarray(Image.open(D / "about-background.png").convert("RGB")).astype(float) / 255
items = json.loads((D / "items.json").read_text())


def lum(rgb):
    c = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722


L = lum(bg)
rows = []
for it in items:
    x0, y0, x1, y1 = it["box"]
    m = re.findall(r"[\d.]+", it["color"])
    fg = lum(np.array([float(v) / 255 for v in m[:3]]))
    box = L[max(0, y0):y1, max(0, x0):x1]
    worst, median = float(np.percentile(box, 95)), float(np.median(box))
    ratio = lambda b: (max(fg, b) + 0.05) / (min(fg, b) + 0.05)
    rows.append({"element": it["name"], "color": it["color"], "contrast_worst": round(ratio(worst), 2), "contrast_median": round(ratio(median), 2)})
    print(f'{it["name"][:34]:36} worst {ratio(worst):5.2f}  median {ratio(median):5.2f}')
OUT.write_text(json.dumps(rows, indent=1) + "\n")
