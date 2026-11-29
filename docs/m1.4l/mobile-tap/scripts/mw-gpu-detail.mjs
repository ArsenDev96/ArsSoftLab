// M1.4W: what runs inside a selection's first-frame GPU draw (EventLatency StartDrawToSwapStart), on the phone.
// Same setup as mw-tap.mjs. A heavier trace (benchmark, input, blink.user_timing, viz, gpu, cc) over a few taps per
// condition; its timings are inflated by the tracing itself, so only the composition of the draw window is used, not
// its length. For each tap: the GESTURE_TAP's StartDrawToSwapStart window, the trace slices (complete events) in the
// GPU process that overlap it, totalled by thread and by name (top entries), and the renderer's raster tasks between
// the click's main-thread end and the frame's submission.
//   node mw-gpu-detail.mjs <out.json> [trace-dir]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT, TRACE_DIR] = process.argv.slice(2);
if (TRACE_DIR) mkdirSync(TRACE_DIR, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const LAB = PROTO + "/lab-v2";
const CATS = ["benchmark", "input", "blink.user_timing", "viz", "gpu", "cc"];

const ver = await (await fetch("http://127.0.0.1:9222/json/version")).json();
const bws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((ok, err) => { bws.onopen = ok; bws.onerror = err; });
let bid = 0; const bpending = new Map(); let buf = []; let done = null;
bws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && bpending.has(m.id)) { const p = bpending.get(m.id); bpending.delete(m.id); m.error ? p.err(new Error(m.error.message)) : p.ok(m.result); } else if (m.method === "Tracing.dataCollected") buf.push(...m.params.value); else if (m.method === "Tracing.tracingComplete") done?.(); };
const bsend = (method, params = {}) => new Promise((ok, err) => { const i = ++bid; bpending.set(i, { ok, err }); bws.send(JSON.stringify({ id: i, method, params })); });

const page = await connect();
await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
const dockSel = (id) => `[data-dock-station="${id}"]`;
const tapSel = async (sel, wait = 1500) => { await tap(page, await centerOf(page, sel)); await sleep(wait); };

/** Async b/e pairs of `name` with their children's absolute begin/end, grouped by pid + id. */
function asyncSlices(events, name) {
  const groups = new Map();
  for (const e of events) { if (e.ph !== "b" && e.ph !== "e") continue; const k = `${e.pid}:${JSON.stringify(e.id2 ?? e.id)}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(e); }
  const out = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.ts - b.ts);
    g.forEach((b, i) => {
      if (b.ph !== "b" || b.name !== name) return;
      const end = g.slice(i + 1).find((x) => x.ph === "e" && x.name === name); if (!end) return;
      const kids = {};
      for (let j = i + 1; j < g.length && g[j].ts <= end.ts; j++) { const s = g[j]; if (s.ph !== "b") continue; const se = g.slice(j + 1).find((x) => x.ph === "e" && x.name === s.name); if (se) kids[s.name] = { b: s.ts, e: se.ts }; }
      out.push({ b: b.ts, e: end.ts, pid: b.pid, args: b.args, kids });
    });
  }
  return out;
}

function analyse(events, labels) {
  const threads = new Map(events.filter((e) => e.ph === "M" && e.name === "thread_name").map((e) => [`${e.pid}:${e.tid}`, e.args.name]));
  const procs = new Map(events.filter((e) => e.ph === "M" && e.name === "process_name").map((e) => [e.pid, e.args.name]));
  const gpuPid = [...procs].find(([, n]) => /gpu/i.test(n))?.[0];
  const marks = events.filter((e) => /^mw-d-/.test(e.name)).map((e) => ({ name: e.name, ts: e.ts })).sort((a, b) => a.ts - b.ts);
  const taps = asyncSlices(events, "EventLatency").filter((l) => l.args?.event_latency?.event_type === "GESTURE_TAP").sort((a, b) => a.b - b.b);
  const X = events.filter((e) => e.ph === "X" && e.dur > 0);
  return labels.map((label) => {
    const m = marks.find((x) => x.name === label); if (!m) return { label, note: "no mark" };
    const g = taps.find((t) => t.b >= m.ts - 5000); if (!g) return { label, note: "no GESTURE_TAP" };
    const draw = g.kids.StartDrawToSwapStart; const main = g.kids.RendererMainProcessing; const submit = g.kids.EndActivateToSubmitCompositorFrame;
    if (!draw) return { label, note: "no draw stage" };
    const inWin = (e, b, en) => e.ts < en && e.ts + e.dur > b;
    const clip = (e, b, en) => Math.min(e.ts + e.dur, en) - Math.max(e.ts, b);
    const byThread = {}, byName = {};
    for (const e of X) {
      if (e.pid !== gpuPid || !inWin(e, draw.b, draw.e)) continue;
      const th = threads.get(`${e.pid}:${e.tid}`) ?? String(e.tid);
      const d = clip(e, draw.b, draw.e) / 1000;
      // Top-level slices only per thread (depth by containment is not tracked; nested slices inflate parents' totals).
      byName[`${th} | ${e.name}`] = (byName[`${th} | ${e.name}`] ?? 0) + d;
    }
    for (const [k, v] of Object.entries(byName)) { const th = k.split(" | ")[0]; byThread[th] = Math.max(byThread[th] ?? 0, v); }
    const raster = X.filter((e) => e.pid === g.pid && /RasterTask|ImageDecodeTask|TileManager::|DecodeImage/.test(e.name) && main && submit && inWin(e, main.e, submit.e));
    const rasterByName = {}; for (const e of raster) rasterByName[e.name] = (rasterByName[e.name] ?? 0) + e.dur / 1000;
    const top = Object.entries(byName).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => [k, +v.toFixed(1)]);
    return { label, drawMs: +((draw.e - draw.b) / 1000).toFixed(1), total: +((g.e - g.b) / 1000).toFixed(1), gpuTopSlicesInDraw: top, rendererRasterBeforeSubmit: Object.fromEntries(Object.entries(rasterByName).map(([k, v]) => [k, +v.toFixed(1)])) };
  });
}

let n = 0;
async function traced(name, steps) {
  buf = []; await bsend("Tracing.start", { traceConfig: { includedCategories: CATS, excludedCategories: ["*"], recordMode: "recordContinuously" }, transferMode: "ReportEvents" }); await sleep(300);
  const labels = [];
  for (const s of steps) { const label = `mw-d-${++n}`; if (s.before) await s.before(); await page.eval(`performance.mark(${JSON.stringify(label)}), 1`); await tapSel(s.sel, 1500); labels.push(label); if (s.after) await s.after(); }
  const fin = new Promise((r) => { done = r; }); await bsend("Tracing.end"); await fin;
  if (TRACE_DIR) writeFileSync(join(TRACE_DIR, `${name}.json`), JSON.stringify({ traceEvents: buf }));
  const rows = analyse(buf, labels); console.log(name, JSON.stringify(rows.map((r) => [r.drawMs, r.total])));
  return rows;
}

const out = { method: "see header of mw-gpu-detail.mjs", conditions: {} };
await go(page, LAB); await sleep(4000);
for (const id of STATIONS) { await tapSel(dockSel(id), 1200); await tapSel(dockSel(id), 1200); }
const station = STATIONS.map((id) => ({ sel: dockSel(id), after: () => tapSel(dockSel(id), 2000) }));
out.conditions.labToStation = await traced("labToStation", station);
await page.eval(`(() => { const s = document.createElement("style"); s.id = "mw-exp"; s.textContent = "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important;box-shadow:none!important;text-shadow:none!important}"; document.head.append(s); return 1; })()`);
out.conditions.noEffects = await traced("noEffects", station);
await page.eval(`document.getElementById("mw-exp").remove(), 1`);
await page.send("Network.setCacheDisabled", { cacheDisabled: true });
out.conditions.reloadUncached = await traced("reloadUncached", STATIONS.slice(0, 3).map((id) => ({ before: async () => { await go(page, LAB); await sleep(3500); }, sel: dockSel(id) })));
await page.send("Network.setCacheDisabled", { cacheDisabled: false });
await go(page, LAB); await sleep(3500);
page.close(); bws.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
