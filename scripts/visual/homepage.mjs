#!/usr/bin/env node
// M1.5E: the homepage `/`, now the laboratory (Cinematic, Static Lite, the mobile station view). Focused checks against
// a running production build (`npm run build && npm run start`); about two minutes.
//
//   npm run visual                        (this file; default http://localhost:3000)
//   npm run visual -- --url http://localhost:3120 --out .visual/home
//
// Options: --url <origin>, --out <dir> (default .visual/home), --tolerance <0-255> (default 4: max channel delta allowed
// in the pixel comparisons).
//
//  1. Appearance: `/` (Cinematic), `/?render=lite` and `/` on a portrait phone, at rest with reduced motion, against the
//     approved laboratory as captured from `/lab-v2` at a028b94 before the migration (docs/m1.5e/baseline/; not
//     regenerated from the new code). The arcade screen's canvas is left out (time-based).
//  2. Routes: `/lab-v2` is a 307 to `/` with its query; the six project pages answer 200 at `/projects/<slug>`
//     (M1.5G.1); their old `/lab-v2/projects/<slug>` URLs are one 307 there, query kept; Koreez and unknown slugs 404
//     directly at both paths. (A launch build makes both redirects 308: docs/m1.5g/scripts/seo-assert.mjs.)
//  3. Deep links: the M1.3B normalization cases (urls.mjs INVALID_URLS) on `/`.
//  4. Navigation (pointer): a station + project deep link, Open project, Back to the lab, browser Back / Forward, the
//     header's Lab and brand returning to the resting lab in place, Back restoring the station.
//  5. Lite: an old `/lab-v2?render=lite…` link lands in Lite on `/`; Lab keeps Lite.
//  6. Mobile first visit (phone emulation, Android user agent): the station view without the Cinematic scene's artwork,
//     and the layout cookie at path=/, with an old path=/lab-v2 one removed.
//  7. No console errors, exceptions or hydration warnings anywhere above.
//
// Writes home.txt and the captures (and difference heatmaps) to --out. Exits non-zero if any check fails.
// The retired homepage's suite (M1.1–M1.3B, LabScene's `plate` variant) is check.mjs: `npm run visual:retired-home`.

import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch, sleep } from "./cdp.mjs";
import { compareImages, prepare } from "./compare.mjs";
import { INVALID_URLS, here, watchErrors } from "./urls.mjs";

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const ORIGIN = opt("url", "http://localhost:3000").replace(/\/$/, "");
const OUT = resolve(opt("out", join(".visual", "home")));
const TOL = Number(opt("tolerance", 4));
mkdirSync(OUT, { recursive: true });
const BASELINES = resolve("docs/m1.5e/baseline");
const PHONE_UA = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const SLUGS = ["sqlorbit", "tablerefresh", "arimap", "armat", "aziz", "wallpapers"];

const results = [];
const check = (name, ok, detail = "") => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  console.log(results.at(-1));
  return !!ok;
};
const errors = [];
const open = async (opts) => {
  const page = await launch(opts);
  const w = watchErrors(page);
  page.flushErrors = () => errors.push(...w.take());
  return page;
};
/** Navigate and wait for the load event (cdp.mjs's goto waits for every image, and project pages have lazy ones). */
const visit = async (page, url) => {
  const loaded = new Promise((r) => { const off = page.on((m) => { if (m.method === "Page.loadEventFired") { off(); r(); } }); });
  await page.send("Page.navigate", { url });
  await loaded;
  await page.eval("document.fonts.ready.then(() => true)");
  await sleep(2000);
};
const until = async (page, expr, ms = 10000) => { for (let t = 0; t < ms; t += 100) { if (await page.eval(expr)) return true; await sleep(100); } return false; };
const state = (page) => page.eval(`({ url: location.pathname + location.search, station: document.querySelector("[data-lab-selected]")?.dataset.labSelected || null,
  page: document.querySelector("[data-project-page]")?.dataset.projectPage || null, renderer: document.querySelector("[data-lab-render]")?.dataset.labRender ?? (document.querySelector(".lab-camera") ? "cinematic" : null) })`);
/** Click the first visible element matching `selector` whose name matches `re`. */
const press = async (page, selector, re) => {
  const c = await page.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && !e.closest("[inert],[hidden]") && ${re}.test((e.getAttribute("aria-label") || e.textContent).replace(/\\s+/g, " ").trim()));
    if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!c) throw new Error(`nothing to press: ${selector} ${re}`);
  await page.click(c.x, c.y);
  await sleep(1500);
};
const history = async (page, d) => {
  const h = await page.send("Page.getNavigationHistory");
  await page.send("Page.navigateToHistoryEntry", { entryId: h.entries[h.currentIndex + d].id });
  await sleep(2500);
};

// 1. Appearance against the approved laboratory -------------------------------------------------------------------
{
  const cmp = await launch({ width: 400, height: 300 });
  await prepare(cmp);
  for (const [name, path, w, h] of [["lab-cinematic-1672x941", "/", 1672, 941], ["lab-lite-1672x941", "/?render=lite", 1672, 941], ["lab-phone-390x844", "/", 390, 844]]) {
    const page = await open({ width: w, height: h, reducedMotion: true });
    try {
      await page.goto(ORIGIN + path);
      await sleep(1500);
      const canvas = await page.eval(`(() => { const c = document.querySelector("canvas"); if (!c) return null; const r = c.getBoundingClientRect(); return [Math.floor(r.left), Math.floor(r.top), Math.ceil(r.right), Math.ceil(r.bottom)]; })()`);
      const shot = join(OUT, `${name}.png`);
      await page.screenshot(shot);
      const r = await compareImages(cmp, join(BASELINES, `${name}.png`), shot, { heatmapPath: join(OUT, `${name}-diff.png`), exclude: canvas ? [canvas] : [] });
      check(`Appearance ${path} at ${w}x${h} matches the approved laboratory`, r.max <= TOL, `max delta ${r.max}, ${r.over2} px over 2, mean ${r.mean.toFixed(4)}`);
      check(`Renderer at ${w}x${h} ${path}`, (await state(page)).renderer === (w < 600 ? "station" : path.includes("lite") ? "lite" : "cinematic"), (await state(page)).renderer);
    } finally {
      page.flushErrors();
      await page.close();
    }
  }
  await cmp.close();
}

// 2. Routes ---------------------------------------------------------------------------------------------------------
{
  for (const q of ["", "?station=engineering", "?station=engineering&project=sqlorbit", "?render=lite&floor=original&station=creative&project=wallpapers", "?ref=share&station=educational"]) {
    const r = await fetch(`${ORIGIN}/lab-v2${q}`, { redirect: "manual" });
    const to = r.headers.get("location") ?? "";
    const loc = to ? new URL(to, ORIGIN) : null;
    check(`/lab-v2${q} redirects (307) to /${q}`, r.status === 307 && loc?.pathname === "/" && loc.search === q, `${r.status} ${to}`);
  }
  for (const s of SLUGS) {
    const r = await fetch(`${ORIGIN}/projects/${s}`, { redirect: "manual" });
    check(`/projects/${s} answers 200`, r.status === 200, String(r.status));
    // M1.5G.1: the old URL, with a view query, is one redirect to the new one.
    const old = await fetch(`${ORIGIN}/lab-v2/projects/${s}?render=lite`, { redirect: "manual" });
    const to = old.headers.get("location") ?? "";
    check(`/lab-v2/projects/${s}?render=lite redirects (307) to /projects/${s}?render=lite`, old.status === 307 && to === `/projects/${s}?render=lite`, `${old.status} ${to}`);
  }
  for (const s of ["koreez", "unknown"]) {
    for (const base of ["/projects", "/lab-v2/projects"]) {
      const r = await fetch(`${ORIGIN}${base}/${s}`, { redirect: "manual" });
      check(`${base}/${s} answers 404 (no redirect)`, r.status === 404, String(r.status));
    }
  }
  const home = await fetch(`${ORIGIN}/`);
  check("/ answers 200 with the laboratory", home.status === 200 && (await home.text()).includes('data-lab-mobile=""'), String(home.status));
}

// 3. Deep-link normalization on `/` (M1.3B part 2) -----------------------------------------------------------------
{
  const page = await open({ width: 1672, height: 941, reducedMotion: true });
  try {
    for (const c of INVALID_URLS) {
      await visit(page, ORIGIN + c.url);
      const s = await state(page);
      check(`Deep link ${c.url}`, (await here(page)) === c.canonical && s.station === c.station, `${await here(page)}, station ${s.station}`);
    }
  } finally {
    page.flushErrors();
    await page.close();
  }
}

// 4. Navigation -----------------------------------------------------------------------------------------------------
{
  const page = await open({ width: 1672, height: 941 });
  try {
    await visit(page, `${ORIGIN}/?station=engineering&project=sqlorbit`);
    let s = await state(page);
    check("Deep link /?station=engineering&project=sqlorbit loads selected", s.station === "engineering" && s.url === "/?station=engineering&project=sqlorbit", JSON.stringify(s));
    const openHref = await page.eval(`document.querySelector('[data-open-row="sqlorbit"] a')?.getAttribute("href") ?? null`);
    check("Open project links to the canonical project URL", openHref === "/projects/sqlorbit", openHref);
    await press(page, '[data-open-row="sqlorbit"] a', /Open project/);
    await until(page, `!!document.querySelector('[data-project-page="sqlorbit"]')`);
    s = await state(page);
    check("Open project opens /projects/sqlorbit", s.page === "sqlorbit" && s.url === "/projects/sqlorbit", JSON.stringify(s));
    await press(page, "a", /^Back to the lab$/);
    await until(page, `!!document.querySelector("[data-lab-selected]")`);
    s = await state(page);
    check("Back to the lab returns to /?station=engineering&project=sqlorbit", s.url === "/?station=engineering&project=sqlorbit" && s.station === "engineering", JSON.stringify(s));
    await history(page, -1);
    check("Browser Back returns to the project page", (await state(page)).page === "sqlorbit");
    await history(page, 1);
    s = await state(page);
    check("Browser Forward returns to the lab, station selected", s.url === "/?station=engineering&project=sqlorbit" && s.station === "engineering", JSON.stringify(s));
    await press(page, "header a", /^Lab$/);
    s = await state(page);
    check("Header Lab with a station selected: the resting lab, in place", s.url === "/" && !s.station, JSON.stringify(s));
    await history(page, -1);
    s = await state(page);
    check("Browser Back restores the previous station", s.url === "/?station=engineering&project=sqlorbit" && s.station === "engineering", JSON.stringify(s));
    await press(page, "header a", /home$/);
    s = await state(page);
    check("Brand with a station selected: the resting lab, in place", s.url === "/" && !s.station, JSON.stringify(s));
    await visit(page, `${ORIGIN}/projects/aziz`);
    check("Direct visit to a project page", (await state(page)).page === "aziz");
    await page.send("Page.reload");
    await sleep(2500);
    s = await state(page);
    check("Refreshing a project page", s.page === "aziz" && s.url === "/projects/aziz", JSON.stringify(s));
    await press(page, "header a", /^Lab$/);
    await until(page, `location.pathname === "/" && !!document.querySelector("[data-lab-mobile]")`);
    s = await state(page);
    check("Header Lab on a project page: the resting lab at /", s.url === "/" && !s.station, JSON.stringify(s));
    // M1.5G.1: an old bookmark lands on the canonical URL, query kept; the redirect leaves no history entry.
    await visit(page, `${ORIGIN}/lab-v2/projects/tablerefresh?render=lite`);
    s = await state(page);
    check("Old project URL /lab-v2/projects/tablerefresh?render=lite lands on /projects/tablerefresh?render=lite", s.page === "tablerefresh" && s.url === "/projects/tablerefresh?render=lite", JSON.stringify(s));
    await press(page, "a", /^Back to the lab$/);
    await until(page, `!!document.querySelector("[data-lab-selected]")`);
    s = await state(page);
    check("Back to the lab from it: TableRefresh selected, still Lite", s.station === "engineering" && s.renderer === "lite" && /project=tablerefresh/.test(s.url) && /render=lite/.test(s.url), JSON.stringify(s));
    await history(page, -1);
    s = await state(page);
    check("Browser Back returns to the canonical project URL, not the old one", s.page === "tablerefresh" && s.url === "/projects/tablerefresh?render=lite", JSON.stringify(s));
  } finally {
    page.flushErrors();
    await page.close();
  }
}

// 5. Lite -----------------------------------------------------------------------------------------------------------
{
  const page = await open({ width: 1672, height: 941 });
  try {
    await visit(page, `${ORIGIN}/lab-v2?render=lite&station=playground`);
    let s = await state(page);
    check("Old Lite link /lab-v2?render=lite&station=playground lands in Lite on /", s.url === "/?station=playground&render=lite" && s.renderer === "lite" && s.station === "playground", JSON.stringify(s));
    const lab = await page.eval(`[...document.querySelectorAll("header a")].find((a) => a.textContent.trim() === "Lab")?.getAttribute("href")`);
    check("Lab keeps Lite", lab === "/?render=lite", lab);
    await press(page, "header a", /^Lab$/);
    s = await state(page);
    check("Lab in Lite with a station selected: the resting lab, still Lite", s.url === "/?render=lite" && !s.station && s.renderer === "lite", JSON.stringify(s));
  } finally {
    page.flushErrors();
    await page.close();
  }
}

// 6. Mobile first visit and the layout cookie -----------------------------------------------------------------------
{
  const page = await open({ width: 390, height: 844, touch: true });
  try {
    await page.send("Network.enable");
    await page.send("Emulation.setUserAgentOverride", { userAgent: PHONE_UA });
    // A visitor of the pre-migration lab: its cookie was scoped to /lab-v2.
    await page.send("Network.setCookie", { name: "lab-layout", value: "station", url: `${ORIGIN}/lab-v2`, path: "/lab-v2" });
    const images = [];
    page.on((m) => { if (m.method === "Network.requestWillBeSent" && m.params.type === "Image") images.push(m.params.request.url); });
    await visit(page, `${ORIGIN}/`);
    const s = await state(page);
    check("Phone first visit: the station view", s.renderer === "station", s.renderer);
    const scene = images.filter((u) => u.includes("/scene/v2/"));
    check("Phone first visit: no Cinematic scene artwork requested", scene.length === 0 && images.length <= 2, `${images.length} images, ${scene.length} from /scene/v2/`);
    const cookies = (await page.send("Network.getAllCookies")).cookies.filter((c) => c.name === "lab-layout").map((c) => `${c.value}@${c.path}`);
    check("Layout cookie at path=/, the old path=/lab-v2 one removed", cookies.length === 1 && cookies[0] === "station@/", cookies.join(", "));
  } finally {
    page.flushErrors();
    await page.close();
  }
}

// 7. Errors ---------------------------------------------------------------------------------------------------------
check("No console errors, exceptions or hydration warnings", errors.length === 0, errors.slice(0, 3).join(" | "));

const failed = results.filter((r) => r.startsWith("FAIL")).length;
writeFileSync(join(OUT, "home.txt"), `${results.join("\n")}\n\n${results.length - failed} passed, ${failed} failed (${ORIGIN}, ${new Date().toISOString()})\n`);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
