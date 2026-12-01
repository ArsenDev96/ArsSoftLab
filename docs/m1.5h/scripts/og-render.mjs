// M1.5H: renders the social-preview candidates (1200 x 630) from the approved Cinematic scene capture
// (og-capture-scene.mjs), with the site's own Outfit font (self-hosted by the build in .next/static/media) and the
// header's monogram (components/ui/Monogram.tsx, same geometry). No new artwork: the scene is only cropped (at its
// own aspect, never stretched), scaled with Lanczos, and darkened by restrained gradients behind the type.
// Writes the PNGs, 600 x 315 and 300 x 158 thumbnails, a comparison sheet and a JSON report.
//   node docs/m1.5h/scripts/og-render.mjs <scene.png> <out-dir>
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [SCENE, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const W = 1200;
const H = 630;

// The build's Outfit (latin subset, variable 100-900): the same file the site serves.
const css = readdirSync(".next/static/chunks").filter((f) => f.endsWith(".css")).map((f) => readFileSync(join(".next/static/chunks", f), "utf8")).join("\n");
const face = [...css.matchAll(/@font-face\{font-family:Outfit;[^}]*src:url\(\.\.\/media\/([^)]+)\)[^}]*unicode-range:U\+\?\?/g)][0];
if (!face) throw new Error("Outfit (latin) not found in the build's CSS: run `npm run build` first.");
const FONT = readFileSync(join(".next/static/media", face[1])).toString("base64");

// components/ui/Monogram.tsx, verbatim geometry (viewBox 0 0 48 46).
const monogram = (size) => `<svg viewBox="0 0 48 46" width="${size}" height="${(size * 46) / 48}" fill="none" aria-hidden="true">
  <defs><linearGradient id="g" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffbf6a"/><stop offset="1" stop-color="#ef9440"/></linearGradient></defs>
  <g stroke="url(#g)" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21.6 8.6h6.6" stroke-width="4.6"/><path d="M23.4 9.6 8 39.6"/><path d="M27.4 9.6 34.6 26.6"/><path d="M36.2 31.4 40.6 39.6"/>
    <path d="M17.8 30.4c4.4-.3 10.4-1.4 16.6-2.2"/><path d="M23.2 30.4c.9 1.4 1.4 2.6 1.6 3.6" stroke-width="2.6"/>
  </g><circle cx="40.4" cy="29" r="1.9" fill="url(#g)"/></svg>`;

// The hero's amber rule (components/lab/HeroRule.tsx), at a given scale.
const rule = (w, h) => `<span class="rule" style="width:${w}px;height:${h}px;box-shadow:0 0 ${h * 2.6}px rgb(255 170 80 / .55)"></span>`;

// Source crops, in scene pixels (1672 x 941), all at exactly 1200:630.
const cropAt = (x, y, w) => ({ left: Math.round(x), top: Math.round(y), width: Math.round(w), height: Math.round((w * H) / W) });

const VARIANTS = [
  {
    file: "og-a-cinematic-minimal",
    title: "A — Cinematic Minimal",
    // The whole width; 55 px of dark arches off the top, 8 px off the bottom (the books' bottom row stays whole).
    crop: cropAt(0, 55, 1672),
    overlay: `
      radial-gradient(ellipse 560px 330px at 150px 120px, rgb(7 8 10 / .78), rgb(7 8 10 / .5) 45%, rgb(7 8 10 / 0) 100%),
      linear-gradient(180deg, rgb(7 8 10 / .35), rgb(7 8 10 / 0) 28%),
      linear-gradient(0deg, rgb(7 8 10 / .28), rgb(7 8 10 / 0) 22%)`,
    body: `<div class="lockup" style="left:64px;top:58px">
        <div class="brand">${monogram(34)}<span class="eyebrow" style="font-size:15px">ARS SOFT LAB</span></div>
        <div class="name" style="font-size:50px;margin-top:22px">Arsen Manukyan</div>
        ${rule(54, 3)}
        <div class="role" style="font-size:16px;margin-top:14px">SOFTWARE ENGINEER</div>
      </div>`,
  },
  {
    file: "og-b-editorial",
    title: "B — Editorial",
    // Raised: the hub sits higher so the title has the dark floor below it, between Creative and Experience.
    crop: cropAt(0, 63, 1672),
    overlay: `
      radial-gradient(ellipse 470px 150px at 600px 548px, rgb(7 8 10 / .82), rgb(7 8 10 / .6) 50%, rgb(7 8 10 / 0) 100%),
      linear-gradient(0deg, rgb(7 8 10 / .5), rgb(7 8 10 / 0) 24%),
      linear-gradient(180deg, rgb(7 8 10 / .3), rgb(7 8 10 / 0) 20%)`,
    body: `<div class="lockup center" style="left:0;right:0;bottom:40px">
        <div class="brand">${monogram(30)}<span class="eyebrow" style="font-size:14px">ARS SOFT LAB</span></div>
        <div class="name" style="font-size:62px;margin-top:14px;font-weight:420">Arsen Manukyan</div>
        <div class="role" style="font-size:17px;margin-top:12px">SOFTWARE ENGINEER</div>
      </div>`,
  },
  {
    file: "og-c-laboratory-first",
    title: "C — Laboratory First",
    // The whole scene, cropped as A.
    crop: cropAt(0, 55, 1672),
    overlay: `
      radial-gradient(ellipse 560px 210px at 166px 76px, rgb(7 8 10 / .74), rgb(7 8 10 / .45) 50%, rgb(7 8 10 / 0) 100%)`,
    body: `<div class="lockup row" style="left:60px;top:40px">
        ${monogram(42)}
        <div style="margin-left:16px">
          <div class="name" style="font-size:34px;line-height:1">Arsen Manukyan</div>
          <div class="role" style="font-size:13px;margin-top:10px">SOFTWARE ENGINEER <span class="dot">·</span> ARS SOFT LAB</div>
        </div>
      </div>`,
  },
];

const page = (bg, v) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Outfit; font-weight: 100 900; src: url(data:font/woff2;base64,${FONT}) format("woff2"); }
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #07080a; }
  .canvas { position: relative; width: ${W}px; height: ${H}px; background: url(${bg}) 0 0 / ${W}px ${H}px no-repeat; font-family: Outfit; }
  .canvas::after { content: ""; position: absolute; inset: 0; background: ${v.overlay}; }
  .lockup { position: absolute; z-index: 1; display: flex; flex-direction: column; align-items: flex-start;
    text-shadow: 0 0 14px rgb(0 0 0 / .7), 0 0 4px rgb(0 0 0 / .35); }
  .lockup.center { align-items: center; text-align: center; }
  .lockup.row { flex-direction: row; align-items: center; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand svg, .lockup svg { filter: drop-shadow(0 0 10px rgb(0 0 0 / .6)); flex: none; }
  .eyebrow { font-weight: 500; letter-spacing: .3em; color: #ffffff; line-height: 1; }
  .name { font-weight: 400; color: #e4e4e6; line-height: 1.02; letter-spacing: -.005em; white-space: nowrap; }
  .role { font-weight: 400; letter-spacing: .3em; color: #d2d3d5; line-height: 1; white-space: nowrap; }
  .dot { color: #f4a24c; letter-spacing: 0; margin: 0 .35em 0 .05em; }
  .rule { display: block; margin-top: 18px; border-radius: 9px; background: linear-gradient(90deg, #ffd88e, #f7b25c 60%, rgb(247 178 92 / 0)); }
</style></head><body><div class="canvas">${v.body}</div></body></html>`;

const report = [];
const p = await launch({ width: W, height: H });
for (const v of VARIANTS) {
  // Crop at the output's aspect and scale with Lanczos: no stretching.
  const bgBuf = await sharp(SCENE).extract(v.crop).resize(W, H, { kernel: "lanczos3" }).png().toBuffer();
  const html = page(`data:image/png;base64,${bgBuf.toString("base64")}`, v);
  const htmlFile = join(OUT, `${v.file}.html`);
  writeFileSync(htmlFile, html);
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url: pathToFileURL(resolve(htmlFile)).href });
  await l;
  await p.eval("document.fonts.ready.then(() => true)");
  await sleep(300);
  const fontOk = await p.eval(`document.fonts.check("400 50px Outfit") && [...document.fonts].some((f) => f.family.replace(/"/g, "") === "Outfit" && f.status === "loaded")`);
  // Every text box inside the canvas (no clipping).
  const boxes = await p.eval(`[...document.querySelectorAll(".name, .role, .eyebrow, svg")].map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || "mark").trim().slice(0, 20), x0: Math.round(r.left), y0: Math.round(r.top), x1: Math.round(r.right), y1: Math.round(r.bottom), clipped: e.scrollWidth > e.clientWidth + 1 }; })`);
  const raw = Buffer.from((await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: W, height: H, scale: 1 } })).data, "base64");
  // Lossless first; a 256-colour palette only if lossless is over 500 KB, and then only if it stays faithful.
  const lossless = await sharp(raw).png({ compressionLevel: 9, effort: 10, adaptiveFiltering: true }).toBuffer();
  let final = lossless;
  let encoding = "PNG, lossless (truecolour)";
  let psnr = null;
  if (lossless.length > 500 * 1024) {
    const palette = await sharp(raw).png({ palette: true, colours: 256, quality: 100, dither: 1, effort: 10, compressionLevel: 9 }).toBuffer();
    const [a, b] = await Promise.all([sharp(raw).removeAlpha().raw().toBuffer(), sharp(palette).removeAlpha().raw().toBuffer()]);
    let se = 0;
    for (let i = 0; i < a.length; i++) se += (a[i] - b[i]) ** 2;
    psnr = +(10 * Math.log10(255 ** 2 / (se / a.length))).toFixed(1);
    report.push({ note: `${v.file}: lossless ${Math.round(lossless.length / 1024)} KB; palette ${Math.round(palette.length / 1024)} KB at PSNR ${psnr} dB` });
    if (psnr >= 38) { final = palette; encoding = "PNG, 256-colour palette (libimagequant, dithered)"; }
  }
  writeFileSync(join(OUT, `${v.file}.png`), final);
  // The lossless version alongside, only when the delivered file is the palette one.
  if (final !== lossless) writeFileSync(join(OUT, `${v.file}-lossless.png`), lossless);
  for (const [tw, th] of [[600, 315], [300, 158]]) await sharp(final).resize(tw, th, { kernel: "lanczos3", fit: "fill" }).png().toFile(join(OUT, `${v.file}-${tw}.png`));
  const meta = await sharp(final).metadata();
  report.push({ file: `${v.file}.png`, width: meta.width, height: meta.height, format: meta.format, bytes: statSync(join(OUT, `${v.file}.png`)).size, encoding, psnr, losslessBytes: lossless.length, fontOk, crop: v.crop, boxes });
  console.log(`${v.file}.png  ${meta.width}x${meta.height}  ${Math.round(final.length / 1024)} KB  (${encoding}${psnr ? `, PSNR ${psnr} dB` : ""})  font ${fontOk ? "ok" : "MISSING"}`);
}

// Comparison sheet: the three at equal size (600 x 315), labelled, plus the 300 x 158 thumbnails.
const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Outfit; font-weight: 100 900; src: url(data:font/woff2;base64,${FONT}) format("woff2"); }
  body { margin: 0; padding: 32px; background: #121316; font-family: Outfit; color: #d2d3d5; width: 1904px; }
  h1 { margin: 0 0 24px; font-weight: 450; font-size: 24px; color: #e4e4e6; }
  .row { display: flex; gap: 32px; } .cell { width: 600px; }
  .cell img { display: block; width: 600px; height: 315px; border-radius: 10px; }
  .cell .small { margin-top: 16px; display: flex; gap: 16px; align-items: flex-end; }
  .cell .small img { width: 300px; height: 158px; border-radius: 6px; }
  .label { margin: 12px 0 0; font-size: 18px; color: #e4e4e6; } .meta { font-size: 13px; color: #8f8e8f; }
</style></head><body><h1>ArsSoftLab social preview — candidates (1200 × 630 shown at 600 × 315; below, 300 × 158)</h1><div class="row">
${report.filter((r) => r.file).map((r, i) => `<div class="cell"><img src="data:image/png;base64,${readFileSync(join(OUT, r.file)).toString("base64")}">
  <div class="label">${VARIANTS[i].title}</div><div class="meta">${r.width} × ${r.height} · ${Math.round(r.bytes / 1024)} KB · ${r.encoding}</div>
  <div class="small"><img src="data:image/png;base64,${readFileSync(join(OUT, r.file.replace(".png", "-300.png"))).toString("base64")}"><span class="meta">300 × 158</span></div></div>`).join("")}
</div></body></html>`;
const sheetFile = join(OUT, "og-comparison.html");
writeFileSync(sheetFile, sheet);
await p.send("Emulation.setDeviceMetricsOverride", { width: 1968, height: 640, deviceScaleFactor: 1, mobile: false });
const l2 = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
await p.send("Page.navigate", { url: pathToFileURL(resolve(sheetFile)).href });
await l2;
await p.eval("document.fonts.ready.then(() => true)");
await sleep(300);
const sheetH = await p.eval("Math.ceil(document.body.getBoundingClientRect().height)");
await p.send("Emulation.setDeviceMetricsOverride", { width: 1968, height: sheetH, deviceScaleFactor: 1, mobile: false });
await sleep(200);
writeFileSync(join(OUT, "og-comparison-sheet.png"), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
await p.close();
writeFileSync(join(OUT, "og-report.json"), JSON.stringify(report, null, 1) + "\n");
console.log("og-comparison-sheet.png");
process.exit(0);
