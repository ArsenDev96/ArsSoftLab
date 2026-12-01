// M1.4S.3: produce the production WebP from the original PNG with M1.4S.2's verified setting (webp-lossless-e6).
//   node ad-produce.mjs <original.png> <out.webp> <out.json> [<reference.webp>]
// Lossless only (no near-lossless, quantisation, resizing or colour conversion). sharp writes no metadata by default, so
// the WebP carries no C2PA, EXIF, XMP or ICC data: the original's C2PA block is not copied. The output is checked here
// with libvips (decoded RGBA compared byte for byte, dimensions, channels, alpha, ICC, chunk list); Chrome decoding is
// checked by ../../background-experiment/scripts/bg-verify.mjs. [<reference.webp>]: M1.4S.2's candidate, compared by hash.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";

const [SRC, OUT, JSON_OUT, REF] = process.argv.slice(2);
const SETTINGS = { lossless: true, nearLossless: false, exact: true, quality: 100, effort: 6 };
const sha = (b) => createHash("sha256").update(b).digest("hex");
const src = readFileSync(SRC);
const buf = await sharp(src).webp(SETTINGS).toBuffer();
writeFileSync(OUT, buf);

const rgba = async (b) => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const A = await rgba(src), B = await rgba(buf);
let px = 0, max = 0, alphaNot255 = 0;
for (let i = 0; i < A.data.length; i += 4) {
  let d = 0;
  for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(A.data[i + c] - B.data[i + c]));
  if (d) { px++; max = Math.max(max, d); }
  if (B.data[i + 3] !== 255) alphaNot255++;
}
// RIFF chunk list: VP8L (lossless bitstream) only; no VP8X / ICCP / EXIF / XMP.
const chunks = [];
for (let o = 12; o + 8 <= buf.length; ) { const id = buf.toString("latin1", o, o + 4), n = buf.readUInt32LE(o + 4); chunks.push({ id, bytes: n }); o += 8 + n + (n & 1); }
const mSrc = await sharp(src).metadata(), mOut = await sharp(buf).metadata();
const meta = (m) => ({ format: m.format, width: m.width, height: m.height, channels: m.channels, hasAlpha: m.hasAlpha, depth: m.depth, space: m.space, icc: !!m.icc, exif: !!m.exif, xmp: !!m.xmp });
const out = {
  settings: SETTINGS, sharp: sharp.versions,
  original: { bytes: src.length, sha256: sha(src), ...meta(mSrc) },
  webp: { bytes: buf.length, sha256: sha(buf), ...meta(mOut), riffChunks: chunks },
  savedBytes: src.length - buf.length, savedPct: Math.round(((src.length - buf.length) / src.length) * 1000) / 10,
  libvipsRGBA: { sameSize: A.w === B.w && A.h === B.h, differingPixels: px, maxChannelDelta: max, webpPixelsNotOpaque: alphaNot255 },
  reference: REF ? { sha256: sha(readFileSync(REF)), sameBytes: sha(readFileSync(REF)) === sha(buf) } : null,
};
writeFileSync(JSON_OUT, JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out, null, 1));
process.exit(px === 0 && out.libvipsRGBA.sameSize ? 0 : 2);
