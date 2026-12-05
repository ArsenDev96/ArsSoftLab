// M1.5J.7.5: Creative Studio's mug steam, drawn procedurally (no pixel of the plate, the stone or the floor in it).
//   node scripts/m15j75-creative-steam.mjs             writes the layer and previews to docs/m1.5j/work/steam-synth/gen/
//   node scripts/m15j75-creative-steam.mjs --install   also writes public/scene/v2/m15j75/creative-steam.png and its crop (m14i2/)
//
// Why: every earlier steam (0d736ce, M1.5J.7.1-7.4) was taken out of the plate, so the plate's stone foot and floor came
// with it, as a horizontal cut where the plume crosses the stone's foot (y 779 at rest, 772 lifted). This plume is made
// from nothing but a few rising wisps, a soft haze and vertically stretched noise, all smooth in y, so it has no row of
// its own where anything changes. It is densest where it crosses the foot (just above the rim), which keeps the edge
// behind it quiet, and fades upward as one piece. The silhouette follows the plate's plume (centre ~280 at the rim,
// leaning right, ~75 px tall, a curl to the right at the top). Drawn with normal blending over M1.5J.7.4's steam-free
// stone; the mug (m14e/fg-table, drawn later) covers its base.
import sharp from "sharp";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941;
const BOX = { x: 236, y: 704, w: 106, h: 102 }; // CreativeLift's STEAM_CLIP
const RIM = 792; // the mug's top edge over the plume (fg-table alpha, x 255-305)
const TOP = 718; // where the plume has faded out
const SS = 4; // supersampling
const WORK = "docs/m1.5j/work/steam-synth/gen";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

// ---- deterministic value noise / fbm ----
function hash(ix, iy, s) {
  let h = (ix * 374761393 + iy * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = fade(x - ix), fy = fade(y - iy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, s, oct = 4) {
  let v = 0, amp = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) { v += amp * vnoise(x * f, y * f, s + o * 17); n += amp; amp *= 0.5; f *= 2.03; }
  return v / n;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the plume ----
// t: 0 at the rim, 1 at the top. Centre line and half-width as the plate's plume (centroid 278 at the rim, ~290 at
// y 740, 304 at y 720; extent ±24 at the rim, ±36 at y 740).
const tOf = (y) => (RIM - y) / (RIM - TOP);
const centre = (t) => 279 + 9 * t * t + 3.5 * Math.sin(t * Math.PI * 1.6);
const half = (t) => 18 + 19 * Math.min(1, Math.max(0, t));
// wisps: lateral position (in half-widths), sway amplitude, frequency, phase, weight
const WISPS = [
  [-0.55, 0.22, 1.1, 0.10, 0.8],
  [-0.20, 0.30, 1.4, 0.55, 1.0],
  [0.10, 0.25, 0.9, 0.30, 1.0],
  [0.40, 0.28, 1.3, 0.80, 0.9],
  [0.70, 0.18, 1.0, 0.20, 0.6],
  [0.00, 0.40, 0.7, 0.65, 0.7],
];
// puffs: lateral position (in half-widths), height (t), radius (px), weight
const PUFFS = [
  [-0.55, 0.55, 9, 0.8],
  [0.05, 0.66, 11, 1.0],
  [0.6, 0.6, 8, 0.7],
  [-0.25, 0.82, 9, 0.7],
  [0.45, 0.84, 9, 0.8],
];
function density(x, y) {
  const t = tOf(y);
  if (t < -0.25 || t > 1.15) return 0;
  const tc = Math.max(0, t), c = centre(tc), hw = half(tc);
  // domain warp: the whole plume wavers a little, more with height
  const wx = (fbm(x / 22, y / 30, 11) - 0.5) * (4 + 14 * tc);
  const X = x + wx;
  // soft haze body
  const u = (X - c) / hw;
  let d = 0.5 * Math.exp(-u * u * 1.3) * (0.45 + 1.1 * fbm(X / 10, y / 12, 41));
  // wisps: thin rising strands that sway and widen as they rise
  for (const [p, a, f, ph, wgt] of WISPS) {
    const xs = c + hw * (p * (0.75 + 0.25 * tc) + a * Math.sin(2 * Math.PI * (f * tc + ph)) * (0.35 + 1.1 * tc));
    const ws = 2.2 + 5.5 * tc;
    const k = (X - xs) / ws;
    const along = 0.55 + 0.9 * fbm(x / 9, y / 16, 31 + Math.round(ph * 100)); // breaks each strand along its length
    d += 0.42 * wgt * Math.exp(-k * k) * along;
  }
  // billows in the upper half (the plate's plume opens into soft lumps)
  for (const [p, bt, r, wgt] of PUFFS) {
    const xs = c + hw * p, ys = RIM - (RIM - TOP) * bt;
    const dx = (X - xs) / r, dy = (y - ys) / (r * 0.8);
    d += 0.32 * wgt * Math.exp(-dx * dx - dy * dy) * (0.5 + fbm(x / 6, y / 6, 61));
  }
  // the top curls to the right, as the plate's does
  {
    const ct = smooth(0.62, 0.95, tc);
    const xs = c + hw * (0.2 + 0.9 * ct), ys = RIM - (RIM - TOP) * (0.78 + 0.1 * Math.sin(ct * Math.PI));
    const dx = (X - xs) / (6 + 4 * ct), dy = (y - ys) / 5;
    d += 0.35 * ct * Math.exp(-dx * dx - dy * dy);
  }
  // vertically stretched texture: steam streaks rise
  const tex = 0.5 + 1.0 * fbm(X / 6, y / 11, 5, 5);
  d *= tex;
  // one smooth vertical envelope: full over the rim and the stone's foot, fading towards the top
  const env = 1 - smooth(0.5, 1.1, t);
  return d * env;
}

const Wb = BOX.w * SS, Hb = BOX.h * SS;
const big = new Float32Array(Wb * Hb);
for (let j = 0; j < Hb; j++) for (let i = 0; i < Wb; i++) big[j * Wb + i] = density(BOX.x + (i + 0.5) / SS, BOX.y + (j + 0.5) / SS);
// downsample (box), then a light gaussian blur for the painted softness of the scene
let dens = new Float32Array(BOX.w * BOX.h);
for (let y = 0; y < BOX.h; y++) for (let x = 0; x < BOX.w; x++) {
  let s = 0;
  for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) s += big[(y * SS + j) * Wb + x * SS + i];
  dens[y * BOX.w + x] = s / (SS * SS);
}
function blur(a, w, h, sigma) {
  const r = Math.ceil(sigma * 3), k = [];
  for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const ks = k.reduce((p, q) => p + q, 0), tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += k[i + r] * a[y * w + Math.min(w - 1, Math.max(0, x + i))]; tmp[y * w + x] = s / ks; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -r; i <= r; i++) s += k[i + r] * tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x]; out[y * w + x] = s / ks; }
  return out;
}
dens = blur(dens, BOX.w, BOX.h, 0.7);

// colour and opacity: the plate's steam colour (mean 212,161,135), lighter where it is dense
const A_MAX = 0.8;
const DARK = [196, 146, 120], LIGHT = [236, 194, 168];
const out = Buffer.alloc(W * H * 4);
let maxA = 0;
for (let y = 0; y < BOX.h; y++) for (let x = 0; x < BOX.w; x++) {
  const d = dens[y * BOX.w + x];
  // soft saturation, and a fade over the box's last 4 px so nothing is ever cut by the clip
  const ex = Math.min(x, BOX.w - 1 - x), ey = Math.min(y, BOX.h - 1 - y);
  const edge = smooth(0, 4, Math.min(ex, ey));
  const a = A_MAX * (1 - Math.exp(-1.6 * d)) * edge;
  const m = Math.min(1, d / 1.1);
  const o = ((BOX.y + y) * W + BOX.x + x) * 4;
  for (let c = 0; c < 3; c++) out[o + c] = Math.round(DARK[c] + (LIGHT[c] - DARK[c]) * m);
  out[o + 3] = Math.round(255 * a);
  maxA = Math.max(maxA, a);
}
const steamPng = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(WORK, "creative-steam.png"), steamPng);

// row profile (mass and max over the plume), to show there is no step
const prof = [];
for (let y = 712; y <= 800; y++) {
  let s = 0, mx = 0;
  for (let x = BOX.x; x < BOX.x + BOX.w; x++) { const a = out[(y * W + x) * 4 + 3] / 255; s += a; mx = Math.max(mx, a); }
  prof.push({ y, mass: +s.toFixed(2), max: +mx.toFixed(2) });
}
let maxStep = 0;
for (let i = 1; i < prof.length; i++) if (prof[i].y >= 740 && prof[i].y <= 792) maxStep = Math.max(maxStep, Math.abs(prof[i].mass - prof[i - 1].mass));
const report = { maxAlpha: +maxA.toFixed(3), maxRowMassStep_740_792: +maxStep.toFixed(2), profile: prof };

if (INSTALL) {
  const V2 = "public/scene/v2", DIR = "m15j75", name = "creative-steam";
  mkdirSync(join(V2, DIR), { recursive: true });
  const src = join(V2, DIR, `${name}.png`), crop = join(V2, "m14i2", `${DIR}-${name}.png`);
  writeFileSync(src, steamPng);
  // the crop: the visible bbox
  let x0 = W, y0 = H, x1 = -1, y1 = -1, vis = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[(y * W + x) * 4 + 3]) { vis++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  await sharp(steamPng).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(crop);
  const a = await sharp(steamPng).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).raw().toBuffer();
  const c = await sharp(readFileSync(crop)).raw().toBuffer();
  report.crop = { source: `/scene/v2/${DIR}/${name}.png`, crop: `/scene/v2/m14i2/${DIR}-${name}.png`, canvas: [W, H], rect: r, visible_bbox: r, alpha_coverage_pct: +((100 * vis) / (W * H)).toFixed(3), visible_px: vis, decoded_mb: [+((W * H * 4) / 2 ** 20).toFixed(3), +((r.w * r.h * 4) / 2 ** 20).toFixed(3)], bytes: [statSync(src).size, statSync(crop).size], lossless: Buffer.compare(a, c) === 0 };
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify({ ...report, profile: undefined }, null, 1));
