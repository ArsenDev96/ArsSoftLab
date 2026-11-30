"""M1.4AC: candidate unpowered-strip overlays for Engineering and Experience (desktop Cinematic, /lab-v2). Candidates
only: production files are read, never written. Report: docs/m1.4l/STONE-PLATFORM-FINAL-REFINEMENT.md.

Both repairs replace an approved overlay of the earlier milestones, and keep what it decides: where it covers (its alpha)
and its unpowered tone. Their inputs are the overlays as M1.4H.1 / M1.4H.4 made them (m14h1/, m14h4/), as M1.4AA and
M1.4AB's were.

What was wrong with the current overlays (M1.4AB's m14ab/engineering-strip-off.png, M1.4AA's m14aa/experience-strip-off.png)
  slot     the tube's footprint was the old band's flat tone times (1 - darken). That band was already about 20 % darker
           and greyer than the stone, and nothing of the stone's grain was carried into it, so the slot read as a flat,
           near-black bar (Engineering 0.50: 45 % of the stone around it; Experience 0.45 along the platform's lowest rows,
           i.e. drawn as the silhouette's own outline).
  grain    the grain was the lit artwork over its 2-D local mean, normalised over the overlay's pixels only. Next to the
           tube, and at the overlay's top and bottom edges, that mean is one-sided (the glow rises towards the tube), so
           the rows beside the tube and the overlay's own rim came out darker: a faint dark halo and a faint box.

The candidate (per channel, over the overlay's own solid pixels; `tube` the lit tube's footprint as before):
  tone     the approved unlit tone at low frequency, the tube left out of the average (the old band's grey does not
           bleed into the stone beside it)
  grain    the lit artwork over its local mean along the strip (a 1-D Gaussian along the row; for Experience, along the
           platform's curved lowest edge, over the station's opaque pixels
           outside the tube, inside and outside the overlay): the glow, which varies across the strip, is not taken for
           texture, and the mean is never one-sided at the overlay's edge. In the tube's own rows, where the lit artwork
           is the LED, the stone's grain of the rows beside it, mirrored about the tube's edge (same column, 1-6 px away)
  slot     tone * grain * (1 - darken * tube): `darken` is now relative to the stone around the slot, and the slot
           carries the stone's grain, so its edge is textured, not ruled

Experience only, optional (`--edge`): M1.4AA's slot lies on the platform's lowest rows, right where the station's lit
LED is its outermost pixel row. The scene is resampled at runtime (a 0.5 px vertical offset at 1672 x 941, any scaling
elsewhere), so the station's and the overlay's antialiased bottom edges each cover part of the floor's first row, and
about a quarter of the lit LED shows through below the overlay: a light 1 px rim under the dark slot. `--edge` lets the
overlay cover the station's partial bottom row completely, and the one floor row below it under the LED, with exactly
what is drawn there at rest (the overlay colour equals the background), so the lit row can't leak. Alpha changes there
only.

Writes docs/m1.4l/work/m14ac/candidates/<name>/ (ignored by Git): each full frame and its crop as scripts/m14i2-crop.py
makes it (the alpha's bounding box widened by 2 px); and docs/m1.4l/stone-platform-refinement/results/candidates.json.

Adopted (owner's approval, 30 Nov 2026): candidate D, engineering-r28 and experience-r18-edge, installed byte for byte at
public/scene/v2/m14ac/{engineering,experience}-strip-off.png with crops m14i2/m14ac-*.png (m14i2-crop.py). The
overlays they replace stay at m14ab/ and m14aa/. Running this again reproduces them in the work folder only.

    python scripts/m14ac-stone-refine.py
"""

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

V2 = ROOT / "public/scene/v2"
OUT = ROOT / "docs/m1.4l/work/m14ac/candidates"
REPORT = ROOT / "docs/m1.4l/stone-platform-refinement/results/candidates.json"
GUARD = 2  # as scripts/m14i2-crop.py

STATIONS = {
    # src: the approved overlay this replaces (served now) and its original (the input); slot: lit luminance lo-hi;
    # bottom: the tube is the platform's lowest edge, within that many rows of the lowest opaque pixel (None: anywhere);
    # detail: the grain's exponent, so that its fine detail matches the stone's beside the overlay at rest (Engineering
    # 3.2; Experience 5.0: its lip catches the LED at a grazing angle, so the lit artwork's relief is stronger there)
    "engineering": dict(station="m14f1/engineering.png", orig="m14h1/engineering-strip-off.png", now="m14ab/engineering-strip-off.png", slot=(160, 230), bottom=None, detail=1.0),
    "experience": dict(station="m14f/experience.png", orig="m14h4/experience-strip-off.png", now="m14aa/experience-strip-off.png", slot=(165, 235), bottom=6, detail=0.8),
}
CANDIDATES = [
    ("engineering", 0.20, False),
    ("engineering", 0.28, False),
    ("engineering", 0.35, False),
    ("experience", 0.10, False),
    ("experience", 0.18, False),
    ("experience", 0.25, False),
    ("experience", 0.18, True),
]
SIGMA_TONE = 3.0
BAND_PAD = 3
SIGMA_GRAIN = 3.0
RANK = 3
SLOT_SOFT = 0.5  # px: the slot's edge, a Gaussian of the lit tube's footprint
MIRROR_MAX = 6


def crop_rect(full):
    """The crop scripts/m14i2-crop.py makes of a full frame: its alpha's bounding box widened by GUARD px."""
    ys, xs = np.nonzero(full[..., 3])
    H, W = full.shape[:2]
    x0, y0 = max(int(xs.min()) - GUARD, 0), max(int(ys.min()) - GUARD, 0)
    x1, y1 = min(int(xs.max()) + 1 + GUARD, W), min(int(ys.max()) + 1 + GUARD, H)
    return x0, y0, x1 - x0, y1 - y0


def gauss_x(a, s):
    r = int(3 * s + 0.5)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    pad = [(0, 0)] * a.ndim
    pad[1] = (r, r)
    p = np.pad(a, pad, mode="edge")
    return sum(k[i] * p[:, i : i + a.shape[1]] for i in range(2 * r + 1))


def ngauss_x(x, w, s):
    num = gauss_x(x * w[..., None], s)
    den = gauss_x(w, s)[..., None]
    return np.where(den > 1e-6, num / np.maximum(den, 1e-6), x)


def ngauss_along(x, w, s, shift):
    """ngauss_x along lines that follow the platform's edge: column c's rows are moved up by shift[c] first."""
    roll = lambda a, sgn: np.stack([np.roll(a[:, c], sgn * shift[c], 0) for c in range(a.shape[1])], 1)
    if not shift.any():
        return ngauss_x(x, w, s)
    return roll(ngauss_x(roll(x, -1), roll(w, -1), s), 1)


def edge_shift(A, along_bottom):
    """Per column, how far the platform's lowest opaque row lies below its mean (0 everywhere for a straight strip)."""
    if not along_bottom:
        return np.zeros(A.shape[1], int)
    solid = A > 0.5
    has = solid.any(0)
    bottom = A.shape[0] - 1 - np.argmax(solid[::-1], 0)
    ref = int(round(bottom[has].mean()))
    return np.where(has, bottom - ref, 0).astype(int)


def lowrank_grain(I, A, R, shift, detail, rank=RANK, pad=4, iters=12):
    """The lit artwork's texture with the strip's light taken out, as a ratio per pixel (luminance).

    The LED and its glow are a line of light along the strip: in coordinates where the strip is a row (`shift`), they are
    close to separable (a profile across the strip times an extent along it, ends included). A rank-`rank` fit of the log
    luminance over the overlay's box takes them out, together with the stone's broad shading; what is left is the
    stone's own texture. Its band-pass (minus its own normalised Gaussian, SIGMA_GRAIN) is the grain: no halo beside the
    tube and no one-sided mean at the overlay's edge, because the light is gone before anything is averaged."""
    roll = lambda a, sgn: np.stack([np.roll(a[:, c], sgn * shift[c], 0) for c in range(a.shape[1])], 1)
    Y = np.log(np.maximum(I @ LUM, 1.0))
    Ys, valid, Rs = roll(Y, -1), roll(A > 0.5, -1), roll(R, -1)
    ys, xs = np.nonzero(Rs)
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad + 1, max(xs.min() - pad, 0), xs.max() + pad + 1
    M, V = Ys[y0:y1, x0:x1].copy(), valid[y0:y1, x0:x1]
    fill = np.where(V, M, M[V].mean())
    for _ in range(iters):
        U, S, Vt = np.linalg.svd(fill, full_matrices=False)
        L = (U[:, :rank] * S[:rank]) @ Vt[:rank]
        fill = np.where(V, M, L)
    res = np.zeros_like(Ys)
    res[y0:y1, x0:x1] = np.where(V, M - L, 0.0)
    w = np.zeros_like(Ys)
    w[y0:y1, x0:x1] = V
    band = res - ngauss(res[..., None], w, SIGMA_GRAIN)[..., 0]
    g = np.exp(np.clip(band, -0.7, 0.7)) ** detail
    return roll(np.where(w > 0, g, 1.0), 1)


def tube_mask(I, A, R, lo, hi, bottom_rows):
    Y = I @ LUM
    t = np.clip((Y - lo) / (hi - lo), 0, 1)
    solid = A > 0.5
    m = t * t * (3 - 2 * t) * solid * R
    if bottom_rows:
        yy = np.arange(A.shape[0])[:, None]
        bottom = np.where(solid.any(0), A.shape[0] - 1 - np.argmax(solid[::-1], 0), -999)
        m = m * np.clip((bottom_rows + 1 - (bottom[None, :] - yy)) / 2, 0, 1)
    return m


def mirror_grain(grain, tube, bottom_edge):
    """In each column's tube rows, the grain of the stone rows beside them, mirrored about the tube's edge."""
    out = grain.copy()
    band = tube > 0.02
    H = grain.shape[0]
    for x in np.nonzero(band.any(0))[0]:
        ys = np.nonzero(band[:, x])[0]
        # contiguous runs
        runs = np.split(ys, np.nonzero(np.diff(ys) > 1)[0] + 1)
        for run in runs:
            t0, t1 = run[0], run[-1]
            for y in run:
                k_up = y - t0  # 0 at the top edge
                k_dn = t1 - y
                if bottom_edge or k_up <= k_dn:
                    src = t0 - 1 - min(k_up, MIRROR_MAX - 1)
                else:
                    src = t1 + 1 + min(k_dn, MIRROR_MAX - 1)
                if 0 <= src < H and not band[src, x]:
                    out[y, x] = grain[src, x]
                else:
                    out[y, x] = 1.0
    return out


def hp(Y):
    return Y - gauss(Y, 1.0)


def build(name, darken, edge, rep):
    f = STATIONS[name]
    env = rgba(V2 / "environment/lab-background.png")[..., :3]
    st = rgba(V2 / f["station"])
    I, A = st[..., :3], st[..., 3] / 255
    off = rgba(V2 / f["orig"])
    O, a2 = off[..., :3], off[..., 3] / 255
    now = rgba(V2 / f["now"])
    assert (now[..., 3] == off[..., 3]).all(), "the served overlay's alpha is the original's"
    R = a2 > 0
    Cs = env * (1 - A[..., None]) + I * A[..., None]
    D = O * a2[..., None] + Cs * (1 - a2[..., None])  # the original overlay at rest
    solid = R & (A > 0.02)
    unlit = np.where(solid[..., None], (D - env * (1 - A[..., None])) / np.maximum(A, 0.02)[..., None], I)
    lo, hi = f["slot"]
    tube = tube_mask(I, A, R, lo, hi, f["bottom"])
    # The approved tone as it is (it is already smooth), except around the tube: there the old band painted a grey bar
    # with a lighter rim and a darker valley beside it (1-3 px). Over the tube and BAND_PAD px around it (soft-edged),
    # the stone's tone from beyond, interpolated across.
    band = tube > 0.05
    zone = band.copy()
    for dy in range(-BAND_PAD, BAND_PAD + 1):
        for dx in (-1, 0, 1):
            zone |= np.roll(np.roll(band, dy, 0), dx, 1)
    w = (R & (A > 0.5) & ~zone).astype(np.float64)
    fill = ngauss(unlit, w, SIGMA_TONE)
    k = (np.clip(gauss(zone.astype(np.float64), 1.0) * 1.5, 0, 1) * R)[..., None]
    tone = unlit * (1 - k) + fill * k
    slot = np.clip(gauss(tube, SLOT_SOFT) * 1.25, 0, 1) * R
    ws = ((A > 0.5) & (tube < 0.05)).astype(np.float64)
    # the row's mean along the strip (Experience's strip follows its curved lowest edge, so its rows are those)
    shift = edge_shift(A, bool(f["bottom"]))
    grain = mirror_grain(lowrank_grain(I, A, R, shift, f["detail"]), tube, bool(f["bottom"]))
    new_unlit = np.clip(tone * (grain * (1 - darken * slot))[..., None], 0, 255)
    new_unlit = np.where(R[..., None], new_unlit, unlit)
    want = env * (1 - A[..., None]) + new_unlit * A[..., None]
    alpha = off[..., 3].copy()
    if edge:
        # cover the station's partial bottom row whole, and the floor row under the lit LED (overlay colour = what is
        # drawn there at rest: the background through the station's coverage)
        solid_px = A > 0
        H = A.shape[0]
        Y = I @ LUM
        for x in np.nonzero(R.any(0))[0]:
            ys = np.nonzero(solid_px[:, x])[0]
            if not len(ys):
                continue
            b = ys.max()
            if not R[b, x]:
                continue
            lit_edge = max(Y[b, x] * A[b, x], Y[b - 1, x] * A[b - 1, x])
            if lit_edge < 60:
                continue
            alpha[b, x] = 255
            if b + 1 < H and A[b + 1, x] == 0 and alpha[b + 1, x] == 0:
                alpha[b + 1, x] = 255
    a3 = alpha / 255
    R3 = a3 > 0
    newO = np.where(R3[..., None], (want - Cs * (1 - a3[..., None])) / np.maximum(a3, 1e-3)[..., None], 0)
    newO = np.clip(np.round(newO), 0, 255)
    rgb = np.where(R3[..., None], newO, O)
    full = np.dstack([rgb, alpha]).astype(np.uint8)
    tag = f"{name}-r{int(round(darken * 100)):02d}" + ("-edge" if edge else "")
    sub = OUT / tag
    sub.mkdir(parents=True, exist_ok=True)
    Image.fromarray(full).save(sub / f"{name}-strip-off.png", optimize=True)
    x, y, cw, ch = crop_rect(full)
    Image.fromarray(full[y : y + ch, x : x + cw]).save(sub / f"m14ac-{name}-strip-off.png", optimize=True)

    # measures, at rest, in file space (no runtime resampling)
    shown = lambda O_, a_: O_ * a_[..., None] + Cs * (1 - a_[..., None])
    after = shown(newO, a3)
    cur = shown(now[..., :3], a2)
    Lm = lambda im: im @ LUM
    S = R & (A > 0.5)
    tb = tube > 0.5
    ring = np.zeros_like(tb)
    for dy in range(-5, 6):
        ring |= np.roll(tb, dy, 0)
    ring &= S & (tube < 0.05)
    ring_near = np.zeros_like(tb)
    for dy in (-2, -1, 1, 2):
        ring_near |= np.roll(tb, dy, 0)
    ring_near &= S & (tube < 0.05)
    outside = np.zeros_like(R)
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            outside |= np.roll(np.roll(R, dy, 0), dx, 1)
    outside &= ~R & (A > 0.98)
    edge_px = (S & ~np.roll(R, 1, 0) & np.roll(A > 0.98, 1, 0)) | (S & ~np.roll(R, -1, 0) & np.roll(A > 0.98, -1, 0))
    def step(img):  # mean |difference| across the overlay's top and bottom edges, against the rows just inside
        Y = Lm(img)
        top = S & ~np.roll(R, 1, 0) & np.roll(A > 0.98, 1, 0)
        bot = S & ~np.roll(R, -1, 0) & np.roll(A > 0.98, -1, 0)
        across = np.concatenate([np.abs(Y - np.roll(Y, 1, 0))[top], np.abs(Y - np.roll(Y, -1, 0))[bot]])
        inside = np.concatenate([np.abs(np.roll(Y, -1, 0) - np.roll(Y, -2, 0))[top], np.abs(np.roll(Y, 1, 0) - np.roll(Y, 2, 0))[bot]])
        return round(float(across.mean()), 2), round(float(inside.mean()), 2)
    texture = lambda img, m: round(float(np.abs(hp(Lm(img)))[m].mean()), 2)
    rel = lambda img: round(float(Lm(img)[tb].mean() / Lm(img)[ring].mean()), 3)
    rel_near = lambda img: round(float(Lm(img)[ring_near].mean() / Lm(img)[ring].mean()), 3)
    orig_off = off.astype(np.uint8)
    rep[tag] = dict(
        station=name,
        darken=darken,
        detail=f["detail"],
        edge=edge,
        input_overlay="/scene/v2/" + f["orig"],
        replaces="/scene/v2/" + f["now"],
        candidate=str((sub / f"{name}-strip-off.png").relative_to(ROOT)).replace("\\", "/"),
        crop_candidate=str((sub / f"m14ac-{name}-strip-off.png").relative_to(ROOT)).replace("\\", "/"),
        crop_rect=[x, y, cw, ch],
        overlay_pixels=int(R.sum()),
        alpha_identical=bool((alpha == off[..., 3]).all()),
        alpha_changed_px=int((alpha != off[..., 3]).sum()),
        rgb_changed_outside_alpha=int((np.abs(full[..., :3].astype(int) - orig_off[..., :3].astype(int)).max(2)[~R3] > 0).sum()),
        tube_px=int(tb.sum()),
        slot_relative_luminance=dict(original=rel(D), current=rel(cur), candidate=rel(after)),
        rows_beside_slot_relative=dict(original=rel_near(D), current=rel_near(cur), candidate=rel_near(after)),
        slot_luminance=dict(original=round(float(Lm(D)[tb].mean()), 1), current=round(float(Lm(cur)[tb].mean()), 1), candidate=round(float(Lm(after)[tb].mean()), 1)),
        fine_detail_overlay_excl_slot=dict(original=texture(D, S & (tube < 0.05)), current=texture(cur, S & (tube < 0.05)), candidate=texture(after, S & (tube < 0.05)), stone_outside=texture(Cs, outside)),
        fine_detail_slot=dict(original=texture(D, tb), current=texture(cur, tb), candidate=texture(after, tb)),
        edge_step_across_vs_inside=dict(original=step(D), current=step(cur), candidate=step(after)),
        mean_luminance_overlay=dict(original=round(float(Lm(D)[R].mean()), 1), current=round(float(Lm(cur)[R].mean()), 1), candidate=round(float(Lm(after)[R].mean()), 1)),
        changed_vs_current_px=int((np.abs(after - cur).max(2) > 0.5).sum()),
    )


def main():
    rep = {}
    for name, d, edge in CANDIDATES:
        build(name, d, edge, rep)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(rep, indent=1) + "\n", encoding="utf8")
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
