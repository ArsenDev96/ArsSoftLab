// M1.5J.7.8: the fragment left of the mug's rim, between the rim's tip and the handle, is cleared.
//   node scripts/m15j78-mug-left.mjs             writes the layer, an isolation image and a report to docs/m1.5j/work/mug-left/gen/
//   node scripts/m15j78-mug-left.mjs --install   also writes public/scene/v2/m15j78/fg-table.png and its crop (m14i2/)
//
// Why: the mug layer (M1.4E's m14e/fg-table, and M1.5J.7.6's m15j76/fg-table made from it) holds a block of flat,
// brownish fill at x 227-236, y 800-814: left of the mug's outline (the wall's lit edge is x 237-238, just inside the
// rim's tip, as x 317-320 is on the right, where the layer ends at x 322) and above the handle's top arc (y 815).
// Its rows are near copies of each other (806-811), luma 38-55 over a floor of 23-30: baked fill, not the mug.
// M1.5J.7.6 cleared the plate's strip above it down to the rim tip's level, which left the block with a flat top at
// y 800: a small horizontal fragment beside the rim. This layer is M1.5J.7.6's with only that block's alpha cleared,
// with a one-pixel soft edge against the wall (x 236) and the handle (y 814). No colour changes; the rim, wall,
// handle, coffee and books are untouched. Static Lite keeps m14e/fg-table.
import sharp from "sharp";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941;
const SRC = "public/scene/v2/m15j76/fg-table.png";
const CROP = { x: 0, y: 731, w: 450, h: 210 }; // the mug layer's crop (scene-crops.ts), kept
const WORK = "docs/m1.5j/work/mug-left/gen";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

const BLOCK = { x0: 227, x1: 236, y0: 799, y1: 814 };
const WALL = 237, HANDLE = 815, EDGE = 0.35; // full from these; EDGE kept one pixel before each
const keepX = (x) => (x >= WALL ? 1 : x === WALL - 1 ? EDGE : 0);
const keepY = (y) => (y >= HANDLE ? 1 : y === HANDLE - 1 ? EDGE : 0);

const img = await sharp(SRC).ensureAlpha().raw().toBuffer();
const out = Buffer.from(img);
let changed = 0, x0 = W, y0 = H, x1 = -1, y1 = -1;
for (let y = BLOCK.y0; y <= BLOCK.y1; y++) for (let x = BLOCK.x0; x <= BLOCK.x1; x++) {
  const i = (y * W + x) * 4; if (!img[i + 3]) continue;
  const na = Math.round(img[i + 3] * Math.max(keepX(x), keepY(y)));
  if (na !== img[i + 3]) { out[i + 3] = na; changed++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
}
let rgb = 0, outside = 0;
for (let p = 0; p < W * H; p++) {
  const i = p * 4, x = p % W, y = (p / W) | 0;
  if (out[i] !== img[i] || out[i + 1] !== img[i + 1] || out[i + 2] !== img[i + 2]) rgb++;
  if (out[i + 3] !== img[i + 3] && !(x >= BLOCK.x0 && x <= BLOCK.x1 && y >= BLOCK.y0 && y <= BLOCK.y1)) outside++;
}
const png = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(WORK, "fg-table.png"), png);

// The layer in isolation, before and after, over magenta (x 205-265, y 784-832, 10x): what the layer itself draws there.
const R = { x: 205, y: 784, w: 60, h: 48 }, S = 10;
const iso = async (buf) => {
  const o = Buffer.alloc(R.w * R.h * 3);
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
    const i = ((y + R.y) * W + x + R.x) * 4, q = (y * R.w + x) * 3, a = buf[i + 3] / 255, bg = [255, 0, 255];
    for (let c = 0; c < 3; c++) o[q + c] = Math.round(buf[i + c] * a + bg[c] * (1 - a));
  }
  return sharp(o, { raw: { width: R.w, height: R.h, channels: 3 } }).resize(R.w * S, R.h * S, { kernel: "nearest" }).png().toBuffer();
};
writeFileSync(join(WORK, "layer-isolated-before.png"), await iso(img));
writeFileSync(join(WORK, "layer-isolated-after.png"), await iso(out));

const report = {
  source: SRC, block: BLOCK, wallFrom: WALL, handleFrom: HANDLE, edgeKept: EDGE,
  alphaChangedPx: changed, changedBox: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, rgbChangedPx: rgb, alphaChangedOutsideBlock: outside,
};
if (INSTALL) {
  const V2 = "public/scene/v2", DIR = "m15j78";
  mkdirSync(join(V2, DIR), { recursive: true });
  const src = join(V2, DIR, "fg-table.png"), crop = join(V2, "m14i2", `${DIR}-fg-table.png`);
  writeFileSync(src, png);
  const r = CROP;
  let vis = 0, bx0 = W, by0 = H, bx1 = -1, by1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[(y * W + x) * 4 + 3]) { vis++; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(crop);
  const ca = await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).raw().toBuffer();
  const cc = await sharp(readFileSync(crop)).ensureAlpha().raw().toBuffer();
  report.crop = {
    source: `/scene/v2/${DIR}/fg-table.png`, crop: `/scene/v2/m14i2/${DIR}-fg-table.png`, rect: r,
    visible_bbox: { x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1 },
    allVisibleInCrop: bx0 >= r.x && by0 >= r.y && bx1 < r.x + r.w && by1 < r.y + r.h,
    alpha_coverage_pct: +((vis / (W * H)) * 100).toFixed(3), visible_px: vis,
    decoded_mb: [+((W * H * 4) / 1048576).toFixed(3), +((r.w * r.h * 4) / 1048576).toFixed(3)],
    bytes: [statSync(src).size, statSync(crop).size], lossless: Buffer.compare(ca, cc) === 0,
  };
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
