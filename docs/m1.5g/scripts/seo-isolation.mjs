// M1.5G: the SEO changes must not change what visitors see or download. Captures the settled, reduced-motion views
// (Cinematic and Lite at 1672 x 941, the phone at 390 x 844, a project page on desktop and phone) and records every
// image each view requests, plus console errors. Compare two runs with --compare.
//   node docs/m1.5g/scripts/seo-isolation.mjs <origin> <out-dir>
//   node docs/m1.5g/scripts/seo-isolation.mjs --compare <before-dir> <after-dir> <out.json>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const VIEWS = [
  ["home-cinematic-1672", "/", 1672, 941, false],
  ["home-lite-1672", "/?render=lite", 1672, 941, false],
  ["home-phone-390", "/", 390, 844, true],
  ["home-deeplink-1672", "/?station=engineering&project=sqlorbit", 1672, 941, false],
  ["project-aziz-1648", "/projects/aziz", 1648, 928, false],
  ["project-tablerefresh-390", "/projects/tablerefresh", 390, 844, true],
];

if (process.argv[2] === "--compare") {
  const [, , , A, B, OUT] = process.argv;
  const a = JSON.parse(readFileSync(join(A, "views.json"), "utf8"));
  const b = JSON.parse(readFileSync(join(B, "views.json"), "utf8"));
  const p = await launch({ width: 400, height: 300 });
  const rows = [];
  for (const [name] of VIEWS) {
    const [x, y] = [join(A, name + ".png"), join(B, name + ".png")].map((f) => readFileSync(f).toString("base64"));
    const diff = await p.eval(`(async () => {
      const load = async (s) => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; };
      const a = await load("${x}"), b = await load("${y}");
      if (a.w !== b.w || a.h !== b.h) return { sizeMismatch: true };
      let n = 0; for (let k = 0; k < a.d.length; k += 4) if (a.d[k] !== b.d[k] || a.d[k + 1] !== b.d[k + 1] || a.d[k + 2] !== b.d[k + 2]) n++;
      return { differingPixels: n };
    })()`);
    const sameImages = JSON.stringify(a[name].images) === JSON.stringify(b[name].images);
    rows.push({ view: name, ...diff, sameImageRequests: sameImages, imagesBefore: a[name].images.length, imagesAfter: b[name].images.length, errorsAfter: b[name].errors });
    console.log(`${name.padEnd(26)} pixels differing ${diff.differingPixels ?? "size mismatch"}  same image requests ${sameImages} (${b[name].images.length})  errors ${b[name].errors.length}`);
  }
  await p.close();
  writeFileSync(OUT, JSON.stringify(rows, null, 1) + "\n");
  process.exit(0);
}

const [ORIGIN, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const result = {};
for (const [name, path, w, h, touch] of VIEWS) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: true });
  const images = new Set();
  const errors = [];
  p.on((m) => {
    if (m.method === "Network.requestWillBeSent" && (m.params.type === "Image" || /\.(webp|png|jpe?g|avif|svg)(\?|$)/.test(m.params.request.url))) images.add(m.params.request.url.replace(ORIGIN, ""));
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((x) => x.value ?? x.description).join(" ").slice(0, 200));
  });
  await p.send("Network.enable");
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  const loaded = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url: ORIGIN + path });
  await loaded;
  await p.eval("document.fonts.ready.then(() => true)");
  await sleep(2500);
  const shot = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, name + ".png"), Buffer.from(shot.data, "base64"));
  result[name] = { images: [...images].sort(), errors };
  console.log(`${name.padEnd(26)} images ${images.size}  errors ${errors.length}`);
  await p.close();
}
writeFileSync(join(OUT, "views.json"), JSON.stringify(result, null, 1) + "\n");
process.exit(0);
