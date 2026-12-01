// M1.4S.3: capture the layered Lite scene the way scripts/static-lite/bake.mjs does, for comparison only.
//   node sl-capture.mjs <captures-dir> [--gpu] [--no-warmup]        BASE overrides the server (default http://localhost:3000)
// Then: node sl-compare.mjs <captures-dir>. Neither script writes to public/ or to the manifest.
//
// Same page, viewport (1672 x 941), hidden chrome, waits, hover sequence and frames as bake.mjs, with two differences,
// both found while reproducing the approved bake with the unchanged (PNG) scene:
//   1. Software compositing (Chrome --disable-gpu), as on the machine that made the approved bake (its GPU driver is
//      blocklisted, docs/performance/static-lite-experiment.md). With GPU compositing every frame differs from the
//      approved images by 1-2 levels over most of the scene, with seams at the 256 px raster-tile edges. --gpu keeps it.
//   2. One warm-up pass first: each station hovered once and left, as in the capture, before the captured pass. The
//      first Engineering hover after a page load differs from every later one by 1 level on ~470 pixels of its
//      connection line, so without it Engineering's frame depends on run order. --no-warmup skips it.
// The launcher is scripts/visual/cdp.mjs, copied to a temporary folder with the extra Chrome flag added; the repository
// copy is not changed.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const OUT = process.argv[2];
const GPU = process.argv.includes("--gpu"), WARMUP = !process.argv.includes("--no-warmup");
const BASE = process.env.BASE || "http://localhost:3000";
mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "m14s3-cdp-"));
const cdp = readFileSync(new URL("../../../../scripts/visual/cdp.mjs", import.meta.url), "utf8");
const flag = GPU ? "" : '"--disable-gpu", ';
if (!cdp.includes('"--no-default-browser-check",')) throw new Error("cdp.mjs changed: flag anchor not found");
writeFileSync(join(tmp, "cdp.mjs"), cdp.replace('"--no-default-browser-check",', `"--no-default-browser-check", ${flag}`));
const { launch, sleep } = await import(pathToFileURL(join(tmp, "cdp.mjs")).href);

const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const HIDE = [
  "nextjs-portal{display:none!important}",
  "header{visibility:hidden!important}",
  "[data-lab-render] ~ *{visibility:hidden!important}",
  "#lab-stations .lab-station{opacity:0!important;transition:none!important}",
].join("");

const page = await launch({ width: 1672, height: 941 });
await page.goto(`${BASE}/lab-v2?render=lite&lite=layered`);
if (!(await page.eval(`!!document.querySelector('[data-lab-render="lite"] [data-scene-variant="v2"]')`))) throw new Error("Not the layered Lite scene (next dev?)");
await page.eval(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); return 1; })()`);
const stage = await page.eval(`(() => { const b = document.querySelector("[data-lab-render]").getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })()`);
if (stage.join() !== "0,0,1672,941") throw new Error(`stage not at scale 1: ${stage}`);
// Which background file the environment <img> actually shows (the <picture> selection, or the plain <img>).
const env = await page.eval(`(() => { const i = document.querySelector('[data-scene-variant="v2"] img[data-gate]'); return { currentSrc: new URL(i.currentSrc).pathname, inPicture: i.parentElement.tagName === "PICTURE", complete: i.complete, naturalWidth: i.naturalWidth, naturalHeight: i.naturalHeight }; })()`);
const shot = async (name) => writeFileSync(join(OUT, name + ".png"), Buffer.from((await page.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
const hovered = () => page.eval(`document.querySelector("[data-lab-hover]")?.dataset.labHover ?? null`);
const pass = async (capture) => {
  for (const id of STATIONS) {
    const c = await page.center(`[data-station="${id}"] .lab-station-title`);
    await page.mouseMove(c.x, c.y); await sleep(1500);
    if ((await hovered()) !== id) throw new Error(`${id} not hovered`);
    if (capture) await shot(`on-${id}`);
    await page.mouseMove(3, 3); await sleep(1500);
  }
};

await page.mouseMove(3, 3); await sleep(2000);
if (WARMUP) await pass(false);
await shot("rest");
await pass(true);
await shot("rest-2");
writeFileSync(join(OUT, "capture.json"), JSON.stringify({ base: BASE, gpuCompositing: GPU, warmup: WARMUP, environmentImage: env }, null, 1));
console.log(`Captured into ${OUT}: ${JSON.stringify(env)}`);
await page.close();
process.exit(0);
