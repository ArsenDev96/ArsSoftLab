"""M1.4AC: where two desktop captures differ, against the two overlays' footprints (their alpha, grown by 1 px to take in the
scene's runtime resampling, 0.5 px vertically at 1672 x 941).
    python ac-diff.py <scene-dir> <out.json> base:tag[,tag...] ...   (states: rest and each station hovered, where captured)
Writes per pair and state: differing pixels inside Engineering's and Experience's footprints and elsewhere, the bounding
box of the "elsewhere" pixels and their largest difference."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
V = ROOT / "public/scene/v2"
scene = Path(sys.argv[1])
out = Path(sys.argv[2])
pairs = [a.split(":") for a in sys.argv[3:]]


def footprint(*paths):
    a = np.zeros((941, 1672), bool)
    for p in paths:
        a |= np.asarray(Image.open(V / p))[..., 3] > 0
    g = a.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            g |= np.roll(np.roll(a, dy, 0), dx, 1)
    return g


# every version of each overlay (the installed M1.4AC one includes Experience's edge cover)
fp = {"engineering": footprint("m14ab/engineering-strip-off.png", "m14ac/engineering-strip-off.png"), "experience": footprint("m14aa/experience-strip-off.png", "m14ac/experience-strip-off.png")}
rep = {}
for base, tags in pairs:
    for tag in tags.split(","):
        for state in ("rest", "hover-engineering", "hover-experience", "hover-educational", "hover-playground", "hover-creative"):
            fa, fb = scene / f"{base}-{state}.png", scene / f"{tag}-{state}.png"
            if not (fa.exists() and fb.exists()):
                continue
            a = np.asarray(Image.open(fa).convert("RGB")).astype(int)
            b = np.asarray(Image.open(fb).convert("RGB")).astype(int)
            d = np.abs(a - b).max(2)
            m = d > 0
            other = m & ~fp["engineering"] & ~fp["experience"]
            ys, xs = np.nonzero(other)
            rep[f"{base} vs {tag} {state}"] = dict(
                engineering_px=int((m & fp["engineering"]).sum()),
                experience_px=int((m & fp["experience"]).sum()),
                elsewhere_px=int(other.sum()),
                elsewhere_max=int(d[other].max()) if other.any() else 0,
                elsewhere_bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None,
            )
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(rep, indent=1) + "\n", encoding="utf8")
for k, v in rep.items():
    print(k, v)
