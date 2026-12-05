// M1.5J.7.6: the mug layer's top follows the rim (no straight band over the steam's base).
//   node scripts/m15j76-mug-rim.mjs             writes the layer and a report to docs/m1.5j/work/steam-rim/gen/
//   node scripts/m15j76-mug-rim.mjs --install   also writes public/scene/v2/m15j76/fg-table.png and its crop (m14i2/)
//
// Why: M1.4E's mug layer (m14e/fg-table.png, cut from the plate) is opaque from a nearly straight line at y 791-793,
// 2-9 px above the rim's real, elliptical top (y 795 at the middle, 801-802 at the ends). That strip holds the plate's
// own floor and faint steam and is drawn over the steam layer, so the plume ended in a straight horizontal line just
// above the rim. This layer is the same image with only its alpha changed, only in that strip: zero above the rim's
// outline (an ellipse fitted to the rim's highlight), with a 1.4 px antialiased edge. No colour is changed, and the
// rest of the layer (mug body, coffee, the books) is identical. Static Lite keeps m14e/fg-table (its steam is the
// plate's own, which the strip matches).
import sharp from "sharp";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1672, H = 941;
const SRC = "public/scene/v2/m14e/fg-table.png";
const CROP = { x: 0, y: 731, w: 450, h: 210 }; // m14e/fg-table's crop (scene-crops.ts), kept
const WORK = "docs/m1.5j/work/steam-rim/gen";
const INSTALL = process.argv.includes("--install");
mkdirSync(WORK, { recursive: true });

const img = await sharp(SRC).ensureAlpha().raw().toBuffer();
const L = (x, y) => { const i = (y * W + x) * 4; return 0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]; };
const A = (x, y) => img[(y * W + x) * 4 + 3];

// 1. the rim's highlight per column: the first local maximum (luma >= 110) below the layer's top, sub-pixel; rows at
//    the layer's top itself are the plate's steam, not the rim, and are skipped
const pts = [];
for (let x = 236; x <= 322; x++) {
  let top = -1; for (let y = 780; y < 812; y++) if (A(x, y) > 0) { top = y; break; }
  if (top < 0) continue;
  for (let y = top + 2; y < top + 12; y++) {
    const c = L(x, y), u = L(x, y - 1), d = L(x, y + 1);
    if (c >= 110 && c >= u && c >= d) { const den = u - 2 * c + d; pts.push([x, y + (den ? (0.5 * (u - d)) / den : 0)]); break; }
  }
}
// 2. the upper half of an ellipse through them, y = yc - b * sqrt(1 - ((x - cx) / a)^2), least squares by grid search
let best = null;
for (let cx = 274; cx <= 284; cx += 0.25) for (let a = 38; a <= 46; a += 0.25) for (let yc = 799; yc <= 816; yc += 0.25) for (let b = 4; b <= 22; b += 0.25) {
  let e = 0;
  for (const [x, y] of pts) { const u = (x - cx) / a; if (Math.abs(u) >= 1) { e += 25; continue; } const r = y - (yc - b * Math.sqrt(1 - u * u)); e += r * r; }
  if (!best || e < best.e) best = { cx, a, yc, b, e };
}
const { cx, a, yc, b } = best;
const rim = (x) => { const u = (x + 0.5 - cx) / a; return Math.abs(u) < 1 ? yc - b * Math.sqrt(1 - u * u) : null; };

// 3. the edge sits 1.2 px above the highlight's centre (the lip's own upper edge); above it the layer is clear
const LIP = 1.2, SOFT = 1.4;
const out = Buffer.from(img);
let changed = 0, x0 = W, y0 = H, x1 = -1, y1 = -1, rgbTouched = 0;
// over the columns where the rim was found (x 238-319); on the left the plate's strip runs on past the rim's tip over
// the mug's outer wall (x 228-237, rows 795-800: floor, luma 48-59, over the wall's ~40 from row 802), so there the edge
// stays at the tip's level. The right end has no strip (the layer starts on the rim).
const XR = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))];
const LEFT = 10;
for (let x = XR[0] - LEFT; x <= XR[1]; x++) {
  const r = rim(Math.max(x, XR[0])); if (r === null) continue;
  const e = r - LIP;
  for (let y = 780; y < Math.ceil(r); y++) {
    const i = (y * W + x) * 4; if (!img[i + 3]) continue;
    const k = Math.min(1, Math.max(0, (y + 1 - e) / SOFT));
    const na = Math.round(img[i + 3] * k);
    if (na !== img[i + 3]) { out[i + 3] = na; changed++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
}
for (let i = 0; i < W * H * 4; i += 4) if (out[i] !== img[i] || out[i + 1] !== img[i + 1] || out[i + 2] !== img[i + 2]) rgbTouched++;
const png = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(join(WORK, "fg-table.png"), png);
const report = {
  rimPoints: pts.length, columns: [XR[0] - LEFT, XR[1]],
  ellipse: { cx, a, yc, b, rms: +Math.sqrt(best.e / pts.length).toFixed(2) },
  rimTopAt: { x240: +rim(240).toFixed(2), x260: +rim(260).toFixed(2), x280: +rim(280).toFixed(2), x300: +rim(300).toFixed(2), x316: +rim(316).toFixed(2) },
  alphaChangedPx: changed, changedBox: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, rgbChangedPx: rgbTouched,
};
if (INSTALL) {
  const V2 = "public/scene/v2", DIR = "m15j76";
  mkdirSync(join(V2, DIR), { recursive: true });
  const src = join(V2, DIR, "fg-table.png"), crop = join(V2, "m14i2", `${DIR}-fg-table.png`);
  writeFileSync(src, png);
  const r = CROP;
  await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png({ compressionLevel: 9 }).toFile(crop);
  const ca = await sharp(png).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).raw().toBuffer();
  const cc = await sharp(readFileSync(crop)).raw().toBuffer();
  let vis = 0; for (let i = 3; i < out.length; i += 4) if (out[i]) vis++;
  report.crop = { source: `/scene/v2/${DIR}/fg-table.png`, crop: `/scene/v2/m14i2/${DIR}-fg-table.png`, rect: r, visible_px: vis, bytes: [statSync(src).size, statSync(crop).size], lossless: Buffer.compare(ca, cc) === 0 };
}
writeFileSync(join(WORK, "report.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report, null, 1));
