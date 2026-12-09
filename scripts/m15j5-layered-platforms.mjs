// M1.5J.5: layered platform fronts (Educational, Engineering, Playground). Node and sharp only.
//
//   node scripts/m15j5-layered-platforms.mjs [station ...]     candidates -> docs/m1.5j/work/layered-platforms/candidates/
//   node scripts/m15j5-layered-platforms.mjs --install         also writes public/scene/v2/m15j5/ and their crops
//
// The approved station artwork is the powered state: its tube is lit and the tube's light is painted onto the stone
// round it (the "light pool"). At rest each front now shows a resting layer, drawn over the station and uncovered by
// the station's existing power sequence, so powered nothing changes:
//
//   resting stone  The same pixels with the tube's light divided out, and the tube itself replaced by stone (and by
//                  the course joint it sits in, where it sits in one). No light is left to hide, so there is no cover,
//                  no slot and no pool edge.
//   powered light  The approved artwork itself, under the resting layer: the power front (Educational, Engineering)
//                  or the strips' cross-fade (Playground) uncovers it, so the light arrives with the energy.
//
// The light is estimated in log RGB, relative to an unlit target T: T is the stone round the pool, carried smoothly
// across it (a membrane, Dirichlet on the unlit stone, Neumann at the silhouette). log(I) - T is the light plus the
// stone's own texture; the light is the separable part a_c(v) * e(u) in the tube's frame (u along the tube, v across
// it), with e(u) median-smoothed (block joints and the channel are narrower than its window, so they stay texture) and
// a_c(v) smoothed lightly. Subtracting only that keeps every pixel's texture, crack and joint. Where the tube has
// saturated the stone (the band), nothing is left to recover: the band is rebuilt from the de-lit stone beside it (its
// low frequencies interpolated across, the joint's measured profile, and grain taken from de-lit stone a band's height
// away at a drifting offset, so it neither mirrors nor repeats).
//
// Inputs (read only): docs/m1.5j/work/platform-seams/captures/grid-no-strip-off.png (the scene at rest at 30a0836,
// 1672 x 941, reduced motion, on the pixel grid, the unpowered covers hidden: the lit stone), the approved station and
// cover images, and Playground's station image (its own px, 2.574 per scene px).
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

sharp.cache(false);
const V2 = "public/scene/v2";
const WORK = "docs/m1.5j/work/layered-platforms";
const OUT = `${WORK}/candidates`;
const INSTALL = process.argv.includes("--install");
const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--"));
mkdirSync(OUT, { recursive: true });
const LIT_CAPTURE = "docs/m1.5j/work/platform-seams/captures/grid-no-strip-off.png";

const load = async (f) => {
  const { data, info } = await sharp(readFileSync(f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};
const smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const median = (a) => { const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
// Deterministic noise (the band's grain offsets).
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

/**
 * Per station, in its own px. tube: [x0, x1] where it is lit, and its centre line yc(x) = c0 + c1 (x - xm) + c2 (x - xm)^2.
 * band: rows of the band, about yc (up, down), and how far it runs past the tube's ends (ext). box: the light's
 * box (x0, y0, x1, y1, inclusive); fixed: the box sides where the stone beyond is unlit (Dirichlet); taper: per side, the
 * px over which the removal fades to nothing at the box's edge (0: none, where the stone ends there). joint: the course joint the tube sits in, if any: its centre's offset
 * from yc, and columns beyond the tube where it is unlit (its profile is measured there). grain: the band's grain
 * strength (1 = the stone's). sigmaE: e(u)'s median window. cover / coverSpace: the approved cover the new layer replaces
 * (it is kept outside the box).
 */
const STATIONS = {
  educational: {
    space: "scene",
    lit: LIT_CAPTURE,
    alpha: `${V2}/m14ab/educational.png`,
    cover: `${V2}/m14ab/educational-strip-off.png`,
    tube: { x0: 757, x1: 919, xm: 837.5, c: [460.26, 1.5007e-3, -3.6093e-4] },
    band: { up: 5, down: 5, ext: 5 },
    grainFrom: { up: 24, down: 14 },
    reach: 7,
    resSigma: 6,
    chromaSigma: 2.5,
    box: { x0: 731, y0: 439, x1: 938, y1: 497 },
    fixed: { left: true, right: true, top: false, bottom: false },
    taper: { left: 5, right: 5, top: 3, bottom: 0 },
    joint: { off: 0.8, cols: [[924, 942]] },
    grain: 1,
    medE: 15,
    seed: 11,
  },
  playground: {
    // Station px (stations/playground.png, drawn at 0.38848): the station's own frame, as its approved overlay.
    space: "station",
    lit: `${V2}/stations/playground.png`,
    alpha: `${V2}/stations/playground.png`,
    cover: `${V2}/m14e1/playground-strip-off.png`,
    solid: 0.97,
    edgeAlpha: "station",
    tube: { x0: 822, x1: 1094, xm: 959, c: [713.826, 3.31761e-2, -2.01895e-4] },
    band: { up: 10, down: 12, ext: 8 },
    grainFrom: { up: -26, down: 22 },
    grainBox: [5, 3],
    reach: 26,
    resSigma: 12,
    chromaSigma: 3,
    box: { x0: 778, y0: 640, x1: 1140, y1: 772 },
    fixed: { left: true, right: true, top: false, bottom: false },
    taper: { left: 12, right: 12, top: 8, bottom: 0 },
    // The tube lies on the upper course, just above the joint: the joint is 7.4 px below yc at the tube's left end and
    // 5.0 at its right (measured on both sides); its profile (the dark gap and the lit bevel under it) is measured
    // right of the tube, on its own line.
    joint: { off: [811, 7.4, 1102, 5.0], cols: [[1104, 1160, 719.2, 718.0]] },
    grain: 1,
    medE: 31,
    seed: 37,
    // The second strip (part 1): the foot of the lower course's last two blocks, where the face turns away. Its light
    // pool covers both blocks up to the course's top edge (boxTop, a line: the box's top follows it). There is no
    // stone below the tube (the silhouette is 4-5 px under it), so its band is rebuilt from the stone above down to
    // the silhouette's edge (bandToEdge), and its grain comes from above for both halves.
    extra: [
      {
        tube: { x0: 1380, x1: 1424, xm: 1402, c: [729.98, -0.3645, -4.07e-3] },
        band: { up: 4, down: 8, ext: 3 },
        bandToEdge: true,
        grainFrom: { up: -13, down: -17 },
        grainBox: [4, 2],
        reach: 20,
        resSigma: 8,
        chromaSigma: 3,
        box: { x0: 1346, y0: 650, x1: 1442, y1: 752 },
        boxTop: [1353, 674, 1430, 653],
        fixed: { left: true, right: false, top: false, bottom: false },
        taper: { left: 8, right: 0, top: 5, bottom: 0 },
        joint: null,
        medE: 15,
        seed: 41,
        // Above the box, the approved cover also hid a glint where the block joint meets the course's top bevel (a
        // grey patch at rest): there the bevel is carried across from its own px either side, along its slope.
        bevel: { x0: 1365, x1: 1398, slope: -0.273 },
      },
    ],
  },
  engineering: {
    space: "scene",
    lit: LIT_CAPTURE,
    alpha: `${V2}/m14f1/engineering.png`,
    cover: `${V2}/m14ac/engineering-strip-off.png`,
    tube: { x0: 362, x1: 466, xm: 414, c: [534.34, 2.9634e-4, -4.2009e-4] },
    band: { up: 4, down: 5, ext: 5 },
    grainFrom: { up: -12, down: 8 },
    reach: 10,
    resSigma: 6,
    chromaSigma: 2.5,
    box: { x0: 331, y0: 505, x1: 501, y1: 551 },
    fixed: { left: true, right: true, top: false, bottom: false },
    taper: { left: 6, right: 6, top: 3, bottom: 0 },
    joint: null,
    grain: 1,
    medE: 15,
    seed: 23,
  },
};

/** The scene's or station's lit pixels and the station's alpha, as Float32 log RGB planes. */
async function inputs(cfg) {
  const lit = await load(cfg.lit), al = await load(cfg.alpha);
  const { w, h } = lit, n = w * h;
  const L = [0, 1, 2].map(() => new Float32Array(n)), A = new Float32Array(n);
  for (let p = 0; p < n; p++) { for (let c = 0; c < 3; c++) L[c][p] = Math.log(lit.data[p * 4 + c] + 3); A[p] = al.data[p * 4 + 3] / 255; }
  return { w, h, L, A, lit };
}

function build(cfg, { w, h, L, A, lit }) {
  const { box, tube, band } = cfg;
  const yc = (x) => tube.c[0] + tube.c[1] * (x - tube.xm) + tube.c[2] * (x - tube.xm) ** 2;
  const idx = (x, y) => y * w + x;
  // boxTop: the box's top as a line through [xa, ya] and [xb, yb] (else box.y0).
  const topAt = (x) => (cfg.boxTop ? Math.max(box.y0, cfg.boxTop[1] + ((cfg.boxTop[3] - cfg.boxTop[1]) * (x - cfg.boxTop[0])) / (cfg.boxTop[2] - cfg.boxTop[0])) : box.y0);
  const inBox = (x, y) => x >= box.x0 && x <= box.x1 && y >= topAt(x) && y <= box.y1;
  const solid = cfg.solid ?? 0.999;
  const stone = (x, y) => A[idx(x, y)] >= solid && A[idx(x - 1, y)] >= solid && A[idx(x + 1, y)] >= solid && A[idx(x, y - 1)] >= solid && A[idx(x, y + 1)] >= solid;
  // The joint's centre line in the band: yc plus an offset, constant or linear in x ([xa, offA, xb, offB]).
  const jOff = (x) => { const o = cfg.joint?.off ?? 0; return typeof o === "number" ? o : o[1] + ((o[3] - o[1]) * (x - o[0])) / (o[2] - o[0]); };
  // 1 along the tube and up to `reach` px past its ends, falling to 0 over the next `reach` px.
  const reachAt = (x) => smoothstep(1 - (tube.x0 - cfg.reach - x) / cfg.reach) * smoothstep(1 - (x - tube.x1 - cfg.reach) / cfg.reach);
  const inBand = (x, y) => x >= tube.x0 - band.ext && x <= tube.x1 + band.ext && y - yc(x) >= -band.up - 0.5 && y - yc(x) <= band.down + 0.5;

  // ---- T: the unlit stone carried across the box (log RGB). Dirichlet values: the stone beyond the fixed sides, lightly smoothed.
  const M = 4;
  const bx0 = box.x0 - M, by0 = box.y0 - M, bw = box.x1 - box.x0 + 1 + 2 * M, bh = box.y1 - box.y0 + 1 + 2 * M;
  const at = (x, y) => (y - by0) * bw + (x - bx0);
  const kind = new Uint8Array(bw * bh); // 0 none (Neumann), 1 unknown, 2 fixed
  for (let y = by0; y < by0 + bh; y++) for (let x = bx0; x < bx0 + bw; x++) {
    if (!stone(x, y)) continue;
    if (inBox(x, y)) kind[at(x, y)] = 1;
    else if ((x < box.x0 && cfg.fixed.left) || (x > box.x1 && cfg.fixed.right) || (y < box.y0 && cfg.fixed.top) || (y > box.y1 && cfg.fixed.bottom)) kind[at(x, y)] = 2;
  }
  const T = [0, 1, 2].map(() => new Float32Array(bw * bh));
  for (let c = 0; c < 3; c++) {
    // Fixed values: a 5 x 3 mean over fixed neighbours (texture down, the profile across the side kept).
    for (let y = by0; y < by0 + bh; y++) for (let x = bx0; x < bx0 + bw; x++) {
      const q = at(x, y);
      if (kind[q] === 2) { let s = 0, k = 0; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const xx = x + i, yy = y + j; if (xx < bx0 || yy < by0 || xx >= bx0 + bw || yy >= by0 + bh || kind[at(xx, yy)] !== 2) continue; s += L[c][idx(xx, yy)]; k++; } T[c][q] = s / k; }
    }
    // Start from the row mean of the fixed values; then SOR.
    let fixedMean = 0, fk = 0; for (let q = 0; q < bw * bh; q++) if (kind[q] === 2) { fixedMean += T[c][q]; fk++; }
    fixedMean /= fk;
    for (let q = 0; q < bw * bh; q++) if (kind[q] === 1) T[c][q] = fixedMean;
    for (let it = 0; it < 4000; it++) {
      let delta = 0;
      for (let y = by0; y < by0 + bh; y++) for (let x = bx0; x < bx0 + bw; x++) {
        const q = at(x, y); if (kind[q] !== 1) continue;
        let s = 0, k = 0;
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + i, yy = y + j; if (xx < bx0 || yy < by0 || xx >= bx0 + bw || yy >= by0 + bh) continue; const r = at(xx, yy); if (!kind[r]) continue; s += T[c][r]; k++; }
        if (!k) continue;
        const v = T[c][q] + 1.9 * (s / k - T[c][q]); delta = Math.max(delta, Math.abs(v - T[c][q])); T[c][q] = v;
      }
      if (delta < 1e-5) break;
    }
  }

  // ---- The light: a_c(v) * e(u) on the box's stone outside the band, in the tube's frame.
  let ycMin = Infinity, ycMax = -Infinity; for (let x = box.x0; x <= box.x1; x++) { ycMin = Math.min(ycMin, yc(x)); ycMax = Math.max(ycMax, yc(x)); }
  const V0 = Math.floor(box.y0 - ycMax) - 2, NV = Math.ceil(box.y1 - ycMin) - V0 + 3; // v bins (1 px), covering the box
  const vbin = (x, y) => Math.round(y - yc(x)) - V0;
  const NU = box.x1 - box.x0 + 1;
  const pix = []; // [x, y, D0, D1, D2]
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
    if (!inBox(x, y) || !stone(x, y) || inBand(x, y)) continue;
    const q = at(x, y), [r, g, b] = [0, 1, 2].map((c) => L[c][idx(x, y)] - T[c][q]);
    pix.push([x, y, (r + g + b) / 3, r - g, g - b]);
  }
  const fit = (half) => {
    const P = pix.filter(([x, y]) => (half < 0 ? y - yc(x) < 0 : y - yc(x) > 0));
    let e = new Float64Array(NU).fill(1);
    let a = [0, 1, 2].map(() => new Float64Array(NV));
    for (let it = 0; it < 12; it++) {
      const sa = [0, 1, 2].map(() => new Float64Array(NV)), sw = new Float64Array(NV);
      for (const [x, y, ...D] of P) { const v = vbin(x, y), u = x - box.x0; sa[0][v] += e[u] * D[0]; sw[v] += e[u] * e[u]; }
      a = sa.map((s) => s.map((v, i) => (sw[i] > 1e-6 ? v / sw[i] : 0)));
      // a(v): 3-row median, then a light [1 2 1] smoothing; never negative (the light only adds).
      a = a.map((col) => { const m = col.map((_, i) => median([col[i - 1], col[i], col[i + 1]].filter((v) => v !== undefined))); return m.map((_, i) => Math.max(0, ((m[i - 1] ?? m[i]) + 2 * m[i] + (m[i + 1] ?? m[i])) / 4)); });
      const se = new Float64Array(NU), ww = new Float64Array(NU);
      for (const [x, y, ...D] of P) { const v = vbin(x, y), u = x - box.x0; se[u] += a[0][v] * D[0]; ww[u] += a[0][v] * a[0][v]; }
      const raw = Array.from(se, (s, i) => (ww[i] > 1e-6 ? s / ww[i] : NaN));
      const r = cfg.medE >> 1;
      const med = raw.map((_, i) => median(raw.slice(Math.max(0, i - r), i + r + 1)));
      // Nothing beyond the light's reach past the tube's ends (there, the stone's own variation is not light).
      e = Float64Array.from(med, (v, i) => { const g = [med[i - 1], v, med[i + 1]].filter(Number.isFinite); return (Math.max(0, Math.min(1.25, g.reduce((s, x) => s + x, 0) / (g.length || 1))) || 0) * reachAt(i + box.x0); });
      // Scale: e is 1 on the middle of the tube.
      const mid = median(Array.from(e.slice(tube.x0 - box.x0 + 10, tube.x1 - box.x0 - 10)));
      if (mid > 0) { e = e.map((v) => v / mid); a = a.map((col) => col.map((v) => v * mid)); }
    }
    return { a, e };
  };
  const up = fit(-1), down = fit(1);
  const rank1 = (x, y, c) => { const s = y - yc(x) < 0 ? up : down; return s.a[c][Math.max(0, Math.min(NV - 1, vbin(x, y)))] * s.e[x - box.x0]; };

  // Brightness: what the separable part leaves (the light is not quite separable: stronger mid-tube, rounder at the
  // ends), its low frequencies (Gaussian, sigma cfg.resSigma) where brighter than the target; darker stays.
  // Colour (red - green, green - blue): the stone's own colour varies little at small scale, so the light's tint is
  // the deviation from the target's, lightly smoothed (sigma cfg.chromaSigma), where it is warmer; a cooler tint (the
  // globe's cyan) is not the tube's and stays.
  const Lres = [0, 1, 2].map(() => new Float32Array(bw * bh));
  {
    const res = [0, 1, 2].map(() => new Float32Array(bw * bh)), ok = new Uint8Array(bw * bh);
    for (const [x, y, ...D] of pix) { const q = at(x, y); ok[q] = 1; res[0][q] = D[0] - rank1(x, y, 0); res[1][q] = D[1]; res[2][q] = D[2]; }
    for (let c = 0; c < 3; c++) {
      const s = c ? cfg.chromaSigma : cfg.resSigma, r = Math.ceil(2.5 * s), k = []; for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * s * s)));
      const tmp = new Float32Array(bw * bh), tw = new Float32Array(bw * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let a = 0, ww = 0; for (let i = -r; i <= r; i++) { const xx = x + i; if (xx < 0 || xx >= bw || !ok[y * bw + xx]) continue; a += res[c][y * bw + xx] * k[i + r]; ww += k[i + r]; } tmp[y * bw + x] = a; tw[y * bw + x] = ww; }
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let a = 0, ww = 0; for (let j = -r; j <= r; j++) { const yy = y + j; if (yy < 0 || yy >= bh) continue; a += tmp[yy * bw + x] * k[j + r]; ww += tw[yy * bw + x] * k[j + r]; } Lres[c][y * bw + x] = ww > 1e-3 ? Math.max(0, a / ww) : 0; }
    }
  }

  // Taper at the fixed sides (the removal is nothing at the box's edge there).
  const taper = (x, y) => {
    let t = 1;
    const k = cfg.taper;
    if (k.left) t = Math.min(t, smoothstep((x - box.x0) / k.left));
    if (k.right) t = Math.min(t, smoothstep((box.x1 - x) / k.right));
    if (k.top) t = Math.min(t, smoothstep((y - topAt(x)) / k.top));
    if (k.bottom) t = Math.min(t, smoothstep((box.y1 - y) / k.bottom));
    return t;
  };
  const light = (x, y, c) => ((c ? 0 : rank1(x, y, 0)) + Lres[c][at(x, y)] * reachAt(x)) * taper(x, y);

  // ---- De-lit stone (log), on every pixel of the box the station covers (its silhouette's edge by its alpha).
  const Dl = [0, 1, 2].map(() => new Float32Array(bw * bh).fill(NaN));
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
    const a = A[idx(x, y)]; if (a <= 0 || !inBox(x, y)) continue;
    // In the opponent space: brightness minus the light; each tint minus the light's, but never cooler than the cooler
    // of the pixel's own and the target's (a small warm highlight must not turn blue).
    const q = at(x, y), [R0, G0, B0] = [0, 1, 2].map((c) => L[c][idx(x, y)]);
    const [l, rg, gb] = [0, 1, 2].map((c) => a * light(x, y, c));
    let lo = (R0 + G0 + B0) / 3 - l, rgo = R0 - G0 - rg, gbo = G0 - B0 - gb;
    if (kind[q]) { rgo = Math.max(rgo, Math.min(R0 - G0, T[0][q] - T[1][q] - 0.04)); gbo = Math.max(gbo, Math.min(G0 - B0, T[1][q] - T[2][q] - 0.04)); }
    const rgb = [lo + (2 * rgo + gbo) / 3, lo + (gbo - rgo) / 3, lo - (rgo + 2 * gbo) / 3];
    for (let c = 0; c < 3; c++) Dl[c][q] = rgb[c];
  }

  // ---- The band: rebuilt.
  const ext0 = tube.x0 - band.ext, ext1 = tube.x1 + band.ext;
  const top = (x) => Math.ceil(yc(x) - band.up - 0.5), bot = (x) => Math.floor(yc(x) + band.down + 0.5);
  const HB = band.up + band.down + 1;
  // Low frequencies above / below the band: per column, the mean of 3 rows, then smoothed along the tube (9 px).
  const edgeMean = (x, c, side) => { let s = 0, k = 0; for (let j = 1; j <= 3; j++) { const y = side < 0 ? top(x) - j : bot(x) + j; const v = Dl[c][at(x, y)]; if (Number.isFinite(v) && stone(x, y)) { s += v; k++; } } return k ? s / k : NaN; };
  const lowAt = (c, side) => { const raw = []; for (let x = ext0 - 6; x <= ext1 + 6; x++) raw.push(edgeMean(x, c, side)); const f = []; for (let i = 0; i < raw.length; i++) { let s = 0, k = 0; for (let j = -4; j <= 4; j++) if (Number.isFinite(raw[i + j])) { s += raw[i + j]; k++; } f.push(k ? s / k : NaN); } return (x) => f[x - (ext0 - 6)]; };
  const lowUp = [0, 1, 2].map((c) => lowAt(c, -1)), lowDn = [0, 1, 2].map((c) => lowAt(c, 1));
  // The joint's profile (log, per channel, by offset from its centre line, every quarter px), measured where it is
  // unlit, against the straight interpolation between the rows R + 1 above and below; sampled and applied at sub-pixel
  // offsets, so the rebuilt joint follows the curve without steps.
  const R = (HB >> 1) + 2, JS = 4, sampleL = (c, x, yf) => { const y0 = Math.floor(yf), t = yf - y0; return L[c][idx(x, y0)] * (1 - t) + L[c][idx(x, y0 + 1)] * t; };
  const jointProfile = [0, 1, 2].map(() => new Float64Array(2 * R * JS + 1));
  if (cfg.joint) {
    for (let c = 0; c < 3; c++) for (let k = -R * JS; k <= R * JS; k++) {
      const vals = [];
      for (const [a0, a1, y0, y1] of cfg.joint.cols) for (let x = a0; x <= a1; x++) {
        // Measured on its own line where given ([x0, x1, y at x0, y at x1]), else on yc's.
        const jc = y0 === undefined ? yc(x) + jOff(x) : y0 + ((y1 - y0) * (x - a0)) / (a1 - a0), la = sampleL(c, x, jc - R - 1), lb = sampleL(c, x, jc + R + 1), t = (k / JS + R + 1) / (2 * R + 2);
        vals.push(sampleL(c, x, jc + k / JS) - (la + (lb - la) * t));
      }
      jointProfile[c][k + R * JS] = median(vals);
    }
  }
  const joint = (c, k) => { const f = (k + R) * JS; if (f < 0 || f >= 2 * R * JS) return 0; const i = Math.floor(f), t = f - i; return jointProfile[c][i] * (1 - t) + jointProfile[c][i + 1] * t; };
  // Grain: the de-lit stone minus its local mean (5 x 3, or cfg.grainBox's half sizes), from rows cfg.grainFrom away (for the band's upper and lower half;
  // clean stone, off the face's edges and the joint), at a horizontal offset that drifts (re-drawn every 17 px,
  // cross-faded over 6).
  const [gx, gy] = cfg.grainBox ?? [2, 1];
  const grainAt = (c, x, y) => { const v = Dl[c][at(x, y)]; if (!Number.isFinite(v)) return NaN; let s = 0, k = 0; for (let j = -gy; j <= gy; j++) for (let i = -gx; i <= gx; i++) { const u = Dl[c][at(x + i, y + j)]; if (Number.isFinite(u)) { s += u; k++; } } return v - s / k; };
  const rand = rng(cfg.seed), knots = [];
  for (let x = ext0 - 20; x <= ext1 + 40; x += 17) knots.push({ x, d: Math.round((rand() - 0.5) * 30) });
  const offset = (x) => { const i = Math.max(0, Math.min(knots.length - 2, Math.floor((x - knots[0].x) / 17))); const t = smoothstep((x - knots[i].x - 5.5) / 6); return [knots[i].d, knots[i + 1].d, t]; };

  const out = [0, 1, 2].map((c) => Float32Array.from(Dl[c]));
  const bandMask = new Uint8Array(bw * bh);
  for (let x = ext0; x <= ext1; x++) {
    const t0 = top(x), t1 = bot(x);
    // Ends: the band narrows to nothing past the tube's ends (the rebuilt stone fades into the de-lit stone).
    const endW = Math.min(smoothstep((x - ext0 + 0.5) / 3), smoothstep((ext1 - x + 0.5) / 3));
    for (let y = t0 - 2; y <= t1 + 2; y++) {
      // bandToEdge: to the silhouette's edge (its partly covered px too), where there is no stone below the band.
      const q = at(x, y); if (!Number.isFinite(Dl[0][q]) || A[idx(x, y)] < (cfg.bandToEdge ? 1e-3 : solid)) continue;
      const inside = y >= t0 && y <= t1;
      const wgt = endW * (inside ? 1 : y < t0 ? 1 - (t0 - y) / 3 : 1 - (y - t1) / 3);
      if (wgt <= 0) continue;
      const tt = (y - t0 + 1) / (t1 - t0 + 2);
      const dy = y - yc(x) < 0 ? cfg.grainFrom.up : cfg.grainFrom.down;
      const [d0, d1, s] = offset(x);
      // Brightness from the stone above and below; tint from the unlit target (the rows next to the tube keep a
      // little of the light's tint, which the band must not inherit).
      // No stone below (bandToEdge): the stone above carries on down.
      const lo = (c) => lowUp[c](x), hi = (c) => (Number.isFinite(lowDn[c](x)) ? lowDn[c](x) : lowUp[c](x));
      const lum = [0, 1, 2].reduce((s, c) => s + lo(c) + (hi(c) - lo(c)) * tt, 0) / 3;
      const tm = (T[0][q] + T[1][q] + T[2][q]) / 3;
      for (let c = 0; c < 3; c++) {
        const lu = lo(c), ld = hi(c);
        let v = kind[q] ? lum + T[c][q] - tm : lu + (ld - lu) * tt;
        if (cfg.joint) v += joint(c, y - (yc(x) + jOff(x)));
        const g0 = grainAt(c, x + d0, y + dy), g1 = grainAt(c, x + d1, y + dy);
        const g = Number.isFinite(g0) && Number.isFinite(g1) ? g0 + (g1 - g0) * s : Number.isFinite(g0) ? g0 : Number.isFinite(g1) ? g1 : 0;
        v += cfg.grain * g;
        out[c][q] = Dl[c][q] + (v - Dl[c][q]) * wgt;
      }
      if (inside) bandMask[q] = 1;
    }
  }
  if (process.env.PROBE) for (const [px, py] of JSON.parse(process.env.PROBE)) { const q = at(px, py), [r, g, b] = [0, 1, 2].map((c) => L[c][idx(px, py)] - T[c][q]); console.error("probe", px, py, "T", [0, 1, 2].map((c) => Math.exp(T[c][q]).toFixed(1)).join(","), "D_l", ((r + g + b) / 3).toFixed(3), "rank1", rank1(px, py, 0).toFixed(3), "Lres", [0, 1, 2].map((c) => Lres[c][q].toFixed(3)).join(","), "light", [0, 1, 2].map((c) => light(px, py, c).toFixed(3)).join(",")); }
  return { out, bw, bh, bx0, by0, kind, up, down, T, Dl, bandMask, yc, inBox };
}

/**
 * RGBA full frame: the approved cover outside the boxes; the resting stone (opaque) on the station's pixels inside
 * them. regions: [cfg, build result] per box (the station's, then its extra ones).
 */
async function compose(name, cfg, inp, regions) {
  const cover = await load(cfg.cover);
  const { w, h } = inp, rgba = Buffer.from(cover.data);
  let changed = 0;
  for (const [{ box }, r] of regions) for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) {
    if (!r.inBox(x, y)) continue;
    const p = y * w + x, q = (y - r.by0) * r.bw + (x - r.bx0);
    // Inside the box the new layer replaces the cover entirely (it was the band's unpowered fill).
    rgba[p * 4 + 3] = 0;
    if (inp.A[p] <= 0) continue;
    const v = [0, 1, 2].map((c) => Math.max(0, Math.min(255, Math.round(Math.exp(r.out[c][q]) - 3))));
    for (let c = 0; c < 3; c++) rgba[p * 4 + c] = v[c];
    // "station": the station's own alpha at its silhouette (a layer in its px, over the station itself); else opaque
    // (the layer stands for the whole resting scene there).
    rgba[p * 4 + 3] = cfg.edgeAlpha === "station" ? Math.round(inp.A[p] * 255 >= 0.97 * 255 ? 255 : inp.A[p] * 255) : 255;
    if (v.some((vv, c) => vv !== inp.lit.data[p * 4 + c])) changed++;
  }
  // bevel: the cover's px above a region's box, between x0 and x1, become the bevel interpolated along its slope.
  const sample = (c, x, yf) => { const y0 = Math.floor(yf), t = yf - y0; return inp.lit.data[(y0 * w + x) * 4 + c] * (1 - t) + inp.lit.data[((y0 + 1) * w + x) * 4 + c] * t; };
  for (const [{ box, bevel: b }, r] of regions) if (b) for (let y = box.y0 - 12; y <= box.y1; y++) for (let x = b.x0 + 1; x < b.x1; x++) {
    const p = y * w + x; if (r.inBox(x, y) || !cover.data[p * 4 + 3] || inp.A[p] < 0.97) continue;
    const t = (x - b.x0) / (b.x1 - b.x0);
    for (let c = 0; c < 3; c++) rgba[p * 4 + c] = Math.round(sample(c, b.x0, y + b.slope * (b.x0 - x)) * (1 - t) + sample(c, b.x1, y + b.slope * (b.x1 - x)) * t);
    rgba[p * 4 + 3] = 255; changed++;
  }
  const file = `${OUT}/${name}-rest.png`;
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(file);
  // Preview: the rest layer over the lit scene.
  const prev = Buffer.from(inp.lit.data);
  for (let p = 0; p < w * h; p++) if (rgba[p * 4 + 3]) { const a = rgba[p * 4 + 3] / 255; for (let c = 0; c < 3; c++) prev[p * 4 + c] = Math.round(rgba[p * 4 + c] * a + prev[p * 4 + c] * (1 - a)); }
  await sharp(prev, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${OUT}/${name}-preview.png`);
  return { file, changed };
}

const report = {};
for (const [name, cfg] of Object.entries(STATIONS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const inp = await inputs(cfg);
  const regions = [cfg, ...(cfg.extra ?? []).map((e) => ({ ...cfg, extra: undefined, boxTop: undefined, bandToEdge: false, grainBox: undefined, ...e }))].map((c) => [c, build(c, inp)]);
  const { file, changed } = await compose(name, cfg, inp, regions);
  const peak = (s) => [0, 1, 2].map((c) => Math.max(...s.a[c]).toFixed(2));
  report[name] = { file, changed, light: regions.map(([, r]) => ({ peakUp: peak(r.up), peakDown: peak(r.down) })) };
}
console.log(JSON.stringify(report, null, 1));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

// ---- Install: public/scene/v2/m15j5/<station>-rest.png; for the scene-px layers (Educational, Engineering) also
// their crop, as scripts/m14i2-crop.py makes them (the smallest rectangle holding every pixel with alpha > 0, widened
// by 2 transparent px, copied losslessly), for components/lab/scene-crops.ts.
if (INSTALL) {
  mkdirSync(`${V2}/m15j5`, { recursive: true });
  const crops = {};
  for (const name of Object.keys(report)) {
    const src = `${V2}/m15j5/${name}-rest.png`;
    writeFileSync(src, readFileSync(report[name].file));
    if (STATIONS[name].space !== "scene") continue;
    const { data, w, h } = await load(src);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const r = { x: Math.max(0, x0 - 2), y: Math.max(0, y0 - 2) };
    r.w = Math.min(w, x1 + 3) - r.x; r.h = Math.min(h, y1 + 3) - r.y;
    await sharp(readFileSync(src)).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(`${V2}/m14i2/m15j5-${name}-rest.png`);
    crops[`/scene/v2/m15j5/${name}-rest.png`] = { src: `/scene/v2/m14i2/m15j5-${name}-rest.png`, ...r };
  }
  writeFileSync(`${OUT}/crops.json`, JSON.stringify(crops, null, 1) + "\n");
  console.log("installed", Object.keys(report).join(", "), "\ncrops", JSON.stringify(crops));
}
