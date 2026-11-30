"""Lite's flattened scene, step 2 of 2: build the plate and the five powered sprites from bake.mjs's captures.

    python scripts/static-lite/bake.py [--captures <dir>] [--out <dir>]

--captures  bake.mjs's frames (default: <os temp>/arssoftlab-static-lite)
--out       where the images go (default: public/scene/static-lite). Only when writing there is the manifest
            (components/lab/static-lite-manifest.json) updated: checksums, sizes and the sprites' boxes. Then run
            `node scripts/static-lite/check.mjs --write` to record the sources and the commit.

plate     the layered Lite scene at rest, 1672 x 941, lossless WebP.
sprites   for each station, only the pixels its powered state changes (any channel differing from rest), cropped to
          their bounding box, transparent elsewhere, lossless. Drawn over the plate, each gives exactly the captured
          powered frame inside its box; two sprites only disagree where both stations change the same pixel.

NOISE (M1.4AA): differences of at most 1 level (out of 255) are compositing noise, not the scene. Chrome can blend a
few translucent layers 1 level differently once other stations' layers have been composited (in M1.4AA: Educational's
floor reflection and its masked connection, after Playground, Creative Studio or Experience were powered). The rest
check allows it. A sprite's box is the extent of the changes connected to its station's own (those larger than NOISE,
grown through every changed pixel touching them): its glows' faint edges are in it, a speck of noise elsewhere in the
frame is not, so the box is what it would be without the noise. Inside the box every change is kept, as before.
Anything larger still fails. Each step prints how many pixels it left out.
Requires Pillow and NumPy. Development tool only: nothing here runs in the build.
"""
import argparse
import hashlib
import json
import tempfile
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "public" / "scene" / "static-lite"
MANIFEST = ROOT / "components" / "lab" / "static-lite-manifest.json"
STATIONS = ["engineering", "educational", "playground", "creative", "experience"]
# Largest difference (levels, any channel) treated as compositing noise: see the docstring.
NOISE = 1


def connected(seed, mask):
    """The pixels of `mask` connected (8-neighbours) to `seed`: morphological reconstruction, NumPy only."""
    cur = seed & mask
    while True:
        grow = cur.copy()
        grow[1:] |= cur[:-1]
        grow[:-1] |= cur[1:]
        grow[:, 1:] |= cur[:, :-1]
        grow[:, :-1] |= cur[:, 1:]
        grow[1:, 1:] |= cur[:-1, :-1]
        grow[1:, :-1] |= cur[:-1, 1:]
        grow[:-1, 1:] |= cur[1:, :-1]
        grow[:-1, :-1] |= cur[1:, 1:]
        grow &= mask
        if (grow == cur).all():
            return cur
        cur = grow


ap = argparse.ArgumentParser()
ap.add_argument("--captures", type=Path, default=Path(tempfile.gettempdir()) / "arssoftlab-static-lite")
ap.add_argument("--out", type=Path, default=PUBLIC)
args = ap.parse_args()
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)

load = lambda name: np.asarray(Image.open(args.captures / f"{name}.png").convert("RGB")).astype(np.int16)
rest = load("rest")
drift = np.abs(rest - load("rest-2")).max(axis=2)
assert drift.max() <= NOISE, f"the two rest captures differ by up to {drift.max()} levels: the scene is not static at rest"
print(f"rest vs rest-2: {int((drift > 0).sum())} px within noise ({NOISE} level)")
assert rest.shape[:2] == (941, 1672), f"captures are {rest.shape[1]} x {rest.shape[0]}, not 1672 x 941"

Image.fromarray(rest.astype(np.uint8)).save(out / "plate.webp", lossless=True, quality=100, method=6)
boxes = {}
for sid in STATIONS:
    on = load(f"on-{sid}")
    diff = np.abs(on - rest).max(axis=2)
    ys, xs = np.nonzero(connected(diff > NOISE, diff > 0))
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    # Inside the box every change is kept; only noise outside it is left out.
    changed = np.zeros_like(diff, dtype=bool)
    changed[y0:y1, x0:x1] = diff[y0:y1, x0:x1] > 0
    rgba = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
    rgba[..., :3] = on[y0:y1, x0:x1]
    rgba[..., 3] = np.where(changed[y0:y1, x0:x1], 255, 0)
    path = out / f"on-{sid}.webp"
    Image.fromarray(rgba, "RGBA").save(path, lossless=True, quality=100, method=6, exact=True)
    # Round trip: the sprite over the plate must give the captured powered frame back exactly inside its box, and to
    # within NOISE outside it.
    back = np.asarray(Image.open(path).convert("RGBA")).astype(np.int16)
    comp = rest.copy()
    m = back[..., 3] == 255
    comp[y0:y1, x0:x1][m] = back[..., :3][m]
    assert np.abs(comp - on)[y0:y1, x0:x1].max() == 0, f"{sid}: sprite does not reproduce its powered frame"
    assert np.abs(comp - on).max() <= NOISE, f"{sid}: a change of more than {NOISE} level lies outside its box"
    print(f"on-{sid}: {int(changed.sum())} px, box {int(x0)},{int(y0)} {int(x1 - x0)}x{int(y1 - y0)}; {int(((diff > 0) & ~changed).sum())} px of noise outside the box left out")
    boxes[f"on-{sid}.webp"] = {"x": int(x0), "y": int(y0), "w": int(x1 - x0), "h": int(y1 - y0)}

digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assets = {f: {"sha256": digest(out / f), "bytes": (out / f).stat().st_size, **({"box": boxes[f]} if f in boxes else {})} for f in ["plate.webp", *boxes]}
for f, a in assets.items():
    print(f"{f:22} {a['sha256'][:16]}  {a['bytes']:8} B  {a.get('box', '')}")

if out == PUBLIC.resolve():
    manifest = json.loads(MANIFEST.read_text())
    manifest["assets"] = assets
    manifest["source"].update({"viewport": "1672x941", "bakedOn": date.today().isoformat()})
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Updated {MANIFEST.relative_to(ROOT)}. Next: node scripts/static-lite/check.mjs --write")
