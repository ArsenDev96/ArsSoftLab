// Lab V3 (/lab-v3 only): removes the stray bright dot to the right of the central A.
//
//   node scripts/v3-hub-dot-patch.mjs [--install]
//
// The dot (about 5 x 6 px, near-white 255,246,211 on the amber glass, centred at scene 862, 583) is painted into V2's
// hub artwork, public/scene/v2/m14e/hub.png (read only; V2 and the homepage keep it). V3 draws hub.png unchanged, under
// its night grade and hub mask, so the dot shows there too. This makes a full-scene patch, transparent except over
// the dot, that V3 draws directly over hub.png in the same wrapper (so the same grade and mask apply). Inside the dot's
// box (DOT) its pixels are the glass around it carried in (harmonic fill: each pixel the mean of its four neighbours,
// the box's border held at hub.png's own pixels), so the A's amber falloff runs on through. The A's right leg is 1-2 px
// left of the box, across a valley of plain glass, and is not touched.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const HUB = "public/scene/v2/m14e/hub.png";
const OUT_DIR = "public/scene/v3/a-dot";
const GEN = "docs/m2.3/work/a-dot/gen";
/** The dot's pixels in scene px (inclusive): luma 150-245 here against 100-145 for the glass around it. */
const DOT = { x0: 860, x1: 865, y0: 580, y1: 586 };

const { data, info } = await sharp(HUB).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const inDot = (x, y) => x >= DOT.x0 && x <= DOT.x1 && y >= DOT.y0 && y <= DOT.y1;
const out = Buffer.alloc(W * H * 4); // transparent
const fill = {};
for (let ch = 0; ch < 3; ch++) {
  const v = new Map();
  for (let y = DOT.y0 - 1; y <= DOT.y1 + 1; y++) for (let x = DOT.x0 - 1; x <= DOT.x1 + 1; x++) v.set(`${x},${y}`, data[(y * W + x) * 4 + ch]);
  // start inside from the row's linear blend between the border pixels, then relax (Gauss-Seidel) to the harmonic fill
  for (let y = DOT.y0; y <= DOT.y1; y++) {
    const a = v.get(`${DOT.x0 - 1},${y}`), b = v.get(`${DOT.x1 + 1},${y}`), n = DOT.x1 - DOT.x0 + 2;
    for (let x = DOT.x0; x <= DOT.x1; x++) v.set(`${x},${y}`, a + ((b - a) * (x - DOT.x0 + 1)) / n);
  }
  for (let it = 0; it < 2000; it++)
    for (let y = DOT.y0; y <= DOT.y1; y++) for (let x = DOT.x0; x <= DOT.x1; x++)
      v.set(`${x},${y}`, (v.get(`${x - 1},${y}`) + v.get(`${x + 1},${y}`) + v.get(`${x},${y - 1}`) + v.get(`${x},${y + 1}`)) / 4);
  for (let y = DOT.y0; y <= DOT.y1; y++) for (let x = DOT.x0; x <= DOT.x1; x++) { const i = (y * W + x) * 4; out[i + ch] = Math.round(v.get(`${x},${y}`)); (fill[`${x},${y}`] ??= [])[ch] = out[i + ch]; }
}
for (let y = DOT.y0; y <= DOT.y1; y++) for (let x = DOT.x0; x <= DOT.x1; x++) out[(y * W + x) * 4 + 3] = 255;

const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const before = [], after = [];
for (let y = DOT.y0; y <= DOT.y1; y++) for (let x = DOT.x0; x <= DOT.x1; x++) { const i = (y * W + x) * 4; before.push(luma([data[i], data[i + 1], data[i + 2]])); after.push(luma(fill[`${x},${y}`])); }
console.log(`dot box ${DOT.x0}-${DOT.x1} x ${DOT.y0}-${DOT.y1}: luma ${Math.min(...before).toFixed(0)}-${Math.max(...before).toFixed(0)} -> ${Math.min(...after).toFixed(0)}-${Math.max(...after).toFixed(0)}`);

const img = sharp(out, { raw: { width: W, height: H, channels: 4 } });
if (process.argv.includes("--install")) {
  mkdirSync(OUT_DIR, { recursive: true });
  const r = await img.webp({ lossless: true, effort: 6 }).toFile(`${OUT_DIR}/hub-dot-patch.webp`);
  console.log(`installed ${OUT_DIR}/hub-dot-patch.webp (${(r.size / 1024).toFixed(1)} KB)`);
} else {
  mkdirSync(GEN, { recursive: true });
  // hub.png with the patch over it, around the dot, 8x
  const region = { left: 844, top: 570, width: 32, height: 26 };
  const patched = await sharp(await sharp(HUB).composite([{ input: await img.png().toBuffer() }]).png().toBuffer()).extract(region).toBuffer();
  const orig = await sharp(HUB).extract(region).toBuffer();
  const z = (b) => sharp(b).resize(region.width * 8, region.height * 8, { kernel: "nearest" }).png().toBuffer();
  await sharp({ create: { width: region.width * 16 + 8, height: region.height * 8, channels: 4, background: "#111" } })
    .composite([{ input: await z(orig), left: 0, top: 0 }, { input: await z(patched), left: region.width * 8 + 8, top: 0 }]).png().toFile(`${GEN}/hub-before-after-8x.png`);
  console.log(`preview ${GEN}/hub-before-after-8x.png`);
}
