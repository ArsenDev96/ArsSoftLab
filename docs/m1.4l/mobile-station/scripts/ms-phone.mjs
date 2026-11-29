// M1.4U: real-device measurements of /lab-v2 in Chrome on the connected Android phone (see ms-device.mjs for setup).
//   node ms-phone.mjs <out.json> [shots-dir] [runs]
// Interaction is DevTools touch (Input.dispatchTouchEvent) into the phone's Chrome: automation, not a human touch.
// (adb shell input is refused on this phone without a security setting that was not changed.)
//
// Measured on the phone itself:
//   CPU          /proc/<pid>/stat time of Chrome's renderer (the tab's), GPU and browser processes, per window, as % of
//                one core. The renderer is identified by a short busy loop in the page.
//   frames       requestAnimationFrame timestamps during each window: frames per second, longest interval, intervals
//                over 50 ms and over 100 ms. The probe itself requests frames, so an idle page reads about 60.
//   long frames  Long Animation Frames (PerformanceObserver), count and total blocking time
//   tap          Event Timing for the dock tap: input to next paint
//   memory       dumpsys meminfo of the renderer and GPU processes (total PSS, graphics), after load and after the stations
//   load         the cache disabled for this tab only (Network.setCacheDisabled): FCP, gate opening, scene bytes
//   animations   running animations and canvases, and whether their targets intersect the viewport
//   screenshots  Page.captureScreenshot of the viewport (kept outside the repository)
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { adb, connect, centerOf, sleep, ORIGIN } from "./ms-device.mjs";

const [OUT, SHOTS, RUNS = "1"] = process.argv.slice(2);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];

const INSTR = `(() => {
  window.__m = { gate: null, loaf: [], events: [] };
  new MutationObserver(() => { if (!window.__m.gate && [...document.querySelectorAll("style")].some((s) => s.textContent === ".lab-plate-gate{opacity:1}")) window.__m.gate = performance.now(); }).observe(document, { childList: true, subtree: true });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.loaf.push({ t: e.startTime, d: e.duration, b: e.blockingDuration }); }).observe({ type: "long-animation-frame", buffered: true }); } catch {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.events.push({ t: e.startTime, name: e.name, d: e.duration, id: e.interactionId }); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch {}
})()`;

// Which stations are on screen: element boxes can't tell (many station layers are full-frame 1672 x 941 images whose box
// always meets the viewport), so the visible slice of the scene is computed from the stage's box and each station's
// camera target (scene-layout.ts SHOT_SPECS) is tested against it.
const GEOMETRY = `(() => {
  const stage = document.querySelector("[data-lite-renderer]") ?? document.querySelector("[data-lab-render], [data-scene-variant]")?.closest('[style*="--su"]') ?? document.querySelector('main [style*="--su"]');
  const b = stage.getBoundingClientRect(), su = b.width / 1672;
  const win = { x0: Math.round((0 - b.left) / su), x1: Math.round((innerWidth - b.left) / su), y0: Math.round((0 - b.top) / su), y1: Math.round((innerHeight - b.top) / su) };
  const T = { engineering: [437, 440], educational: [838, 380], playground: [1218, 432], creative: [300, 660], experience: [1420, 660] };
  const onScreen = Object.fromEntries(Object.entries(T).map(([k, [x, y]]) => [k, x >= win.x0 && x <= win.x1 && y >= win.y0 && y <= win.y1]));
  return { su: +su.toFixed(3), visibleSceneWindow: win, onScreen };
})()`;
const ANIMS = `(() => {
  const g = ${GEOMETRY};
  const zoneOf = (el) => el?.closest?.("[data-zone]")?.dataset.zone ?? el?.closest?.("[data-lift]")?.dataset.lift ?? el?.closest?.("[data-arcade]")?.dataset.arcade ?? el?.closest?.("[data-station-layer]")?.dataset.stationLayer ?? null;
  const vis = (z) => (z && z in g.onScreen ? g.onScreen[z] : null);
  const list = document.getAnimations().filter((a) => a.playState === "running").map((a) => { const el = a.effect?.target; const t = a.effect?.getTiming?.() ?? {}; const zone = zoneOf(el); return { kind: a.constructor.name, name: a.animationName || a.transitionProperty || "web-animation", infinite: t.iterations === Infinity, zone, stationOnScreen: vis(zone) }; });
  const canvases = [...document.querySelectorAll("canvas")].map((c) => { const zone = zoneOf(c); return { w: c.width, h: c.height, zone, stationOnScreen: vis(zone), state: c.closest("[data-state]")?.dataset.state ?? null }; });
  const byZone = {}, names = {};
  for (const a of list) { const k = (a.zone ?? "scene-wide") + (a.stationOnScreen === false ? " (off-screen)" : ""); byZone[k] = (byZone[k] ?? 0) + 1; names[a.name] = (names[a.name] ?? 0) + 1; }
  return { running: list.length, infinite: list.filter((x) => x.infinite).length, offScreen: list.filter((x) => x.stationOnScreen === false).length, byZone, names, canvases, geometry: g };
})()`;

const VISIBLE = `((zone) => {
  const vw = innerWidth, vh = innerHeight;
  const vis = (el) => { const b = el.getBoundingClientRect(); return b.right > 0 && b.bottom > 0 && b.left < vw && b.top < vh && b.width > 0; };
  const root = document.querySelector("[data-lab-render], [data-scene-variant]")?.closest("[class*=overflow-hidden]") ?? document;
  const els = [...root.querySelectorAll("img, image, canvas")];
  const zoneOf = (el) => el.closest("[data-zone]")?.dataset.zone ?? el.closest("[data-lift]")?.dataset.lift ?? el.closest("[data-arcade]")?.dataset.arcade ?? el.dataset.staticPower ?? null;
  const mine = els.filter((el) => zoneOf(el) === zone);
  const sheet = document.querySelector(".lab-station-info[data-open]")?.getBoundingClientRect();
  return { sceneElements: els.length, sceneElementsInView: els.filter(vis).length, stationElements: mine.length, stationElementsInView: mine.filter(vis).length, sheetTop: sheet ? Math.round(sheet.top) : null, viewport: [vw, vh] };
})`;

const FRAMES_START = `(() => { const f = (window.__f = { t: [], on: true }); const loop = (ts) => { if (!f.on) return; f.t.push(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return 1; })()`;
const FRAMES_STOP = `(() => { const f = window.__f; f.on = false; const t = f.t; const d = t.slice(1).map((v, i) => v - t[i]); const span = t.length > 1 ? t[t.length - 1] - t[0] : 0; d.sort((a, b) => a - b); return { frames: t.length, fps: span ? +(((t.length - 1) / span) * 1000).toFixed(1) : 0, p95: d.length ? +d[Math.floor(d.length * 0.95)].toFixed(1) : null, max: d.length ? +d[d.length - 1].toFixed(1) : null, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length }; })()`;

const ticks = (pids) => {
  const out = adb("shell", pids.map((p) => `cat /proc/${p}/stat 2>/dev/null`).join("; "));
  const m = {};
  for (const line of out.trim().split(/\r?\n/)) { const f = line.replace(/^.*\) /, "").split(" "); const pid = line.split(" ")[0]; m[pid] = Number(f[11]) + Number(f[12]); }
  return m;
};
const meminfo = (pid) => {
  const s = adb("shell", "dumpsys", "meminfo", String(pid));
  const num = (re) => { const x = s.match(re); return x ? Math.round(Number(x[1]) / 1024) : null; };
  return { totalPssMB: num(/TOTAL PSS:\s+(\d+)/) ?? num(/TOTAL\s+(\d+)/), graphicsMB: num(/Graphics:\s+(\d+)/), glMtrackMB: num(/GL mtrack\s+(\d+)/), eglMtrackMB: num(/EGL mtrack\s+(\d+)/) };
};
const chromePids = () => {
  const ps = adb("shell", "ps", "-A", "-o", "PID,NAME");
  const rows = ps.split(/\r?\n/).filter((l) => /com\.android\.chrome/.test(l)).map((l) => l.trim().split(/\s+/));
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
  const loaf = (await page.eval(`window.__m.loaf.slice(${loaf0})`));
  const cpu = Object.fromEntries(Object.entries(pids).map(([k, p]) => [k, Math.round(((t1[p] - t0[p]) * 10 / wall) * 100)])); // % of one core (ticks of 10 ms)
  return { ms: wall, cpuPctOfOneCore: cpu, frames, longFrames: { count: loaf.length, maxMs: loaf.length ? Math.round(Math.max(...loaf.map((x) => x.d))) : 0, blockingMs: Math.round(loaf.reduce((s, x) => s + (x.b ?? 0), 0)) }, ...(snapshot ? { animsAt400ms: snapshot } : {}) };
}

const tap = async (page, x, y) => { await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };

async function loadMode(page, path) {
  const reqs = new Map();
  const off = page.on((m) => { const p = m.params; if (m.method === "Network.requestWillBeSent" && /\/scene\//.test(p.request.url)) reqs.set(p.requestId, {}); if (m.method === "Network.loadingFinished" && reqs.has(p.requestId)) reqs.get(p.requestId).bytes = p.encodedDataLength; });
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.send("Page.navigate", { url: ORIGIN + path });
  for (let i = 0; i < 300; i++) { await sleep(100); const ok = await page.eval(`document.readyState === "complete" && (!!window.__m?.gate || !!document.querySelector('[data-lite-renderer] img')?.complete)`).catch(() => false); if (ok) break; }
  await sleep(1500);
  await page.send("Network.setCacheDisabled", { cacheDisabled: false });
  off();
  const r = [...reqs.values()];
  const t = await page.eval(`({ fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0), gate: window.__m.gate ? Math.round(window.__m.gate) : null, sceneImagesDone: Math.round(Math.max(0, ...performance.getEntriesByType("resource").filter((e) => e.name.includes("/scene/")).map((e) => e.responseEnd))), loadEvent: Math.round(performance.getEntriesByType("navigation")[0]?.loadEventEnd ?? 0) })`);
  return { ...t, sceneRequests: r.length, sceneKB: Math.round(r.reduce((s, x) => s + (x.bytes ?? 0), 0) / 1024) };
}

const out = { method: "DevTools touch into Chrome on the phone; CPU from /proc; frames from rAF in the page", runs: [] };
const page = await connect();
await page.send("Network.enable");
await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTR });
for (let run = 0; run < Number(RUNS); run++) {
  const res = {};
  for (const [mode, path] of [["cinematic", "/lab-v2"], ["lite", "/lab-v2?render=lite"]]) {
    const r = {};
    r.load = await loadMode(page, path);
    const all = chromePids();
    const renderer = await findRenderer(page, all.renderers);
    const pids = { renderer, gpu: all.gpu, browser: all.browser };
    await sleep(1500);
    r.memoryAfterLoad = { renderer: meminfo(renderer), gpu: meminfo(all.gpu) };
    r.mounted = await page.eval(`({ nodes: document.getElementsByTagName("*").length, sceneImages: document.querySelectorAll("[data-lab-render] img, [data-lab-render] image, [data-scene-variant] img, [data-scene-variant] image").length, canvases: document.querySelectorAll("canvas").length })`);
    r.rest = { anims: await page.eval(ANIMS), idleNoProbe: await windowed(page, pids, 3000, false), work: await windowed(page, pids, 3000) };
    if (SHOTS && run === 0) await page.screenshot(join(SHOTS, `${mode}-rest.png`));
    r.stations = {};
    for (const id of STATIONS) {
      const c = await centerOf(page, `[data-dock-station="${id}"]`);
      const ev0 = await page.eval("window.__m.events.length");
      await tap(page, c.x, c.y);
      const transition = await windowed(page, pids, 3000, true, 400);
      const animsAfterTap = await page.eval(ANIMS);
      await sleep(1000);
      const anims = await page.eval(ANIMS);
      const steady = await windowed(page, pids, 3000);
      const visible = await page.eval(`${VISIBLE}(${JSON.stringify(id)})`);
      const events = (await page.eval(`window.__m.events.slice(${ev0})`)).filter((e) => /pointer|click|touch/.test(e.name));
      if (SHOTS && run === 0) await page.screenshot(join(SHOTS, `${mode}-${id}.png`));
      r.stations[id] = { url: await page.eval("location.search"), tapToPaintMs: events.length ? Math.max(...events.map((e) => Math.round(e.d))) : "<16", transition, animsAfter3s: animsAfterTap, steady: { anims, work: steady }, visible };
      await tap(page, c.x, c.y);
      await sleep(2500);
    }
    r.memoryAfterStations = { renderer: meminfo(renderer), gpu: meminfo(all.gpu) };
    res[mode] = r;
  }
  out.runs.push(res);
}
page.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
for (const [i, res] of out.runs.entries()) for (const [mode, r] of Object.entries(res)) {
  console.log(`\n## run ${i + 1} ${mode}: load ${JSON.stringify(r.load)}  mounted ${JSON.stringify(r.mounted)}`);
  console.log(`   memory after load ${JSON.stringify(r.memoryAfterLoad)}  after stations ${JSON.stringify(r.memoryAfterStations)}`);
  const row = (n, w, a) => console.log(`${n.padEnd(24)} cpu r/g/b ${w.cpuPctOfOneCore.renderer}/${w.cpuPctOfOneCore.gpu}/${w.cpuPctOfOneCore.browser}%${w.frames ? `  fps ${w.frames.fps} p95 ${w.frames.p95} max ${w.frames.max} >50ms ${w.frames.over50} >100ms ${w.frames.over100}` : ""}  LoAF ${w.longFrames.count} (max ${w.longFrames.maxMs}, block ${w.longFrames.blockingMs})${a ? `  anims ${a.running} (off-screen ${a.offScreen}) ${JSON.stringify(a.byZone)} canvases ${JSON.stringify(a.canvases.map((c) => `${c.zone}:${c.state}:${c.stationOnScreen ? "on" : "off"}`))}` : ""}`);
  console.log(`   visible scene window ${JSON.stringify(r.rest.anims.geometry)}`);
  row("rest, no probe", r.rest.idleNoProbe, null);
  row("rest", r.rest.work, r.rest.anims);
  for (const [id, s] of Object.entries(r.stations)) {
    row(`${id} transition`, s.transition, s.transition.animsAt400ms);
    console.log(`   at 400 ms: ${JSON.stringify(s.transition.animsAt400ms.names)}`);
    row(`${id} steady`, s.steady.work, s.steady.anims);
    console.log(`   ${s.url} tap->paint ${s.tapToPaintMs} ms; ${id} elements in view ${s.visible.stationElementsInView}/${s.visible.stationElements}; scene elements in view ${s.visible.sceneElementsInView}/${s.visible.sceneElements}; sheet top ${s.visible.sheetTop}`);
  }
}
