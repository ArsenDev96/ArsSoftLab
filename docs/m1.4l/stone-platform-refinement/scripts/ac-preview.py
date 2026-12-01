"""M1.4AC file-space previews (no browser): each overlay over its station and the background, as the scene draws it at
rest at integer alignment. Quick look while tuning; the review sheets come from browser captures (ac-sheets.py).
    python docs/m1.4l/stone-platform-refinement/scripts/ac-preview.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[4]
V = ROOT / "public/scene/v2"
W = ROOT / "docs/m1.4l/work/m14ac"
C = W / "candidates"
env = np.asarray(Image.open(V / "environment/lab-background.png").convert("RGB")).astype(float)


def comp(off, station):
    S = np.asarray(Image.open(V / station).convert("RGBA")).astype(float)
    A = S[..., 3:] / 255
    Cs = env * (1 - A) + S[..., :3] * A
    N = np.asarray(Image.open(off).convert("RGBA")).astype(float)
    a = N[..., 3:] / 255
    return N[..., :3] * a + Cs * (1 - a)


def sheet(station, box, files, scale, out):
    tiles = []
    for lab, f in files:
        im = comp(f, station)[box[1] : box[3], box[0] : box[2]]
        t = Image.fromarray(np.clip(np.round(im), 0, 255).astype(np.uint8))
        tiles.append((lab, t.resize((t.width * scale, t.height * scale), Image.NEAREST)))
    w, h = tiles[0][1].size
    o = Image.new("RGB", (w, (h + 16) * len(tiles)), (20, 20, 20))
    d = ImageDraw.Draw(o)
    for i, (lab, t) in enumerate(tiles):
        o.paste(t, (0, i * (h + 16) + 16))
        d.text((4, i * (h + 16) + 2), lab, fill=(230, 230, 230))
    o.save(W / out)


eng = sorted(p.name for p in C.glob("engineering-*"))
exp = sorted(p.name for p in C.glob("experience-*"))
sheet("m14f1/engineering.png", (345, 512, 500, 552), [("original m14h1", V / "m14h1/engineering-strip-off.png"), ("current m14ab d0.50", V / "m14ab/engineering-strip-off.png")] + [(n, C / n / "engineering-strip-off.png") for n in eng], 4, "pv-eng.png")
sheet("m14f/experience.png", (1195, 715, 1420, 790), [("original m14h4", V / "m14h4/experience-strip-off.png"), ("current m14aa 0.45", V / "m14aa/experience-strip-off.png")] + [(n, C / n / "experience-strip-off.png") for n in exp], 3, "pv-exp.png")
