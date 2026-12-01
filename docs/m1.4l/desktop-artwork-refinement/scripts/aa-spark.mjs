// Frames of Educational's energy transfer: hover, then every running animation set to the same time t (ms).
//   node spark.mjs <origin> <out-dir> <tag> t1 t2 ...
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [ORIGIN, OUT, TAG, ...TS] = process.argv.slice(2);
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`); await sleep(2500);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 936 }); await sleep(1500);
const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="educational"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: c.x, y: c.y });
await sleep(30);
// Every animation started by the hover: pause now, then scrub all of them to the same elapsed time.
const timing = await p.eval(`(() => { const as = document.getAnimations(); window.__as = as; as.forEach((a) => a.pause()); return as.filter((a) => a.effect?.target?.closest?.('[data-surge="educational"]')).map((a) => { const t = a.effect.getComputedTiming(); return [a.effect.target.dataset.pass ?? a.effect.target.parentElement?.dataset?.pass ?? a.effect.target.tagName, Math.round(t.delay ?? 0), Math.round(t.duration ?? 0)]; }); })()`);
console.log("educational surge animations [element, delay, duration]:", JSON.stringify(timing));
for (const t of TS) {
  await p.eval(`window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); true`);
  await sleep(150);
  const shot = await p.send("Page.captureScreenshot", { format: "png", clip: { x: 760, y: 400, width: 160, height: 160, scale: 1 } });
  writeFileSync(join(OUT, `${TAG}-t${t}.png`), Buffer.from(shot.data, "base64"));
}
await p.close();
process.exit(0);
