// M1.4Z: the lab on landscape phones. For each viewport: the targets at rest (hit testing, mf-lib.mjs), then for every
// station, a DevTools touch on its dock button (automation, not a finger): the lab's state and URL, the sheet's box,
// whether it clears the dock, the header and the station's in-scene label, whether its content fits (or scrolls), its
// targets; a project chosen in the sheet; Back to Lab; where focus went; and browser Back / Forward once. Screenshots
// optional (kept out of Git).
//   node mf-landscape.mjs <origin> <out.json> [shots-dir] [WxH ...]
// On the phone (default): the tab on <origin> (mv-device.mjs connect), the viewport set by Chrome's device-metrics
// emulation unless the size is "device" (the phone's own screen: physical rotation). With MV_HEADLESS=1: headless
// Chrome on this computer.
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";
import { HIT_TARGETS, STATE } from "./mf-lib.mjs";

const [ORIGIN, OUT, SHOTS, ...sizes] = process.argv.slice(2);
const SIZES = sizes.length ? sizes : ["844x390", "740x360", "667x375", "568x320"];
const STATIONS = ["engineering", "educational", "playground", "creative", "experience"];
const p = await connect();
const errors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
});
const touch = async (sel, wait = 1600) => { await tap(p, await centerOf(p, sel)); await sleep(wait); };
const shot = async (name) => { if (SHOTS) { await p.eval("document.getAnimations().filter((a) => a instanceof CSSTransition).forEach((a) => a.finish())"); await sleep(200); await p.screenshot(`${SHOTS}/${name}.png`); } };
const box = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v)); })()`;
const SHEET = `(() => { const s = document.querySelector(".lab-station-info[data-open]"); if (!s) return null; const r = s.getBoundingClientRect(), c = getComputedStyle(s); return { box: [r.left, r.top, r.right, r.bottom].map(Math.round), scrolls: s.scrollHeight > s.clientHeight + 1, contentHeight: s.scrollHeight, height: Math.round(r.height), h2px: parseFloat(getComputedStyle(s.querySelector("h2")).fontSize), backToLabVisible: (() => { const b = s.querySelector(":scope > button").getBoundingClientRect(); return b.bottom <= r.bottom + 1 && b.top >= r.top - 1; })() }; })()`;
const overlap = (a, b) => (a && b ? Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) : 0);
const FOCUS = `(() => { const a = document.activeElement; return a ? (a.dataset.dockStation ? "dock:" + a.dataset.dockStation : a.id || a.tagName.toLowerCase() + ":" + (a.textContent || "").trim().slice(0, 24)) : null; })()`;

const out = { method: process.env.MV_HEADLESS ? "headless Chrome on the computer (touch emulation)" : "physical phone, DevTools touch events (automation, not a finger)", viewports: [] };
for (const size of SIZES) {
  const device = size === "device";
  const [w, h] = device ? [0, 0] : size.split("x").map(Number);
  for (const mode of ["", "&render=lite"]) {
    if (!device) await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    await go(p, `${ORIGIN}/lab-v2?${mode.slice(1)}`); await sleep(4500);
    const v = { size: device ? "device" : size, mode: mode ? "lite" : "cinematic", rest: await p.eval(STATE) };
    v.rest.targets = await p.eval(HIT_TARGETS());
    v.rest.dockBox = await p.eval(box(".lab-dock"));
    v.rest.headerBox = await p.eval(box(".lab-compact-header"));
    v.rest.renderer = await p.eval(`document.querySelector(".lab-mv") ? "station view" : document.querySelector("[data-lab-render], .lab-camera") ? "scene" : "?"`);
    const tag = `${v.size}-${v.mode}`;
    await shot(`landscape-${tag}-rest`);
    v.stations = [];
    for (const id of STATIONS) {
      await touch(`[data-dock-station="${id}"]`, 2200);
      const s = { id, state: await p.eval(STATE), focus: await p.eval(FOCUS), sheet: await p.eval(SHEET) };
      const label = await p.eval(box(`#station-${id}`));
      s.labelBox = label;
      s.sheetOverDock = overlap(s.sheet?.box, v.rest.dockBox);
      s.sheetOverHeader = overlap(s.sheet?.box, v.rest.headerBox);
      s.sheetOverStationLabel = overlap(s.sheet?.box, label);
      s.sheetTargets = (await p.eval(HIT_TARGETS())).filter((t) => t.name && !/home$|^Menu$|^Cinematic$|^Lite$/.test(t.name));
      if (id === "engineering" || id === "playground") await shot(`landscape-${tag}-${id}`);
      // A project, then Back to Lab.
      await touch(".lab-station-info[data-open] .lab-hero-project", 1400);
      s.project = await p.eval(STATE);
      s.projectSheet = await p.eval(SHEET);
      s.openProject = await p.eval(`(() => { const e = document.querySelector(".lab-station-info[data-open] [data-open-project]"); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);
      if (id === "engineering") await shot(`landscape-${tag}-${id}-project`);
      await p.eval(`document.querySelector(".lab-station-info[data-open] > button").scrollIntoView({ block: "nearest" })`); await sleep(200);
      await touch(".lab-station-info[data-open] > button", 1400);
      s.back = await p.eval(STATE);
      s.focusAfterBack = await p.eval(FOCUS);
      v.stations.push(s);
      console.log(tag.padEnd(22), id.padEnd(12), "url", s.state.url, "| sheet", JSON.stringify(s.sheet?.box), "scrolls", s.sheet?.scrolls, "backVisible", s.sheet?.backToLabVisible, "| over dock/header/label", s.sheetOverDock, s.sheetOverHeader, s.sheetOverStationLabel, "| under44", JSON.stringify(s.sheetTargets.filter((t) => !t.ok).map((t) => [t.name, ...t.hit])), "| project", s.project.project, "open", JSON.stringify(s.openProject), "| back", s.back.url, s.back.station, "focus", s.focusAfterBack);
    }
    // History: select Playground, Back, Forward.
    await touch('[data-dock-station="playground"]', 1800);
    const hist = await p.send("Page.getNavigationHistory");
    await p.send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex - 1].id }); await sleep(2000);
    v.historyBack = await p.eval(STATE);
    const h2 = await p.send("Page.getNavigationHistory");
    await p.send("Page.navigateToHistoryEntry", { entryId: h2.entries[h2.currentIndex + 1].id }); await sleep(2000);
    v.historyForward = await p.eval(STATE);
    out.viewports.push(v);
    const under = v.rest.targets.filter((t) => !t.ok);
    console.log(tag.padEnd(22), "rest: renderer", v.rest.renderer, "| dock", JSON.stringify(v.rest.dockBox), "| dock targets", JSON.stringify(v.rest.targets.filter((t) => t.tag === "button" && STATIONS.some((s) => t.name.toLowerCase().startsWith(s.slice(0, 5)))).map((t) => t.hit)), "| under 44 at rest", JSON.stringify(under.map((t) => [t.name, ...t.hit])), "| hscroll", v.rest.hscroll, "| history", v.historyBack.url, "->", v.historyForward.url);
  }
}
if (!SIZES.includes("device")) await p.send("Emulation.clearDeviceMetricsOverride");
out.errors = errors;
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("errors", errors.length, JSON.stringify(errors.slice(0, 5)));
p.close(); process.exit(0);
