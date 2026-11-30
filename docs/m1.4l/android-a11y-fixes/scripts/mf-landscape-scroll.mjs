// M1.4Z final: the landscape station sheet under touch swipes (DevTools touch events, touchStart / touchMove / touchEnd:
// automation, not a finger). Input.synthesizeScrollGesture does not scroll in headless Chrome, so each swipe is raw touch
// events: a 96 px drag, upward, in 8 px steps 16 ms apart. Per viewport and mode, for each station with a project chosen
// (the tallest sheet): open it from the dock; swipe inside the sheet until it reaches its end (at most 6 swipes); one
// more swipe at the end (no scroll chaining: the page and <main> stay put); Back to Lab must then be fully visible, and a
// tap on it returns to the lab. Then reopen, swipe on the scene away from the sheet and the dock, and tap the next
// station's dock button (touch input was not left captured).
//   MV_HEADLESS=1 node mf-landscape-scroll.mjs <origin> <out.json> <WxH> ...
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";
import { STATE } from "./mf-lib.mjs";

const [ORIGIN, OUT, ...SIZES] = process.argv.slice(2);
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const p = await connect();
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const touch = async (sel, wait = 1600) => { await tap(p, await centerOf(p, sel)); await sleep(wait); };
/** One upward swipe from (x, y): 96 px in 8 px steps, 16 ms apart. */
async function swipe(x, y) {
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 12; i++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 8 }] }); await sleep(16); }
  await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(500);
}
const SHEET = `(() => { const s = document.querySelector(".lab-station-info[data-open]"); if (!s) return null; const r = s.getBoundingClientRect(), c = getComputedStyle(s), b = s.querySelector(":scope > button").getBoundingClientRect(); return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), scrollTop: Math.round(s.scrollTop), maxScroll: s.scrollHeight - s.clientHeight, touchAction: c.touchAction, overscroll: c.overscrollBehaviorY, backVisible: b.top >= r.top - 1 && b.bottom <= r.bottom + 1 }; })()`;
const PAGE = `({ doc: document.scrollingElement.scrollTop, main: document.querySelector("main").scrollTop, hscroll: document.documentElement.scrollWidth > innerWidth + 1 })`;
const atLab = (s) => !s.station && !/station=/.test(s.url);

const out = { method: "headless Chrome (touch emulation), DevTools touch events: automation, not a finger", runs: [] };
for (const size of SIZES) {
  const [w, h] = size.split("x").map(Number);
  for (const mode of ["", "render=lite"]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    await go(p, `${ORIGIN}/lab-v2?${mode}`); await sleep(4500);
    for (const id of STATIONS) {
      const r = { size, mode: mode ? "lite" : "cinematic", id, ok: false };
      out.runs.push(r);
      await touch(`[data-dock-station="${id}"]`, 2200);
      await touch(".lab-station-info[data-open] .lab-hero-project", 1400);
      r.before = await p.eval(SHEET);
      if (!r.before) { console.log(`FAIL ${size} ${r.mode} ${id}: no sheet`); continue; }
      const s = r.before.box, x = (s[0] + s[2]) / 2, y = s[3] - 10;
      // Swipe until the end, then once more.
      r.swipes = 0;
      while (r.swipes < 6) { const now = await p.eval(SHEET); if (now.scrollTop >= now.maxScroll - 1) break; await swipe(x, y); r.swipes++; }
      r.afterSwipes = await p.eval(SHEET);
      await swipe(x, y);
      r.afterExtraSwipe = await p.eval(SHEET);
      r.page = await p.eval(PAGE);
      r.scrolledToEnd = r.afterSwipes.scrollTop >= r.afterSwipes.maxScroll - 1;
      // Back to Lab, by touch at its centre (no programmatic scrolling), only if it is fully in view.
      if (r.afterExtraSwipe.backVisible) { await touch(".lab-station-info[data-open] > button", 1600); r.afterBack = await p.eval(STATE); }
      else { r.afterBack = null; await touch(`[data-dock-station="${id}"]`, 1600); }
      // Reopen; swipe on the scene, away from the sheet and the dock; then the next station from the dock.
      await touch(`[data-dock-station="${id}"]`, 2200);
      const sh = (await p.eval(SHEET))?.box ?? s;
      const sceneX = sh[0] < w / 2 ? Math.min(w - 20, sh[2] + (w - sh[2]) / 2) : sh[0] / 2;
      await swipe(sceneX, Math.round(h * 0.55));
      r.pageAfterSceneSwipe = await p.eval(PAGE);
      const next = STATIONS[(STATIONS.indexOf(id) + 1) % STATIONS.length];
      await touch(`[data-dock-station="${next}"]`, 2200);
      r.afterDockTap = await p.eval(STATE);
      r.ok = r.scrolledToEnd && r.afterExtraSwipe.backVisible && !r.page.doc && !r.page.main && !r.page.hscroll && !!r.afterBack && atLab(r.afterBack) && !r.pageAfterSceneSwipe.doc && !r.pageAfterSceneSwipe.main && r.afterDockTap.station === next;
      // Back to rest for the next station.
      await touch(`[data-dock-station="${next}"]`, 1800);
      console.log((r.ok ? "ok  " : "FAIL") + ` ${size} ${r.mode.padEnd(9)} ${id.padEnd(12)} sheet h ${s[3] - s[1]}, scroll ${r.before.maxScroll} px: ${r.swipes} swipe(s) -> ${r.afterSwipes.scrollTop}, extra -> ${r.afterExtraSwipe.scrollTop} | Back to Lab visible ${r.before.backVisible} -> ${r.afterExtraSwipe.backVisible} | ${r.before.touchAction}/${r.before.overscroll} | page ${JSON.stringify(r.page)} | back ${r.afterBack?.url} | scene swipe ${JSON.stringify(r.pageAfterSceneSwipe)} | dock -> ${r.afterDockTap.station}`);
    }
  }
}
out.failed = out.runs.filter((r) => !r.ok).length;
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("failed", out.failed, "of", out.runs.length, "| errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
