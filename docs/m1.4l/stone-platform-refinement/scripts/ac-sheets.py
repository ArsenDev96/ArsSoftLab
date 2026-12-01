"""M1.4AC review sheets from the browser captures (docs/m1.4l/work/m14ac/scene/), written to docs/m1.4l/work/m14ac/review/
(ignored by Git). One row per build (original, current 1d01578, candidates), one column per state; every tile is the
same scene rectangle of the same-size capture, so framing and lighting are identical.
    python docs/m1.4l/stone-platform-refinement/scripts/ac-sheets.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[4]
W = ROOT / "docs/m1.4l/work/m14ac"
S = W / "scene"
OUT = W / "review"
OUT.mkdir(parents=True, exist_ok=True)
LAB = 18

ROWS = {
    "orig": "original (pre-repair: m14h1 / m14h4)",
    "cur": "current 1d01578 (Engineering 0.50, Experience 0.45)",
    "cA": "candidate A (Engineering r20, Experience r10)",
    "cB": "candidate B (Engineering r28, Experience r18)",
    "cC": "candidate C (Engineering r35, Experience r25)",
    "cD": "candidate D, recommended (Engineering r28, Experience r18 + edge cover)",
}


def sheet(name, box, cols, rows, scale):
    w, h = (box[2] - box[0]) * scale, (box[3] - box[1]) * scale
    o = Image.new("RGB", (len(cols) * (w + 4) - 4, len(rows) * (h + LAB + 4) - 4), (16, 16, 16))
    d = ImageDraw.Draw(o)
    for r, tag in enumerate(rows):
        for c, (state, label) in enumerate(cols):
            im = Image.open(S / f"{tag}-{state}.png").convert("RGB").crop(box)
            if scale != 1:
                im = im.resize((w, h), Image.NEAREST)
            x, y = c * (w + 4), r * (h + LAB + 4)
            o.paste(im, (x, y + LAB))
            d.text((x + 3, y + 3), f"{ROWS[tag]}: {label}", fill=(230, 230, 230))
    o.save(OUT / f"{name}.png")
    return o.size


ENG = [("rest", "at rest"), ("hover-engineering", "powered")]
EXP = [("rest", "at rest"), ("hover-experience", "powered")]
ALL = ["orig", "cur", "cA", "cB", "cC", "cD"]
print(sheet("E1-engineering-3x", (335, 505, 615, 560), ENG, ["orig", "cur", "cA", "cB", "cC", "cD"], 3))
print(sheet("E2-engineering-native", (200, 400, 660, 600), ENG, ["orig", "cur", "cA", "cB", "cC", "cD"], 1))
print(sheet("E3-engineering-slot-6x", (350, 520, 480, 548), [("rest", "at rest")], ["orig", "cur", "cA", "cB", "cC"], 6))
print(sheet("X1-experience-3x", (1190, 700, 1660, 800), EXP, ALL, 3))
print(sheet("X2-experience-native", (1000, 560, 1672, 860), EXP, ALL, 1))
print(sheet("X3-experience-edge-6x", (1200, 735, 1420, 790), [("rest", "at rest")], ALL, 6))
print(sheet("F1-full-scene", (0, 0, 1672, 941), [("rest", "at rest")], ["orig", "cur", "cD"], 1))
