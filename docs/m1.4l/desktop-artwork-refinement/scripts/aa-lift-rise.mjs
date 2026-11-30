// M1.4AA: Educational's energy transfer and rise, every animation paused and scrubbed to the same time (ms after the hover):
// the connection must stay joined to the stone's foot as it lifts.   node aa-lift-rise.mjs <origin> <out-dir>
import { mkdirSync, writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../../scripts/visual/cdp.mjs");
const [ORIGIN, OUT] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const p = await launch({ width: 1672, height: 941 });
await p.goto(`${ORIGIN}/lab-v2`); await sleep(2500);
await p.mouseMove(5, 936); await sleep(1500);
const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="educational"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
const clip = { x: 760, y: 420, width: 160, height: 130, scale: 1 };
const frames = async (tag, ts) => { await p.eval(`(() => { window.__as = document.getAnimations(); window.__as.forEach((a) => a.pause()); return 1; })()`);
  for (const t of ts) { await p.eval(`window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); 1`); await sleep(150);
    writeFileSync(`${OUT}/${tag}-${String(t).padStart(4, "0")}.png`, Buffer.from((await p.send("Page.captureScreenshot", { format: "png", clip })).data, "base64")); }
  const dl = await p.eval(`getComputedStyle(document.querySelector(".edu-lift")).getPropertyValue("--dl")`); return dl; };
await p.mouseMove(c.x, c.y); await sleep(30);
console.log("rise: --dl at last frame", await frames("rise", [300, 450, 520, 600, 700, 800, 950, 1300]));
await p.close(); process.exit(0);
