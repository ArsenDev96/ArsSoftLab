// M1.4V §10: where the time goes between a dock tap and the screen's update, on the phone, for the baseline's two
// renderers and the prototype (see mv-device.mjs for the setup).
//   node mv-tap.mjs <out.json> [rounds]
// Each selection is one DevTools touch (touchStart + touchEnd) on a dock button: automation, not a finger. Measured in
// the page, on the page's clock:
//   Event Timing  per event of the interaction (pointerdown, pointerup, click, …): startTime (the event's timestamp,
//                 when the renderer received it), processingStart / processingEnd (its handlers, including React's
//                 synchronous update in the click), duration (to the next paint, rounded to 8 ms)
//   commit        a MutationObserver on the lab's data-lab-selected attribute (React's commit of the selection)
//   frames        the first requestAnimationFrame after the commit
//   LoAF          the long animation frame holding the click, when there is one (over 50 ms): its script time, the
//                 start of its rendering (renderStart), of style and layout, and its end (main-thread paint done)
//   view          the prototype only: when its new view is shown (data-shown, the start of the cross-fade)
// Not measurable here: the time from DevTools (or a finger) to the renderer, outside the page's clock; GPU and
// display time are only the remainder between the LoAF's end (or processingEnd) and Event Timing's next paint.
import { writeFileSync } from "node:fs";
import { BASE, centerOf, connect, go, PROTO, sleep, tap } from "./mv-device.mjs";

const [OUT, ROUNDS = "2"] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const MODES = { "baseline-cinematic": BASE + "/lab-v2", "baseline-lite": BASE + "/lab-v2?render=lite", prototype: PROTO + "/lab-v2" };

const ARM = `(() => {
  const r = (window.__tap = { t0: performance.now(), events: [], loaf: [], commit: null, frame: null, shown: null });
  const mo = new MutationObserver((ms) => {
    const now = performance.now();
    for (const m of ms) {
      if (m.attributeName === "data-lab-selected" && r.commit == null) { r.commit = now; requestAnimationFrame((ts) => { r.frame = ts; }); }
      if (m.attributeName === "data-shown" && m.target.getAttribute("data-shown") != null && r.shown == null) r.shown = now;
    }
  });
  mo.observe(document.querySelector("main"), { attributes: true, subtree: true, attributeFilter: ["data-lab-selected", "data-shown"] });
  const eo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime >= r.t0) r.events.push({ name: e.name, start: e.startTime, procStart: e.processingStart, procEnd: e.processingEnd, duration: e.duration, id: e.interactionId }); });
  eo.observe({ type: "event", durationThreshold: 16 });
  const lo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime + e.duration >= r.t0) r.loaf.push({ start: e.startTime, duration: e.duration, renderStart: e.renderStart, styleAndLayoutStart: e.styleAndLayoutStart, blocking: e.blockingDuration, scripts: e.scripts.map((s) => ({ invoker: s.invoker, type: s.invokerType, start: s.startTime, duration: s.duration, forcedStyleAndLayout: s.forcedStyleAndLayoutDuration, source: (s.sourceURL || "").replace(location.origin, "") + (s.sourceFunctionName ? " " + s.sourceFunctionName : "") })) }); });
  lo.observe({ type: "long-animation-frame" });
  window.__tapStop = () => { mo.disconnect(); eo.disconnect(); lo.disconnect(); return r; };
  return 1;
})()`;

const r1 = (x) => (x == null ? null : Math.round(x));

function decompose(raw) {
  const click = raw.events.filter((e) => e.name === "click").sort((a, b) => b.duration - a.duration)[0] ?? raw.events.sort((a, b) => b.duration - a.duration)[0];
  if (!click) return { note: "no Event Timing entry of 16 ms or more" };
  const interaction = raw.events.filter((e) => e.id && e.id === click.id);
  const first = Math.min(...interaction.map((e) => e.start), click.start);
  const paint = click.start + click.duration;
  const loaf = raw.loaf.find((l) => l.start <= click.procStart && l.start + l.duration >= click.procEnd);
  return {
    events: interaction.map((e) => ({ name: e.name, start: r1(e.start - first), handlers: r1(e.procEnd - e.procStart), duration: r1(e.duration) })),
    click: {
      inputDelay: r1(click.procStart - click.start),
      handlers: r1(click.procEnd - click.procStart),
      commitAfterClickStart: r1(raw.commit != null ? raw.commit - click.start : null),
      nextFrameAfterHandlers: r1(raw.frame != null ? raw.frame - click.procEnd : null),
      toNextPaint: r1(click.duration),
      presentationAfterHandlers: r1(paint - click.procEnd),
    },
    firstEventToNextPaint: r1(paint - first),
    loaf: loaf
      ? { scriptsMs: r1(loaf.scripts.reduce((s, x) => s + x.duration, 0)), renderStartAfterHandlers: r1(loaf.renderStart - click.procEnd), styleLayoutToEnd: r1(loaf.start + loaf.duration - loaf.styleAndLayoutStart), renderToEnd: r1(loaf.start + loaf.duration - loaf.renderStart), gpuAndDisplayAfterLoaf: r1(paint - (loaf.start + loaf.duration)), blocking: r1(loaf.blocking), topScripts: loaf.scripts.sort((a, b) => b.duration - a.duration).slice(0, 3).map((s) => ({ ...s, start: undefined, duration: r1(s.duration), forcedStyleAndLayout: r1(s.forcedStyleAndLayout) })) }
      : null,
    viewShownAfterClickStart: r1(raw.shown != null ? raw.shown - click.start : null),
  };
}

const page = await connect();
const out = { method: "DevTools touch on the dock; Event Timing, LoAF, MutationObserver and rAF in the page", modes: {} };
for (const [mode, url] of Object.entries(MODES)) {
  await go(page, url);
  await sleep(4000);
  const taps = [];
  for (let round = 0; round < Number(ROUNDS); round++) {
    for (const id of STATIONS) {
      const c = await centerOf(page, `[data-dock-station="${id}"]`);
      await page.eval(ARM);
      await tap(page, c);
      await sleep(1500);
      const raw = await page.eval("window.__tapStop()");
      taps.push({ station: id, round, ...decompose(raw) });
      await tap(page, c);
      await sleep(2500);
    }
  }
  out.modes[mode] = { renderer: await page.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null)`), taps };
  const med = (xs) => { const v = xs.filter((x) => typeof x === "number").sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const pick = (f) => med(taps.map(f));
  out.modes[mode].median = {
    toNextPaint: pick((t) => t.click?.toNextPaint), firstEventToNextPaint: pick((t) => t.firstEventToNextPaint), inputDelay: pick((t) => t.click?.inputDelay), handlers: pick((t) => t.click?.handlers),
    presentationAfterHandlers: pick((t) => t.click?.presentationAfterHandlers), nextFrameAfterHandlers: pick((t) => t.click?.nextFrameAfterHandlers),
    loafScripts: pick((t) => t.loaf?.scriptsMs), loafRenderToEnd: pick((t) => t.loaf?.renderToEnd), gpuAndDisplayAfterLoaf: pick((t) => t.loaf?.gpuAndDisplayAfterLoaf), viewShownAfterClickStart: pick((t) => t.viewShownAfterClickStart),
    tapsWithLoaf: taps.filter((t) => t.loaf).length, taps: taps.length,
  };
  console.log(mode, out.modes[mode].renderer, JSON.stringify(out.modes[mode].median));
}
page.close();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
