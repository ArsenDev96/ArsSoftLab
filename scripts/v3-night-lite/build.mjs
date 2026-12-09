// Lab V3 Night Lite (M2.4A), step 2 of 2: build the plate and the five powered sprites from capture.mjs's frames.
//   node scripts/v3-night-lite/build.mjs [--captures <dir>] [--out <dir>]
//
// --captures  capture.mjs's frames (default: <os temp>/arssoftlab-v3-night-lite)
// --out       where the images go (default: public/scene/v3/night-lite). Only when writing there is the manifest
//             (components/lab-v3/night-lite-manifest.json) updated: checksums, sizes and the sprites' boxes. Then run
//             `node scripts/v3-night-lite/check.mjs --write` to record the sources and the commit.
//
// The same build as V2's Static Lite (scripts/static-lite/bake.py), in Node and sharp, for V3's own files:
//   plate    V3 at rest, 1672 x 941, lossless WebP
//   sprites  for each station, only the pixels its powered state changes (any channel differing from rest), cropped
//            to their bounding box, transparent elsewhere, lossless. Drawn over the plate, each gives back exactly the
//            captured powered frame inside its box
//   NOISE    differences of at most NOISE levels are compositing noise, not the scene. A sprite's box is the extent of
//            the changes connected to its station's own (those larger than NOISE, grown through every changed pixel
//            touching them); inside the box every change is kept. Anything larger outside it fails the build
// Development tool only: nothing here runs in the build.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";

const ROOT = resolve(import.meta.dirname, "..", "..");
const PUBLIC = join(ROOT, "public", "scene", "v3", "night-lite");
const MANIFEST = join(ROOT, "components", "lab-v3", "night-lite-manifest.json");
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const NOISE = 1;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CAPS = resolve(arg("--captures", join(tmpdir(), "arssoftlab-v3-night-lite")));
const OUT = resolve(arg("--out", PUBLIC));
mkdirSync(OUT, { recursive: true });

const load = async (name) => {
  const { data, info } = await sharp(join(CAPS, `${name}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.width !== 1672 || info.height !== 941) throw new Error(`${name}: ${info.width} x ${info.height}, not 1672 x 941`);
  return data;
};
const W = 1672, H = 941, N = W * H;
/** Largest channel difference per pixel. */
const diffOf = (a, b) => { const d = new Uint8Array(N); for (let i = 0; i < N; i++) d[i] = Math.max(Math.abs(a[3 * i] - b[3 * i]), Math.abs(a[3 * i + 1] - b[3 * i + 1]), Math.abs(a[3 * i + 2] - b[3 * i + 2])); return d; };
/** The pixels of `mask` 8-connected to `seed` (flood fill from every seed pixel). */
function connected(seed, mask) {
  const out = new Uint8Array(N), stack = [];
  for (let i = 0; i < N; i++) if (seed[i] && mask[i] && !out[i]) { out[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop(), x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = yy * W + xx;
      if (mask[j] && !out[j]) { out[j] = 1; stack.push(j); }
    }
  }
  return out;
}

const rest = await load("rest");
const drift = diffOf(rest, await load("rest-2"));
let dmax = 0, dn = 0; for (const v of drift) { if (v > dmax) dmax = v; if (v) dn++; }
if (dmax > NOISE) throw new Error(`the two rest captures differ by up to ${dmax} levels (${dn} px): the scene is not still at rest`);
console.log(`rest vs rest-2: ${dn} px within noise (${NOISE} level)`);

await sharp(rest, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(join(OUT, "plate.webp"));
const boxes = {};
for (const sid of STATIONS) {
  const on = await load(`on-${sid}`);
  const diff = diffOf(on, rest);
  const big = diff.map((v) => +(v > NOISE)), any = diff.map((v) => +(v > 0));
  const conn = connected(big, any);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < N; i++) if (conn[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error(`${sid}: its powered frame does not differ from rest`);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const rgba = Buffer.alloc(bw * bh * 4);
  let kept = 0, left = 0, worst = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) {
      if (!diff[i]) continue;
      const o = ((y - y0) * bw + (x - x0)) * 4;
      rgba[o] = on[3 * i]; rgba[o + 1] = on[3 * i + 1]; rgba[o + 2] = on[3 * i + 2]; rgba[o + 3] = 255; kept++;
    } else if (diff[i]) { left++; worst = Math.max(worst, diff[i]); }
  }
  if (worst > NOISE) throw new Error(`${sid}: a change of ${worst} levels lies outside its box`);
  const file = join(OUT, `on-${sid}.webp`);
  await sharp(rgba, { raw: { width: bw, height: bh, channels: 4 } }).webp({ lossless: true, effort: 6, exact: true }).toFile(file);
  // Round trip: the sprite over the plate gives the captured powered frame back exactly inside its box.
  const back = await sharp(file).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const o = (y * bw + x) * 4, i = ((y + y0) * W + x + x0) * 3;
    const px = back[o + 3] === 255 ? [back[o], back[o + 1], back[o + 2]] : [rest[i], rest[i + 1], rest[i + 2]];
    if (px[0] !== on[i] || px[1] !== on[i + 1] || px[2] !== on[i + 2]) throw new Error(`${sid}: the sprite does not reproduce its powered frame at ${x + x0},${y + y0}`);
  }
  console.log(`on-${sid}: ${kept} px, box ${x0},${y0} ${bw}x${bh}; ${left} px of noise outside the box left out`);
  boxes[`on-${sid}.webp`] = { x: x0, y: y0, w: bw, h: bh };
}

const digest = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const assets = Object.fromEntries(["plate.webp", ...Object.keys(boxes)].map((f) => [f, { sha256: digest(join(OUT, f)), bytes: statSync(join(OUT, f)).size, ...(boxes[f] ? { box: boxes[f] } : {}) }]));
for (const [f, a] of Object.entries(assets)) console.log(`${f.padEnd(22)} ${a.sha256.slice(0, 16)}  ${String(a.bytes).padStart(8)} B  ${a.box ? JSON.stringify(a.box) : ""}`);

if (OUT === resolve(PUBLIC)) {
  let manifest;
  try { manifest = JSON.parse(readFileSync(MANIFEST, "utf8")); } catch {
    manifest = {
      $comment: "Lab V3 Night Lite (LabSceneStaticV3): the six images in public/scene/v3/night-lite/, captured from V3 Cinematic (/lab-v3, production build, reduced motion, loops held). Written by scripts/v3-night-lite/build.mjs (assets) and check.mjs --write (sources, commit). Do not edit by hand.",
      source: { renderer: "V3 Cinematic, /lab-v3 on a production build, reduced motion emulated, every animation held at 5000 ms, at rest and with each station hovered (scripts/v3-night-lite/capture.mjs)" },
      assets: {},
      sources: {},
    };
  }
  manifest.assets = assets;
  manifest.source = { ...manifest.source, viewport: "1672x941", bakedOn: new Date().toISOString().slice(0, 10) };
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Updated components/lab-v3/night-lite-manifest.json. Next: node scripts/v3-night-lite/check.mjs --write`);
}
