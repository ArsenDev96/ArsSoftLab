// M1.5C Static Lite, targeted synchronization, step 1: paired captures of the layered Lite scene
// (/lab-v2?render=lite&lite=layered, development server), in the conditions of scripts/static-lite/bake.mjs (the same
// viewport, hidden HTML and title hover), each state twice in a row: without the four M1.5C occlusions ("a", the scene
// the current images were baked from) and with them ("b"). Read-only: writes only into <out-dir>.
//   node docs/m1.5c/scripts/sl-pairs.mjs <origin> <out-dir>   -> {rest,on-<station>}-{a,b}.png
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [ORIGIN, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
// scripts/static-lite/bake.mjs HIDE, verbatim.
const HIDE = [
  "nextjs-portal{display:none!important}",
  "header{visibility:hidden!important}",
  "[data-lab-render] ~ *{visibility:hidden!important}",
  "#lab-stations .lab-station{opacity:0!important;transition:none!important}",
].join("");
const WITHOUT = '[data-v2-ground$="-occlusion"]{visibility:hidden!important}';

const page = await launch({ width: 1672, height: 941 });
await page.goto(`${ORIGIN}/lab-v2?render=lite&lite=layered`);
if (!(await page.eval(`!!document.querySelector('[data-lab-render="lite"] [data-scene-variant="v2"]')`))) throw new Error("not the layered Lite scene");
await page.eval(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); const t = document.createElement("style"); t.id = "sl-without"; document.head.append(t); return 1; })()`);
const stage = await page.eval(`(() => { const b = document.querySelector("[data-lab-render]").getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })()`);
if (stage.join() !== "0,0,1672,941") throw new Error(`stage not at scale 1: ${stage}`);
const shot = async (name) => writeFileSync(join(OUT, name + ".png"), Buffer.from((await page.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
const pair = async (name) => {
  await page.eval(`(() => { document.getElementById("sl-without").textContent = ${JSON.stringify(WITHOUT)}; return 1; })()`);
  await sleep(300);
  await shot(`${name}-a`);
  await page.eval(`(() => { document.getElementById("sl-without").textContent = ""; return 1; })()`);
  await sleep(300);
  await shot(`${name}-b`);
};
const hovered = () => page.eval(`document.querySelector("[data-lab-hover]")?.dataset.labHover ?? null`);

await page.mouseMove(3, 3); await sleep(2000);
await pair("rest");
for (const id of STATIONS) {
  const c = await page.center(`[data-station="${id}"] .lab-station-title`);
  await page.mouseMove(c.x, c.y); await sleep(1500);
  if ((await hovered()) !== id) throw new Error(`${id} not hovered`);
  await pair(`on-${id}`);
  await page.mouseMove(3, 3); await sleep(1500);
}
await pair("rest-2");
console.log(`captured into ${OUT}`);
await page.close();
process.exit(0);
