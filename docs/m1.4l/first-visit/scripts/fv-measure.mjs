// M1.4S.1: Cinematic first-visit scene delivery, per asset. node fv-measure.mjs <base> <trials> <out.json> [nets] [mode]
//   nets: 50-20,12-70 (Mbps-RTTms)
//   mode: baseline (default, no interception)
//         control  every /scene/ request passes through DevTools request interception and is released at once
//         defer    TEST-ONLY emulation of ideal prioritisation: the same interception holds every file not visible at
//                  rest (../results/sets.json, nonRest) until the background has finished downloading. Nothing in the
//                  app changes; it shows the most that ordering the downloads could gain.
// One Chrome with a fresh profile per network, warmed by one unthrottled visit (GPU pipelines, discarded), so trials
// differ only in the network: before each trial the tab goes to another site (new renderer) and the HTTP cache is cleared.
// Per scene request: discovery (Resource Timing startTime), request sent, first byte, end, transfer size, Chrome's
// initial and final fetch priority (DevTools), the image's load event, and its decode() resolution when the gate
// decodes it (HTMLImageElement.prototype.decode is wrapped to record the time; the gate's own calls are unchanged).
// Per trial: FCP, gate style inserted, gate opacity > 0 and = 1, and which scene images had arrived at that moment.
import { writeFileSync, readFileSync } from "node:fs";
import { launch, sleep } from "../../first-paint/scripts/cdp2.mjs";
import { compact } from "./fv-compact.mjs";

const [BASE, TRIALS = "7", OUT, NETS_ARG = "50-20,12-70", MODE = "baseline"] = process.argv.slice(2);
const SETS = JSON.parse(readFileSync(new URL("../results/sets.json", import.meta.url), "utf8"));
const NON_REST = new Set(SETS.nonRest);
const URL_ = BASE + "/lab-v2";
const OTHER = BASE.replace("localhost", "127.0.0.1") + "/favicon.ico";

const INSTR = `(() => {
  const f = (window.__fv = { decode: {}, load: {}, gateStyle: null, gateFirst: null, gateFull: null, atOpen: null });
  const abs = (u) => { try { return new URL(u, location.href).pathname; } catch { return u; } };
  const dec = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = function () { const src = abs(this.currentSrc || this.src); return dec.call(this).then((v) => { if (!(src in f.decode)) f.decode[src] = performance.now(); return v; }); };
  document.addEventListener("load", (e) => { const t = e.target; const u = t && (t.currentSrc || t.src || (t.getAttribute && t.getAttribute("href"))); if (u && /\\/scene\\//.test(u)) { const p = abs(typeof u === "string" ? u : u.baseVal); if (!(p in f.load)) f.load[p] = performance.now(); } }, true);
  const arrived = () => performance.getEntriesByType("resource").filter((r) => r.name.includes("/scene/") && r.responseEnd > 0).map((r) => abs(r.name));
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeName === "STYLE" && /lab-plate-gate\\{opacity:1\\}/.test(n.textContent) && f.gateStyle === null) { f.gateStyle = performance.now(); f.atOpen = { arrived: arrived(), decoded: Object.keys(f.decode) }; } }).observe(document, { childList: true, subtree: true });
  const tick = () => {
    const g = [...document.querySelectorAll(".lab-plate-gate")];
    if (g.length) { const o = Math.max(...g.map((e) => Number(getComputedStyle(e).opacity))); if (o > 0.01 && f.gateFirst === null) f.gateFirst = performance.now(); if (o >= 0.99 && f.gateFull === null) f.gateFull = performance.now(); }
    if (performance.now() < 20000 && f.gateFull === null) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})()`;

const COLLECT = `(() => {
  const abs = (u) => { try { return new URL(u, location.href).pathname; } catch { return u; } };
  const r = (x) => (x == null ? null : Math.round(x));
  const paint = Object.fromEntries(performance.getEntriesByType("paint").map((x) => [x.name, x.startTime]));
  const res = performance.getEntriesByType("resource").filter((e) => e.name.includes("/scene/")).map((e) => ({ url: abs(e.name), start: r(e.startTime), sent: r(e.requestStart), firstByte: r(e.responseStart), end: r(e.responseEnd), bytes: e.transferSize, body: e.encodedBodySize }));
  const all = performance.getEntriesByType("resource").map((e) => ({ url: e.name.replace(location.origin, ""), type: e.initiatorType, start: r(e.startTime), end: r(e.responseEnd), bytes: e.transferSize }));
  const f = window.__fv;
  return { fcp: r(paint["first-contentful-paint"]), gateStyle: r(f.gateStyle), gateFirst: r(f.gateFirst), gateFull: r(f.gateFull), decode: Object.fromEntries(Object.entries(f.decode).map(([k, v]) => [k, r(v)])), load: Object.fromEntries(Object.entries(f.load).map(([k, v]) => [k, r(v)])), atOpen: f.atOpen, res, all };
})()`;

const loadOf = (page) => new Promise((ok) => { const off = page.on((m) => { if (m.method === "Page.loadEventFired") { off(); ok(); } }); });
async function go(page, url) { const l = loadOf(page); await page.send("Page.navigate", { url }); await l; }
const NO_THROTTLE = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
const net = (s) => { const [mbps, rtt] = s.split("-").map(Number); return { offline: false, latency: rtt, downloadThroughput: (mbps * 1e6) / 8, uploadThroughput: (mbps * 1e6) / 8 }; };

const results = [];
for (const nets of NETS_ARG.split(",")) {
  const page = await launch();
  try {
    await page.send("Page.enable"); await page.send("Network.enable"); await page.send("Runtime.enable");
    await go(page, URL_); await sleep(2500); // warm-up, discarded
    for (let i = 0; i < Number(TRIALS); i++) {
      await go(page, OTHER);
      await page.send("Network.clearBrowserCache");
      const prio = new Map(); const errors = [];
      const off = page.on((m) => {
        const p = m.params;
        if (m.method === "Network.requestWillBeSent" && p.request.url.includes("/scene/")) { const k = new URL(p.request.url).pathname; if (!prio.has(k)) prio.set(k, { id: p.requestId, initial: p.request.initialPriority, final: p.request.initialPriority }); }
        if (m.method === "Network.resourceChangedPriority") for (const v of prio.values()) if (v.id === p.requestId) v.final = p.newPriority;
        if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails?.text);
        if (m.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" "));
      });
      // interception (control / defer)
      let held = [], bgId = null, bgDone = false;
      const release = () => { for (const id of held) page.send("Fetch.continueRequest", { requestId: id }).catch(() => {}); held = []; };
      const offF = MODE === "baseline" ? () => {} : page.on((m) => {
        const p = m.params;
        if (m.method === "Network.requestWillBeSent" && new URL(p.request.url).pathname === SETS.background) bgId = p.requestId;
        if (m.method === "Network.loadingFinished" && p.requestId === bgId) { bgDone = true; release(); }
        if (m.method === "Fetch.requestPaused") {
          const path = new URL(p.request.url).pathname;
          if (MODE === "defer" && NON_REST.has(path) && !bgDone) held.push(p.requestId);
          else page.send("Fetch.continueRequest", { requestId: p.requestId }).catch(() => {});
        }
      });
      if (MODE !== "baseline") await page.send("Fetch.enable", { patterns: [{ urlPattern: "*/scene/*", requestStage: "Request" }] });
      await page.send("Network.emulateNetworkConditions", net(nets));
      const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTR });
      await go(page, URL_);
      // until the gate has faded in and no scene request is still open, then a little longer (cap 20 s)
      for (let t = 0; t < 20000; t += 250) { const s = await page.eval(`window.__fv && window.__fv.gateFull !== null && performance.getEntriesByType("resource").filter((e) => e.name.includes("/scene/")).every((e) => e.responseEnd > 0)`).catch(() => false); if (s) break; await sleep(250); }
      await sleep(1500);
      const m = await page.eval(COLLECT);
      await page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      await page.send("Network.emulateNetworkConditions", NO_THROTTLE);
      off(); offF(); release();
      if (MODE !== "baseline") await page.send("Fetch.disable");
      for (const x of m.res) { const p = prio.get(x.url); x.priority = p ? (p.initial === p.final ? p.initial : `${p.initial}->${p.final}`) : null; x.decode = m.decode[x.url] ?? null; x.loadEvent = m.load[x.url] ?? null; }
      delete m.decode; delete m.load;
      results.push(compact({ mode: MODE, net: nets, trial: i, errors, ...m }));
      console.log(nets, i, JSON.stringify({ fcp: m.fcp, gateStyle: m.gateStyle, gateFull: m.gateFull, scene: m.res.length, lastEnd: Math.max(...m.res.map((x) => x.end)) }));
    }
  } finally { await page.close(); }
}
writeFileSync(OUT, JSON.stringify({ route: "/lab-v2", mode: MODE, trials: Number(TRIALS), collectedAt: new Date().toISOString(), results }));
