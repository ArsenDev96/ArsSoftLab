// M2.3.5 / M2.3.6 / M2.3.7 (Lab V3, /lab-v3 only): the hub's glass rings in front of the energy, with depth, over the whole
// visible hoops (M2.3.6: the arcs and their lower sections across the platform's glass top; see LOWER).
//
//   node scripts/v3-hub-ring-front.mjs --candidate a [--install] [--preview] [--upper-only]
//
// Installs to public/scene/v3/m237/ (night.ts uses candidate a, the owner's choice; b was M2.3.5's other candidate).
//
// M2.3.4 strengthened the rings' own light in the plate, under the energy. That was not enough: Educational's golden
// line still competes with the thin arcs. This makes, per candidate, two V3 assets from V2's hub light (read only):
//   1. the rings' front light (hub-rings-front-<c>.webp): an additive layer (plus-lighter) drawn ABOVE the energy, so
//      the rings and their glow are in front of the connections. Three parts, all from the rings' own light L (the hub
//      light's premultiplied luma on ring pixels, as M2.3.3's mask reads them, with M2.3.4's seam fill at the top of
//      the arcs, where V2's rings are dimmer just where Educational's line crosses them):
//        - core: the ring pixels' own light times CORE (its colour mixed NEUTRAL toward grey: silver-white)
//        - edge: a narrow luminous edge, EDGE.r0 px fully and fading out by EDGE.r1 px from the ring pixels, lit by the
//          nearest ring light times EDGE.k: the rings read slightly thicker; the geometry and curvature are the rings'
//        - glow: the ring light blurred (Gaussian, GLOW.sigma px) times GLOW.k, more (GLOW.cross) around Educational's
//          crossing; outside the A (radius >= GLOW.rMin of the dome) and above the rim only
//      the feet (the rings' last rows, where Engineering's and Playground's lines meet them) get FEET more, ramped in.
//      Each channel is held under CEIL in the brightest state (no pure white): the plate's per-pixel, per-channel maximum
//      (captures of /lab-v3 without the energy at rest and with each station powered, and with only the A's flash through
//      every station's connection), plus the
//      energy's light that its mask leaves there (the spark taken at its brightest anywhere up Educational's column)
//   2. the energy's ring mask (hub-rings-occlusion-<c>.webp; replaces M2.3.3's): M2.3.3's, widened by the edge, so the
//      energy is removed under the thickened rings and the line passes cleanly behind both. The glow is not cut out:
//      it lies over the line, as light in front of it
// Without --install it writes previews to GEN (docs/m2.3/work/ring-junction/gen/); --preview also simulates the result on the
// rest and Educational-powered captures.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const SRC = "public/scene/v2/m14ab/hub-light.png";
const HUB = "public/scene/v2/m14e/hub.png";
const OUT_DIR = "public/scene/v3/m237";
const GEN = "docs/m2.3/work/ring-junction/gen";

/** The outer ring's ellipse, as night.ts DOME (fitted in M2.3.3; its scripts are retired, superseded by this one). */
const DOME = { cx: 839.5, cy: 570, rx: 60.5, ry: 43 };
const BAND = { in0: 0.8, in1: 0.84, out0: 1.045, out1: 1.07 };
const FLOOR = 564;
const LO = 30, HI = 56;
/** The seam (M2.3.4): each ring's peak filled toward SEAM_PEAK at x 824-856, at most SEAM_MAX times. */
const SEAM = { x0: 824, x1: 856 }, SEAM_RAMP = 6, SEAM_PEAK = 110, SEAM_MAX = 2, RING_SPLIT = 0.95;
/** Educational's crossing, for the glow: x range and ramp. */
const CROSS = { x0: 814, x1: 866, ramp: 12 };
const FEET_Y0 = 548, FEET_Y1 = 558;
/**
 * M2.3.6: the rings' lower sections. Below the hub's rim the two hoops go on down across the platform's glass top, as
 * four faint lines in V2's hub.png (two a side, curving in): the outer ones visible to about y 622, past the
 * platform's orange ring, the inner ones to about y 611; then the stone edge hides them (no closed circle is drawn).
 * Each is traced in hub.png (read only) from its foot at the rim (x), row by row, to its end, and fitted with a
 * smooth curve; drawn LOWER.width wide (the arcs' width), faded in at the rim and out over LOWER.fade px at its end.
 * Their light: the arcs' own typical light (the median over their full pixels) times LOWER.level, the inner lines
 * LOWER.inner of it, dimming by LOWER.persp toward the end (further down, seen through the glass); the line V2
 * already draws there is counted. They overlap the arcs' feet by a few rows at the rim, so the hoops run on unbroken.
 * Where the platform's own light is bright (its orange ring) they give way (LOWER.giveWay, plate luma).
 */
/*
 * M2.3.7: each hoop side is ONE path, arc and lower line together. Its centre is read per row: above the rim from the
 * arc in V2's hub light (seeded at `arc`, y 536-559), below it from the line in hub.png (seeded at `low`, y 566 to
 * end - 2). The rim rows (LOWER.rim) are left out: there V2 has a small foot glint about 2.5 px off the hoop and the rim's
 * own highlight. A Whittaker smoother (3rd differences, LOWER.lambda) fits all rows and bridges the rim, so the
 * position, tangent and curvature run on unbroken. The fit is within about 0.1 px of V2's art on both sides.
 * The arcs' own light hands over to the path over LOWER.hand rows; both lie on the same centre there, so nothing is
 * doubled. The path's light eases from the arc's light at the handover (measured along the path) to the lower
 * sections' level by LOWER.ease.
 */
const LOWER = {
  lines: [{ arc: 789.2, low: 777.4, end: 623, inner: false }, { arc: 796.8, low: 783.6, end: 611, inner: true }, { arc: 880.4, low: 893.5, end: 611, inner: true }, { arc: 888.5, low: 900.5, end: 623, inner: false }],
  top: 536, rim: [560, 565], lambda: 30, hand: [550, 558], ease: 574,
  y0: 565, width: 0.4, soft: 1.1, fade: 7, level: 1.1, inner: 0.85, persp: 0.3, giveWay: [175, 205],
  /** The short struts joining each side's two lines (hub.png, y about 589.5), at STRUT of the lines' light. */
  struts: [{ y: 589.6, a: 0, b: 1 }, { y: 589.8, a: 2, b: 3 }], strut: 0.8,
  /** Their colour: a touch cooler than the arcs' silver, against the platform's amber below them. */
  tint: [0.97, 0.99, 1.04],
};
/** The layer's box in scene px: the rings (x 772-904, y 527-622) and room for the glow. */
export const CROP = { x: 760, y: 508, w: 160, h: 124 };
/**
 * Headroom: plate = /lab-v3 without the energy and without M2.3.4's highlight (energy and highlight hidden); full =
 * M2.3.3's captures (the plate and the energy, no highlight). Rest and the five powered states, plus every frame of
 * M2.3.3's sequences for full.
 */
const PLATE_DIR = "docs/m2.3/work/ring-depth/plate";
const FULL_DIR = "docs/m2.3/work/connection-depth/after";
const STATES = ["rest", ...["engineering", "educational", "playground", "creative", "experience"].map((id) => `powered-${id}`)];

const CANDIDATES = {
  /** A: noticeably stronger, refined glass. */
  a: { CORE: 0.75, NEUTRAL: 0.5, EDGE: { r0: 0.55, r1: 1.5, k: 0.5 }, GLOW: { sigma: 1.8, k: 0.55, cross: 0.6, rMin: 0.74 }, FEET: 0, CEIL: 242 },
  /** B: more dramatic luminous glass. */
  b: { CORE: 0.95, NEUTRAL: 0.6, EDGE: { r0: 0.85, r1: 2.0, k: 0.56 }, GLOW: { sigma: 2.6, k: 0.9, cross: 0.8, rMin: 0.72 }, FEET: 1.1, CEIL: 250 },
};

const args = process.argv.slice(2);
/** --upper-only: M2.3.5's arcs alone (and its feet), for comparison. */
const UPPER_ONLY = args.includes("--upper-only");
if (UPPER_ONLY) CANDIDATES.a.FEET = 0.8;
const ID = args.includes("--candidate") ? args[args.indexOf("--candidate") + 1] : null;
if (!CANDIDATES[ID]) throw new Error("--candidate a|b");
const { CORE, NEUTRAL, EDGE, GLOW, FEET, CEIL } = CANDIDATES[ID];

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const window_ = (a, b, ramp, x) => smooth(a, a + ramp, x) * (1 - smooth(b - ramp, b, x));
const radius = (x, y) => Math.hypot((x + 0.5 - DOME.cx) / DOME.rx, (y + 0.5 - DOME.cy) / DOME.ry);

const { data, info } = await sharp(SRC).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const { w: CW, h: CH } = CROP;
const N = CW * CH;
const at = (x, y) => (y - CROP.y) * CW + (x - CROP.x);

// The rings: coverage (0..1), their light (premultiplied luma) and colour, per crop pixel.
const cov = new Float32Array(N), lum = new Float32Array(N), col = Array.from({ length: N }, () => [0, 0, 0]);
for (let y = CROP.y; y < Math.min(FLOOR, CROP.y + CH); y++)
  for (let x = CROP.x; x < CROP.x + CW; x++) {
    const r = radius(x, y);
    const gate = smooth(BAND.in0, BAND.in1, r) * (1 - smooth(BAND.out0, BAND.out1, r));
    if (!gate) continue;
    const i = (y * W + x) * 4, a = data[i + 3] / 255;
    const c = [data[i] * a, data[i + 1] * a, data[i + 2] * a];
    const v = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const w = gate * smooth(LO, HI, v);
    if (w <= 0) continue;
    const q = at(x, y);
    cov[q] = w; lum[q] = v; col[q] = c;
  }
// The seam fill (M2.3.4): each ring's peak per column within the seam.
const ringPeak = [new Map(), new Map()];
for (let x = SEAM.x0; x <= SEAM.x1; x++)
  for (let y = CROP.y; y < FLOOR; y++) {
    const q = at(x, y);
    if (!cov[q]) continue;
    const k = radius(x, y) > RING_SPLIT ? 0 : 1;
    ringPeak[k].set(x, Math.max(ringPeak[k].get(x) ?? 0, lum[q]));
  }
const seamFill = (x, y) => {
  const p = ringPeak[radius(x, y) > RING_SPLIT ? 0 : 1].get(x);
  if (!p) return 0;
  return Math.min(SEAM_MAX - 1, Math.max(0, SEAM_PEAK / p - 1)) * window_(SEAM.x0, SEAM.x1, SEAM_RAMP, x);
};
const feet = (y) => 1 + FEET * smooth(FEET_Y0, FEET_Y1, y);
/** The rings' effective light: coverage x light, the seam filled, the feet strengthened. */
const L = new Float32Array(N);
for (let y = CROP.y; y < CROP.y + CH; y++)
  for (let x = CROP.x; x < CROP.x + CW; x++) { const q = at(x, y); if (cov[q]) L[q] = cov[q] * lum[q] * (1 + seamFill(x, y)) * feet(y); }

// M2.3.6 / M2.3.7: the lower sections (see LOWER): each hoop side one smooth path, arc and lower line together.
const hub = (await sharp(HUB).raw().toBuffer({ resolveWithObject: true })).data;
const lumIn = (d) => (x, y) => { const i = (y * W + x) * 4, a = d[i + 3] / 255; return a * (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); };
const hubLum = lumIn(hub), lightLum = lumIn(data);
const ridge = (x, y) => hubLum(x, y) - Math.max((hubLum(x - 3, y) + hubLum(x - 2, y)) / 2, (hubLum(x + 2, y) + hubLum(x + 3, y)) / 2);
/** The strongest value of f within r px of x in row y, and its sub-pixel centre. */
const peakNear = (f, y, x, r) => {
  let best = -1e9, bx = Math.round(x - 0.5);
  for (let dx = -r; dx <= r; dx++) { const xx = Math.round(x - 0.5) + dx, v = f(xx, y); if (v > best) { best = v; bx = xx; } }
  const a = f(bx - 1, y), b = f(bx, y), c = f(bx + 1, y), d = a - 2 * b + c;
  return [bx + 0.5 + (d < 0 ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * d))) : 0), best];
};
/** Whittaker smoother: per row y0..y1, minimise sum w (x - z)^2 + lambda sum (3rd difference of x)^2. */
const whittaker = (pts, y0, y1, lambda) => {
  const n = y1 - y0 + 1, A = Array.from({ length: n }, () => new Float64Array(n)), b = new Float64Array(n);
  for (const [y, z, w] of pts) { A[y - y0][y - y0] += w; b[y - y0] += w * z; }
  const d3 = [-1, 3, -3, 1];
  for (let i = 0; i + 3 < n; i++) for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) A[i + p][i + q] += lambda * d3[p] * d3[q];
  for (let i = 0; i < n; i++) {
    let m = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let k = i + 1; k < n; k++) { const r = A[k][i] / A[i][i]; if (!r) continue; for (let j = i; j < n; j++) A[k][j] -= r * A[i][j]; b[k] -= r * b[i]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let a = b[i]; for (let j = i + 1; j < n; j++) a -= A[i][j] * x[j]; x[i] = a / A[i][i]; }
  return x;
};
const fits = LOWER.lines.map((ln) => {
  const pts = [];
  // the arc, in the hub light: down from the seed to the rim, and up from it
  let x = ln.arc; for (let y = 548; y < LOWER.rim[0]; y++) { const [px, v] = peakNear(lightLum, y, x, 1); if (v > 55) { pts.push([y, px, 1]); x = px; } }
  x = ln.arc; for (let y = 547; y >= LOWER.top; y--) { const [px, v] = peakNear(lightLum, y, x, 2); if (v > 55) { pts.push([y, px, 1]); x = px; } }
  // the lower line, in hub.png: from below the rim to its end (weak rows, crossings, skipped)
  x = ln.low; for (let y = LOWER.rim[1] + 1; y <= ln.end - 2; y++) { const [px, v] = peakNear(ridge, y, x, 1); if (v > 10) { pts.push([y, px, Math.min(1, v / 30)]); x = px; } }
  const xs = whittaker(pts, LOWER.top, ln.end, LOWER.lambda);
  const fx = (y) => { const i = Math.max(0, Math.min(xs.length - 1, y - LOWER.top)); return xs[i]; };
  const slope = (y) => (fx(y + 1) - fx(y - 1)) / 2;
  const res = pts.map(([y, px, w]) => [y, px - fx(y), w]);
  const rms = (f) => { const r = res.filter(f); return Math.sqrt(r.reduce((a, [, e, w]) => a + w * e * e, 0) / r.reduce((a, [, , w]) => a + w, 0)); };
  console.log(`hoop side from ${ln.arc}: ${pts.length} rows; fit rms arc ${rms(([y]) => y < LOWER.rim[0]).toFixed(2)} px, lower ${rms(([y]) => y > LOWER.rim[1]).toFixed(2)} px; ` +
    `x ${fx(LOWER.hand[0]).toFixed(1)} (${LOWER.hand[0]}) -> ${fx(LOWER.rim[0]).toFixed(1)} -> ${fx(LOWER.rim[1]).toFixed(1)} -> ${fx(ln.end).toFixed(1)} (${ln.end}); ` +
    `slope ${slope(LOWER.rim[0] - 2).toFixed(2)} / ${slope(LOWER.rim[0] + 2).toFixed(2)} / ${slope(LOWER.rim[1] + 2).toFixed(2)} across the rim`);
  return { ...ln, fx, slope, pts };
});
const full_ = []; for (let q = 0; q < N; q++) if (cov[q] > 0.9) full_.push(lum[q]);
full_.sort((a, b) => a - b);
const ARC = full_[full_.length >> 1];
/** The handover: the arcs' share falls, the path's rises, over LOWER.hand. */
const hand = (y) => smooth(LOWER.hand[0], LOWER.hand[1], y + 0.5);
// the arc's light along each path at the handover (its brightest pixel per row, near the path), before the fade
const arcRef = fits.map((ln) => {
  const v = [];
  for (let y = LOWER.hand[0] - 4; y <= LOWER.hand[0] + 3; y++) { let m = 0; for (let x = Math.floor(ln.fx(y) - 1.5); x <= Math.ceil(ln.fx(y) + 1.5); x++) m = Math.max(m, L[at(x, y)]); v.push(m); }
  v.sort((a, b) => a - b); return v[v.length >> 1];
});
if (!UPPER_ONLY)
  for (let y = CROP.y; y < FLOOR; y++) for (let x = CROP.x; x < CROP.x + CW; x++) { const q = at(x, y), k = 1 - hand(y); cov[q] *= k; L[q] *= k; }
/** The lower sections: coverage, light (effective, as L), and the share of the plate's own line they take over. */
const covLow = new Float32Array(N), Llow = new Float32Array(N), runLow = new Float32Array(N);
const pathLevel = fits.map((ln, i) => (y) => {
  const low = ARC * LOWER.level * (ln.inner ? LOWER.inner : 1) * (1 - LOWER.persp * smooth(LOWER.y0, ln.end, y));
  return arcRef[i] + (low - arcRef[i]) * smooth(LOWER.hand[0], LOWER.ease, y);
});
if (!UPPER_ONLY)
  for (const [i, ln] of fits.entries())
    for (let y = LOWER.hand[0] - 1; y <= ln.end; y++) {
      const xc = ln.fx(y), run = hand(y) * (1 - smooth(ln.end - LOWER.fade, ln.end, y));
      // distance across the line, not along the row: the same width where the hoop slants
      const across = 1 / Math.hypot(1, ln.slope(y)), level = pathLevel[i](y);
      for (let x = Math.floor(xc) - 3; x <= Math.floor(xc) + 3; x++) {
        const c = run * (1 - smooth(LOWER.width, LOWER.width + LOWER.soft, Math.abs(x + 0.5 - xc) * across));
        if (c <= 0) continue;
        const q = at(x, y);
        if (c > covLow[q]) { covLow[q] = c; Llow[q] = c * level; runLow[q] = run; }
      }
    }
if (!UPPER_ONLY)
  for (const st of LOWER.struts) {
    const xa = fits[st.a].fx(Math.round(st.y)), xb = fits[st.b].fx(Math.round(st.y)), level = ARC * LOWER.level * LOWER.strut * (1 - LOWER.persp * 0.5);
    for (let y = Math.floor(st.y) - 2; y <= Math.floor(st.y) + 2; y++)
      for (let x = Math.floor(Math.min(xa, xb)); x <= Math.ceil(Math.max(xa, xb)); x++) {
        const c = (1 - smooth(LOWER.width, LOWER.width + LOWER.soft, Math.abs(y + 0.5 - st.y))) * window_(Math.min(xa, xb), Math.max(xa, xb), 1, x + 0.5);
        const q = at(x, y);
        if (c > covLow[q]) { covLow[q] = c; Llow[q] = c * level; runLow[q] = 1; }
      }
  }
// the arc and the path share the handover rows on one centre: their light and coverage add
const Larc = Float32Array.from(L);
for (let q = 0; q < N; q++) if (covLow[q]) L[q] += Llow[q];
const covAll = new Float32Array(N); for (let q = 0; q < N; q++) covAll[q] = Math.min(1, cov[q] + covLow[q]);
// the light along each path, for the log: core (as drawn at its centre) per few rows
for (const [i, ln] of fits.entries()) {
  const row = []; for (let y = 540; y <= ln.end; y += 3) { let m = 0; for (let x = Math.floor(ln.fx(y) - 1); x <= Math.ceil(ln.fx(y) + 1); x++) m = Math.max(m, L[at(x, y)]); row.push(`${y}:${m.toFixed(0)}`); }
  console.log(`  light along side ${i}: ${row.join(" ")}`);
}

// The edge: for each pixel, the brightest ring light within EDGE.r1 px, by distance (full to r0, none by r1), and the
// geometric coverage the same way (for the energy's mask).
const R = Math.ceil(EDGE.r1);
const edgeLight = new Float32Array(N), edgeCov = new Float32Array(N);
for (let y = 0; y < CH; y++)
  for (let x = 0; x < CW; x++) {
    const p = y * CW + x;
    let el = 0, ec = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= CW || yy >= CH) continue;
      const q = yy * CW + xx;
      if (!covAll[q]) continue;
      const f = 1 - smooth(EDGE.r0, EDGE.r1, Math.hypot(dx, dy));
      el = Math.max(el, f * L[q]); ec = Math.max(ec, f * covAll[q]);
    }
    edgeLight[p] = el * (1 - covAll[p]);
    edgeCov[p] = Math.max(covAll[p], ec);
  }
// The glow: the ring light blurred (separable Gaussian).
const gauss = (src, sigma) => {
  const r = Math.ceil(sigma * 3), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const s = k.reduce((a, b) => a + b); for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(N), out = new Float32Array(N);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let a = 0; for (let i = -r; i <= r; i++) { const xx = x + i; if (xx >= 0 && xx < CW) a += k[i + r] * src[y * CW + xx]; } tmp[y * CW + x] = a; }
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let a = 0; for (let i = -r; i <= r; i++) { const yy = y + i; if (yy >= 0 && yy < CH) a += k[i + r] * tmp[yy * CW + x]; } out[y * CW + x] = a; }
  return out;
};
const blurred = gauss(L, GLOW.sigma);

// Headroom: per pixel and channel, the brightest value under the layer: where the energy is masked (edgeCov) the
// plate's, elsewhere the plate's with the energy.
const maxOf = async (files) => {
  const m = new Uint8Array(N * 3);
  for (const f of files) {
    const b = await sharp(f).removeAlpha().extract({ left: CROP.x, top: CROP.y, width: CW, height: CH }).raw().toBuffer();
    for (let i = 0; i < m.length; i++) m[i] = Math.max(m[i], b[i]);
  }
  return m;
};
const { readdirSync } = await import("node:fs");
const full = readdirSync(FULL_DIR).filter((f) => f.endsWith(".png") && !f.includes("selected")).map((f) => `${FULL_DIR}/${f}`);
// The plate's light includes the A's flash (in the energy's layer, but not masked): PLATE_DIR's -flash captures, every
// frame of each station's connection with the flash and without the lines and spark
const flash = readdirSync(`${PLATE_DIR}-flash`).filter((f) => f.endsWith(".png")).map((f) => `${PLATE_DIR}-flash/${f}`);
const plateMax = await maxOf([...STATES.map((s) => `${PLATE_DIR}/v3-${s}.png`), ...flash]);
const fullMax = await maxOf(full);
// The energy's own light over the plate, and, for the spark that runs up Educational's line at any moment, its most
// in each column above the A (y < ENERGY_Y1): the spark may be anywhere in the column, not only where it was captured
const ENERGY_Y1 = 548;
const energy = new Float32Array(N * 3), energyCol = new Float32Array(CW * 3);
for (let q = 0; q < N; q++) for (let ch = 0; ch < 3; ch++) energy[q * 3 + ch] = Math.max(0, fullMax[q * 3 + ch] - plateMax[q * 3 + ch]);
for (let y = 0; y < ENERGY_Y1 - CROP.y; y++) for (let x = 0; x < CW; x++) for (let ch = 0; ch < 3; ch++) energyCol[x * 3 + ch] = Math.max(energyCol[x * 3 + ch], energy[(y * CW + x) * 3 + ch]);

// The energy's ring mask, full scene: white, alpha = 1 - the widened coverage (softened as M2.3.3's).
const alpha = Buffer.alloc(W * H, 255);
for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) alpha[(y + CROP.y) * W + x + CROP.x] = Math.round(255 * (1 - edgeCov[y * CW + x]));
const soft = await sharp(alpha, { raw: { width: W, height: H, channels: 1 } }).blur(0.45).extractChannel(0).raw().toBuffer();
const rgba = Buffer.alloc(W * H * 4, 255);
for (let p = 0; p < W * H; p++) rgba[p * 4 + 3] = soft[p];


const lumOf = (b, o) => 0.2126 * b[o] + 0.7152 * b[o + 1] + 0.0722 * b[o + 2];
/** The plate at rest, for the line V2 already draws on the lower sections: its light over the floor beside it. */
const plateMin = await maxOf([`${PLATE_DIR}/v3-rest.png`]);
const floorNear = (x, y) => { let m = 255; for (let dx = -4; dx <= 4; dx++) { const xx = x + dx; if (xx >= CROP.x && xx < CROP.x + CW && covLow[at(xx, y)] < 0.05) m = Math.min(m, lumOf(plateMin, at(xx, y) * 3)); } return m; };
/** Near the lower sections (within the glow's reach): where their glow may fall. */
const covLowNear = gauss(covLow, GLOW.sigma * 1.5);
/** Silver-white for the edge and glow: luma 1, a trace of warmth. */
const TINT = (() => { const t = [1, 0.988, 0.962]; const l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; return t.map((c) => c / l); })();
const TINT_LOW = (() => { const t = LOWER.tint; const l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; return t.map((c) => c / l); })();
const rgb = Buffer.alloc(N * 3);
const parts = { core: 0, edge: 0, glow: 0 };
for (let y = CROP.y; y < CROP.y + CH; y++)
  for (let x = CROP.x; x < CROP.x + CW; x++) {
    const q = at(x, y), o = q * 3;
    const r = radius(x, y);
    // core: the ring's own colour, mixed toward silver
    const v = lum[q];
    const coreC = v ? col[q].map((c) => (c + NEUTRAL * (v - c)) / v) : TINT;
    const core = CORE * Larc[q];
    // the paths' core: their light as the arcs' (own + CORE more), less their share of the line already in the plate
    const lowLine = covLow[q] ? Math.max(0, lumOf(plateMin, o) - floorNear(x, y)) : 0;
    const coreLow = covLow[q] ? Math.max(0, (1 + CORE) * Llow[q] - runLow[q] * lowLine) : 0;
    const edge = EDGE.k * edgeLight[q];
    // the upper arcs' glow stays above the rim (as M2.3.5); the lower sections have their own
    const glowGate = smooth(GLOW.rMin - 0.04, GLOW.rMin, r) * (y < FLOOR ? 1 : smooth(0, 0.05, covLowNear[q]));
    const giveWay = y < FLOOR ? 1 : 1 - smooth(LOWER.giveWay[0], LOWER.giveWay[1], lumOf(plateMax, o));
    const glow = GLOW.k * blurred[q] * (1 + GLOW.cross * window_(CROSS.x0, CROSS.x1, CROSS.ramp, x)) * glowGate;
    // the share of the energy left by its (softened) mask
    const open = soft[y * W + x] / 255;
    for (let ch = 0; ch < 3; ch++) {
      const e = y < ENERGY_Y1 ? Math.max(energy[o + ch], energyCol[(x - CROP.x) * 3 + ch]) : energy[o + ch];
      const base = plateMax[o + ch] + open * e;
      const want = (core * coreC[ch] + (edge + glow) * TINT[ch] + coreLow * TINT_LOW[ch]) * giveWay;
      rgb[o + ch] = Math.round(Math.max(0, Math.min(want, CEIL - base, 255)));
    }
    parts.core = Math.max(parts.core, core); parts.edge = Math.max(parts.edge, edge); parts.glow = Math.max(parts.glow, glow);
  }
console.log(`arcs' typical light ${ARC.toFixed(0)}; candidate ${ID}: peak added luma core ${parts.core.toFixed(0)}, edge ${parts.edge.toFixed(0)}, glow ${parts.glow.toFixed(0)}`);

const layer = () => sharp(rgb, { raw: { width: CW, height: CH, channels: 3 } });
if (args.includes("--install")) {
  mkdirSync(OUT_DIR, { recursive: true });
  const a = await layer().webp({ lossless: true, effort: 6 }).toFile(`${OUT_DIR}/hub-rings-front-${ID}.webp`);
  const b = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(`${OUT_DIR}/hub-rings-occlusion-${ID}.webp`);
  console.log(`installed ${OUT_DIR}/hub-rings-front-${ID}.webp (${(a.size / 1024).toFixed(1)} KB), hub-rings-occlusion-${ID}.webp (${(b.size / 1024).toFixed(1)} KB)`);
} else {
  mkdirSync(GEN, { recursive: true });
  await layer().resize(CW * 6, CH * 6, { kernel: "nearest" }).png().toFile(`${GEN}/front-${ID}-6x.png`);
  const covImg = Buffer.alloc(N); for (let p = 0; p < N; p++) covImg[p] = Math.round(255 * edgeCov[p]);
  await sharp(covImg, { raw: { width: CW, height: CH, channels: 1 } }).resize(CW * 6, CH * 6, { kernel: "nearest" }).png().toFile(`${GEN}/occlusion-${ID}-6x.png`);
  console.log(`preview ${GEN}/front-${ID}-6x.png, occlusion-${ID}-6x.png`);
  if (args.includes("--preview")) {
    // Simulated: the plate where the energy is masked, the plate with the energy elsewhere, plus the layer.
    for (const s of ["rest", "powered-educational"]) {
      const crop = (f) => sharp(f).removeAlpha().extract({ left: CROP.x, top: CROP.y, width: CW, height: CH }).raw().toBuffer();
      const plate = await crop(`${PLATE_DIR}/v3-${s}.png`), full = await crop(`${FULL_DIR}/v3-${s}.png`);
      const m234 = await crop(`docs/m2.3/work/ring-brightness/after/v3-${s}.png`);
      const sim = Buffer.alloc(N * 3);
      let max = 0, white = 0;
      for (let p = 0; p < N; p++) {
        for (let ch = 0; ch < 3; ch++) sim[p * 3 + ch] = Math.min(255, Math.round(edgeCov[p] * plate[p * 3 + ch] + (1 - edgeCov[p]) * full[p * 3 + ch]) + rgb[p * 3 + ch]);
        if (rgb[p * 3] || rgb[p * 3 + 1] || rgb[p * 3 + 2]) { max = Math.max(max, sim[p * 3], sim[p * 3 + 1], sim[p * 3 + 2]); if (sim[p * 3] === 255 && sim[p * 3 + 1] === 255 && sim[p * 3 + 2] === 255) white++; }
      }
      const pair = Buffer.alloc(N * 6);
      for (let y = 0; y < CH; y++) { m234.copy(pair, y * CW * 6, y * CW * 3, (y + 1) * CW * 3); sim.copy(pair, y * CW * 6 + CW * 3, y * CW * 3, (y + 1) * CW * 3); }
      await sharp(pair, { raw: { width: CW * 2, height: CH, channels: 3 } }).resize(CW * 2 * 4, CH * 4, { kernel: "nearest" }).png().toFile(`${GEN}/sim-${ID}-${s}-4x.png`);
      console.log(`  ${s}: max channel ${max}, pure white ${white} px; ${GEN}/sim-${ID}-${s}-4x.png (M2.3.4 | ${ID})`);
    }
  }
}
