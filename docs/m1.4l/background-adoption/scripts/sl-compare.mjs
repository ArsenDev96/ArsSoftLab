// M1.4S.3: would a re-bake change Lite's six approved images? node sl-compare.mjs <captures-dir> [candidates-out-dir]
// <captures-dir> holds scripts/static-lite/bake.mjs's frames (rest, rest-2, on-<station>.png). This repeats
// scripts/static-lite/bake.py's pixel computation in Node (sharp), because Python is not available on the machine:
//   plate             the rest frame, RGB;
//   on-<station>      the pixels that differ from rest in any channel, cropped to their bounding box: RGB is the
//                     powered frame's over the whole box, alpha 255 where a pixel changed and 0 elsewhere (bake.py
//                     writes with exact=True, so the RGB under alpha 0 is kept and compared too).
// Each candidate is compared, decoded, with the approved image in public/scene/static-lite (and its manifest box):
// dimensions, box (alignment), alpha (transparency) and every RGB value. Nothing in public/ or the manifest is written.
// With [candidates-out-dir], the candidates are also written there as lossless WebP and checked by a round trip.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import sharp from "sharp";

const ROOT = new URL("../../../../", import.meta.url);
const ASSETS = new URL("public/scene/static-lite/", ROOT);
const manifest = JSON.parse(readFileSync(new URL("components/lab/static-lite-manifest.json", ROOT), "utf8"));
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const [CAP, OUT] = process.argv.slice(2);
if (OUT) mkdirSync(OUT, { recursive: true });

const raw = async (input, channels) => {
  if (input instanceof URL) input = fileURLToPath(input);
  let s = sharp(input);
  s = channels === 3 ? s.removeAlpha() : s.ensureAlpha();
  const { data, info } = await s.raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, c: info.channels };
};
const diff = (a, b) => {
  if (a.w !== b.w || a.h !== b.h || a.c !== b.c) return { sameDims: false };
  let px = 0, max = 0, alphaPx = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    let d = false;
    for (let k = 0; k < a.c; k++) {
      const v = Math.abs(a.data[i * a.c + k] - b.data[i * a.c + k]);
      if (v) { d = true; max = Math.max(max, v); if (k === 3) alphaPx++; }
    }
    if (d) px++;
  }
  return { sameDims: true, differingPixels: px, maxChannelDelta: max, differingAlphaPixels: a.c === 4 ? alphaPx : null };
};

const out = { captures: {}, images: {} };
const rest = await raw(join(CAP, "rest.png"), 3), rest2 = await raw(join(CAP, "rest-2.png"), 3);
out.captures = { width: rest.w, height: rest.h, restVsRest2: diff(rest, rest2) };
if (rest.w !== 1672 || rest.h !== 941) throw new Error(`captures are ${rest.w} x ${rest.h}`);

const save = async (name, img) => {
  if (!OUT) return null;
  const buf = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: img.c } }).webp({ lossless: true, quality: 100, effort: 6, exact: true }).toBuffer();
  writeFileSync(join(OUT, name), buf);
  const back = await raw(buf, img.c);
  return { bytes: buf.length, sha256: createHash("sha256").update(buf).digest("hex"), roundTrip: diff(img, back) };
};

// plate
const approvedPlate = await raw(new URL("plate.webp", ASSETS), 3);
const approvedPlateA = await raw(new URL("plate.webp", ASSETS), 4);
out.images["plate.webp"] = {
  approved: { width: approvedPlate.w, height: approvedPlate.h, opaque: approvedPlateA.data.every((v, i) => i % 4 !== 3 || v === 255) },
  vsApproved: diff(rest, approvedPlate),
  written: await save("plate.webp", rest),
};

for (const sid of STATIONS) {
  const on = await raw(join(CAP, `on-${sid}.png`), 3);
  const changed = new Uint8Array(on.w * on.h);
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let i = 0; i < on.w * on.h; i++) {
    if (on.data[i * 3] !== rest.data[i * 3] || on.data[i * 3 + 1] !== rest.data[i * 3 + 1] || on.data[i * 3 + 2] !== rest.data[i * 3 + 2]) {
      changed[i] = 1;
      const x = i % on.w, y = (i / on.w) | 0;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
    }
  }
  const w = x1 - x0, h = y1 - y0, data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y + y0) * on.w + (x + x0), d = (y * w + x) * 4;
    data[d] = on.data[s * 3]; data[d + 1] = on.data[s * 3 + 1]; data[d + 2] = on.data[s * 3 + 2]; data[d + 3] = changed[s] ? 255 : 0;
  }
  const cand = { data, w, h, c: 4 };
  const name = `on-${sid}.webp`;
  const approved = await raw(new URL(name, ASSETS), 4);
  const box = { x: x0, y: y0, w, h }, mbox = manifest.assets[name].box;
  out.images[name] = {
    box, manifestBox: mbox, sameBox: JSON.stringify(box) === JSON.stringify(mbox),
    changedPixels: changed.reduce((s, v) => s + v, 0),
    vsApproved: diff(cand, approved),
    written: await save(name, cand),
  };
}
const ok = out.captures.restVsRest2.differingPixels === 0 && Object.values(out.images).every((r) => r.vsApproved.sameDims && r.vsApproved.differingPixels === 0 && (r.sameBox ?? true));
out.verdict = ok ? "IDENTICAL: all six candidates match the approved images (dimensions, box, alpha, RGB)" : "DIFFERS: do not update the manifest";
console.log(JSON.stringify(out, null, 1));
process.exit(ok ? 0 : 2);
