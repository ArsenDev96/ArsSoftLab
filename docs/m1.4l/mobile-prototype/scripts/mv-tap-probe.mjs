// M1.4V §10: two diagnostic probes of tap-to-next-paint on the phone, prototype build (see mv-device.mjs for setup).
//   node mv-tap-probe.mjs <out.json>
//   floor      a tap on the hero's eyebrow, with a test listener (added by this script, not in the app) that only
//              changes one 12 x 12 px element's colour: the device's input-to-paint floor for a trivial change
//   selection  the five dock selections as in mv-tap.mjs, twice each: as built, then with a test stylesheet (added by
//              this script) that turns off backdrop-filter on the dock, sheet and menu
// Event Timing (click) per tap: input delay, handlers, and the rest to the next paint. DevTools touch: not a finger.
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [OUT] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const p = await connect();
await go(p, PROTO + "/lab-v2");
await sleep(4000);

const ARM = `(() => { const r = (window.__probe = { t0: performance.now(), ev: [] }); const o = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime >= r.t0 && e.name === "click") r.ev.push({ input: e.processingStart - e.startTime, handlers: e.processingEnd - e.processingStart, rest: e.startTime + e.duration - e.processingEnd, total: e.duration }); }); o.observe({ type: "event", durationThreshold: 16 }); window.__probeStop = () => { o.disconnect(); return r.ev; }; return 1; })()`;
const one = async (c) => { await p.eval(ARM); await tap(p, c); await sleep(1200); const ev = await p.eval("window.__probeStop()"); return ev.sort((a, b) => b.total - a.total)[0] ?? { total: "<16" }; };
const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.round(v) : v]));
const med = (xs, k) => { const v = xs.map((x) => x[k]).filter((x) => typeof x === "number").sort((a, b) => a - b); return v.length ? Math.round(v[Math.floor(v.length / 2)]) : null; };
const summary = (xs) => ({ n: xs.length, under16: xs.filter((x) => x.total === "<16").length, total: med(xs, "total"), input: med(xs, "input"), handlers: med(xs, "handlers"), rest: med(xs, "rest") });

// Floor: a trivial change.
await p.eval(`(() => { const d = document.createElement("div"); d.id = "m14v-probe"; d.style.cssText = "position:fixed;left:4px;top:120px;width:12px;height:12px;background:#333;z-index:99"; document.body.append(d); const t = document.querySelector("#lab-intro > p"); t.style.pointerEvents = "auto"; t.addEventListener("click", () => { d.style.background = d.style.background === "rgb(255, 0, 0)" ? "#333" : "rgb(255, 0, 0)"; }); return 1; })()`);
const eyebrow = await centerOf(p, "#lab-intro > p");
const floor = [];
for (let i = 0; i < 10; i++) { floor.push(round(await one(eyebrow))); await sleep(600); }

async function selections() {
  const xs = [];
  for (let r = 0; r < 2; r++) for (const id of STATIONS) {
    const c = await centerOf(p, `[data-dock-station="${id}"]`);
    xs.push({ station: id, ...round(await one(c)) });
    await tap(p, c);
    await sleep(2000);
  }
  return xs;
}
const asBuilt = await selections();
await p.eval(`(() => { const s = document.createElement("style"); s.id = "m14v-no-blur"; s.textContent = ".lab-dock-list,.lab-station-info,.lab-compact-menu{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"; document.head.append(s); return 1; })()`);
await sleep(1000);
const noBlur = await selections();
p.close();

const out = { method: "DevTools touch; Event Timing (click) in the page; test-only listener and stylesheet added by this script", floor: { summary: summary(floor), taps: floor }, selectionAsBuilt: { summary: summary(asBuilt), taps: asBuilt }, selectionWithoutBackdropBlur: { summary: summary(noBlur), taps: noBlur } };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("floor", JSON.stringify(out.floor.summary));
console.log("selection as built", JSON.stringify(out.selectionAsBuilt.summary));
console.log("selection without backdrop blur", JSON.stringify(out.selectionWithoutBackdropBlur.summary));
process.exit(0);
