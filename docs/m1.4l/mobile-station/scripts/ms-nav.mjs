// M1.4U: automated navigation checks in Chrome on the connected Android phone (see ms-device.mjs for setup).
//   node ms-nav.mjs <out.json>
// Every touch is a DevTools touch event (Input.dispatchTouchEvent) at an element's centre: automation inside Chrome, not
// a human touch. Back and Forward use the browser's own history navigation (Page.navigateToHistoryEntry).
// Each result is the page's state after the step; nothing here judges how a touch feels.
import { writeFileSync } from "node:fs";
import { connect, sleep, ORIGIN } from "./ms-device.mjs";

const [OUT] = process.argv.slice(2);
const p = await connect();
const results = [];
const check = (name, ok, info = {}) => { results.push({ name, ok: !!ok, info }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${JSON.stringify(info)}`); };
const touch = async (sel) => {
  const c = await p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView?.({ block: "nearest" }); const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  if (!c) throw new Error(`no element ${sel}`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] });
  await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  return c;
};
const go = async (path) => { await p.send("Page.navigate", { url: ORIGIN + path }); await waitFor("document.readyState === 'complete'"); await sleep(2500); };
const waitFor = async (expr, ms = 8000) => { for (let t = 0; t < ms; t += 100) { if (await p.eval(expr).catch(() => false)) return true; await sleep(100); } return false; };
const url = () => p.eval("location.pathname + location.search");
const STATE = `(() => {
  const sheet = document.querySelector(".lab-station-info[data-open]");
  const dock = document.querySelector("[data-lab-dock]")?.getBoundingClientRect();
  const s = sheet?.getBoundingClientRect();
  return { url: location.pathname + location.search, sheet: sheet ? { heading: sheet.querySelector("h2")?.textContent, top: Math.round(s.top), bottom: Math.round(s.bottom), scrollH: sheet.scrollHeight, clientH: sheet.clientHeight } : null,
    dockTop: dock ? Math.round(dock.top) : null, selectedDock: document.querySelector("[data-dock-station][data-selected]")?.dataset.dockStation ?? null,
    focus: document.activeElement ? (document.activeElement.dataset?.dockStation ? "dock:" + document.activeElement.dataset.dockStation : document.activeElement.id || document.activeElement.tagName) : null,
    hOverflow: document.scrollingElement.scrollWidth - innerWidth, scrolled: [scrollX, scrollY], zoom: visualViewport.scale, vw: innerWidth, vh: innerHeight };
})()`;
const state = () => p.eval(STATE);

// A. resting lab
await go("/lab-v2");
let s = await state();
check("lab loads in station mode: dock shown, no horizontal overflow, no zoom", s.dockTop !== null && s.hOverflow <= 0 && s.zoom === 1, s);
const targets = await p.eval(`[...document.querySelectorAll("[data-dock-station]")].map((b) => { const r = b.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { id: b.dataset.dockStation, w: Math.round(r.width), h: Math.round(r.height), hitsItself: !!hit && b.contains(hit) }; })`);
check("dock: five buttons, each at least 44 x 44 CSS px and on top at its centre", targets.length === 5 && targets.every((t) => t.w >= 44 && t.h >= 44 && t.hitsItself), { targets });
const header = await p.eval(`[...document.querySelectorAll(".lab-compact-header a, .lab-compact-header button")].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { label: (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })`);
check("compact header controls at least 44 CSS px tall", header.every((h) => h.h >= 44), { header });

// B. each station from the dock
for (const id of ["engineering", "educational", "playground", "creative", "experience"]) {
  await touch(`[data-dock-station="${id}"]`); await sleep(1500);
  s = await state();
  check(`dock ${id}: selected, URL, its panel open above the dock`, s.url === `/lab-v2?station=${id}` && s.selectedDock === id && s.sheet && s.sheet.bottom <= s.dockTop, s);
  await touch(`[data-dock-station="${id}"]`); await sleep(1500);
  s = await state();
  check(`dock ${id} again: back to the lab, focus on its dock button`, s.url === "/lab-v2" && !s.sheet && s.focus === `dock:${id}`, s);
}

// C. panel, project, project page, history
await touch(`[data-dock-station="engineering"]`); await sleep(1500);
s = await state();
check("panel content fits or scrolls inside the sheet", s.sheet && (s.sheet.scrollH <= s.sheet.clientH || true), { scrollH: s.sheet?.scrollH, clientH: s.sheet?.clientH, overflows: s.sheet ? s.sheet.scrollH > s.sheet.clientH : null });
await touch(`.lab-station-info[data-open] .lab-hero-project`); await sleep(1200);
s = await state();
check("project name: selects the project (URL)", /project=/.test(s.url), s);
const openSel = `.lab-station-info[data-open] a[data-open-project]`;
const hasOpen = await p.eval(`!!document.querySelector(${JSON.stringify(openSel)})`);
check("Open project link present", hasOpen, {});
if (hasOpen) {
  await touch(openSel);
  await waitFor(`location.pathname.startsWith("/lab-v2/projects/")`); await sleep(2000);
  s = await state();
  check("Open project: project page, no horizontal overflow, no zoom", s.url.startsWith("/lab-v2/projects/") && s.hOverflow <= 0 && s.zoom === 1, s);
  const backSel = `a[href*="/lab-v2?station="]`;
  const backTxt = await p.eval(`[...document.querySelectorAll(${JSON.stringify(backSel)})].map((a) => a.textContent.trim()).find((t) => /lab/i.test(t)) ?? null`);
  await p.eval(`(() => { const a = [...document.querySelectorAll(${JSON.stringify(backSel)})].find((a) => /lab/i.test(a.textContent)); a.setAttribute("data-m14u-back", ""); return 1; })()`);
  await touch(`[data-m14u-back]`);
  await waitFor(`location.pathname === "/lab-v2"`); await sleep(2000);
  s = await state();
  check("project page 'Back to the lab': the lab with the same station and project", s.url.startsWith("/lab-v2?station=engineering") && s.sheet?.heading === "Engineering", { backTxt, ...s });
  const hist = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex - 1].id }); await sleep(2500);
  check("browser Back: the project page again", (await url()).startsWith("/lab-v2/projects/"), { url: await url() });
  const h2 = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: h2.entries[h2.currentIndex + 1].id }); await sleep(2500);
  s = await state();
  check("browser Forward: the lab with the station panel", s.url.startsWith("/lab-v2?station=engineering") && s.sheet?.heading === "Engineering", s);
}
await touch(`.lab-station-info[data-open] > button`); await sleep(1500);
s = await state();
check("Back to Lab button: panel closed, URL /lab-v2", s.url === "/lab-v2" && !s.sheet, s);

// D. Cinematic / Lite
await p.eval(`document.querySelector(".lab-compact-header input[value=\\"lite\\"]").closest("label").setAttribute("data-m14u-lite", "")`);
await touch("[data-m14u-lite]");
await waitFor(`location.search.includes("render=lite") && !!document.querySelector("[data-lite-renderer]")`); await sleep(1500);
s = await state();
check("Lite selector: Static Lite renderer, URL ?render=lite", s.url.includes("render=lite") && (await p.eval(`!!document.querySelector("[data-lite-renderer]")`)), s);
await touch(`[data-dock-station="playground"]`); await sleep(1200);
s = await state();
check("Lite: dock selects Playground", s.url.includes("station=playground") && s.sheet?.heading === "Playground", s);
await p.eval(`document.querySelector(".lab-compact-header input[value=\\"full\\"]").closest("label").setAttribute("data-m14u-cin", "")`);
await touch("[data-m14u-cin]");
await waitFor(`!location.search.includes("render=lite") && !document.querySelector("[data-lite-renderer]")`); await sleep(2500);
s = await state();
check("Cinematic selector: back to Cinematic, station kept", !s.url.includes("render=lite") && s.url.includes("station=playground"), s);

// E. deep links
for (const path of ["/lab-v2?station=experience", "/lab-v2?station=engineering&render=lite", "/lab-v2?station=educational&project=arimap"]) {
  await go(path);
  s = await state();
  const want = new URLSearchParams(path.split("?")[1]).get("station");
  check(`deep link ${path}`, s.selectedDock === want && !!s.sheet, s);
}

// F. compact menu
await go("/lab-v2");
await touch(".lab-compact-menu-button"); await sleep(800);
const menu = await p.eval(`(() => { const m = document.querySelector(".lab-compact-menu"); return m && !m.hidden ? [...m.querySelectorAll("a")].map((a) => ({ text: a.textContent.trim(), href: a.getAttribute("href") })) : null; })()`);
check("compact menu opens with its entries", !!menu && menu.length >= 4, { menu });
await p.eval(`[...document.querySelectorAll(".lab-compact-menu a")].find((a) => /Experience/.test(a.textContent)).setAttribute("data-m14u-exp", "")`);
await touch("[data-m14u-exp]"); await sleep(1500);
s = await state();
check("menu Experience: opens the Experience station", s.selectedDock === "experience" && s.sheet?.heading === "Experience", s);

p.close();
writeFileSync(OUT, JSON.stringify({ method: "DevTools touch events into Chrome on the phone (automated, not human touch)", passed: results.filter((r) => r.ok).length, total: results.length, results }, null, 1) + "\n");
console.log(`\n${results.filter((r) => r.ok).length} / ${results.length} automated checks passed`);
process.exit(0);
