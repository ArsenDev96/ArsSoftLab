// M1.4Y: automated accessibility checks of /lab-v2 in Chrome on the physical phone (DevTools over USB; setup as in
// ../../mobile-prototype/scripts/mv-device.mjs, one tab). None of this is TalkBack: it reads Chrome's own
// accessibility tree (Accessibility.getFullAXTree, what Chrome hands to Android's accessibility services), measures
// targets in the rendered page, and simulates keys with Input.dispatchKeyEvent (automation, not a human keyboard user).
//   node mz-a11y.mjs <out.json> [label]        label: a tag for the device setting in force (e.g. "default", "font-1.3")
import { writeFileSync } from "node:fs";
import { centerOf, connect, go, PROTO, sleep, tap } from "../../mobile-prototype/scripts/mv-device.mjs";

const [OUT, LABEL = "default"] = process.argv.slice(2);
const p = await connect();
await p.send("Accessibility.enable");
await p.send("Log.enable");
const consoleErrors = [];
p.on((m) => {
  if (m.method === "Runtime.exceptionThrown") consoleErrors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
  if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning")) consoleErrors.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleErrors.push(m.params.entry.text);
});
const redact = (v) => JSON.parse(JSON.stringify(v).replace(/mailto:[^"\\]+/g, "mailto:[redacted]"));
const touch = async (sel, wait = 1500) => { await tap(p, await centerOf(p, sel)); await sleep(wait); };

/** The page's environment: viewport, scaling, motion preference, root font size. */
const ENV = `(() => ({ innerWidth, innerHeight, dpr: devicePixelRatio, visualViewport: [visualViewport.width, visualViewport.height, visualViewport.scale], rootFontSize: getComputedStyle(document.documentElement).fontSize, bodyFontSize: getComputedStyle(document.body).fontSize, reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, stationMode: matchMedia("(max-aspect-ratio: 5/4)").matches, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight }))()`;

/** Chrome's accessibility tree, unignored nodes in document order, compacted. */
async function axTree() {
  const { nodes } = await p.send("Accessibility.getFullAXTree");
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const out = [];
  const walk = (id, depth) => {
    const n = byId.get(id); if (!n) return;
    const role = n.role?.value; const name = n.name?.value ?? "";
    const props = Object.fromEntries((n.properties ?? []).filter((x) => ["expanded", "pressed", "checked", "selected", "focusable", "focused", "disabled", "hidden", "level", "live", "modal", "keyshortcuts", "busy"].includes(x.name)).map((x) => [x.name, x.value?.value]));
    if (!n.ignored && !["none", "generic", "InlineTextBox", "LineBreak"].includes(role) && !(role === "StaticText" && !name.trim())) out.push({ depth, role, name: name.slice(0, 120), ...props });
    for (const c of n.childIds ?? []) walk(c, n.ignored ? depth : depth + 1);
  };
  walk(nodes[0].nodeId, 0);
  return out;
}
const INTERACTIVE = new Set(["button", "link", "radio", "checkbox", "textbox", "combobox", "menuitem", "tab", "switch"]);
function axFindings(tree) {
  const interactive = tree.filter((n) => INTERACTIVE.has(n.role));
  const names = interactive.map((n) => `${n.role}:${n.name}`);
  return {
    interactive: interactive.map((n) => ({ role: n.role, name: n.name, ...(n.expanded != null ? { expanded: n.expanded } : {}), ...(n.pressed != null ? { pressed: n.pressed } : {}), ...(n.checked != null ? { checked: n.checked } : {}), ...(n.disabled ? { disabled: true } : {}), ...(n.keyshortcuts ? { keyshortcuts: n.keyshortcuts } : {}) })),
    unnamedInteractive: interactive.filter((n) => !n.name.trim()).map((n) => n.role),
    duplicateNames: [...new Set(names.filter((x, i) => names.indexOf(x) !== i))],
    headings: tree.filter((n) => n.role === "heading").map((n) => `h${n.level}: ${n.name}`),
    images: tree.filter((n) => n.role === "image" || n.role === "img").map((n) => n.name || "(no name)"),
    landmarks: tree.filter((n) => ["banner", "navigation", "main", "region", "contentinfo", "complementary"].includes(n.role)).map((n) => `${n.role}: ${n.name}`),
    liveText: tree.filter((n) => n.live && n.live !== "off").map((n) => n.name).filter(Boolean),
    // Station content that should never be exposed in station mode: the Cinematic scene's in-scene titles and chips.
    cinematicExposed: tree.filter((n) => /Station:|data-zone/.test(n.name)).length,
    count: tree.length,
  };
}

/** Every visible interactive element: its box, whether a tap at its centre reaches it, its overlaps with others. */
const TARGETS = `(() => {
  const els = [...document.querySelectorAll("a[href], button, input, select, textarea, label, [tabindex]:not([tabindex='-1']), [role=button]")]
    .filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none" && !e.closest("[inert]") && !e.closest("[hidden]") && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && !(e.tagName === "INPUT" && e.closest("label")); });
  const name = (e) => (e.getAttribute("aria-label") || e.textContent || e.getAttribute("href") || e.tagName).trim().replace(/\\s+/g, " ").slice(0, 40);
  const rows = els.map((e) => { const r = e.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2; const hit = document.elementFromPoint(cx, cy); return { el: e.tagName.toLowerCase() + (e.dataset.dockStation ? "[" + e.dataset.dockStation + "]" : ""), name: name(e), box: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10), ok44: r.width >= 44 - 0.5 && r.height >= 44 - 0.5, hitsItself: !!hit && (hit === e || e.contains(hit)) }; });
  const overlaps = [];
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { const [ax, ay, aw, ah] = rows[i].box, [bx, by, bw, bh] = rows[j].box; const w = Math.min(ax + aw, bx + bw) - Math.max(ax, bx), h = Math.min(ay + ah, by + bh) - Math.max(ay, by); if (w > 0.5 && h > 0.5 && !els[i].contains(els[j]) && !els[j].contains(els[i])) overlaps.push([rows[i].name, rows[j].name, Math.round(w), Math.round(h)]); }
  return { rows, under44: rows.filter((r) => !r.ok44).map((r) => [r.el, r.name, r.box[2], r.box[3]]), notOnTop: rows.filter((r) => !r.hitsItself).map((r) => r.name), overlaps };
})()`;

/** Large text: clipped or off-screen text, the sheet's fit and scroll, and whether Back to Lab can be reached. */
const LAYOUT = `(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== "hidden" && c.display !== "none" && !e.closest("[inert]") && !e.closest("[hidden]"); };
  const txt = (e) => (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 40);
  // Visually hidden helpers (.sr-only: the skip link until focused, the "Projects" heading, the live region) are
  // 1 px boxes by design, not clipped text.
  const clipped = [...document.querySelectorAll("h1, h2, h3, p, a, button, label, .lab-dock-label, .lab-compact-owner, .lab-compact-role, li")].filter(vis).filter((e) => !e.closest(".sr-only")).filter((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); const hidesX = c.overflowX !== "visible" || c.textOverflow === "ellipsis"; return (hidesX && e.scrollWidth > e.clientWidth + 1) || r.right > innerWidth + 1 || r.left < -1; }).map((e) => [e.tagName.toLowerCase(), txt(e), Math.round(e.scrollWidth), Math.round(e.clientWidth), Math.round(e.getBoundingClientRect().right)]);
  const sheet = document.querySelector(".lab-station-info[data-open]");
  const dock = document.querySelector("[data-lab-dock]")?.getBoundingClientRect();
  const header = document.querySelector(".lab-compact-header")?.getBoundingClientRect();
  let s = null;
  if (sheet) {
    const back = sheet.querySelector(":scope > button");
    sheet.scrollTop = sheet.scrollHeight; // as a finger would scroll the sheet to its end
    const r = sheet.getBoundingClientRect(), b = back.getBoundingClientRect();
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    s = { top: Math.round(r.top), bottom: Math.round(r.bottom), clientHeight: sheet.clientHeight, scrollHeight: sheet.scrollHeight, scrolls: sheet.scrollHeight > sheet.clientHeight + 1, backToLab: [Math.round(b.top), Math.round(b.bottom)], backToLabInSheet: b.top >= r.top - 1 && b.bottom <= r.bottom + 1, backToLabReachable: !!hit && (hit === back || back.contains(hit)), clearOfDock: dock ? r.bottom <= dock.top + 1 : null, clearOfHeader: header ? r.top >= header.bottom - 1 : null };
    sheet.scrollTop = 0;
  }
  const dockLabels = [...document.querySelectorAll(".lab-dock-label")].map((e) => { const b = e.closest("button").getBoundingClientRect(), r = e.getBoundingClientRect(); return [txt(e), Math.round(r.width), Math.round(b.width), r.left >= b.left - 1 && r.right <= b.right + 1]; });
  return { clipped, sheet: s, dockLabels, horizontalScroll: document.documentElement.scrollWidth > innerWidth + 1, dock: dock ? [Math.round(dock.top), Math.round(dock.bottom)] : null, header: header ? [Math.round(header.top), Math.round(header.bottom)] : null };
})()`;

const FOCUS = `(() => { const e = document.activeElement; if (!e || e === document.body) return { el: "body" }; const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { el: e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.dataset.dockStation ? "[" + e.dataset.dockStation + "]" : ""), name: (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 50), focusVisible: e.matches(":focus-visible"), outline: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 ? c.outlineWidth + " " + c.outlineStyle + " " + c.outlineColor : "none", boxShadow: c.boxShadow !== "none", inView: r.bottom > 0 && r.top < innerHeight, box: [r.x, r.y, r.width, r.height].map(Math.round) }; })()`;
const STATE = `(() => ({ url: location.pathname + location.search, station: document.querySelector("[data-dock-station][data-selected]")?.dataset.dockStation ?? null, sheet: document.querySelector(".lab-station-info[data-open] h2")?.textContent ?? null, menuOpen: document.querySelector(".lab-compact-menu-button")?.getAttribute("aria-expanded") === "true", live: [...document.querySelectorAll("[aria-live]")].map((e) => e.textContent.trim()).filter(Boolean) }))()`;

const key = async (k, mods = 0) => {
  const map = { Tab: [9, "Tab"], Enter: [13, "Enter"], " ": [32, "Space"], Escape: [27, "Escape"] }[k];
  const base = { key: k, code: map[1], windowsVirtualKeyCode: map[0], nativeVirtualKeyCode: map[0], modifiers: mods };
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base, ...(k === "Enter" ? { text: "\r" } : {}) });
  if (k === "Enter" || k === " ") await p.send("Input.dispatchKeyEvent", { type: "char", ...base, text: k === "Enter" ? "\r" : " " });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  await sleep(250);
};

const out = { label: LABEL, method: "Chrome DevTools on the phone: Accessibility.getFullAXTree, rendered-page geometry, Input.dispatchKeyEvent. Automated; not TalkBack, not a human keyboard user.", states: {} };
await go(p, PROTO + "/lab-v2"); await sleep(4000);
out.env = await p.eval(ENV);

const SHOTS = process.argv[4];
async function capture(name) {
  const tree = await axTree();
  out.states[name] = { state: await p.eval(STATE), focus: await p.eval(FOCUS), ax: axFindings(tree), tree, targets: await p.eval(TARGETS), layout: await p.eval(LAYOUT), env: await p.eval(ENV) };
  const s = out.states[name];
  if (SHOTS) { const { mkdirSync } = await import("node:fs"); mkdirSync(SHOTS, { recursive: true }); const r = await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: s.env.innerWidth, height: s.env.innerHeight, scale: 1 } }); writeFileSync(`${SHOTS}/${LABEL}-${name}.png`, Buffer.from(r.data, "base64")); }
  console.log(`${name.padEnd(20)} ax ${s.ax.count} nodes, ${s.ax.interactive.length} interactive, unnamed ${s.ax.unnamedInteractive.length}, dup ${s.ax.duplicateNames.length} | targets ${s.targets.rows.length}, <44: ${JSON.stringify(s.targets.under44)} | overlaps ${s.targets.overlaps.length} | notOnTop ${JSON.stringify(s.targets.notOnTop)} | hscroll ${s.layout.horizontalScroll} clipped ${JSON.stringify(s.layout.clipped)} | sheet ${JSON.stringify(s.layout.sheet)}`);
}
await capture("rest");
await touch('[data-dock-station="engineering"]', 2000);
await capture("engineering");
await touch(".lab-station-info[data-open] .lab-hero-project", 1500);
await capture("engineering-sqlorbit");
await touch('[data-dock-station="educational"]', 2000);
await touch(".lab-station-info[data-open] .lab-hero-project", 1500);
await capture("educational-arimap");
await touch('[data-dock-station="educational"]', 2000);
await touch(".lab-compact-menu-button", 1200);
await capture("menu");
await touch(".lab-compact-menu-button", 1200);

// Keyboard (simulated): Tab order from a fresh load, then activation, Escape, the menu and the skip link.
const kb = {};
await go(p, PROTO + "/lab-v2"); await sleep(3500);
kb.tabOrder = [];
for (let i = 0; i < 16; i++) { await key("Tab"); kb.tabOrder.push(await p.eval(FOCUS)); }
const snap = async () => ({ state: await p.eval(STATE), focus: await p.eval(FOCUS) });
const short = (s) => `${s.state.station ?? "lab"}${s.state.menuOpen ? "+menu" : ""} @ ${s.focus.name || s.focus.el}${s.focus.focusVisible ? "" : " (no :focus-visible)"}`;
await go(p, PROTO + "/lab-v2"); await sleep(3500);
await key("Tab"); kb.skipLinkFocused = await snap();                             // 1. skip link
await key("Enter"); kb.afterSkipLink = await snap();                              //    -> the dock
await key("Enter"); await sleep(1500); kb.enterOnDock = await snap();             // 2. Enter on Engineering
kb.panelOrder = [];
for (let i = 0; i < 3; i++) { await key("Tab"); kb.panelOrder.push(await snap()); } // 3. Tab: projects, Back to Lab
await p.eval(`document.querySelector(".lab-station-info[data-open] .lab-hero-project").focus(), 1`);
await key("Enter"); await sleep(1000); kb.enterOnProject = await snap();          //    Enter on SQLOrbit
for (let i = 0; i < 3; i++) { await key("Tab"); kb.panelOrder.push(await snap()); } //    TableRefresh, Open project, Back to Lab
await key("Escape"); await sleep(1500); kb.escapeInPanel = await snap();          // 4. Escape from inside the panel
await key("Tab"); kb.nextAfterEscape = await snap();
await key(" "); await sleep(1500); kb.spaceOnDock = await snap();                 // 5. Space on the next dock button
await p.eval(`document.querySelector(".lab-station-info[data-open] > button").focus(), 1`);
await key("Enter"); await sleep(1500); kb.enterOnBackToLab = await snap();        // 6. Enter on Back to Lab
await p.eval(`document.querySelector(".lab-compact-menu-button").focus(), 1`);
await key("Enter"); await sleep(800); kb.menuByEnter = await snap();             // 7. the menu
await key("Tab"); kb.menuFirstTab = await snap();
await key("Escape"); await sleep(600); kb.escapeInMenu = await snap();
out.keyboard = kb;
console.log("tab order:", kb.tabOrder.map((f) => `${f.name || f.el}${f.focusVisible ? "" : " (no :focus-visible)"}${f.outline === "none" && !f.boxShadow ? " (NO RING)" : ""}`).join(" | "));
for (const k of ["skipLinkFocused", "afterSkipLink", "enterOnDock", "enterOnProject", "escapeInPanel", "nextAfterEscape", "spaceOnDock", "enterOnBackToLab", "menuByEnter", "menuFirstTab", "escapeInMenu"]) console.log(k.padEnd(18), short(kb[k]));
console.log("panel order:", kb.panelOrder.map((s) => s.focus.name || s.focus.el).join(" | "));
out.consoleErrors = consoleErrors;
console.log("console errors:", consoleErrors.length);
writeFileSync(OUT, JSON.stringify(redact(out), null, 1) + "\n");
p.close();
process.exit(0);
