// M1.4S.2: lossless encoding trials of the background with sharp (already in the dependency tree, via next).
//   node bg-encode.mjs <source.png> <out-dir>      writes candidates to <out-dir> (keep it outside public/)
// Lossless settings only: no quantisation, palette, near-lossless, resizing or colour conversion. sharp strips
// metadata by default, so every candidate is written without the C2PA chunk.
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";

const [SRC, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const CANDIDATES = [
  ["png-c9-adaptive", "png", { compressionLevel: 9, adaptiveFiltering: true, palette: false, effort: 10 }],
  ["png-c9-nofilter", "png", { compressionLevel: 9, adaptiveFiltering: false, palette: false, effort: 10 }],
  ["webp-lossless-e4", "webp", { lossless: true, nearLossless: false, exact: true, quality: 100, effort: 4 }],
  ["webp-lossless-e6", "webp", { lossless: true, nearLossless: false, exact: true, quality: 100, effort: 6 }],
  ["avif-lossless-e9", "avif", { lossless: true, effort: 9, chromaSubsampling: "4:4:4" }],
];
const srcSize = statSync(SRC).size;
const rows = [];
for (const [name, fmt, opts] of CANDIDATES) {
  const t0 = Date.now();
  const buf = await sharp(readFileSync(SRC))[fmt](opts).toBuffer();
  const ms = Date.now() - t0;
  const file = join(OUT, `${name}.${fmt}`);
  writeFileSync(file, buf);
  const m = await sharp(buf).metadata();
  rows.push({ name, format: fmt, settings: opts, bytes: buf.length, savedBytes: srcSize - buf.length, savedPct: Math.round(((srcSize - buf.length) / srcSize) * 1000) / 10, encodeMs: ms, width: m.width, height: m.height, channels: m.channels, hasAlpha: m.hasAlpha, depth: m.depth, iccProfile: !!m.icc, sha256: createHash("sha256").update(buf).digest("hex") });
  console.log(`${name.padEnd(18)} ${String(buf.length).padStart(8)} B  saved ${String(srcSize - buf.length).padStart(8)} B (${rows.at(-1).savedPct} %)  ${m.width}x${m.height} ch${m.channels} alpha:${m.hasAlpha} icc:${!!m.icc}  ${ms} ms`);
}
writeFileSync(join(OUT, "candidates.json"), JSON.stringify({ source: { bytes: srcSize }, sharp: sharp.versions, rows }, null, 1));
