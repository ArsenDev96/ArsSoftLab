// M1.4AC layer probe: the desktop Cinematic lab at rest (1672 x 941, DPR 1, animations paused), captured once whole
// and once with each listed selector hidden, so a pixel's source layer can be told apart.
//   node ac-layers.mjs <origin> <out-dir> '<json: {tag: css-selector, ...}>'
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, SPEC] = process.argv.slice(2);
const cases = JSON.parse(SPEC);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`);
await sleep(2500);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 });
await sleep(2500);
await p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 1000; } catch {} } return true; })()`);
await sleep(250);
const shoot = async (tag) => {
  const s = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `layers-${tag}.png`), Buffer.from(s.data, "base64"));
};
await shoot("all");
for (const [tag, sel] of Object.entries(cases)) {
  const n = await p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})]; e.forEach((x) => x.style.setProperty("visibility", "hidden", "important")); return e.length; })()`);
  await sleep(300);
  await shoot(tag);
  await p.eval(`(() => { document.querySelectorAll(${JSON.stringify(sel)}).forEach((x) => x.style.removeProperty("visibility")); return true; })()`);
  await sleep(300);
  console.log(tag, n);
}
await p.close();
process.exit(0);
