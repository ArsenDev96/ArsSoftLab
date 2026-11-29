// M1.4X: the M1.4W tap measurement (../../mobile-tap/scripts/mw-tap.mjs), as a library for paired experiments.
// The same records per tap: Event Timing in the page, and Chrome's EventLatency (GESTURE_TAP) from a light trace
// (benchmark, input, blink.user_timing) over the browser target. DevTools touch events: automation, not a finger.
// Setup as in ../../mobile-prototype/scripts/mv-device.mjs, with exactly one tab open on the build.
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

export { go, PROTO, sleep };
export const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
export const LAB = PROTO + "/lab-v2";
export const dockSel = (id) => `[data-dock-station="${id}"]`;

export async function open() {
  const ver = await (await fetch("http://127.0.0.1:9222/json/version")).json();
  const pages = (await (await fetch("http://127.0.0.1:9222/json/list")).json()).filter((t) => t.type === "page");
  if (pages.length !== 1) throw new Error(`${pages.length} tabs open; leave exactly one (the lab on localhost:3110)`);
  const bws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((ok, err) => { bws.onopen = ok; bws.onerror = err; });
  let bid = 0; const pending = new Map(); let buf = []; let done = null;
  bws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.err(new Error(m.error.message)) : p.ok(m.result); } else if (m.method === "Tracing.dataCollected") buf.push(...m.params.value); else if (m.method === "Tracing.tracingComplete") done?.(); };
  const bsend = (method, params = {}) => new Promise((ok, err) => { const i = ++bid; pending.set(i, { ok, err }); bws.send(JSON.stringify({ id: i, method, params })); });
  const page = await connect();
  await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  return {
    ver, page,
    async traceStart() { buf = []; await bsend("Tracing.start", { traceConfig: { includedCategories: ["benchmark", "input", "blink.user_timing"], excludedCategories: ["*"], recordMode: "recordContinuously" }, transferMode: "ReportEvents" }); await sleep(300); },
    async traceEnd() { const fin = new Promise((r) => { done = r; }); await bsend("Tracing.end"); await fin; return buf; },
    close() { page.close(); bws.close(); },
  };
}

function slices(events, topName) {
  const groups = new Map();
  for (const e of events) { if (e.ph !== "b" && e.ph !== "e") continue; const k = `${e.pid}:${JSON.stringify(e.id2 ?? e.id)}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(e); }
  const out = [];
  for (const g of groups.values()) {
    g.sort((a, b) => a.ts - b.ts);
    for (let i = 0; i < g.length; i++) {
      const b = g[i]; if (b.ph !== "b" || b.name !== topName) continue;
      const end = g.slice(i + 1).find((x) => x.ph === "e" && x.name === topName); if (!end) continue;
      const st = {};
      for (let j = i + 1; j < g.length && g[j].ts <= end.ts; j++) { const s = g[j]; if (s.ph !== "b" || s.name === topName) continue; const se = g.slice(j + 1).find((x) => x.ph === "e" && x.name === s.name && x.ts >= s.ts); if (se) st[s.name] = (st[s.name] ?? 0) + (se.ts - s.ts) / 1000; }
      out.push({ ts: b.ts / 1000, total: (end.ts - b.ts) / 1000, type: b.args?.event_latency?.event_type, st });
    }
  }
  return out.sort((a, b) => a.ts - b.ts);
}
const sum = (o, ks) => ks.reduce((s, k) => s + (o[k] ?? 0), 0);
const groupStages = (st) => ({
  input: sum(st, ["GenerationToBrowserMain", "BrowserMainToRendererCompositor", "RendererCompositorQueueingDelay", "RendererCompositorProcessing", "RendererCompositorToMain"]),
  main: st.RendererMainProcessing ?? null,
  toCommit: sum(st, ["RendererMainFinishedToBeginImplFrame", "RendererMainFinishedToSendBeginMainFrame", "BeginImplFrameToSendBeginMainFrame", "SendBeginMainFrameToCommit", "RendererMainFinishedToCommit"]),
  commitToSubmit: sum(st, ["Commit", "EndCommitToActivation", "Activation", "EndActivateToSubmitCompositorFrame"]),
  submitToDraw: sum(st, ["SubmitToReceiveCompositorFrame", "ReceiveCompositorFrameToStartDraw"]),
  gpuDraw: st.StartDrawToSwapStart ?? null,
  presentation: sum(st, ["BufferAvailableToBufferReady", "BufferReadyToLatch", "LatchToSwapEnd", "SwapEndToPresentationCompositorFrame"]),
});

const ARM = (label) => `(() => {
  const r = (window.__mx = { t0: performance.now(), events: [], loaf: 0, fadeEnd: null });
  performance.mark(${JSON.stringify(label)});
  const te = (e) => { if (e.propertyName === "opacity" && e.target.classList?.contains("lab-mv-view") && r.fadeEnd == null) r.fadeEnd = performance.now(); };
  document.addEventListener("transitionend", te, true);
  const eo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime >= r.t0) r.events.push({ name: e.name, start: e.startTime, procStart: e.processingStart, procEnd: e.processingEnd, duration: e.duration }); });
  eo.observe({ type: "event", durationThreshold: 16 });
  const lo = new PerformanceObserver((l) => { r.loaf += l.getEntries().length; }); lo.observe({ type: "long-animation-frame" });
  // MX_FRAMES: requestAnimationFrame intervals for 700 ms after arming (the transition's smoothness). A rAF loop can
  // itself change frame scheduling, so it runs only in its own blocks, never with the latency comparisons.
  if (${!!process.env.MX_FRAMES}) { r.frames = []; let last = null; const f = (ts) => { if (last != null) r.frames.push(ts - last); last = ts; if (ts - r.t0 < 700) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  window.__mxStop = () => { eo.disconnect(); lo.disconnect(); document.removeEventListener("transitionend", te, true); return r; };
  return 1;
})()`;

/** A measuring session over one open() handle. */
export function session(h) {
  const { page } = h;
  let seq = 0;
  const tapSel = async (sel, wait = 1500) => { await tap(page, await centerOf(page, sel)); await sleep(wait); };
  const selected = () => page.eval(`document.querySelector("[data-dock-station][data-selected]")?.getAttribute("data-dock-station") ?? null`);
  const toLab = async () => { const s = await selected(); if (s) await tapSel(dockSel(s), 2000); };
  const menuOpen = () => page.eval(`document.querySelector(".lab-compact-menu-button")?.getAttribute("aria-expanded") === "true"`);
  async function measured(sel, undo) {
    const label = `mx-tap-${++seq}`;
    const c = await centerOf(page, sel);
    await page.eval(ARM(label));
    await tap(page, c);
    await sleep(1500);
    const raw = await page.eval("window.__mxStop()");
    if (undo) { await page.eval(`performance.mark("mx-undo-${seq}")`); await undo(); }
    const click = raw.events.filter((e) => e.name === "click").sort((a, b) => b.duration - a.duration)[0];
    const frames = raw.frames ? { maxInterval: +Math.max(...raw.frames).toFixed(1), over20: raw.frames.filter((x) => x > 20).length, over34: raw.frames.filter((x) => x > 34).length, n: raw.frames.length } : undefined;
    return { label, page: click ? { nextPaint: click.duration, inputDelay: +(click.procStart - click.start).toFixed(1), handlers: +(click.procEnd - click.procStart).toFixed(1), fadeEnd: raw.fadeEnd != null ? +(raw.fadeEnd - click.start).toFixed(1) : null, longFrames: raw.loaf, frames } : { note: "no click entry" } };
  }
  /** The interactions (each returns `n` trials). */
  const interactions = {
    labToStation: async (n) => { const xs = []; for (let i = 0; i < n; i++) { await toLab(); const id = STATIONS[i % 5]; xs.push({ station: id, ...(await measured(dockSel(id), () => tapSel(dockSel(id), 2000))) }); } return xs; },
    labToEngineering: async (n) => { const xs = []; for (let i = 0; i < n; i++) { await toLab(); xs.push(await measured(dockSel("engineering"), () => tapSel(dockSel("engineering"), 2000))); } return xs; },
    engineeringToPlayground: async (n) => { const xs = []; for (let i = 0; i < n; i++) { await toLab(); await tapSel(dockSel("engineering")); xs.push(await measured(dockSel("playground"), () => tapSel(dockSel("playground"), 2000))); } return xs; },
    backToLab: async (n) => { const xs = []; for (let i = 0; i < n; i++) { await toLab(); const id = STATIONS[i % 5]; await tapSel(dockSel(id)); xs.push({ station: id, ...(await measured(".lab-station-info[data-open] > button", () => sleep(800))) }); } return xs; },
    headerMenu: async (n) => { await toLab(); const xs = []; for (let i = 0; i < n; i++) { if (await menuOpen()) await tapSel(".lab-compact-menu-button", 1200); xs.push(await measured(".lab-compact-menu-button", () => tapSel(".lab-compact-menu-button", 1200))); } return xs; },
    projectSelect: async (n) => { const xs = []; for (let i = 0; i < n; i++) { await toLab(); const id = STATIONS[i % 5]; await tapSel(dockSel(id)); xs.push({ station: id, ...(await measured(".lab-station-info[data-open] .lab-hero-project", () => toLab())) }); } return xs; },
  };
  async function block(interaction, n) {
    await h.traceStart();
    const trials = await interactions[interaction](n);
    const events = await h.traceEnd();
    const marks = new Map(events.filter((e) => /^mx-(tap|undo)-\d+$/.test(e.name)).map((e) => [e.name, e.ts / 1000]));
    const lat = slices(events, "EventLatency");
    for (const t of trials) {
      const m = marks.get(t.label), next = marks.get(t.label.replace("tap", "undo")) ?? Infinity;
      const g = m == null ? null : lat.find((l) => l.type === "GESTURE_TAP" && l.ts >= m - 5 && l.ts < next);
      t.trace = g ? { total: +g.total.toFixed(1), ...Object.fromEntries(Object.entries(groupStages(g.st)).map(([k, v]) => [k, v == null ? null : +v.toFixed(1)])) } : { note: "no GESTURE_TAP" };
      delete t.label;
    }
    return trials;
  }
  return { block, tapSel, toLab, selected };
}

export const med = (xs) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); if (!v.length) return null; const i = v.length / 2; return +(v.length % 2 ? v[Math.floor(i)] : (v[i - 1] + v[i]) / 2).toFixed(1); };
export function stats(trials) {
  const row = (f) => { const v = trials.map(f).filter((x) => typeof x === "number").sort((a, b) => a - b); return v.length ? { median: med(v), min: v[0], max: v.at(-1), n: v.length } : null; };
  return {
    nextPaint: row((t) => t.page?.nextPaint), traceTotal: row((t) => t.trace?.total), input: row((t) => t.trace?.input), main: row((t) => t.trace?.main),
    toCommit: row((t) => t.trace?.toCommit), commitToSubmit: row((t) => t.trace?.commitToSubmit), submitToDraw: row((t) => t.trace?.submitToDraw),
    gpuDraw: row((t) => t.trace?.gpuDraw), presentation: row((t) => t.trace?.presentation), handlers: row((t) => t.page?.handlers), fadeEnd: row((t) => t.page?.fadeEnd),
    longFrames: trials.reduce((s, t) => s + (t.page?.longFrames ?? 0), 0),
    frameMaxInterval: row((t) => t.page?.frames?.maxInterval), framesOver20: row((t) => t.page?.frames?.over20), framesOver34: row((t) => t.page?.frames?.over34),
  };
}

/** Inject (or clear) the experiment stylesheet; test-only, removed by passing null. */
export const setCss = (page, css) =>
  page.eval(css == null ? `(document.getElementById("mx-exp")?.remove(), 0)` : `(() => { let s = document.getElementById("mx-exp"); if (!s) { s = document.createElement("style"); s.id = "mx-exp"; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return 1; })()`);

/** GPU process and renderer memory (dumpsys meminfo PSS / graphics, MB), as M1.4V's mv-memory.mjs. */
export function memory(adb) {
  const rows = adb("shell", "ps", "-A", "-o", "PID,NAME").split(/\r?\n/).filter((l) => /com\.android\.chrome/.test(l)).map((l) => l.trim().split(/\s+/));
  const gpu = rows.find((r) => /privileged_process/.test(r[1]))?.[0];
  const read = (pid) => { if (!pid) return null; const s = adb("shell", "dumpsys", "meminfo", String(pid)); const pss = +(s.match(/TOTAL PSS:\s+(\d+)/)?.[1] ?? s.match(/TOTAL\s+(\d+)/)?.[1] ?? NaN); const gfx = +(s.match(/Graphics:\s+(\d+)/)?.[1] ?? NaN); return { pss: Math.round(pss / 1024), graphics: Math.round(gfx / 1024) }; };
  return { gpu: read(gpu) };
}
