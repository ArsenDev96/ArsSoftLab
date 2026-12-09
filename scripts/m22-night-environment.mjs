// M2.2 (Lab V3, /lab-v3 only): the laboratory's environment at night, refined from M2.1's (scripts/m21-night-environment.mjs,
// kept for rollback: its --install writes M2.1's layer, public/scene/v3/m21/, again). Node and sharp only.
//   node scripts/m22-night-environment.mjs             writes the layer and its masks to docs/m2.2/work/night-refinement/gen/
//   node scripts/m22-night-environment.mjs --install   also writes public/scene/v3/m22/environment-night.webp
//
// Source: V2's environment, public/scene/v2/environment/lab-background.png (unchanged; read only). It is a dusk render:
// a sunset sky and lit mountains through four windows, warm practical lights (lanterns at the window sills, the wall's
// strip light, the pendant, the desk lamps on the right) and their reflections in the polished floor.
//
// Graded per pixel, in linear light, not darkened as a whole:
//   sky        inside the three window openings, above each column's ridge (measured; the frames' bars and the vines
//              are skipped): a deep sapphire night sky, graded by the height above that column's horizon, with a thin
//              violet and then pink afterglow along the horizon. The dusk clouds are kept only as a faint modulation
//              (no glowing clouds), and a few dozen faint stars high in the sky
//   landscape  below the ridge: day for night, its luminance with a little of its colour, in a cool moonlight; snow
//              stays the brightest thing outside. A thin haze of the horizon's colour at the ridge joins sky and
//              mountain
//   room       stone, floor and furniture: a cool ambient (M2.1's, raised), plus moonlight that comes in through the
//              openings, strongest on the jambs, sills and floor nearest them and falling off across the room (the
//              openings' mask blurred at two radii). Warm practical lights keep their light: each pixel's own emission
//              (bright and warm) and a soft glow around it, so lamps light their wall and sill; their reflections in the
//              polished floor are kept a little below the dusk render's
// The station layers are V2's, drawn over this; V3 lights them with its own maps (components/lab-v3/night.ts).
import sharp from "sharp";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941;
const SRC = "public/scene/v2/environment/lab-background.png";
const WORK = "docs/m2.2/work/night-refinement/gen";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

// ---------------------------------------------------------------------------------------------------------------------
// Colour
const toLin = new Float32Array(256).map((_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const toSrgb = (l) => { const c = Math.max(0, Math.min(1, l)); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const { data: src } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const N = W * H;
const lin = new Float32Array(N * 3);
for (let i = 0; i < N * 3; i++) lin[i] = toLin[src[i]];
const lum = (p) => 0.2126 * lin[p * 3] + 0.7152 * lin[p * 3 + 1] + 0.0722 * lin[p * 3 + 2];
const lumS = (p) => (0.2126 * src[p * 3] + 0.7152 * src[p * 3 + 1] + 0.0722 * src[p * 3 + 2]) / 255;

// ---------------------------------------------------------------------------------------------------------------------
// The window openings: an arch (a half circle on two vertical jambs), measured on the source
const OPENINGS = [
  { name: "left", x0: 479, x1: 588, top: 116, bottom: 368 },
  { name: "arch", x0: 684, x1: 1003, top: 82, bottom: 396 },
  { name: "right", x0: 1091, x1: 1207, top: 136, bottom: 370 },
];
const inOpening = (o, x, y) => {
  if (x < o.x0 || x > o.x1 || y < o.top || y > o.bottom) return 0;
  const r = (o.x1 - o.x0) / 2, cx = (o.x0 + o.x1) / 2, cy = o.top + r;
  if (y >= cy) return 1;
  const d = Math.hypot(x - cx, y - cy);
  return smooth(r + 0.5, r - 1.5, d); // a soft 2 px edge on the arch
};
const opening = new Float32Array(N);
for (const o of OPENINGS) for (let y = o.top; y <= o.bottom; y++) for (let x = o.x0; x <= o.x1; x++) opening[y * W + x] = Math.max(opening[y * W + x], inOpening(o, x, y));

// The sky: above the horizon. Each opening's horizon was measured on the source (HORIZON, x -> y); per column the
// ridge is found near it: under the warm dusk sky (red over blue), the first two rows that turn blue or white (a
// mountain, its snow) or green (trees). Snow and mountains stay landscape, lit by the moon. Above the ridge, the frames'
// bars (dark) and the vines in front of the left window (yellow-green) stay what they are.
const HORIZON = {
  left: [[479, 222], [588, 222]],
  arch: [[684, 210], [690, 207], [750, 197], [780, 187], [820, 165], [830, 161], [855, 170], [900, 147], [960, 175], [990, 187], [1003, 194]],
  right: [[1091, 253], [1098, 252], [1150, 240], [1190, 228], [1207, 232]],
};
const polyline = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [a, b] = [pts[k - 1], pts[k]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return pts.at(-1)[1]; };
const landLike = (p) => { const r = src[p * 3], g = src[p * 3 + 1], b = src[p * 3 + 2]; return b >= r * 0.97 || (g > r * 1.02 && g > b); };
const leafLike = (p) => { const r = src[p * 3], g = src[p * 3 + 1], b = src[p * 3 + 2]; return b < r * 0.4 && g > r * 0.75; };
const sky = new Float32Array(N);
const ridges = {};
for (const o of OPENINGS) {
  const h = polyline(HORIZON[o.name]);
  const ridge = [];
  for (let x = o.x0; x <= o.x1; x++) {
    const hm = Math.round(h(x));
    let found = hm;
    for (let y = hm - 30; y <= hm + 12; y++) {
      const p = y * W + x, q = p + W;
      if (lumS(p) < 0.12) continue;
      if (landLike(p) && landLike(q)) { found = y; break; }
    }
    ridge.push(found);
  }
  // a median of 5 columns: no single column's stray pixel makes a notch
  const med = ridge.map((_, k) => { const w = ridge.slice(Math.max(0, k - 2), k + 3).sort((a, b) => a - b); return w[w.length >> 1]; });
  ridges[o.name] = med;
  med.forEach((ry, k) => {
    const x = o.x0 + k;
    for (let y = o.top; y < ry; y++) {
      const p = y * W + x;
      if (!opening[p] || lumS(p) < 0.12 || leafLike(p)) continue;
      sky[p] = opening[p];
    }
  });
}
// soften the horizon a little (1 px)
const skySoft = await blur1(sky, 0.8);

// ---------------------------------------------------------------------------------------------------------------------
// The room's practical lights: emission (bright and warm) and its glow
// Not a light: the sunset's rim light on the openings' jambs and arches (JAMB px around each opening, above its sill,
// where no lantern stands). The floor's reflections of the lights are kept, a little lower (FLOOR_REFLECTION).
const JAMB = 14, FLOOR_Y = 405, FLOOR_REFLECTION = 0.82;
const nearOpening = (x, y) => OPENINGS.some((o) => {
  if (y > o.bottom - 18 || x < o.x0 - JAMB || x > o.x1 + JAMB || y < o.top - JAMB) return false;
  const r = (o.x1 - o.x0) / 2, cx = (o.x0 + o.x1) / 2, cy = o.top + r;
  return y >= cy ? true : Math.hypot(x - cx, y - cy) < r + JAMB;
});
const emit = new Float32Array(N);
for (let p = 0; p < N; p++) {
  if (opening[p] > 0.5) continue;
  const x = p % W, y = (p / W) | 0;
  if (nearOpening(x, y)) continue;
  const r = lin[p * 3], b = lin[p * 3 + 2], l = lumS(p);
  const warm = smooth(1.25, 2.4, (r + 0.004) / (b + 0.004));
  emit[p] = smooth(0.42, 0.82, l) * warm * (y > FLOOR_Y ? FLOOR_REFLECTION : 1);
}
const glowNear = await blur1(emit, 10), glowFar = await blur1(emit, 42);

// ---------------------------------------------------------------------------------------------------------------------
// Grade
const AMBIENT = 0.3; // the room's light at night, as a share of the dusk render's (M2.1: 0.22)
const COOL = [0.8, 0.92, 1.2]; // the ambient's tint
// moonlight through the openings, on what is nearest them (linear share of the dusk render's light, and its tint)
const MOONFILL = { near: 0.16, far: 0.14, tint: [0.6, 0.78, 1.18] };
// the night sky, linear: sRGB about (5,12,40) at the zenith, (12,32,90) sapphire lower down, (66,52,120) violet and
// (124,78,122) pink at the horizon itself
const lin3 = (r, g, b) => [r, g, b].map((v) => toLin[v]);
const SKY = { zenith: lin3(5, 12, 40), sapphire: lin3(12, 32, 90), violet: lin3(66, 52, 120), pink: lin3(124, 78, 122) };
const MOON = [0.5, 0.68, 1.0]; // the landscape's light
const LAND = 0.2; // the landscape's share of its dusk luminance

const openFar = await blur1(opening, 150), openNear = await blur1(opening, 45);
// local brightness of the dusk sky (its clouds): only a faint modulation of the night sky
const L = new Float32Array(N); for (let p = 0; p < N; p++) L[p] = lum(p);
const Lsmooth = await blur1(L, 14);
// the horizon height of each column inside an opening (its ridge)
const ridgeAt = (o, x) => ridges[o.name][x - o.x0];
const horizonAt = Object.fromEntries(Object.entries(HORIZON).map(([k, v]) => [k, polyline(v)]));
// a few faint stars, high in the sky, from a fixed seed
let seed = 2202;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const stars = new Float32Array(N);
for (let k = 0; k < 90; k++) {
  const x = Math.floor(rnd() * W), y = Math.floor(rnd() * 200) + 80, m = rnd() ** 4 * 0.035 + 0.003;
  const o = OPENINGS.find((q) => x >= q.x0 && x <= q.x1);
  if (!o || y > ridgeAt(o, x) - 45) continue;
  stars[y * W + x] = Math.max(stars[y * W + x], m);
}

const out = Buffer.alloc(N * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = y * W + x;
  const c = [lin[p * 3], lin[p * 3 + 1], lin[p * 3 + 2]];
  const l = L[p];
  // room: ambient, moonlight from the openings, and the lamps
  const lamp = Math.min(1, Math.max(emit[p], 1.6 * glowNear[p] + 2.4 * glowFar[p]));
  const moon = MOONFILL.near * openNear[p] + MOONFILL.far * openFar[p];
  const roomK = c.map((_, i) => mix(AMBIENT * COOL[i] + moon * MOONFILL.tint[i], 1, lamp));
  const room = c.map((v, i) => v * roomK[i]);
  let ext = room;
  const w = opening[p];
  const o = w > 0 ? OPENINGS.find((q) => x >= q.x0 && x <= q.x1 && y >= q.top && y <= q.bottom) : null;
  if (o) {
    const ry = ridgeAt(o, x), d = ry - y; // px above this column's ridge (negative below it)
    // the height above the measured horizon line (smooth, unlike the ridge, so the gradient has no column streaks)
    const dh = horizonAt[o.name](x) - y;
    // sky: sapphire near the horizon to the zenith's deep blue, then a thin afterglow along the horizon
    const up = smooth(0, 1, dh / 110);
    const cloud = Lsmooth[p] > 0 ? Math.min(1.2, Math.max(0.85, l / Lsmooth[p])) : 1;
    const violet = Math.exp(-Math.max(0, dh) / 18) * 0.26, pink = Math.exp(-Math.max(0, dh) / 6) * 0.3;
    const skyC = SKY.sapphire.map((v, i) => {
      let s = mix(v, SKY.zenith[i], up);
      s = mix(s, SKY.violet[i], violet);
      s = mix(s, SKY.pink[i], pink);
      return s * mix(1, cloud, 0.15) + stars[p] * [0.9, 0.95, 1][i];
    });
    // landscape: moonlit, with the horizon's haze at the ridge
    const haze = 0.4 * Math.exp(-Math.max(0, -d) / 16);
    const land = c.map((v, i) => mix(mix(l, v, 0.25) * LAND * MOON[i], SKY.violet[i] * 0.85, haze));
    const s = skySoft[p];
    const outside = land.map((v, i) => mix(v, skyC[i], s));
    ext = room.map((v, i) => mix(v, outside[i], w));
  }
  for (let i = 0; i < 3; i++) out[p * 3 + i] = toSrgb(ext[i]);
}

const img = sharp(out, { raw: { width: W, height: H, channels: 3 } });
await img.clone().png().toFile(join(WORK, "environment-night.png"));
const mask = (a) => sharp(Buffer.from(a.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255))), { raw: { width: W, height: H, channels: 1 } }).png();
await mask(opening).toFile(join(WORK, "mask-openings.png"));
await mask(skySoft).toFile(join(WORK, "mask-sky.png"));
await mask(emit).toFile(join(WORK, "mask-practicals.png"));
const report = { source: SRC, openings: OPENINGS, ambient: AMBIENT, cool: COOL, moonfill: MOONFILL, sky: { zenith: [5, 12, 40], sapphire: [12, 32, 90], violet: [66, 52, 120], pink: [124, 78, 122], violet_share: 0.26, violetDecayPx: 18, pink_share: 0.3, pinkDecayPx: 6 }, land: LAND, floorReflection: FLOOR_REFLECTION };
if (INSTALL) {
  const dir = "public/scene/v3/m22";
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "environment-night.webp");
  await img.clone().webp({ quality: 90, smartSubsample: true, effort: 6 }).toFile(file);
  report.installed = { file, bytes: statSync(file).size };
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));

/** Gaussian blur of a one-channel float map: separable, in float, edges clamped. */
async function blur1(a, sigma) {
  const rad = Math.ceil(sigma * 3);
  const k = new Float32Array(2 * rad + 1);
  let s = 0;
  for (let i = -rad; i <= rad; i++) s += k[i + rad] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(N), r = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let i = -rad; i <= rad; i++) v += k[i + rad] * a[y * W + Math.min(W - 1, Math.max(0, x + i))];
    tmp[y * W + x] = v;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let i = -rad; i <= rad; i++) v += k[i + rad] * tmp[Math.min(H - 1, Math.max(0, y + i)) * W + x];
    r[y * W + x] = v;
  }
  return r;
}
