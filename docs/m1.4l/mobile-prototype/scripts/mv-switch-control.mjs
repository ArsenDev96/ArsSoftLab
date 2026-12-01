// M1.4V (refinement): a control for frame pacing on the phone (see mv-device.mjs for setup). 3 s windows, as mv-phone.mjs.
//   node mv-switch-control.mjs <out.json>
// Direct station-to-station switches among the four unchanged stations, then the benchmark's path (lab -> station ->
// lab), and Experience in both, twice each. DevTools touch on the dock: automation, not a finger.
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";
const [OUT] = process.argv.slice(2);
const p = await connect();
await go(p, PROTO + "/lab-v2");
await sleep(3000);
await p.eval(`(() => { window.__loaf = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__loaf.push(e.duration); }).observe({ type: "long-animation-frame" }); return 1; })()`);
const FR0 = `(() => { const f = (window.__f = { t: [], on: true }); window.__l0 = window.__loaf.length; const loop = (ts) => { if (!f.on) return; f.t.push(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return 1; })()`;
const FR1 = `(() => { const f = window.__f; f.on = false; const t = f.t, d = t.slice(1).map((v, i) => v - t[i]); const span = t[t.length - 1] - t[0]; const l = window.__loaf.slice(window.__l0); return { fps: +(((t.length - 1) / span) * 1000).toFixed(1), maxFrame: +Math.max(...d).toFixed(1), over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, longestLoaf: l.length ? Math.round(Math.max(...l)) : 0, anims: document.getAnimations().filter((a) => a.playState === "running").length }; })()`;
const rows = [];
const step = async (kind, from, to) => { await p.eval(FR0); await tap(p, await centerOf(p, `[data-dock-station="${to}"]`)); await sleep(3000); const r = { kind, from, to, ...(await p.eval(FR1)) }; rows.push(r); console.log(`${kind.padEnd(8)} ${String(from).padEnd(12)} -> ${to.padEnd(12)} fps ${r.fps} max ${r.maxFrame} >50 ${r.over50} >100 ${r.over100} LoAF ${r.longestLoaf} anims ${r.anims}`); };
for (let round = 0; round < 2; round++) {
  // direct switches, four unchanged stations, then into and out of Experience
  let cur = null;
  for (const to of ["engineering", "educational", "creative", "playground", "experience", "engineering"]) { await step("switch", cur ?? "lab", to); cur = to; }
  await tap(p, await centerOf(p, `[data-dock-station="${cur}"]`)); await sleep(2500);
  // the benchmark's path
  for (const id of ["engineering", "playground", "experience"]) { await step("from-lab", "lab", id); await tap(p, await centerOf(p, `[data-dock-station="${id}"]`)); await sleep(2500); }
}
p.close();
writeFileSync(OUT, JSON.stringify({ method: "3 s windows; rAF and LoAF in the page; DevTools touch", rows }, null, 1) + "\n");
process.exit(0);
