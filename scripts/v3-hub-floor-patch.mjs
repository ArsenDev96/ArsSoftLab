// Lab V3 (/lab-v3 only): a patch for the night environment's floor behind the central A. Node and sharp only.
//   node scripts/v3-hub-floor-patch.mjs             writes the patch and a preview to docs/m2.3/work/hub-color/gen/
//   node scripts/v3-hub-floor-patch.mjs --install   also writes public/scene/v3/m23/hub-floor.webp
//
// V2's dusk environment has a warm streak on the polished floor behind the hub, straight above the A: the sunset's
// glitter path under the central arch. M2.2's night grade (scripts/m22-night-environment.mjs) keeps bright warm floor
// pixels as a practical light's reflection, so the streak kept almost its dusk brightness and colour (about 94 %, a
// peach (205,152,108) against a (58,64,77) floor) over a night sky with no sun. It ends at the A, inside the hub's
// rings, where it read as a peach patch.
//
// The patch re-grades only that streak, in linear light, from V3's own night environment (read only): each pixel is
// scaled per channel by the ratio of the floor beside the streak (the same row, left and right of it) to the streak's
// own smoothed light, so the floor's texture is kept and its level and colour become the night floor's. Pixels outside
// the streak are copied unchanged. SceneV3 draws the patch directly over the environment, at the patch's own place.
import sharp from "sharp";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SRC = "public/scene/v3/m22/environment-night.webp";
const WORK = "docs/m2.3/work/hub-color/gen";
const INSTALL = process.argv.includes("--install");
/**
 * The patch (scene px): around the streak, from the hub's rim up under Educational's platform (whose edge, at about
 * y 495, hides the floor above it at rest; powered, Educational lifts and shows a few rows more).
 */
export const PATCH = { x: 776, y: 456, w: 128, h: 144 };
/** The floor beside the streak, left and right of it (scene x). */
const REF = { left: [784, 796], right: [884, 896] };
mkdirSync(WORK, { recursive: true });

const toLin = new Float32Array(256).map((_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const toSrgb = (l) => { const c = Math.max(0, Math.min(1, l)); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const { x: X, y: Y, w: PW, h: PH } = PATCH;
const { data: src } = await sharp(SRC).removeAlpha().extract({ left: X, top: Y, width: PW, height: PH }).raw().toBuffer({ resolveWithObject: true });
const N = PW * PH;
const lin = new Float32Array(N * 3);
for (let i = 0; i < N * 3; i++) lin[i] = toLin[src[i]];

/** A box blur of one channel plane (separable, clamped at the patch's edges). */
const blur = (plane, rx, ry) => {
  const tmp = new Float32Array(N), out = new Float32Array(N);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    let s = 0, n = 0;
    for (let d = -rx; d <= rx; d++) { const xx = x + d; if (xx < 0 || xx >= PW) continue; s += plane[y * PW + xx]; n++; }
    tmp[y * PW + x] = s / n;
  }
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    let s = 0, n = 0;
    for (let d = -ry; d <= ry; d++) { const yy = y + d; if (yy < 0 || yy >= PH) continue; s += tmp[yy * PW + x]; n++; }
    out[y * PW + x] = n ? s / n : tmp[y * PW + x];
  }
  return out;
};
const plane = (c) => { const p = new Float32Array(N); for (let i = 0; i < N; i++) p[i] = lin[i * 3 + c]; return p; };
// the streak's own light, smoothed (texture removed); the floor beside it, per row, smoothed more along the row
const S = [0, 1, 2].map((c) => blur(plane(c), 8, 4));
const band = (plane, [a, b], y) => { let s = 0; for (let x = a; x <= b; x++) s += plane[y * PW + (x - X)]; return s / (b - a + 1); };
const Sv = [0, 1, 2].map((c) => blur(plane(c), 0, 6));

const out = Buffer.from(src);
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
let changed = 0, maxShift = 0;
for (let y = 0; y < PH; y++) {
  const L = [0, 1, 2].map((c) => band(Sv[c], REF.left, y)), R = [0, 1, 2].map((c) => band(Sv[c], REF.right, y));
  const cl = (REF.left[0] + REF.left[1]) / 2, cr = (REF.right[0] + REF.right[1]) / 2;
  for (let x = 0; x < PW; x++) {
    const sx = X + x, p = y * PW + x;
    const t = Math.max(0, Math.min(1, (sx - cl) / (cr - cl)));
    const ref = [0, 1, 2].map((c) => L[c] + (R[c] - L[c]) * t);
    const own = [0, 1, 2].map((c) => S[c][p]);
    // only where the streak is (its smoothed light above the floor beside it), between the reference bands; only
    // ever darker, never lighter, than the source
    const excess = lum(...own) / Math.max(1e-5, lum(...ref));
    const w = smooth(1, 1.08, excess) * smooth(cl - 4, cl + 6, sx) * smooth(cr + 4, cr - 6, sx);
    if (w <= 0) continue;
    for (let c = 0; c < 3; c++) {
      const v = lin[p * 3 + c], k = Math.min(1, ref[c] / Math.max(1e-5, own[c]));
      const o = toSrgb(v + (v * k - v) * w);
      maxShift = Math.max(maxShift, Math.abs(o - src[p * 3 + c]));
      out[p * 3 + c] = o;
    }
    changed++;
  }
}

const img = sharp(out, { raw: { width: PW, height: PH, channels: 3 } });
await img.clone().png().toFile(join(WORK, "hub-floor.png"));
await sharp(src, { raw: { width: PW, height: PH, channels: 3 } }).png().toFile(join(WORK, "hub-floor-source.png"));
console.log(`patch ${PW}x${PH} at (${X},${Y}); ${changed} px re-graded, largest channel change ${maxShift}`);
if (INSTALL) {
  const dir = "public/scene/v3/m23";
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "hub-floor.webp");
  await img.clone().webp({ lossless: true, effort: 6 }).toFile(file);
  console.log(`installed ${file} (${(statSync(file).size / 1024).toFixed(1)} KB)`);
}
