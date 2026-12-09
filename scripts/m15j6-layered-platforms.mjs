// M1.5J.6: layered platform fronts for Creative Studio and Experience (M1.5J.5's method, adapted). Node and sharp only.
//
//   node scripts/m15j6-layered-platforms.mjs [station ...]     candidates -> docs/m1.5j/work/layered-platforms/remaining/candidates/
//   node scripts/m15j6-layered-platforms.mjs --install         also writes public/scene/v2/m15j6/ and their crops
//
// As for Educational, Engineering and Playground (scripts/m15j5-layered-platforms.mjs, docs/m1.5j/LAYERED-PLATFORMS.md):
// the approved station artwork is the powered state, its strips lit and their light painted onto the stone (the light
// pool). At rest each strip part now shows a resting layer drawn over the station, uncovered by the station's existing
// power fronts, so powered nothing changes:
//
//   resting stone  The same pixels with the strip's light divided out, and the strip itself replaced by the platform's
//                  own unlit foot. No light is left to hide, so there is no cover, no slot and no pool edge.
//   powered light  The approved artwork itself, under the resting layer.
//
// What differs from M1.5J.5: these strips run along the very foot of the stone, where the silhouette ends (there is no
// stone below them), so the geometry is measured from the foot, not from a tube's centre line:
//
//   d          a pixel's height above the silhouette's bottom edge in its column (sub-pixel, from the station's alpha)
//   the light  a_c(d) * e(x) (the pool's falloff with height, times its strength along the strip), fitted in log RGB
//              against an unlit target T (a membrane from the stone round the pool: the stone above the pool's reach,
//              where `fixed.top`, and beyond its unlit sides), then its low-frequency rest where brighter than T and
//              its warm tint where warmer, as M1.5J.5
//   the band   the rows d <= H(x) (the strip, and on Experience the ledge it lights): rebuilt from the same platform's
//              own unlit foot (`foot.src`: columns where no strip is), column by column at a drifting offset, scaled
//              to the band's height, relative to the stone above it (its shadow and edge line carried over; its
//              brightness the de-lit stone's own). At the silhouette's antialiased edge it is composited over the
//              floor below, as the station is.
//
// Inputs (read only): docs/m1.5j/work/layered-platforms/remaining/captures/grid-lit-nofg.png (the scene at rest at the
// M1.5J.5 candidate, 1672 x 941, reduced motion, on the pixel grid, with the two stations' unpowered covers and the
// foreground hidden: the lit stone, nothing in front of it), the approved station images (their alpha) and covers.
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

sharp.cache(false);
const V2 = "public/scene/v2";
const WORK = "docs/m1.5j/work/layered-platforms/remaining";
const OUT = `${WORK}/candidates`;
const DIR = "m15j6";
const INSTALL = process.argv.includes("--install");
const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--"));
mkdirSync(OUT, { recursive: true });
const LIT = `${WORK}/captures/grid-lit-nofg.png`;

const load = async (f) => {
  const { data, info } = await sharp(readFileSync(f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};
const smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const median = (a) => { const s = a.filter((v) => Number.isFinite(v)).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
/** Piecewise-linear in x through [[x, v], ...] (constant beyond the ends); a number is a constant. */
const knots = (k) => (typeof k === "number" ? () => k : (x) => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const t = (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t; } return k[k.length - 1][1]; });

/**
 * Per station: its regions, one per strip part (`part`: its index in PLATFORM_POWER). Each region:
 *   box       x0, x1 (inclusive) and y1 (below the silhouette); its top is `top` px above the foot (knots in x)
 *   led       [x0, x1]: where the strip is lit; `reach`: how far past its ends the pool may extend (then fades over as much)
 *   H         the band's height above the foot (knots); `ext`: how far the band runs past the strip's ends
 *   fixed     the box's sides where the stone beyond is unlit (the membrane's fixed values); taper: per side, the px
 *             over which the removal fades to nothing at the box's edge
 *   foot      the platform's own unlit foot: src [x0, x1] (columns), h (its height, the band's counterpart there);
 *             relative: 1, carried relative to the stone above (its shadow and edge as bright as that stone, against
 *             theirs there), 0, at its own brightness (where the stone above is much brighter than there, relative
 *             would turn the foot's edge into a lit rim), or { lum, tint } (knots); scale (knots): its height's scale
 *             (else H / h); tintOwn: how much of its own tint it keeps (1); run: its drifting runs' length (17 px);
 *             depth, cap, shade: its brightness against its own stone above scaled by depth, softly capped at cap,
 *             less a contact shadow growing to shade at the floor (log; M1.5J.6.1); grain: how much of the stone's
 *             texture just above the band is carried into it (M1.5J.6.1)
 *   medE, resSigma, chromaSigma: as M1.5J.5
 */
const STATIONS = {
  creative: {
    alpha: `${V2}/m14f/creative.png`,
    cover: `${V2}/m14aa/creative-strip-off.png`,
    // Lifted, the stone continues behind the books (M1.4J.3's fill) and the left strip's end there was unpowered by its
    // own small layer (creative-fill-off): its resting counterpart, the left region's de-lighting on the scene with the
    // fill over it, on the fill's own px (where the station has none) behind the books (to x1).
    fill: { image: `${V2}/m14j3/creative-fill.png`, region: "left", x0: 168, x1: 186, out: "creative-fill-rest" },
    regions: [
      {
        name: "right", part: 0,
        box: { x0: 366, x1: 512, y1: 800 }, top: 40,
        led: [388, 504], reach: 14, H: 5, ext: 6,
        fixed: { left: true, right: false, top: true }, taper: { left: 8, right: 0, top: 6 },
        foot: { src: [300, 382], h: 5, relative: 1 },
        medE: 15, resSigma: 6, chromaSigma: 2.5, seed: 51,
      },
      {
        name: "left", part: 2,
        box: { x0: 176, x1: 262, y1: 800 }, top: 44,
        led: [184, 229], reach: 14, H: 5, ext: 4,
        fixed: { left: false, right: true, top: true }, taper: { left: 0, right: 8, top: 6 },
        // The foot beside this strip has no recess (further on it has): its own neighbour, short of the steam the
        // station holds (x 270 on). Its tint is the stone's (the neighbour's foot is warmed by the strip's spill).
        foot: { src: [236, 269], h: 5, relative: 1, tintOwn: 0, run: 12 },
        medE: 15, resSigma: 6, chromaSigma: 2.5, seed: 53,
      },
    ],
  },
  experience: {
    alpha: `${V2}/m14f/experience.png`,
    cover: `${V2}/m14ac/experience-strip-off.png`,
    regions: [
      {
        name: "front", part: 0,
        box: { x0: 1188, x1: 1434, y1: 800 }, top: [[1196, 26], [1210, 30], [1220, 32], [1240, 36]],
        // ext: past the strip's end its spill has warmed the foot itself (below the light's fit): the band runs on to
        // where the foot is unspilled.
        led: [1196, 1402], reach: 16, H: [[1200, 20], [1216, 14], [1236, 12]], ext: 24,
        fixed: { left: false, right: true, top: true }, taper: { left: 0, right: 10, top: 6 },
        // The ledge the strip lights is a little taller than the plain foot beyond it; the foot is carried at its own
        // size (scale 1), the stone above continuing down over the rest.
        // M1.5J.6.1: at its own brightness (relative 0) the foot's groove (1-9 levels, under its own stone at ~25) read
        // as a near-black inserted band under these brightly lit blocks (~50-80). It is now carried relative to the
        // stone above (its brightness and tint), its shadow at 0.6 of its depth plus a contact shadow toward the floor,
        // its lip never brighter than that stone, with the stone's grain carried down; all of it easing back to the
        // natural foot by x 1430, where the stone above is as dark as the source's and the foot runs on unchanged.
        foot: {
          src: [1436, 1496], h: 9, scale: 1,
          relative: { lum: 1, tint: [[1398, 0.85], [1430, 0]] }, tintOwn: [[1398, 0], [1430, 1]],
          depth: [[1398, 0.6], [1430, 1]], cap: [[1398, -0.15], [1430, 1]], shade: [[1398, 0.75], [1430, 0]], grain: [[1398, 0.6], [1430, 0]],
        },
        medE: 21, resSigma: 8, chromaSigma: 3, seed: 61,
      },
      {
        name: "right", part: 3,
        box: { x0: 1562, x1: 1668, y1: 800 }, top: 30,
        led: [1580, 1648], reach: 12, H: [[1580, 10], [1636, 10], [1644, 13]], ext: 3,
        fixed: { left: true, right: false, top: true }, taper: { left: 8, right: 0, top: 5 },
        // Here the foot is brown, without the middle's cool edge: its own neighbourhood, short of the pool.
        foot: { src: [1522, 1568], h: 9, relative: 0 },
        medE: 15, resSigma: 6, chromaSigma: 2.5, seed: 67,
      },
    ],
  },
};

/** The lit scene (log RGB planes) and the station's alpha. */
async function inputs(cfg) {
  const lit = await load(LIT), al = await load(cfg.alpha);
  const { w, h } = lit, n = w * h;
  const L = [0, 1, 2].map(() => new Float32Array(n)), A = new Float32Array(n);
  for (let p = 0; p < n; p++) { for (let c = 0; c < 3; c++) L[c][p] = Math.log(lit.data[p * 4 + c] + 3); A[p] = al.data[p * 4 + 3] / 255; }
  return { w, h, L, A, lit };
}

/** The silhouette's bottom edge in column x (sub-pixel: the last solid row's bottom plus the partial cover below), or NaN. */
const edgeOf = ({ w, A }, x, y1) => {
  let ys = -1;
  for (let y = y1; y > y1 - 160; y--) if (A[y * w + x] >= 0.999) { ys = y; break; }
  if (ys < 0) return NaN;
  let e = ys + 1;
  for (let y = ys + 1; y <= ys + 3; y++) e += A[y * w + x];
  return e;
};

function build(cfg, inp) {
  const { w, L, A } = inp, { box } = cfg;
  const idx = (x, y) => y * w + x;
  const sampleL = (c, x, yf) => { const y0 = Math.floor(yf), t = yf - y0; return L[c][idx(x, y0)] * (1 - t) + L[c][idx(x, y0 + 1)] * t; };
  const Hk = knots(cfg.H), Tk = knots(cfg.top);
  const E = new Map();
  for (let x = box.x0 - 8; x <= box.x1 + 8; x++) E.set(x, edgeOf(inp, x, box.y1));
  const e = (x) => E.get(x) ?? NaN;
  const d = (x, y) => e(x) - (y + 0.5);
  const top = (x) => (Number.isFinite(e(x)) ? Math.ceil(e(x) - Tk(x)) : Infinity);
  const inBox = (x, y) => x >= box.x0 && x <= box.x1 && y >= top(x) && y <= box.y1;
  const stone = (x, y) => A[idx(x, y)] >= 0.999 && A[idx(x - 1, y)] >= 0.999 && A[idx(x + 1, y)] >= 0.999 && A[idx(x, y - 1)] >= 0.999 && A[idx(x, y + 1)] >= 0.999;
  const inBand = (x, y) => x >= cfg.led[0] - cfg.ext && x <= cfg.led[1] + cfg.ext && d(x, y) <= Hk(x) + 1.5;
  const reachAt = (x) => smoothstep(1 - (cfg.led[0] - cfg.reach - x) / cfg.reach) * smoothstep(1 - (x - cfg.led[1] - cfg.reach) / cfg.reach);

  // ---- T: the unlit stone carried across the box (log RGB), a membrane (SOR): fixed where the stone beyond the box is
  // unlit (a 5 x 3 mean of its fixed neighbours), free (Neumann) at the silhouette.
  let ymin = Infinity; for (let x = box.x0; x <= box.x1; x++) ymin = Math.min(ymin, top(x));
  const M = 4, bx0 = box.x0 - M, by0 = ymin - M, bw = box.x1 - box.x0 + 1 + 2 * M, bh = box.y1 - ymin + 1 + 2 * M;
  const at = (x, y) => (y - by0) * bw + (x - bx0);
  const kind = new Uint8Array(bw * bh);
  for (let y = by0; y < by0 + bh; y++) for (let x = bx0; x < bx0 + bw; x++) {
    if (!stone(x, y)) continue;
    if (inBox(x, y)) kind[at(x, y)] = 1;
    else if ((x < box.x0 && cfg.fixed.left) || (x > box.x1 && cfg.fixed.right) || (x >= box.x0 && x <= box.x1 && y < top(x) && cfg.fixed.top)) kind[at(x, y)] = 2;
  }
  const T = [0, 1, 2].map(() => new Float32Array(bw * bh));
  for (let c = 0; c < 3; c++) {
    for (let y = by0; y < by0 + bh; y++) for (let x = bx0; x < bx0 + bw; x++) {
      const q = at(x, y);
      if (kind[q] === 2) { let s = 0, k = 0; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const xx = x + i, yy = y + j; if (xx < bx0 || yy < by0 || xx >= bx0 + bw || yy >= by0 + bh || kind[at(xx, yy)] !== 2) continue; s += L[c][idx(xx, yy)]; k++; } T[c][q] = s / k; }
    }
    let fm = 0, fk = 0; for (let q = 0; q < bw * bh; q++) if (kind[q] === 2) { fm += T[c][q]; fk++; }
    fm /= fk;
    for (let q = 0; q < bw * bh; q++) if (kind[q] === 1) T[c][q] = fm;
    for (let it = 0; it < 6000; it++) {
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

  // ---- The light: a(d) * e(x) on the box's stone above the band.
  const NV = Math.ceil(Math.max(...Array.from({ length: box.x1 - box.x0 + 1 }, (_, i) => Tk(box.x0 + i)))) + 4;
  const vbin = (x, y) => Math.max(0, Math.min(NV - 1, Math.round(d(x, y))));
  const NU = box.x1 - box.x0 + 1;
  const pix = [];
  for (let y = by0; y < by0 + bh; y++) for (let x = box.x0; x <= box.x1; x++) {
    if (!inBox(x, y) || !stone(x, y) || inBand(x, y)) continue;
    const q = at(x, y), [r, g, b] = [0, 1, 2].map((c) => L[c][idx(x, y)] - T[c][q]);
    pix.push([x, y, (r + g + b) / 3, r - g, g - b]);
  }
  let ef = new Float64Array(NU).fill(1), a = [0, 1, 2].map(() => new Float64Array(NV));
  for (let it = 0; it < 12; it++) {
    const sa = new Float64Array(NV), sw = new Float64Array(NV);
    for (const [x, y, D0] of pix) { const v = vbin(x, y), u = x - box.x0; sa[v] += ef[u] * D0; sw[v] += ef[u] * ef[u]; }
    let col = Array.from(sa, (s, i) => (sw[i] > 1e-6 ? s / sw[i] : 0));
    const m = col.map((_, i) => median([col[i - 1], col[i], col[i + 1]].filter((v) => v !== undefined)));
    col = m.map((_, i) => Math.max(0, ((m[i - 1] ?? m[i]) + 2 * m[i] + (m[i + 1] ?? m[i])) / 4));
    a = [Float64Array.from(col), new Float64Array(NV), new Float64Array(NV)];
    const se = new Float64Array(NU), ww = new Float64Array(NU);
    for (const [x, y, D0] of pix) { const v = vbin(x, y), u = x - box.x0; se[u] += a[0][v] * D0; ww[u] += a[0][v] * a[0][v]; }
    const raw = Array.from(se, (s, i) => (ww[i] > 1e-6 ? s / ww[i] : NaN));
    const r = cfg.medE >> 1;
    const med = raw.map((_, i) => median(raw.slice(Math.max(0, i - r), i + r + 1)));
    ef = Float64Array.from(med, (v, i) => { const g = [med[i - 1], v, med[i + 1]].filter(Number.isFinite); return (Math.max(0, Math.min(1.25, g.reduce((s, x) => s + x, 0) / (g.length || 1))) || 0) * reachAt(i + box.x0); });
    const mid = median(Array.from(ef.slice(cfg.led[0] - box.x0 + 6, cfg.led[1] - box.x0 - 6)));
    if (mid > 0) { ef = ef.map((v) => v / mid); a = a.map((c) => c.map((v) => v * mid)); }
  }
  const rank1 = (x, y) => a[0][vbin(x, y)] * ef[x - box.x0];

  // Residual low frequencies (Gaussian), where brighter / warmer than the target.
  const Lres = [0, 1, 2].map(() => new Float32Array(bw * bh));
  {
    const res = [0, 1, 2].map(() => new Float32Array(bw * bh)), ok = new Uint8Array(bw * bh);
    for (const [x, y, ...D] of pix) { const q = at(x, y); ok[q] = 1; res[0][q] = D[0] - rank1(x, y); res[1][q] = D[1]; res[2][q] = D[2]; }
    for (let c = 0; c < 3; c++) {
      const s = c ? cfg.chromaSigma : cfg.resSigma, r = Math.ceil(2.5 * s), k = []; for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * s * s)));
      const tmp = new Float32Array(bw * bh), tw = new Float32Array(bw * bh);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let aa = 0, ww = 0; for (let i = -r; i <= r; i++) { const xx = x + i; if (xx < 0 || xx >= bw || !ok[y * bw + xx]) continue; aa += res[c][y * bw + xx] * k[i + r]; ww += k[i + r]; } tmp[y * bw + x] = aa; tw[y * bw + x] = ww; }
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let aa = 0, ww = 0; for (let j = -r; j <= r; j++) { const yy = y + j; if (yy < 0 || yy >= bh) continue; aa += tmp[yy * bw + x] * k[j + r]; ww += tw[yy * bw + x] * k[j + r]; } Lres[c][y * bw + x] = ww > 1e-3 ? Math.max(0, aa / ww) : 0; }
    }
  }
  const taper = (x, y) => {
    let t = 1; const k = cfg.taper;
    if (k.left) t = Math.min(t, smoothstep((x - box.x0) / k.left));
    if (k.right) t = Math.min(t, smoothstep((box.x1 - x) / k.right));
    if (k.top) t = Math.min(t, smoothstep((y - top(x)) / k.top));
    return t;
  };
  const light = (x, y, c) => ((c ? 0 : rank1(x, y)) + Lres[c][at(x, y)] * reachAt(x)) * taper(x, y);

  // ---- De-lit stone (log), on every pixel of the box the station covers.
  const Dl = [0, 1, 2].map(() => new Float32Array(bw * bh).fill(NaN));
  for (let y = by0; y < by0 + bh; y++) for (let x = box.x0; x <= box.x1; x++) {
    const al = A[idx(x, y)]; if (al <= 0 || !inBox(x, y)) continue;
    const q = at(x, y), [R0, G0, B0] = [0, 1, 2].map((c) => L[c][idx(x, y)]);
    const [l, rg, gb] = [0, 1, 2].map((c) => al * light(x, y, c));
    let rgo = R0 - G0 - rg, gbo = G0 - B0 - gb;
    const lo = (R0 + G0 + B0) / 3 - l;
    if (kind[q]) { rgo = Math.max(rgo, Math.min(R0 - G0, T[0][q] - T[1][q] - 0.04)); gbo = Math.max(gbo, Math.min(G0 - B0, T[1][q] - T[2][q] - 0.04)); }
    const rgb = [lo + (2 * rgo + gbo) / 3, lo + (gbo - rgo) / 3, lo - (rgo + 2 * gbo) / 3];
    for (let c = 0; c < 3; c++) Dl[c][q] = rgb[c];
  }

  // ---- The band: the platform's own unlit foot, carried over.
  const f = cfg.foot, srcE = new Map();
  for (let x = f.src[0]; x <= f.src[1]; x++) srcE.set(x, edgeOf(inp, x, box.y1));
  // A source column's stone just above its foot (rows h + 1 to h + 3), smoothed along the foot (9 px).
  const smooth9 = (get, x0, x1) => { const raw = new Map(); for (let x = x0 - 4; x <= x1 + 4; x++) raw.set(x, get(x)); const m = new Map(); for (let x = x0; x <= x1; x++) { let s = 0, k = 0; for (let j = -4; j <= 4; j++) { const v = raw.get(x + j); if (Number.isFinite(v)) { s += v; k++; } } m.set(x, k ? s / k : NaN); } return m; };
  const srcBase = [0, 1, 2].map((c) => smooth9((x) => { const ee = srcE.get(x) ?? edgeOf(inp, x, box.y1); if (!Number.isFinite(ee)) return NaN; let s = 0; for (let j = 1; j <= 3; j++) s += sampleL(c, x, ee - f.h - j - 0.5); return s / 3; }, f.src[0], f.src[1]));
  // The target column's de-lit stone just above the band.
  const ext0 = cfg.led[0] - cfg.ext, ext1 = cfg.led[1] + cfg.ext;
  const base = [0, 1, 2].map((c) => smooth9((x) => { if (!Number.isFinite(e(x))) return NaN; let s = 0, k = 0; for (let j = 1; j <= 3; j++) { const y = Math.floor(e(x) - Hk(x) - j); const v = Dl[c][at(x, y)]; if (Number.isFinite(v) && A[idx(x, y)] >= 0.999) { s += v; k++; } } return k ? s / k : NaN; }, ext0, ext1));
  // Drifting source columns: a run of consecutive columns from a random start, re-drawn every RUN px (17), cross-faded
  // over a third of that (each run is read from RUN px before its knot to RUN px after the next: it starts RUN + 2 px
  // inside the source).
  const RUN = f.run ?? 17, FADE = Math.round(RUN / 3);
  const rand = rng(cfg.seed), span = f.src[1] - f.src[0] - 2 * RUN - 4, kn = [];
  if (span < 1) throw new Error(`${cfg.name}: the foot's source is too narrow`);
  for (let x = ext0 - 20; x <= ext1 + 40; x += RUN) kn.push({ x, s: f.src[0] + RUN + 2 + Math.floor(rand() * span) });
  const srcCols = (x) => { const i = Math.max(0, Math.min(kn.length - 2, Math.floor((x - kn[0].x) / RUN))); const t = smoothstep((x - kn[i].x - (RUN - FADE) / 2) / FADE); return [kn[i].s + (x - kn[i].x), kn[i + 1].s + (x - kn[i + 1].x), t]; };
  // In the opponent space (brightness, red - green, green - blue): the source foot's own values, plus its target's stone
  // above against its own there, by the weights (relative.lum, relative.tint; knots in x).
  const rl = knots(f.relative?.lum ?? f.relative ?? 1), rt = knots(f.relative?.tint ?? f.relative ?? 1);
  const opp = (v) => [(v[0] + v[1] + v[2]) / 3, v[0] - v[1], v[1] - v[2]];
  const rgbOf = ([l, rg, gb]) => [l + (2 * rg + gb) / 3, l + (gb - rg) / 3, l - (rg + 2 * gb) / 3];
  const footAt = (x, xs, dd) => {
    const ee = srcE.get(xs), o = opp([0, 1, 2].map((c) => sampleL(c, xs, ee - dd - 0.5)));
    const ob = opp([0, 1, 2].map((c) => base[c].get(x))), os = opp([0, 1, 2].map((c) => srcBase[c].get(xs)));
    // tintOwn: how much of the foot's own tint (against its stone) is kept (1; 0, the target stone's tint alone).
    const to = knots(f.tintOwn ?? 1)(x);
    if (to !== 1) for (const i of [1, 2]) o[i] = os[i] + to * (o[i] - os[i]);
    // M1.5J.6.1 depth: the foot's brightness against its own stone above, scaled (its shadow kept, shallower), never
    // more than `cap` above that stone (softly: a lip in light would read as a lit rim). With relative lum 1 it is
    // carried onto the target's stone above at that depth.
    if (f.depth != null) {
      let dl = (o[0] - os[0]) * knots(f.depth)(x);
      const cap = knots(f.cap ?? 0)(x);
      if (dl > cap) dl = cap + (dl - cap) * 0.25;
      // shade: a contact shadow toward the floor (log; all of it at the silhouette's edge, none at the foot's height).
      o[0] = os[0] + dl - knots(f.shade ?? 0)(x) * smoothstep(1 - dd / f.h);
    }
    // Above the foot itself (the band is taller there, at a corner) the stone above carries on, relative.
    const up = smoothstep((dd - f.h + 1) / 2), w = [Math.max(rl(x), up), Math.max(rt(x), up), Math.max(rt(x), up)];
    // (no stone above this column's band to carry, a corner's side: the foot's own value)
    return rgbOf(o.map((v, i) => v + (w[i] && Number.isFinite(ob[i]) ? w[i] * (ob[i] - os[i]) : 0)));
  };

  const out = [0, 1, 2].map((c) => Float32Array.from(Dl[c]));
  const bandMask = new Uint8Array(bw * bh);
  for (let x = ext0; x <= ext1; x++) {
    const ee = e(x); if (!Number.isFinite(ee)) continue;
    const H = Hk(x), s = f.scale ? knots(f.scale)(x) : H / f.h;
    const endW = Math.min(smoothstep((x - ext0 + 0.5) / 3), smoothstep((ext1 - x + 0.5) / 3));
    const [xa, xb, tx] = srcCols(x);
    // The floor under the edge: the first uncovered px below.
    let yf = Math.floor(ee); while (A[idx(x, yf)] > 0 && yf < ee + 4) yf++;
    for (let y = Math.floor(ee - H - 3); y <= Math.ceil(ee) + 1; y++) {
      const q = at(x, y), al = A[idx(x, y)];
      if (al <= 1e-3 || !Number.isFinite(Dl[0][q])) continue;
      const dd = d(x, y);
      // Only this column's own foot (not a silhouette's side whose foot lies elsewhere).
      if (dd > H + 2 || dd < -1.5) continue;
      const wgt = endW * (dd <= H ? 1 : 1 - (dd - H) / 2);
      if (wgt <= 0) continue;
      const ds = Math.max(0.5, dd) / s;
      const fa = tx < 1 ? footAt(x, xa, ds) : null, fb = tx > 0 ? footAt(x, xb, ds) : null;
      // M1.5J.6.1 grain: the stone's own texture carried down from the rows just above the band (its brightness
      // against that stone's mean there), so the band keeps the stone's grain and cracks.
      let gr = 0;
      if (f.grain) {
        const ys = y - Math.ceil(H) - 2, q2 = at(x, ys);
        const lv = (Dl[0][q2] + Dl[1][q2] + Dl[2][q2]) / 3, lb = (base[0].get(x) + base[1].get(x) + base[2].get(x)) / 3;
        if (ys >= by0 && A[idx(x, ys)] >= 0.999 && Number.isFinite(lv) && Number.isFinite(lb)) gr = knots(f.grain)(x) * (lv - lb);
      }
      for (let c = 0; c < 3; c++) {
        let v = (fa ? fa[c] * (1 - tx) : 0) + (fb ? fb[c] * tx : 0) + gr;
        // At the silhouette's antialiased edge: over the floor below, as the station is.
        if (al < 0.999) v = Math.log(al * (Math.exp(v) - 3) + (1 - al) * (Math.exp(L[c][idx(x, yf)]) - 3) + 3);
        // A column with no stone above its foot to carry (a corner's side): the de-lit px stays.
        if (Number.isFinite(v)) out[c][q] = Dl[c][q] + (v - Dl[c][q]) * wgt;
      }
      if (dd <= H) bandMask[q] = 1;
    }
  }
  return { out, bw, bh, bx0, by0, inBox, T, a: a[0], ef, e, top, Hk };
}

/** RGBA full frame: the resting stone (opaque) on the station's pixels inside every region's box; nothing else. */
async function compose(name, cfg, inp, regions) {
  const cover = await load(cfg.cover);
  const { w, h } = inp, rgba = Buffer.alloc(w * h * 4);
  let changed = 0, coverOutside = 0, nonFinite = 0;
  const inAny = (x, y) => regions.some(([, r]) => r.inBox(x, y));
  for (const [rc, r] of regions) {
    const { box } = rc;
    for (let y = r.by0; y < r.by0 + r.bh; y++) for (let x = box.x0; x <= box.x1; x++) {
      if (!r.inBox(x, y)) continue;
      const p = y * w + x, q = (y - r.by0) * r.bw + (x - r.bx0);
      if (inp.A[p] <= 0) continue;
      // (a px the de-lighting could not estimate, which should not happen, keeps the lit px: counted)
      const v = [0, 1, 2].map((c) => (Number.isFinite(r.out[c][q]) ? Math.max(0, Math.min(255, Math.round(Math.exp(r.out[c][q]) - 3))) : (nonFinite++, inp.lit.data[p * 4 + c])));
      for (let c = 0; c < 3; c++) rgba[p * 4 + c] = v[c];
      rgba[p * 4 + 3] = 255;
      if (v.some((vv, c) => vv !== inp.lit.data[p * 4 + c])) changed++;
    }
  }
  // The approved cover is replaced entirely: report any of its px on the station the boxes leave out.
  // (the cover's px on the floor, beyond the silhouette, were its edge cover: at rest nothing lit lies there)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cover.data[(y * w + x) * 4 + 3] && inp.A[y * w + x] > 0 && !inAny(x, y)) coverOutside++;
  const file = `${OUT}/${name}-rest.png`;
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(file);
  const prev = Buffer.from(inp.lit.data);
  for (let p = 0; p < w * h; p++) if (rgba[p * 4 + 3]) for (let c = 0; c < 3; c++) prev[p * 4 + c] = rgba[p * 4 + c];
  await sharp(prev, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${OUT}/${name}-preview.png`);
  return { file, changed, coverOutside, nonFinite };
}

/** The fill's resting counterpart (see STATIONS.creative.fill): RGBA full frame, at the fill's alpha. */
async function fillRest(cfg, inp) {
  const fl = await load(cfg.fill.image), { w, h } = inp, n = w * h;
  const L = inp.L.map((P) => Float32Array.from(P)), A = Float32Array.from(inp.A), lit = { data: Buffer.from(inp.lit.data) };
  for (let p = 0; p < n; p++) {
    const a = fl.data[p * 4 + 3] / 255; if (!a) continue;
    for (let c = 0; c < 3; c++) { const v = fl.data[p * 4 + c] * a + (Math.exp(L[c][p]) - 3) * (1 - a); L[c][p] = Math.log(v + 3); lit.data[p * 4 + c] = Math.round(v); }
    A[p] = Math.max(A[p], a);
  }
  const rc0 = cfg.regions.find((r) => r.name === cfg.fill.region), rc = { ...rc0, box: { ...rc0.box, x0: cfg.fill.x0 } };
  const r = build(rc, { w, h, L, A, lit });
  const rgba = Buffer.alloc(n * 4);
  let px = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = r.by0; y < r.by0 + r.bh; y++) for (let x = rc.box.x0; x <= rc.box.x1; x++) {
    const p = y * w + x; if (x > cfg.fill.x1 || !r.inBox(x, y) || !fl.data[p * 4 + 3] || inp.A[p] >= 0.999) continue;
    const q = (y - r.by0) * r.bw + (x - r.bx0);
    if (![0, 1, 2].every((c) => Number.isFinite(r.out[c][q]))) continue;
    for (let c = 0; c < 3; c++) rgba[p * 4 + c] = Math.max(0, Math.min(255, Math.round(Math.exp(r.out[c][q]) - 3)));
    rgba[p * 4 + 3] = fl.data[p * 4 + 3]; px++;
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const file = `${OUT}/${cfg.fill.out}.png`;
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(file);
  return { file, px, rect: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}

const report = {};
for (const [name, cfg] of Object.entries(STATIONS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  const inp = await inputs(cfg);
  const regions = cfg.regions.map((rc) => [rc, build(rc, inp)]);
  const { file, changed, coverOutside, nonFinite } = await compose(name, cfg, inp, regions);
  // The band's centre line (scene px, every 6 px) for the component's shares (PlatformPower's bandShapes).
  const bands = regions.map(([rc, r]) => {
    const pts = [];
    for (let x = rc.box.x0; x <= rc.box.x1; x += 6) if (Number.isFinite(r.e(x))) pts.push([x, +(r.e(x) - r.Hk(x) / 2).toFixed(1), +(r.Hk(x) / 2).toFixed(1)]);
    let ymin = Infinity, ymax = -Infinity;
    for (let x = rc.box.x0; x <= rc.box.x1; x++) if (Number.isFinite(r.e(x))) { ymin = Math.min(ymin, r.top(x)); ymax = Math.max(ymax, Math.ceil(r.e(x))); }
    return { name: rc.name, part: rc.part, rect: { x: rc.box.x0, y: ymin, w: rc.box.x1 - rc.box.x0 + 1, h: ymax - ymin + 1 }, line: pts, light: Array.from(r.a.slice(0, 50), (v) => +v.toFixed(2)) };
  });
  report[name] = { file, changed, coverOutside, nonFinite, bands };
  if (cfg.fill) report[name].fill = await fillRest(cfg, inp);
}
console.log(JSON.stringify(report, (k, v) => (k === "line" ? `${v.length} pts` : v), 1));
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));

// ---- Install: public/scene/v2/m15j6/<station>-rest.png and its crop (the smallest rectangle holding every pixel with
// alpha > 0, widened by 2 transparent px, copied losslessly), for components/lab/scene-crops.ts.
if (INSTALL) {
  mkdirSync(`${V2}/${DIR}`, { recursive: true });
  const crops = {};
  const files = Object.keys(report).flatMap((name) => [[`${name}-rest`, report[name].file], ...(report[name].fill ? [[STATIONS[name].fill.out, report[name].fill.file]] : [])]);
  for (const [name, file] of files) {
    const src = `${V2}/${DIR}/${name}.png`;
    writeFileSync(src, readFileSync(file));
    const { data, w, h } = await load(src);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const r = { x: Math.max(0, x0 - 2), y: Math.max(0, y0 - 2) };
    r.w = Math.min(w, x1 + 3) - r.x; r.h = Math.min(h, y1 + 3) - r.y;
    await sharp(readFileSync(src)).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(`${V2}/m14i2/${DIR}-${name}.png`);
    crops[`/scene/v2/${DIR}/${name}.png`] = { src: `/scene/v2/m14i2/${DIR}-${name}.png`, ...r };
  }
  writeFileSync(`${OUT}/crops.json`, JSON.stringify(crops, null, 1) + "\n");
  console.log("installed", files.map(([n]) => n).join(", "), "\ncrops", JSON.stringify(crops));
}
