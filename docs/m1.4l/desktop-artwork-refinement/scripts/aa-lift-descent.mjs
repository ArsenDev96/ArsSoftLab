// M1.4AA: Educational's descent: after the pointer leaves, its own --dl transition is paused and scrubbed (0-100 %).
//   node aa-lift-descent.mjs <origin> <out-dir>
import { mkdirSync, writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`); await sleep(2500);
await p.mouseMove(5, 936); await sleep(1500);
const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="educational"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
await p.mouseMove(c.x, c.y); await sleep(3000);
const clip = { x: 760, y: 420, width: 160, height: 130, scale: 1 };
await p.mouseMove(5, 936);
// wait for the lift's own --dl transition, then pause everything and scrub through it
const info = await p.eval(`new Promise((ok) => { const t0 = performance.now(); const tick = () => { const tr = document.getAnimations().find((a) => a.transitionProperty === "--dl"); if (tr || performance.now() - t0 > 2000) { const as = document.getAnimations(); as.forEach((a) => a.pause()); window.__as = as; const t = tr ? tr.effect.getComputedTiming() : null; ok(tr ? { start: Math.round(tr.currentTime), delay: t.delay, duration: t.duration } : null); } else requestAnimationFrame(tick); }; tick(); })`);
console.log("descent transition:", JSON.stringify(info));
const log = [];
for (const f of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1]) {
  const t = info.delay + f * info.duration;
  await p.eval(`window.__as.forEach((a) => { if (a.transitionProperty === "--dl") a.currentTime = ${t}; }); 1`); await sleep(150);
  const dl = await p.eval(`getComputedStyle(document.querySelector(".edu-lift")).getPropertyValue("--dl")`);
  writeFileSync(`${OUT}/fall-${String(Math.round(f * 100)).padStart(3, "0")}.png`, Buffer.from((await p.send("Page.captureScreenshot", { format: "png", clip })).data, "base64"));
  log.push(`${Math.round(f * 100)}%: dl=${(+dl).toFixed(3)}`);
}
console.log(log.join("  "));
await p.close(); process.exit(0);
