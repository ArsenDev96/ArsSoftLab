// Lite's flattened scene: a targeted update, without a re-bake (M1.5J.2). Node and sharp only.
//
//   node scripts/static-lite/splice.mjs --before <png> --after <png> --mask <station>=<mask.png> [--mask ...]
//                                       [--captures <dir> [--feather <px>]] [--tolerance <levels>] [--dry-run]
//
// --before / --after: the scene at rest, 1672 x 941, before and after the artwork change, captured the same way and in
// the same state (equal outside the masks: checked). Each --mask is a 1672 x 941 PNG, non-zero where that station's
// resting artwork changed. A full re-bake would rewrite every pixel, and re-capturing an unchanged scene drifts
// (raster-tile seams, M1.5C: 10,767 px; Playground's scaled station resamples differently from one capture to the
// next, up to ~25 levels); copying a fresh capture into the masks would bring that drift in and could leave a faint
// outline at their edge. This adds the measured change instead, which is zero at the masks' edge by construction:
//   plate.webp        plate + (after - before) inside the masks (with --feather, see below); everywhere else, the
//                     current plate, decoded, unchanged
// --captures (optional): scripts/static-lite/bake.mjs's captures of the layered Lite scene with the change, reported
// against the result inside the masks (their rest and rest-2 must agree there).
// --feather (M1.5J.5; with --captures): inside the masks, take the layered Lite scene's own pixels (rest.png), blended
//                     into the measured change over the masks' outer <px> (weight (d - 0.5) / px, d the chessboard
//                     distance from outside: 1 at the edge), so the edge is still the measured change and has no outline.
//                     For a change that replaces whole areas (opaque resting layers): the measured change is taken from
//                     captures on the pixel grid (NOSHIFT), the plate is half a px lower, and adding a half-px-shifted
//                     change leaves ghost lines where it has edges (M1.5J.5's old slots, up to 41 levels).
//   on-<station>.webp each masked station's sprite: inside its own mask, every pixel becomes part of the sprite (alpha
//                     255). Its colour is already the powered frame's (bake.py writes the box's RGB exactly, also under
//                     alpha 0, where powered and rest were equal); the station's powered frame is therefore exactly what
//                     it was. The other sprites are not touched.
// --tolerance (M1.5J.5; default 0): bake.py wrote a sprite px transparent where its rest and powered frames differed by
//                     at most its noise; there the powered frame shown is the plate's own colour, not the sprite's. Within
//                     this many levels such a px takes the plate's colour as it becomes part of the sprite, so the powered
//                     frame is still exactly what it was; beyond it, the splice stops.
// Checks (it stops on any failure): before and after agree outside the masks; after a lossless round trip, the plate equals the old plate outside the masks and the capture inside them, and each sprite
// over the new plate gives exactly the old powered frame inside its box (but for the other stations' masks, at rest). Then the manifest's `assets` (as bake.py
// writes them); afterwards run `node scripts/static-lite/check.mjs --write` for the sources.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Read every file into memory first: on Windows, sharp keeps a file it opened by path open (its cache), so the images
// being replaced could not be written afterwards.
sharp.cache(false);
const load = (f) => sharp(readFileSync(f));

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ASSETS = join(ROOT, "public", "scene", "static-lite");
const MANIFEST = join(ROOT, "components", "lab", "static-lite-manifest.json");
const W = 1672, H = 941, N = W * H;
const NOISE = 1; // as bake.py: the most two rest captures of a static scene may differ by

const args = process.argv.slice(2);
const val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const CAPTURES = val("--captures"), BEFORE = val("--before"), AFTER = val("--after");
const DRY = args.includes("--dry-run");
const TOL = Number(val("--tolerance") ?? 0);
const FEATHER = val("--feather") === null ? 0 : Number(val("--feather"));
if (FEATHER && !CAPTURES) throw new Error("--feather needs --captures");
const masks = args.flatMap((a, i) => (a === "--mask" ? [args[i + 1]] : [])).map((s) => { const [id, file] = s.split("="); return { id, file }; });
if (!BEFORE || !AFTER || !masks.length) throw new Error("usage: splice.mjs --before <png> --after <png> --mask <station>=<mask.png> [...] [--captures <dir> [--feather <px>]]");

const rgb = async (f) => { const { data, info } = await load(f).removeAlpha().raw().toBuffer({ resolveWithObject: true }); if (info.width !== W || info.height !== H) throw new Error(`${f}: ${info.width} x ${info.height}`); return data; };
const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const fail = (m) => { console.error(`FAIL ${m}`); process.exit(1); };

const plate = await rgb(join(ASSETS, "plate.webp"));
const before = await rgb(BEFORE), after = await rgb(AFTER);
const M = {}, all = new Uint8Array(N);
for (const { id, file } of masks) { const m = await load(file).extractChannel(0).raw().toBuffer(); M[id] = m; for (let p = 0; p < N; p++) if (m[p]) all[p] = 1; }
const dmax = (a, b, p) => Math.max(Math.abs(a[p * 3] - b[p * 3]), Math.abs(a[p * 3 + 1] - b[p * 3 + 1]), Math.abs(a[p * 3 + 2] - b[p * 3 + 2]));

// The change lies inside the masks only.
let leak = 0, maskedChanged = 0; for (let p = 0; p < N; p++) { const d = dmax(before, after, p); if (!d) continue; if (all[p]) maskedChanged++; else leak++; }
if (leak) fail(`before and after differ on ${leak} px outside the masks`);

const newPlate = Buffer.from(plate);
for (let p = 0; p < N; p++) if (all[p]) for (let c = 0; c < 3; c++) newPlate[p * 3 + c] = Math.max(0, Math.min(255, plate[p * 3 + c] + after[p * 3 + c] - before[p * 3 + c]));
// For the record: the layered Lite scene, captured with the change, against the result inside the masks.
let lite = null;
if (CAPTURES) {
  const rest = await rgb(join(CAPTURES, "rest.png")), rest2 = await rgb(join(CAPTURES, "rest-2.png"));
  if (FEATHER) {
    for (let p = 0; p < N; p++) if (all[p] && dmax(rest, rest2, p) > NOISE) fail("--feather: the layered Lite scene's rest and rest-2 differ inside the masks");
    const d = new Float32Array(N); for (let p = 0; p < N; p++) d[p] = all[p] ? 1e9 : 0;
    for (let it = 0; it < 6; it++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const p = y * W + x; if (!all[p]) continue;
      let best = d[p]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) best = Math.min(best, d[(y + j) * W + x + i] + 1); d[p] = best;
    }
    for (let p = 0; p < N; p++) {
      if (!all[p]) continue;
      const w = Math.max(0, Math.min(1, (d[p] - 0.5) / FEATHER));
      for (let c = 0; c < 3; c++) newPlate[p * 3 + c] = Math.round(rest[p * 3 + c] * w + newPlate[p * 3 + c] * (1 - w));
    }
  }
  lite = { restVsRest2: 0, differ: 0, max: 0 };
  for (let p = 0; p < N; p++) { if (!all[p]) continue; if (dmax(rest, rest2, p) > NOISE) lite.restVsRest2++; const d = dmax(rest, newPlate, p); if (d) { lite.differ++; lite.max = Math.max(lite.max, d); } }
}

const report = { masked: Object.fromEntries(Object.entries(M).map(([id, m]) => [id, m.reduce((s, v) => s + (v ? 1 : 0), 0)])), changedInsideMasks: maskedChanged, layeredLiteCaptureVsResultInsideMasks: lite, sprites: {} };
const sprites = {};
for (const id of Object.keys(M)) {
  const name = `on-${id}.webp`, box = manifest.assets[name]?.box;
  if (!box) fail(`${name}: no box in the manifest`);
  const { data: s } = await load(join(ASSETS, name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.from(s); let added = 0, outsideBox = 0, colourMismatch = 0, adopted = 0;
  for (let p = 0; p < N; p++) {
    if (!M[id][p]) continue;
    const x = p % W, y = (p / W) | 0;
    if (x < box.x || y < box.y || x >= box.x + box.w || y >= box.y + box.h) { outsideBox++; continue; }
    const q = ((y - box.y) * box.w + (x - box.x)) * 4;
    if (s[q + 3] === 0) {
      // Under alpha 0 the sprite's colour is the powered frame's, which was the rest's: the old plate's.
      const d = Math.max(...[0, 1, 2].map((c) => Math.abs(s[q + c] - plate[p * 3 + c])));
      if (d > TOL) colourMismatch++;
      else if (d) { for (let c = 0; c < 3; c++) out[q + c] = plate[p * 3 + c]; adopted++; }
      out[q + 3] = 255; added++;
    }
  }
  if (outsideBox) fail(`${id}: ${outsideBox} masked px lie outside its sprite's box`);
  if (colourMismatch) fail(`${id}: ${colourMismatch} transparent sprite px differ from the plate's colour by more than ${TOL}`);
  sprites[id] = { name, box, data: out };
  report.sprites[id] = { addedToSprite: added, tookThePlatesColour: adopted };
}

// Encode (lossless, as bake.py), decode, verify.
const plateWebp = await sharp(newPlate, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toBuffer();
const back = await sharp(plateWebp).removeAlpha().raw().toBuffer();
for (let p = 0; p < N; p++) {
  if (dmax(back, newPlate, p) || (!all[p] && dmax(back, plate, p))) fail(`plate round trip: px ${p % W},${(p / W) | 0}`);
}
const files = { "plate.webp": plateWebp };
for (const [id, sp] of Object.entries(sprites)) {
  const { box } = sp;
  const buf = await sharp(sp.data, { raw: { width: box.w, height: box.h, channels: 4 } }).webp({ lossless: true, effort: 6, exact: true }).toBuffer();
  const dec = await sharp(buf).ensureAlpha().raw().toBuffer();
  const old = await load(join(ASSETS, sp.name)).ensureAlpha().raw().toBuffer();
  let diff = 0;
  for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
    const q = (y * box.w + x) * 4, p = (box.y + y) * W + box.x + x;
    // Another station's mask in this box rests while this one is powered: it shows the new plate there, rightly.
    if (Object.entries(M).some(([o, m]) => o !== id && m[p])) continue;
    const newer = dec[q + 3] === 255 ? [dec[q], dec[q + 1], dec[q + 2]] : [back[p * 3], back[p * 3 + 1], back[p * 3 + 2]];
    const older = old[q + 3] === 255 ? [old[q], old[q + 1], old[q + 2]] : [plate[p * 3], plate[p * 3 + 1], plate[p * 3 + 2]];
    if (newer.some((v, c) => v !== older[c])) diff++;
  }
  if (diff) fail(`${id}: its powered frame changed on ${diff} px`);
  files[sp.name] = buf;
}
const sha = (b) => createHash("sha256").update(b).digest("hex");
for (const [name, buf] of Object.entries(files)) report[name] = { sha256: sha(buf), bytes: buf.length, before: manifest.assets[name].bytes };
console.log(JSON.stringify(report, null, 1));
if (DRY) { console.log("dry run: nothing written"); process.exit(0); }
for (const [name, buf] of Object.entries(files)) {
  writeFileSync(join(ASSETS, name), buf);
  manifest.assets[name] = { sha256: sha(buf), bytes: buf.length, ...(manifest.assets[name].box ? { box: manifest.assets[name].box } : {}) };
}
manifest.source.spliced = `${new Date().toISOString().slice(0, 10)}: ${Object.keys(M).join(", ")} at rest (scripts/static-lite/splice.mjs; ${all.reduce((s, v) => s + v, 0)} px of the plate; nothing else re-baked)`;
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`Wrote ${Object.keys(files).join(", ")} and the manifest's assets. Now: node scripts/static-lite/check.mjs --write`);
