// M1.5J.7.7: Creative Studio's floor reflection left of the mug ends in a taper, not a vertical cut.
//   node scripts/m15j77-floor-reflection.mjs             writes the layer and a report to docs/m1.5j/work/steam-left/gen/
//   node scripts/m15j77-floor-reflection.mjs --install   also writes public/scene/v2/m15j77/creative-floor-rest.png and its crop
//
// Why: M1.4J.3's floor light (m14j3/creative-floor-rest.png, from M1.4H.3's creative-floor share) holds the glossy
// floor's reflection of the strip's left end: vertical streaks at x 185-229, y 781-809. Its brightest streak is its
// last one (x 222-226), and the light stops dead after it, 37 -> 0 within x 226-231, because the plate's own steam lay
// over the floor from there on and nothing of the floor's light was recovered under it. The plate's steam hid that
// end; M1.5J.7.5's plume starts narrower (x ~262 at the rim), so in every powered state (and faintly at rest, through
// the standby copy) the reflection ends in a vertical edge immediately left of the mug's rim.
//
// This layer is the same image with the reflection continued past its end: each row takes the mean of the
// reflection's last columns (premultiplied) and fades it out with a cosine from x 227 to x 254, and a pixel keeps
// its own light where that is brighter. Nothing at x <= 226 or outside rows 781-809 changes. Lite keeps M1.4J.3's
// layer (there the plate's steam still covers the end).
import sharp from "sharp";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941;
const SRC = "public/scene/v2/m14j3/creative-floor-rest.png";
const CROP = { x: 49, y: 669, w: 507, h: 147 }; // m14j3/creative-floor-rest's crop (scene-crops.ts), kept
const WORK = "docs/m1.5j/work/steam-left/gen";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

const img = await sharp(SRC).ensureAlpha().raw().toBuffer();
const prem = (x, y, c) => { const i = (y * W + x) * 4; return (img[i + c] * img[i + 3]) / 255; };

// the reflection's end: its last full columns, and where it fades out
const COLS = [218, 226]; // mean over these columns, per row
const FROM = 227, TO = 254; // full at FROM, zero at TO
const ROWS = [781, 809];
const fade = (x) => (x <= FROM ? 1 : x >= TO ? 0 : 0.5 * (1 + Math.cos((Math.PI * (x - FROM)) / (TO - FROM))));

const out = Buffer.from(img);
let changed = 0, x0 = W, y0 = H, x1 = -1, y1 = -1, maxAdd = 0;
for (let y = ROWS[0]; y <= ROWS[1]; y++) {
  const prof = [0, 1, 2].map((c) => { let s = 0; for (let x = COLS[0]; x <= COLS[1]; x++) s += prem(x, y, c); return s / (COLS[1] - COLS[0] + 1); });
  for (let x = FROM; x < TO; x++) {
    const f = fade(x);
    const own = [0, 1, 2].map((c) => prem(x, y, c));
    const ext = prof.map((v) => v * f);
    const nw = own.map((v, c) => Math.max(v, ext[c]));
    if (!nw.some((v, c) => v - own[c] >= 0.5)) continue; // its own light is as bright: kept byte for byte
    const a = Math.max(...nw) / 255;
    const i = (y * W + x) * 4;
    const na = Math.round(a * 255);
    if (na === 0) continue;
    for (let c = 0; c < 3; c++) out[i + c] = Math.min(255, Math.round(nw[c] / a));
    out[i + 3] = na;
    changed++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    maxAdd = Math.max(maxAdd, Math.max(...nw.map((v, c) => v - own[c])));
  }
}
// outside the changed box, every byte is the source's
let outside = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
  const i = (y * W + x) * 4; if (out[i] !== img[i] || out[i + 1] !== img[i + 1] || out[i + 2] !== img[i + 2] || out[i + 3] !== img[i + 3]) outside++;
}
const png = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(WORK, "creative-floor-rest.png"), png);
const report = {
  source: SRC, profileColumns: COLS, fade: { from: FROM, to: TO, shape: "cosine" }, rows: ROWS,
  changedPx: changed, changedBox: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, maxAddedLight: +maxAdd.toFixed(1), changedOutsideBox: outside,
};
if (INSTALL) {
  const V2 = "public/scene/v2", DIR = "m15j77";
  mkdirSync(join(V2, DIR), { recursive: true });
  const src = join(V2, DIR, "creative-floor-rest.png"), crop = join(V2, "m14i2", `${DIR}-creative-floor-rest.png`);
  writeFileSync(src, png);
  const r = CROP;
  // the crop holds every visible pixel
  let vis = 0, bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[(y * W + x) * 4 + 3]) { vis++; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  const inside = bx0 >= r.x && by0 >= r.y && bx1 < r.x + r.w && by1 < r.y + r.h;
  await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(crop);
  const ca = await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).raw().toBuffer();
  const cc = await sharp(readFileSync(crop)).ensureAlpha().raw().toBuffer();
  report.crop = {
    source: `/scene/v2/${DIR}/creative-floor-rest.png`, crop: `/scene/v2/m14i2/${DIR}-creative-floor-rest.png`, rect: r,
    visible_bbox: { x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1 }, allVisibleInCrop: inside,
    alpha_coverage_pct: +((vis / (W * H)) * 100).toFixed(3), visible_px: vis,
    decoded_mb: [+((W * H * 4) / 1048576).toFixed(3), +((r.w * r.h * 4) / 1048576).toFixed(3)],
    bytes: [statSync(src).size, statSync(crop).size], lossless: Buffer.compare(ca, cc) === 0,
  };
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
