// M1.4S.2: station hover states, baseline vs experiment. node bg-hover.mjs <baseline-url> <experiment-url> <shots-dir>
// Desktop 1648 x 928 with reduced motion (each station's hover state appears at once and holds), a real mouse move onto
// each station's hotspot, animations frozen, then a screenshot. The pairs are compared with the repository's
// scripts/visual/compare.mjs. Screenshots go to <shots-dir> (not kept as evidence).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launch, sleep } from "../../../../scripts/visual/cdp.mjs";
import { prepare, compareImages } from "../../../../scripts/visual/compare.mjs";

const [BASE_A, BASE_B, SHOTS] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "creative", "experience", "playground"];
mkdirSync(SHOTS, { recursive: true });
for (const [tag, base] of [["baseline", BASE_A], ["experiment", BASE_B]]) {
  const page = await launch({ width: 1648, height: 928 });
  try {
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    for (const s of STATIONS) {
      await page.goto(`${base}/lab-v2`); await sleep(2000);
      const pt = await page.eval(`(() => { const h = document.querySelector('[data-hotspot="${s}"]'); const b = h.getBoundingClientRect(); for (let y = 0.5; y < 1; y += 0.05) for (let k = 0; k < 20; k++) { const x = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.025; const px = b.left + b.width * x, py = b.top + b.height * y; const e = document.elementFromPoint(px, py); if (e && (e === h || h.contains(e))) return { x: px, y: py }; } return null; })()`);
      await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
      await sleep(1500);
      await page.freezeAnimations(0); await page.finishTransitions(); await sleep(200);
      await page.screenshot(join(SHOTS, `${tag}-hover-${s}.png`));
    }
  } finally { await page.close(); }
}
const cmp = await launch({ width: 800, height: 600 });
await prepare(cmp);
for (const s of STATIONS) {
  const r = await compareImages(cmp, join(SHOTS, `baseline-hover-${s}.png`), join(SHOTS, `experiment-hover-${s}.png`), { heatmapPath: join(SHOTS, `heat-hover-${s}.png`) });
  console.log(`hover ${s.padEnd(12)} pixels: max ${r.max} over2 ${r.over2} over12 ${r.over12}`);
}
await cmp.close();
