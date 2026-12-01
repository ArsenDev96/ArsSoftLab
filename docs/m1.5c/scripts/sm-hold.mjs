// M1.5C smoke: Creative Studio hovered (powered), its lift number --cl held at given values, every animation paused at
// the same time, so frames differ only by the lift.   node docs/m1.5c/scripts/sm-hold.mjs <origin> <out-dir> <tag> [cl ...]
// Writes <tag>-cl<value>.png. With the reduced-motion emulation (REDUCED=1) the scene's own rule holds --cl at 0.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, TAG, ...VALUES] = process.argv.slice(2);
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941, reducedMotion: !!process.env.REDUCED });
await p.goto(`${ORIGIN}/lab-v2`);
await sleep(3000);
const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="creative"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.6 }; })()`);
await p.mouseMove(c.x, c.y);
await sleep(4000);
for (const v of VALUES.length ? VALUES : ["0", "1"]) {
  await p.eval(`(() => { let s = document.getElementById("sm-hold"); if (!s) { s = document.createElement("style"); s.id = "sm-hold"; document.head.append(s); } s.textContent = ".cre-lift{--cl:${v}!important}"; return 1; })()`);
  await sleep(200);
  await p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 1e7; } catch {} } return 1; })()`);
  await sleep(200);
  writeFileSync(join(OUT, `${TAG}-cl${v}.png`), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  await p.eval("(() => { document.getAnimations().forEach((a) => { try { a.play(); } catch {} }); return 1; })()");
}
await p.close();
process.exit(0);
