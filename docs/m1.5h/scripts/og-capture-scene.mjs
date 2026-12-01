// M1.5H: the approved Cinematic laboratory as artwork only, for the social preview. Captures `/` at the reference size
// (1672 x 941, reduced motion, settled) with the website's interface hidden: the header, the hero copy, the explore
// cue and the stations' HTML labels, icons and project chips. The scene's own images and canvas are untouched.
// Takes several captures and keeps the one most frames agree with (the Playground station's animated state varies
// between captures; docs/m1.5g/SEO-DEPLOYMENT-READINESS.md §10).
//   node docs/m1.5h/scripts/og-capture-scene.mjs <origin> <out.png> [captures=3]
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [ORIGIN, OUT, N = "3"] = process.argv.slice(2);
const HIDE = `header, #lab-intro, .lab-explore, a[href="#lab-stations"], .lab-station-icon, .lab-station > h2, .lab-station > ul,
  .lab-compact-header, [data-lab-dock] { visibility: hidden !important; }`;

const shots = [];
for (let i = 0; i < Number(N); i++) {
  const p = await launch({ width: 1672, height: 941, reducedMotion: true });
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url: ORIGIN + "/" });
  await l;
  await p.eval("document.fonts.ready.then(() => true)");
  await p.eval(`Promise.all([...document.images].map((i) => i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; })))`);
  await sleep(2500);
  await p.eval(`(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(HIDE)}; document.head.append(s); return 1; })()`);
  // Park the pointer outside the scene so no hover state is captured.
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1671, y: 940 });
  await sleep(800);
  const loading = await p.eval(`[...document.images].filter((i) => !i.complete || !i.naturalWidth).length`);
  const shot = Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64");
  shots.push({ shot, loading });
  console.log(`capture ${i + 1}: ${shot.length} bytes, images not loaded: ${loading}`);
  await p.close();
}
// Keep the capture identical to the most others (byte equality is enough: PNG encoding is deterministic here).
const key = (b) => b.toString("base64");
const counts = new Map();
for (const s of shots) counts.set(key(s.shot), (counts.get(key(s.shot)) ?? 0) + 1);
const [best, agree] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
writeFileSync(OUT, Buffer.from(best, "base64"));
console.log(`kept a capture ${agree} of ${shots.length} agree on; images not loaded in any capture: ${shots.some((s) => s.loading) ? "YES" : "none"}`);
process.exit(0);
