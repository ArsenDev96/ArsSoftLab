// M1.5C smoke: Creative Studio's steam through a real hover (rise) and leave (descent), every animation paused and
// scrubbed to the same times, full frames at the scene's native size (1672 x 941, DPR 1).
//   node docs/m1.5c/scripts/sm-sequence.mjs <origin> <out-dir> <tag>
// Writes <tag>-rest.png, <tag>-in-<ms>.png (after the hover), <tag>-out-<ms>.png (after leaving, from full height),
// and <tag>-meta.json (the lift number --cl and the steam layers' opacities at each frame).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, TAG] = process.argv.slice(2);
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const shot = async (name) => writeFileSync(join(OUT, `${TAG}-${name}.png`), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
const state = () =>
  p.eval(`(() => { const q = (s) => document.querySelector(s); const op = (s) => q(s) ? getComputedStyle(q(s)).opacity : null;
    return { cl: getComputedStyle(q(".cre-lift")).getPropertyValue("--cl").trim(), fgSteam: op('[data-v2-recovered="steam"]'), liftedSteam: op('[data-v2-recovered="steam-lifted"]'),
      liftedSteamVis: q('[data-v2-recovered="steam-lifted"]') ? getComputedStyle(q('[data-v2-recovered="steam-lifted"]')).visibility : null }; })()`);
const scrub = async (kind, times) => {
  await p.eval(`(() => { window.__as = document.getAnimations(); window.__as.forEach((a) => a.pause()); return window.__as.length; })()`);
  const meta = {};
  for (const t of times) {
    await p.eval(`(() => { window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); return 1; })()`);
    await sleep(140);
    await shot(`${kind}-${String(t).padStart(4, "0")}`);
    meta[t] = await state();
  }
  await p.eval(`(() => { window.__as.forEach((a) => { try { a.play(); } catch {} }); return 1; })()`);
  return meta;
};
const hotspot = await (async () => {
  await p.goto(`${ORIGIN}/lab-v2`);
  await sleep(3000);
  return p.eval(`(() => { const r = document.querySelector('[data-hotspot="creative"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.6 }; })()`);
})();
await p.mouseMove(5, 936);
await sleep(2500);
await shot("rest");
const meta = { rest: await state() };
const T = [0, 300, 450, 520, 560, 600, 640, 700, 780, 860, 960, 1100, 1300, 1600, 2200];
await p.mouseMove(hotspot.x, hotspot.y);
await sleep(20);
meta.in = await scrub("in", T);
await sleep(3500); // fully raised and settled
await p.mouseMove(5, 936);
await sleep(20);
meta.out = await scrub("out", [0, 60, 120, 180, 240, 300, 360, 420, 500, 700, 1200]);
writeFileSync(join(OUT, `${TAG}-meta.json`), JSON.stringify({ ...meta, errors }, null, 1));
console.log("errors", errors.length);
await p.close();
process.exit(0);
