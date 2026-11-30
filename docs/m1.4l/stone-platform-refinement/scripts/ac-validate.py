"""M1.4AC: candidate asset integrity, and the power-on frames' differences (current against the recommended candidate).
    python docs/m1.4l/stone-platform-refinement/scripts/ac-validate.py  ->  results/validation.json"""
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
V = ROOT / "public/scene/v2"
C = ROOT / "docs/m1.4l/work/m14ac/candidates"
W = ROOT / "docs/m1.4l/work/m14ac"
NOW = {"engineering": ("m14ab/engineering-strip-off.png", "m14i2/m14ab-engineering-strip-off.png", "m14h1/engineering-strip-off.png"),
       "experience": ("m14aa/experience-strip-off.png", "m14i2/m14aa-experience-strip-off.png", "m14h4/experience-strip-off.png")}
rep = {"assets": {}, "power_on": {}}
for d in sorted(C.iterdir()):
    st = d.name.split("-")[0]
    full_now, crop_now, orig = NOW[st]
    full, crop = d / f"{st}-strip-off.png", d / f"m14ac-{st}-strip-off.png"
    imf, imc, ref, refc = Image.open(full), Image.open(crop), Image.open(V / orig), Image.open(V / crop_now)
    F, Cc, R = np.asarray(imf), np.asarray(imc), np.asarray(ref)
    # the crop's rectangle: the alpha bbox of the served crop sits at the same offset as in its full frame
    ys, xs = np.nonzero(np.asarray(Image.open(V / full_now))[..., 3])
    by, bx = np.nonzero(np.asarray(refc)[..., 3])
    x0, y0 = xs.min() - bx.min(), ys.min() - by.min()
    w, h = imc.size
    region = F[y0 : y0 + h, x0 : x0 + w]
    outside = np.ones(F.shape[:2], bool)
    outside[y0 : y0 + h, x0 : x0 + w] = False
    rep["assets"][d.name] = dict(
        full=dict(size=list(imf.size), mode=imf.mode, matches_original_size=imf.size == ref.size, chunks=sorted(k for k in imf.info if k not in ("dpi",)), sha256=hashlib.sha256(full.read_bytes()).hexdigest(), bytes=full.stat().st_size),
        crop=dict(size=list(imc.size), mode=imc.mode, matches_served_crop_size=imc.size == refc.size, rect=[int(x0), int(y0), w, h], equals_full_frame_region=bool((region == Cc).all()), sha256=hashlib.sha256(crop.read_bytes()).hexdigest(), bytes=crop.stat().st_size),
        full_alpha_outside_crop=int(F[..., 3][outside].max()),
        alpha_changed_px=int((F[..., 3] != R[..., 3]).sum()),
        rgb_changed_where_transparent=int(((F[..., :3] != R[..., :3]).any(2) & (F[..., 3] == 0)).sum()),
    )
TS = (0, 400, 480, 560, 640, 720, 800, 900, 1000, 1200)
for st in ("experience", "engineering"):
    for t in TS:
        a = np.asarray(Image.open(W / f"scrub/cur-{st}-t{t:04d}.png").convert("RGB")).astype(int)
        b = np.asarray(Image.open(W / f"scrub/cD-{st}-t{t:04d}.png").convert("RGB")).astype(int)
        d = np.abs(a - b).max(2)
        rep["power_on"][f"{st} {t} ms"] = dict(changed_px=int((d > 0).sum()), max=int(d.max()))
out = ROOT / "docs/m1.4l/stone-platform-refinement/results/validation.json"
out.write_text(json.dumps(rep, indent=1) + "\n", encoding="utf8")
for k, v in rep["assets"].items():
    print(k, v["full"]["size"], v["full"]["mode"], v["full"]["chunks"], v["crop"]["rect"], v["crop"]["equals_full_frame_region"], v["full_alpha_outside_crop"], v["alpha_changed_px"], v["rgb_changed_where_transparent"], v["full"]["bytes"], v["crop"]["bytes"], v["full"]["sha256"][:16], v["crop"]["sha256"][:16])
for k, v in rep["power_on"].items():
    print(k, v)
