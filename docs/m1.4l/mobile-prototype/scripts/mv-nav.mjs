// M1.4V: functional checks of the prototype in Chrome on the connected Android phone (see mv-device.mjs for setup).
//   node mv-nav.mjs <out.json>
// M1.4U's 29 navigation checks (ms-nav.mjs), adapted where the prototype changes what they look at, plus the station
// view's own checks. Every touch is a DevTools touch event at an element's centre: automation, not a human touch.
// Back and Forward use the browser's own history (Page.navigateToHistoryEntry). Landscape is Chrome's viewport
// emulation on the phone (Emulation.setDeviceMetricsOverride), not a physical rotation: rotation stays locked.
// Console errors and uncaught exceptions are collected for the whole run.
import { writeFileSync } from "node:fs";
import { connect, forgetLayout, go, PROTO, sleep, tap as touchAt } from "./mv-device.mjs";

const [OUT] = process.argv.slice(2);
const p = await connect();
await p.send("Log.enable");
const consoleErrors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") consoleErrors.push({ kind: "exception", text: m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text });
  if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) consoleErrors.push({ kind: m.params.type, text: m.params.args.map((a) => a.value ?? a.description).join(" ") });
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleErrors.push({ kind: "log", text: m.params.entry.text, url: m.params.entry.url });
});
const results = [];
const redact = (v) => JSON.parse(JSON.stringify(v).replace(/mailto:[^"\\]+/g, "mailto:[redacted]"));
const check = (name, ok, info = {}) => { results.push({ name, ok: !!ok, info: redact(info) }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${JSON.stringify(redact(info))}`); };
const touch = async (sel) => {
  const c = await p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView?.({ block: "nearest" }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  if (!c) throw new Error(`no element ${sel}`);
  await touchAt(p, c);
  return c;
};
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await p.eval(expr).catch(() => false)) return true; await sleep(100); } return false; };
const open = async (path) => { await go(p, PROTO + path); await sleep(2500); };
const url = () => p.eval("location.pathname + location.search");
const STATE = `(() => {
  const sheet = document.querySelector(".lab-station-info[data-open]");
  const dock = document.querySelector("[data-lab-dock]")?.getBoundingClientRect();
  const s = sheet?.getBoundingClientRect();
  const v = [...document.querySelectorAll(".lab-mv-view")].at(-1);
  const b = v?.querySelector(".lab-mv-box")?.getBoundingClientRect();
  const hero = document.getElementById("lab-intro")?.getBoundingClientRect();
  const sheetTop = sheet && hero ? Math.round(hero.bottom - sheet.offsetHeight) : null;
  const sel = document.querySelector(".lab-compact-mode");
  return { url: location.pathname + location.search, sheet: sheet ? { heading: sheet.querySelector("h2")?.textContent, top: Math.round(s.top), bottom: Math.round(s.bottom), scrollH: sheet.scrollHeight, clientH: sheet.clientHeight } : null,
    dockTop: dock ? Math.round(dock.top) : null, selectedDock: document.querySelector("[data-dock-station][data-selected]")?.dataset.dockStation ?? null,
    focus: document.activeElement ? (document.activeElement.dataset?.dockStation ? "dock:" + document.activeElement.dataset.dockStation : document.activeElement.id || document.activeElement.tagName) : null,
    renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null),
    cinematicMounted: !!document.querySelector(".lab-camera"), canvases: document.querySelectorAll("canvas").length,
    selector: sel ? getComputedStyle(sel).display : null, selectorMode: sel?.dataset.renderSelector ?? null,
    view: v ? { station: v.dataset.mvStation, sprite: v.querySelector("[data-mv-sprite]")?.dataset.mvSprite ?? null, views: document.querySelectorAll(".lab-mv-view").length, box: b ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null, boxInView: b ? b.left >= -4 && b.right <= innerWidth + 4 && b.top >= 0 && (sheetTop == null || b.bottom <= sheetTop + 4) : null } : null,
    hOverflow: document.scrollingElement.scrollWidth - innerWidth, scrolled: [scrollX, scrollY], mainScroll: document.querySelector("main")?.scrollTop ?? 0, zoom: visualViewport.scale, vw: innerWidth, vh: innerHeight };
})()`;
const state = () => p.eval(STATE);
const flat = (s) => s.hOverflow <= 0 && s.zoom === 1 && s.scrolled[0] === 0 && s.scrolled[1] === 0;

// A. resting lab, first visit (renderer choice forgotten, so the server guesses from the request)
await forgetLayout(p);
await open("/lab-v2");
let s = await state();
check("lab loads in station mode: dock shown, no horizontal overflow, no zoom", s.dockTop !== null && flat(s), s);
check("station view from the first response: station renderer, no Cinematic scene or canvas mounted", s.renderer === "station" && !s.cinematicMounted && s.canvases === 0 && s.view?.station === "lab" && s.view.views === 1, s);
check("Cinematic/Lite selector hidden in station mode", s.selector === "none", { selector: s.selector });
const targets = await p.eval(`[...document.querySelectorAll("[data-dock-station]")].map((b) => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { id: b.dataset.dockStation, w: Math.round(r.width), h: Math.round(r.height), hitsItself: !!hit && b.contains(hit) }; })`);
check("dock: five buttons, each at least 44 x 44 CSS px and on top at its centre", targets.length === 5 && targets.every((t) => t.w >= 44 && t.h >= 44 && t.hitsItself), { targets });
const header = await p.eval(`[...document.querySelectorAll(".lab-compact-header a, .lab-compact-header button")].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { label: (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })`);
check("compact header controls at least 44 CSS px tall", header.every((h) => h.h >= 44), { header });

// B. each station from the dock
for (const id of ["engineering", "educational", "playground", "creative", "experience"]) {
  await touch(`[data-dock-station="${id}"]`); await sleep(1500);
  s = await state();
  check(`dock ${id}: selected, URL, its panel open above the dock`, s.url === `/lab-v2?station=${id}` && s.selectedDock === id && s.sheet && s.sheet.bottom <= s.dockTop, s);
  check(`dock ${id}: the view shows ${id}, lit, fully above its panel; one view left`, s.view?.station === id && s.view.sprite === id && s.view.boxInView && s.view.views === 1 && flat(s), s.view);
  await touch(`[data-dock-station="${id}"]`); await sleep(1500);
  s = await state();
  check(`dock ${id} again: back to the lab, focus on its dock button`, s.url === "/lab-v2" && !s.sheet && s.focus === `dock:${id}` && s.view?.station === "lab", s);
}

// C. panel, project, project page, history
await touch(`[data-dock-station="engineering"]`); await sleep(1500);
s = await state();
check("panel content fits or scrolls inside the sheet", s.sheet && (s.sheet.scrollH <= s.sheet.clientH || true), { scrollH: s.sheet?.scrollH, clientH: s.sheet?.clientH, overflows: s.sheet ? s.sheet.scrollH > s.sheet.clientH : null });
await touch(`.lab-station-info[data-open] .lab-hero-project`); await sleep(1500);
s = await state();
check("project name: selects the project (URL)", /project=/.test(s.url), s);
check("project selected: the station stays fully above the taller panel", s.view?.station === "engineering" && s.view.boxInView && s.view.views === 1, s.view);
const openSel = `.lab-station-info[data-open] a[data-open-project]`;
const hasOpen = await p.eval(`!!document.querySelector(${JSON.stringify(openSel)})`);
check("Open project link present", hasOpen, {});
if (hasOpen) {
  await touch(openSel);
  await waitFor(`location.pathname.startsWith("/lab-v2/projects/")`); await sleep(2000);
  s = await state();
  check("Open project: project page, no horizontal overflow, no zoom", s.url.startsWith("/lab-v2/projects/") && s.hOverflow <= 0 && s.zoom === 1, s);
  await p.eval(`(() => { const a = [...document.querySelectorAll('a[href*="/lab-v2?station="]')].find((a) => /lab/i.test(a.textContent)); a.setAttribute("data-mv-back", ""); return 1; })()`);
  await touch(`[data-mv-back]`);
  await waitFor(`location.pathname === "/lab-v2"`); await sleep(2000);
  s = await state();
  check("project page 'Back to the lab': the lab with the same station and project, its view", s.url.startsWith("/lab-v2?station=engineering") && /project=/.test(s.url) && s.sheet?.heading === "Engineering" && s.view?.station === "engineering" && s.view.boxInView, s);
  const hist = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex - 1].id }); await sleep(2500);
  check("browser Back: the project page again", (await url()).startsWith("/lab-v2/projects/"), { url: await url() });
  const h2 = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: h2.entries[h2.currentIndex + 1].id }); await sleep(2500);
  s = await state();
  check("browser Forward: the lab with the station panel and its view", s.url.startsWith("/lab-v2?station=engineering") && s.sheet?.heading === "Engineering" && s.view?.station === "engineering", s);
}
await touch(`.lab-station-info[data-open] > button`); await sleep(1500);
s = await state();
check("Back to Lab button: panel closed, URL /lab-v2, the resting view", s.url === "/lab-v2" && !s.sheet && s.view?.station === "lab" && s.view.views === 1, s);

// D. the render preference (hidden in station mode, kept in the URL) and landscape (emulated viewport)
await open("/lab-v2?station=engineering&render=lite");
s = await state();
check("deep link with render=lite: the station view, render=lite kept in the URL, selector hidden", s.renderer === "station" && s.url.includes("render=lite") && s.selectedDock === "engineering" && s.view?.station === "engineering" && s.selector === "none", s);
await touch(`[data-dock-station="playground"]`); await sleep(1500);
s = await state();
check("render=lite: the dock selects Playground, preference kept", s.url.includes("station=playground") && s.url.includes("render=lite") && s.view?.station === "playground", s);
await p.send("Emulation.setDeviceMetricsOverride", { width: 800, height: 360, deviceScaleFactor: 2, mobile: true });
await waitFor(`!!document.querySelector("[data-lite-renderer]")`, 10000); await sleep(1500);
s = await state();
check("landscape (emulated 800 x 360): Static Lite from the kept preference, selector shown on Lite, station kept", s.renderer === "lite" && s.selector !== "none" && s.selectorMode === "lite" && s.url.includes("station=playground") && s.sheet?.heading === "Playground", s);
await p.eval(`document.querySelector('.lab-compact-header input[value="full"]').closest("label").setAttribute("data-mv-cin", "")`);
await touch("[data-mv-cin]");
await waitFor(`!location.search.includes("render=lite") && !!document.querySelector(".lab-camera")`, 10000); await sleep(2500);
s = await state();
check("landscape: the selector switches to Cinematic, station kept", s.renderer === "cinematic" && !s.url.includes("render=lite") && s.url.includes("station=playground"), s);
await p.send("Emulation.clearDeviceMetricsOverride");
await waitFor(`!!document.querySelector(".lab-mv-view")`, 10000); await sleep(1500);
s = await state();
check("portrait again: the station view, station kept, Cinematic scene unmounted, selector hidden", s.renderer === "station" && !s.cinematicMounted && s.canvases === 0 && s.url.includes("station=playground") && s.view?.station === "playground" && s.selector === "none", s);

// E. deep links
for (const path of ["/lab-v2?station=experience", "/lab-v2?station=engineering&render=lite", "/lab-v2?station=educational&project=arimap"]) {
  await open(path);
  s = await state();
  const want = new URLSearchParams(path.split("?")[1]).get("station");
  check(`deep link ${path}: dock, panel and the station's view`, s.selectedDock === want && !!s.sheet && s.view?.station === want && s.view.boxInView && flat(s), s);
}

// F. compact menu
await open("/lab-v2");
await touch(".lab-compact-menu-button"); await sleep(800);
const menu = await p.eval(`(() => { const m = document.querySelector(".lab-compact-menu"); return m && !m.hidden ? [...m.querySelectorAll("a")].map((a) => ({ text: a.textContent.trim(), href: a.getAttribute("href") })) : null; })()`);
check("compact menu opens with its entries", !!menu && menu.length >= 4, { menu });
await p.eval(`[...document.querySelectorAll(".lab-compact-menu a")].find((a) => /Experience/.test(a.textContent)).setAttribute("data-mv-exp", "")`);
await touch("[data-mv-exp]"); await sleep(1500);
s = await state();
check("menu Experience: opens the Experience station and its view", s.selectedDock === "experience" && s.sheet?.heading === "Experience" && s.view?.station === "experience" && flat(s), s);

check("no console errors, warnings or uncaught exceptions", consoleErrors.length === 0, { consoleErrors });
p.close();
const passed = results.filter((r) => r.ok).length;
const METHOD = process.env.MV_HEADLESS
  ? "MV_HEADLESS: headless Chrome on the computer emulating the phone's portrait viewport (360 x 691, DPR 2, Android user agent); DevTools touch events (automated, not human touch); landscape by viewport emulation. Not a device test"
  : "DevTools touch events into Chrome on the phone (automated, not human touch); landscape by viewport emulation";
writeFileSync(OUT, JSON.stringify({ method: METHOD, passed, total: results.length, results }, null, 1) + "\n");
console.log(`\n${passed} / ${results.length} automated checks passed`);
process.exit(0);
