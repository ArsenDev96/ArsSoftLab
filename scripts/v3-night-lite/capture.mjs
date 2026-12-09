// Lab V3 Night Lite (M2.4A), step 1 of 2: capture V3 Cinematic as flat frames, at rest and with each station powered.
//   npx next build && npx next start -p 3100
//   node scripts/v3-night-lite/capture.mjs [--captures <dir>]   -> <dir>/{rest,rest-2,on-<station>}.png, then build.mjs
// Default <dir>: <os temp>/arssoftlab-v3-night-lite. BASE overrides the server (default http://localhost:3100).
//
// The source is the approved scene itself, `/lab-v3` (LabSceneV3, Cinematic), on a production build: there is no
// separate layered scene to drift from it. It is captured as V2's Static Lite was baked from its layered Lite scene,
// with Lite's own rules:
//   - reduced motion (emulated): no station lifts, a connection is powered at once on hover with no pulse, and the
//     camera keeps the room's shot. This is what V2's `lite` mode is (LabScene: "every station answers at once, as with
//     reduced motion")
//   - every animation held at the same time (LOOP_AT), so the room's loops (steam, screens, glows) are one still frame
//     and rest and powered differ only where a station's power changes the scene
//   - everything that stays live HTML in Lite hidden: the header, the hero and explore cue, the labels and icons,
//     the dock and panels. The hotspots stay (invisible): the pointer powers a station through its own target
// The viewport is the scene's own 1672 x 941, so the stage is drawn at scale 1 and each capture is the scene exactly.
// Needs Chrome (scripts/visual/cdp.mjs). Development tool only: nothing here runs in the build.
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch, sleep } from "../visual/cdp.mjs";

const BASE = process.env.BASE || "http://localhost:3100";
const at = process.argv.indexOf("--captures");
const OUT = at > 0 ? process.argv[at + 1] : join(tmpdir(), "arssoftlab-v3-night-lite");
mkdirSync(OUT, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const LOOP_AT = 5000;
const AWAY = { x: 836, y: 60 };
const HIDE = [
  "nextjs-portal{display:none!important}",
  'header, #lab-intro, .lab-explore, a[href="#lab-stations"], .lab-station-icon, .lab-station > h2, .lab-station > ul, .lab-compact-header, [data-lab-dock], [data-lab-panel], [role="dialog"]{visibility:hidden!important}',
  // The stage is centred with translate(-50%): with an odd height (941) a half pixel. Placed at 0, 0 instead.
  "div:has(> .lab-camera){top:0!important;left:0!important;translate:none!important;transform:none!important}",
].join("");

async function open() {
  const p = await launch({ width: 1672, height: 941, reducedMotion: true });
  await p.goto(`${BASE}/lab-v3`);
  await p.eval(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); return 1; })()`);
  const stage = await p.eval(`(() => { const b = document.querySelector("[data-lab-v3]").getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); })()`);
  if (stage.join() !== "0,0,1672,941") throw new Error(`stage not at scale 1: ${stage}`);
  await p.mouseMove(AWAY.x, AWAY.y);
  await p.eval(`Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => true)`);
  await sleep(2500);
  return p;
}
/** A point inside a station's hotspot (its clip-path polygon), in viewport px. */
const hot = (p, id) =>
  p.eval(`(() => { const e = document.querySelector('[data-hotspot="${id}"]'); const b = e.getBoundingClientRect();
    for (let fy = 0.5; fy < 0.95; fy += 0.05) for (let fx = 0.5; fx > 0.05; fx -= 0.05) for (const x of [b.x + b.width * fx, b.x + b.width * (1 - fx)]) {
      const y = b.y + b.height * fy; const t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) return { x: Math.round(x), y: Math.round(y) }; }
    return null; })()`);
/** Transitions finished; every other animation (the loops) held at LOOP_AT. */
const settle = async (p) => {
  await p.eval(`document.getAnimations().filter((a) => a instanceof CSSTransition).forEach((a) => a.finish()); true`);
  await p.eval(`document.getAnimations().filter((a) => !(a instanceof CSSTransition)).forEach((a) => { a.pause(); a.currentTime = ${LOOP_AT}; }); true`);
  await sleep(400);
};
const shot = async (p, name) => {
  writeFileSync(join(OUT, `${name}.png`), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  console.log(`captured ${name}.png`);
};
const hovered = (p) => p.eval(`document.querySelector("[data-lab-hover]")?.dataset.labHover ?? null`);

const errors = [];
let p = await open();
p.on((m) => { if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.text); });
await settle(p);
await shot(p, "rest");
await p.close();
for (const id of STATIONS) {
  p = await open();
  const h = await hot(p, id);
  if (!h) throw new Error(`no hotspot point for ${id}`);
  await p.mouseMove(h.x, h.y);
  await sleep(1500);
  if ((await hovered(p)) !== id) throw new Error(`${id} not hovered`);
  await settle(p);
  await shot(p, `on-${id}`);
  await p.close();
}
// A second rest frame, after every station has been on and off in one page: build.mjs checks it against the first.
p = await open();
for (const id of STATIONS) {
  const h = await hot(p, id);
  await p.mouseMove(h.x, h.y); await sleep(900);
  await p.mouseMove(AWAY.x, AWAY.y); await sleep(1200);
}
await sleep(1500);
await settle(p);
await shot(p, "rest-2");
await p.close();
console.log(`Captured into ${OUT}${errors.length ? `\nexceptions: ${errors.join("; ")}` : ""}`);
process.exit(0);
