"""M1.5E review sheets: the approved lab at /lab-v2 (a028b94) beside the new lab at / (hm-compare.mjs captures), with an
amplified difference panel, and the review captures (hm-review.mjs).   python docs/m1.5e/scripts/hm-sheets.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

W = Path("docs/m1.5e/work")
CMP, REV, OUT = W / "compare", W / "review", W / "sheets"
OUT.mkdir(parents=True, exist_ok=True)


def label(img, text):
    """The image under a 22 px caption band (the band never covers the image)."""
    out = Image.new("RGB", (img.width, img.height + 22), (0, 0, 0))
    out.paste(img, (0, 22))
    ImageDraw.Draw(out).text((6, 5), text, fill=(255, 255, 255))
    return out


def pair(name, title, scale=0.5):
    a = Image.open(CMP / f"{name}-lab-v2-a028b94.png").convert("RGB")
    b = Image.open(CMP / f"{name}-root-new.png").convert("RGB")
    d = np.abs(np.asarray(a, np.int16) - np.asarray(b, np.int16)).max(2)
    diff = Image.fromarray(np.where(d > 0, 255, 0).astype(np.uint8)).convert("RGB")
    tiles = [label(im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS), t)
             for im, t in [(a, "approved /lab-v2 (a028b94)"), (b, "new / (M1.5E)"), (diff, f"differing pixels (white): {int((d > 0).sum())}")]]
    sheet = Image.new("RGB", (sum(t.width for t in tiles) + 20, tiles[0].height + 40), (24, 24, 28))
    ImageDraw.Draw(sheet).text((8, 10), title, fill=(255, 220, 160))
    x = 0
    for t in tiles:
        sheet.paste(t, (x, 34)); x += t.width + 10
    sheet.save(OUT / f"{name}.png")
    print(name, int((d > 0).sum()))


pair("desktop-cinematic", "1. Homepage, desktop 1672x941, Cinematic at rest")
pair("phone-390x844", "2. Homepage, portrait phone 390x844 (station view)", 1.0)
pair("desktop-cinematic-engineering", "3. Engineering selected, desktop")
pair("desktop-cinematic-creative", "4. Creative Studio selected (Wallpapers), desktop")
pair("landscape-phone-844x390", "5. Landscape phone 844x390, at rest", 1.0)
pair("desktop-lite", "Lite, desktop")
pair("desktop-cinematic-engineering-motion", "Engineering + SQLOrbit, full motion, animations paused at 2 s")

rev = sorted(REV.glob("*.png"))
for group, files, scale in [("5-landscape-dock", [f for f in rev if f.name.startswith("05")], 1.0), ("6-project-return", [f for f in rev if f.name.startswith("06")], None)]:
    ims = []
    for f in files:
        im = Image.open(f).convert("RGB")
        s = scale or (0.4 if im.width > 1000 else 0.9)
        ims.append(label(im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS), f.stem))
    sheet = Image.new("RGB", (sum(i.width for i in ims) + 10 * len(ims), max(i.height for i in ims)), (24, 24, 28))
    x = 0
    for i in ims:
        sheet.paste(i, (x, 0)); x += i.width + 10
    sheet.save(OUT / f"{group}.png")
    print(group, len(ims))
