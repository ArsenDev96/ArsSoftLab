// M1.5G.1: project-page navigation at the canonical `/projects/<slug>` URLs, on a phone (touch, 390 x 844) and on a
// desktop (1648 x 928): the lab's Open project, the page's related project, Back to the lab, browser Back / Forward,
// a direct visit and a refresh, and an old `/lab-v2/projects/…` bookmark. Console errors are collected throughout.
//   node docs/m1.5g/scripts/project-nav.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [ORIGIN, OUT] = process.argv.slice(2);
const UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const results = [];
const errors = [];
const check = (name, ok, detail) => {
  results.push({ name, ok: !!ok, ...(detail !== undefined ? { detail } : null) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? "  " + JSON.stringify(detail).slice(0, 200) : ""}`);
};

async function open(w, h, touch) {
  const p = await launch({ width: w, height: h, touch, reducedMotion: true });
  p.on((m) => {
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
  });
  if (touch) await p.send("Emulation.setUserAgentOverride", { userAgent: UA });
  p.touch = touch;
  return p;
}
const nav = async (p, url) => {
  const l = new Promise((r) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await p.send("Page.navigate", { url }); await l; await p.eval("document.fonts.ready.then(() => true)"); await sleep(2000);
};
const until = async (p, expr, ms = 10000) => { for (let t = 0; t < ms; t += 100) { if (await p.eval(expr)) return true; await sleep(100); } return false; };
const S = (p) => p.eval(`({ url: location.pathname + location.search, page: document.querySelector("[data-project-page]")?.dataset.projectPage || null,
  station: document.querySelector("[data-lab-selected]")?.dataset.labSelected || null })`);
/** Tap or click the first visible element matching `sel` (and `re`, on its name). */
const press = async (p, sel, re) => {
  const c = await p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && ${re}.test((e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim()));
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, href: e.getAttribute("href") }; })()`);
  if (!c) throw new Error(`nothing to press: ${sel} ${re}`);
  if (p.touch) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  else await p.click(c.x, c.y);
  await sleep(1500);
  return c.href;
};
const history = async (p, d) => {
  const h = await p.send("Page.getNavigationHistory");
  await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex + d].id });
  await sleep(2500);
};

for (const [label, w, h, touch] of [["phone 390", 390, 844, true], ["desktop 1648", 1648, 928, false]]) {
  const p = await open(w, h, touch);
  try {
    // The lab, Engineering / SQLOrbit selected: its Open project.
    await nav(p, `${ORIGIN}/?station=engineering&project=sqlorbit`);
    const href = await press(p, '[data-open-row="sqlorbit"] a', /Open project/);
    await until(p, `!!document.querySelector('[data-project-page="sqlorbit"]')`);
    let s = await S(p);
    check(`${label}: Open project links to /projects/sqlorbit and opens it`, href === "/projects/sqlorbit" && s.page === "sqlorbit" && s.url === "/projects/sqlorbit", { href, s });
    // The page's related project (SQLOrbit -> TableRefresh).
    const rel = await press(p, "main a", /TableRefresh/);
    await until(p, `!!document.querySelector('[data-project-page="tablerefresh"]')`);
    s = await S(p);
    check(`${label}: related project links to /projects/tablerefresh and opens it`, rel === "/projects/tablerefresh" && s.page === "tablerefresh" && s.url === "/projects/tablerefresh", { rel, s });
    // Back to the lab: TableRefresh selected in the lab.
    await press(p, "a", /^Back to the lab$/);
    await until(p, `!!document.querySelector("[data-lab-selected]")`);
    s = await S(p);
    check(`${label}: Back to the lab selects Engineering / TableRefresh`, s.url === "/?station=engineering&project=tablerefresh" && s.station === "engineering", s);
    // Browser Back twice, then Forward.
    await history(p, -1);
    s = await S(p);
    check(`${label}: Back returns to /projects/tablerefresh`, s.page === "tablerefresh" && s.url === "/projects/tablerefresh", s);
    await history(p, -1);
    s = await S(p);
    check(`${label}: Back again returns to /projects/sqlorbit`, s.page === "sqlorbit" && s.url === "/projects/sqlorbit", s);
    await history(p, 1);
    s = await S(p);
    check(`${label}: Forward returns to /projects/tablerefresh`, s.page === "tablerefresh" && s.url === "/projects/tablerefresh", s);
    // Direct visit, refresh.
    await nav(p, `${ORIGIN}/projects/wallpapers`);
    await p.send("Page.reload");
    await sleep(2500);
    s = await S(p);
    check(`${label}: direct visit and refresh of /projects/wallpapers`, s.page === "wallpapers" && s.url === "/projects/wallpapers", s);
    // An old bookmark with a view parameter.
    await nav(p, `${ORIGIN}/lab-v2/projects/armat?render=lite`);
    s = await S(p);
    check(`${label}: old /lab-v2/projects/armat?render=lite lands on /projects/armat?render=lite`, s.page === "armat" && s.url === "/projects/armat?render=lite", s);
    const back = await p.eval(`[...document.querySelectorAll("a")].find((a) => a.textContent.trim() === "Back to the lab")?.getAttribute("href")`);
    check(`${label}: its Back to the lab keeps Lite`, back === "/?station=educational&project=armat&render=lite", back);
  } finally {
    await p.close();
  }
}
check("No console errors, exceptions or hydration warnings", errors.length === 0, errors.slice(0, 3));
const summary = { passed: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
console.log(JSON.stringify(summary));
writeFileSync(OUT, JSON.stringify({ summary, results, errors }, null, 1) + "\n");
process.exit(summary.failed ? 1 : 0);
