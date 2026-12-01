"""M1.5C: review sheets from sc-shoot.mjs captures.
    python docs/m1.5c/scripts/sc-sheets.py <work-dir> <tag> [<tag2> ...]
Writes into <work-dir>/sheets/:
  <tag>-<station>-states-<z>x.png   rest, 0.35, 0.65, lifted, return (one row each), the station's foot at z x
  cmp-<station>-<z>x.png            (two or more tags) the same states, the tags side by side
  rest-five-<tag>.png              the five resting shadows side by side, 1:1 and 2x, Playground marked as reference
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WORK = Path(sys.argv[1])
TAGS = sys.argv[2:]
OUT = WORK / "sheets"
OUT.mkdir(parents=True, exist_ok=True)

# The foot of each platform with room for its shadow (scene px = screen px at 1672 x 941).
BOX = {
    "engineering": (236, 480, 640, 590),
    "educational": (650, 440, 1030, 530),
    "playground": (1040, 470, 1400, 570),
    "creative": (70, 690, 530, 810),
    "experience": (1180, 700, 1672, 820),
}
ORDER = ["engineering", "educational", "playground", "creative", "experience"]
STATES = [("rest", "rest"), ("p035", "0.35"), ("p065", "0.65"), ("p100", "lifted"), ("return", "returned")]
try:
    FONT = ImageFont.truetype("arial.ttf", 18)
except OSError:
    FONT = ImageFont.load_default()


def src(tag, station, state):
    d = WORK / tag
    return d / (f"{tag}-rest.png" if state == "rest" else f"{tag}-{station}-{state}.png")


def crop(tag, station, state, z):
    im = Image.open(src(tag, station, state)).convert("RGB").crop(BOX[station])
    return im.resize((im.width * z, im.height * z), Image.NEAREST if z > 1 else Image.BICUBIC)


def label(im, text):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 8 + 10 * len(text), 26), fill=(0, 0, 0))
    d.text((5, 3), text, fill=(255, 255, 255), font=FONT)
    return im


def grid(cells, cols, pad=6, bg=(30, 30, 30)):
    w = max(c.width for c in cells)
    h = max(c.height for c in cells)
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w + (cols + 1) * pad, rows * h + (rows + 1) * pad), bg)
    for i, c in enumerate(cells):
        sheet.paste(c, (pad + (i % cols) * (w + pad), pad + (i // cols) * (h + pad)))
    return sheet


for tag in TAGS:
    for st in ORDER:
        z = 2
        grid([label(crop(tag, st, s, z), f"{tag} {st} {n}") for s, n in STATES], 1).save(OUT / f"{tag}-{st}-states-{z}x.png")
    # the five resting shadows, 1:1 and 2x; Playground (reference) framed in amber
    for z in (1, 2):
        cells = []
        for st in ORDER:
            c = label(crop(tag, st, "rest", z), f"{st}{' (REFERENCE)' if st == 'playground' else ''}")
            if st == "playground":
                ImageDraw.Draw(c).rectangle((0, 0, c.width - 1, c.height - 1), outline=(247, 178, 92), width=4)
            cells.append(c)
        grid(cells, 1 if z == 2 else 1).save(OUT / f"rest-five-{tag}-{z}x.png")

if len(TAGS) > 1:
    for st in ORDER:
        cells = []
        for s, n in STATES:
            for tag in TAGS:
                cells.append(label(crop(tag, st, s, 2), f"{tag} {st} {n}"))
        grid(cells, len(TAGS)).save(OUT / f"cmp-{st}-2x.png")
    # the five lifted shadows too
    for s, n in [("rest", "rest"), ("p100", "lifted")]:
        cells = []
        for st in ORDER:
            for tag in TAGS:
                c = label(crop(tag, st, s, 1), f"{tag} {st}{' (REF)' if st == 'playground' else ''} {n}")
                cells.append(c)
        grid(cells, len(TAGS)).save(OUT / f"cmp-five-{s}-1x.png")
print("sheets in", OUT)
