// M2.2 (Lab V3, /lab-v3 only): each station's night lighting at rest, as two multiply maps. Node and sharp only.
//   node scripts/m22-station-light-maps.mjs             writes the maps and previews to docs/m2.2/work/night-refinement/gen/
//   node scripts/m22-station-light-maps.mjs --install   also writes public/scene/v3/m22/<station>-ambient.webp, -glow.webp
//
// V2's station artwork is lit for dusk and powered: its baked neon, screens and holograms glow, and its stone carries the
// sunset's warm light. M2.1 scaled all of it to 40 % at rest, so the stations lost their detail. M2.2 keeps V2's layers
// as they are (they are the powered state) and lays two maps over each station at rest, blended with `multiply` (a pixel
// times the map's colour, as far as its alpha covers it; components/lab-v3/night.ts):
//   ambient  the station in the night room: a cool moonlight multiplier over its whole silhouette, a little brighter
//            on the object above than on the platform's foot. Where colours must stay (the painting), neutral.
//   glow     the station's baked emissives (the arcade's neon and screen, the laptop's screen and hologram, the globe's
//            glass, the mountain's wireframe and route): only those pixels, held down further. They are found by
//            colour in the station's resting artwork (bright, saturated, in the hues V2's lights use: warm gold,
//            purple and magenta, cyan; or near white) and by explicit regions, inside the station's own outline.
// The maps are removed when the station powers: the glow as the energy arrives, the ambient from the platform up.
// Sources (read only): V2's station layers under public/scene/v2 (unchanged).
import sharp from "sharp";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941, N = W * H;
const V2 = "public/scene/v2";
const WORK = "docs/m2.2/work/night-refinement/gen";
const OUT = "public/scene/v3/m22";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** Playground's station is drawn scaled from its own frame (scene-v2-data.ts V2_OBJECTS; SceneV2's `place`). */
const PLAYGROUND_PLACE = { scale: 0.38848, tx: 818.06, ty: 247.48 };

/**
 * Per station:
 *   solid     its resting layers (normal blend), in drawing order: what the ambient map covers
 *   light     its resting light layers (added): the glow map may cover their light too
 *   ambient   the night multiplier (sRGB): `top` on the object, `foot` at the platform's foot (y: the two rows), tinted
 *   glow      what a baked emissive keeps at rest, on top of the ambient (sRGB multiplier); `hues` weighs the detection
 *   regions   explicit emissive regions [x0, y0, x1, y1, weight] (scene px), soft-edged
 *   protect   regions whose colours stay: no glow, and the ambient there is neutral at `k`
 */
const STATIONS = {
  engineering: {
    solid: ["m14f1/engineering.png", "m15j5/engineering-rest.png"],
    light: ["m14h1/engineering-body-light.png"],
    ambient: { top: 0.8, foot: 0.62, y: [384, 551], tint: [0.9, 0.95, 1.0] },
    glow: { k: 0.5, hues: { warm: 1, purple: 0, cyan: 1, white: 0.6 } },
    // the laptop's screen (a subtle glow stays) and the hologram chart beside it
    regions: [[340, 386, 492, 478, 0.75], [488, 404, 548, 470, 0.9]],
    protect: [],
  },
  educational: {
    solid: ["m14ab/educational.png", "m15j5/educational-rest.png"],
    light: ["m14f1/educational-light.png"],
    ambient: { top: 0.8, foot: 0.6, y: [272, 496], tint: [0.86, 0.94, 1.0] },
    glow: { k: 0.45, hues: { warm: 1, purple: 0.5, cyan: 1, white: 0.5 } },
    regions: [],
    protect: [],
  },
  playground: {
    solid: ["stations/playground.png", "m15j5/playground-rest.png"],
    placed: PLAYGROUND_PLACE,
    light: [],
    ambient: { top: 0.8, foot: 0.62, y: [318, 548], tint: [0.94, 0.94, 1.0] },
    glow: { k: 0.38, hues: { warm: 1, purple: 1, cyan: 1, white: 0.6 } },
    // the screen (its baked game art) and the marquee
    regions: [[1095, 368, 1163, 420, 0.7], [1093, 330, 1170, 352, 0.6]],
    protect: [],
  },
  creative: {
    solid: ["m14f/creative.png", "m15j74/creative-stone.png", "m15j74/creative-rest.png"],
    light: [],
    ambient: { top: 0.8, foot: 0.62, y: [508, 779], tint: [0.88, 0.94, 1.0] },
    glow: { k: 0.5, hues: { warm: 1, purple: 0.3, cyan: 0.5, white: 0.3 } },
    regions: [],
    // the painting and the two small prints: their colours stay
    protect: [[166, 544, 322, 676, 0.86], [330, 660, 436, 694, 0.82]],
  },
  experience: {
    solid: ["m14f/experience.png", "m15j6/experience-rest.png"],
    light: [],
    ambient: { top: 0.78, foot: 0.6, y: [513, 784], tint: [0.84, 0.92, 1.0] },
    glow: { k: 0.45, hues: { warm: 1, purple: 0.3, cyan: 0.8, white: 0.7 } },
    // the code panel's glass
    regions: [[1386, 528, 1530, 640, 0.45]],
    protect: [],
  },
};

async function rgba(file) {
  const { data } = await sharp(join(V2, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return data;
}
/** A layer drawn scaled from its own frame, resampled to the scene (3 x 3 samples per scene pixel, bilinear). */
async function placed(file, { scale, tx, ty }) {
  const src = await rgba(file);
  const out = new Float32Array(N * 4);
  const at = (x, y, c) => {
    if (x < 0 || y < 0 || x > W - 1 || y > H - 1) return 0;
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1);
    const v = (xx, yy) => src[(yy * W + xx) * 4 + c] * (c === 3 ? 1 : src[(yy * W + xx) * 4 + 3] / 255);
    return mix(mix(v(x0, y0), v(x1, y0), fx), mix(v(x0, y1), v(x1, y1), fx), fy);
  };
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const sx0 = (X - tx) / scale, sy0 = (Y - ty) / scale;
    if (sx0 < -4 || sy0 < -4 || sx0 > W + 4 || sy0 > H + 4) continue;
    const acc = [0, 0, 0, 0];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const sx = (X + (i + 0.5) / 3 - tx) / scale - 0.5, sy = (Y + (j + 0.5) / 3 - ty) / scale - 0.5;
      for (let c = 0; c < 4; c++) acc[c] += at(sx, sy, c) / 9;
    }
    const p = (Y * W + X) * 4, a = acc[3];
    out[p + 3] = a / 255;
    for (let c = 0; c < 3; c++) out[p + c] = a > 0 ? (acc[c] * 255) / a : 0; // un-premultiplied, 0-255
  }
  return out;
}
const asFloat = (buf) => { const f = new Float32Array(N * 4); for (let p = 0; p < N; p++) { for (let c = 0; c < 3; c++) f[p * 4 + c] = buf[p * 4 + c]; f[p * 4 + 3] = buf[p * 4 + 3] / 255; } return f; };

/** Gaussian blur of a one-channel float map: separable, edges clamped. */
function blur1(a, sigma) {
  const rad = Math.ceil(sigma * 3), k = new Float32Array(2 * rad + 1);
  let s = 0;
  for (let i = -rad; i <= rad; i++) s += k[i + rad] = Math.exp(-(i * i) / (2 * sigma * sigma));
  for (let i = 0; i < k.length; i++) k[i] /= s;
  const tmp = new Float32Array(N), r = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -rad; i <= rad; i++) v += k[i + rad] * a[y * W + Math.min(W - 1, Math.max(0, x + i))]; tmp[y * W + x] = v; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -rad; i <= rad; i++) v += k[i + rad] * tmp[Math.min(H - 1, Math.max(0, y + i)) * W + x]; r[y * W + x] = v; }
  return r;
}
const rectWeight = ([x0, y0, x1, y1], x, y, soft = 4) => smooth(x0 - soft, x0 + soft, x) * smooth(x1 + soft, x1 - soft, x) * smooth(y0 - soft, y0 + soft, y) * smooth(y1 + soft, y1 - soft, y);

/** How much a resting pixel (0-255) is one of V2's baked lights. */
function emissive(r, g, b, hues) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), V = mx / 255, S = mx > 0 ? (mx - mn) / mx : 0;
  let h = 0;
  if (mx > mn) {
    if (mx === r) h = ((g - b) / (mx - mn)) * 60;
    else if (mx === g) h = (2 + (b - r) / (mx - mn)) * 60;
    else h = (4 + (r - g) / (mx - mn)) * 60;
    if (h < 0) h += 360;
  }
  // purple neon's light on the platform and fins is darker than the tubes themselves: a lower threshold for it
  const bright = smooth(0.48, 0.85, V), brightPurple = smooth(0.26, 0.62, V);
  const warm = hues.warm * smooth(5, 15, h) * smooth(60, 48, h) * smooth(0.55, 0.82, S);
  const purple = hues.purple * smooth(255, 270, h) * smooth(340, 325, h) * smooth(0.3, 0.6, S);
  const cyan = hues.cyan * smooth(165, 180, h) * smooth(235, 222, h) * smooth(0.25, 0.55, S);
  const white = hues.white * smooth(0.82, 0.97, V) * smooth(0.35, 0.15, S);
  return Math.min(1, Math.max(bright * Math.max(warm, cyan), brightPurple * purple, white));
}

const report = {};
const previews = [];
if (INSTALL) mkdirSync(OUT, { recursive: true });
for (const [id, st] of Object.entries(STATIONS)) {
  // the station at rest: its solid layers over each other, then its light added
  const comp = new Float32Array(N * 4); // rgb 0-255 (un-premultiplied), alpha 0-1
  for (const f of st.solid) {
    const L = st.placed ? await placed(f, st.placed) : asFloat(await rgba(f));
    for (let p = 0; p < N; p++) {
      const a = L[p * 4 + 3];
      if (!a) continue;
      const ab = comp[p * 4 + 3], ao = a + ab * (1 - a);
      for (let c = 0; c < 3; c++) comp[p * 4 + c] = (L[p * 4 + c] * a + comp[p * 4 + c] * ab * (1 - a)) / ao;
      comp[p * 4 + 3] = ao;
    }
  }
  const lightA = new Float32Array(N);
  const lit = new Float32Array(N * 3);
  for (const f of st.light) {
    const L = asFloat(await rgba(f));
    for (let p = 0; p < N; p++) {
      const a = L[p * 4 + 3];
      if (!a) continue;
      for (let c = 0; c < 3; c++) lit[p * 3 + c] += L[p * 4 + c] * a;
      lightA[p] = Math.max(lightA[p], Math.min(1, (a * Math.max(L[p * 4], L[p * 4 + 1], L[p * 4 + 2])) / 120));
    }
  }
  const solidA = new Float32Array(N);
  for (let p = 0; p < N; p++) solidA[p] = comp[p * 4 + 3];
  // the station's outline, a little wider (its edges' glow): the glow map stays inside it
  const reachSrc = new Float32Array(N);
  for (let p = 0; p < N; p++) reachSrc[p] = Math.max(solidA[p], lightA[p]);
  const reach = blur1(reachSrc, 3);

  // ---- glow: the baked emissives
  const e = new Float32Array(N);
  let y0 = H, y1 = 0, x0 = W, x1 = 0;
  for (let p = 0; p < N; p++) {
    const x = p % W, y = (p / W) | 0;
    const a = solidA[p];
    if (a > 0.04) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const r = Math.min(255, comp[p * 4] * a + lit[p * 3]), g = Math.min(255, comp[p * 4 + 1] * a + lit[p * 3 + 1]), b = Math.min(255, comp[p * 4 + 2] * a + lit[p * 3 + 2]);
    let v = Math.max(a, lightA[p]) > 0.02 ? emissive(r, g, b, st.glow.hues) : 0;
    for (const R of st.regions) v = Math.max(v, R[4] * rectWeight(R, x, y) * Math.min(1, a * 1.5));
    for (const R of st.protect) v *= 1 - rectWeight(R, x, y, 3);
    e[p] = v;
  }
  // a little wider than the pixels themselves (their halo), and soft
  const eb = blur1(e, 1.6);
  const glowA = new Float32Array(N);
  for (let p = 0; p < N; p++) glowA[p] = Math.min(1, Math.max(e[p], eb[p] * 1.35)) * smooth(0.02, 0.25, reach[p]);

  // ---- ambient: the station in the night room
  const amb = new Uint8Array(N * 4), glow = new Uint8Array(N * 4), prev = new Uint8Array(N * 3);
  const softA = blur1(solidA, 0.6);
  const [ya, yb] = st.ambient.y;
  for (let p = 0; p < N; p++) {
    const x = p % W, y = (p / W) | 0;
    const k = mix(st.ambient.top, st.ambient.foot, smooth(ya + (yb - ya) * 0.35, yb, y));
    let m = st.ambient.tint.map((t) => k * t);
    for (const R of st.protect) { const w = rectWeight(R, x, y, 3); m = m.map((v) => mix(v, R[4], w)); }
    const a = Math.max(solidA[p], softA[p]);
    for (let c = 0; c < 3; c++) amb[p * 4 + c] = Math.round(Math.min(1, m[c]) * 255);
    amb[p * 4 + 3] = Math.round(Math.min(1, a) * 255);
    const g = [st.glow.k * 0.96, st.glow.k * 0.98, st.glow.k];
    for (let c = 0; c < 3; c++) glow[p * 4 + c] = Math.round(g[c] * 255);
    glow[p * 4 + 3] = Math.round(glowA[p] * 255);
    // preview: the resting station times both maps, over grey
    for (let c = 0; c < 3; c++) {
      const base = Math.min(255, comp[p * 4 + c] * solidA[p] + lit[p * 3 + c] + 40 * (1 - solidA[p]));
      const ma = 1 - (amb[p * 4 + 3] / 255) * (1 - amb[p * 4 + c] / 255), mg = 1 - glowA[p] * (1 - glow[p * 4 + c] / 255);
      prev[p * 3 + c] = Math.round(base * ma * mg);
    }
  }
  const box = { x0, y0, x1, y1 };
  report[id] = { box, glowCoverage: +(glowA.reduce((s, v) => s + v, 0)).toFixed(0), ambient: st.ambient, glow: st.glow, regions: st.regions, protect: st.protect };
  const ambImg = sharp(Buffer.from(amb), { raw: { width: W, height: H, channels: 4 } });
  const glowImg = sharp(Buffer.from(glow), { raw: { width: W, height: H, channels: 4 } });
  await ambImg.clone().png().toFile(join(WORK, `${id}-ambient.png`));
  await glowImg.clone().png().toFile(join(WORK, `${id}-glow.png`));
  // previews: rest artwork | with the maps
  const pad = 12, cx = Math.max(0, x0 - pad), cy = Math.max(0, y0 - pad), cw = Math.min(W, x1 + pad) - cx, ch = Math.min(H, y1 + pad) - cy;
  const restBuf = new Uint8Array(N * 3);
  for (let p = 0; p < N; p++) for (let c = 0; c < 3; c++) restBuf[p * 3 + c] = Math.round(Math.min(255, comp[p * 4 + c] * solidA[p] + lit[p * 3 + c] + 40 * (1 - solidA[p])));
  const crop = (buf) => sharp(Buffer.from(buf), { raw: { width: W, height: H, channels: 3 } }).extract({ left: cx, top: cy, width: cw, height: ch }).png().toBuffer();
  previews.push({ id, a: await crop(restBuf), b: await crop(prev), w: cw, h: ch });
  if (INSTALL) {
    for (const [name, img] of [["ambient", ambImg], ["glow", glowImg]]) {
      const file = join(OUT, `${id}-${name}.webp`);
      await img.clone().webp({ quality: 88, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(file);
      report[id][`${name}File`] = { file, bytes: statSync(file).size };
    }
  }
}
// one sheet: each station at rest in V2, and with its night maps
let y = 0;
const tiles = [];
let sheetW = 0;
for (const pv of previews) {
  tiles.push({ input: pv.a, left: 0, top: y }, { input: pv.b, left: pv.w + 8, top: y });
  sheetW = Math.max(sheetW, pv.w * 2 + 8);
  y += pv.h + 8;
}
await sharp({ create: { width: sheetW, height: y, channels: 3, background: "#101010" } }).composite(tiles).png().toFile(join(WORK, "station-maps-preview.png"));
writeFileSync(join(WORK, "station-maps-report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(Object.fromEntries(Object.entries(report).map(([k, v]) => [k, { box: v.box, glow: v.glowCoverage, bytes: [v.ambientFile?.bytes, v.glowFile?.bytes] }]))));
