// M1.5C capture: the desktop Cinematic lab at the scene's native size (1672 x 941, DPR 1), for station shadows.
//   node docs/m1.5c/scripts/sc-shoot.mjs <origin> <out-dir> <tag>
// Writes, for every station, the same four moments under identical camera and lighting:
//   <tag>-rest.png                      the whole lab, nothing hovered, every animation paused at the same time
//   <tag>-<station>-p000|p035|p065|p100 the station hovered (energy arrived, strips powered), its lift number held at
//                                       0, 0.35, 0.65 and 1 (the shadows and the rise read only that number);
//                                       -noground: the same frame with every grounding layer hidden
//   <tag>-<station>-return.png          pointer gone, everything settled: must equal the rest frame
//   <tag>-<station>-live-<ms>.png        the real rise, every animation scrubbed to <ms> after the hover
// Holding the number (not the clock) gives every station the same height fraction in every frame, whatever its
// own arrival delay and curve; the live frames show the real timing is untouched.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [ORIGIN, OUT, TAG] = process.argv.slice(2);
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");
mkdirSync(OUT, { recursive: true });
const W = 1672, H = 941;

/** Each station's lift number and the rule that holds it (Playground: its transform and --lp, globals.css). */
const HOLD = {
  engineering: (p) => `.eng-lift{--el:${p}!important}`,
  educational: (p) => `.edu-lift{--dl:${p}!important}`,
  creative: (p) => `.cre-lift{--cl:${p}!important}`,
  experience: (p) => `.exp-lift{--xl:${p}!important}`,
  playground: (p) =>
    `.lab-depth[data-depth="playground"]{--lp:${p}!important;transition:none!important}` +
    `.lab-lift[data-lift="playground"]{transform:translateY(calc(var(--u) * -18 * ${p})) scale(${1 + 0.01 * p})!important;transition:none!important}`,
};
const FRACTIONS = [0, 0.35, 0.65, 1];
/** Every grounding layer: contact shadows, soft shadows, occlusions (the four's and Playground's). */
const NO_GROUND = '[data-v2-floor^="contact"],[data-v2-ground],.lab-v2-shadow,[data-v2-occlusion]{visibility:hidden!important}';
const LIVE_MS = [700, 900, 1100, 1400, 2200];

const p = await launch({ width: W, height: H });
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const shot = async (name) => {
  const s = await p.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${TAG}-${name}.png`), Buffer.from(s.data, "base64"));
};
const hold = (css) => p.eval(`(() => { let s = document.getElementById("sc-hold"); if (!s) { s = document.createElement("style"); s.id = "sc-hold"; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return 1; })()`);
/** Pause everything at one time, so ambient motion (steam, screens, glows) is the same in every frame. */
const freeze = async (t) => {
  await p.eval(`(() => { for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = ${t}; } catch {} } return 1; })()`);
  await sleep(250);
};
const resume = () => p.eval("(() => { document.getAnimations().forEach((a) => { try { a.play(); } catch {} }); return 1; })()");
const away = async () => { await p.mouseMove(5, H - 5); };
const hover = async (id) => {
  const c = await p.eval(`(() => { const r = document.querySelector('[data-hotspot="${id}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * 0.75 }; })()`);
  await p.mouseMove(c.x, c.y);
};

await p.goto(`${ORIGIN}/lab-v2`);
await sleep(3000);
await away();
await sleep(2500);
await freeze(1000);
await shot("rest");
await resume();

for (const id of Object.keys(HOLD)) {
  await away();
  await sleep(1500);
  await hover(id);
  await sleep(4000); // energy arrives, station lifts and settles
  for (const f of FRACTIONS) {
    await hold(HOLD[id](f));
    await sleep(200);
    await freeze(1e7);
    await shot(`${id}-p${String(Math.round(f * 100)).padStart(3, "0")}`);
    // the same frame with every grounding layer hidden: shot / this is what the grounding takes from the floor
    await hold(HOLD[id](f) + NO_GROUND);
    await sleep(150);
    await shot(`${id}-p${String(Math.round(f * 100)).padStart(3, "0")}-noground`);
    await resume();
  }
  await hold("");
  // the return: leave, let it settle, compare with the rest frame
  await away();
  await sleep(3000);
  await freeze(1000);
  await shot(`${id}-return`);
  await resume();
  // the real rise, scrubbed
  await sleep(1500);
  await hover(id);
  await sleep(30);
  await p.eval(`(() => { window.__as = document.getAnimations(); window.__as.forEach((a) => a.pause()); return 1; })()`);
  for (const t of LIVE_MS) {
    await p.eval(`(() => { window.__as.forEach((a) => { try { a.currentTime = ${t}; } catch {} }); return 1; })()`);
    await sleep(150);
    await shot(`${id}-live-${String(t).padStart(4, "0")}`);
  }
  await resume();
  console.log("done", id);
}
await away();
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 3)));
await p.close();
process.exit(0);
