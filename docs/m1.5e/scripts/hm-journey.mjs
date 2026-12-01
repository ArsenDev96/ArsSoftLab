// M1.5E: the visitor journey with the lab at `/` (M1.5D's pr-journey.mjs, its expectations moved from `/lab-v2` to `/`,
// plus the migration's own steps): real pointer input (desktop) and touch (phone and landscape phone), fresh profiles.
// Every station, every project page and the way back; Back / Forward across pages; refresh and direct visits of project
// pages; the header's Lab handled in place (Cinematic and Lite); `/lab-v2` deep links redirected in the browser; the
// phone's compact menu; the landscape dock. mailto links are read, never followed.
//   node docs/m1.5e/scripts/hm-journey.mjs <origin> <out.json>
import { writeFileSync } from "node:fs";
const { launch, sleep } = await import("../../../scripts/visual/cdp.mjs");

const [ORIGIN, OUT] = process.argv.slice(2);
const MOBILE_UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const out = { desktop: [], lite: [], phone: [], landscape: [], errors: { desktop: [], lite: [], phone: [], landscape: [] } };

async function session(kind, opts) {
  const p = await launch(opts);
  p.on((m) => {
    if (m.method === "Runtime.exceptionThrown") out.errors[kind].push(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) out.errors[kind].push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  });
  if (opts.touch) await p.send("Emulation.setUserAgentOverride", { userAgent: MOBILE_UA });
  const nav = async (url) => {
    const loaded = new Promise((resolve) => { const off = p.on((m) => { if (m.method === "Page.loadEventFired") { off(); resolve(); } }); });
    await p.send("Page.navigate", { url });
    await loaded;
    await sleep(3000);
  };
  const where = () => p.eval(`({ url: location.pathname + location.search + location.hash, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected || null,
    project: document.querySelector("[data-station-panel][data-open] [aria-pressed=true]")?.textContent || null, page: document.querySelector("[data-project-page]")?.dataset.projectPage || null,
    h1: document.querySelector("h1")?.textContent.replace(/\\s+/g, " ").trim().slice(0, 60), panel: document.querySelector("[data-station-panel][data-open]")?.dataset.stationPanel || null,
    open: (() => { const r = document.querySelector("[data-station-panel][data-open] [data-open-row]"); if (!r) return null; const a = r.querySelector("a"); return a ? { href: a.getAttribute("href") } : { text: r.textContent.replace(/\\s+/g, " ").trim() }; })(),
    focus: (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 40) })`);
  /** Centre of the first visible element matching `sel` whose name matches `re` (scrolled into view). */
  const find = (sel, re) => p.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length && !e.closest("[inert],[hidden]") && getComputedStyle(e).visibility !== "hidden" && ${re}.test((e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim()))[0];
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, href: e.getAttribute("href"), target: e.getAttribute("target") }; })()`);
  const press = async (c) => (opts.touch ? (await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] }), await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })) : p.click(c.x, c.y));
  const history = async (d) => { const h = await p.send("Page.getNavigationHistory"); await p.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex + d].id }); await sleep(3000); };
  const steps = out[kind];
  const step = async (name, action, expect) => {
    let detail = null;
    try { detail = await action(); } catch (e) { detail = { error: e.message }; }
    await sleep(2200);
    const w = await where();
    const ok = expect ? !!expect(w, detail) : null;
    steps.push({ name, ok, ...w, ...(detail && typeof detail === "object" ? { detail } : null) });
    console.log(`${kind} ${ok === null ? "info" : ok ? "ok  " : "FAIL"} ${name.padEnd(52)} ${JSON.stringify(w)}${detail ? " " + JSON.stringify(detail) : ""}`);
    return w;
  };
  const tapOn = (sel, re) => async () => { const c = await find(sel, re); if (!c) throw new Error(`no ${sel} ${re}`); await press(c); return { href: c.href }; };
  return { p, nav, where, find, press, history, step, tapOn };
}

// ---------- Desktop, 1672 x 941 ----------
{
  const s = await session("desktop", { width: 1672, height: 941 });
  const { p, nav, step, tapOn, history, find } = s;
  await nav(ORIGIN + "/");
  out.firstScreen = await p.eval(`({ brand: document.querySelector("header a")?.textContent.replace(/\\s+/g, " ").trim(), h1: document.querySelector("h1").textContent.replace(/\\s+/g, " ").trim(), eyebrow: document.querySelector("#lab-intro p")?.textContent,
    stationsLabelled: [...document.querySelectorAll(".lab-station-title")].filter((b) => b.getClientRects().length).map((b) => b.textContent), cue: document.querySelector(".lab-explore")?.textContent.trim(),
    nav: [...document.querySelectorAll("header nav[aria-label=Primary] a")].filter((a) => a.getClientRects().length).map((a) => a.textContent.trim() + " -> " + a.getAttribute("href")) })`);
  console.log("first screen", JSON.stringify(out.firstScreen));
  const T = ".lab-station-title", H = "[data-station-panel][data-open] .lab-hero-project", O = "[data-station-panel][data-open] [data-open-project]";
  // Engineering, SQLOrbit, its page, TableRefresh through Related, Back / Forward, Back to the lab, Back to Lab.
  await step("Select Engineering (in-scene title)", tapOn(T, /^Engineering$/), (w) => w.station === "engineering" && w.url === "/?station=engineering");
  await step("Select SQLOrbit (hero)", tapOn(H, /^SQLOrbit$/), (w) => w.project === "SQLOrbit" && w.open?.href === "/lab-v2/projects/sqlorbit");
  await step("Open project: SQLOrbit", tapOn(O, /Open project/), (w) => w.page === "sqlorbit");
  await step("Related: Open TableRefresh", tapOn("a", /^Open TableRefresh$/), (w) => w.page === "tablerefresh");
  await step("Browser Back", () => history(-1), (w) => w.page === "sqlorbit");
  await step("Browser Back", () => history(-1), (w) => w.url === "/?station=engineering&project=sqlorbit" && w.station === "engineering" && w.project === "SQLOrbit");
  await step("Browser Forward", () => history(1), (w) => w.page === "sqlorbit");
  await step("Back to the lab (project page)", tapOn("a", /^Back to the lab$/), (w) => w.url === "/?station=engineering&project=sqlorbit" && w.station === "engineering");
  await step("Back to Lab (panel)", tapOn("[data-station-panel][data-open] button", /Back to Lab/), (w) => w.url === "/" && !w.station);
  // Educational: AriMap and Armat.
  await step("Select Educational", tapOn(T, /^Educational$/), (w) => w.station === "educational");
  await step("Select AriMap", tapOn(H, /^AriMap$/), (w) => w.open?.href === "/lab-v2/projects/arimap");
  await step("Open project: AriMap", tapOn(O, /Open project/), (w) => w.page === "arimap");
  await step("Related: Open Armat", tapOn("a", /^Open Armat$/), (w) => w.page === "armat");
  await step("Armat external link (read only)", async () => find("a", /^armat\.site/), (w, d) => d?.target === "_blank");
  await step("Back to the lab (Armat)", tapOn("a", /^Back to the lab$/), (w) => w.station === "educational" && w.project === "Armat");
  // Playground: AZIZ.
  await step("Select Playground (station switch)", tapOn(T, /^Playground$/), (w) => w.station === "playground");
  await step("Select AZIZ", tapOn(H, /^AZIZ$/), (w) => w.open?.href === "/lab-v2/projects/aziz");
  await step("Open project: AZIZ", tapOn(O, /Open project/), (w) => w.page === "aziz");
  await step("Google Play link (read only)", async () => find("a", /Google Play/), (w, d) => d?.target === "_blank");
  await step("Header Lab (project page)", tapOn("header a", /^Lab$/), (w) => w.url === "/" && !w.station);
  // Creative Studio: Wallpapers.
  await step("Select Creative Studio", tapOn(T, /^Creative Studio$/), (w) => w.station === "creative");
  await step("Select Wallpapers", tapOn(H, /^Wallpapers$/), (w) => w.open?.href === "/lab-v2/projects/wallpapers");
  await step("Open project: Wallpapers", tapOn(O, /Open project/), (w) => w.page === "wallpapers");
  out.wallpapersFacts = await p.eval(`[...document.querySelectorAll("dl dt, dl dd")].map((e) => e.textContent.trim()).slice(0, 14)`);
  await step("Back to the lab (Wallpapers)", tapOn("a", /^Back to the lab$/), (w) => w.station === "creative");
  // Experience: Koreez.
  await step("Header Experience", tapOn("header a", /^Experience$/), (w) => w.station === "experience");
  await step("Select Koreez", tapOn(H, /^Koreez$/), (w) => w.project === "Koreez");
  await step("Escape returns to the lab", async () => { await p.key("Escape", "Escape", 27); }, (w) => !w.station);
  // The other header destinations.
  // M1.5E: the header's Lab and the brand, on the lab itself, with a station selected: back to the lab in place.
  await step("Select Engineering again", tapOn(T, /^Engineering$/), (w) => w.station === "engineering");
  await step("Header Lab, station selected (in place)", tapOn("header a", /^Lab$/), (w) => w.url === "/" && !w.station);
  await step("Browser Back (re-selects Engineering)", () => history(-1), (w) => w.url === "/?station=engineering" && w.station === "engineering");
  await step("Brand, station selected (in place)", tapOn("header a", /home$/), (w) => w.url === "/" && !w.station);
  await step("Header Projects (anchor)", tapOn("header a", /^Projects$/), (w) => w.url === "/#lab-stations" && !w.station);
  await step("Header Let's Talk (read only)", async () => find("header a", /Let.s Talk/), (w, d) => /^mailto:[^@\s]+@[^@\s]+\.[a-z]{2,}\?subject=/.test(d?.href ?? ""));
  // Direct visits, refresh, and the compatibility redirect.
  await nav(ORIGIN + "/lab-v2/projects/armat");
  await step("Direct visit: /lab-v2/projects/armat", async () => null, (w) => w.page === "armat");
  await step("Refresh the project page", async () => { await p.send("Page.reload"); await sleep(2500); }, (w) => w.page === "armat");
  await step("Back to the lab from a direct visit", tapOn("a", /^Back to the lab$/), (w) => w.url === "/?station=educational&project=armat" && w.project === "Armat");
  await step("Browser Back to the project page", () => history(-1), (w) => w.page === "armat");
  await step("Browser Forward to the lab", () => history(1), (w) => w.url === "/?station=educational&project=armat" && w.project === "Armat");
  await nav(ORIGIN + "/lab-v2?station=creative&project=wallpapers");
  await step("Old deep link /lab-v2?station=creative&project=wallpapers", async () => null, (w) => w.url === "/?station=creative&project=wallpapers" && w.station === "creative" && w.project === "Wallpapers");
  await nav(ORIGIN + "/lab-v2#lab-stations");
  await step("Old link /lab-v2#lab-stations (fragment kept)", async () => null, (w) => w.url === "/#lab-stations");
  await nav(ORIGIN + "/?station=experience&project=koreez");
  await step("Koreez deep link: still Coming soon", async () => null, (w) => w.project === "Koreez" && /Coming soon/.test(w.open?.text ?? ""));
  await p.close();
}

// ---------- Desktop Lite: the view parameter survives every way round ----------
{
  const s = await session("lite", { width: 1672, height: 941 });
  const { p, nav, step, tapOn, history } = s;
  const T = ".lab-station-title", H = "[data-station-panel][data-open] .lab-hero-project", O = "[data-station-panel][data-open] [data-open-project]";
  await nav(ORIGIN + "/lab-v2?render=lite");
  await step("Old Lite link /lab-v2?render=lite", async () => null, (w) => w.url === "/?render=lite");
  out.liteRenderer = await p.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender ?? null`);
  await step("Select Playground", tapOn(T, /^Playground$/), (w) => w.url === "/?station=playground&render=lite");
  await step("Select AZIZ", tapOn(H, /^AZIZ$/), (w) => w.open?.href === "/lab-v2/projects/aziz?render=lite");
  await step("Open project: AZIZ (Lite)", tapOn(O, /Open project/), (w) => w.page === "aziz" && w.url === "/lab-v2/projects/aziz?render=lite");
  await step("Header Lab from the project page", tapOn("header a", /^Lab$/), (w) => w.url === "/?render=lite" && !w.station);
  out.liteAfterLab = await p.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender ?? null`);
  await step("Select Creative Studio", tapOn(T, /^Creative Studio$/), (w) => w.url === "/?station=creative&render=lite");
  await step("Header Lab, station selected, Lite (in place)", tapOn("header a", /^Lab$/), (w) => w.url === "/?render=lite" && !w.station);
  out.liteAfterInPlace = await p.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender ?? null`);
  await step("Browser Back", () => history(-1), (w) => w.url === "/?station=creative&render=lite" && w.station === "creative");
  await p.close();
}

// ---------- Phone, 390 x 844, touch, mobile user agent ----------
{
  const s = await session("phone", { width: 390, height: 844, touch: true });
  const { p, nav, step, tapOn, find } = s;
  await nav(ORIGIN + "/");
  out.phoneFirstScreen = await p.eval(`({ h1: document.querySelector("h1")?.textContent.replace(/\\s+/g, " ").trim(), h1Visible: (() => { const r = document.querySelector("h1").getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; })(),
    dock: [...document.querySelectorAll("[data-dock-station]")].map((b) => b.textContent.trim()), stationView: !!document.querySelector("[data-mv-station]") })`);
  console.log("phone first screen", JSON.stringify(out.phoneFirstScreen));
  const D = "[data-dock-station]", H = "[data-station-panel][data-open] .lab-hero-project", O = "[data-station-panel][data-open] [data-open-project]";
  await step("Dock: Engineering", tapOn(D, /^Engineering$/), (w) => w.station === "engineering");
  await step("Select TableRefresh", tapOn(H, /^TableRefresh$/), (w) => w.open?.href === "/lab-v2/projects/tablerefresh");
  await step("Open project: TableRefresh", tapOn(O, /Open project/), (w) => w.page === "tablerefresh");
  out.phoneProjectContact = await p.eval(`[...document.querySelectorAll("a[href^='mailto:']")].filter((a) => a.getClientRects().length && getComputedStyle(a).visibility !== "hidden").length`);
  await step("Back to the lab (top)", tapOn("a", /^Back to the lab$/), (w) => w.station === "engineering");
  await step("Dock: Experience", tapOn(D, /^Experience$/), (w) => w.station === "experience");
  await step("Select Koreez", tapOn(H, /^Koreez$/), (w) => w.project === "Koreez");
  await step("Back to Lab (sheet)", tapOn("[data-station-panel][data-open] button", /Back to Lab/), (w) => !w.station);
  await step("Open the menu", tapOn("header button", /^Menu$/), null);
  out.phoneMenu = await p.eval(`[...document.querySelectorAll(".lab-compact-menu a")].filter((a) => a.getClientRects().length).map((a) => a.textContent.trim() + " -> " + a.getAttribute("href"))`);
  await step("Menu: Let's Talk visible (read only)", async () => find(".lab-compact-menu a", /Let.s Talk/), (w, d) => d?.href?.startsWith("mailto:"));
  await step("Close the menu", tapOn("header button", /^Menu$/), null);
  await step("Dock: Playground", tapOn(D, /^Playground$/), (w) => w.station === "playground" && w.url === "/?station=playground");
  await step("Open the menu", tapOn("header button", /^Menu$/), null);
  await step("Menu: Lab, station selected (in place)", tapOn(".lab-compact-menu a", /^Lab$/), (w) => w.url === "/" && !w.station);
  await step("Open the menu", tapOn("header button", /^Menu$/), null);
  await step("Menu: Experience (dock opens it)", tapOn(".lab-compact-menu a", /^Experience$/), (w) => w.station === "experience");
  out.phoneAfterMenu = await p.eval(`({ url: location.pathname + location.search, dock: !!document.querySelector("[data-dock-station]"), menuOpen: !document.querySelector(".lab-compact-menu")?.hidden })`);
  await p.close();
}

// ---------- Landscape phone, 844 x 390, touch: the dock along the bottom drives the scene ----------
{
  const s = await session("landscape", { width: 844, height: 390, touch: true });
  const { p, nav, step, tapOn, history } = s;
  const D = "[data-dock-station]", H = "[data-station-panel][data-open] .lab-hero-project", O = "[data-station-panel][data-open] [data-open-project]";
  await nav(ORIGIN + "/");
  out.landscapeRenderer = await p.eval(`document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null)`);
  await step("Dock: Educational", tapOn(D, /^Educational$/), (w) => w.station === "educational" && w.url === "/?station=educational");
  await step("Select AriMap", tapOn(H, /^AriMap$/), (w) => w.open?.href === "/lab-v2/projects/arimap");
  await step("Open project: AriMap", tapOn(O, /Open project/), (w) => w.page === "arimap");
  await step("Back to the lab", tapOn("a", /^Back to the lab$/), (w) => w.url === "/?station=educational&project=arimap" && w.station === "educational");
  await step("Dock: Educational again (returns)", tapOn(D, /^Educational$/), (w) => w.url === "/" && !w.station);
  await step("Browser Back", () => history(-1), (w) => w.station === "educational");
  await p.close();
}

out.failed = [...out.desktop, ...out.lite, ...out.phone, ...out.landscape].filter((s) => s.ok === false).map((s) => s.name);
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log("steps:", out.desktop.length + out.lite.length + out.phone.length + out.landscape.length, "failed:", JSON.stringify(out.failed), "errors:", JSON.stringify(out.errors));
process.exit(0);
