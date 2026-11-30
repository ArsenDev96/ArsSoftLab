"""M1.4AB review sheets (written to docs/m1.4l/work/m14ab/review/, ignored by Git): baseline above, candidate below."""
from pathlib import Path
from PIL import Image, ImageDraw

W = Path("docs/m1.4l/work/m14ab")
OUT = W / "review"; OUT.mkdir(parents=True, exist_ok=True)

def sheet(name, cols, box, scale, rows=(("base", "baseline dc36d2a"), ("cand", "candidate"))):
    w, h = (box[2] - box[0]) * scale, (box[3] - box[1]) * scale
    lab = 18
    o = Image.new("RGB", (len(cols) * (w + 4), len(rows) * (h + lab + 4)), (16, 16, 16))
    d = ImageDraw.Draw(o)
    for r, (tag, rl) in enumerate(rows):
        for c, (path, cl) in enumerate(cols):
            im = Image.open(W / path.format(tag=tag)).convert("RGB").crop(box)
            im = im.resize((w, h), Image.NEAREST if scale >= 4 else Image.LANCZOS) if scale != 1 else im
            x, y = c * (w + 4), r * (h + lab + 4)
            o.paste(im, (x, y + lab))
            d.text((x + 3, y + 3), f"{rl}: {cl}", fill=(230, 230, 230))
    o.save(OUT / f"{name}.png")

seq = [("seq/{tag}-rest.png", "rest"), ("seq/{tag}-charge-t0060.png", "charging 60 ms"), ("seq/{tag}-charge-t0120.png", "charging 120 ms"),
       ("seq/{tag}-charge-t0300.png", "charging 300 ms"), ("seq/{tag}-charge-t0410.png", "arrival 410 ms"), ("seq/{tag}-powered.png", "powered, lifted"),
       ("seq/{tag}-drain-025.png", "drain 25 %"), ("seq/{tag}-drain-075.png", "drain 75 %"), ("seq/{tag}-returned.png", "returned")]
sheet("A1-hub-sequence", seq, (780, 430, 900, 600), 2)
sheet("A2-hub-closeup-8x", [("seq/{tag}-rest.png", "rest"), ("seq/{tag}-charge-t0120.png", "charging 120 ms"), ("seq/{tag}-powered.png", "powered")], (818, 506, 862, 562), 8)
sheet("B1-educational-face", [("scene/{tag}-rest.png", "rest"), ("scene/{tag}-hover-educational.png", "powered, lifted")], (770, 430, 910, 510), 4)
sheet("B2-educational-native", [("scene/{tag}-rest.png", "rest, 1:1"), ("scene/{tag}-hover-educational.png", "powered, 1:1")], (640, 380, 1040, 600), 1)
sheet("C1-engineering-strip", [("scene/{tag}-rest.png", "rest"), ("scene/{tag}-hover-engineering.png", "powered")], (335, 505, 615, 560), 3)
sheet("C2-engineering-native", [("scene/{tag}-rest.png", "rest, 1:1"), ("scene/{tag}-hover-engineering.png", "powered, 1:1")], (200, 380, 650, 600), 1)
sheet("C3-engineering-darkness", [("scene/base-rest.png", "baseline"), ("cand/d35-rest.png", "slot 0.35"), ("cand/a-rest.png", "slot 0.50 (recommended)"), ("cand/d65-rest.png", "slot 0.65")], (345, 515, 495, 552), 4, rows=(("x", ""),))
sheet("D1-full-scene", [("scene/{tag}-rest.png", "rest"), ("scene/{tag}-hover-educational.png", "Educational powered")], (0, 0, 1672, 941), 1)
print(sorted(p.name for p in OUT.iterdir()))

# Final (installed) sheets: baseline above, the final production build below (Cinematic, then Static Lite).
FINAL = (("base", "baseline dc36d2a"), ("final", "final"))
fseq = [(c.replace("{tag}", "{tag}"), l) for c, l in seq]
sheet("F1-hub-sequence", fseq, (780, 430, 900, 600), 2, rows=FINAL)
sheet("F2-hub-rings-8x", [("seq/{tag}-rest.png", "rest"), ("seq/{tag}-charge-t0120.png", "charging 120 ms"), ("seq/{tag}-powered.png", "powered")], (818, 506, 862, 562), 8, rows=FINAL)
sheet("F3-educational", [("scene/{tag}-rest.png", "rest"), ("scene/{tag}-hover-educational.png", "powered, lifted")], (770, 430, 910, 510), 4, rows=FINAL)
sheet("F4-engineering", [("scene/{tag}-rest.png", "rest"), ("scene/{tag}-hover-engineering.png", "powered")], (335, 505, 615, 560), 3, rows=FINAL)
sheet("F5-full-scene", [("scene/{tag}-rest.png", "Cinematic rest"), ("scene/{tag}-hover-educational.png", "Cinematic, Educational powered")], (0, 0, 1672, 941), 1, rows=FINAL)
sheet("F6-static-lite", [("lite/{tag}-rest.png", "Static Lite rest"), ("lite/{tag}-hover-engineering.png", "Static Lite, Engineering powered"), ("lite/{tag}-hover-educational.png", "Static Lite, Educational powered")], (330, 420, 900, 600), 1, rows=FINAL)
print(sorted(p.name for p in OUT.iterdir() if p.name.startswith("F")))
