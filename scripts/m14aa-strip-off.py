"""M1.4AA: candidate unpowered-strip overlays for Creative Studio and Experience (desktop Cinematic, /lab-v2).

At rest, each station's strips are covered by its `strip-off` overlay (M1.4H.3, M1.4H.4). Both were derived from the
M1.3K darkened plate (docs/m1.3k/package/01-source/environment-lines-removed.png), where the strips and their glow had
been painted over in flat bands: so the overlay replaced the plinth's lowest course with a smooth band (Experience:
amber; Creative Studio: grey). That is the smeared lower edge. The recovered stations themselves (m14f/creative.png,
m14f/experience.png) are sharp.

In both stations the LED tube is the platform's lowest edge. Lit, that crisp bright line is what makes the edge read
sharp; the overlay replaced it, and the glow on the stone around it, with a flat band, so at rest the edge dissolved
into the floor and the masonry under the glow went smooth.

The candidate (--method repair, the default) keeps everything the overlay decides: where it covers (its alpha,
unchanged to the bit) and its tone (the approved unpowered look). Inside it:

  along the tube   the tube's own footprint in the lit artwork (its luminance from lo to hi, within `rows` px of the
                   platform's lowest opaque pixel: STATIONS) is the approved unlit colour, darkened: an unpowered slot
  elsewhere        the approved unlit tone at low frequency, the station's own grain on it, per channel
                       unlit' = G(unlit) * (I / G(I)) ** DETAIL
                   (I: the station's lit pixels; G: a Gaussian normalised over the overlay's own pixels, so nothing from
                   outside it leaks in): the masonry the glow lies on comes back where the overlay had flattened it

`unlit` is the station colour the current overlay shows. The overlay colour is then solved, as M1.4H.4 did, so that
over the same background the station shows unlit'. Nothing is painted, sharpened or invented; no pixel outside the
overlay's alpha changes. --method tone|structure|slot keep the variants that were tried and rejected (see
docs/m1.4l/DESKTOP-ARTWORK-REFINEMENT.md §4).

Writes candidates only, to docs/m1.4l/work/m14aa/candidates/ (ignored by Git): each full frame, and its crop at the
rectangle scene-crops.ts already serves it from; and a report, docs/m1.4l/desktop-artwork-refinement/results/
strip-off-candidates.json. Production files are read, never written.

Adopted (owner's approval, 30 Nov 2026): the reviewed candidates, both full frames and both crops, were copied into
public/scene/v2/ byte for byte (m14i2-crop.py was not run, so no other crop was rewritten), and Static Lite was
re-baked. Running this again reproduces them, but writes only to the work folder.
M1.4AB: M1.4AA had replaced the originals in place, against M1.4R's cache rule (files under /scene/v2 are cached for a
day in production). The approved overlays now live at m14aa/creative-strip-off.png and m14aa/experience-strip-off.png
(crops m14i2/m14aa-*.png), referenced from CreativeV2 and ExperienceV2; the originals, this script's input, are back at
m14h3/ and m14h4/ byte for byte as before M1.4AA.
M1.4AC: Experience's unpowered strip is now m14ac/experience-strip-off.png (scripts/m14ac-stone-refine.py); this
script's Experience overlay stays at m14aa/, unreferenced, and crop_rect finds its crop as m14i2-crop.py made it.

    python scripts/m14aa-strip-off.py
"""

import argparse
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
V2 = ROOT / "public/scene/v2"
OUT = ROOT / "docs/m1.4l/work/m14aa/candidates"
REPORT = ROOT / "docs/m1.4l/desktop-artwork-refinement/results/strip-off-candidates.json"
CROPS = (ROOT / "components/lab/scene-crops.ts").read_text(encoding="utf8")

STATIONS = {
    # slot: the tube's footprint (lit luminance from lo to hi, within `rows` px of the platform's lowest opaque pixel
    # in that column: the tube is the bottom edge; glow higher up on the stone is not tube) and how much darker it is.
    # Creative Studio's
    # overlay band covers the tube with its inner glow (lit luminance above ~130); Experience's slot is the tube alone.
    "creative": dict(station="m14f/creative.png", off="m14h3/creative-strip-off.png", slot=(80, 170, 0.55, 5)),
    "experience": dict(station="m14f/experience.png", off="m14h4/experience-strip-off.png", slot=(165, 235, 0.45, 6)),
}
LUM = np.array([0.2126, 0.7152, 0.0722])
METHOD = "repair"
SIGMA = 2.0
DETAIL = 0.9
# v2 ("structure"): the lit artwork with its light taken out. Each pixel's luminance above its local dark level (the
# recess around the fixture: a grey-scale minimum over DARK_R px, then blurred) is kept at KEEP of its height, so the
# fixture's geometry (recess, tube edges, base line) stays and its emission and glow mostly go; the colour is the stone's
# own hue just above the overlay, with HUE_KEEP of the artwork's.
DARK_R = 7
KEEP = 0.25
HUE_KEEP = 0.2
# v3 ("slot"): the approved unlit look everywhere except along the tube, which is darkened into a slot (STATIONS).
# v4 ("repair", the candidate): v3 along the tube, v1's grain everywhere else in the overlay (module docstring).


def rgba(p):
    return np.asarray(Image.open(p).convert("RGBA")).astype(np.float64)


def gauss(a, s):
    r = int(3 * s + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    out = a
    for ax in (0, 1):
        pad = [(0, 0)] * a.ndim
        pad[ax] = (r, r)
        p = np.pad(out, pad, mode="edge")
        out = sum(k[i] * np.take(p, range(i, i + a.shape[ax]), axis=ax) for i in range(2 * r + 1))
    return out


def ngauss(x, w, s):
    """Gaussian blur of x weighted by w (normalised convolution)."""
    num = gauss(x * w[..., None], s)
    den = gauss(w, s)[..., None]
    return np.where(den > 1e-6, num / np.maximum(den, 1e-6), x)


# M1.4AB: the adopted overlays are served from new paths; their crops (and so the candidates' crops) are those paths'.
MOVED = {
    "/scene/v2/m14h3/creative-strip-off.png": "/scene/v2/m14aa/creative-strip-off.png",
    "/scene/v2/m14h4/experience-strip-off.png": "/scene/v2/m14aa/experience-strip-off.png",
}


def crop_rect(full_url, moved=None):
    """The crop scene-crops.ts serves a full-frame layer from: its own, or that of the path it was adopted at."""
    full_url = {**MOVED, **(moved or {})}.get(full_url, full_url)
    m = re.search(re.escape(f'"{full_url}"') + r': \{"src": "([^"]+)", "x": (\d+), "y": (\d+), "w": (\d+), "h": (\d+)\}', CROPS)
    if m:
        return m.group(1), tuple(int(v) for v in m.groups()[1:])
    # M1.4AC: a layer superseded at a newer path is no longer in scene-crops.ts. Its crop is where scripts/m14i2-crop.py
    # put it: the alpha's bounding box widened by 2 px, named after its path.
    a = np.asarray(Image.open(ROOT / "public" / full_url.strip("/")))[..., 3]
    ys, xs = np.nonzero(a)
    x0, y0 = max(int(xs.min()) - 2, 0), max(int(ys.min()) - 2, 0)
    x1, y1 = min(int(xs.max()) + 3, a.shape[1]), min(int(ys.max()) + 3, a.shape[0])
    d, f = full_url.strip("/").split("/")[-2:]
    return f"/scene/v2/m14i2/{d}-{f}", (x0, y0, x1 - x0, y1 - y0)


def main():
    global METHOD
    ap = argparse.ArgumentParser()
    ap.add_argument("--method", choices=["repair", "slot", "structure", "tone"], default="repair")
    METHOD = ap.parse_args().method
    OUT.mkdir(parents=True, exist_ok=True)
    env = rgba(V2 / "environment/lab-background.png")[..., :3]
    report = {}
    for name, f in STATIONS.items():
        st = rgba(V2 / f["station"])
        I, A = st[..., :3], st[..., 3] / 255
        off = rgba(V2 / f["off"])
        O, a2 = off[..., :3], off[..., 3] / 255
        R = a2 > 0
        # What shows now inside the overlay, and the station colour that amounts to.
        Cs = env * (1 - A[..., None]) + I * A[..., None]
        D = O * a2[..., None] + Cs * (1 - a2[..., None])
        solid = R & (A > 0.02)
        unlit = np.where(solid[..., None], (D - env * (1 - A[..., None])) / np.maximum(A, 0.02)[..., None], I)
        w = (R & (A > 0.5)).astype(np.float64)
        if METHOD == "tone":
            # v1: tone from the overlay, structure from the artwork, both over the overlay's own solid pixels.
            tone = ngauss(unlit, w, SIGMA)
            base = ngauss(I, w, SIGMA)
            ratio = np.clip(I / np.maximum(base, 1.0), 0.2, 3.0) ** DETAIL
            new_unlit = np.clip(tone * ratio, 0, 255)
        elif METHOD in ("slot", "repair"):
            # v3 slot: the approved unlit colour, darkened along the lit tube's footprint. v4 repair (the candidate):
            # the same along the tube; everywhere else in the overlay, v1's texture transfer (the overlay's tone, the
            # artwork's grain), which brings back the masonry the overlay had flattened where the strip's glow lies on it.
            Y = I @ LUM
            lo, hi, darken, rows = f["slot"]
            t = np.clip((Y - lo) / (hi - lo), 0, 1)
            solid_px = A > 0.5
            yy = np.arange(A.shape[0])[:, None]
            bottom = np.where(solid_px.any(0), A.shape[0] - 1 - np.argmax(solid_px[::-1], 0), -999)
            near_bottom = np.clip((rows + 1 - (bottom[None, :] - yy)) / 2, 0, 1)
            tube = t * t * (3 - 2 * t) * solid_px * near_bottom
            slot = unlit * (1 - darken * tube)[..., None]
            if METHOD == "repair":
                tone = ngauss(unlit, w, SIGMA)
                base = ngauss(I, w, SIGMA)
                grain = np.clip(tone * np.clip(I / np.maximum(base, 1.0), 0.2, 3.0) ** DETAIL, 0, 255)
                slot = tube[..., None] * slot + (1 - tube[..., None]) * grain
            new_unlit = np.where(R[..., None], slot, unlit)
        else:
            # v2: the artwork's own structure with its light taken out (see KEEP).
            Y = I @ LUM
            Ymask = np.where(A > 0.5, Y, 255.0)
            dark = np.asarray(Image.fromarray(np.clip(Ymask, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(2 * DARK_R + 1))).astype(np.float64)
            dark = ngauss(dark[..., None], (A > 0.5).astype(np.float64), 1.5)[..., 0]
            Yu = np.minimum(Y, dark + KEEP * np.maximum(Y - dark, 0))
            # the stone's hue just above the overlay (8 rows over each column's top), as a unit-luminance colour
            above = np.zeros_like(R)
            ys, xs = np.nonzero(R)
            for x in np.unique(xs):
                top = ys[xs == x].min()
                above[max(0, top - 10) : top - 2, x] = True
            above &= A > 0.98
            stone = I[above].mean(0)
            hue_stone = stone / max(stone @ LUM, 1)
            hue_art = I / np.maximum(Y, 1)[..., None]
            hue = (1 - HUE_KEEP) * hue_stone + HUE_KEEP * hue_art
            new_unlit = np.where(R[..., None], np.clip(hue * Yu[..., None], 0, 255), unlit)
        # Solve the overlay colour for the same alpha, as M1.4H.4 did.
        want = env * (1 - A[..., None]) + new_unlit * A[..., None]
        newO = np.where(R[..., None], (want - Cs * (1 - a2[..., None])) / np.maximum(a2, 1e-3)[..., None], 0)
        newO = np.clip(np.round(newO), 0, 255)
        alpha = off[..., 3]
        rgb = np.where(R[..., None], newO, O)  # outside the alpha nothing changes (and nothing shows)
        full = np.dstack([rgb, alpha]).astype(np.uint8)
        url = "/scene/v2/" + f["off"]
        stem = Path(f["off"]).name
        Image.fromarray(full).save(OUT / stem, optimize=True)
        crop_url, (x, y, cw, ch) = crop_rect(url)
        Image.fromarray(full[y : y + ch, x : x + cw]).save(OUT / Path(crop_url).name, optimize=True)
        # What changes on screen (station composite over the background), inside the overlay only.
        before = D
        after = newO * a2[..., None] + Cs * (1 - a2[..., None])
        delta = np.abs(after - before).max(2)
        hp = lambda im: np.abs(im @ LUM - gauss(im @ LUM, 1.0))
        report[name] = dict(
            method=METHOD,
            overlay=url,
            crop=crop_url,
            crop_rect=[x, y, cw, ch],
            overlay_pixels=int(R.sum()),
            alpha_identical=True,
            changed_pixels=int((delta > 0.5).sum()),
            mean_tone_shift=[round(float(v), 2) for v in (after - before)[R].mean(0)],
            fine_detail_before=round(float(hp(before)[R & (A > 0.5)].mean()), 2),
            fine_detail_after=round(float(hp(after)[R & (A > 0.5)].mean()), 2),
            fine_detail_lit_artwork=round(float(hp(I)[R & (A > 0.5)].mean()), 2),
            mean_luminance_before=round(float((before @ LUM)[R].mean()), 1),
            mean_luminance_after=round(float((after @ LUM)[R].mean()), 1),
        )
    REPORT.write_text(json.dumps(report, indent=1) + "\n", encoding="utf8")
    print(json.dumps(report, indent=1))


if __name__ == "__main__":
    main()
