// M1.5J.7.4: Creative Studio's coffee steam as one clean transparent plume. Node and sharp only.
//
//   node scripts/m15j74-creative-steam.mjs             writes the layers to docs/m1.5j/work/steam-replace/gen/ (review)
//   node scripts/m15j74-creative-steam.mjs --install   also writes creative-stone and creative-rest to public/scene/v2/m15j74/
//                                                      and their crops (m14i2/)
//
// M1.5J.7.4's steam was visually rejected; M1.5J.7.5's procedural plume (scripts/m15j75-creative-steam.mjs) replaced
// it. Its steam-free stone and resting layer are kept (the plume is drawn over them), so only those two are installed.
//
// M1.5J.7.1 to M1.5J.7.3 kept the steam as "the plate minus what lies behind it" (added light, or a translucent copy of
// the plate). Whatever lay behind it in the plate came with it: the stone's foot, as a horizontal cut, and the plate's
// lit floor, which is warmer and brighter than the scene's, as a lighter slab in the plume's lower half. Here the
// steam holds no background at all:
//
//   creative-steam   A matte: one steam colour (smoothly varying, as the plate's is) and the steam's coverage. The
//                    coverage is what the plume adds to the plate's own background, which is estimated in one model
//                    across the plume (each row from the plate beside it, along the stone's slope above its foot and
//                    along the floor below it, so the foot line is in the estimate and not in the steam), then
//                    softened a little (the stone's and the floor's grain are not steam). Behind the mug it continues
//                    straight down (the mug's rim is not steam). Drawn over the scene (normal blending), in the
//                    foreground, the same in every state.
//   creative-stone   M1.5J.7.1's stone under the steam (scripts/m15j71-creative-steam.mjs), with the stone's grain
//                    throughout (M1.5J.7.1 put it only under the ridge: its steam, added light, carried the plate's
//                    grain; this one carries none). Rises with the station.
//   creative-rest    M1.5J.6's resting layer with the steam over the left strip's stone divided out as the stone's.
//
// At rest the picture is the plate's above the stone's foot (to within the softening); below it the steam lies over the
// scene's own floor, darker than the plate's, as steam does: it no longer brings the plate's floor with it.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const V2 = join(ROOT, "public", "scene", "v2");
const DIR = "m15j74";
const WORK = join(ROOT, "docs", "m1.5j", "work", "steam-replace", "gen");
const INSTALL = process.argv.includes("--install");
const W = 1672, H = 941;

const load = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== W || info.height !== H) throw new Error(`${file}: ${info.width} x ${info.height}`);
  return Float32Array.from(data);
};
const st = await load(join(V2, "m14f/creative.png")), fg = await load(join(V2, "m14e/fg-steam.png"));
const rest = await load(join(V2, "m15j6/creative-rest.png")), mug = await load(join(V2, "m14e/fg-table.png"));
/** The approved plate (the steam's only source). */
const P = await load(join(ROOT, "docs/m1.3k/package/01-source/environment-lines-removed.png"));
const I = (x, y) => y * W + x;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const polyline = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let k = 1; k < pts.length; k++) if (x <= pts[k][0]) { const [a, b] = [pts[k - 1], pts[k]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return pts.at(-1)[1]; };
const luma = (b, i) => 0.2126 * b[i * 4] + 0.7152 * b[i * 4 + 1] + 0.0722 * b[i * 4 + 2];

/** The steam lies in x 244-327 (M1.4J.3's zone); the split comes in over SIDE px at its sides, outside it. */
const ZX0 = 242, ZX1 = 330, SIDE = 2;
/** The stone's upper edge (its ridge) here (M1.4J.3). */
const ridge = polyline([[242, 720.5], [262, 720.5], [279, 721], [283, 719.5], [292, 717], [300, 716], [318, 714.5], [330, 713.5]]);
const rx = (x) => ridge(Math.min(ZX1, Math.max(ZX0, x)));
/** The stone is this much darker than the rows beside it (the plate is brighter than that almost everywhere). */
const DROP = 3;
/** The left side's light pool reaches this far right (x): from TL0 to TL1 the stone becomes the right side's. */
const TL0 = 250, TL1 = 285;
/** The stone's grain, from right of the steam (x GX0 to GX0 + GW), mirrored back and forth, at the same height on the
 * stone; not from its last rows (the foot) nor from the unlit strip's groove (STRIP rows, at x GX0). */
const GX0 = 333, GW = 30, STRIP = [740, 746];

const alpha = (x, y) => st[I(x, y) * 4 + 3];
const opaque = (x, y) => alpha(x, y) === 255;
const pm = (buf, i, c) => (buf[i * 4 + c] * buf[i * 4 + 3]) / 255;
/** The plate as the station and M1.4E's steam over it (what the stone layer replaces). */
const whole = (i, c) => Math.min(255, pm(st, i, c) + pm(fg, i, c));
const foot = Array.from({ length: W }, (_, x) => { let f = 0; for (let y = 600; y < H; y++) if (opaque(x, y)) f = y; return f; });

// =====================================================================================================================
// The stone (M1.5J.7.1's model, grain throughout)
// =====================================================================================================================
const profile = (x0, x1) => {
  const p = Array.from({ length: H }, (_, y) => [0, 1, 2].map((c) => { let s = 0; for (let x = x0; x < x1; x++) s += whole(I(x, y), c); return s / (x1 - x0); }));
  const med = p.map((_, y) => [0, 1, 2].map((c) => { const v = []; for (let d = -4; d <= 4; d++) v.push(p[Math.min(H - 1, Math.max(0, y + d))][c]); return v.sort((a, b) => a - b)[4]; }));
  const s = 1.5, r = 5, k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / s) ** 2)), ks = k.reduce((a, b) => a + b);
  return med.map((_, y) => [0, 1, 2].map((c) => k.reduce((a, kk, i) => a + kk * med[Math.min(H - 1, Math.max(0, y + i - r))][c], 0) / ks));
};
const L = profile(232, 243), R = profile(331, 345);
const at = (p, y, c) => { const y0 = Math.floor(y), t = y - y0, g = (k) => p[Math.min(H - 1, Math.max(0, k))][c]; return g(y0) * (1 - t) + g(y0 + 1) * t; };
const hp = (x, y, c) => { let s = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) s += whole(I(x + dx, y + dy), c); return whole(I(x, y), c) - s / 25; };
/** The grain's source row for a stone row at v (0 at the ridge, 1 at the foot) in source column gx. */
const grainRow = (gx, v) => {
  const top = rx(gx) + 3, bot = foot[gx] - 5;
  let y = Math.round(top + v * (bot - top));
  const s = STRIP[0] + Math.round(0.08 * (gx - GX0)), e = STRIP[1] + Math.round(0.08 * (gx - GX0));
  if (y >= s && y <= e) y -= e - s + 2;
  return y;
};

const C = new Float32Array(W * H * 4);
const X0 = ZX0 - 2, X1 = ZX1 + 1; // the layer covers M1.5J.7's raised fill here (which rises with the books' fill)
for (let x = X0; x <= X1; x++) {
  const t = smooth((x - TL0) / (TL1 - TL0)), top = rx(x) + 2, bot = foot[x];
  const k = (((x - ZX0) % (2 * GW)) + 2 * GW) % (2 * GW), gx = GX0 + (k < GW ? k : 2 * GW - 1 - k);
  const side = smooth((x - ZX0) / SIDE) * smooth((ZX1 - 1 - x) / SIDE);
  for (let y = 700; y <= foot[x] + 3; y++) {
    const i = I(x, y), a = alpha(x, y);
    if (!a) continue;
    const v = (Math.min(y, bot) - top) / (bot - top);
    const gy = grainRow(gx, Math.max(0, Math.min(1, v)));
    const w = side * smooth((y - ridge(x) - 0.5) / 1.5);
    for (let c = 0; c < 3; c++) {
      const base = (1 - t) * at(L, 722 + v * (foot[238] - 722), c) + t * at(R, 715 + v * (foot[338] - 715), c);
      const c0 = Math.max(0, base - DROP + Math.max(-6, Math.min(6, hp(gx, gy, c))));
      const s = st[i * 4 + c];
      if (a === 255) C[i * 4 + c] = Math.round(s - w * (s - Math.min(s, c0)));
      else C[i * 4 + c] = Math.round(s - side * (s - Math.min(s, c0))); // its soft last row, at its own coverage
    }
    C[i * 4 + 3] = a;
  }
}

// The resting layer, its steam divided out as the stone's.
const RST = Float32Array.from(rest);
let restPx = 0;
for (let x = X0; x <= X1; x++) for (let y = 700; y <= foot[x] + 3; y++) {
  const i = I(x, y);
  if (!C[i * 4 + 3] || !rest[i * 4 + 3]) continue;
  let changed = false;
  for (let c = 0; c < 3; c++) { const s = st[i * 4 + c]; if (s > 0 && C[i * 4 + c] < s) { RST[i * 4 + c] = Math.round((rest[i * 4 + c] * C[i * 4 + c]) / s); changed = true; } }
  if (changed) restPx++;
}

// =====================================================================================================================
// The steam: a matte, from the plate alone
// =====================================================================================================================
/** Where the matte is made; below YB the mug covers everything. */
const YB = 812;
/** The plate beside the plume, sampled for its background. */
const LX = [230, 242], RX = [331, 345];
/** The steam's own brightness (luma) where it is opaque; the coverage it adds that is only the estimate's noise. */
const YC = 170, NOISE = 0.03;
/** The softening (sigma, px); the steam fades out over TOP rows below the ridge (the ridge cut the plume). */
const SOFT = 0.8, TOP = 8;

// The plate's background under the plume, one model: each row interpolated from the plate beside the plume, in rows
// that follow the stone (v, ridge to foot) above its foot and the floor (rows below the foot) under it.
const sample = (x0, x1, yOf) => (q, c) => { const v = []; for (let x = x0; x < x1; x++) for (let d = -2; d <= 2; d++) v.push(P[I(x, Math.round(yOf(x, q)) + d) * 4 + c]); v.sort((a, b) => a - b); return v[v.length >> 1]; };
const stoneY = (x, v) => rx(x) + 2 + v * (foot[x] - rx(x) - 2);
const floorY = (x, k) => foot[x] + k;
const Ls = sample(...LX, stoneY), Rs = sample(...RX, stoneY), Lf = sample(...LX, floorY), Rf = sample(...RX, floorY);
const B0 = new Float32Array(W * H * 4);
for (let x = ZX0; x < ZX1; x++) {
  const t = smooth((x - TL0) / (TL1 - TL0)), top = rx(x) + 2;
  for (let y = 700; y < YB; y++) for (let c = 0; c < 3; c++) {
    let b;
    if (y < top) b = P[I(x, y) * 4 + c];
    else if (y <= foot[x] - 2) { const v = (y - top) / (foot[x] - top); b = (1 - t) * Ls(v, c) + t * Rs(v, c); }
    else { const k = y - foot[x]; b = (1 - t) * Lf(k, c) + t * Rf(k, c); }
    B0[I(x, y) * 4 + c] = b;
  }
}
// The stone's foot, beside the plume, is a dark line over a bright band of floor; under the plume the plate shows much
// less of it (the steam is dense there). Taken whole, it would print itself into the steam as a light and a dark line.
// So the foot's pattern (FOOT_BAND rows around the foot, over a straight line between the rows outside it) is put in
// at the one strength and row offset that leave the steam's coverage smoothest across the foot (fitted below).
const FOOT_BAND = [-6, 8];
const withFoot = (s, dk) => {
  const b = Float32Array.from(B0);
  for (let x = ZX0; x < ZX1; x++) {
    const y0 = foot[x] + FOOT_BAND[0] - 1, y1 = foot[x] + FOOT_BAND[1] + 1;
    for (let y = y0 + 1; y < y1; y++) for (let c = 0; c < 3; c++) {
      const lin = B0[I(x, y0) * 4 + c] + ((B0[I(x, y1) * 4 + c] - B0[I(x, y0) * 4 + c]) * (y - y0)) / (y1 - y0);
      const ys = Math.min(y1, Math.max(y0, y - dk));
      const linS = B0[I(x, y0) * 4 + c] + ((B0[I(x, y1) * 4 + c] - B0[I(x, y0) * 4 + c]) * (ys - y0)) / (y1 - y0);
      b[I(x, y) * 4 + c] = lin + s * (B0[I(x, ys) * 4 + c] - linS);
    }
  }
  return b;
};
// Coverage: the luma the plume adds over that background, against the steam's own.
const mugTop = Array.from({ length: W }, (_, x) => { for (let y = 770; y < H; y++) if (mug[I(x, y) * 4 + 3] > 0) return y; return H; });
const coverage = (b) => { const a = new Float32Array(W * H); for (let x = ZX0; x < ZX1; x++) for (let y = 700; y < YB; y++) { const i = I(x, y), yb = luma(b, i); a[i] = Math.max(0, Math.min(1, (luma(P, i) - yb) / Math.max(20, YC - yb))); } return a; };
/** Roughness across the foot: the squared second difference of the coverage down each column, rows foot - 10 .. + 12. */
const rough = (a) => { let r = 0; for (let x = ZX0 + 4; x < ZX1 - 4; x++) for (let y = foot[x] - 10; y < foot[x] + 12; y++) { const d = a[I(x, y - 1)] - 2 * a[I(x, y)] + a[I(x, y + 1)]; r += d * d; } return r; };
let fit = { s: 1, dk: 0, r: Infinity };
for (let s10 = 0; s10 <= 10; s10++) for (let dk = -3; dk <= 3; dk++) { const r = rough(coverage(withFoot(s10 / 10, dk))); if (r < fit.r) fit = { s: s10 / 10, dk, r }; }
const B = withFoot(fit.s, fit.dk);
const A = coverage(B);
// Behind the mug: straight down from just above its rim (RIM, at the latest); beside it, below the rim, it fades out
// over a few rows (what the plate holds there is the floor's reflection of the mug, not steam).
const RIM = 790, RIM_TOP = 792;
for (let x = ZX0; x < ZX1; x++) {
  const m = Math.min(RIM, mugTop[x] - 3);
  for (let y = m + 1; y < YB; y++) A[I(x, y)] = A[I(x, m)] * Math.max(mug[I(x, y) * 4 + 3] / 255, 1 - smooth((y - RIM_TOP) / 4));
}
// The steam's colour where it is dense (the plate's B + D / a), smoothed; elsewhere the dense steam's mean.
const blur2 = (src, s, x0, x1, y0, y1) => {
  const r = Math.ceil(3 * s), k = Array.from({ length: 2 * r + 1 }, (_, j) => Math.exp(-0.5 * ((j - r) / s) ** 2));
  const t = new Float32Array(src.length), o = new Float32Array(src.length);
  for (let y = y0 - r; y < y1 + r; y++) for (let x = x0; x < x1; x++) { let a = 0, n = 0; for (let j = 0; j < k.length; j++) { const xx = x + j - r; if (xx < x0 || xx >= x1) continue; a += k[j] * src[I(xx, y)]; n += k[j]; } t[I(x, y)] = a / n; }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let a = 0, n = 0; for (let j = 0; j < k.length; j++) { const yy = y + j - r; if (yy < y0 || yy >= y1) continue; a += k[j] * t[I(x, yy)]; n += k[j]; } o[I(x, y)] = a / n; }
  return o;
};
const wgt = new Float32Array(W * H), col = [0, 1, 2].map(() => new Float32Array(W * H));
const mean = [0, 0, 0]; let mn = 0;
for (let x = ZX0; x < ZX1; x++) for (let y = 700; y < Math.min(YB, mugTop[x] - 3); y++) {
  const i = I(x, y), a = A[i];
  if (a < 0.35) continue;
  const w = a * a; wgt[i] = w;
  for (let c = 0; c < 3; c++) { const v = Math.min(255, B[i * 4 + c] + (P[i * 4 + c] - B[i * 4 + c]) / a); col[c][i] = w * v; mean[c] += v; }
  mn++;
}
for (let c = 0; c < 3; c++) mean[c] /= mn;
const wb = blur2(wgt, 8, ZX0, ZX1, 700, YB), cb = col.map((b) => blur2(b, 8, ZX0, ZX1, 700, YB));
// The matte, softened; the estimate's noise dropped; faded at the zone's sides and below the ridge.
const S = blur2(A, SOFT, ZX0 - 6, ZX1 + 6, 700, YB);
const steam = Buffer.alloc(W * H * 4);
let maxA = 0;
for (let x = ZX0 - 6; x < ZX1 + 6; x++) for (let y = 700; y < YB; y++) {
  const i = I(x, y);
  const side = smooth((x - ZX0) / 6) * smooth((ZX1 - 1 - x) / 6), topf = smooth((y - rx(x) - 1) / TOP);
  const a = (Math.max(0, (S[i] - NOISE) / (1 - NOISE)) * side * topf);
  if (a < 0.004) continue;
  const k = Math.min(1, wb[i] / 0.08); // where the dense steam is far, its mean colour
  for (let c = 0; c < 3; c++) steam[i * 4 + c] = Math.round(Math.min(255, k * (cb[c][i] / Math.max(1e-6, wb[i])) + (1 - k) * mean[c]));
  steam[i * 4 + 3] = Math.round(255 * a);
  maxA = Math.max(maxA, a);
}

// =====================================================================================================================
// Report: the resting picture against the plate, above the foot (stone + steam) and over the floor
// =====================================================================================================================
const restAt = (i, bg) => [0, 1, 2].map((c) => { const a = steam[i * 4 + 3] / 255; return a * steam[i * 4 + c] + (1 - a) * bg(c); });
let n = 0, sum = 0, max = 0;
for (let x = ZX0; x < ZX1; x++) for (let y = Math.ceil(rx(x)) + 2; y < foot[x] - 1; y++) {
  const i = I(x, y), o = restAt(i, (c) => C[i * 4 + c]);
  const d = Math.max(...o.map((v, c) => Math.abs(v - P[i * 4 + c])));
  sum += d; max = Math.max(max, d); n++;
}
const report = { footFit: { strength: fit.s, rowOffset: fit.dk, roughness: +fit.r.toFixed(3), roughnessUnfitted: +rough(coverage(B0)).toFixed(3) }, steamColourMean: mean.map(Math.round), maxCoverage: +maxA.toFixed(2), restAboveFootVsPlate: { px: n, mean: +(sum / n).toFixed(1), max: Math.round(max) }, restLayerPx: restPx };

// =====================================================================================================================
// Write
// =====================================================================================================================
const toRGBA = (buf) => { const o = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { const a = buf[i * 4 + 3]; if (!a) continue; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, Math.round(buf[i * 4 + c]))); o[i * 4 + 3] = a; } return o; };
const files = { "creative-steam": steam, "creative-stone": toRGBA(C), "creative-rest": toRGBA(RST) };
mkdirSync(WORK, { recursive: true });
const bbox = (o) => { let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o[I(x, y) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; };
for (const [name, o] of Object.entries(files)) {
  await sharp(o, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(WORK, `${name}.png`));
  report[name] = bbox(o);
}
if (INSTALL) {
  mkdirSync(join(V2, DIR), { recursive: true });
  const crops = {}, rows = [];
  for (const name of ["creative-stone", "creative-rest"]) { // the steam was rejected (M1.5J.7.5 replaced it)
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
