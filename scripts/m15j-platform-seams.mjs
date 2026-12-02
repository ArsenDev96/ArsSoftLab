// M1.5J.2: resting-state corrections for the stone platforms of Educational, Engineering and Playground
// (docs/m1.5j/PLATFORM-SEAM-CORRECTIONS.md). Node and sharp only.
//
//   node scripts/m15j-platform-seams.mjs              candidates -> docs/m1.5j/work/platform-seams/candidates/
//   node scripts/m15j-platform-seams.mjs --install    also copies them to public/scene/v2/m15j/ and writes their crops
//                                                     (public/scene/v2/m14i2/m15j-*.png, as scripts/m14i2-crop.py does)
//
// The work folder (its input captures and the candidates) is not committed: the installed files in public/scene/v2/m15j/
// are the record, and docs/m1.5j/PLATFORM-SEAM-CORRECTIONS.md says how the inputs were captured.
//
// Inputs (read only):
//   the approved layers: the unpowered overlays (m14ab/educational-strip-off.png, m14e1/playground-strip-off.png), the
//   stations' alpha (m14ab/educational.png, m14f1/engineering.png, stations/playground.png) and Playground's station
//   image itself; and two captures of the live scene at 30a0836 (1672 x 941, scale 1, reduced motion, at rest, the
//   HTML interface hidden, the stage on the pixel grid): captures/grid-rest.png, and captures/grid-no-strip-off.png (the
//   same with the unpowered overlays hidden: the lit stone under them). The stage is centred with translate(-50%) on
//   941 px, so at that size the browser draws the whole scene 0.5 px low; these captures move it back onto the grid
//   (docs/m1.5j/work/platform-seams/capture.mjs NOSHIFT), so they are the layers' own pixels, and the new layers are
//   drawn exactly as every other one.
//
// Two corrections, both shown at rest only (they fade with the unpowered strips; powered, nothing changes):
//
//   B  glow ends   Each end of the light pool baked into the station is a near-vertical boundary, the same column on
//                  every row. Inside a narrow mask at each end, the pixels are multiplied by a smooth per-channel gain
//                  that moves the existing light along the row: the light profile P across the end (a windowed column
//                  mean, fitted monotone so that a joint or crack can never be part of it) is re-sampled through a
//                  monotone warp phi of the row segment onto itself (both ends fixed), gain = P(phi(x)) / P(x). The
//                  warp puts the boundary on a curve round the tube's end (further out near the tube, further in away
//                  from it, with a small irregular drift) and widens it. Every pixel keeps its own texture, cracks and
//                  joints; light only moves, within the values already there; at the mask's edge the gain is 1.
//   A  strip cover The flat unpowered fill (Educational, Playground) becomes stone with a recessed, unlit fixture:
//                  light interpolated across the band from the stone just above and below it; the stone's own grain
//                  from the lit artwork (the light removed along the row; in the LED's own rows, the grain of the rows
//                  beside it, mirrored about its edge, as M1.4AC did); the LED's footprint darkened as a recess, its
//                  ends tapering. Same footprint as the approved cover; fully opaque inside it, and feathered into the
//                  pixels under it at its edge, so the edge can't show.
//
// No pixel outside the masks is written: every output is transparent outside them (Playground's: the approved overlay,
// unchanged outside them).
import sharp from "sharp";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";

const W = 1672, H = 941, N = W * H;
const V2 = "public/scene/v2";
const WORK = "docs/m1.5j/work/platform-seams";
const OUT = `${WORK}/candidates`;
const INSTALL = process.argv.includes("--install");
mkdirSync(OUT, { recursive: true });

// ---------- images and masks ----------
const raw = async (f) => {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${f}: ${info.width} x ${info.height}`);
  return data;
};
const rgbF = (d) => { const o = new Float32Array(N * 3); for (let p = 0; p < N; p++) { o[p * 3] = d[p * 4]; o[p * 3 + 1] = d[p * 4 + 1]; o[p * 3 + 2] = d[p * 4 + 2]; } return o; };
const alpha = (d) => { const o = new Uint8Array(N); for (let p = 0; p < N; p++) o[p] = d[p * 4 + 3]; return o; };
const where = (n, f) => { const o = new Uint8Array(N); for (let p = 0; p < N; p++) o[p] = f(p) ? 1 : 0; return o; };
const morph = (m, r, dil) => {
  const o = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = dil ? 0 : 1;
    for (let j = -r; j <= r && v === (dil ? 0 : 1); j++) for (let i = -r; i <= r; i++) {
      const xx = x + i, yy = y + j, on = xx >= 0 && yy >= 0 && xx < W && yy < H && m[yy * W + xx];
      if (dil ? on : !on) { v = dil ? 1 : 0; break; }
    }
    o[y * W + x] = v;
  }
  return o;
};
const erode = (m, r) => morph(m, r, false), dilate = (m, r) => morph(m, r, true);
const luma = (img, p) => 0.2126 * img[p * 3] + 0.7152 * img[p * 3 + 1] + 0.0722 * img[p * 3 + 2];
const rect = ([x0, y0, x1, y1]) => where(N, (p) => { const x = p % W, y = (p / W) | 0; return x >= x0 && x <= x1 && y >= y0 && y <= y1; });
const and = (...ms) => where(N, (p) => ms.every((m) => m[p]));
const not = (m) => where(N, (p) => !m[p]);
const count = (m) => m.reduce((s, v) => s + v, 0);

// Playground's station (and its overlay) is a full frame in its own px, drawn at this scale and offset (scene-v2-data.ts).
const PG = { scale: 0.38848, tx: 818.06, ty: 247.48 };
const toStation = ([x0, y0, x1, y1]) => [Math.floor((x0 - PG.tx) / PG.scale), Math.floor((y0 - PG.ty) / PG.scale), Math.ceil((x1 - PG.tx) / PG.scale), Math.ceil((y1 - PG.ty) / PG.scale)];
const sy = (y) => (y - PG.ty) / PG.scale, sxs = (x) => (x - PG.tx) / PG.scale;

// ---------- small numerics ----------
function gauss1(vals, ok, sigma) {
  // Normalised Gaussian over the entries with ok = 1 (others ignored); returns NaN where nothing is near.
  const r = Math.ceil(3 * sigma), k = []; for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const o = new Float64Array(vals.length);
  for (let i = 0; i < vals.length; i++) { let s = 0, w = 0; for (let j = -r; j <= r; j++) { const q = i + j; if (q < 0 || q >= vals.length || !ok[q]) continue; s += vals[q] * k[j + r]; w += k[j + r]; } o[i] = w > 1e-6 ? s / w : NaN; }
  return o;
}
function fillNaN(a) {
  // Linear interpolation over NaN runs (ends: nearest).
  const o = Float64Array.from(a); let last = -1;
  for (let i = 0; i < o.length; i++) if (!Number.isNaN(o[i])) {
    if (last < 0) for (let j = 0; j < i; j++) o[j] = o[i]; else for (let j = last + 1; j < i; j++) o[j] = o[last] + ((o[i] - o[last]) * (j - last)) / (i - last);
    last = i;
  }
  if (last < 0) return o.fill(0);
  for (let j = last + 1; j < o.length; j++) o[j] = o[last];
  return o;
}
function isotonic(v, increasing) {
  // Pool-adjacent-violators: the closest monotone sequence (least squares).
  const a = increasing ? Array.from(v) : Array.from(v).reverse();
  const val = [], wt = [], len = [];
  for (const x of a) {
    val.push(x); wt.push(1); len.push(1);
    while (val.length > 1 && val[val.length - 2] > val[val.length - 1]) {
      const w = wt[wt.length - 2] + wt[wt.length - 1];
      const m = (val[val.length - 2] * wt[wt.length - 2] + val[val.length - 1] * wt[wt.length - 1]) / w;
      const l = len[len.length - 2] + len[len.length - 1];
      val.splice(-2, 2, m); wt.splice(-2, 2, w); len.splice(-2, 2, l);
    }
  }
  const out = []; val.forEach((m, i) => { for (let j = 0; j < len[i]; j++) out.push(m); });
  return increasing ? out : out.reverse();
}
function hermiteMonotone(xs, ys, ms) {
  // Monotone cubic Hermite through (xs, ys) with end/inner slopes ms, limited (Fritsch-Carlson) to stay monotone.
  const n = xs.length, d = [], m = ms.slice();
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n - 1; i++) {
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = Math.min(1, Math.max(0, (x - xs[i]) / h)), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// ---------- B: glow ends ----------
/**
 * img: the pixels as shown at rest (Float32 RGB). B: the mask. valid: pixels a profile may read (the station's own
 * stone: no ivy, no overlay). e: { x: [x0, x1], y: [y0, y1], side: "L" (warm to the right) | "R", tubeY, reach (px from
 * the tube at which the boundary has moved fully inward), out, in (px), widen, wMin, drift (px), seed }. s: px per
 * scene px (1, or Playground's 1 / 0.38848). Returns the gain (Float32 RGB, 1 outside B) and per-row diagnostics.
 */
function glowEndGain(img, B, valid, e, s, gain, log) {
  const K = Math.round(6 * s);
  const [x0, x1] = e.x, [y0, y1] = e.y;
  for (let y = y0; y <= y1; y++) {
    // Maximal runs of B on this row, inside the end's window.
    let x = x0;
    while (x <= x1) {
      while (x <= x1 && !B[y * W + x]) x++;
      const a = x; while (x <= x1 && B[y * W + x]) x++;
      const b = x - 1;
      if (b - a < Math.round(6 * s)) continue;
      // The light profile across the run: per channel, the mean over rows y-K..y+K of the valid pixels in each column.
      const len = b - a + 1, P = [[], [], []];
      for (let c = 0; c < 3; c++) {
        const v = new Float64Array(len), ok = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          let sum = 0, n = 0;
          for (let yy = Math.max(0, y - K); yy <= Math.min(H - 1, y + K); yy++) { const p = yy * W + a + i; if (valid[p]) { sum += img[p * 3 + c]; n++; } }
          if (n >= 3) { v[i] = sum / n; ok[i] = 1; } else v[i] = NaN;
        }
        const filled = fillNaN(v);
        const sm = fillNaN(gauss1(filled, new Uint8Array(len).fill(1), Math.max(1, s)));
        const third = Math.max(2, Math.floor(len / 3));
        const lo = sm.slice(0, third).reduce((q, t) => q + t, 0) / third, hi = sm.slice(len - third).reduce((q, t) => q + t, 0) / third;
        P[c] = isotonic(sm, hi >= lo).map((t) => Math.max(t, 1));
      }
      const PL = P[0].map((_, i) => 0.2126 * P[0][i] + 0.7152 * P[1][i] + 0.0722 * P[2][i]);
      const dark = e.side === "L" ? PL[0] : PL[len - 1], warm = e.side === "L" ? PL[len - 1] : PL[0];
      if (Math.abs(warm - dark) < 1.5) { log.push({ y, a, b, skip: "flat" }); continue; }
      const cross = (f) => { const t = dark + f * (warm - dark); for (let i = 0; i < len - 1; i++) { const u = PL[i], w = PL[i + 1]; if ((u - t) * (w - t) <= 0 && u !== w) return a + i + (t - u) / (w - u); } return null; };
      const xe = cross(0.5), q1 = cross(0.25), q3 = cross(0.75);
      if (xe == null || q1 == null || q3 == null) { log.push({ y, a, b, skip: "no edge" }); continue; }
      let w0 = Math.max(1, Math.abs(q3 - q1) * 2); // ~10-90 %
      // Where the boundary goes on this row: out near the tube, in away from it, with a slow irregular drift.
      const d = Math.abs(y - e.tubeY) / (e.reach * s), t = Math.min(1, d);
      const drift = e.drift * s * (Math.sin((y / s) * 0.37 + e.seed) * 0.6 + Math.sin((y / s) * 0.83 + 2.1 * e.seed) * 0.4);
      const outward = (e.out - (e.out + e.in) * Math.pow(t, 1.6)) * s + drift; // + = towards the dark side
      let xc = xe + (e.side === "L" ? -outward : outward);
      // A sharp boundary is widened; one that is already soft keeps its width, so that it can move (straightness, not
      // abruptness, is what is wrong with it). Either way at most 60 % of the run, or it would be pinned to the middle.
      let w1 = Math.max(w0 * (w0 < 10 * s ? e.widen : 1.1), e.wMin * s);
      const m = Math.max(2, Math.round(1.5 * s));
      // Keep the old and the new boundary inside the run, with margin.
      // The boundary's middle must lie inside the run; a wide one is taken over the room there is.
      if (xe < a + m + 1 || xe > b - m - 1) { log.push({ y, a, b, skip: "edge at run end" }); continue; }
      w0 = Math.min(w0, 2 * Math.min(xe - a - m, b - m - xe));
      const room = b - a - 2 * m;
      w1 = Math.min(w1, Math.max(0.6 * room, Math.min(w0, 0.75 * room)));
      xc = Math.min(Math.max(xc, a + m + w1 / 2), b - m - w1 / 2);
      if (w1 < 2) { log.push({ y, a, b, skip: "no room" }); continue; }
      // phi: new position -> where to read the old profile. Fixed ends, slope 1 there; the boundary's old 50 % point
      // lands at xc, its old width at w1.
      const phi = hermiteMonotone([a, xc - w1 / 2, xc + w1 / 2, b], [a, xe - w0 / 2, xe + w0 / 2, b], [1, w0 / w1, w0 / w1, 1]);
      for (let i = 0; i < len; i++) {
        const xs = Math.min(b, Math.max(a, phi(a + i))) - a, i0 = Math.floor(xs), f = xs - i0, i1 = Math.min(len - 1, i0 + 1);
        for (let c = 0; c < 3; c++) gain[((y * W) + a + i) * 3 + c] = (P[c][i0] * (1 - f) + P[c][i1] * f) / P[c][i];
      }
      log.push({ y, a, b, xe: +xe.toFixed(1), w0: +w0.toFixed(1), xc: +xc.toFixed(1), w1: +w1.toFixed(1) });
    }
  }
}
/** Smooths the gain vertically inside B (rows measured one by one) and fades it to 1 over the first rows of B's edge. */
function settleGain(gain, B, s) {
  const sig = 1.5 * s, ramp = Math.max(2, Math.round(3 * s));
  const out = Float32Array.from(gain);
  for (let x = 0; x < W; x++) {
    const col = [], ok = [];
    for (let y = 0; y < H; y++) { ok.push(B[y * W + x]); col.push(0); }
    if (!ok.some(Boolean)) continue;
    for (let c = 0; c < 3; c++) {
      for (let y = 0; y < H; y++) col[y] = gain[(y * W + x) * 3 + c] - 1;
      const sm = gauss1(col, ok, sig);
      for (let y = 0; y < H; y++) {
        if (!ok[y]) continue;
        let up = 0; while (y - up - 1 >= 0 && ok[y - up - 1] && up < ramp) up++;
        let dn = 0; while (y + dn + 1 < H && ok[y + dn + 1] && dn < ramp) dn++;
        const lam = smoothstep(Math.min(up + 1, dn + 1) / (ramp + 1));
        out[(y * W + x) * 3 + c] = 1 + lam * (Number.isNaN(sm[y]) ? 0 : sm[y]);
      }
    }
  }
  return out;
}

// ---------- A: the strip cover ----------
/**
 * lit: the stone under the cover (Float32 RGB). under: what shows there at rest today (the approved cover over
 * the stone): the new cover is feathered into it at its edge, where the approved cover already fades out. A: the cover's footprint. valid: the station's stone outside every
 * overlay. o: { s, slotDark, core (luma ratio over the interpolated stone that marks the LED), rows (px read above and
 * below), grainSigma }. Returns the cover's colour inside A (Float32 RGB) and a report.
 */
function stripCover(lit, under, A, valid, o) {
  const s = o.s, col = new Float32Array(N * 3), rep = {};
  let xa = W, xb = -1; for (let p = 0; p < N; p++) if (A[p]) { const x = p % W; xa = Math.min(xa, x); xb = Math.max(xb, x); }
  const top = new Int32Array(W).fill(-1), bot = new Int32Array(W).fill(-1);
  for (let x = xa; x <= xb; x++) for (let y = 0; y < H; y++) if (A[y * W + x]) { if (top[x] < 0) top[x] = y; bot[x] = y; }
  // The light above and below the band, per column and channel, smoothed along the band.
  const gap = Math.round(2 * s), depth = Math.round(o.rows * s);
  const side = (dir) => [0, 1, 2].map((c) => {
    const v = [], ok = [];
    for (let x = xa; x <= xb; x++) {
      let sum = 0, n = 0;
      if (top[x] >= 0) for (let k = gap; k < gap + depth; k++) { const y = dir < 0 ? top[x] - k : bot[x] + k, p = y * W + x; if (y >= 0 && y < H && valid[p] && !A[p]) { sum += lit[p * 3 + c]; n++; } }
      v.push(n ? sum / n : NaN); ok.push(n ? 1 : 0);
    }
    return fillNaN(gauss1(v.map((t) => (Number.isNaN(t) ? 0 : t)), ok, 3 * s));
  });
  const up = side(-1), dn = side(1);
  // Grain: the stone over its own mean along the row (the light removed), over the band and the rows beside it.
  const G = new Float32Array(N * 3).fill(1), core = new Uint8Array(N);
  // The band's top and bottom, smoothed along it (the footprint's own edge steps by whole px): the light is
  // interpolated between them, so it never steps where the footprint does.
  const span = (arr) => fillNaN(gauss1(Array.from(arr.slice(xa, xb + 1), (v) => (v < 0 ? NaN : v)).map((v) => (Number.isNaN(v) ? 0 : v)), Array.from(arr.slice(xa, xb + 1), (v) => (v < 0 ? 0 : 1)), 4 * s));
  const topS = span(top), botS = span(bot);
  const Sint = (x, y, c) => { const a0 = topS[x - xa], b0 = botS[x - xa], t = b0 > a0 ? Math.min(1, Math.max(0, (y - a0) / (b0 - a0))) : 0.5; return up[c][x - xa] * (1 - t) + dn[c][x - xa] * t; };
  for (let x = xa; x <= xb; x++) for (let y = top[x]; y >= 0 && y <= bot[x]; y++) {
    const p = y * W + x; if (!A[p]) continue;
    const sl = 0.2126 * Sint(x, y, 0) + 0.7152 * Sint(x, y, 1) + 0.0722 * Sint(x, y, 2);
    if (luma(lit, p) > Math.max(o.coreMin, o.core * sl)) core[p] = 1;
  }
  const y0 = Math.max(0, Math.min(...[...top].filter((t) => t >= 0)) - gap - depth), y1 = Math.min(H - 1, Math.max(...bot) + gap + depth);
  // The LED and the brightest of its glow right beside it: neither is stone to take a grain from.
  const coreWide = dilate(core, Math.max(1, Math.round(1.5 * s)));
  // One grain for all three channels, from luma (a per-channel ratio is noise where a channel is small: blue on the
  // warm stone), over a small 2-D local mean (the LED's glow falls off along the row at its ends too), held to the
  // stone's own range.
  {
    const gx0 = xa - 20, gw = xb + 20 - gx0 + 1, gh = y1 - y0 + 1, sig = o.grainSigma * s;
    const Y = new Float64Array(gw * gh), ok = new Uint8Array(gw * gh);
    for (let y = y0; y <= y1; y++) for (let i = 0; i < gw; i++) { const p = y * W + gx0 + i, q = (y - y0) * gw + i; Y[q] = luma(lit, p); ok[q] = valid[p] || (A[p] && !coreWide[p]) ? 1 : 0; }
    // Normalised separable Gaussian: rows, then columns, on values and on weights.
    const blur = (vals) => {
      const t = new Float64Array(gw * gh), o2 = new Float64Array(gw * gh);
      for (let r = 0; r < gh; r++) { const row = gauss1(Array.from(vals.subarray(r * gw, (r + 1) * gw)), new Uint8Array(gw).fill(1), sig); for (let i = 0; i < gw; i++) t[r * gw + i] = row[i]; }
      for (let i = 0; i < gw; i++) { const colv = []; for (let r = 0; r < gh; r++) colv.push(t[r * gw + i]); const c2 = gauss1(colv, new Uint8Array(gh).fill(1), sig); for (let r = 0; r < gh; r++) o2[r * gw + i] = c2[r]; }
      return o2;
    };
    const num = blur(Y.map((v, q) => v * ok[q])), den = blur(Float64Array.from(ok));
    for (let y = y0; y <= y1; y++) for (let i = 0; i < gw; i++) {
      const q = (y - y0) * gw + i, p = y * W + gx0 + i;
      if (!ok[q] || den[q] < 0.05) continue;
      const g = Math.min(1.8, Math.max(0.5, Y[q] / Math.max(1, num[q] / den[q])));
      G[p * 3] = G[p * 3 + 1] = G[p * 3 + 2] = g;
    }
  }
  // The LED: its centre line (the luma-weighted centre of its core in each column) and half-thickness, smoothed
  // along it, so everything drawn from it follows a smooth line, not the core's stepped rows.
  const cy = new Float64Array(xb - xa + 1).fill(NaN), hw = new Float64Array(xb - xa + 1).fill(NaN);
  let tx0 = -1, tx1 = -1;
  for (let x = xa; x <= xb; x++) {
    let sw = 0, sy2 = 0, n = 0;
    for (let y = Math.max(0, top[x]); y >= 0 && y <= bot[x]; y++) { const p = y * W + x; if (core[p]) { const w = luma(lit, p) - o.coreMin + 1; sw += w; sy2 += w * y; n++; } }
    if (n) { cy[x - xa] = sy2 / sw; hw[x - xa] = n / 2; if (tx0 < 0) tx0 = x; tx1 = x; }
  }
  const all1 = (len) => new Uint8Array(len).fill(1);
  const cyS = fillNaN(gauss1(fillNaN(cy), all1(cy.length), 4 * s)), hwS = fillNaN(gauss1(fillNaN(hw), all1(hw.length), 4 * s));
  // Inside the LED's own rows: the grain of the rows beside it, mirrored about the LED's smoothed edge.
  {
    const Gsrc = Float32Array.from(G);
    for (let x = Math.max(xa, tx0); tx0 >= 0 && x <= tx1; x++) {
      const c = cyS[x - xa], h = hwS[x - xa] + 0.5 + 1.5 * s, eu = c - h, ed = c + h;
      for (let y = Math.floor(eu); y <= Math.ceil(ed); y++) {
        const src = Math.round(y < c ? 2 * eu - y : 2 * ed - y), p = y * W + x, q = src * W + x;
        if (!A[p]) continue;
        for (let k2 = 0; k2 < 3; k2++) G[p * 3 + k2] = src >= 0 && src < H && !coreWide[q] ? Gsrc[q * 3 + k2] : 1;
      }
    }
  }
  // Match the grain's strength to the stone beside the band (the light washes it out under the LED).
  const lnStd = (sel) => { let s1 = 0, s2 = 0, n = 0; for (let p = 0; p < N; p++) if (sel(p)) { const g = Math.log(Math.max(0.05, (G[p * 3] + G[p * 3 + 1] + G[p * 3 + 2]) / 3)); s1 += g; s2 += g * g; n++; } return Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2)); };
  const near = dilate(A, depth + gap), ring = and(near, not(A), valid);
  const sdIn = lnStd((p) => A[p] && !core[p]), sdOut = lnStd((p) => ring[p]);
  const k = Math.min(4, Math.max(1, sdOut / Math.max(1e-3, sdIn)));
  rep.grain = { lnStdInside: +sdIn.toFixed(4), lnStdBeside: +sdOut.toFixed(4), exponent: +k.toFixed(2) };
  // The recess follows the LED's smoothed centre line and thickness; its ends taper.
  const slot = new Float32Array(N);
  for (let x = Math.max(xa, tx0); tx0 >= 0 && x <= tx1; x++) {
    const taper = smoothstep((Math.min(x - tx0, tx1 - x) + 1) / (5 * s));
    const h = hwS[x - xa] * (0.3 + 0.7 * taper), soft = 0.75 * s;
    for (let y = Math.max(0, top[x]); y >= 0 && y <= bot[x]; y++) {
      const d = Math.abs(y - cyS[x - xa]);
      slot[y * W + x] = taper * (1 - smoothstep((d - (h - soft)) / (2 * soft)));
    }
  }
  rep.tube = { x: [tx0, tx1], centre: [+cyS[Math.max(0, tx0 - xa)].toFixed(1), +cyS[Math.max(0, tx1 - xa)].toFixed(1)], halfThickness: +(hwS.reduce((q, t) => q + t, 0) / hwS.length).toFixed(2) };
  // The course joint beside the recess (o.joint): its measured cross-section, carried through the band on a line
  // that runs from the joint's own position at one end of the band to the other, along the tube.
  const J = new Float64Array(N).fill(1);
  if (o.joint) {
    const sides = o.joint.windows.map(([wx0, wx1]) => {
      const prof = []; for (let y = o.joint.y[0] - 14; y <= o.joint.y[1] + 16; y++) { let t = 0; for (let x = wx0; x < wx1; x++) t += luma(lit, y * W + x); prof.push({ y, v: t / (wx1 - wx0) }); }
      const inside = prof.filter((q) => q.y >= o.joint.y[0] && q.y <= o.joint.y[1]);
      const c = inside.reduce((m, q) => (q.v < m.v ? q : m)).y;
      const base = prof.filter((q) => (q.y >= c - 12 && q.y <= c - 6) || (q.y >= c + 8 && q.y <= c + 14)).reduce((t, q, _, arr) => t + q.v / arr.length, 0);
      const r = {}; for (let d = -6; d <= 7; d++) r[d] = prof.find((q) => q.y === c + d).v / base;
      return { x: (wx0 + wx1) / 2, c, r };
    });
    const [L, R] = sides;
    const offAt = (x) => { const t = Math.min(1, Math.max(0, (x - L.x) / (R.x - L.x))); return (L.c - cyS[Math.max(0, tx0 - xa)]) * (1 - t) + (R.c - cyS[Math.max(0, tx1 - xa)]) * t; };
    const rAt = (d, t) => { const f = Math.floor(d), g = d - f; const v = (k) => (k < -6 || k > 7 ? 1 : L.r[k] * (1 - t) + R.r[k] * t); return v(f) * (1 - g) + v(f + 1) * g; };
    for (let x = xa; x <= xb; x++) {
      const t = Math.min(1, Math.max(0, (x - L.x) / (R.x - L.x))), jc = cyS[Math.min(Math.max(0, x - xa), cyS.length - 1)] + offAt(x);
      for (let y = Math.max(0, top[x]); y >= 0 && y <= bot[x]; y++) J[y * W + x] = rAt(y - jc, t);
    }
    rep.joint = sides.map((q) => ({ x: q.x, y: q.c, crossSection: Object.fromEntries(Object.entries(q.r).map(([d, v]) => [d, +v.toFixed(2)])) }));
  }
  // Distance to the footprint's edge (chessboard), for the feather.
  const feather = Math.max(2, Math.round(2 * s));
  for (let x = xa; x <= xb; x++) for (let y = top[x]; y >= 0 && y <= bot[x]; y++) {
    const p = y * W + x; if (!A[p]) continue;
    let dmin = feather + 1;
    for (let r = 1; r <= feather && dmin > feather; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; if (!A[(y + j) * W + x + i]) { dmin = Math.min(dmin, r); } }
    const mu = smoothstep((dmin - 0.5) / feather);
    for (let c = 0; c < 3; c++) {
      const T = Sint(x, y, c) * Math.pow(Math.max(0.05, G[p * 3 + c]), k) * J[p] * (1 - o.slotDark * slot[p]);
      col[p * 3 + c] = under[p * 3 + c] + mu * (T - under[p * 3 + c]);
    }
  }
  rep.corePx = count(core);
  return { col, rep, core };
}

// ---------- write ----------
async function writeRGBA(file, rgb, a) {
  const buf = Buffer.alloc(N * 4);
  for (let p = 0; p < N; p++) { if (!a[p]) continue; for (let c = 0; c < 3; c++) buf[p * 4 + c] = Math.max(0, Math.min(255, Math.round(rgb[p * 3 + c]))); buf[p * 4 + 3] = a[p]; }
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(file);
}
async function maskPng(file, m) { const b = Buffer.alloc(N); for (let p = 0; p < N; p++) b[p] = m[p] ? 255 : 0; await sharp(b, { raw: { width: W, height: H, channels: 1 } }).png().toFile(file); }
/** As scripts/m14i2-crop.py: the smallest rectangle holding every pixel with alpha > 0, widened by 2 transparent px. */
async function crop(src, name) {
  const d = await raw(src); let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let p = 0; p < N; p++) if (d[p * 4 + 3]) { const x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
  const r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  await sharp(src).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(`${V2}/m14i2/${name}`);
  return r;
}

// ---------- the three stations ----------
const rest = rgbF(await raw(`${WORK}/captures/grid-rest.png`));
const litScene = rgbF(await raw(`${WORK}/captures/grid-no-strip-off.png`));
const ivy = where(N, (p) => { const r = rest[p * 3], g = rest[p * 3 + 1], b = rest[p * 3 + 2]; return g >= r * 0.92 && g > b * 1.35 && g > 30; });
const ivyD = dilate(ivy, 1);
const report = {};

// Educational (scene px).
{
  const st = alpha(await raw(`${V2}/m14ab/educational.png`)), offD = await raw(`${V2}/m14ab/educational-strip-off.png`), off = alpha(offD);
  const solid = where(N, (p) => st[p] >= 250), inner = erode(solid, 3), offAll = where(N, (p) => off[p] > 0), offNear = dilate(offAll, 1);
  // A: the front strip's cover (parts 0-1), above the central channel (whose lines stay as they are).
  const A = and(offAll, rect([743, 446, 931, 467]));
  const ends = [
    { x: [735, 766], y: [470, 496], side: "L", tubeY: 460, reach: 36, out: 5, in: 3, widen: 2.5, wMin: 14, drift: 1.8, seed: 0.7 },
    { x: [906, 942], y: [470, 496], side: "R", tubeY: 460, reach: 36, out: 7, in: 2, widen: 3, wMin: 16, drift: 1.8, seed: 2.3 },
  ];
  const B = and(where(N, (p) => ends.some((e) => { const x = p % W, y = (p / W) | 0; return x >= e.x[0] && x <= e.x[1] && y >= e.y[0] && y <= e.y[1]; })), inner, not(ivyD), not(offNear));
  const valid = and(solid, not(ivy), not(offNear));
  const gain = new Float32Array(N * 3).fill(1), log = [];
  for (const e of ends) glowEndGain(rest, B, valid, e, 1, gain, log);
  const g = settleGain(gain, B, 1);
  const ends2 = new Float32Array(N * 3); for (let p = 0; p < N * 3; p++) ends2[p] = rest[p] * g[p];
  await writeRGBA(`${OUT}/educational-rest-ends.png`, ends2, Uint8Array.from(B, (v) => (v ? 255 : 0)));
  // The cover: the approved overlay, its front strip re-made (opaque inside its footprint).
  const { col, rep } = stripCover(litScene, rest, A, and(solid, not(ivy), not(offNear)), { s: 1, slotDark: 0.42, core: 1.7, coreMin: 95, rows: 5, grainSigma: 1.5 });
  const cover = rgbF(offD), ca = Uint8Array.from(off);
  for (let p = 0; p < N; p++) if (A[p]) { for (let c = 0; c < 3; c++) cover[p * 3 + c] = col[p * 3 + c]; ca[p] = 255; }
  await writeRGBA(`${OUT}/educational-strip-off.png`, cover, ca);
  await maskPng(`${OUT}/educational-A.png`, A); await maskPng(`${OUT}/educational-B.png`, B);
  report.educational = { A: count(A), B: count(B), cover: rep, ends: log.filter((l) => !l.skip).length, skipped: log.filter((l) => l.skip).length, endsLog: log };
}

// Engineering (scene px): the glow ends only; its M1.4AC slot is kept.
{
  const st = alpha(await raw(`${V2}/m14f1/engineering.png`)), off = alpha(await raw(`${V2}/m14ac/engineering-strip-off.png`));
  const solid = where(N, (p) => st[p] >= 250), inner = erode(solid, 3), offNear = dilate(where(N, (p) => off[p] > 0), 1);
  const ends = [
    { x: [338, 374], y: [510, 556], side: "L", tubeY: 533.5, reach: 23, out: 3, in: 6, widen: 1.5, wMin: 18, drift: 2, seed: 1.1 },
    { x: [451, 497], y: [510, 556], side: "R", tubeY: 533.5, reach: 23, out: 3, in: 7, widen: 1.5, wMin: 18, drift: 2, seed: 3.4 },
  ];
  const B = and(where(N, (p) => ends.some((e) => { const x = p % W, y = (p / W) | 0; return x >= e.x[0] && x <= e.x[1] && y >= e.y[0] && y <= e.y[1]; })), inner, not(ivyD), not(offNear));
  const valid = and(solid, not(ivy), not(offNear));
  const gain = new Float32Array(N * 3).fill(1), log = [];
  for (const e of ends) glowEndGain(rest, B, valid, e, 1, gain, log);
  const g = settleGain(gain, B, 1);
  const ends2 = new Float32Array(N * 3); for (let p = 0; p < N * 3; p++) ends2[p] = rest[p] * g[p];
  await writeRGBA(`${OUT}/engineering-rest-ends.png`, ends2, Uint8Array.from(B, (v) => (v ? 255 : 0)));
  await maskPng(`${OUT}/engineering-B.png`, B);
  report.engineering = { B: count(B), ends: log.filter((l) => !l.skip).length, skipped: log.filter((l) => l.skip).length, endsLog: log };
}

// Playground (its station's own px, 1 / 0.38848 per scene px).
{
  const s = 1 / PG.scale;
  const stD = await raw(`${V2}/stations/playground.png`), st = alpha(stD), lit = rgbF(stD);
  const offD = await raw(`${V2}/m14e1/playground-strip-off.png`), off = alpha(offD);
  const solid = where(N, (p) => st[p] >= 250), inner = erode(solid, Math.round(3 * s)), offAll = where(N, (p) => off[p] > 0);
  const A = and(offAll, rect(toStation([1112, 503, 1254, 546])));
  const offNear = dilate(offAll, 3);
  const ends = [
    { sc: [1110, 504, 1146, 546], side: "L", out: 6, in: 2, widen: 2.2, wMin: 14, drift: 1.8, seed: 0.4 },
    { sc: [1232, 504, 1268, 546], side: "R", out: 6, in: 2, widen: 2.2, wMin: 14, drift: 1.8, seed: 1.9 },
  ].map((e) => { const [x0, y0, x1, y1] = toStation(e.sc); return { ...e, x: [x0, x1], y: [y0, y1], tubeY: sy(525), reach: 21 }; });
  const B = and(where(N, (p) => ends.some((e) => { const x = p % W, y = (p / W) | 0; return x >= e.x[0] && x <= e.x[1] && y >= e.y[0] && y <= e.y[1]; })), inner, not(offNear), not(A));
  // At rest the station shows its own pixels here (no overlay in B).
  const valid = and(solid, not(offNear));
  const gain = new Float32Array(N * 3).fill(1), log = [];
  for (const e of ends) glowEndGain(lit, B, valid, e, s, gain, log);
  const g = settleGain(gain, B, s);
  // Today's rest here: the approved cover over the station.
  const under = new Float32Array(N * 3);
  for (let p = 0; p < N; p++) { const a = off[p] / 255; for (let c = 0; c < 3; c++) under[p * 3 + c] = offD[p * 4 + c] * a + lit[p * 3 + c] * (1 - a); }
  // The LED itself is the near-white core (luma > 185, 7-8 px); its glow round it is not part of the recess.
  const { col, rep } = stripCover(lit, under, A, and(solid, not(offNear)), { s, slotDark: 0.45, core: 2.4, coreMin: 185, rows: 5, grainSigma: 1.5,
    // The course joint just beyond each end of the band (station px), where it is unlit stone.
    joint: { windows: [[790, 815], [1105, 1130]], y: [700, 725] } });
  // One file, as the approved overlay: unchanged outside A and B.
  const cover = rgbF(offD), ca = Uint8Array.from(off);
  for (let p = 0; p < N; p++) {
    if (A[p]) { for (let c = 0; c < 3; c++) cover[p * 3 + c] = col[p * 3 + c]; ca[p] = 255; }
    else if (B[p]) { for (let c = 0; c < 3; c++) cover[p * 3 + c] = lit[p * 3 + c] * g[p * 3 + c]; ca[p] = 255; }
  }
  await writeRGBA(`${OUT}/playground-strip-off.png`, cover, ca);
  await maskPng(`${OUT}/playground-A.png`, A); await maskPng(`${OUT}/playground-B.png`, B);
  report.playground = { space: "station px (scene = 818.06 + 0.38848 x, 247.48 + 0.38848 y)", A: count(A), B: count(B), cover: rep, ends: log.filter((l) => !l.skip).length, skipped: log.filter((l) => l.skip).length, endsLog: log };
}

for (const [id, r] of Object.entries(report)) console.log(id.padEnd(12), JSON.stringify({ A: r.A, B: r.B, rowsReshaped: r.ends, rowsSkipped: r.skipped, grain: r.cover?.grain, corePx: r.cover?.corePx }));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1) + "\n");

if (INSTALL) {
  mkdirSync(`${V2}/m15j`, { recursive: true });
  const files = ["educational-strip-off.png", "educational-rest-ends.png", "engineering-rest-ends.png", "playground-strip-off.png"];
  for (const f of files) copyFileSync(`${OUT}/${f}`, `${V2}/m15j/${f}`);
  const crops = {};
  for (const f of files.slice(0, 3)) crops[`/scene/v2/m15j/${f}`] = { src: `/scene/v2/m14i2/m15j-${f}`, ...(await crop(`${V2}/m15j/${f}`, `m15j-${f}`)) };
  writeFileSync(`${OUT}/crops.json`, JSON.stringify(crops, null, 1) + "\n");
  console.log("installed", files.join(", "), "\ncrops", JSON.stringify(crops));
}
