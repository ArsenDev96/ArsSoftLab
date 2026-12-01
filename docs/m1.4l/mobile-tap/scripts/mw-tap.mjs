// M1.4W: where the ~200 ms between a tap and the screen's update goes, on the POCO C85 (Chrome on Android, USB).
// Setup as in ../../mobile-prototype/scripts/mv-device.mjs (adb reverse 3110, adb forward 9222, one tab on the build).
//   node mw-tap.mjs <out.json> [trace-dir]
//
// Input: DevTools touch events (touchStart + touchEnd at an element's centre): automated input inside Chrome, not a
// finger. They enter at the browser process, so the Android input pipeline (touch panel, InputDispatcher) is skipped.
//
// Per measured tap, two independent records:
//   trace    Chrome's own tracing over the browser target (categories benchmark, input, blink.user_timing only, to keep
//            its overhead low): the EventLatency breakdown of the GESTURE_TAP (the gesture that dispatches `click`),
//            from the event's generation to the frame's presentation, and PipelineReporter for every frame after it.
//            A performance.mark before each measured tap finds its EventLatency in the trace.
//   page     Event Timing (pointerdown, pointerup, click: timestamp, handler start and end, duration to next paint);
//            the first DOM mutation after the click (React's commit); the next requestAnimationFrame; the station
//            view's opacity transitionstart / transitionend (the 220 ms cross-fade); Resource Timing for scene images;
//            running animations 100 ms after the tap; long animation frames.
//
// Conditions: interaction types, and experiments applied only through DevTools (an injected stylesheet, emulated
// media, cache control, injected image preloads). No source file is touched; each experiment is verified in the page
// before its taps count, and removed afterwards. Raw traces stay in [trace-dir] (not committed); only summaries are kept.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT, TRACE_DIR] = process.argv.slice(2);
if (TRACE_DIR) mkdirSync(TRACE_DIR, { recursive: true });
const N = Number(process.env.MW_TRIALS ?? 10);
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const LAB = PROTO + "/lab-v2";

// ---------- browser-target tracing ----------
const ver = await (await fetch("http://127.0.0.1:9222/json/version")).json();
const bws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise((ok, err) => { bws.onopen = ok; bws.onerror = err; });
let bid = 0; const bpending = new Map(); let traceBuf = []; let traceDone = null;
bws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && bpending.has(m.id)) { const p = bpending.get(m.id); bpending.delete(m.id); m.error ? p.err(new Error(m.error.message)) : p.ok(m.result); }
  else if (m.method === "Tracing.dataCollected") traceBuf.push(...m.params.value);
  else if (m.method === "Tracing.tracingComplete") traceDone?.();
};
const bsend = (method, params = {}) => new Promise((ok, err) => { const i = ++bid; bpending.set(i, { ok, err }); bws.send(JSON.stringify({ id: i, method, params })); });
const CATS = ["benchmark", "input", "blink.user_timing"];
const traceStart = async () => { traceBuf = []; await bsend("Tracing.start", { traceConfig: { includedCategories: CATS, excludedCategories: ["*"], recordMode: "recordContinuously" }, transferMode: "ReportEvents" }); await sleep(300); };
const traceEnd = async () => { const done = new Promise((r) => { traceDone = r; }); await bsend("Tracing.end"); await done; return traceBuf; };

/** Async slices (b/e pairs) grouped by pid + id: top-level `name` slices with their stage children. */
function slices(events, topName) {
  const groups = new Map();
  for (const e of events) {
    if (e.ph !== "b" && e.ph !== "e") continue;
    const k = `${e.pid}:${JSON.stringify(e.id2 ?? e.id)}`;
    (groups.get(k) ?? groups.set(k, []).get(k)).push(e);
  }
  const out = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.ts - b.ts);
    for (let i = 0; i < g.length; i++) {
      const b = g[i];
      if (b.ph !== "b" || b.name !== topName) continue;
      const end = g.slice(i + 1).find((x) => x.ph === "e" && x.name === topName);
      if (!end) continue;
      const stages = {};
      for (let j = i + 1; j < g.length && g[j].ts <= end.ts; j++) {
        const s = g[j];
        if (s.ph !== "b" || s.name === topName) continue;
        const se = g.slice(j + 1).find((x) => x.ph === "e" && x.name === s.name && x.ts >= s.ts);
        if (se) stages[s.name] = (stages[s.name] ?? 0) + (se.ts - s.ts) / 1000;
      }
      out.push({ ts: b.ts / 1000, end: end.ts / 1000, total: (end.ts - b.ts) / 1000, args: b.args, stages });
    }
  }
  return out.sort((a, b) => a.ts - b.ts);
}

const sum = (o, ks) => ks.reduce((s, k) => s + (o[k] ?? 0), 0);
/** EventLatency stages, grouped. */
function groupStages(st) {
  return {
    inputToRenderer: sum(st, ["GenerationToBrowserMain", "BrowserMainToRendererCompositor", "RendererCompositorQueueingDelay", "RendererCompositorProcessing", "RendererCompositorToMain"]),
    generationToBrowserMain: st.GenerationToBrowserMain ?? null,
    mainProcessing: st.RendererMainProcessing ?? null,
    mainFinishedToCommit: sum(st, ["RendererMainFinishedToBeginImplFrame", "RendererMainFinishedToSendBeginMainFrame", "BeginImplFrameToSendBeginMainFrame", "SendBeginMainFrameToCommit", "RendererMainFinishedToCommit"]),
    commitToActivation: sum(st, ["Commit", "EndCommitToActivation", "Activation"]),
    activationToSubmit: st.EndActivateToSubmitCompositorFrame ?? null,
    submitToDrawStart: sum(st, ["SubmitToReceiveCompositorFrame", "ReceiveCompositorFrameToStartDraw"]),
    drawToSwapStart: st.StartDrawToSwapStart ?? null,
    swapToPresentation: sum(st, ["SwapStartToBufferAvailable", "BufferAvailableToBufferReady", "BufferReadyToLatch", "LatchToSwapEnd", "SwapEndToPresentationCompositorFrame", "SwapStartToSwapEnd"]),
  };
}

// ---------- page ----------
const page = await connect();
await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
const ARM = (label) => `(() => {
  const r = (window.__mw = { t0: performance.now(), mark: 0, events: [], loaf: [], mutation: null, raf: null, shownAt: null, fadeStart: null, fadeEnd: null, resources: [], runningAt100: null });
  performance.mark(${JSON.stringify(label)}); r.mark = performance.now();
  const mo = new MutationObserver((ms) => { const now = performance.now(); if (r.mutation == null) { r.mutation = now; requestAnimationFrame((ts) => { r.raf = ts; }); } for (const m of ms) if (m.attributeName === "data-shown" && m.target.getAttribute("data-shown") != null && r.shownAt == null) r.shownAt = now; });
  mo.observe(document.body, { attributes: true, childList: true, subtree: true, characterData: true });
  const ts = (e) => { if (e.propertyName === "opacity" && e.target.classList?.contains("lab-mv-view")) { if (e.type === "transitionstart" && r.fadeStart == null) r.fadeStart = performance.now(); if (e.type === "transitionend" && r.fadeEnd == null) r.fadeEnd = performance.now(); } };
  document.addEventListener("transitionstart", ts, true); document.addEventListener("transitionend", ts, true);
  const eo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime >= r.t0) r.events.push({ name: e.name, start: e.startTime, procStart: e.processingStart, procEnd: e.processingEnd, duration: e.duration, id: e.interactionId }); });
  eo.observe({ type: "event", durationThreshold: 16 });
  const lo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime + e.duration >= r.t0) r.loaf.push({ start: e.startTime, duration: e.duration, blocking: e.blockingDuration }); });
  lo.observe({ type: "long-animation-frame" });
  const ro = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name.includes("/scene/")) r.resources.push({ name: new URL(e.name).pathname, start: e.startTime, end: e.responseEnd, transfer: e.transferSize, size: e.decodedBodySize }); });
  ro.observe({ type: "resource" });
  window.__mwStop = () => { mo.disconnect(); eo.disconnect(); lo.disconnect(); ro.disconnect(); document.removeEventListener("transitionstart", ts, true); document.removeEventListener("transitionend", ts, true); return r; };
  return 1;
})()`;
const RUNNING = `window.__mw && (window.__mw.runningAt100 = document.getAnimations().filter((a) => a.playState === "running").length)`;

let seq = 0;
/** One measured tap on `sel`: arm, tap, collect the page record. `undo` restores the state (not measured). */
async function measured(sel, undo) {
  const label = `mw-tap-${++seq}`;
  const c = await centerOf(page, sel);
  await page.eval(ARM(label));
  await tap(page, c);
  await sleep(100); await page.eval(RUNNING).catch(() => {});
  await sleep(1400);
  const raw = await page.eval("window.__mwStop()");
  if (undo) { await page.eval(`performance.mark("mw-undo-${seq}")`); await undo(); }
  return { label, raw };
}

const dockSel = (id) => `[data-dock-station="${id}"]`;
const selected = () => page.eval(`document.querySelector("[data-dock-station][data-selected]")?.getAttribute("data-dock-station") ?? null`);
const tapSel = async (sel, wait = 1500) => { await tap(page, await centerOf(page, sel)); await sleep(wait); };
const toLab = async () => { const s = await selected(); if (s) await tapSel(dockSel(s), 2000); };

/** Page-side record → numbers relative to the click's timestamp (Event Timing's startTime). */
function pageSummary(raw) {
  const click = raw.events.filter((e) => e.name === "click").sort((a, b) => b.duration - a.duration)[0];
  const down = raw.events.find((e) => e.name === "pointerdown");
  const up = raw.events.find((e) => e.name === "pointerup");
  if (!click) return { note: "no click entry" };
  const rel = (x) => (x == null ? null : +(x - click.start).toFixed(1));
  return {
    downToClick: down ? +(click.start - down.start).toFixed(1) : null,
    upToClick: up ? +(click.start - up.start).toFixed(1) : null,
    inputDelay: +(click.procStart - click.start).toFixed(1),
    handlers: +(click.procEnd - click.procStart).toFixed(1),
    commit: rel(raw.mutation),
    nextRaf: rel(raw.raf),
    nextPaint: click.duration,
    viewShown: rel(raw.shownAt),
    fadeStart: rel(raw.fadeStart),
    fadeEnd: rel(raw.fadeEnd),
    runningAt100: raw.runningAt100,
    longFrames: raw.loaf.length,
    resources: raw.resources.map((r) => ({ name: r.name, start: rel(r.start), end: rel(r.end), transfer: r.transfer })),
    markToClick: +(click.start - raw.mark).toFixed(1),
    _clickStart: click.start, _mark: raw.mark,
  };
}

/** Attach the trace's EventLatency (GESTURE_TAP after this tap's mark) and the frames after it. */
function traceSummary(trials, events) {
  const marks = new Map(events.filter((e) => e.cat?.includes("blink.user_timing") && /^mw-(tap|undo)-/.test(e.name) && (e.ph === "R" || e.ph === "I" || e.ph === "n" || e.ph === "b" || e.ph === "i")).map((e) => [e.name, e.ts / 1000]));
  const lat = slices(events, "EventLatency");
  const frames = slices(events, "PipelineReporter");
  for (const t of trials) {
    const m = marks.get(t.label);
    const next = marks.get(t.label.replace("tap", "undo")) ?? Infinity;
    if (m == null) { t.trace = { note: "mark not found" }; continue; }
    const mine = lat.filter((l) => l.ts >= m - 5 && l.ts < next);
    const g = mine.find((l) => l.args?.event_latency?.event_type === "GESTURE_TAP");
    const press = mine.find((l) => l.args?.event_latency?.event_type === "TOUCH_PRESSED");
    const release = mine.find((l) => l.args?.event_latency?.event_type === "TOUCH_RELEASED");
    if (!g) { t.trace = { note: "no GESTURE_TAP", types: mine.map((l) => l.args?.event_latency?.event_type) }; continue; }
    const after = frames.filter((f) => f.end > g.ts && f.end <= g.ts + 600);
    const presented = after.filter((f) => !/DROPPED/.test(JSON.stringify(f.args)));
    t.trace = {
      total: +g.total.toFixed(1),
      releaseToTapGeneration: release ? +(g.ts - release.ts).toFixed(1) : null,
      pressToRelease: press && release ? +(release.ts - press.ts).toFixed(1) : null,
      ...Object.fromEntries(Object.entries(groupStages(g.stages)).map(([k, v]) => [k, v == null ? null : +v.toFixed(1)])),
      stages: Object.fromEntries(Object.entries(g.stages).map(([k, v]) => [k, +v.toFixed(1)])),
      framesIn600ms: after.length,
      droppedIn600ms: after.length - presented.length,
      frameDrawToSwapStart: presented.map((f) => +(f.stages.StartDrawToSwapStart ?? 0).toFixed(1)),
      frameTotals: presented.map((f) => +f.total.toFixed(1)),
      clockOffset: t.page?._mark != null ? +(m - t.page._mark).toFixed(1) : null,
    };
  }
}

const med = (xs) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!v.length) return null; const i = v.length / 2; return +(v.length % 2 ? v[Math.floor(i)] : (v[i - 1] + v[i]) / 2).toFixed(1); };
const pct = (xs, p) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!v.length) return null; return +v[Math.min(v.length - 1, Math.floor(p * (v.length - 1) + 0.5))].toFixed(1); };
function stats(trials) {
  const keysP = ["downToClick", "inputDelay", "handlers", "commit", "nextRaf", "nextPaint", "viewShown", "fadeStart", "fadeEnd", "runningAt100"];
  const keysT = ["total", "releaseToTapGeneration", "inputToRenderer", "generationToBrowserMain", "mainProcessing", "mainFinishedToCommit", "commitToActivation", "activationToSubmit", "submitToDrawStart", "drawToSwapStart", "swapToPresentation", "framesIn600ms", "droppedIn600ms"];
  const row = (get) => { const xs = trials.map(get); return { median: med(xs), p10: pct(xs, 0.1), p90: pct(xs, 0.9), min: pct(xs, 0), max: pct(xs, 1), n: xs.filter((x) => typeof x === "number").length }; };
  return {
    page: Object.fromEntries(keysP.map((k) => [k, row((t) => t.page?.[k])])),
    trace: Object.fromEntries(keysT.map((k) => [k, row((t) => t.trace?.[k])])),
    followingFrameDrawToSwapStart: row((t) => med(t.trace?.frameDrawToSwapStart?.slice(1) ?? [])),
  };
}

const out = { method: "see header of mw-tap.mjs", device: {}, conditions: {} };
async function condition(name, run, { traced = true, verify } = {}) {
  const v = verify ? await verify() : null;
  if (traced) await traceStart();
  const trials = await run();
  let events = [];
  if (traced) { events = await traceEnd(); if (TRACE_DIR) writeFileSync(join(TRACE_DIR, `${name}.json`), JSON.stringify({ traceEvents: events })); }
  for (const t of trials) t.page = pageSummary(t.raw);
  if (traced) traceSummary(trials, events);
  for (const t of trials) delete t.raw;
  out.conditions[name] = { verify: v, stats: stats(trials), trials };
  const s = out.conditions[name].stats;
  console.log(`${name.padEnd(28)} paint ${s.page.nextPaint.median} (p10 ${s.page.nextPaint.p10}, p90 ${s.page.nextPaint.p90}) | trace total ${s.trace.total.median} input ${s.trace.inputToRenderer.median} main ${s.trace.mainProcessing.median} ->commit ${s.trace.mainFinishedToCommit.median} act ${s.trace.commitToActivation.median} draw ${s.trace.drawToSwapStart.median} swap->present ${s.trace.swapToPresentation.median} | fade ${s.page.fadeStart.median}-${s.page.fadeEnd.median}${v ? " | verify " + JSON.stringify(v) : ""}`);
  writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
}

// ---------- procedures ----------
const labToStation = async () => { const xs = []; for (let i = 0; i < N; i++) { await toLab(); const id = STATIONS[i % 5]; xs.push({ station: id, ...(await measured(dockSel(id), () => tapSel(dockSel(id), 2000))) }); } return xs; };
const stationToStation = async () => { await toLab(); await tapSel(dockSel("experience")); const xs = []; for (let i = 0; i < N; i++) { const id = STATIONS[i % 5]; xs.push({ station: id, ...(await measured(dockSel(id), () => sleep(600))) }); } await toLab(); return xs; };
const backToLab = async () => { const xs = []; for (let i = 0; i < N; i++) { await toLab(); const id = STATIONS[i % 5]; await tapSel(dockSel(id)); xs.push({ station: id, ...(await measured(".lab-station-info[data-open] > button", () => sleep(800))) }); } return xs; };
const openProject = async () => { const xs = []; for (let i = 0; i < N; i++) { await toLab(); const id = STATIONS[i % 5]; await tapSel(dockSel(id)); xs.push({ station: id, ...(await measured(".lab-station-info[data-open] .lab-hero-project", () => toLab())) }); } return xs; };
const switchProject = async () => {
  const multi = [];
  for (const id of STATIONS) { await toLab(); await tapSel(dockSel(id)); if ((await page.eval(`document.querySelectorAll(".lab-station-info[data-open] .lab-hero-project").length`)) >= 2) multi.push(id); }
  await toLab();
  const xs = [];
  for (let i = 0; i < N; i++) {
    const id = multi[i % multi.length];
    if ((await selected()) !== id) { await toLab(); await tapSel(dockSel(id)); await tapSel(".lab-station-info[data-open] .lab-hero-project"); }
    // Alternate between the station's first two projects (tagged here, test-only, so the tap finds the right one).
    const k = i % 2 ? 0 : 1;
    await page.eval(`(() => { document.querySelectorAll("[data-mw-proj]").forEach((e) => e.removeAttribute("data-mw-proj")); document.querySelectorAll(".lab-station-info[data-open] .lab-hero-project")[${k}].setAttribute("data-mw-proj", ""); return 1; })()`);
    xs.push({ station: id, project: k + 1, ...(await measured("[data-mw-proj]", () => sleep(600))) });
  }
  await toLab();
  return xs;
};
const openMenu = async () => { await toLab(); const xs = []; for (let i = 0; i < N; i++) xs.push({ ...(await measured(".lab-compact-menu-button", () => tapSel(".lab-compact-menu-button", 1200))) }); return xs; };
const PROBE = `(() => { if (document.getElementById("mw-probe")) return 1; const d = document.createElement("div"); d.id = "mw-probe"; d.style.cssText = "position:fixed;left:4px;top:120px;width:12px;height:12px;background:#333;z-index:99"; document.body.append(d); const t = document.querySelector("#lab-intro > p"); t.id = t.id || "mw-eyebrow"; t.style.pointerEvents = "auto"; t.addEventListener("click", () => { d.style.background = d.style.background === "rgb(255, 0, 0)" ? "#333" : "rgb(255, 0, 0)"; }); return 1; })()`;
const smallControl = async () => { await toLab(); await page.eval(PROBE); const xs = []; for (let i = 0; i < N; i++) xs.push({ ...(await measured("#lab-intro > p", () => sleep(400))) }); return xs; };
const reloadThenStation = (prep) => async () => { const xs = []; for (let i = 0; i < N; i++) { const id = STATIONS[i % 5]; await go(page, LAB); await sleep(3500); if (prep) await prep(id); xs.push({ station: id, ...(await measured(dockSel(id))) }); } await go(page, LAB); await sleep(3000); return xs; };

const style = async (id, css) => page.eval(`(() => { let s = document.getElementById(${JSON.stringify(id)}); if (!s) { s = document.createElement("style"); s.id = ${JSON.stringify(id)}; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return 1; })()`);
const unstyle = (id) => page.eval(`document.getElementById(${JSON.stringify(id)})?.remove(), 1`);
const COUNTS = `(() => { const els = [...document.querySelectorAll("body *")]; const cs = els.map((e) => getComputedStyle(e)); const v = document.querySelector(".lab-mv-view"); return { backdropFilter: cs.filter((c) => c.backdropFilter && c.backdropFilter !== "none").length, filter: cs.filter((c) => c.filter !== "none").length, boxShadow: cs.filter((c) => c.boxShadow !== "none").length, transitions: cs.filter((c) => c.transitionDuration.split(",").some((d) => parseFloat(d) > 0)).length, viewTransition: v ? getComputedStyle(v).transitionDuration : null, sceneVisibility: getComputedStyle(document.querySelector(".lab-mv")).visibility, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches }; })()`;
const counts = () => page.eval(COUNTS);

// ---------- run ----------
out.device = { chrome: ver.Browser, protocol: ver["Protocol-Version"] };
await go(page, LAB); await sleep(4000);
// Warm-up, not measured: every sprite loaded once in this tab.
for (const id of STATIONS) { await tapSel(dockSel(id), 1200); await tapSel(dockSel(id), 1200); }
out.baselineCounts = await counts();
// Which elements carry the effects, with Engineering selected (its sheet open) and at rest.
const INVENTORY = `(() => [...document.querySelectorAll("body *")].map((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const fx = {}; if (c.backdropFilter && c.backdropFilter !== "none") fx.backdropFilter = c.backdropFilter; if (c.filter !== "none") fx.filter = c.filter.slice(0, 60); if (c.boxShadow !== "none") fx.boxShadow = c.boxShadow.slice(0, 60); return Object.keys(fx).length ? { el: e.tagName.toLowerCase() + (e.classList.length ? "." + [...e.classList].slice(0, 2).join(".") : "") + (e.dataset.dockStation ? "[" + e.dataset.dockStation + "]" : ""), box: [r.width, r.height].map(Math.round), visible: c.visibility !== "hidden" && c.display !== "none" && r.width > 0 && r.height > 0 && +c.opacity > 0, ...fx } : null; }).filter(Boolean))()`;
out.effectsAtRest = await page.eval(INVENTORY);
await tapSel(dockSel("engineering"), 1500);
out.effectsEngineeringSelected = await page.eval(INVENTORY);
await tapSel(dockSel("engineering"), 2000);

await condition("labToStation-untraced", labToStation, { traced: false });
await condition("labToStation", labToStation);
await condition("stationToStation", stationToStation);
await condition("backToLab", backToLab);
await condition("openProject", openProject);
await condition("switchProject", switchProject);
await condition("openMenu", openMenu);
await condition("smallControl", smallControl);
await go(page, LAB); await sleep(4000);

const experiment = async (name, apply, remove) => {
  await condition(name, labToStation, { verify: async () => { await apply(); await sleep(500); return counts(); } });
  await remove(); await sleep(500);
  out.conditions[name].afterRemoval = await counts();
};
await experiment("exp-reducedMotion", () => page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }), () => page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] }));
await experiment("exp-noCrossFade", () => style("mw-exp", ".lab-mv-view{transition:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-noTransitions", () => style("mw-exp", "*,*::before,*::after{transition:none!important;animation:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-noBackdropBlur", () => style("mw-exp", "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-noEffects", () => style("mw-exp", "*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;filter:none!important;box-shadow:none!important;text-shadow:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-noFilter", () => style("mw-exp", "*,*::before,*::after{filter:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-noBoxShadow", () => style("mw-exp", "*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}"), () => unstyle("mw-exp"));
await experiment("exp-sceneHidden", () => style("mw-exp", ".lab-mv{visibility:hidden!important}"), () => unstyle("mw-exp"));

await condition("reload-httpCached", reloadThenStation());
await page.send("Network.setCacheDisabled", { cacheDisabled: true });
await condition("reload-uncached", reloadThenStation());
await condition("reload-uncached-preloaded", reloadThenStation(async () => {
  const ok = await page.eval(`Promise.all(${JSON.stringify(STATIONS)}.map((id) => { const i = new Image(); (window.__mwKeep ??= []).push(i); i.src = "/scene/static-lite/on-" + id + ".webp"; return i.decode().then(() => i.complete && i.naturalWidth > 0, () => false); })).then((xs) => xs.every(Boolean))`);
  if (!ok) throw new Error("preload did not complete");
  await sleep(300);
}));
await page.send("Network.setCacheDisabled", { cacheDisabled: false });
await go(page, LAB); await sleep(4000);
for (const id of STATIONS) { await tapSel(dockSel(id), 1200); await tapSel(dockSel(id), 1200); }
await condition("labToStation-end", labToStation);

page.close(); bws.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
