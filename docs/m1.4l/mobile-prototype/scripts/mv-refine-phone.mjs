// M1.4V (refinement): focused checks of the refined Experience framing in Chrome on the connected Android phone
// (see mv-device.mjs for setup). Not the full benchmark (mv-phone.mjs).
//   node mv-refine-phone.mjs <out.json> <shots-dir> [window-ms, default 1500; mv-phone.mjs uses 3000]
// Each station change is a DevTools touch on the dock (automation, not a finger). Per change, for the window (1.5 s by default): rAF frame
// cadence, long animation frames, then the running animations and canvases at the window's end, and the station box
// against the sheet. Console errors and exceptions for the whole run. Screenshots are clipped to the visual viewport
// (the page's own 360 x 691), plus one default capture of the resting lab (Chrome on Android pads that one to the
// large viewport, 747 CSS px: see results/viewport-band.json).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [OUT, SHOTS, WINDOW = "1500"] = process.argv.slice(2);
mkdirSync(SHOTS, { recursive: true });
const p = await connect();
await p.send("Log.enable");
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(m.params.entry.text);
});
await go(p, PROTO + "/lab-v2");
await sleep(3000);
await p.eval(`(() => { window.__loaf = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__loaf.push(e.duration); }).observe({ type: "long-animation-frame" }); return 1; })()`);

const vv = (await p.send("Page.getLayoutMetrics")).cssVisualViewport;
const shot = async (name, clip = true) => {
  const r = await p.send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { x: 0, y: 0, width: vv.clientWidth, height: vv.clientHeight, scale: 1 } } : {}) });
  writeFileSync(join(SHOTS, name), Buffer.from(r.data, "base64"));
};
const STATE = `(() => { const v = [...document.querySelectorAll(".lab-mv-view")].at(-1); const b = v.querySelector(".lab-mv-box")?.getBoundingClientRect(); const s = document.querySelector(".lab-station-info[data-open]"); const h = document.getElementById("lab-intro").getBoundingClientRect(); const sheetTop = s ? Math.round(h.bottom - s.offsetHeight) : null; const dock = document.querySelector("[data-lab-dock]").getBoundingClientRect(); return { url: location.search, view: v.dataset.mvStation, views: document.querySelectorAll(".lab-mv-view").length, box: b ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null, sheet: s ? [sheetTop, Math.round(s.getBoundingClientRect().bottom)] : null, dock: [Math.round(dock.top), Math.round(dock.bottom)], boxAboveSheet: b && sheetTop != null ? b.bottom <= sheetTop + 4 && b.top >= 0 && b.left >= -4 && b.right <= innerWidth + 4 : null, anims: document.getAnimations().filter((a) => a.playState === "running").length, canvases: document.querySelectorAll("canvas").length, cinematic: !!document.querySelector(".lab-camera") }; })()`;
const FR0 = `(() => { const f = (window.__f = { t: [], on: true }); window.__l0 = window.__loaf.length; const loop = (ts) => { if (!f.on) return; f.t.push(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return 1; })()`;
const FR1 = `(() => { const f = window.__f; f.on = false; const t = f.t, d = t.slice(1).map((v, i) => v - t[i]); const span = t[t.length - 1] - t[0]; const l = window.__loaf.slice(window.__l0); return { fps: +(((t.length - 1) / span) * 1000).toFixed(1), maxFrame: +Math.max(...d).toFixed(1), over100: d.filter((x) => x > 100).length, longFrames: l.length, longestLoaf: l.length ? Math.round(Math.max(...l)) : 0 }; })()`;

const out = { method: "DevTools touch on the dock; rAF and LoAF in the page; screenshots clipped to the visual viewport", changes: [] };
await shot("phone-refined-rest.png");
await shot("phone-refined-rest-default-capture.png", false);
const change = async (label, sel) => {
  await p.eval(FR0);
  await tap(p, await centerOf(p, sel));
  await sleep(Number(WINDOW));
  const frames = await p.eval(FR1);
  const state = await p.eval(STATE);
  out.changes.push({ label, frames, state });
  console.log(label.padEnd(30), JSON.stringify(frames), JSON.stringify(state));
};
for (const round of [1, 2]) {
  await change(`experience (${round})`, `[data-dock-station="experience"]`);
  if (round === 1) await shot("phone-refined-experience.png");
  await change(`experience + Koreez (${round})`, ".lab-station-info[data-open] .lab-hero-project");
  if (round === 1) await shot("phone-refined-experience-koreez.png");
  await change(`playground (${round})`, `[data-dock-station="playground"]`);
  if (round === 1) await shot("phone-reference-playground.png");
  await change(`experience again (${round})`, `[data-dock-station="experience"]`);
  await change(`back to the lab (${round})`, ".lab-station-info[data-open] > button");
}
out.consoleErrors = errors;
p.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("console errors:", errors.length);
process.exit(0);
