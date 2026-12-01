"""M1.4AB: candidate repairs for two desktop Cinematic (/lab-v2) stone faces. Candidates only: production files are
read, never written.

Engineering's unpowered strip (m14h1/engineering-strip-off.png)
    At rest the overlay covers the lit tube and its glow with a smooth band (M1.4H.1 took it from the M1.3K darkened
    plate, where the strips had been painted over): around the tube a grain-free gradient, on the tube a flat grey
    band. M1.4AA's method (scripts/m14aa-strip-off.py, `repair`, approved for Creative Studio and Experience) is
    reused as it is: the overlay's alpha unchanged to the bit and its tone kept; the tube's footprint in the lit
    artwork darkened into a slot; elsewhere the station's own grain on the overlay's tone. One difference: Engineering's
    tube is in the face, not the platform's lowest edge, so its footprint is the lit luminance band alone (no
    `rows` limit). SLOT and ENG_DARKEN below.

Educational's front-centre face (m14f1/educational.png, m14h2/educational-body.png, m14h2/educational-strip-off.png)
    M1.3K removed the painted connection by filling a box (x 826-850, y 462-496) with flat tone, a grey channel down
    its middle (the groove, x 834-842) and, under the strip, a warm smear left from the line's glow; M1.4F.1 excluded
    that box from the lit plate, so the station shows it in both states, and the strip-off overlay has a hole there
    (and a bright cap at the strip, x 836-840, y 460-461). The candidate:
      flanks (x 826-833, 843-850, y 462-496)
          tone   per row, a straight blend across the box between the face just outside it on each side (12 px
                 means; rows smoothed lightly), in the state that layer shows
          grain  the approved lit plate's own pixels at the same place, divided by their local mean (a Gaussian over
                 the flanks and the face outside, not the groove): the masonry under the line's glow
                 new = tone * (lit / G(lit)) ** DETAIL, per channel
      groove   rows 471-496 unchanged; rows 462-470 (the lit residue under the strip) its own tone from rows 471-478,
               with its own fine detail
      layers   the station and body take the powered version (strip lit above, so the tone under it is the strip's
               glow); the overlay takes the resting version over the box's rows that its strip parts show (462-470:
               their clip polygons end at y 471) plus the cap. Below row 470 the overlay is never shown and the face
               beside the box is the same in both states (lit and darkened plates differ by under 10 levels there),
               so one version serves both.
    Nothing is painted, cloned or sharpened; the grain is the approved plate's own at each pixel.

Writes to docs/m1.4l/work/m14ab/candidates/ (ignored by Git): every candidate full frame and its crop at the rectangle
scene-crops.ts serves it from; and docs/m1.4l/desktop-scene-cleanup/results/scene-cleanup-candidates.json.

    python scripts/m14ab-scene-cleanup.py [--eng-darken 0.5] [--detail 0.9]

Adopted (owner's approval, 30 Nov 2026): engineering-d50, educational-k90 and hub-rings, byte for byte as reviewed, at
new paths (M1.4R: files under /scene/v2 are never replaced in place): public/scene/v2/m14ab/{educational,
educational-body, educational-strip-off, engineering-strip-off, hub-light}.png and crops m14i2/m14ab-*.png. The
originals this script reads stay where they were. Running it again reproduces the candidates in the work folder only.
"""

import argparse
import importlib.util
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("m14aa", ROOT / "scripts/m14aa-strip-off.py")
m14aa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m14aa)
rgba, gauss, ngauss, LUM = m14aa.rgba, m14aa.gauss, m14aa.ngauss, m14aa.LUM
# The adopted candidates are served from new paths (module docstring); their crops are those paths'.
MOVED = {f"/scene/v2/{a}": f"/scene/v2/m14ab/{a.split('/')[1]}" for a in ["m14f1/educational.png", "m14h2/educational-body.png", "m14h2/educational-strip-off.png", "m14h1/engineering-strip-off.png"]}
crop_rect = lambda url: m14aa.crop_rect(url, MOVED)

V2 = ROOT / "public/scene/v2"
SRC = ROOT / "docs/m1.3k/package/01-source"
OUT = ROOT / "docs/m1.4l/work/m14ab/candidates"
REPORT = ROOT / "docs/m1.4l/desktop-scene-cleanup/results/scene-cleanup-candidates.json"

# Engineering: the tube's footprint is lit luminance from lo to hi (its core reads 225-252, the glow beside it under 160).
ENG_SLOT = (160, 230)
SIGMA = 2.0

# Educational (scene px, inclusive).
BOX = dict(x0=826, x1=850, y0=462, y1=496)
GROOVE = (834, 842)
GROOVE_KEEP_FROM = 471  # the groove is kept as it is from this row down
OVERLAY_ROWS = (462, 470)  # the rows of the box the strip parts' clip polygons show
CAP = dict(x0=836, x1=840, y0=460, y1=461)
SIDE = 12  # px of face each side of the box that set the tone


def save(full, url, name, report):
    """Write a candidate full frame and its crop (at scene-crops.ts's rectangle)."""
    OUT.mkdir(parents=True, exist_ok=True)
    stem = Path(url).name
    sub = OUT / name
    sub.mkdir(parents=True, exist_ok=True)
    Image.fromarray(full).save(sub / stem, optimize=True)
    crop_url, (x, y, w, h) = crop_rect(url)
    a = full[..., 3]
    ys, xs = np.nonzero(a)
    assert xs.min() >= x and ys.min() >= y and xs.max() < x + w and ys.max() < y + h, f"{url}: pixels outside its crop"
    Image.fromarray(full[y : y + h, x : x + w]).save(sub / Path(crop_url).name, optimize=True)
    report.setdefault("files", {})[f"{name} {url}"] = dict(candidate=str((sub / stem).relative_to(ROOT)).replace("\\", "/"), crop=crop_url, crop_rect=[x, y, w, h], crop_candidate=str((sub / Path(crop_url).name).relative_to(ROOT)).replace("\\", "/"))


def diff_report(before, after, label):
    d = np.abs(after.astype(int) - before.astype(int)).max(2)
    ys, xs = np.nonzero(d)
    return {label: dict(changed_px=int(len(xs)), bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None)}


def hp(Y):
    return np.abs(Y - gauss(Y, 1.0))


# ---------------------------------------------------------------- Engineering
def engineering(darken, detail, rep):
    env = rgba(V2 / "environment/lab-background.png")[..., :3]
    st = rgba(V2 / "m14f1/engineering.png")
    I, A = st[..., :3], st[..., 3] / 255
    url = "/scene/v2/m14h1/engineering-strip-off.png"
    off = rgba(V2 / url.removeprefix("/scene/v2/"))
    O, a2 = off[..., :3], off[..., 3] / 255
    R = a2 > 0
    Cs = env * (1 - A[..., None]) + I * A[..., None]
    D = O * a2[..., None] + Cs * (1 - a2[..., None])
    solid = R & (A > 0.02)
    unlit = np.where(solid[..., None], (D - env * (1 - A[..., None])) / np.maximum(A, 0.02)[..., None], I)
    w = (R & (A > 0.5)).astype(np.float64)
    Y = I @ LUM
    lo, hi = ENG_SLOT
    t = np.clip((Y - lo) / (hi - lo), 0, 1)
    tube = t * t * (3 - 2 * t) * (A > 0.5) * R
    slot = unlit * (1 - darken * tube)[..., None]
    tone = ngauss(unlit, w, SIGMA)
    base = ngauss(I, w, SIGMA)
    grain = np.clip(tone * np.clip(I / np.maximum(base, 1.0), 0.2, 3.0) ** detail, 0, 255)
    new_unlit = np.where(R[..., None], tube[..., None] * slot + (1 - tube[..., None]) * grain, unlit)
    want = env * (1 - A[..., None]) + new_unlit * A[..., None]
    newO = np.where(R[..., None], (want - Cs * (1 - a2[..., None])) / np.maximum(a2, 1e-3)[..., None], 0)
    newO = np.clip(np.round(newO), 0, 255)
    full = np.dstack([np.where(R[..., None], newO, O), off[..., 3]]).astype(np.uint8)
    name = f"engineering-d{int(round(darken * 100))}"
    save(full, url, name, rep)
    after = newO * a2[..., None] + Cs * (1 - a2[..., None])
    S = R & (A > 0.5)
    r = dict(
        overlay=url, darken=darken, detail=detail, slot_luminance=list(ENG_SLOT), overlay_pixels=int(R.sum()),
        alpha_identical=bool((full[..., 3] == off[..., 3]).all()),
        pixels_changed_outside_alpha=int((np.abs(full[..., :3].astype(int) - off[..., :3].astype(int)).max(2)[~R] > 0).sum()),
        tube_pixels=int((tube > 0.5).sum()),
        fine_detail=dict(before=round(float(hp(D @ LUM)[S].mean()), 2), after=round(float(hp(after @ LUM)[S].mean()), 2), lit_artwork=round(float(hp(Y)[S].mean()), 2)),
        tube_luminance=dict(before=round(float((D @ LUM)[tube > 0.5].mean()), 1), after=round(float((after @ LUM)[tube > 0.5].mean()), 1)),
        halo_luminance=dict(before=round(float((D @ LUM)[S & (tube < 0.05)].mean()), 1), after=round(float((after @ LUM)[S & (tube < 0.05)].mean()), 1)),
    )
    rep.setdefault("engineering", {})[name] = r


# ---------------------------------------------------------------- Educational
def row_tone(img, rows):
    """Per row, a straight blend across the box between the face's mean colour just outside it on each side."""
    x0, x1 = BOX["x0"], BOX["x1"]
    left = img[:, x0 - SIDE : x0].mean(1)
    right = img[:, x1 + 1 : x1 + 1 + SIDE].mean(1)
    # light vertical smoothing (the means still carry the stone's texture), within the rows given
    y0, y1 = rows
    def sm(v):
        seg = v[y0 : y1 + 1]
        k = np.array([0.25, 0.5, 0.25])
        p = np.pad(seg, ((1, 1), (0, 0)), mode="edge")
        out = v.copy()
        out[y0 : y1 + 1] = k[0] * p[:-2] + k[1] * p[1:-1] + k[2] * p[2:]
        return out
    left, right = sm(left), sm(right)
    xs = np.arange(img.shape[1])
    f = np.clip((xs - (x0 - 0.5)) / (x1 + 1 - (x0 - 0.5)), 0, 1)[None, :, None]
    return left[:, None, :] * (1 - f) + right[:, None, :] * f


def educational(detail, rep):
    lit = np.asarray(Image.open(SRC / "lab-plate.png").convert("RGB")).astype(np.float64)
    H, W = lit.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    inbox = (xx >= BOX["x0"]) & (xx <= BOX["x1"]) & (yy >= BOX["y0"]) & (yy <= BOX["y1"])
    groove = inbox & (xx >= GROOVE[0]) & (xx <= GROOVE[1])
    flank = inbox & ~groove
    groove_top = groove & (yy < GROOVE_KEEP_FROM)
    near = (xx >= BOX["x0"] - SIDE) & (xx <= BOX["x1"] + SIDE) & (yy >= BOX["y0"] - 4) & (yy <= BOX["y1"])
    # grain of the approved lit plate: its pixels over their local mean (flanks and the face beside the box, not the groove)
    wgt = (near & ~groove).astype(np.float64)
    grain = np.clip(lit / np.maximum(ngauss(lit, wgt, SIGMA), 1.0), 0.5, 2.0) ** detail

    st_url, body_url, off_url = "/scene/v2/m14f1/educational.png", "/scene/v2/m14h2/educational-body.png", "/scene/v2/m14h2/educational-strip-off.png"
    st = rgba(V2 / st_url.removeprefix("/scene/v2/"))
    body = rgba(V2 / body_url.removeprefix("/scene/v2/"))
    off = rgba(V2 / off_url.removeprefix("/scene/v2/"))
    assert np.abs(st - body)[inbox].max() == 0, "station and body differ in the box"

    def groove_fill(img):
        """The groove's top (the lit residue under the strip): its own tone from rows 471-478, its own fine detail."""
        out = img.copy()
        ref = img[GROOVE_KEEP_FROM : GROOVE_KEEP_FROM + 8].mean(0)  # per column
        g = img[..., :3]
        det = np.clip(g / np.maximum(gauss(g, 1.0), 1.0), 0.8, 1.25)
        rows = range(BOX["y0"], GROOVE_KEEP_FROM)
        for y in rows:
            for x in range(GROOVE[0], GROOVE[1] + 1):
                out[y, x, :3] = ref[x, :3] * det[y, x]
        return out

    # resting (overlay): what shows at rest beside the box is the overlay over the station
    oa = off[..., 3:4] / 255
    shown_r = off[..., :3] * oa + st[..., :3] * (1 - oa)
    tone_r = row_tone(shown_r, OVERLAY_ROWS)
    ov_rows = inbox & (yy >= OVERLAY_ROWS[0]) & (yy <= OVERLAY_ROWS[1])
    rest_face = np.where(flank[..., None], tone_r * grain, st[..., :3])
    rest_face = groove_fill(np.dstack([rest_face, st[..., 3]]))[..., :3]
    # powered (station, body): the face beside the box in the powered state is the station itself
    shown_p = st[..., :3]
    tone_p = row_tone(shown_p, (BOX["y0"], BOX["y1"]))
    new_st = st.copy()
    new_st[..., :3] = np.where(flank[..., None], tone_p * grain, st[..., :3])
    # the groove's top: at rest as above; powered, it takes the strip's light as the face beside it does (the powered
    # tone over the resting one, per row), so it is not a dark notch under the lit strip
    gtop = groove_top[..., None]
    new_st[..., :3] = np.where(gtop, rest_face + np.maximum(tone_p - tone_r, 0), new_st[..., :3])
    new_off = off.copy()
    new_off[..., :3] = np.where(ov_rows[..., None], rest_face, new_off[..., :3])
    new_off[..., 3] = np.where(ov_rows, 255, new_off[..., 3])
    # the cap: the band's own tone, a straight blend between 3 px either side, per row
    for y in range(CAP["y0"], CAP["y1"] + 1):
        l = shown_r[y, CAP["x0"] - 3 : CAP["x0"]].mean(0)
        r = shown_r[y, CAP["x1"] + 1 : CAP["x1"] + 4].mean(0)
        for x in range(CAP["x0"], CAP["x1"] + 1):
            f = (x - CAP["x0"] + 1) / (CAP["x1"] - CAP["x0"] + 2)
            new_off[y, x, :3] = l * (1 - f) + r * f
            new_off[y, x, 3] = 255
    q = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8)
    new_st, new_off = q(new_st), q(new_off)
    new_body = body.copy()
    new_body[inbox] = new_st[inbox]
    new_body = q(new_body)
    name = f"educational-k{int(round(detail * 100))}"
    for full, url in ((new_st, st_url), (new_body, body_url), (new_off, off_url)):
        save(full, url, name, rep)
    lum = lambda a: a[..., :3].astype(np.float64) @ LUM
    outside_px = lambda a, b, m: int((np.abs(a.astype(int) - b.astype(int)).max(2)[~m] > 0).sum())
    cap = (xx >= CAP["x0"]) & (xx <= CAP["x1"]) & (yy >= CAP["y0"]) & (yy <= CAP["y1"])
    F = flank & (yy >= GROOVE_KEEP_FROM)
    beside = ((xx >= BOX["x0"] - SIDE) & (xx < BOX["x0"]) | (xx > BOX["x1"]) & (xx <= BOX["x1"] + SIDE)) & (yy >= GROOVE_KEEP_FROM) & (yy <= BOX["y1"])
    rep.setdefault("educational", {}).update({
        name: dict(
            detail=detail, box=BOX, groove_columns=list(GROOVE), groove_kept_from_row=GROOVE_KEEP_FROM, overlay_rows=list(OVERLAY_ROWS), cap=CAP,
            station_changed_outside_box=outside_px(new_st, st.astype(np.uint8), inbox),
            body_changed_outside_box=outside_px(new_body, body.astype(np.uint8), inbox),
            overlay_changed_outside=outside_px(new_off, off.astype(np.uint8), ov_rows | cap),
            groove_rows_471_496_identical=bool((new_st[groove & ~groove_top] == st.astype(np.uint8)[groove & ~groove_top]).all()),
            alpha_station_identical=bool((new_st[..., 3] == st[..., 3]).all()),
            fine_detail_flanks_471_496=dict(before=round(float(hp(lum(st))[F].mean()), 2), after=round(float(hp(lum(new_st))[F].mean()), 2), face_beside_box=round(float(hp(lum(st))[beside].mean()), 2)),
            mean_luminance_flanks_471_496=dict(before=round(float(lum(st)[F].mean()), 1), after=round(float(lum(new_st)[F].mean()), 1), face_beside_box=round(float(lum(st)[beside].mean()), 1)),
            **diff_report(st.astype(np.uint8)[..., :3], new_st[..., :3], "station"),
            **diff_report((off.astype(np.uint8)[..., :3] * (off[..., 3:4] > 0)), new_off[..., :3] * (new_off[..., 3:4] > 0), "overlay"),
        )
    })


# ---------------------------------------------------------------- the hub's rings (optional)
HUB_HOLE = dict(x0=835, x1=842, y0=526, y1=544)


def hub_rings(rep):
    """
    m14e/hub-light.png (the hub's glass rings and glow, added light) has a hole where M1.4E cut the approved plate's
    painted connection out of it: x 835-842, rows 526-544 (rows 533-544 exactly 0; the inner ring's core rows 533-534
    lose 40-60 levels on screen). The connection now runs on under the glass through it, so the ring reads as broken
    where the line crosses it. Candidate: each row of the hole a straight blend (premultiplied) between the light just
    outside it (x 834 and 843), kept wherever the layer already has more. Nothing else of the hub changes.
    """
    url = "/scene/v2/m14e/hub-light.png"
    hl = rgba(V2 / url.removeprefix("/scene/v2/"))
    pm = hl[..., :3] * hl[..., 3:4] / 255
    new = pm.copy()
    a = hl[..., 3].copy()
    for y in range(HUB_HOLE["y0"], HUB_HOLE["y1"] + 1):
        l, r = pm[y, HUB_HOLE["x0"] - 1], pm[y, HUB_HOLE["x1"] + 1]
        la, ra = hl[y, HUB_HOLE["x0"] - 1, 3], hl[y, HUB_HOLE["x1"] + 1, 3]
        n = HUB_HOLE["x1"] - HUB_HOLE["x0"] + 2
        for x in range(HUB_HOLE["x0"], HUB_HOLE["x1"] + 1):
            f = (x - HUB_HOLE["x0"] + 1) / n
            v = l * (1 - f) + r * f
            if v.max() > new[y, x].max():
                new[y, x] = v
                a[y, x] = max(a[y, x], la * (1 - f) + ra * f)
    rgb = np.where(a[..., None] > 0, new * 255 / np.maximum(a, 1)[..., None], 0)
    full = np.dstack([np.clip(np.round(rgb), 0, 255), np.clip(np.round(a), 0, 255)]).astype(np.uint8)
    sub = OUT / "hub-rings"
    sub.mkdir(parents=True, exist_ok=True)
    Image.fromarray(full).save(sub / "hub-light.png", optimize=True)
    d = np.abs(full.astype(int) - hl.astype(np.uint8).astype(int)).max(2)
    ys, xs = np.nonzero(d)
    rep["hub_rings"] = dict(layer=url, hole=HUB_HOLE, candidate=str((sub / "hub-light.png").relative_to(ROOT)).replace("\\", "/"),
                            changed_px=int(len(xs)), bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None,
                            note="m14e/hub-light.png is served whole (no m14i2 crop)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--eng-darken", type=float, nargs="*", default=[0.35, 0.5, 0.65])
    ap.add_argument("--detail", type=float, nargs="*", default=[0.9])
    args = ap.parse_args()
    rep = {}
    for d in args.eng_darken:
        engineering(d, 0.9, rep)
    for k in args.detail:
        educational(k, rep)
    hub_rings(rep)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(rep, indent=1) + "\n", encoding="utf8")
    print(json.dumps({k: v for k, v in rep.items() if k != "files"}, indent=1))


if __name__ == "__main__":
    main()
