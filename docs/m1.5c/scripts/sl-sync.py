"""M1.5C Static Lite, targeted synchronization, step 2: add the four approved occlusions to Lite's existing images,
without re-baking them.

    python docs/m1.5c/scripts/sl-sync.py <pairs-dir> <out-dir> [--install]

A full re-bake (scripts/static-lite/bake.py) re-captures the whole scene, and a capture of the unchanged scene already
differs from the approved images on raster-tile seam rows (the known re-bake drift). So instead, from sl-pairs.mjs's
paired captures (each state without the occlusions, "a", and with them, "b", in one session):
  plate      plate + (rest-b - rest-a)
  on-<id>    the same box and alpha mask; each powered pixel + (on-b - on-a); plus, inside the box, the few pixels
             where the occlusion takes a clipped highlight below 255 and the powered light now shows (a bake would
             take them too)
Every difference must lie inside the four occlusion rectangles (station-ground-data.ts) and only darken; nothing else
changes. Checked as bake.py checks a bake: the sprite over the plate gives its new powered frame (approved pixels +
delta) exactly inside its box, and the masks are still exactly the pixels the powered state changes (to bake.py's
1-level noise). --install writes plate.webp and the five sprites to public/scene/static-lite/ and updates their
checksums in the manifest (boxes unchanged); then run `node scripts/static-lite/check.mjs --write`.
"""
import hashlib
import json
import re
import sys
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
PUBLIC = ROOT / "public/scene/static-lite"
MANIFEST = ROOT / "components/lab/static-lite-manifest.json"
STATIONS = ["engineering", "educational", "playground", "creative", "experience"]
NOISE = 1
PAIRS, OUT = Path(sys.argv[1]), Path(sys.argv[2])
INSTALL = "--install" in sys.argv
OUT.mkdir(parents=True, exist_ok=True)

data = (ROOT / "components/lab/station-ground-data.ts").read_text()
RECTS = [tuple(int(v) for v in m) for m in re.findall(r'"occlusion": \{"x": (\d+), "y": (\d+), "w": (\d+), "h": (\d+)\}', data)]
assert len(RECTS) == 4
inside = np.zeros((941, 1672), bool)
for x, y, w, h in RECTS:
    inside[y:y + h, x:x + w] = True

cap = lambda n: np.asarray(Image.open(PAIRS / f"{n}.png").convert("RGB")).astype(np.int16)
manifest = json.loads(MANIFEST.read_text())
report = {"rects": RECTS}


def delta(state):
    d = cap(f"{state}-b") - cap(f"{state}-a")
    changed = np.abs(d).max(2) > 0
    assert not (changed & ~inside).any(), f"{state}: the occlusions change pixels outside their rectangles"
    assert (d <= 0).all(), f"{state}: the occlusions lighten a pixel"
    return d


# the scene the approved images came from must be static between the two rest captures
assert np.abs(cap("rest-a") - cap("rest-2-a")).max() <= NOISE and np.abs(cap("rest-b") - cap("rest-2-b")).max() <= NOISE

plate = np.asarray(Image.open(PUBLIC / "plate.webp").convert("RGB")).astype(np.int16)
d_rest = delta("rest")
plate_new = np.clip(plate + d_rest, 0, 255)
Image.fromarray(plate_new.astype(np.uint8)).save(OUT / "plate.webp", lossless=True, quality=100, method=6)
back = np.asarray(Image.open(OUT / "plate.webp").convert("RGB")).astype(np.int16)
assert (back == plate_new).all()
changed = np.abs(plate_new - plate).max(2) > 0
report["plate.webp"] = {"px_changed": int(changed.sum()), "outside_rects": int((changed & ~inside).sum()), "max_darkening": int(-(plate_new - plate).min())}

for sid in STATIONS:
    name = f"on-{sid}.webp"
    box = manifest["assets"][name]["box"]
    x0, y0, w, h = box["x"], box["y"], box["w"], box["h"]
    old = np.asarray(Image.open(PUBLIC / name).convert("RGBA")).astype(np.int16)
    mask0 = old[..., 3] == 255
    d_on = delta(f"on-{sid}")[y0:y0 + h, x0:x0 + w]
    # The approved powered frame in the box (the plate, the sprite over it), and the new one: + its delta.
    on_approved = plate[y0:y0 + h, x0:x0 + w].copy()
    on_approved[mask0] = old[..., :3][mask0]
    target_full = np.clip(on_approved + d_on, 0, 255)
    # Where the occlusion takes a clipped highlight below 255, the powered light now shows on top of it: those pixels
    # now differ from rest, so the sprite takes them, as a bake would (inside its box; the box is unchanged).
    gained = ~mask0 & (np.abs(target_full - plate_new[y0:y0 + h, x0:x0 + w]).max(2) > NOISE)
    mask = mask0 | gained
    new = old.copy()
    new[..., :3][mask] = target_full[mask]
    new[..., 3][mask] = 255
    new[..., :3][~mask] = old[..., :3][~mask]  # transparent pixels kept byte for byte
    Image.fromarray(new.astype(np.uint8), "RGBA").save(OUT / name, lossless=True, quality=100, method=6, exact=True)
    back = np.asarray(Image.open(OUT / name).convert("RGBA")).astype(np.int16)
    assert (back == new).all(), f"{sid}: lossless round trip"
    # Over the new plate, the sprite gives the approved powered frame + its delta, exactly, inside the box.
    on_new = plate_new[y0:y0 + h, x0:x0 + w].copy()
    on_new[mask] = new[..., :3][mask]
    target = target_full
    err = np.abs(on_new - target).max()
    # The mask is still what the powered state changes: transparent pixels still match the new rest, to noise.
    rest_box = plate_new[y0:y0 + h, x0:x0 + w]
    stray = int(((np.abs(target - rest_box).max(2) > NOISE) & ~mask).sum())
    same_as_rest = int(((np.abs(on_new - rest_box).max(2) == 0) & mask).sum())
    px = int((np.abs(new[..., :3] - old[..., :3]).max(2) > 0).sum())
    report[name] = {"box": box, "px_changed": px, "composite_error": int(err), "mask_px": int(mask.sum()), "mask_px_gained": int(gained.sum()), "unmasked_powered_px_over_noise": stray, "masked_px_equal_to_rest": same_as_rest}
    assert err <= NOISE and stray == 0, f"{sid}: sprite no longer matches its powered frame"

digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
for f in ["plate.webp", *(f"on-{s}.webp" for s in STATIONS)]:
    report[f]["sha256"] = digest(OUT / f)
    report[f]["bytes"] = (OUT / f).stat().st_size
    print(f, {k: v for k, v in report[f].items() if k != "sha256"}, report[f]["sha256"][:12])

if INSTALL:
    for f in ["plate.webp", *(f"on-{s}.webp" for s in STATIONS)]:
        (PUBLIC / f).write_bytes((OUT / f).read_bytes())
        manifest["assets"][f]["sha256"] = report[f]["sha256"]
        manifest["assets"][f]["bytes"] = report[f]["bytes"]
    manifest["source"]["bakedOn"] = date.today().isoformat()
    manifest["source"]["synchronized"] = (
        "M1.5C: the four station occlusions added to the approved images by a targeted delta "
        "(docs/m1.5c/scripts/sl-sync.py); boxes and masks unchanged, no full re-bake"
    )
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print("installed; next: node scripts/static-lite/check.mjs --write")
json.dump(report, open(OUT / "sync-report.json", "w"), indent=1)
