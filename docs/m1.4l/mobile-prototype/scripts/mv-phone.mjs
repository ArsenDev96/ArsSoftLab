// M1.4V: the prototype against the baseline (cfe3505), measured in Chrome on the connected Android phone, same tab,
// alternating, the method of M1.4U's ms-phone.mjs (see mv-device.mjs for the setup).
//   node mv-phone.mjs <out.json> [shots-dir] [runs]
// Interaction is DevTools touch (Input.dispatchTouchEvent) into the phone's Chrome: automation, not a human touch.
//
//   load         a first visit with this tab's cache disabled: the renderer choice forgotten (cookie), so the server
//                guesses from the request; requests and transferred KB (all, images, scene), FCP, LCP, scene ready
//   memory       dumpsys meminfo of the tab's renderer and the GPU process: total PSS and graphics, after load and after
//                the five stations
//   CPU          /proc/<pid>/stat of the renderer, GPU and browser processes per window, % of one core
//   frames       requestAnimationFrame timestamps per window (the probe itself requests frames, so idle reads ~60)
//   long frames  Long Animation Frames (count, longest, blocking time)
//   animations   running animations and canvases at 400 ms, after 3 s and in the steady state
//   station      the prototype: the station box's on-screen rectangle against the viewport and the sheet's top
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adb, BASE, centerOf, connect, forgetLayout, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [OUT, SHOTS, RUNS = "2"] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const MODES = {
  "baseline-cinematic": BASE + "/lab-v2",
  "baseline-lite": BASE + "/lab-v2?render=lite",
  prototype: PROTO + "/lab-v2",
};
// Run 1 and run 2 alternate the order, so neither build always goes first.
const ORDER = [["baseline-cinematic", "prototype", "baseline-lite"], ["prototype", "baseline-cinematic", "baseline-lite"]];

const INSTR = `(() => {
  window.__m = { gate: null, loaf: [], events: [], lcp: 0 };
  new MutationObserver(() => { if (!window.__m.gate && [...document.querySelectorAll("style")].some((s) => s.textContent === ".lab-plate-gate{opacity:1}")) window.__m.gate = performance.now(); }).observe(document, { childList: true, subtree: true });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.loaf.push({ t: e.startTime, d: e.duration, b: e.blockingDuration }); }).observe({ type: "long-animation-frame", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.events.push({ t: e.startTime, name: e.name, d: e.duration, id: e.interactionId }); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true }); } catch {}
})()`;

const ANIMS = `(() => {
  const list = document.getAnimations().filter((a) => a.playState === "running").map((a) => { const el = a.effect?.target; const t = a.effect?.getTiming?.() ?? {}; return { name: a.animationName || a.transitionProperty || "web-animation", infinite: t.iterations === Infinity, scene: !!el?.closest?.("[data-lab-render], [data-scene-variant], .lab-camera"), zone: el?.closest?.("[data-zone]")?.dataset.zone ?? el?.closest?.("[data-lift]")?.dataset.lift ?? el?.closest?.("[data-arcade]")?.dataset.arcade ?? null }; });
  const names = {};
  for (const a of list) names[a.name] = (names[a.name] ?? 0) + 1;
  return { running: list.length, inScene: list.filter((a) => a.scene).length, infinite: list.filter((a) => a.infinite).length, names, canvases: document.querySelectorAll("canvas").length };
})()`;

/** The prototype's station framing on screen (null for the baseline, measured in M1.4U as off-screen). */
const FRAMING = `(() => {
  const v = [...document.querySelectorAll(".lab-mv-view")].at(-1);
  const b = v?.querySelector(".lab-mv-box")?.getBoundingClientRect();
  const s = document.querySelector(".lab-station-info[data-open]");
  const hero = document.getElementById("lab-intro")?.getBoundingClientRect();
  const sheetTop = s && hero ? Math.round(hero.bottom - s.offsetHeight) : null;
  if (!b) return { views: document.querySelectorAll(".lab-mv-view").length, sheetTop };
  const box = [b.left, b.top, b.right, b.bottom].map(Math.round);
  return { views: document.querySelectorAll(".lab-mv-view").length, station: v.dataset.mvStation, sprite: v.querySelector("[data-mv-sprite]")?.dataset.mvSprite ?? null, box, sheetTop, scenePxPerCssPx: +(1672 / v.querySelector(".lab-mv-stage").getBoundingClientRect().width).toFixed(3),
    inView: b.left >= -4 && b.right <= innerWidth + 4 && b.top >= 0 && (sheetTop == null || b.bottom <= sheetTop + 4) };
})()`;

const FRAMES_START = `(() => { const f = (window.__f = { t: [], on: true }); const loop = (ts) => { if (!f.on) return; f.t.push(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return 1; })()`;
const FRAMES_STOP = `(() => { const f = window.__f; f.on = false; const t = f.t; const d = t.slice(1).map((v, i) => v - t[i]); const span = t.length > 1 ? t[t.length - 1] - t[0] : 0; d.sort((a, b) => a - b); return { frames: t.length, fps: span ? +(((t.length - 1) / span) * 1000).toFixed(1) : 0, p95: d.length ? +d[Math.floor(d.length * 0.95)].toFixed(1) : null, max: d.length ? +d[d.length - 1].toFixed(1) : null, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length }; })()`;

const ticks = (pids) => {
  const out = adb("shell", pids.map((p) => `cat /proc/${p}/stat 2>/dev/null`).join("; "));
  const m = {};
  for (const line of out.trim().split(/\r?\n/)) { const f = line.replace(/^.*\) /, "").split(" "); m[line.split(" ")[0]] = Number(f[11]) + Number(f[12]); }
  return m;
};
const meminfo = (pid) => {
  const s = adb("shell", "dumpsys", "meminfo", String(pid));
  const num = (re) => { const x = s.match(re); return x ? Math.round(Number(x[1]) / 1024) : null; };
  return { totalPssMB: num(/TOTAL PSS:\s+(\d+)/) ?? num(/TOTAL\s+(\d+)/), graphicsMB: num(/Graphics:\s+(\d+)/) };
};
const chromePids = () => {
  const rows = adb("shell", "ps", "-A", "-o", "PID,NAME").split(/\r?\n/).filter((l) => /com\.android\.chrome/.test(l)).map((l) => l.trim().split(/\s+/));
  return { browser: rows.find((r) => r[1] === "com.android.chrome")?.[0], gpu: rows.find((r) => /privileged_process/.test(r[1]))?.[0], renderers: rows.filter((r) => /sandboxed_process/.test(r[1])).map((r) => r[0]) };
};
async function findRenderer(page, renderers) {
  const a = ticks(renderers);
  await page.eval("(() => { const t = performance.now(); while (performance.now() - t < 600) {} return 1; })()");
  const b = ticks(renderers);
  return renderers.map((p) => [p, b[p] - a[p]]).sort((x, y) => y[1] - x[1])[0][0];
}
async function windowed(page, pids, ms, probe = true, during = null) {
  const t0 = ticks(Object.values(pids));
  const loaf0 = await page.eval("window.__m.loaf.length");
  if (probe) await page.eval(FRAMES_START);
  const wall0 = Date.now();
  let snapshot = null;
  if (during) { await sleep(during); snapshot = await page.eval(ANIMS); await sleep(ms - during); } else await sleep(ms);
  const frames = probe ? await page.eval(FRAMES_STOP) : null;
  const wall = Date.now() - wall0;
  const t1 = ticks(Object.values(pids));
  const loaf = await page.eval(`window.__m.loaf.slice(${loaf0})`);
  const cpu = Object.fromEntries(Object.entries(pids).map(([k, p]) => [k, Math.round(((t1[p] - t0[p]) * 10 / wall) * 100)]));
  return { ms: wall, cpuPctOfOneCore: cpu, frames, longFrames: { count: loaf.length, maxMs: loaf.length ? Math.round(Math.max(...loaf.map((x) => x.d))) : 0, blockingMs: Math.round(loaf.reduce((s, x) => s + (x.b ?? 0), 0)) }, ...(snapshot ? { animsAt400ms: snapshot } : {}) };
}

async function load(page, url) {
  const reqs = new Map();
  const off = page.on((m) => {
    const p = m.params;
    if (m.method === "Network.requestWillBeSent") reqs.set(p.requestId, { url: p.request.url.replace(/^https?:\/\/[^/]+/, ""), type: p.type, bytes: 0 });
    if (m.method === "Network.loadingFinished" && reqs.has(p.requestId)) reqs.get(p.requestId).bytes = p.encodedDataLength;
  });
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (url.startsWith(PROTO)) await forgetLayout(page);
  await go(page, url);
  for (let i = 0; i < 100; i++) {
    const ok = await page.eval(`(!!window.__m?.gate || [...document.querySelectorAll("[data-lite-renderer] img, .lab-mv-view img")].some((i) => i.complete && i.naturalWidth))`).catch(() => false);
    if (ok) break;
    await sleep(100);
  }
  const sceneReady = await page.eval(`(() => { const img = document.querySelector(".lab-mv-view img, [data-lite-renderer] img"); const e = img && performance.getEntriesByName(img.currentSrc)[0]; return window.__m.gate ? Math.round(window.__m.gate) : e ? Math.round(e.responseEnd) : null; })()`);
  await sleep(2500);
  await page.send("Network.setCacheDisabled", { cacheDisabled: false });
  off();
  const r = [...reqs.values()];
  const sum = (xs) => ({ requests: xs.length, kb: Math.round(xs.reduce((s, x) => s + x.bytes, 0) / 1024) });
  const t = await page.eval(`({ fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0), lcp: Math.round(window.__m.lcp), loadEvent: Math.round(performance.getEntriesByType("navigation")[0]?.loadEventEnd ?? 0), renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null), url: location.href.replace(location.origin, "") })`);
  return { ...t, sceneReadyMs: sceneReady, all: sum(r), images: sum(r.filter((x) => x.type === "Image")), scene: sum(r.filter((x) => x.url.startsWith("/scene/"))), sceneFiles: r.filter((x) => x.url.startsWith("/scene/")).map((x) => x.url) };
}

async function measure(page, mode, run) {
  const r = {};
  r.load = await load(page, MODES[mode]);
  const all = chromePids();
  const renderer = await findRenderer(page, all.renderers);
  const pids = { renderer, gpu: all.gpu, browser: all.browser };
  await sleep(1500);
  r.memoryAfterLoad = { renderer: meminfo(renderer), gpu: meminfo(all.gpu) };
  r.mounted = await page.eval(`({ nodes: document.getElementsByTagName("*").length, sceneImages: document.querySelectorAll("main img, main image").length, canvases: document.querySelectorAll("canvas").length })`);
  r.rest = { anims: await page.eval(ANIMS), idleNoProbe: await windowed(page, pids, 3000, false), work: await windowed(page, pids, 3000) };
  if (SHOTS && run === 0) await page.screenshot(join(SHOTS, `${mode}-rest.png`));
  r.stations = {};
  for (const id of STATIONS) {
    const c = await centerOf(page, `[data-dock-station="${id}"]`);
    const ev0 = await page.eval("window.__m.events.length");
    await tap(page, c);
    const transition = await windowed(page, pids, 3000, true, 400);
    const animsAfter3s = await page.eval(ANIMS);
    await sleep(1000);
    const anims = await page.eval(ANIMS);
    const steady = await windowed(page, pids, 3000);
    const framing = await page.eval(FRAMING);
    const events = (await page.eval(`window.__m.events.slice(${ev0})`)).filter((e) => /pointer|click|touch/.test(e.name));
    if (SHOTS && run === 0) await page.screenshot(join(SHOTS, `${mode}-${id}.png`));
    r.stations[id] = { url: await page.eval("location.search"), tapToPaintMs: events.length ? Math.max(...events.map((e) => Math.round(e.d))) : "<16", transition, animsAfter3s, steady: { anims, work: steady }, framing };
    await tap(page, c);
    await sleep(2500);
  }
  r.memoryAfterStations = { renderer: meminfo(renderer), gpu: meminfo(all.gpu) };
  return r;
}

const out = { method: "DevTools touch into Chrome on the phone; CPU from /proc; frames from rAF in the page; memory from dumpsys meminfo", runs: [] };
const page = await connect();
await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTR });
for (let run = 0; run < Number(RUNS); run++) {
  const res = {};
  for (const mode of ORDER[run % 2]) { console.log(`run ${run + 1}: ${mode}`); res[mode] = await measure(page, mode, run); }
  // Lite preference on the prototype: the same station view (first visit, load only).
  res["prototype-lite-load"] = { load: await load(page, PROTO + "/lab-v2?render=lite") };
  out.runs.push(res);
}
page.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");

for (const [i, res] of out.runs.entries()) for (const [mode, r] of Object.entries(res)) {
  const l = r.load;
  console.log(`\n## run ${i + 1} ${mode}: ${l.renderer} ${l.url}  FCP ${l.fcp} LCP ${l.lcp} sceneReady ${l.sceneReadyMs} load ${l.loadEvent}  all ${l.all.requests}/${l.all.kb} KB  images ${l.images.requests}/${l.images.kb} KB  scene ${l.scene.requests}/${l.scene.kb} KB`);
  if (!r.stations) { console.log(`   scene files: ${l.sceneFiles.join(" ")}`); continue; }
  console.log(`   mounted ${JSON.stringify(r.mounted)}  memory after load ${JSON.stringify(r.memoryAfterLoad)}  after stations ${JSON.stringify(r.memoryAfterStations)}`);
  const row = (n, w, a) => console.log(`${n.padEnd(24)} cpu r/g/b ${w.cpuPctOfOneCore.renderer}/${w.cpuPctOfOneCore.gpu}/${w.cpuPctOfOneCore.browser}%${w.frames ? `  fps ${w.frames.fps} p95 ${w.frames.p95} max ${w.frames.max} >50 ${w.frames.over50} >100 ${w.frames.over100}` : ""}  LoAF ${w.longFrames.count} (max ${w.longFrames.maxMs}, block ${w.longFrames.blockingMs})${a ? `  anims ${a.running} (scene ${a.inScene}, infinite ${a.infinite}) canvases ${a.canvases}` : ""}`);
  row("rest, no probe", r.rest.idleNoProbe, null);
  row("rest", r.rest.work, r.rest.anims);
  for (const [id, s] of Object.entries(r.stations)) {
    row(`${id} transition`, s.transition, s.transition.animsAt400ms);
    row(`${id} steady`, s.steady.work, s.steady.anims);
    console.log(`   ${s.url} tap->paint ${s.tapToPaintMs} ms; after 3 s: ${s.animsAfter3s.running} anims (scene ${s.animsAfter3s.inScene}); framing ${JSON.stringify(s.framing)}`);
  }
}
process.exit(0);
