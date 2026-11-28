// M1.4S.2: pixel identity of each candidate against the original, decoded twice:
//   1. libvips (sharp): raw RGBA, every byte compared
//   2. Chrome (headless, the shipping browser engine): each file decoded with createImageBitmap, both with the default
//      colour handling and with colorSpaceConversion "none", drawn to a canvas and read back with getImageData; and
//      decoded as an <img> drawn to a canvas, as the page would show it.
//   node bg-verify.mjs <original.png> <candidates-dir> <out.json>
// The files reach Chrome from a local HTTP server on port 3106 (fetch, then Blob), not through DevTools.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import http from "node:http";
import sharp from "sharp";
import { launch } from "../../first-paint/scripts/cdp2.mjs";

const [ORIG, DIR, OUT] = process.argv.slice(2);
const files = readdirSync(DIR).filter((f) => /\.(png|webp|avif)$/.test(f)).sort();
const raw = async (p) => { const { data, info } = await sharp(readFileSync(p)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const A = await raw(ORIG);
const results = {};
for (const f of files) {
  const B = await raw(join(DIR, f));
  let px = 0, maxd = 0;
  if (A.w === B.w && A.h === B.h) for (let i = 0; i < A.data.length; i += 4) { let d = 0; for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(A.data[i + c] - B.data[i + c])); if (d) { px++; maxd = Math.max(maxd, d); } }
  results[f] = { libvips: { width: B.w, height: B.h, sameSize: A.w === B.w && A.h === B.h, differingPixels: A.w === B.w && A.h === B.h ? px : null, maxChannelDelta: maxd } };
}

const mime = { ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };
const srv = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.slice(1));
  if (name === "") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<!doctype html><title>v</title>"); }
  const p = name === "original.png" ? ORIG : join(DIR, name);
  try { const b = readFileSync(p); res.writeHead(200, { "content-type": mime[extname(p)] ?? "application/octet-stream", "cache-control": "no-store" }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => srv.listen(3106, "localhost", ok));
const page = await launch({ width: 400, height: 300 });
try {
  await page.goto("http://localhost:3106/");
  const DECODE = (name) => `(async () => {
    const blob = await (await fetch(${JSON.stringify("/" + encodeURIComponent(name))})).blob();
    const read = (src, w, h) => { const c = new OffscreenCanvas(w, h); const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(src, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const t0 = performance.now(); const bmDefault = await createImageBitmap(blob); const tDecode = performance.now() - t0;
    const bmNone = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode();
    return { type: blob.type, w: bmDefault.width, h: bmDefault.height, decodeMs: Math.round(tDecode), d: read(bmDefault, bmDefault.width, bmDefault.height), n: read(bmNone, bmNone.width, bmNone.height), i: read(img, img.naturalWidth, img.naturalHeight) };
  })()`;
  await page.eval(`(async () => { window.__o = await ${DECODE("original.png")}; return 1; })()`);
  for (const f of files) {
    const r = await page.eval(`(async () => {
      const c = await ${DECODE(f)}; const o = window.__o;
      const cmp = (a, b) => { if (a.length !== b.length) return { differingPixels: null }; let px = 0, m = 0; for (let k = 0; k < a.length; k += 4) { let d = 0; for (let j = 0; j < 4; j++) d = Math.max(d, Math.abs(a[k + j] - b[k + j])); if (d) { px++; m = Math.max(m, d); } } return { differingPixels: px, maxChannelDelta: m }; };
      return { mime: c.type, width: c.w, height: c.h, decodeMs: c.decodeMs, origDecodeMs: o.decodeMs, defaultColour: cmp(o.d, c.d), noColourConversion: cmp(o.n, c.n), asImgElement: cmp(o.i, c.i) };
    })()`);
    results[f].chrome = r;
    console.log(`${f.padEnd(22)} libvips: ${results[f].libvips.differingPixels} px differ (max ${results[f].libvips.maxChannelDelta}) | Chrome: default ${r.defaultColour.differingPixels}, no-conversion ${r.noColourConversion.differingPixels}, <img> ${r.asImgElement.differingPixels} px differ | ${r.width}x${r.height} | decode ${r.decodeMs} ms (original ${r.origDecodeMs} ms)`);
  }
  const ua = await page.eval("navigator.userAgent");
  writeFileSync(OUT, JSON.stringify({ original: { width: A.w, height: A.h }, chrome: ua.replace(/(.*?)/, "(…)"), results }, null, 1));
} finally { await page.close(); srv.close(); }
