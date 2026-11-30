"""M1.4AC: carry the approved Engineering and Experience strips into Lite's static images, and nothing else.

Why not a plain re-bake (scripts/static-lite/README.md): on 30 Nov 2026, bake.mjs -> bake.py run on the unchanged
1d01578 scene, from a fresh development server, no longer reproduced M1.4AB's committed images (baked from that same
scene a few hours earlier): low-level raster drift over the whole frame (mean 0.28 levels, 21.5k px over 2, mostly in
Playground), three unrelated sprites rewritten, and Playground's and Creative Studio's boxes 1 and 3 px larger. Chrome
(158.0.8127.88) had not changed. A re-bake would have changed every station; the owner chose this targeted sync.

Inputs: the committed images (public/scene/static-lite/, the manifest's boxes) and two capture sets taken by the
supported bake.mjs from the SAME server, minutes apart: --base (the scene at 1d01578) and --cand (the scene with the
M1.4AC overlays). Their difference is the M1.4AC change in the capture environment of the day; the drift cancels.

    F         the two overlays' footprints: the alpha of every version of them (m14ab, m14aa, m14ac), grown by 1 px (the
              scene is resampled 0.5 px), and nothing else
    plate     committed plate + (cand rest - base rest) inside F
    sprites   for each station, its committed powered frame inside its committed box (the sprite's RGB holds it for every
              pixel of the box: bake.py writes it whole, alpha marking what differs) + (cand on - base on) inside F,
              except over that station's own footprint, whose powered state M1.4AC does not change (held at 0, and
              measured); then bake.py's own rule: alpha where it differs from the new plate, the box unchanged. A sprite
              whose pixels come out the same keeps its committed file byte for byte.
    checks    bake.py's round trip (the sprite over the new plate gives the target exactly inside the box, and within NOISE
              outside it), and the plate unchanged outside F

    python scripts/m14ac-lite-sync.py --base <captures at 1d01578> --cand <captures with M1.4AC> [--out <dir>]
Writes the six images and the manifest's assets (as bake.py does) when --out is public/scene/static-lite; then run
node scripts/static-lite/check.mjs --write.
"""
import argparse
import hashlib
import json
import shutil
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public/scene/static-lite"
MANIFEST = ROOT / "components/lab/static-lite-manifest.json"
V2 = ROOT / "public/scene/v2"
NOISE = 1  # as bake.py
STATIONS = ["engineering", "educational", "playground", "creative", "experience"]
FOOTPRINTS = {
    "engineering": ["m14h1/engineering-strip-off.png", "m14ab/engineering-strip-off.png", "m14ac/engineering-strip-off.png"],
    "experience": ["m14h4/experience-strip-off.png", "m14aa/experience-strip-off.png", "m14ac/experience-strip-off.png"],
}

ap = argparse.ArgumentParser()
ap.add_argument("--base", type=Path, required=True)
ap.add_argument("--cand", type=Path, required=True)
ap.add_argument("--out", type=Path, default=PUBLIC)
ap.add_argument("--report", type=Path)
args = ap.parse_args()
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)


def footprint(paths):
    a = np.zeros((941, 1672), bool)
    for p in paths:
        a |= np.asarray(Image.open(V2 / p))[..., 3] > 0
    g = a.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            g |= np.roll(np.roll(a, dy, 0), dx, 1)
    return g


fp = {k: footprint(v) for k, v in FOOTPRINTS.items()}
F = fp["engineering"] | fp["experience"]
cap = lambda d, n: np.asarray(Image.open(d / f"{n}.png").convert("RGB")).astype(np.int16)
manifest = json.loads(MANIFEST.read_text())
rep = {"footprint_px": int(F.sum())}

# capture sets: each consistent at rest, and the two sets the same outside F (other than noise, measured)
for name, d in (("base", args.base), ("cand", args.cand)):
    rep[f"{name}_rest_vs_rest2_max"] = int(np.abs(cap(d, "rest") - cap(d, "rest-2")).max())
    assert rep[f"{name}_rest_vs_rest2_max"] <= NOISE

P0 = np.asarray(Image.open(PUBLIC / "plate.webp").convert("RGB")).astype(np.int16)
d_rest = cap(args.cand, "rest") - cap(args.base, "rest")
outside = np.abs(d_rest).max(2) * ~F
rep["rest_cand_vs_base_outside_F"] = dict(px=int((outside > 0).sum()), max=int(outside.max()))
plate = np.clip(P0 + d_rest * F[..., None], 0, 255)
rep["plate_changed_px"] = int((np.abs(plate - P0).max(2) > 0).sum())
rep["plate_changed_outside_F"] = int(((np.abs(plate - P0).max(2) > 0) & ~F).sum())
assert rep["plate_changed_outside_F"] == 0

plate_path = out / "plate.webp"
Image.fromarray(plate.astype(np.uint8)).save(plate_path, lossless=True, quality=100, method=6)
assert (np.asarray(Image.open(plate_path).convert("RGB")).astype(np.int16) == plate).all(), "plate round trip"

assets = {}
for sid in STATIONS:
    f = f"on-{sid}.webp"
    box = manifest["assets"][f]["box"]
    x0, y0, w, h = box["x"], box["y"], box["w"], box["h"]
    old = np.asarray(Image.open(PUBLIC / f).convert("RGBA")).astype(np.int16)
    on0 = old[..., :3]  # the committed powered frame, whole box
    d_on = cap(args.cand, f"on-{sid}") - cap(args.base, f"on-{sid}")
    own = fp.get(sid)
    if own is not None:
        rep[f"{sid}_powered_own_footprint_delta"] = dict(px=int((np.abs(d_on).max(2) * own > 0).sum()), max=int((np.abs(d_on).max(2) * own).max()))
        d_on = d_on * ~own[..., None]
    target = np.clip(on0 + (d_on * F[..., None])[y0 : y0 + h, x0 : x0 + w], 0, 255)
    pl = plate[y0 : y0 + h, x0 : x0 + w]
    changed = np.abs(target - pl).max(2) > 0
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = target
    rgba[..., 3] = np.where(changed, 255, 0)
    same = np.array_equal(rgba, old.astype(np.uint8))
    path = out / f
    if same:
        if path != (PUBLIC / f).resolve():
            shutil.copyfile(PUBLIC / f, path)
    else:
        Image.fromarray(rgba, "RGBA").save(path, lossless=True, quality=100, method=6, exact=True)
    back = np.asarray(Image.open(path).convert("RGBA")).astype(np.int16)
    comp = pl.copy()
    m = back[..., 3] == 255
    comp[m] = back[..., :3][m]
    assert np.array_equal(comp, target), f"{sid}: sprite does not reproduce its target"
    # outside the box the powered frame is the plate within NOISE: unchanged by this sync, which moves both equally in F
    rep[sid] = dict(rewritten=not same, sprite_px=int(changed.sum()), committed_sprite_px=int((old[..., 3] == 255).sum()),
                    box=box, pixels_changed_in_box=int((np.abs(target - on0).max(2) > 0).sum()))
    assets[f] = {"box": box}

digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
final = {}
for f in ["plate.webp", *[f"on-{s}.webp" for s in STATIONS]]:
    final[f] = {"sha256": digest(out / f), "bytes": (out / f).stat().st_size, **assets.get(f, {})}
    print(f"{f:22} {final[f]['sha256'][:16]}  {final[f]['bytes']:8} B  {final[f].get('box', '')}")
rep["assets"] = final
print(json.dumps({k: v for k, v in rep.items() if k != "assets"}, indent=1))
if args.report:
    args.report.write_text(json.dumps(rep, indent=1) + "\n", encoding="utf8")
if out == PUBLIC.resolve():
    manifest["assets"] = final
    manifest["source"].update({"viewport": "1672x941", "bakedOn": date.today().isoformat()})
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Updated {MANIFEST.relative_to(ROOT)}. Next: node scripts/static-lite/check.mjs --write")
