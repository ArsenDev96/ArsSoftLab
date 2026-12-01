// M1.4W: a passive recorder for human finger taps on the phone (same setup as mw-tap.mjs). Nothing is injected: the
// person taps the dock; this records, until <count> clicks or <seconds> have passed:
//   page     per click: pointerdown and pointerup timestamps (the finger's hold), Event Timing (click: input delay,
//            handlers, duration to next paint), the first DOM mutation after it, and the station view's cross-fade
//            (opacity transitionstart / transitionend); a performance.mark inside each click to find it in the trace
//   trace    light Chrome tracing (benchmark, input, blink.user_timing): the GESTURE_TAP's EventLatency, whose start is
//            the touch's hardware timestamp, so GenerationToBrowserMain includes Android's own input pipeline; and the
//            GESTURE_SHOW_PRESS frame (the :active press state) of the same tap
//   node mw-finger.mjs <out.json> [count] [seconds]
import { writeFileSync } from "node:fs";
import { connect, sleep } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT, COUNT = "30", SECONDS = "240"] = process.argv.slice(2);
const ver = await (await fetch("http://127.0.0.1:9222/json/version")).json();
const bws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((ok, err) => { bws.onopen = ok; bws.onerror = err; });
let bid = 0; const bpending = new Map(); let buf = []; let done = null;
bws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && bpending.has(m.id)) { const p = bpending.get(m.id); bpending.delete(m.id); m.error ? p.err(new Error(m.error.message)) : p.ok(m.result); } else if (m.method === "Tracing.dataCollected") buf.push(...m.params.value); else if (m.method === "Tracing.tracingComplete") done?.(); };
const bsend = (method, params = {}) => new Promise((ok, err) => { const i = ++bid; bpending.set(i, { ok, err }); bws.send(JSON.stringify({ id: i, method, params })); });

// Finger taps go to whichever tab is in front. M1.4W's first session lost its taps to a second tab open on the same
// server, so refuse to record while any other tab is on port 3110 (close it first, or set MW_FORCE=1).
const pages = (await (await fetch("http://127.0.0.1:9222/json/list")).json()).filter((t) => t.type === "page");
const lab = pages.filter((t) => /:3110\//.test(t.url));
if (lab.length !== 1 && !process.env.MW_FORCE) { console.error(`${lab.length} tabs are on port 3110; leave exactly one (the localhost tab) open, then retry.`); process.exit(2); }
const page = await connect();
await page.eval(`(() => {
  const R = (window.__mwF = { clicks: [], entries: [] }); let down = null, up = null;
  document.addEventListener("pointerdown", (e) => { down = { t: e.timeStamp, type: e.pointerType }; }, { capture: true, passive: true });
  document.addEventListener("pointerup", (e) => { up = e.timeStamp; }, { capture: true, passive: true });
  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("[data-dock-station], .lab-compact-menu-button, .lab-station-info > button, .lab-hero-project");
    const n = R.clicks.length + 1; performance.mark("mw-f-" + n);
    const c = { n, target: t ? (t.getAttribute("data-dock-station") ?? t.className.split(" ")[0]) : "other", clickTs: e.timeStamp, procStart: performance.now(), down: down?.t ?? null, pointerType: down?.type ?? null, up, mutation: null, fadeStart: null, fadeEnd: null };
    R.clicks.push(c); down = null; up = null;
    const mo = new MutationObserver(() => { if (c.mutation == null) c.mutation = performance.now(); mo.disconnect(); });
    mo.observe(document.body, { attributes: true, childList: true, subtree: true });
  }, true);
  const fade = (e) => { const c = R.clicks.at(-1); if (!c || e.propertyName !== "opacity" || !e.target.classList?.contains("lab-mv-view")) return; if (e.type === "transitionstart" && c.fadeStart == null) c.fadeStart = performance.now(); if (e.type === "transitionend" && c.fadeEnd == null) c.fadeEnd = performance.now(); };
  document.addEventListener("transitionstart", fade, true); document.addEventListener("transitionend", fade, true);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "click" || e.name === "pointerdown" || e.name === "pointerup") R.entries.push({ name: e.name, start: e.startTime, procStart: e.processingStart, procEnd: e.processingEnd, duration: e.duration, id: e.interactionId }); }).observe({ type: "event", durationThreshold: 16 });
  return 1;
})()`);
await bsend("Tracing.start", { traceConfig: { includedCategories: ["benchmark", "input", "blink.user_timing"], excludedCategories: ["*"], recordMode: "recordContinuously" }, transferMode: "ReportEvents" });
console.log(`recording: tap the dock now (until ${COUNT} clicks or ${SECONDS} s)`);
const t0 = Date.now(); let last = -1;
while (Date.now() - t0 < Number(SECONDS) * 1000) {
  const k = await page.eval("window.__mwF.clicks.length");
  if (k !== last) { console.log(`clicks: ${k}`); last = k; }
  if (k >= Number(COUNT)) break;
  await sleep(1000);
}
await sleep(1500);
const R = await page.eval("window.__mwF");
const fin = new Promise((r) => { done = r; }); await bsend("Tracing.end"); await fin;

// Trace: EventLatency slices with stage durations (as in mw-tap.mjs).
const groups = new Map();
for (const e of buf) { if (e.ph !== "b" && e.ph !== "e") continue; const k = `${e.pid}:${JSON.stringify(e.id2 ?? e.id)}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(e); }
const lat = [];
for (const g of groups.values()) {
  g.sort((a, b) => a.ts - b.ts);
  g.forEach((b, i) => {
    if (b.ph !== "b" || b.name !== "EventLatency") return;
    const end = g.slice(i + 1).find((x) => x.ph === "e" && x.name === "EventLatency"); if (!end) return;
    const st = {};
    for (let j = i + 1; j < g.length && g[j].ts <= end.ts; j++) { const s = g[j]; if (s.ph !== "b") continue; const se = g.slice(j + 1).find((x) => x.ph === "e" && x.name === s.name); if (se) st[s.name] = +((se.ts - s.ts) / 1000).toFixed(1); }
    lat.push({ type: b.args?.event_latency?.event_type, b: b.ts / 1000, e: end.ts / 1000, total: +((end.ts - b.ts) / 1000).toFixed(1), st });
  });
}
const marks = new Map(buf.filter((e) => /^mw-f-\d+$/.test(e.name)).map((e) => [e.name, e.ts / 1000]));
const sum = (o, ks) => +ks.reduce((s, k) => s + (o[k] ?? 0), 0).toFixed(1);
const rows = R.clicks.map((c) => {
  const click = R.entries.filter((e) => e.name === "click" && Math.abs(e.start - c.clickTs) < 2).sort((a, b) => b.duration - a.duration)[0];
  const m = marks.get(`mw-f-${c.n}`);
  const g = m != null ? lat.filter((l) => l.type === "GESTURE_TAP" && l.b <= m && l.e >= m).sort((a, b) => b.b - a.b)[0] : null;
  const sp = g ? lat.find((l) => l.type === "GESTURE_SHOW_PRESS" && Math.abs(l.b - g.b) < 400 && l.b <= g.b) : null;
  const press = g ? lat.filter((l) => l.type === "TOUCH_PRESSED" && l.b <= g.b && g.b - l.b < 2000).sort((a, b) => b.b - a.b)[0] : null;
  const rel = (x) => (x == null ? null : +(x - c.clickTs).toFixed(1));
  return {
    n: c.n, target: c.target, pointerType: c.pointerType,
    hold: c.down != null && c.up != null ? +(c.up - c.down).toFixed(1) : null,
    page: click ? { inputDelay: +(click.procStart - click.start).toFixed(1), handlers: +(click.procEnd - click.procStart).toFixed(1), nextPaint: click.duration, commit: rel(c.mutation), fadeStart: rel(c.fadeStart), fadeEnd: rel(c.fadeEnd) } : { note: "no Event Timing click entry (under 16 ms?)" },
    trace: g ? {
      total: g.total,
      generationToBrowserMain: g.st.GenerationToBrowserMain ?? null,
      inputToRenderer: sum(g.st, ["GenerationToBrowserMain", "BrowserMainToRendererCompositor", "RendererCompositorQueueingDelay", "RendererCompositorProcessing", "RendererCompositorToMain"]),
      mainProcessing: g.st.RendererMainProcessing ?? null,
      mainFinishedToCommit: sum(g.st, ["RendererMainFinishedToBeginImplFrame", "RendererMainFinishedToSendBeginMainFrame", "BeginImplFrameToSendBeginMainFrame", "SendBeginMainFrameToCommit", "RendererMainFinishedToCommit"]),
      drawToSwapStart: g.st.StartDrawToSwapStart ?? null,
      swapToPresentation: sum(g.st, ["BufferAvailableToBufferReady", "BufferReadyToLatch", "LatchToSwapEnd", "SwapEndToPresentationCompositorFrame"]),
      touchDownToTapPresented: press ? +(g.e - press.b).toFixed(1) : null,
      showPressPresentedAfterDown: sp && press ? +(sp.e - press.b).toFixed(1) : null,
      stages: g.st,
    } : null,
  };
});
const med = (xs) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!v.length) return null; const i = v.length / 2; return +(v.length % 2 ? v[Math.floor(i)] : (v[i - 1] + v[i]) / 2).toFixed(1); };
const span = (xs) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); return v.length ? [v[0], v.at(-1)] : null; };
const keys = ["hold"].map((k) => [k, (r) => r[k]]).concat(["inputDelay", "handlers", "nextPaint", "commit", "fadeStart", "fadeEnd"].map((k) => [k, (r) => r.page?.[k]]), ["total", "generationToBrowserMain", "inputToRenderer", "mainProcessing", "mainFinishedToCommit", "drawToSwapStart", "swapToPresentation", "touchDownToTapPresented", "showPressPresentedAfterDown"].map((k) => [`trace.${k}`, (r) => r.trace?.[k]]));
const station = rows.filter((r) => /^(engineering|educational|playground|creative|experience)$/.test(r.target));
const summary = Object.fromEntries(keys.map(([k, f]) => [k, { median: med(station.map(f)), range: span(station.map(f)), n: station.map(f).filter((x) => typeof x === "number").length }]));
writeFileSync(OUT, JSON.stringify({ method: "passive recording of human finger taps; see header of mw-finger.mjs", clicks: rows.length, dockClicks: station.length, summaryDock: summary, rows }, null, 1) + "\n");
console.log(JSON.stringify(summary));
page.close(); bws.close();
process.exit(0);
