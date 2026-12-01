// M1.5F: About and contact checks against a production server (`next start`), headless Chrome with device emulation.
//   interactions  About from the header (desktop) and the compact menu (touch): opening, focus, Escape, Back to Lab, a
//                 station selected before or after, browser Back, arrival at /#about (directly and from a project
//                 page), Lite, no history entry, no search control, the contact links' destinations and names
//   responsive    320, 390, 763 x 251, 844 x 390, 768, 1366 and 1648 px: About open, no horizontal overflow, every
//                 control reachable on screen, touch targets, the dock, running animations
//   projects      all six project pages at 390 and 1648 px (and 320 / 768 / 1366 for AZIZ): the contact actions, their
//                 touch areas and names, no overflow, Back to the lab intact, URL unchanged
//   contrast      desktop About text against what is actually behind it (a capture with the panel's text hidden)
//   node docs/m1.5f/scripts/af-checks.mjs <origin> <out.json> [contrast-dir]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [ORIGIN, OUT, CDIR] = process.argv.slice(2);
const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const SLUGS = ["sqlorbit", "tablerefresh", "arimap", "armat", "aziz", "wallpapers"];
const out = { interactions: [], responsive: [], projects: [], contrast: null, errors: [] };
const results = [];
const check = (group, name, ok, detail) => {
  const row = { name, ok: !!ok, ...(detail !== undefined ? { detail } : null) };
  out[group].push(row);
  results.push(row);
  console.log(`${ok ? "PASS" : "FAIL"}  [${group}] ${name}${detail !== undefined ? "  " + JSON.stringify(detail).slice(0, 220) : ""}`);
};

async function open({ w, h, touch = false, reduced = true }) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: reduced });
  p.on((m) => {
    if (m.method === "Runtime.exceptionThrown") out.errors.push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) out.errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
  });
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  p.touch = touch;
  return p;
}
const nav = async (p, url) => {
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url }); await l; await p.eval("document.fonts.ready.then(() => true)"); await sleep(2200);
};
const center = (p, sel, re) => p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && ${re}.test((e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim())); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const press = async (p, sel, re) => {
  const c = await center(p, sel, re);
  if (!c) throw new Error(`nothing to press: ${sel} ${re}`);
  if (p.touch) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  else await p.click(c.x, c.y);
  await sleep(900);
};
const openAbout = async (p) => {
  if (p.touch || (await p.eval(`!document.querySelector('.lab-desktop-header nav a[href$="#about"]')?.getClientRects().length`))) {
    await press(p, "header button", /^Menu$/);
    await press(p, ".lab-compact-menu a", /^About$/);
  } else await press(p, "header a", /^About$/);
};
const S = (p) => p.eval(`({ url: location.pathname + location.search + location.hash, open: !!document.querySelector("[data-about-panel][data-open]"), station: document.querySelector("[data-lab-selected]")?.dataset.labSelected || null,
  focus: document.activeElement?.id || (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 40),
  ring: document.activeElement?.matches(":focus-visible") ?? false, heading: getComputedStyle(document.querySelector(".lab-hero-heading")).visibility, history: history.length })`);
const key = async (p, k, code, kc) => { await p.key(k, code, kc); await sleep(500); };

// ---------------------------------------------------------------- interactions (desktop 1648 x 928, reduced motion)
{
  const p = await open({ w: 1648, h: 928 });
  await nav(p, ORIGIN + "/");
  check("interactions", "No search control in the header", await p.eval(`!document.querySelector('[aria-label="Search the lab"], [aria-keyshortcuts*="Control+K"]')`));
  const talk = await p.eval(`(() => { const a = [...document.querySelectorAll("header a")].find((a) => a.getClientRects().length && /Let/.test(a.textContent)); return { href: a.getAttribute("href"), name: a.textContent.replace(/\\s+/g, " ").trim() }; })()`);
  check("interactions", "Header Let's Talk: a valid mailto link named “Let’s Talk by email”", /^mailto:[^@\s?]+@[^@\s?]+\.[a-z]{2,}\?subject=/.test(talk.href) && talk.name === "Let’s Talk by email", talk);
  const h0 = (await S(p)).history;
  await openAbout(p);
  let s = await S(p);
  check("interactions", "About opens from the header: panel shown, heading hidden, focus on its heading, URL and history unchanged", s.open && s.heading === "hidden" && s.focus === "about-title" && s.url === "/" && s.history === h0, s);
  const links = await p.eval(`[...document.querySelectorAll("[data-about-panel] a")].map((a) => ({ href: a.getAttribute("href"), target: a.target || null, rel: a.rel || null, name: a.textContent.replace(/\\s+/g, " ").trim() }))`);
  check("interactions", "About's links: email (mailto) and the GitHub profile in a new tab, with descriptive names", links.length === 2 && /^mailto:/.test(links[0].href) && /^Email me at \S+@\S+$/.test(links[0].name) && links[1].href === "https://github.com/ArsenDev96" && links[1].target === "_blank" && links[1].rel === "noopener noreferrer" && links[1].name === "GitHub profile (opens in a new tab)", links);
  const tabs = [];
  for (let i = 0; i < 3; i++) { await key(p, "Tab", "Tab", 9); const t = await S(p); tabs.push(`${t.focus}${t.ring ? "" : " (no ring)"}`); }
  check("interactions", "Tab order in About: Email me, GitHub, Back to Lab, each with a visible focus ring", tabs[0].startsWith("Email me") && tabs[1].startsWith("GitHub") && tabs[2].startsWith("Back to Lab") && !tabs.some((t) => t.includes("no ring")), tabs);
  await key(p, "Enter", "Enter", 13);
  s = await S(p);
  check("interactions", "Back to Lab (Enter) closes About and returns focus to the header's About", !s.open && s.heading === "visible" && s.focus === "About" && s.url === "/", s);
  await key(p, "Enter", "Enter", 13);
  s = await S(p);
  check("interactions", "Enter on the focused About link reopens it", s.open && s.focus === "about-title", s);
  await key(p, "Escape", "Escape", 27);
  s = await S(p);
  check("interactions", "Escape closes About, focus back on About", !s.open && s.focus === "About", s);
  // The heading and explore cue fade back in (400 ms after 220 ms, the station panels' own transition); then nothing.
  await sleep(1000);
  const anim = await p.eval(`document.getAnimations().filter((a) => a.playState === "running").length`);
  check("interactions", "Reduced motion: nothing running once About has opened and closed (after the 620 ms fade)", anim === 0, anim);
  // A station selected first; then About; then browser Back.
  await nav(p, ORIGIN + "/?station=engineering&project=sqlorbit");
  await openAbout(p);
  s = await S(p);
  check("interactions", "About with a station selected: returns to the lab (as Back to Lab) and opens", s.open && !s.station && s.url === "/", s);
  const hist = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex - 1].id }); await sleep(1500);
  s = await S(p);
  check("interactions", "Browser Back restores the station and closes About", !s.open && s.station === "engineering" && s.url === "/?station=engineering&project=sqlorbit", s);
  await key(p, "Escape", "Escape", 27);
  await openAbout(p);
  await press(p, ".lab-station-title", /^Educational$/);
  s = await S(p);
  check("interactions", "Selecting a station while About is open closes About", !s.open && s.station === "educational", s);
  // Arrival at /#about, directly and from a project page.
  await nav(p, ORIGIN + "/#about");
  s = await S(p);
  check("interactions", "Arriving at /#about opens About", s.open && s.url === "/#about", s);
  await press(p, "[data-about-panel] button", /Back to Lab/);
  s = await S(p);
  check("interactions", "Closing it drops the #about (a reload doesn't reopen it)", !s.open && s.url === "/", s);
  await nav(p, ORIGIN + "/lab-v2/projects/armat");
  const aboutHref = await p.eval(`[...document.querySelectorAll("header a")].find((a) => a.textContent.trim() === "About")?.getAttribute("href")`);
  await press(p, "header a", /^About$/);
  await sleep(1500);
  s = await S(p);
  check("interactions", "Project page About (/#about) lands on the lab with About open", aboutHref === "/#about" && s.open && s.url.startsWith("/"), { aboutHref, ...s });
  await nav(p, ORIGIN + "/?render=lite");
  await openAbout(p);
  s = await S(p);
  check("interactions", "Lite: About opens, the view stays Lite", s.open && s.url === "/?render=lite" && (await p.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender`)) === "lite", s);
  await p.close();
}

// ---------------------------------------------------------------- touch: phone menu, dock, landscape sheet
{
  const p = await open({ w: 390, h: 844, touch: true });
  await nav(p, ORIGIN + "/");
  await openAbout(p);
  let s = await S(p);
  const menuOpen = await p.eval(`!document.querySelector(".lab-compact-menu")?.hidden`);
  check("interactions", "Phone: Menu → About opens the sheet, closes the menu, focus on the heading", s.open && !menuOpen && s.focus === "about-title", s);
  await press(p, "[data-dock-station]", /^Playground$/);
  s = await S(p);
  check("interactions", "Phone: a dock station closes About and opens the station", !s.open && s.station === "playground", s);
  await press(p, "[data-station-panel][data-open] button", /Back to Lab/);
  await openAbout(p);
  await press(p, "[data-about-panel] button", /Back to Lab/);
  s = await S(p);
  check("interactions", "Phone: Back to Lab closes the sheet; focus goes to the menu button", !s.open && s.focus === "Menu", s);
  await p.close();
}
{
  const p = await open({ w: 763, h: 251, touch: true });
  await nav(p, ORIGIN + "/");
  await openAbout(p);
  const sheet = await p.eval(`(() => { const s = document.querySelector("[data-about-panel]"); const r = s.getBoundingClientRect(); return { open: !!s.dataset.open, scrollable: s.scrollHeight > s.clientHeight, overflowY: getComputedStyle(s).overflowY, box: [r.left, r.top, r.right, r.bottom].map(Math.round), dock: (() => { const d = document.querySelector("[data-lab-dock]").getBoundingClientRect(); return [d.top, d.bottom].map(Math.round); })() }; })()`);
  await p.eval(`(() => { const s = document.querySelector("[data-about-panel]"); s.scrollTop = s.scrollHeight; return 1; })()`); await sleep(300);
  const back = await p.eval(`(() => { const b = document.querySelector("[data-about-panel] > button").getBoundingClientRect(); const s = document.querySelector("[data-about-panel]").getBoundingClientRect(); return { inSheet: b.top >= s.top - 1 && b.bottom <= s.bottom + 1, h: Math.round(b.height) }; })()`);
  check("interactions", "Landscape 763 x 251: the sheet scrolls, ends above the dock, and Back to Lab is reachable", sheet.open && sheet.scrollable && sheet.overflowY === "auto" && sheet.box[3] <= sheet.dock[0] && back.inSheet && back.h >= 44, { ...sheet, back });
  await press(p, "[data-about-panel] button", /Back to Lab/);
  check("interactions", "Landscape: Back to Lab closes it", !(await S(p)).open);
  await p.close();
}

// ---------------------------------------------------------------- responsive
const SIZES = [[320, 640, true], [390, 844, true], [763, 251, true], [844, 390, true], [768, 1024, true], [1366, 768, false], [1648, 928, false]];
const MEASURE = `(() => {
  const panel = document.querySelector("[data-about-panel]");
  const controls = [...panel.querySelectorAll("a, button")].map((e) => { e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return { name: e.textContent.replace(/\\s+/g, " ").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width), onScreen: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; });
  const pr = panel.getBoundingClientRect();
  const dock = document.querySelector("[data-lab-dock]");
  const dockShown = dock && getComputedStyle(dock).display !== "none";
  return { overflowX: document.documentElement.scrollWidth - innerWidth, panel: [pr.left, pr.top, pr.right, pr.bottom].map(Math.round), withinX: pr.left >= 0 && pr.right <= innerWidth + 0.5,
    controls, dockShown, dockClear: !dockShown || pr.bottom <= dock.getBoundingClientRect().top + 0.5,
    infinite: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming?.().endTime === Infinity).length };
})()`;
for (const [w, h, touch] of SIZES) {
  const p = await open({ w, h, touch });
  await nav(p, ORIGIN + "/");
  await openAbout(p);
  await sleep(500);
  const m = await p.eval(MEASURE);
  const minH = Math.min(...m.controls.map((c) => c.h));
  const ok = m.overflowX <= 0 && m.withinX && m.controls.every((c) => c.onScreen) && m.dockClear && m.infinite === 0 && (!touch || minH >= 44);
  check("responsive", `${w} x ${h}${touch ? " touch" : ""}: About readable and reachable`, ok, { overflowX: m.overflowX, panel: m.panel, minControlHeight: minH, dock: m.dockShown, infinite: m.infinite, offScreen: m.controls.filter((c) => !c.onScreen).map((c) => c.name) });
  await p.close();
}

// ---------------------------------------------------------------- projects
const PROJECT_MEASURE = `(() => {
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none";
  const area = (e) => { const r = e.getBoundingClientRect(); const b = getComputedStyle(e, "::before"); const bh = b.content !== "none" && b.position === "absolute" ? parseFloat(b.height) || 0 : 0; return { w: Math.round(r.width), h: Math.round(Math.max(r.height, bh)) }; };
  const mail = [...document.querySelectorAll("a[href^='mailto:']")].filter(vis);
  const top = mail.find((a) => !a.closest("header, footer"));
  const header = mail.find((a) => a.closest("header"));
  const foot = [...document.querySelectorAll("footer a")].filter(vis).map((a) => ({ href: a.getAttribute("href"), name: a.textContent.replace(/\\s+/g, " ").trim(), target: a.target || null, ...area(a) }));
  const back = [...document.querySelectorAll("main a")].filter((a) => vis(a) && a.textContent.trim() === "Back to the lab").map((a) => a.getAttribute("href"));
  return { url: location.pathname, overflowX: document.documentElement.scrollWidth - innerWidth, topTalk: top ? { name: top.textContent.replace(/\\s+/g, " ").trim(), ...area(top) } : null, headerTalk: !!header, footer: foot, back };
})()`;
for (const slug of SLUGS) {
  for (const [w, h, touch] of slug === "aziz" ? [[320, 640, true], [390, 844, true], [768, 1024, true], [1366, 768, false], [1648, 928, false]] : [[390, 844, true], [1648, 928, false]]) {
    const p = await open({ w, h, touch });
    await nav(p, `${ORIGIN}/lab-v2/projects/${slug}`);
    const m = await p.eval(PROJECT_MEASURE);
    const small = w < 1024;
    const footMail = m.footer.find((f) => f.href.startsWith("mailto:"));
    const footGit = m.footer.find((f) => f.href === "https://github.com/ArsenDev96");
    const ok = m.url === `/lab-v2/projects/${slug}` && m.overflowX <= 0 && (small ? m.topTalk && m.topTalk.name === "Let’s Talk by email" && m.topTalk.h >= 44 && !m.headerTalk : m.headerTalk && !m.topTalk)
      && footMail && /^Email me at \S+@\S+$/.test(footMail.name) && footGit && footGit.target === "_blank" && (!small || (footMail.h >= 44 && footGit.h >= 44)) && m.back.length === 2 && m.back.every((b) => b.startsWith("/?station="));
    check("projects", `${slug} ${w} x ${h}: contact at the top (${small ? "beside Back to the lab" : "header"}) and in the footer`, ok, { overflowX: m.overflowX, topTalk: m.topTalk, headerTalk: m.headerTalk, footer: m.footer.map((f) => `${f.name} ${f.w}x${f.h}`), back: m.back[0] });
    await p.close();
  }
}

// ---------------------------------------------------------------- contrast (desktop 1648 x 928)
if (CDIR) {
  mkdirSync(CDIR, { recursive: true });
  const p = await open({ w: 1648, h: 928 });
  await nav(p, ORIGIN + "/");
  await openAbout(p);
  await sleep(600);
  const items = await p.eval(`[...document.querySelectorAll("[data-about-panel] h2, [data-about-panel] p, [data-about-panel] a, [data-about-panel] > button")].map((e) => { const r = e.getBoundingClientRect(); return { name: e.tagName + " " + e.textContent.replace(/\\s+/g, " ").trim().slice(0, 30), box: [r.left, r.top, r.right, r.bottom].map(Math.round), color: getComputedStyle(e).color }; })`);
  const shot = async (name) => writeFileSync(join(CDIR, name), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  await shot("about-with-text.png");
  await p.eval(`(() => { const s = document.createElement("style"); s.textContent = "[data-about-panel] *, [data-about-panel] { color: transparent !important; text-decoration-color: transparent !important; } [data-about-panel] svg, [data-about-panel] kbd, [data-about-panel] > span { visibility: hidden !important; }"; document.head.append(s); return 1; })()`);
  await sleep(300);
  await shot("about-background.png");
  writeFileSync(join(CDIR, "items.json"), JSON.stringify(items, null, 1));
  out.contrast = { items, note: "contrast computed by af-contrast.py from the two captures" };
  await p.close();
}

out.errorsCount = out.errors.length;
check("interactions", "No console errors, exceptions or hydration warnings", out.errors.length === 0, out.errors.slice(0, 3));
out.summary = { passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out.summary));
process.exit(0);
