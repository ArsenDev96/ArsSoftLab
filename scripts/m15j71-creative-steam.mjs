// M1.5J.7.1: Creative Studio's coffee steam, one layer that never changes with the station. Node and sharp only.
//
//   node scripts/m15j71-creative-steam.mjs             writes the layers to docs/m1.5j/work/steam-fix/gen/ (review)
//   node scripts/m15j71-creative-steam.mjs --install   also writes public/scene/v2/m15j71/ and their crops (m14i2/)
//
// The approved plate holds the mug's steam in two places: most of it in the recovered station (m14f/creative.png, which
// rises), the rest in M1.4E's foreground layer (m14e/fg-steam.png). M1.4J.3 and M1.5J.7 swapped one split for another
// as the station left the floor, and their raised stone still held the steam's detail (the plate's own fine grain, and
// wherever the plate was darker than the estimated stone), so the plume's crisp detail rose 10 px with the stone while
// its soft body stayed: the steam changed as the station was hovered. Here there is one split, drawn in every state:
//
//   creative-stone       The station's stone under the steam, without it: per row, the stone beside the steam (left of
//                        it, the left strip's light pool; right of it, the unlit stone), lowered a little so the plate
//                        is brighter everywhere but where the stone really is darker. No structure of the steam is in it.
//                        In its top rows (left bare when the station rises), the stone's own grain from right of the
//                        steam. Drawn over the station always (it rises with it).
//   creative-steam       Everything the plate holds over that stone: the station's share and M1.4E's. In the foreground,
//                        always. Two edges of the stone are in the plate's steam, and would stay behind as lines when the
//                        stone rises: its top fades out over FADE rows below the ridge (the ridge cut the plume), and the
//                        step at the stone's foot (the plate's steam is about twice as bright over the stone as over the
//                        floor) is smoothed across it. Neither is put back into the stone (it would rise).
//   creative-rest        M1.5J.6's resting layer (m15j6/creative-rest.png: the station's pixels with the strips' light
//                        divided out), with the steam it holds over the left strip's stone (x 243-262) divided out as
//                        the stone's is.
//
// On the floor the picture is the plate's, except where the two edges above are softened (the report says how much).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const V2 = join(ROOT, "public", "scene", "v2");
const DIR = "m15j71";
const WORK = join(ROOT, "docs", "m1.5j", "work", "steam-fix", "gen");
const INSTALL = process.argv.includes("--install");
const W = 1672, H = 941;

const load = async (rel) => {
  const { data, info } = await sharp(join(V2, rel)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${rel}: ${info.width} x ${info.height}`);
  return Float32Array.from(data);
};
const st = await load("m14f/creative.png"), fg = await load("m14e/fg-steam.png"), rest = await load("m15j6/creative-rest.png");
const I = (x, y) => y * W + x;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const polyline = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [a, b] = [pts[k - 1], pts[k]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return pts.at(-1)[1]; };

/** The steam lies in x 244-327 (M1.4J.3's zone); the split comes in over SIDE px at its sides, outside it. */
const ZX0 = 242, ZX1 = 330, SIDE = 2;
/** The stone's upper edge (its ridge) here (M1.4J.3). */
const ridge = polyline([[242, 720.5], [262, 720.5], [279, 721], [283, 719.5], [292, 717], [300, 716], [318, 714.5], [330, 713.5]]);
/** The stone is this much darker than the rows beside it (the plate is brighter than that almost everywhere). */
const DROP = 3;
/** The left side's light pool reaches this far right (x): from TL0 to TL1 the stone becomes the right side's. */
const TL0 = 250, TL1 = 285;
/** The steam's top fades out over FADE rows from the ridge; the grain of the stone below the ridge, over GRAIN rows. */
const FADE = 6, GRAIN = 16;
/** Across the foot: the steam blurred (sigma FOOT_SIGMA rows), fully within FOOT_R0 rows of it, not past FOOT_R1. */
const FOOT_SIGMA = 4, FOOT_R0 = 4, FOOT_R1 = 9;

const alpha = (x, y) => st[I(x, y) * 4 + 3];
const opaque = (x, y) => alpha(x, y) === 255;
const pm = (buf, i, c) => (buf[i * 4 + c] * buf[i * 4 + 3]) / 255;
/** The plate: the station and M1.4E's steam over it. */
const whole = (i, c) => Math.min(255, pm(st, i, c) + pm(fg, i, c));
const foot = Array.from({ length: W }, (_, x) => { let f = 0; for (let y = 600; y < H; y++) if (opaque(x, y)) f = y; return f; });

// The stone beside the steam, row by row: the mean of a few columns, its median over 9 rows (without the groove's
// highlight), blurred a little.
const profile = (x0, x1) => {
  const p = Array.from({ length: H }, (_, y) => [0, 1, 2].map((c) => { let s = 0; for (let x = x0; x < x1; x++) s += whole(I(x, y), c); return s / (x1 - x0); }));
  const med = p.map((_, y) => [0, 1, 2].map((c) => { const v = []; for (let d = -4; d <= 4; d++) v.push(p[Math.min(H - 1, Math.max(0, y + d))][c]); return v.sort((a, b) => a - b)[4]; }));
  const s = 1.5, r = 5, k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / s) ** 2)), ks = k.reduce((a, b) => a + b);
  return med.map((_, y) => [0, 1, 2].map((c) => k.reduce((a, kk, i) => a + kk * med[Math.min(H - 1, Math.max(0, y + i - r))][c], 0) / ks));
};
const L = profile(232, 243), R = profile(331, 345);
const at = (p, y, c) => { const y0 = Math.floor(y), t = y - y0, g = (k) => p[Math.min(H - 1, Math.max(0, k))][c]; return g(y0) * (1 - t) + g(y0 + 1) * t; };
/** The stone's fine grain right of the steam (x GX0 to GX0 + GW), mirrored back and forth, along the stone's slope. */
const GX0 = 333, GW = 30;
const hp = (x, y, c) => { let s = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) s += whole(I(x + dx, y + dy), c); return whole(I(x, y), c) - s / 25; };

// ---- the stone (C) and the steam (S)
const C = new Float32Array(W * H * 4), S = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) S[i * 3 + c] = pm(fg, i, c);
const X0 = ZX0 - 2, X1 = ZX1 + 1; // the layer covers M1.5J.7's raised fill here (which rises with the books' fill)
for (let x = X0; x <= X1; x++) {
  const t = smooth((x - TL0) / (TL1 - TL0)), top = ridge(Math.min(ZX1, Math.max(ZX0, x))) + 2, bot = foot[x];
  const k = (((x - ZX0) % (2 * GW)) + 2 * GW) % (2 * GW), gx = GX0 + (k < GW ? k : 2 * GW - 1 - k);
  const side = smooth((x - ZX0) / SIDE) * smooth((ZX1 - 1 - x) / SIDE);
  for (let y = 700; y <= foot[x] + 3; y++) {
    const i = I(x, y), a = alpha(x, y);
    if (!a) continue;
    const v = (Math.min(y, bot) - top) / (bot - top);
    const gy = Math.round(y - 0.08 * (gx - x));
    const gw = 1 - smooth((y - ridge(x) - 6) / (GRAIN - 6));
    const w = side * smooth((y - ridge(x) - 0.5) / 1.5);
    for (let c = 0; c < 3; c++) {
      const base = (1 - t) * at(L, 722 + v * (foot[238] - 722), c) + t * at(R, 715 + v * (foot[338] - 715), c);
      const c0 = Math.max(0, base - DROP + gw * Math.max(-6, Math.min(6, hp(gx, gy, c))));
      const s = st[i * 4 + c];
      if (a === 255) {
        // the stone: the station where there is no steam; else the clean stone, never brighter than the station
        const clean = s - w * (s - Math.min(s, c0));
        C[i * 4 + c] = Math.round(clean);
        S[i * 3 + c] = Math.max(0, whole(i, c) - C[i * 4 + c]);
      } else {
        // the stone's soft last row: its colour, at its own coverage (over the floor, as the station's)
        C[i * 4 + c] = Math.round(s - side * (s - Math.min(s, c0)));
        S[i * 3 + c] = pm(fg, i, c) + ((s - C[i * 4 + c]) * a) / 255;
      }
    }
    C[i * 4 + 3] = a;
  }
}
// The steam's top: the ridge cut the plume; it fades out below it instead.
const plate = Float32Array.from(S);
for (let x = ZX0; x < ZX1; x++) for (let y = 700; y < Math.ceil(ridge(x)) + FADE + 2; y++) { const f = smooth((y - ridge(x) - 1) / FADE); for (let c = 0; c < 3; c++) S[I(x, y) * 3 + c] *= f; }
// The stone's foot: the station's dark foot line is bridged, then the step smoothed across it.
for (let x = ZX0; x < ZX1; x++) {
  const f = foot[x];
  for (let c = 0; c < 3; c++) {
    const a = (S[I(x, f - 4) * 3 + c] + S[I(x, f - 3) * 3 + c]) / 2, b = (S[I(x, f + 3) * 3 + c] + S[I(x, f + 4) * 3 + c]) / 2;
    for (let k = -2; k <= 2; k++) { const g = (k + 3) / 6, i = I(x, f + k) * 3 + c; S[i] = Math.max(S[i], (1 - g) * a + g * b); }
  }
}
{
  const r = Math.ceil(3 * FOOT_SIGMA), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / FOOT_SIGMA) ** 2)), ks = k.reduce((a, b) => a + b);
  const src = Float32Array.from(S);
  for (let x = ZX0 - 2; x < ZX1 + 2; x++) {
    const f = foot[Math.min(ZX1 - 1, Math.max(ZX0, x))];
    for (let y = f - FOOT_R1; y <= f + FOOT_R1; y++) {
      const g = 1 - smooth((Math.abs(y - f) - FOOT_R0) / (FOOT_R1 - FOOT_R0));
      for (let c = 0; c < 3; c++) { let b = 0; for (let j = 0; j < k.length; j++) b += k[j] * src[I(x, y + j - r) * 3 + c]; S[I(x, y) * 3 + c] += g * (b / ks - S[I(x, y) * 3 + c]); }
    }
  }
}

// ---- the resting layer, its steam divided out as the stone's
const RST = Float32Array.from(rest);
let restPx = 0;
for (let x = X0; x <= X1; x++) for (let y = 700; y <= foot[x] + 3; y++) {
  const i = I(x, y);
  if (!C[i * 4 + 3] || !rest[i * 4 + 3]) continue;
  let changed = false;
  for (let c = 0; c < 3; c++) { const s = st[i * 4 + c]; if (s > 0 && C[i * 4 + c] < s) { RST[i * 4 + c] = Math.round((rest[i * 4 + c] * C[i * 4 + c]) / s); changed = true; } }
  if (changed) restPx++;
}

// ---- report: what changes on the floor (stone + steam against the plate, where the steam or the stone is)
let n = 0, max = 0, sum = 0, topN = 0, footN = 0;
const restOld = Float32Array.from(S); // reuse buffer shape
for (let x = ZX0 - 4; x < ZX1 + 4; x++) for (let y = 696; y < 812; y++) {
  const i = I(x, y), a = C[i * 4 + 3] ? C[i * 4 + 3] / 255 : 0;
  let d = 0;
  for (let c = 0; c < 3; c++) {
    const under = a ? C[i * 4 + c] * a + 0 : 0, over = a ? st[i * 4 + c] * a : 0; // floor term cancels (same coverage)
    const now = (a ? under : pm(st, i, c)) + S[i * 3 + c], was = (a ? over : pm(st, i, c)) + pm(fg, i, c);
    d = Math.max(d, Math.abs(Math.min(255, now) - Math.min(255, was)));
  }
  if (d > 2) { n++; sum += d; if (y < ridge(Math.min(ZX1, Math.max(ZX0, x))) + FADE + 3) topN++; else if (Math.abs(y - foot[Math.min(ZX1 - 1, Math.max(ZX0, x))]) <= FOOT_R1) footN++; }
  max = Math.max(max, d);
}
const report = { rest: { changedPx: n, max: Math.round(max), mean: +(n ? sum / n : 0).toFixed(1), underRidge: topN, acrossFoot: footN, elsewhere: n - topN - footN }, restLayerPx: restPx };

// ---- write
const toRGBA = (buf, ch, alphaOf) => { const o = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { const a = alphaOf(i); if (!a) continue; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, Math.round(buf[i * ch + c]))); o[i * 4 + 3] = a; } return o; };
const steamRGBA = toRGBA(S, 3, (i) => ([0, 1, 2].some((c) => Math.round(S[i * 3 + c]) > 0) ? 255 : 0));
const stoneRGBA = toRGBA(C, 4, (i) => C[i * 4 + 3]);
const restRGBA = toRGBA(RST, 4, (i) => rest[i * 4 + 3]);
const files = { "creative-steam": steamRGBA, "creative-stone": stoneRGBA, "creative-rest": restRGBA };
mkdirSync(WORK, { recursive: true });
const bbox = (o) => { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o[I(x, y) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; };
for (const [name, o] of Object.entries(files)) {
  await sharp(o, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(WORK, `${name}.png`));
  report[name] = bbox(o);
}
if (INSTALL) {
  mkdirSync(join(V2, DIR), { recursive: true });
  const crops = {}, rows = [];
  for (const name of Object.keys(files)) {
    const src = join(V2, DIR, `${name}.png`), out = join(V2, "m14i2", `${DIR}-${name}.png`);
    writeFileSync(src, readFileSync(join(WORK, `${name}.png`)));
    const b = report[name], r = { x: Math.max(0, b.x0 - 2), y: Math.max(0, b.y0 - 2) };
    r.w = Math.min(W, b.x1 + 3) - r.x; r.h = Math.min(H, b.y1 + 3) - r.y;
    await sharp(readFileSync(src)).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(out);
    // lossless: the crop's pixels are the source's
    const a = await sharp(src).ensureAlpha().extract({ left: r.x, top: r.y, width: r.w, height: r.h }).raw().toBuffer(), c = await sharp(out).ensureAlpha().raw().toBuffer();
    const o = files[name]; let vis = 0; for (let i = 0; i < W * H; i++) if (o[i * 4 + 3]) vis++;
    crops[`/scene/v2/${DIR}/${name}.png`] = { src: `/scene/v2/m14i2/${DIR}-${name}.png`, ...r };
    rows.push({ source: `/scene/v2/${DIR}/${name}.png`, crop: `/scene/v2/m14i2/${DIR}-${name}.png`, canvas: [W, H], rect: r, visible_bbox: { x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 }, alpha_coverage_pct: +((100 * vis) / (W * H)).toFixed(3), visible_px: vis, decoded_mb: [+((W * H * 4) / 2 ** 20).toFixed(3), +((r.w * r.h * 4) / 2 ** 20).toFixed(3)], bytes: [statSync(src).size, statSync(out).size], lossless: Buffer.compare(a, c) === 0 });
  }
  writeFileSync(join(WORK, "crops.json"), JSON.stringify({ crops, rows }, null, 1) + "\n");
  report.crops = crops;
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
